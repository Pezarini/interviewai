import { FeedbackQualitative } from './ai.types';
import {
  checkFeedbackGrounding,
  normalize,
  tokenize,
} from './feedback-grounding';

/** Real candidate answers from the analyzed technical interview (the corpus). */
const CANDIDATE_ANSWERS = [
  'Durante a refatoração, eu me preocuparia principalmente com regressões em cenários de entrada inesperada, concorrência e falhas parciais, pois costumam revelar dependências implícitas da função original.',
  'Eu começaria verificando se o problema é de cache inconsistente, expiração prematura ou falha na invalidação após o deploy.',
  'Ao usar Redis para locks distribuídos, aceitei o trade-off entre simplicidade e disponibilidade versus garantias absolutas de consistência, já que um TTL muito curto pode liberar o lock antes da conclusão da operação e um TTL muito longo pode aumentar o tempo de bloqueio.',
  'Nessa situação, eu priorizaria a criação de uma camada de abstração entre a aplicação e o fornecedor externo, mesmo com um custo inicial maior de refatoração.',
  'Eu começaria analisando métricas de erro, latência, volume de requisições e logs relacionados à integração para identificar exatamente onde a mudança do fornecedor está impactando o fluxo.',
];

const ALLOWED_THEMES = [
  'APIs e idempotência',
  'Cache distribuído com Redis',
  'Arquitetura e fornecedor externo',
];

function buildQualitative(
  overrides: Partial<FeedbackQualitative>,
): FeedbackQualitative {
  return {
    headline: 'headline',
    senioritySignal: { perceived: 'pleno', target: 'pleno', readout: 'readout' },
    strengths: [],
    growthAreas: [],
    themeVerdicts: [],
    nextSteps: [],
    closingNote: 'closingNote',
    ...overrides,
  };
}

describe('normalize', () => {
  it('lowercases and strips diacritics', () => {
    expect(normalize('Idempotência')).toBe('idempotencia');
  });

  it('collapses punctuation and whitespace to single spaces', () => {
    expect(normalize('  TTL,   muito-curto!! ')).toBe('ttl muito curto');
  });
});

describe('tokenize', () => {
  it('keeps only tokens with >= 4 chars', () => {
    expect(tokenize('o uso de cache distribuido')).toEqual([
      'cache',
      'distribuido',
    ]);
  });
});

