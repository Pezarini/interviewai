/**
 * Detects "low-signal" candidate answers: empty, punctuation-only, too short,
 * non-answers ("nao sei") or control commands ("muda de assunto", "proxima").
 *
 * This is the deterministic half of the anti-false-grounding lock: when an
 * answer is low-signal, the turn prompt instructs the LLM NOT to attribute any
 * tool/concept/decision to the candidate (see InterviewPromptService).
 *
 * Kept intentionally separate from InterviewFallbackService.isVagueAnswer:
 * that one feeds fallback SCORING and must not change. This util only shapes a
 * prompt instruction, so a false positive is harmless (it just softens
 * grounding and asks the LLM to simplify the question).
 */

/** Lowercase + strip diacritics so "nao sei" matches an accented "nao sei". */
function normalize(answer: string): string {
  return answer
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Non-answer / control phrases (already accent-stripped). Matched as whole
 * normalized strings to avoid catching them inside a real sentence.
 */
const NON_ANSWER_PHRASES = new Set([
  'nao sei',
  'sei la',
  'nao lembro',
  'nao me lembro',
  'nao recordo',
  'nao faco ideia',
  'sem ideia',
  'nao tenho',
  'nao tenho exemplo',
  'tanto faz',
  'sla',
  'muda de assunto',
  'mude de assunto',
  'proxima',
  'proxima pergunta',
  'pula',
  'pular',
  'passa',
  'passar',
  'teste',
  'test',
  'testando',
  'oi',
  'ok',
]);

export function isLowSignalAnswer(answer: string): boolean {
  const normalized = normalize(answer);

  // Empty after trimming.
  if (!normalized) {
    return true;
  }

  // Punctuation / symbols only, e.g. "..", "...", "??", "-".
  const alphanumeric = normalized.replace(/[^a-z0-9]/g, '');
  if (!alphanumeric) {
    return true;
  }

  // Exact non-answer / control phrase.
  if (NON_ANSWER_PHRASES.has(normalized)) {
    return true;
  }

  // Too little actual content to ground anything on.
  if (alphanumeric.length < 10) {
    return true;
  }

  return false;
}
