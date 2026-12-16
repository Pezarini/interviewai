import { IsIn, IsOptional } from 'class-validator';

export class CreateInterviewDto {
  @IsOptional()
  @IsIn(['TEXT'])
  mode?: 'TEXT';

  @IsIn(['BEHAVIORAL', 'TECHNICAL', 'CULTURAL'])
  interviewType: 'BEHAVIORAL' | 'TECHNICAL' | 'CULTURAL';
}
