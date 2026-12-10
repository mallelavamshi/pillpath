// The caregiver's changes to the demo patient, kept on this device and replayed into the in-memory graph on load.
export type Edit =
  | { op: 'add'; product: string; prescriber: string; dose: string; generic?: string }
  | { op: 'remove'; product: string };

const KEY = 'pillpath.edits.v1';

export function loadEdits(): Edit[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Appends an edit; an earlier edit to the same product is dropped (the last one wins). */
export function recordEdit(e: Edit): void {
  const next = loadEdits().filter((x) => x.product !== e.product);
  next.push(e);
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function clearEdits(): void {
  localStorage.removeItem(KEY);
}
