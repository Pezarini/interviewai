import { AlignmentType, Document, Packer, Paragraph, TextRun } from 'docx';
import type { ExportEntry, ExportLayout, ExportSection } from './export-layout';

/**
 * Renderer DOCX (lib `docx`, builder programático → Buffer em memória).
 * Mapeia o modelo de seções do export-layout — mesma fonte do renderer PDF,
 * garantindo paridade de conteúdo entre os formatos.
 *
 * Tamanhos em half-points: nome 18pt (36), títulos de seção 10pt (20)
 * uppercase, corpo 11pt (22).
 */

const BODY_SIZE = 22;
const MUTED_COLOR = '595959';

function sectionTitle(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 280, after: 120 },
    border: {
      bottom: { style: 'single', size: 4, color: 'BFBFBF' },
    },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        size: 20,
        color: '404040',
      }),
    ],
  });
}

function bodyParagraph(text: string): Paragraph {
  return new Paragraph({
    spacing: { after: 80 },
    children: [new TextRun({ text, size: BODY_SIZE })],
  });
}

function bulletParagraph(text: string): Paragraph {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 60 },
    children: [new TextRun({ text, size: BODY_SIZE })],
  });
}

function entryParagraphs(entry: ExportEntry): Paragraph[] {
  const paragraphs: Paragraph[] = [
    new Paragraph({
      spacing: { before: 120, after: 40 },
      children: [new TextRun({ text: entry.heading, bold: true, size: BODY_SIZE })],
    }),
  ];

  if (entry.subheading) {
    paragraphs.push(
      new Paragraph({
        spacing: { after: 60 },
        children: [
          new TextRun({ text: entry.subheading, size: 20, color: MUTED_COLOR }),
        ],
      }),
    );
  }

  paragraphs.push(...entry.bullets.map(bulletParagraph));
  return paragraphs;
}

function sectionParagraphs(section: ExportSection): Paragraph[] {
  const paragraphs: Paragraph[] = [sectionTitle(section.title)];

  switch (section.kind) {
    case 'paragraph':
      paragraphs.push(bodyParagraph(section.text));
      break;
    case 'list':
      paragraphs.push(...section.items.map(bulletParagraph));
      break;
    case 'entries':
      for (const entry of section.entries) {
        paragraphs.push(...entryParagraphs(entry));
      }
      break;
  }

  return paragraphs;
}

export async function renderDocx(layout: ExportLayout): Promise<Buffer> {
  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { after: layout.headline || layout.contactLine ? 40 : 160 },
      children: [new TextRun({ text: layout.name, bold: true, size: 36 })],
    }),
  ];

  if (layout.headline) {
    children.push(
      new Paragraph({
        spacing: { after: 40 },
        children: [new TextRun({ text: layout.headline, size: BODY_SIZE })],
      }),
    );
  }

  if (layout.contactLine) {
    children.push(
      new Paragraph({
        spacing: { after: 160 },
        children: [
          new TextRun({ text: layout.contactLine, size: 20, color: MUTED_COLOR }),
        ],
      }),
    );
  }

  for (const section of layout.sections) {
    children.push(...sectionParagraphs(section));
  }

  const document = new Document({
    styles: {
      default: {
        document: { run: { font: 'Calibri' } },
      },
    },
    sections: [{ children }],
  });

  return Packer.toBuffer(document);
}
