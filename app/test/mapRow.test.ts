import { describe, expect, it } from 'vitest';
import { toPathView, mapRow } from '../src/findings/mapRow';
import type { WirePath } from '../src/findings/types';

// Captured from @relate/relate-wasm 1.6.0 (spike): a path value is nodes and relationships alternating.
const path: WirePath = [
  { kind: 'node', id: 107, labels: ['Ingredient'], properties: { name: 'apixaban' } },
  { kind: 'relationship', id: 190050, type: 'INTERACTS_WITH', start_node: 107, end_node: 899, properties: { level: 'Major' } },
  { kind: 'node', id: 899, labels: ['Ingredient'], properties: { name: 'ibuprofen' } },
];
const path2: WirePath = [
  { kind: 'node', id: 899, labels: ['Ingredient'], properties: { name: 'ibuprofen' } },
  { kind: 'relationship', id: 5, type: 'RAISES_RISK_OF', start_node: 899, end_node: 9, properties: {} },
  { kind: 'node', id: 9, labels: ['Effect'], properties: { name: 'Bleeding' } },
];

describe('toPathView', () => {
  it('turns a wire path into nodes and relationships', () => {
    const v = toPathView(path);
    expect(v.nodes.map((n) => [n.label, n.name])).toEqual([['Ingredient', 'apixaban'], ['Ingredient', 'ibuprofen']]);
    expect(v.rels).toEqual([{ id: '190050', from: '107', to: '899', type: 'INTERACTS_WITH', props: { level: 'Major' } }]);
  });
  it('merges a list of paths without repeating shared nodes', () => {
    const v = toPathView([path, path2]);
    expect(v.nodes.map((n) => n.name)).toEqual(['apixaban', 'ibuprofen', 'Bleeding']);
    expect(v.rels).toHaveLength(2);
  });
  it('accepts an empty list', () => {
    expect(toPathView([])).toEqual({ nodes: [], rels: [] });
  });
});

describe('mapRow', () => {
  it('builds a Finding with a stable key and the cypher that produced it', () => {
    const f = mapRow({ kind: 'direct', severity: 'major', title: 'T', path, products: ['Eliquis'], prescribers: [{ name: 'Dr. Asha Rao', specialty: 'Cardiology' }] }, 'MATCH ...');
    expect(f.key).toBe('direct:T');
    expect(f.cypher).toBe('MATCH ...');
    expect(f.path.nodes).toHaveLength(2);
  });
});
