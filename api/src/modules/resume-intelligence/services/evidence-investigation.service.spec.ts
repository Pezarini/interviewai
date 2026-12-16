import { ConflictException, NotFoundException } from '@nestjs/common';
import { computeAnswerHash } from '../pipeline/deterministic/evidence-memory';
import { evidenceExtractSchema } from '../pipeline/schemas/evidence-extract.schema';
import { evidenceRewriteSchema } from '../pipeline/schemas/evidence-rewrite.schema';
import { EvidenceInvestigationService } from './evidence-investigation.service';

const HAPPY_ANSWER = 'Sim, desenvolvi uma API em Java com Spring no trabalho.';
const CONTEXT_EXCERPT = 'desenvolvi uma API em Java com Spring';

const job = {
  schemaVersion: 1,
  company: null,
  roleTitle: 'Dev',
  seniority: null,
  workModel: null,
  location: null,
  responsibilities: [],
  requirements: [
    {
      id: 'req-1',
      text: 'Experiência com Java',
      kind: 'must',
      category: 'hard_skill',
      keywords: ['java', 'spring'],
    },
    {
      id: 'req-2',
      text: 'Conhecimento de Spring',
      kind: 'nice',
      category: 'hard_skill',
      keywords: ['spring'],
    },
  ],
};

const extractResult = (over: Record<string, unknown> = {}) => ({
  data: {
    schemaVersion: 1,
    technology: 'Java',
    contextExcerpt: CONTEXT_EXCERPT,
    context: 'API em Java com Spring',
    seniority: null,
    duration: null,
    impact: null,
    keywords: ['java', 'spring'],
    typeMismatch: null,
    ...over,
  },
  model: 'gpt-4o-mini',
  attempts: 1,
  tokens: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
});

const generateResult = (over: Record<string, unknown> = {}) => ({
  data: {
    schemaVersion: 1,
    suggestion: 'Adicione a experiência com Java ao currículo.',
    suggestedText: 'Desenvolvi uma API em Java com Spring.',
    projectName: null,
    appliedKeywords: ['java', 'spring', 'java'],
    impact: 'alto',
    ...over,
  },
  model: 'gpt-4o-mini',
  attempts: 1,
  tokens: { promptTokens: 12, completionTokens: 8, totalTokens: 20 },
});

const viewFromData = (data: any) => ({
  id: 'rec-1',
  order: 1,
  requirementId: data.requirementId ?? 'req-1',
  evidenceId: data.evidenceId ?? null,
  category: 'missing_skill',
  problem: 'p',
  jobExcerpt: 'Experiência com Java',
  resumeExcerpt: null,
  evidenceFound: false,
  suggestion: data.suggestion,
  suggestedText: data.suggestedText,
  targetSection: data.targetSection,
  targetItemId: data.targetItemId ?? null,
  impact: 'alto',
  decision: data.decision,
  editedText: data.editedText ?? null,
  decidedAt: data.decidedAt ?? null,
});

interface SetupOptions {
  memory?: unknown;
  evidenceId?: string | null;
  status?: string;
}

function setup(opts: SetupOptions = {}) {
  const recRow = {
    id: 'rec-1',
    analysisId: 'an-1',
    requirementId: 'req-1',
    evidenceId: opts.evidenceId ?? null,
    analysis: {
      id: 'an-1',
      status: opts.status ?? 'READY',
      evidenceMemory: opts.memory ?? null,
    },
  };

  const prisma = {
    resumeRecommendation: {
      findFirst: jest.fn().mockResolvedValue(recRow),
      findUnique: jest
        .fn()
        .mockResolvedValue(
          viewFromData({ suggestion: 's', suggestedText: 't', targetSection: 'experience', decision: 'PENDING' }),
        ),
      update: jest.fn(({ data }: any) => Promise.resolve(viewFromData(data))),
    },
    analysisStageRun: {
      findUnique: jest.fn().mockResolvedValue({ status: 'COMPLETED', output: job }),
    },
    resumeAnalysis: { update: jest.fn().mockResolvedValue({}) },
    $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
  };

  const llm = {
    requestValidated: jest.fn(),
    hasApiKey: true,
    model: 'gpt-4o-mini',
  };
  const promptLoader = { loadWithGuardrails: jest.fn(() => '') };

  const service = new EvidenceInvestigationService(
    prisma as any,
    llm as any,
    promptLoader as any,
  );
  return { service, prisma, llm };
}

/** Routes extract vs generate by schema reference. */
const routeLlm = (
  llm: { requestValidated: jest.Mock },
  handlers: { extract?: () => unknown; generate?: () => unknown },
) => {
  llm.requestValidated.mockImplementation(async (req: any) => {
    if (req.schema === evidenceExtractSchema) {
      if (!handlers.extract) throw new Error('unexpected extract');
      return handlers.extract();
    }
    if (req.schema === evidenceRewriteSchema) {
      if (!handlers.generate) throw new Error('unexpected generate');
      return handlers.generate();
    }
    throw new Error('unexpected schema');
  });
};

