import {
  IsString,
  IsNotEmpty,
  IsIn,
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
  @IsString()
  @IsNotEmpty()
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
  professional_area: ProfessionalArea;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(100)
  current_position: string;

  @IsString()
  @IsNotEmpty()
  @IsIn(ROLE_SLUGS)
  role: RoleSlug;

  @IsString()
  @IsNotEmpty()
  @IsIn(['junior', 'pleno', 'senior', 'especialista', 'lideranca'])
  seniority: Seniority;

  @IsString()
  @IsNotEmpty()
  @IsIn(['tecnica', 'comportamental', 'ambas'])
  interview_type: InterviewType;

  @IsString()
  @IsNotEmpty()
  @IsIn(['pt', 'en', 'es'])
  interview_language: InterviewLanguage;

  @IsString()
  @IsNotEmpty()
  @IsIn(['vaga_real', 'treino', 'evolucao'])
  objective: InterviewObjective;
}
