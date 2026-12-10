"""Build data/pillpath.rl (single-file Relate store, JSON snapshot codec) and app/public/graph.json.

Run: python -m pipeline.build_graph
Needs the `relate` CLI on PATH (or at the default Windows install path) for the final clone.
"""
import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

import relate

from pipeline import curated, ddinter

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "pillpath.rl"
EXPORT = ROOT / "data" / "graph.json"

# Unique key per label: used for indexes, the browser export and the app.
KEYS = {"Ingredient": "name", "Product": "id", "Enzyme": "name", "Effect": "name", "Patient": "id", "Prescriber": "id"}
ENZYME_INFO = {
    "CYP3A": "Liver enzyme that clears about half of all medicines.",
    "CYP2D6": "Liver enzyme that clears or activates many heart, pain and mood medicines.",
    "CYP2C9": "Liver enzyme that clears warfarin, some painkillers and diabetes pills.",
    "CYP2C19": "Liver enzyme that activates clopidogrel and clears stomach-acid pills.",
    "CYP1A2": "Liver enzyme that clears caffeine, tizanidine and theophylline.",
    "CYP2C8": "Liver enzyme that clears some diabetes medicines.",
}


def relate_exe() -> str:
    exe = shutil.which("relate") or str(Path(os.environ.get("LOCALAPPDATA", "")) / "Programs/relate/relate.exe")
    if not Path(exe).exists():
        raise SystemExit("relate CLI not found: install from https://relatedb.ai")
    return exe


def batched(db, cypher: str, rows: list[dict], size: int = 20000) -> None:
    for i in range(0, len(rows), size):
        db.execute(cypher, {"rows": rows[i : i + size]})


def load(db) -> None:
    ddinter.download(RAW)  # fetches the DDInter 2.0 CSVs into data/raw on the first run
    drugs, pairs = ddinter.load(RAW)
    for label, key in KEYS.items():
        db.execute(f"CREATE INDEX {label.lower()}_{key} IF NOT EXISTS FOR (n:{label}) ON (n.{key})")

    cyp = curated.rows("cyp.csv")
    effects = curated.rows("effects.csv")
    food_rules = curated.rows("food_interactions.csv")
    food_ings = {r["a"] for r in food_rules}
    products = curated.products()
    # Foods and RxNorm brands fill in around the hand-checked catalog; the catalog wins on a name clash.
    taken = {p["name"].lower() for p in products}
    taken_ids = {p["product_id"] for p in products}
    for p in curated.foods() + curated.brands():
        p["ingredients"] = [i for i in p["ingredients"] if i in drugs or i in food_ings or p["kind"] != "brand"]
        if p["name"].lower() in taken or p["product_id"] in taken_ids or (p["kind"] == "brand" and not p["ingredients"]):
            continue
        taken.add(p["name"].lower())
        taken_ids.add(p["product_id"])
        products.append(p)
    ids = [p["product_id"] for p in products]
    if len(ids) != len(set(ids)):
        raise ValueError("duplicate product ids")
    extra = ({r["name"] for r in cyp} | {r["ingredient"] for r in effects} | {i for p in products for i in p["ingredients"]}
             | food_ings | {r["b"] for r in food_rules})
    missing = sorted(extra - drugs.keys())
    # Only non-drug items may live outside DDInter's vocabulary.
    allowed_outside = {"grapefruit juice"} | food_ings
    unknown = [m for m in missing if m not in allowed_outside]
    if unknown:
        raise ValueError(f"names not in DDInter: {unknown}")

    ing = [{"name": n, "ddinter_id": i} for n, i in drugs.items()] + [{"name": m, "ddinter_id": None} for m in missing]
    batched(db, "UNWIND $rows AS r CREATE (:Ingredient {name: r.name, ddinter_id: r.ddinter_id})", ing)
    batched(
        db,
        "UNWIND $rows AS r MATCH (a:Ingredient {name: r.a}), (b:Ingredient {name: r.b}) "
        "CREATE (a)-[:INTERACTS_WITH {level: r.level, source: 'DDInter 2.0'}]->(b)",
        [{"a": a, "b": b, "level": l} for (a, b), l in pairs.items()],
    )
    # Food rules that DDInter has no vocabulary for, each citing its FDA or NIH source.
    db.execute(
        "UNWIND $rows AS r MATCH (a:Ingredient {name: r.a}), (b:Ingredient {name: r.b}) "
        "CREATE (a)-[:INTERACTS_WITH {level: r.level, source: r.source}]->(b)",
        {"rows": food_rules},
    )

    db.execute("UNWIND $rows AS r CREATE (:Enzyme {name: r.name, plain: r.plain})",
               {"rows": [{"name": k, "plain": v} for k, v in ENZYME_INFO.items()]})
    for rel in ("INHIBITS", "INDUCES", "METABOLIZED_BY"):
        prop = "sensitivity" if rel == "METABOLIZED_BY" else "strength"
        db.execute(
            f"UNWIND $rows AS r MATCH (i:Ingredient {{name: r.name}}), (e:Enzyme {{name: r.enzyme}}) "
            f"CREATE (i)-[:{rel} {{{prop}: r.strength, source: r.source}}]->(e)",
            {"rows": [r for r in cyp if r["relation"] == rel]},
        )

    db.execute("UNWIND $rows AS r CREATE (:Effect {name: r.effect, plain: r.plain})", {"rows": curated.rows("effect_info.csv")})
    db.execute(
        "UNWIND $rows AS r MATCH (i:Ingredient {name: r.ingredient}), (e:Effect {name: r.effect}) "
        "CREATE (i)-[:RAISES_RISK_OF {source: r.source}]->(e)",
        {"rows": effects},
    )

    batched(
        db,
        "UNWIND $rows AS r CREATE (p:Product {id: r.product_id, name: r.name, kind: r.kind, rxcui: r.rxcui}) "
        "WITH p, r UNWIND r.ingredients AS n MATCH (i:Ingredient {name: n}) CREATE (p)-[:CONTAINS]->(i)",
        [{k: p[k] for k in ("product_id", "name", "kind", "rxcui", "ingredients")} for p in products],
        size=2000,
    )

    demo = curated.demo()
    db.execute("CREATE (:Patient {id: $id, name: $name, age: $age})", demo["patient"])
    db.execute("UNWIND $rows AS r CREATE (:Prescriber {id: r.id, name: r.name, specialty: r.specialty})", {"rows": demo["prescribers"]})
    db.execute(
        "UNWIND $rows AS r MATCH (pt:Patient {id: $pid}), (p:Product {name: r.product}), (d:Prescriber {id: r.prescriber}) "
        "CREATE (pt)-[:SEES]->(d) WITH pt, p, d, r "
        "CREATE (pt)-[:TAKES {dose: r.dose}]->(p), (d)-[:PRESCRIBED {for_patient: $pid}]->(p)",
        {"rows": demo["medicines"], "pid": demo["patient"]["id"]},
    )
    # SEES once per prescriber
    db.execute("MATCH (pt:Patient)-[s:SEES]->(d) WITH pt, d, collect(s) AS ss UNWIND ss[1..] AS extra DELETE extra")


