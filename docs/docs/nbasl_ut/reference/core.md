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


# `nbasl_ut` — Core API

84 endpoints on `sdv.nbasl_ut`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnNbaslUtPlayerAwards`

NBASL_UT — player awards (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/awards`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtPlayerAwards({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_awards(...)
```

## `espnNbaslUtPlayerCareerStats`

NBASL_UT — player career stats (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/statistics[/{stat_type}]`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtPlayerCareerStats({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_career_stats(...)
```

## `espnNbaslUtPlayerContracts`

NBASL_UT — player contracts (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/contracts`

| API param | JS | required | description |
|---|---|---|---|
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtPlayerContracts({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_contracts(...)
```

## `espnNbaslUtPlayerCore`

NBASL_UT — player core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `tennis`, `racing`, `mma`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtPlayerCore({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_core(...)
```

## `espnNbaslUtPlayerEventlog`

NBASL_UT — player eventlog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/eventlog`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtPlayerEventlog({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_eventlog(...)
```

## `espnNbaslUtPlayerInjuries`

NBASL_UT — player injuries (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/athletes/{athlete_id}/injuries`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtPlayerInjuries({ athlete_id: '5367328', season: 2026 });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_injuries(...)
```

**See also:**

- [`espnNbaslUtInjuries`](./site.md#espnnbaslutinjuries) — the league-wide injury feed, every team in one request (Site v2).

## `espnNbaslUtPlayerNotes`

NBASL_UT — player notes (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/notes`

:::warning Deprecated

`espnNbaslUtPlayerNotes` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN answered HTTP 404 in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl for active athletes, LeBron James (1966), Patrick Mahomes (3139477), Shohei Ohtani (39832) and Connor McDavid (3895074) included (2026-12-15), and the athlete document links no notes route.

:::

| API param | JS | required | description |
|---|---|---|---|
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtPlayerNotes({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_notes(...)
```

## `espnNbaslUtPlayerRecords`

NBASL_UT — player records (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/records`

:::warning Deprecated

`espnNbaslUtPlayerRecords` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN answered zero items in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl, LeBron James (1966), Patrick Mahomes (3139477), Shohei Ohtani (39832) and Connor McDavid (3895074) included (2026-12-15).

:::

| API param | JS | required | description |
|---|---|---|---|
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtPlayerRecords({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_records(...)
```

## `espnNbaslUtPlayerSeasons`

NBASL_UT — player seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/seasons`

| API param | JS | required | description |
|---|---|---|---|
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtPlayerSeasons({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_seasons(...)
```

## `espnNbaslUtPlayerStatisticslog`

NBASL_UT — player statisticslog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/statisticslog`

| API param | JS | required | description |
|---|---|---|---|
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtPlayerStatisticslog({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_statisticslog(...)
```

## `espnNbaslUtPlayerVsPlayer`

NBASL_UT — player vs player (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes/{athlete_id}/vsathlete/{opp_id}`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtPlayerVsPlayer({ athlete_id: '…', opp_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_player_vs_player(...)
```

## `espnNbaslUtPlayersIndex`

NBASL_UT — players index (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/athletes`

| API param | JS | required | description |
|---|---|---|---|
| `active` | `active` | no | `boolean` — True for active athletes only, False for inactive ones, None to send no filter (every athlete). The NBA, NFL, MLB, NHL, men's and women's college basketball and hockey, college football and golf take it and default to True. Soccer, the CFL, UFL, XFL, the WNBA, the G League, the NBL, FIBA, Olympic and summer-league basketball, and college baseball and softball answer HTTP 400 for it, so they default to None. Core v2 serves no cricket at all (those wrappers are deprecated); not sent for this league unless you pass it |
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
await sdv.nbasl_ut.espnNbaslUtPlayersIndex({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_players_index(...)
```

## `espnNbaslUtAward`

NBASL_UT — award (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/awards/{award_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{award_id}` | `award_id` | yes | `number \| string` — the ESPN award id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtAward({ award_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_award(...)
```

## `espnNbaslUtAwards`

NBASL_UT — awards (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/awards`

| API param | JS | required | description |
|---|---|---|---|
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtAwards({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_awards(...)
```

## `espnNbaslUtCoach`

NBASL_UT — coach (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/coaches/{coach_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{coach_id}` | `coach_id` | yes | `number \| string` — the ESPN coach id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtCoach({ coach_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_coach(...)
```

## `espnNbaslUtCoachRecord`

NBASL_UT — coach record (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/coaches/{coach_id}/record/{record_type}`

| API param | JS | required | description |
|---|---|---|---|
| `{coach_id}` | `coach_id` | yes | `number \| string` — the ESPN coach id |
| `{record_type}` | `record_type` | no | `number \| string` — the `{record_type}` path segment; optional; default `0` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtCoachRecord({ coach_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_coach_record(...)
```

## `espnNbaslUtCoachSeason`

NBASL_UT — coach season (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/coaches/{coach_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{coach_id}` | `coach_id` | yes | `number \| string` — the ESPN coach id |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtCoachSeason({ coach_id: '…', season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_coach_season(...)
```

## `espnNbaslUtGame`

NBASL_UT — game (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGame({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game(...)
```

## `espnNbaslUtGameBroadcasts`

NBASL_UT — game broadcasts (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/broadcasts`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameBroadcasts({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_broadcasts(...)
```

## `espnNbaslUtGameCompetition`

NBASL_UT — game competition (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGameCompetition({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_competition(...)
```

## `espnNbaslUtGameTeam`

NBASL_UT — game team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/competitors/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGameTeam({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_team(...)
```

## `espnNbaslUtGameTeamLeaders`

NBASL_UT — game team leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/competitors/{team_id}/leaders`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameTeamLeaders({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_team_leaders(...)
```

## `espnNbaslUtGameTeamLinescores`

NBASL_UT — game team linescores (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/competitors/{team_id}/linescores`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_linescores`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 50 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_event_competitor_linescores`](../../reference/espn-parsed-returns#parse_event_competitor_linescores) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGameTeamLinescores({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_team_linescores(...)
```

## `espnNbaslUtGameTeamRecord`

NBASL_UT — game team record (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/competitors/{team_id}/records`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameTeamRecord({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_team_record(...)
```

## `espnNbaslUtGameTeamRoster`

NBASL_UT — game team roster (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/competitors/{team_id}/roster`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_roster`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `tennis`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_event_competitor_roster`](../../reference/espn-parsed-returns#parse_event_competitor_roster) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGameTeamRoster({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_team_roster(...)
```

## `espnNbaslUtGameTeamStatistics`

NBASL_UT — game team statistics (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/competitors/{team_id}/statistics`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameTeamStatistics({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_team_statistics(...)
```

## `espnNbaslUtGameTeams`

NBASL_UT — game teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/competitors`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameTeams({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_teams(...)
```

## `espnNbaslUtGameLeaders`

NBASL_UT — game leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/leaders`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameLeaders({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_leaders(...)
```

## `espnNbaslUtGameOdds`

NBASL_UT — game odds (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/odds`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameOdds({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_odds(...)
```

## `espnNbaslUtGameOfficialDetail`

NBASL_UT — game official detail (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/officials/{official_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{official_id}` | `official_id` | yes | `number \| string` — the `{official_id}` path segment |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 41 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGameOfficialDetail({ event_id: '…', official_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_official_detail(...)
```

## `espnNbaslUtGameOfficials`

NBASL_UT — game officials (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/officials`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameOfficials({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_officials(...)
```

## `espnNbaslUtGamePlay`

NBASL_UT — game play (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/plays/{play_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{play_id}` | `play_id` | yes | `number \| string` — the `{play_id}` path segment |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGamePlay({ event_id: '…', play_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_play(...)
```

## `espnNbaslUtGamePlayPersonnel`

NBASL_UT — game play personnel (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/plays/{play_id}/personnel`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGamePlayPersonnel({ event_id: '…', play_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_play_personnel(...)
```

## `espnNbaslUtGamePlays`

NBASL_UT — game plays (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/plays`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_plays`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_event_plays`](../../reference/espn-parsed-returns#parse_event_plays) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGamePlays({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_plays(...)
```

## `espnNbaslUtGamePowerindex`

NBASL_UT — game powerindex (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/powerindex`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGamePowerindex({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_powerindex(...)
```

## `espnNbaslUtGamePredictor`

NBASL_UT — game predictor (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/predictor`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGamePredictor({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_predictor(...)
```

## `espnNbaslUtGameProbabilities`

NBASL_UT — game probabilities (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/probabilities`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameProbabilities({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_probabilities(...)
```

## `espnNbaslUtGamePropbets`

NBASL_UT — game propbets (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/odds/{provider_id}/propBets`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGamePropbets({ event_id: '…', provider_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_propbets(...)
```

## `espnNbaslUtGameScoringplays`

NBASL_UT — game scoringplays (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/scoringplays`

:::warning Deprecated

`espnNbaslUtGameScoringplays` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnNbaslUtSummary`](./site.md#espnnbaslutsummary) instead. ESPN answered HTTP 404 for a played game in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl (2026-12-15), and the competition document links no scoringplays route. The game summary has them: football in its scoring_plays frame, other sports in its plays rows where scoring_play is true.

:::

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGameScoringplays({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_scoringplays(...)
```

**See also:**

- [`espnNbaslUtSummary`](./site.md#espnnbaslutsummary) — its replacement; this wrapper is deprecated.

## `espnNbaslUtGameSituation`

NBASL_UT — game situation (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/situation`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 43 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `rugby`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGameSituation({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_situation(...)
```

## `espnNbaslUtGameStatus`

NBASL_UT — game status (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events/{event_id}/competitions/{cid}/status`

| API param | JS | required | description |
|---|---|---|---|
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtGameStatus({ event_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_game_status(...)
```

## `espnNbaslUtGames`

NBASL_UT — games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/events`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtGames({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_games(...)
```

## `espnNbaslUtFranchise`

NBASL_UT — franchise (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/franchises/{franchise_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{franchise_id}` | `franchise_id` | yes | `number \| string` — the ESPN franchise id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 44 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `rugby`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtFranchise({ franchise_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_franchise(...)
```

## `espnNbaslUtFranchises`

NBASL_UT — franchises (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/franchises`

| API param | JS | required | description |
|---|---|---|---|
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtFranchises({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_franchises(...)
```

## `espnNbaslUtLeadersCore`

NBASL_UT — leaders core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/leaders`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtLeadersCore({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_leaders_core(...)
```

## `espnNbaslUtLeagueCalendar`

NBASL_UT — league calendar (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/calendar/{calendar_type}`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtLeagueCalendar({  });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_league_calendar(...)
```

## `espnNbaslUtLeagueNotes`

NBASL_UT — league notes (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/notes`

:::warning Deprecated

`espnNbaslUtLeagueNotes` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN answered zero items in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl (2026-12-15; also zero in all eight on 2026-10-07).

:::

| API param | JS | required | description |
|---|---|---|---|
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtLeagueNotes({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_league_notes(...)
```

## `espnNbaslUtLeagueRoot`

NBASL_UT — league root (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah`

| API param | JS | required | description |
|---|---|---|---|
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtLeagueRoot({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_league_root(...)
```

## `espnNbaslUtPosition`

NBASL_UT — position (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/positions/{position_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{position_id}` | `position_id` | yes | `number \| string` — the ESPN position id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 43 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `rugby`, `rugby_league`, `australian_football`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtPosition({ position_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_position(...)
```

## `espnNbaslUtPositions`

NBASL_UT — positions (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/positions`

| API param | JS | required | description |
|---|---|---|---|
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtPositions({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_positions(...)
```

## `espnNbaslUtSeasonPlayers`

NBASL_UT — season players (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/athletes`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonPlayers({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_players(...)
```

## `espnNbaslUtSeasonAwards`

NBASL_UT — season awards (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/awards`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonAwards({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_awards(...)
```

## `espnNbaslUtSeasonCoaches`

NBASL_UT — season coaches (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/coaches`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_coaches`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_coaches`](../../reference/espn-parsed-returns#parse_coaches) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonCoaches({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_coaches(...)
```

## `espnNbaslUtSeasonDraft`

NBASL_UT — season draft (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/draft`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_draft`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_draft`](../../reference/espn-parsed-returns#parse_draft) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonDraft({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_draft(...)
```

## `espnNbaslUtSeasonDraftRoundPicks`

NBASL_UT — season draft round picks (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/draft/rounds/{round_num}/picks`

:::warning Deprecated

`espnNbaslUtSeasonDraftRoundPicks` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnNbaslUtSeasonDraftRounds`](./core.md#espnnbaslutseasondraftrounds) instead. ESPN answered HTTP 404 for round 1 of the latest draft in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl (2026-12-15). The draft's rounds route lists every round with its picks; filter it by round_number.

:::

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonDraftRoundPicks({ season: '…', round_num: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_draft_round_picks(...)
```

**See also:**

- [`espnNbaslUtSeasonDraftRounds`](./core.md#espnnbaslutseasondraftrounds) — its replacement; this wrapper is deprecated.

## `espnNbaslUtSeasonDraftRounds`

NBASL_UT — season draft rounds (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/draft/rounds`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonDraftRounds({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_draft_rounds(...)
```

## `espnNbaslUtSeasonFreeagents`

NBASL_UT — season freeagents (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/freeagents`

:::warning Deprecated

`espnNbaslUtSeasonFreeagents` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnNbaslUtTransactions`](./site.md#espnnbasluttransactions) instead. ESPN answered zero items for nfl, cfb, mlb and nhl (seasons 2025 to 2027) and HTTP 400 ("FreeAgent not supported") for nba, wnba, mbb and wbb (2026-12-15); hoopR documents the route as dead since 2026-05. Signings appear in the league transactions feed.

:::

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonFreeagents({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_freeagents(...)
```

**See also:**

- [`espnNbaslUtTransactions`](./site.md#espnnbasluttransactions) — its replacement; this wrapper is deprecated.

## `espnNbaslUtSeasonFutures`

NBASL_UT — season futures (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/futures`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonFutures({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_futures(...)
```

## `espnNbaslUtSeasonGroup`

NBASL_UT — season group (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/groups/{group_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{group_id}` | `group_id` | yes | `number \| string` — the `{group_id}` path segment |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `volleyball`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonGroup({ season: '…', season_type: '…', group_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_group(...)
```

## `espnNbaslUtSeasonGroupChildren`

NBASL_UT — season group children (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/groups/{group_id}/children`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonGroupChildren({ season: '…', season_type: '…', group_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_group_children(...)
```

## `espnNbaslUtSeasonGroupTeams`

NBASL_UT — season group teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/groups/{group_id}/teams`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonGroupTeams({ season: '…', season_type: '…', group_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_group_teams(...)
```

## `espnNbaslUtSeasonGroups`

NBASL_UT — season groups (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/groups`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonGroups({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_groups(...)
```

## `espnNbaslUtSeasonInfo`

NBASL_UT — season info (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonInfo({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_info(...)
```

## `espnNbaslUtSeasonPointer`

NBASL_UT — season pointer (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/season`

| API param | JS | required | description |
|---|---|---|---|
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonPointer({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_pointer(...)
```

## `espnNbaslUtSeasonPowerindex`

NBASL_UT — season powerindex (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/powerindex[/{team_id}]`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonPowerindex({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_powerindex(...)
```

## `espnNbaslUtSeasonPowerindexLeaders`

NBASL_UT — season powerindex leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/powerindex/leaders`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonPowerindexLeaders({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_powerindex_leaders(...)
```

## `espnNbaslUtSeasonTeam`

NBASL_UT — season team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/teams/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonTeam({ season: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_team(...)
```

## `espnNbaslUtSeasonTeams`

NBASL_UT — season teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/teams`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonTeams({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_teams(...)
```

## `espnNbaslUtSeasonType`

NBASL_UT — season type (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonType({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_type(...)
```

## `espnNbaslUtSeasonTypeCorrections`

NBASL_UT — season type corrections (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/corrections`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonTypeCorrections({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_type_corrections(...)
```

## `espnNbaslUtSeasonTypeLeaders`

NBASL_UT — season type leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/leaders`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonTypeLeaders({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_type_leaders(...)
```

**See also:**

- [`espnNbaslUtLeaders`](./web.md#espnnbaslutleaders) — the same leaderboard as a table, for a chosen season and season type (Web v3; empty for soccer and lacrosse, HTTP 404 for cricket).

## `espnNbaslUtSeasonTypes`

NBASL_UT — season types (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonTypes({ season: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_types(...)
```

## `espnNbaslUtSeasonWeek`

NBASL_UT — season week (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/weeks/{week}`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{week}` | `week` | yes | `number \| string` — the week of the season (football) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 44 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasonWeek({ season: '…', season_type: '…', week: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_week(...)
```

## `espnNbaslUtSeasonWeekGames`

NBASL_UT — season week games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/weeks/{week}/events`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonWeekGames({ season: '…', season_type: '…', week: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_week_games(...)
```

## `espnNbaslUtSeasonWeekPowerindex`

NBASL_UT — season week powerindex (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/weeks/{week}/powerindex`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonWeekPowerindex({ season: '…', season_type: '…', week: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_week_powerindex(...)
```

## `espnNbaslUtSeasonWeeks`

NBASL_UT — season weeks (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons/{season}/types/{season_type}/weeks`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtSeasonWeeks({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_season_weeks(...)
```

## `espnNbaslUtSeasons`

NBASL_UT — seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/seasons`

| API param | JS | required | description |
|---|---|---|---|
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtSeasons({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_seasons(...)
```

## `espnNbaslUtStandingsCore`

NBASL_UT — standings core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/standings`

| API param | JS | required | description |
|---|---|---|---|
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtStandingsCore({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_standings_core(...)
```

**See also:**

- [`espnNbaslUtStandings`](./site.md#espnnbaslutstandings) — the standings table itself (ESPN's `/apis/v2` Site host).

## `espnNbaslUtTalentpicks`

NBASL_UT — talentpicks (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/talentpicks`

| API param | JS | required | description |
|---|---|---|---|
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtTalentpicks({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_talentpicks(...)
```

## `espnNbaslUtTeamCore`

NBASL_UT — team core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/teams/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtTeamCore({ team_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_team_core(...)
```

**See also:**

- [`espnNbaslUtTeam`](./site.md#espnnbaslutteam) — the same team from Site v2.

## `espnNbaslUtTeamsCore`

NBASL_UT — teams core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/teams`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.nbasl_ut.espnNbaslUtTeamsCore({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_teams_core(...)
```

**See also:**

- [`espnNbaslUtTeamsSite`](./site.md#espnnbaslutteamssite) — the team list itself, with names and ids (Site v2).

## `espnNbaslUtTournaments`

NBASL_UT — tournaments (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/tournaments`

| API param | JS | required | description |
|---|---|---|---|
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtTournaments({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_tournaments(...)
```

## `espnNbaslUtVenue`

NBASL_UT — venue (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/venues/{venue_id}`

| API param | JS | required | description |
|---|---|---|---|
| `{venue_id}` | `venue_id` | yes | `number \| string` — the ESPN venue id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 47 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtVenue({ venue_id: '…' });
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_venue(...)
```

## `espnNbaslUtVenues`

NBASL_UT — venues (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba-summer-utah/venues`

| API param | JS | required | description |
|---|---|---|---|
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.nbasl_ut.espnNbaslUtVenues({});
// snake_case alias (py/R parity): sdv.nbasl_ut.espn_nbasl_ut_venues(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
