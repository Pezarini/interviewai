import { IsString, MinLength } from 'class-validator';

export class SubmitInterviewAnswerDto {
  @IsString()
  @MinLength(2)
  answer: string;
}
