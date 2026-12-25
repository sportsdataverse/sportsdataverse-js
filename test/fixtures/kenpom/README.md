# KenPom fixtures

`ratings_2025.trim.html` — copied verbatim from sportsdataverse-py
`tests/fixtures/kenpom/` at `719de79edb685b89c524f8b4c0c146fea0b53855` (blob sha
matches): `GET https://kenpom.com/index.php?y=2025`, captured 2026-09-02 with a
live subscription, trimmed to 3 of the page's 10 `<thead>` blocks and the first 8
`<tbody>` rows (it keeps a seeded team, an in-table header repeat and a blank
separator row). No cookies or session ids. KenPom is subscription content, so
only enough rows to pin parsing behaviour are committed.

`ratings_2025.trim.py.json` — the golden master: sdv-py's `parse_kenpom_page`
(`sportsdataverse/mbb/kenpom_runtime.py` + `_html_tables.py`, same pin, pandas
3.0.4 / lxml 6.1.1 / bs4 4.15.0) run on the HTML, written as
`{table_key: {columns, rows}}`.

`box.json`, `team.json`, `game_plan.json`, `win_probability.json` — copied verbatim from
sportsdataverse-py `tests/fixtures/kenpom/` at
`4a8bc29cd5ca9ee38d16bfec758a5428505e203d`; each file is the page's HTML as one JSON string.

| file | page |
|---|---|
| `box.json` | `https://kenpom.com/box.php?g=1097&y=2025` |
| `team.json` | `https://kenpom.com/team.php?team=Duke&y=2025` (8 rows per table; it keeps the depth-chart script) |
| `game_plan.json` | `https://kenpom.com/gameplan.php?team=Duke&y=2025` |
| `win_probability.json` | `https://kenpom.com/winprob.php?g=3577&y=2025` (Kansas at Baylor, 2025-02-01; only the `var dataset` script) |

`<name>.py.json` — sdv-py's tables for that page at the same pin, written as
`{table_key: {columns, rows}}` like the golden master above.

`subscription_lapsed_notice.html` — verbatim from the same directory. sdv-py built it by
hand from the notice KenPom serves a lapsed account (HTTP 200, no data table, no password
field); it is not a byte capture, and holds no account details.
