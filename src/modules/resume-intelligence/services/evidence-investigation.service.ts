import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  RiAnalysisStatus,
  RiRecommendationDecision,
  RiStage,
  RiStageStatus,
} from '@prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import {
  buildGroundingCorpus,
  isExcerptGrounded,
} from '../pipeline/deterministic/excerpt-grounding';
import {
  computeAnswerHash,
  EvidenceEntities,
  EvidenceLlmMeta,
  EvidenceMemoryEntry,
  entryCoversRequirement,
  findEntryByHash,
  findEntryById,
  nextEvidenceId,
  readEvidenceMemory,
  upsertEvidenceEntry,
} from '../pipeline/deterministic/evidence-memory';
import {
  buildAllowedTokens,
  checkProseGrounded,
} from '../pipeline/deterministic/prose-grounding';
import {
  EvidenceType,
  findProportionalityViolation,
  isEvidenceType,
  PROJECT_TEXT_SEPARATOR,
  sectionForEvidenceType,
  WritableSection,
} from '../pipeline/deterministic/proportionality';
import { normalizeText } from '../pipeline/deterministic/text-normalizer';
import { RiLlmService } from '../pipeline/ri-llm.service';
import { RiPromptLoaderService } from '../pipeline/ri-prompt-loader.service';
import {
  evidenceExtractSchema,
  EvidenceExtractRaw,
} from '../pipeline/schemas/evidence-extract.schema';
import { evidenceRewriteSchema } from '../pipeline/schemas/evidence-rewrite.schema';
import type {
  JobExtractionOutput,
  JobRequirement,
} from '../pipeline/schemas/job-extraction.schema';

/** Fields returned to the caller (mirrors RecommendationService's select). */
const RECOMMENDATION_SELECT = {
  id: true,
  order: true,
  requirementId: true,
  evidenceId: true,
  category: true,
  problem: true,
  jobExcerpt: true,
  resumeExcerpt: true,
  evidenceFound: true,
  suggestion: true,
  suggestedText: true,
  targetSection: true,
  targetItemId: true,
  impact: true,
  decision: true,
  editedText: true,
  decidedAt: true,
} as const;

type RecommendationView = Prisma.ResumeRecommendationGetPayload<{
  select: typeof RECOMMENDATION_SELECT;
}>;

export interface EvidenceInvestigationInput {
  evidenceType: EvidenceType;
  answer?: string;
  /** Reuse an existing evidence entry (cross-recommendation) — skips extraction. */
  reuseEvidenceId?: string;
  /** "Pedir alternativa": re-run only the generation stage over saved entities. */
  regenerate?: boolean;
}

export type EvidenceInvestigationStatus =
  | 'resolved'
  | 'unresolvable'
  | 'needs_confirmation'
  | 'unchanged';

export interface EvidenceInvestigationResult {
  status: EvidenceInvestigationStatus;
  recommendation: RecommendationView;
  evidenceId: string | null;
  contextExcerpt: string | null;
  appliedKeywords: string[];
  /** Set on needs_confirmation: the LLM signalled a type≠content mismatch. */
  typeMismatch: { proposedType: EvidenceType; reason: string } | null;
  /** Other requirements this evidence could also cover (user-confirmed reuse). */
  reuseSuggestions: Array<{ evidenceId: string; requirementId: string }>;
  /** Honest message for the unresolvable cases (no fabricated placeholder). */
  message: string | null;
}

interface InvestigationContext {
  recommendation: {
    id: string;
    analysisId: string;
    requirementId: string | null;
    evidenceId: string | null;
  };
  job: JobExtractionOutput | null;
  requirement: JobRequirement | null;
  memory: EvidenceMemoryEntry[];
}

/**
 * Evidence investigation (Fase 2). Turns the "no evidence in the resume"
 * placeholder into real, grounded resume text using a TWO-STAGE LLM flow:
 *
 *   Stage 1 (extract): the user's short answer → structured, grounded entities,
 *            persisted in the analysis-scoped evidence memory BEFORE stage 2.
 *   Stage 2 (generate): entities ONLY (never the raw answer) → ATS text, gated
 *            by prose-grounding (allowlist) + proportionality (per type), with a
 *            deterministic template fallback so output is never exaggerated.
 *
 * Regenerates a SINGLE recommendation in place, resets its decision to PENDING,
 * keeps evidenceFound=false (the evidence lives in user context, not the resume).
 * Failure isolation: a stage-1 failure never generates text; a stage-2 failure
 * never deletes the extracted evidence.
 */
