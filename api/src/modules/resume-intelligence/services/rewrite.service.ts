import { createHash } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  RiAnalysisStatus,
  RiRecommendationDecision,
  RiStage,
  RiStageStatus,
} from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  applyRecommendations,
  type ApplicableRecommendation,
  type RewriteChange,
  type SkippedRecommendation,
} from '../pipeline/deterministic/rewrite-applier';
import type { ResumeContent } from '../types/resume-content';

export interface RewriteView {
  analysisId: string;
  decisionsHash: string;
  changes: RewriteChange[];
  skipped: SkippedRecommendation[];
}

interface RewriteStageOutput {
  schemaVersion: 1;
  content: ResumeContent;
  changes: RewriteChange[];
  skipped: SkippedRecommendation[];
}

interface RewriteStageInput {
  schemaVersion: 1;
  decisionsHash: string;
  baseSource: 'document.structuredData';
  appliedRecommendationIds: string[];
}

type ApplicableRow = {
  id: string;
  order: number;
  targetSection: string;
  targetItemId: string | null;
  suggestedText: string;
  decision: RiRecommendationDecision;
  editedText: string | null;
};

/**
 * Estágio RESUME_REWRITE (Fase B, sob demanda — tela 8). 100% determinístico:
 * aplica ACCEPTED (suggestedText) e EDITED (editedText verbatim) sobre o
 * conteúdo ORIGINAL do currículo; itens ignorados nunca são tocados.
 *
 * Idempotente por hash das decisões: o resultado persistido só é recomputado
 * quando o conjunto de decisões muda. A base é sempre o conteúdo original
 * (`ResumeDocument.structuredData`) — os alvos das recomendações apontam para
 * ids da extração original; re-aplicar sobre uma versão fortalecida duplicaria
 * anexos. Persistido como stage run (status/input/output/attempts/timestamps;
 * model null — nenhum LLM).
 */
