import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { UserModule } from './modules/user/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { PrismaService } from './prisma/prisma.service';
import { OnboardingModule } from './modules/onboarding/onboarding.module';
import { AiModule } from './modules/ai/ai.module';
import { InterviewsModule } from './modules/interviews/interviews.module';
import { ResumeModule } from './modules/resume/resume.module';
import { ResumeIntelligenceModule } from './modules/resume-intelligence/resume-intelligence.module';
import { UserThrottlerGuard } from './common/guards/user-throttler.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ThrottlerModule.forRoot([
      { name: 'default', ttl: 60_000, limit: 100 },
    ]),
    AuthModule,
    UserModule,
    OnboardingModule,
    AiModule,
    InterviewsModule,
    ResumeModule,
    ResumeIntelligenceModule,
  ],
  controllers: [],
  providers: [
    PrismaService,
    { provide: APP_GUARD, useClass: UserThrottlerGuard },
  ],
})
export class AppModule {}
