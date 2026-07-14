import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { RiRecommendationDecision } from '@prisma/client';

export class RecommendationDecisionDto {
  @IsEnum(RiRecommendationDecision)
  decision: RiRecommendationDecision;

  /** Obrigatório sse decision = EDITED (validado no service). Verbatim — nunca tocado por LLM. */
  @IsOptional()
  @IsString()
  @MinLength(10)
  @MaxLength(2000)
  editedText?: string;
}
