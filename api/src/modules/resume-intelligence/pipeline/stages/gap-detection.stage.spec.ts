import { RiStageStatus } from '@prisma/client';
import { GapDetectionStage } from './gap-detection.stage';
import { StageExecutionError } from '../errors';
import type { AnalysisRef } from './stage.types';

const analysisRef: AnalysisRef = {
  id: 'analysis-1',
  userId: 'user-1',
  jobOpportunityId: 'opp-1',
  resumeDocumentId: 'doc-1',
};

const jobOutput = {
  schemaVersion: 1,
  company: 'Stripe',
  roleTitle: 'Senior Backend Engineer',
  seniority: 'senior',
  workModel: 'remoto',
  location: null,
  requirements: [
    {
      id: 'req-1',
      text: 'Node.js',
      kind: 'must',
      category: 'hard_skill',
      keywords: ['node.js'],
    },
    {
      id: 'req-2',
      text: 'Kubernetes em produção',
      kind: 'must',
      category: 'hard_skill',
      keywords: ['kubernetes'],
    },
    {
      id: 'req-3',
      text: 'Observabilidade',
      kind: 'must',
      category: 'hard_skill',
      keywords: ['observabilidade'],
    },
    {
      id: 'req-4',
      text: 'GraphQL',
      kind: 'nice',
      category: 'hard_skill',
      keywords: ['graphql'],
    },
  ],
  responsibilities: [],
};

const resumeOutput = {
  schemaVersion: 1,
  content: {
    schemaVersion: 1,
    basics: { name: 'Felipe', links: [] },
    summary: { id: 'summary', text: 'Backend com Node.js e Kubernetes.' },
    skills: [{ id: 'skill-1', name: 'Backend', keywords: ['node.js'] }],
    experiences: [
      {
        id: 'exp-1',
        company: 'Acme',
        role: 'Backend',
        bullets: [
          { id: 'exp-1:b-1', text: 'Serviços Node.js de alto volume em produção.' },
          { id: 'exp-1:b-2', text: 'Operação de clusters Kubernetes.' },
        ],
      },
    ],
    education: [],
  },
  grounding: { cached: false, droppedBullets: 0, summaryDropped: false },
};

const evidenceOutput = {
  schemaVersion: 1,
  matches: [
    {
      requirementId: 'req-1',
      status: 'strong',
      matchedKeywords: ['node.js'],
      resumeRefs: [
        {
          itemId: 'exp-1:b-1',
          excerpt: 'Serviços Node.js de alto volume em produção.',
          source: 'deterministic',
        },
      ],
    },
    {
      requirementId: 'req-2',
      status: 'strong',
      matchedKeywords: ['kubernetes'],
      resumeRefs: [
        {
          itemId: 'exp-1:b-2',
          excerpt: 'Operação de clusters Kubernetes.',
          source: 'deterministic',
        },
      ],
    },
    {
      requirementId: 'req-3',
      status: 'missing',
      matchedKeywords: [],
      resumeRefs: [],
    },
    {
      requirementId: 'req-4',
      status: 'missing',
      matchedKeywords: [],
      resumeRefs: [],
    },
  ],
  assist: { enabled: true, ran: false, claimsAccepted: 0, claimsRejected: 0 },
};

function buildPrisma() {
  const outputs: Record<string, unknown> = {
    JOB_EXTRACTION: jobOutput,
    RESUME_EXTRACTION: resumeOutput,
    EVIDENCE_MATCHING: evidenceOutput,
  };

  return {
    analysisStageRun: {
      findUnique: jest.fn(async ({ where }: any) => ({
        status: RiStageStatus.COMPLETED,
        output: outputs[where.analysisId_stage.stage],
      })),
    },
  };
}

