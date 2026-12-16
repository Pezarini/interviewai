/** Failure of a pipeline stage after all retries — orchestrator marks FAILED. */
export class StageExecutionError extends Error {
  constructor(
    message: string,
    /** Compact technical detail persisted in AnalysisStageRun.errorMessage. */
    readonly detail?: string,
  ) {
    super(message);
    this.name = 'StageExecutionError';
  }
}
