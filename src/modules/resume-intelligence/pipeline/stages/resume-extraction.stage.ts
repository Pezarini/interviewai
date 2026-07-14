import { Injectable } from '@nestjs/common';
import { RiStage } from '@prisma/client';
import { PrismaService } from '../../../../prisma/prisma.service';
import type { ResumeContent } from '../../types/resume-content';
import {
  buildGroundingCorpus,
  isExcerptGrounded,
} from '../deterministic/excerpt-grounding';
import { truncateAtSentence } from '../deterministic/text-normalizer';
import { StageExecutionError } from '../errors';
import { RiLlmService } from '../ri-llm.service';
import { RiPromptLoaderService } from '../ri-prompt-loader.service';
import {
  assignResumeContentIds,
  resumeExtractionSchema,
} from '../schemas/resume-content.schema';
import type { AnalysisRef, RiStageExecutor, StageRunResult } from './stage.types';

/** Cap de custo aplicado ao texto do currículo antes do prompt. */
const RESUME_TEXT_PROMPT_CAP = 15_000;

export interface ResumeExtractionStageOutput {
  schemaVersion: 1;
  content: ResumeContent;
  grounding: {
    cached: boolean;
    droppedBullets: number;
    summaryDropped: boolean;
  };
}

/**
 * Estágio 2 — RESUME_EXTRACTION (LLM, temp 0.1, 3000 tokens).
 * Extrai o ResumeContent estruturado do texto bruto do currículo.
 *
 * Gate de grounding (enforce): todo bullet e o summary precisam existir no
 * texto bruto (substring normalizada ou overlap de tokens ≥ 0.7) — itens
 * reprovados são DESCARTADOS antes da atribuição de ids. Alucinação não entra
 * no conteúdo canônico (e, portanto, nunca chega às versões/exportação).
 *
 * Cache: se ResumeDocument.structuredData já existe (documento reusado entre
 * análises), o estágio completa sem LLM (model = null).
 */
@Injectable()
export class ResumeExtractionStage implements RiStageExecutor {
  readonly stage = RiStage.RESUME_EXTRACTION;

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: RiLlmService,
    private readonly promptLoader: RiPromptLoaderService,
  ) {}

  async execute(analysis: AnalysisRef): Promise<StageRunResult> {
    const document = await this.prisma.resumeDocument.findUnique({
      where: { id: analysis.resumeDocumentId },
      select: { rawText: true, structuredData: true },
    });

    if (!document) {
      throw new StageExecutionError('Documento de currículo não encontrado.');
    }

    const cached = document.structuredData as ResumeContent | null;
    if (cached && cached.schemaVersion === 1) {
      const output: ResumeExtractionStageOutput = {
        schemaVersion: 1,
        content: cached,
        grounding: { cached: true, droppedBullets: 0, summaryDropped: false },
      };
      return {
        input: {
          resumeDocumentId: analysis.resumeDocumentId,
          cached: true,
        },
        output,
        model: null,
      };
    }

    const rawText = truncateAtSentence(document.rawText, RESUME_TEXT_PROMPT_CAP);

    const { data, model } = await this.llm.requestValidated({
      schema: resumeExtractionSchema,
      systemPrompt: this.promptLoader.loadWithGuardrails('resume-extraction.md'),
      userPrompt: [
        'Raw text extracted from the resume file:',
        '---',
        rawText,
        '---',
        'Extract the structure as specified. Return ONLY the JSON object.',
      ].join('\n'),
      temperature: 0.1,
      maxTokens: 3000,
    });

    // Gate de grounding sobre o texto CRU (antes dos ids, para numeração limpa).
    const corpus = buildGroundingCorpus(document.rawText);
    let droppedBullets = 0;

    const gated = {
      ...data,
      experiences: data.experiences.map((experience) => {
        const bullets = experience.bullets.filter((bullet) => {
          const grounded = isExcerptGrounded(bullet, corpus).supported;
          if (!grounded) droppedBullets += 1;
          return grounded;
        });
        return { ...experience, bullets };
      }),
    };

    let summaryDropped = false;
    if (gated.summary && !isExcerptGrounded(gated.summary, corpus).supported) {
      gated.summary = null;
      summaryDropped = true;
    }

    const content = assignResumeContentIds(gated);

    // "Aproveitável" = matchável pelas etapas seguintes: bullets, skills ou
    // summary. Experiência sem nenhum bullet grounded não conta como conteúdo.
    const totalBullets = content.experiences.reduce(
      (sum, experience) => sum + experience.bullets.length,
      0,
    );
    if (totalBullets === 0 && content.skills.length === 0 && !content.summary) {
      throw new StageExecutionError(
        'Nenhum conteúdo aproveitável foi extraído do currículo.',
      );
    }

    // Side-write canônico: cache reusado por análises futuras deste documento.
    await this.prisma.resumeDocument.update({
      where: { id: analysis.resumeDocumentId },
      data: { structuredData: content as unknown as object },
    });

    const output: ResumeExtractionStageOutput = {
      schemaVersion: 1,
      content,
      grounding: { cached: false, droppedBullets, summaryDropped },
    };

    return {
      input: {
        resumeDocumentId: analysis.resumeDocumentId,
        cached: false,
        promptFile: 'resume-extraction.md',
        rawTextChars: document.rawText.length,
        truncatedToChars: rawText.length,
      },
      output,
      model,
    };
  }
}