@Injectable()
export class RewriteService {
  private readonly logger = new Logger(RewriteService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Roda (ou reaproveita) o rewrite. 409 quando a análise não está READY ou não há decisões aplicáveis. */
  async run(userId: string, analysisId: string): Promise<RewriteView> {
    const { analysis, applicable } = await this.loadContext(userId, analysisId);

    if (applicable.length === 0) {
      throw new ConflictException(
        'Nenhuma recomendação aceita ou editada — decida pelo menos uma antes de revisar.',
      );
    }

    const decisionsHash = this.hashDecisions(applicable);

    const existing = await this.prisma.analysisStageRun.findUnique({
      where: {
        analysisId_stage: { analysisId, stage: RiStage.RESUME_REWRITE },
      },
      select: { status: true, input: true, output: true },
    });

    if (
      existing?.status === RiStageStatus.COMPLETED &&
      (existing.input as unknown as RewriteStageInput | null)?.decisionsHash ===
        decisionsHash
    ) {
      const output = existing.output as unknown as RewriteStageOutput;
      return {
        analysisId,
        decisionsHash,
        changes: output.changes,
        skipped: output.skipped,
      };
    }

    const base = analysis.resumeDocument.structuredData as unknown as
      | ResumeContent
      | null;

    if (!base) {
      // READY garante RESUME_EXTRACTION concluída com side-write do cache.
      throw new ConflictException(
        'Conteúdo estruturado do currículo indisponível para esta análise.',
      );
    }

    const result = applyRecommendations(base, this.toApplicable(applicable));

    const input: RewriteStageInput = {
      schemaVersion: 1,
      decisionsHash,
      baseSource: 'document.structuredData',
      appliedRecommendationIds: result.changes.map(
        (change) => change.recommendationId,
      ),
    };
    const output: RewriteStageOutput = {
      schemaVersion: 1,
      content: result.content,
      changes: result.changes,
      skipped: result.skipped,
    };

    const now = new Date();
    await this.prisma.analysisStageRun.upsert({
      where: {
        analysisId_stage: { analysisId, stage: RiStage.RESUME_REWRITE },
      },
      create: {
        analysisId,
        stage: RiStage.RESUME_REWRITE,
        status: RiStageStatus.COMPLETED,
        attempt: 1,
        input: input as unknown as Prisma.InputJsonValue,
        output: output as unknown as Prisma.InputJsonValue,
        model: null,
        startedAt: now,
        completedAt: now,
      },
      update: {
        status: RiStageStatus.COMPLETED,
        attempt: { increment: 1 },
        input: input as unknown as Prisma.InputJsonValue,
        output: output as unknown as Prisma.InputJsonValue,
        model: null,
        errorMessage: null,
        startedAt: now,
        completedAt: now,
      },
    });

    this.logger.log(
      `Analysis ${analysisId}: rewrite applied ${result.changes.length} change(s), ${result.skipped.length} skipped.`,
    );

    return {
      analysisId,
      decisionsHash,
      changes: result.changes,
      skipped: result.skipped,
    };
  }

  /** Resultado persistido (re-render da tela 8) — 404 se o rewrite nunca rodou. */
  async get(userId: string, analysisId: string): Promise<RewriteView & { stale: boolean }> {
    const { applicable } = await this.loadContext(userId, analysisId);

    const run = await this.prisma.analysisStageRun.findUnique({
      where: {
        analysisId_stage: { analysisId, stage: RiStage.RESUME_REWRITE },
      },
      select: { status: true, input: true, output: true },
    });

    if (run?.status !== RiStageStatus.COMPLETED || !run.output) {
      throw new NotFoundException('Rewrite not generated yet');
    }

    const input = run.input as unknown as RewriteStageInput;
    const output = run.output as unknown as RewriteStageOutput;

    return {
      analysisId,
      decisionsHash: input.decisionsHash,
      changes: output.changes,
      skipped: output.skipped,
      stale: input.decisionsHash !== this.hashDecisions(applicable),
    };
  }

  private async loadContext(userId: string, analysisId: string) {
    const analysis = await this.prisma.resumeAnalysis.findFirst({
      where: { id: analysisId, userId },
      select: {
        id: true,
        status: true,
        resumeDocument: { select: { structuredData: true } },
      },
    });

    if (!analysis) {
      throw new NotFoundException('Analysis not found');
    }

    if (analysis.status !== RiAnalysisStatus.READY) {
      throw new ConflictException(
        'A análise precisa estar concluída antes do fortalecimento.',
      );
    }

    const applicable = await this.prisma.resumeRecommendation.findMany({
      where: {
        analysisId,
        decision: {
          in: [
            RiRecommendationDecision.ACCEPTED,
            RiRecommendationDecision.EDITED,
          ],
        },
      },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        order: true,
        targetSection: true,
        targetItemId: true,
        suggestedText: true,
        decision: true,
        editedText: true,
      },
    });

    return { analysis, applicable };
  }

  /**
   * Hash canônico do conjunto de decisões aplicáveis. Sensível a conteúdo:
   * `suggestedText` entra no hash porque deixou de ser imutável — a
   * investigação de evidências regenera o `suggestedText` de uma recomendação,
   * e a revisão/versão em cache precisa recomputar quando ele muda (FURO 1).
   * `editedText` entra porque é o texto aplicado quando EDITED.
   */
  private hashDecisions(applicable: ApplicableRow[]): string {
    const canonical = applicable.map((row) => [
      row.id,
      row.decision,
      row.suggestedText,
      row.decision === RiRecommendationDecision.EDITED ? row.editedText : null,
    ]);
    return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
  }

  private toApplicable(rows: ApplicableRow[]): ApplicableRecommendation[] {
    return rows
      .filter(
        (row) =>
          row.decision !== RiRecommendationDecision.EDITED ||
          Boolean(row.editedText?.trim()),
      )
      .map((row) => ({
        id: row.id,
        order: row.order,
        targetSection: row.targetSection as ApplicableRecommendation['targetSection'],
        targetItemId: row.targetItemId,
        text:
          row.decision === RiRecommendationDecision.EDITED
            ? (row.editedText as string)
            : row.suggestedText,
      }));
  }
}
