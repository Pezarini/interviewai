import { Injectable, Logger } from '@nestjs/common';
import { RiStage, RiStageStatus } from '@prisma/client';
import { PrismaService } from '../../../../prisma/prisma.service';
import type { ResumeContent } from '../../types/resume-content';
import {
  buildGroundingCorpus,
  GroundingCorpus,
  isExcerptGrounded,
} from '../deterministic/excerpt-grounding';
import { indexResumeItems } from '../deterministic/evidence-matcher';
import { truncateAtSentence } from '../deterministic/text-normalizer';
import { StageExecutionError } from '../errors';
import { RiLlmService } from '../ri-llm.service';
import { RiPromptLoaderService } from '../ri-prompt-loader.service';
import type { JobExtractionOutput } from '../schemas/job-extraction.schema';
import {
  RecommendationItem,
  recommendationSchema,
} from '../schemas/recommendation.schema';
import { JOB_DESCRIPTION_PROMPT_CAP } from '../../types/ri-options';
import type { GapDetectionStageOutput } from './gap-detection.stage';
import type { ResumeExtractionStageOutput } from './resume-extraction.stage';
import type { AnalysisRef, RiStageExecutor, StageRunResult } from './stage.types';

export interface RecommendationStageOutput {
  schemaVersion: 1;
  recommendations: RecommendationItem[];
  grounding: {
    generated: number;
    accepted: number;
    dropped: number;
    droppedReasons: string[];
  };
  source: 'llm' | 'template';
}

const MAX_TEMPLATE_RECOMMENDATIONS = 3;

/**
 * Estágio 5 — RECOMMENDATION (LLM, temp 0.4, 2500 tokens; centro criativo).
 *
 * Grounding ENFORCE (≠ shadow do feedback de entrevistas): cada item só
 * sobrevive se (a) `jobExcerpt` existir na descrição da vaga, (b) quando
 * `evidenceFound`, `resumeExcerpt` existir no texto bruto do currículo,
 * (c) `targetItemId`/`requirementId` existirem. Itens reprovados são
 * DESCARTADOS (contabilizados no output).
 *
 * Fallback: se o LLM falhar ou nenhum item sobreviver, recomendações
 * templadas dos top gaps determinísticos — a tela 7 nunca fica vazia e
 * continua honesta (evidenceFound: false, jobExcerpt = texto do requisito).
 */
@Injectable()
export class RecommendationStage implements RiStageExecutor {
  readonly stage = RiStage.RECOMMENDATION;
  private readonly logger = new Logger(RecommendationStage.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: RiLlmService,
    private readonly promptLoader: RiPromptLoaderService,
  ) {}

