import type { FitLabel } from '../pipeline/deterministic/fit-scoring';

/**
 * Payload canônico do diagnóstico (tela 6), persistido em
 * `ResumeAnalysis.diagnosis` na finalização do pipeline. Espelhado no
 * frontend em lib/service/resume-intelligence.types.ts.
 *
 * Rastreabilidade (regra 4): cada item carrega o texto do requisito da vaga
 * e/ou o trecho do currículo que o originou — enriquecidos deterministicamente
 * a partir dos outputs persistidos dos estágios 1-3, nunca inventados aqui.
 */
export interface DiagnosisStrongEvidence {
  requirementId: string;
  requirementText: string;
  note: string;
  /** Trecho do currículo que sustenta a evidência (do evidence matching). */
  resumeExcerpt: string | null;
}

export interface DiagnosisPriorityGap {
  requirementId: string;
  requirementText: string;
  whyItMatters: string;
  severity: 'alta' | 'media';
}

export interface DiagnosisDifferentiator {
  itemId: string;
  note: string;
  /** Texto do item do currículo referenciado. */
  resumeExcerpt: string | null;
}

export interface DiagnosisPayload {
  schemaVersion: 1;
  fitScore: number;
  fitLabel: FitLabel;
  confidence: 'normal' | 'low';
  summaryParagraph: string;
  strongEvidences: DiagnosisStrongEvidence[];
  priorityGaps: DiagnosisPriorityGap[];
  differentiators: DiagnosisDifferentiator[];
  coverage: {
    must: { strong: number; partial: number; missing: number };
    nice: { strong: number; partial: number; missing: number };
  };
  /** 'llm' quando a narrativa veio do modelo; 'deterministic' no fallback. */
  narrativeSource: 'llm' | 'deterministic';
}
