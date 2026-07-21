import { ConflictException, NotFoundException } from '@nestjs/common';
import { RewriteService } from './rewrite.service';

const baseContent = {
  schemaVersion: 1,
  basics: { name: 'Ana', links: [] },
  summary: { id: 'summary', text: 'Resumo original do currículo.' },
  skills: [{ id: 'skill-1', name: 'Node.js', keywords: [] }],
  experiences: [
    {
      id: 'exp-1',
      company: 'Acme',
      role: 'Dev',
      bullets: [{ id: 'exp-1:b-1', text: 'Bullet original de trabalho.' }],
    },
  ],
  education: [],
};

function acceptedRec(overrides: Record<string, unknown> = {}) {
  return {
    id: 'rec-1',
    order: 1,
    targetSection: 'experience',
    targetItemId: 'exp-1:b-1',
    suggestedText: 'Bullet fortalecido com métrica.',
    decision: 'ACCEPTED',
    editedText: null,
    ...overrides,
  };
}

describe('RewriteService', () => {
  const userId = 'user-1';
  const analysisId = 'analysis-1';

  const prisma = {
    resumeAnalysis: { findFirst: jest.fn() },
    resumeRecommendation: { findMany: jest.fn() },
    analysisStageRun: { findUnique: jest.fn(), upsert: jest.fn() },
  };

  let service: RewriteService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.resumeAnalysis.findFirst.mockResolvedValue({
      id: analysisId,
      status: 'READY',
      resumeDocument: { structuredData: baseContent },
    });
    prisma.analysisStageRun.findUnique.mockResolvedValue(null);
    prisma.analysisStageRun.upsert.mockResolvedValue({});
    service = new RewriteService(prisma as any);
  });

  it('404 quando a análise não pertence ao usuário', async () => {
    prisma.resumeAnalysis.findFirst.mockResolvedValue(null);

    await expect(service.run(userId, analysisId)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('409 quando a análise não está READY', async () => {
    prisma.resumeAnalysis.findFirst.mockResolvedValue({
      id: analysisId,
      status: 'RUNNING',
      resumeDocument: { structuredData: baseContent },
    });

    await expect(service.run(userId, analysisId)).rejects.toThrow(
      ConflictException,
    );
  });

  it('409 quando nenhuma recomendação foi aceita ou editada', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([]);

    await expect(service.run(userId, analysisId)).rejects.toThrow(
      ConflictException,
    );
    expect(prisma.analysisStageRun.upsert).not.toHaveBeenCalled();
  });

  it('aplica as decisões e persiste o stage run completo (model null)', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([acceptedRec()]);

    const view = await service.run(userId, analysisId);

    expect(view.changes).toHaveLength(1);
    expect(view.changes[0]).toMatchObject({
      recommendationId: 'rec-1',
      targetRef: 'exp-1:b-1',
      before: 'Bullet original de trabalho.',
      after: 'Bullet fortalecido com métrica.',
    });

    const upsertArg = prisma.analysisStageRun.upsert.mock.calls[0][0];
    expect(upsertArg.where.analysisId_stage.stage).toBe('RESUME_REWRITE');
    expect(upsertArg.create).toMatchObject({
      status: 'COMPLETED',
      model: null,
      attempt: 1,
    });
    expect(upsertArg.create.input.decisionsHash).toBe(view.decisionsHash);
    expect(upsertArg.create.output.content.experiences[0].bullets[0].text).toBe(
      'Bullet fortalecido com métrica.',
    );
    expect(upsertArg.create.startedAt).toBeInstanceOf(Date);
    expect(upsertArg.create.completedAt).toBeInstanceOf(Date);
  });

  it('EDITED aplica o texto do usuário verbatim', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([
      acceptedRec({ decision: 'EDITED', editedText: 'Texto do usuário.' }),
    ]);

    const view = await service.run(userId, analysisId);

    expect(view.changes[0].after).toBe('Texto do usuário.');
  });

  it('é idempotente por hash: decisões inalteradas reaproveitam o resultado persistido', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([acceptedRec()]);
    const first = await service.run(userId, analysisId);

    prisma.analysisStageRun.upsert.mockClear();
    prisma.analysisStageRun.findUnique.mockResolvedValue({
      status: 'COMPLETED',
      input: { schemaVersion: 1, decisionsHash: first.decisionsHash },
      output: {
        schemaVersion: 1,
        content: baseContent,
        changes: first.changes,
        skipped: [],
      },
    });

    const second = await service.run(userId, analysisId);

    expect(second.changes).toEqual(first.changes);
    expect(prisma.analysisStageRun.upsert).not.toHaveBeenCalled();
  });

  it('recomputa quando o conjunto de decisões muda (hash diferente)', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([acceptedRec()]);
    const first = await service.run(userId, analysisId);

    prisma.analysisStageRun.upsert.mockClear();
    prisma.analysisStageRun.findUnique.mockResolvedValue({
      status: 'COMPLETED',
      input: { schemaVersion: 1, decisionsHash: first.decisionsHash },
      output: { schemaVersion: 1, content: baseContent, changes: [], skipped: [] },
    });
    prisma.resumeRecommendation.findMany.mockResolvedValue([
      acceptedRec({ decision: 'EDITED', editedText: 'Texto novo do usuário.' }),
    ]);

    const second = await service.run(userId, analysisId);

    expect(second.decisionsHash).not.toBe(first.decisionsHash);
    expect(prisma.analysisStageRun.upsert).toHaveBeenCalledTimes(1);
  });

  it('recomputa quando o suggestedText é regenerado (FURO 1: hash sensível a conteúdo)', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([acceptedRec()]);
    const first = await service.run(userId, analysisId);

    prisma.analysisStageRun.upsert.mockClear();
    prisma.analysisStageRun.findUnique.mockResolvedValue({
      status: 'COMPLETED',
      input: { schemaVersion: 1, decisionsHash: first.decisionsHash },
      output: {
        schemaVersion: 1,
        content: baseContent,
        changes: first.changes,
        skipped: [],
      },
    });
    // Mesma decisão/id, mas suggestedText regenerado pela investigação de
    // evidências — o cache NÃO pode ser reaproveitado (senão a revisão mostraria
    // o texto velho enquanto a versão aprovaria o novo).
    prisma.resumeRecommendation.findMany.mockResolvedValue([
      acceptedRec({ suggestedText: 'Evidência regenerada do contexto do usuário.' }),
    ]);

    const second = await service.run(userId, analysisId);

    expect(second.decisionsHash).not.toBe(first.decisionsHash);
    expect(second.changes[0].after).toBe('Evidência regenerada do contexto do usuário.');
    expect(prisma.analysisStageRun.upsert).toHaveBeenCalledTimes(1);
  });

  describe('get', () => {
    it('404 quando o rewrite nunca rodou', async () => {
      prisma.resumeRecommendation.findMany.mockResolvedValue([acceptedRec()]);
      prisma.analysisStageRun.findUnique.mockResolvedValue(null);

      await expect(service.get(userId, analysisId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('marca stale=true quando as decisões mudaram desde a última execução', async () => {
      prisma.resumeRecommendation.findMany.mockResolvedValue([acceptedRec()]);
      prisma.analysisStageRun.findUnique.mockResolvedValue({
        status: 'COMPLETED',
        input: { schemaVersion: 1, decisionsHash: 'hash-antigo' },
        output: { schemaVersion: 1, content: baseContent, changes: [], skipped: [] },
      });

      const view = await service.get(userId, analysisId);

      expect(view.stale).toBe(true);
    });
  });
});
