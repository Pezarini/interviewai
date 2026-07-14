import { BadRequestException } from '@nestjs/common';
import { execFileSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  DOCX_MIME_TYPE,
  FileParserService,
  PDF_MIME_TYPE,
} from './file-parser.service';

const fixturePath = (name: string): string =>
  join(__dirname, '__fixtures__', name);

const fixture = (name: string): Buffer => readFileSync(fixturePath(name));

describe('FileParserService', () => {
  let service: FileParserService;

  beforeEach(() => {
    service = new FileParserService();
  });

  // pdf.js loads its worker via dynamic import, which jest's VM rejects
  // (--experimental-vm-modules). Parsing runs in a real Node child process —
  // the same runtime the server uses — against the same fixture.
  it('extracts text from a real PDF fixture (real Node runtime)', () => {
    const text = execFileSync(
      process.execPath,
      [fixturePath('parse-pdf-cli.js'), fixturePath('sample-resume.pdf')],
      { encoding: 'utf-8' },
    );

    expect(text).toContain('Desenvolvedor Backend Node.js');
    expect(text).toContain('Kubernetes');
  });

  it('extracts text from a real DOCX fixture', async () => {
    const text = await service.extractText(
      fixture('sample-resume.docx'),
      DOCX_MIME_TYPE,
    );

    expect(text).toContain('Engenheira de Software');
    expect(text).toContain('PostgreSQL');
  });

  it('collapses whitespace in the extracted text', async () => {
    const text = await service.extractText(
      fixture('sample-resume.docx'),
      DOCX_MIME_TYPE,
    );

    expect(text).not.toMatch(/\s{2,}/);
    expect(text).toBe(text.trim());
  });

  it('rejects unsupported mime types', async () => {
    await expect(
      service.extractText(Buffer.from('plain text'), 'text/plain'),
    ).rejects.toThrow(BadRequestException);
  });

  it('reports pdf and docx as supported, others as not', () => {
    expect(service.isSupported(PDF_MIME_TYPE)).toBe(true);
    expect(service.isSupported(DOCX_MIME_TYPE)).toBe(true);
    expect(service.isSupported('image/png')).toBe(false);
  });
});
