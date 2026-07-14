import { RiStageStatus } from '@prisma/client';
import { RecommendationStage } from './recommendation.stage';
import { StageExecutionError } from '../errors';
import type { AnalysisRef } from './stage.types';

const analysisRef: AnalysisRef = {
  id: 'analysis-1',
  userId: 'user-1',
  jobOpportunityId: 'opp-1',
  resumeDocumentId: 'doc-1',
};

const RAW_DESCRIPTION =
  'Buscamos experiencia solida com Kubernetes em producao e observabilidade ' +
  'com metricas e tracing. PostgreSQL em alto volume e um diferencial.';

const RAW_RESUME =
  'Felipe Lima. Operou clusters Kubernetes em producao com deploys automatizados. ' +
  'Modelou bancos PostgreSQL de alto volume.';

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
      text: 'Observabilidade com métricas e tracing',
      kind: 'must',
      category: 'hard_skill',
      keywords: ['observabilidade'],
    },
  ],
  responsibilities: [],
};

const resumeOutput = {
  schemaVersion: 1,
  content: {
    schemaVersion: 1,
    basics: { name: 'Felipe', links: [] },
    skills: [],
    experiences: [
      {
        id: 'exp-1',
        company: 'Acme',
        role: 'Backend',
        bullets: [
          {
            id: 'exp-1:b-1',
            text: 'Operou clusters Kubernetes em producao com deploys automatizados.',
          },
        ],
      },
    ],
    education: [],
  },
  grounding: { cached: false, droppedBullets: 0, summaryDropped: false },
};

const gapOutput = {
  schemaVersion: 1,
  diagnosis: {
    schemaVersion: 1,
    fitScore: 40,
    fitLabel: 'Parcial',
    confidence: 'normal',
    summaryParagraph: 'resumo',
    strongEvidences: [],
    priorityGaps: [
      {
        requirementId: 'req-1',
        requirementText: 'Observabilidade com métricas e tracing',
        whyItMatters: 'Requisito essencial da vaga.',
        severity: 'alta',
      },
    ],
    differentiators: [],
    coverage: {
      must: { strong: 0, partial: 0, missing: 1 },
      nice: { strong: 0, partial: 0, missing: 0 },
    },
    narrativeSource: 'llm',
  },
};

function buildPrisma() {
  const outputs: Record<string, unknown> = {
    JOB_EXTRACTION: jobOutput,
    RESUME_EXTRACTION: resumeOutput,
    GAP_DETECTION: gapOutput,
  };

  return {
    analysisStageRun: {
      findUnique: jest.fn(async ({ where }: any) => ({
        status: RiStageStatus.COMPLETED,
        output: outputs[where.analysisId_stage.stage],
      })),
    },
    jobOpportunity: {
      findUnique: jest.fn(async () => ({ rawDescription: RAW_DESCRIPTION })),
    },
    resumeDocument: {
      findUnique: jest.fn(async () => ({ rawText: RAW_RESUME })),
    },
  };
}

const validItem = {
  requirementId: 'req-1',
  category: 'missing_skill',
  problem: 'A vaga exige observabilidade e o currículo não mostra isso.',
  jobExcerpt: 'observabilidade com metricas e tracing',
  resumeExcerpt: null,
  evidenceFound: false,
  suggestion: 'Adicione evidência concreta de observabilidade.',
  suggestedText: 'Implantou observabilidade com métricas e tracing em produção.',
  targetSection: 'experience',
  targetItemId: null,
  impact: 'alto',
};

describe('RecommendationStage — grounding enforce', () => {
  const llm = {
    hasApiKey: true,
    model: 'gpt-4o-mini',
    requestValidated: jest.fn(),
  };
  const promptLoader = { loadWithGuardrails: jest.fn().mockReturnValue('system') };

  const buildStage = () =>
    new RecommendationStage(buildPrisma() as any, llm as any, promptLoader as any);

  beforeEach(() => {
    jest.clearAllMocks();
    promptLoader.loadWithGuardrails.mockReturnValue('system');
    (llm as any).hasApiKey = true;
  });

  it('accepts grounded items and persists grounding stats', async () => {
    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: { schemaVersion: 1, recommendations: [validItem] },
    });

    const result = await buildStage().execute(analysisRef);
    const output = result.output as any;

    expect(output.source).toBe('llm');
    expect(output.recommendations).toHaveLength(1);
    expect(output.grounding).toMatchObject({ generated: 1, accepted: 1, dropped: 0 });
    expect(result.model).toBe('gpt-4o-mini');
  });

  it('drops items whose jobExcerpt is not grounded in the job description', async () => {
    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: {
        schemaVersion: 1,
        recommendations: [
          validItem,
          {
            ...validItem,
            jobExcerpt: 'certificacao AWS Solutions Architect obrigatoria',
          },
        ],
      },
    });

    const output = (await buildStage().execute(analysisRef)).output as any;

    expect(output.recommendations).toHaveLength(1);
    expect(output.grounding.dropped).toBe(1);
    expect(output.grounding.droppedReasons).toContain('job_excerpt_not_grounded');
  });

  it('drops items claiming evidence whose resumeExcerpt is not in the resume', async () => {
    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: {
        schemaVersion: 1,
        recommendations: [
          {
            ...validItem,
            evidenceFound: true,
            resumeExcerpt: 'Liderou time global de plataforma de observabilidade',
          },
        ],
      },
    });

    const output = (await buildStage().execute(analysisRef)).output as any;

    // Item único reprovado ⇒ fallback templado assume.
    expect(output.source).toBe('template');
    expect(output.grounding.droppedReasons).toContain(
      'resume_excerpt_not_grounded',
    );
  });

  it('drops items pointing at nonexistent resume items', async () => {
    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: {
        schemaVersion: 1,
        recommendations: [
          validItem,
          { ...validItem, targetItemId: 'exp-9:b-9' },
        ],
      },
    });

    const output = (await buildStage().execute(analysisRef)).output as any;

    expect(output.recommendations).toHaveLength(1);
    expect(output.grounding.droppedReasons).toContain('target_item_not_found');
  });

  it('falls back to honest templates when the LLM fails entirely', async () => {
    llm.requestValidated.mockRejectedValue(
      new StageExecutionError('LLM não produziu resposta válida.'),
    );

    const result = await buildStage().execute(analysisRef);
    const output = result.output as any;

    expect(output.source).toBe('template');
    expect(result.model).toBeNull();
    expect(output.recommendations).toHaveLength(1);
    expect(output.recommendations[0]).toMatchObject({
      requirementId: 'req-1',
      evidenceFound: false,
      resumeExcerpt: null,
      impact: 'alto',
    });
    // Rastreabilidade mantida: trecho da vaga = texto do requisito.
    expect(output.recommendations[0].jobExcerpt).toBe(
      'Observabilidade com métricas e tracing',
    );
  });

  it('nullifies resumeExcerpt when evidenceFound is false', async () => {
    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: {
        schemaVersion: 1,
        recommendations: [
          {
            ...validItem,
            evidenceFound: false,
            resumeExcerpt: 'Operou clusters Kubernetes em producao',
          },
        ],
      },
    });

    const output = (await buildStage().execute(analysisRef)).output as any;

    expect(output.recommendations[0].resumeExcerpt).toBeNull();
  });
});
