---
title: ausl
sidebar_label: ausl
sidebar_position: 82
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


# `ausl` — native provider reference

- **namespace:** `sdv.ausl` *(standalone — not an ESPN league)*
- **families:** AUSL site
- **wrappers:** 8 native

`ausl` is a Baseball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.ausl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.ausl.auslSchedule({ season: 2026, parsed: true });
```

## Native API — AUSL site

Flat (non-ESPN) wrappers for [AUSL site](https://theausl.com). Host: `https://theausl.com`. Each method is exposed under BOTH its snake_case name `ausl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.ausl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** The site's terms do not allow automated collection; read them before you call these in bulk.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `ausl_player_batting` / `auslPlayerBatting` | `https://theausl.com/{season}/stats` | `season`\* | — | `parse_ausl_player_batting` | — |
| `ausl_player_fielding` / `auslPlayerFielding` | `https://theausl.com/{season}/stats/fielding` | `season`\* | — | `parse_ausl_player_fielding` | — |
| `ausl_player_pitching` / `auslPlayerPitching` | `https://theausl.com/{season}/stats/pitching` | `season`\* | — | `parse_ausl_player_pitching` | — |
| `ausl_schedule` / `auslSchedule` | `https://theausl.com/{season}/schedule` | `season`\* | — | `parse_ausl_schedule` | — |
| `ausl_standings` / `auslStandings` | `https://theausl.com/{season}/standings` | `season`\* | — | `parse_ausl_standings` | — |
| `ausl_team_batting` / `auslTeamBatting` | `https://theausl.com/{season}/stats/team/batting` | `season`\* | — | `parse_ausl_team_batting` | — |
| `ausl_team_fielding` / `auslTeamFielding` | `https://theausl.com/{season}/stats/team/fielding` | `season`\* | — | `parse_ausl_team_fielding` | — |
| `ausl_team_pitching` / `auslTeamPitching` | `https://theausl.com/{season}/stats/team/pitching` | `season`\* | — | `parse_ausl_team_pitching` | — |

