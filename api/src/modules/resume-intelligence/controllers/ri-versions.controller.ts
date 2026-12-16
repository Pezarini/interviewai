import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { NextAuthGuard } from '../../../common/guards/next-auth.guard';
import { ExportQueryDto } from '../dto/export-query.dto';
import { ExportService } from '../export/export.service';

@Controller('resume-intelligence/versions')
@UseGuards(NextAuthGuard)
export class RiVersionsController {
  constructor(private readonly exportService: ExportService) {}

  @Get(':id/export')
  @Throttle({ default: { ttl: 600_000, limit: 20 } })
  async export(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ExportQueryDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const file = await this.exportService.export(user.id, id, query.format);

    response.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${file.fileName}"`,
      'Content-Length': String(file.buffer.length),
    });

    return new StreamableFile(file.buffer);
  }
}
