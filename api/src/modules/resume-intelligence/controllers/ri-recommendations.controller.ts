import {
  Body,
  Controller,
  Delete,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { NextAuthGuard } from '../../../common/guards/next-auth.guard';
import { RecommendationDecisionDto } from '../dto/recommendation-decision.dto';
import { SubmitEvidenceDto } from '../dto/submit-evidence.dto';
import { EvidenceInvestigationService } from '../services/evidence-investigation.service';
import { RecommendationService } from '../services/recommendation.service';

@Controller('resume-intelligence/recommendations')
@UseGuards(NextAuthGuard)
export class RiRecommendationsController {
  constructor(
    private readonly recommendationService: RecommendationService,
    private readonly evidenceInvestigationService: EvidenceInvestigationService,
  ) {}

  @Patch(':id')
  async decide(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RecommendationDecisionDto,
  ) {
    return this.recommendationService.decide(user.id, id, dto);
  }

  /**
   * Investiga evidência real fora do currículo e regenera SÓ esta recomendação
   * (duas etapas LLM). Throttle: cada investigação nova custa até 2 chamadas.
   */
  @Post(':id/evidence')
  @Throttle({ default: { ttl: 600_000, limit: 20 } })
  async submitEvidence(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SubmitEvidenceDto,
  ) {
    return this.evidenceInvestigationService.investigate(user.id, id, dto);
  }

  /** Desfaz a investigação: desvincula a evidência e volta ao placeholder. */
  @Delete(':id/evidence')
  async clearEvidence(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.evidenceInvestigationService.clearEvidence(user.id, id);
  }
}
