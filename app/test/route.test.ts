import { describe, expect, it } from 'vitest';
import { toRoute } from '../src/findings/route';
import { headline } from '../src/findings/copy';
import type { Finding, PathView } from '../src/findings/types';

let n = 0;
const node = (label: string, props: Record<string, unknown>) => ({ id: String(++n), label, name: String(props.name), props });
const rel = (from: { id: string }, type: string, to: { id: string }, props = {}) => ({ id: `r${++n}`, from: from.id, to: to.id, type, props });
const finding = (kind: Finding['kind'], path: PathView, products: string[] = []): Finding => ({
  key: 'k', kind, severity: 'major', title: 't', products, prescribers: [], path, cypher: '', why: [],
});

describe('toRoute', () => {
  it('direct: two doctor lines meet at the interaction', () => {
    const rao = node('Prescriber', { id: 'rao', name: 'Dr. Asha Rao', specialty: 'Cardiology' });
    const self = node('Prescriber', { id: 'self', name: 'Store-bought', specialty: 'Self' });
    const eliquis = node('Product', { name: 'Eliquis' });
    const advil = node('Product', { name: 'Advil PM' });
    const apix = node('Ingredient', { name: 'apixaban' });
    const ibu = node('Ingredient', { name: 'ibuprofen' });
    const r = toRoute(finding('direct', {
      nodes: [rao, eliquis, apix, ibu, advil, self],
      rels: [rel(rao, 'PRESCRIBED', eliquis), rel(eliquis, 'CONTAINS', apix), rel(apix, 'INTERACTS_WITH', ibu, { level: 'Major' }), rel(advil, 'CONTAINS', ibu), rel(self, 'PRESCRIBED', advil)],
    }));
    expect(r.branches.map((b) => [b.doctorId, b.product, b.ingredients])).toEqual([['rao', 'Eliquis', ['apixaban']], ['self', 'Advil PM', ['ibuprofen']]]);
    expect(r.hub).toMatchObject({ name: 'Major', kind: 'direct' });
  });

  it('enzyme: the cause comes first and links are verbs', () => {
    const self = node('Prescriber', { id: 'self', name: 'Store-bought', specialty: 'Self' });
    const lopez = node('Prescriber', { id: 'lopez', name: 'Dr. Maria Lopez', specialty: 'Primary care' });
    const gj = node('Product', { name: 'Grapefruit juice' });
    const zocor = node('Product', { name: 'Zocor' });
    const g = node('Ingredient', { name: 'grapefruit juice' });
    const s = node('Ingredient', { name: 'simvastatin' });
    const cyp = node('Enzyme', { name: 'CYP3A', plain: 'Liver enzyme' });
    const r = toRoute(finding('enzyme', {
      nodes: [lopez, zocor, s, cyp, g, gj, self],
      rels: [rel(lopez, 'PRESCRIBED', zocor), rel(zocor, 'CONTAINS', s), rel(s, 'METABOLIZED_BY', cyp), rel(g, 'INHIBITS', cyp), rel(gj, 'CONTAINS', g), rel(self, 'PRESCRIBED', gj)],
    }));
    expect(r.branches.map((b) => [b.product, b.link])).toEqual([['Grapefruit juice', 'slows'], ['Zocor', 'cleared by']]);
    expect(r.hub).toMatchObject({ name: 'CYP3A', detail: 'Liver enzyme', kind: 'enzyme' });
  });

  it('duplicate: products meet at the shared ingredient', () => {
    const self = node('Prescriber', { id: 'self', name: 'Store-bought', specialty: 'Self' });
    const ty = node('Product', { name: 'Tylenol' });
    const ny = node('Product', { name: 'NyQuil' });
    const ac = node('Ingredient', { name: 'acetaminophen' });
    const r = toRoute(finding('duplicate', {
      nodes: [self, ty, ac, ny],
      rels: [rel(self, 'PRESCRIBED', ty), rel(ty, 'CONTAINS', ac), rel(self, 'PRESCRIBED', ny), rel(ny, 'CONTAINS', ac)],
    }));
    expect(r.hub.name).toBe('acetaminophen');
    expect(r.branches.map((b) => [b.product, b.ingredients, b.link])).toEqual([['Tylenol', [], 'contains'], ['NyQuil', [], 'contains']]);
  });

  it('can-have: an ingredient with no product becomes the candidate line', () => {
    const rao = node('Prescriber', { id: 'rao', name: 'Dr. Asha Rao', specialty: 'Cardiology' });
    const eliquis = node('Product', { name: 'Eliquis' });
    const apix = node('Ingredient', { name: 'apixaban' });
    const ibu = node('Ingredient', { name: 'ibuprofen' });
    const r = toRoute(finding('direct', {
      nodes: [ibu, apix, eliquis, rao],
      rels: [rel(ibu, 'INTERACTS_WITH', apix, { level: 'Major' }), rel(eliquis, 'CONTAINS', apix), rel(rao, 'PRESCRIBED', eliquis)],
    }, ['Advil', 'Eliquis']));
    expect(r.branches.map((b) => [b.doctorId, b.product, b.ingredients])).toEqual([['candidate', 'Advil', ['ibuprofen']], ['rao', 'Eliquis', ['apixaban']]]);
  });

  it('can-have duplicate: the candidate product gets its own line', () => {
    const self = node('Prescriber', { id: 'self', name: 'Store-bought', specialty: 'Self' });
    const pm = node('Product', { name: 'Advil PM' });
    const ibu = node('Ingredient', { name: 'ibuprofen' });
    const r = toRoute(finding('duplicate', { nodes: [self, pm, ibu], rels: [rel(self, 'PRESCRIBED', pm), rel(pm, 'CONTAINS', ibu)] }, ['Advil', 'Advil PM']));
    expect(r.hub.name).toBe('ibuprofen');
    expect(r.branches.map((b) => [b.doctorId, b.product, b.link])).toEqual([['candidate', 'Advil', 'contains'], ['self', 'Advil PM', 'contains']]);
  });

  it('can-have duplicate of a generic he already takes: one line, plain words', () => {
    const self = node('Prescriber', { id: 'self', name: 'Store-bought', specialty: 'Self' });
    const pm = node('Product', { name: 'Advil PM' });
    const ibu = node('Ingredient', { name: 'ibuprofen' });
    const f = finding('duplicate', { nodes: [self, pm, ibu], rels: [rel(self, 'PRESCRIBED', pm), rel(pm, 'CONTAINS', ibu)] }, ['ibuprofen', 'Advil PM']);
    const r = toRoute(f);
    expect(r.branches.map((b) => b.product)).toEqual(['Advil PM']);
    expect(headline(f, r)).toEqual({ big: 'He already takes ibuprofen', small: 'Advil PM contains ibuprofen. It is easy to take a double dose.' });
    const advil = { ...f, products: ['Advil', 'Advil PM'] };
    expect(headline(advil, toRoute(advil)).small).toBe('Advil and Advil PM both contain ibuprofen. It is easy to take a double dose.');
  });
});
