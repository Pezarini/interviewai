import { normalizeText, tokenizeText } from './text-normalizer';

/**
 * Deterministic excerpt-vs-corpus grounding. Pure and source-agnostic: the
 * corpus can be a job description, a resume raw text or — later — a LinkedIn
 * profile or GitHub README. Template: src/modules/ai/feedback-grounding.ts.
 *
 * Level 1: the normalized excerpt is a substring of the normalized corpus.
 * Level 2: >= MATCH_THRESHOLD of the excerpt's significant tokens appear in
 * the corpus (tolerates punctuation/word-order drift and PDF text scrambling).
 */

/** Share of an excerpt's significant tokens that must appear in the corpus. */
export const MATCH_THRESHOLD = 0.7;

export type ExcerptGroundingReason =
  | 'exact'
  | 'fuzzy'
  | 'not_found'
  | 'empty_excerpt'
  | 'too_short';

export interface ExcerptGroundingResult {
  supported: boolean;
  reason: ExcerptGroundingReason;
}

/**
 * Pre-processed corpus so callers grounding many excerpts against the same
 * text pay normalization/tokenization once.
 */
export interface GroundingCorpus {
  normalized: string;
  tokens: Set<string>;
}

export function buildGroundingCorpus(text: string): GroundingCorpus {
  return {
    normalized: normalizeText(text),
    tokens: new Set(tokenizeText(text)),
  };
}

export function isExcerptGrounded(
  excerpt: string,
  corpus: GroundingCorpus,
): ExcerptGroundingResult {
  const normalizedExcerpt = normalizeText(excerpt);
  if (!normalizedExcerpt) {
    return { supported: false, reason: 'empty_excerpt' };
  }

  if (corpus.normalized.includes(normalizedExcerpt)) {
    return { supported: true, reason: 'exact' };
  }

  const excerptTokens = tokenizeText(excerpt);
  if (excerptTokens.length === 0) {
    return { supported: false, reason: 'too_short' };
  }

  const matched = excerptTokens.filter((token) => corpus.tokens.has(token)).length;
  const ratio = matched / excerptTokens.length;
  return ratio >= MATCH_THRESHOLD
    ? { supported: true, reason: 'fuzzy' }
    : { supported: false, reason: 'not_found' };
}
