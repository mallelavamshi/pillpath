# Devpost submission: PillPath

Copy each block into the matching Devpost field.

## Project name

PillPath

## Elevator pitch (200 characters max)

A caregiver's offline map of a senior's polypharmacy. Relate finds every risky combination as a graph path and shows which doctors need to talk. On the phone, no server, no AI.

## Try it out (links)

- Web app: https://pillpath.m-vamshikrishna22.workers.dev
- Android APK: https://github.com/mallelavamshi/pillpath/releases/latest
- Source code and Relate store: https://github.com/mallelavamshi/pillpath

## Video demo link

(paste the video link here once it is uploaded)

## Built with

Type each tag and press Enter:

Relate, Cypher, Neo4j, WebAssembly, TypeScript, React, Vite, Tailwind CSS, Capacitor, Android, Python, Web Workers,
Service Worker, Cloudflare Workers, SQLite, Vitest, pytest, Remotion, DDInter, RxNorm, FDA, Claude Code

## Image gallery

Upload in this order from [`gallery/`](gallery/) (all 1500x1000, 3:2). Captions:

1. `1-cover.png`: PillPath. Every medicine, every doctor, one picture.
2. `2-every-warning-is-a-path.png`: Grapefruit juice slows CYP3A. The screen draws the path Relate returned.
3. `3-today.png`: Ten things to raise with his doctors, from ten medicines, four doctors and the store shelf.
4. `4-doctors.png`: Which doctors need to talk, and a one-page visit sheet for each.
5. `5-can-he-take-this.png`: Can he take this? Answered on the phone, in airplane mode.
6. `6-medicine-map.png`: His medicine map. Each doctor is a line; every chord is a known interaction.
7. `7-relate-store.png`: The same Cypher on the committed store, data/pillpath.rl, with the Relate CLI.
8. `8-web-version.png`: The web version, with the Cypher behind each screen shown live beside the phone.

## About the project

### Inspiration

Older adults often see several specialists, and each one prescribes from their own corner. Add the sleep aid and
cold medicine bought off the shelf, and nobody holds the whole list. The family member who does hold it sees ten
brand names, not the fact that two of them share an ingredient or that breakfast grapefruit juice slows the enzyme
that clears five of them. The risk is in the connections between records no one sees together, which is exactly
what a graph is for.

The problem has a clinical name, polypharmacy, and its shape is many-to-many: one patient has many prescribers, one
product many ingredients, and one liver enzyme many medicines. In PillPath's FDA table, CYP3A alone clears 16
medicines and is slowed or sped up by 16 medicines, foods and herbs: 254 possible risky pairs behind a single node.

### What it does

PillPath follows one demo patient, Walter Hughes, 78: ten medicines from four doctors and the store shelf.

- **Today** lists what to raise with his doctors: serious interactions, liver-enzyme effects, risks that add up
  (bleeding, falls, serotonin, anticholinergic burden) and the same ingredient in two products.
- **Every finding is a path.** Open one and the app draws it: doctor, product, ingredient, the interaction or
  enzyme, and back out to the other product and the doctor who prescribed it.
- **Who needs to talk** names the two doctors (or the store shelf) whose prescriptions collide, and about what.
- **Visit sheets**: one printable page per doctor with his whole list and only the questions that involve that doctor.
- **Can he have this?** checks any medicine, brand, food, drink or supplement against everything he takes, before
  he takes it. St. John's wort: five serious problems. It says "nothing on record", never "safe".
- **His medicine map**: each doctor is a coloured line, his ingredients are the stops, and every chord across the
  middle is a known interaction.
- A caregiver can add or remove a medicine and every screen updates.

It works in airplane mode, needs no account, and nothing about the patient leaves the device.

### How we built it

- **Data pipeline (Python, `relate-db`)** builds one Relate graph from DDInter 2.0 (1,971 drugs, 234,981 rated
  interactions), the FDA table of enzyme substrates, inhibitors and inducers, FDA labels for shared risks, RxNorm
  brand names, and a curated table of foods, drinks and food rules with a source on every row. The result is the
  committed single-file store `data/pillpath.rl`: 1,975 ingredients, 234,996 interactions and 3,847 products.
