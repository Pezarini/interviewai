import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';

/**
 * Loads Resume Intelligence prompt files. Mirrors PromptLoaderService: prompts
 * are copied next to the compiled output by `nest build` (see
 * `compilerOptions.assets` in nest-cli.json), so resolving relative to
 * `__dirname` works in dist and under ts-jest alike.
 */
@Injectable()
export class RiPromptLoaderService {
  private readonly promptsDir = join(
    __dirname,
    '..',
    '..',
    '..',
    'prompts',
    'resume-intelligence',
  );

  /** Returns the shared guardrails followed by the task prompt. */
  loadWithGuardrails(taskFile: string): string {
    return [this.readPrompt('guardrails.md'), this.readPrompt(taskFile)].join('\n\n');
  }

  private readPrompt(filename: string): string {
    return readFileSync(join(this.promptsDir, filename), 'utf-8');
  }
}
