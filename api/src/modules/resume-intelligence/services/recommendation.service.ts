import {
  BadRequestException,
  ConflictException,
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
  requirementId: true,
  evidenceId: true,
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
   * ACCEPTED exige evidência (do currículo ou investigada) — ver abaixo.
   */
  async decide(
    userId: string,
    recommendationId: string,
    dto: RecommendationDecisionDto,
  ) {
    const recommendation = await this.prisma.resumeRecommendation.findFirst({
      where: { id: recommendationId, analysis: { userId } },
      select: { id: true, evidenceFound: true, evidenceId: true },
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

    // Sem evidência no currículo e sem investigação, o `suggestedText` é texto
    // gerado sobre uma lacuna: aceitá-lo colocaria experiência não comprovada
    // no currículo do usuário. A tela 7 já não oferece "Aceitar" nesse estado —
    // mas a garantia não pode viver só no cliente.
    // EDITED (texto do próprio usuário) e IGNORED seguem permitidos.
    if (
      dto.decision === RiRecommendationDecision.ACCEPTED &&
      !recommendation.evidenceFound &&
      !recommendation.evidenceId
    ) {
      throw new ConflictException(
        'Esta recomendação não tem evidência no seu currículo. Investigue a evidência (ou ignore) antes de aceitar.',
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
