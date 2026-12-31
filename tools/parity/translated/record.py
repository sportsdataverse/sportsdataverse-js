"""Pytest plugin: keep every HTTP answer sportsdataverse-py's own tests read, by URL.

The answers are its committed real captures, served by the tests' stand-in transports. ``oracle.py --find``
looks here for an answer that fits a request. From a sportsdataverse-py checkout at the pin:

    PYTHONPATH=<this folder> RECORD=<out.json.gz> uv run pytest -n 0 -p record tests/basketball tests/hockey ...
"""

import functools
import gzip
import hashlib
import importlib
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlencode

MODULES = json.loads((Path(__file__).resolve().parents[2] / "transpile" / "modules.json").read_text(encoding="utf-8"))
SEEN: dict = {}


def note(resp, url) -> None:
    status = getattr(resp, "status_code", 200)
    body = getattr(resp, "content", None)
    if not isinstance(body, (bytes, bytearray)):
        text = getattr(resp, "text", None)
        body = text.encode() if isinstance(text, str) and text else json.dumps(resp.json()).encode()
    if not body or len(body) > 4_000_000:
        return
    headers = dict(getattr(resp, "headers", None) or {})
    key = hashlib.sha1(repr((str(url), status)).encode() + bytes(body)).hexdigest()
    SEEN.setdefault(
        key,
        {
            "url": str(url),
            "status": status if isinstance(status, int) else 200,
            "ctype": str(headers.get("content-type") or headers.get("Content-Type") or ""),
            "body": bytes(body).decode("latin-1"),
        },
    )


def replace_everywhere(old, new) -> None:
    for module in list(sys.modules.values()):
        for name, value in list(getattr(module, "__dict__", {}).items()):
            if value is old:
                setattr(module, name, new)


def pytest_configure(config) -> None:
    from sportsdataverse import _codegen_runtime, dl_utils

    for family in MODULES["families"].values():
        parsers = family["parsers"]
        for name in (family.get("runtime"), family["wrappers"], *([parsers] if isinstance(parsers, str) else parsers)):
            if name:
                importlib.import_module("sportsdataverse." + name)

    def reading(f):
        @functools.wraps(f)
        def wrapper(resp, url, *args, **kwargs):
            try:
                note(resp, url)
            except Exception:  # noqa: BLE001 -- a stand-in without a body has nothing to keep
                pass
            return f(resp, url, *args, **kwargs)

        return wrapper

    for name in ("_json_body", "_text_body", "_check_response"):
        old = getattr(_codegen_runtime, name)
        replace_everywhere(old, reading(old))
    download = dl_utils.download

    @functools.wraps(download)
    def downloading(*args, **kwargs):
        resp = download(*args, **kwargs)
        params = kwargs.get("params") or (args[1] if len(args) > 1 else None) or {}
        query = urlencode({k: v for k, v in dict(params).items() if v is not None})
        try:
            note(resp, (kwargs.get("url") or args[0]) + (f"?{query}" if query else ""))
        except Exception:  # noqa: BLE001
            pass
        return resp

    replace_everywhere(download, downloading)


def pytest_sessionfinish(session, exitstatus) -> None:
    with gzip.open(os.environ["RECORD"], "wt") as out:
        json.dump(list(SEEN.values()), out)
