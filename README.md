# PillPath

Every medicine, every doctor, one picture: PillPath finds the risky combinations in a senior's medicines as paths
through a **Relate** graph, and tells the family caregiver which doctors need to talk.

**[Watch the demo](https://www.youtube.com/watch?v=IwyojBP2LSM)** · **[Open the web app](https://pillpath.m-vamshikrishna22.workers.dev)** · **[Download the Android APK](https://github.com/mallelavamshi/pillpath/releases/latest)** · [Why a graph, not SQLite?](docs/why-a-graph.md)

<p>
<img src="docs/img/today.png" width="19%" alt="Today: 10 things to raise with his doctors">
<img src="docs/img/finding.png" width="19%" alt="A finding drawn as a path from Dr. Rao's Eliquis to the store-bought Advil PM">
<img src="docs/img/can-he.png" width="19%" alt="Can he have this? Tequila: 3 serious problems">
<img src="docs/img/visit-sheet.png" width="19%" alt="Dr. Rao's one-page visit sheet">
<img src="docs/img/map.png" width="19%" alt="His medicine map: each doctor a coloured line">
</p>

> **Not medical advice.** PillPath helps a caregiver ask better questions. It does not replace a doctor or pharmacist.

No AI model, no server, no API keys: every answer is a Cypher query against a Relate graph that runs on the device,
in the browser tab or inside the Android app, and keeps working offline.

**The problem has a name: polypharmacy.** One older adult, several prescribers, a store shelf and many medicines, and
the risk lives in the connections between them. It is many-to-many at every step: one product holds several
ingredients, the median ingredient interacts with 191 others in DDInter, and one liver enzyme ties many medicines
together. In PillPath's FDA table, CYP3A clears 16 medicines and is slowed or sped up by 16 medicines, foods and herbs:
254 possible risky pairs behind a single node. A table of pairs has to list each one; Relate finds them by following
two relationships ([`queries/02-enzyme.cypher`](queries/02-enzyme.cypher)).

## Use case

Walter Hughes is 78. He sees a cardiologist, a primary-care doctor, a urologist and an orthopedist, and buys his own
sleep aids and cold medicine. Each doctor sees their own prescriptions; **nobody sees the whole list**. His daughter
does, but a list of ten brand names doesn't tell her that:

- Dr. Rao's **Eliquis** and the store-bought **Advil PM** both raise his bleeding risk (apixaban + ibuprofen).
- His breakfast **grapefruit juice** slows the liver enzyme (CYP3A) that clears five of his prescriptions, from Eliquis to Zocor.
- **Advil PM**, **NyQuil** and Dr. Patel's **Ultram** all add to his risk of falls and drowsiness; swap Ultram for Dr. Kim's
  **Ditropan XL** and the three add up to confusion and memory trouble (anticholinergic burden).
- **Tylenol** and **NyQuil** both contain acetaminophen.

PillPath shows her each of these as a path, names the **two doctors (or the store shelf) whose prescriptions
collide**, prints a one-page **visit sheet** per doctor, and answers **"Can he have this?"** for any medicine, brand,
food, drink or supplement (try tequila, grapefruit, St. John's wort, kale or a brand name) before he takes it.

The relationships that matter are the ones no single record holds: who prescribed what, what each product
contains, and how those ingredients interact, act on the same liver enzyme, or add up to the same risk.

## How it uses Relate

- **Mode:** single file. The whole graph is [`data/pillpath.rl`](data/pillpath.rl) (about 30 MB).
- **Why this mode:** PillPath has to run where the caregiver is, with no server and often no signal, and the
  patient's list must never leave the device. A single file is the graph's unit of shipping: it is committed here
  for judges to inspect, the `relate` CLI and the Python tests open it directly, and the app carries the same graph
  inside the web page and the APK. It is SQLite's deployment model, with graph queries.
- **What the graph models:** a patient, the prescribers they see, the products each prescribed (or that were bought
  off the shelf), the ingredients in every product, and the published evidence linking ingredients: interactions,
  liver-enzyme effects and shared risks.

```mermaid
graph LR
  Patient -- SEES --> Prescriber
  Patient -- TAKES --> Product
  Prescriber -- PRESCRIBED --> Product
  Product -- CONTAINS --> Ingredient
  Ingredient -- INTERACTS_WITH --> Ingredient
  Ingredient -- INHIBITS / INDUCES --> Enzyme
  Ingredient -- METABOLIZED_BY --> Enzyme
  Ingredient -- RAISES_RISK_OF --> Effect
```

| Nodes | Count | | Relationships | Count |
|---|---:|---|---|---:|
| Ingredient | 1,975 | | INTERACTS_WITH | 234,996 |
| Product (112 prescription, 36 store-bought, 3 herbal, 3,474 RxNorm brands, 162 foods, 60 drinks) | 3,847 | | CONTAINS | 5,017 |
| Enzyme (CYP3A, CYP2D6, …) | 6 | | RAISES_RISK_OF | 112 |
| Effect (bleeding, falls, QT, …) | 9 | | METABOLIZED_BY / INHIBITS / INDUCES | 45 / 26 / 5 |
| Patient, Prescriber | 1, 5 | | SEES / TAKES / PRESCRIBED | 5 / 10 / 10 |

**Every screen is a Cypher query** in [`queries/`](queries/README.md), the same files the app, the tests and the CLI run:

| Screen | Query |
|---|---|
| Today: serious interactions | [`01-direct.cypher`](queries/01-direct.cypher) |
| Today: something slows or speeds up the liver enzyme that clears another | [`02-enzyme.cypher`](queries/02-enzyme.cypher) |
| Today: risks that add up | [`03-stacked.cypher`](queries/03-stacked.cypher) |
| Today: the same ingredient twice | [`04-duplicate.cypher`](queries/04-duplicate.cypher) |
| Who needs to talk | [`talk-to-whom.cypher`](queries/talk-to-whom.cypher) |
| Can he have this? | [`can-have.cypher`](queries/can-have.cypher) |
| His medicine map | [`explore-neighborhood.cypher`](queries/explore-neighborhood.cypher), [`explore-interactions.cypher`](queries/explore-interactions.cypher) |

A finding *is* a path. The "who needs to talk" query matches

```
(Dr. Rao)-[:PRESCRIBED]->(Eliquis)-[:CONTAINS]->(apixaban)-[:INTERACTS_WITH]-(ibuprofen)<-[:CONTAINS]-(Advil PM)<-[:PRESCRIBED]-(Store shelf)
```

and the app draws exactly that path on screen (second screenshot above).

**Where Relate runs**

| Where | How |
|---|---|
| CLI | `relate query -d data/pillpath.rl` against the committed store |
| Python | `relate-db` builds the store ([`pipeline/`](pipeline/)), and the tests and the SQLite comparison query it |
| Browser | `@relate/relate-wasm` 1.6.0 runs Relate as WebAssembly in a Web Worker, in this tab |
| Android | the same WebAssembly engine and graph, packed inside the APK; works in airplane mode |

In the browser and the APK, Relate runs in memory. The build that writes `data/pillpath.rl` also writes
[`data/graph.json`](data/graph.json) from the same database, and the app loads it into Relate on the device. Every
screen is then a Cypher query on it. In memory on purpose: Relate's durable browser store (OPFS) checkpoints the
whole graph in the background, which pauses queries for seconds. To be usable in about a second, the app loads the
patient's part of the graph first and streams the remaining 235,000 interactions in between queries. A caregiver's
edits (adding or removing a medicine) are Cypher writes, kept in the browser's local storage and replayed on the
next visit.

**Why not SQLite?** [`bench/sqlite_vs_relate.py`](bench/sqlite_vs_relate.py) loads the same data into an indexed
SQLite schema and asks both engines "which doctors need to talk", and both return the same 7 doctor pairs. In Relate
the query *is* the path the app draws on screen; in SQL it is 19 joins, a flipped copy of the interaction table and a
union of two enzyme tables (12 lines of Cypher against 44 of SQL, or 340 tokens against 486 counted fairly). Details
in [docs/why-a-graph.md](docs/why-a-graph.md).

## Setup and run

**1. No install:** open **https://pillpath.m-vamshikrishna22.workers.dev**. On a laptop the real app runs in a
phone frame, next to a short guide and a live log of every Cypher query (click one to read it). After one visit the
web app also works offline.

**2. Android:** download `PillPath.apk` from [Releases](https://github.com/mallelavamshi/pillpath/releases/latest),
install it (allow installs from your browser or file manager), then turn on airplane mode and open it.

**3. Query the committed store with the Relate CLI** ([install Relate 1.6](https://relatedb.ai)):

```bash
git clone https://github.com/mallelavamshi/pillpath && cd pillpath
relate query -d data/pillpath.rl --read-only --param patient=walter < queries/talk-to-whom.cypher
relate query -d data/pillpath.rl --read-only --param patient=walter --param q="grapefruit juice" < queries/can-have.cypher
```

PowerShell:

```powershell
Get-Content queries\01-direct.cypher -Raw | relate query -d data\pillpath.rl --read-only --param patient=walter
```

**4. Tests and the SQLite comparison** (Python 3.11+):

```bash
pip install relate-db==1.6.0 pytest
python -m pytest pipeline/tests -q
python bench/sqlite_vs_relate.py
```

`test_build` rebuilds the store from scratch, so it needs the `relate` CLI from step 3, and on a fresh clone it first
downloads the DDInter CSVs. The comparison writes its new timings into `docs/why-a-graph.md`, so git will show that
file as changed.

**5. Run the web app locally** (Node 20+):

```bash
cd app
npm ci
npm run dev      # http://localhost:5173
npm test
```

**6. Rebuild the store from the sources** (downloads the DDInter 2.0 CSVs into `data/raw/` on the first run; needs
the `relate` CLI on PATH):

```bash
python -m pipeline.build_graph       # writes data/pillpath.rl and data/graph.json
python -m pipeline.brands            # optional: refresh RxNorm brand names (data/curated/brands.csv)
```

**7. Build the APK** (JDK 21 and the Android SDK):

```bash
cd app && npm run build && npx cap sync android
cd android && ./gradlew assembleDebug   # app/build/outputs/apk/debug/app-debug.apk
```

## Where the data lives

| Path | What it is |
|---|---|
| [`data/pillpath.rl`](data/pillpath.rl) | **The persistent Relate store** (single file): the full graph, including the demo patient |
| [`data/graph.json`](data/graph.json) | Export of the same graph that the web app and the APK load into Relate |
| [`data/curated/`](data/curated/) | Hand-curated inputs: demo patient, product catalog, FDA enzyme table, shared-risk effects, foods and drinks, food interaction rules, RxNorm brands |
| [`queries/`](queries/README.md) | Every Cypher query the app runs |
| Browser local storage, key `pillpath.edits.v1` | A caregiver's own edits; they never leave the device |

### Data sources

- **Interactions:** DDInter 2.0 (Xiong et al., *Nucleic Acids Research* 2025), CC BY-NC-SA 4.0. 1,971 drugs, 234,981 pairs (rated Major, Moderate, Minor or Unknown).
- **Liver enzymes:** U.S. FDA, *Drug Development and Drug Interactions: Table of Substrates, Inhibitors and Inducers*.
- **Shared risks:** FDA prescribing information (warnings and adverse reactions), curated in [`data/curated/effects.csv`](data/curated/effects.csv).
- **Products and brands:** RxNorm, U.S. National Library of Medicine (RxNav API). This product uses publicly available data courtesy of the U.S. National Library of Medicine (NLM), National Institutes of Health, Department of Health and Human Services; NLM is not responsible for the product and does not endorse or recommend this or any other product.
- **Food rules not in DDInter** (tyramine, vitamin K, dietary calcium): FDA labels and NIH Office of Dietary Supplements, cited per row in [`data/curated/food_interactions.csv`](data/curated/food_interactions.csv).

PillPath says "no known interaction" only for what its sources cover, never "safe".

## AI tools used

- **Claude Code** (Anthropic, Claude Opus 5.5) wrote the code, the data pipeline, the tests and this README with me,
  and drafted the curated tables (foods, food rules, shared risks), each row citing its source.
- **Meta Muse** generated the app icon, the illustration on Today and the empty-state art.
- **Nothing in PillPath calls an AI model at run time.** Every answer is a Cypher query over published data.

## License

Code: [MIT](LICENSE). Data in `data/` is derived from DDInter 2.0 and shared under
[CC BY-NC-SA 4.0](LICENSE-DATA).
