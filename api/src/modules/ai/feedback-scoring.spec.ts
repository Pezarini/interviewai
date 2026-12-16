import { InterviewPromptTurn } from './ai.types';
import { computeFeedbackScore, isUsefulAnswerForScoring } from './feedback-scoring';

function scoredTurn(
  order: number,
  answer: string | null,
  score = 8,
): InterviewPromptTurn {
  return {
    order,
    question: `Pergunta ${order}`,
    answer,
    topicSlug: 'backend',
    clarityScore: score,
    depthScore: score,
    relevanceScore: score,
    structureScore: score,
  };
}

describe('computeFeedbackScore', () => {
  it('marks zero useful answers as insufficient evidence with null score', () => {
    const decision = computeFeedbackScore([scoredTurn(1, null)], 8);

    expect(decision.scoreStatus).toBe('INSUFFICIENT_EVIDENCE');
    expect(decision.overallScore).toBeNull();
    expect(decision.scoreEvidence.usefulAnswers).toBe(0);
  });

  it('requires at least two useful answers before exposing a score', () => {
    const decision = computeFeedbackScore(
      [
        scoredTurn(
          1,
          'Eu usaria cache com TTL e invalidacao explicita depois de medir latencia.',
        ),
      ],
      8,
    );

    expect(decision.scoreStatus).toBe('INSUFFICIENT_EVIDENCE');
    expect(decision.overallScore).toBeNull();
    expect(decision.scoreEvidence.usefulAnswers).toBe(1);
  });

  it('does not count low-signal answers as useful evidence', () => {
    const decision = computeFeedbackScore(
      [scoredTurn(1, 'nao sei'), scoredTurn(2, 'ok')],
      8,
    );

    expect(decision.scoreStatus).toBe('INSUFFICIENT_EVIDENCE');
    expect(decision.overallScore).toBeNull();
    expect(decision.scoreEvidence.usefulAnswers).toBe(0);
  });

  it('keeps the aggregate score available when evidence is sufficient', () => {
    const decision = computeFeedbackScore(
      [
        scoredTurn(
          1,
          'Eu separaria leitura e escrita, mediria gargalos e aplicaria cache com TTL.',
        ),
        scoredTurn(
          2,
          'Eu validaria indices, consultaria o plano de execucao e removeria queries redundantes.',
        ),
      ],
      2,
    );

    expect(decision.scoreStatus).toBe('AVAILABLE');
    expect(decision.overallScore).toBe(80);
  });

  it('caps the exposed score when completion is very low', () => {
    const decision = computeFeedbackScore(
      [
        scoredTurn(
          1,
          'Eu separaria leitura e escrita, mediria gargalos e aplicaria cache com TTL.',
          10,
        ),
        scoredTurn(
          2,
          'Eu validaria indices, consultaria o plano de execucao e removeria queries redundantes.',
          10,
        ),
      ],
      10,
    );

    expect(decision.scoreStatus).toBe('AVAILABLE');
    expect(decision.overallScore).toBeLessThanOrEqual(35);
  });
});

describe('isUsefulAnswerForScoring', () => {
  it('accepts substantive technical answers', () => {
    expect(
      isUsefulAnswerForScoring(
        'Eu investigaria metricas, formularia uma hipotese e testaria a mudanca em producao controlada.',
      ),
    ).toBe(true);
  });

  it('rejects empty and non-answer text', () => {
    expect(isUsefulAnswerForScoring('')).toBe(false);
    expect(isUsefulAnswerForScoring('nao sei')).toBe(false);
  });
});
