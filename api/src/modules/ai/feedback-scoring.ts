import {
  FeedbackScoreEvidence,
  FeedbackScoreStatus,
  InterviewPromptTurn,
} from './ai.types';
import { isLowSignalAnswer } from './answer-signal';
import {
  aggregateTurnScores,
  clampHundredScore,
} from './interview-turn-normalizer';

export const MIN_USEFUL_ANSWERS_FOR_SCORE = 2;

export interface FeedbackScoreDecision {
  overallScore: number | null;
  scoreStatus: FeedbackScoreStatus;
  scoreReason?: string;
  scoreEvidence: FeedbackScoreEvidence;
}

export function computeFeedbackScore(
  turns: InterviewPromptTurn[],
  expectedTurns: number,
): FeedbackScoreDecision {
  const answeredTurns = turns.filter(hasAnsweredText);
  const usefulTurns = turns.filter((turn) => isUsefulAnswerForScoring(turn.answer));
  const scoredTurns = answeredTurns.filter(
    (turn) => aggregateTurnScores([turn]) !== null,
  );
  const normalizedExpectedTurns = normalizeExpectedTurns(
    expectedTurns,
    turns.length,
    answeredTurns.length,
  );
  const completionRatio =
    normalizedExpectedTurns > 0
      ? usefulTurns.length / normalizedExpectedTurns
      : 0;
  const scoreEvidence: FeedbackScoreEvidence = {
    answeredTurns: answeredTurns.length,
    usefulAnswers: usefulTurns.length,
    scoredTurns: scoredTurns.length,
    expectedTurns: normalizedExpectedTurns,
    completionRatio,
  };

  if (usefulTurns.length < MIN_USEFUL_ANSWERS_FOR_SCORE) {
    return insufficientEvidence(
      scoreEvidence,
      'Menos de 2 respostas úteis para gerar uma avaliação confiável.',
    );
  }

  const aggregateScore = aggregateTurnScores(answeredTurns);
  if (aggregateScore === null) {
    return insufficientEvidence(
      scoreEvidence,
      'Não há scores por turno suficientes para calcular a avaliação.',
    );
  }

  return {
    overallScore: capScoreForCompletion(aggregateScore, completionRatio),
    scoreStatus: 'AVAILABLE',
    scoreEvidence,
  };
}

export function isUsefulAnswerForScoring(answer: string | null | undefined): boolean {
  if (typeof answer !== 'string') {
    return false;
  }

  return !isLowSignalAnswer(answer);
}

function hasAnsweredText(turn: InterviewPromptTurn): boolean {
  return typeof turn.answer === 'string' && turn.answer.trim().length > 0;
}

function normalizeExpectedTurns(
  expectedTurns: number,
  askedTurns: number,
  answeredTurns: number,
): number {
  const candidates = [expectedTurns, askedTurns, answeredTurns, 1]
    .filter((value) => Number.isFinite(value))
    .map((value) => Math.max(Math.round(value), 0));

  return Math.max(...candidates);
}

function insufficientEvidence(
  scoreEvidence: FeedbackScoreEvidence,
  scoreReason: string,
): FeedbackScoreDecision {
  return {
    overallScore: null,
    scoreStatus: 'INSUFFICIENT_EVIDENCE',
    scoreReason,
    scoreEvidence,
  };
}

function capScoreForCompletion(score: number, completionRatio: number): number {
  if (completionRatio < 0.25) {
    return clampHundredScore(Math.min(score, 35));
  }
  if (completionRatio < 0.5) {
    return clampHundredScore(Math.min(score, 55));
  }
  if (completionRatio < 0.75) {
    return clampHundredScore(Math.min(score, 70));
  }

  return clampHundredScore(score);
}
