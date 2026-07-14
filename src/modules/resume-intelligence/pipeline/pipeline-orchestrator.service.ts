import { Injectable, Logger } from '@nestjs/common';
import { Prisma, RiAnalysisStatus, RiStage, RiStageStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { AnalysisFinalizerService } from './analysis-finalizer.service';
import { StageExecutionError } from './errors';
import { EvidenceMatchingStage } from './stages/evidence-matching.stage';
import { GapDetectionStage } from './stages/gap-detection.stage';
import { JobExtractionStage } from './stages/job-extraction.stage';
import { RecommendationStage } from './stages/recommendation.stage';
import { ResumeExtractionStage } from './stages/resume-extraction.stage';
import type { AnalysisRef, RiStageExecutor } from './stages/stage.types';

/**
 * Grafo da Fase A em níveis: estágios do mesmo nível rodam em paralelo;
 * um nível só começa quando o anterior está completo.
 */
const STAGE_LEVELS: RiStage[][] = [
  [RiStage.JOB_EXTRACTION, RiStage.RESUME_EXTRACTION],
  [RiStage.EVIDENCE_MATCHING],
  [RiStage.GAP_DETECTION],
  [RiStage.RECOMMENDATION],
];

type StageOutcome = 'completed' | 'skipped-completed' | 'not-claimed';

/**
 * Orquestrador in-process do pipeline (decisão travada: sem fila/Redis).
 *
 * Propriedades centrais:
 * - **Backend é o orquestrador** — o frontend só cria a análise e faz polling.
 * - **Claim otimista** por estágio (`updateMany WHERE status IN (PENDING,
 *   FAILED)`): kickoffs concorrentes são idempotentes — quem não obtém o
 *   claim aborta em silêncio.
 * - **Retomada grátis**: estágios COMPLETED são pulados; inputs vêm sempre do
 *   estado persistido, nunca de memória — um retry após crash só paga o que
 *   falta.
 * - **Extensível**: novos estágios e novas fontes (LinkedIn/GitHub/Career
 *   Intelligence) entram registrando executores, sem tocar aqui.
 *
 * Ao completar todos os níveis da Fase A, a finalização grava READY +
 * diagnóstico e materializa as recomendações (AnalysisFinalizerService).
 */
@Injectable()
export class PipelineOrchestratorService {
  private readonly logger = new Logger(PipelineOrchestratorService.name);
  private readonly executors: Map<RiStage, RiStageExecutor>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly finalizer: AnalysisFinalizerService,
    jobExtraction: JobExtractionStage,
    resumeExtraction: ResumeExtractionStage,
    evidenceMatching: EvidenceMatchingStage,
    gapDetection: GapDetectionStage,
    recommendation: RecommendationStage,
  ) {
    this.executors = new Map<RiStage, RiStageExecutor>(
      [
        jobExtraction,
        resumeExtraction,
        evidenceMatching,
        gapDetection,
        recommendation,
      ].map((executor) => [executor.stage, executor]),
    );
  }

  /** Dispara o pipeline sem bloquear a resposta HTTP (fire-and-forget). */
  kickoff(analysisId: string): void {
    void this.run(analysisId).catch((error: unknown) => {
      this.logger.error(
        `Pipeline crashed for analysis ${analysisId}: ${
          error instanceof Error ? error.stack ?? error.message : String(error)
        }`,
      );
    });
  }

  async run(analysisId: string): Promise<void> {
    const analysis = await this.prisma.resumeAnalysis.findUnique({
      where: { id: analysisId },
      select: {
        id: true,
        userId: true,
        jobOpportunityId: true,
        resumeDocumentId: true,
        status: true,
      },
    });

    if (!analysis || analysis.status === RiAnalysisStatus.READY) {
      return;
    }

    await this.prisma.resumeAnalysis.update({
      where: { id: analysisId },
      data: { status: RiAnalysisStatus.RUNNING, failedStage: null },
    });

    const ref: AnalysisRef = {
      id: analysis.id,
      userId: analysis.userId,
      jobOpportunityId: analysis.jobOpportunityId,
      resumeDocumentId: analysis.resumeDocumentId,
    };

    for (const level of STAGE_LEVELS) {
      const missingExecutor = level.find((stage) => !this.executors.has(stage));
      if (missingExecutor) {
        this.logger.log(
          `Pipeline paused for analysis ${analysisId} before ${missingExecutor} (estágio entra na E5).`,
        );
        return;
      }

      let outcomes: StageOutcome[];
      try {
        outcomes = await Promise.all(
          level.map((stage) => this.runStage(ref, stage)),
        );
      } catch (error) {
        await this.failAnalysis(analysisId, error);
        return;
      }

      // Alguém mais é dono de um estágio deste nível (kickoff concorrente):
      // este runner aborta em silêncio; o dono continua o pipeline.
      if (outcomes.includes('not-claimed')) {
        this.logger.log(
          `Analysis ${analysisId}: stage owned by a concurrent runner — aborting quietly.`,
        );
        return;
      }
    }

    try {
      await this.finalizer.finalize(analysisId);
    } catch (error) {
      await this.failAnalysis(analysisId, error);
    }
  }

  private async runStage(
    ref: AnalysisRef,
    stage: RiStage,
  ): Promise<StageOutcome> {
    const existing = await this.prisma.analysisStageRun.findUnique({
      where: { analysisId_stage: { analysisId: ref.id, stage } },
      select: { status: true },
    });

    if (existing?.status === RiStageStatus.COMPLETED) {
      return 'skipped-completed';
    }

    const claim = await this.prisma.analysisStageRun.updateMany({
      where: {
        analysisId: ref.id,
        stage,
        status: { in: [RiStageStatus.PENDING, RiStageStatus.FAILED] },
      },
      data: {
        status: RiStageStatus.RUNNING,
        attempt: { increment: 1 },
        startedAt: new Date(),
        errorMessage: null,
      },
    });

    if (claim.count === 0) {
      return 'not-claimed';
    }

    const executor = this.executors.get(stage);
    if (!executor) {
      throw new StageExecutionError(`Executor não registrado para ${stage}.`);
    }

    try {
      const result = await executor.execute(ref);
      await this.prisma.analysisStageRun.update({
        where: { analysisId_stage: { analysisId: ref.id, stage } },
        data: {
          status: RiStageStatus.COMPLETED,
          input: result.input as Prisma.InputJsonValue,
          output: result.output as Prisma.InputJsonValue,
          model: result.model,
          completedAt: new Date(),
        },
      });
      this.logger.log(`Analysis ${ref.id}: stage ${stage} completed.`);
      return 'completed';
    } catch (error) {
      const message =
        error instanceof StageExecutionError
          ? [error.message, error.detail].filter(Boolean).join(' — ')
          : error instanceof Error
            ? error.message
            : String(error);

      await this.prisma.analysisStageRun.update({
        where: { analysisId_stage: { analysisId: ref.id, stage } },
        data: { status: RiStageStatus.FAILED, errorMessage: message.slice(0, 500) },
      });

      throw new StageFailure(stage, message);
    }
  }

  private async failAnalysis(analysisId: string, error: unknown): Promise<void> {
    const failedStage = error instanceof StageFailure ? error.stage : null;
    this.logger.warn(
      `Analysis ${analysisId} failed${failedStage ? ` at ${failedStage}` : ''}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );

    await this.prisma.resumeAnalysis.update({
      where: { id: analysisId },
      data: {
        status: RiAnalysisStatus.FAILED,
        ...(failedStage ? { failedStage } : {}),
      },
    });
  }
}

class StageFailure extends Error {
  constructor(
    readonly stage: RiStage,
    message: string,
  ) {
    super(message);
    this.name = 'StageFailure';
  }
}
