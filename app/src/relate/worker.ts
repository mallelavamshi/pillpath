/// <reference lib="webworker" />
// Runs Relate (WASM) off the main thread. The graph is the committed data/pillpath.rl, delivered to the browser as
// graph.json (an export of the same store; relate-wasm 1.6.0 cannot open .rl bytes yet) and loaded into an
// in-memory Relate database. In-memory on purpose: an OPFS store checkpoints the whole 235k-edge graph in the
// background, which stalls queries for seconds. The caregiver's own edits are kept on the device by the page
// (see edits.ts) and replayed after load.
//
// Load order, so the app is usable in about a second (inserts are slow while the browser is still optimizing the
// WebAssembly): every node except RxNorm brand products, the small relationship groups, and the INTERACTS_WITH
// edges between two of the patient's own ingredients, which is all Today's findings traverse. 'ensure' pulls in an
// item's interactions on demand, before a "Can he have this?" check or an added medicine. In the background, between
// queries: the brand products, then the other ~235k interactions.
import init, { RelateDb } from '@relate/relate-wasm';
import type { Params, Progress, Request, Response } from './protocol';

type Graph = {
  keys: Record<string, string>;
  nodes: Record<string, Record<string, unknown>[]>;
  props: Record<string, unknown>[];
  rels: Record<string, [string, string, number][]>;
};

const INTERACTS = 'Ingredient|INTERACTS_WITH|Ingredient';
const CHUNK = 2000;
/** The background stream waits this long after the last query, so screens fill in first. */
const IDLE_MS = 300;

let db: RelateDb | null = null;
let g: Graph | null = null;
let graphFetch: Promise<Graph> | null = null;
let engine: Promise<unknown> | null = null;
let base = '/';
let generation = 0;
let lastQuery = 0;
/** Per INTERACTS_WITH row: 1 once it is in the database. */
let loaded = new Uint8Array(0);
/** Ingredient name -> INTERACTS_WITH row numbers that touch it. */
let byIngredient = new Map<string, number[]>();
/** Product id -> ingredient names. */
let contains = new Map<string, string[]>();
/** Lowercase product name -> product id, for every product including deferred brands. */
let productByName = new Map<string, string>();
/** Brand products not written yet: id -> node properties. */
let deferred = new Map<string, Record<string, unknown>>();

const at = (file: string) => new URL(file, base).href;
const post = (r: Response) => (self as unknown as Worker).postMessage(r);
const progress = (p: Progress) => post({ id: -1, progress: p });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function run(cypher: string, params?: Params): unknown[] {
  if (!db) throw new Error('graph not open');
  const env = JSON.parse(db.execute(cypher, params ? JSON.stringify(params) : null));
  if (env.error) throw new Error(typeof env.error === 'string' ? env.error : JSON.stringify(env.error));
  return env.rows ?? [];
}

function relCypher(group: string, graph: Graph) {
  const [from, type, to] = group.split('|');
  return `UNWIND $rows AS r MATCH (a:${from} {${graph.keys[from]}: r.a}), (b:${to} {${graph.keys[to]}: r.b}) CREATE (a)-[x:${type}]->(b) SET x = r.p`;
}

/** Writes the given INTERACTS_WITH rows that are not in the database yet. */
function loadInteractions(rows: number[]) {
  const graph = g!;
  const all = graph.rels[INTERACTS] ?? [];
  const fresh = rows.filter((i) => !loaded[i]);
  for (let i = 0; i < fresh.length; i += 20000) {
    const part = fresh.slice(i, i + 20000);
    run(relCypher(INTERACTS, graph), { rows: part.map((k) => ({ a: all[k][0], b: all[k][1], p: graph.props[all[k][2]] ?? {} })) });
    part.forEach((k) => (loaded[k] = 1));
  }
}

/** Ingredient names for catalog product ids and 'ing:<name>' generics. */
function ingredientsOf(products: string[]): string[] {
  return products.flatMap((p) => (p.startsWith('ing:') ? [p.slice(4)] : contains.get(p) ?? []));
}

/** Writes deferred brand products (and what they contain) that are not in the database yet. */
function writeProducts(ids: string[]) {
  const rows = ids.filter((id) => deferred.has(id));
  if (!rows.length) return;
  run('UNWIND $rows AS r CREATE (n:Product) SET n = r', { rows: rows.map((id) => deferred.get(id)!) });
  const links = rows.flatMap((id) => (contains.get(id) ?? []).map((i) => ({ a: id, b: i, p: {} })));
  if (links.length) run(relCypher('Product|CONTAINS|Ingredient', g!), { rows: links });
  rows.forEach((id) => deferred.delete(id));
}

/** Makes sure these products exist and every interaction of their ingredients is loaded. `names` are what the
 * caregiver typed into "Can he have this?": a product name or a generic ingredient name, any case. */
function ensure(products: string[], names: string[] = []) {
  const ids = [...products];
  for (const n of names) {
    const id = productByName.get(n.toLowerCase());
    ids.push(id ?? `ing:${n.toLowerCase()}`);
  }
  writeProducts(ids);
  loadInteractions([...new Set(ingredientsOf(ids).flatMap((n) => byIngredient.get(n) ?? []))]);
}

