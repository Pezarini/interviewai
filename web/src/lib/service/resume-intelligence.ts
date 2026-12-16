import { authenticatedFetch, parseError } from './http';
import type {
  AnalysisDetail,
  AnalysisStatusView,
  AnalysisSummary,
  CreateOpportunityInput,
  EvidenceInvestigationResult,
  ExportFormat,
  JobOpportunitySummary,
  RecommendationDecisionInput,
  RecommendationView,
  ResumeDocumentSummary,
  RewriteView,
  SubmitEvidenceInput,
  SuggestedFields,
  UpdateOpportunityInput,
  VersionListItem,
  VersionSummary,
} from './resume-intelligence.types';

export type {
  AnalysisDetail,
  AnalysisStatusView,
  AnalysisSummary,
  CreateOpportunityInput,
  DiagnosisPayload,
  EvidenceInvestigationResult,
  EvidenceInvestigationStatus,
  EvidenceMemoryEntry,
  ExportFormat,
  JobOpportunitySummary,
  RecommendationDecisionInput,
  RecommendationView,
  ResumeDocumentSummary,
  RewriteChange,
  RewriteView,
  RiAnalysisStatus,
  RiEvidenceType,
  RiFitLabel,
  RiRecommendationDecision,
  RiSeniority,
  RiStage,
  RiStageStatus,
  RiVersionSource,
  RiWorkModel,
  SubmitEvidenceInput,
  SuggestedFields,
  UpdateOpportunityInput,
  VersionListItem,
  VersionSummary,
} from './resume-intelligence.types';

async function requestJson<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await authenticatedFetch(endpoint, options);

  if (!response.ok) {
    throw await parseError(response);
  }

  return response.json();
}

/** Namespace de API do Resume Intelligence. */
export const resumeIntelligenceApi = {
  opportunities: {
    create: (input: CreateOpportunityInput): Promise<JobOpportunitySummary> =>
      requestJson('/resume-intelligence/opportunities', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    update: (
      id: string,
      input: UpdateOpportunityInput,
    ): Promise<JobOpportunitySummary> =>
      requestJson(`/resume-intelligence/opportunities/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),

    suggestFields: (description: string): Promise<SuggestedFields> =>
      requestJson('/resume-intelligence/opportunities/suggest-fields', {
        method: 'POST',
        body: JSON.stringify({ description }),
      }),
  },

  documents: {
    upload: (file: File): Promise<ResumeDocumentSummary> => {
      const formData = new FormData();
      formData.append('file', file);

      return requestJson('/resume-intelligence/documents/upload', {
        method: 'POST',
        body: formData,
      });
    },

    list: (): Promise<ResumeDocumentSummary[]> =>
      requestJson('/resume-intelligence/documents', { method: 'GET' }),
  },

  analyses: {
    create: (input: {
      jobOpportunityId: string;
      resumeDocumentId: string;
    }): Promise<{ id: string }> =>
      requestJson('/resume-intelligence/analyses', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    getStatus: (id: string): Promise<AnalysisStatusView> =>
      requestJson(`/resume-intelligence/analyses/${id}/status`, {
        method: 'GET',
      }),

    retry: (id: string): Promise<{ id: string }> =>
      requestJson(`/resume-intelligence/analyses/${id}/retry`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),

    /** Cards da landing (tela 1). */
    list: (): Promise<AnalysisSummary[]> =>
      requestJson('/resume-intelligence/analyses', { method: 'GET' }),

    /** Diagnóstico completo (tela 6). */
    get: (id: string): Promise<AnalysisDetail> =>
      requestJson(`/resume-intelligence/analyses/${id}`, { method: 'GET' }),
  },

  recommendations: {
    /** Recomendações da análise em ordem canônica (tela 7). */
    list: (analysisId: string): Promise<RecommendationView[]> =>
      requestJson(`/resume-intelligence/analyses/${analysisId}/recommendations`, {
        method: 'GET',
      }),

    /** Aceitar/editar/ignorar (ou voltar a PENDING para desfazer). */
    decide: (
      id: string,
      input: RecommendationDecisionInput,
    ): Promise<RecommendationView> =>
      requestJson(`/resume-intelligence/recommendations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      }),

    /**
     * Investiga evidência real fora do currículo e regenera SÓ esta
     * recomendação (duas etapas LLM no backend).
     */
    submitEvidence: (
      id: string,
      input: SubmitEvidenceInput,
    ): Promise<EvidenceInvestigationResult> =>
      requestJson(`/resume-intelligence/recommendations/${id}/evidence`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    /** Desfaz a investigação: volta a recomendação ao placeholder. */
    clearEvidence: (id: string): Promise<RecommendationView> =>
      requestJson(`/resume-intelligence/recommendations/${id}/evidence`, {
        method: 'DELETE',
      }),
  },

  rewrite: {
    /** Gera (ou reaproveita, por hash de decisões) os blocos antes/depois. */
    run: (analysisId: string): Promise<RewriteView> =>
      requestJson(`/resume-intelligence/analyses/${analysisId}/rewrite`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
  },

  versions: {
    /** Aprova a versão fortalecida (aceite parcial via ids incluídos). */
    create: (
      analysisId: string,
      includedRecommendationIds: string[],
    ): Promise<VersionSummary> =>
      requestJson(`/resume-intelligence/analyses/${analysisId}/versions`, {
        method: 'POST',
        body: JSON.stringify({ includedRecommendationIds }),
      }),

    /** Histórico de versões de um documento (tela 9). */
    listByDocument: (documentId: string): Promise<VersionListItem[]> =>
      requestJson(`/resume-intelligence/documents/${documentId}/versions`, {
        method: 'GET',
      }),

    /**
     * Baixa o binário gerado on-demand no backend. Retorna o Blob + o nome
     * sugerido pelo Content-Disposition (ex.: "curriculo-acme-v2.docx").
     */
    export: async (
      versionId: string,
      format: ExportFormat,
    ): Promise<{ blob: Blob; fileName: string }> => {
      const response = await authenticatedFetch(
        `/resume-intelligence/versions/${versionId}/export?format=${format}`,
        { method: 'GET' },
      );

      if (!response.ok) {
        throw await parseError(response);
      }

      const disposition = response.headers.get('Content-Disposition') ?? '';
      const match = /filename="([^"]+)"/.exec(disposition);

      return {
        blob: await response.blob(),
        fileName: match?.[1] ?? `curriculo.${format}`,
      };
    },
  },
};
