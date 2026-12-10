/// <reference lib="webworker" />
// Runs Relate (WASM) off the main thread. The graph is the committed data/pillpath.rl, delivered to the browser as
// graph.json (an export of the same store; relate-wasm 1.6.0 cannot open .rl bytes yet) and loaded into an
// in-memory Relate database. In-memory on purpose: an OPFS store checkpoints the whole 235k-edge graph in the
// background, which stalls queries for seconds. The caregiver's own edits are kept on the device by the page
// (see edits.ts) and replayed after load.
import init, { RelateDb } from '@relate/relate-wasm';
import type { Params, Progress, Request, Response } from './protocol';

type Graph = {
  keys: Record<string, string>;
  nodes: Record<string, Record<string, unknown>[]>;
  props: Record<string, unknown>[];
  rels: Record<string, [string, string, number][]>;
};

let db: RelateDb | null = null;
let base = '/';
const at = (file: string) => new URL(file, base).href;
const post = (r: Response) => (self as unknown as Worker).postMessage(r);
const progress = (p: Progress) => post({ id: -1, progress: p });

function run(cypher: string, params?: Params): unknown[] {
  if (!db) throw new Error('graph not open');
  const env = JSON.parse(db.execute(cypher, params ? JSON.stringify(params) : null));
  if (env.error) throw new Error(typeof env.error === 'string' ? env.error : JSON.stringify(env.error));
  return env.rows ?? [];
}

async function load(): Promise<void> {
  progress({ stage: 'engine', pct: 0 });
  await init();
  db = new RelateDb();
  progress({ stage: 'download', pct: 0 });
  const r = await fetch(at('graph.json'));
  if (!r.ok) throw new Error(`graph.json: ${r.status}`);
  const g = (await r.json()) as Graph;
  const batches: [string, Params][] = [];
  for (const [label, key] of Object.entries(g.keys)) {
    batches.push([`CREATE INDEX ${label.toLowerCase()}_${key} IF NOT EXISTS FOR (n:${label}) ON (n.${key})`, {}]);
    const rows = g.nodes[label] ?? [];
    for (let i = 0; i < rows.length; i += 5000) batches.push([`UNWIND $rows AS r CREATE (n:${label}) SET n = r`, { rows: rows.slice(i, i + 5000) }]);
  }
  for (const [group, rows] of Object.entries(g.rels)) {
    const [from, type, to] = group.split('|');
    const cy = `UNWIND $rows AS r MATCH (a:${from} {${g.keys[from]}: r.a}), (b:${to} {${g.keys[to]}: r.b}) CREATE (a)-[x:${type}]->(b) SET x = r.p`;
    for (let i = 0; i < rows.length; i += 20000)
      batches.push([cy, { rows: rows.slice(i, i + 20000).map(([a, b, pi]) => ({ a, b, p: g.props[pi] ?? {} })) }]);
  }
  batches.forEach(([cy, p], i) => {
    run(cy, p);
    progress({ stage: 'load', pct: Math.round(((i + 1) / batches.length) * 100) });
  });
}

self.onmessage = async (e: MessageEvent<Request>) => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      base = m.base;
      await load();
      progress({ stage: 'ready', pct: 100, mode: 'memory' });
      post({ id: m.id, ok: true, mode: 'memory' });
    } else if (m.type === 'query') {
      post({ id: m.id, ok: true, rows: run(m.cypher, m.params) });
    } else if (m.type === 'reset') {
      db?.free();
      await load();
      progress({ stage: 'ready', pct: 100, mode: 'memory' });
      post({ id: m.id, ok: true });
    }
  } catch (err) {
    post({ id: m.id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
