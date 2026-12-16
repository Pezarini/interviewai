import { z } from 'zod';
import { RI_SENIORITIES, RI_WORK_MODELS } from '../../types/ri-options';

const nullableText = (maxLength: number) =>
  z.preprocess(
    (value) =>
      typeof value === 'string' && value.trim().length > 0
        ? value.trim().slice(0, maxLength)
        : null,
    z.string().min(1).nullable(),
  );

const nullableSlug = (allowed: readonly string[]) =>
  z.preprocess((value) => {
    if (typeof value !== 'string') {
      return null;
    }
    const normalized = value.trim().toLowerCase();
    return allowed.includes(normalized) ? normalized : null;
  }, z.string().nullable());

/**
 * Output contract of the field-suggestion LLM call (tela 3). Every field is
 * nullable by design: an unrecognized value degrades to null instead of
 * failing the request — the user confirms/fills the fields manually.
 */
export const fieldSuggestionSchema = z.object({
  company: nullableText(200),
  roleTitle: nullableText(200),
  seniority: nullableSlug(RI_SENIORITIES),
  workModel: nullableSlug(RI_WORK_MODELS),
  location: nullableText(200),
});

export type SuggestedFields = z.infer<typeof fieldSuggestionSchema>;

export const EMPTY_SUGGESTED_FIELDS: SuggestedFields = {
  company: null,
  roleTitle: null,
  seniority: null,
  workModel: null,
  location: null,
};
