import {
  Seniority,
  SENIORITY_RANK,
  ThemeAngle,
  ThemeScenario,
} from '../catalog/catalog.types';
import { FollowUpStrategy } from './interview-plan.types';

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

export function selectScenario(
  seed: string,
  themeSlug: string,
  scenarios: ThemeScenario[] | undefined,
): ThemeScenario | undefined {
  if (!scenarios || scenarios.length === 0) {
    return undefined;
  }
  const index = hash32(`${seed}:${themeSlug}:scenario`) % scenarios.length;
  return scenarios[index];
}

export const FOLLOW_UP_STRATEGY_POOL: FollowUpStrategy[] = [
  'probe_trade_off',
  'probe_real_example',
  'probe_failure_mode',
  'probe_edge_case',
  'probe_debugging',
  'probe_decision_criteria',
];

export function selectFollowUpStrategy(
  seed: string,
  themeSlug: string,
): FollowUpStrategy {
  const index =
    hash32(`${seed}:${themeSlug}:followup`) % FOLLOW_UP_STRATEGY_POOL.length;
  return FOLLOW_UP_STRATEGY_POOL[index];
}

export function selectTargetSeniorityLevel(
  candidateSeniority: Seniority,
  themeDifficulty: Seniority[] | undefined,
): Seniority | undefined {
  if (!themeDifficulty || themeDifficulty.length === 0) {
    return undefined;
  }
  const candidateRank = SENIORITY_RANK[candidateSeniority];
  const sortedDesc = [...themeDifficulty].sort(
    (a, b) => SENIORITY_RANK[b] - SENIORITY_RANK[a],
  );
  return (
    sortedDesc.find((level) => SENIORITY_RANK[level] <= candidateRank) ??
    sortedDesc[sortedDesc.length - 1]
  );
}

function hash32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
