// pdfmake exporta uma instância de classe (métodos no prototype) — o
// `import * as` do TS (__importStar) copia só propriedades próprias e perderia
// setFonts/createPdf. O import-equals preserva o objeto real do require.
import pdfmake = require('pdfmake');
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { ExportEntry, ExportLayout, ExportSection } from './export-layout';

/**
 * Renderer PDF (pdfmake 0.3 server-side, doc-definition declarativa → Buffer).
 * Usa exclusivamente as fontes standard-14 (Helvetica) — zero assets de fonte
 * no deploy. Mapeia o mesmo modelo de seções do renderer DOCX.
 */

const STANDARD_FONTS = {
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique',
  },
};

const ALLOWED_LOCAL_RESOURCES = new Set(
  Object.values(STANDARD_FONTS.Helvetica),
);

let configured = false;

function configure(): void {
  if (configured) return;
  pdfmake.setFonts(STANDARD_FONTS);
  // O conteúdo exportado é 100% texto: além das fontes standard-14 (que o
  // pdfmake resolve pela política de acesso local), nega qualquer acesso a
  // URL/disco que um doc-definition pudesse disparar.
  pdfmake.setUrlAccessPolicy(() => false);
  pdfmake.setLocalAccessPolicy((path) => ALLOWED_LOCAL_RESOURCES.has(path));
  configured = true;
}

function entryContent(entry: ExportEntry): Content[] {
  const content: Content[] = [{ text: entry.heading, style: 'entryHeading' }];

  if (entry.subheading) {
    content.push({ text: entry.subheading, style: 'entrySubheading' });
  }

  if (entry.bullets.length > 0) {
    content.push({ ul: entry.bullets, style: 'bulletList' });
  }

  return content;
}

function sectionContent(section: ExportSection): Content[] {
  const content: Content[] = [
    { text: section.title.toUpperCase(), style: 'sectionTitle' },
  ];

  switch (section.kind) {
    case 'paragraph':
      content.push({ text: section.text, style: 'body' });
      break;
    case 'list':
      content.push({ ul: section.items, style: 'bulletList' });
      break;
    case 'entries':
      for (const entry of section.entries) {
        content.push(...entryContent(entry));
      }
      break;
  }

  return content;
}

export function renderPdf(layout: ExportLayout): Promise<Buffer> {
  configure();

  const content: Content[] = [{ text: layout.name, style: 'name' }];

  if (layout.headline) {
    content.push({ text: layout.headline, style: 'headline' });
  }

  if (layout.contactLine) {
    content.push({ text: layout.contactLine, style: 'contact' });
  }

  for (const section of layout.sections) {
    content.push(...sectionContent(section));
  }

  const definition: TDocumentDefinitions = {
    pageSize: 'A4',
    pageMargins: [48, 48, 48, 48],
    content,
    defaultStyle: { font: 'Helvetica', fontSize: 10.5, lineHeight: 1.3 },
    styles: {
      name: { fontSize: 18, bold: true, margin: [0, 0, 0, 2] },
      headline: { fontSize: 11, margin: [0, 0, 0, 2] },
      contact: { fontSize: 9, color: '#595959', margin: [0, 0, 0, 12] },
      sectionTitle: {
        fontSize: 10,
        bold: true,
        characterSpacing: 0.8,
        color: '#404040',
        margin: [0, 14, 0, 6],
      },
      body: { margin: [0, 0, 0, 4] },
      entryHeading: { bold: true, margin: [0, 6, 0, 1] },
      entrySubheading: { fontSize: 9, color: '#595959', margin: [0, 0, 0, 3] },
      bulletList: { margin: [4, 0, 0, 4] },
    },
  };

  return pdfmake.createPdf(definition).getBuffer();
}
