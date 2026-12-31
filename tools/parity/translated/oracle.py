"""Write test/fixtures/py/translated/<family>.json.gz: what sportsdataverse-py asks for, reads and returns.

One record per function of a translated family (tools/transpile/modules.json): its arguments, every request it sent
with the answer it was given, the body it returned, the table its parser made of it, and what it did when one of the
answers was broken (``altered``). test/translated.test.js runs the TypeScript on the same answers and compares.

    cd <sportsdataverse-py at the pin> && uv run python <this file>                 # the same answers again
    ... uv run python <this file> --find [family ...] [--answers <record.py output> ...]   # look for answers

``--find`` tries the captures of sportsdataverse-py/tests/fixtures and the answers ``record.py`` kept, one request
at a time, until the function returns rows. ``--only a,b`` limits it to those endpoints.

``--live <file> fiba_comps genius_comps atrium_comps`` asks the providers themselves (see ``live.py``).
"""

from __future__ import annotations

import argparse
import copy
import datetime
import functools
import gzip
import importlib
import json
import math
import re
import sys
import time
import types
import uuid
import warnings
from pathlib import Path
from urllib.parse import unquote, urlsplit

import requests
import yaml

HERE = Path(__file__).resolve().parent
JS = HERE.parents[2]
sys.path[:0] = [str(HERE), str(JS / "tools")]
import live  # noqa: E402
import wire  # noqa: E402
from sdv_py_pin import pinned_checkout, vendor_pin  # noqa: E402

FAMILIES = json.loads((JS / "tools/transpile/modules.json").read_text(encoding="utf-8"))["families"]
OUT = JS / "test/fixtures/py/translated"
ROWS = 60  # rows kept per table; counts are of the whole table

warnings.simplefilter("ignore")
time.sleep = lambda *_: None
uuid.uuid4 = lambda: uuid.UUID(int=7)


# ------------------------------------------------------------------ values as JSON


def encode(v):
    if isinstance(v, float):
        return v if math.isfinite(v) else {"__f__": repr(v)}
    if v is None or isinstance(v, (str, int, bool)):
        return v
    if isinstance(v, tuple):
        return {"__t__": [encode(x) for x in v]}
    if isinstance(v, list):
        return [encode(x) for x in v]
    if isinstance(v, dict):
        if all(isinstance(k, str) for k in v):
            return {k: encode(x) for k, x in v.items()}
        return {"__d__": [[encode(k), encode(x)] for k, x in v.items()]}
    if isinstance(v, (datetime.datetime, datetime.date, datetime.time)):
        return {"__s__": str(v)}
    if hasattr(v, "__getitem__") and hasattr(v, "__len__"):
        return [encode(v[i]) for i in range(len(v))]
    raise TypeError(type(v).__name__)


def table(out):
    if isinstance(out, dict):
        return {"frames": {str(k): table(v) for k, v in out.items()}}
    return {
        "columns": out.columns,
        "dtypes": [str(t) for t in out.dtypes],
        "n": out.height,
        "rows": [[encode(c) for c in r] for r in out.head(ROWS).rows()],
    }


# ------------------------------------------------------------------ the stand-in network


class Unanswered(BaseException):
    """A request nothing was chosen for yet; no ``except Exception`` stops it."""


class Net:
    def __init__(self, answers):
        self.answers, self.log, self.count = answers, [], {}

    def send(self, method, url, headers, body, follow=True):
        if isinstance(body, bytes):
            body = body.decode("latin-1")
        if urlsplit(url).path == "/identity/v3/token":  # api.nfl.com's sign-in: this package has its own, so it is not recorded
            made_up = {"accessToken": "t", "refreshToken": "r", "expiresIn": wire.FAR}
            return {"status": 200, "ctype": "application/json", "body": json.dumps(made_up)}
        key = json.dumps([method, url, body])
        n = self.count[key] = self.count.get(key, -1) + 1
        got = self.answers.get(key)
        if got is None and LIVE:
            got = [LIVE(key, method, url, headers, body, follow)]
        if got is None:
            raise Unanswered(key, method, url, body)
        got = got[min(n, len(got) - 1)]
        self.log.append({"method": method, "url": url, "headers": {k: str(v) for k, v in dict(headers or {}).items()}, "body": body, "res": got})
        if got["status"] == -1:
            raise requests.ConnectionError("dead")
        return got


