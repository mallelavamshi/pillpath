import { beforeEach, describe, expect, it } from 'vitest';
import { clearEdits, loadEdits, recordEdit } from '../src/relate/edits';

beforeEach(() => localStorage.clear());

describe('edit log', () => {
  it('starts empty', () => expect(loadEdits()).toEqual([]));
  it('keeps adds and removes in order', () => {
    recordEdit({ op: 'add', product: 'aleve', prescriber: 'self', dose: '' });
    recordEdit({ op: 'remove', product: 'zocor' });
    expect(loadEdits().map((e) => `${e.op}:${e.product}`)).toEqual(['add:aleve', 'remove:zocor']);
  });
  it('keeps only the last edit per product', () => {
    recordEdit({ op: 'add', product: 'aleve', prescriber: 'self', dose: '' });
    recordEdit({ op: 'remove', product: 'aleve' });
    expect(loadEdits()).toEqual([{ op: 'remove', product: 'aleve' }]);
  });
  it('survives a corrupt store', () => {
    localStorage.setItem('pillpath.edits.v1', '{not json');
    expect(loadEdits()).toEqual([]);
  });
  it('clears', () => {
    recordEdit({ op: 'remove', product: 'zocor' });
    clearEdits();
    expect(loadEdits()).toEqual([]);
  });
});
