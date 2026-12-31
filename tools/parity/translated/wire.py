"""Saved captures back in the shape their site sends them.

Several captures in sportsdataverse-py/tests/fixtures were saved after their page, envelope, archive or cipher was
opened. The rows in them are real; only the wrapping is rebuilt here, so that a function's whole request can be run.
"""

import base64
import html
import io
import json
import re
from urllib.parse import parse_qsl, urlsplit
import zipfile

FAR = 4102444800  # 2100-01-01: a token that has not run out


def as_json(value) -> dict:
    return {"status": 200, "ctype": "application/json", "body": json.dumps(value, ensure_ascii=False).encode().decode("latin-1")}


def as_page(text: str) -> dict:
    return {"status": 200, "ctype": "text/html; charset=utf-8", "body": text.encode().decode("latin-1")}


def token() -> str:
    def part(value) -> str:
        return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip("=")

    claims = {"exp": FAR, "nbf": 1, "client_id": "baloncestoenvivoapp", "scope": ["livestats.api"]}
    return f"{part({'alg': 'HS256', 'typ': 'JWT'})}.{part(claims)}.c2lnbmF0dXJl"


def tables(body) -> dict:
    """A page of titled tables."""
    out = []
    for table in body["tables"]:
        head = "".join(f"<th>{html.escape(str(c))}</th>" for c in table["columns"])
        out.append(f"<h2>{html.escape(str(table.get('title', '')))}</h2><table><tr>{head}</tr>")
        for row in table["rows"]:
            named = isinstance(row, dict)
            cells = [html.escape(str(c)) for c in (row["cells"] if named else row)]
            if named and cells:
                if row.get("href"):
                    cells[0] = f'<a href="{html.escape(row["href"])}">{cells[0]}</a>'
                cells[0] += "".join(f'<img alt="{html.escape(i)}">' for i in row.get("images") or [])
            out.append("<tr>" + "".join(f"<td>{c}</td>" for c in cells) + "</tr>")
        out.append("</table>")
    return as_page(f"<html><body>{''.join(out)}</body></html>")


def stream(blocks) -> dict:
    """A Next.js app-router page whose data stream carries these objects."""
    pushes = (f"{i:x}:{json.dumps(b)}\n" for i, b in enumerate(blocks, 1))
    return as_page("<html>" + "".join(f"<script>self.__next_f.push([1,{json.dumps(p)}])</script>" for p in pushes) + "</html>")


def cards(body) -> dict:
    """A page of ``<article id>`` cards."""
    out = []
    for card in body["articles"]:
        parts = [f'<time datetime="{html.escape(card["date"])}"></time>'] if card.get("date") else []
        parts += [f"<h2>{html.escape(card['title'])}</h2>"] if card.get("title") else []
        parts += [f"<p>{html.escape(t)}</p>" for t in card["texts"]]
        parts += [f'<a aria-label="{html.escape(a["label"])}" href="{html.escape(a["href"] or "")}"></a>' for a in card["links"]]
        out.append(f'<article id="{html.escape(card["id"])}">{"".join(parts)}</article>')
    return as_page(f"<html><body>{''.join(out)}</body></html>")


def next_props(body) -> dict:
    data = json.dumps({"props": {"pageProps": body}})
    return as_page(f'<html><script id="__NEXT_DATA__" type="application/json">{data}</script></html>')


def archive(matches) -> dict:
    """Cricsheet's zip: one JSON file per match, named by its id."""
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for i, match in enumerate(matches):
            info = zipfile.ZipInfo(f"{match.get('match_id', 1000 + i)}.json", (2020, 1, 1, 0, 0, 0))
            z.writestr(info, json.dumps({k: v for k, v in match.items() if k != "match_id"}))
    return {"status": 200, "ctype": "application/zip", "body": out.getvalue().decode("latin-1")}