NET, LIVE = Net({}), None


def response(url, got, request=None):
    r = requests.Response()
    r.status_code, r.url, r.request = got["status"], url, request
    r._content = got["body"].encode("latin-1")
    if got.get("ctype"):
        r.headers["Content-Type"] = got["ctype"]
    if got.get("location"):
        r.headers["Location"] = got["location"]
    r.encoding = requests.utils.get_encoding_from_headers(r.headers)
    return r


def session_send(self, request, **_):
    return response(request.url, NET.send(request.method, request.url, request.headers, request.body), request)


class CurlSession:
    """``curl_cffi``'s session, without the browser fingerprint: nothing here leaves the process."""

    def __init__(self, **_):
        self.headers, self.cookies = {}, requests.cookies.RequestsCookieJar()

    def request(self, method, url, params=None, data=None, json=None, headers=None, allow_redirects=True, **_):
        p = requests.Request(method, url, params=params, headers=headers, data=data, json=json).prepare()
        return response(p.url, NET.send(method, p.url, headers, p.body, allow_redirects))

    def get(self, url, **kwargs):
        return self.request("GET", url, **kwargs)

    def post(self, url, **kwargs):
        return self.request("POST", url, **kwargs)

    def close(self):
        pass


def install():
    requests.Session.send = session_send
    curl, curl_requests = types.ModuleType("curl_cffi"), types.ModuleType("curl_cffi.requests")
    curl.requests, curl.CurlOpt = curl_requests, types.SimpleNamespace(RESOLVE="RESOLVE")
    curl_requests.Session, curl_requests.get = CurlSession, CurlSession().get
    sys.modules.update({"curl_cffi": curl, "curl_cffi.requests": curl_requests})


# ------------------------------------------------------------------ one call


def runtime_modules():
    return [m for n, m in sys.modules.items() if m and n.startswith("sportsdataverse.") and ("runtime" in n or "_competitions" in n)]


def clean_call(call, answers):
    """Run ``call`` on ``answers`` and put back whatever the modules kept."""
    global NET
    NET = Net(answers)
    mods = runtime_modules()
    kept = []
    for m in mods:
        for k, v in list(vars(m).items()):
            if not k.startswith("__") and isinstance(v, (dict, list, set, type(None), str, int, float, tuple)):
                try:
                    kept.append((m, k, v, copy.deepcopy(v)))
                except Exception:  # noqa: BLE001, S112 -- holds something that cannot be copied: not state
                    continue
    try:
        return "ok", call(), NET.log
    except Unanswered as e:
        return "ask", e.args, NET.log
    except Exception as e:  # noqa: BLE001
        return "error", e, NET.log
    finally:
        for m, k, v, was in kept:
            if isinstance(v, (dict, set)):
                v.clear()
                v.update(was)
            elif isinstance(v, list):
                v[:] = was
            setattr(m, k, v)
        for m in mods:
            for v in list(vars(m).values()):
                if callable(getattr(v, "cache_clear", None)):
                    v.cache_clear()


ALTERED = [
    {"status": 404, "body": ""},
    {"status": 500, "body": "oops"},
    {"status": 204, "body": ""},
    {"status": 403, "body": "<html>no</html>", "ctype": "text/html"},
    {"status": 400, "body": "bad arg"},
    {"status": 200, "body": ""},
    {"status": 200, "body": "<html><title>Down</title></html>", "ctype": "text/html"},
    {"status": 200, "body": "{}", "ctype": "application/json"},
    {"status": 200, "body": "[]", "ctype": "application/json"},
    {"status": 200, "body": '{"code": 404, "message": "x"}', "ctype": "application/json"},
    {"status": -1, "body": ""},
]


