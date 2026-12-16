import type {
  AnalysisDetail,
  DiagnosisPayload,
  RiFitLabel,
} from '@/lib/service/resume-intelligence.types'

export interface DiagnosisViewModel {
  fitLabel: RiFitLabel
  /** 0-100 — apenas preenche o arco do ring; nunca exibido como número. */
  ringPercent: number
  headline: string
  summaryParagraph: string
  lowConfidence: boolean
  strongCount: number
  gapCount: number
  strongEvidences: DiagnosisPayload['strongEvidences']
  priorityGaps: DiagnosisPayload['priorityGaps']
  differentiators: DiagnosisPayload['differentiators']
  about: {
    roleTitle: string
    company: string | null
    analyzedAt: string | null
    resumeFileName: string
  }
}

const HEADLINES: Record<RiFitLabel, string> = {
  Forte: 'Sua candidatura está forte para esta vaga.',
  Boa: 'Você tem boa aderência à vaga.',
  Parcial: 'Sua candidatura cobre parte dos requisitos.',
  Frágil: 'Sua candidatura ainda está distante desta vaga.',
  'Baixa confiança': 'Ainda há pouco material para uma leitura confiável.',
}

export function buildDiagnosisViewModel(
  detail: AnalysisDetail,
): DiagnosisViewModel | null {
  const diagnosis = detail.diagnosis
  if (!diagnosis || detail.status !== 'READY') {
    return null
  }

  return {
    fitLabel: diagnosis.fitLabel,
    ringPercent: Math.max(0, Math.min(100, diagnosis.fitScore)),
    headline: HEADLINES[diagnosis.fitLabel] ?? HEADLINES.Parcial,
    summaryParagraph: diagnosis.summaryParagraph,
    lowConfidence: diagnosis.confidence === 'low',
    strongCount: diagnosis.strongEvidences.length,
    gapCount: diagnosis.priorityGaps.length,
    strongEvidences: diagnosis.strongEvidences,
    priorityGaps: diagnosis.priorityGaps,
    differentiators: diagnosis.differentiators,
    about: {
      roleTitle: detail.jobOpportunity.roleTitle ?? 'Vaga analisada',
      company: detail.jobOpportunity.company,
      analyzedAt: detail.completedAt,
      resumeFileName: detail.resumeDocument.fileName,
    },
  }
}
