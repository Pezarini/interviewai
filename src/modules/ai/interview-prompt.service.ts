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

    return {
      systemPrompt: `${base}\n\n${specific}`,
      userPrompt: [
        `Interview type: ${input.interviewType}`,
        `Interview language: ${input.profile.interviewLanguage}`,
        `Candidate professional area: ${input.profile.professionalArea}`,
        `Candidate current role: ${input.profile.currentPosition}`,
        `Candidate seniority: ${input.profile.seniority}`,
        `Candidate objective: ${input.profile.objective}`,
        '',
        'Resume context:',
        this.buildResumeSummary(input.resumeContext),
        '',
        'Full interview transcript:',
        this.buildTurnsSummary(input.turns),
        '',
        'Generate the final interview feedback in valid JSON only.',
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
}
