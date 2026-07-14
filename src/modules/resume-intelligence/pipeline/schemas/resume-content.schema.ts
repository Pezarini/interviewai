import { z } from 'zod';
import type { ResumeContent } from '../../types/resume-content';

const optionalTrimmed = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim().length > 0
      ? value.trim()
      : undefined,
  z.string().optional(),
);

const stringList = z.array(z.string().min(1)).default([]);

/**
 * Contrato do agente Resume Extraction (estágio 2), SEM ids — o modelo nunca
 * inventa identificadores; eles são atribuídos por índice em
 * assignResumeContentIds.
 */
export const resumeExtractionSchema = z.object({
  schemaVersion: z.literal(1),
  basics: z.object({
    name: z.string().min(1),
    headline: optionalTrimmed,
    email: optionalTrimmed,
    phone: optionalTrimmed,
    location: optionalTrimmed,
    links: stringList,
  }),
  summary: z
    .preprocess(
      (value) =>
        typeof value === 'string' && value.trim().length > 0
          ? value.trim()
          : null,
      z.string().min(10).nullable(),
    )
    .default(null),
  skills: z
    .array(
      z.object({
        name: z.string().min(1),
        keywords: stringList,
      }),
    )
    .default([]),
  experiences: z
    .array(
      z.object({
        company: z.string().min(1),
        role: z.string().min(1),
        startDate: optionalTrimmed,
        endDate: optionalTrimmed,
        location: optionalTrimmed,
        bullets: z.array(z.string().min(10)).default([]),
      }),
    )
    .default([]),
  education: z
    .array(
      z.object({
        institution: z.string().min(1),
        degree: z.string().min(1),
        period: optionalTrimmed,
      }),
    )
    .default([]),
  projects: z
    .array(
      z.object({
        name: z.string().min(1),
        description: z.string().min(5),
      }),
    )
    .default([]),
  certifications: stringList,
  languages: stringList,
});

export type ResumeExtractionRaw = z.infer<typeof resumeExtractionSchema>;

/**
 * Atribui os ids determinísticos por índice ("skill-1", "exp-1", "exp-1:b-2",
 * "edu-1", "proj-1", summary fixo "summary").
 */
export function assignResumeContentIds(raw: ResumeExtractionRaw): ResumeContent {
  return {
    schemaVersion: 1,
    basics: {
      name: raw.basics.name.trim(),
      headline: raw.basics.headline,
      email: raw.basics.email,
      phone: raw.basics.phone,
      location: raw.basics.location,
      links: raw.basics.links,
    },
    ...(raw.summary ? { summary: { id: 'summary' as const, text: raw.summary } } : {}),
    skills: raw.skills.map((skill, index) => ({
      id: `skill-${index + 1}`,
      name: skill.name.trim(),
      keywords: skill.keywords,
    })),
    experiences: raw.experiences.map((experience, expIndex) => ({
      id: `exp-${expIndex + 1}`,
      company: experience.company.trim(),
      role: experience.role.trim(),
      startDate: experience.startDate,
      endDate: experience.endDate,
      location: experience.location,
      bullets: experience.bullets.map((text, bulletIndex) => ({
        id: `exp-${expIndex + 1}:b-${bulletIndex + 1}`,
        text: text.trim(),
      })),
    })),
    education: raw.education.map((education, index) => ({
      id: `edu-${index + 1}`,
      institution: education.institution.trim(),
      degree: education.degree.trim(),
      period: education.period,
    })),
    ...(raw.projects.length > 0
      ? {
          projects: raw.projects.map((project, index) => ({
            id: `proj-${index + 1}`,
            name: project.name.trim(),
            description: project.description.trim(),
          })),
        }
      : {}),
    ...(raw.certifications.length > 0 ? { certifications: raw.certifications } : {}),
    ...(raw.languages.length > 0 ? { languages: raw.languages } : {}),
  };
}
