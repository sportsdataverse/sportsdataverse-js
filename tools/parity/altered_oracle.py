#!/usr/bin/env python
"""sdv-py's own output on real captures altered the way its tests alter them.

A provider's odd answers (a null in a list, a row that is not an object, a list where an
object belongs) are rarely saved, so no capture shows them. sdv-py tests them by changing a
real capture; ``test/fixtures/py/altered.yaml`` lists the same changes as data. This script
applies them, runs the pinned sdv-py parser and stores what it returned;
``test/parsers/altered.test.js`` applies them again and holds the JS parser to it.

Run from an sdv-py checkout at the vendor pin (tools/codegen/vendor.yaml, source.ref)::

    cd <sdv-py> && uv run python <sportsdataverse-js>/tools/parity/altered_oracle.py
"""

import gzip
import importlib
import json
import sys
import warnings
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from py_oracle import JS, frame, read  # noqa: E402
from sdv_py_pin import pinned_checkout, vendor_pin  # noqa: E402

FIXTURES = JS / "test" / "fixtures"


def alter(body, edits):
    """Apply one case's edits (see the header of altered.yaml); the JS twin is in altered.test.js."""
    root = [body]
    for edit in edits or []:
        (op, args), *rest = edit.items()
        assert not rest, f"one operation per edit: {edit}"
        if op == "replace":
            assert args[0] in root[0], f"text to replace is not in the capture: {args[0]!r}"
            root[0] = root[0].replace(args[0], args[1], 1)
            continue
        *parents, last = [0, *args["at"]]
        node = root
        for step in parents:
            node = node[step]
        if op == "set":
            node[last] = args["value"]
        elif op == "insert":
            node.insert(last, args["value"])
        elif op == "delete":
            del node[last]
        elif op == "wrap":
            node[last] = {args["key"]: node[last]}
        elif op == "keep":
            node[last] = {k: node[last][k] for k in args["keys"]}
        elif op == "take":
            root[0] = node[last]
        elif op == "slice":
            node[last] = node[last][args.get("from", 0) : args.get("to")]
        else:
            raise ValueError(f"unknown operation: {op}")
    return root[0]


def main() -> None:
    from sportsdataverse.errors import SchemaDriftWarning

    sha, _ = pinned_checkout(vendor_pin())
    out = {}
    for group in yaml.safe_load((FIXTURES / "py" / "altered.yaml").read_text(encoding="utf-8")):
        module = importlib.import_module(f"sportsdataverse.{group['module']}")
        for case in group["cases"]:
            parser = case.get("parser", group.get("parser"))
            name = f"{parser}: {case['name']}"
            assert name not in out, f"two cases named {name!r}"
            body = alter(read(FIXTURES / case["capture"]), case.get("edits"))
            with warnings.catch_warnings(record=True) as caught:
                warnings.simplefilter("always")
                result = getattr(module, parser)(body, **case.get("py", {}))
            drift = [str(w.message) for w in caught if issubclass(w.category, SchemaDriftWarning)]
            out[name] = {"out": frame(result), "drift": bool(drift)}
    path = FIXTURES / "py" / "oracle" / "altered.json.gz"
    text = json.dumps({"sdv_py": sha, "cases": out}, indent=1, ensure_ascii=False, default=str, allow_nan=False)
    with open(path, "wb") as fh, gzip.GzipFile(filename="", mode="wb", fileobj=fh, mtime=0) as gz:
        gz.write((text + "\n").encode("utf-8"))
    print(f"altered: {len(out)} cases, {sum(c['drift'] for c in out.values())} warned about drift")


if __name__ == "__main__":
    main()
