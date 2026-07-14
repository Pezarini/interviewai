import { buildExportLayout } from './export-layout';
import { buildSampleContent } from './__fixtures__/sample-content';

describe('buildExportLayout', () => {
  it('monta o cabeçalho com nome, headline e linha de contato', () => {
    const layout = buildExportLayout(buildSampleContent());

    expect(layout.name).toBe('Ana Souza');
    expect(layout.headline).toBe('Engenheira de Software Sênior');
    expect(layout.contactLine).toBe(
      'ana@example.com · +55 11 99999-0000 · São Paulo, SP · https://linkedin.com/in/ana',
    );
  });

  it('produz as seções completas na ordem canônica', () => {
    const layout = buildExportLayout(buildSampleContent());

    expect(layout.sections.map((section) => section.title)).toEqual([
      'Resumo profissional',
      'Habilidades',
      'Experiência profissional',
      'Formação acadêmica',
      'Projetos',
      'Certificações',
      'Idiomas',
    ]);
  });

  it('formata habilidades com e sem keywords', () => {
    const layout = buildExportLayout(buildSampleContent());
    const skills = layout.sections.find((s) => s.title === 'Habilidades');

    expect(skills).toEqual({
      kind: 'list',
      title: 'Habilidades',
      items: ['Node.js — NestJS, Express', 'PostgreSQL'],
    });
  });

  it('monta entradas de experiência com período, localização e bullets', () => {
    const layout = buildExportLayout(buildSampleContent());
    const experience = layout.sections.find(
      (s) => s.title === 'Experiência profissional',
    );

    expect(experience).toMatchObject({
      kind: 'entries',
      entries: [
        {
          heading: 'Engenheira de Software Sênior — Acme Soluções',
          subheading: 'jan 2021 – atual · Remoto',
          bullets: [
            'Liderei a migração para microsserviços.',
            'Reduzi o tempo de deploy em 60%.',
          ],
        },
        {
          heading: 'Desenvolvedora Pleno — Beta Tech',
          subheading: '2018 – 2020',
          bullets: ['Mantive APIs REST em produção.'],
        },
      ],
    });
  });

  it('omite seções vazias ou ausentes', () => {
    const layout = buildExportLayout(
      buildSampleContent({
        summary: undefined,
        skills: [],
        projects: undefined,
        certifications: [],
        languages: undefined,
      }),
    );

    expect(layout.sections.map((section) => section.title)).toEqual([
      'Experiência profissional',
      'Formação acadêmica',
    ]);
  });

  it('descarta itens vazios sem derrubar a seção', () => {
    const layout = buildExportLayout(
      buildSampleContent({
        skills: [
          { id: 'skill-1', name: '  ', keywords: ['ignorada'] },
          { id: 'skill-2', name: 'Docker', keywords: ['', '  '] },
        ],
      }),
    );
    const skills = layout.sections.find((s) => s.title === 'Habilidades');

    expect(skills).toEqual({
      kind: 'list',
      title: 'Habilidades',
      items: ['Docker'],
    });
  });

  it('usa fallback de nome e omite contato quando basics está mínimo', () => {
    const layout = buildExportLayout(
      buildSampleContent({
        basics: { name: '', links: [] },
      }),
    );

    expect(layout.name).toBe('Currículo');
    expect(layout.headline).toBeUndefined();
    expect(layout.contactLine).toBeUndefined();
  });
});
