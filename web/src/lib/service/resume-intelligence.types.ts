// Tipos do Resume Intelligence (diagnóstico de candidatura).
// Espelham os contratos do módulo resume-intelligence do backend.

export type RiAnalysisStatus = 'PENDING' | 'RUNNING' | 'READY' | 'FAILED';

export type RiFitLabel =
  | 'Forte'
  | 'Boa'
  | 'Parcial'
  | 'Frágil'
  | 'Baixa confiança';

export type RiStage =
  | 'JOB_EXTRACTION'
  | 'RESUME_EXTRACTION'
  | 'EVIDENCE_MATCHING'
  | 'GAP_DETECTION'
  | 'RECOMMENDATION'
  | 'RESUME_REWRITE'
  | 'INTERVIEW_CONTEXT';

export type RiStageStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

export type RiSeniority =
  | 'junior'
  | 'pleno'
  | 'senior'
  | 'especialista'
  | 'lideranca';

export type RiWorkModel = 'remoto' | 'hibrido' | 'presencial';

/** Card da landing (GET /resume-intelligence/analyses). */
export interface AnalysisSummary {
  id: string;
  status: RiAnalysisStatus;
  fitLabel: RiFitLabel | null;
  roleTitle: string | null;
  company: string | null;
  seniority: RiSeniority | null;
  createdAt: string;
  completedAt: string | null;
  hasStrengthenedVersion: boolean;
}

/** Diagnóstico canônico (ResumeAnalysis.diagnosis) — espelha o backend. */
export interface DiagnosisStrongEvidence {
  requirementId: string;
  requirementText: string;
  note: string;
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
  resumeExcerpt: string | null;
}

export interface DiagnosisPayload {
  schemaVersion: 1;
  fitScore: number;
  fitLabel: RiFitLabel;
  confidence: 'normal' | 'low';
  summaryParagraph: string;
  strongEvidences: DiagnosisStrongEvidence[];
  priorityGaps: DiagnosisPriorityGap[];
  differentiators: DiagnosisDifferentiator[];
  coverage: {
    must: { strong: number; partial: number; missing: number };
    nice: { strong: number; partial: number; missing: number };
  };
  narrativeSource: 'llm' | 'deterministic';
}

/**
 * Força da evidência informada pelo usuário (chip) — governa a seção e o texto
 * de proporcionalidade. O usuário sempre decide; o LLM nunca reclassifica sozinho.
 */
export type RiEvidenceType =
  | 'professional'
  | 'freelance'
  | 'personal_project'
  | 'open_source'
  | 'academic_project'
  | 'certification'
  | 'course'
  | 'theoretical'
  | 'none';

/**
 * Memória temporária da candidatura (ResumeAnalysis.evidenceMemory) — pool de
 * evidências descobertas na investigação, reutilizável entre recomendações.
 * Aqui fica o mínimo
 * que a UI precisa para retomada/reuso.
 */
export interface EvidenceMemoryEntry {
  id: string;
  requirementIds: string[];
  evidenceType: RiEvidenceType;
  entities: {
    technology: string;
    seniority?: string | null;
    duration?: string | null;
    context: string;
    impact?: string | null;
    keywords: string[];
  };
  contextExcerpt: string;
  updatedAt: string;
}

/** Detalhe da análise (GET /resume-intelligence/analyses/:id) — tela 6. */
export interface AnalysisDetail {
  id: string;
  status: RiAnalysisStatus;
  /** Interno: preenche o arco do ring; a UI exibe o fitLabel qualitativo. */
  fitScore: number | null;
  fitLabel: RiFitLabel | null;
  diagnosis: DiagnosisPayload | null;
  /** Pool de evidências da investigação (null enquanto não houver). */
  evidenceMemory: EvidenceMemoryEntry[] | null;
  failedStage: RiStage | null;
  createdAt: string;
  completedAt: string | null;
  jobOpportunity: {
    id: string;
    company: string | null;
    roleTitle: string | null;
    seniority: RiSeniority | null;
    workModel: RiWorkModel | null;
    location: string | null;
  };
  resumeDocument: {
    id: string;
    fileName: string;
    createdAt: string;
  };
}

