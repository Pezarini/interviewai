import { Injectable } from '@nestjs/common';
import { UserProfile } from '@prisma/client';
import {
  InterviewDirective,
  InterviewPromptTurn,
  ResumeContext,
  SessionInterviewType,
} from './ai.types';
import { PromptLoaderService } from './prompt-loader.service';

interface BuildTurnPromptInput {
  profile: UserProfile;
  interviewType: SessionInterviewType;
  directive: InterviewDirective;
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

  /**
   * Directive-driven turn prompt. The backend already decided the topic, the
   * question number and whether the interview is closing — the LLM only phrases
   * the message and evaluates the previous answer. No transcript is injected;
   * only a small windowed context.
   */
  buildTurnPrompts(input: BuildTurnPromptInput): {
    systemPrompt: string;
    userPrompt: string;
  } {
    const { base, specific } = this.promptLoader.loadInterviewInstructions(
      input.interviewType,
    );

    return {
      systemPrompt: `${base}\n\n${specific}`,
      userPrompt: this.buildDirectiveUserPrompt(input.profile, input.directive),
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

  private buildDirectiveUserPrompt(
    profile: UserProfile,
    directive: InterviewDirective,
  ): string {
    const lines: string[] = [];

    lines.push('BACKEND DIRECTIVE (mandatory — never contradict it):');
    lines.push(`- Current topic: ${directive.topicLabel}`);
    lines.push(`- Topic guidance (what a good answer shows): ${directive.topicGuidance}`);
    lines.push(
      `- This is question ${directive.questionNumber} of at most ${directive.maxQuestions} in this topic.`,
    );

    if (directive.isOpeningInterview) {
      lines.push(
        '- This is the very first question. Open the interview briefly and naturally, then ask the question.',
      );
    } else if (directive.isOpeningTopic) {
      lines.push(
        `- This is a new topic. Make a short, natural transition into "${directive.topicLabel}", then ask the question.`,
      );
    }

    if (directive.isClosing) {
      lines.push(
        '- The interview ends now. Do NOT ask a new question. Briefly acknowledge the previous answer and give one short closing sentence.',
      );
    } else if (directive.isLastQuestionOfTopic) {
      if (directive.nextTopicLabel) {
        lines.push(
          `- After the candidate answers this question, the backend will switch to "${directive.nextTopicLabel}". Do NOT ask another question about "${directive.topicLabel}" after this turn.`,
        );
      } else {
        lines.push(
          `- This is the last topic of the interview. Do NOT ask another question about "${directive.topicLabel}" after this turn.`,
        );
      }
    }

    lines.push(
      '- You do NOT decide topic changes or when the interview ends. The backend controls that.',
    );
    lines.push('');
    lines.push('CONTEXT (summarized — you do NOT receive the full transcript):');
    lines.push(`- Interview language: ${profile.interviewLanguage}`);
    lines.push(`- Candidate seniority: ${profile.seniority}`);
    lines.push(`- Candidate current role: ${profile.currentPosition}`);
    lines.push(this.buildCoveredSummary(directive));
    lines.push(this.buildPreviousExchange(directive));
    lines.push('');
    lines.push('YOUR TASK:');

    if (directive.isClosing) {
      lines.push(
        'Evaluate the previous answer and produce a short, natural closing message. Do not ask a question.',
      );
    } else if (directive.isOpeningInterview) {
      lines.push(
        'Produce the opening interviewer message containing the first question about the current topic.',
      );
    } else {
      lines.push(
        'Evaluate the previous answer, then ask ONE question about the current topic. If the previous answer was weak or vague, make this question an easier re-entry into the topic.',
      );
    }

    lines.push(`The interviewer_message must be written in ${profile.interviewLanguage}.`);
    lines.push('Return JSON only with this exact shape:');
    lines.push('{');
    lines.push('  "interviewer_message": "string",');
    lines.push('  "turn_evaluation": {');
    lines.push('    "clarity_score": 0,');
    lines.push('    "depth_score": 0,');
    lines.push('    "relevance_score": 0,');
    lines.push('    "structure_score": 0,');
    lines.push('    "summary": "string",');
    lines.push('    "improvement_tip": "string"');
    lines.push('  }');
    lines.push('}');
    lines.push(
      'Scores are 0-10 and assess the PREVIOUS answer. On the opening question there is no previous answer — use 0 and an empty summary.',
    );

    return lines.join('\n');
  }

  private buildCoveredSummary(directive: InterviewDirective): string {
    if (!directive.coveredSummaries || directive.coveredSummaries.length === 0) {
      return '- Topics already covered: none yet.';
    }

    const items = directive.coveredSummaries
      .map((item) => `  - ${item.topicLabel}: ${item.summary || 'sem resumo'}`)
      .join('\n');

    return `- Topics already covered:\n${items}`;
  }

  private buildPreviousExchange(directive: InterviewDirective): string {
    if (!directive.previousQuestion || directive.previousAnswer === null) {
      return '- Previous answer: none (the interview is starting).';
    }

    return [
      `- Previous question: ${directive.previousQuestion}`,
      `- Previous answer: ${directive.previousAnswer}`,
    ].join('\n');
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
