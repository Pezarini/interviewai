import { z } from 'zod';
import { normalizeText } from '../deterministic/text-normalizer';
import { RI_SENIORITIES, RI_WORK_MODELS } from '../../types/ri-options';

const nullableSlug = (allowed: readonly string[]) =>
  z.preprocess((value) => {
    if (typeof value !== 'string') return null;
    const normalized = value.trim().toLowerCase();
    return allowed.includes(normalized) ? normalized : null;
  }, z.string().nullable());

const nullableText = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim().length > 0 ? value.trim() : null,
  z.string().nullable(),
);

export const REQUIREMENT_KINDS = ['must', 'nice'] as const;
export const REQUIREMENT_CATEGORIES = [
  'hard_skill',
  'soft_skill',
  'experience',
  'education',
  'language',
  'other',
] as const;

const requirementSchema = z.object({
  text: z.string().min(5),
  kind: z.enum(REQUIREMENT_KINDS),
  category: z.enum(REQUIREMENT_CATEGORIES),
  keywords: z.array(z.string().min(1)).min(1).max(10),
});

/**
 * Contrato do agente Job Extraction (estágio 1). O modelo NÃO emite ids —
 * eles são atribuídos deterministicamente por índice após a deduplicação.
 */
export const jobExtractionSchema = z.object({
  schemaVersion: z.literal(1),
  company: nullableText,
  roleTitle: z.string().min(2),
  seniority: nullableSlug(RI_SENIORITIES),
  workModel: nullableSlug(RI_WORK_MODELS),
  location: nullableText,
  requirements: z.array(requirementSchema).min(1).max(25),
  responsibilities: z.array(z.string().min(3)).max(15).default([]),
});

export type JobExtractionRaw = z.infer<typeof jobExtractionSchema>;

export interface JobRequirement {
  id: string;
  text: string;
  kind: (typeof REQUIREMENT_KINDS)[number];
  category: (typeof REQUIREMENT_CATEGORIES)[number];
  keywords: string[];
}

export interface JobExtractionOutput {
  schemaVersion: 1;
  company: string | null;
  roleTitle: string;
  seniority: string | null;
  workModel: string | null;
  location: string | null;
  requirements: JobRequirement[];
  responsibilities: string[];
}

/**
 * Pós-processamento determinístico: deduplica requisitos por texto
 * normalizado e atribui ids estáveis `req-1..n` na ordem de chegada.
 */
export function finalizeJobExtraction(raw: JobExtractionRaw): JobExtractionOutput {
  const seen = new Set<string>();
  const requirements: JobRequirement[] = [];

  for (const requirement of raw.requirements) {
    const key = normalizeText(requirement.text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    requirements.push({
      id: `req-${requirements.length + 1}`,
      text: requirement.text.trim(),
      kind: requirement.kind,
      category: requirement.category,
      keywords: requirement.keywords.map((keyword) => keyword.trim()).filter(Boolean),
    });
  }

  return {
    schemaVersion: 1,
    company: raw.company,
    roleTitle: raw.roleTitle.trim(),
    seniority: raw.seniority,
    workModel: raw.workModel,
    location: raw.location,
    requirements,
    responsibilities: raw.responsibilities.map((item) => item.trim()).filter(Boolean),
  };
}