def copied(v):
    try:
        return copy.deepcopy(v)
    except Exception:  # noqa: BLE001 -- an open archive: read, never written
        return v


def record(ep, fn, args, answers):
    """The record of one function on these answers."""
    call = functools.partial(fn, **args, return_parsed=False)
    kind, raw, log = clean_call(call, answers)
    if kind != "ok":
        raise SystemExit(f"{fn.__name__}: {kind} {raw!r}")
    out = {"fn": fn.__name__, "short": ep["short"], "parser": ep["parser"], "args": args, "log": log}
    out["raw"], out["parsed"], out["altered"] = encode(raw), table(ep["parse"](copied(raw))), []
    keys = list(answers)
    for at in sorted({0, len(keys) - 1}):
        for altered in ALTERED:
            kind, got, sent = clean_call(call, {**answers, keys[at]: [{"ctype": "", **altered}]})
            if kind == "ask":  # it went on to a request nobody saved an answer to
                continue
            result = {"raw": encode(got)} if kind == "ok" else {"error": type(got).__name__, "msg": str(got)}
            out["altered"].append({"key": json.loads(keys[at]), "res": {"ctype": "", **altered}, "n": len(sent), "out": result})
    return out


def endpoints(family, root):
    # The competition names are minted at run time in Python, so their endpoint file is this package's own.
    spec = yaml.safe_load(((JS if family.endswith("_comps") else root) / f"tools/codegen/endpoints/{family}.yaml").read_text(encoding="utf-8"))
    wrappers = importlib.import_module("sportsdataverse." + FAMILIES[family]["wrappers"])
    several = FAMILIES[family]["parsers"]
    parsers = {}
    for name in [several] if isinstance(several, str) else several:
        parsers.update(vars(importlib.import_module("sportsdataverse." + name)))
    for ep in spec["endpoints"]:
        named = [ep["public_name"]] if family.endswith("_comps") else [n for n in wrappers.__all__ if n.endswith("_" + ep["short"])]
        yield {**ep, "parse": parsers[ep["parser"]]}, getattr(wrappers, min(named, key=len))


# What a page carries besides its data and must not be kept: a person's address, a server's folder, the site's own keys.
_PERSON = re.compile(r"[\w.%+-]+(?=@geniussports\.com)")
_FOLDER = re.compile(r"(?<=/home/)[\w.-]+(?=/src/)")
_CONFIG = re.compile(r"(?<=__R2D2_CONFIGURATION__ = )\{.*?\}")
_VALUE = re.compile(r'(\\+":\\+")([^"\\]*)')


def redacted(text: str) -> str:
    """The JSON text of a fixture without them; a page's lengths stay, because its data names some."""
    text = _FOLDER.sub("REDACTED", _PERSON.sub("REDACTED", text))
    return _CONFIG.sub(lambda m: _VALUE.sub(lambda v: v[1] + "X" * len(v[2]), m[0]), text)


def shared(records):
    """The records with every long body and value that several of them hold written once."""
    kept, seen = [], {}

    def once(value):
        text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
        if len(text) < 500:
            return value
        if text not in seen:
            seen[text] = len(kept)
            kept.append(value)
        return {"__at__": seen[text]}

    for r in records:
        r["raw"] = once(r["raw"])
        for x in r["log"]:
            x["res"] = {**x["res"], "body": once(x["res"]["body"])}
        for a in r["altered"]:
            if "raw" in a["out"]:
                a["out"]["raw"] = once(a["out"]["raw"])
    return {"kept": kept, "records": records}


def unshared(data):
    if isinstance(data, list):
        return data
    whole = lambda v: data["kept"][v["__at__"]] if isinstance(v, dict) and v.keys() == {"__at__"} else v  # noqa: E731
    for r in data["records"]:
        r["raw"] = whole(r["raw"])
        for x in r["log"]:
            x["res"] = {**x["res"], "body": whole(x["res"]["body"])}
    return data["records"]


