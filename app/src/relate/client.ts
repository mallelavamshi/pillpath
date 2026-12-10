import { Q } from '../findings/queries';
import { clearEdits, loadEdits, recordEdit, type Edit } from './edits';
import type { Ok, Outgoing, Params, Progress, Request, Response, StoreMode } from './protocol';

export const PATIENT = 'walter';

type Pending = { resolve: (r: Ok) => void; reject: (e: Error) => void };
let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();
const listeners = new Set<(p: Progress) => void>();
let ready: Promise<StoreMode> | null = null;

function ensureWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<Response>) => {
    const r = e.data;
    if ('progress' in r) return listeners.forEach((l) => l(r.progress));
    const p = pending.get(r.id);
    if (!p) return;
    pending.delete(r.id);
    if (r.ok) p.resolve(r);
    else p.reject(new Error(r.error));
  };
  return worker;
}

function send(msg: Outgoing) {
  const id = nextId++;
  return new Promise<Ok>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ensureWorker().postMessage({ ...msg, id } as Request);
  });
}

async function apply(e: Edit): Promise<void> {
  if (e.op === 'remove') {
    await send({ type: 'query', cypher: Q.removeMedicine, params: { patient: PATIENT, product: e.product } });
    return;
  }
  if (e.generic) await send({ type: 'query', cypher: Q.addGeneric, params: { name: e.generic } });
  await send({ type: 'query', cypher: Q.addMedicine, params: { patient: PATIENT, product: e.product, prescriber: e.prescriber, dose: e.dose } });
}

export function onProgress(fn: (p: Progress) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Loads the graph once and replays this device's edits; later calls share the same promise. */
export function initGraph(): Promise<StoreMode> {
  const added = loadEdits().flatMap((e) => (e.op === 'add' ? [e.generic ? `ing:${e.generic}` : e.product] : []));
  ready ??= send({ type: 'init', base: new URL('.', location.href).href, products: added }).then(async (r) => {
    for (const e of loadEdits()) await apply(e).catch(() => undefined);
    return r.mode ?? 'memory';
  });
  return ready;
}

/** Every Cypher statement the app runs, for the "Relate in this tab" log judges see beside the phone. */
export type LogEntry = { seq: number; label: string; cypher: string; params?: Params; ms: number; rows: number; at: number };
const log: LogEntry[] = [];
let seq = 0;
const logListeners = new Set<(l: LogEntry[]) => void>();
export function onLog(fn: (l: LogEntry[]) => void): () => void {
  logListeners.add(fn);
  fn(log);
  return () => logListeners.delete(fn);
}
export function lastRun(cypher: string): LogEntry | undefined {
  return [...log].reverse().find((e) => e.cypher === cypher);
}
const labelOf = (cypher: string) => {
  const first = cypher.trim().split('\n')[0];
  return first.startsWith('//') ? first.replace(/^\/\/\s*(PillPath:\s*)?/, '').split(/[.:(]/)[0].trim() : first.slice(0, 48);
};

export async function query<T = Record<string, unknown>>(cypher: string, params?: Params): Promise<T[]> {
  await initGraph();
  const t = performance.now();
  const rows = ((await send({ type: 'query', cypher, params })).rows ?? []) as T[];
  log.push({ seq: ++seq, label: labelOf(cypher), cypher, params, ms: Math.round(performance.now() - t), rows: rows.length, at: Date.now() });
  if (log.length > 60) log.shift();
  logListeners.forEach((l) => l([...log]));
  return rows;
}

/** Adds a catalog product (id) or a generic ingredient (id 'ing:<name>') to the patient's list, and remembers it. */
export async function addMedicine(id: string, prescriber: string, dose: string): Promise<void> {
  await initGraph();
  const e: Edit = id.startsWith('ing:')
    ? { op: 'add', product: `generic-${id.slice(4).replace(/ /g, '-')}`, generic: id.slice(4), prescriber, dose }
    : { op: 'add', product: id, prescriber, dose };
  // Its interactions first, in case the background load has not reached them yet.
  await send({ type: 'ensure', products: [id] });
  await apply(e);
  recordEdit(e);
}

export async function removeMedicine(product: string): Promise<void> {
  await initGraph();
  const e: Edit = { op: 'remove', product };
  await apply(e);
  recordEdit(e);
}

/** Back to the demo patient as shipped in data/pillpath.rl. */
export async function resetDemo(): Promise<void> {
  await initGraph();
  clearEdits();
  await send({ type: 'reset' });
}
