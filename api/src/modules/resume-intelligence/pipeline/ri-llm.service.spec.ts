import { z } from 'zod';
import { StageExecutionError } from './errors';
import { RiLlmService } from './ri-llm.service';

const schema = z.object({ value: z.string().min(1) });

/** Raw-result helper mirroring InterviewLlmService.requestJsonWithUsage. */
const raw = (content: unknown, usage?: unknown) => ({
  content: typeof content === 'string' ? content : JSON.stringify(content),
  usage: usage ?? null,
});

const usage = (prompt: number, completion: number) => ({
  promptTokens: prompt,
  completionTokens: completion,
  totalTokens: prompt + completion,
});

describe('RiLlmService', () => {
  const llm = { requestJsonWithUsage: jest.fn() };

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
    expect(llm.requestJsonWithUsage).not.toHaveBeenCalled();
  });

  it('returns validated data + telemetry on the first valid response (1 call)', async () => {
    llm.requestJsonWithUsage.mockResolvedValue(raw({ value: 'ok' }, usage(30, 10)));

    const result = await buildService().requestValidated({
      schema,
      systemPrompt: 's',
      userPrompt: 'u',
      temperature: 0.1,
      maxTokens: 100,
    });

    expect(result.data).toEqual({ value: 'ok' });
    expect(result.model).toBe('gpt-4o-mini');
    expect(result.attempts).toBe(1);
    expect(result.tokens).toEqual(usage(30, 10));
    expect(llm.requestJsonWithUsage).toHaveBeenCalledTimes(1);
  });

  it('reports null tokens when the provider omits usage', async () => {
    llm.requestJsonWithUsage.mockResolvedValue(raw({ value: 'ok' }));

    const result = await buildService().requestValidated({
      schema,
      systemPrompt: 's',
      userPrompt: 'u',
      temperature: 0.1,
      maxTokens: 100,
    });

    expect(result.tokens).toBeNull();
  });

  it('feeds zod issues back, succeeds on the corrective retry and sums tokens', async () => {
    llm.requestJsonWithUsage
      .mockResolvedValueOnce(raw({ wrong: true }, usage(20, 5)))
      .mockResolvedValueOnce(raw({ value: 'fixed' }, usage(25, 8)));

    const result = await buildService().requestValidated({
      schema,
      systemPrompt: 's',
      userPrompt: 'original prompt',
      temperature: 0.1,
      maxTokens: 100,
    });

    expect(result.data).toEqual({ value: 'fixed' });
    expect(result.attempts).toBe(2);
    // Tokens accumulate across both calls (retries cost tokens too).
    expect(result.tokens).toEqual(usage(45, 13));
    expect(llm.requestJsonWithUsage).toHaveBeenCalledTimes(2);

    const secondCall = llm.requestJsonWithUsage.mock.calls[1][0];
    expect(secondCall.userPrompt).toContain('original prompt');
    expect(secondCall.userPrompt).toContain('CORREÇÃO NECESSÁRIA');
    expect(secondCall.userPrompt).toContain('value');
  });

  it('recovers from invalid JSON via corrective retry', async () => {
    llm.requestJsonWithUsage
      .mockResolvedValueOnce(raw('not json {'))
      .mockResolvedValueOnce(raw({ value: 'ok' }));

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
    llm.requestJsonWithUsage
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(raw({ value: 'ok' }));

    const result = await buildService().requestValidated({
      schema,
      systemPrompt: 's',
      userPrompt: 'u',
      temperature: 0.1,
      maxTokens: 100,
    });

    expect(result.data).toEqual({ value: 'ok' });
    expect(result.attempts).toBe(2);
    expect(llm.requestJsonWithUsage).toHaveBeenCalledTimes(2);
  });

  it('gives up after 3 calls and throws StageExecutionError', async () => {
    llm.requestJsonWithUsage.mockResolvedValue(raw({ wrong: true }));

    await expect(
      buildService().requestValidated({
        schema,
        systemPrompt: 's',
        userPrompt: 'u',
        temperature: 0.1,
        maxTokens: 100,
      }),
    ).rejects.toThrow(StageExecutionError);

    expect(llm.requestJsonWithUsage).toHaveBeenCalledTimes(3);
  });
});
