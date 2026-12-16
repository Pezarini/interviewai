import { Injectable, Logger } from '@nestjs/common';
import { RiStage, RiStageStatus } from '@prisma/client';
import { PrismaService } from '../../../../prisma/prisma.service';
import type { DiagnosisPayload } from '../../types/diagnosis.types';
import type { ResumeContent } from '../../types/resume-content';
import {
  computeFitScore,
  FitScoreResult,
  RankedGap,
} from '../deterministic/fit-scoring';
import {
  EvidenceMatch,
  indexResumeItems,
} from '../deterministic/evidence-matcher';
import { StageExecutionError } from '../errors';
import { RiLlmService } from '../ri-llm.service';
import { RiPromptLoaderService } from '../ri-prompt-loader.service';
import { GapNarrative, gapNarrativeSchema } from '../schemas/gap-narrative.schema';
import type {
  JobExtractionOutput,
  JobRequirement,
} from '../schemas/job-extraction.schema';
import type { EvidenceMatchingStageOutput } from './evidence-matching.stage';
import type { ResumeExtractionStageOutput } from './resume-extraction.stage';
import type { AnalysisRef, RiStageExecutor, StageRunResult } from './stage.types';

export interface GapDetectionStageOutput {
  schemaVersion: 1;
  diagnosis: DiagnosisPayload;
}

const MAX_PRIORITY_GAPS = 5;
const MAX_STRONG_EVIDENCES = 6;

/**
 * Estágio 4 — GAP_DETECTION (híbrido).
 *
 * Determinístico (fit-scoring.ts): fitScore, fitLabel, cobertura, gate de
 * baixa confiança e ranking de lacunas. O LLM escreve APENAS a narrativa
 * (temp 0.3, 1500 tokens); ids inexistentes são descartados; se o LLM falhar,
 * uma narrativa templada pt-BR assume — a tela 6 sempre renderiza
 * (`narrativeSource: 'deterministic'`, model null).
 */
@Injectable()
export class GapDetectionStage implements RiStageExecutor {
  readonly stage = RiStage.GAP_DETECTION;
  private readonly logger = new Logger(GapDetectionStage.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: RiLlmService,
    private readonly promptLoader: RiPromptLoaderService,
  ) {}

