---
title: Core API
sidebar_label: Core API
sidebar_position: 2
---

:::danger Breaking in 5.0.0

- **Parsed `espn_<league>_teams_core` names its team URL column `$ref`** — Not `team_$ref`: it reads the Core v2 team index with `parse_items` (sdv-py #1484). Read `row['$ref']`. Raw mode is unchanged. ([changelog](/CHANGELOG#espn_league_teams_core-parsed-the-team-url-column-is-ref-not-team_ref))
- **`espn_<league>_player_injuries` requires `season`** — It requests `/seasons/{season}/athletes/{athlete_id}/injuries` (sdv-py #1484). A call without `season` is a TypeScript type error; the old unseasoned route always answered 404. ([changelog](/CHANGELOG#espn_league_player_injuries-requires-season))
- **`espn_<league>_player_injuries` is removed for ten leagues** — MLS, Liga MX, UCL, UEL, NWSL, WC, WWC, college baseball, college softball and CFL (sdv-py #1508): the Core v2 route answered HTTP 500 for every athlete tried (CFL lists none). Every other league, `soccer` and `epl` included, keeps it. ([changelog](/CHANGELOG#espn_league_player_injuries-is-removed-for-ten-leagues))
- **`espn_mbb_scoreboard` and `espn_wbb_scoreboard` default to `groups: 50`** — Division I, as sdv-py's `league_defaults` (sdv-py's hand-written schedules already send it). Without `groups` ESPN answers a short featured list, so a call that omitted it now returns the full Division I slate. Pass `groups` to choose another set, or `groups: null` to send none (`undefined` and `''` keep the default). ([changelog](/CHANGELOG#espn_mbb_scoreboard-and-espn_wbb_scoreboard-default-to-groups-50))
- **`espn_<league>_players_index`: `active: null` sends no `active`** — In the twelve leagues that default `active` to `true` (nba, mbb, wbb, cfb, nfl, mlb, nhl, mch, wch, cricket, lacrosse, golf), an explicit `active: null` now sends nothing, so ESPN lists every athlete, active and inactive, as sdv-py does when `active` is `None`; it used to send `active` as `true`. Pass `active: true` or leave `active` out for the old result. ([changelog](/CHANGELOG#espn_league_players_index-active-null-sends-no-active))
- **`espn_<league>_game_propbets` requires `provider_id`** — It requests one sportsbook's prop bets, `.../odds/{provider_id}/propBets` (sdv-py #1676; 100 is DraftKings). A call without `provider_id` is a TypeScript type error; the old route always answered 404. ([changelog](/CHANGELOG#espn_league_game_propbets-requires-provider_id))
- **`espn_<league>_season_qbr`, `_season_qbr_week` and `_player_vs_player` parsed: one row per stat** — They gave one row per passer (or one row in all) with the stats as JSON text in `splits_categories` (sdv-py #1676). The `splits_*`, `$ref` and `*_$ref` columns are gone: read `split_name`, `athlete_id` / `team_id`. Raw QBR keeps its shape and now sends a `limit` of 500, so it returns every passer, not 25. ([changelog](/CHANGELOG#espn_league_season_qbr-_season_qbr_week-and-_player_vs_player-parsed-one-row-per-stat))
- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))
- **CFB and NFL calls with a `week` send the regular season** — The CDN schedule and scoreboard with a `week`, and `espnCfbCdnRankings` and `sdv.cfb.getRankings` with a week or a season, send season type 2 unless you pass another (sdv-py #1760). For the bowls or the final poll pass `season_type: 3` (`getRankings`: `seasontype: 3`) with `week: 1`. ([changelog](/CHANGELOG#cfb-and-nfl-calls-with-a-week-send-the-regular-season))
- **Cricket defaults to the IPL, and `espn_<league>_player_awards` returns every award** — `sdv.cricket` wrappers send `league: '8048'` (the default was a soccer slug). `player_awards` sends a `limit` of 500 by default, so it returns every award, not the first 25. ([changelog](/CHANGELOG#cricket-defaults-to-the-ipl-and-espn_league_player_awards-returns-every-award))
- **Boolean query params read text: `"false"` is false, and other text rejects** — `{ active: "false" }` sends `false` (any non-empty text sent `true`), and text other than true, false, 1 or 0 rejects the call. ([changelog](/CHANGELOG#boolean-query-params-read-text-false-is-false-and-other-text-rejects))

:::

:::danger Breaking in 4.0.0

- **Public names are sportsdataverse-py's** — `athlete` → `player`, `event` → `game` on every ESPN league; sdv-py's `name_pattern` on the native families (`nhlApiWeb*` → `nhl*`, `nflApi*` → `nfl*`, CBS's 16 shorts, the 3.0.0 file-stem names). Every pre-v4 name still works as a deprecated alias that warns once. ([changelog](/CHANGELOG#public-names-are-sportsdataverse-pys-every-pre-v4-and-300-name-is-a-deprecated-alias))
- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))

:::


# `cricket` — Core API

84 endpoints on `sdv.cricket`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnCricketPlayerAwards`

CRICKET — player awards (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/awards`

:::warning Deprecated

`espnCricketPlayerAwards` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_awards` / `espnCricketAthleteAwards`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerAwards({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_awards(...)
```

## `espnCricketPlayerCareerStats`

CRICKET — player career stats (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/statistics[/{stat_type}]`

:::warning Deprecated

`espnCricketPlayerCareerStats` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_career_stats` / `espnCricketAthleteCareerStats`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| `{stat_type}` | `stat_type` | no | `number \| string` — the `{stat_type}` path segment; optional |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_career_stats`):

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id |
| `split_name` | character | Statistics split name (e.g. "All Splits") |
| `category_name` | character | Stat category name (e.g. offensive, defensive) |
| `stat_name` | character | Stat name |
| `stat_abbreviation` | character | Stat abbreviation |
| `stat_value` | double | Stat value |
| `stat_display_value` | character | Stat value as ESPN displays it |
| `stat_description` | character | Stat description |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerCareerStats({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_career_stats(...)
```

## `espnCricketPlayerContracts`

CRICKET — player contracts (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/contracts`

:::warning Deprecated

`espnCricketPlayerContracts` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_contracts` / `espnCricketAthleteContracts`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerContracts({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_contracts(...)
```

## `espnCricketPlayerCore`

CRICKET — player core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}`

:::warning Deprecated

`espnCricketPlayerCore` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_core` / `espnCricketAthleteCore`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `tennis`, `racing`, `mma`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerCore({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_core(...)
```

## `espnCricketPlayerEventlog`

CRICKET — player eventlog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/eventlog`

:::warning Deprecated

`espnCricketPlayerEventlog` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_eventlog` / `espnCricketAthleteEventlog`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_eventlog`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `event_id` | character | ESPN event/game id |
| `competition_id` | character | ESPN competition id |
| `team_id` | character | ESPN team id |
| `played` | logical | Whether the athlete played in the game |
| `event_ref` | character | Core v2 `$ref` URL of the event |
| `competition_ref` | character | Core v2 `$ref` URL of the competition |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |
| `count` | integer | Total games in the event log (all pages) |
| `page_count` | integer | Number of pages in the event log (pass `page` for the rest) |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerEventlog({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_eventlog(...)
```

## `espnCricketPlayerInjuries`

CRICKET — player injuries (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/athletes/{athlete_id}/injuries`

:::warning Deprecated

`espnCricketPlayerInjuries` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_injuries` / `espnCricketAthleteInjuries`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| `{season}` | `season` | yes | `number \| string` — The year in the league's Core v2 seasons/\{year\} paths: the year the season ends for the NBA and NHL (2027 for 2026-27), the year it starts for soccer (2026 for 2026-27), and the calendar year for the NFL, MLB and college football |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerInjuries({ athlete_id: '253802', season: 2026 });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_injuries(...)
```

## `espnCricketPlayerNotes`

CRICKET — player notes (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/notes`

:::warning Deprecated

`espnCricketPlayerNotes` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news). ESPN answered HTTP 404 in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl for active athletes, LeBron James (1966), Patrick Mahomes (3139477), Shohei Ohtani (39832) and Connor McDavid (3895074) included (2026-12-15), and the athlete document links no notes route.

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_notes` / `espnCricketAthleteNotes`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerNotes({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_notes(...)
```

## `espnCricketPlayerRecords`

CRICKET — player records (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/records`

:::warning Deprecated

`espnCricketPlayerRecords` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news). ESPN answered zero items in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl, LeBron James (1966), Patrick Mahomes (3139477), Shohei Ohtani (39832) and Connor McDavid (3895074) included (2026-12-15).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_records` / `espnCricketAthleteRecords`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerRecords({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_records(...)
```

## `espnCricketPlayerSeasons`

CRICKET — player seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/seasons`

:::warning Deprecated

`espnCricketPlayerSeasons` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_seasons` / `espnCricketAthleteSeasons`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerSeasons({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_seasons(...)
```

## `espnCricketPlayerStatisticslog`

CRICKET — player statisticslog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/statisticslog`

:::warning Deprecated

`espnCricketPlayerStatisticslog` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_statisticslog` / `espnCricketAthleteStatisticslog`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerStatisticslog({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_statisticslog(...)
```

## `espnCricketPlayerVsPlayer`

CRICKET — player vs player (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes/{athlete_id}/vsathlete/{opp_id}`

:::warning Deprecated

`espnCricketPlayerVsPlayer` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_vs_athlete` / `espnCricketAthleteVsAthlete`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| `{opp_id}` | `opp_id` | yes | `number \| string` — the `{opp_id}` path segment |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_vs_athlete`):

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id of the batter, read from the payload's athlete link. |
| `opposing_athlete_id` | character | ESPN athlete id of the opposing pitcher, read from the payload's opposingAthlete link. |
| `split_name` | character | Name of the head-to-head split ("bvpCareer": the batter's career against the pitcher). |
| `category_name` | character | ESPN stat category of the row ("batting"). |
| `stat_name` | character | ESPN stat key in camelCase. |
| `stat_abbreviation` | character | Short label of the stat. |
| `stat_value` | double | Numeric value of the stat; null where ESPN sends no number. |
| `stat_display_value` | character | The value as ESPN displays it (a string). |
| `stat_description` | character | ESPN's one-sentence definition of the stat. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerVsPlayer({ athlete_id: '…', opp_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_vs_player(...)
```

## `espnCricketPlayersIndex`

CRICKET — players index (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/athletes`

:::warning Deprecated

`espnCricketPlayersIndex` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athletes_index` / `espnCricketAthletesIndex`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `active` | `active` | no | `boolean` — True for active athletes only, False for inactive ones, None to send no filter (every athlete). The NBA, NFL, MLB, NHL, men's and women's college basketball and hockey, college football and golf take it and default to True. Soccer, the CFL, UFL, XFL, the WNBA, the G League, the NBL, FIBA, Olympic and summer-league basketball, and college baseball and softball answer HTTP 400 for it, so they default to None. Core v2 serves no cricket at all (those wrappers are deprecated); default `true` (`null` omits it) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `100` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayersIndex({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_players_index(...)
```

## `espnCricketAward`

CRICKET — award (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/awards/{award_id}`

:::warning Deprecated

`espnCricketAward` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{award_id}` | `award_id` | yes | `number \| string` — the ESPN award id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketAward({ award_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_award(...)
```

## `espnCricketAwards`

CRICKET — awards (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/awards`

:::warning Deprecated

`espnCricketAwards` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketAwards({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_awards(...)
```

## `espnCricketCoach`

CRICKET — coach (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/coaches/{coach_id}`

:::warning Deprecated

`espnCricketCoach` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{coach_id}` | `coach_id` | yes | `number \| string` — the ESPN coach id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketCoach({ coach_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_coach(...)
```

## `espnCricketCoachRecord`

CRICKET — coach record (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/coaches/{coach_id}/record/{record_type}`

:::warning Deprecated

`espnCricketCoachRecord` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{coach_id}` | `coach_id` | yes | `number \| string` — the ESPN coach id |
| `{record_type}` | `record_type` | no | `number \| string` — the `{record_type}` path segment; optional; default `0` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketCoachRecord({ coach_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_coach_record(...)
```

## `espnCricketCoachSeason`

CRICKET — coach season (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/coaches/{coach_id}`

:::warning Deprecated

`espnCricketCoachSeason` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{coach_id}` | `coach_id` | yes | `number \| string` — the ESPN coach id |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketCoachSeason({ coach_id: '…', season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_coach_season(...)
```

## `espnCricketGame`

CRICKET — game (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}`

:::warning Deprecated

`espnCricketGame` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event` / `espnCricketEvent`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGame({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game(...)
```

## `espnCricketGameBroadcasts`

CRICKET — game broadcasts (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/broadcasts`

:::warning Deprecated

`espnCricketGameBroadcasts` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_broadcasts` / `espnCricketEventBroadcasts`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameBroadcasts({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_broadcasts(...)
```

## `espnCricketGameCompetition`

CRICKET — game competition (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}`

:::warning Deprecated

`espnCricketGameCompetition` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_competition` / `espnCricketEventCompetition`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameCompetition({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_competition(...)
```

## `espnCricketGameTeam`

CRICKET — game team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}`

:::warning Deprecated

`espnCricketGameTeam` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_competitor` / `espnCricketEventCompetitor`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameTeam({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_team(...)
```

## `espnCricketGameTeamLeaders`

CRICKET — game team leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/leaders`

:::warning Deprecated

`espnCricketGameTeamLeaders` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_competitor_leaders` / `espnCricketEventCompetitorLeaders`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_core_leaders`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `season_type` | integer | Season type id (1 pre, 2 regular, 3 post) |
| `event_id` | character | ESPN event id (from the payload `$ref`; null for season leaders) |
| `category_name` | character | Leader category name |
| `category_display_name` | character | Leader category display name |
| `category_short_display_name` | character | Leader category short display name |
| `category_abbreviation` | character | Leader category abbreviation |
| `sort_order` | integer | Rank within the category (1 = leader) |
| `athlete_id` | character | ESPN athlete id |
| `team_id` | character | ESPN team id |
| `value` | double | Stat value |
| `display_value` | character | Stat value as ESPN displays it |
| `short_display_value` | character | Short display value |
| `active` | logical | Whether the athlete is active, where ESPN says so (null otherwise) |
| `athlete_ref` | character | Core v2 `$ref` URL of the athlete |
| `team_ref` | character | Core v2 `$ref` URL of the team |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameTeamLeaders({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_team_leaders(...)
```

## `espnCricketGameTeamLinescores`

CRICKET — game team linescores (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/linescores`

:::warning Deprecated

`espnCricketGameTeamLinescores` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_competitor_linescores` / `espnCricketEventCompetitorLinescores`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_linescores`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 50 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_event_competitor_linescores`](../../reference/espn-parsed-returns#parse_event_competitor_linescores) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameTeamLinescores({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_team_linescores(...)
```

## `espnCricketGameTeamRecord`

CRICKET — game team record (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/records`

:::warning Deprecated

`espnCricketGameTeamRecord` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_competitor_record` / `espnCricketEventCompetitorRecord`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameTeamRecord({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_team_record(...)
```

## `espnCricketGameTeamRoster`

CRICKET — game team roster (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/roster`

:::warning Deprecated

`espnCricketGameTeamRoster` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_competitor_roster` / `espnCricketEventCompetitorRoster`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_roster`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `tennis`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_event_competitor_roster`](../../reference/espn-parsed-returns#parse_event_competitor_roster) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameTeamRoster({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_team_roster(...)
```

## `espnCricketGameTeamStatistics`

CRICKET — game team statistics (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/statistics`

:::warning Deprecated

`espnCricketGameTeamStatistics` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_competitor_statistics` / `espnCricketEventCompetitorStatistics`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_event_competitor_statistics`):

| col_name | type | description |
|---|---|---|
| `split_name` | character | Split / season-segment name |
| `category_name` | character | Statistic category name |
| `stat_name` | character | Statistic name |
| `stat_abbreviation` | character | Statistic abbreviation |
| `stat_value` | number | Numeric statistic value |
| `stat_display_value` | character | Formatted statistic value |
| `stat_description` | character | Statistic description |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameTeamStatistics({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_team_statistics(...)
```

## `espnCricketGameTeams`

CRICKET — game teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/competitors`

:::warning Deprecated

`espnCricketGameTeams` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_competitors` / `espnCricketEventCompetitors`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameTeams({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_teams(...)
```

## `espnCricketGameLeaders`

CRICKET — game leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/leaders`

:::warning Deprecated

`espnCricketGameLeaders` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_leaders` / `espnCricketEventLeaders`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_core_leaders`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `season_type` | integer | Season type id (1 pre, 2 regular, 3 post) |
| `event_id` | character | ESPN event id (from the payload `$ref`; null for season leaders) |
| `category_name` | character | Leader category name |
| `category_display_name` | character | Leader category display name |
| `category_short_display_name` | character | Leader category short display name |
| `category_abbreviation` | character | Leader category abbreviation |
| `sort_order` | integer | Rank within the category (1 = leader) |
| `athlete_id` | character | ESPN athlete id |
| `team_id` | character | ESPN team id |
| `value` | double | Stat value |
| `display_value` | character | Stat value as ESPN displays it |
| `short_display_value` | character | Short display value |
| `active` | logical | Whether the athlete is active, where ESPN says so (null otherwise) |
| `athlete_ref` | character | Core v2 `$ref` URL of the athlete |
| `team_ref` | character | Core v2 `$ref` URL of the team |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameLeaders({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_leaders(...)
```

## `espnCricketGameOdds`

CRICKET — game odds (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/odds`

:::warning Deprecated

`espnCricketGameOdds` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_odds` / `espnCricketEventOdds`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameOdds({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_odds(...)
```

## `espnCricketGameOfficialDetail`

CRICKET — game official detail (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/officials/{official_id}`

:::warning Deprecated

`espnCricketGameOfficialDetail` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_official_detail` / `espnCricketEventOfficialDetail`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{official_id}` | `official_id` | yes | `number \| string` — the `{official_id}` path segment |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 41 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameOfficialDetail({ event_id: '…', official_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_official_detail(...)
```

## `espnCricketGameOfficials`

CRICKET — game officials (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/officials`

:::warning Deprecated

`espnCricketGameOfficials` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_officials` / `espnCricketEventOfficials`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameOfficials({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_officials(...)
```

## `espnCricketGamePlay`

CRICKET — game play (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/plays/{play_id}`

:::warning Deprecated

`espnCricketGamePlay` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_play` / `espnCricketEventPlay`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{play_id}` | `play_id` | yes | `number \| string` — the `{play_id}` path segment |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGamePlay({ event_id: '…', play_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_play(...)
```

## `espnCricketGamePlayPersonnel`

CRICKET — game play personnel (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/plays/{play_id}/personnel`

:::warning Deprecated

`espnCricketGamePlayPersonnel` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_play_personnel` / `espnCricketEventPlayPersonnel`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{play_id}` | `play_id` | yes | `number \| string` — the `{play_id}` path segment |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_event_play_personnel`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event (game) id, read from the payload's $ref. |
| `competition_id` | character | ESPN competition id, read from the payload's $ref (the event id for a single-competition game). |
| `play_id` | character | ESPN play id, read from the payload's $ref. |
| `team_id` | character | ESPN team id of the athlete's side, read from the competitor link. |
| `athlete_id` | character | ESPN athlete id, read from the entry's athlete link. |
| `position_id` | character | ESPN position id the athlete is listed at, read from the entry's position link. |
| `whereabouts_id` | character | ESPN id of the athlete's whereabouts on the play (1 = in play). |
| `whereabouts_name` | character | ESPN key of the athlete's whereabouts (e.g., "ROSTER_WHEREABOUTS_IN_PLAY"). |
| `whereabouts_description` | character | The whereabouts as ESPN describes it (e.g., "In Play"). |
| `athlete_ref` | character | Core v2 URL of the athlete for that season. |
| `statistics_ref` | character | Core v2 URL of the athlete's statistics for the game. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGamePlayPersonnel({ event_id: '…', play_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_play_personnel(...)
```

## `espnCricketGamePlays`

CRICKET — game plays (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/plays`

:::warning Deprecated

`espnCricketGamePlays` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_plays` / `espnCricketEventPlays`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_plays`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_event_plays`](../../reference/espn-parsed-returns#parse_event_plays) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGamePlays({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_plays(...)
```

## `espnCricketGamePowerindex`

CRICKET — game powerindex (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/powerindex`

:::warning Deprecated

`espnCricketGamePowerindex` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_powerindex` / `espnCricketEventPowerindex`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGamePowerindex({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_powerindex(...)
```

## `espnCricketGamePredictor`

CRICKET — game predictor (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/predictor`

:::warning Deprecated

`espnCricketGamePredictor` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_predictor` / `espnCricketEventPredictor`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGamePredictor({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_predictor(...)
```

## `espnCricketGameProbabilities`

CRICKET — game probabilities (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/probabilities`

:::warning Deprecated

`espnCricketGameProbabilities` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_probabilities` / `espnCricketEventProbabilities`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `300` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameProbabilities({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_probabilities(...)
```

## `espnCricketGamePropbets`

CRICKET — game propbets (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/odds/{provider_id}/propBets`

:::warning Deprecated

`espnCricketGamePropbets` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_propbets` / `espnCricketEventPropbets`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{provider_id}` | `provider_id` | yes | `number \| string` — ESPN odds provider id (`100` is DraftKings); the `provider_id` column of the `event_odds` wrapper lists the books quoting the game |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGamePropbets({ event_id: '…', provider_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_propbets(...)
```

## `espnCricketGameScoringplays`

CRICKET — game scoringplays (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/scoringplays`

:::warning Deprecated

`espnCricketGameScoringplays` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnCricketSummary`](./site.md#espncricketsummary) instead. ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news). ESPN answered HTTP 404 for a played game in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl (2026-12-15), and the competition document links no scoringplays route. The game summary has them: football in its scoring_plays frame, other sports in its plays rows where scoring_play is true.

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_scoringplays` / `espnCricketEventScoringplays`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameScoringplays({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_scoringplays(...)
```

**See also:**

- [`espnCricketSummary`](./site.md#espncricketsummary) — its replacement; this wrapper is deprecated.

## `espnCricketGameSituation`

CRICKET — game situation (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/situation`

:::warning Deprecated

`espnCricketGameSituation` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_situation` / `espnCricketEventSituation`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 43 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `rugby`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameSituation({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_situation(...)
```

## `espnCricketGameStatus`

CRICKET — game status (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events/{event_id}/competitions/{cid}/status`

:::warning Deprecated

`espnCricketGameStatus` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_event_status` / `espnCricketEventStatus`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGameStatus({ event_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_game_status(...)
```

## `espnCricketGames`

CRICKET — games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/events`

:::warning Deprecated

`espnCricketGames` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_events` / `espnCricketEvents`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `dates` | `dates` | no | `number \| string` — a date `YYYYMMDD`, a range `YYYYMMDD-YYYYMMDD` or a season year `YYYY` |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketGames({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_games(...)
```

## `espnCricketFranchise`

CRICKET — franchise (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/franchises/{franchise_id}`

:::warning Deprecated

`espnCricketFranchise` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{franchise_id}` | `franchise_id` | yes | `number \| string` — the ESPN franchise id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 44 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `rugby`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketFranchise({ franchise_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_franchise(...)
```

## `espnCricketFranchises`

CRICKET — franchises (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/franchises`

:::warning Deprecated

`espnCricketFranchises` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketFranchises({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_franchises(...)
```

## `espnCricketLeadersCore`

CRICKET — leaders core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/leaders`

:::warning Deprecated

`espnCricketLeadersCore` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_core_leaders`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `season_type` | integer | Season type id (1 pre, 2 regular, 3 post) |
| `event_id` | character | ESPN event id (from the payload `$ref`; null for season leaders) |
| `category_name` | character | Leader category name |
| `category_display_name` | character | Leader category display name |
| `category_short_display_name` | character | Leader category short display name |
| `category_abbreviation` | character | Leader category abbreviation |
| `sort_order` | integer | Rank within the category (1 = leader) |
| `athlete_id` | character | ESPN athlete id |
| `team_id` | character | ESPN team id |
| `value` | double | Stat value |
| `display_value` | character | Stat value as ESPN displays it |
| `short_display_value` | character | Short display value |
| `active` | logical | Whether the athlete is active, where ESPN says so (null otherwise) |
| `athlete_ref` | character | Core v2 `$ref` URL of the athlete |
| `team_ref` | character | Core v2 `$ref` URL of the team |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketLeadersCore({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_leaders_core(...)
```

## `espnCricketLeagueCalendar`

CRICKET — league calendar (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/calendar/{calendar_type}`

:::warning Deprecated

`espnCricketLeagueCalendar` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{calendar_type}` | `calendar_type` | no | `number \| string` — `ondays` (days with games, the default), `offdays`, or ESPN's `whitelist` / `blacklist` date lists; optional; default `ondays` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_league_calendar`): an object of 2 tables.

**`dates`**

| col_name | type | description |
|---|---|---|
| `date` | character | One listed date, as ESPN's ISO timestamp (e.g., "2026-10-03T07:00Z"). |
| `calendar_type` | character | The calendar the dates come from ("ondays", "offdays", "blacklist" or "whitelist"). |
| `start_date` | character | First day of the calendar's window (the current season). |
| `end_date` | character | Last day of the calendar's window. |

**`sections`**

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the calendar, read from the payload's season link (/seasons/\<year\>). |
| `season_type` | integer | ESPN season type of the section (1 preseason, 2 regular season, 3 postseason, 4 off season, 5 the NBA's play-in). |
| `section_label` | character | Name of the season type (e.g., "Regular Season"). |
| `section_detail` | character | Date range of the season type as ESPN displays it (e.g., "Oct 20-Apr 11"); null where ESPN gives none. |
| `section_start_date` | character | First day of the season type, as ESPN's ISO timestamp. |
| `section_end_date` | character | Last day of the season type, as ESPN's ISO timestamp. |
| `week` | integer | Week number within the season type; null for a season type without weeks. |
| `week_label` | character | Name of the week (e.g., "Week 1", "Preseason Week 1"); null for a season type without weeks. |
| `week_alternate_label` | character | ESPN's alternate name of the week; null for a season type without weeks. |
| `week_detail` | character | Date range of the week as ESPN displays it (e.g., "Sep 6-15"). |
| `week_start_date` | character | First day of the week, as ESPN's ISO timestamp. |
| `week_end_date` | character | Last day of the week, as ESPN's ISO timestamp. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketLeagueCalendar({  });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_league_calendar(...)
```

## `espnCricketLeagueNotes`

CRICKET — league notes (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/notes`

:::warning Deprecated

`espnCricketLeagueNotes` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news). ESPN answered zero items in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl (2026-12-15; also zero in all eight on 2026-10-07).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketLeagueNotes({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_league_notes(...)
```

## `espnCricketLeagueRoot`

CRICKET — league root (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}`

:::warning Deprecated

`espnCricketLeagueRoot` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketLeagueRoot({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_league_root(...)
```

## `espnCricketPosition`

CRICKET — position (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/positions/{position_id}`

:::warning Deprecated

`espnCricketPosition` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{position_id}` | `position_id` | yes | `number \| string` — the ESPN position id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 43 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `rugby`, `rugby_league`, `australian_football`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPosition({ position_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_position(...)
```

## `espnCricketPositions`

CRICKET — positions (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/positions`

:::warning Deprecated

`espnCricketPositions` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPositions({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_positions(...)
```

## `espnCricketSeasonPlayers`

CRICKET — season players (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/athletes`

:::warning Deprecated

`espnCricketSeasonPlayers` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_season_athletes` / `espnCricketSeasonAthletes`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `100` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonPlayers({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_players(...)
```

## `espnCricketSeasonAwards`

CRICKET — season awards (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/awards`

:::warning Deprecated

`espnCricketSeasonAwards` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonAwards({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_awards(...)
```

## `espnCricketSeasonCoaches`

CRICKET — season coaches (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/coaches`

:::warning Deprecated

`espnCricketSeasonCoaches` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_coaches`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_coaches`](../../reference/espn-parsed-returns#parse_coaches) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonCoaches({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_coaches(...)
```

## `espnCricketSeasonDraft`

CRICKET — season draft (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/draft`

:::warning Deprecated

`espnCricketSeasonDraft` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_draft`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_draft`](../../reference/espn-parsed-returns#parse_draft) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonDraft({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_draft(...)
```

## `espnCricketSeasonDraftRoundPicks`

CRICKET — season draft round picks (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/draft/rounds/{round_num}/picks`

:::warning Deprecated

`espnCricketSeasonDraftRoundPicks` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news). ESPN answered HTTP 404 for round 1 of the latest draft in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl (2026-12-15). The draft's rounds route lists every round with its picks; filter it by round_number.

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{round_num}` | `round_num` | yes | `number \| string` — the `{round_num}` path segment |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonDraftRoundPicks({ season: '…', round_num: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_draft_round_picks(...)
```

## `espnCricketSeasonDraftRounds`

CRICKET — season draft rounds (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/draft/rounds`

:::warning Deprecated

`espnCricketSeasonDraftRounds` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_draft_rounds`):

| col_name | type | description |
|---|---|---|
| `round_number` | integer | Round of the pick, read from the round it is listed under. |
| `pick` | integer | Pick number within the round. |
| `overall` | integer | Overall pick number in the draft. |
| `traded` | logical | Whether the pick was traded. |
| `trade_note` | character | ESPN's note on how the team got the pick (e.g., "via IND"); it can be set when traded is false. |
| `status_id` | character | ESPN status id of the pick (3 is selection made). |
| `status_name` | character | Status key of the pick (e.g., "SELECTION_MADE"). |
| `status_description` | character | Status of the pick (e.g., "Selection Made"). |
| `athlete_$ref` | character | Core v2 URL of the drafted player's draft profile (/draft/athletes/\<id\>); that id is not the athlete id. |
| `team_$ref` | character | Core v2 URL of the team holding the pick. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonDraftRounds({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_draft_rounds(...)
```

## `espnCricketSeasonFreeagents`

CRICKET — season freeagents (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/freeagents`

:::warning Deprecated

`espnCricketSeasonFreeagents` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnCricketTransactions`](./site.md#espncrickettransactions) instead. ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news). ESPN answered zero items for nfl, cfb, mlb and nhl (seasons 2025 to 2027) and HTTP 400 ("FreeAgent not supported") for nba, wnba, mbb and wbb (2026-12-15); hoopR documents the route as dead since 2026-05. Signings appear in the league transactions feed.

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonFreeagents({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_freeagents(...)
```

**See also:**

- [`espnCricketTransactions`](./site.md#espncrickettransactions) — its replacement; this wrapper is deprecated.

## `espnCricketSeasonFutures`

CRICKET — season futures (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/futures`

:::warning Deprecated

`espnCricketSeasonFutures` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonFutures({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_futures(...)
```

## `espnCricketSeasonGroup`

CRICKET — season group (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/groups/{group_id}`

:::warning Deprecated

`espnCricketSeasonGroup` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{group_id}` | `group_id` | yes | `number \| string` — the `{group_id}` path segment |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `volleyball`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonGroup({ season: '…', season_type: '…', group_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_group(...)
```

## `espnCricketSeasonGroupChildren`

CRICKET — season group children (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/groups/{group_id}/children`

:::warning Deprecated

`espnCricketSeasonGroupChildren` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{group_id}` | `group_id` | yes | `number \| string` — the `{group_id}` path segment |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonGroupChildren({ season: '…', season_type: '…', group_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_group_children(...)
```

## `espnCricketSeasonGroupTeams`

CRICKET — season group teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/groups/{group_id}/teams`

:::warning Deprecated

`espnCricketSeasonGroupTeams` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{group_id}` | `group_id` | yes | `number \| string` — the `{group_id}` path segment |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonGroupTeams({ season: '…', season_type: '…', group_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_group_teams(...)
```

## `espnCricketSeasonGroups`

CRICKET — season groups (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/groups`

:::warning Deprecated

`espnCricketSeasonGroups` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonGroups({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_groups(...)
```

## `espnCricketSeasonInfo`

CRICKET — season info (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}`

:::warning Deprecated

`espnCricketSeasonInfo` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonInfo({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_info(...)
```

## `espnCricketSeasonPointer`

CRICKET — season pointer (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/season`

:::warning Deprecated

`espnCricketSeasonPointer` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonPointer({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_pointer(...)
```

## `espnCricketSeasonPowerindex`

CRICKET — season powerindex (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/powerindex[/{team_id}]`

:::warning Deprecated

`espnCricketSeasonPowerindex` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{team_id}` | `team_id` | no | `number \| string` — the ESPN team id (see `espn_<league>_teams`); optional |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonPowerindex({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_powerindex(...)
```

## `espnCricketSeasonPowerindexLeaders`

CRICKET — season powerindex leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/powerindex/leaders`

:::warning Deprecated

`espnCricketSeasonPowerindexLeaders` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonPowerindexLeaders({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_powerindex_leaders(...)
```

## `espnCricketSeasonTeam`

CRICKET — season team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/teams/{team_id}`

:::warning Deprecated

`espnCricketSeasonTeam` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonTeam({ season: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_team(...)
```

## `espnCricketSeasonTeams`

CRICKET — season teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/teams`

:::warning Deprecated

`espnCricketSeasonTeams` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonTeams({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_teams(...)
```

## `espnCricketSeasonType`

CRICKET — season type (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}`

:::warning Deprecated

`espnCricketSeasonType` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonType({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_type(...)
```

## `espnCricketSeasonTypeCorrections`

CRICKET — season type corrections (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/corrections`

:::warning Deprecated

`espnCricketSeasonTypeCorrections` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonTypeCorrections({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_type_corrections(...)
```

## `espnCricketSeasonTypeLeaders`

CRICKET — season type leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/leaders`

:::warning Deprecated

`espnCricketSeasonTypeLeaders` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_core_leaders`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `season_type` | integer | Season type id (1 pre, 2 regular, 3 post) |
| `event_id` | character | ESPN event id (from the payload `$ref`; null for season leaders) |
| `category_name` | character | Leader category name |
| `category_display_name` | character | Leader category display name |
| `category_short_display_name` | character | Leader category short display name |
| `category_abbreviation` | character | Leader category abbreviation |
| `sort_order` | integer | Rank within the category (1 = leader) |
| `athlete_id` | character | ESPN athlete id |
| `team_id` | character | ESPN team id |
| `value` | double | Stat value |
| `display_value` | character | Stat value as ESPN displays it |
| `short_display_value` | character | Short display value |
| `active` | logical | Whether the athlete is active, where ESPN says so (null otherwise) |
| `athlete_ref` | character | Core v2 `$ref` URL of the athlete |
| `team_ref` | character | Core v2 `$ref` URL of the team |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonTypeLeaders({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_type_leaders(...)
```

## `espnCricketSeasonTypes`

CRICKET — season types (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types`

:::warning Deprecated

`espnCricketSeasonTypes` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonTypes({ season: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_types(...)
```

## `espnCricketSeasonWeek`

CRICKET — season week (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/weeks/{week}`

:::warning Deprecated

`espnCricketSeasonWeek` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{week}` | `week` | yes | `number \| string` — the week of the season (football) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 44 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonWeek({ season: '…', season_type: '…', week: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_week(...)
```

## `espnCricketSeasonWeekGames`

CRICKET — season week games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/weeks/{week}/events`

:::warning Deprecated

`espnCricketSeasonWeekGames` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_season_week_events` / `espnCricketSeasonWeekEvents`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{week}` | `week` | yes | `number \| string` — the week of the season (football) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonWeekGames({ season: '…', season_type: '…', week: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_week_games(...)
```

## `espnCricketSeasonWeekPowerindex`

CRICKET — season week powerindex (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/weeks/{week}/powerindex`

:::warning Deprecated

`espnCricketSeasonWeekPowerindex` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{week}` | `week` | yes | `number \| string` — the week of the season (football) |
| `limit` | `limit` | no | `number \| string` — Page size for this weekly power-index table; pass a limit large enough to avoid paging (table size varies by sport/league -- CFB's FBS table alone is ~134 rows) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonWeekPowerindex({ season: '…', season_type: '…', week: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_week_powerindex(...)
```

## `espnCricketSeasonWeeks`

CRICKET — season weeks (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons/{season}/types/{season_type}/weeks`

:::warning Deprecated

`espnCricketSeasonWeeks` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasonWeeks({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_season_weeks(...)
```

## `espnCricketSeasons`

CRICKET — seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/seasons`

:::warning Deprecated

`espnCricketSeasons` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSeasons({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_seasons(...)
```

## `espnCricketStandingsCore`

CRICKET — standings core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/standings`

:::warning Deprecated

`espnCricketStandingsCore` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketStandingsCore({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_standings_core(...)
```

## `espnCricketTalentpicks`

CRICKET — talentpicks (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/talentpicks`

:::warning Deprecated

`espnCricketTalentpicks` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTalentpicks({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_talentpicks(...)
```

## `espnCricketTeamCore`

CRICKET — team core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/teams/{team_id}`

:::warning Deprecated

`espnCricketTeamCore` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamCore({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_core(...)
```

## `espnCricketTeamsCore`

CRICKET — teams core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/teams`

:::warning Deprecated

`espnCricketTeamsCore` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamsCore({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_teams_core(...)
```

## `espnCricketTournaments`

CRICKET — tournaments (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/tournaments`

:::warning Deprecated

`espnCricketTournaments` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTournaments({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_tournaments(...)
```

## `espnCricketVenue`

CRICKET — venue (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/venues/{venue_id}`

:::warning Deprecated

`espnCricketVenue` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{venue_id}` | `venue_id` | yes | `number \| string` — the ESPN venue id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 47 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketVenue({ venue_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_venue(...)
```

## `espnCricketVenues`

CRICKET — venues (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/cricket/leagues/{league}/venues`

:::warning Deprecated

`espnCricketVenues` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN Core v2 serves no cricket: /v2/sports/cricket/leagues lists no leagues, and /v2/sports/cricket/leagues/8048 answers HTTP 400 "Invalid sport/league combination" for every route (checked 2026-12-03). Use the Site v2 cricket wrappers instead (espn_cricket_scoreboard, espn_cricket_summary, espn_cricket_standings, espn_cricket_news).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketVenues({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_venues(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
