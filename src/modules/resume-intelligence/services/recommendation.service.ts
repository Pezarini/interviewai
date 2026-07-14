import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RiRecommendationDecision } from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { RecommendationDecisionDto } from '../dto/recommendation-decision.dto';

/** Campos expostos ao frontend (tela 7) — nunca o analysisId de outro usuário. */
const RECOMMENDATION_SELECT = {
  id: true,
  order: true,
  category: true,
  problem: true,
  jobExcerpt: true,
  resumeExcerpt: true,
  evidenceFound: true,
  suggestion: true,
  suggestedText: true,
  targetSection: true,
  targetItemId: true,
  impact: true,
  decision: true,
  editedText: true,
  decidedAt: true,
} as const;

/**
 * Decisões do usuário sobre as recomendações (aceitar/editar/ignorar).
 * O usuário sempre controla as mudanças — nada é aplicado automaticamente;
 * o rewrite (RewriteService) só lê ACCEPTED/EDITED.
 */
@Injectable()
export class RecommendationService {
  constructor(private readonly prisma: PrismaService) {}

  /** Recomendações da análise em ordem canônica (tela 7). */
  async list(userId: string, analysisId: string) {
    const analysis = await this.prisma.resumeAnalysis.findFirst({
      where: { id: analysisId, userId },
      select: { id: true },
    });

    if (!analysis) {
      throw new NotFoundException('Analysis not found');
    }

    return this.prisma.resumeRecommendation.findMany({
      where: { analysisId },
      orderBy: { order: 'asc' },
      select: RECOMMENDATION_SELECT,
    });
  }

  /**
   * Registra a decisão. `editedText` é obrigatório sse EDITED e é preservado
   * verbatim (nunca tocado por LLM). Voltar para PENDING desfaz a decisão.
   */
  async decide(
    userId: string,
    recommendationId: string,
    dto: RecommendationDecisionDto,
  ) {
    const recommendation = await this.prisma.resumeRecommendation.findFirst({
      where: { id: recommendationId, analysis: { userId } },
      select: { id: true },
    });

    if (!recommendation) {
      throw new NotFoundException('Recommendation not found');
    }

    const isEdited = dto.decision === RiRecommendationDecision.EDITED;

    if (isEdited && !dto.editedText?.trim()) {
      throw new BadRequestException(
        'editedText é obrigatório quando a decisão é EDITED.',
      );
    }

    return this.prisma.resumeRecommendation.update({
      where: { id: recommendationId },
      data: {
        decision: dto.decision,
        editedText: isEdited ? dto.editedText : null,
        decidedAt:
          dto.decision === RiRecommendationDecision.PENDING ? null : new Date(),
      },
      select: RECOMMENDATION_SELECT,
    });
  }
}
