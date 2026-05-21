import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import {
  ROLE_SLUGS,
  RoleCatalog,
  RoleTheme,
  Seniority,
  SENIORITY_RANK,
} from './catalog.types';

/**
 * Loads the static role catalogs (one JSON file per role) at boot.
 * Mirrors the file-based pattern of PromptLoaderService: files live in src/
 * and are read directly, so no build-time asset copying is required.
 */
@Injectable()
export class RoleCatalogService implements OnModuleInit {
  private readonly logger = new Logger(RoleCatalogService.name);
  private readonly catalogDir = join(
    process.cwd(),
    'src',
    'modules',
    'interviews',
    'catalog',
    'roles',
  );
  private readonly catalogs = new Map<string, RoleCatalog>();

  onModuleInit(): void {
    for (const slug of ROLE_SLUGS) {
      const raw = readFileSync(join(this.catalogDir, `${slug}.json`), 'utf-8');
      const parsed = JSON.parse(raw) as RoleCatalog;
      this.validate(slug, parsed);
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

  private validate(slug: string, catalog: RoleCatalog): void {
    if (catalog.slug !== slug) {
      throw new Error(
        `Role catalog "${slug}.json" has mismatching slug "${catalog.slug}".`,
      );
    }
    if (!Array.isArray(catalog.themes) || catalog.themes.length === 0) {
      throw new Error(`Role catalog "${slug}" has no themes.`);
    }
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
    });
  }
}
