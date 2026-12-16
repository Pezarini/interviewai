import {
  finalizeJobExtraction,
  jobExtractionSchema,
} from './job-extraction.schema';
import {
  assignResumeContentIds,
  resumeExtractionSchema,
} from './resume-content.schema';
import { evidenceAssistSchema } from './evidence-assist.schema';

describe('jobExtractionSchema', () => {
  const validPayload = {
    schemaVersion: 1,
    company: 'Stripe',
    roleTitle: 'Senior Backend Engineer',
    seniority: 'SENIOR',
    workModel: 'Remoto',
    location: 'São Paulo - SP',
    requirements: [
      {
        text: 'Experiência com Kubernetes em produção',
        kind: 'must',
        category: 'hard_skill',
        keywords: ['kubernetes', 'k8s'],
      },
      {
        text: 'Experiência com Kubernetes em produção',
        kind: 'must',
        category: 'hard_skill',
        keywords: ['kubernetes'],
      },
      {
        text: 'Inglês avançado',
        kind: 'nice',
        category: 'language',
        keywords: ['ingles'],
      },
    ],
    responsibilities: ['Desenhar sistemas distribuídos'],
  };

  it('accepts a valid payload and normalizes slugs', () => {
    const parsed = jobExtractionSchema.parse(validPayload);
    expect(parsed.seniority).toBe('senior');
    expect(parsed.workModel).toBe('remoto');
  });

  it('degrades unknown slugs to null instead of failing', () => {
    const parsed = jobExtractionSchema.parse({
      ...validPayload,
      seniority: 'staff',
      workModel: 'anywhere',
    });
    expect(parsed.seniority).toBeNull();
    expect(parsed.workModel).toBeNull();
  });

  it('rejects payloads without requirements', () => {
    const result = jobExtractionSchema.safeParse({
      ...validPayload,
      requirements: [],
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid requirement kinds', () => {
    const result = jobExtractionSchema.safeParse({
      ...validPayload,
      requirements: [
        { text: 'Requisito', kind: 'mandatory', category: 'other', keywords: ['x'] },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('finalize dedupes by normalized text and assigns stable ids', () => {
    const output = finalizeJobExtraction(jobExtractionSchema.parse(validPayload));
    expect(output.requirements).toHaveLength(2);
    expect(output.requirements.map((requirement) => requirement.id)).toEqual([
      'req-1',
      'req-2',
    ]);
  });
});

describe('resumeExtractionSchema', () => {
  const validPayload = {
    schemaVersion: 1,
    basics: { name: 'Felipe Lima', links: [] },
    summary: 'Engenheiro backend com foco em sistemas distribuídos.',
    skills: [{ name: 'Backend', keywords: ['node.js', 'postgresql'] }],
    experiences: [
      {
        company: 'Acme',
        role: 'Backend Engineer',
        bullets: [
          'Construiu APIs REST de alto volume com Node.js',
          'Operou clusters Kubernetes em produção',
        ],
      },
    ],
    education: [],
    projects: [],
    certifications: [],
    languages: [],
  };

  it('accepts a valid payload', () => {
    expect(resumeExtractionSchema.safeParse(validPayload).success).toBe(true);
  });

  it('rejects bullets that are too short to be real content', () => {
    const result = resumeExtractionSchema.safeParse({
      ...validPayload,
      experiences: [
        { company: 'Acme', role: 'Dev', bullets: ['curto'] },
      ],
    });
    expect(result.success).toBe(false);
  });

  it('assigns deterministic ids by index', () => {
    const content = assignResumeContentIds(
      resumeExtractionSchema.parse(validPayload),
    );

    expect(content.summary?.id).toBe('summary');
    expect(content.skills[0].id).toBe('skill-1');
    expect(content.experiences[0].id).toBe('exp-1');
    expect(content.experiences[0].bullets.map((bullet) => bullet.id)).toEqual([
      'exp-1:b-1',
      'exp-1:b-2',
    ]);
  });
});

describe('evidenceAssistSchema', () => {
  it('accepts an empty claims array', () => {
    const parsed = evidenceAssistSchema.parse({ schemaVersion: 1, claims: [] });
    expect(parsed.claims).toEqual([]);
  });

  it('rejects claims with excerpts that are too short', () => {
    const result = evidenceAssistSchema.safeParse({
      schemaVersion: 1,
      claims: [{ requirementId: 'req-1', itemId: 'exp-1:b-1', excerpt: 'curto' }],
    });
    expect(result.success).toBe(false);
  });
});
