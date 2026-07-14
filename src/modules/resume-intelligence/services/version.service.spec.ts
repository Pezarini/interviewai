import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { VersionService } from './version.service';

const baseContent = {
  schemaVersion: 1,
  basics: { name: 'Ana', links: [] },
  summary: { id: 'summary', text: 'Resumo original.' },
  skills: [{ id: 'skill-1', name: 'Node.js', keywords: [] }],
  experiences: [
    {
      id: 'exp-1',
      company: 'Acme',
      role: 'Dev',
      bullets: [{ id: 'exp-1:b-1', text: 'Bullet original.' }],
    },
  ],
  education: [],
};

function rec(overrides: Record<string, unknown> = {}) {
  return {
    id: 'rec-1',
    order: 1,
    targetSection: 'experience',
    targetItemId: 'exp-1:b-1',
    suggestedText: 'Bullet fortalecido.',
    decision: 'ACCEPTED',
    editedText: null,
    ...overrides,
  };
}

describe('VersionService', () => {
  const userId = 'user-1';
  const analysisId = 'analysis-1';

  const tx = {
    resumeVersion: { findFirst: jest.fn(), create: jest.fn() },
  };

  const prisma = {
    resumeAnalysis: { findFirst: jest.fn() },
    resumeRecommendation: { findMany: jest.fn() },
    resumeDocument: { findFirst: jest.fn() },
    resumeVersion: { findMany: jest.fn() },
    $transaction: jest.fn(async (fn: (tx: unknown) => unknown) => fn(tx)),
  };

  let service: VersionService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.resumeAnalysis.findFirst.mockResolvedValue({
      id: analysisId,
      status: 'READY',
      resumeDocumentId: 'doc-1',
      resumeDocument: { structuredData: baseContent },
    });
    tx.resumeVersion.create.mockImplementation(async ({ data, select }: any) =>
      select
        ? {
            id: 'version-new',
            versionNumber: data.versionNumber,
            source: data.source,
            createdAt: new Date(),
          }
        : { id: 'version-new' },
    );
    service = new VersionService(prisma as any);
  });

  it('404 quando a análise não pertence ao usuário', async () => {
    prisma.resumeAnalysis.findFirst.mockResolvedValue(null);

    await expect(
      service.create(userId, analysisId, { includedRecommendationIds: ['a'] }),
    ).rejects.toThrow(NotFoundException);
  });

  it('409 quando a análise não está READY', async () => {
    prisma.resumeAnalysis.findFirst.mockResolvedValue({
      id: analysisId,
      status: 'FAILED',
      resumeDocumentId: 'doc-1',
      resumeDocument: { structuredData: baseContent },
    });

    await expect(
      service.create(userId, analysisId, { includedRecommendationIds: ['a'] }),
    ).rejects.toThrow(ConflictException);
  });

  it('400 quando alguma recomendação incluída não pertence à análise', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([rec()]);

    await expect(
      service.create(userId, analysisId, {
        includedRecommendationIds: ['rec-1', 'rec-de-outra-analise'],
      }),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('400 quando uma recomendação incluída não está aceita nem editada', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([
      rec({ decision: 'IGNORED' }),
    ]);

    await expect(
      service.create(userId, analysisId, {
        includedRecommendationIds: ['rec-1'],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('primeira aprovação cria V1 ORIGINAL (lazy) + V2 STRENGTHENED na mesma transação', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([rec()]);
    tx.resumeVersion.findFirst.mockResolvedValue(null);

    const result = await service.create(userId, analysisId, {
      includedRecommendationIds: ['rec-1'],
    });

    expect(tx.resumeVersion.create).toHaveBeenCalledTimes(2);

    const original = tx.resumeVersion.create.mock.calls[0][0].data;
    expect(original).toMatchObject({
      versionNumber: 1,
      source: 'ORIGINAL',
      resumeDocumentId: 'doc-1',
    });
    expect(original.content).toEqual(baseContent);
    expect(original.createdFromAnalysisId).toBeUndefined();

    const strengthened = tx.resumeVersion.create.mock.calls[1][0].data;
    expect(strengthened).toMatchObject({
      versionNumber: 2,
      source: 'STRENGTHENED',
      createdFromAnalysisId: analysisId,
    });
    expect(strengthened.content.experiences[0].bullets[0].text).toBe(
      'Bullet fortalecido.',
    );

    expect(result.versionNumber).toBe(2);
    expect(result.appliedRecommendationIds).toEqual(['rec-1']);
  });

  it('aprovações seguintes nunca sobrescrevem: criam V(n+1) linear', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([rec()]);
    tx.resumeVersion.findFirst.mockResolvedValue({ versionNumber: 2 });

    const result = await service.create(userId, analysisId, {
      includedRecommendationIds: ['rec-1'],
    });

    expect(tx.resumeVersion.create).toHaveBeenCalledTimes(1);
    expect(tx.resumeVersion.create.mock.calls[0][0].data.versionNumber).toBe(3);
    expect(result.versionNumber).toBe(3);
  });

  it('aceite parcial: só as recomendações incluídas entram no conteúdo', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([
      rec({
        id: 'rec-2',
        order: 2,
        targetSection: 'summary',
        targetItemId: null,
        suggestedText: 'Resumo alinhado.',
      }),
    ]);
    tx.resumeVersion.findFirst.mockResolvedValue({ versionNumber: 1 });

    await service.create(userId, analysisId, {
      includedRecommendationIds: ['rec-2'],
    });

    const content = tx.resumeVersion.create.mock.calls[0][0].data.content;
    expect(content.summary.text).toBe('Resumo alinhado.');
    expect(content.experiences[0].bullets[0].text).toBe('Bullet original.');
  });

  it('EDITED entra verbatim na versão', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([
      rec({ decision: 'EDITED', editedText: 'Texto exato do usuário.' }),
    ]);
    tx.resumeVersion.findFirst.mockResolvedValue({ versionNumber: 1 });

    await service.create(userId, analysisId, {
      includedRecommendationIds: ['rec-1'],
    });

    const content = tx.resumeVersion.create.mock.calls[0][0].data.content;
    expect(content.experiences[0].bullets[0].text).toBe('Texto exato do usuário.');
  });

  it('409 quando nenhum alvo existe mais (todas as mudanças puladas)', async () => {
    prisma.resumeRecommendation.findMany.mockResolvedValue([
      rec({ targetItemId: 'exp-9:b-9' }),
    ]);

    await expect(
      service.create(userId, analysisId, {
        includedRecommendationIds: ['rec-1'],
      }),
    ).rejects.toThrow(ConflictException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  describe('listByDocument', () => {
    it('404 quando o documento não pertence ao usuário', async () => {
      prisma.resumeDocument.findFirst.mockResolvedValue(null);

      await expect(service.listByDocument(userId, 'doc-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.resumeVersion.findMany).not.toHaveBeenCalled();
    });

    it('lista versões da mais recente para a mais antiga, sem content, com vaga de origem', async () => {
      prisma.resumeDocument.findFirst.mockResolvedValue({ id: 'doc-1' });
      prisma.resumeVersion.findMany.mockResolvedValue([
        {
          id: 'v-2',
          versionNumber: 2,
          source: 'STRENGTHENED',
          createdAt: new Date('2026-07-09T10:00:00Z'),
          createdFromAnalysis: {
            jobOpportunity: { company: 'Acme', roleTitle: 'Dev Sênior' },
          },
        },
        {
          id: 'v-1',
          versionNumber: 1,
          source: 'ORIGINAL',
          createdAt: new Date('2026-07-09T09:00:00Z'),
          createdFromAnalysis: null,
        },
      ]);

      const versions = await service.listByDocument(userId, 'doc-1');

      expect(prisma.resumeVersion.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { resumeDocumentId: 'doc-1' },
          orderBy: { versionNumber: 'desc' },
        }),
      );
      expect(versions).toEqual([
        expect.objectContaining({
          id: 'v-2',
          versionNumber: 2,
          source: 'STRENGTHENED',
          company: 'Acme',
          roleTitle: 'Dev Sênior',
        }),
        expect.objectContaining({
          id: 'v-1',
          versionNumber: 1,
          source: 'ORIGINAL',
          company: null,
          roleTitle: null,
        }),
      ]);
      expect(versions[0]).not.toHaveProperty('content');
    });
  });
});
