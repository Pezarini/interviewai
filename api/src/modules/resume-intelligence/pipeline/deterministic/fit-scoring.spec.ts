import { computeFitScore } from './fit-scoring';
import type { EvidenceMatch } from './evidence-matcher';
import type { JobRequirement } from '../schemas/job-extraction.schema';

const requirement = (
  id: string,
  kind: 'must' | 'nice',
): JobRequirement => ({
  id,
  text: `Requisito ${id}`,
  kind,
  category: 'hard_skill',
  keywords: ['x'],
});

const match = (
  requirementId: string,
  status: 'strong' | 'partial' | 'missing',
): EvidenceMatch => ({
  requirementId,
  status,
  matchedKeywords: [],
  resumeRefs: [],
});

describe('computeFitScore', () => {
  it('weights must=3 / nice=1 and strong=1.0 / partial=0.5', () => {
    // must strong (3*1) + must missing (3*0) + nice partial (1*0.5) = 3.5 / 7
    const result = computeFitScore(
      [requirement('r1', 'must'), requirement('r2', 'must'), requirement('r3', 'nice')],
      [match('r1', 'strong'), match('r2', 'missing'), match('r3', 'partial')],
      10,
    );

    expect(result.fitScore).toBe(50);
    expect(result.fitLabel).toBe('Parcial');
    expect(result.coverage.must).toEqual({ strong: 1, partial: 0, missing: 1 });
    expect(result.coverage.nice).toEqual({ strong: 0, partial: 1, missing: 0 });
  });

  it('maps label thresholds at the boundaries (35/55/75)', () => {
    const reqs = Array.from({ length: 4 }, (_, i) =>
      requirement(`r${i + 1}`, 'must'),
    );
    const build = (statuses: Array<'strong' | 'partial' | 'missing'>) =>
      computeFitScore(
        reqs,
        statuses.map((status, i) => match(`r${i + 1}`, status)),
        10,
      );

    // 4/4 strong = 100 → Forte
    expect(build(['strong', 'strong', 'strong', 'strong']).fitLabel).toBe('Forte');
    // 3/4 strong = 75 → Forte (fronteira)
    expect(build(['strong', 'strong', 'strong', 'missing']).fitLabel).toBe('Forte');
    // 2 strong + 1 partial = 62.5→63 → Boa
    expect(build(['strong', 'strong', 'partial', 'missing']).fitLabel).toBe('Boa');
    // 1 strong + 1 partial = 37.5→38 → Parcial
    expect(build(['strong', 'partial', 'missing', 'missing']).fitLabel).toBe(
      'Parcial',
    );
    // 1 partial = 12.5→13 → Frágil
    expect(build(['partial', 'missing', 'missing', 'missing']).fitLabel).toBe(
      'Frágil',
    );
  });

  it('treats requirements without a match entry as missing', () => {
    const result = computeFitScore(
      [requirement('r1', 'must'), requirement('r2', 'must')],
      [match('r1', 'strong')],
      10,
    );

    expect(result.fitScore).toBe(50);
    expect(result.coverage.must.missing).toBe(1);
  });

  it('applies the low-confidence gate for too few requirements', () => {
    const result = computeFitScore(
      [requirement('r1', 'must'), requirement('r2', 'must')],
      [match('r1', 'strong'), match('r2', 'strong')],
      10,
    );

    expect(result.fitLabel).toBe('Baixa confiança');
    expect(result.confidence).toBe('low');
    expect(result.fitScore).toBe(100);
  });

  it('applies the low-confidence gate for too few resume items', () => {
    const reqs = [
      requirement('r1', 'must'),
      requirement('r2', 'must'),
      requirement('r3', 'must'),
    ];
    const result = computeFitScore(
      reqs,
      reqs.map((r) => match(r.id, 'strong')),
      2,
    );

    expect(result.fitLabel).toBe('Baixa confiança');
  });

  it('ranks gaps deterministically: must+missing > must+partial > nice+missing', () => {
    const result = computeFitScore(
      [
        requirement('nice-missing', 'nice'),
        requirement('must-partial', 'must'),
        requirement('must-missing', 'must'),
      ],
      [
        match('nice-missing', 'missing'),
        match('must-partial', 'partial'),
        match('must-missing', 'missing'),
      ],
      10,
    );

    expect(result.rankedGaps.map((gap) => gap.requirementId)).toEqual([
      'must-missing',
      'must-partial',
      'nice-missing',
    ]);
  });
});
