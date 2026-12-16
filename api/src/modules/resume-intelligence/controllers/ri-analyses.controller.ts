import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { NextAuthGuard } from '../../../common/guards/next-auth.guard';
import { CreateAnalysisDto } from '../dto/create-analysis.dto';
import { CreateVersionDto } from '../dto/create-version.dto';
import { AnalysisService } from '../services/analysis.service';
import { RecommendationService } from '../services/recommendation.service';
import { RewriteService } from '../services/rewrite.service';
import { VersionService } from '../services/version.service';

@Controller('resume-intelligence/analyses')
@UseGuards(NextAuthGuard)
export class RiAnalysesController {
  constructor(
    private readonly analysisService: AnalysisService,
    private readonly recommendationService: RecommendationService,
    private readonly rewriteService: RewriteService,
    private readonly versionService: VersionService,
  ) {}

  @Post()
  @Throttle({ default: { ttl: 600_000, limit: 5 } })
  async create(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateAnalysisDto,
  ) {
    return this.analysisService.create(user.id, dto);
  }

  @Get()
  async list(@CurrentUser() user: { id: string }) {
    return this.analysisService.list(user.id);
  }

  @Get(':id')
  async get(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.analysisService.get(user.id, id);
  }

  @Get(':id/status')
  @Throttle({ default: { ttl: 60_000, limit: 60 } })
  async getStatus(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.analysisService.getStatus(user.id, id);
  }

  @Post(':id/retry')
  @Throttle({ default: { ttl: 600_000, limit: 5 } })
  async retry(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.analysisService.retry(user.id, id);
  }

  @Get(':id/recommendations')
  async listRecommendations(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.recommendationService.list(user.id, id);
  }

  @Post(':id/rewrite')
  @Throttle({ default: { ttl: 600_000, limit: 10 } })
  async runRewrite(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.rewriteService.run(user.id, id);
  }

  @Get(':id/rewrite')
  async getRewrite(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.rewriteService.get(user.id, id);
  }

  @Post(':id/versions')
  @Throttle({ default: { ttl: 600_000, limit: 10 } })
  async createVersion(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateVersionDto,
  ) {
    return this.versionService.create(user.id, id, dto);
  }
}