@Injectable()
export class EvidenceInvestigationService {
  private readonly logger = new Logger(EvidenceInvestigationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly llm: RiLlmService,
    private readonly promptLoader: RiPromptLoaderService,
  ) {}

  /**
   * Undo the investigation of a recommendation: unlink the evidence, reset the
   * decision (obligatory — a content change must re-invalidate the rewrite) and
   * restore an honest placeholder. The evidence memory entry is kept (it may be
   * reused by other recommendations).
   */
  async clearEvidence(
    userId: string,
    recommendationId: string,
  ): Promise<RecommendationView> {
    const recommendation = await this.prisma.resumeRecommendation.findFirst({
      where: { id: recommendationId, analysis: { userId } },
      select: { id: true },
    });
    if (!recommendation) {
      throw new NotFoundException('Recommendation not found');
    }

    return this.prisma.resumeRecommendation.update({
      where: { id: recommendationId },
      data: {
        evidenceId: null,
        suggestion: PLACEHOLDER_SUGGESTION,
        suggestedText: PLACEHOLDER_TEXT,
        decision: RiRecommendationDecision.PENDING,
        editedText: null,
        decidedAt: null,
      },
      select: RECOMMENDATION_SELECT,
    });
  }

  async investigate(
    userId: string,
    recommendationId: string,
    input: EvidenceInvestigationInput,
  ): Promise<EvidenceInvestigationResult> {
    const ctx = await this.loadContext(userId, recommendationId);
    const evidenceType = input.evidenceType;

    // Explicit cross-recommendation reuse — no extraction.
    if (input.reuseEvidenceId) {
      const entry = findEntryById(ctx.memory, input.reuseEvidenceId);
      if (!entry) {
        throw new BadRequestException('Evidência para reuso não encontrada.');
      }
      return this.generateAndPersist(
        ctx,
        entry,
        entry.evidenceType,
        input.regenerate ?? false,
      );
    }

    const answer = input.answer?.trim() ?? '';

    // "não usei" / empty → unresolvable, honest, no LLM. Never fabricate.
    if (evidenceType === 'none' || !answer) {
      return this.unresolvable(
        ctx,
        evidenceType === 'none'
          ? 'Você indicou que ainda não tem experiência com este requisito. Essa lacuna não se resolve por texto — foque em fortalecer competências próximas que já estão no seu currículo.'
          : 'Conte, com um exemplo concreto, o que você fez — assim conseguimos transformar isso em uma evidência.',
      );
    }

    const answerHash = computeAnswerHash(recommendationId, answer);
    const cached = findEntryByHash(ctx.memory, answerHash);

    // Idempotent no-op: same answer already applied to THIS recommendation.
    if (cached && ctx.recommendation.evidenceId === cached.id && !input.regenerate) {
      return this.result('unchanged', await this.currentView(recommendationId), {
        evidenceId: cached.id,
        contextExcerpt: cached.contextExcerpt,
      });
    }

    // Same answer already extracted → reuse extraction, (re)generate only.
    if (cached) {
      return this.generateAndPersist(
        ctx,
        cached,
        evidenceType,
        input.regenerate ?? false,
      );
    }

    // --- Stage 1: extraction (fresh answer) ---------------------------------
    const answerCorpus = buildGroundingCorpus(answer);
    const extraction = await this.runExtract(ctx.requirement, evidenceType, answer);

    if (!isExcerptGrounded(extraction.data.contextExcerpt, answerCorpus).supported) {
      // Insufficient evidence — do not persist, ask for detail (1 follow-up in UI).
      return this.unresolvable(
        ctx,
        'Não consegui identificar um exemplo concreto na sua resposta. Descreva rapidamente o que você fez com esta tecnologia.',
      );
    }

    const entities = this.buildEntities(extraction.data, answerCorpus);
    const entry: EvidenceMemoryEntry = {
      id: nextEvidenceId(ctx.memory),
      requirementIds: ctx.requirement ? [ctx.requirement.id] : [],
      evidenceType,
      entities,
      contextExcerpt: extraction.data.contextExcerpt.trim(),
      rawAnswer: answer,
      answerHash,
      llm: { extract: extraction.meta, generate: null },
      updatedAt: new Date().toISOString(),
    };

    // Persist stage 1 BEFORE stage 2 (survives a stage-2 failure).
    ctx.memory = upsertEvidenceEntry(ctx.memory, entry);
    await this.persistMemory(ctx);

    // Type mismatch → signal only, wait for user confirmation (no stage 2).
    const mismatch = this.readMismatch(extraction.data, evidenceType);
    if (mismatch) {
      return this.result('needs_confirmation', await this.currentView(recommendationId), {
        evidenceId: entry.id,
        contextExcerpt: entry.contextExcerpt,
        typeMismatch: mismatch,
      });
    }

    return this.generateAndPersist(ctx, entry, evidenceType, false);
  }

