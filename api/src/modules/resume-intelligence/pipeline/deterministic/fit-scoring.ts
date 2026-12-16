import type { EvidenceMatch } from './evidence-matcher';
import type { JobRequirement } from '../schemas/job-extraction.schema';

/**
 * Score determinístico de aderência da candidatura (estágio 4). Puro — nenhum
 * número vem de LLM (template: src/modules/ai/feedback-scoring.ts).
 *
 * Cobertura ponderada: requisito must pesa 3, nice pesa 1; evidência strong
 * contribui 1.0, partial 0.5, missing 0. `fitScore` é interno — a UI exibe o
 * `fitLabel` qualitativo (ajuste de aprovação nº 6).
 */

export type FitLabel = 'Forte' | 'Boa' | 'Parcial' | 'Frágil' | 'Baixa confiança';

export const FIT_WEIGHTS = { must: 3, nice: 1 } as const;
export const FIT_CONTRIBUTIONS = { strong: 1, partial: 0.5, missing: 0 } as const;

/** Gate de baixa confiança (espelha INSUFFICIENT_EVIDENCE do feedback). */
export const MIN_REQUIREMENTS_FOR_CONFIDENCE = 3;
export const MIN_RESUME_ITEMS_FOR_CONFIDENCE = 3;

export type GapSeverityRank = 1 | 2 | 3;

export interface RankedGap {
  requirementId: string;
  /** 1 = must+missing, 2 = must+partial, 3 = nice+missing. */
  rank: GapSeverityRank;
}

export interface FitScoreResult {
  /** 0-100, interno (preenche o ring; nunca exibido como número). */
  fitScore: number;
  fitLabel: FitLabel;
  confidence: 'normal' | 'low';
  coverage: {
    must: { strong: number; partial: number; missing: number };
    nice: { strong: number; partial: number; missing: number };
  };
  /** Lacunas em ordem determinística de prioridade. */
  rankedGaps: RankedGap[];
}

function labelForScore(score: number): FitLabel {
  if (score >= 75) return 'Forte';
  if (score >= 55) return 'Boa';
  if (score >= 35) return 'Parcial';
  return 'Frágil';
}

export function computeFitScore(
  requirements: JobRequirement[],
  matches: EvidenceMatch[],
  /** Itens matcháveis do currículo (bullets + skills + summary). */
  resumeItemsCount: number,
): FitScoreResult {
  const matchByRequirement = new Map(
    matches.map((match) => [match.requirementId, match]),
  );

  let weightTotal = 0;
  let weightCovered = 0;
  const coverage = {
    must: { strong: 0, partial: 0, missing: 0 },
    nice: { strong: 0, partial: 0, missing: 0 },
  };
  const gaps: RankedGap[] = [];

  for (const requirement of requirements) {
    const status =
      matchByRequirement.get(requirement.id)?.status ?? 'missing';
    const weight = FIT_WEIGHTS[requirement.kind];

    weightTotal += weight;
    weightCovered += weight * FIT_CONTRIBUTIONS[status];
    coverage[requirement.kind][status] += 1;

    if (requirement.kind === 'must' && status === 'missing') {
      gaps.push({ requirementId: requirement.id, rank: 1 });
    } else if (requirement.kind === 'must' && status === 'partial') {
      gaps.push({ requirementId: requirement.id, rank: 2 });
    } else if (requirement.kind === 'nice' && status === 'missing') {
      gaps.push({ requirementId: requirement.id, rank: 3 });
    }
  }

  const fitScore =
    weightTotal === 0 ? 0 : Math.round((weightCovered / weightTotal) * 100);

  const lowConfidence =
    requirements.length < MIN_REQUIREMENTS_FOR_CONFIDENCE ||
    resumeItemsCount < MIN_RESUME_ITEMS_FOR_CONFIDENCE;

  // Ordenação estável: rank primeiro, depois a ordem original dos requisitos
  // (que já vem "mais importante primeiro" da extração).
  gaps.sort((a, b) => a.rank - b.rank);

  return {
    fitScore,
    fitLabel: lowConfidence ? 'Baixa confiança' : labelForScore(fitScore),
    confidence: lowConfidence ? 'low' : 'normal',
    coverage,
    rankedGaps: gaps,
  };
}
