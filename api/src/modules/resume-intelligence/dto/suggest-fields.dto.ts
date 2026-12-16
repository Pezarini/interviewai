import { IsString, MaxLength, MinLength } from 'class-validator';
import {
  JOB_DESCRIPTION_MAX_LENGTH,
  JOB_DESCRIPTION_MIN_LENGTH,
} from '../types/ri-options';

export class SuggestFieldsDto {
  @IsString()
  @MinLength(JOB_DESCRIPTION_MIN_LENGTH)
  @MaxLength(JOB_DESCRIPTION_MAX_LENGTH)
  description: string;
}
