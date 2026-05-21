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

export interface RoleTheme {
  slug: string;
  label: string;
  isCore: boolean;
  order: number;
  maxQuestions: number;
  seniorityFloor: Seniority;
  guidance: string;
}

export interface RoleCatalog {
  slug: string;
  label: string;
  version: string;
  themes: RoleTheme[];
}
