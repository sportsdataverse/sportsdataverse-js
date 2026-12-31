---
title: cibacopa
sidebar_label: cibacopa
sidebar_position: 75
toc_max_heading_level: 2
---

:::danger Breaking in 5.0.0

- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))

:::

:::danger Breaking in 4.0.0

- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))

:::


# `cibacopa` — native provider reference

- **namespace:** `sdv.cibacopa` *(standalone — not an ESPN league)*
- **families:** CIBACOPA (Mexico, Pacific coast)
- **wrappers:** 4 native

`cibacopa` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.cibacopa`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.cibacopa.cibacopaGames({ parsed: true });
```

## Native API — CIBACOPA (Mexico, Pacific coast)

Flat (non-ESPN) wrappers for [CIBACOPA (Mexico, Pacific coast)](https://cibacopa.mx). Host: `https://cibacopa.mx`. Each method is exposed under BOTH its snake_case name `cibacopa_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.cibacopa`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `cibacopa_games` / `cibacopaGames` | `https://cibacopa.mx/api/public/games` | — | — | `parse_cibacopa_games` | — |
| `cibacopa_players` / `cibacopaPlayers` | `https://cibacopa.mx/api/public/players` | — | — | `parse_cibacopa_players` | — |
| `cibacopa_standings` / `cibacopaStandings` | `https://cibacopa.mx/api/public/standings` | — | — | `parse_cibacopa_standings` | — |
| `cibacopa_teams` / `cibacopaTeams` | `https://cibacopa.mx/api/public/teams` | — | — | `parse_cibacopa_teams` | — |

### Returns — `cibacopa_games` / `cibacopaGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The Genius Sports match id; pass it as match_id to the genius_* game wrappers. |
| `season` | integer | Calendar year the game is played in (the league plays February to June). |
| `season_id` | integer | The site's season id; the academy teams' games have one of their own. |
| `phase_id` | integer | The site's id of the phase within the season. |
| `game_date` | date | Local calendar date of the game. |
| `tipoff_local` | datetime | Scheduled start in local time, without a time zone (see timezone). |
| `timezone` | character | IANA time zone the site stores with the start time, e.g. America/Tijuana. |
| `status` | character | Game status, e.g. completed. |
| `home_team_id` | character | The site's text key of the home team, e.g. astros-de-jalisco. |
| `away_team_id` | character | The site's text key of the away team. |
| `home_score` | integer | Final points of the home team. |
| `away_score` | integer | Final points of the away team. |
| `venue` | character | City and arena name in one text, e.g. JALISCO: Arena Astros. |
| `tv_channel` | character | Channels that show the game. |
| `video_url` | character | URL of the game's video, when the site has one. |
| `livestats_url` | character | URL of the game's Genius Sports live page. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cibacopa_players` / `cibacopaPlayers`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | The site's player id. |
| `player_name` | character | Player's full name. |
| `team_id` | character | The site's text key of the team; joins home_team_id and away_team_id of cibacopa_games. |
| `height_cm` | integer | Player's height in centimeters; null when the site has 0. |
| `weight_kg` | integer | Player's weight in kilograms; null when the site has 0. |
| `nationality` | character | Player's nationality in English capitals, e.g. UNITED STATES. |
| `points_per_game` | numeric | Points per game. |
| `rebounds_per_game` | numeric | Rebounds per game. |
| `assists_per_game` | numeric | Assists per game. |
| `is_active` | logical | Whether the site marks the player as active. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cibacopa_standings` / `cibacopaStandings`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | The site's season id; the academy teams' games have one of their own. |
| `phase_id` | integer | The site's id of the phase within the season. |
| `group` | character | Name of the standings table, e.g. Regular Season. |
| `position` | integer | Place in the table. |
| `team_id` | character | The site's text key of the team; joins home_team_id and away_team_id of cibacopa_games. |
| `games` | integer | Games the team has played in this table. |
| `wins` | integer | Games the team has won in this table. |
| `losses` | integer | Games the team has lost in this table. |
| `win_percentage` | numeric | Share of games won, from 0 to 1. |
| `streak` | integer | Current run of results: positive for wins, negative for losses. |
| `points_for` | integer | Points scored over the season. |
| `points_against` | integer | Points allowed over the season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cibacopa_teams` / `cibacopaTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | character | The site's text key of the team; joins home_team_id and away_team_id of cibacopa_games. |
| `team` | character | Team name with its city. |
| `team_code` | character | Three-letter team code. |
| `primary_color` | character | Team color as a hex code. |
| `secondary_color` | character | Second team color as a hex code. |
| `logo_url` | character | URL of the team's logo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/cibacopa.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
