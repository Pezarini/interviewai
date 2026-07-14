import type {
  ResumeContent,
  ResumeContentExperience,
} from '../../types/resume-content';

/**
 * Applier determinístico do fortalecimento (estágio RESUME_REWRITE). Puro —
 * nenhum LLM (desvio flagrado no plano aprovado): a etapa 5 já produziu o
 * `suggestedText` exato por recomendação, e texto EDITED do usuário nunca pode
 * ser alterado por modelo.
 *
 * Regras de produto que este módulo garante por construção:
 * - Só recomendações ACEITAS ou EDITADAS entram (o chamador filtra; itens
 *   ignorados nunca chegam aqui) — nada mais no conteúdo é tocado.
 * - Texto EDITED é aplicado verbatim.
 * - Todo texto aplicado vem de uma recomendação grounded (vaga/currículo) ou
 *   do próprio usuário — nenhum texto novo é gerado aqui.
 * - Alvo inexistente no conteúdo-base NUNCA vira palpite: a recomendação é
 *   pulada e reportada em `skipped`.
 */

export interface ApplicableRecommendation {
  id: string;
  /** Ordem canônica da recomendação — define a ordem de aplicação. */
  order: number;
  targetSection: 'summary' | 'skills' | 'experience';
  targetItemId: string | null;
  /** ACCEPTED → suggestedText; EDITED → editedText (verbatim). */
  text: string;
}

export interface RewriteChange {
  recommendationId: string;
  targetSection: 'summary' | 'skills' | 'experience';
  /** Id final do item alterado ou criado (âncora do diff na revisão). */
  targetRef: string;
  /** Rótulo humano da âncora (ex.: "Experiência · Empresa — Cargo"). */
  targetLabel: string;
  kind: 'replace' | 'append';
  /** null = item novo (nada existia antes). */
  before: string | null;
  after: string;
}

export interface SkippedRecommendation {
  recommendationId: string;
  reason: 'target_item_not_found' | 'no_experience_to_append';
}

export interface RewriteResult {
  content: ResumeContent;
  changes: RewriteChange[];
  skipped: SkippedRecommendation[];
}

const BULLET_ID_PATTERN = /^(exp-\d+):b-(\d+)$/;

function nextIndex(ids: string[], prefix: string): number {
  let max = 0;
  for (const id of ids) {
    if (!id.startsWith(prefix)) continue;
    const suffix = Number(id.slice(prefix.length));
    if (Number.isInteger(suffix) && suffix > max) max = suffix;
  }
  return max + 1;
}

function experienceLabel(experience: ResumeContentExperience): string {
  return `Experiência · ${experience.role} — ${experience.company}`;
}

/**
 * Aplica as recomendações decididas sobre o conteúdo-base, em ordem canônica
 * (`order` asc — duas recomendações no mesmo alvo compõem de forma
 * determinística: a segunda vê o resultado da primeira como "antes").
 */
export function applyRecommendations(
  base: ResumeContent,
  recommendations: ApplicableRecommendation[],
): RewriteResult {
  const content = structuredClone(base);
  const changes: RewriteChange[] = [];
  const skipped: SkippedRecommendation[] = [];

  const ordered = [...recommendations].sort((a, b) => a.order - b.order);

  for (const recommendation of ordered) {
    switch (recommendation.targetSection) {
      case 'summary':
        changes.push(applySummary(content, recommendation));
        break;
      case 'skills':
        changes.push(applySkill(content, recommendation));
        break;
      case 'experience': {
        const change = applyExperience(content, recommendation);
        if ('reason' in change) skipped.push(change);
        else changes.push(change);
        break;
      }
    }
  }

  return { content, changes, skipped };
}

function applySummary(
  content: ResumeContent,
  recommendation: ApplicableRecommendation,
): RewriteChange {
  const before = content.summary?.text ?? null;
  content.summary = { id: 'summary', text: recommendation.text };

  return {
    recommendationId: recommendation.id,
    targetSection: 'summary',
    targetRef: 'summary',
    targetLabel: 'Resumo profissional',
    kind: before === null ? 'append' : 'replace',
    before,
    after: recommendation.text,
  };
}

function applySkill(
  content: ResumeContent,
  recommendation: ApplicableRecommendation,
): RewriteChange {
  const existing = recommendation.targetItemId
    ? content.skills.find((skill) => skill.id === recommendation.targetItemId)
    : undefined;

  if (existing) {
    const before = existing.name;
    existing.name = recommendation.text;
    return {
      recommendationId: recommendation.id,
      targetSection: 'skills',
      targetRef: existing.id,
      targetLabel: 'Habilidades',
      kind: 'replace',
      before,
      after: recommendation.text,
    };
  }

  // Alvo ausente ou inexistente: habilidade nova (nunca sobrescreve outra).
  const id = `skill-${nextIndex(content.skills.map((skill) => skill.id), 'skill-')}`;
  content.skills.push({ id, name: recommendation.text, keywords: [] });

  return {
    recommendationId: recommendation.id,
    targetSection: 'skills',
    targetRef: id,
    targetLabel: 'Habilidades',
    kind: 'append',
    before: null,
    after: recommendation.text,
  };
}

function applyExperience(
  content: ResumeContent,
  recommendation: ApplicableRecommendation,
): RewriteChange | SkippedRecommendation {
  const targetId = recommendation.targetItemId;

  // "exp-N:b-M" → substitui o bullet exato.
  const bulletMatch = targetId ? BULLET_ID_PATTERN.exec(targetId) : null;
  if (bulletMatch) {
    const experience = content.experiences.find(
      (item) => item.id === bulletMatch[1],
    );
    const bullet = experience?.bullets.find((item) => item.id === targetId);
    if (!experience || !bullet) {
      return {
        recommendationId: recommendation.id,
        reason: 'target_item_not_found',
      };
    }

    const before = bullet.text;
    bullet.text = recommendation.text;
    return {
      recommendationId: recommendation.id,
      targetSection: 'experience',
      targetRef: bullet.id,
      targetLabel: experienceLabel(experience),
      kind: 'replace',
      before,
      after: recommendation.text,
    };
  }

  // "exp-N" (ou sem alvo → experiência mais recente): anexa bullet novo.
  const experience = targetId
    ? content.experiences.find((item) => item.id === targetId)
    : content.experiences[0];

  if (targetId && !experience) {
    return {
      recommendationId: recommendation.id,
      reason: 'target_item_not_found',
    };
  }
  if (!experience) {
    return {
      recommendationId: recommendation.id,
      reason: 'no_experience_to_append',
    };
  }

  const bulletId = `${experience.id}:b-${nextIndex(
    experience.bullets.map((bullet) => bullet.id),
    `${experience.id}:b-`,
  )}`;
  experience.bullets.push({ id: bulletId, text: recommendation.text });

  return {
    recommendationId: recommendation.id,
    targetSection: 'experience',
    targetRef: bulletId,
    targetLabel: experienceLabel(experience),
    kind: 'append',
    before: null,
    after: recommendation.text,
  };
}
