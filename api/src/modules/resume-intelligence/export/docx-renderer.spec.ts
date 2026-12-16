import { renderDocx } from './docx-renderer';
import { buildExportLayout } from './export-layout';
import { buildSampleContent } from './__fixtures__/sample-content';

describe('renderDocx', () => {
  it('gera um Buffer DOCX válido (container ZIP) com conteúdo', async () => {
    const buffer = await renderDocx(buildExportLayout(buildSampleContent()));

    // DOCX é um ZIP: assinatura "PK".
    expect(buffer.subarray(0, 2).toString('ascii')).toBe('PK');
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

    const buffer = await renderDocx(layout);

    expect(buffer.subarray(0, 2).toString('ascii')).toBe('PK');
  });
});
