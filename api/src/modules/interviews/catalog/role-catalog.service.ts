import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  ROLE_SLUGS,
  RoleCatalog,
  RoleTheme,
  Seniority,
  SENIORITY_RANK,
  ThemeAngle,
  ThemeScenario,
} from './catalog.types';

/**
 * Validates a parsed role catalog. Pure (no I/O) so it can be unit-tested
 * directly. v1 checks are preserved; the Catalog v2 fields (angles, scenarios,
 * difficulty, questionRange) are validated when present, and become required
 * for every theme once the catalog declares `version: "2"`.
 */
export function validateRoleCatalog(slug: string, catalog: RoleCatalog): void {
  if (catalog.slug !== slug) {
    throw new Error(
      `Role catalog "${slug}.json" has mismatching slug "${catalog.slug}".`,
    );
  }
  if (!Array.isArray(catalog.themes) || catalog.themes.length === 0) {
    throw new Error(`Role catalog "${slug}" has no themes.`);
  }

  const requireV2 = catalog.version === '2';

  catalog.themes.forEach((theme) => {
    if (!theme.slug || !theme.label || !theme.guidance) {
      throw new Error(
        `Role catalog "${slug}" has an incomplete theme: ${JSON.stringify(theme)}`,
      );
    }
    if (!Number.isInteger(theme.maxQuestions) || theme.maxQuestions < 1) {
      throw new Error(
        `Role catalog "${slug}" theme "${theme.slug}" has invalid maxQuestions.`,
      );
    }

    validateTextItems(slug, theme, 'angles', theme.angles, requireV2);
    validateTextItems(slug, theme, 'scenarios', theme.scenarios, requireV2);
    validateDifficulty(slug, theme, requireV2);
    validateQuestionRange(slug, theme, requireV2);
  });
}

function validateTextItems(
  slug: string,
  theme: RoleTheme,
  field: 'angles' | 'scenarios',
  items: Array<ThemeAngle | ThemeScenario> | undefined,
  requireV2: boolean,
): void {
  if (items === undefined) {
    if (requireV2) {
      throw new Error(
        `Role catalog "${slug}" theme "${theme.slug}" is missing required v2 field "${field}".`,
      );
    }
    return;
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error(
      `Role catalog "${slug}" theme "${theme.slug}" field "${field}" must be a non-empty array.`,
    );
  }
  const ids = new Set<string>();
  items.forEach((item) => {
    if (!item || typeof item.id !== 'string' || item.id.trim() === '') {
      throw new Error(
        `Role catalog "${slug}" theme "${theme.slug}" field "${field}" has an item with an invalid id.`,
      );
    }
    if (typeof item.text !== 'string' || item.text.trim() === '') {
      throw new Error(
        `Role catalog "${slug}" theme "${theme.slug}" field "${field}" item "${item.id}" has an invalid text.`,
      );
    }
    if (ids.has(item.id)) {
      throw new Error(
        `Role catalog "${slug}" theme "${theme.slug}" field "${field}" has a duplicate id "${item.id}".`,
      );
    }
    ids.add(item.id);
  });
}

function validateDifficulty(
  slug: string,
  theme: RoleTheme,
  requireV2: boolean,
): void {
  const { difficulty } = theme;
  if (difficulty === undefined) {
    if (requireV2) {
      throw new Error(
        `Role catalog "${slug}" theme "${theme.slug}" is missing required v2 field "difficulty".`,
      );
    }
    return;
  }
  if (!Array.isArray(difficulty) || difficulty.length === 0) {
    throw new Error(
      `Role catalog "${slug}" theme "${theme.slug}" field "difficulty" must be a non-empty array.`,
    );
  }
  difficulty.forEach((level) => {
    if (!(level in SENIORITY_RANK)) {
      throw new Error(
        `Role catalog "${slug}" theme "${theme.slug}" field "difficulty" has an invalid level "${level}".`,
      );
    }
  });
}

function validateQuestionRange(
  slug: string,
  theme: RoleTheme,
  requireV2: boolean,
): void {
  const range = theme.questionRange;
  if (range === undefined) {
    if (requireV2) {
      throw new Error(
        `Role catalog "${slug}" theme "${theme.slug}" is missing required v2 field "questionRange".`,
      );
    }
    return;
  }
  if (
    typeof range !== 'object' ||
    !Number.isInteger(range.min) ||
    !Number.isInteger(range.max)
  ) {
    throw new Error(
      `Role catalog "${slug}" theme "${theme.slug}" field "questionRange" must have integer min/max.`,
    );
  }
  if (range.min < 1 || range.max < range.min) {
    throw new Error(
      `Role catalog "${slug}" theme "${theme.slug}" field "questionRange" must satisfy 1 <= min <= max.`,
    );
  }
}

/**
 * Loads the static role catalogs (one JSON file per role) at boot.
 * The JSON files are copied next to the compiled output by `nest build`
 * (see `compilerOptions.assets` in nest-cli.json), so they are resolved
 * relative to `__dirname` — which points at `dist/` in production and at
 * `src/` under ts-jest, keeping dev, tests and Docker consistent.
 */
@Injectable()
export class RoleCatalogService implements OnModuleInit {
  private readonly logger = new Logger(RoleCatalogService.name);
  private readonly catalogDir = join(__dirname, 'roles');
  private readonly catalogs = new Map<string, RoleCatalog>();

  onModuleInit(): void {
    for (const slug of ROLE_SLUGS) {
      const raw = readFileSync(join(this.catalogDir, `${slug}.json`), 'utf-8');
      const parsed = JSON.parse(raw) as RoleCatalog;
      validateRoleCatalog(slug, parsed);
      this.catalogs.set(slug, parsed);
    }
    this.logger.log(`Loaded ${this.catalogs.size} role catalogs.`);
  }

  getRole(slug: string): RoleCatalog {
    const catalog = this.catalogs.get(slug);
    if (!catalog) {
      throw new Error(`Unknown role catalog: ${slug}`);
    }
    return catalog;
  }

  /**
   * Returns the themes a given seniority is eligible for, ordered by `order`.
   * A theme is included only when the candidate seniority is >= its floor.
   */
  getThemesForSeniority(slug: string, seniority: string): RoleTheme[] {
    const catalog = this.getRole(slug);
    const rank = SENIORITY_RANK[seniority as Seniority] ?? SENIORITY_RANK.junior;

    return catalog.themes
      .filter((theme) => rank >= (SENIORITY_RANK[theme.seniorityFloor] ?? 1))
      .sort((a, b) => a.order - b.order);
  }
}
