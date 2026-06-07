import { InterviewsService } from './interviews.service';
import { InterviewFeedbackReport } from '../ai/ai.types';

function buildInsufficientFeedback(): InterviewFeedbackReport {
  return {
    overallScore: null,
    scoreStatus: 'INSUFFICIENT_EVIDENCE',
    scoreReason: 'Menos de 2 respostas úteis para gerar uma avaliação confiável.',
    scoreEvidence: {
      answeredTurns: 0,
      usefulAnswers: 0,
      scoredTurns: 0,
      expectedTurns: 8,
      completionRatio: 0,
    },
    scoreBand: 'Score indisponível',
    headline: 'Não houve respostas suficientes para gerar uma avaliação confiável.',
    senioritySignal: {
      perceived: 'Evidência insuficiente',
      target: 'Pleno',
      readout: 'A entrevista foi encerrada cedo.',
    },
    dimensions: {
      communication: 0,
      technicalDepth: 0,
    },
    strengths: [],
    growthAreas: [],
    themeBreakdown: [],
    nextSteps: [],
    closingNote: 'Score indisponível.',
  };
}

describe('InterviewsService feedback score persistence', () => {
  it('persists null overall_score with score_status', async () => {
    const prisma = {
      $executeRaw: jest.fn().mockResolvedValue(undefined),
    };
    const service = new InterviewsService(
      prisma as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await (service as any).upsertFeedback('session-1', buildInsufficientFeedback());

    const sql = prisma.$executeRaw.mock.calls[0][0];
    expect(sql.strings.join('')).toContain('"score_status"');
    expect(sql.values).toContain(null);
    expect(sql.values).toContain('INSUFFICIENT_EVIDENCE');
  });

  it('maps reports with null overallScore when scoreStatus is insufficient evidence', () => {
    const service = new InterviewsService(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const feedback = buildInsufficientFeedback();
    const mapped = (service as any).mapFeedbackReport({
      overall_score: null,
      score_status: 'INSUFFICIENT_EVIDENCE',
      report: feedback,
    });

    expect(mapped).toEqual(feedback);
  });
});
