import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ZodType } from 'zod';
import {
  InterviewLlmService,
  LlmRawResult,
  LlmUsage,
} from '../../ai/interview-llm.service';
import { StageExecutionError } from './errors';

export interface RiLlmRequest<T> {
  schema: ZodType<T>;
  systemPrompt: string;
  userPrompt: string;
  temperature: number;
  maxTokens: number;
}

export interface RiLlmResult<T> {
  data: T;
  /** Model that produced the accepted output — persisted per stage run. */
  model: string;
  /** Number of LLM calls made (initial + retries) — telemetry. */
  attempts: number;
  /** Accumulated token usage across all calls, when the provider reports it. */
  tokens: LlmUsage | null;
}

/** Hard cap of LLM calls per requestValidated (initial + retries of any kind). */
const MAX_CALLS = 3;
/** Backoff before retrying a network/HTTP failure. */
const NETWORK_RETRY_BACKOFF_MS = 500;
/** Abort the wait on a single call after this long (fetch has no timeout). */
const CALL_TIMEOUT_MS = 60_000;
/** How much of the invalid output is echoed back in a corrective retry. */
const CORRECTIVE_ECHO_MAX_CHARS = 1_500;

/**
 * Validated LLM transport for the Resume Intelligence pipeline. Wraps the
 * existing raw-fetch InterviewLlmService and fixes its two gaps for pipeline
 * use: no timeout and no retry. Every output is validated with zod; invalid
 * JSON triggers a corrective retry that feeds the zod issues back to the
 * model ("feedback loop"). Exhausting retries throws StageExecutionError.
 */
@Injectable()
export class RiLlmService {
  private readonly logger = new Logger(RiLlmService.name);
  private readonly apiKey: string;
  readonly model: string;

  constructor(
    private readonly llm: InterviewLlmService,
    configService: ConfigService,
  ) {
    this.apiKey = configService.get<string>('OPENAI_API_KEY') || '';
    this.model =
      configService.get<string>('RESUME_INTELLIGENCE_MODEL') ||
      configService.get<string>('OPENAI_MODEL') ||
      'gpt-4o-mini';
  }

  get hasApiKey(): boolean {
    return this.apiKey.length > 0;
  }

  async requestValidated<T>(request: RiLlmRequest<T>): Promise<RiLlmResult<T>> {
    if (!this.hasApiKey) {
      throw new StageExecutionError(
        'LLM indisponível: OPENAI_API_KEY não configurada.',
      );
    }

    let userPrompt = request.userPrompt;
    let lastFailure = 'unknown';
    const usageTotal = new UsageAccumulator();

    for (let call = 1; call <= MAX_CALLS; call++) {
      const raw = await this.callWithTimeout(request, userPrompt);

      if (raw === null) {
        lastFailure = 'network_or_http_error';
        if (call < MAX_CALLS) {
          await sleep(NETWORK_RETRY_BACKOFF_MS);
        }
        continue;
      }

      usageTotal.add(raw.usage);

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw.content);
      } catch {
        lastFailure = 'invalid_json';
        userPrompt = this.buildCorrectivePrompt(
          request.userPrompt,
          raw.content,
          'A resposta anterior não era um JSON válido.',
        );
        continue;
      }

      const result = request.schema.safeParse(parsed);
      if (result.success) {
        return {
          data: result.data,
          model: this.model,
          attempts: call,
          tokens: usageTotal.snapshot(),
        };
      }

      lastFailure = 'schema_validation_failed';
      const issues = result.error.issues
        .slice(0, 5)
        .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
        .join('; ');
      this.logger.warn(`LLM output failed schema validation: ${issues}`);
      userPrompt = this.buildCorrectivePrompt(
        request.userPrompt,
        raw.content,
        `A resposta anterior violou o contrato JSON. Problemas: ${issues}`,
      );
    }

    throw new StageExecutionError(
      'LLM não produziu uma resposta válida após as tentativas.',
      lastFailure,
    );
  }

  private async callWithTimeout<T>(
    request: RiLlmRequest<T>,
    userPrompt: string,
  ): Promise<LlmRawResult | null> {
    const callPromise = this.llm.requestJsonWithUsage({
      apiKey: this.apiKey,
      model: this.model,
      systemPrompt: request.systemPrompt,
      userPrompt,
      temperature: request.temperature,
      maxTokens: request.maxTokens,
    });

    let timer: NodeJS.Timeout | undefined;
    const timeoutPromise = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), CALL_TIMEOUT_MS);
    });

    try {
      return await Promise.race([callPromise, timeoutPromise]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private buildCorrectivePrompt(
    originalUserPrompt: string,
    invalidOutput: string,
    problem: string,
  ): string {
    return [
      originalUserPrompt,
      '',
      '--- CORREÇÃO NECESSÁRIA ---',
      problem,
      'Sua resposta anterior (trecho):',
      invalidOutput.slice(0, CORRECTIVE_ECHO_MAX_CHARS),
      'Corrija e devolva APENAS o objeto JSON válido, sem nenhum outro texto.',
    ].join('\n');
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Sums token usage across the calls of a single requestValidated invocation. */
class UsageAccumulator {
  private prompt = 0;
  private completion = 0;
  private total = 0;
  private seen = false;

  add(usage: LlmUsage | null): void {
    if (!usage) return;
    this.seen = true;
    this.prompt += usage.promptTokens;
    this.completion += usage.completionTokens;
    this.total += usage.totalTokens;
  }

  snapshot(): LlmUsage | null {
    return this.seen
      ? {
          promptTokens: this.prompt,
          completionTokens: this.completion,
          totalTokens: this.total,
        }
      : null;
  }
}
