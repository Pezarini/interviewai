import { Injectable } from '@nestjs/common';
import { RiStage } from '@prisma/client';
import { PrismaService } from '../../../../prisma/prisma.service';
import { truncateAtSentence } from '../deterministic/text-normalizer';
import { StageExecutionError } from '../errors';
import { RiLlmService } from '../ri-llm.service';
import { RiPromptLoaderService } from '../ri-prompt-loader.service';
import {
  finalizeJobExtraction,
  jobExtractionSchema,
} from '../schemas/job-extraction.schema';
import { JOB_DESCRIPTION_PROMPT_CAP } from '../../types/ri-options';
import type { AnalysisRef, RiStageExecutor, StageRunResult } from './stage.types';

/**
 * Estágio 1 — JOB_EXTRACTION (LLM, temp 0.1, 2000 tokens).
 * Lê a descrição da vaga e extrai requisitos estruturados. Sem fallback:
 * falhar é melhor que envenenar todo o pipeline com requisitos inventados.
 * Side-write canônico: JobOpportunity.extractedData.
 */
@Injectable()
export class JobExtractionStage implements RiStageExecutor {
  readonly stage = RiStage.JOB_EXTRACTION;

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: RiLlmService,
    private readonly promptLoader: RiPromptLoaderService,
  ) {}

  async execute(analysis: AnalysisRef): Promise<StageRunResult> {
    const opportunity = await this.prisma.jobOpportunity.findUnique({
      where: { id: analysis.jobOpportunityId },
      select: {
        rawDescription: true,
        company: true,
        roleTitle: true,
        seniority: true,
        workModel: true,
        location: true,
      },
    });

    if (!opportunity) {
      throw new StageExecutionError('Oportunidade da análise não encontrada.');
    }

    const description = truncateAtSentence(
      opportunity.rawDescription,
      JOB_DESCRIPTION_PROMPT_CAP,
    );

    const hints = {
      company: opportunity.company,
      roleTitle: opportunity.roleTitle,
      seniority: opportunity.seniority,
      workModel: opportunity.workModel,
      location: opportunity.location,
    };

    const hintLines = Object.entries(hints)
      .filter(([, value]) => value)
      .map(([key, value]) => `- ${key}: ${value}`);

    const { data, model } = await this.llm.requestValidated({
      schema: jobExtractionSchema,
      systemPrompt: this.promptLoader.loadWithGuardrails('job-extraction.md'),
      userPrompt: [
        'Job description pasted by the user:',
        '---',
        description,
        '---',
        ...(hintLines.length > 0
          ? ['Fields already confirmed by the user (treat as authoritative):', ...hintLines]
          : []),
        'Extract the structure as specified. Return ONLY the JSON object.',
      ].join('\n'),
      temperature: 0.1,
      maxTokens: 2000,
    });

    const output = finalizeJobExtraction(data);

    if (output.requirements.length === 0) {
      throw new StageExecutionError(
        'Nenhum requisito válido foi extraído da descrição da vaga.',
      );
    }

    // Side-write canônico: reutilizado por análises futuras da mesma vaga e
    // pelos estágios seguintes via stage run output.
    await this.prisma.jobOpportunity.update({
      where: { id: analysis.jobOpportunityId },
      data: { extractedData: output as object },
    });

    return {
      input: {
        jobOpportunityId: analysis.jobOpportunityId,
        promptFile: 'job-extraction.md',
        descriptionChars: opportunity.rawDescription.length,
        truncatedToChars: description.length,
        hints,
      },
      output,
      model,
    };
  }
}
