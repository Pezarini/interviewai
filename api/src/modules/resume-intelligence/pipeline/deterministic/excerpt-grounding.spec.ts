import {
  buildGroundingCorpus,
  isExcerptGrounded,
} from './excerpt-grounding';
import { normalizeText, tokenizeText, truncateAtSentence } from './text-normalizer';

describe('text-normalizer', () => {
  it('normalizes casing, diacritics and punctuation', () => {
    expect(normalizeText('Liderança Técnica — APIs REST!')).toBe(
      'lideranca tecnica apis rest',
    );
  });

  it('tokenizes keeping only significant tokens (>= 4 chars)', () => {
    expect(tokenizeText('Uso de Redis e Kafka em GCP')).toEqual([
      'redis',
      'kafka',
    ]);
  });

  it('truncates at a sentence boundary when one is close enough', () => {
    const text = 'Primeira frase completa. Segunda frase que sera cortada no meio';
    const truncated = truncateAtSentence(text, 40);
    expect(truncated).toBe('Primeira frase completa.');
  });

  it('returns the text untouched when under the cap', () => {
    expect(truncateAtSentence('curto', 100)).toBe('curto');
  });
});

describe('excerpt-grounding', () => {
  const corpus = buildGroundingCorpus(
    'Desenvolvedora backend com experiência sólida em Kubernetes, ' +
      'observabilidade com Prometheus e arquitetura de microsserviços.',
  );

  it('supports verbatim excerpts (exact)', () => {
    const result = isExcerptGrounded('experiência sólida em Kubernetes', corpus);
    expect(result).toEqual({ supported: true, reason: 'exact' });
  });

  it('supports excerpts with minor drift via token overlap (fuzzy)', () => {
    const result = isExcerptGrounded(
      'observabilidade usando Prometheus e microsserviços',
      corpus,
    );
    expect(result).toEqual({ supported: true, reason: 'fuzzy' });
  });

  it('tolerates diacritics differences', () => {
    const result = isExcerptGrounded('experiencia solida em kubernetes', corpus);
    expect(result.supported).toBe(true);
  });

  it('rejects excerpts absent from the corpus', () => {
    const result = isExcerptGrounded(
      'liderou migração para AWS Lambda com Terraform',
      corpus,
    );
    expect(result).toEqual({ supported: false, reason: 'not_found' });
  });

  it('rejects empty and insignificant excerpts', () => {
    expect(isExcerptGrounded('', corpus).reason).toBe('empty_excerpt');
    expect(isExcerptGrounded('e a o de', corpus).reason).toBe('too_short');
  });
});
