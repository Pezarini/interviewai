export const VALID_INTERVIEW_INTENTS = [
  'ask_context',
  'ask_example',
  'ask_result',
  'ask_metric',
  'probe_tradeoff',
  'probe_alternative',
  'probe_scale_limit',
  'probe_failure_mode',
  'probe_operational_cost',
  'probe_decision_criteria',
  'probe_debugging_process',
  'probe_ownership',
  'probe_conflict',
  'probe_prioritization',
  'probe_pressure',
  'probe_feedback_response',
  'probe_work_style',
  'probe_alignment',
  'probe_disagreement',
  'test_consistency',
  'increase_difficulty',
  'switch_topic',
] as const;

export type InterviewIntent = (typeof VALID_INTERVIEW_INTENTS)[number];

export function isValidInterviewIntent(value: unknown): value is InterviewIntent {
  return (
    typeof value === 'string' &&
    VALID_INTERVIEW_INTENTS.includes(value as InterviewIntent)
  );
}