describe('checkFeedbackGrounding', () => {
  // Caso 1 — feedback cita termo inexistente ("desnormalização").
  it('flags a growth area whose quote is not in the candidate answers', () => {
    const qualitative = buildQualitative({
      growthAreas: [
        {
          title: 'Exemplos concretos',
          whatHappened: 'Na resposta sobre desnormalização, faltou detalhe.',
          soWhat: 'Reduz credibilidade.',
          fix: 'Trazer exemplo real.',
          priority: 'medium',
          quote: 'na resposta sobre desnormalização o candidato não detalhou',
        },
      ],
    });

    const report = checkFeedbackGrounding({
      candidateAnswers: CANDIDATE_ANSWERS,
      allowedThemes: ALLOWED_THEMES,
      qualitative,
    });

    expect(report.unsupportedCount).toBe(1);
    expect(report.results[0]).toMatchObject({
      section: 'growthArea',
      supported: false,
      reason: 'quote_missing',
    });
  });

  // Caso 2 — feedback cita trecho real da resposta do candidato.
  it('accepts a strength whose evidence is a verbatim candidate quote', () => {
    const qualitative = buildQualitative({
      strengths: [
        {
          title: 'Articulou trade-offs de TTL',
          evidence:
            'um TTL muito curto pode liberar o lock antes da conclusão da operação',
        },
      ],
    });

    const report = checkFeedbackGrounding({
      candidateAnswers: CANDIDATE_ANSWERS,
      allowedThemes: ALLOWED_THEMES,
      qualitative,
    });

    expect(report.unsupportedCount).toBe(0);
    expect(report.results[0]).toMatchObject({
      section: 'strength',
      supported: true,
      reason: 'exact',
    });
  });

  // Caso 3 — verdict de um tema que não pertence à entrevista.
  it('flags a theme verdict whose theme is not in the plan', () => {
    const qualitative = buildQualitative({
      themeVerdicts: [{ theme: 'Desnormalização', verdict: 'verdict' }],
    });

    const report = checkFeedbackGrounding({
      candidateAnswers: CANDIDATE_ANSWERS,
      allowedThemes: ALLOWED_THEMES,
      qualitative,
    });

    expect(report.unsupportedCount).toBe(1);
    expect(report.results[0]).toMatchObject({
      section: 'themeVerdict',
      supported: false,
      reason: 'theme_not_in_plan',
    });
  });

  it('accepts a theme verdict that matches a plan theme ignoring case/accents', () => {
    const qualitative = buildQualitative({
      themeVerdicts: [
        { theme: 'cache distribuido com redis', verdict: 'verdict' },
      ],
    });

    const report = checkFeedbackGrounding({
      candidateAnswers: CANDIDATE_ANSWERS,
      allowedThemes: ALLOWED_THEMES,
      qualitative,
    });

    expect(report.unsupportedCount).toBe(0);
    expect(report.results[0].supported).toBe(true);
  });

  it('accepts a paraphrase via token overlap above threshold', () => {
    const qualitative = buildQualitative({
      strengths: [
        {
          title: 'Investigação por sinais',
          // Same significant words as A5, reordered with extra punctuation.
          evidence: 'métricas de erro, latência e volume de requisições',
        },
      ],
    });

    const report = checkFeedbackGrounding({
      candidateAnswers: CANDIDATE_ANSWERS,
      allowedThemes: ALLOWED_THEMES,
      qualitative,
    });

    expect(report.results[0].supported).toBe(true);
  });

  it('does not credit a quote taken from the interviewer question, not the answer', () => {
    const qualitative = buildQualitative({
      growthAreas: [
        {
          title: 'Idempotência',
          whatHappened: 'Não aprofundou idempotência.',
          soWhat: 'Limita senioridade.',
          fix: 'Estudar idempotency-key.',
          priority: 'high',
          // This phrase only appears in the interviewer question, never in an answer.
          quote: 'considerando idempotência e segurança de retries em operações de escrita',
        },
      ],
    });

    const report = checkFeedbackGrounding({
      candidateAnswers: CANDIDATE_ANSWERS,
      allowedThemes: ALLOWED_THEMES,
      qualitative,
    });

    expect(report.results[0].supported).toBe(false);
  });

  it('flags an empty quote as no_quote', () => {
    const qualitative = buildQualitative({
      growthAreas: [
        {
          title: 'Sem citação',
          whatHappened: 'algo',
          soWhat: 'algo',
          fix: 'algo',
          priority: 'low',
          quote: '',
        },
      ],
    });

    const report = checkFeedbackGrounding({
      candidateAnswers: CANDIDATE_ANSWERS,
      allowedThemes: ALLOWED_THEMES,
      qualitative,
    });

    expect(report.results[0]).toMatchObject({
      supported: false,
      reason: 'no_quote',
    });
  });

  it('counts totals across all sections', () => {
    const qualitative = buildQualitative({
      strengths: [
        {
          title: 'ok',
          evidence: 'camada de abstração entre a aplicação e o fornecedor externo',
        },
      ],
      growthAreas: [
        {
          title: 'inventado',
          whatHappened: 'x',
          soWhat: 'y',
          fix: 'z',
          priority: 'medium',
          quote: 'kubernetes service mesh com istio',
        },
      ],
      themeVerdicts: [
        { theme: 'APIs e idempotência', verdict: 'ok' },
        { theme: 'Machine Learning', verdict: 'inventado' },
      ],
    });

    const report = checkFeedbackGrounding({
      candidateAnswers: CANDIDATE_ANSWERS,
      allowedThemes: ALLOWED_THEMES,
      qualitative,
    });

    expect(report.totalItems).toBe(4);
    expect(report.unsupportedCount).toBe(2);
  });
});
