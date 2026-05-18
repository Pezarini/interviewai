import { Injectable } from '@nestjs/common';
import { UserProfile } from '@prisma/client';
import {
  InterviewPromptTurn,
  ResumeContext,
  SessionInterviewType,
} from './ai.types';
import { PromptLoaderService } from './prompt-loader.service';

interface BuildTurnPromptInput {
  profile: UserProfile;
  interviewType: SessionInterviewType;
  turns: InterviewPromptTurn[];
  maxTurns: number;
  resumeContext?: ResumeContext | null;
}

interface BuildFeedbackPromptInput {
  profile: UserProfile;
  interviewType: SessionInterviewType;
  turns: InterviewPromptTurn[];
  resumeContext?: ResumeContext | null;
}

@Injectable()
export class InterviewPromptService {
  constructor(private readonly promptLoader: PromptLoaderService) {}

  buildTurnPrompts(input: BuildTurnPromptInput): {
    systemPrompt: string;
    userPrompt: string;
  } {
    const { base, specific } = this.promptLoader.loadInterviewInstructions(
      input.interviewType,
    );
    const lastTurn = input.turns[input.turns.length - 1] || null;
    const turnNumber = Math.max(input.turns.length + (lastTurn?.answer ? 1 : 0), 1);
    const stage = input.turns.length === 0 ? 'START' : 'FOLLOW_UP';

    return {
      systemPrompt: `${base}\n\n${specific}`,
      userPrompt: [
        `Stage: ${stage}`,
        `Interview type: ${input.interviewType}`,
        `Interview language: ${input.profile.interviewLanguage}`,
        `Candidate professional area: ${input.profile.professionalArea}`,
        `Candidate current role: ${input.profile.currentPosition}`,
        `Candidate seniority: ${input.profile.seniority}`,
        `Candidate objective: ${input.profile.objective}`,
        `Target turn: ${turnNumber} of ${input.maxTurns}`,
        '',
        'Resume context:',
        this.buildResumeSummary(input.resumeContext),
        '',
        'Conversation summary:',
        this.buildTurnsSummary(input.turns),
        '',
        'Recent interviewer questions:',
        this.buildRecentQuestionSummary(input.turns),
        '',
        'Interview conversation state:',
        this.buildConversationState(input.turns),
        '',
        'Recent interviewer intent memory:',
        this.buildRecentIntentMemory(input.turns),
        '',
        'Interview progression guidance:',
        'Look at the recent conversation and infer which axis is currently being explored.',
        'If the last one or two follow-ups are still probing the same missing detail or the same technical angle, treat that axis as exhausted and move to another relevant angle.',
        'Do not keep asking for metrics, validation, impact, or more detail repeatedly with slightly different wording.',
        'Choose the next question as a realistic professional interviewer would: deepen once or twice, then move the interview forward.',
        'Use the next_intent to reflect that progression naturally. When a topic is exhausted, prefer switch_topic or another genuinely different angle.',
        'Keep the same case or example when it still has depth, but switch the axis when that axis is already covered.',
        'Do not ask the candidate to restate the whole project or repeat the technology list if that context is already present.',
        'A strong interviewer keeps continuity on the same case while changing the lens: trade-off, failure mode, scale, debugging, ownership, or outcome.',
        this.buildRepeatedAxisInstruction(input.turns),
        '',
        'Task:',
        input.turns.length === 0
          ? 'Start the interview naturally with the first interviewer message, using the resume when relevant.'
          : 'Assess the latest answer and continue the interview with the best next interviewer message.',
        'The next interviewer message must feel like a real interviewer following up in context.',
        'If resume data exists, prefer examples, technologies, projects or roles already present there when it improves realism.',
        'If the latest answer is vague, ask for context or a concrete example.',
        'If the latest answer is strong, raise the level naturally.',
        'If the topic feels exhausted, switch to another relevant axis.',
        '',
        'Return JSON with this exact shape:',
        '{',
        '  "interviewer_message": "string",',
        '  "internal_assessment": {',
        '    "answer_quality": "not_applicable | weak | medium | strong",',
        '    "main_gap": "string",',
        '    "next_intent": "ask_context | ask_example | ask_result | ask_metric | probe_tradeoff | probe_alternative | probe_scale_limit | probe_failure_mode | probe_operational_cost | probe_decision_criteria | probe_debugging_process | probe_ownership | probe_conflict | probe_prioritization | probe_pressure | probe_feedback_response | probe_work_style | probe_alignment | probe_disagreement | test_consistency | increase_difficulty | switch_topic",',
        '    "decision_rationale": "string"',
        '  },',
        '  "turn_evaluation": {',
        '    "clarity_score": 0,',
        '    "depth_score": 0,',
        '    "relevance_score": 0,',
        '    "structure_score": 0,',
        '    "summary": "string",',
        '    "improvement_tip": "string"',
        '  },',
        '  "should_finish": false',
        '}',
      ].join('\n'),
    };
  }

