/**
 * Dados de demonstração: um usuário com uma entrevista concluída (com
 * feedback) e uma análise de currículo concluída. Tudo é fictício e nada
 * chama a OpenAI.
 *
 * Só roda quando alguém executa este arquivo (o docker compose local faz isso
 * com SEED_DEMO=true). Se o usuário demo já existe, não altera nada. As notas
 * e o encaixe com a vaga usam as mesmas funções determinísticas da aplicação.
 */
import 'dotenv/config';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import {
  aggregateDimensionScores,
  aggregateThemeScores,
} from '../modules/ai/interview-turn-normalizer';
import { computeFeedbackScore } from '../modules/ai/feedback-scoring';
import type {
  InterviewFeedbackReport,
  InterviewPromptTurn,
} from '../modules/ai/ai.types';
import { RoleCatalogService } from '../modules/interviews/catalog/role-catalog.service';
import { InterviewPlannerService } from '../modules/interviews/plan/interview-planner.service';
import { finalizeJobExtraction } from '../modules/resume-intelligence/pipeline/schemas/job-extraction.schema';
import { assignResumeContentIds } from '../modules/resume-intelligence/pipeline/schemas/resume-content.schema';
import type { EvidenceMatch } from '../modules/resume-intelligence/pipeline/deterministic/evidence-matcher';
import { computeFitScore } from '../modules/resume-intelligence/pipeline/deterministic/fit-scoring';
import { applyRecommendations } from '../modules/resume-intelligence/pipeline/deterministic/rewrite-applier';
import type { DiagnosisPayload } from '../modules/resume-intelligence/types/diagnosis.types';

export const DEMO_EMAIL = 'demo@example.com';
export const DEMO_PASSWORD = 'demo1234';

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (days: number, minutes = 0) =>
  new Date(Date.now() - days * DAY + minutes * 60 * 1000);
const json = (value: unknown) => value as Prisma.InputJsonValue;

// ─── Entrevista ────────────────────────────────────────────────────────────

/** Duas perguntas por tema: [pergunta, resposta, clareza, profundidade, relevância, estrutura]. */
const ANSWERS: Array<[string, string, number, number, number, number]> = [
  [
    'Um cliente criou o mesmo pedido duas vezes por causa de um timeout. Por onde você começa?',
    'Eu exigiria uma chave de idempotência no cabeçalho. A API grava a chave junto com o resultado e, se a mesma chave chegar de novo, devolve a resposta original em vez de criar outro pedido.',
    8,
    8,
    9,
    8,
  ],
  [
    'E se duas requisições com a mesma chave chegarem ao mesmo tempo?',
    'Coloco um índice único na chave. A segunda inserção falha no banco e eu respondo com conflito ou espero a primeira terminar. Não confiaria só em consultar antes de gravar.',
    8,
    7,
    9,
    7,
  ],
  [
    'A listagem de pedidos ficou lenta depois que a base cresceu. Como você investiga?',
    'Olho o plano de execução da consulta, procuro varredura sequencial e verifico se há N+1 no ORM. Depois crio um índice composto na ordem do filtro e da ordenação.',
    7,
    7,
    8,
    7,
  ],
  [
    'Qual o custo desse índice?',
    'Deixa a escrita um pouco mais cara e ocupa espaço. Se a tabela recebe muita inserção, eu mediria antes e depois em vez de criar índice para tudo.',
    7,
    6,
    8,
    7,
  ],
  [
    'Você pegou um serviço com uma função de 300 linhas. O que faz primeiro?',
    'Escrevo testes que descrevem o comportamento atual e só então separo em funções menores, começando pelas partes sem efeito colateral.',
    8,
    6,
    8,
    7,
  ],
  [
    'Como você decide que já refatorou o suficiente?',
    'Quando a próxima mudança que preciso fazer fica fácil. Refatorar além disso costuma não se pagar.',
    7,
    5,
    7,
    6,
  ],
];

