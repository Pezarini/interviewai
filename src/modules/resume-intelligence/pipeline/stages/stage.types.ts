import type { RiStage } from '@prisma/client';

/** Referência mínima da análise, resolvida pelo orquestrador. */
export interface AnalysisRef {
  id: string;
  userId: string;
  jobOpportunityId: string;
  resumeDocumentId: string;
}

/**
 * Resultado de um estágio — persistido integralmente na AnalysisStageRun
 * (regra: cada estágio persiste status, input, output, timestamps, erro,
 * tentativas e modelo).
 *
 * `input` registra referências às fontes canônicas imutáveis + parâmetros
 * efetivos da execução (truncamento, hints, flags) — o suficiente para
 * reproduzir a execução sem duplicar textos já persistidos em
 * job_opportunities/resume_documents.
 */
export interface StageRunResult {
  input: unknown;
  output: unknown;
  /** Modelo LLM que produziu o output; null quando o estágio foi 100% determinístico/cache. */
  model: string | null;
}

/**
 * Contrato de um estágio do pipeline. Cada estágio: responsabilidade única,
 * executável isoladamente a partir do estado persistido (nunca de memória).
 * Fontes futuras (LinkedIn/GitHub/Career Intelligence) entram como novos
 * executores sem alterar o orquestrador.
 */
export interface RiStageExecutor {
  readonly stage: RiStage;
  execute(analysis: AnalysisRef): Promise<StageRunResult>;
}