  async execute(analysis: AnalysisRef): Promise<StageRunResult> {
    const [job, resumeOutput, evidence] = await Promise.all([
      this.loadOutput<JobExtractionOutput>(analysis.id, RiStage.JOB_EXTRACTION),
      this.loadOutput<ResumeExtractionStageOutput>(
        analysis.id,
        RiStage.RESUME_EXTRACTION,
      ),
      this.loadOutput<EvidenceMatchingStageOutput>(
        analysis.id,
        RiStage.EVIDENCE_MATCHING,
      ),
    ]);

    const resume = resumeOutput.content;
    const items = indexResumeItems(resume);
    const fit = computeFitScore(job.requirements, evidence.matches, items.length);

    let narrative: GapNarrative | null = null;
    let model: string | null = null;

    if (this.llm.hasApiKey) {
      try {
        const result = await this.llm.requestValidated({
          schema: gapNarrativeSchema,
          systemPrompt: this.promptLoader.loadWithGuardrails('gap-narrative.md'),
          userPrompt: this.buildUserPrompt(job, resume, evidence.matches, fit),
          temperature: 0.3,
          maxTokens: 1500,
        });
        narrative = result.data;
        model = result.model;
      } catch (error) {
        this.logger.warn(
          `Gap narrative LLM failed — falling back to deterministic copy: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    const diagnosis = this.assembleDiagnosis(
      job,
      resume,
      evidence.matches,
      fit,
      narrative,
    );

    const output: GapDetectionStageOutput = { schemaVersion: 1, diagnosis };

    return {
      input: {
        sourceStages: [
          RiStage.JOB_EXTRACTION,
          RiStage.RESUME_EXTRACTION,
          RiStage.EVIDENCE_MATCHING,
        ],
        requirementsCount: job.requirements.length,
        resumeItemsCount: items.length,
        promptFile: 'gap-narrative.md',
      },
      output,
      model,
    };
  }

  private buildUserPrompt(
    job: JobExtractionOutput,
    resume: ResumeContent,
    matches: EvidenceMatch[],
    fit: FitScoreResult,
  ): string {
    const matchByRequirement = new Map(
      matches.map((match) => [match.requirementId, match]),
    );

    const requirementLines = job.requirements.map((requirement) => {
      const match = matchByRequirement.get(requirement.id);
      const refs = (match?.resumeRefs ?? [])
        .map((ref) => `"${ref.excerpt}"`)
        .join(' | ');
      return `- [${requirement.id}] (${requirement.kind}, ${match?.status ?? 'missing'}) ${requirement.text}${refs ? ` — evidência: ${refs}` : ''}`;
    });

    const itemLines = indexResumeItems(resume).map(
      (item) => `- [${item.itemId}] ${item.text}`,
    );

    return [
      `Vaga: ${job.roleTitle}${job.company ? ` na ${job.company}` : ''}.`,
      '',
      'Requisitos com o resultado do matching determinístico:',
      ...requirementLines,
      '',
      `Lacunas (em ordem de prioridade determinística): ${
        fit.rankedGaps.map((gap) => gap.requirementId).join(', ') || 'nenhuma'
      }`,
      '',
      'Itens do currículo:',
      ...itemLines,
      '',
      'Write the qualitative narrative as specified. Return ONLY the JSON object.',
    ].join('\n');
  }

  /**
   * Monta o DiagnosisPayload cruzando a narrativa (LLM ou templada) com os
   * dados determinísticos, enriquecendo cada item com o texto do requisito e
   * o trecho do currículo correspondente (rastreabilidade).
   */
  private assembleDiagnosis(
    job: JobExtractionOutput,
    resume: ResumeContent,
    matches: EvidenceMatch[],
    fit: FitScoreResult,
    narrative: GapNarrative | null,
  ): DiagnosisPayload {
    const requirementById = new Map(
      job.requirements.map((requirement) => [requirement.id, requirement]),
    );
    const matchByRequirement = new Map(
      matches.map((match) => [match.requirementId, match]),
    );
    const itemTextById = new Map(
      indexResumeItems(resume).map((item) => [item.itemId, item.text]),
    );

    const firstExcerpt = (requirementId: string): string | null =>
      matchByRequirement.get(requirementId)?.resumeRefs[0]?.excerpt ?? null;

    if (narrative) {
      // Descarte determinístico de ids inexistentes (nunca confiar no LLM).
      const strongEvidences = narrative.strongEvidences
        .filter((item) => {
          const match = matchByRequirement.get(item.requirementId);
          return !!requirementById.get(item.requirementId) && match?.status !== 'missing';
        })
        .slice(0, MAX_STRONG_EVIDENCES)
        .map((item) => ({
          requirementId: item.requirementId,
          requirementText: requirementById.get(item.requirementId)!.text,
          note: item.note,
          resumeExcerpt: firstExcerpt(item.requirementId),
        }));

      const gapIds = new Set(fit.rankedGaps.map((gap) => gap.requirementId));
      const priorityGaps = narrative.priorityGaps
        .filter((item) => gapIds.has(item.requirementId))
        .slice(0, MAX_PRIORITY_GAPS)
        .map((item) => ({
          requirementId: item.requirementId,
          requirementText: requirementById.get(item.requirementId)!.text,
          whyItMatters: item.whyItMatters,
          severity: item.severity,
        }));

      const differentiators = narrative.differentiators
        .filter((item) => itemTextById.has(item.itemId))
        .map((item) => ({
          itemId: item.itemId,
          note: item.note,
          resumeExcerpt: itemTextById.get(item.itemId) ?? null,
        }));

      if (strongEvidences.length > 0 || priorityGaps.length > 0) {
        return {
          schemaVersion: 1,
          fitScore: fit.fitScore,
          fitLabel: fit.fitLabel,
          confidence: fit.confidence,
          summaryParagraph: narrative.summaryParagraph,
          strongEvidences,
          priorityGaps,
          differentiators,
          coverage: fit.coverage,
          narrativeSource: 'llm',
        };
      }
      // Narrativa inteira reprovada no descarte → cai no template.
    }

    return this.buildDeterministicDiagnosis(job, matches, fit, requirementById);
  }

  /** Fallback 100% determinístico — a tela 6 sempre renderiza. */
  private buildDeterministicDiagnosis(
    job: JobExtractionOutput,
    matches: EvidenceMatch[],
    fit: FitScoreResult,
    requirementById: Map<string, JobRequirement>,
  ): DiagnosisPayload {
    const strongEvidences = matches
      .filter((match) => match.status === 'strong')
      .slice(0, MAX_STRONG_EVIDENCES)
      .map((match) => ({
        requirementId: match.requirementId,
        requirementText: requirementById.get(match.requirementId)?.text ?? '',
        note: 'Evidência encontrada no seu currículo para este requisito.',
        resumeExcerpt: match.resumeRefs[0]?.excerpt ?? null,
      }));

    const priorityGaps = fit.rankedGaps
      .slice(0, MAX_PRIORITY_GAPS)
      .map((gap: RankedGap) => {
        const requirement = requirementById.get(gap.requirementId);
        return {
          requirementId: gap.requirementId,
          requirementText: requirement?.text ?? '',
          whyItMatters:
            gap.rank === 2
              ? 'O requisito aparece apenas como skill declarada — sem evidência contextual no currículo.'
              : 'Não foram encontradas evidências deste requisito no currículo.',
          severity: (gap.rank <= 2 ? 'alta' : 'media') as 'alta' | 'media',
        };
      });

    const mustCovered = fit.coverage.must.strong + fit.coverage.must.partial;
    const mustTotal =
      mustCovered + fit.coverage.must.missing || job.requirements.length;

    return {
      schemaVersion: 1,
      fitScore: fit.fitScore,
      fitLabel: fit.fitLabel,
      confidence: fit.confidence,
      summaryParagraph:
        `Sua candidatura cobre ${mustCovered} de ${mustTotal} requisitos essenciais da vaga. ` +
        `As lacunas listadas abaixo indicam onde fortalecer o currículo antes de se candidatar.`,
      strongEvidences,
      priorityGaps,
      differentiators: [],
      coverage: fit.coverage,
      narrativeSource: 'deterministic',
    };
  }

  private async loadOutput<T>(analysisId: string, stage: RiStage): Promise<T> {
    const run = await this.prisma.analysisStageRun.findUnique({
      where: { analysisId_stage: { analysisId, stage } },
      select: { status: true, output: true },
    });

    if (!run || run.status !== RiStageStatus.COMPLETED || !run.output) {
      throw new StageExecutionError(
        `Estágio ${stage} não está concluído — pré-requisito do diagnóstico.`,
      );
    }

    return run.output as T;
  }
}
