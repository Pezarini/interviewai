import { renderPdf } from './pdf-renderer';
import { buildExportLayout } from './export-layout';
import { buildSampleContent } from './__fixtures__/sample-content';

describe('renderPdf', () => {
  it('gera um Buffer PDF válido com conteúdo', async () => {
    const buffer = await renderPdf(buildExportLayout(buildSampleContent()));

    expect(buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    // Trailer padrão de PDF no fim do arquivo.
    expect(buffer.subarray(-32).toString('ascii')).toContain('%%EOF');
    expect(buffer.length).toBeGreaterThan(1_000);
  });

  it('renderiza layout mínimo sem seções opcionais', async () => {
    const layout = buildExportLayout(
      buildSampleContent({
        summary: undefined,
        skills: [],
        projects: undefined,
        certifications: undefined,
        languages: undefined,
      }),
    );

    const buffer = await renderPdf(layout);

    expect(buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });
});
