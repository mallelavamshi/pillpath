import shutil
from pathlib import Path
import pytest, relate

ROOT = Path(__file__).resolve().parents[2]
Q = ROOT / "queries"
COLS = {"kind", "severity", "title", "path", "products", "prescribers"}


@pytest.fixture(scope="module")
def db():
    conn = relate.connect(str(ROOT / "data/pillpath.rl"), read_only=True)
    yield conn
    conn.close()


def run(db, name, **params):
    params.setdefault("patient", "walter")
    return db.execute((Q / name).read_text(encoding="utf-8"), params).fetchall()


def paths(row):
    p = row["path"]
    return p if isinstance(p, list) else [p]


def names_on(row, label):
    return {n["name"] for p in paths(row) for n in p.nodes if label in n.labels}


def docs(row):
    return {d["name"] for d in row["prescribers"]}


def test_direct(db):
    rows = run(db, "01-direct.cypher")
    assert rows and set(rows[0]) >= COLS
    pairs = {frozenset(names_on(r, "Ingredient")): r for r in rows}
    for a, b in [("apixaban", "ibuprofen"), ("amlodipine", "simvastatin"), ("sertraline", "tramadol")]:
        r = pairs[frozenset({a, b})]
        assert r["kind"] == "direct" and r["severity"] == "major"
    assert docs(pairs[frozenset({"amlodipine", "simvastatin"})]) == {"Dr. Asha Rao", "Dr. Maria Lopez"}


def test_direct_both_directions(db):
    rows = run(db, "01-direct.cypher")
    keys = [frozenset(names_on(r, "Ingredient")) for r in rows]
    assert len(keys) == len(set(keys))


def test_enzyme(db):
    rows = run(db, "02-enzyme.cypher")
    hit = [r for r in rows if {"Grapefruit juice", "Zocor"} <= set(r["products"])]
    assert hit and "CYP3A" in names_on(hit[0], "Enzyme") and hit[0]["severity"] == "strong"


def test_stacked(db):
    rows = {next(iter(names_on(r, "Effect"))): r for r in run(db, "03-stacked.cypher")}
    assert {"apixaban", "ibuprofen", "sertraline"} <= names_on(rows["Bleeding"], "Ingredient")
    assert names_on(rows["Anticholinergic burden"], "Ingredient") == {"oxybutynin", "diphenhydramine", "doxylamine"}
    assert rows["Anticholinergic burden"]["severity"] == "stacked"


def test_duplicate(db):
    rows = run(db, "04-duplicate.cypher")
    assert len(rows) == 1
    assert names_on(rows[0], "Ingredient") == {"acetaminophen"}
    assert set(rows[0]["products"]) == {"Tylenol Extra Strength", "NyQuil Cold & Flu"}


def test_no_duplicates_after_readd(tmp_path):
    copy = tmp_path / "copy.rl"
    shutil.copy(ROOT / "data/pillpath.rl", copy)
    conn = relate.connect(str(copy))
    before = len(run(conn, "01-direct.cypher"))
    conn.execute((Q / "add-medicine.cypher").read_text(), {"patient": "walter", "product": "advil-pm", "prescriber": "self", "dose": ""})
    assert len(run(conn, "01-direct.cypher")) == before
    assert conn.execute("MATCH (:Patient {id:'walter'})-[t:TAKES]->(:Product {id:'advil-pm'}) RETURN count(t) AS c").fetchall()[0]["c"] == 1
    conn.close()


def test_can_have(db):
    rows = run(db, "can-have.cypher", q="st. john's wort")
    assert any(r["kind"] == "enzyme" for r in rows)
    assert run(db, "can-have.cypher", q="zzzz") == []


def test_can_have_advil(db):
    rows = run(db, "can-have.cypher", q="advil")
    assert any(r["kind"] == "direct" and {"apixaban", "ibuprofen"} <= names_on(r, "Ingredient") for r in rows)


def test_can_have_something_he_already_takes_is_not_checked_against_itself(db):
    for q in ["grapefruit juice", "advil pm"]:
        for r in run(db, "can-have.cypher", q=q):
            assert all(p.lower() != q for p in r["products"][1:]), (q, r["title"])
    # A generic he already takes in a product is still worth saying.
    assert any(r["kind"] == "duplicate" for r in run(db, "can-have.cypher", q="ibuprofen"))


def test_search(db):
    rows = run(db, "search.cypher", q="tylenol")
    assert {"Tylenol", "Tylenol PM"} <= {r["name"] for r in rows}
    assert run(db, "search.cypher", q="zzzz") == []


def test_talk_to_whom(db):
    rows = run(db, "talk-to-whom.cypher")
    pairs = {frozenset((r["doctor_a"], r["doctor_b"])) for r in rows}
    assert frozenset(("Dr. Asha Rao", "Dr. Maria Lopez")) in pairs
    assert frozenset(("Dr. Maria Lopez", "Dr. Ken Patel")) in pairs


def test_direct_explains_shared_risk(db):
    rows = run(db, "01-direct.cypher")
    r = next(r for r in rows if names_on(r, "Ingredient") == {"apixaban", "ibuprofen"})
    assert "Bleeding" in r["why"]
    assert {d["id"] for d in r["prescribers"]} == {"rao", "self"}


def test_medicines_and_doctors(db):
    meds = {r["name"]: r for r in run(db, "medicines.cypher")}
    assert len(meds) == 10 and meds["Advil PM"]["doctor"] == "self"
    assert set(meds["NyQuil Cold & Flu"]["ingredients"]) == {"acetaminophen", "dextromethorphan", "doxylamine"}
    docs = run(db, "doctors.cypher")
    assert [d["id"] for d in docs][-1] == "self" and docs[0]["patient"] == "Walter Hughes"


def test_foods_and_drinks(db):
    # A drink resolves to its active constituent, so tequila meets his tramadol through ethanol.
    tequila = run(db, "can-have.cypher", patient="walter", q="tequila")
    assert any("ethanol and tramadol" in r["title"] for r in tequila)
    # An everyday fruit is a known item with nothing recorded against his list: zero rows, not "unknown".
    assert run(db, "can-have.cypher", patient="walter", q="plum") == []
    assert [r["kind"] for r in run(db, "search.cypher", q="plum")][:1] == ["food"]


def test_food_rules_cite_sources(db):
    rows = db.execute(
        "MATCH (:Product {name: 'Kale'})-[:CONTAINS]->(k:Ingredient)-[r:INTERACTS_WITH]-(:Ingredient {name: 'warfarin'}) "
        "RETURN k.name AS k, r.level AS level, r.source AS source"
    ).fetchall()
    assert rows and rows[0]["k"] == "vitamin k" and "Coumadin" in rows[0]["source"]
    cheese = run(db, "search.cypher", q="cheddar")
    assert any("tyramine" in r["ingredients"] for r in cheese)


def test_brand_names(db):
    hits = {r["name"]: r for r in run(db, "search.cypher", q="lipitor")}
    assert hits["Lipitor"]["ingredients"] == ["atorvastatin"]
