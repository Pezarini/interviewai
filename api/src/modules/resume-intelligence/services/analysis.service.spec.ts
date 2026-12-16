import { NotFoundException } from '@nestjs/common';
import { AnalysisService, PHASE_A_STAGES } from './analysis.service';

describe('AnalysisService', () => {
  const userId = 'user-1';

  const tx = {
    resumeAnalysis: { create: jest.fn() },
    analysisStageRun: { createMany: jest.fn() },
  };

  const prisma = {
    jobOpportunity: { findFirst: jest.fn() },
    resumeDocument: { findFirst: jest.fn() },
    resumeAnalysis: { findFirst: jest.fn() },
    analysisStageRun: { updateMany: jest.fn() },
    $transaction: jest.fn(async (fn: (tx: unknown) => unknown) => fn(tx)),
  };

  const orchestrator = { kickoff: jest.fn() };

  let service: AnalysisService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AnalysisService(prisma as any, orchestrator as any);
  });

  describe('create', () => {
    it('rejects when the opportunity does not belong to the user', async () => {
      prisma.jobOpportunity.findFirst.mockResolvedValue(null);
      prisma.resumeDocument.findFirst.mockResolvedValue({ id: 'doc-1' });

      await expect(
        service.create(userId, {
          jobOpportunityId: 'opp-x',
          resumeDocumentId: 'doc-1',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects when the document does not belong to the user', async () => {
      prisma.jobOpportunity.findFirst.mockResolvedValue({ id: 'opp-1' });
      prisma.resumeDocument.findFirst.mockResolvedValue(null);

      await expect(
        service.create(userId, {
          jobOpportunityId: 'opp-1',
          resumeDocumentId: 'doc-x',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('creates the analysis plus the 5 Phase-A stage rows in a transaction', async () => {
      prisma.jobOpportunity.findFirst.mockResolvedValue({ id: 'opp-1' });
      prisma.resumeDocument.findFirst.mockResolvedValue({ id: 'doc-1' });
      tx.resumeAnalysis.create.mockResolvedValue({ id: 'analysis-1' });
      tx.analysisStageRun.createMany.mockResolvedValue({ count: 5 });

      const result = await service.create(userId, {
        jobOpportunityId: 'opp-1',
        resumeDocumentId: 'doc-1',
      });

      expect(result).toEqual({ id: 'analysis-1' });
      expect(tx.resumeAnalysis.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            userId,
            jobOpportunityId: 'opp-1',
            resumeDocumentId: 'doc-1',
          },
        }),
      );

      const createManyArg = tx.analysisStageRun.createMany.mock.calls[0][0];
      expect(createManyArg.data).toHaveLength(5);
      expect(createManyArg.data.map((row: any) => row.stage)).toEqual([
        ...PHASE_A_STAGES,
      ]);
      expect(
        createManyArg.data.every((row: any) => row.analysisId === 'analysis-1'),
      ).toBe(true);

      expect(orchestrator.kickoff).toHaveBeenCalledWith('analysis-1');
    });

    it('does not kick off the pipeline when validation fails', async () => {
      prisma.jobOpportunity.findFirst.mockResolvedValue(null);
      prisma.resumeDocument.findFirst.mockResolvedValue(null);

      await expect(
        service.create(userId, {
          jobOpportunityId: 'opp-x',
          resumeDocumentId: 'doc-x',
        }),
      ).rejects.toThrow(NotFoundException);

      expect(orchestrator.kickoff).not.toHaveBeenCalled();
    });
  });

  describe('retry', () => {
    it('rejects retries for analyses the user does not own', async () => {
      prisma.resumeAnalysis.findFirst.mockResolvedValue(null);

      await expect(service.retry(userId, 'analysis-x')).rejects.toThrow(
        NotFoundException,
      );
      expect(orchestrator.kickoff).not.toHaveBeenCalled();
    });

    it('rejects retries when the analysis is already READY', async () => {
      prisma.resumeAnalysis.findFirst.mockResolvedValue({
        id: 'analysis-1',
        status: 'READY',
      });

      await expect(service.retry(userId, 'analysis-1')).rejects.toThrow(
        'already complete',
      );
      expect(orchestrator.kickoff).not.toHaveBeenCalled();
    });

    it('resets FAILED and stalled RUNNING stages to PENDING and re-kicks', async () => {
      prisma.resumeAnalysis.findFirst.mockResolvedValue({
        id: 'analysis-1',
        status: 'FAILED',
      });
      prisma.analysisStageRun.updateMany.mockResolvedValue({ count: 2 });

      const result = await service.retry(userId, 'analysis-1');

      expect(result).toEqual({ id: 'analysis-1' });
      const arg = prisma.analysisStageRun.updateMany.mock.calls[0][0];
      expect(arg.where.analysisId).toBe('analysis-1');
      expect(arg.where.OR[0]).toEqual({ status: 'FAILED' });
      expect(arg.where.OR[1].status).toBe('RUNNING');
      expect(arg.where.OR[1].updatedAt.lt).toBeInstanceOf(Date);
      expect(arg.data).toEqual({ status: 'PENDING' });
      expect(orchestrator.kickoff).toHaveBeenCalledWith('analysis-1');
    });
  });

  describe('getStatus', () => {
    it('rejects when the analysis does not belong to the user', async () => {
      prisma.resumeAnalysis.findFirst.mockResolvedValue(null);

      await expect(service.getStatus(userId, 'analysis-x')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('returns the 5 Phase-A stages in order with their statuses', async () => {
      prisma.resumeAnalysis.findFirst.mockResolvedValue({
        id: 'analysis-1',
        status: 'PENDING',
        failedStage: null,
        stageRuns: PHASE_A_STAGES.map((stage) => ({
          stage,
          status: 'PENDING',
          updatedAt: new Date(),
        })),
      });

      const view = await service.getStatus(userId, 'analysis-1');

      expect(view.status).toBe('PENDING');
      expect(view.stalled).toBe(false);
      expect(view.stages.map((s) => s.stage)).toEqual([...PHASE_A_STAGES]);
      expect(view.stages.every((s) => s.status === 'PENDING')).toBe(true);
    });

    it('flags a RUNNING analysis without recent stage progress as stalled', async () => {
      const stale = new Date(Date.now() - 10 * 60 * 1000);
      prisma.resumeAnalysis.findFirst.mockResolvedValue({
        id: 'analysis-1',
        status: 'RUNNING',
        failedStage: null,
        stageRuns: PHASE_A_STAGES.map((stage) => ({
          stage,
          status: stage === 'JOB_EXTRACTION' ? 'RUNNING' : 'PENDING',
          updatedAt: stale,
        })),
      });

      const view = await service.getStatus(userId, 'analysis-1');

      expect(view.stalled).toBe(true);
    });
  });
});
