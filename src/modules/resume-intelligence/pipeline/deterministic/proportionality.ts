import { normalizeText } from './text-normalizer';

/**
 * Deterministic proportionality rules for the evidence investigation. The user
 * always classifies the strength of their evidence (the chip); this maps that
 * type to (a) the resume section the new evidence may enter and (b) a
 * conservative denylist of force/scope phrases that would over-state weak
 * evidence. This is the SECONDARY anti-exaggeration defense — the primary one
 * is prose-grounding (prose-grounding.ts). Pure, no LLM.
 */

export const EVIDENCE_TYPES = [
  'professional',
  'freelance',
  'personal_project',
  'open_source',
  'academic_project',
  'certification',
  'course',
  'theoretical',
  'none',
] as const;

export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export function isEvidenceType(value: unknown): value is EvidenceType {
  return (
    typeof value === 'string' &&
    (EVIDENCE_TYPES as readonly string[]).includes(value)
  );
}

/** Sections the deterministic rewrite-applier can write (see rewrite-applier.ts). */
export const WRITABLE_SECTIONS = [
  'summary',
  'skills',
  'experience',
  'projects',
] as const;

export type WritableSection = (typeof WRITABLE_SECTIONS)[number];

/**
 * Section a given evidence type may enter (MVP: only writable sections).
 * `none` has no target — the gap cannot be closed by text.
 * - professional/freelance → experience (freelance flagged in copy, never a job)
 * - project-like → projects (never "emprego")
 * - certification/course/theoretical → skills (never "experiência")
 */
const SECTION_BY_TYPE: Record<EvidenceType, WritableSection | null> = {
  professional: 'experience',
  freelance: 'experience',
  open_source: 'projects',
  personal_project: 'projects',
  academic_project: 'projects',
  certification: 'skills',
  course: 'skills',
  theoretical: 'skills',
  none: null,
};

export function sectionForEvidenceType(type: EvidenceType): WritableSection | null {
  return SECTION_BY_TYPE[type];
}

/**
 * When the evidence targets the `projects` section, the recommendation's
 * `suggestedText` encodes `"<projectName> — <description>"` with this separator
 * so the deterministic rewrite-applier (Fase 4) can split it into a
 * ResumeContentProject `{ name, description }` without a new column.
 */
export const PROJECT_TEXT_SEPARATOR = ' — ';

export function isResolvableType(type: EvidenceType): boolean {
  return SECTION_BY_TYPE[type] !== null;
}

// Force/scope phrases (normalized) forbidden for evidence weaker than a job.
const FORBIDDEN_EMPLOYMENT_CLAIMS = [
  'experiencia profissional',
  'trabalhei como',
  'trabalhei na empresa',
  'atuei como',
  'no cargo de',
  'como funcionario',
  'em regime clt',
  'fui contratado',
];

// Everything above PLUS achievement/scale language, for the weakest evidence.
const FORBIDDEN_STRONG_CLAIMS = [
  ...FORBIDDEN_EMPLOYMENT_CLAIMS,
  'anos de experiencia',
  'em producao',
  'liderei',
  'liderou a equipe',
  'gerenciei a equipe',
  'gerenciei equipe',
];

const FORBIDDEN_BY_TYPE: Record<EvidenceType, string[]> = {
  professional: [],
  freelance: [],
  open_source: FORBIDDEN_EMPLOYMENT_CLAIMS,
  personal_project: FORBIDDEN_EMPLOYMENT_CLAIMS,
  academic_project: FORBIDDEN_EMPLOYMENT_CLAIMS,
  certification: FORBIDDEN_STRONG_CLAIMS,
  course: FORBIDDEN_STRONG_CLAIMS,
  theoretical: FORBIDDEN_STRONG_CLAIMS,
  none: FORBIDDEN_STRONG_CLAIMS,
};

/**
 * Returns the first forbidden force phrase found in the text for the given
 * evidence type, or null when the text stays within the allowed strength.
 */
export function findProportionalityViolation(
  text: string,
  type: EvidenceType,
): string | null {
  const normalized = normalizeText(text);
  for (const phrase of FORBIDDEN_BY_TYPE[type]) {
    if (normalized.includes(normalizeText(phrase))) {
      return phrase;
    }
  }
  return null;
}
