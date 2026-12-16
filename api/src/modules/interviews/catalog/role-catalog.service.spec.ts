import { RoleCatalog, RoleTheme } from './catalog.types';
import { RoleCatalogService, validateRoleCatalog } from './role-catalog.service';

const v1Theme: RoleTheme = {
  slug: 'apis',
  label: 'APIs',
  isCore: true,
  order: 1,
  maxQuestions: 2,
  seniorityFloor: 'junior',
  guidance: 'Uma boa resposta demonstra design de endpoints.',
};

const v2Theme: RoleTheme = {
  ...v1Theme,
  angles: [{ id: 'design-rest', text: 'Design de endpoints REST' }],
  scenarios: [{ id: 'retry-duplicado', text: 'Um cliente chamou duas vezes.' }],
  difficulty: ['junior', 'pleno'],
  questionRange: { min: 2, max: 3 },
};

function v1Catalog(theme: RoleTheme): RoleCatalog {
  return { slug: 'demo', label: 'Demo', version: '1', themes: [theme] };
}

function v2Catalog(theme: RoleTheme): RoleCatalog {
  return { slug: 'demo', label: 'Demo', version: '2', themes: [theme] };
}

describe('validateRoleCatalog', () => {
  it('accepts a valid v1 catalog with no v2 fields', () => {
    expect(() => validateRoleCatalog('demo', v1Catalog(v1Theme))).not.toThrow();
  });

  it('accepts a valid v2 catalog', () => {
    expect(() => validateRoleCatalog('demo', v2Catalog(v2Theme))).not.toThrow();
  });

  it('accepts v2 fields present on a v1 catalog (validate-if-present)', () => {
    expect(() => validateRoleCatalog('demo', v1Catalog(v2Theme))).not.toThrow();
  });

  it('throws when the catalog slug does not match the file slug', () => {
    expect(() => validateRoleCatalog('other', v1Catalog(v1Theme))).toThrow();
  });

  it('throws for an angle missing its text', () => {
    const theme = { ...v2Theme, angles: [{ id: 'x', text: '' }] };
    expect(() => validateRoleCatalog('demo', v2Catalog(theme))).toThrow();
  });

  it('throws for duplicate angle ids', () => {
    const theme = {
      ...v2Theme,
      angles: [
        { id: 'dup', text: 'a' },
        { id: 'dup', text: 'b' },
      ],
    };
    expect(() => validateRoleCatalog('demo', v2Catalog(theme))).toThrow();
  });

  it('throws for an invalid difficulty level', () => {
    const theme = { ...v2Theme, difficulty: ['hard'] as never };
    expect(() => validateRoleCatalog('demo', v2Catalog(theme))).toThrow();
  });

  it('throws for a questionRange with min greater than max', () => {
    const theme = { ...v2Theme, questionRange: { min: 4, max: 2 } };
    expect(() => validateRoleCatalog('demo', v2Catalog(theme))).toThrow();
  });

  it('throws for an empty scenarios array', () => {
    const theme = { ...v2Theme, scenarios: [] };
    expect(() => validateRoleCatalog('demo', v2Catalog(theme))).toThrow();
  });

  it('throws when a v2 catalog theme is missing a required v2 field', () => {
    expect(() => validateRoleCatalog('demo', v2Catalog(v1Theme))).toThrow();
  });
});

describe('RoleCatalogService', () => {
  it('loads and validates every role catalog at boot', () => {
    const service = new RoleCatalogService();
    expect(() => service.onModuleInit()).not.toThrow();
  });

  it('exposes the migrated v2 fields on backend-node', () => {
    const service = new RoleCatalogService();
    service.onModuleInit();

    const role = service.getRole('backend-node');
    expect(role.version).toBe('2');

    const redis = role.themes.find((theme) => theme.slug === 'redis');
    expect(redis?.angles?.length).toBeGreaterThan(0);
    expect(redis?.scenarios?.length).toBeGreaterThan(0);
    expect(redis?.difficulty?.length).toBeGreaterThan(0);
    expect(redis?.questionRange).toBeDefined();
  });
});
