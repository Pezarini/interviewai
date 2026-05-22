import { ThemeAngle } from '../catalog/catalog.types';
import { selectAngle } from './angle-selection';

const angles: ThemeAngle[] = [
  { id: 'a', text: 'Angle A' },
  { id: 'b', text: 'Angle B' },
  { id: 'c', text: 'Angle C' },
];

describe('selectAngle', () => {
  it('is deterministic for the same seed and theme', () => {
    expect(selectAngle('seed-1', 'redis', angles)).toBe(
      selectAngle('seed-1', 'redis', angles),
    );
  });

  it('varies across seeds', () => {
    const picked = new Set(
      ['s1', 's2', 's3', 's4', 's5', 's6'].map(
        (seed) => selectAngle(seed, 'redis', angles)?.id,
      ),
    );
    expect(picked.size).toBeGreaterThan(1);
  });

  it('always returns an angle from the provided list', () => {
    for (let i = 0; i < 20; i += 1) {
      const angle = selectAngle(`seed-${i}`, 'redis', angles);
      expect(angles).toContain(angle);
    }
  });

  it('returns undefined when angles is empty or absent', () => {
    expect(selectAngle('seed-1', 'redis', [])).toBeUndefined();
    expect(selectAngle('seed-1', 'redis', undefined)).toBeUndefined();
  });
});
