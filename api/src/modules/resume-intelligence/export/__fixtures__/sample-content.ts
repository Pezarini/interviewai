import type { ResumeContent } from '../../types/resume-content';

/** ResumeContent completo para os specs da camada de exportação. */
export function buildSampleContent(
  overrides: Partial<ResumeContent> = {},
): ResumeContent {
  return {
    schemaVersion: 1,
    basics: {
      name: 'Ana Souza',
      headline: 'Engenheira de Software Sênior',
      email: 'ana@example.com',
      phone: '+55 11 99999-0000',
      location: 'São Paulo, SP',
      links: ['https://linkedin.com/in/ana'],
    },
    summary: {
      id: 'summary',
      text: 'Engenheira com 8 anos de experiência em sistemas distribuídos.',
    },
    skills: [
      { id: 'skill-1', name: 'Node.js', keywords: ['NestJS', 'Express'] },
      { id: 'skill-2', name: 'PostgreSQL', keywords: [] },
    ],
    experiences: [
      {
        id: 'exp-1',
        company: 'Acme Soluções',
        role: 'Engenheira de Software Sênior',
        startDate: 'jan 2021',
        endDate: 'atual',
        location: 'Remoto',
        bullets: [
          { id: 'exp-1:b-1', text: 'Liderei a migração para microsserviços.' },
          { id: 'exp-1:b-2', text: 'Reduzi o tempo de deploy em 60%.' },
        ],
      },
      {
        id: 'exp-2',
        company: 'Beta Tech',
        role: 'Desenvolvedora Pleno',
        startDate: '2018',
        endDate: '2020',
        bullets: [{ id: 'exp-2:b-1', text: 'Mantive APIs REST em produção.' }],
      },
    ],
    education: [
      {
        id: 'edu-1',
        institution: 'USP',
        degree: 'Bacharelado em Ciência da Computação',
        period: '2013 – 2017',
      },
    ],
    projects: [
      {
        id: 'proj-1',
        name: 'Observability Kit',
        description: 'Toolkit open-source de métricas para Node.js.',
      },
    ],
    certifications: ['AWS Solutions Architect Associate'],
    languages: ['Português (nativo)', 'Inglês (avançado)'],
    ...overrides,
  };
}
