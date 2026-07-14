import {
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { NextAuthGuard } from '../../../common/guards/next-auth.guard';
import { RecommendationDecisionDto } from '../dto/recommendation-decision.dto';
import { RecommendationService } from '../services/recommendation.service';

@Controller('resume-intelligence/recommendations')
@UseGuards(NextAuthGuard)
export class RiRecommendationsController {
  constructor(private readonly recommendationService: RecommendationService) {}

  @Patch(':id')
  async decide(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecommendationDecisionDto,
  ) {
    return this.recommendationService.decide(user.id, id, dto);
  }
}
