import { Injectable } from '@nestjs/common';
import { UserProfile } from '@prisma/client';
import {
  GeneratedFeedback,
  GeneratedInterviewTurn,
  GeneratedResumeProfile,
  GeneratedTurnEvaluation,
  InterviewPromptTurn,
  ResumeContext,
  SessionInterviewType,
} from './ai.types';

@Injectable()
export class InterviewFallbackService {
  buildFallbackInterviewTurn(
    profile: UserProfile,
    interviewType: SessionInterviewType,
    turns: InterviewPromptTurn[],
    maxTurns: number,
    resumeContext?: ResumeContext | null,
  ): GeneratedInterviewTurn {
    if (turns.length === 0) {
      return {
        interviewerMessage: this.buildMinimalOpeningQuestion(
          profile,
          interviewType,
          resumeContext,
        ),
        shouldFinish: false,
        source: 'fallback',
        evaluation: {
          clarityScore: 0,
          depthScore: 0,
          relevanceScore: 0,
          structureScore: 0,
          summary: 'Entrevista iniciada.',
          improvementTip: this.buildMinimalImprovementTip(interviewType),
          mainGap: 'not_applicable',
          suggestedNextIntent: 'ask_context',
          decisionRationale: 'Opening turn fallback.',
        },
      };
    }

    const lastAnsweredTurn = [...turns].reverse().find((turn) => turn.answer?.trim());
    const answer = lastAnsweredTurn?.answer?.trim() || '';
    const evaluation = this.buildMinimalFallbackEvaluation(answer, interviewType);
    const answeredTurns = turns.filter((turn) => turn.answer?.trim()).length;

    return {
      interviewerMessage:
        answeredTurns >= maxTurns
          ? 'Obrigado. Vamos encerrar por aqui e consolidar seu feedback final.'
          : this.buildMinimalRedirectQuestion(interviewType, answer, resumeContext),
      shouldFinish: answeredTurns >= maxTurns,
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
    const answeredTurns = turns.filter((turn) => turn.answer && turn.answer.trim().length > 0);
    const scoreBase = Math.min(58 + answeredTurns.length * 7, 90);
    const typeLabel = this.getInterviewTypeLabel(interviewType);
    const resumeNote = resumeContext
      ? ' O curriculo ajudou a personalizar o contexto da conversa.'
      : '';

    return {
      overallScore: scoreBase,
      strengths: [
        `Boa aderencia ao formato da entrevista ${typeLabel.toLowerCase()}.`,
        `Conseguiu sustentar a conversa no contexto de ${profile.currentPosition}.`,
      ],
      weaknesses: [
        'Ainda pode aprofundar exemplos concretos e evidencias de impacto.',
        'Algumas respostas podem ganhar mais estrutura e precisao.',
      ],
      recommendations: [
        this.buildMinimalImprovementTip(interviewType),
        'Traga exemplos com contexto claro, acao direta e resultado observavel.',
      ],
      detailedAnalysis: `A entrevista mostrou repertorio suficiente para seguir evoluindo, mas ainda ha espaco para respostas mais especificas, com mais clareza, profundidade e evidencias concretas.${resumeNote}`,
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
      'nÃƒÂ£o lembro',
      'nao me lembro',
      'nÃƒÂ£o me lembro',
      'nao sei',
      'nÃƒÂ£o sei',
      'sem lembrar',
      'nao recordo',
      'nÃƒÂ£o recordo',
      'nao tenho exemplo',
      'nÃƒÂ£o tenho exemplo',
    ].some((token) => normalized.includes(token));
  }

  private buildMinimalOpeningQuestion(
    profile: UserProfile,
    interviewType: SessionInterviewType,
    resumeContext?: ResumeContext | null,
  ): string {
    const resumeProject = this.getFirstResumeProject(resumeContext);

    switch (interviewType) {
      case 'TECHNICAL':
        return resumeProject
          ? `Para comecarmos, no seu curriculo aparece o projeto ${resumeProject}. Qual foi a decisao tecnica mais importante ali e por que voce seguiu por esse caminho?`
          : `Para comecarmos, me conte sobre um projeto em que voce tomou uma decisao tecnica relevante como ${profile.currentPosition}.`;
      case 'CULTURAL':
        return 'Para comecarmos, me conte sobre um ambiente de trabalho em que voce conseguiu performar bem e por que.';
      case 'BEHAVIORAL':
      default:
        return resumeProject
          ? `Para comecarmos, pensando no projeto ${resumeProject}, me conte uma situacao em que sua atuacao teve impacto direto.`
          : `Para comecarmos, me conte sobre uma situacao marcante da sua atuacao como ${profile.currentPosition} em que voce teve impacto direto.`;
    }
  }

  private buildMinimalRedirectQuestion(
    interviewType: SessionInterviewType,
    answer: string,
    resumeContext?: ResumeContext | null,
  ): string {
    if (this.isVagueAnswer(answer)) {
      switch (interviewType) {
        case 'TECHNICAL':
          return 'Tudo bem. Entao me traga outro exemplo de decisao tecnica que voce lembra melhor, de preferencia ligado ao seu curriculo ou a um projeto recente.';
        case 'CULTURAL':
          return 'Sem problema. Entao pense em uma situacao real em que a forma de trabalhar do time te ajudou ou te atrapalhou.';
        case 'BEHAVIORAL':
        default:
          return 'Tudo bem. Entao pega outro caso que voce lembra melhor e me conta o contexto, o que estava acontecendo e qual foi sua atuacao direta.';
      }
    }

    switch (interviewType) {
      case 'TECHNICAL':
        return resumeContext
          ? `Certo. Continua nesse exemplo e me traga um recorte mais concreto, de preferencia ligado ao seu historico com ${this.getResumeSkillHint(resumeContext)}.`
          : 'Certo. Continua nesse exemplo e me traga um recorte tecnico mais concreto do que aconteceu.';
      case 'CULTURAL':
        return 'Entendi. Agora me traga um exemplo real que mostre isso na pratica.';
      case 'BEHAVIORAL':
      default:
        return 'Entendi. Agora me conta o que voce fez diretamente e o que mudou depois da sua atuacao.';
    }
  }

  private buildMinimalFallbackEvaluation(
    answer: string,
    interviewType: SessionInterviewType,
  ): GeneratedTurnEvaluation {
    const trimmed = answer.trim();
    const isVague = this.isVagueAnswer(trimmed);
    const baseScore = isVague ? 2 : Math.min(Math.max(Math.floor(trimmed.length / 55), 4), 7);

    return {
      clarityScore: baseScore,
      depthScore: isVague ? 1 : Math.max(baseScore - 1, 4),
      relevanceScore: isVague ? 2 : Math.min(baseScore + 1, 8),
      structureScore: isVague ? 1 : Math.max(baseScore - 1, 4),
      summary: isVague
        ? 'A resposta foi vaga ou sem memoria suficiente para sustentar um follow-up valido.'
        : 'A resposta trouxe base suficiente para continuar a entrevista, mas ainda pode ganhar mais especificidade.',
      improvementTip: isVague
        ? 'Se nao lembrar desse caso, troque para outro exemplo real que voce consiga detalhar.'
        : this.buildMinimalImprovementTip(interviewType),
      mainGap: isVague
        ? 'faltou um exemplo real para trabalhar'
        : 'faltou mais especificidade na resposta',
      suggestedNextIntent: isVague ? 'ask_example' : 'ask_context',
      decisionRationale: isVague
        ? 'Fallback detected a vague answer and redirected to a new concrete example.'
        : 'Fallback used a minimal continuation because the structured interviewer output was unavailable.',
    };
  }

  private buildMinimalImprovementTip(interviewType: SessionInterviewType): string {
    switch (interviewType) {
      case 'TECHNICAL':
        return 'Explique a decisao, os trade-offs e como voce validou a solucao.';
      case 'CULTURAL':
        return 'Traga um caso real e mostre como voce age, nao apenas o que voce valoriza.';
      case 'BEHAVIORAL':
      default:
        return 'Estruture a resposta em contexto, acao, resultado e aprendizado.';
    }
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

  private getFirstResumeProject(resumeContext?: ResumeContext | null): string | null {
    const projects = Array.isArray(resumeContext?.structuredData?.projects)
      ? resumeContext?.structuredData?.projects
      : [];

    return typeof projects?.[0] === 'string' ? projects[0] : null;
  }

  private getResumeSkillHint(resumeContext?: ResumeContext | null): string {
    const skills = Array.isArray(resumeContext?.structuredData?.skills)
      ? resumeContext?.structuredData?.skills
      : [];

    return typeof skills?.[0] === 'string' ? skills[0] : 'sua stack principal';
  }
}
