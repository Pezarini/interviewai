import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RiStage, RiStageStatus } from '@prisma/client';
import { PrismaService } from '../../../../prisma/prisma.service';
import type { ResumeContent } from '../../types/resume-content';
import {
  buildGroundingCorpus,
  isExcerptGrounded,
} from '../deterministic/excerpt-grounding';
import {
  EvidenceMatch,
  indexResumeItems,
  matchEvidence,
} from '../deterministic/evidence-matcher';
import { StageExecutionError } from '../errors';
import { RiLlmService } from '../ri-llm.service';
import { RiPromptLoaderService } from '../ri-prompt-loader.service';
import { evidenceAssistSchema } from '../schemas/evidence-assist.schema';
import type { JobExtractionOutput } from '../schemas/job-extraction.schema';
import type { ResumeExtractionStageOutput } from './resume-extraction.stage';
import type { AnalysisRef, RiStageExecutor, StageRunResult } from './stage.types';

export interface EvidenceMatchingStageOutput {
  schemaVersion: 1;
  matches: EvidenceMatch[];
  assist: {
    enabled: boolean;
    ran: boolean;
    claimsAccepted: number;
    claimsRejected: number;
  };
}

/**
 * Estágio 3 — EVIDENCE_MATCHING (núcleo determinístico + assist LLM opcional).
 *
 * O núcleo (evidence-matcher.ts, puro) cruza keywords dos requisitos com os
 * itens do currículo. O assist LLM (RI_EVIDENCE_LLM_ASSIST, default on) roda
 * APENAS para requisitos `missing` e cada claim é re-verificado
 * deterministicamente (itemId existe + excerpt grounded no texto bruto);
 * claim aceito eleva o requisito a `partial` com source 'llm_assist'. Falha
 * do assist nunca falha o estágio (degrada para determinístico puro).
 *
 * Inputs vêm sempre do banco: outputs persistidos dos estágios 1 e 2.
 */
@Injectable()
export class EvidenceMatchingStage implements RiStageExecutor {
  readonly stage = RiStage.EVIDENCE_MATCHING;
  private readonly logger = new Logger(EvidenceMatchingStage.name);
  private readonly assistEnabled: boolean;

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: RiLlmService,
    private readonly promptLoader: RiPromptLoaderService,
    configService: ConfigService,
  ) {
    this.assistEnabled =
      (configService.get<string>('RI_EVIDENCE_LLM_ASSIST') || 'on') !== 'off';
  }

  async execute(analysis: AnalysisRef): Promise<StageRunResult> {
    const [jobRun, resumeRun, document] = await Promise.all([
      this.loadCompletedStageOutput(analysis.id, RiStage.JOB_EXTRACTION),
      this.loadCompletedStageOutput(analysis.id, RiStage.RESUME_EXTRACTION),
      this.prisma.resumeDocument.findUnique({
        where: { id: analysis.resumeDocumentId },
        select: { rawText: true },
      }),
    ]);

    const job = jobRun as JobExtractionOutput;
    const resume = (resumeRun as ResumeExtractionStageOutput).content;

    if (!document) {
      throw new StageExecutionError('Documento de currículo não encontrado.');
    }

    const matches = matchEvidence(job.requirements, resume);

    let assistRan = false;
    let claimsAccepted = 0;
    let claimsRejected = 0;

    const missing = matches.filter((match) => match.status === 'missing');
    if (this.assistEnabled && this.llm.hasApiKey && missing.length > 0) {
      try {
        const result = await this.runAssist(job, resume, missing, document.rawText);
        assistRan = true;
        claimsAccepted = result.accepted;
        claimsRejected = result.rejected;
      } catch (error) {
        this.logger.warn(
          `Evidence assist failed (degrading to deterministic-only): ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    const output: EvidenceMatchingStageOutput = {
      schemaVersion: 1,
      matches,
      assist: {
        enabled: this.assistEnabled,
        ran: assistRan,
        claimsAccepted,
        claimsRejected,
      },
    };

    return {
      input: {
        sourceStages: [RiStage.JOB_EXTRACTION, RiStage.RESUME_EXTRACTION],
        requirementsCount: job.requirements.length,
        resumeItemsCount: indexResumeItems(resume).length,
        assistEnabled: this.assistEnabled,
      },
      output,
      // Regra 3 (modelo utilizado): o núcleo é determinístico; o modelo só é
      // registrado quando o assist LLM de fato rodou.
      model: assistRan ? this.llm.model : null,
    };
  }

  private async loadCompletedStageOutput(
    analysisId: string,
    stage: RiStage,
  ): Promise<unknown> {
    const run = await this.prisma.analysisStageRun.findUnique({
      where: { analysisId_stage: { analysisId, stage } },
      select: { status: true, output: true },
    });

    if (!run || run.status !== RiStageStatus.COMPLETED || !run.output) {
      throw new StageExecutionError(
        `Estágio ${stage} não está concluído — pré-requisito do cruzamento de evidências.`,
      );
    }

    return run.output;
  }

  private async runAssist(
    job: JobExtractionOutput,
    resume: ResumeContent,
    missing: EvidenceMatch[],
    rawText: string,
  ): Promise<{ accepted: number; rejected: number }> {
    const missingIds = new Set(missing.map((match) => match.requirementId));
    const missingRequirements = job.requirements.filter((requirement) =>
      missingIds.has(requirement.id),
    );

    const items = indexResumeItems(resume);
    const itemsById = new Map(items.map((item) => [item.itemId, item]));

    const { data } = await this.llm.requestValidated({
      schema: evidenceAssistSchema,
      systemPrompt: this.promptLoader.loadWithGuardrails('evidence-assist.md'),
      userPrompt: [
        'Unmatched job requirements:',
        ...missingRequirements.map(
          (requirement) => `- [${requirement.id}] ${requirement.text}`,
        ),
        '',
        'Indexed resume items:',
        ...items.map((item) => `- [${item.itemId}] ${item.text}`),
        '',
        'Return ONLY the JSON object with your claims (empty array if none).',
      ].join('\n'),
      temperature: 0.1,
      maxTokens: 800,
    });

    const corpus = buildGroundingCorpus(rawText);
    const matchByRequirement = new Map(
      missing.map((match) => [match.requirementId, match]),
    );

    let accepted = 0;
    let rejected = 0;

    for (const claim of data.claims) {
      const match = matchByRequirement.get(claim.requirementId);
      const item = itemsById.get(claim.itemId);
      const grounded =
        !!item && isExcerptGrounded(claim.excerpt, corpus).supported;

      // Verificação determinística obrigatória: requisito era mesmo missing,
      // o item existe e o excerpt está no texto bruto do currículo.
      if (!match || !item || !grounded || match.status !== 'missing') {
        rejected += 1;
        continue;
      }

      match.status = 'partial';
      match.resumeRefs.push({
        itemId: claim.itemId,
        excerpt: claim.excerpt,
        source: 'llm_assist',
      });
      accepted += 1;
    }

    return { accepted, rejected };
  }
}
