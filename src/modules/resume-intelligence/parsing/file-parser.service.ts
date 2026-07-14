import { BadRequestException, Injectable } from '@nestjs/common';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';

export const PDF_MIME_TYPE = 'application/pdf';
export const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export const SUPPORTED_RESUME_MIME_TYPES = [
  PDF_MIME_TYPE,
  DOCX_MIME_TYPE,
] as const;

@Injectable()
export class FileParserService {
  isSupported(mimeType: string): boolean {
    return (SUPPORTED_RESUME_MIME_TYPES as readonly string[]).includes(mimeType);
  }

  /**
   * Extracts plain text from a resume file buffer. Whitespace is collapsed —
   * the result is the grounding corpus, not a layout-faithful rendering.
   */
  async extractText(buffer: Buffer, mimeType: string): Promise<string> {
    switch (mimeType) {
      case PDF_MIME_TYPE:
        return this.extractPdfText(buffer);
      case DOCX_MIME_TYPE:
        return this.extractDocxText(buffer);
      default:
        throw new BadRequestException(
          'Formato não suportado. Envie um arquivo PDF ou DOCX.',
        );
    }
  }

  private async extractPdfText(buffer: Buffer): Promise<string> {
    const parser = new PDFParse({ data: buffer });
    try {
      const data = await parser.getText();
      return this.normalize(data.text);
    } finally {
      await parser.destroy();
    }
  }

  private async extractDocxText(buffer: Buffer): Promise<string> {
    const result = await mammoth.extractRawText({ buffer });
    return this.normalize(result.value);
  }

  private normalize(text: string): string {
    return text.replace(/\s+/g, ' ').trim();
  }
}
