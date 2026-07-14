import { RiStage, RiStageStatus } from '@prisma/client';
import { PipelineOrchestratorService } from './pipeline-orchestrator.service';
import { StageExecutionError } from './errors';
import type { StageRunResult } from './stages/stage.types';

/**
 * Fake mínimo do Prisma para o orquestrador: stage runs em memória com a
 * MESMA semântica de claim do updateMany (filtro por status IN (...)).
 */
function buildFakePrisma() {
  const stageRuns = new Map<
    RiStage,
    { status: RiStageStatus; attempt: number; errorMessage: string | null }
  >();
  const analysis = {
    id: 'analysis-1',
    userId: 'user-1',
    jobOpportunityId: 'opp-1',
    resumeDocumentId: 'doc-1',
    status: 'PENDING' as string,
    failedStage: null as RiStage | null,
  };

  for (const stage of [
    RiStage.JOB_EXTRACTION,
    RiStage.RESUME_EXTRACTION,
    RiStage.EVIDENCE_MATCHING,
    RiStage.GAP_DETECTION,
    RiStage.RECOMMENDATION,
  ]) {
    stageRuns.set(stage, {
      status: RiStageStatus.PENDING,
      attempt: 0,
      errorMessage: null,
    });
  }

  const prisma = {
    resumeAnalysis: {
      findUnique: jest.fn(async () => ({ ...analysis })),
      update: jest.fn(async ({ data }: any) => {
        if (data.status) analysis.status = data.status;
        if ('failedStage' in data) analysis.failedStage = data.failedStage ?? null;
        return { ...analysis };
      }),
    },
    analysisStageRun: {
      findUnique: jest.fn(async ({ where }: any) => {
        const run = stageRuns.get(where.analysisId_stage.stage);
        return run ? { status: run.status } : null;
      }),
      updateMany: jest.fn(async ({ where, data }: any) => {
        const run = stageRuns.get(where.stage);
        if (!run || !where.status.in.includes(run.status)) {
          return { count: 0 };
        }
        run.status = data.status;
        run.attempt += 1;
        run.errorMessage = null;
        return { count: 1 };
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const run = stageRuns.get(where.analysisId_stage.stage)!;
        if (data.status) run.status = data.status;
        if ('errorMessage' in data) run.errorMessage = data.errorMessage;
        return run;
      }),
    },
  };

  return { prisma, stageRuns, analysis };
}

function stubExecutor(stage: RiStage, impl?: () => Promise<StageRunResult>) {
  return {
    stage,
    execute: jest.fn(
      impl ??
        (async () => ({ input: { stage }, output: { ok: true }, model: 'test' })),
    ),
  };
}

function buildOrchestrator(
  prisma: unknown,
  overrides: Partial<Record<RiStage, ReturnType<typeof stubExecutor>>> = {},
) {
  const finalizer = { finalize: jest.fn(async () => undefined) };
  const executors = {
    [RiStage.JOB_EXTRACTION]:
      overrides[RiStage.JOB_EXTRACTION] ?? stubExecutor(RiStage.JOB_EXTRACTION),
    [RiStage.RESUME_EXTRACTION]:
      overrides[RiStage.RESUME_EXTRACTION] ??
      stubExecutor(RiStage.RESUME_EXTRACTION),
    [RiStage.EVIDENCE_MATCHING]:
      overrides[RiStage.EVIDENCE_MATCHING] ??
      stubExecutor(RiStage.EVIDENCE_MATCHING),
    [RiStage.GAP_DETECTION]:
      overrides[RiStage.GAP_DETECTION] ?? stubExecutor(RiStage.GAP_DETECTION),
    [RiStage.RECOMMENDATION]:
      overrides[RiStage.RECOMMENDATION] ?? stubExecutor(RiStage.RECOMMENDATION),
  };

  const orchestrator = new PipelineOrchestratorService(
    prisma as any,
    finalizer as any,
    executors[RiStage.JOB_EXTRACTION] as any,
    executors[RiStage.RESUME_EXTRACTION] as any,
    executors[RiStage.EVIDENCE_MATCHING] as any,
    executors[RiStage.GAP_DETECTION] as any,
    executors[RiStage.RECOMMENDATION] as any,
  );

  return { orchestrator, finalizer, executors };
}

