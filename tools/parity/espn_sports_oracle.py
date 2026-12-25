"""Regenerate test/fixtures/espn/{mma,racing,tennis}/oracle.json.gz: the output (every row and
column) of sdv-py's own ESPN parsers for those sports on each real capture in the directory.

A capture is named ``<league>.<endpoint short>[.<case>].json.gz`` (a synthetic payload,
``<league>.<endpoint short>.synthetic_<case>.json``, is plain text to be readable); the parser is the one sdv-py's
codegen gives that short on that sport (``_SPORT_PARSER_OVERRIDES``, also written to the oracle).

test/parsers/espn-sports.test.js compares the JS parsers to it cell by cell. Run it with
sportsdataverse-py checked out at the vendor pin (tools/codegen/vendor.yaml ``source.ref``), as for
tools/parity/py_oracle.py:

    git -C <sdv-py> worktree add --detach <scratch> <source.ref>
    cd <scratch> && uv sync
    uv run python <sdv-js>/tools/parity/espn_sports_oracle.py
"""

from __future__ import annotations

import ast
import gzip
import importlib
import json
import sys
import warnings
from pathlib import Path

JS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(JS / "tools"))

from sdv_py_pin import pinned_checkout, vendor_pin  # noqa: E402

ESPN = JS / "test" / "fixtures" / "espn"


def sport_parsers(root: Path) -> dict[str, dict[str, str]]:
    """sdv-py's ``{sport: {short: parser}}``, read from its source: the module needs its codegen dependencies."""
    tree = ast.parse((root / "tools/codegen/generate.py").read_text(encoding="utf-8"))
    return next(
        ast.literal_eval(node.value)
        for node in tree.body
        if isinstance(node, ast.AnnAssign) and getattr(node.target, "id", "") == "_SPORT_PARSER_OVERRIDES"
    )


def main() -> None:
    ref, root = pinned_checkout(vendor_pin())
    overrides = sport_parsers(root)
    for sport in ("mma", "racing", "tennis"):
        module = importlib.import_module(f"sportsdataverse.{sport}.{sport}_espn_parsers")
        captures = {}
        for path in sorted((ESPN / sport).glob("*.json*")):
            if path.name == "oracle.json.gz":
                continue
            raw = path.read_bytes() if path.suffix == ".json" else gzip.decompress(path.read_bytes())
            parser = overrides[sport][path.name.split(".")[1]]
            with warnings.catch_warnings(record=True) as caught:
                warnings.simplefilter("always")
                df = getattr(module, parser)(json.loads(raw))
            captures[path.name] = {
                "parser": parser,
                "columns": df.columns,
                "dtypes": [str(d) for d in df.dtypes],
                "rows": df.to_dicts(),
                "warnings": [str(w.message) for w in caught if w.category is UserWarning],
            }
        result = {
            "_provenance": f"sportsdataverse-py@{ref} {module.__name__}; tools/parity/espn_sports_oracle.py",
            "parsers": overrides[sport],
            "captures": captures,
        }
        text = json.dumps(result, indent=1, ensure_ascii=False, allow_nan=False) + "\n"
        (ESPN / sport / "oracle.json.gz").write_bytes(gzip.compress(text.encode("utf-8"), compresslevel=9, mtime=0))
        print(f"{sport}: {len(captures)} captures")


if __name__ == "__main__":
    main()
