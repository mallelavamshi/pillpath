"""Fill RxNorm ids for products.csv from the NLM RxNav API (no key). Run: python -m pipeline.rxnav --refresh
The result is cached in data/curated/products.csv, so building the graph never needs the network for this."""
import csv, json, sys, time, urllib.parse, urllib.request
from pipeline.curated import CURATED

API = "https://rxnav.nlm.nih.gov/REST"


def get(path: str) -> dict:
    with urllib.request.urlopen(f"{API}/{path}", timeout=20) as r:
        return json.load(r)


def lookup(name: str) -> tuple[str, list[str]]:
    ids = get("rxcui.json?" + urllib.parse.urlencode({"name": name, "search": 2})).get("idGroup", {}).get("rxnormId") or []
    if not ids:
        return "", []
    rel = get(f"rxcui/{ids[0]}/related.json?tty=IN")
    ings = [c["name"].lower() for g in rel["relatedGroup"].get("conceptGroup", []) for c in g.get("conceptProperties", []) or []]
    return ids[0], ings


def refresh() -> None:
    path = CURATED / "products.csv"
    rows = list(csv.DictReader(open(path, encoding="utf-8")))
    for r in rows:
        if r["kind"] in ("food", "herb"):
            continue
        try:
            rxcui, ings = lookup(r["name"])
        except Exception as e:  # network trouble: keep the hand-checked ingredients
            print("skip", r["name"], e)
            continue
        r["rxcui"] = rxcui
        if ings and set(ings) != set(r["ingredients"].split(";")):
            print(f"note {r['name']}: RxNorm says {ings}, catalog says {r['ingredients']}")
        time.sleep(0.05)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=rows[0].keys())
        w.writeheader(); w.writerows(rows)


if __name__ == "__main__" and "--refresh" in sys.argv:
    refresh()