describe('GapDetectionStage', () => {
  const llm = {
    hasApiKey: true,
    model: 'gpt-4o-mini',
    requestValidated: jest.fn(),
  };
  const promptLoader = { loadWithGuardrails: jest.fn().mockReturnValue('system') };

  const buildStage = () =>
    new GapDetectionStage(buildPrisma() as any, llm as any, promptLoader as any);

  beforeEach(() => {
    jest.clearAllMocks();
    promptLoader.loadWithGuardrails.mockReturnValue('system');
    (llm as any).hasApiKey = true;
  });

  it('merges LLM narrative with deterministic numbers and enriches traceability', async () => {
    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: {
        schemaVersion: 1,
        summaryParagraph:
          'Sua base backend é sólida; observabilidade é a principal lacuna.',
        strongEvidences: [
          { requirementId: 'req-1', note: 'Node.js com evidência contextual.' },
        ],
        priorityGaps: [
          {
            requirementId: 'req-3',
            whyItMatters: 'Requisito essencial sem evidência.',
            severity: 'alta',
          },
        ],
        differentiators: [
          { itemId: 'exp-1:b-1', note: 'Alto volume em produção.' },
        ],
      },
    });

    const result = await buildStage().execute(analysisRef);
    const { diagnosis } = result.output as any;

    expect(diagnosis.narrativeSource).toBe('llm');
    // Determinístico: 2 strong must (6) de 3 must (9) + 1 nice missing = 6/10 = 60.
    expect(diagnosis.fitScore).toBe(60);
    expect(diagnosis.fitLabel).toBe('Boa');
    // Rastreabilidade enriquecida deterministicamente.
    expect(diagnosis.strongEvidences[0]).toMatchObject({
      requirementId: 'req-1',
      requirementText: 'Node.js',
      resumeExcerpt: 'Serviços Node.js de alto volume em produção.',
    });
    expect(diagnosis.priorityGaps[0].requirementText).toBe('Observabilidade');
    expect(diagnosis.differentiators[0].resumeExcerpt).toContain('Node.js');
    expect(result.model).toBe('gpt-4o-mini');
  });

  it('drops narrative items with invented or invalid ids', async () => {
    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: {
        schemaVersion: 1,
        summaryParagraph: 'Narrativa com ids inventados pelo modelo, de teste.',
        strongEvidences: [
          { requirementId: 'req-1', note: 'Válido: Node.js evidenciado.' },
          { requirementId: 'req-99', note: 'Id inventado — deve ser descartado.' },
          { requirementId: 'req-3', note: 'Missing não é evidência forte.' },
        ],
        priorityGaps: [
          {
            requirementId: 'req-2',
            whyItMatters: 'req-2 é strong — não é lacuna; deve ser descartado.',
            severity: 'alta',
          },
          {
            requirementId: 'req-3',
            whyItMatters: 'Lacuna real.',
            severity: 'alta',
          },
        ],
        differentiators: [
          { itemId: 'proj-77', note: 'Item inexistente — descartado.' },
        ],
      },
    });

    const { diagnosis } = (await buildStage().execute(analysisRef)).output as any;

    expect(diagnosis.strongEvidences).toHaveLength(1);
    expect(diagnosis.strongEvidences[0].requirementId).toBe('req-1');
    expect(diagnosis.priorityGaps.map((gap: any) => gap.requirementId)).toEqual([
      'req-3',
    ]);
    expect(diagnosis.differentiators).toHaveLength(0);
  });

  it('falls back to a deterministic narrative when the LLM fails (stage still completes)', async () => {
    llm.requestValidated.mockRejectedValue(
      new StageExecutionError('LLM não produziu resposta válida.'),
    );

    const result = await buildStage().execute(analysisRef);
    const { diagnosis } = result.output as any;

    expect(result.model).toBeNull();
    expect(diagnosis.narrativeSource).toBe('deterministic');
    expect(diagnosis.fitScore).toBe(60);
    expect(diagnosis.summaryParagraph).toContain('requisitos essenciais');
    // Gaps determinísticos com severidade derivada do rank.
    expect(diagnosis.priorityGaps.map((gap: any) => gap.requirementId)).toEqual([
      'req-3',
      'req-4',
    ]);
    expect(diagnosis.priorityGaps[0].severity).toBe('alta');
    expect(diagnosis.priorityGaps[1].severity).toBe('media');
  });
});