  // --- Stage 2 + persistence ------------------------------------------------

  private async generateAndPersist(
    ctx: InvestigationContext,
    entry: EvidenceMemoryEntry,
    evidenceType: EvidenceType,
    regenerate: boolean,
  ): Promise<EvidenceInvestigationResult> {
    const section = sectionForEvidenceType(evidenceType);
    if (!section) {
      return this.unresolvable(
        ctx,
        'Essa lacuna não se resolve por texto no currículo.',
      );
    }

    // A stage-2 failure throws here — the extracted entry is already persisted.
    const generation = await this.runGenerate(
      entry.entities,
      evidenceType,
      ctx.requirement,
      section,
      regenerate,
    );

    const { suggestedText, suggestion } = this.applyGates(
      generation.data,
      entry,
      evidenceType,
      section,
      ctx.requirement,
    );
    const appliedKeywords = this.selectAppliedKeywords(
      generation.data.appliedKeywords,
      ctx.requirement,
      entry,
    );

    const projectName =
      section === 'projects'
        ? generation.data.projectName?.trim() || this.deriveProjectName(entry)
        : null;
    const finalText =
      section === 'projects'
        ? `${projectName}${PROJECT_TEXT_SEPARATOR}${suggestedText}`
        : suggestedText;

    const now = new Date();
    const updatedEntry: EvidenceMemoryEntry = {
      ...entry,
      requirementIds: ctx.requirement
        ? Array.from(new Set([...entry.requirementIds, ctx.requirement.id]))
        : entry.requirementIds,
      evidenceType,
      llm: { ...entry.llm, generate: generation.meta },
      updatedAt: now.toISOString(),
    };
    ctx.memory = upsertEvidenceEntry(ctx.memory, updatedEntry);

    const [, updated] = await this.prisma.$transaction([
      this.prisma.resumeAnalysis.update({
        where: { id: ctx.recommendation.analysisId },
        data: { evidenceMemory: ctx.memory as unknown as Prisma.InputJsonValue },
      }),
      this.prisma.resumeRecommendation.update({
        where: { id: ctx.recommendation.id },
        data: {
          evidenceId: updatedEntry.id,
          requirementId: ctx.requirement?.id ?? ctx.recommendation.requirementId,
          suggestion,
          suggestedText: finalText,
          targetSection: section,
          targetItemId: null,
          // Regeneration invalidates any prior decision — user must re-accept.
          decision: RiRecommendationDecision.PENDING,
          editedText: null,
          decidedAt: null,
        },
        select: RECOMMENDATION_SELECT,
      }),
    ]);

    const reuseSuggestions = this.buildReuseSuggestions(ctx, updatedEntry);

    return this.result('resolved', updated, {
      evidenceId: updatedEntry.id,
      contextExcerpt: updatedEntry.contextExcerpt,
      appliedKeywords,
      reuseSuggestions,
    });
  }

  // --- Deterministic gates --------------------------------------------------