def export(db, path: Path) -> None:
    """Compact JSON the browser replays into its on-device Relate store (see spike/NOTES.md)."""
    nodes = {}
    for label, key in KEYS.items():
        nodes[label] = [r["p"] for r in db.execute(f"MATCH (n:{label}) RETURN properties(n) AS p ORDER BY n.{key}").fetchall()]
    rels: dict[str, list] = {}
    props: list[dict] = []  # distinct relationship property maps, referenced by index
    seen: dict[str, int] = {}
    for r in db.execute(
        "MATCH (a)-[r]->(b) RETURN labels(a)[0] AS fa, type(r) AS t, labels(b)[0] AS fb, "
        "CASE labels(a)[0] WHEN 'Product' THEN a.id WHEN 'Patient' THEN a.id WHEN 'Prescriber' THEN a.id ELSE a.name END AS a, "
        "CASE labels(b)[0] WHEN 'Product' THEN b.id WHEN 'Patient' THEN b.id WHEN 'Prescriber' THEN b.id ELSE b.name END AS b, "
        "properties(r) AS p"
    ).fetchall():
        k = json.dumps(r["p"] or {}, sort_keys=True)
        if k not in seen:
            seen[k] = len(props)
            props.append(r["p"] or {})
        rels.setdefault(f"{r['fa']}|{r['t']}|{r['fb']}", []).append([r["a"], r["b"], seen[k]])
    path.write_text(json.dumps({"keys": KEYS, "nodes": nodes, "props": props, "rels": rels}, separators=(",", ":")), encoding="utf-8")


def build(out: Path = OUT, export_to: Path | None = None) -> Path:
    with tempfile.TemporaryDirectory() as tmp:
        store = Path(tmp) / "store"
        db = relate.connect(str(store))
        load(db)
        if export_to:
            export(db, export_to)
        db.close()
        if out.exists():
            out.unlink()
        subprocess.run([relate_exe(), "clone", "--to-snapshot-format", "json", str(store), str(out)], check=True, capture_output=True)
    return out


if __name__ == "__main__":
    p = build(OUT, EXPORT)
    print(f"wrote {p} ({p.stat().st_size // 1024} KB) and {EXPORT} ({EXPORT.stat().st_size // 1024} KB)")
