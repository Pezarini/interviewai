import { SessionInterviewType } from '../../ai/ai.types';
import { InterviewPlan } from './interview-plan.types';
import {
  advancePlanAfterAnswer,
  buildDirective,
  DirectiveContext,
  getCurrentTopic,
  isInterviewFinished,
  registerQuestionAsked,
} from './topic-progression';

function makePlan(topicCount: number, maxQuestions = 2): InterviewPlan {
  return {
    roleSlug: 'backend-node',
    catalogVersion: '1',
    status: 'IN_PROGRESS',
    currentTopicIndex: 0,
    topics: Array.from({ length: topicCount }, (_, i) => ({
      slug: `t${i}`,
      label: `Topic ${i}`,
      guidance: 'guidance',
      maxQuestions,
      questionsAsked: 0,
      covered: false,
    })),
  };
}

function ctx(
  overrides: Partial<DirectiveContext> = {},
  interviewType: SessionInterviewType = 'TECHNICAL',
): DirectiveContext {
  return {
    previousQuestion: null,
    previousAnswer: null,
    coveredSummaries: [],
    interviewType,
    ...overrides,
  };
}

describe('topic-progression', () => {
  describe('registerQuestionAsked', () => {
    it('increments only the current topic and does not mutate the input', () => {
      const plan = makePlan(2);
      const next = registerQuestionAsked(plan);

      expect(next.topics[0].questionsAsked).toBe(1);
      expect(next.topics[1].questionsAsked).toBe(0);
      expect(plan.topics[0].questionsAsked).toBe(0);
    });
  });

  describe('advancePlanAfterAnswer', () => {
    it('keeps the current topic while it still has budget', () => {
      const plan = makePlan(2);
      plan.topics[0].questionsAsked = 1;

      const next = advancePlanAfterAnswer(plan);

      expect(next.currentTopicIndex).toBe(0);
      expect(next.topics[0].covered).toBe(false);
      expect(next.status).toBe('IN_PROGRESS');
    });

    it('covers the topic and switches when the question cap is reached', () => {
      const plan = makePlan(2);
      plan.topics[0].questionsAsked = 2;

      const next = advancePlanAfterAnswer(plan);

      expect(next.topics[0].covered).toBe(true);
      expect(next.currentTopicIndex).toBe(1);
      expect(next.status).toBe('IN_PROGRESS');
    });

    it('completes the interview after the last topic', () => {
      const plan = makePlan(1);
      plan.topics[0].questionsAsked = 2;

      const next = advancePlanAfterAnswer(plan);

      expect(next.topics[0].covered).toBe(true);
      expect(next.status).toBe('COMPLETED');
      expect(isInterviewFinished(next)).toBe(true);
    });
  });

  describe('buildDirective', () => {
    it('marks the very first question as the opening of the interview', () => {
      const directive = buildDirective(makePlan(2), ctx());

      expect(directive.isOpeningInterview).toBe(true);
      expect(directive.isOpeningTopic).toBe(true);
      expect(directive.questionNumber).toBe(1);
      expect(directive.isClosing).toBe(false);
      expect(directive.topicSlug).toBe('t0');
    });

    it('is null when the current topic has no selected angle', () => {
      const directive = buildDirective(makePlan(2), ctx());

      expect(directive.selectedAngle).toBeNull();
      expect(directive.selectedScenario).toBeNull();
      expect(directive.targetSeniorityLevel).toBeNull();
    });

    it('propagates the selected angle and scenario of the current topic', () => {
      const plan = makePlan(2);
      plan.topics[0].selectedAngle = { id: 'idempotencia', text: 'Idempotência e retries' };
      plan.topics[0].selectedScenario = { id: 'retry-duplicado', text: 'Cliente disparou retry e gerou duplicata.' };
      plan.topics[0].targetSeniorityLevel = 'senior';

      const directive = buildDirective(plan, ctx());

      expect(directive.selectedAngle).toEqual({ id: 'idempotencia', text: 'Idempotência e retries' });
      expect(directive.selectedScenario).toEqual({ id: 'retry-duplicado', text: 'Cliente disparou retry e gerou duplicata.' });
      expect(directive.targetSeniorityLevel).toBe('senior');
    });

    it('produces a closing directive when the plan is completed', () => {
      const plan = makePlan(1);
      plan.status = 'COMPLETED';
      plan.currentTopicIndex = 1;

      const directive = buildDirective(plan, ctx({ previousQuestion: 'q', previousAnswer: 'a' }));

      expect(directive.isClosing).toBe(true);
      expect(directive.nextTopicLabel).toBeNull();
      expect(directive.followUpStrategy).toBeNull();
    });

    it('exposes followUpStrategy only on Q2 (the single follow-up of the topic)', () => {
      const plan = makePlan(2);
      plan.topics[0].followUpStrategy = 'probe_trade_off';

      // Q1 — opening of the topic, no follow-up strategy.
      const q1 = buildDirective(plan, ctx());
      expect(q1.isOpeningTopic).toBe(true);
      expect(q1.followUpStrategy).toBeNull();

      // Q2 — single follow-up, strategy surfaces from the plan.
      const planAtQ2 = { ...plan, topics: plan.topics.map((t, i) => i === 0 ? { ...t, questionsAsked: 1 } : t) };
      const q2 = buildDirective(planAtQ2, ctx({ previousQuestion: 'q', previousAnswer: 'a' }));
      expect(q2.isOpeningTopic).toBe(false);
      expect(q2.isLastQuestionOfTopic).toBe(true);
      expect(q2.followUpStrategy).toBe('probe_trade_off');
    });

    it('derives interviewerRegister from interviewType and targetSeniorityLevel', () => {
      const plan = makePlan(1);
      plan.topics[0].targetSeniorityLevel = 'senior';

      const technical = buildDirective(plan, ctx({}, 'TECHNICAL'));
      expect(technical.interviewerRegister.tone).toMatch(/technical interviewer/i);
      expect(technical.interviewerRegister.expectation).toMatch(/trade-offs|ownership/i);

      const behavioral = buildDirective(plan, ctx({}, 'BEHAVIORAL'));
      expect(behavioral.interviewerRegister.tone).toMatch(/hiring manager/i);

      const cultural = buildDirective(plan, ctx({}, 'CULTURAL'));
      expect(cultural.interviewerRegister.tone).toMatch(/cultural/i);
    });

    it('calibrates expectation differently for junior vs senior', () => {
      const plan = makePlan(1);

      plan.topics[0].targetSeniorityLevel = 'junior';
      const junior = buildDirective(plan, ctx({}, 'TECHNICAL'));

      plan.topics[0].targetSeniorityLevel = 'senior';
      const senior = buildDirective(plan, ctx({}, 'TECHNICAL'));

      expect(junior.interviewerRegister.expectation).not.toBe(senior.interviewerRegister.expectation);
    });
  });

  it('never asks more than maxQuestions per topic (the Redis rabbit-hole is impossible)', () => {
    let plan = makePlan(3, 2);

    let directive = buildDirective(plan, ctx());
    expect(directive.isOpeningInterview).toBe(true);
    plan = registerQuestionAsked(plan);
    let totalAsked = 1;

    for (let guard = 0; guard < 50; guard += 1) {
      plan = advancePlanAfterAnswer(plan);
      directive = buildDirective(plan, ctx({ previousQuestion: 'q', previousAnswer: 'a' }));

      if (plan.status === 'COMPLETED') {
        expect(directive.isClosing).toBe(true);
        break;
      }

      plan = registerQuestionAsked(plan);
      totalAsked += 1;
    }

    expect(totalAsked).toBe(6); // 3 topics * 2 questions
    plan.topics.forEach((topic) => {
      expect(topic.questionsAsked).toBeLessThanOrEqual(2);
      expect(topic.covered).toBe(true);
    });
  });

  it('switches topic after the cap instead of staying on the same one', () => {
    let plan = makePlan(2, 2);
    plan = registerQuestionAsked(plan);
    plan = advancePlanAfterAnswer(plan);
    plan = registerQuestionAsked(plan);
    plan = advancePlanAfterAnswer(plan);

    const directive = buildDirective(plan, ctx({ previousQuestion: 'q', previousAnswer: 'a' }));

    expect(getCurrentTopic(plan)?.slug).toBe('t1');
    expect(directive.topicSlug).toBe('t1');
    expect(directive.isOpeningTopic).toBe(true);
  });
});
