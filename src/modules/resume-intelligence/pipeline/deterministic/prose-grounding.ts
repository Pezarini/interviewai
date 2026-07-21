import { tokenizeText } from './text-normalizer';

/**
 * Prose grounding (allowlist) — the PRIMARY anti-exaggeration defense for the
 * evidence investigation. Every significant token of the generated resume text
 * must trace to the evidence (the user's answer/entities/keywords) or to a
 * curated set of non-factual framing tokens. Any factual token outside the
 * union is treated as a fabrication.
 *
 * This deliberately does NOT allow scope/impact/quantity nouns
 * ("equipe", "produção", "clientes", "milhões", …): those must come from the
 * user. It DOES allow generic doing-verbs and connectives so natural phrasing
 * is possible. Calibration (e.g. stemming) is a known tuning knob — when prose
 * fails this gate the caller falls back to a deterministic template, so a
 * false rejection degrades quality, never honesty.
 */

/**
 * Non-factual framing tokens (>= MIN_TOKEN_LEN chars, already normalized) that
 * may appear without being present in the evidence. No scope/impact word here.
 */
export const SAFE_FRAMING_TOKENS = new Set<string>([
  // connectives / structural
  'para',
  'como',
  'pelo',
  'pela',
  'onde',
  'quando',
  'entre',
  'sobre',
  'atraves',
  'durante',
  'apos',
  'antes',
  'entao',
  'alem',
  'tambem',
  'este',
  'esta',
  'esse',
  'essa',
  'isso',
  'esses',
  'essas',
  'cada',
  'desde',
  'contra',
  'conforme',
  'sendo',
  'foram',
  'sido',
  // generic doing-verbs and common forms (describe the act, not an achievement)
  'desenvolvi',
  'desenvolver',
  'desenvolvimento',
  'desenvolvido',
  'desenvolvida',
  'implementei',
  'implementar',
  'implementacao',
  'implementado',
  'implementada',
  'criei',
  'criar',
  'criacao',
  'criado',
  'criada',
  'construi',
  'construir',
  'construcao',
  'utilizei',
  'utilizar',
  'utilizando',
  'utilizacao',
  'usei',
  'usar',
  'usando',
  'apliquei',
  'aplicar',
  'aplicacao',
  'aplicado',
  'trabalhei',
  'trabalhar',
  'atuei',
  'atuar',
  'realizei',
  'realizar',
  'realizacao',
  'participei',
  'participar',
  'participacao',
  'feito',
  'montei',
  'montar',
  'configurei',
  'configurar',
  'integrei',
  'integrar',
  'integracao',
  'escrevi',
  'escrever',
  'programei',
  'programar',
  'estudei',
  'estudar',
  'estudo',
  'projeto',
  'projetos',
  // honest evidence-type labels (the user selected the type)
  'curso',
  'certificacao',
  'certificado',
  'teorico',
  'teorica',
  'conhecimento',
  'freelance',
  'autonomo',
  'academico',
  'academica',
  'pessoal',
]);

export interface ProseGroundingResult {
  grounded: boolean;
  ungroundedTokens: string[];
}

/** Allowed token set = framing tokens ∪ tokens of every evidence source. */
export function buildAllowedTokens(
  sources: Array<string | null | undefined>,
): Set<string> {
  const allowed = new Set<string>(SAFE_FRAMING_TOKENS);
  for (const source of sources) {
    if (!source) continue;
    for (const token of tokenizeText(source)) {
      allowed.add(token);
    }
  }
  return allowed;
}

/**
 * Every significant token of the prose must be allowed. Returns the list of
 * ungrounded (fabricated) tokens — empty when the prose is fully grounded.
 */
export function checkProseGrounded(
  prose: string,
  allowed: Set<string>,
): ProseGroundingResult {
  const ungrounded = tokenizeText(prose).filter((token) => !allowed.has(token));
  return {
    grounded: ungrounded.length === 0,
    ungroundedTokens: [...new Set(ungrounded)],
  };
}
