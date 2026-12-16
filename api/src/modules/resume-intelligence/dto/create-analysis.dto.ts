import { IsUUID } from 'class-validator';

export class CreateAnalysisDto {
  @IsUUID()
  jobOpportunityId: string;

  @IsUUID()
  resumeDocumentId: string;
}
