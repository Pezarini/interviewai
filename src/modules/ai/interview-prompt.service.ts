import { Injectable } from '@nestjs/common';
import { UserProfile } from '@prisma/client';
import {
  InterviewDirective,
  InterviewPromptTurn,
  ResumeContext,
  SessionInterviewType,
} from './ai.types';
import { FollowUpStrategy } from '../interviews/plan/interview-plan.types';
import { PromptLoaderService } from './prompt-loader.service';
import { isLowSignalAnswer } from './answer-signal';

interface BuildTurnPromptInput {
  profile: UserProfile;
  interviewType: SessionInterviewType;
  directive: InterviewDirective;
}

interface BuildFeedbackPromptInput {
  profile: UserProfile;
  interviewType: SessionInterviewType;
  turns: InterviewPromptTurn[];
  themes: string[];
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

    const language = input.profile.interviewLanguage;
    const themeList =
      input.themes.length > 0
        ? input.themes.map((theme) => `  - ${theme}`).join('\n')
        : '  - (no themes recorded)';

    return {
      systemPrompt: `${base}\n\n${specific}\n\n${rubric}`,
      userPrompt: [
        `Interview type: ${input.interviewType}`,
        `Interview language: ${language}`,
        `Candidate professional area: ${input.profile.professionalArea}`,
        `Candidate current role: ${input.profile.currentPosition}`,
        `Target seniority: ${input.profile.seniority}`,
        `Candidate objective: ${input.profile.objective}`,
        '',
        'Resume context:',
        this.buildResumeSummary(input.resumeContext),
        '',
        'Themes covered in this interview (verdict every one of them, by exact label):',
        themeList,
        '',
        'Full interview transcript (with the per-turn scores already assigned):',
        this.buildTurnsSummary(input.turns),
        '',
        'YOUR TASK: write the QUALITATIVE part of the post-interview feedback.',
        'You do NOT assign any numeric score — scores are computed by the system. Stay consistent with the per-turn scores shown above.',
        '',
        'Hard rules — feedback that breaks these is useless:',
        '- Be specific. Every claim must point to something the candidate actually said.',
        '- BANNED phrases (and anything equally vague): "faltou clareza", "boa resposta", "pode melhorar", "demonstrou conhecimento", "precisa se aprofundar" — unless you immediately say exactly in what and quote the moment.',
        '- Each strength MUST include `evidence`: a snippet copied VERBATIM from the candidate. A strength with no verbatim evidence is invalid.',
        '- Each growth area MUST separate `whatHappened` (the concrete fact in the answer), `soWhat` (why it limits the perceived level) and `fix` (one concrete thing to practice next time), and MUST include `quote`: the verbatim snippet from the candidate it is based on.',
        '- GROUNDING — `evidence` and `quote` MUST be copied word-for-word from a line that starts with "Candidate:" in the transcript. Do not paraphrase, summarize, translate or fix typos. Copy the exact words, max ~25 words, contiguous.',
        '- NEVER quote from the interviewer questions, the scenario or the directive — only the candidate\'s own words count as evidence.',
        '- If you cannot support an item with a verbatim snippet from the candidate, OMIT the item. One grounded item is worth more than three invented ones.',
        '- `senioritySignal`: compare the level the candidate PROJECTED (`perceived`) against the TARGET (`target`), and justify it in `readout` with evidence, using the system rubric for calibration. Do not inflate.',
        '- `themeVerdicts`: exactly one item per theme listed above, `theme` matching the label verbatim, `verdict` a single sharp sentence.',
        '- `nextSteps`: 2-3 items, ordered by impact, each phrased as a concrete practice action.',
        '- `headline`: ONE honest sentence that captures the interview — the verdict the candidate reads first.',
        '- `closingNote`: 1-2 sentences, tone of a senior interviewer who is on the candidate\'s side — exigent but encouraging. Never robotic.',
        '- Do not repeat the same idea across sections. Prefer 2-4 sharp items over broad generic coverage.',
        `- Write every string in ${language}.`,
        '',
        'Return valid JSON only, with this exact shape:',
        '{',
        '  "headline": "string",',
        '  "senioritySignal": { "perceived": "string", "target": "string", "readout": "string" },',
        '  "strengths": [ { "title": "string", "evidence": "string" } ],',
        '  "growthAreas": [ { "title": "string", "whatHappened": "string", "soWhat": "string", "fix": "string", "priority": "high|medium|low", "quote": "verbatim words copied from the candidate" } ],',
        '  "themeVerdicts": [ { "theme": "string", "verdict": "string" } ],',
        '  "nextSteps": [ { "action": "string", "why": "string" } ],',
        '  "closingNote": "string"',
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
    if (directive.selectedAngle) {
      lines.push(
        `- Explore this topic specifically through this angle: "${directive.selectedAngle.text}". Frame your question and follow-ups around this perspective — do not drift to other facets of the topic.`,
      );
    }
    if (directive.selectedScenario) {
      lines.push(
        `- Anchor the question in this real situation: "${directive.selectedScenario.text}". The question must feel like it's happening to a real engineer — do NOT invent a different scenario.`,
      );
    }
    if (directive.targetSeniorityLevel) {
      lines.push(
        `- Pitch the question at ${directive.targetSeniorityLevel} level. ${directive.interviewerRegister.expectation}`,
      );
    }
    lines.push(`- Interviewer voice: ${directive.interviewerRegister.tone}`);
    lines.push(
      `- This is question ${directive.questionNumber} of at most ${directive.maxQuestions} in this topic.`,
    );

    if (directive.isClosing) {
      lines.push(
        '- The interview ends now. Do NOT ask a new question. Briefly acknowledge the previous answer and give one short closing sentence.',
      );
    } else if (directive.isOpeningInterview) {
      lines.push(
        '- This is the very first message of the whole interview. Start with ONE short, warm, human greeting (1 sentence) that sets up you will explore practical day-to-day scenarios to see how the candidate thinks. Casual and natural — NOT corporate/HR, NOT a coach or cheerleader, no clichés. Vary the wording each time. Then ask ONE focused question combining the angle and the scenario above. Keep the whole message to at most 3 short lines. Do not probe — let the candidate respond.',
      );
    } else if (directive.isOpeningTopic) {
      lines.push(
        `- This is the OPENING of "${directive.topicLabel}". Make a short, natural transition, then ask ONE focused question combining the angle and the scenario above. Do not probe yet — let the candidate respond. The single follow-up will come after.`,
      );
    } else if (directive.followUpStrategy) {
      lines.push(
        `- This is the SINGLE follow-up of "${directive.topicLabel}" — ${describeFollowUpStrategy(directive.followUpStrategy)}. Stay within the angle. Ask ONE complementary question only.`,
      );
    }

    if (!directive.isClosing && directive.isLastQuestionOfTopic) {
      if (directive.nextTopicLabel) {
        lines.push(
          `- After the candidate answers this question, the backend will switch to "${directive.nextTopicLabel}". Do NOT chain another follow-up on "${directive.topicLabel}".`,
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
        'Produce the opening interviewer message: a brief warm greeting followed by the first question about the current topic, in at most 3 short lines.',
      );
    } else {
      lines.push(
        'Evaluate the previous answer, then ask ONE question about the current topic. If the previous answer was weak or vague, make this question an easier re-entry into the topic.',
      );
      if (
        directive.previousAnswer !== null &&
        isLowSignalAnswer(directive.previousAnswer)
      ) {
        lines.push(
          "- NOTE: the candidate's latest answer is minimal / a non-answer. Do NOT attribute any tool, concept or decision to them and do NOT claim they mentioned anything. Acknowledge briefly, then simplify or rephrase the question as an easy re-entry into the topic.",
        );
      }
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
    if (directive.isOpeningInterview) {
      lines.push(
        'This is the very first message of the interview — there is no previous answer yet. Set all turn_evaluation scores to 0 and use an empty summary.',
      );
    } else {
      lines.push(
        'Scores are 0-10 and MUST assess the PREVIOUS answer shown above. Always score it honestly, even when you are also opening a new topic or closing the interview — there is always a previous answer to evaluate here.',
      );
    }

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
        const scores = this.buildTurnScoreLine(turn);
        return [
          `Turn ${turn.order}`,
          `Interviewer: ${turn.question}`,
          `Candidate: ${answer}`,
          scores,
        ]
          .filter(Boolean)
          .join('\n');
      })
      .join('\n\n');
  }

  private buildTurnScoreLine(turn: InterviewPromptTurn): string {
    const parts: string[] = [];
    if (typeof turn.clarityScore === 'number') {
      parts.push(`clarity ${turn.clarityScore}`);
    }
    if (typeof turn.depthScore === 'number') {
      parts.push(`depth ${turn.depthScore}`);
    }
    if (typeof turn.relevanceScore === 'number') {
      parts.push(`relevance ${turn.relevanceScore}`);
    }
    if (typeof turn.structureScore === 'number') {
      parts.push(`structure ${turn.structureScore}`);
    }
    return parts.length > 0 ? `Scores (0-10): ${parts.join(', ')}` : '';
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

function describeFollowUpStrategy(strategy: FollowUpStrategy): string {
  switch (strategy) {
    case 'probe_trade_off':
      return 'force the candidate to name a trade-off they accepted and the alternative they rejected';
    case 'probe_real_example':
      return 'ask for a real past situation tied to this angle, with what they personally did and what changed';
    case 'probe_failure_mode':
      return 'ask what fails first — what breaks under load, concurrency, partial failure, or unexpected input';
    case 'probe_edge_case':
      return "ask about an edge case the naive solution misses — and how they'd detect it";
    case 'probe_debugging':
      return "ask how they would debug or investigate this in production — what they'd check first and what signals matter";
    case 'probe_decision_criteria':
      return "ask what criteria they'd use to choose between two reasonable approaches in this angle";
  }
}
