"""Hand-curated, sourced CSVs in data/curated/."""
import csv
import json
from pathlib import Path

CURATED = Path(__file__).resolve().parents[1] / "data" / "curated"


def rows(name: str) -> list[dict]:
    with open(CURATED / name, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def products() -> list[dict]:
    out = []
    for r in rows("products.csv"):
        r["ingredients"] = [i.strip() for i in r["ingredients"].split(";") if i.strip()]
        out.append(r)
    return out


def slug(name: str) -> str:
    return "".join(c if c.isalnum() else "-" for c in name.lower()).strip("-").replace("--", "-")


def foods() -> list[dict]:
    """Foods and drinks as products. Constituents are DDInter ingredients (ethanol, caffeine) or curated food
    ingredients (tyramine, vitamin k); a food with none is still a known item with no recorded interaction."""
    return [
        {"product_id": "food-" + slug(r["name"]), "name": r["name"], "kind": r["kind"], "rxcui": "",
         "ingredients": [i.strip() for i in r["constituents"].split(";") if i.strip()], "source": r["source"]}
        for r in rows("foods.csv")
    ]


def brands() -> list[dict]:
    """RxNorm brand names (pipeline/brands.py) as products; empty if not fetched yet."""
    if not (CURATED / "brands.csv").exists():
        return []
    return [
        {"product_id": "brand-" + slug(r["brand"]), "name": r["brand"], "kind": "brand", "rxcui": "",
         "ingredients": [i for i in r["ingredients"].split(";") if i]}
        for r in rows("brands.csv")
    ]


def demo() -> dict:
    return json.loads((CURATED / "demo_patient.json").read_text(encoding="utf-8"))