function buildInterview() {
  const catalog = new RoleCatalogService();
  catalog.onModuleInit();
  const plan = new InterviewPlannerService(catalog).buildPlan(
    'backend-node',
    'pleno',
    'demo',
  );
  const topics = plan.topics.slice(0, ANSWERS.length / 2);

  const turns = ANSWERS.map(
    ([question, answer, clarity, depth, relevance, structure], index) => ({
      order: index + 1,
      topicSlug: topics[Math.floor(index / 2)].slug,
      question,
      answer,
      scoreClarity: clarity,
      scoreDepth: depth,
      scoreRelevance: relevance,
      scoreStructure: structure,
      createdAt: daysAgo(2, index * 3),
      answeredAt: daysAgo(2, index * 3 + 2),
    }),
  );

  const promptTurns: InterviewPromptTurn[] = turns.map((turn) => ({
    order: turn.order,
    question: turn.question,
    answer: turn.answer,
    topicSlug: turn.topicSlug,
    clarityScore: turn.scoreClarity,
    depthScore: turn.scoreDepth,
    relevanceScore: turn.scoreRelevance,
    structureScore: turn.scoreStructure,
  }));

  const decision = computeFeedbackScore(promptTurns, turns.length);
  const verdicts = [
    'Boa solução de idempotência, com a corrida entre requisições coberta.',
    'Diagnóstico correto; faltou falar em como medir o ganho.',
    'Critério pragmático; vale detalhar como garantir que nada quebrou.',
  ];

  const report: InterviewFeedbackReport = {
    ...decision,
    scoreBand: 'Consistente para pleno',
    headline:
      'Raciocínio prático e seguro em APIs; o próximo passo é sustentar decisões com números.',
    senioritySignal: {
      perceived: 'pleno',
      target: 'pleno',
      readout:
        'As respostas partem do problema concreto e citam o custo das escolhas.',
    },
    dimensions: aggregateDimensionScores(promptTurns),
    strengths: [
      {
        title: 'Idempotência bem resolvida',
        evidence:
          'Propôs chave de idempotência e um índice único para a corrida entre requisições.',
      },
      {
        title: 'Testes antes de refatorar',
        evidence: 'Fixou o comportamento atual antes de mexer na função.',
      },
    ],
    growthAreas: [
      {
        title: 'Medir antes de decidir',
        whatHappened:
          'A discussão sobre o índice ficou sem uma meta ou uma métrica.',
        soWhat: 'Sem número, a escolha parece preferência.',
        fix: 'Diga qual latência espera e como vai comparar antes e depois.',
        priority: 'medium',
      },
    ],
    themeBreakdown: aggregateThemeScores(promptTurns, topics).map(
      (theme, index) => ({ ...theme, verdict: verdicts[index] ?? '' }),
    ),
    nextSteps: [
      {
        action: 'Treinar respostas que terminem com a métrica de sucesso.',
        why: 'Deixa claro como você saberia que a decisão funcionou.',
      },
    ],
    closingNote:
      'Entrevista de demonstração, com respostas e avaliação fictícias.',
  };

  return {
    plan: {
      ...plan,
      status: 'COMPLETED',
      currentTopicIndex: topics.length - 1,
      topics: topics.map((topic) => ({
        ...topic,
        maxQuestions: 2,
        questionsAsked: 2,
        covered: true,
      })),
    },
    turns,
    report,
  };
}

// ─── Currículo ─────────────────────────────────────────────────────────────

