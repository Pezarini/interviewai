import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { trackEvent } from '../../../common/analytics/track';
import type { ResumeContent } from '../types/resume-content';
import { buildExportLayout } from './export-layout';
import { renderDocx } from './docx-renderer';
import { renderPdf } from './pdf-renderer';

export type ExportFormat = 'docx' | 'pdf';

export interface ExportFile {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
}

const MIME_TYPES: Record<ExportFormat, string> = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pdf: 'application/pdf',
};

/** "Acme Soluções Ltda." → "acme-solucoes-ltda" (ASCII, seguro p/ filename). */
function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

/**
 * Exportação on-demand de versões (E7). Nada é armazenado (decisão travada:
 * sem binários) — o Buffer é gerado em memória a partir do `content` imutável
 * da versão e respondido como attachment.
 */
@Injectable()
export class ExportService {
  constructor(private readonly prisma: PrismaService) {}

  async export(
    userId: string,
    versionId: string,
    format: ExportFormat,
  ): Promise<ExportFile> {
    const version = await this.prisma.resumeVersion.findFirst({
      where: { id: versionId, userId },
      select: {
        versionNumber: true,
        content: true,
        createdFromAnalysis: {
          select: { jobOpportunity: { select: { company: true } } },
        },
      },
    });

    if (!version) {
      throw new NotFoundException('Version not found');
    }

    const layout = buildExportLayout(
      version.content as unknown as ResumeContent,
    );
    const buffer =
      format === 'docx' ? await renderDocx(layout) : await renderPdf(layout);

    const company = version.createdFromAnalysis?.jobOpportunity.company;
    const companySlug = company ? slugify(company) : '';
    const fileName = `curriculo${companySlug ? `-${companySlug}` : ''}-v${version.versionNumber}.${format}`;

    trackEvent('resume.exported', userId, {
      versionId,
      format,
      versionNumber: version.versionNumber,
    });

    return { buffer, fileName, mimeType: MIME_TYPES[format] };
  }
}