describe('EvidenceInvestigationService', () => {
  it('resolves professional evidence into grounded resume text (two stages)', async () => {
    const { service, prisma, llm } = setup();
    routeLlm(llm, { extract: () => extractResult(), generate: () => generateResult() });

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'professional',
      answer: HAPPY_ANSWER,
    });

    expect(result.status).toBe('resolved');
    expect(result.recommendation.suggestedText).toBe('Desenvolvi uma API em Java com Spring.');
    expect(result.recommendation.targetSection).toBe('experience');
    expect(result.recommendation.decision).toBe('PENDING');
    expect(result.recommendation.evidenceFound).toBe(false);
    expect(result.evidenceId).toMatch(/^ev-\d+$/);
    // keywords: dedupe + subset of requirement + grounded, cap 3
    expect(result.appliedKeywords).toEqual(['java', 'spring']);
    // decision reset + null target on the persisted row
    const update = prisma.resumeRecommendation.update.mock.calls[0][0].data;
    expect(update.decision).toBe('PENDING');
    expect(update.editedText).toBeNull();
    expect(update.targetItemId).toBeNull();
    // evidenceFound is never flipped to true
    expect(update).not.toHaveProperty('evidenceFound');
  });

  it('suggests reusing the evidence for other covered requirements', async () => {
    const { service, llm } = setup();
    routeLlm(llm, { extract: () => extractResult(), generate: () => generateResult() });

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'professional',
      answer: HAPPY_ANSWER,
    });

    expect(result.reuseSuggestions).toEqual([
      { evidenceId: result.evidenceId, requirementId: 'req-2' },
    ]);
  });

  it('returns an honest unresolvable result for "none" without calling the LLM', async () => {
    const { service, llm, prisma } = setup();

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'none',
    });

    expect(result.status).toBe('unresolvable');
    expect(result.message).toContain('não se resolve por texto');
    expect(llm.requestValidated).not.toHaveBeenCalled();
    expect(prisma.resumeAnalysis.update).not.toHaveBeenCalled();
  });

  it('classifies vague answers as unresolvable (extraction not grounded)', async () => {
    const { service, llm, prisma } = setup();
    routeLlm(llm, {
      extract: () =>
        extractResult({ contextExcerpt: 'trabalhei com kubernetes em producao' }),
    });

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'professional',
      answer: 'usei um pouco',
    });

    expect(result.status).toBe('unresolvable');
    // no text generated, nothing persisted
    expect(llm.requestValidated).toHaveBeenCalledTimes(1);
    expect(prisma.resumeAnalysis.update).not.toHaveBeenCalled();
  });

  it('signals a type mismatch without reclassifying (stage 2 waits)', async () => {
    const { service, llm, prisma } = setup();
    routeLlm(llm, {
      extract: () =>
        extractResult({
          typeMismatch: { proposedType: 'academic_project', reason: 'parece um trabalho da faculdade' },
        }),
    });

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'professional',
      answer: HAPPY_ANSWER,
    });

    expect(result.status).toBe('needs_confirmation');
    expect(result.typeMismatch).toEqual({
      proposedType: 'academic_project',
      reason: 'parece um trabalho da faculdade',
    });
    // extraction persisted (stage 1), generation NOT run
    expect(prisma.resumeAnalysis.update).toHaveBeenCalledTimes(1);
    expect(llm.requestValidated).toHaveBeenCalledTimes(1);
    expect(prisma.resumeRecommendation.update).not.toHaveBeenCalled();
  });

  it('falls back to a grounded template when the prose exaggerates', async () => {
    const { service, llm } = setup();
    routeLlm(llm, {
      extract: () => extractResult(),
      generate: () => generateResult({ suggestedText: 'Otimizei o fluxo da equipe em escala.' }),
    });

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'professional',
      answer: HAPPY_ANSWER,
    });

    expect(result.status).toBe('resolved');
    // template is built verbatim from the grounded excerpt
    expect(result.recommendation.suggestedText).toBe('Desenvolvi uma API em Java com Spring.');
  });

  it('blocks course evidence phrased as professional experience (proportionality → template)', async () => {
    const { service, llm } = setup();
    const answer = 'Fiz um curso de Java com projeto prático na Alura.';
    routeLlm(llm, {
      extract: () =>
        extractResult({
          contextExcerpt: 'curso de Java com projeto prático',
          context: 'curso de Java',
          keywords: ['java'],
        }),
      generate: () =>
        generateResult({ suggestedText: 'Tenho experiência profissional com Java.' }),
    });

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'course',
      answer,
    });

    expect(result.status).toBe('resolved');
    expect(result.recommendation.targetSection).toBe('skills');
    expect(result.recommendation.suggestedText).toBe('Java (curso)');
  });

  it('is idempotent: same answer already applied → unchanged, no LLM', async () => {
    const answerHash = computeAnswerHash('rec-1', HAPPY_ANSWER);
    const entry = {
      id: 'ev-1',
      requirementIds: ['req-1'],
      evidenceType: 'professional',
      entities: {
        technology: 'Java',
        seniority: null,
        duration: null,
        context: 'API',
        impact: null,
        keywords: ['java'],
      },
      contextExcerpt: CONTEXT_EXCERPT,
      rawAnswer: HAPPY_ANSWER,
      answerHash,
      llm: { extract: null, generate: null },
      updatedAt: '2026-07-15T00:00:00.000Z',
    };
    const { service, llm } = setup({ memory: [entry], evidenceId: 'ev-1' });

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'professional',
      answer: HAPPY_ANSWER,
    });

    expect(result.status).toBe('unchanged');
    expect(llm.requestValidated).not.toHaveBeenCalled();
  });

  it('reuses a stored evidence entry without re-extracting', async () => {
    const entry = {
      id: 'ev-5',
      requirementIds: ['req-9'],
      evidenceType: 'professional',
      entities: {
        technology: 'Java',
        seniority: null,
        duration: null,
        context: 'API em Java',
        impact: null,
        keywords: ['java', 'spring'],
      },
      contextExcerpt: CONTEXT_EXCERPT,
      rawAnswer: HAPPY_ANSWER,
      answerHash: 'whatever',
      llm: { extract: null, generate: null },
      updatedAt: '2026-07-15T00:00:00.000Z',
    };
    const { service, llm } = setup({ memory: [entry] });
    routeLlm(llm, { generate: () => generateResult() });

    const result = await service.investigate('user-1', 'rec-1', {
      evidenceType: 'professional',
      reuseEvidenceId: 'ev-5',
    });

    expect(result.status).toBe('resolved');
    // only the generation stage ran — no extraction
    expect(llm.requestValidated).toHaveBeenCalledTimes(1);
    expect(llm.requestValidated.mock.calls[0][0].schema).toBe(evidenceRewriteSchema);
  });

  it('preserves the extracted evidence when generation fails', async () => {
    const { service, llm, prisma } = setup();
    routeLlm(llm, {
      extract: () => extractResult(),
      generate: () => {
        throw new Error('llm down');
      },
    });

    await expect(
      service.investigate('user-1', 'rec-1', {
        evidenceType: 'professional',
        answer: HAPPY_ANSWER,
      }),
    ).rejects.toThrow('llm down');

    // stage 1 persisted the evidence; the recommendation was NOT touched
    expect(prisma.resumeAnalysis.update).toHaveBeenCalledTimes(1);
    expect(prisma.resumeRecommendation.update).not.toHaveBeenCalled();
  });

  it('generates no text when extraction fails', async () => {
    const { service, llm, prisma } = setup();
    routeLlm(llm, {
      extract: () => {
        throw new Error('extract down');
      },
    });

    await expect(
      service.investigate('user-1', 'rec-1', {
        evidenceType: 'professional',
        answer: HAPPY_ANSWER,
      }),
    ).rejects.toThrow('extract down');

    expect(prisma.resumeAnalysis.update).not.toHaveBeenCalled();
    expect(llm.requestValidated).toHaveBeenCalledTimes(1);
  });

  it('rejects when the analysis is not READY', async () => {
    const { service } = setup({ status: 'RUNNING' });
    await expect(
      service.investigate('user-1', 'rec-1', { evidenceType: 'professional', answer: HAPPY_ANSWER }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects when the recommendation is not found', async () => {
    const { service, prisma } = setup();
    prisma.resumeRecommendation.findFirst.mockResolvedValue(null);
    await expect(
      service.investigate('user-1', 'rec-1', { evidenceType: 'professional', answer: HAPPY_ANSWER }),
    ).rejects.toThrow(NotFoundException);
  });

  describe('clearEvidence', () => {
    it('unlinks the evidence, resets the decision and restores a placeholder', async () => {
      const { service, prisma } = setup();

      const view = await service.clearEvidence('user-1', 'rec-1');

      const data = prisma.resumeRecommendation.update.mock.calls[0][0].data;
      expect(data.evidenceId).toBeNull();
      expect(data.decision).toBe('PENDING');
      expect(data.editedText).toBeNull();
      expect(data.decidedAt).toBeNull();
      expect(data.suggestedText).toContain('[Descreva');
      expect(view.decision).toBe('PENDING');
    });

    it('rejects when the recommendation is not owned', async () => {
      const { service, prisma } = setup();
      prisma.resumeRecommendation.findFirst.mockResolvedValue(null);
      await expect(service.clearEvidence('user-1', 'rec-1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
