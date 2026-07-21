import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Prisma, UserProfile } from '@prisma/client';
import {
  FeedbackScoreEvidence,
  FeedbackScoreStatus,
  InterviewFeedbackReport,
  GeneratedTurnEvaluation,
  InterviewPromptTurn,
  SessionInterviewType,
} from '../ai/ai.types';
import { AiService } from '../ai/ai.service';
import { trackEvent } from '../../common/analytics/track';
import { PrismaService } from '../../prisma/prisma.service';
import { ResumeService } from '../resume/resume.service';
import { InterviewPlannerService } from './plan/interview-planner.service';
import { InterviewPlan } from './plan/interview-plan.types';
import {
  advancePlanAfterAnswer,
  buildDirective,
  getCurrentTopic,
  registerQuestionAsked,
} from './plan/topic-progression';

type SessionStatus = 'IN_PROGRESS' | 'COMPLETED';
type SessionMode = 'TEXT';

const MAX_TURNS_PER_SESSION = 20;

interface InterviewTurnRecord {
  id: string;
  sessionId: string;
  order: number;
  topicSlug: string | null;
  question: string;
  answer: string | null;
  transcript: string | null;
  evaluationSummary: string | null;
  improvementTip: string | null;
  mainGap: string | null;
  suggestedNextIntent: string | null;
  decisionRationale: string | null;
  scoreClarity: number | null;
  scoreDepth: number | null;
  scoreRelevance: number | null;
  scoreStructure: number | null;
  createdAt: Date;
  answeredAt: Date | null;
}

interface InterviewProgress {
  answeredTurns: number;
  totalTurns: number;
  remainingTurns: number;
}

interface InterviewSessionRecord {
  id: string;
  userId: string;
  status: SessionStatus;
  mode: SessionMode;
  interviewType: SessionInterviewType;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lastActivityAt: Date;
  plan: InterviewPlan | null;
  turns: InterviewTurnRecord[];
  feedback: InterviewFeedbackReport | null;
  progress: InterviewProgress;
  currentQuestion: string | null;
  currentTurnOrder: number | null;
}