# ------------------------------------------------------------------ looking for answers

TYPES = {"json": "application/json", "html": "text/html; charset=utf-8", "xml": "application/xml", "csv": "text/csv"}
ELSEWHERE = {"ibba_segev": ["ibba"], "khl_rest": ["khl_rest", "khl_webcaster"]}


def words(s):
    return set(re.findall(r"[a-z0-9]+", re.sub(r"([a-z])([A-Z])", r"\1_\2", s).lower()))


class Finder:
    def __init__(self, family, root, recorded, seconds):
        self.family, self.seconds, self.recorded = family, seconds, {}
        for r in recorded:
            if 200 <= r["status"] < 300:
                self.recorded.setdefault(r["url"].split("?")[0].rstrip("/"), []).append({k: r[k] for k in ("status", "ctype", "body")})
        self.captures = []
        for folder in ELSEWHERE.get(family, [family]):
            for p in sorted((root / "tests/fixtures" / folder).rglob("*")):
                if p.is_file() and p.suffix.lower() in (".json", ".html", ".xml", ".csv", ".gz", ".txt") and p.stat().st_size < 3_000_000:
                    data = gzip.decompress(p.read_bytes()) if p.suffix == ".gz" else p.read_bytes()
                    ext = p.name.removesuffix(".gz").rsplit(".", 1)[-1]
                    self.captures.append((p, {"status": 200, "ctype": TYPES.get(ext, ""), "body": data.decode("latin-1")}))
        self.shaped = [(p, a) for p, c in self.captures for a in wire.shapes(family, p, c)]

    def candidates(self, short, url, body):
        base, about = url.split("?")[0].rstrip("/"), words(unquote(urlsplit(url).path) + " " + urlsplit(url).query)
        near = [(k, r) for k, rs in self.recorded.items() if k != base and urlsplit(k).netloc == urlsplit(base).netloc for r in rs]
        near.sort(key=lambda t: -len(words(urlsplit(t[0]).path) & about))
        saved = sorted(self.shaped, key=lambda t: -(3 * len(words(t[0].stem) & words(short)) + 2 * len(words(t[0].stem) & about)))
        seen = set()
        for r in [
            *wire.direct(self.family, url, self.captures),
            *wire.graphql(self.family, body, self.captures),
            *self.recorded.get(base, [])[:25],
            *wire.FIRST.get(self.family, []),
            *(r for _, r in near[:10]),
            *(r for _, r in saved[:70]),
        ]:
            if (r["status"], r["body"]) not in seen:
                seen.add((r["status"], r["body"]))
                yield r

    def search(self, ep, fn, args):
        """Answers the function returns rows for; else answers it returns no rows for; else None."""
        until, empty = time.monotonic() + self.seconds, []
        call = functools.partial(fn, **args, return_parsed=False)

        def go(answers):
            if time.monotonic() > until:
                return None
            kind, got, _ = clean_call(call, answers)
            if kind == "ok":
                try:
                    out = ep["parse"](copied(got))
                except Exception:  # noqa: BLE001 -- not this endpoint's body
                    return None
                if sum(f.height for f in (out.values() if isinstance(out, dict) else [out])):
                    return answers
                empty.append(answers)
            elif kind == "ask" and len(answers) < 8:
                key, _, url, body = got
                for r in self.candidates(ep["short"], url, body):
                    if found := go({**answers, key: [r]}):
                        return found
            return None

        return go({}) or (empty[0] if empty else None), not empty

    def arguments(self, fn, args):
        """The documented example, then arguments read off the captures' names and the recorded URLs."""
        yield args
        for other in wire.other_args(self.family, args, self.captures):
            yield {**args, **other}
        kind, got, _ = clean_call(functools.partial(fn, **args, return_parsed=False), {})
        if kind != "ask":
            return
        path = got[2].split("?")[0].rstrip("/")
        for name, value in args.items():
            if str(value) and str(value) in path:
                pattern = re.escape(path).replace(re.escape(str(value)), "([^/]+?)", 1)
                for url in self.recorded:
                    if m := re.fullmatch(pattern, url):
                        if not isinstance(value, int) or m[1].isdigit():
                            yield {**args, name: type(value)(m[1])}

    def find(self, ep, fn):
        fallback = None
        for args in self.arguments(fn, dict(ep.get("example_args") or {})):
            answers, _ = self.search(ep, fn, args)
            if answers is None:
                continue
            made = record(ep, fn, args, answers)
            if made["parsed"].get("n") or any(f["n"] for f in made["parsed"].get("frames", {}).values()):
                return made
            fallback = fallback or made
        return fallback