def whole(body: dict) -> dict:
    """A capture cut to fewer rows, its totals cut to match (the runtime refuses a page that is short)."""
    rows = max([len(v) for v in body.values() if isinstance(v, list)] or [0])

    def fix(value: dict) -> dict:
        out = {}
        for k, v in value.items():
            total = isinstance(v, int) and not isinstance(v, bool) and "total" in k.lower()
            out[k] = fix(v) if isinstance(v, dict) else (1 if "page" in k.lower() else rows) if total else v
        return out

    return fix(body)


def shapes(family: str, path, answer: dict) -> list:
    """The capture as saved, then every wire shape it can have come from."""
    try:
        body = json.loads(answer["body"].encode("latin-1").decode())
    except ValueError:
        return [answer]
    if isinstance(body, dict):
        body = {k: v for k, v in body.items() if k != "_request"}
    out = [answer]
    if isinstance(body, dict) and set(body) == {"items"}:
        out.append(as_json(body["items"]))
        if family == "cricsheet":
            out.append(archive([m for m in body["items"] if isinstance(m, dict)]))
    if family == "ha" and isinstance(body, dict) and isinstance(body.get("results"), list):
        out.append(as_json({**body, "count": len(body["results"]), "total_pages": 1}))
    if family == "sihf_api_web" and isinstance(body, dict) and body.get("pages") and isinstance(body.get("data"), list):
        out.append(as_json({**body, "pages": len(body["data"])}))
    if family in ("lovb", "dpworld", "ausl", "unrivaled", "wagr"):
        if isinstance(body, dict) and "tables" in body:
            out.append(tables(body))
        if isinstance(body, dict) and "articles" in body:
            out.append(cards(body))
        out += [stream(body["blocks"] if isinstance(body, dict) and "blocks" in body else [body]), next_props(body)]
    if family == "lovb":  # one page carries what several captures hold
        blocks, merged = [], {}
        for other in sorted(path.parent.glob("*.json")):
            part = {k: v for k, v in json.loads(other.read_text(encoding="utf-8")).items() if k != "_request"}
            merged.update(part)
            blocks += [part, *(part.get("blocks") or [])]
            blocks += [{"teamNamesBySlug": {}, **v} if k == "teams" else v for k, v in part.items() if isinstance(v, dict)]
        out.append(stream([*blocks, {"gameStats": {}, **merged}]))
        if isinstance(body, dict) and "blocks" in body:  # the names beside each table were left out of the capture
            out.append(stream([{"teamNamesBySlug": {}, **b} for b in body["blocks"]]))
    if family == "wagr" and isinstance(body, dict):
        out.append(as_json(whole(body)))
    if family == "pll":
        out += [as_json({"data": body}), as_json({"data": {path.stem: body}})]
    if family == "cba":
        from sportsdataverse.basketball.cba import cba_aes
        from sportsdataverse.basketball.cba.cba_runtime import _KEY

        out.append({"status": 200, "ctype": "application/json", "body": cba_aes.encrypt_body(body, _KEY)})
    return out


# What a site hands out before its data: tokens, keys and session ids, all made up.
FIRST = {
    "nfl_ngs_trends": [as_json({"accessToken": "t", "refreshToken": "r", "expiresIn": FAR})],
    "feb": [as_page(f'<html><div id="contentToken"><input type="hidden" value="{token()}"></div></html>')],
    "pgatour": [
        as_page('<html><script src="/_next/static/chunks/pages/_app-0123abcdef.js"></script></html>'),
        {"status": 200, "ctype": "application/javascript", "body": 'x={"prod":{"a":1,"apiKey":"da2-fixturekey"}}'},
    ],
    "bleague": [{"status": 200, "ctype": "text/plain", "body": "7"}],
    "scb": [as_page('<html><script>{"key":"' + "abcd1234" * 5 + '"}</script></html>')],
    "khl_rest": [as_page('<html><script>x={"sessid":"' + "0123456789abcdef" * 2 + '"}</script></html>')],
    "proa": [
        {
            "status": 200,
            "ctype": "text/plain; charset=UTF-8",
            "body": '0{"sid":"fixture1","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}',
        },
        {"status": 200, "ctype": "text/html", "body": "ok"},
    ],
}


