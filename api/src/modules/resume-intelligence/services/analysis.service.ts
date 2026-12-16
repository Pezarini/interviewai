import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RiAnalysisStatus, RiStage, RiStageStatus } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { trackEvent } from '../../../common/analytics/track';
import { CreateAnalysisDto } from '../dto/create-analysis.dto';
import { PipelineOrchestratorService } from '../pipeline/pipeline-orchestrator.service';

/**
 * Fase A do pipeline — as 5 etapas automáticas, na ordem exibida pela tela de
 * progresso. RESUME_REWRITE e INTERVIEW_CONTEXT são sob demanda (Fase B) e
 * nunca entram nesta lista.
 */
export const PHASE_A_STAGES: readonly RiStage[] = [
  RiStage.JOB_EXTRACTION,
  RiStage.RESUME_EXTRACTION,
  RiStage.EVIDENCE_MATCHING,
  RiStage.GAP_DETECTION,
  RiStage.RECOMMENDATION,
];

/** RUNNING sem progresso de etapa há mais que isso = pipeline provavelmente morto. */
const STALLED_THRESHOLD_MS = 3 * 60 * 1000;

export interface AnalysisStatusView {
  id: string;
  status: string;
  failedStage: RiStage | null;
  stages: Array<{ stage: RiStage; status: RiStageStatus }>;
  stalled: boolean;
}

@Injectable()
export class AnalysisService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orchestrator: PipelineOrchestratorService,
  ) {}

  /**
   * Cria a análise + as 5 stage rows da Fase A em uma transação e dispara o
   * pipeline em background (fire-and-forget — o frontend acompanha por polling).
   */
  async create(userId: string, dto: CreateAnalysisDto): Promise<{ id: string }> {
    const [opportunity, document] = await Promise.all([
      this.prisma.jobOpportunity.findFirst({
        where: { id: dto.jobOpportunityId, userId },
        select: { id: true },
      }),
      this.prisma.resumeDocument.findFirst({
        where: { id: dto.resumeDocumentId, userId },
        select: { id: true },
      }),
    ]);

    if (!opportunity) {
      throw new NotFoundException('Opportunity not found');
    }

    if (!document) {
      throw new NotFoundException('Resume document not found');
    }

    const analysis = await this.prisma.$transaction(async (tx) => {
      const created = await tx.resumeAnalysis.create({
        data: {
          userId,
          jobOpportunityId: dto.jobOpportunityId,
          resumeDocumentId: dto.resumeDocumentId,
        },
        select: { id: true },
      });

      await tx.analysisStageRun.createMany({
        data: PHASE_A_STAGES.map((stage) => ({
          analysisId: created.id,
          stage,
        })),
      });

      return created;
    });

    trackEvent('analysis.started', userId, { analysisId: analysis.id });

    this.orchestrator.kickoff(analysis.id);

    return { id: analysis.id };
  }

  /**
   * Reseta estágios FAILED (e RUNNING presos — sem progresso há mais que o
   * limiar de stall) para PENDING e re-dispara o pipeline. Estágios COMPLETED
   * são preservados: o retry só paga o que falta.
   */
  async retry(userId: string, id: string): Promise<{ id: string }> {
    const analysis = await this.prisma.resumeAnalysis.findFirst({
      where: { id, userId },
      select: { id: true, status: true },
    });

    if (!analysis) {
      throw new NotFoundException('Analysis not found');
    }

    if (analysis.status === RiAnalysisStatus.READY) {
      throw new ConflictException('Analysis is already complete');
    }

    const stalledBefore = new Date(Date.now() - STALLED_THRESHOLD_MS);

    await this.prisma.analysisStageRun.updateMany({
      where: {
        analysisId: id,
        OR: [
          { status: RiStageStatus.FAILED },
          {
            status: RiStageStatus.RUNNING,
            updatedAt: { lt: stalledBefore },
          },
        ],
      },
      data: { status: RiStageStatus.PENDING },
    });

    this.orchestrator.kickoff(id);

    return { id };
  }

  /** Cards da landing (tela 1) — nunca expõe o diagnosis inteiro. */
  async list(userId: string) {
    const analyses = await this.prisma.resumeAnalysis.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        status: true,
        fitLabel: true,
        createdAt: true,
        completedAt: true,
        jobOpportunity: {
          select: { company: true, roleTitle: true, seniority: true },
        },
        versions: {
          where: { source: 'STRENGTHENED' },
          select: { id: true },
          take: 1,
        },
      },
    });

    return analyses.map((analysis) => ({
      id: analysis.id,
      status: analysis.status,
      fitLabel: analysis.fitLabel,
      roleTitle: analysis.jobOpportunity.roleTitle,
      company: analysis.jobOpportunity.company,
      seniority: analysis.jobOpportunity.seniority,
      createdAt: analysis.createdAt,
      completedAt: analysis.completedAt,
      hasStrengthenedVersion: analysis.versions.length > 0,
    }));
  }

  /** Diagnóstico completo (tela 6). fitScore segue no payload apenas para
   *  preencher o ring — a UI exibe o fitLabel qualitativo (ajuste nº 6). */
  async get(userId: string, id: string) {
    const analysis = await this.prisma.resumeAnalysis.findFirst({
      where: { id, userId },
      select: {
        id: true,
        status: true,
        fitScore: true,
        fitLabel: true,
        diagnosis: true,
        evidenceMemory: true,
        failedStage: true,
        createdAt: true,
        completedAt: true,
        jobOpportunity: {
          select: {
            id: true,
            company: true,
            roleTitle: true,
            seniority: true,
            workModel: true,
            location: true,
          },
        },
        resumeDocument: {
          select: { id: true, fileName: true, createdAt: true },
        },
      },
    });

    if (!analysis) {
      throw new NotFoundException('Analysis not found');
    }

    return analysis;
  }

  async getStatus(userId: string, id: string): Promise<AnalysisStatusView> {
    const analysis = await this.prisma.resumeAnalysis.findFirst({
      where: { id, userId },
      select: {
        id: true,
        status: true,
        failedStage: true,
        stageRuns: {
          select: { stage: true, status: true, updatedAt: true },
        },
      },
    });

    if (!analysis) {
      throw new NotFoundException('Analysis not found');
    }

    const runsByStage = new Map(
      analysis.stageRuns.map((run) => [run.stage, run]),
    );

    const stages = PHASE_A_STAGES.map((stage) => ({
      stage,
      status: runsByStage.get(stage)?.status ?? RiStageStatus.PENDING,
    }));

    const lastProgressAt = analysis.stageRuns.reduce<Date | null>(
      (latest, run) =>
        !latest || run.updatedAt > latest ? run.updatedAt : latest,
      null,
    );

    const stalled =
      analysis.status === 'RUNNING' &&
      lastProgressAt !== null &&
      Date.now() - lastProgressAt.getTime() > STALLED_THRESHOLD_MS;

    return {
      id: analysis.id,
      status: analysis.status,
      failedStage: analysis.failedStage,
      stages,
      stalled,
    };
  }
}
