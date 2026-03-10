import { IsIn, IsOptional } from 'class-validator';

export class CreateInterviewDto {
  @IsOptional()
  @IsIn(['TEXT'])
  mode?: 'TEXT';
}
