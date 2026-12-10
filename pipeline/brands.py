"""Brand names for every DDInter ingredient, from the NLM RxNav API (no key, public).
Run: python -m pipeline.brands   (about 5 minutes; resumable)
Writes data/curated/brands.csv (brand, ingredients), which is committed, so building the graph never needs the network.
A combination brand (Vicodin) is listed under each of its ingredients, so collecting by brand gives all of them."""
import csv, json, sys, threading, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from pipeline import ddinter
from pipeline.curated import CURATED

API = "https://rxnav.nlm.nih.gov/REST"
ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "data" / "raw" / "rxnav_brands.json"
OUT = CURATED / "brands.csv"
_lock = threading.Lock()
_last = [0.0]


def get(path: str) -> dict:
    # NLM asks for at most 20 requests per second per client; stay well under it.
    with _lock:
        wait = _last[0] + 0.07 - time.monotonic()
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.monotonic()
    for attempt in range(4):
        try:
            with urllib.request.urlopen(f"{API}/{path}", timeout=30) as r:
                return json.load(r)
        except Exception:
            time.sleep(1 + attempt * 2)
    raise RuntimeError(path)


def brands_of(name: str) -> list[str]:
    ids = get("rxcui.json?" + urllib.parse.urlencode({"name": name, "search": 2})).get("idGroup", {}).get("rxnormId") or []
    if not ids:
        return []
    rel = get(f"rxcui/{ids[0]}/related.json?tty=BN")
    return sorted({c["name"] for g in rel.get("relatedGroup", {}).get("conceptGroup", []) or [] for c in g.get("conceptProperties", []) or []})


def main() -> None:
    drugs, _ = ddinter.load(ROOT / "data" / "raw")
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    todo = [n for n in sorted(drugs) if n not in cache]
    print(f"{len(cache)} cached, {len(todo)} to fetch", flush=True)

    def work(n: str):
        try:
            return n, brands_of(n)
        except Exception as e:
            print("fail", n, e, flush=True)
            return n, None

    with ThreadPoolExecutor(6) as pool:
        for i, (n, b) in enumerate(pool.map(work, todo)):
            if b is not None:
                cache[n] = b
            if i % 100 == 0:
                print(i, n, len(b or []), flush=True)
                CACHE.write_text(json.dumps(cache), encoding="utf-8")
    CACHE.write_text(json.dumps(cache), encoding="utf-8")

    by_brand: dict[str, set[str]] = {}
    for ing, bs in cache.items():
        for b in bs:
            by_brand.setdefault(b, set()).add(ing)
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["brand", "ingredients"])
        for b in sorted(by_brand, key=str.lower):
            w.writerow([b, ";".join(sorted(by_brand[b]))])
    print(f"wrote {len(by_brand)} brands to {OUT}", file=sys.stderr)


if __name__ == "__main__":
    main()
