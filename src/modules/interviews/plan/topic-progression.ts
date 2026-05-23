import {
  InterviewDirective,
  InterviewerRegister,
  SessionInterviewType,
} from '../../ai/ai.types';
import { Seniority } from '../catalog/catalog.types';
import { InterviewPlan, InterviewPlanTopic } from './interview-plan.types';

export interface DirectiveContext {
  previousQuestion: string | null;
  previousAnswer: string | null;
  coveredSummaries: Array<{ topicLabel: string; summary: string }>;
  interviewType: SessionInterviewType;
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

export function registerQuestionAsked(plan: InterviewPlan): InterviewPlan {
  const next = clonePlan(plan);
  const topic = next.topics[next.currentTopicIndex];
  if (topic) {
    topic.questionsAsked += 1;
  }
  return next;
}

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

export function buildDirective(
  plan: InterviewPlan,
  context: DirectiveContext,
): InterviewDirective {
  if (isInterviewFinished(plan)) {
    const lastTopic = plan.topics[plan.topics.length - 1];
    const targetSeniorityLevel = lastTopic?.targetSeniorityLevel ?? null;
    return {
      topicSlug: lastTopic?.slug ?? '',
      topicLabel: lastTopic?.label ?? '',
      topicGuidance: lastTopic?.guidance ?? '',
      selectedAngle: lastTopic?.selectedAngle ?? null,
      selectedScenario: lastTopic?.selectedScenario ?? null,
      targetSeniorityLevel,
      followUpStrategy: null,
      interviewerRegister: deriveInterviewerRegister(
        context.interviewType,
        targetSeniorityLevel,
      ),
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
  const isOpeningTopic = topic.questionsAsked === 0;
  const targetSeniorityLevel = topic.targetSeniorityLevel ?? null;

  return {
    topicSlug: topic.slug,
    topicLabel: topic.label,
    topicGuidance: topic.guidance,
    selectedAngle: topic.selectedAngle ?? null,
    selectedScenario: topic.selectedScenario ?? null,
    targetSeniorityLevel,
    followUpStrategy: isOpeningTopic ? null : topic.followUpStrategy ?? null,
    interviewerRegister: deriveInterviewerRegister(
      context.interviewType,
      targetSeniorityLevel,
    ),
    questionNumber,
    maxQuestions: topic.maxQuestions,
    isOpeningInterview: context.previousAnswer === null,
    isOpeningTopic,
    isLastQuestionOfTopic: questionNumber >= topic.maxQuestions,
    isClosing: false,
    nextTopicLabel: nextTopic?.label ?? null,
    previousQuestion: context.previousQuestion,
    previousAnswer: context.previousAnswer,
    coveredSummaries: context.coveredSummaries,
  };
}

function deriveInterviewerRegister(
  interviewType: SessionInterviewType,
  targetSeniorityLevel: Seniority | null,
): InterviewerRegister {
  const tone =
    interviewType === 'TECHNICAL'
      ? 'Senior technical interviewer — pragmatic, direct, slightly demanding.'
      : interviewType === 'BEHAVIORAL'
        ? 'Hiring manager — professional, direct, sem warmth gratuito.'
        : 'Senior peer cultural — neutro, curioso, exploratório.';

  return {
    tone,
    expectation: expectationForLevel(targetSeniorityLevel),
  };
}

function expectationForLevel(level: Seniority | null): string {
  switch (level) {
    case 'junior':
      return 'Espere contexto e raciocínio básicos; tolere lacunas arquiteturais.';
    case 'pleno':
      return 'Espere decisões explicadas com exemplos concretos.';
    case 'senior':
      return 'Espere trade-offs explícitos, ownership e justificativa das decisões.';
    case 'especialista':
      return 'Espere profundidade técnica e visão de sistema calibrada.';
    case 'lideranca':
      return 'Espere visão arquitetural, impacto de longo prazo e influência sobre o time.';
    default:
      return '';
  }
}

function clonePlan(plan: InterviewPlan): InterviewPlan {
  return {
    ...plan,
    topics: plan.topics.map((topic) => ({ ...topic })),
  };
}
