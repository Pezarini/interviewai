import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { ResumeModule } from '../resume/resume.module';
import { PrismaService } from '../../prisma/prisma.service';
import { InterviewsController } from './interviews.controller';
import { InterviewsService } from './interviews.service';
import { RoleCatalogService } from './catalog/role-catalog.service';
import { InterviewPlannerService } from './plan/interview-planner.service';

@Module({
  imports: [AiModule, ResumeModule],
  controllers: [InterviewsController],
  providers: [
    InterviewsService,
    PrismaService,
    RoleCatalogService,
    InterviewPlannerService,
  ],
  exports: [InterviewsService],
})
export class InterviewsModule {}
