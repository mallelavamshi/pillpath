"""DDInter 2.0 drug-drug interaction CSVs (CC BY-NC-SA 4.0, https://ddinter2.scbdd.com)."""
import csv
import urllib.request
from pathlib import Path

CODES = "A B C D G H J L M N P R S V".split()
URL = "https://ddinter2.scbdd.com/static/media/download/ddinter_downloads_code_{}.csv"
RANK = {"Unknown": 0, "Minor": 1, "Moderate": 2, "Major": 3}


def download(raw_dir: Path) -> list[Path]:
    raw_dir.mkdir(parents=True, exist_ok=True)
    paths = []
    for c in CODES:
        p = raw_dir / f"code_{c}.csv"
        if not p.exists():
            urllib.request.urlretrieve(URL.format(c), p)
        paths.append(p)
    return paths


def load(raw_dir: Path) -> tuple[dict[str, str], dict[tuple[str, str], str]]:
    """Return ({name: ddinter_id}, {(a, b): level}) with a < b, lowercase names, worst level kept."""
    drugs: dict[str, str] = {}
    pairs: dict[tuple[str, str], str] = {}
    for p in download(raw_dir):
        with open(p, encoding="utf-8") as f:
            for r in csv.DictReader(f):
                a, b = r["Drug_A"].strip().lower(), r["Drug_B"].strip().lower()
                if a == b:
                    continue
                drugs[a], drugs[b] = r["DDInterID_A"], r["DDInterID_B"]
                k = (a, b) if a < b else (b, a)
                lvl = r["Level"].strip()
                if k not in pairs or RANK[lvl] > RANK[pairs[k]]:
                    pairs[k] = lvl
    return drugs, pairs