def graphql(family: str, body, captures) -> list:
    """Answers to one GraphQL operation, the capture named after its variables first."""
    if family != "pgatour" or not body:
        return []
    try:
        asked = json.loads(body)
    except ValueError:
        return []
    query = asked["query"]
    field = re.search(r"\{\s*(?:\w+\s*:\s*)?(\w+)", query.split(")", 1)[-1] if "(" in query.split("{")[0] else query)
    values = [str(v) for v in (asked.get("variables") or {}).values()]
    out = []
    for path, answer in captures:
        name = field[1] if field else asked.get("operationName")
        out.append((-sum(v in path.stem for v in values), as_json({"data": {name: json.loads(answer["body"].encode("latin-1").decode())}})))
    return [a for _, a in sorted(out, key=lambda t: t[0])]


def direct(family: str, url: str, captures) -> list[dict]:
    """The saved answers to exactly this request, where a search could mix the files of two games: CBA's whole game."""
    if family != "cba":
        return []
    from sportsdataverse.basketball.cba import cba_aes
    from sportsdataverse.basketball.cba.cba_runtime import _KEY

    query = dict(parse_qsl(urlsplit(url).query))
    game = query.get("scheduleId") or url.rsplit("/", 1)[-1]
    kind = {"filterPage": "events", "getQuarterInfo": "quarter_info", "baseInfo": "baseinfo"}
    want = next((f"{v}_{game}" for k, v in kind.items() if k in url), None)
    bodies = [json.loads(a["body"].encode("latin-1").decode()) for p, a in captures if p.stem == want]
    if want and want.startswith("events"):  # one file for the game, period by period
        bodies = [b[query["quarterNum"]] for b in bodies if query.get("quarterNum") in b]
    return [{"status": 200, "ctype": "application/json", "body": cba_aes.encrypt_body(b, _KEY)} for b in bodies]


def other_args(family: str, args: dict, captures) -> list:
    """Arguments the captures answer, where the documented example has no capture."""
    out = []
    if family in ("hunbasket", "lnp"):
        for path, _ in captures:
            m = re.match(r"([a-z]+?)_x\d\d(\d\d)_([^.]+)", path.name)
            if not m or m[1] == "archive":
                continue
            found = {"season": 2000 + int(m[2])}
            if "game_code" in args:
                found["game_code"] = m[3]
            if "game_id" in args:
                found.update(game_id=m[3], competition=m[3].split("_")[0])
            if "team_id" in args and m[3].isdigit():
                found["team_id"] = int(m[3])
            if "player_id" in args and m[1] == "player":
                found["player_id"] = m[3]
            out.append(found)
    if family == "cba":
        out += [{"schedule_id": i} for i in (100105799, 100001438, 100009359) if "schedule_id" in args]
        out += [{"team_id": i} for i in (29132, 29124) if "team_id" in args]
    if family == "cebl" and "statistics" in args:
        out.append({"statistics": "POINTS,REBOUNDS,ASSISTS,TARGET_SCORES"})
    if family == "pleague" and "season" in args:
        out += [{"season": s} for s in (2023, 2027, 2021)]
    if family == "genius" and "comp_id" in args:
        out.append({"org": "ESAKE", "comp_id": 34541})
    if family == "lkl" and "season" in args:
        out.append({"season": 2027})
    if family == "cricsheet" and "match_id" in args:
        for path, answer in captures:
            if path.suffix == ".json":
                items = json.loads(answer["body"].encode("latin-1").decode()).get("items") or []
                out += [{"dataset": "all", "match_id": int(m["match_id"])} for m in items if isinstance(m, dict) and "innings" in m]
    return [a for i, a in enumerate(out) if a not in out[:i]]
