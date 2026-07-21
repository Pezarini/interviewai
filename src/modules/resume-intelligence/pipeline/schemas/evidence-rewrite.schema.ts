import { z } from 'zod';
import { RECOMMENDATION_IMPACTS } from './recommendation.schema';

/**
 * Contrato da Etapa 2 (geração) da investigação de evidências. Recebe SÓ as
 * entidades já validadas (nunca a resposta bruta) e produz o texto ATS. A
 * seção e o targetItemId são decididos deterministicamente pelo serviço
 * (proporcionalidade por tipo) — o modelo só escreve o texto, a justificativa,
 * o nome do projeto (quando aplicável) e as palavras-chave aplicadas.
 */
const nullableText = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim().length > 0 ? value.trim() : null,
  z.string().nullable(),
);

export const evidenceRewriteSchema = z.object({
  schemaVersion: z.literal(1),
  /** Explicação pt-BR da mudança (justificativa exibida ao usuário). */
  suggestion: z.string().min(10),
  /** Texto exato a inserir no currículo (pt-BR). */
  suggestedText: z.string().min(10),
  /** Nome do projeto — obrigatório sse a seção for `projects` (validado no serviço). */
  projectName: nullableText,
  /** Palavras-chave da vaga aplicadas (subconjunto; cap/dedupe no serviço). */
  appliedKeywords: z.array(z.string().min(1)).max(3).default([]),
  impact: z.enum(RECOMMENDATION_IMPACTS),
});

export type EvidenceRewriteRaw = z.infer<typeof evidenceRewriteSchema>;
