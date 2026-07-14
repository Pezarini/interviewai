import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { ExportService } from './export.service';
import { buildSampleContent } from './__fixtures__/sample-content';

describe('ExportService', () => {
  const findFirst = jest.fn();
  const prisma = {
    resumeVersion: { findFirst },
  } as unknown as PrismaService;
  const service = new ExportService(prisma);

  beforeEach(() => {
    findFirst.mockReset();
  });

  it('404 quando a versão não existe ou pertence a outro usuário', async () => {
    findFirst.mockResolvedValue(null);

    await expect(
      service.export('user-1', 'version-1', 'docx'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'version-1', userId: 'user-1' },
      }),
    );
  });

  it('exporta DOCX com filename baseado na empresa (slug ASCII) e versão', async () => {
    findFirst.mockResolvedValue({
      versionNumber: 2,
      content: buildSampleContent(),
      createdFromAnalysis: {
        jobOpportunity: { company: 'Acme Soluções Ltda.' },
      },
    });

    const file = await service.export('user-1', 'version-1', 'docx');

    expect(file.fileName).toBe('curriculo-acme-solucoes-ltda-v2.docx');
    expect(file.mimeType).toBe(
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    expect(file.buffer.subarray(0, 2).toString('ascii')).toBe('PK');
  });

  it('exporta PDF da V1 ORIGINAL (sem análise) com filename sem empresa', async () => {
    findFirst.mockResolvedValue({
      versionNumber: 1,
      content: buildSampleContent(),
      createdFromAnalysis: null,
    });

    const file = await service.export('user-1', 'version-1', 'pdf');

    expect(file.fileName).toBe('curriculo-v1.pdf');
    expect(file.mimeType).toBe('application/pdf');
    expect(file.buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });
});
