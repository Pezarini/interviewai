import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  JOB_DESCRIPTION_MAX_LENGTH,
  JOB_DESCRIPTION_MIN_LENGTH,
  RI_SENIORITIES,
  RI_WORK_MODELS,
} from '../types/ri-options';

export class CreateOpportunityDto {
  @IsString()
  @MinLength(JOB_DESCRIPTION_MIN_LENGTH)
  @MaxLength(JOB_DESCRIPTION_MAX_LENGTH)
  description: string;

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
