import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { RecommendationService } from './recommendation.service';

/** Recomendação com evidência no currículo — "Aceitar" é legítimo. */
const grounded = { id: 'rec-1', evidenceFound: true, evidenceId: null };
/** Lacuna sem evidência e sem investigação — "Aceitar" inventaria experiência. */
const ungrounded = { id: 'rec-1', evidenceFound: false, evidenceId: null };
/** Lacuna já investigada pelo usuário — volta a ser aceitável. */
const investigated = { id: 'rec-1', evidenceFound: false, evidenceId: 'ev-1' };

describe('RecommendationService', () => {
  const userId = 'user-1';

  const prisma = {
    resumeAnalysis: { findFirst: jest.fn() },
    resumeRecommendation: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };

  let service: RecommendationService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new RecommendationService(prisma as any);
  });

  describe('list', () => {
    it('404 quando a análise não pertence ao usuário', async () => {
      prisma.resumeAnalysis.findFirst.mockResolvedValue(null);

      await expect(service.list(userId, 'analysis-x')).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.resumeRecommendation.findMany).not.toHaveBeenCalled();
    });

    it('retorna as recomendações em ordem canônica', async () => {
      prisma.resumeAnalysis.findFirst.mockResolvedValue({ id: 'analysis-1' });
      prisma.resumeRecommendation.findMany.mockResolvedValue([{ id: 'r1' }]);

      const result = await service.list(userId, 'analysis-1');

      expect(result).toEqual([{ id: 'r1' }]);
      expect(prisma.resumeRecommendation.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { analysisId: 'analysis-1' },
          orderBy: { order: 'asc' },
        }),
      );
    });
  });

  describe('decide', () => {
    it('404 quando a recomendação é de outro usuário', async () => {
      prisma.resumeRecommendation.findFirst.mockResolvedValue(null);

      await expect(
        service.decide(userId, 'rec-x', { decision: 'ACCEPTED' } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('400 quando EDITED vem sem editedText', async () => {
      prisma.resumeRecommendation.findFirst.mockResolvedValue({ id: 'rec-1' });

      await expect(
        service.decide(userId, 'rec-1', { decision: 'EDITED' } as any),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.decide(userId, 'rec-1', {
          decision: 'EDITED',
          editedText: '   ',
        } as any),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.resumeRecommendation.update).not.toHaveBeenCalled();
    });

    it('EDITED persiste o texto do usuário verbatim + decidedAt', async () => {
      prisma.resumeRecommendation.findFirst.mockResolvedValue({ id: 'rec-1' });
      prisma.resumeRecommendation.update.mockResolvedValue({ id: 'rec-1' });

      const editedText = ' Meu texto, exatamente assim. ';
      await service.decide(userId, 'rec-1', {
        decision: 'EDITED',
        editedText,
      } as any);

      const updateArg = prisma.resumeRecommendation.update.mock.calls[0][0];
      expect(updateArg.data.decision).toBe('EDITED');
      expect(updateArg.data.editedText).toBe(editedText);
      expect(updateArg.data.decidedAt).toBeInstanceOf(Date);
    });

    it('decisão não-EDITED limpa o editedText', async () => {
      prisma.resumeRecommendation.findFirst.mockResolvedValue(grounded);
      prisma.resumeRecommendation.update.mockResolvedValue({ id: 'rec-1' });

      await service.decide(userId, 'rec-1', { decision: 'ACCEPTED' } as any);

      expect(prisma.resumeRecommendation.update.mock.calls[0][0].data).toMatchObject(
        { decision: 'ACCEPTED', editedText: null },
      );
    });

    // Anti-fabricação: a tela 7 já esconde "Aceitar" sem evidência — o servidor
    // não pode confiar só no cliente.
    it('409 ao ACEITAR recomendação sem evidência e sem investigação', async () => {
      prisma.resumeRecommendation.findFirst.mockResolvedValue(ungrounded);

      await expect(
        service.decide(userId, 'rec-1', { decision: 'ACCEPTED' } as any),
      ).rejects.toThrow(ConflictException);
      expect(prisma.resumeRecommendation.update).not.toHaveBeenCalled();
    });

    it('ACEITAR volta a ser permitido depois da investigação', async () => {
      prisma.resumeRecommendation.findFirst.mockResolvedValue(investigated);
      prisma.resumeRecommendation.update.mockResolvedValue({ id: 'rec-1' });

      await service.decide(userId, 'rec-1', { decision: 'ACCEPTED' } as any);

      expect(prisma.resumeRecommendation.update).toHaveBeenCalled();
    });

    it('IGNORED e EDITED seguem permitidos sem evidência (texto é do usuário)', async () => {
      prisma.resumeRecommendation.findFirst.mockResolvedValue(ungrounded);
      prisma.resumeRecommendation.update.mockResolvedValue({ id: 'rec-1' });

      await service.decide(userId, 'rec-1', { decision: 'IGNORED' } as any);
      await service.decide(userId, 'rec-1', {
        decision: 'EDITED',
        editedText: 'Fiz um curso de Kubernetes e subi um cluster local.',
      } as any);

      expect(prisma.resumeRecommendation.update).toHaveBeenCalledTimes(2);
    });

    it('voltar para PENDING desfaz a decisão (decidedAt null)', async () => {
      prisma.resumeRecommendation.findFirst.mockResolvedValue({ id: 'rec-1' });
      prisma.resumeRecommendation.update.mockResolvedValue({ id: 'rec-1' });

      await service.decide(userId, 'rec-1', { decision: 'PENDING' } as any);

      expect(prisma.resumeRecommendation.update.mock.calls[0][0].data).toMatchObject(
        { decision: 'PENDING', editedText: null, decidedAt: null },
      );
    });
  });
});