function buildResumeAnalysis() {
  const job = finalizeJobExtraction({
    schemaVersion: 1,
    company: 'Empresa Exemplo',
    roleTitle: 'Pessoa Desenvolvedora Backend',
    seniority: null,
    workModel: null,
    location: 'Remoto',
    requirements: [
      {
        text: 'Experiência com Node.js e TypeScript',
        kind: 'must',
        category: 'hard_skill',
        keywords: ['Node.js', 'TypeScript'],
      },
      {
        text: 'Modelagem de dados em PostgreSQL',
        kind: 'must',
        category: 'hard_skill',
        keywords: ['PostgreSQL'],
      },
      {
        text: 'Testes automatizados de APIs',
        kind: 'must',
        category: 'experience',
        keywords: ['testes'],
      },
      {
        text: 'Experiência com filas e processamento assíncrono',
        kind: 'nice',
        category: 'experience',
        keywords: ['filas'],
      },
    ],
    responsibilities: ['Desenvolver e manter APIs REST'],
  });

  const resume = assignResumeContentIds({
    schemaVersion: 1,
    basics: {
      name: 'Alex Exemplo',
      headline: 'Desenvolvimento backend',
      links: [],
    },
    summary: 'Desenvolvimento de APIs web há três anos.',
    skills: [
      { name: 'Node.js', keywords: ['TypeScript'] },
      { name: 'PostgreSQL', keywords: [] },
    ],
    experiences: [
      {
        company: 'Loja Fictícia',
        role: 'Desenvolvimento backend',
        startDate: '2023',
        bullets: [
          'Criei APIs REST em Node.js e TypeScript para o catálogo de produtos.',
          'Ajustei consultas lentas no PostgreSQL com novos índices.',
          'Escrevi testes para os principais endpoints.',
        ],
      },
    ],
    education: [
      {
        institution: 'Instituto Exemplo',
        degree: 'Análise de Sistemas',
        period: '2019–2022',
      },
    ],
    projects: [],
    certifications: [],
    languages: ['Português', 'Inglês'],
  });

  const [bulletApi, bulletDb, bulletTests] = resume.experiences[0].bullets;
  const matches: EvidenceMatch[] = [
    {
      requirementId: 'req-1',
      status: 'strong',
      matchedKeywords: ['Node.js', 'TypeScript'],
      resumeRefs: [
        {
          itemId: bulletApi.id,
          excerpt: bulletApi.text,
          source: 'deterministic',
        },
      ],
    },
    {
      requirementId: 'req-2',
      status: 'partial',
      matchedKeywords: ['PostgreSQL'],
      resumeRefs: [
        {
          itemId: bulletDb.id,
          excerpt: bulletDb.text,
          source: 'deterministic',
        },
      ],
    },
    {
      requirementId: 'req-3',
      status: 'partial',
      matchedKeywords: ['testes'],
      resumeRefs: [
        {
          itemId: bulletTests.id,
          excerpt: bulletTests.text,
          source: 'deterministic',
        },
      ],
    },
    {
      requirementId: 'req-4',
      status: 'missing',
      matchedKeywords: [],
      resumeRefs: [],
    },
  ];
  const fit = computeFitScore(job.requirements, matches, 6);
  const requirement = (id: string) =>
    job.requirements.find((item) => item.id === id)!.text;

  const diagnosis: DiagnosisPayload = {
    schemaVersion: 1,
    fitScore: fit.fitScore,
    fitLabel: fit.fitLabel,
    confidence: fit.confidence,
    coverage: fit.coverage,
    summaryParagraph:
      'O currículo mostra bem a base em Node.js e TypeScript. Banco de dados e testes aparecem, mas sem resultado, e não há evidência sobre filas.',
    strongEvidences: [
      {
        requirementId: 'req-1',
        requirementText: requirement('req-1'),
        note: 'Uso direto na experiência mais recente.',
        resumeExcerpt: bulletApi.text,
      },
    ],
    priorityGaps: [
      {
        requirementId: 'req-2',
        requirementText: requirement('req-2'),
        whyItMatters:
          'A vaga pede modelagem, e o texto só cita ajuste de consultas.',
        severity: 'media',
      },
      {
        requirementId: 'req-4',
        requirementText: requirement('req-4'),
        whyItMatters: 'Diferencial pedido pela vaga e ausente no currículo.',
        severity: 'media',
      },
    ],
    differentiators: [],
    narrativeSource: 'deterministic',
  };

  const recommendations = [
    {
      order: 1,
      requirementId: 'req-2',
      category: 'weak_evidence',
      problem: 'O ajuste no banco não mostra o que foi modelado nem o efeito.',
      jobExcerpt: requirement('req-2'),
      resumeExcerpt: bulletDb.text,
      evidenceFound: true,
      suggestion: 'Diga o que mudou no modelo e qual consulta melhorou.',
      suggestedText:
        'Modelei índices no PostgreSQL para as consultas de catálogo e eliminei varreduras sequenciais.',
      targetSection: 'experience',
      targetItemId: bulletDb.id,
      impact: 'alto',
      decision: 'ACCEPTED' as const,
    },
    {
      order: 2,
      requirementId: 'req-3',
      category: 'terminology',
      problem: 'A vaga fala em testes automatizados de APIs.',
      jobExcerpt: requirement('req-3'),
      resumeExcerpt: bulletTests.text,
      evidenceFound: true,
      suggestion: 'Use o termo da vaga, sem acrescentar o que não fez.',
      suggestedText:
        'Escrevi testes automatizados para os principais endpoints da API.',
      targetSection: 'experience',
      targetItemId: bulletTests.id,
      impact: 'medio',
      decision: 'PENDING' as const,
    },
    {
      order: 3,
      requirementId: 'req-1',
      category: 'summary_alignment',
      problem: 'O resumo não cita as tecnologias principais da vaga.',
      jobExcerpt: requirement('req-1'),
      resumeExcerpt: resume.summary!.text,
      evidenceFound: true,
      suggestion: 'Traga Node.js e TypeScript para o resumo.',
      suggestedText:
        'Desenvolvimento de APIs web com Node.js e TypeScript há três anos.',
      targetSection: 'summary',
      targetItemId: null,
      impact: 'medio',
      decision: 'ACCEPTED' as const,
    },
  ];

  const strengthened = applyRecommendations(
    resume,
    recommendations
      .filter((item) => item.decision === 'ACCEPTED')
      .map((item) => ({
        ...item,
        id: `demo-${item.order}`,
        text: item.suggestedText,
      })),
  ).content;

  return { job, resume, diagnosis, recommendations, strengthened };
}

