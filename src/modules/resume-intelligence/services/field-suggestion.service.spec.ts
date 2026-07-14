import { FieldSuggestionService } from './field-suggestion.service';
import { EMPTY_SUGGESTED_FIELDS } from '../pipeline/schemas/field-suggestion.schema';

describe('FieldSuggestionService', () => {
  const llm = { requestJson: jest.fn() };
  const promptLoader = { loadWithGuardrails: jest.fn().mockReturnValue('system') };

  const buildService = (apiKey = 'test-key') => {
    const configService = {
      get: jest.fn((key: string) => (key === 'OPENAI_API_KEY' ? apiKey : undefined)),
    };
    return new FieldSuggestionService(
      llm as any,
      promptLoader as any,
      configService as any,
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
    promptLoader.loadWithGuardrails.mockReturnValue('system');
  });

  it('returns all-null fields without calling the LLM when no API key is set', async () => {
    const service = buildService('');

    const result = await service.suggestFields('descrição da vaga...');

    expect(result).toEqual(EMPTY_SUGGESTED_FIELDS);
    expect(llm.requestJson).not.toHaveBeenCalled();
  });

  it('returns all-null fields when the LLM call fails (null)', async () => {
    llm.requestJson.mockResolvedValue(null);

    const result = await buildService().suggestFields('descrição...');

    expect(result).toEqual(EMPTY_SUGGESTED_FIELDS);
  });

  it('returns all-null fields when the LLM output is malformed JSON', async () => {
    llm.requestJson.mockResolvedValue('not json at all {');

    const result = await buildService().suggestFields('descrição...');

    expect(result).toEqual(EMPTY_SUGGESTED_FIELDS);
  });

  it('maps a valid response, normalizing slug casing', async () => {
    llm.requestJson.mockResolvedValue(
      JSON.stringify({
        company: '  Stripe ',
        roleTitle: 'Senior Backend Engineer',
        seniority: 'SENIOR',
        workModel: 'Remoto',
        location: 'São Paulo - SP',
      }),
    );

    const result = await buildService().suggestFields('descrição...');

    expect(result).toEqual({
      company: 'Stripe',
      roleTitle: 'Senior Backend Engineer',
      seniority: 'senior',
      workModel: 'remoto',
      location: 'São Paulo - SP',
    });
  });

  it('degrades unknown slugs and empty strings to null instead of failing', async () => {
    llm.requestJson.mockResolvedValue(
      JSON.stringify({
        company: '',
        roleTitle: 42,
        seniority: 'staff',
        workModel: 'anywhere',
        location: null,
      }),
    );

    const result = await buildService().suggestFields('descrição...');

    expect(result).toEqual(EMPTY_SUGGESTED_FIELDS);
  });
});
