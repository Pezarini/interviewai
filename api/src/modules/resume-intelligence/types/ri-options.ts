import type { Seniority } from '../../interviews/catalog/catalog.types';

/** Seniority slugs reused from the interview role catalog (single vocabulary). */
export const RI_SENIORITIES: readonly Seniority[] = [
  'junior',
  'pleno',
  'senior',
  'especialista',
  'lideranca',
];

export const RI_WORK_MODELS = ['remoto', 'hibrido', 'presencial'] as const;
export type RiWorkModel = (typeof RI_WORK_MODELS)[number];

export const JOB_DESCRIPTION_MIN_LENGTH = 50;
export const JOB_DESCRIPTION_MAX_LENGTH = 30_000;

/** Truncation cap applied before sending the description to the LLM. */
export const JOB_DESCRIPTION_PROMPT_CAP = 12_000;
