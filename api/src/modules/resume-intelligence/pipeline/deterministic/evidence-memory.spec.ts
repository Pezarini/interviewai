import type { JobRequirement } from '../schemas/job-extraction.schema';
import {
  computeAnswerHash,
  entryCoversRequirement,
  EvidenceMemoryEntry,
  findEntryByHash,
  nextEvidenceId,
  readEvidenceMemory,
  upsertEvidenceEntry,
} from './evidence-memory';

const entry = (over: Partial<EvidenceMemoryEntry> = {}): EvidenceMemoryEntry => ({
  id: 'ev-1',
  requirementIds: ['req-1'],
  evidenceType: 'personal_project',
  entities: {
    technology: 'Java',
    seniority: null,
    duration: null,
    context: 'API em Java',
    impact: null,
    keywords: ['spring'],
  },
  contextExcerpt: 'fiz uma API em Java com Spring',
  rawAnswer: 'fiz uma API em Java com Spring',
  answerHash: 'hash-1',
  llm: { extract: null, generate: null },
  updatedAt: '2026-07-15T00:00:00.000Z',
  ...over,
});

const requirement = (over: Partial<JobRequirement> = {}): JobRequirement => ({
  id: 'req-2',
  text: 'Experiência com Kubernetes',
  kind: 'must',
  category: 'hard_skill',
  keywords: ['kubernetes'],
  ...over,
});

describe('evidence-memory', () => {
  it('reads memory defensively (null/invalid → empty)', () => {
    expect(readEvidenceMemory(null)).toEqual([]);
    expect(readEvidenceMemory(undefined)).toEqual([]);
    expect(readEvidenceMemory({})).toEqual([]);
    expect(readEvidenceMemory([entry()])).toHaveLength(1);
  });

  it('hashes answers deterministically and independently of casing/whitespace', () => {
    const a = computeAnswerHash('rec-1', 'Fiz uma API em Java');
    const b = computeAnswerHash('rec-1', '  fiz uma   api em java  ');
    expect(a).toBe(b);
    expect(computeAnswerHash('rec-2', 'Fiz uma API em Java')).not.toBe(a);
  });

  it('allocates the next evidence id', () => {
    expect(nextEvidenceId([])).toBe('ev-1');
    expect(nextEvidenceId([entry({ id: 'ev-1' }), entry({ id: 'ev-3' })])).toBe('ev-4');
  });

  it('upserts by id (replace) and appends new ids', () => {
    const memory = [entry({ id: 'ev-1', contextExcerpt: 'old' })];
    const replaced = upsertEvidenceEntry(memory, entry({ id: 'ev-1', contextExcerpt: 'new' }));
    expect(replaced).toHaveLength(1);
    expect(replaced[0].contextExcerpt).toBe('new');

    const appended = upsertEvidenceEntry(memory, entry({ id: 'ev-2' }));
    expect(appended).toHaveLength(2);
    // original array is not mutated
    expect(memory).toHaveLength(1);
  });

  it('finds an entry by answer hash', () => {
    const memory = [entry({ id: 'ev-1', answerHash: 'aaa' }), entry({ id: 'ev-2', answerHash: 'bbb' })];
    expect(findEntryByHash(memory, 'bbb')?.id).toBe('ev-2');
    expect(findEntryByHash(memory, 'zzz')).toBeUndefined();
  });

  it('detects when an entry covers another requirement (alias-aware)', () => {
    const k8sEntry = entry({
      entities: { ...entry().entities, technology: 'k8s', keywords: [] },
    });
    // k8s ↔ kubernetes via aliases
    expect(entryCoversRequirement(k8sEntry, requirement({ keywords: ['kubernetes'] }))).toBe(true);
    // unrelated requirement is not covered
    expect(entryCoversRequirement(entry(), requirement({ keywords: ['python'] }))).toBe(false);
  });
});