def asked_now(family, eps, path):
    """The records of a family on answers its provider gives now (or gave when ``path`` was written)."""
    global LIVE
    LIVE = keep = live.Live(path)
    out, missing = [], []
    try:
        chosen = live.run(family, list(eps), clean_call, copied)
        calls = [(ep, fn, args, *clean_call(functools.partial(fn, **args, return_parsed=False), {})) for ep, fn, args in chosen]
    finally:
        LIVE = None
        keep.save()
    for ep, fn, args, kind, got, log in calls:
        if kind != "ok":
            missing.append(f"{fn.__name__} {args}: {type(got).__name__}: {got}"[:260])
            continue
        answers = {}
        for x in log:
            answers.setdefault(json.dumps([x["method"], x["url"], x["body"]]), []).append(x["res"])
        out.append(record(ep, fn, args, answers))
    empty = [r["fn"] for r in out if not (r["parsed"].get("n") or any(f["n"] for f in r["parsed"].get("frames", {}).values()))]
    print(f"{family}: {len(out)}; no rows: {' '.join(empty)}\nrefused:\n" + "\n".join(missing), flush=True)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--find", nargs="*", default=None)
    ap.add_argument("--answers", nargs="*", default=[])
    ap.add_argument("--only", default="")
    ap.add_argument("--seconds", type=float, default=20)
    ap.add_argument("--live", default="")
    ap.add_argument("families", nargs="*")
    opt = ap.parse_args()
    _, root = pinned_checkout(vendor_pin())
    install()
    OUT.mkdir(parents=True, exist_ok=True)
    recorded = [r for f in opt.answers for r in json.load(gzip.open(f, "rt"))]
    for family in (opt.find or opt.families or FAMILIES):
        path = OUT / f"{family}.json.gz"
        if opt.live:
            made = asked_now(family, endpoints(family, root), opt.live)
            path.write_bytes(gzip.compress(redacted(json.dumps(shared(made), ensure_ascii=False, separators=(",", ":"))).encode(), 9, mtime=0))
            continue
        have = {r["fn"]: r for r in unshared(json.loads(gzip.decompress(path.read_bytes())))} if path.exists() else {}
        finder = Finder(family, root, recorded, opt.seconds) if opt.find is not None else None
        out, missing = [], []
        for ep, fn in endpoints(family, root):
            old = have.get(fn.__name__)
            if old and (finder is None or ep["short"] not in opt.only.split(",")):
                answers = {}
                for x in old["log"]:
                    answers.setdefault(json.dumps([x["method"], x["url"], x["body"]]), []).append(x["res"])
                out.append(record(ep, fn, old["args"], answers))
            elif finder and (not opt.only or ep["short"] in opt.only.split(",")) and (made := finder.find(ep, fn)):
                out.append(made)
            else:
                missing.append(fn.__name__)
        data = redacted(json.dumps(shared(out) if family.endswith("_comps") else out, ensure_ascii=False, separators=(",", ":"))).encode()
        path.write_bytes(gzip.compress(data, 9, mtime=0))
        print(f"{family}: {len(out)}" + (f", no answer for {' '.join(missing)}" if missing else ""), flush=True)


if __name__ == "__main__":
    main()
