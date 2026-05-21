import { Injectable } from '@nestjs/common';
import { UserProfile } from '@prisma/client';
import {
  GeneratedFeedback,
  GeneratedInterviewTurn,
  GeneratedResumeProfile,
  GeneratedTurnEvaluation,
  InterviewDirective,
  InterviewPromptTurn,
  ResumeContext,
  SessionInterviewType,
} from './ai.types';

@Injectable()
export class InterviewFallbackService {
  /**
   * Fallback used when the LLM is unavailable. It still obeys the backend
   * directive (topic, opening/closing) — it only loses natural phrasing.
   */
  buildFallbackInterviewTurn(
    profile: UserProfile,
    directive: InterviewDirective,
  ): GeneratedInterviewTurn {
    const evaluation = this.buildMinimalFallbackEvaluation(directive);

    return {
      interviewerMessage: this.buildFallbackMessage(profile, directive),
      source: 'fallback',
      evaluation,
    };
  }

  buildFallbackFeedback(
    profile: UserProfile,
    interviewType: SessionInterviewType,
    turns: InterviewPromptTurn[],
    resumeContext?: ResumeContext | null,
  ): GeneratedFeedback {
    const answeredTurns = turns.filter(
      (turn) => turn.answer && turn.answer.trim().length > 0,
    );
    const scoreBase = Math.min(52 + answeredTurns.length * 6, 78);
    const interviewLabel = this.getInterviewTypeLabel(interviewType).toLowerCase();
    const resumeNote = resumeContext
      ? ' O curriculo foi considerado no contexto, mas a analise final ficou limitada.'
      : '';

    return {
      overallScore: scoreBase,
      strengths: ['Base suficiente para uma leitura inicial da entrevista.'],
      weaknesses: ['Nao foi possivel gerar uma analise completa e especifica desta sessao.'],
      recommendations: ['Refaca a entrevista para receber um feedback mais detalhado e acionavel.'],
      detailedAnalysis: `Esta devolutiva foi gerada em modo de contingencia. A entrevista ${interviewLabel} teve material suficiente para uma leitura inicial, mas a analise rica por IA nao ficou disponivel nesta execucao. Use este resultado apenas como referencia parcial e refaca a sessao para obter diagnostico mais preciso.${resumeNote}`,
    };
  }

  buildFallbackResumeProfile(
    rawText: string,
    profile: UserProfile,
  ): GeneratedResumeProfile {
    const cleaned = rawText.replace(/\s+/g, ' ').trim();
    const skillMatches =
      cleaned.match(
        /Node\.js|TypeScript|JavaScript|React|Next\.js|NestJS|MongoDB|PostgreSQL|AWS|Docker/gi,
      ) || [];
    const uniqueSkills = [...new Set(skillMatches)].slice(0, 8);

    return {
      summary: `Curriculo processado para entrevistas mais personalizadas de ${profile.currentPosition}.`,
      structuredData: {
        headline: `${profile.currentPosition} em ${profile.professionalArea}`,
        skills: uniqueSkills,
        projects: [],
        roles: [],
        senioritySignals: [profile.seniority],
      },
    };
  }

  isVagueAnswer(answer: string): boolean {
    const normalized = answer.trim().toLowerCase();

    if (!normalized || normalized.length < 12) {
      return true;
    }

    return [
      'nao lembro',
      'nao me lembro',
      'nao sei',
      'sem lembrar',
      'nao recordo',
      'nao tenho exemplo',
    ].some((token) => normalized.includes(token));
  }

  private buildFallbackMessage(
    profile: UserProfile,
    directive: InterviewDirective,
  ): string {
    const topic = directive.topicLabel || 'o tema atual';

    if (directive.isClosing) {
      return 'Obrigado pelas respostas. Vamos encerrar a entrevista por aqui e consolidar o seu feedback.';
    }

    if (directive.isOpeningInterview) {
      return `Vamos comecar. Para abrir, me conte sobre a sua experiencia pratica com ${topic}.`;
    }

    if (directive.isOpeningTopic) {
      return `Agora vamos falar sobre ${topic}. Me conte como voce costuma lidar com isso no seu dia a dia.`;
    }

    if (directive.previousAnswer && this.isVagueAnswer(directive.previousAnswer)) {
      return `Sem problema. Ainda sobre ${topic}, pega um caso concreto que voce lembre bem e me conta o que foi feito.`;
    }

    return `Ainda sobre ${topic}, pode aprofundar com um exemplo concreto e o resultado que voce observou?`;
  }

  private buildMinimalFallbackEvaluation(
    directive: InterviewDirective,
  ): GeneratedTurnEvaluation {
    const answer = directive.previousAnswer?.trim() || '';

    if (!answer) {
      return {
        clarityScore: 0,
        depthScore: 0,
        relevanceScore: 0,
        structureScore: 0,
        summary: '',
        improvementTip:
          'Estruture a resposta com contexto, decisao tomada e resultado observado.',
        mainGap: '',
        suggestedNextIntent: '',
        decisionRationale: '',
      };
    }

    const isVague = this.isVagueAnswer(answer);
    const baseScore = isVague
      ? 2
      : Math.min(Math.max(Math.floor(answer.length / 55), 4), 7);

    return {
      clarityScore: baseScore,
      depthScore: isVague ? 1 : Math.max(baseScore - 1, 4),
      relevanceScore: isVague ? 2 : Math.min(baseScore + 1, 8),
      structureScore: isVague ? 1 : Math.max(baseScore - 1, 4),
      summary: isVague
        ? 'A resposta foi vaga ou sem detalhe suficiente para sustentar uma avaliacao precisa.'
        : 'A resposta trouxe base suficiente para continuar, mas ainda pode ganhar mais especificidade.',
      improvementTip: isVague
        ? 'Traga um caso concreto que voce consiga detalhar com decisoes e resultados.'
        : 'Explique a decisao, os trade-offs e como voce validou a solucao.',
      mainGap: '',
      suggestedNextIntent: '',
      decisionRationale: '',
    };
  }

  private getInterviewTypeLabel(interviewType: SessionInterviewType): string {
    switch (interviewType) {
      case 'TECHNICAL':
        return 'Tecnica';
      case 'CULTURAL':
        return 'Cultural';
      case 'BEHAVIORAL':
      default:
        return 'Comportamental';
    }
  }
}
