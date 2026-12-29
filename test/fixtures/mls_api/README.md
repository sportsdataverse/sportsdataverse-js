# MLS web API fixtures

Real, trimmed responses from the three auth-free mlssoccer.com hosts, captured
2026-07-18 and copied byte-for-byte from `sdv-internal-refs/mls/captures/`.

| File | Host | Route |
|---|---|---|
| `statsapi_competitions.json` | stats-api | `/competitions` |
| `statsapi_competitions_seasons.json` | stats-api | `/competitions/{id}/seasons` |
| `statsapi_matches_by_season.json` | stats-api | `/matches/seasons/{seasonId}` |
| `statsapi_standings_conference.json` | stats-api | `/competitions/{id}/seasons/{seasonId}/standings?category=conference` |
| `statsapi_match_single.json` | stats-api | `/matches/{matchId}` |
| `statsapi_club_single.json` | stats-api | `/clubs/{clubId}` |
| `sportapi_match_single.json` | sportapi | `/api/matches/{matchId}` |
| `sportapi_players_byclub.json` | sportapi | `/api/players/byClub/{clubId}` |
| `dapi_seasons_query.json` | dapi | `/v2/content/en-us/seasons` |
| `match_events.json` | stats-api | `/matches/MLS-MAT-0009HM/key_events` (saved 2026-12-25, whole: 84 events) |
| `match_commentary.json` | stats-api | `/matches/MLS-MAT-0009HM/commentary` (saved 2026-12-26, whole: 87 items) |

The two match feeds are copied from sportsdataverse-py@22e0d82e80 `tests/fixtures/mls_api/`; sdv-py's output on them is in
`../py/oracle/mls_api.json.gz`.

Row arrays are trimmed to three entries. Note these captures are the ground
truth where the OpenAPI spec disagrees: `/competitions`, the seasons list, the
season match list and the standings route all answer with an **envelope**, not
the bare array the spec declares. Do not hand-edit.

---

Copied byte-for-byte from sportsdataverse-py@719de79edb685b89c524f8b4c0c146fea0b53855 `tests/fixtures/mls_api/` (only the JSON files that back the sportsdataverse-js tests). `py_oracle.json` is sdv-py's own parser output on these bodies (polars frames -> columns, dtypes, rows), generated at that pin; `test/parsers/keyless.test.js` compares the JS parsers to it.
