import { z } from 'zod';

/**
 * Contrato da narrativa do Gap Detection (estágio 4). O LLM escreve APENAS a
 * prosa qualitativa — score, label, cobertura e ranking de lacunas são
 * determinísticos (fit-scoring.ts). Ids que não existem nos inputs são
 * descartados pelo executor.
 */
export const gapNarrativeSchema = z.object({
  schemaVersion: z.literal(1),
  summaryParagraph: z.string().min(30),
  strongEvidences: z
    .array(
      z.object({
        requirementId: z.string().min(1),
        note: z.string().min(10),
      }),
    )
    .max(6)
    .default([]),
  priorityGaps: z
    .array(
      z.object({
        requirementId: z.string().min(1),
        whyItMatters: z.string().min(10),
        severity: z.enum(['alta', 'media']),
      }),
    )
    .max(5)
    .default([]),
  differentiators: z
    .array(
      z.object({
        itemId: z.string().min(1),
        note: z.string().min(10),
      }),
    )
    .max(4)
    .default([]),
});

export type GapNarrative = z.infer<typeof gapNarrativeSchema>;
