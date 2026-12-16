import {
  Controller,
  Get,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../../common/decorators/user.decorator';
import { NextAuthGuard } from '../../common/guards/next-auth.guard';
import { ResumeService } from './resume.service';

@Controller('resume')
@UseGuards(NextAuthGuard)
export class ResumeController {
  constructor(private readonly resumeService: ResumeService) {}

  @Get()
  async getResume(@CurrentUser() user: { id: string }): Promise<any> {
    return this.resumeService.getResumeProfile(user.id);
  }

  @Post('upload')
  @Throttle({ default: { ttl: 600_000, limit: 3 } })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  async uploadResume(
    @CurrentUser() user: { id: string },
    @UploadedFile() file: any,
  ): Promise<any> {
    return this.resumeService.uploadResume(user.id, file);
  }
}
