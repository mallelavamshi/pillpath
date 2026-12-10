# CareGuard — design

Date: 2026-12-10. Status: draft for approval.

## Intent

Win the **Relate by Neo4j Hackathon** ("Context, connected"). Submissions close **Fri Dec 11, 6:00 PM PST (8:00 PM CST)**. Judges (Neo4j staff) score out of 100:

| Criterion | Points | What it means for us |
|---|---|---|
| Relate and connected context | 30 | The graph must be the reason the app works, and judges must be able to run it and explore it easily. |
| Functionality and completeness | 25 | The core use case works end to end. |
| Usefulness | 20 | A real person with a real problem, shown clearly. |
| Documentation and reproducibility | 15 | The README follows their template and gets a judge to a result in minutes. |
| Creativity | 10 | Fresh against ~600 entries; at least four are already medication-safety checkers. |

The user has no personal tie to the idea; the goal is to win. Required: public GitHub repo tagged `relate` (+ `relate-neo4j-hackathon`), README answering "how and why Relate, which mode", a persistent Relate store committed in the repo, Relate actually running, a 1–2 minute demo video, a statement of AI tools used.

## The product

**CareGuard — one picture of all of a senior's medicines, across all their doctors.**

User: a family caregiver (e.g. a daughter caring for her 78-year-old father). He sees four specialists, takes ~8 prescriptions plus over-the-counter pills, herbal tea and grapefruit. No doctor sees the whole list.

1. **Care graph.** The caregiver enters (or opens the demo of) Dad's medicines and which doctor prescribed each. Brand products break down into active ingredients.
2. **What's dangerous and why.** Every warning shows its path, e.g. *Eliquis (Dr. Rao, cardiology) → apixaban ⟷ ibuprofen ← Advil PM (store-bought) → bleeding*. Also: enzyme-mediated interactions (*grapefruit → inhibits CYP3A4 → clears simvastatin*), stacked risks (*three medicines each raise fall risk*), duplicate ingredients (*Tylenol + NyQuil both contain acetaminophen*).
3. **Who needs to talk to whom** (the differentiator). Each finding names the prescribers whose prescriptions collide. A printable **doctor visit sheet** per doctor: "Bring this to Dr. Rao: 2 issues involving her prescriptions."
4. **"Can he have this?"** Type grapefruit juice, St. John's wort, Advil, NyQuil → instant answer with its path, offline.

Never say "safe". Say "No known interaction found in CareGuard's data — ask the pharmacist." "Not medical advice" is on every screen.

## Approaches considered

- **A. One web app (React + Relate WASM), also wrapped as an Android APK — chosen.** Judges click a link or `npm install && npm run dev`; the same build becomes an APK for the video (airplane mode proves on-device). Reuses the EverThere stack (Vite, React, Tailwind, Capacitor, Cloudflare static hosting).
- B. Python Streamlit + `relate-db`. Fastest, but generic-looking, no phone/offline story.
- C. Native Android (Kotlin + Relate C ABI). Most authentic, but no ready Android package; won't land in 33 hours.

## How it uses Relate

- **Mode: single file.** `data/careguard.rl`, committed. One portable file holds the reference graph and the demo patient; the same file is what the browser loads, what the CLI queries and what the MCP server serves.
- **Codec:** written with a **JSON checkpoint** (`relate clone --to-snapshot-format json`), because the wasm32 build reads JSON/Markdown checkpoints only. One file serves CLI, browser, APK and MCP.
- **Browser:** `@relate/relate-wasm` in a Web Worker. `RelateDb.cloneBundle(bytes, "opfs://careguard")` gives a writable on-device copy, so the caregiver's edits persist; "Reset demo" re-clones. If OPFS fails (e.g. in the Android WebView), fall back to `RelateDb.openBundle(bytes)` read-only plus the patient's edits replayed into an in-memory `RelateDb` — builder's call, but edits must work in the demo.
- **Findings are Cypher run at view time against the graph**, not precomputed in JS. Each finding card has a "Show the Cypher" toggle with the query and the returned path, so judges see Relate working.
- **CLI:** `queries/*.cypher` (one per finding type and a few explorations) with exact `relate` commands in the README.
- **MCP (stretch, high value):** `relate serve --database data/careguard.rl --mcp 7475` plus a Claude Desktop/Claude Code config snippet; a 10-second video clip of an agent asking "Can Walter take Advil PM?".

