import { ArrayMaxSize, ArrayMinSize, IsArray, IsUUID } from 'class-validator';

export class CreateVersionDto {
  /** Aceite parcial da revisão: só estas recomendações entram na versão. */
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @IsUUID(undefined, { each: true })
  includedRecommendationIds: string[];
}