- **Every screen is a Cypher query** in `queries/`. The same files run in the app, in the Python tests and from the
  `relate` CLI against the committed store.
- **The app** is React and TypeScript. `@relate/relate-wasm` runs Relate in a Web Worker, so the queries execute on
  the device. Capacitor packs the same web app, engine and graph into an Android APK.
- **The web version** runs the same app in a phone frame, beside a guide and a live log of every Cypher query it
  runs. A service worker makes it work offline after one visit.

### How it uses Relate

- **Mode:** single file, `data/pillpath.rl`.
- **Why this mode:** PillPath has to run where the caregiver is, with no server, often no signal, and a patient list
  that must never leave the device. A single file ships like SQLite but answers graph questions.
- **What the graph models:** Patient, Prescriber, Product, Ingredient, Enzyme and Effect nodes, connected by SEES,
  TAKES, PRESCRIBED, CONTAINS, INTERACTS_WITH, METABOLIZED_BY, INHIBITS, INDUCES and RAISES_RISK_OF.
- **Why the problem is a graph:** polypharmacy is many-to-many at every step: patient to prescribers, product to
  ingredients, ingredient to its interactions (a median of 191 in DDInter), and enzyme to the medicines it clears and
  the ones that change it. A table of pairs has to list CYP3A's 254 possible pairs one by one; the enzyme query
  (`queries/02-enzyme.cypher`) finds them by following two relationships through one node.
- **Relate features used:** multi-hop patterns (doctor to product to ingredient to ingredient, and back out to the
  other doctor), `CALL { ... UNION ... }` and `EXISTS { }` subqueries, relationship property filters
  (`{for_patient: $patient}`, interaction level, enzyme strength), parameters, `collect()` into per-doctor-pair issue
  lists, and Cypher writes for the caregiver's edits. Relate runs in four places: the CLI, Python, the browser
  (WebAssembly) and inside the Android app.
- **Why a graph and not SQLite:** `bench/sqlite_vs_relate.py` loads the same data into an indexed SQLite schema and
  asks both "which doctors need to talk". Both return the same 7 doctor pairs. In Relate the query *is* the path the
  app draws on screen; in SQL it is 19 joins, a flipped copy of the interaction table and a union of two enzyme
  tables (12 lines of Cypher against 44 of SQL, or 340 tokens against 486 counted fairly). Write-up:
  `docs/why-a-graph.md`.

### Challenges we ran into

- **Loading 235,000 interactions on a phone fast.** The app loads the patient's own part of the graph first (ready
  in about half a second on a recent Android phone), then streams the rest of the library in between queries.
  "Can he have this?" makes sure the item it needs is loaded before it asks.
- **In memory or on disk in the browser.** Relate's durable browser store (OPFS) saves the whole graph in the
  background, which paused queries for seconds. We keep Relate in memory and store only the caregiver's own edits,
  replayed as Cypher writes on the next visit.
- **Honest answers.** Absence of evidence is not safety. Every "no problem found" answer says what PillPath's
  sources cover and tells the caregiver to ask the pharmacist.

### Accomplishments that we're proud of

- The findings are real paths through real data. The demo patient's risks come out of DDInter and FDA tables, not a
  script.
- One graph runs unchanged in four places, and a fresh clone of the repo passes every step of the README.
- It works fully offline, on the web and on Android, with no AI model and no keys.

### What we learned

Questions like "who needs to talk" are short and readable as graph patterns and get long and fragile as joins.
Getting a path back, not just rows, is what let the app explain each warning instead of only stating it.

### What's next

- Import a real medicine list from a pharmacy label or a photo of the pill bottles.
- Share a visit sheet with the doctor's office.
- Open the `.rl` store directly in the browser once the Relate WebAssembly build supports it.

## AI tools used

- **Claude Code** (Anthropic, Claude Opus 5.5) wrote the code, the data pipeline, the tests, the README and this
  text with me, drafted the curated tables (foods, food rules, shared risks) with a source cited on each row, and
  edited the demo video.
- **Meta Muse** generated the app icon, the illustration on Today and the empty-state art.
- **Nothing in PillPath calls an AI model at run time.** Every answer is a Cypher query over published data.

## Not medical advice

PillPath helps a caregiver ask better questions. It does not replace a doctor or pharmacist.