describe('PipelineOrchestratorService', () => {
  it('runs all 5 Phase-A stages in level order and finalizes', async () => {
    const { prisma, stageRuns } = buildFakePrisma();
    const { orchestrator, finalizer, executors } = buildOrchestrator(prisma);

    await orchestrator.run('analysis-1');

    for (const executor of Object.values(executors)) {
      expect(executor.execute).toHaveBeenCalledTimes(1);
    }
    for (const run of stageRuns.values()) {
      expect(run.status).toBe('COMPLETED');
    }
    expect(finalizer.finalize).toHaveBeenCalledWith('analysis-1');
  });

  it('skips COMPLETED stages on re-run (resume after crash pays only what is left)', async () => {
    const { prisma, stageRuns } = buildFakePrisma();
    stageRuns.get(RiStage.JOB_EXTRACTION)!.status = RiStageStatus.COMPLETED;
    stageRuns.get(RiStage.RESUME_EXTRACTION)!.status = RiStageStatus.COMPLETED;
    stageRuns.get(RiStage.EVIDENCE_MATCHING)!.status = RiStageStatus.COMPLETED;

    const { orchestrator, finalizer, executors } = buildOrchestrator(prisma);

    await orchestrator.run('analysis-1');

    expect(executors[RiStage.JOB_EXTRACTION].execute).not.toHaveBeenCalled();
    expect(executors[RiStage.EVIDENCE_MATCHING].execute).not.toHaveBeenCalled();
    expect(executors[RiStage.GAP_DETECTION].execute).toHaveBeenCalledTimes(1);
    expect(executors[RiStage.RECOMMENDATION].execute).toHaveBeenCalledTimes(1);
    expect(finalizer.finalize).toHaveBeenCalledTimes(1);
  });

  it('marks the stage and the analysis FAILED (with failedStage) on stage error', async () => {
    const { prisma, stageRuns, analysis } = buildFakePrisma();
    const failing = stubExecutor(RiStage.JOB_EXTRACTION, async () => {
      throw new StageExecutionError('LLM não produziu resposta válida.');
    });
    const { orchestrator, finalizer, executors } = buildOrchestrator(prisma, {
      [RiStage.JOB_EXTRACTION]: failing,
    });

    await orchestrator.run('analysis-1');

    expect(stageRuns.get(RiStage.JOB_EXTRACTION)!.status).toBe('FAILED');
    expect(stageRuns.get(RiStage.JOB_EXTRACTION)!.errorMessage).toContain(
      'LLM não produziu',
    );
    expect(analysis.status).toBe('FAILED');
    expect(analysis.failedStage).toBe(RiStage.JOB_EXTRACTION);
    expect(executors[RiStage.EVIDENCE_MATCHING].execute).not.toHaveBeenCalled();
    expect(finalizer.finalize).not.toHaveBeenCalled();
  });

  it('marks the analysis FAILED when finalization itself fails', async () => {
    const { prisma, analysis } = buildFakePrisma();
    const { orchestrator, finalizer } = buildOrchestrator(prisma);
    finalizer.finalize.mockRejectedValue(
      new StageExecutionError('Estágio GAP_DETECTION não está concluído.'),
    );

    await orchestrator.run('analysis-1');

    expect(analysis.status).toBe('FAILED');
  });

  it('aborts quietly when a concurrent runner owns a stage (claim count 0)', async () => {
    const { prisma, stageRuns } = buildFakePrisma();
    stageRuns.get(RiStage.JOB_EXTRACTION)!.status = RiStageStatus.RUNNING;

    const { orchestrator, finalizer, executors } = buildOrchestrator(prisma);

    await orchestrator.run('analysis-1');

    expect(executors[RiStage.JOB_EXTRACTION].execute).not.toHaveBeenCalled();
    expect(executors[RiStage.EVIDENCE_MATCHING].execute).not.toHaveBeenCalled();
    expect(finalizer.finalize).not.toHaveBeenCalled();
  });

  it('re-runs FAILED stages on retry (claim accepts PENDING and FAILED)', async () => {
    const { prisma, stageRuns } = buildFakePrisma();
    stageRuns.get(RiStage.JOB_EXTRACTION)!.status = RiStageStatus.FAILED;
    stageRuns.get(RiStage.RESUME_EXTRACTION)!.status = RiStageStatus.COMPLETED;

    const { orchestrator, finalizer, executors } = buildOrchestrator(prisma);

    await orchestrator.run('analysis-1');

    expect(executors[RiStage.JOB_EXTRACTION].execute).toHaveBeenCalledTimes(1);
    expect(executors[RiStage.RESUME_EXTRACTION].execute).not.toHaveBeenCalled();
    expect(stageRuns.get(RiStage.JOB_EXTRACTION)!.status).toBe('COMPLETED');
    expect(finalizer.finalize).toHaveBeenCalledTimes(1);
  });

  it('does nothing when the analysis is already READY', async () => {
    const { prisma, analysis } = buildFakePrisma();
    analysis.status = 'READY';

    const { orchestrator, finalizer, executors } = buildOrchestrator(prisma);

    await orchestrator.run('analysis-1');

    expect(executors[RiStage.JOB_EXTRACTION].execute).not.toHaveBeenCalled();
    expect(finalizer.finalize).not.toHaveBeenCalled();
    expect(prisma.resumeAnalysis.update).not.toHaveBeenCalled();
  });
});
