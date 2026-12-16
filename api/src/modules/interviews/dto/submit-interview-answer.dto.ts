import { IsString, MinLength, MaxLength } from 'class-validator';

export class SubmitInterviewAnswerDto {
  @IsString()
  @MinLength(2, { message: 'A resposta precisa ter ao menos 2 caracteres.' })
  @MaxLength(4000, { message: 'A resposta excede o limite de 4000 caracteres.' })
  answer!: string;
}
