import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { EVIDENCE_TYPES } from '../pipeline/deterministic/proportionality';
import type { EvidenceType } from '../pipeline/deterministic/proportionality';

/**
 * Investigação de evidência de uma recomendação. `evidenceType` vem do chip do
 * usuário (safety-critical — nunca inferido pelo LLM). `answer` é a conversa
 * curta; `reuseEvidenceId` aponta uma evidência já descoberta (pula a extração);
 * `regenerate` = "pedir alternativa" (re-roda só a geração).
 */
export class SubmitEvidenceDto {
  @IsIn(EVIDENCE_TYPES as unknown as string[])
  evidenceType: EvidenceType;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  answer?: string;

  @IsOptional()
  @IsString()
  @Matches(/^ev-\d+$/, { message: 'reuseEvidenceId inválido.' })
  reuseEvidenceId?: string;

  @IsOptional()
  @IsBoolean()
  regenerate?: boolean;
}
