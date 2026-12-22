"""Regenerate test/fixtures/error_vocabulary/py_oracle.json: what sdv-py's flat-API
getters do with one final HTTP answer, for test/core/error_vocabulary.test.js to
hold sdv-js's ``request()`` (and the torvik / statcast getters) to.

Each case is ``(getter, status, content-type, body)``. A local HTTP server gives that answer,
so the case runs sdv-py's own fetch end to end: ``dl_utils.download`` (its retries, without the
waits, and its ``code: 404`` check) and then each getter's body rules. ``nba_stats`` gets a plain
``requests`` transport in place of its impersonating one. The outcome is ``{"ok": <returned value>}`` or ``{"error": <class>}``,
with py's ``ValueError`` written as sdv-js's ``InvalidParameterError``. Run it from
sdv-py checked out at ERROR_VOCAB_PIN (tools/sdv_py_pin.py, whose shared guard
refuses any other checkout, a dirty one, or another copy):

    git -C <sdv-py> worktree add --detach <scratch> <ERROR_VOCAB_PIN>
    cd <scratch> && uv sync --extra tests
    uv run python <sdv-js>/tools/oracle/error_vocabulary_oracle.py
"""

from __future__ import annotations

import importlib
import json
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

import requests

JS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(JS / "tools"))
from sdv_py_pin import ERROR_VOCAB_PIN, pinned_checkout  # noqa: E402

GETTERS = {
    "default": "sportsdataverse._codegen_runtime",
    "torvik": "sportsdataverse.mbb.torvik_runtime",
    "statcast": "sportsdataverse.mlb.mlb_statcast_runtime",
    "nba_stats": "sportsdataverse.nba.nba_stats_runtime",
    "nfl_pro": "sportsdataverse.nfl.nflpro_runtime",
}
JSON_CT = "application/json"
HTML = "<html><body>Checking your browser...</body></html>"
CASES = [
    ("default", 200, JSON_CT, '{"teams": [{"id": 1}]}'),
    ("default", 200, JSON_CT, "[]"),
    ("default", 204, JSON_CT, ""),
    ("default", 205, JSON_CT, ""),
    ("default", 200, JSON_CT, ""),
    ("default", 200, "text/html", HTML),
    ("default", 400, JSON_CT, '{"message": "season is invalid"}'),
    ("default", 422, JSON_CT, '{"message": "unprocessable"}'),
    ("default", 404, JSON_CT, ""),
    ("default", 403, "text/html", HTML),
    ("default", 500, JSON_CT, ""),
    *[
        (getter, 200, JSON_CT, body)
        for getter in GETTERS
        for body in (
            "null",
            "5",
            '"x"',
            '{"code": 404, "message": "x"}',
            '{"code": 422, "message": "x"}',
            '{"code": 500, "message": "x"}',
            '{"code": 404, "message": "x", "rows": []}',
            '{"code": 500, "message": "x", "rows": []}',
        )
    ],
    ("default", 200, JSON_CT, '{"code": 404}'),
    ("default", 200, JSON_CT, '{"code": 1001, "message": "x"}'),
    ("torvik", 200, "text/csv", "team,adj_o\nHouston,118.2\n"),
    ("torvik", 200, "text/html", HTML),
    ("torvik", 200, JSON_CT, HTML),
    ("torvik", 200, "text/csv", ""),
    ("torvik", 204, "text/csv", ""),
    ("torvik", 400, "text/html", ""),
    ("statcast", 200, JSON_CT, '{"game_status": "F"}'),
    ("statcast", 200, "text/csv", "pitch_type,velo\nFF,95.1\n"),
    ("statcast", 200, "text/html", HTML),
    ("statcast", 200, JSON_CT, HTML),
    ("statcast", 200, JSON_CT, ""),
    ("statcast", 204, JSON_CT, ""),
    ("statcast", 204, "text/csv", ""),
    ("statcast", 422, JSON_CT, '{"error": "bad"}'),
]


class _Answer(BaseHTTPRequestHandler):
    """``/case/<i>`` answers ``CASES[i]``."""

    def do_GET(self) -> None:
        _getter, status, ctype, body = CASES[int(urlsplit(self.path).path.split("/")[2])]
        data = b"" if status in (204, 205) else body.encode()
        self.send_response(status)
        self.send_header("content-type", ctype)
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args) -> None:
        pass


def _plain(url: str, params: dict, headers: dict, proxy: str | None) -> tuple[int, str]:
    resp = requests.get(url, params=params, headers=headers, timeout=10)
    return resp.status_code, resp.text


#: What a getter needs beyond the url and the params; the token is a placeholder no site sees.
EXTRA = {
    "nba_stats": {"transport": _plain},
    "nfl_pro": {"headers": {"Authorization": "Bearer placeholder"}},
}


def main() -> None:
    pin, _root = pinned_checkout(ERROR_VOCAB_PIN)
    errors = importlib.import_module("sportsdataverse.errors")
    time.sleep = lambda *_a: None  # the retries, not their waits
    server = ThreadingHTTPServer(("127.0.0.1", 0), _Answer)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}/case"
    out = []
    for i, (getter, status, ctype, body) in enumerate(CASES):
        get = importlib.import_module(GETTERS[getter])._get
        try:
            outcome = {"ok": get(f"{base}/{i}", {}, **EXTRA.get(getter, {}))}
        except (errors.NoDataError, errors.AssetFetchError) as exc:
            outcome = {"error": type(exc).__name__}
        except ValueError:
            outcome = {"error": "InvalidParameterError"}
        out.append(
            {
                "getter": getter,
                "status": status,
                "content_type": ctype,
                "body": body,
                **outcome,
            }
        )
    dest = JS / "test" / "fixtures" / "error_vocabulary" / "py_oracle.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "sdv_py": pin,
        "generator": "tools/oracle/error_vocabulary_oracle.py",
        "cases": out,
    }
    dest.write_text(
        json.dumps(payload, indent=1) + "\n", encoding="utf-8", newline="\n"
    )
    print(f"wrote {len(out)} cases to {dest}")


if __name__ == "__main__":
    main()
