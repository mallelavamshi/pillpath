import { describe, expect, it } from 'vitest';
import { rankFindings } from '../src/findings/rank';
import type { Finding } from '../src/findings/types';

const f = (key: string, severity: Finding['severity'], docs: number): Finding => ({
  key, kind: 'direct', severity, title: key, products: [], cypher: '',
  prescribers: Array.from({ length: docs }, (_, i) => ({ name: `d${i}`, specialty: 's' })),
  path: { nodes: [], rels: [] }, why: [],
});

describe('rankFindings', () => {
  it('orders by severity: major > strong > stacked > moderate > minor', () => {
    const out = rankFindings([f('a', 'minor', 1), f('b', 'moderate', 1), f('c', 'stacked', 1), f('d', 'major', 1), f('e', 'strong', 1)]);
    expect(out.map((x) => x.key)).toEqual(['d', 'e', 'c', 'b', 'a']);
  });
  it('breaks ties by number of prescribers involved, most first', () => {
    expect(rankFindings([f('one', 'major', 1), f('three', 'major', 3)]).map((x) => x.key)).toEqual(['three', 'one']);
  });
  it('does not mutate its input', () => {
    const input = [f('a', 'minor', 1), f('b', 'major', 1)];
    rankFindings(input);
    expect(input[0].key).toBe('a');
  });
});
