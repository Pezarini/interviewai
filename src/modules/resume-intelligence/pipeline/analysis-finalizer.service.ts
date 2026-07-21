import { Injectable, Logger } from '@nestjs/common';
import { Prisma, RiAnalysisStatus, RiStage, RiStageStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { trackEvent } from '../../../common/analytics/track';
import { StageExecutionError } from './errors';
import type { GapDetectionStageOutput } from './stages/gap-detection.stage';
import type { RecommendationStageOutput } from './stages/recommendation.stage';

/**
 * Finalização do pipeline (após o último estágio da Fase A): em uma única
 * transação grava READY + fitScore/fitLabel/diagnosis na análise e
 * materializa as linhas de ResumeRecommendation a partir do output
 * persistido do estágio 5.
 *
 * Idempotente: re-execução (retry após crash no meio da finalização) apaga e
 * re-insere as recomendações. Decisões do usuário nunca são perdidas porque o
 * retry é bloqueado (409) quando a análise já está READY.
 */
@Injectable()
export class AnalysisFinalizerService {
  private readonly logger = new Logger(AnalysisFinalizerService.name);

  constructor(private readonly prisma: PrismaService) {}

  async finalize(analysisId: string): Promise<void> {
    const [gapRun, recommendationRun] = await Promise.all([
      this.loadCompletedOutput(analysisId, RiStage.GAP_DETECTION),
      this.loadCompletedOutput(analysisId, RiStage.RECOMMENDATION),
    ]);

    const { diagnosis } = gapRun as GapDetectionStageOutput;
    const { recommendations } = recommendationRun as RecommendationStageOutput;

    const userId = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.resumeAnalysis.update({
        where: { id: analysisId },
        data: {
          status: RiAnalysisStatus.READY,
          fitScore: diagnosis.fitScore,
          fitLabel: diagnosis.fitLabel,
          diagnosis: diagnosis as unknown as Prisma.InputJsonValue,
          failedStage: null,
          completedAt: new Date(),
        },
        select: { userId: true },
      });

      await tx.resumeRecommendation.deleteMany({ where: { analysisId } });

      await tx.resumeRecommendation.createMany({
        data: recommendations.map((item, index) => ({
          analysisId,
          order: index + 1,
          requirementId: item.requirementId,
          category: item.category,
          problem: item.problem,
          jobExcerpt: item.jobExcerpt,
          resumeExcerpt: item.resumeExcerpt,
          evidenceFound: item.evidenceFound,
          suggestion: item.suggestion,
          suggestedText: item.suggestedText,
          targetSection: item.targetSection,
          targetItemId: item.targetItemId,
          impact: item.impact,
        })),
      });

      return updated.userId;
    });

    // Emitido só após o commit: uma transação revertida não gera evento.
    trackEvent('analysis.completed', userId, {
      analysisId,
      fitLabel: diagnosis.fitLabel,
      recommendations: recommendations.length,
    });

    this.logger.log(
      `Analysis ${analysisId} finalized: READY, fitLabel=${diagnosis.fitLabel}, ${recommendations.length} recommendations.`,
    );
  }

  private async loadCompletedOutput(
    analysisId: string,
    stage: RiStage,
  ): Promise<unknown> {
    const run = await this.prisma.analysisStageRun.findUnique({
      where: { analysisId_stage: { analysisId, stage } },
      select: { status: true, output: true },
    });

    if (!run || run.status !== RiStageStatus.COMPLETED || !run.output) {
      throw new StageExecutionError(
        `Estágio ${stage} não está concluído — pré-requisito da finalização.`,
      );
    }

    return run.output;
  }
}
