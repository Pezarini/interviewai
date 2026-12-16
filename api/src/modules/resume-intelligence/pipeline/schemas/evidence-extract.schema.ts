import { z } from 'zod';

/**
 * Contrato da Etapa 1 (extração) da investigação de evidências. O modelo lê a
 * conversa curta do usuário e extrai entidades estruturadas. Cada entidade
 * factual é re-verificada por grounding contra a resposta (o serviço descarta o
 * que não está lá); senioridade/duração/impacto não-ditos degradam para null.
 * `typeMismatch` apenas SINALIZA divergência com o tipo escolhido no chip — o
 * serviço nunca reclassifica sozinho, pede confirmação ao usuário.
 */
const nullableText = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim().length > 0 ? value.trim() : null,
  z.string().nullable(),
);

export const evidenceExtractSchema = z.object({
  schemaVersion: z.literal(1),
  /** Tecnologia/competência central da evidência (ex.: "Java"). */
  technology: z.string().min(1),
  /** Trecho VERBATIM da resposta usado como âncora de grounding. */
  contextExcerpt: z.string().min(10),
  /** Descrição curta e normalizada do que o usuário fez. */
  context: z.string().min(3),
  seniority: nullableText,
  duration: nullableText,
  impact: nullableText,
  keywords: z.array(z.string().min(1)).max(5).default([]),
  /** Sinal de inconsistência tipo↔conteúdo (proposedType validado no serviço). */
  typeMismatch: z
    .object({
      proposedType: z.string().min(1),
      reason: z.string().min(1),
    })
    .nullable()
    .default(null),
});

export type EvidenceExtractRaw = z.infer<typeof evidenceExtractSchema>;