## Graph model

Nodes:
- `Patient {id, name, age}` — demo: Walter, 78.
- `Prescriber {id, name, specialty}` — e.g. Dr. Rao (cardiology), Dr. Kim (urology), Dr. Patel (orthopedics), Dr. Lopez (primary care); plus a `Self` pseudo-prescriber "Store-bought / self".
- `Product {id, name, kind: 'rx'|'otc'|'food'|'herb', rxcui?}` — Eliquis, Advil PM, NyQuil, grapefruit juice, St. John's wort…
- `Ingredient {id, name, ddinter_id, rxcui?}` — the DDInter drug vocabulary (1,971 drugs).
- `Enzyme {name}` — CYP3A, CYP2C9, CYP2C19, CYP2D6, CYP1A2, CYP2C8 (and P-gp if cheap).
- `Effect {name, plain}` — bleeding, falls/sedation, anticholinergic burden, high potassium, QT prolongation, serotonin syndrome, low blood pressure.

Relationships:
- `(Patient)-[:TAKES {dose, since}]->(Product)`
- `(Prescriber)-[:PRESCRIBED {for_patient}]->(Product)` (store-bought items link to `Self`)
- `(Product)-[:CONTAINS]->(Ingredient)` — RxNorm brand → ingredients; foods/herbs map to an ingredient node where DDInter has one, else stand alone.
- `(Ingredient)-[:INTERACTS_WITH {level: Major|Moderate|Minor|Unknown, source:'DDInter 2.0'}]->(Ingredient)` — undirected in meaning; stored once per pair.
- `(Ingredient|Product)-[:INHIBITS {strength}]->(Enzyme)`, `-[:INDUCES {strength}]->`, `(Ingredient)-[:METABOLIZED_BY {sensitivity}]->(Enzyme)` — from the FDA table.
- `(Ingredient)-[:RAISES_RISK_OF {source}]->(Effect)` — small curated list with a source column.