  /**
   * Prose-grounding (primary) + proportionality (secondary). When either fails,
   * fall back to a deterministic template grounded by construction — a false
   * rejection costs quality, never honesty.
   */
  private applyGates(
    generated: { suggestedText: string; suggestion: string },
    entry: EvidenceMemoryEntry,
    evidenceType: EvidenceType,
    section: WritableSection,
    requirement: JobRequirement | null,
  ): { suggestedText: string; suggestion: string } {
    const allowed = buildAllowedTokens([
      entry.entities.technology,
      entry.entities.context,
      entry.entities.seniority,
      entry.entities.duration,
      entry.entities.impact,
      entry.entities.keywords.join(' '),
      entry.contextExcerpt,
      requirement?.keywords.join(' '),
    ]);

    const proseGrounded = checkProseGrounded(
      generated.suggestedText,
      allowed,
    ).grounded;
    const proportional =
      findProportionalityViolation(generated.suggestedText, evidenceType) === null;

    if (proseGrounded && proportional) {
      return {
        suggestedText: generated.suggestedText.trim(),
        suggestion:
          findProportionalityViolation(generated.suggestion, evidenceType) === null
            ? generated.suggestion.trim()
            : this.templatedSuggestion(evidenceType),
      };
    }

    this.logger.debug(
      `Evidence prose failed gates (grounded=${proseGrounded}, proportional=${proportional}) — using template.`,
    );
    return {
      suggestedText: this.templatedText(section, entry, evidenceType),
      suggestion: this.templatedSuggestion(evidenceType),
    };
  }

  private selectAppliedKeywords(
    candidates: string[],
    requirement: JobRequirement | null,
    entry: EvidenceMemoryEntry,
  ): string[] {
    const requirementKeywords = new Set(
      (requirement?.keywords ?? []).map((keyword) => normalizeText(keyword)),
    );
    const evidenceCorpus = buildGroundingCorpus(
      [
        entry.entities.technology,
        entry.entities.context,
        entry.contextExcerpt,
        ...entry.entities.keywords,
      ].join(' '),
    );

    const out: string[] = [];
    const seen = new Set<string>();
    for (const keyword of candidates) {
      const normalized = normalizeText(keyword);
      if (!normalized || seen.has(normalized)) continue;
      // Must be a job keyword (when linked) AND actually present in the evidence.
      if (requirement && !requirementKeywords.has(normalized)) continue;
      if (!isExcerptGrounded(keyword, evidenceCorpus).supported) continue;
      seen.add(normalized);
      out.push(keyword.trim());
      if (out.length >= 3) break;
    }
    return out;
  }

  // --- Deterministic template fallback -------------------------------------

  private templatedText(
    section: WritableSection,
    entry: EvidenceMemoryEntry,
    evidenceType: EvidenceType,
  ): string {
    if (section === 'skills') {
      const label = SKILL_TYPE_LABEL[evidenceType];
      return `${capitalize(entry.entities.technology)}${label ? ` ${label}` : ''}`;
    }
    // experience / projects / summary: honest sentence from the grounded excerpt.
    return toSentence(entry.contextExcerpt);
  }

  private templatedSuggestion(evidenceType: EvidenceType): string {
    return SUGGESTION_BY_TYPE[evidenceType] ?? SUGGESTION_BY_TYPE.professional;
  }

  private deriveProjectName(entry: EvidenceMemoryEntry): string {
    const label = PROJECT_TYPE_LABEL[entry.evidenceType] ?? 'Projeto';
    return `${label} em ${capitalize(entry.entities.technology)}`;
  }

  // --- LLM stages -----------------------------------------------------------

  private async runExtract(
    requirement: JobRequirement | null,
    evidenceType: EvidenceType,
    answer: string,
  ): Promise<{ data: EvidenceExtractRaw; meta: EvidenceLlmMeta }> {
    const started = Date.now();
    const result = await this.llm.requestValidated({
      schema: evidenceExtractSchema,
      systemPrompt: this.promptLoader.loadWithGuardrails('evidence-extract.md'),
      userPrompt: [
        requirement
          ? `Job requirement: ${requirement.text}`
          : 'Job requirement: (not linked)',
        `Evidence type selected by the user: ${evidenceType}`,
        '',
        'User answer:',
        '---',
        answer,
        '---',
        'Return ONLY the JSON object.',
      ].join('\n'),
      temperature: 0.1,
      maxTokens: 700,
    });
    return { data: result.data, meta: this.meta(result, started) };
  }

