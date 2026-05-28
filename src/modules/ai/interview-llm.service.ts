import { Injectable } from '@nestjs/common';

interface RequestJsonInput {
  systemPrompt: string;
  userPrompt: string;
  apiKey: string;
  model: string;
  temperature?: number;
  maxTokens: number;
}

@Injectable()
export class InterviewLlmService {
  async requestJson(input: RequestJsonInput): Promise<string | null> {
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
      return data.choices?.[0]?.message?.content?.trim() || null;
    } catch {
      return null;
    }
  }
}
