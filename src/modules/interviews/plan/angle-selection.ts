import { ThemeAngle } from '../catalog/catalog.types';

/**
 * Deterministic angle selection. Given a stable session seed and a theme slug,
 * always picks the same angle — but different seeds spread across the available
 * angles. No `Math.random`: variability comes from the seed, not from chance.
 */
export function selectAngle(
  seed: string,
  themeSlug: string,
  angles: ThemeAngle[] | undefined,
): ThemeAngle | undefined {
  if (!angles || angles.length === 0) {
    return undefined;
  }
  const index = hash32(`${seed}:${themeSlug}`) % angles.length;
  return angles[index];
}

/** FNV-1a 32-bit hash — deterministic, dependency-free, well-distributed. */
function hash32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