  async execute(analysis: AnalysisRef): Promise<StageRunResult> {
    const [job, resumeOutput, gapOutput, opportunity, document] =
      await Promise.all([
        this.loadOutput<JobExtractionOutput>(analysis.id, RiStage.JOB_EXTRACTION),
        this.loadOutput<ResumeExtractionStageOutput>(
          analysis.id,
          RiStage.RESUME_EXTRACTION,
        ),
        this.loadOutput<GapDetectionStageOutput>(
          analysis.id,
          RiStage.GAP_DETECTION,
        ),
        this.prisma.jobOpportunity.findUnique({
          where: { id: analysis.jobOpportunityId },
          select: { rawDescription: true },
        }),
        this.prisma.resumeDocument.findUnique({
          where: { id: analysis.resumeDocumentId },
          select: { rawText: true },
        }),
      ]);

    if (!opportunity || !document) {
      throw new StageExecutionError('Fontes canônicas da análise não encontradas.');
    }

    const resume = resumeOutput.content;
    const diagnosis = gapOutput.diagnosis;

    let generated: RecommendationItem[] = [];
    let model: string | null = null;

    if (this.llm.hasApiKey) {
      try {
        const result = await this.llm.requestValidated({
          schema: recommendationSchema,
          systemPrompt: this.promptLoader.loadWithGuardrails('recommendation.md'),
          userPrompt: this.buildUserPrompt(
            opportunity.rawDescription,
            resume,
            diagnosis.priorityGaps.map(
              (gap) =>
                `- [${gap.requirementId}] ${gap.requirementText} (${gap.severity})`,
            ),
          ),
          temperature: 0.4,
          maxTokens: 2500,
        });
        generated = result.data.recommendations;
        model = result.model;
      } catch (error) {
        this.logger.warn(
          `Recommendation LLM failed — falling back to templates: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    const jobCorpus = buildGroundingCorpus(opportunity.rawDescription);
    const resumeCorpus = buildGroundingCorpus(document.rawText);
    const { accepted, droppedReasons } = this.enforceGrounding(
      generated,
      job,
      resume,
      jobCorpus,
      resumeCorpus,
    );

    let recommendations = accepted;
    let source: 'llm' | 'template' = 'llm';

    if (recommendations.length === 0) {
      recommendations = this.buildTemplateRecommendations(gapOutput);
      source = 'template';
      model = null;
    }

    const output: RecommendationStageOutput = {
      schemaVersion: 1,
      recommendations,
      grounding: {
        generated: generated.length,
        accepted: source === 'llm' ? accepted.length : 0,
        dropped: generated.length - accepted.length,
        droppedReasons,
      },
      source,
    };

    return {
      input: {
        sourceStages: [
          RiStage.JOB_EXTRACTION,
          RiStage.RESUME_EXTRACTION,
          RiStage.GAP_DETECTION,
        ],
        promptFile: 'recommendation.md',
        priorityGapsCount: diagnosis.priorityGaps.length,
      },
      output,
      model,
    };
  }

  /** Grounding enforce: descarta itens não rastreáveis. */
  private enforceGrounding(
    items: RecommendationItem[],
    job: JobExtractionOutput,
    resume: ResumeContent,
    jobCorpus: GroundingCorpus,
    resumeCorpus: GroundingCorpus,
  ): { accepted: RecommendationItem[]; droppedReasons: string[] } {
    const requirementIds = new Set(
      job.requirements.map((requirement) => requirement.id),
    );
    const itemIds = new Set(indexResumeItems(resume).map((item) => item.itemId));

    const accepted: RecommendationItem[] = [];
    const droppedReasons: string[] = [];

    for (const item of items) {
      if (!isExcerptGrounded(item.jobExcerpt, jobCorpus).supported) {
        droppedReasons.push('job_excerpt_not_grounded');
        continue;
      }

      if (item.evidenceFound) {
        if (
          !item.resumeExcerpt ||
          !isExcerptGrounded(item.resumeExcerpt, resumeCorpus).supported
        ) {
          droppedReasons.push('resume_excerpt_not_grounded');
          continue;
        }
      }

      if (item.targetItemId && !itemIds.has(item.targetItemId)) {
        droppedReasons.push('target_item_not_found');
        continue;
      }

      if (item.requirementId && !requirementIds.has(item.requirementId)) {
        droppedReasons.push('requirement_not_found');
        continue;
      }

      accepted.push({
        ...item,
        // Sem evidência declarada ⇒ resumeExcerpt não pode vazar.
        resumeExcerpt: item.evidenceFound ? item.resumeExcerpt : null,
      });
    }

    return { accepted, droppedReasons };
  }

  /**
   * Fallback templado dos top gaps determinísticos. `jobExcerpt` usa o texto
   * do requisito (representação estruturada do trecho da vaga) e
   * `evidenceFound: false` declara explicitamente a ausência de evidência.
   */
  private buildTemplateRecommendations(
    gapOutput: GapDetectionStageOutput,
  ): RecommendationItem[] {
    return gapOutput.diagnosis.priorityGaps
      .slice(0, MAX_TEMPLATE_RECOMMENDATIONS)
      .map((gap) => ({
        requirementId: gap.requirementId,
        category: 'missing_skill' as const,
        problem: `A vaga pede "${gap.requirementText}", mas o currículo não apresenta evidência disso.`,
        jobExcerpt: gap.requirementText,
        resumeExcerpt: null,
        evidenceFound: false,
        suggestion:
          'Se você tem essa experiência, adicione uma evidência concreta ao currículo — um resultado, projeto ou contexto em que a aplicou.',
        suggestedText: `${gap.requirementText}: [descreva aqui sua experiência concreta com este requisito]`,
        targetSection: 'experience' as const,
        targetItemId: null,
        impact: gap.severity === 'alta' ? ('alto' as const) : ('medio' as const),
      }));
  }

  private buildUserPrompt(
    rawDescription: string,
    resume: ResumeContent,
    gapLines: string[],
  ): string {
    const itemLines = indexResumeItems(resume).map(
      (item) => `- [${item.itemId}] ${item.text}`,
    );

    return [
      'Job description (verbatim source for jobExcerpt):',
      '---',
      truncateAtSentence(rawDescription, JOB_DESCRIPTION_PROMPT_CAP),
      '---',
      '',
      'Priority gaps of this candidacy:',
      ...(gapLines.length > 0 ? gapLines : ['- (none — focus on weak evidence)']),
      '',
      'Resume items (verbatim source for resumeExcerpt; use the ids for targetItemId):',
      ...itemLines,
      '',
      'Generate the recommendations as specified. Return ONLY the JSON object.',
    ].join('\n');
  }

  private async loadOutput<T>(analysisId: string, stage: RiStage): Promise<T> {
    const run = await this.prisma.analysisStageRun.findUnique({
      where: { analysisId_stage: { analysisId, stage } },
      select: { status: true, output: true },
    });

    if (!run || run.status !== RiStageStatus.COMPLETED || !run.output) {
      throw new StageExecutionError(
        `Estágio ${stage} não está concluído — pré-requisito das recomendações.`,
      );
    }

    return run.output as T;
  }
}
