import {
  IsString,
  IsIn,
  IsOptional,
  IsObject,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ROLE_SLUGS } from '../interviews/catalog/catalog.types';
import type { RoleSlug } from '../interviews/catalog/catalog.types';

export type ProfessionalArea =
  | 'tecnologia'
  | 'saude'
  | 'educacao'
  | 'financas'
  | 'marketing'
  | 'vendas'
  | 'rh'
  | 'juridico'
  | 'engenharia'
  | 'design'
  | 'outro';

export type Seniority =
  | 'junior'
  | 'pleno'
  | 'senior'
  | 'especialista'
  | 'lideranca';

export type InterviewType = 'tecnica' | 'comportamental' | 'ambas';

export type InterviewLanguage = 'pt' | 'en' | 'es';

export type InterviewObjective = 'vaga_real' | 'treino' | 'evolucao';

export class CreateOnboardingDto {
  @IsOptional()
  @IsString()
  @IsIn([
    'tecnologia',
    'saude',
    'educacao',
    'financas',
    'marketing',
    'vendas',
    'rh',
    'juridico',
    'engenharia',
    'design',
    'outro',
  ])
  professional_area?: ProfessionalArea;

  @IsOptional()
  @IsString()
  @MinLength(0)
  @MaxLength(100)
  current_position?: string;

  @IsOptional()
  @IsString()
  @IsIn(ROLE_SLUGS)
  role?: RoleSlug;

  @IsString()
  @IsIn(['junior', 'pleno', 'senior', 'especialista', 'lideranca'])
  seniority: Seniority;

  @IsString()
  @IsIn(['tecnica', 'comportamental', 'ambas'])
  interview_type: InterviewType;

  @IsOptional()
  @IsString()
  @IsIn(['pt', 'en', 'es'])
  interview_language?: InterviewLanguage;

  @IsString()
  @IsIn(['vaga_real', 'treino', 'evolucao'])
  objective: InterviewObjective;

  @IsOptional()
  @IsObject()
  preferences?: Record<string, unknown>;
}
