import { z } from 'zod';
import { StageExecutionError } from './errors';
import { RiLlmService } from './ri-llm.service';

const schema = z.object({ value: z.string().min(1) });

describe('RiLlmService', () => {
  const llm = { requestJson: jest.fn() };

  const buildService = (apiKey = 'test-key') => {
    const configService = {
      get: jest.fn((key: string) => (key === 'OPENAI_API_KEY' ? apiKey : undefined)),
    };
    return new RiLlmService(llm as any, configService as any);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws immediately when no API key is configured', async () => {
    const service = buildService('');

    await expect(
      service.requestValidated({
        schema,
        systemPrompt: 's',
        userPrompt: 'u',
        temperature: 0.1,
        maxTokens: 100,
      }),
    ).rejects.toThrow(StageExecutionError);
    expect(llm.requestJson).not.toHaveBeenCalled();
  });

  it('returns validated data on the first valid response (1 call)', async () => {
    llm.requestJson.mockResolvedValue(JSON.stringify({ value: 'ok' }));

    const result = await buildService().requestValidated({
      schema,
      systemPrompt: 's',
      userPrompt: 'u',
      temperature: 0.1,
      maxTokens: 100,
    });

    expect(result.data).toEqual({ value: 'ok' });
    expect(result.model).toBe('gpt-4o-mini');
    expect(llm.requestJson).toHaveBeenCalledTimes(1);
  });

  it('feeds zod issues back and succeeds on the corrective retry', async () => {
    llm.requestJson
      .mockResolvedValueOnce(JSON.stringify({ wrong: true }))
      .mockResolvedValueOnce(JSON.stringify({ value: 'fixed' }));

    const result = await buildService().requestValidated({
      schema,
      systemPrompt: 's',
      userPrompt: 'original prompt',
      temperature: 0.1,
      maxTokens: 100,
    });

    expect(result.data).toEqual({ value: 'fixed' });
    expect(llm.requestJson).toHaveBeenCalledTimes(2);

    const secondCall = llm.requestJson.mock.calls[1][0];
    expect(secondCall.userPrompt).toContain('original prompt');
    expect(secondCall.userPrompt).toContain('CORREÇÃO NECESSÁRIA');
    expect(secondCall.userPrompt).toContain('value');
  });

  it('recovers from invalid JSON via corrective retry', async () => {
    llm.requestJson
      .mockResolvedValueOnce('not json {')
      .mockResolvedValueOnce(JSON.stringify({ value: 'ok' }));

    const result = await buildService().requestValidated({
      schema,
      systemPrompt: 's',
      userPrompt: 'u',
      temperature: 0.1,
      maxTokens: 100,
    });

    expect(result.data).toEqual({ value: 'ok' });
  });

  it('retries once on network failure (null) then succeeds', async () => {
    llm.requestJson
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(JSON.stringify({ value: 'ok' }));

    const result = await buildService().requestValidated({
      schema,
      systemPrompt: 's',
      userPrompt: 'u',
      temperature: 0.1,
      maxTokens: 100,
    });

    expect(result.data).toEqual({ value: 'ok' });
    expect(llm.requestJson).toHaveBeenCalledTimes(2);
  });

  it('gives up after 3 calls and throws StageExecutionError', async () => {
    llm.requestJson.mockResolvedValue(JSON.stringify({ wrong: true }));

    await expect(
      buildService().requestValidated({
        schema,
        systemPrompt: 's',
        userPrompt: 'u',
        temperature: 0.1,
        maxTokens: 100,
      }),
    ).rejects.toThrow(StageExecutionError);

    expect(llm.requestJson).toHaveBeenCalledTimes(3);
  });
});
