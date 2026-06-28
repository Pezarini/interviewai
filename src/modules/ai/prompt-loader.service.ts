import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import { SessionInterviewType } from './ai.types';

@Injectable()
export class PromptLoaderService {
  // Prompts are copied next to the compiled output by `nest build` (see
  // `compilerOptions.assets` in nest-cli.json). Resolving relative to
  // `__dirname` (dist/modules/ai in prod, src/modules/ai under ts-jest)
  // reaches dist|src/prompts/interviews in every environment.
  private readonly promptsDir = join(__dirname, '..', '..', 'prompts', 'interviews');

  loadInterviewInstructions(type: SessionInterviewType): {
    base: string;
    specific: string;
  } {
    return {
      base: [this.readPrompt('base.md'), this.readPrompt('guardrails.md')].join('\n\n'),
      specific: this.readPrompt(this.getTypeFile(type)),
    };
  }

  loadFeedbackRubric(): string {
    return this.readPrompt('feedback-rubric.md');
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
