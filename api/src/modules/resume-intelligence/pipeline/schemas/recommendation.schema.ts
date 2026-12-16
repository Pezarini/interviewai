import { z } from 'zod';

export const RECOMMENDATION_CATEGORIES = [
  'missing_skill',
  'weak_evidence',
  'unquantified',
  'terminology',
  'summary_alignment',
] as const;

export const RECOMMENDATION_TARGET_SECTIONS = [
  'summary',
  'skills',
  'experience',
  'projects',
] as const;

export const RECOMMENDATION_IMPACTS = ['alto', 'medio', 'baixo'] as const;

const nullableId = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() ? value.trim() : null),
  z.string().nullable(),
);

/**
 * Contrato do agente Recommendation (estágio 5). Toda recomendação é
 * rastreável por construção: `jobExcerpt` (trecho da vaga) é obrigatório;
 * `resumeExcerpt` é obrigatório quando `evidenceFound: true` e null quando o
 * currículo não tem evidência — o executor re-verifica ambos por grounding
 * determinístico (enforce) e DESCARTA itens reprovados.
 */
export const recommendationSchema = z.object({
  schemaVersion: z.literal(1),
  recommendations: z
    .array(
      z.object({
        requirementId: nullableId,
        category: z.enum(RECOMMENDATION_CATEGORIES),
        problem: z.string().min(10),
        jobExcerpt: z.string().min(10),
        resumeExcerpt: z.preprocess(
          (value) =>
            typeof value === 'string' && value.trim() ? value.trim() : null,
          z.string().min(10).nullable(),
        ),
        evidenceFound: z.boolean(),
        suggestion: z.string().min(10),
        suggestedText: z.string().min(10),
        targetSection: z.enum(RECOMMENDATION_TARGET_SECTIONS),
        targetItemId: nullableId,
        impact: z.enum(RECOMMENDATION_IMPACTS),
      }),
    )
    .min(1)
    .max(8),
});

export type RecommendationRaw = z.infer<typeof recommendationSchema>;
export type RecommendationItem = RecommendationRaw['recommendations'][number];
