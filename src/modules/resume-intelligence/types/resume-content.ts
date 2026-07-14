/**
 * Contrato canônico do conteúdo estruturado de um currículo.
 *
 * Usado em: ResumeDocument.structuredData (cache da extração),
 * ResumeVersion.content (E6), rewrite-applier (E6) e exportação (E7).
 * Espelhado no frontend em lib/service/resume-intelligence.types.ts.
 *
 * Os `id`s são determinísticos, atribuídos por índice APÓS a extração LLM
 * (nunca pelo modelo) — são eles que permitem recomendações apontarem itens,
 * o applier fazer splice e a revisão ancorar diffs. Formato: "summary",
 * "skill-1", "exp-1", bullet "exp-1:b-2", "edu-1", "proj-1".
 */

export interface ResumeContentBasics {
  name: string;
  headline?: string;
  email?: string;
  phone?: string;
  location?: string;
  links: string[];
}

export interface ResumeContentSkill {
  id: string;
  name: string;
  keywords: string[];
}

export interface ResumeContentBullet {
  id: string;
  text: string;
}

export interface ResumeContentExperience {
  id: string;
  company: string;
  role: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  bullets: ResumeContentBullet[];
}

export interface ResumeContentEducation {
  id: string;
  institution: string;
  degree: string;
  period?: string;
}

export interface ResumeContentProject {
  id: string;
  name: string;
  description: string;
}

export interface ResumeContent {
  schemaVersion: 1;
  basics: ResumeContentBasics;
  summary?: { id: 'summary'; text: string };
  skills: ResumeContentSkill[];
  experiences: ResumeContentExperience[];
  education: ResumeContentEducation[];
  projects?: ResumeContentProject[];
  certifications?: string[];
  languages?: string[];
}
