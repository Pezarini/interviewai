/**
 * Text normalization shared by every deterministic matcher in the Resume
 * Intelligence pipeline. Source-agnostic on purpose: the same primitives will
 * serve LinkedIn/GitHub/Career Intelligence corpora later.
 *
 * Mirrors the approach of src/modules/ai/feedback-grounding.ts — intentionally
 * "dumb": no NLP, no embeddings, no external libraries.
 */

/** Minimum token length to be considered "significant" for overlap matching. */
export const MIN_TOKEN_LEN = 4;

/** Lowercase, strip diacritics, collapse non-alphanumeric to single spaces. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Significant tokens (>= MIN_TOKEN_LEN chars) from a normalized string. */
export function tokenizeText(text: string): string[] {
  return normalizeText(text)
    .split(' ')
    .filter((word) => word.length >= MIN_TOKEN_LEN);
}

/**
 * Truncates text to a maximum length, preferring a sentence boundary near the
 * cap so LLM inputs do not end mid-word. Used by the per-stage cost controls.
 */
export function truncateAtSentence(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  const slice = text.slice(0, maxLength);
  const lastSentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('.\n'),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
  );

  // Only honor the boundary when it does not throw away too much context
  // (keep at least half of the cap).
  if (lastSentenceEnd >= maxLength * 0.5) {
    return slice.slice(0, lastSentenceEnd + 1);
  }

  return slice;
}
