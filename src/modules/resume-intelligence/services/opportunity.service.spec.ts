import { NotFoundException } from '@nestjs/common';
import { OpportunityService } from './opportunity.service';

describe('OpportunityService', () => {
  const userId = 'user-1';

  const prisma = {
    jobOpportunity: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  let service: OpportunityService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new OpportunityService(prisma as any);
  });

  it('creates an opportunity owned by the user with null optional fields', async () => {
    prisma.jobOpportunity.create.mockResolvedValue({ id: 'opp-1' });

    await service.create(userId, {
      description: 'x'.repeat(60),
    } as any);

    expect(prisma.jobOpportunity.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId,
          rawDescription: 'x'.repeat(60),
          company: null,
          seniority: null,
        }),
      }),
    );
  });

  it('lists only the user opportunities, most recent first, capped at 20', async () => {
    prisma.jobOpportunity.findMany.mockResolvedValue([]);

    await service.list(userId);

    expect(prisma.jobOpportunity.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    );
  });

  it('rejects updates to opportunities the user does not own', async () => {
    prisma.jobOpportunity.findFirst.mockResolvedValue(null);

    await expect(
      service.update(userId, 'someone-elses-id', { company: 'Stripe' }),
    ).rejects.toThrow(NotFoundException);

    expect(prisma.jobOpportunity.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'someone-elses-id', userId } }),
    );
    expect(prisma.jobOpportunity.update).not.toHaveBeenCalled();
  });

  it('updates only the provided fields', async () => {
    prisma.jobOpportunity.findFirst.mockResolvedValue({ id: 'opp-1' });
    prisma.jobOpportunity.update.mockResolvedValue({ id: 'opp-1' });

    await service.update(userId, 'opp-1', { company: 'Stripe' });

    expect(prisma.jobOpportunity.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'opp-1' },
        data: { company: 'Stripe' },
      }),
    );
  });
});