async function load(extra: string[]): Promise<void> {
  const gen = ++generation;
  progress({ stage: 'engine', pct: 0 });
  // The engine compiles while the graph downloads.
  engine ??= init();
  graphFetch ??= fetch(at('graph.json')).then((r) => {
    if (!r.ok) throw new Error(`graph.json: ${r.status}`);
    return r.json() as Promise<Graph>;
  });
  await engine;
  progress({ stage: 'download', pct: 0 });
  const graph = (g = await graphFetch);
  db = new RelateDb();

  const inter = graph.rels[INTERACTS] ?? [];
  loaded = new Uint8Array(inter.length);
  byIngredient = new Map();
  inter.forEach(([a, b], i) => {
    for (const n of [a, b]) {
      const list = byIngredient.get(n);
      if (list) list.push(i);
      else byIngredient.set(n, [i]);
    }
  });
  contains = new Map();
  for (const [p, i] of graph.rels['Product|CONTAINS|Ingredient'] ?? []) {
    const list = contains.get(p);
    if (list) list.push(i);
    else contains.set(p, [i]);
  }
  productByName = new Map();
  deferred = new Map();
  for (const p of graph.nodes.Product ?? []) {
    productByName.set(String(p.name).toLowerCase(), String(p.id));
    if (p.kind === 'brand') deferred.set(String(p.id), p);
  }

  const steps: (() => void)[] = [];
  for (const [label, key] of Object.entries(graph.keys)) {
    steps.push(() => run(`CREATE INDEX ${label.toLowerCase()}_${key} IF NOT EXISTS FOR (n:${label}) ON (n.${key})`, {}));
    const rows = (graph.nodes[label] ?? []).filter((n) => !(label === 'Product' && deferred.has(String(n.id))));
    for (let i = 0; i < rows.length; i += 5000) steps.push(() => run(`UNWIND $rows AS r CREATE (n:${label}) SET n = r`, { rows: rows.slice(i, i + 5000) }));
  }
  for (const [group, all] of Object.entries(graph.rels)) {
    if (group === INTERACTS) continue;
    const rows = group === 'Product|CONTAINS|Ingredient' ? all.filter(([p]) => !deferred.has(p)) : all;
    for (let i = 0; i < rows.length; i += 20000)
      steps.push(() => run(relCypher(group, graph), { rows: rows.slice(i, i + 20000).map(([a, b, pi]) => ({ a, b, p: graph.props[pi] ?? {} })) }));
  }
  const taking = (graph.rels['Patient|TAKES|Product'] ?? []).map(([, p]) => p);
  const hot = new Set(ingredientsOf(taking));
  steps.push(() => loadInteractions(inter.flatMap(([a, b], i) => (hot.has(a) && hot.has(b) ? [i] : []))));
  // Medicines the caregiver added on this device: their products and all their interactions.
  if (extra.length) steps.push(() => ensure(extra));
  steps.forEach((step, i) => {
    step();
    progress({ stage: 'load', pct: Math.round(((i + 1) / steps.length) * 100) });
  });
  void loadRest(gen);
}

/** Streams the remaining interactions, yielding between chunks so queries are answered in milliseconds meanwhile. */
async function loadRest(gen: number) {
  const total = loaded.length;
  let next = 0;
  await sleep(1200);
  // Brand products first, so search knows every brand name within a second or two.
  while (gen === generation && deferred.size) {
    while (performance.now() - lastQuery < IDLE_MS) await sleep(IDLE_MS);
    if (gen !== generation) return;
    writeProducts([...deferred.keys()].slice(0, 600));
    await sleep(0);
  }
  while (gen === generation) {
    await sleep(0);
    while (performance.now() - lastQuery < IDLE_MS) await sleep(IDLE_MS);
    if (gen !== generation) return;
    const rows: number[] = [];
    while (next < total && rows.length < CHUNK) {
      if (!loaded[next]) rows.push(next);
      next++;
    }
    if (!rows.length) break;
    loadInteractions(rows);
    progress({ stage: 'rest', pct: Math.round((next / total) * 100) });
  }
  if (gen === generation) progress({ stage: 'complete', pct: 100, mode: 'memory' });
}

self.onmessage = async (e: MessageEvent<Request>) => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      base = m.base;
      await load(m.products ?? []);
      progress({ stage: 'ready', pct: 100, mode: 'memory' });
      post({ id: m.id, ok: true, mode: 'memory' });
    } else if (m.type === 'query') {
      lastQuery = performance.now();
      post({ id: m.id, ok: true, rows: run(m.cypher, m.params) });
    } else if (m.type === 'ensure') {
      ensure(m.products ?? [], m.names ?? []);
      post({ id: m.id, ok: true });
    } else if (m.type === 'reset') {
      generation++;
      db?.free();
      db = null;
      await load([]);
      progress({ stage: 'ready', pct: 100, mode: 'memory' });
      post({ id: m.id, ok: true });
    }
  } catch (err) {
    post({ id: m.id, ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
