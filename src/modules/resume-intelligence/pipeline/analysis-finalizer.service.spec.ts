import { RiStage, RiStageStatus } from '@prisma/client';
import { AnalysisFinalizerService } from './analysis-finalizer.service';
import { StageExecutionError } from './errors';

const diagnosis = {
  schemaVersion: 1,
  fitScore: 62,
  fitLabel: 'Boa',
  confidence: 'normal',
  summaryParagraph: 'Boa aderência técnica.',
  strongEvidences: [],
  priorityGaps: [],
  differentiators: [],
  coverage: {
    must: { strong: 2, partial: 1, missing: 1 },
    nice: { strong: 0, partial: 0, missing: 1 },
  },
  narrativeSource: 'llm',
};

const recommendations = [
  {
    requirementId: 'req-3',
    category: 'missing_skill',
    problem: 'Sem evidência de observabilidade.',
    jobExcerpt: 'observabilidade e monitoramento',
    resumeExcerpt: null,
    evidenceFound: false,
    suggestion: 'Adicione evidência concreta.',
    suggestedText: 'Implantou observabilidade com métricas e tracing.',
    targetSection: 'experience',
    targetItemId: null,
    impact: 'alto',
  },
  {
    requirementId: 'req-1',
    category: 'unquantified',
    problem: 'Bullet sem números.',
    jobExcerpt: 'backend com escalabilidade',
    resumeExcerpt: 'Construiu APIs REST de alto volume',
    evidenceFound: true,
    suggestion: 'Quantifique o volume.',
    suggestedText: 'Construiu APIs REST processando 40M req/mês.',
    targetSection: 'experience',
    targetItemId: 'exp-1:b-1',
    impact: 'medio',
  },
];

describe('AnalysisFinalizerService', () => {
  const tx = {
    // `update` com `select: { userId: true }` devolve os campos selecionados —
    // a finalização lê o userId de volta para emitir o evento de analytics.
    resumeAnalysis: { update: jest.fn(async () => ({ userId: 'user-1' })) },
    resumeRecommendation: { deleteMany: jest.fn(), createMany: jest.fn() },
  };

  const outputs: Record<string, unknown> = {
    [RiStage.GAP_DETECTION]: { schemaVersion: 1, diagnosis },
    [RiStage.RECOMMENDATION]: {
      schemaVersion: 1,
      recommendations,
      grounding: { generated: 2, accepted: 2, dropped: 0, droppedReasons: [] },
      source: 'llm',
    },
  };

  const prisma = {
    analysisStageRun: {
      findUnique: jest.fn(async ({ where }: any) => ({
        status: RiStageStatus.COMPLETED,
        output: outputs[where.analysisId_stage.stage],
      })),
    },
    $transaction: jest.fn(async (fn: (tx: unknown) => unknown) => fn(tx)),
  };

  let service: AnalysisFinalizerService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.analysisStageRun.findUnique.mockImplementation(
      async ({ where }: any) => ({
        status: RiStageStatus.COMPLETED,
        output: outputs[where.analysisId_stage.stage],
      }),
    );
    service = new AnalysisFinalizerService(prisma as any);
  });

  it('writes READY + fitScore/fitLabel/diagnosis and materializes recommendations in one tx', async () => {
    await service.finalize('analysis-1');

    expect(tx.resumeAnalysis.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'analysis-1' },
        data: expect.objectContaining({
          status: 'READY',
          fitScore: 62,
          fitLabel: 'Boa',
          diagnosis,
          failedStage: null,
        }),
      }),
    );

    // Idempotência: apaga antes de inserir.
    expect(tx.resumeRecommendation.deleteMany).toHaveBeenCalledWith({
      where: { analysisId: 'analysis-1' },
    });

    const createManyArg = tx.resumeRecommendation.createMany.mock.calls[0][0];
    expect(createManyArg.data).toHaveLength(2);
    expect(createManyArg.data[0]).toMatchObject({
      analysisId: 'analysis-1',
      order: 1,
      // Vínculo requisito↔recomendação recuperado na materialização (Fase 1).
      requirementId: 'req-3',
      evidenceFound: false,
      resumeExcerpt: null,
      jobExcerpt: 'observabilidade e monitoramento',
    });
    expect(createManyArg.data[1]).toMatchObject({
      order: 2,
      requirementId: 'req-1',
      targetItemId: 'exp-1:b-1',
      evidenceFound: true,
    });
  });

  it('throws when a prerequisite stage output is missing', async () => {
    prisma.analysisStageRun.findUnique.mockResolvedValue({
      status: RiStageStatus.PENDING,
      output: null,
    });

    await expect(service.finalize('analysis-1')).rejects.toThrow(
      StageExecutionError,
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
