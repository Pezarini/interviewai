import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserProfile } from '@prisma/client';

interface InterviewTurnInput {
  order: number;
  question: string;
  answer: string | null;
}

export interface GeneratedTurnEvaluation {
  clarityScore: number;
  depthScore: number;
  relevanceScore: number;
  structureScore: number;
  summary: string;
  improvementTip: string;
}

export interface GeneratedFeedback {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  detailedAnalysis: string;
}

@Injectable()
export class AiService {
  private readonly apiKey?: string;
  private readonly model: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('OPENAI_API_KEY');
    this.model = this.configService.get<string>('OPENAI_MODEL') || 'gpt-4o-mini';
  }

  async generateQuestion(profile: UserProfile, turns: InterviewTurnInput[]): Promise<string> {
    const fallback = this.buildFallbackQuestion(profile, turns);

    if (!this.apiKey) {
      return fallback;
    }

    const prompt = [
      'You are a professional interviewer.',
      `Interview language: ${profile.interviewLanguage}`,
      `Candidate area: ${profile.professionalArea}`,
      `Candidate role: ${profile.currentPosition}`,
      `Candidate seniority: ${profile.seniority}`,
      `Interview type: ${profile.interviewType}`,
      `Candidate objective: ${profile.objective}`,
      this.getQuestioningGuide(profile.interviewType),
      'Ask only one concise question.',
      'Avoid repeating previous questions.',
      'Use the candidate previous answers to deepen the conversation.',
      turns.length > 0 ? `Previous turns: ${JSON.stringify(turns)}` : 'This is the first question.',
    ].join('\n');

    const content = await this.requestText(prompt);
    return content || fallback;
  }

  async evaluateTurn(
    profile: UserProfile,
    question: string,
    answer: string,
  ): Promise<GeneratedTurnEvaluation> {
    const fallback = this.buildFallbackTurnEvaluation(answer);

    if (!this.apiKey) {
      return fallback;
    }

    const prompt = [
      'Evaluate the candidate answer to a mock interview question and return strict JSON only.',
      `Interview language: ${profile.interviewLanguage}`,
      `Candidate role: ${profile.currentPosition}`,
      `Candidate seniority: ${profile.seniority}`,
      `Interview type: ${profile.interviewType}`,
      `Question: ${question}`,
      `Answer: ${answer}`,
      'Return this JSON exactly:',
      '{"clarityScore":0,"depthScore":0,"relevanceScore":0,"structureScore":0,"summary":"","improvementTip":""}',
    ].join('\n');

    const content = await this.requestText(prompt);
    if (!content) {
      return fallback;
    }

    try {
      const parsed = JSON.parse(content) as GeneratedTurnEvaluation;
      if (
        typeof parsed.clarityScore === 'number' &&
        typeof parsed.depthScore === 'number' &&
        typeof parsed.relevanceScore === 'number' &&
        typeof parsed.structureScore === 'number' &&
        typeof parsed.summary === 'string' &&
        typeof parsed.improvementTip === 'string'
      ) {
        return this.normalizeTurnEvaluation(parsed);
      }
    } catch {
      return fallback;
    }

    return fallback;
  }

  async generateFeedback(
    profile: UserProfile,
    turns: InterviewTurnInput[],
  ): Promise<GeneratedFeedback> {
    const fallback = this.buildFallbackFeedback(profile, turns);

    if (!this.apiKey) {
      return fallback;
    }

    const prompt = [
      'Analyze this mock interview and return strict JSON only.',
      `Candidate area: ${profile.professionalArea}`,
      `Candidate role: ${profile.currentPosition}`,
      `Candidate seniority: ${profile.seniority}`,
      `Interview type: ${profile.interviewType}`,
      `Candidate objective: ${profile.objective}`,
      `Turns: ${JSON.stringify(turns)}`,
      'Return this JSON schema exactly:',
      '{"overallScore":0,"strengths":[""],"weaknesses":[""],"recommendations":[""],"detailedAnalysis":""}',
    ].join('\n');

    const content = await this.requestText(prompt);
    if (!content) {
      return fallback;
    }

    try {
      const parsed = JSON.parse(content) as GeneratedFeedback;
      if (
        typeof parsed.overallScore === 'number' &&
        Array.isArray(parsed.strengths) &&
        Array.isArray(parsed.weaknesses) &&
        Array.isArray(parsed.recommendations) &&
        typeof parsed.detailedAnalysis === 'string'
      ) {
        return parsed;
      }
    } catch {
      return {
        ...fallback,
        detailedAnalysis: content,
      };
    }

    return fallback;
  }

  private async requestText(prompt: string): Promise<string | null> {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.model,
          temperature: 0.6,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: 'You are a senior interview coach building high quality mock interviews.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content?.trim() || null;
    } catch {
      return null;
    }
  }

  private getQuestioningGuide(interviewType: string): string {
    if (interviewType === 'tecnica') {
      return 'Focus on technical decisions, trade-offs, architecture, debugging and impact.';
    }

    if (interviewType === 'comportamental') {
      return 'Focus on communication, ownership, conflict handling, prioritization and outcomes.';
    }

    return 'Balance technical depth with behavioral examples and decision making.';
  }

  private buildFallbackQuestion(profile: UserProfile, turns: InterviewTurnInput[]): string {
    if (turns.length === 0) {
      return `Para começarmos, me conte sobre sua experiência mais relevante em ${profile.professionalArea} como ${profile.currentPosition}.`;
    }

    const answeredTurns = turns.filter((turn) => turn.answer);
    const lastTurn = answeredTurns[answeredTurns.length - 1];
    const lastAnswer = lastTurn?.answer || 'sua resposta anterior';

    if (profile.interviewType === 'tecnica') {
      return `Você mencionou "${lastAnswer.slice(0, 80)}". Qual trade-off técnico foi mais difícil nessa situação e como você tomou a decisão?`;
    }

    if (profile.interviewType === 'comportamental') {
      return `Pensando no contexto que você descreveu em "${lastAnswer.slice(0, 80)}", como você alinhou expectativas com outras pessoas envolvidas?`;
    }

    return `Aprofundando no que você comentou sobre "${lastAnswer.slice(0, 80)}", qual foi a principal decisão que você tomou e por quê?`;
  }

  private buildFallbackTurnEvaluation(answer: string): GeneratedTurnEvaluation {
    const trimmed = answer.trim();
    const lengthScore = Math.min(Math.max(Math.floor(trimmed.length / 35), 4), 9);

    return {
      clarityScore: lengthScore,
      depthScore: Math.max(lengthScore - 1, 4),
      relevanceScore: Math.min(lengthScore + 1, 9),
      structureScore: Math.max(lengthScore - 1, 4),
      summary:
        trimmed.length > 180
          ? 'Boa resposta inicial, com contexto suficiente para sustentar a entrevista.'
          : 'Resposta objetiva, mas ainda com espaço para aprofundar contexto e impacto.',
      improvementTip:
        'Tente estruturar sua resposta em contexto, ação, resultado e aprendizado para ganhar mais clareza.',
    };
  }

  private normalizeTurnEvaluation(
    evaluation: GeneratedTurnEvaluation,
  ): GeneratedTurnEvaluation {
    return {
      clarityScore: this.clampScore(evaluation.clarityScore),
      depthScore: this.clampScore(evaluation.depthScore),
      relevanceScore: this.clampScore(evaluation.relevanceScore),
      structureScore: this.clampScore(evaluation.structureScore),
      summary: evaluation.summary,
      improvementTip: evaluation.improvementTip,
    };
  }

  private clampScore(score: number): number {
    return Math.min(Math.max(Math.round(score), 0), 10);
  }

  private buildFallbackFeedback(
    profile: UserProfile,
    turns: InterviewTurnInput[],
  ): GeneratedFeedback {
    const answeredTurns = turns.filter((turn) => turn.answer && turn.answer.trim().length > 0);
    const scoreBase = Math.min(60 + answeredTurns.length * 8, 92);

    return {
      overallScore: scoreBase,
      strengths: [
        `Boa aderência ao contexto de ${profile.currentPosition}.`,
        'Manteve consistência nas respostas ao longo da entrevista.',
      ],
      weaknesses: [
        'Pode aprofundar mais exemplos concretos e métricas de impacto.',
        'Algumas respostas podem ganhar mais estrutura e objetividade.',
      ],
      recommendations: [
        'Praticar respostas no formato contexto, ação e resultado.',
        'Trazer exemplos com impacto mensurável e decisões técnicas claras.',
      ],
      detailedAnalysis:
        'A entrevista mostrou repertório suficiente para avançar, mas ainda há espaço para respostas mais específicas, com exemplos concretos e maior clareza na tomada de decisão.',
    };
  }
}
