"""Answers asked for on the spot: the competition names of fiba_comps, genius_comps and atrium_comps.

Python refuses a game or a season of another competition, so one league's saved answer cannot stand in for the
next one's. ``oracle.py --live`` asks each competition for one season and one finished game of its own, at most
one request a second to a host, and keeps every answer it was given in the file named, so a second run asks for nothing.
"""

from __future__ import annotations

import functools
import gzip
import json
import re
import time
from pathlib import Path
from urllib.parse import urlsplit

import requests

try:
    from curl_cffi import requests as chrome  # what sportsdataverse-py itself reads fiba.basketball's pages with
except ImportError:
    chrome = None

SEND, SLEEP = requests.Session.send, time.sleep  # before oracle.install() puts the stand-ins there
GAMES = ("player_box", "team_box", "pbp", "shots")
# The season to read where the documented call names none, or where the league has several in one year.
SEASON = {
    "lnb": {"competition_name": "Betclic ÉLITE"},
    "lnbp": {"competition_name": "LIGA CALIENTE.MX LNBP"},
    "nbl1": {"competition_name": "NBL1 Central Men"},
    "lmb": {"competition_name": "LIGA MAYOR DE BALONCESTO"},
    "lpb": {"season_name": "LPB 2024"},
}
class Live:
    """The answers of ``path`` by request, and the network for the ones it does not hold."""

    def __init__(self, path):
        self.path, self.last = Path(path), {}
        self.kept = json.loads(gzip.decompress(self.path.read_bytes())) if self.path.exists() else {}

    def __call__(self, key, method, url, headers, body, follow=True):
        if key not in self.kept:
            host = urlsplit(url).netloc
            SLEEP(max(0.0, self.last.get(host, 0) + 1.1 - time.monotonic()))
            if host in ("www.fiba.basketball", "www.championsleague.basketball"):
                r = chrome.get(url, headers=dict(headers or {}), impersonate="chrome", timeout=60, allow_redirects=follow)
            else:
                request = requests.Request(method, url, headers=dict(headers or {}), data=body).prepare()
                with requests.Session() as session:
                    settings = session.merge_environment_settings(url, {}, None, None, None)
                    r = SEND(session, request, timeout=60, **settings)
            self.last[host] = time.monotonic()
            self.kept[key] = {"status": r.status_code, "ctype": r.headers.get("Content-Type", ""), "body": r.content.decode("latin-1")}
            if r.headers.get("Location"):
                self.kept[key]["location"] = r.headers["Location"]
            if len(self.kept) % 10 == 0:
                self.save()
        return self.kept[key]

    def save(self):
        self.path.write_bytes(gzip.compress(json.dumps(self.kept).encode(), 6, mtime=0))


def finished(row):
    """Whether a row of a schedule is a game that was played."""
    over = str(row.get("status") or "").upper() in ("COMPLETE", "CONFIRMED") or str(row.get("live_game_status")) == "999"
    return over and any(re.fullmatch(r"[1-9]\d+(\.0)?", str(row.get(a))) for a in ("team_a_score", "home_score"))


def arguments(family, eps, rows):
    """``{short: args}`` for every name of a family; ``rows(short, args)`` calls one and gives its rows, or None."""
    out = {ep["short"]: dict(ep.get("example_args") or {}) for ep in eps}
    prefixes = {s.removesuffix("_schedule") for s in out if s.endswith("_schedule")}
    for p in sorted(prefixes):
        if family == "atrium_comps":
            seasons = rows(f"{p}_seasons", out[f"{p}_seasons"]) or []
            wanted = [s for s in seasons if all(s[k] == v for k, v in SEASON[p].items())]
        else:
            wanted = [None]
        for season in wanted:
            listing = {}
            if season is not None:  # by its id or by its year, whichever the league can be asked for
                by_year = p in ("lnb", "nbl1")
                listing = {"season": int(season["season_end_year"]), "competition_id": season["competition_id"]} if by_year else {"season_id": season["season_id"]}
            args = {**out[f"{p}_schedule"], **listing}
            games = rows(f"{p}_schedule", args) or []
            game = next(filter(finished, games), None) or next((g for g in games if g.get("home_score")), None)
            if game is None:
                continue
            for s in ("schedule", "standings", "teams"):
                if f"{p}_{s}" in out:
                    out[f"{p}_{s}"].update(listing)
            for s in GAMES:
                for name in ("game_id", "match_id", "fixture_id"):
                    if name in game and name == {"fiba_comps": "game_id", "genius_comps": "match_id"}.get(family, "fixture_id"):
                        out[f"{p}_{s}"][name] = int(game[name]) if str(game[name]).isdigit() else game[name]
                if family == "fiba_comps":  # a game is found through the edition that lists it
                    out[f"{p}_{s}"]["season"] = args["season"]
            break
    return out


def run(family, eps, clean_call, copied):
    """Yield ``(ep, fn, args)`` with the arguments :func:`arguments` settled on."""
    by_short = {ep["short"]: (ep, fn) for ep, fn in eps}

    def rows(short, args):
        ep, fn = by_short[short]
        kind, got, _ = clean_call(functools.partial(fn, **args, return_parsed=False), {})
        return list(ep["parse"](copied(got)).iter_rows(named=True)) if kind == "ok" else print(f"  {short} {args}: {got!r}"[:300])

    args = arguments(family, [ep for ep, _ in eps], rows)
    return [(ep, fn, args[short]) for short, (ep, fn) in by_short.items()]
