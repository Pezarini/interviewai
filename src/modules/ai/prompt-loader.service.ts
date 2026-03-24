import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { SessionInterviewType } from './ai.service';

@Injectable()
export class PromptLoaderService {
  private readonly promptsDir = join(process.cwd(), 'src', 'prompts', 'interviews');

  loadInterviewInstructions(type: SessionInterviewType): {
    base: string;
    specific: string;
  } {
    return {
      base: [this.readPrompt('base.md'), this.readPrompt('guardrails.md')].join('\n\n'),
      specific: this.readPrompt(this.getTypeFile(type)),
    };
  }

  private getTypeFile(type: SessionInterviewType): string {
    switch (type) {
      case 'TECHNICAL':
        return 'technical.md';
      case 'CULTURAL':
        return 'cultural.md';
      case 'BEHAVIORAL':
      default:
        return 'behavioral.md';
    }
  }

  private readPrompt(filename: string): string {
    return readFileSync(join(this.promptsDir, filename), 'utf-8');
  }
}
