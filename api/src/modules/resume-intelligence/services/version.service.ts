import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  RiAnalysisStatus,
  RiRecommendationDecision,
  RiVersionSource,
} from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  applyRecommendations,
  type ApplicableRecommendation,
} from '../pipeline/deterministic/rewrite-applier';
import { CreateVersionDto } from '../dto/create-version.dto';
import type { ResumeContent } from '../types/resume-content';

export interface VersionSummary {
  id: string;
  versionNumber: number;
  source: RiVersionSource;
  createdAt: Date;
  /** Recomendações efetivamente aplicadas (aceite parcial da revisão). */
  appliedRecommendationIds: string[];
}

export interface VersionListItem {
  id: string;
  versionNumber: number;
  source: RiVersionSource;
  createdAt: Date;
  /** Vaga que originou a versão (null na V1 ORIGINAL). */
  company: string | null;
  roleTitle: string | null;
}

/**
 * Versões imutáveis do currículo (tela 8 → aprovação). Regras de produto:
 * - Nenhuma versão existente é sobrescrita — cada aprovação cria uma versão
 *   nova (V1 ORIGINAL lazy na primeira aprovação; depois V2, V3... lineares),
 *   preservando o histórico completo.
 * - O conteúdo fortalecido é recomputado deterministicamente a partir do
 *   conteúdo ORIGINAL + subconjunto incluído pelo usuário (aceite parcial) —
 *   nunca do output do rewrite em cache, que pode refletir outro subconjunto.
 * - A exportação é responsabilidade da E7 — aqui só se gera e persiste.
 */
@Injectable()
export class VersionService {
  private readonly logger = new Logger(VersionService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Histórico de versões de um documento (tela 9) — nunca expõe o content. */
  async listByDocument(
    userId: string,
    documentId: string,
  ): Promise<VersionListItem[]> {
    const document = await this.prisma.resumeDocument.findFirst({
      where: { id: documentId, userId },
      select: { id: true },
    });

    if (!document) {
      throw new NotFoundException('Resume document not found');
    }

    const versions = await this.prisma.resumeVersion.findMany({
      where: { resumeDocumentId: documentId },
      orderBy: { versionNumber: 'desc' },
      select: {
        id: true,
        versionNumber: true,
        source: true,
        createdAt: true,
        createdFromAnalysis: {
          select: {
            jobOpportunity: { select: { company: true, roleTitle: true } },
          },
        },
      },
    });

    return versions.map((version) => ({
      id: version.id,
      versionNumber: version.versionNumber,
      source: version.source,
      createdAt: version.createdAt,
      company: version.createdFromAnalysis?.jobOpportunity.company ?? null,
      roleTitle: version.createdFromAnalysis?.jobOpportunity.roleTitle ?? null,
    }));
  }

  async create(
    userId: string,
    analysisId: string,
    dto: CreateVersionDto,
  ): Promise<VersionSummary> {
    const analysis = await this.prisma.resumeAnalysis.findFirst({
      where: { id: analysisId, userId },
      select: {
        id: true,
        status: true,
        resumeDocumentId: true,
        resumeDocument: { select: { structuredData: true } },
      },
    });

    if (!analysis) {
      throw new NotFoundException('Analysis not found');
    }

    if (analysis.status !== RiAnalysisStatus.READY) {
      throw new ConflictException(
        'A análise precisa estar concluída antes de aprovar uma versão.',
      );
    }

    const includedIds = [...new Set(dto.includedRecommendationIds)];

    const recommendations = await this.prisma.resumeRecommendation.findMany({
      where: { analysisId, id: { in: includedIds } },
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

    if (recommendations.length !== includedIds.length) {
      throw new BadRequestException(
        'Alguma recomendação incluída não pertence a esta análise.',
      );
    }

    const notDecided = recommendations.filter(
      (item) =>
        item.decision !== RiRecommendationDecision.ACCEPTED &&
        item.decision !== RiRecommendationDecision.EDITED,
    );
    if (notDecided.length > 0) {
      throw new BadRequestException(
        'Só recomendações aceitas ou editadas podem entrar na versão fortalecida.',
      );
    }

    const base = analysis.resumeDocument.structuredData as unknown as
      | ResumeContent
      | null;
    if (!base) {
      throw new ConflictException(
        'Conteúdo estruturado do currículo indisponível para esta análise.',
      );
    }

    const applicable: ApplicableRecommendation[] = recommendations.map(
      (item) => ({
        id: item.id,
        order: item.order,
        targetSection:
          item.targetSection as ApplicableRecommendation['targetSection'],
        targetItemId: item.targetItemId,
        text:
          item.decision === RiRecommendationDecision.EDITED
            ? (item.editedText ?? item.suggestedText)
            : item.suggestedText,
      }),
    );

    const result = applyRecommendations(base, applicable);

    if (result.changes.length === 0) {
      throw new ConflictException(
        'Nenhuma mudança aplicável — os alvos das recomendações incluídas não existem mais no currículo.',
      );
    }

    const strengthened = await this.prisma.$transaction(async (tx) => {
      const latest = await tx.resumeVersion.findFirst({
        where: { resumeDocumentId: analysis.resumeDocumentId },
        orderBy: { versionNumber: 'desc' },
        select: { versionNumber: true },
      });

      let lastNumber = latest?.versionNumber ?? 0;

      // V1 ORIGINAL lazy: criada uma única vez, na primeira aprovação.
      if (!latest) {
        await tx.resumeVersion.create({
          data: {
            userId,
            resumeDocumentId: analysis.resumeDocumentId,
            versionNumber: 1,
            source: RiVersionSource.ORIGINAL,
            content: base as unknown as Prisma.InputJsonValue,
          },
        });
        lastNumber = 1;
      }

      return tx.resumeVersion.create({
        data: {
          userId,
          resumeDocumentId: analysis.resumeDocumentId,
          createdFromAnalysisId: analysisId,
          versionNumber: lastNumber + 1,
          source: RiVersionSource.STRENGTHENED,
          content: result.content as unknown as Prisma.InputJsonValue,
        },
        select: { id: true, versionNumber: true, source: true, createdAt: true },
      });
    });

    this.logger.log(
      `Analysis ${analysisId}: version V${strengthened.versionNumber} created (${result.changes.length} change(s) applied).`,
    );

    return {
      ...strengthened,
      appliedRecommendationIds: result.changes.map(
        (change) => change.recommendationId,
      ),
    };
  }
}
