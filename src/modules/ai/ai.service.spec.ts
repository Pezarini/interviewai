import { AiService } from './ai.service';
import { UserProfile } from '@prisma/client';

describe('AiService.generateFeedback', () => {
  it('returns unavailable score feedback when there is insufficient evidence', async () => {
    const service = new AiService(
      { get: jest.fn() },
      {} as any,
      {} as any,
      {} as any,
    );

    const report = await service.generateFeedback(
      { seniority: 'pleno' } as UserProfile,
      'TECHNICAL',
      [
        {
          order: 1,
          question: 'Como voce investigaria latencia em uma API?',
          answer: null,
          clarityScore: null,
          depthScore: null,
          relevanceScore: null,
          structureScore: null,
        },
      ],
      [],
      null,
      8,
    );

    expect(report.overallScore).toBeNull();
    expect(report.scoreStatus).toBe('INSUFFICIENT_EVIDENCE');
    expect(report.scoreBand).toBe('Score indisponível');
    expect(report.headline).toContain('Não houve respostas suficientes');
  });
});
