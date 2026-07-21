import { Injectable } from '@nestjs/common';

interface RequestJsonInput {
  systemPrompt: string;
  userPrompt: string;
  apiKey: string;
  model: string;
  temperature?: number;
  maxTokens: number;
}

/** Token usage reported by the provider (when available). */
export interface LlmUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

/** Raw response content plus optional usage telemetry. */
export interface LlmRawResult {
  content: string;
  usage: LlmUsage | null;
}

@Injectable()
export class InterviewLlmService {
  /**
   * Content-only variant (backwards compatible with existing callers, e.g. the
   * interviews module). Delegates to {@link requestJsonWithUsage} so there is a
   * single fetch implementation.
   */
  async requestJson(input: RequestJsonInput): Promise<string | null> {
    const result = await this.requestJsonWithUsage(input);
    return result ? result.content : null;
  }

  /**
   * Same call as {@link requestJson} but also surfaces token usage so callers
   * that need telemetry (Resume Intelligence evidence investigation) can record
   * it. Returns null on any network/HTTP/parse failure — never throws.
   */
  async requestJsonWithUsage(
    input: RequestJsonInput,
  ): Promise<LlmRawResult | null> {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${input.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: input.model,
          temperature: input.temperature ?? 0.5,
          max_tokens: input.maxTokens,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: input.systemPrompt,
            },
            {
              role: 'user',
              content: input.userPrompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content?.trim() || null;
      if (!content) {
        return null;
      }

      return { content, usage: parseUsage(data.usage) };
    } catch {
      return null;
    }
  }
}

function parseUsage(usage: unknown): LlmUsage | null {
  if (!usage || typeof usage !== 'object') {
    return null;
  }
  const raw = usage as Record<string, unknown>;
  const num = (value: unknown): number =>
    typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return {
    promptTokens: num(raw.prompt_tokens),
    completionTokens: num(raw.completion_tokens),
    totalTokens: num(raw.total_tokens),
  };
}
