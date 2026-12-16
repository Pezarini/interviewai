import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { NextAuthGuard } from '../../../common/guards/next-auth.guard';
import { CreateOpportunityDto } from '../dto/create-opportunity.dto';
import { SuggestFieldsDto } from '../dto/suggest-fields.dto';
import { UpdateOpportunityDto } from '../dto/update-opportunity.dto';
import { FieldSuggestionService } from '../services/field-suggestion.service';
import { OpportunityService } from '../services/opportunity.service';

@Controller('resume-intelligence/opportunities')
@UseGuards(NextAuthGuard)
export class RiOpportunitiesController {
  constructor(
    private readonly opportunityService: OpportunityService,
    private readonly fieldSuggestionService: FieldSuggestionService,
  ) {}

  @Post()
  async create(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateOpportunityDto,
  ) {
    return this.opportunityService.create(user.id, dto);
  }

  @Post('suggest-fields')
  @Throttle({ default: { ttl: 600_000, limit: 10 } })
  async suggestFields(@Body() dto: SuggestFieldsDto) {
    return this.fieldSuggestionService.suggestFields(dto.description);
  }

  @Get()
  async list(@CurrentUser() user: { id: string }) {
    return this.opportunityService.list(user.id);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOpportunityDto,
  ) {
    return this.opportunityService.update(user.id, id, dto);
  }
}
