import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiService } from './ai.service';
import { PromptLoaderService } from './prompt-loader.service';
import { InterviewPromptService } from './interview-prompt.service';
import { InterviewLlmService } from './interview-llm.service';

@Module({
  imports: [ConfigModule],
  providers: [
    PromptLoaderService,
    InterviewPromptService,
    InterviewLlmService,
    AiService,
  ],
  exports: [AiService],
})
export class AiModule {}
