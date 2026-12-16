import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InterviewLlmService } from '../../ai/interview-llm.service';
import { RiPromptLoaderService } from '../pipeline/ri-prompt-loader.service';
import {
  EMPTY_SUGGESTED_FIELDS,
  fieldSuggestionSchema,
  SuggestedFields,
} from '../pipeline/schemas/field-suggestion.schema';
import { JOB_DESCRIPTION_PROMPT_CAP } from '../types/ri-options';

/**
 * Suggests opportunity fields (empresa, cargo, senioridade, modalidade,
 * localização) from a pasted job description. Stateless; any failure — missing
 * API key, HTTP error, invalid JSON, schema mismatch — degrades silently to
 * all-null fields so the user simply fills them manually.
 */
@Injectable()
export class FieldSuggestionService {
  private readonly apiKey: string;
  private readonly model: string;

  constructor(
    private readonly llm: InterviewLlmService,
    private readonly promptLoader: RiPromptLoaderService,
    configService: ConfigService,
  ) {
    this.apiKey = configService.get<string>('OPENAI_API_KEY') || '';
    this.model =
      configService.get<string>('RESUME_INTELLIGENCE_MODEL') ||
      configService.get<string>('OPENAI_MODEL') ||
      'gpt-4o-mini';
  }

  async suggestFields(description: string): Promise<SuggestedFields> {
    if (!this.apiKey) {
      return EMPTY_SUGGESTED_FIELDS;
    }

    const raw = await this.llm.requestJson({
      apiKey: this.apiKey,
      model: this.model,
      systemPrompt: this.promptLoader.loadWithGuardrails('field-suggestion.md'),
      userPrompt: [
        'Job description pasted by the user:',
        '---',
        description.slice(0, JOB_DESCRIPTION_PROMPT_CAP),
        '---',
        'Extract the fields as specified. Return ONLY the JSON object.',
      ].join('\n'),
      temperature: 0.1,
      maxTokens: 300,
    });

    if (!raw) {
      return EMPTY_SUGGESTED_FIELDS;
    }

    try {
      const parsed = fieldSuggestionSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : EMPTY_SUGGESTED_FIELDS;
    } catch {
      return EMPTY_SUGGESTED_FIELDS;
    }
  }
}