Finding types (each a Cypher query returning a path, severity, and the prescribers involved):
1. Direct interaction (DDInter level).
2. Enzyme-mediated (inhibitor/inducer + substrate through an `Enzyme`), including foods and herbs.
3. Stacked risk (≥2 of the patient's ingredients → same `Effect`).
4. Duplicate ingredient (two products → same `Ingredient`).
Severity ordering: Major > enzyme strong > stacked (3+) > Moderate > others.

## Data sources and licensing

- **DDInter 2.0** CSVs (all ATC files A–V; 1,971 drugs, ~235k pairs, severity only) — **CC BY-NC-SA 4.0**: credit in app and README; derived data under the same license (`LICENSE-DATA`). Code is MIT.
- **FDA "Drug Development and Drug Interactions: Table of Substrates, Inhibitors and Inducers"** — US government, public domain; hand-curated into `data/curated/cyp.csv` with source notes (includes grapefruit juice, St. John's wort).
- **RxNorm via RxNav API** (NLM, no key) — brand/OTC → ingredients, fetched at build time and cached into `data/curated/products.csv` so the build is offline-reproducible.
- **Effects** — curated `data/curated/effects.csv` (educational, each row with a source such as FDA labeling); small and conservative.
- Raw DDInter files are downloaded by the build script, not necessarily committed; the committed `.rl` is the source of truth judges inspect.
- **Browser size budget:** if the full reference graph makes the `.rl` too large for a snappy page load (target: < ~15 MB gzipped, opens in < 3 s on a laptop), scope the reference graph to ingredients common in older adults (a few hundred) and say so in the README. Builder's call after measuring.

## Surfaces and screens

Web app (also the APK), phone-first, polished, warm "caregiver" look; desktop shows the phone-sized app with a short guide beside it (as EverThere did):
1. **Today** — Walter's card, count of issues, findings ranked by severity.
2. **Finding detail** — plain-language explanation, the path drawn as a small graph, prescribers involved, "Show the Cypher".
3. **Medicines** — grouped by doctor; add/remove a medicine (search over Product + Ingredient names); edits re-run findings.
4. **Can he have this?** — search box, instant verdict with path.
5. **Doctor visit sheet** — per prescriber, printable.
6. **Graph explorer** — the patient's neighborhood drawn interactively (library is builder's call), with a Cypher console for judges.

Hosting: Cloudflare Workers static assets (`careguard` on workers.dev), like `everthere-web`. APK: Capacitor Android, sideloaded on the user's phone for filming; also attached to a GitHub release.

## Assets and demo

- Images (app icon, hero illustration of caregiver and father, empty states) generated with **Meta Muse** (key `META_API_KEY` in `C:\Users\91830\Documents\Everthere\.env`; never committed or printed).
- Demo video 1:30–2:00: caregiver story → findings with paths → doctor sheet → "Can he have this?" in airplane mode on the phone → "Show the Cypher" / CLI → (MCP clip). Screen recordings plus a Remotion edit like EverThere's.

## Constraints

- 33 hours total; leave the last ~4 hours for README, video and Devpost.
- No secrets in the repo. No real patient data. Repo stays public with the `relate` topic through Dec 17.
- Windows dev machine; Android SDK at `V:\android-sdk`.
- AI use (Claude Code, Meta Muse) disclosed on Devpost.

## Goals / non-goals / anti-goals

- Goals: the four finding types working on the demo patient and on edits; path + prescribers on every finding; judge can open the live link or run locally in < 5 minutes; CLI queries in README; video.
- Non-goals: accounts, cloud sync, iOS, multiple patients UI, mechanism text for every pair, clinical completeness.
- Anti-goals: ever telling a user a combination is "safe"; findings computed in JS with the graph as decoration; a setup judges can't run without asking.

## Decisions after the builder check (planner's calls unless marked)

- **Go/no-go spike first (≤ 1 hour), before anything else.** Prove in a browser page: `@relate/relate-wasm` opens a JSON-checkpoint `.rl` of the planned size, returns paths from a 3-hop variable-length Cypher query, and runs in the Android WebView. Fallback order if something fails: (1) scope the reference graph down; (2) in the APK, use `openBundle` read-only + in-memory edits; (3) last resort, the app talks to `@relate/relate` (Node) in a tiny local server started by the same `npm run dev`, keeping "runs locally, no cloud". Streamlit is not a fallback.
- **Cut order when time runs short (first cut first):** MCP clip → Cypher console in the graph explorer (keep "Show the Cypher" on findings) → interactive graph explorer (keep the small path drawing on findings) → Remotion polish (plain screen-recording edit instead) → extra Meta Muse art (keep the icon). Never cut: the four finding types, prescribers on findings, doctor visit sheet, "Can he have this?", live web link, committed `.rl`, README, the APK airplane-mode shot.
- **Catalog:** ~150 common brand/OTC products used by older adults plus a handful of foods and herbs, resolved through RxNav **at build time** and cached in `data/curated/products.csv`. Search also covers all DDInter ingredient (generic) names. No network calls at runtime.
- **Freeze:** feature freeze Dec 11, 2:00 PM CST; then APK, filming, README, video, submission.
- **The user's part (decided by the user):** only submitting on Devpost from their account. The video uses on-screen captions and music, no voiceover. Claude builds, sideloads the APK over adb, records the phone screen with `adb screenrecord`, edits the video, writes the README and the Devpost text, and creates, tags and releases the GitHub repo.

## Left to the builder

Graph visualization library; exact Cypher; exact curated rows (kept small and sourced); visual design details within the warm, polished brief; OPFS vs fallback; whether the reference graph is full or scoped (after measuring); repo layout.
