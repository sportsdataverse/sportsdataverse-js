---
title: ncaa_gql
sidebar_label: ncaa_gql
sidebar_position: 80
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


# `ncaa_gql` — native provider reference

- **namespace:** `sdv.ncaa_gql` *(standalone — not an ESPN league)*
- **families:** NCAA.com scoreboard GraphQL
- **wrappers:** 8 native

`ncaa_gql` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.ncaa_gql`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.ncaa_gql.ncaaGqlScoreboard({ contest_date: '12/17/2026', division: 1, season: 2026, sport_code: 'WVB', parsed: true });
```

## Native API — NCAA.com scoreboard GraphQL

Flat (non-ESPN) wrappers for [NCAA.com scoreboard GraphQL](https://www.ncaa.com/scoreboard). Host: `https://sdataprod.ncaa.com`. Each method is exposed under BOTH its snake_case name `ncaa_gql_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.ncaa_gql`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented gateway behind ncaa.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `ncaa_gql_boxscore` / `ncaaGqlBoxscore` | `https://sdataprod.ncaa.com/` | — | `contest_id`, `sport_code` | `parse_ncaa_gql_boxscore` | — |
| `ncaa_gql_championship` / `ncaaGqlChampionship` | `https://sdataprod.ncaa.com/` | — | `sport_url`, `division`, `year` | `parse_ncaa_gql_championship` | — |
| `ncaa_gql_game` / `ncaaGqlGame` | `https://sdataprod.ncaa.com/` | — | `contest_id` | `parse_ncaa_gql_game` | — |
| `ncaa_gql_pbp` / `ncaaGqlPbp` | `https://sdataprod.ncaa.com/` | — | `contest_id`, `sport_code` | `parse_ncaa_gql_pbp` | — |
| `ncaa_gql_schedule_dates` / `ncaaGqlScheduleDates` | `https://sdataprod.ncaa.com/` | — | `sport_code`, `division`, `season` | `parse_ncaa_gql_schedule_dates` | — |
| `ncaa_gql_scoreboard` / `ncaaGqlScoreboard` | `https://sdataprod.ncaa.com/` | — | `sport_code`, `division`, `season`, `contest_date`, `week` | `parse_ncaa_gql_scoreboard` | — |
| `ncaa_gql_scoring_summary` / `ncaaGqlScoringSummary` | `https://sdataprod.ncaa.com/` | — | `contest_id` | `parse_ncaa_gql_scoring_summary` | — |
| `ncaa_gql_team_stats` / `ncaaGqlTeamStats` | `https://sdataprod.ncaa.com/` | — | `contest_id`, `sport_code` | `parse_ncaa_gql_team_stats` | — |

### Returns — `ncaa_gql_boxscore` / `ncaaGqlBoxscore`

| col_name | type | description |
|---|---|---|
| `contest_id` | integer | NCAA contest id, the key of the game functions. |
| `sport_code` | character | NCAA sport code, such as WVB. |
| `team_id` | integer | NCAA id of the team. |
| `team` | character | Short name of the team. |
| `home_away` | character | home or away side of the game. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `jersey` | integer | Jersey number of the player. |
| `position` | character | Position of the player. |
| `starter` | logical | True for a player who started. |
| `participated` | logical | True for a player who took part. |
| `stat_group` | character | Group of the statistic, such as rushing; football and a few others. |
| `stat` | character | Name of the statistic. |
| `value` | character | Value as text, since some are pairs such as 3-5. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ncaa_gql_championship` / `ncaaGqlChampionship`

| col_name | type | description |
|---|---|---|
| `championship_id` | integer | Id of the NCAA championship the game belongs to. |
| `championship` | character | Name of the NCAA championship. |
| `season` | integer | Season of the championship as the gateway numbers it. |
| `bracket_position_id` | integer | Place in the bracket; the first digit is the round. |
| `next_bracket_position_id` | integer | Place in the bracket the winner moves to. |
| `contest_id` | integer | NCAA contest id, the key of the game functions. |
| `date` | date | Date of the games, Eastern time. |
| `start_time` | datetime | Start of the game, UTC. |
| `status` | character | State code: P before the game, I in progress, F final, D deleted. |
| `status_detail` | character | State of the game in words. |
| `period` | character | Current or last period, or FINAL. |
| `home_team` | character | Short name of the home team. |
| `home_team_slug` | character | The home team's name in ncaa.com addresses. |
| `home_score` | integer | Score of the home team. |
| `home_seed` | integer | Tournament seed of the home team. |
| `home_winner` | logical | True when the home team won. |
| `away_team` | character | Short name of the away team. |
| `away_team_slug` | character | The away team's name in ncaa.com addresses. |
| `away_score` | integer | Score of the away team. |
| `away_seed` | integer | Tournament seed of the away team. |
| `away_winner` | logical | True when the away team won. |
| `broadcaster` | character | Network showing the game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ncaa_gql_game` / `ncaaGqlGame`

| col_name | type | description |
|---|---|---|
| `contest_id` | integer | NCAA contest id, the key of the game functions. |
| `sport_code` | character | NCAA sport code, such as WVB. |
| `division` | integer | NCAA division: 1, 2 or 3 (football 11 FBS, 12 FCS). |
| `season` | integer | Year the academic year starts in: 2026 is 2026-27. |
| `start_time` | datetime | Start of the game, UTC. |
| `status` | character | State code: P before the game, I in progress, F final, D deleted. |
| `status_detail` | character | State of the game in words. |
| `period` | character | Current or last period, or FINAL. |
| `home_team_id` | integer | NCAA id of the home team. |
| `home_team` | character | Short name of the home team. |
| `home_team_slug` | character | The home team's name in ncaa.com addresses. |
| `home_score` | integer | Score of the home team. |
| `home_rank` | integer | National ranking of the home team; null when unranked. |
| `home_seed` | integer | Tournament seed of the home team. |
| `home_winner` | logical | True when the home team won. |
| `home_record` | character | Record of the home team, as published. |
| `away_team_id` | integer | NCAA id of the away team. |
| `away_team` | character | Short name of the away team. |
| `away_team_slug` | character | The away team's name in ncaa.com addresses. |
| `away_score` | integer | Score of the away team. |
| `away_rank` | integer | National ranking of the away team; null when unranked. |
| `away_seed` | integer | Tournament seed of the away team. |
| `away_winner` | logical | True when the away team won. |
| `away_record` | character | Record of the away team, as published. |
| `network` | character | Network showing the game. |
| `venue` | character | Name of the arena or stadium. |
| `city` | character | City the game is played in. |
| `state` | character | State the game is played in, two letters. |
| `championship` | character | Name of the NCAA championship. |
| `championship_round` | character | Round of the championship, such as Semifinals. |
| `has_boxscore` | logical | True when ncaa_gql_boxscore has data for the game. |
| `has_pbp` | logical | True when ncaa_gql_pbp has data for the game. |
| `has_team_stats` | logical | True when ncaa_gql_team_stats has data for the game. |
| `has_scoring_summary` | logical | True when ncaa_gql_scoring_summary has data for the game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ncaa_gql_pbp` / `ncaaGqlPbp`

| col_name | type | description |
|---|---|---|
| `contest_id` | integer | NCAA contest id, the key of the game functions. |
| `play_number` | integer | Order of the play in the game, from 1. |
| `period` | integer | Period number of the play. |
| `period_name` | character | Name of the period, such as 1st. |
| `clock` | character | Game clock; null in sports without one. |
| `team_id` | integer | NCAA id of the team. |
| `team` | character | Short name of the team. |
| `play_text` | character | Description of the play. |
| `down_distance` | character | Down, distance and spot; football only. |
| `home_score` | integer | Score of the home team after the play. |
| `away_score` | integer | Score of the away team after the play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ncaa_gql_schedule_dates` / `ncaaGqlScheduleDates`

| col_name | type | description |
|---|---|---|
| `date` | date | Date of the games, Eastern time. |
| `week` | integer | Football week; null in sports scheduled by date. |
| `games` | integer | Games on that date or in that week. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ncaa_gql_scoreboard` / `ncaaGqlScoreboard`

| col_name | type | description |
|---|---|---|
| `contest_id` | integer | NCAA contest id, the key of the game functions. |
| `date` | date | Date of the games, Eastern time. |
| `start_time` | datetime | Start of the game, UTC. |
| `time_tba` | logical | True when the start time is not set. |
| `status` | character | State code: P before the game, I in progress, F final, D deleted. |
| `status_detail` | character | State of the game in words. |
| `period` | character | Current or last period, or FINAL. |
| `clock` | character | Game clock; null in sports without one. |
| `home_team` | character | Short name of the home team. |
| `home_team_slug` | character | The home team's name in ncaa.com addresses. |
| `home_score` | integer | Score of the home team. |
| `home_rank` | integer | National ranking of the home team; null when unranked. |
| `home_seed` | integer | Tournament seed of the home team. |
| `home_winner` | logical | True when the home team won. |
| `away_team` | character | Short name of the away team. |
| `away_team_slug` | character | The away team's name in ncaa.com addresses. |
| `away_score` | integer | Score of the away team. |
| `away_rank` | integer | National ranking of the away team; null when unranked. |
| `away_seed` | integer | Tournament seed of the away team. |
| `away_winner` | logical | True when the away team won. |
| `broadcaster` | character | Network showing the game. |
| `championship_id` | integer | Id of the NCAA championship the game belongs to. |
| `championship_round` | character | Round of the championship, such as Semifinals. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ncaa_gql_scoring_summary` / `ncaaGqlScoringSummary`

| col_name | type | description |
|---|---|---|
| `contest_id` | integer | NCAA contest id, the key of the game functions. |
| `period_name` | character | Name of the period, such as 1st. |
| `clock` | character | Game clock; null in sports without one. |
| `team_id` | integer | NCAA id of the team. |
| `team` | character | Short name of the team. |
| `score_type` | character | Kind of score, such as TD or FG; football only. |
| `score_text` | character | Description of the score. |
| `home_score` | integer | Score of the home team after the score. |
| `away_score` | integer | Score of the away team after the score. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ncaa_gql_team_stats` / `ncaaGqlTeamStats`

| col_name | type | description |
|---|---|---|
| `contest_id` | integer | NCAA contest id, the key of the game functions. |
| `sport_code` | character | NCAA sport code, such as WVB. |
| `team_id` | integer | NCAA id of the team. |
| `team` | character | Short name of the team. |
| `home_away` | character | home or away side of the game. |
| `stat_group` | character | Group of the statistic, such as rushing; football and a few others. |
| `stat` | character | Name of the statistic. |
| `value` | character | Value as text, since some are pairs such as 3-5. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/ncaa_gql.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
