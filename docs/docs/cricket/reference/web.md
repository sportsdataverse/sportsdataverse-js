---
title: Web API
sidebar_label: Web API
sidebar_position: 3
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


# `cricket` — Web API

6 endpoints on `sdv.cricket`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnCricketPlayerBio`

CRICKET — player bio (ESPN site.web.api.espn.com (web v3)).

**Endpoint URL:** `GET https://site.web.api.espn.com/apis/common/v3/sports/cricket/{league}/athletes/{athlete_id}/bio`

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_bio` / `espnCricketAthleteBio`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_bio`): an object of 2 tables.

**`team_history`**

| col_name | type | description |
|---|---|---|
| `display_name` | character | Team's full name (team_history). |
| `id` | character | ESPN id of the team (team_history) or of the award (awards). |
| `is_active` | logical | Whether the athlete is on this team now (team_history). |
| `links` | character | JSON-encoded list of the team's espn.com links (team_history). |
| `logo` | character | URL of the team's logo (team_history). |
| `logo_dark` | character | URL of the team's logo for dark backgrounds (team_history). |
| `season_count` | character | Number of seasons the athlete spent with the team (team_history). |
| `seasons` | character | Every stint with the team as season spans (team_history, e.g., "2003-2010, 2014-2018"), or the list of seasons the award was won (awards). |
| `slug` | character | ESPN slug of the team (team_history). |
| `uid` | character | ESPN universal id of the team (team_history). |

**`awards`**

| col_name | type | description |
|---|---|---|
| `display_count` | character | How many times the athlete won the award, as displayed (awards, e.g., "4x"). |
| `id` | character | ESPN id of the team (team_history) or of the award (awards). |
| `league` | character | League of the award (awards). |
| `name` | character | Name of the award (awards, e.g., "All-NBA 2nd Team"). |
| `seasons` | character | Every stint with the team as season spans (team_history, e.g., "2003-2010, 2014-2018"), or the list of seasons the award was won (awards). |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerBio({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_bio(...)
```

## `espnCricketPlayerGamelog`

CRICKET — player gamelog (ESPN site.web.api.espn.com (web v3)).

**Endpoint URL:** `GET https://site.web.api.espn.com/apis/common/v3/sports/cricket/{league}/athletes/{athlete_id}/gamelog`

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_gamelog` / `espnCricketAthleteGamelog`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| `season` | `season` | no | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_gamelog`):

| col_name | type | description |
|---|---|---|
| `season_type_id` | character | Season type id (regular/post) |
| `season_type_name` | character | Season type name |
| `category` | character | Stat / leader category name |
| `event_id` | character | ESPN event/game id |
| `event_date` | character | Event date (ISO 8601) |
| `home_away` | character | home or away |
| `score` | character | Final score for the athlete's team |
| `opponent_id` | character | Opponent ESPN team id |
| `opponent_abbreviation` | character | Opponent abbreviation |
| `opponent_display_name` | character | Opponent display name |
| `game_result` | character | Game result (W/L) |
| `game_processed` | logical | Whether the game has been processed |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerGamelog({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_gamelog(...)
```

## `espnCricketPlayerOverview`

CRICKET — player overview (ESPN site.web.api.espn.com (web v3)).

**Endpoint URL:** `GET https://site.web.api.espn.com/apis/common/v3/sports/cricket/{league}/athletes/{athlete_id}/overview`

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_overview` / `espnCricketAthleteOverview`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_overview`):

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id |
| `athlete_display_name` | character | Athlete display name |
| `athlete_short_name` | character | Athlete short name |
| `athlete_position` | character | Position abbreviation |
| `athlete_jersey` | character | Jersey number |
| `athlete_team_id` | character | Athlete's team id |
| `athlete_team_abbreviation` | character | Athlete's team abbreviation |
| `split_name` | character | Split / season-segment name |
| `split_category` | character | Split category |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerOverview({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_overview(...)
```

## `espnCricketPlayerSplits`

CRICKET — player splits (ESPN site.web.api.espn.com (web v3)).

**Endpoint URL:** `GET https://site.web.api.espn.com/apis/common/v3/sports/cricket/{league}/athletes/{athlete_id}/splits`

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_splits` / `espnCricketAthleteSplits`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| `season` | `season` | no | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_splits`):

| col_name | type | description |
|---|---|---|
| `category` | character | Stat / leader category name |
| `split_name` | character | Split / season-segment name |
| `split_abbreviation` | character | Split abbreviation |
| `split_category` | character | Split category |
| `split_value` | character | Split value |
| `split_description` | character | Split description |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerSplits({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_splits(...)
```

## `espnCricketPlayerStats`

CRICKET — player stats (ESPN site.web.api.espn.com (web v3)).

**Endpoint URL:** `GET https://site.web.api.espn.com/apis/common/v3/sports/cricket/{league}/athletes/{athlete_id}/stats`

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_stats` / `espnCricketAthleteStats`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| `season` | `season` | no | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_stats`):

| col_name | type | description |
|---|---|---|
| `category` | character | Stat / leader category name |
| `split_name` | character | Split / season-segment name |
| `split_category` | character | Split category |
| `split_value` | character | Split value |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerStats({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_stats(...)
```

## `espnCricketLeaders`

CRICKET — leaders (ESPN site.web.api.espn.com (web v3)).

**Endpoint URL:** `GET https://site.web.api.espn.com/apis/common/v3/sports/cricket/{league}/statistics/byathlete`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `category` | `category` | no | `number \| string` — Leaderboard population: the athletes ranked in that category, whose values it fills (other categories come back null). Football takes `<group>:<category>` (`offense:passing`, `offense:rushing`, `offense:receiving`, `defense:defensive`, `scoring:scoring`); a bare `passing` is rejected with HTTP 400 (ValueError). Basketball takes the bare name (`offensive`) |
| `season` | `season` | no | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `seasontype` | `season_type` | no | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `50` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| `sort` | `sort` | no | `number \| string` — Sort key `<category>.<statName>:<asc\|desc>`, the names in the payload's categories (`passing.passingYards:desc`, `offensive.avgPoints:desc`). A stat without its category is rejected with HTTP 400 (ValueError) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_leaders`):

| col_name | type | description |
|---|---|---|
| `category` | character | Stat / leader category name |
| `rank` | integer | Rank within the category |
| `athlete_id` | character | ESPN athlete id |
| `athlete_display_name` | character | Athlete display name |
| `athlete_short_name` | character | Athlete short name |
| `athlete_jersey` | character | Jersey number |
| `athlete_position` | character | Position abbreviation |
| `team_id` | character | ESPN team id |
| `team_abbreviation` | character | Team abbreviation |
| `team_display_name` | character | Team display name |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketLeaders({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_leaders(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
