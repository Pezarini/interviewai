import { InterviewPlan } from './interview-plan.types';
import {
  advancePlanAfterAnswer,
  buildDirective,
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
      const directive = buildDirective(makePlan(2), {
        previousQuestion: null,
        previousAnswer: null,
        coveredSummaries: [],
      });

      expect(directive.isOpeningInterview).toBe(true);
      expect(directive.isOpeningTopic).toBe(true);
      expect(directive.questionNumber).toBe(1);
      expect(directive.isClosing).toBe(false);
      expect(directive.topicSlug).toBe('t0');
    });

    it('is null when the current topic has no selected angle', () => {
      const directive = buildDirective(makePlan(2), {
        previousQuestion: null,
        previousAnswer: null,
        coveredSummaries: [],
      });

      expect(directive.selectedAngle).toBeNull();
    });

    it('propagates the selected angle of the current topic', () => {
      const plan = makePlan(2);
      plan.topics[0].selectedAngle = { id: 'idempotencia', text: 'Idempotência e retries' };

      const directive = buildDirective(plan, {
        previousQuestion: null,
        previousAnswer: null,
        coveredSummaries: [],
      });

      expect(directive.selectedAngle).toEqual({
        id: 'idempotencia',
        text: 'Idempotência e retries',
      });
    });

    it('produces a closing directive when the plan is completed', () => {
      const plan = makePlan(1);
      plan.status = 'COMPLETED';
      plan.currentTopicIndex = 1;

      const directive = buildDirective(plan, {
        previousQuestion: 'q',
        previousAnswer: 'a',
        coveredSummaries: [],
      });

      expect(directive.isClosing).toBe(true);
      expect(directive.nextTopicLabel).toBeNull();
    });
  });

  it('never asks more than maxQuestions per topic (the Redis rabbit-hole is impossible)', () => {
    let plan = makePlan(3, 2);

    // startSession: ask the first question.
    let directive = buildDirective(plan, {
      previousQuestion: null,
      previousAnswer: null,
      coveredSummaries: [],
    });
    expect(directive.isOpeningInterview).toBe(true);
    plan = registerQuestionAsked(plan);
    let totalAsked = 1;

    // submitAnswer loop.
    for (let guard = 0; guard < 50; guard += 1) {
      plan = advancePlanAfterAnswer(plan);
      directive = buildDirective(plan, {
        previousQuestion: 'q',
        previousAnswer: 'a',
        coveredSummaries: [],
      });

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
    plan = registerQuestionAsked(plan); // q1 of topic 0
    plan = advancePlanAfterAnswer(plan); // answered q1 -> still topic 0
    plan = registerQuestionAsked(plan); // q2 of topic 0
    plan = advancePlanAfterAnswer(plan); // answered q2 -> topic 0 covered, switch

    const directive = buildDirective(plan, {
      previousQuestion: 'q',
      previousAnswer: 'a',
      coveredSummaries: [],
    });

    expect(getCurrentTopic(plan)?.slug).toBe('t1');
    expect(directive.topicSlug).toBe('t1');
    expect(directive.isOpeningTopic).toBe(true);
  });
});
