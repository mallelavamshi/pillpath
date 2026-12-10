# Spike notes (Task 1) — 2026-12-10

Versions: relate CLI 1.6.0, relate-db (Python) 1.6.0, @relate/relate-wasm 1.6.0.

Python: `db = relate.connect(path, read_only=False)`; `db.execute(cypher, params_dict).fetchall()` -> list of dicts.
Paths come back as relate.Path objects in Python; in WASM as an array alternating
`{kind:"node",id,labels,properties}` / `{kind:"relationship",id,type,start_node,end_node,properties}`.

Full DDInter graph: 1,971 Ingredient + 234,981 INTERACTS_WITH. Python build 4.4 s.
`relate clone --to-snapshot-format json dir x.rl` -> 24.5 MB, 1.7 MB gzipped.
CLI: `relate info --database x.rl` (not positional).

Browser (Chrome, Vite dev, Web Worker):
- init 75 ms; `RelateDb.open('opfs://spike')` works; first load via UNWIND batches of 20k: 5.8 s.
- reopen after reload: 2.4 s, data persisted. Direct path query 5–21 ms; 3-hop var-length 9–13 ms.
- **`RelateDb.openBundle` / `cloneBundle` are NOT in the released 1.6.0 npm package** (on main, ADR-0836, unreleased). No Rust toolchain here to build it.

Decisions:
- Full reference graph (no scoping needed).
- App: feature-detect `RelateDb.cloneBundle`; if present, clone `pillpath.rl` into OPFS. Otherwise
  load `graph.json` (exported from `data/pillpath.rl` at build time, committed) into `opfs://pillpath`
  once, with a setup screen; later opens reuse OPFS. If OPFS fails (e.g. WebView), in-memory `new RelateDb()` + same replay.
- Android WebView check deferred to Task 7 (fallback path already covers failure).
