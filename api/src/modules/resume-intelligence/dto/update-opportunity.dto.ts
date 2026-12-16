import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { RI_SENIORITIES, RI_WORK_MODELS } from '../types/ri-options';

/**
 * Confirms/corrects the optional metadata fields (tela 3). The pasted
 * description itself is immutable — it is the canonical grounding corpus of
 * every analysis created from this opportunity.
 */
export class UpdateOpportunityDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  company?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  roleTitle?: string;

  @IsOptional()
  @IsIn([...RI_SENIORITIES])
  seniority?: string;

  @IsOptional()
  @IsIn([...RI_WORK_MODELS])
  workModel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  location?: string;
}
