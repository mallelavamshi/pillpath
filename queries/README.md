# PillPath queries

Every finding in the app is one of these Cypher files, run against `data/pillpath.rl` (the CLI and the tests) or its export `data/graph.json`, which the app loads into Relate on the device.
The app, the tests (`pipeline/tests/test_queries.py`) and you in the `relate` CLI run the same files.

PowerShell:

```powershell
Get-Content queries\01-direct.cypher -Raw | relate query -d data\pillpath.rl --read-only --param patient=walter
```

bash:

```bash
relate query -d data/pillpath.rl --read-only --param patient=walter < queries/01-direct.cypher
```

| File | What it finds | Params |
|---|---|---|
| `01-direct.cypher` | Two of his medicines interact (DDInter 2.0 severity) | `patient` |
| `02-enzyme.cypher` | A medicine, food or herb slows or speeds up the liver enzyme that clears others (FDA table) | `patient` |
| `03-stacked.cypher` | Two or more ingredients raise the same risk (bleeding, falls, …) | `patient` |
| `04-duplicate.cypher` | The same ingredient in two products | `patient` |
| `talk-to-whom.cypher` | Which two doctors (or the store shelf) need to talk, and about what | `patient` |
| `can-have.cypher` | "Can he have this?" without adding it | `patient`, `q` (exact lowercase name) |
| `search.cypher` | Product and generic name search | `q` |
| `medicines.cypher`, `doctors.cypher` | His list with who prescribed each; the doctors he sees | `patient` |
| `explore-neighborhood.cypher` | Every doctor, product and ingredient around him (the medicine map's ring) | `patient` |
| `explore-interactions.cypher` | Interactions among his own ingredients (the map's chords) | `patient` |
| `add-medicine.cypher`, `add-generic.cypher`, `remove-medicine.cypher` | Edits the app makes | see file |

Try: `--param q="st. john's wort"` with `can-have.cypher`.
