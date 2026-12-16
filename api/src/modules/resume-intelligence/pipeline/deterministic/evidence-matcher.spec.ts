import type { ResumeContent } from '../../types/resume-content';
import type { JobRequirement } from '../schemas/job-extraction.schema';
import { matchEvidence } from './evidence-matcher';

const resume: ResumeContent = {
  schemaVersion: 1,
  basics: { name: 'Felipe', links: [] },
  summary: {
    id: 'summary',
    text: 'Engenheiro backend com experiência em sistemas distribuídos.',
  },
  skills: [
    { id: 'skill-1', name: 'Infra', keywords: ['Docker', 'Terraform'] },
  ],
  experiences: [
    {
      id: 'exp-1',
      company: 'Acme',
      role: 'Backend Engineer',
      bullets: [
        { id: 'exp-1:b-1', text: 'Operou clusters K8s de alta disponibilidade' },
        { id: 'exp-1:b-2', text: 'Modelou bancos PostgreSQL para alto volume' },
      ],
    },
  ],
  education: [],
};

const requirement = (
  id: string,
  text: string,
  keywords: string[],
): JobRequirement => ({
  id,
  text,
  kind: 'must',
  category: 'hard_skill',
  keywords,
});

describe('matchEvidence', () => {
  it('marks strong when a keyword hits a contextual bullet (via alias k8s↔kubernetes)', () => {
    const [match] = matchEvidence(
      [requirement('req-1', 'Experiência com Kubernetes', ['kubernetes'])],
      resume,
    );

    expect(match.status).toBe('strong');
    expect(match.matchedKeywords).toEqual(['kubernetes']);
    expect(match.resumeRefs[0]).toMatchObject({
      itemId: 'exp-1:b-1',
      source: 'deterministic',
    });
  });

  it('marks partial when the keyword only appears in the skills list', () => {
    const [match] = matchEvidence(
      [requirement('req-1', 'Experiência com Docker', ['docker'])],
      resume,
    );

    expect(match.status).toBe('partial');
    expect(match.resumeRefs[0].itemId).toBe('skill-1');
  });

  it('marks missing when no keyword appears anywhere', () => {
    const [match] = matchEvidence(
      [requirement('req-1', 'Experiência com GraphQL', ['graphql'])],
      resume,
    );

    expect(match.status).toBe('missing');
    expect(match.resumeRefs).toEqual([]);
    expect(match.matchedKeywords).toEqual([]);
  });

  it('does not false-positive on word prefixes (java vs javascript)', () => {
    const withJs: ResumeContent = {
      ...resume,
      experiences: [
        {
          id: 'exp-1',
          company: 'Acme',
          role: 'Dev',
          bullets: [
            { id: 'exp-1:b-1', text: 'Desenvolveu aplicações com JavaScript moderno' },
          ],
        },
      ],
    };

    const [match] = matchEvidence(
      [requirement('req-1', 'Experiência com Java', ['java'])],
      withJs,
    );

    expect(match.status).toBe('missing');
  });

  it('matches case- and diacritics-insensitively', () => {
    const [match] = matchEvidence(
      [
        requirement('req-1', 'Sistemas distribuídos', [
          'sistemas distribuidos',
        ]),
      ],
      resume,
    );

    expect(match.status).toBe('strong');
    expect(match.resumeRefs[0].itemId).toBe('summary');
  });
});
