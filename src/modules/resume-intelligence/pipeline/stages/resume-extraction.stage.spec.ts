import { ResumeExtractionStage } from './resume-extraction.stage';
import type { AnalysisRef } from './stage.types';

const analysisRef: AnalysisRef = {
  id: 'analysis-1',
  userId: 'user-1',
  jobOpportunityId: 'opp-1',
  resumeDocumentId: 'doc-1',
};

describe('ResumeExtractionStage', () => {
  const prisma = {
    resumeDocument: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  const llm = { requestValidated: jest.fn() };
  const promptLoader = { loadWithGuardrails: jest.fn().mockReturnValue('system') };

  let stage: ResumeExtractionStage;

  beforeEach(() => {
    jest.clearAllMocks();
    promptLoader.loadWithGuardrails.mockReturnValue('system');
    stage = new ResumeExtractionStage(
      prisma as any,
      llm as any,
      promptLoader as any,
    );
  });

  it('completes from cache without calling the LLM when structuredData exists', async () => {
    const cachedContent = {
      schemaVersion: 1,
      basics: { name: 'Felipe', links: [] },
      skills: [],
      experiences: [],
      education: [],
    };
    prisma.resumeDocument.findUnique.mockResolvedValue({
      rawText: 'qualquer texto',
      structuredData: cachedContent,
    });

    const result = await stage.execute(analysisRef);

    expect(llm.requestValidated).not.toHaveBeenCalled();
    expect(result.model).toBeNull();
    expect((result.output as any).grounding.cached).toBe(true);
    expect((result.output as any).content).toEqual(cachedContent);
  });

  it('drops hallucinated bullets via the grounding gate and keeps grounded ones', async () => {
    const rawText =
      'Felipe Lima. Backend Engineer na Acme. ' +
      'Construiu APIs REST de alto volume com Node.js e PostgreSQL. ' +
      'Operou clusters Kubernetes em produção com observabilidade.';

    prisma.resumeDocument.findUnique.mockResolvedValue({
      rawText,
      structuredData: null,
    });
    prisma.resumeDocument.update.mockResolvedValue({});

    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: {
        schemaVersion: 1,
        basics: { name: 'Felipe Lima', links: [] },
        summary: null,
        skills: [{ name: 'Backend', keywords: ['node.js'] }],
        experiences: [
          {
            company: 'Acme',
            role: 'Backend Engineer',
            bullets: [
              'Construiu APIs REST de alto volume com Node.js e PostgreSQL',
              // Alucinação: não existe no rawText.
              'Liderou migração completa para AWS Lambda com Terraform e Serverless',
            ],
          },
        ],
        education: [],
        projects: [],
        certifications: [],
        languages: [],
      },
    });

    const result = await stage.execute(analysisRef);
    const output = result.output as any;

    expect(output.grounding.droppedBullets).toBe(1);
    expect(output.content.experiences[0].bullets).toHaveLength(1);
    expect(output.content.experiences[0].bullets[0]).toMatchObject({
      id: 'exp-1:b-1',
      text: 'Construiu APIs REST de alto volume com Node.js e PostgreSQL',
    });
    expect(result.model).toBe('gpt-4o-mini');

    // Side-write canônico do cache.
    expect(prisma.resumeDocument.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'doc-1' } }),
    );
  });

  it('fails when nothing usable survives extraction + gate', async () => {
    prisma.resumeDocument.findUnique.mockResolvedValue({
      rawText: 'Texto qualquer sem relação alguma.',
      structuredData: null,
    });
    llm.requestValidated.mockResolvedValue({
      model: 'gpt-4o-mini',
      data: {
        schemaVersion: 1,
        basics: { name: 'X', links: [] },
        summary: null,
        skills: [],
        experiences: [
          {
            company: 'Acme',
            role: 'Dev',
            bullets: ['Bullet completamente inventado sobre blockchain quantica'],
          },
        ],
        education: [],
        projects: [],
        certifications: [],
        languages: [],
      },
    });

    await expect(stage.execute(analysisRef)).rejects.toThrow(
      'Nenhum conteúdo aproveitável',
    );
  });
});
