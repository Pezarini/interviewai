import { IsIn } from 'class-validator';
import type { ExportFormat } from '../export/export.service';

export class ExportQueryDto {
  @IsIn(['docx', 'pdf'])
  format!: ExportFormat;
}
