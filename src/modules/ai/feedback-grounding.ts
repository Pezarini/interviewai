import { FeedbackQualitative } from './ai.types';

/**
 * Deterministic grounding check for the qualitative feedback (Phase 1 — shadow).
 *
 * Pure, dependency-free. It does NOT mutate the feedback and does NOT decide what
 * to show: it only reports, per item, whether the cited evidence is actually
 * present in the CANDIDATE's own answers, and whether each theme verdict refers
 * to a theme that was really in the interview plan.
 *
 * The corpus is built from the candidate answers ONLY — never from the
 * interviewer questions or the scenario — so a quote that was actually part of a
 * question (and not said by the candidate) is correctly flagged as unsupported.
 *
 * Matching is intentionally dumb: normalized substring first, then a token
 * overlap fallback. No NLP, no embeddings, no external libraries.
 */

/** Minimum token length to be considered "significant" for overlap matching. */
const MIN_TOKEN_LEN = 4;
/** Share of a quote's significant tokens that must appear in the corpus. */
const MATCH_THRESHOLD = 0.7;
/** How much of the title/theme we keep in the report (for compact logs). */
const TITLE_LOG_LEN = 60;

export type GroundingMode = 'off' | 'shadow';

export type GroundingReason =
  | 'exact'
  | 'fuzzy'
  | 'quote_missing'
  | 'no_quote'
  | 'quote_too_short'
  | 'theme_not_in_plan';

export interface GroundingInput {
  /** turns[].answer for answered turns. NEVER the interviewer questions. */
  candidateAnswers: string[];
  /** Theme labels from the interview plan. */
  allowedThemes: string[];
  qualitative: FeedbackQualitative;
}

export interface GroundingItemResult {
  section: 'strength' | 'growthArea' | 'themeVerdict';
  index: number;
  title: string;
  supported: boolean;
  reason: GroundingReason;
}

export interface GroundingReport {
  totalItems: number;
  unsupportedCount: number;
  results: GroundingItemResult[];
}

/** Lowercase, strip diacritics, collapse non-alphanumeric to single spaces. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Significant tokens (>= MIN_TOKEN_LEN chars) from a normalized string. */
export function tokenize(text: string): string[] {
  return normalize(text)
    .split(' ')
    .filter((word) => word.length >= MIN_TOKEN_LEN);
}

function isQuoteSupported(
  quote: string,
  corpusNorm: string,
  corpusTokens: Set<string>,
): { supported: boolean; reason: GroundingReason } {
  const normalizedQuote = normalize(quote);
  if (!normalizedQuote) {
    return { supported: false, reason: 'no_quote' };
  }

  // Level 1: exact verbatim quote survives normalization as a substring.
  if (corpusNorm.includes(normalizedQuote)) {
    return { supported: true, reason: 'exact' };
  }

  // Level 2: token overlap tolerates minor punctuation/word-order/typo drift.
  const quoteTokens = tokenize(quote);
  if (quoteTokens.length === 0) {
    return { supported: false, reason: 'quote_too_short' };
  }
  const matched = quoteTokens.filter((token) => corpusTokens.has(token)).length;
  const ratio = matched / quoteTokens.length;
  return ratio >= MATCH_THRESHOLD
    ? { supported: true, reason: 'fuzzy' }
    : { supported: false, reason: 'quote_missing' };
}

function isThemeAllowed(theme: string, allowedThemesNorm: Set<string>): boolean {
  return allowedThemesNorm.has(normalize(theme));
}

function truncate(text: string): string {
  return text.length > TITLE_LOG_LEN ? `${text.slice(0, TITLE_LOG_LEN)}…` : text;
}

/**
 * Runs the grounding check over a parsed qualitative feedback. Returns a report
 * only — the caller decides what to do with it (Phase 1 just logs it).
 */
export function checkFeedbackGrounding(input: GroundingInput): GroundingReport {
  const corpus = input.candidateAnswers.join(' ');
  const corpusNorm = normalize(corpus);
  const corpusTokens = new Set(tokenize(corpus));
  const allowedThemesNorm = new Set(
    input.allowedThemes.map((theme) => normalize(theme)),
  );

  const results: GroundingItemResult[] = [];

  input.qualitative.strengths.forEach((strength, index) => {
    const { supported, reason } = isQuoteSupported(
      strength.evidence,
      corpusNorm,
      corpusTokens,
    );
    results.push({
      section: 'strength',
      index,
      title: truncate(strength.title),
      supported,
      reason,
    });
  });

  input.qualitative.growthAreas.forEach((growthArea, index) => {
    const { supported, reason } = isQuoteSupported(
      growthArea.quote ?? '',
      corpusNorm,
      corpusTokens,
    );
    results.push({
      section: 'growthArea',
      index,
      title: truncate(growthArea.title),
      supported,
      reason,
    });
  });

  input.qualitative.themeVerdicts.forEach((verdict, index) => {
    const supported = isThemeAllowed(verdict.theme, allowedThemesNorm);
    results.push({
      section: 'themeVerdict',
      index,
      title: truncate(verdict.theme),
      supported,
      reason: supported ? 'exact' : 'theme_not_in_plan',
    });
  });

  const unsupportedCount = results.filter((result) => !result.supported).length;

  return {
    totalItems: results.length,
    unsupportedCount,
    results,
  };
}
