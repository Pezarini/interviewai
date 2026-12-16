import {
  BadRequestException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { trackEvent } from '../../../common/analytics/track';
import { FileParserService } from '../parsing/file-parser.service';

export interface UploadedResumeFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const DOCUMENT_SELECT = {
  id: true,
  fileName: true,
  mimeType: true,
  sizeBytes: true,
  createdAt: true,
} as const;

@Injectable()
export class DocumentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileParser: FileParserService,
  ) {}

  async upload(userId: string, file?: UploadedResumeFile) {
    if (!file) {
      throw new BadRequestException('Envie um arquivo de currículo.');
    }

    if (!this.fileParser.isSupported(file.mimetype)) {
      throw new BadRequestException(
        'Formato não suportado. Envie um arquivo PDF ou DOCX.',
      );
    }

    const rawText = await this.fileParser.extractText(file.buffer, file.mimetype);
    if (!rawText) {
      throw new UnprocessableEntityException(
        'Não foi possível extrair texto do arquivo. Verifique se o currículo não é apenas imagem.',
      );
    }

    const document = await this.prisma.resumeDocument.create({
      data: {
        userId,
        fileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        rawText,
      },
      select: DOCUMENT_SELECT,
    });

    trackEvent('resume.uploaded', userId, {
      documentId: document.id,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    });

    return document;
  }

  async list(userId: string) {
    return this.prisma.resumeDocument.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: DOCUMENT_SELECT,
    });
  }
}