  buildFeedbackPrompts(input: BuildFeedbackPromptInput): {
    systemPrompt: string;
    userPrompt: string;
  } {
    const { base, specific } = this.promptLoader.loadInterviewInstructions(
      input.interviewType,
    );
    const rubric = this.promptLoader.loadFeedbackRubric();

    return {
      systemPrompt: `${base}\n\n${specific}\n\n${rubric}`,
      userPrompt: [
        `Interview type: ${input.interviewType}`,
        `Interview language: ${input.profile.interviewLanguage}`,
        `Candidate professional area: ${input.profile.professionalArea}`,
        `Candidate current role: ${input.profile.currentPosition}`,
        `Target seniority: ${input.profile.seniority}`,
        `Candidate objective: ${input.profile.objective}`,
        '',
        'Resume context:',
        this.buildResumeSummary(input.resumeContext),
        '',
        'Full interview transcript:',
        this.buildTurnsSummary(input.turns),
        '',
        'Generate the final interview feedback in valid JSON only.',
        'Use the scoring rubric in the system prompt to assign overallScore. The score must be anchored to the TARGET seniority, not absolute.',
        'Your feedback must be specific, evidence-based and directly useful for practice.',
        'Do not give generic feedback like "faltou clareza" unless you explain exactly what was missing.',
        'Use the interview type to decide what matters most:',
        '- TECHNICAL: decision quality, trade-offs, depth, metrics, constraints, failure modes, engineering judgment.',
        '- BEHAVIORAL: ownership, actions taken, conflict handling, prioritization, measurable outcome, learning.',
        '- CULTURAL: behavior in practice, feedback response, self-awareness, collaboration style, alignment under disagreement.',
        'The strengths must mention concrete signals observed in the transcript, not vague praise.',
        'The weaknesses must explain what was missing or weak in the candidate answers, not abstract labels only.',
        'The recommendations must be actionable and phrased as the next thing the candidate should practice.',
        'The detailedAnalysis must read like a concise senior interviewer summary and include:',
        '- what the candidate did well',
        '- what limited the performance',
        '- what this suggests about the candidate level today',
        '- what to focus on in the next training session',
        'Avoid repeating the same idea across strengths, weaknesses and recommendations.',
        'Prefer fewer, sharper points over broad generic coverage.',
        'Return JSON with this exact shape:',
        '{',
        '  "overallScore": 0,',
        '  "strengths": ["string"],',
        '  "weaknesses": ["string"],',
        '  "recommendations": ["string"],',
        '  "detailedAnalysis": "string"',
        '}',
      ].join('\n'),
    };
  }

  private buildTurnsSummary(turns: InterviewPromptTurn[]): string {
    if (turns.length === 0) {
      return 'No previous turns. This is the start of the interview.';
    }

    return turns
      .map((turn) => {
        const answer = turn.answer?.trim() || '[no answer yet]';
        return `Turn ${turn.order}\nInterviewer: ${turn.question}\nCandidate: ${answer}`;
      })
      .join('\n\n');
  }

  private buildResumeSummary(resumeContext?: ResumeContext | null): string {
    if (!resumeContext) {
      return 'No resume uploaded.';
    }

    return [
      `Summary: ${resumeContext.summary}`,
      `Structured profile: ${JSON.stringify(resumeContext.structuredData)}`,
    ].join('\n');
  }

  private buildRecentQuestionSummary(turns: InterviewPromptTurn[]): string {
    const recentQuestions = turns
      .slice(-3)
      .map((turn) => turn.question?.trim())
      .filter((question) => typeof question === 'string' && question.length > 0);

    if (recentQuestions.length === 0) {
      return 'No previous interviewer questions yet.';
    }

    return recentQuestions
      .map((question, index) => `Recent Q${index + 1}: ${question}`)
      .join('\n');
  }