  private async runGenerate(
    entities: EvidenceEntities,
    evidenceType: EvidenceType,
    requirement: JobRequirement | null,
    section: WritableSection,
    regenerate: boolean,
  ): Promise<{
    data: {
      suggestion: string;
      suggestedText: string;
      projectName: string | null;
      appliedKeywords: string[];
      impact: 'alto' | 'medio' | 'baixo';
    };
    meta: EvidenceLlmMeta;
  }> {
    const started = Date.now();
    const result = await this.llm.requestValidated({
      schema: evidenceRewriteSchema,
      systemPrompt: this.promptLoader.loadWithGuardrails('evidence-rewrite.md'),
      userPrompt: [
        `Evidence type: ${evidenceType}`,
        `Target resume section: ${section}`,
        requirement
          ? `Job requirement: ${requirement.text}`
          : 'Job requirement: (not linked)',
        requirement
          ? `Job keywords (choose up to 3): ${requirement.keywords.join(', ')}`
          : '',
        '',
        'Validated evidence entities (use ONLY these facts):',
        `- technology: ${entities.technology}`,
        `- what the user did: ${entities.context}`,
        entities.seniority ? `- seniority: ${entities.seniority}` : '',
        entities.duration ? `- duration: ${entities.duration}` : '',
        entities.impact ? `- impact: ${entities.impact}` : '',
        entities.keywords.length ? `- terms: ${entities.keywords.join(', ')}` : '',
        '',
        regenerate ? 'Produce a DIFFERENT wording than before, same facts.' : '',
        'Return ONLY the JSON object.',
      ]
        .filter(Boolean)
        .join('\n'),
      temperature: 0.4,
      maxTokens: 700,
    });
    return { data: result.data, meta: this.meta(result, started) };
  }

  // --- Helpers --------------------------------------------------------------

  private buildEntities(
    extract: EvidenceExtractRaw,
    answerCorpus: ReturnType<typeof buildGroundingCorpus>,
  ): EvidenceEntities {
    const groundedOrNull = (value: string | null): string | null =>
      value && isExcerptGrounded(value, answerCorpus).supported ? value : null;

    const keywords: string[] = [];
    const seen = new Set<string>();
    for (const keyword of extract.keywords) {
      const trimmed = keyword.trim();
      const normalized = normalizeText(trimmed);
      if (!normalized || seen.has(normalized)) continue;
      if (!isExcerptGrounded(trimmed, answerCorpus).supported) continue;
      seen.add(normalized);
      keywords.push(trimmed);
    }

    return {
      technology: extract.technology.trim(),
      seniority: groundedOrNull(extract.seniority),
      duration: groundedOrNull(extract.duration),
      context: extract.context.trim(),
      impact: groundedOrNull(extract.impact),
      keywords,
    };
  }

  private readMismatch(
    extract: EvidenceExtractRaw,
    evidenceType: EvidenceType,
  ): { proposedType: EvidenceType; reason: string } | null {
    const mismatch = extract.typeMismatch;
    if (!mismatch || !isEvidenceType(mismatch.proposedType)) return null;
    if (mismatch.proposedType === evidenceType) return null;
    return { proposedType: mismatch.proposedType, reason: mismatch.reason };
  }

  private buildReuseSuggestions(
    ctx: InvestigationContext,
    entry: EvidenceMemoryEntry,
  ): Array<{ evidenceId: string; requirementId: string }> {
    if (!ctx.job) return [];
    const requirementById = new Map(
      ctx.job.requirements.map((requirement) => [requirement.id, requirement]),
    );
    const suggestions: Array<{ evidenceId: string; requirementId: string }> = [];
    for (const requirement of ctx.job.requirements) {
      if (entry.requirementIds.includes(requirement.id)) continue;
      const stillMapped = requirementById.get(requirement.id);
      if (stillMapped && entryCoversRequirement(entry, stillMapped)) {
        suggestions.push({ evidenceId: entry.id, requirementId: requirement.id });
      }
    }
    return suggestions;
  }

  private meta(
    result: { model: string; attempts: number; tokens: EvidenceLlmMeta['tokens'] },
    startedAt: number,
  ): EvidenceLlmMeta {
    return {
      model: result.model,
      latencyMs: Date.now() - startedAt,
      attempts: result.attempts,
      tokens: result.tokens,
    };
  }

  private async persistMemory(ctx: InvestigationContext): Promise<void> {
    await this.prisma.resumeAnalysis.update({
      where: { id: ctx.recommendation.analysisId },
      data: { evidenceMemory: ctx.memory as unknown as Prisma.InputJsonValue },
    });
  }

  private async unresolvable(
    ctx: InvestigationContext,
    message: string,
  ): Promise<EvidenceInvestigationResult> {
    return this.result('unresolvable', await this.currentView(ctx.recommendation.id), {
      message,
    });
  }