/** Oportunidade (sem a descrição bruta — pesada e desnecessária nas listas). */
export interface JobOpportunitySummary {
  id: string;
  company: string | null;
  roleTitle: string | null;
  seniority: RiSeniority | null;
  workModel: RiWorkModel | null;
  location: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Sugestões extraídas da descrição (POST suggest-fields). */
export interface SuggestedFields {
  company: string | null;
  roleTitle: string | null;
  seniority: RiSeniority | null;
  workModel: RiWorkModel | null;
  location: string | null;
}

/** Documento de currículo (metadados; o texto extraído nunca sai do backend). */
export interface ResumeDocumentSummary {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

/** Status da análise para a tela de progresso (GET analyses/:id/status). */
export interface AnalysisStatusView {
  id: string;
  status: RiAnalysisStatus;
  failedStage: RiStage | null;
  stages: Array<{ stage: RiStage; status: RiStageStatus }>;
  stalled: boolean;
}

// --- Fortalecer + revisão -----------------------------------------------

export type RiRecommendationDecision =
  | 'PENDING'
  | 'ACCEPTED'
  | 'EDITED'
  | 'IGNORED';

export type RiRecommendationCategory =
  | 'missing_skill'
  | 'weak_evidence'
  | 'unquantified'
  | 'terminology'
  | 'summary_alignment';

export type RiTargetSection = 'summary' | 'skills' | 'experience' | 'projects';

export type RiImpact = 'alto' | 'medio' | 'baixo';

/** Recomendação rastreável + decisão do usuário (tela 7). */
export interface RecommendationView {
  id: string;
  order: number;
  /** Requisito da vaga que originou a recomendação (recuperado na materialização). */
  requirementId: string | null;
  /** Entrada de evidenceMemory que produziu o suggestedText atual (null = placeholder). */
  evidenceId: string | null;
  category: RiRecommendationCategory;
  problem: string;
  /** Citação literal da vaga que originou a recomendação. */
  jobExcerpt: string;
  /** Citação literal do currículo; null = sem evidência (explícito). */
  resumeExcerpt: string | null;
  evidenceFound: boolean;
  suggestion: string;
  suggestedText: string;
  targetSection: RiTargetSection;
  targetItemId: string | null;
  impact: RiImpact;
  decision: RiRecommendationDecision;
  editedText: string | null;
  decidedAt: string | null;
}

export interface RecommendationDecisionInput {
  decision: RiRecommendationDecision;
  /** Obrigatório quando decision = EDITED. */
  editedText?: string;
}

// --- Investigação de evidências (fortalecer candidatura) ---------------------

/** Corpo do POST /recommendations/:id/evidence. */
export interface SubmitEvidenceInput {
  /** Força escolhida pelo usuário (chip) — nunca inferida pelo LLM. */
  evidenceType: RiEvidenceType;
  /** Conversa curta; ausente quando se usa reuseEvidenceId. */
  answer?: string;
  /** Reusa uma evidência já descoberta (pula a extração). */
  reuseEvidenceId?: string;
  /** "Pedir alternativa": re-roda só a geração sobre as mesmas entidades. */
  regenerate?: boolean;
}

export type EvidenceInvestigationStatus =
  | 'resolved'
  | 'unresolvable'
  | 'needs_confirmation'
  | 'unchanged';

/** Resposta da investigação (POST /recommendations/:id/evidence). */
export interface EvidenceInvestigationResult {
  status: EvidenceInvestigationStatus;
  recommendation: RecommendationView;
  evidenceId: string | null;
  contextExcerpt: string | null;
  appliedKeywords: string[];
  /** Presente em needs_confirmation: divergência tipo↔conteúdo sinalizada. */
  typeMismatch: { proposedType: RiEvidenceType; reason: string } | null;
  /** Outros requisitos que esta evidência cobre (reuso confirmado pelo usuário). */
  reuseSuggestions: Array<{ evidenceId: string; requirementId: string }>;
  /** Mensagem honesta nos casos unresolvable (sem placeholder fabricado). */
  message: string | null;
}

/** Um bloco antes/depois da revisão (tela 8), ancorado na recomendação. */
export interface RewriteChange {
  recommendationId: string;
  targetSection: RiTargetSection;
  targetRef: string;
  targetLabel: string;
  kind: 'replace' | 'append';
  before: string | null;
  after: string;
}

export interface SkippedRewrite {
  recommendationId: string;
  reason: 'target_item_not_found' | 'no_experience_to_append';
}

export interface RewriteView {
  analysisId: string;
  decisionsHash: string;
  changes: RewriteChange[];
  skipped: SkippedRewrite[];
}

/** Versão imutável criada na aprovação (tela 8 → histórico). */
export type RiVersionSource = 'ORIGINAL' | 'STRENGTHENED';

export interface VersionSummary {
  id: string;
  versionNumber: number;
  source: RiVersionSource;
  createdAt: string;
  appliedRecommendationIds: string[];
}

/** Linha do histórico de versões (tela 9) — nunca traz o content. */
export interface VersionListItem {
  id: string;
  versionNumber: number;
  source: RiVersionSource;
  createdAt: string;
  /** Vaga que originou a versão (null na V1 ORIGINAL). */
  company: string | null;
  roleTitle: string | null;
}

export type ExportFormat = 'docx' | 'pdf';

export interface CreateOpportunityInput {
  description: string;
  company?: string;
  roleTitle?: string;
  seniority?: RiSeniority;
  workModel?: RiWorkModel;
  location?: string;
}

export type UpdateOpportunityInput = Omit<CreateOpportunityInput, 'description'>;
