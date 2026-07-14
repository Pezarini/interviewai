import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../../common/decorators/user.decorator';
import { NextAuthGuard } from '../../../common/guards/next-auth.guard';
import { DocumentService } from '../services/document.service';
import type { UploadedResumeFile } from '../services/document.service';
import { VersionService } from '../services/version.service';

@Controller('resume-intelligence/documents')
@UseGuards(NextAuthGuard)
export class RiDocumentsController {
  constructor(
    private readonly documentService: DocumentService,
    private readonly versionService: VersionService,
  ) {}

  @Post('upload')
  @Throttle({ default: { ttl: 600_000, limit: 5 } })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
    }),
  )
  async upload(
    @CurrentUser() user: { id: string },
    @UploadedFile() file: UploadedResumeFile,
  ) {
    return this.documentService.upload(user.id, file);
  }

  @Get()
  async list(@CurrentUser() user: { id: string }) {
    return this.documentService.list(user.id);
  }

  @Get(':id/versions')
  async listVersions(
    @CurrentUser() user: { id: string },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.versionService.listByDocument(user.id, id);
  }
}
