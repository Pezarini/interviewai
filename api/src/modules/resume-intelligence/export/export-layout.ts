import type { ResumeContent } from '../types/resume-content';

/**
 * Modelo de seções agnóstico de renderer (E7).
 *
 * Converte o `ResumeVersion.content` (ResumeContent) numa lista ordenada de
 * seções tipadas que os renderers DOCX e PDF mapeiam 1:1 — é isso que garante
 * paridade de conteúdo entre os dois formatos. Função pura: nenhum texto é
 * gerado aqui, apenas reorganizado a partir do conteúdo versionado.
 */

export interface ExportEntry {
  heading: string;
  subheading?: string;
  bullets: string[];
}

export type ExportSection =
  | { kind: 'paragraph'; title: string; text: string }
  | { kind: 'list'; title: string; items: string[] }
  | { kind: 'entries'; title: string; entries: ExportEntry[] };

export interface ExportLayout {
  name: string;
  headline?: string;
  /** E-mail, telefone, localização e links unidos por " · ". */
  contactLine?: string;
  sections: ExportSection[];
}

const clean = (value: string | undefined | null): string =>
  (value ?? '').trim();

export function buildExportLayout(content: ResumeContent): ExportLayout {
  const { basics } = content;
  const sections: ExportSection[] = [];

  const contactParts = [
    clean(basics.email),
    clean(basics.phone),
    clean(basics.location),
    ...basics.links.map(clean),
  ].filter(Boolean);

  const summaryText = clean(content.summary?.text);
  if (summaryText) {
    sections.push({
      kind: 'paragraph',
      title: 'Resumo profissional',
      text: summaryText,
    });
  }

  const skillItems = content.skills
    .map((skill) => {
      const name = clean(skill.name);
      if (!name) return '';
      const keywords = skill.keywords.map(clean).filter(Boolean);
      return keywords.length > 0 ? `${name} — ${keywords.join(', ')}` : name;
    })
    .filter(Boolean);
  if (skillItems.length > 0) {
    sections.push({ kind: 'list', title: 'Habilidades', items: skillItems });
  }

  const experienceEntries = content.experiences
    .map((experience): ExportEntry | null => {
      const role = clean(experience.role);
      const company = clean(experience.company);
      const heading = [role, company].filter(Boolean).join(' — ');
      if (!heading) return null;

      const period = [clean(experience.startDate), clean(experience.endDate)]
        .filter(Boolean)
        .join(' – ');
      const subheading = [period, clean(experience.location)]
        .filter(Boolean)
        .join(' · ');

      return {
        heading,
        subheading: subheading || undefined,
        bullets: experience.bullets.map((bullet) => clean(bullet.text)).filter(Boolean),
      };
    })
    .filter((entry): entry is ExportEntry => entry !== null);
  if (experienceEntries.length > 0) {
    sections.push({
      kind: 'entries',
      title: 'Experiência profissional',
      entries: experienceEntries,
    });
  }

  const educationEntries = content.education
    .map((item): ExportEntry | null => {
      const heading = [clean(item.degree), clean(item.institution)]
        .filter(Boolean)
        .join(' — ');
      if (!heading) return null;
      return {
        heading,
        subheading: clean(item.period) || undefined,
        bullets: [],
      };
    })
    .filter((entry): entry is ExportEntry => entry !== null);
  if (educationEntries.length > 0) {
    sections.push({
      kind: 'entries',
      title: 'Formação acadêmica',
      entries: educationEntries,
    });
  }

  const projectEntries = (content.projects ?? [])
    .map((project): ExportEntry | null => {
      const heading = clean(project.name);
      if (!heading) return null;
      const description = clean(project.description);
      return { heading, bullets: description ? [description] : [] };
    })
    .filter((entry): entry is ExportEntry => entry !== null);
  if (projectEntries.length > 0) {
    sections.push({ kind: 'entries', title: 'Projetos', entries: projectEntries });
  }

  const certifications = (content.certifications ?? []).map(clean).filter(Boolean);
  if (certifications.length > 0) {
    sections.push({ kind: 'list', title: 'Certificações', items: certifications });
  }

  const languages = (content.languages ?? []).map(clean).filter(Boolean);
  if (languages.length > 0) {
    sections.push({ kind: 'list', title: 'Idiomas', items: languages });
  }

  return {
    name: clean(basics.name) || 'Currículo',
    headline: clean(basics.headline) || undefined,
    contactLine: contactParts.length > 0 ? contactParts.join(' · ') : undefined,
    sections,
  };
}