@Injectable()
export class InterviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
    private readonly resumeService: ResumeService,
    private readonly planner: InterviewPlannerService,
  ) {}

  async createSession(
    userId: string,
    mode: SessionMode = 'TEXT',
    interviewType: SessionInterviewType = 'BEHAVIORAL',
  ) {
    const profile = await this.ensureProfile(userId);

    if (!profile.role) {
      throw new BadRequestException(
        'Complete onboarding with a technical role before starting an interview',
      );
    }

    const existingSession = await this.findActiveSession(userId, interviewType);
    if (existingSession) {
      return {
        session: existingSession,
        resumed: true,
        currentQuestion: existingSession.currentQuestion,
        currentTurnOrder: existingSession.currentTurnOrder,
        progress: existingSession.progress,
      };
    }

    const sessionId = randomUUID();
    const plan = this.planner.buildPlan(
      profile.role,
      profile.seniority,
      sessionId,
    );

    await this.prisma.$executeRaw(Prisma.sql`
      INSERT INTO "interview_sessions" (
        "id", "user_id", "status", "mode", "interview_type", "plan",
        "started_at", "created_at", "updated_at", "last_activity_at"
      )
      VALUES (
        ${sessionId},
        ${userId},
        'IN_PROGRESS',
        ${mode}::"InterviewMode",
        ${interviewType},
        ${JSON.stringify(plan)}::jsonb,
        NOW(),
        NOW(),
        NOW(),
        NOW()
      )
    `);

    // Só sessões novas contam como início — retomada sai pelo early return acima.
    trackEvent('interview.started', userId, {
      sessionId,
      interviewType,
      role: profile.role,
      seniority: profile.seniority,
    });

    const session = await this.getSession(userId, sessionId);
    return {
      session,
      resumed: false,
      currentQuestion: session.currentQuestion,
      currentTurnOrder: session.currentTurnOrder,
      progress: session.progress,
    };
  }

  async listSessions(userId: string) {
    const sessionRows = await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
      SELECT *
      FROM "interview_sessions"
      WHERE "user_id" = ${userId}
      ORDER BY "last_activity_at" DESC, "created_at" DESC
      LIMIT 5
    `);

    return Promise.all(sessionRows.map((session) => this.mapSession(session)));
  }

  async getSession(userId: string, sessionId: string) {
    const rows = await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
      SELECT *
      FROM "interview_sessions"
      WHERE "id" = ${sessionId} AND "user_id" = ${userId}
      LIMIT 1
    `);

    if (!rows[0]) {
      throw new NotFoundException('Interview session not found');
    }

    return this.mapSession(rows[0]);
  }

  async startSession(userId: string, sessionId: string) {
    const profile = await this.ensureProfile(userId);
    const session = await this.getSession(userId, sessionId);

    if (session.status === 'COMPLETED') {
      return {
        session,
        currentQuestion: null,
        currentTurnOrder: null,
        progress: session.progress,
        isComplete: true,
      };
    }

    const unansweredTurn = session.turns.find((turn) => !turn.answer);
    if (unansweredTurn) {
      await this.touchSession(session.id);
      const refreshedSession = await this.getSession(userId, session.id);
      return {
        session: refreshedSession,
        currentQuestion: unansweredTurn.question,
        currentTurnOrder: unansweredTurn.order,
        progress: refreshedSession.progress,
        isComplete: false,
      };
    }

    if (session.turns.length === 0) {
      const plan = this.requirePlan(session);
      const directive = buildDirective(plan, {
        previousQuestion: null,
        previousAnswer: null,
        coveredSummaries: [],
        interviewType: session.interviewType,
      });

      const generatedTurn = await this.aiService.runInterviewTurn(
        profile,
        session.interviewType,
        directive,
      );

      await this.createTurn(
        session.id,
        1,
        generatedTurn.interviewerMessage,
        directive.topicSlug,
      );
      await this.persistPlan(session.id, registerQuestionAsked(plan));

      const updatedSession = await this.getSession(userId, session.id);
      return {
        session: updatedSession,
        currentQuestion: generatedTurn.interviewerMessage,
        currentTurnOrder: updatedSession.currentTurnOrder,
        progress: updatedSession.progress,
        isComplete: false,
      };
    }

    await this.touchSession(session.id);
    const refreshedSession = await this.getSession(userId, session.id);
    return {
      session: refreshedSession,
      currentQuestion: refreshedSession.currentQuestion,
      currentTurnOrder: refreshedSession.currentTurnOrder,
      progress: refreshedSession.progress,
      isComplete: false,
    };
  }

  async submitAnswer(userId: string, sessionId: string, answer: string) {
    const profile = await this.ensureProfile(userId);
    const session = await this.getSession(userId, sessionId);

    if (session.status === 'COMPLETED') {
      throw new BadRequestException('Interview session is already completed');
    }

    const currentTurn = [...session.turns].sort((a, b) => b.order - a.order)[0];
    if (!currentTurn) {
      throw new BadRequestException('Interview has not started yet');
    }

    if (currentTurn.answer) {
      throw new BadRequestException('Current turn has already been answered');
    }

    const plan = this.requirePlan(session);

    const advancedPlan = advancePlanAfterAnswer(plan);
    const coveredSummaries = this.computeCoveredSummaries(
      session.turns,
      advancedPlan,
    );
    const directive = buildDirective(advancedPlan, {
      previousQuestion: currentTurn.question,
      previousAnswer: answer,
      coveredSummaries,
      interviewType: session.interviewType,
    });

    const generatedTurn = await this.aiService.runInterviewTurn(
      profile,
      session.interviewType,
      directive,
    );

    await this.updateAnsweredTurn(currentTurn.id, answer, generatedTurn.evaluation);

    const refreshedSession = await this.getSession(userId, sessionId);
    const lastTurnEvaluation = refreshedSession.turns.find(
      (turn) => turn.id === currentTurn.id,
    );

    const reachedMaxTurns =
      refreshedSession.turns.length >= MAX_TURNS_PER_SESSION;

    if (advancedPlan.status === 'COMPLETED' || reachedMaxTurns) {
      // Defensive cap: if the plan didn't naturally finish, force-complete so
      // a buggy progression cannot grow the session indefinitely.
      if (reachedMaxTurns) {
        advancedPlan.status = 'COMPLETED';
      }
      await this.persistPlan(sessionId, advancedPlan);
      const resumeContext = await this.resumeService.getResumeContext(userId);
      const completed = await this.completeSession(
        sessionId,
        userId,
        profile,
        resumeContext,
      );
      return {
        ...completed,
        lastTurnEvaluation,
        reachedMaxTurns,
      };
    }

    const nextTopic = getCurrentTopic(advancedPlan);
    await this.createTurn(
      sessionId,
      refreshedSession.turns.length + 1,
      generatedTurn.interviewerMessage,
      nextTopic?.slug ?? null,
    );
    await this.persistPlan(sessionId, registerQuestionAsked(advancedPlan));

    const updatedSession = await this.getSession(userId, sessionId);
    return {
      session: updatedSession,
      currentQuestion: generatedTurn.interviewerMessage,
      currentTurnOrder: updatedSession.currentTurnOrder,
      progress: updatedSession.progress,
      lastTurnEvaluation,
      isComplete: false,
    };
  }

  async finishSession(userId: string, sessionId: string) {
    const profile = await this.ensureProfile(userId);
    const resumeContext = await this.resumeService.getResumeContext(userId);
    await this.getSession(userId, sessionId);
    return this.completeSession(sessionId, userId, profile, resumeContext);
  }

  async getActiveSession(userId: string) {
    return this.findActiveSession(userId);
  }

  private async completeSession(
    sessionId: string,
    userId: string,
    profile: UserProfile,
    resumeContext: Awaited<ReturnType<ResumeService['getResumeContext']>>,
  ) {
    const session = await this.getSession(userId, sessionId);

    if (!session.feedback) {
      const themes = (session.plan?.topics ?? []).map((topic) => ({
        slug: topic.slug,
        label: topic.label,
      }));
      const generatedFeedback = await this.aiService.generateFeedback(
        profile,
        session.interviewType,
        this.toPromptTurns(session.turns),
        themes,
        resumeContext,
        session.progress.totalTurns,
      );

      await this.upsertFeedback(sessionId, generatedFeedback);

      // Dentro do guard de feedback: finishSession repetido não duplica o evento.
      trackEvent('interview.finished', userId, {
        sessionId,
        interviewType: session.interviewType,
        answeredTurns: session.progress.answeredTurns,
        overallScore: generatedFeedback.overallScore,
        scoreStatus: generatedFeedback.scoreStatus,
      });
    }

    await this.prisma.$executeRaw(Prisma.sql`
      UPDATE "interview_sessions"
      SET "status" = 'COMPLETED',
          "completed_at" = COALESCE("completed_at", NOW()),
          "updated_at" = NOW(),
          "last_activity_at" = NOW()
      WHERE "id" = ${sessionId}
    `);

    const completedSession = await this.getSession(userId, sessionId);
    return {
      session: completedSession,
      feedback: completedSession.feedback,
      currentQuestion: null,
      currentTurnOrder: null,
      progress: completedSession.progress,
      isComplete: true,
    };
  }

  private async createTurn(
    sessionId: string,
    order: number,
    question: string,
    topicSlug: string | null,
  ) {
    const turnId = randomUUID();

    await this.prisma.$executeRaw(Prisma.sql`
      INSERT INTO "interview_turns"
        ("id", "session_id", "order", "topic_slug", "question", "created_at")
      VALUES
        (${turnId}, ${sessionId}, ${order}, ${topicSlug}, ${question}, NOW())
    `);

    await this.touchSession(sessionId);
  }

  private async persistPlan(sessionId: string, plan: InterviewPlan) {
    await this.prisma.$executeRaw(Prisma.sql`
      UPDATE "interview_sessions"
      SET "plan" = ${JSON.stringify(plan)}::jsonb,
          "updated_at" = NOW(),
          "last_activity_at" = NOW()
      WHERE "id" = ${sessionId}
    `);
  }

  private async updateAnsweredTurn(
    turnId: string,
    answer: string,
    evaluation: GeneratedTurnEvaluation,
  ) {
    await this.prisma.$executeRaw(Prisma.sql`
      UPDATE "interview_turns"
      SET "answer" = ${answer},
          "transcript" = ${answer},
          "evaluation_summary" = ${evaluation.summary},
          "improvement_tip" = ${evaluation.improvementTip},
          "main_gap" = ${evaluation.mainGap},
          "suggested_next_intent" = ${evaluation.suggestedNextIntent},
          "decision_rationale" = ${evaluation.decisionRationale},
          "score_clarity" = ${evaluation.clarityScore},
          "score_depth" = ${evaluation.depthScore},
          "score_relevance" = ${evaluation.relevanceScore},
          "score_structure" = ${evaluation.structureScore},
          "answered_at" = NOW()
      WHERE "id" = ${turnId}
    `);

    const sessionRows = await this.prisma.$queryRaw<Array<{ session_id: string }>>(Prisma.sql`
      SELECT "session_id"
      FROM "interview_turns"
      WHERE "id" = ${turnId}
      LIMIT 1
    `);

    if (sessionRows[0]) {
      await this.touchSession(sessionRows[0].session_id);
    }
  }

  private async upsertFeedback(
    sessionId: string,
    feedback: InterviewFeedbackReport,
  ) {
    const feedbackId = randomUUID();

    await this.prisma.$executeRaw(Prisma.sql`
      INSERT INTO "interview_feedbacks"
        ("id", "session_id", "overall_score", "score_status", "report", "created_at")
      VALUES
        (
          ${feedbackId},
          ${sessionId},
          ${feedback.overallScore},
          ${feedback.scoreStatus},
          ${JSON.stringify(feedback)}::jsonb,
          NOW()
        )
      ON CONFLICT ("session_id") DO UPDATE SET
        "overall_score" = EXCLUDED."overall_score",
        "score_status" = EXCLUDED."score_status",
        "report" = EXCLUDED."report"
    `);
  }

  private async ensureProfile(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new BadRequestException('Complete onboarding before starting an interview');
    }

    return profile;
  }

  private requirePlan(session: InterviewSessionRecord): InterviewPlan {
    if (!session.plan) {
      throw new BadRequestException(
        'Interview session has no plan. Create a new session.',
      );
    }

    return session.plan;
  }

  /**
   * One short summary per already-covered topic — the windowed context the LLM
   * receives instead of the full transcript.
   */
  private computeCoveredSummaries(
    turns: InterviewTurnRecord[],
    plan: InterviewPlan,
  ): Array<{ topicLabel: string; summary: string }> {
    return plan.topics
      .filter((topic) => topic.covered)
      .map((topic) => {
        const topicTurns = turns.filter(
          (turn) =>
            turn.topicSlug === topic.slug &&
            !!turn.evaluationSummary &&
            turn.evaluationSummary.trim().length > 0,
        );
        const lastTurn = topicTurns[topicTurns.length - 1];
        return {
          topicLabel: topic.label,
          summary: lastTurn?.evaluationSummary?.trim() || '',
        };
      });
  }

  private async findActiveSession(
    userId: string,
    interviewType?: SessionInterviewType,
  ) {
    const rows = interviewType
      ? await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
          SELECT *
          FROM "interview_sessions"
          WHERE "user_id" = ${userId}
            AND "status" = 'IN_PROGRESS'
            AND "interview_type" = ${interviewType}
          ORDER BY "last_activity_at" DESC
          LIMIT 1
        `)
      : await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
          SELECT *
          FROM "interview_sessions"
          WHERE "user_id" = ${userId}
            AND "status" = 'IN_PROGRESS'
          ORDER BY "last_activity_at" DESC
          LIMIT 1
        `);

    if (!rows[0]) {
      return null;
    }

    return this.mapSession(rows[0]);
  }

  private async touchSession(sessionId: string) {
    await this.prisma.$executeRaw(Prisma.sql`
      UPDATE "interview_sessions"
      SET "updated_at" = NOW(),
          "last_activity_at" = NOW()
      WHERE "id" = ${sessionId}
    `);
  }

  private async mapSession(row: any): Promise<InterviewSessionRecord> {
    const turnsRows = await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
      SELECT *
      FROM "interview_turns"
      WHERE "session_id" = ${row.id}
      ORDER BY "order" ASC
    `);

    const feedbackRows = await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
      SELECT *
      FROM "interview_feedbacks"
      WHERE "session_id" = ${row.id}
      LIMIT 1
    `);

    const turns: InterviewTurnRecord[] = turnsRows.map((turn) => ({
      id: turn.id,
      sessionId: turn.session_id,
      order: Number(turn.order),
      topicSlug: turn.topic_slug ?? null,
      question: turn.question,
      answer: turn.answer,
      transcript: turn.transcript,
      evaluationSummary: turn.evaluation_summary,
      improvementTip: turn.improvement_tip,
      mainGap: turn.main_gap,
      suggestedNextIntent: turn.suggested_next_intent,
      decisionRationale: turn.decision_rationale,
      scoreClarity: turn.score_clarity === null ? null : Number(turn.score_clarity),
      scoreDepth: turn.score_depth === null ? null : Number(turn.score_depth),
      scoreRelevance:
        turn.score_relevance === null ? null : Number(turn.score_relevance),
      scoreStructure:
        turn.score_structure === null ? null : Number(turn.score_structure),
      createdAt: turn.created_at,
      answeredAt: turn.answered_at,
    }));

    const answeredTurns = turns.filter(
      (turn) => turn.answer && turn.answer.trim().length > 0,
    );
    const openTurn = turns.find((turn) => !turn.answer) || null;

    const plan = (row.plan as InterviewPlan | null) ?? null;
    const totalTurns = plan
      ? plan.topics.reduce((sum, topic) => sum + topic.maxQuestions, 0)
      : turns.length;

    return {
      id: row.id,
      userId: row.user_id,
      status: row.status,
      mode: row.mode,
      interviewType: this.normalizeInterviewType(row.interview_type),
      startedAt: row.started_at,
      completedAt: row.completed_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastActivityAt: row.last_activity_at || row.updated_at,
      plan,
      turns,
      feedback: this.mapFeedbackReport(feedbackRows[0]),
      progress: {
        answeredTurns: answeredTurns.length,
        totalTurns,
        remainingTurns: Math.max(totalTurns - answeredTurns.length, 0),
      },
      currentQuestion: openTurn?.question || null,
      currentTurnOrder: openTurn?.order || null,
    };
  }

  private toPromptTurns(
    turns: Array<{
      order: number;
      question: string;
      answer: string | null;
      topicSlug?: string | null;
      suggestedNextIntent?: string | null;
      mainGap?: string | null;
      scoreClarity?: number | null;
      scoreDepth?: number | null;
      scoreRelevance?: number | null;
      scoreStructure?: number | null;
    }>,
  ): InterviewPromptTurn[] {
    return turns.map((turn) => ({
      order: turn.order,
      question: turn.question,
      answer: turn.answer,
      topicSlug: turn.topicSlug ?? null,
      suggestedNextIntent: turn.suggestedNextIntent ?? null,
      mainGap: turn.mainGap ?? null,
      clarityScore: turn.scoreClarity ?? null,
      depthScore: turn.scoreDepth ?? null,
      relevanceScore: turn.scoreRelevance ?? null,
      structureScore: turn.scoreStructure ?? null,
    }));
  }

  /**
   * The `report` column holds the full structured feedback. Legacy rows that
   * predate the report (or were created before feedback finished) carry an
   * empty object — treated as "no feedback yet".
   */
  private mapFeedbackReport(row: any): InterviewFeedbackReport | null {
    const report = row?.report;
    if (!report || typeof report !== 'object' || Array.isArray(report)) {
      return null;
    }

    const scoreStatus = this.normalizeScoreStatus(
      row.score_status ?? report.scoreStatus,
    );
    const reportScore =
      typeof report.overallScore === 'number'
        ? report.overallScore
        : row.overall_score === null || row.overall_score === undefined
          ? null
          : Number(row.overall_score);
    const overallScore =
      scoreStatus === 'INSUFFICIENT_EVIDENCE' ? null : reportScore;

    if (
      overallScore === null &&
      scoreStatus !== 'INSUFFICIENT_EVIDENCE'
    ) {
      return null;
    }

    if (overallScore !== null && !Number.isFinite(overallScore)) {
      return null;
    }

    return {
      ...(report as InterviewFeedbackReport),
      overallScore,
      scoreStatus,
      scoreEvidence: this.normalizeScoreEvidence(report.scoreEvidence),
      scoreBand:
        typeof report.scoreBand === 'string' && report.scoreBand.trim().length > 0
          ? report.scoreBand
          : scoreStatus === 'INSUFFICIENT_EVIDENCE'
            ? 'Score indisponível'
            : '',
    };
  }

  private normalizeScoreStatus(value: unknown): FeedbackScoreStatus {
    return value === 'INSUFFICIENT_EVIDENCE'
      ? 'INSUFFICIENT_EVIDENCE'
      : 'AVAILABLE';
  }

  private normalizeScoreEvidence(value: unknown): FeedbackScoreEvidence {
    const evidence =
      value && typeof value === 'object' && !Array.isArray(value)
        ? (value as Partial<FeedbackScoreEvidence>)
        : {};

    return {
      answeredTurns: this.toNonNegativeNumber(evidence.answeredTurns),
      usefulAnswers: this.toNonNegativeNumber(evidence.usefulAnswers),
      scoredTurns: this.toNonNegativeNumber(evidence.scoredTurns),
      expectedTurns: this.toNonNegativeNumber(evidence.expectedTurns),
      completionRatio: this.toRatio(evidence.completionRatio),
    };
  }

  private toNonNegativeNumber(value: unknown): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return 0;
    }

    return Math.max(Math.round(value), 0);
  }

  private toRatio(value: unknown): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return 0;
    }

    return Math.min(Math.max(value, 0), 1);
  }

  private normalizeInterviewType(value: string | null | undefined): SessionInterviewType {
    if (value === 'TECHNICAL' || value === 'CULTURAL') {
      return value;
    }

    return 'BEHAVIORAL';
  }
}
