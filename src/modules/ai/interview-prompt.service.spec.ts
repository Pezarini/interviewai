import { InterviewPromptService } from './interview-prompt.service';
import { InterviewDirective, SessionInterviewType } from './ai.types';

function makeService(): InterviewPromptService {
  const loader = {
    loadInterviewInstructions: () => ({ base: 'BASE', specific: 'SPEC' }),
    loadFeedbackRubric: () => 'RUBRIC',
  };
  return new InterviewPromptService(loader as never);
}

function makeDirective(overrides: Partial<InterviewDirective> = {}): InterviewDirective {
  return {
    topicSlug: 'apis',
    topicLabel: 'APIs',
    topicGuidance: 'what a good answer shows',
    selectedAngle: null,
    selectedScenario: null,
    targetSeniorityLevel: null,
    followUpStrategy: null,
    interviewerRegister: { tone: 'tone', expectation: '' },
    questionNumber: 1,
    maxQuestions: 2,
    isOpeningInterview: false,
    isOpeningTopic: false,
    isLastQuestionOfTopic: false,
    isClosing: false,
    nextTopicLabel: null,
    previousQuestion: 'Pergunta anterior?',
    previousAnswer: 'Uma resposta substantiva com contexto, decisão e trade-off.',
    coveredSummaries: [],
    ...overrides,
  } as InterviewDirective;
}

const profile = {
  interviewLanguage: 'pt',
  seniority: 'senior',
  currentPosition: 'Backend Dev',
} as never;

const interviewType: SessionInterviewType = 'TECHNICAL';

function buildUserPrompt(directive: InterviewDirective): string {
  return makeService().buildTurnPrompts({ profile, interviewType, directive }).userPrompt;
}

describe('InterviewPromptService — turn evaluation instruction', () => {
  it('only the very first interview message tells the model to use 0 scores', () => {
    const prompt = buildUserPrompt(
      makeDirective({ isOpeningInterview: true, previousAnswer: null, previousQuestion: null }),
    );
    expect(prompt).toContain('Set all turn_evaluation scores to 0');
    expect(prompt).toContain('there is no previous answer yet');
    expect(prompt).not.toContain('MUST assess the PREVIOUS answer');
  });

  it('a TOPIC opening (with a real previous answer) must still score the previous answer', () => {
    const prompt = buildUserPrompt(
      makeDirective({
        isOpeningTopic: true,
        isOpeningInterview: false,
        previousAnswer: 'Resposta completa do tema anterior com métricas e trade-offs.',
      }),
    );
    expect(prompt).toContain('MUST assess the PREVIOUS answer');
    expect(prompt).not.toContain('Set all turn_evaluation scores to 0');
    expect(prompt).not.toContain('there is no previous answer yet');
  });

  it('a normal follow-up turn must score the previous answer', () => {
    const prompt = buildUserPrompt(
      makeDirective({ followUpStrategy: 'probe_trade_off' }),
    );
    expect(prompt).toContain('MUST assess the PREVIOUS answer');
    expect(prompt).not.toContain('Set all turn_evaluation scores to 0');
  });

  it('the closing turn must score the previous answer', () => {
    const prompt = buildUserPrompt(
      makeDirective({ isClosing: true, isLastQuestionOfTopic: true }),
    );
    expect(prompt).toContain('MUST assess the PREVIOUS answer');
    expect(prompt).not.toContain('Set all turn_evaluation scores to 0');
  });
});
