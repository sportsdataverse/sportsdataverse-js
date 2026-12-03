"""Regenerate test/fixtures/espn/golf/oracle.json.gz: sdv-py's own
``parse_golf_leaderboard`` output (every row and column) on each real golf
capture in test/fixtures/espn/golf/.

test/parsers/golf.test.js compares the JS ``parse_leaderboard`` to it cell by
cell. Run it with sportsdataverse-py checked out at the vendor pin
(tools/codegen/vendor.yaml ``source.ref``), as for tools/parity/py_oracle.py:

    git -C <sdv-py> worktree add --detach <scratch> <source.ref>
    cd <scratch> && uv sync
    uv run python <sdv-js>/tools/parity/golf_oracle.py
"""

from __future__ import annotations

import gzip
import json
import sys
from pathlib import Path

JS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(JS / "tools"))

from sdv_py_pin import pinned_checkout, vendor_pin  # noqa: E402

GOLF = JS / "test" / "fixtures" / "espn" / "golf"


def main() -> None:
    ref, _ = pinned_checkout(vendor_pin())
    from sportsdataverse.golf.golf_espn_parsers import parse_golf_leaderboard

    result = {"_provenance": f"sportsdataverse-py@{ref} parse_golf_leaderboard; tools/parity/golf_oracle.py"}
    for path in sorted(GOLF.glob("*.json.gz")):
        if path.name == "oracle.json.gz":
            continue
        df = parse_golf_leaderboard(json.loads(gzip.decompress(path.read_bytes())))
        result[path.name] = {"columns": df.columns, "dtypes": [str(d) for d in df.dtypes], "rows": df.to_dicts()}
    text = json.dumps(result, indent=1, ensure_ascii=False, allow_nan=False) + "\n"
    (GOLF / "oracle.json.gz").write_bytes(gzip.compress(text.encode("utf-8"), compresslevel=9, mtime=0))
    print(f"golf: {len(result) - 1} captures")


if __name__ == "__main__":
    main()