### Returns — `ausl_player_batting` / `auslPlayerBatting`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `team` | character | Short code of the club; null for a player who had more than one. |
| `player` | character | Player as the site prints it: last name, then initial. |
| `games` | integer | Games played in the season. |
| `at_bats` | integer | Times at bat, walks left out. |
| `runs` | integer | Runs scored in the season. |
| `hits` | integer | Hits in the season. |
| `doubles` | integer | Hits for two bases. |
| `triples` | integer | Three-base hits. |
| `home_runs` | integer | Home runs in the season. |
| `runs_batted_in` | integer | Runs batted in. |
| `walks` | integer | Bases on balls. |
| `stolen_bases` | integer | Bases stolen in the season. |
| `caught_stealing` | integer | Times caught stealing. |
| `batting_average` | numeric | Hits per time at bat. |
| `on_base_percentage` | numeric | Share of plate appearances that reached base. |
| `slugging_percentage` | numeric | Total bases per time at bat. |
| `ops` | numeric | On-base percentage plus slugging percentage. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ausl_player_fielding` / `auslPlayerFielding`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `team` | character | Short code of the club; null for a player who had more than one. |
| `player` | character | Player as the site prints it: last name, then initial. |
| `positions` | character | Positions played, with commas between them. |
| `putouts` | integer | Putouts in the field. |
| `assists` | integer | Assists in the field. |
| `errors` | integer | Errors in the field. |
| `fielding_percentage` | numeric | Share of chances handled without an error. |
| `double_plays` | integer | Double plays taken part in. |
| `stolen_bases_allowed` | integer | Bases stolen against the player or club. |
| `runners_caught_stealing` | integer | Runners caught stealing. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ausl_player_pitching` / `auslPlayerPitching`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `team` | character | Short code of the club; null for a player who had more than one. |
| `player` | character | Player as the site prints it: last name, then initial. |
| `games` | integer | Games played in the season. |
| `games_started` | integer | Games the pitcher started. |
| `wins` | integer | Games won in the season. |
| `losses` | integer | Games lost in the season. |
| `saves` | integer | Games the pitchers saved. |
| `innings_pitched` | character | Innings pitched as printed: 11.1 is eleven innings and one out. |
| `outs_recorded` | integer | Outs recorded, three to an inning; the one to add up. |
| `earned_run_average` | numeric | Earned runs per seven innings. |
| `hits_allowed` | integer | Hits allowed by the pitching. |
| `runs_allowed` | integer | Runs allowed in all, unearned ones included. |
| `earned_runs` | integer | Earned runs allowed. |
| `home_runs_allowed` | integer | Home runs allowed. |
| `walks` | integer | Bases on balls. |
| `strikeouts` | integer | Batters struck out. |
| `hit_batters` | integer | Batters hit by a pitch. |
| `opponent_batting_average` | numeric | Batting average of the batters faced. |
| `complete_games` | integer | Complete games pitched. |
| `shutouts` | integer | Shutouts pitched. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ausl_schedule` / `auslSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `game_date` | date | Date of the game. |
| `away_city` | character | Place name of the visiting club, as the schedule gives it. |
| `away_team` | character | Nickname of the visiting club; null while the club is not known. |
| `home_city` | character | Place name of the home club, as the schedule gives it. |
| `home_team` | character | Nickname of the home club; null while the club is not known. |
| `away_score` | integer | Runs of the visiting club; null before the game. |
| `home_score` | integer | Runs of the home club; null before the game. |
| `result` | character | Result as the site prints it, the winner first. The site has named a wrong club in it; the scores beside it are right. |
| `label` | character | State or kind of the game, such as F/6 (over after six innings) or Championship. |
| `is_playoff` | logical | Whether the game is a play-in or championship game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ausl_standings` / `auslStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `team` | character | Club: a nickname, or a short code in the player tables. |
| `made_playoffs` | logical | Whether the site marks the club as in the playoffs; false for every club until they are decided. |
| `wins` | integer | Games won in the season. |
| `losses` | integer | Games lost in the season. |
| `win_percentage` | numeric | Share of its games the club won. |
| `streak` | character | Current run of wins (W) or losses (L), such as L1. |
| `runs_scored` | integer | Runs the club scored. |
| `runs_allowed` | integer | Runs allowed in all, unearned ones included. |
| `run_differential` | integer | Runs scored less runs allowed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ausl_team_batting` / `auslTeamBatting`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `team` | character | Club: a nickname, or a short code in the player tables. |
| `games` | integer | Games played in the season. |
| `at_bats` | integer | Times at bat, walks left out. |
| `runs` | integer | Runs scored in the season. |
| `hits` | integer | Hits in the season. |
| `doubles` | integer | Hits for two bases. |
| `triples` | integer | Three-base hits. |
| `home_runs` | integer | Home runs in the season. |
| `runs_batted_in` | integer | Runs batted in. |
| `walks` | integer | Bases on balls. |
| `stolen_bases` | integer | Bases stolen in the season. |
| `caught_stealing` | integer | Times caught stealing. |
| `batting_average` | numeric | Hits per time at bat. |
| `on_base_percentage` | numeric | Share of plate appearances that reached base. |
| `slugging_percentage` | numeric | Total bases per time at bat. |
| `ops` | numeric | On-base percentage plus slugging percentage. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ausl_team_fielding` / `auslTeamFielding`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `team` | character | Club: a nickname, or a short code in the player tables. |
| `putouts` | integer | Putouts in the field. |
| `assists` | integer | Assists in the field. |
| `errors` | integer | Errors in the field. |
| `fielding_percentage` | numeric | Share of chances handled without an error. |
| `double_plays` | integer | Double plays taken part in. |
| `stolen_bases_allowed` | integer | Bases stolen against the player or club. |
| `runners_caught_stealing` | integer | Runners caught stealing. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ausl_team_pitching` / `auslTeamPitching`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `team` | character | Club: a nickname, or a short code in the player tables. |
| `pitching_appearances` | integer | Appearances of all the club's pitchers; the site heads it G. |
| `wins` | integer | Games won in the season. |
| `losses` | integer | Games lost in the season. |
| `saves` | integer | Games the pitchers saved. |
| `innings_pitched` | character | Innings pitched as printed: 11.1 is eleven innings and one out. |
| `outs_recorded` | integer | Outs recorded, three to an inning; the one to add up. |
| `earned_run_average` | numeric | Earned runs per seven innings. |
| `hits_allowed` | integer | Hits allowed by the pitching. |
| `runs_allowed` | integer | Runs allowed in all, unearned ones included. |
| `earned_runs` | integer | Earned runs allowed. |
| `home_runs_allowed` | integer | Home runs allowed. |
| `walks` | integer | Bases on balls. |
| `strikeouts` | integer | Batters struck out. |
| `hit_batters` | integer | Batters hit by a pitch. |
| `opponent_batting_average` | numeric | Batting average of the batters faced. |
| `complete_games` | integer | Complete games pitched. |
| `shutouts` | integer | Shutouts pitched. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/ausl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
