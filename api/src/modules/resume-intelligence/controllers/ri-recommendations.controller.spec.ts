import { RiRecommendationsController } from './ri-recommendations.controller';

describe('RiRecommendationsController', () => {
  const recommendationService = { decide: jest.fn() };
  const evidenceService = { investigate: jest.fn(), clearEvidence: jest.fn() };
  const controller = new RiRecommendationsController(
    recommendationService as any,
    evidenceService as any,
  );
  const user = { id: 'user-1' };

  beforeEach(() => jest.clearAllMocks());

  it('delegates a decision to the recommendation service', async () => {
    recommendationService.decide.mockResolvedValue({ id: 'rec-1' });
    const dto = { decision: 'ACCEPTED' } as any;

    const result = await controller.decide(user, 'rec-1', dto);

    expect(recommendationService.decide).toHaveBeenCalledWith('user-1', 'rec-1', dto);
    expect(result).toEqual({ id: 'rec-1' });
  });

  it('delegates evidence submission to the investigation service', async () => {
    evidenceService.investigate.mockResolvedValue({ status: 'resolved' });
    const dto = { evidenceType: 'professional', answer: 'usei java' } as any;

    const result = await controller.submitEvidence(user, 'rec-1', dto);

    expect(evidenceService.investigate).toHaveBeenCalledWith('user-1', 'rec-1', dto);
    expect(result).toEqual({ status: 'resolved' });
  });

  it('delegates clearing evidence to the investigation service', async () => {
    evidenceService.clearEvidence.mockResolvedValue({ id: 'rec-1', decision: 'PENDING' });

    const result = await controller.clearEvidence(user, 'rec-1');

    expect(evidenceService.clearEvidence).toHaveBeenCalledWith('user-1', 'rec-1');
    expect(result).toEqual({ id: 'rec-1', decision: 'PENDING' });
  });
});
