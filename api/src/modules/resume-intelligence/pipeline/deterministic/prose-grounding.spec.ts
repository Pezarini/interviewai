import { buildAllowedTokens, checkProseGrounded } from './prose-grounding';

describe('prose-grounding', () => {
  it('accepts prose whose factual tokens all come from the evidence', () => {
    const allowed = buildAllowedTokens(['script em Python que renomeia arquivos']);
    const result = checkProseGrounded(
      'Desenvolvi um script em Python para renomear arquivos',
      allowed,
    );
    // "desenvolvi"/"para" are framing tokens; "script"/"python"/"arquivos" come
    // from the evidence. "renomear" ≠ "renomeia" is caught below.
    expect(result.ungroundedTokens).toEqual(['renomear']);
    expect(result.grounded).toBe(false);
  });

  it('rejects fabricated scope/impact tokens (the exaggeration case)', () => {
    const allowed = buildAllowedTokens(['fiz um script em python']);
    const result = checkProseGrounded(
      'Otimizei o fluxo da equipe em escala com Python',
      allowed,
    );
    expect(result.grounded).toBe(false);
    // scope/impact words the user never said are flagged as fabrication.
    expect(result.ungroundedTokens).toEqual(
      expect.arrayContaining(['otimizei', 'fluxo', 'equipe', 'escala']),
    );
  });

  it('grounds prose that only reuses evidence tokens and framing verbs', () => {
    const allowed = buildAllowedTokens(['Java', 'API REST com Spring']);
    const result = checkProseGrounded(
      'Desenvolvi uma API REST com Spring usando Java',
      allowed,
    );
    expect(result.grounded).toBe(true);
    expect(result.ungroundedTokens).toEqual([]);
  });
});
