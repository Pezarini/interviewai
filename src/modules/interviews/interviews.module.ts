import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { PrismaService } from '../../prisma/prisma.service';
import { InterviewsController } from './interviews.controller';
import { InterviewsService } from './interviews.service';

@Module({
  imports: [AiModule],
  controllers: [InterviewsController],
  providers: [InterviewsService, PrismaService],
  exports: [InterviewsService],
})
export class InterviewsModule {}
