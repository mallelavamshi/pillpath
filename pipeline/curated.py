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


def demo() -> dict:
    return json.loads((CURATED / "demo_patient.json").read_text(encoding="utf-8"))
