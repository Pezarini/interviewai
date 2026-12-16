import {
  BadRequestException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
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
      // pageJoiner padrão do pdf-parse é '\n-- page_number of total_number --'.
      // Esse marcador entrava no raw_text (o corpus de grounding) e ainda fazia
      // um PDF sem texto (currículo só-imagem) parecer ter conteúdo, furando o
      // guard de "não foi possível extrair texto". Vazio = sem marcador.
      const data = await parser.getText({ pageJoiner: '' });
      return this.normalize(data.text);
    } catch {
      // PDF vazio/corrompido: pdf-parse lança InvalidPDFException. Traduzimos
      // para um 4xx amigável em vez de deixar virar 500 Internal Server Error.
      throw new UnprocessableEntityException(
        'Não foi possível ler o PDF. Verifique se o arquivo não está corrompido ou vazio e tente novamente.',
      );
    } finally {
      // destroy() pode falhar num parser em estado inválido — não deixe isso
      // mascarar o erro amigável acima como 500.
      try {
        await parser.destroy();
      } catch {
        /* ignora */
      }
    }
  }

  private async extractDocxText(buffer: Buffer): Promise<string> {
    try {
      const result = await mammoth.extractRawText({ buffer });
      return this.normalize(result.value);
    } catch {
      // DOCX corrompido/ilegível: mammoth lança. Mesmo tratamento amigável.
      throw new UnprocessableEntityException(
        'Não foi possível ler o arquivo DOCX. Verifique se o arquivo não está corrompido e tente novamente.',
      );
    }
  }

  private normalize(text: string): string {
    return text.replace(/\s+/g, ' ').trim();
  }
}
