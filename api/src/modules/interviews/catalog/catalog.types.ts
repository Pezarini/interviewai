export type Seniority =
  | 'junior'
  | 'pleno'
  | 'senior'
  | 'especialista'
  | 'lideranca';

export const SENIORITY_RANK: Record<Seniority, number> = {
  junior: 1,
  pleno: 2,
  senior: 3,
  especialista: 4,
  lideranca: 5,
};

export const ROLE_SLUGS = [
  'backend-node',
  'backend-java',
  'frontend-react',
  'mobile',
  'devops',
] as const;

export type RoleSlug = (typeof ROLE_SLUGS)[number];

/** A perspective/sub-direction a theme can be questioned from. */
export interface ThemeAngle {
  id: string;
  text: string;
}

/** A concrete real-world situation used to frame a question. */
export interface ThemeScenario {
  id: string;
  text: string;
}

/** Allowed range for how many questions a theme may take. */
export interface ThemeQuestionRange {
  min: number;
  max: number;
}

export interface RoleTheme {
  slug: string;
  label: string;
  isCore: boolean;
  order: number;
  maxQuestions: number;
  seniorityFloor: Seniority;
  guidance: string;
  // --- Catalog v2 foundation (optional; not yet consumed by orchestration) ---
  angles?: ThemeAngle[];
  scenarios?: ThemeScenario[];
  /**
   * Intensities at which the theme can be questioned. Reuses the Seniority
   * scale. Orthogonal to `seniorityFloor`: `seniorityFloor` gates whether the
   * theme enters the plan at all; `difficulty` is how hard to pitch it.
   */
  difficulty?: Seniority[];
  questionRange?: ThemeQuestionRange;
}

export interface RoleCatalog {
  slug: string;
  label: string;
  version: string;
  themes: RoleTheme[];
}
