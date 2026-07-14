import { z } from 'zod';

/**
 * Contrato do assist LLM do Evidence Matching (estágio 3). O assist só roda
 * para requisitos `missing` e cada claim é re-verificado deterministicamente
 * (itemId precisa existir; excerpt precisa passar no excerpt-grounding contra
 * o texto bruto do currículo). Claims não verificáveis são descartados.
 */
export const evidenceAssistSchema = z.object({
  schemaVersion: z.literal(1),
  claims: z
    .array(
      z.object({
        requirementId: z.string().min(1),
        itemId: z.string().min(1),
        excerpt: z.string().min(10),
      }),
    )
    .max(20)
    .default([]),
});

export type EvidenceAssistOutput = z.infer<typeof evidenceAssistSchema>;
