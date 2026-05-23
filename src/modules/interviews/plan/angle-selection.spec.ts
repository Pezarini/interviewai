import { Seniority, ThemeAngle, ThemeScenario } from '../catalog/catalog.types';
import {
  FOLLOW_UP_STRATEGY_POOL,
  selectAngle,
  selectFollowUpStrategy,
  selectScenario,
  selectTargetSeniorityLevel,
} from './angle-selection';

const angles: ThemeAngle[] = [
  { id: 'a', text: 'Angle A' },
  { id: 'b', text: 'Angle B' },
  { id: 'c', text: 'Angle C' },
];

const scenarios: ThemeScenario[] = [
  { id: 's1', text: 'Scenario one' },
  { id: 's2', text: 'Scenario two' },
  { id: 's3', text: 'Scenario three' },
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

describe('selectScenario', () => {
  it('is deterministic for the same seed and theme', () => {
    expect(selectScenario('seed-1', 'redis', scenarios)).toBe(
      selectScenario('seed-1', 'redis', scenarios),
    );
  });

  it('varies across seeds', () => {
    const picked = new Set(
      ['s1', 's2', 's3', 's4', 's5', 's6'].map(
        (seed) => selectScenario(seed, 'redis', scenarios)?.id,
      ),
    );
    expect(picked.size).toBeGreaterThan(1);
  });

  it('is decorrelated from selectAngle for the same (seed, theme)', () => {
    // Different :scenario suffix in the hash makes the picks independent.
    // For at least one seed, angle index !== scenario index.
    const seeds = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
    const decorrelated = seeds.some((seed) => {
      const angleId = selectAngle(seed, 'redis', angles)?.id;
      const scenarioId = selectScenario(seed, 'redis', scenarios)?.id;
      const angleIndex = angles.findIndex((a) => a.id === angleId);
      const scenarioIndex = scenarios.findIndex((s) => s.id === scenarioId);
      return angleIndex !== scenarioIndex;
    });
    expect(decorrelated).toBe(true);
  });

  it('returns undefined when scenarios is empty or absent', () => {
    expect(selectScenario('seed-1', 'redis', [])).toBeUndefined();
    expect(selectScenario('seed-1', 'redis', undefined)).toBeUndefined();
  });
});

describe('selectFollowUpStrategy', () => {
  it('is deterministic for the same seed and theme', () => {
    expect(selectFollowUpStrategy('seed-1', 'redis')).toBe(
      selectFollowUpStrategy('seed-1', 'redis'),
    );
  });

  it('always returns a strategy from the pool', () => {
    for (let i = 0; i < 20; i += 1) {
      const strategy = selectFollowUpStrategy(`seed-${i}`, 'redis');
      expect(FOLLOW_UP_STRATEGY_POOL).toContain(strategy);
    }
  });

  it('spreads across multiple strategies for different seeds', () => {
    const picked = new Set(
      Array.from({ length: 30 }, (_, i) =>
        selectFollowUpStrategy(`seed-${i}`, 'redis'),
      ),
    );
    expect(picked.size).toBeGreaterThan(1);
  });
});

describe('selectTargetSeniorityLevel', () => {
  it('returns undefined when the theme has no difficulty declared', () => {
    expect(selectTargetSeniorityLevel('senior', undefined)).toBeUndefined();
    expect(selectTargetSeniorityLevel('senior', [])).toBeUndefined();
  });

  it('picks the highest level <= candidate seniority', () => {
    const difficulty: Seniority[] = ['junior', 'pleno', 'senior'];
    expect(selectTargetSeniorityLevel('senior', difficulty)).toBe('senior');
    expect(selectTargetSeniorityLevel('pleno', difficulty)).toBe('pleno');
    expect(selectTargetSeniorityLevel('junior', difficulty)).toBe('junior');
  });

  it('clamps down when the candidate is above the highest declared level', () => {
    const difficulty: Seniority[] = ['junior', 'pleno'];
    expect(selectTargetSeniorityLevel('lideranca', difficulty)).toBe('pleno');
  });

  it('falls back to the easiest level when intersection is empty (candidate below all)', () => {
    const difficulty: Seniority[] = ['senior', 'especialista'];
    expect(selectTargetSeniorityLevel('junior', difficulty)).toBe('senior');
  });

  it('is deterministic — no randomness', () => {
    const difficulty: Seniority[] = ['pleno', 'senior', 'especialista'];
    const first = selectTargetSeniorityLevel('senior', difficulty);
    const second = selectTargetSeniorityLevel('senior', difficulty);
    expect(first).toBe(second);
  });
});