// ─── Escrita ───────────────────────────────────────────────────────────────

export async function seedDemo(prisma: PrismaService): Promise<boolean> {
  const existing = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
  });
  if (existing) return false;

  const interview = buildInterview();
  const ri = buildResumeAnalysis();
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Tudo ou nada: uma falha no meio não deixa um usuário demo pela metade.
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email: DEMO_EMAIL, password, createdAt: daysAgo(3) },
    });
    const userId = user.id;

    await tx.userProfile.create({
      data: {
        userId,
        professionalArea: 'tecnologia',
        currentPosition: 'Desenvolvimento backend',
        role: 'backend-node',
        seniority: 'pleno',
        interviewType: 'TECHNICAL',
        interviewLanguage: 'pt',
        objective: 'vaga_real',
      },
    });

    await tx.interviewSession.create({
      data: {
        userId,
        status: 'COMPLETED',
        interviewType: 'TECHNICAL',
        plan: json(interview.plan),
        startedAt: daysAgo(2),
        createdAt: daysAgo(2),
        completedAt: daysAgo(2, 20),
        lastActivityAt: daysAgo(2, 20),
        turns: { create: interview.turns },
        feedback: {
          create: {
            overallScore: interview.report.overallScore,
            scoreStatus: interview.report.scoreStatus,
            report: json(interview.report),
            createdAt: daysAgo(2, 20),
          },
        },
      },
    });

    const job = await tx.jobOpportunity.create({
      data: {
        userId,
        rawDescription: [
          ri.job.roleTitle,
          ...ri.job.requirements.map((item) => `- ${item.text}`),
        ].join('\n'),
        company: ri.job.company,
        roleTitle: ri.job.roleTitle,
        location: ri.job.location,
        extractedData: json(ri.job),
      },
    });

    const document = await tx.resumeDocument.create({
      data: {
        userId,
        fileName: 'curriculo-exemplo.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 48_000,
        rawText: [
          ri.resume.basics.name,
          ri.resume.summary!.text,
          ...ri.resume.experiences[0].bullets.map((bullet) => bullet.text),
        ].join('\n'),
        structuredData: json(ri.resume),
      },
    });

    const analysis = await tx.resumeAnalysis.create({
      data: {
        userId,
        jobOpportunityId: job.id,
        resumeDocumentId: document.id,
        status: 'READY',
        fitScore: ri.diagnosis.fitScore,
        fitLabel: ri.diagnosis.fitLabel,
        diagnosis: json(ri.diagnosis),
        createdAt: daysAgo(1),
        completedAt: daysAgo(1, 2),
        stageRuns: {
          create: (
            [
              'JOB_EXTRACTION',
              'RESUME_EXTRACTION',
              'EVIDENCE_MATCHING',
              'GAP_DETECTION',
              'RECOMMENDATION',
            ] as const
          ).map((stage) => ({
            stage,
            status: 'COMPLETED' as const,
            attempt: 1,
            completedAt: daysAgo(1, 2),
            // A investigação de evidências relê os requisitos da vaga.
            ...(stage === 'JOB_EXTRACTION' && { output: json(ri.job) }),
          })),
        },
        recommendations: {
          create: ri.recommendations.map((item) => ({
            ...item,
            decidedAt: item.decision === 'ACCEPTED' ? daysAgo(1, 5) : null,
          })),
        },
      },
    });

    await tx.resumeVersion.createMany({
      data: [
        {
          userId,
          resumeDocumentId: document.id,
          versionNumber: 1,
          source: 'ORIGINAL',
          content: json(ri.resume),
        },
        {
          userId,
          resumeDocumentId: document.id,
          createdFromAnalysisId: analysis.id,
          versionNumber: 2,
          source: 'STRENGTHENED',
          content: json(ri.strengthened),
        },
      ],
    });
  });

  return true;
}

async function main() {
  const prisma = new PrismaService();
  try {
    const created = await seedDemo(prisma);
    console.log(
      created
        ? `Demo data created. Sign in with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`
        : 'Demo user already exists, nothing to seed.',
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Demo seed failed:', error);
    process.exit(1);
  });
}
