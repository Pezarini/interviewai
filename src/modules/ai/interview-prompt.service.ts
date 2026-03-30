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
        'Interview progression guidance:',
        'Look at the recent conversation and infer which axis is currently being explored.',
        'If the last one or two follow-ups are still probing the same missing detail or the same technical angle, treat that axis as exhausted and move to another relevant angle.',
        'Do not keep asking for metrics, validation, impact, or more detail repeatedly with slightly different wording.',
        'Choose the next question as a realistic professional interviewer would: deepen once or twice, then move the interview forward.',
        'Use the next_intent to reflect that progression naturally. When a topic is exhausted, prefer switch_topic or another genuinely different angle.',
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
}