  private result(
    status: EvidenceInvestigationStatus,
    recommendation: RecommendationView,
    extra: Partial<Omit<EvidenceInvestigationResult, 'status' | 'recommendation'>>,
  ): EvidenceInvestigationResult {
    return {
      status,
      recommendation,
      evidenceId: extra.evidenceId ?? null,
      contextExcerpt: extra.contextExcerpt ?? null,
      appliedKeywords: extra.appliedKeywords ?? [],
      typeMismatch: extra.typeMismatch ?? null,
      reuseSuggestions: extra.reuseSuggestions ?? [],
      message: extra.message ?? null,
    };
  }

  private async currentView(recommendationId: string): Promise<RecommendationView> {
    const recommendation = await this.prisma.resumeRecommendation.findUnique({
      where: { id: recommendationId },
      select: RECOMMENDATION_SELECT,
    });
    if (!recommendation) {
      throw new NotFoundException('Recommendation not found');
    }
    return recommendation;
  }

  private async loadContext(
    userId: string,
    recommendationId: string,
  ): Promise<InvestigationContext> {
    const recommendation = await this.prisma.resumeRecommendation.findFirst({
      where: { id: recommendationId, analysis: { userId } },
      select: {
        id: true,
        analysisId: true,
        requirementId: true,
        evidenceId: true,
        analysis: {
          select: { id: true, status: true, evidenceMemory: true },
        },
      },
    });

    if (!recommendation) {
      throw new NotFoundException('Recommendation not found');
    }
    if (recommendation.analysis.status !== RiAnalysisStatus.READY) {
      throw new ConflictException('Analysis is not ready');
    }

    const jobRun = await this.prisma.analysisStageRun.findUnique({
      where: {
        analysisId_stage: {
          analysisId: recommendation.analysisId,
          stage: RiStage.JOB_EXTRACTION,
        },
      },
      select: { status: true, output: true },
    });

    const job =
      jobRun?.status === RiStageStatus.COMPLETED && jobRun.output
        ? (jobRun.output as unknown as JobExtractionOutput)
        : null;
    const requirement =
      (job && recommendation.requirementId
        ? job.requirements.find((item) => item.id === recommendation.requirementId)
        : null) ?? null;

    return {
      recommendation: {
        id: recommendation.id,
        analysisId: recommendation.analysisId,
        requirementId: recommendation.requirementId,
        evidenceId: recommendation.evidenceId,
      },
      job,
      requirement,
      memory: readEvidenceMemory(recommendation.analysis.evidenceMemory),
    };
  }
}

/** Honest placeholder restored when the investigation is undone (DELETE). */
const PLACEHOLDER_TEXT = '[Descreva sua experiência concreta com este requisito]';
const PLACEHOLDER_SUGGESTION =
  'Se você tem essa experiência, adicione uma evidência concreta — um resultado, projeto ou contexto em que a aplicou.';

const SKILL_TYPE_LABEL: Partial<Record<EvidenceType, string>> = {
  certification: '(certificação)',
  course: '(curso)',
  theoretical: '(conhecimento teórico)',
};

const PROJECT_TYPE_LABEL: Partial<Record<EvidenceType, string>> = {
  personal_project: 'Projeto pessoal',
  academic_project: 'Projeto acadêmico',
  open_source: 'Projeto open source',
};

const SUGGESTION_BY_TYPE: Record<EvidenceType, string> = {
  professional:
    'Adicione esta experiência profissional ao currículo para tornar a evidência explícita.',
  freelance:
    'Registre este trabalho freelance/autônomo como evidência concreta da competência.',
  personal_project:
    'Inclua este projeto pessoal na seção de projetos — evidência real, sem virar emprego.',
  open_source:
    'Inclua esta contribuição open source na seção de projetos.',
  academic_project:
    'Inclua este projeto acadêmico na seção de projetos, rotulado como acadêmico.',
  certification:
    'Registre esta certificação nas suas habilidades — não como experiência profissional.',
  course:
    'Registre este curso nas suas habilidades — não como experiência profissional.',
  theoretical:
    'Registre este conhecimento teórico nas habilidades, de forma honesta.',
  none: 'Esta lacuna não se resolve por texto no currículo.',
};

function capitalize(text: string): string {
  const trimmed = text.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : trimmed;
}

/** Turns a raw excerpt into a clean sentence (capitalized, single trailing period). */
function toSentence(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, ' ').replace(/[.;,\s]+$/, '');
  if (!trimmed) return trimmed;
  return `${capitalize(trimmed)}.`;
}
