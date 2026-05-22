import { InterviewDirective } from '../../ai/ai.types';
import { InterviewPlan, InterviewPlanTopic } from './interview-plan.types';

/**
 * Pure topic-progression logic. No I/O, no dependencies — this is where the
 * backend (not the LLM) decides when to switch topics and when to finish.
 */

export interface DirectiveContext {
  previousQuestion: string | null;
  previousAnswer: string | null;
  coveredSummaries: Array<{ topicLabel: string; summary: string }>;
}

export function getCurrentTopic(plan: InterviewPlan): InterviewPlanTopic | null {
  return plan.topics[plan.currentTopicIndex] ?? null;
}

export function isInterviewFinished(plan: InterviewPlan): boolean {
  return (
    plan.status === 'COMPLETED' ||
    plan.currentTopicIndex >= plan.topics.length
  );
}

/**
 * Increment the asked-question counter of the current topic. Call this right
 * after a question/turn is created.
 */
export function registerQuestionAsked(plan: InterviewPlan): InterviewPlan {
  const next = clonePlan(plan);
  const topic = next.topics[next.currentTopicIndex];
  if (topic) {
    topic.questionsAsked += 1;
  }
  return next;
}

/**
 * Run after an answer is recorded. If the current topic has reached its
 * question cap, mark it covered and move to the next topic — or finish the
 * interview when there is no next topic. The LLM has no say in this.
 */
export function advancePlanAfterAnswer(plan: InterviewPlan): InterviewPlan {
  const next = clonePlan(plan);
  const topic = next.topics[next.currentTopicIndex];

  if (!topic) {
    next.status = 'COMPLETED';
    return next;
  }

  if (topic.questionsAsked >= topic.maxQuestions) {
    topic.covered = true;
    next.currentTopicIndex += 1;
    if (next.currentTopicIndex >= next.topics.length) {
      next.status = 'COMPLETED';
    }
  }

  return next;
}

/**
 * Derive the directive the LLM must follow for the next turn. When the plan is
 * finished it produces a closing directive (evaluate the last answer, no new
 * question).
 */
export function buildDirective(
  plan: InterviewPlan,
  context: DirectiveContext,
): InterviewDirective {
  if (isInterviewFinished(plan)) {
    const lastTopic = plan.topics[plan.topics.length - 1];
    return {
      topicSlug: lastTopic?.slug ?? '',
      topicLabel: lastTopic?.label ?? '',
      topicGuidance: lastTopic?.guidance ?? '',
      selectedAngle: lastTopic?.selectedAngle ?? null,
      questionNumber: lastTopic?.maxQuestions ?? 0,
      maxQuestions: lastTopic?.maxQuestions ?? 0,
      isOpeningInterview: false,
      isOpeningTopic: false,
      isLastQuestionOfTopic: true,
      isClosing: true,
      nextTopicLabel: null,
      previousQuestion: context.previousQuestion,
      previousAnswer: context.previousAnswer,
      coveredSummaries: context.coveredSummaries,
    };
  }

  const topic = plan.topics[plan.currentTopicIndex];
  const nextTopic = plan.topics[plan.currentTopicIndex + 1] ?? null;
  const questionNumber = topic.questionsAsked + 1;

  return {
    topicSlug: topic.slug,
    topicLabel: topic.label,
    topicGuidance: topic.guidance,
    selectedAngle: topic.selectedAngle ?? null,
    questionNumber,
    maxQuestions: topic.maxQuestions,
    isOpeningInterview: context.previousAnswer === null,
    isOpeningTopic: topic.questionsAsked === 0,
    isLastQuestionOfTopic: questionNumber >= topic.maxQuestions,
    isClosing: false,
    nextTopicLabel: nextTopic?.label ?? null,
    previousQuestion: context.previousQuestion,
    previousAnswer: context.previousAnswer,
    coveredSummaries: context.coveredSummaries,
  };
}

function clonePlan(plan: InterviewPlan): InterviewPlan {
  return {
    ...plan,
    topics: plan.topics.map((topic) => ({ ...topic })),
  };
}
