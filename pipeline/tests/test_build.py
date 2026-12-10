import json, subprocess, shutil
from pathlib import Path
import pytest, relate

ROOT = Path(__file__).resolve().parents[2]
RL = ROOT / "data" / "pillpath.rl"


@pytest.fixture(scope="session")
def db(tmp_path_factory):
    from pipeline.build_graph import build
    out = tmp_path_factory.mktemp("g") / "pillpath.rl"
    build(out)
    conn = relate.connect(str(out), read_only=True)
    yield conn
    conn.close()


def q(db, cypher, **p):
    return db.execute(cypher, p).fetchall()


def test_ingredient_count(db):
    n = q(db, "MATCH (i:Ingredient) WHERE i.ddinter_id IS NOT NULL RETURN count(i) AS c")[0]["c"]
    assert n == 1971


def test_pair_stored_once(db):
    rows = q(db, "MATCH (a:Ingredient {name:'apixaban'})-[r:INTERACTS_WITH]-(b:Ingredient {name:'ibuprofen'}) RETURN r.level AS level")
    assert [r["level"] for r in rows] == ["Major"]


def test_brand_contains(db):
    def ings(name):
        return {r["n"] for r in q(db, "MATCH (:Product {name:$p})-[:CONTAINS]->(i) RETURN i.name AS n", p=name)}
    assert ings("Advil PM") == {"ibuprofen", "diphenhydramine"}
    assert ings("NyQuil Cold & Flu") == {"acetaminophen", "dextromethorphan", "doxylamine"}


def test_cyp_edges(db):
    assert q(db, "MATCH (:Ingredient {name:'grapefruit juice'})-[:INHIBITS]->(:Enzyme {name:'CYP3A'}) RETURN 1 AS x")
    assert q(db, "MATCH (:Ingredient {name:'simvastatin'})-[:METABOLIZED_BY]->(:Enzyme {name:'CYP3A'}) RETURN 1 AS x")


def test_demo_patient(db):
    demo = json.loads((ROOT / "data/curated/demo_patient.json").read_text())
    takes = {r["n"] for r in q(db, "MATCH (:Patient {id:'walter'})-[:TAKES]->(p:Product) RETURN p.name AS n")}
    assert takes == {m["product"] for m in demo["medicines"]} and len(takes) == 10
    for m in demo["medicines"]:
        rows = q(db, "MATCH (d:Prescriber)-[:PRESCRIBED {for_patient:'walter'}]->(:Product {name:$p}) RETURN d.id AS id", p=m["product"])
        assert [r["id"] for r in rows] == [m["prescriber"]]


def test_catalog_size(db):
    assert q(db, "MATCH (p:Product) RETURN count(p) AS c")[0]["c"] >= 150


def test_effects_have_sources(db):
    rows = q(db, "MATCH (:Ingredient)-[r:RAISES_RISK_OF]->(:Effect) RETURN r.source AS s")
    assert len(rows) >= 40 and all(r["s"] for r in rows)


def test_committed_store_is_json_codec():
    exe = shutil.which("relate")
    if not exe:
        pytest.skip("relate CLI not on PATH")
    out = subprocess.run([exe, "info", "--database", str(RL), "--json"], capture_output=True, text=True, check=True).stdout
    assert "json" in out.lower()