  private buildRecentIntentMemory(turns: InterviewPromptTurn[]): string {
    const recentIntents = turns
      .map((turn) => turn.suggestedNextIntent?.trim())
      .filter((intent): intent is string => Boolean(intent))
      .slice(-2);

    if (recentIntents.length === 0) {
      return 'No previous interviewer intents recorded yet.';
    }

    return recentIntents
      .map((intent, index) => {
        const axis = this.mapIntentToAxis(intent);
        return `Recent intent ${index + 1}: ${intent} (axis: ${axis})`;
      })
      .join('\n');
  }

  private buildConversationState(turns: InterviewPromptTurn[]): string {
    const recentIntents = turns
      .map((turn) => turn.suggestedNextIntent?.trim())
      .filter((intent): intent is string => Boolean(intent));
    const coveredAxes = [...new Set(recentIntents.map((intent) => this.mapIntentToAxis(intent)))]
      .filter((axis) => axis !== 'unknown')
      .slice(-6);
    const currentAxis = coveredAxes[coveredAxes.length - 1] || 'unknown';
    const currentCase = this.inferCurrentCase(turns);
    const repeatedAxisRecently = this.hasRepeatedRecentAxis(recentIntents);

    return [
      `Current case: ${currentCase}`,
      `Current axis: ${currentAxis}`,
      `Covered axes: ${coveredAxes.join(', ') || 'none yet'}`,
      `Repeated axis recently: ${repeatedAxisRecently ? 'true' : 'false'}`,
    ].join('\n');
  }

  private buildRepeatedAxisInstruction(turns: InterviewPromptTurn[]): string {
    const recentIntents = turns
      .map((turn) => turn.suggestedNextIntent?.trim())
      .filter((intent): intent is string => Boolean(intent))
      .slice(-2);

    if (recentIntents.length < 2) {
      return 'Use the recent history normally and only switch if the topic already feels exhausted.';
    }

    const recentAxes = recentIntents.map((intent) => this.mapIntentToAxis(intent));
    const [firstAxis, secondAxis] = recentAxes;

    if (firstAxis !== 'unknown' && firstAxis === secondAxis) {
      return `The last two interviewer moves stayed on the same axis (${firstAxis}). Stay on the same case if it is still useful, but do not ask another follow-up on that same axis. Switch to a different relevant angle now.`;
    }

    return 'The last two interviewer moves were already varied enough. Continue naturally without forcing a topic switch.';
  }

  private inferCurrentCase(turns: InterviewPromptTurn[]): string {
    const latestAnsweredTurn = [...turns]
      .reverse()
      .find((turn) => typeof turn.answer === 'string' && turn.answer.trim().length > 20);

    if (!latestAnsweredTurn?.answer) {
      return 'same example from the current conversation';
    }

    const normalized = latestAnsweredTurn.answer
      .replace(/\s+/g, ' ')
      .trim();
    const firstSentence = normalized.split(/[.!?]/)[0]?.trim() || normalized;
    const compact = firstSentence.length > 140
      ? `${firstSentence.slice(0, 140).trim()}...`
      : firstSentence;

    return compact || 'same example from the current conversation';
  }

  private hasRepeatedRecentAxis(recentIntents: string[]): boolean {
    if (recentIntents.length < 2) {
      return false;
    }

    const recentAxes = recentIntents
      .slice(-2)
      .map((intent) => this.mapIntentToAxis(intent));

    return recentAxes[0] !== 'unknown' && recentAxes[0] === recentAxes[1];
  }

  private mapIntentToAxis(intent: string): string {
    switch (intent) {
      case 'ask_context':
      case 'ask_example':
        return 'context';
      case 'ask_result':
        return 'result';
      case 'ask_metric':
        return 'validation';
      case 'probe_tradeoff':
      case 'probe_operational_cost':
        return 'tradeoff';
      case 'probe_alternative':
        return 'alternative';
      case 'probe_scale_limit':
      case 'increase_difficulty':
        return 'scale';
      case 'probe_failure_mode':
        return 'failure_mode';
      case 'probe_decision_criteria':
        return 'decision';
      case 'probe_debugging_process':
        return 'debugging';
      case 'probe_ownership':
        return 'ownership';
      case 'probe_conflict':
        return 'conflict';
      case 'probe_prioritization':
        return 'prioritization';
      case 'probe_feedback_response':
        return 'feedback';
      case 'probe_work_style':
        return 'work_style';
      case 'probe_alignment':
        return 'alignment';
      case 'probe_disagreement':
        return 'disagreement';
      default:
        return 'unknown';
    }
  }
}
