---
title: sihf
sidebar_label: sihf
sidebar_position: 86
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


# `sihf` — native provider reference

- **namespace:** `sdv.sihf` *(standalone — not an ESPN league)*
- **families:** SIHF statistics API
- **wrappers:** 33 native

`sihf` is a Hockey provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.sihf`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.sihf.sihfStandings({ season: 2026, league_id: 1, parsed: true });
```

## Native API — SIHF statistics API

Flat (non-ESPN) wrappers for [SIHF statistics API](https://data.sihf.ch). Host: `https://data.sihf.ch/statistic/api/cms`. Each method is exposed under BOTH its snake_case name `sihf_<endpoint>` (`sihf_web_<endpoint>` where sdv-py's name is taken) (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.sihf`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `sihf_game_goalie_stats` / `sihfGameGoalieStats` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/gameoverview` | — | `game_id` → `searchQuery`, `language` | `parse_sihf_game_goalie_stats` | — |
| `sihf_game_info` / `sihfGameInfo` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/gameoverview` | — | `game_id` → `searchQuery`, `language` | `parse_sihf_game_info` | — |
| `sihf_game_lineups` / `sihfGameLineups` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/gameoverview` | — | `game_id` → `searchQuery`, `language` | `parse_sihf_game_lineups` | — |
| `sihf_game_player_stats` / `sihfGamePlayerStats` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/gameoverview` | — | `game_id` → `searchQuery`, `language` | `parse_sihf_game_player_stats` | — |
| `sihf_game_team_stats` / `sihfGameTeamStats` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/gameoverview` | — | `game_id` → `searchQuery`, `language` | `parse_sihf_game_team_stats` | — |
| `sihf_goalie_shootouts` / `sihfGoalieShootouts` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_goalie_shots` / `sihfGoalieShots` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_goalie_stats` / `sihfGoalieStats` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_goalie_wins` / `sihfGoalieWins` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_pbp` / `sihfPbp` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/gameoverview` | — | `game_id` → `searchQuery`, `language` | `parse_sihf_pbp` | — |
| `sihf_phases` / `sihfPhases` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `table` → `alias`, `language` | `parse_sihf_phases` | — |
| `sihf_player_faceoffs` / `sihfPlayerFaceoffs` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_player_faceoffs_by_zone` / `sihfPlayerFaceoffsByZone` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_player_faceoffs_by_zone_per_game` / `sihfPlayerFaceoffsByZonePerGame` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_player_goals_assists` / `sihfPlayerGoalsAssists` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_player_penalties` / `sihfPlayerPenalties` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_player_shootouts` / `sihfPlayerShootouts` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_player_shots` / `sihfPlayerShots` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_player_stats` / `sihfPlayerStats` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_player_time_on_ice` / `sihfPlayerTimeOnIce` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_results` / `sihfResults` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_standings` / `sihfStandings` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `venue` → `ContentType`, `language` | `parse_sihf_table` | — |
| `sihf_team_attendance` / `sihfTeamAttendance` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_faceoffs` / `sihfTeamFaceoffs` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_faceoffs_by_zone` / `sihfTeamFaceoffsByZone` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_faceoffs_by_zone_per_game` / `sihfTeamFaceoffsByZonePerGame` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_goals` / `sihfTeamGoals` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_goals_by_position` / `sihfTeamGoalsByPosition` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_penalties` / `sihfTeamPenalties` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_penalty_kill` / `sihfTeamPenaltyKill` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_power_play` / `sihfTeamPowerPlay` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_shootouts` / `sihfTeamShootouts` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |
| `sihf_team_shots` / `sihfTeamShots` — **deprecated:** data.sihf.ch answers HTTP 403 'Public access to this API is not allowed. Write to support@sihf.ch for access.' for every route (/table and /gameoverview), probed 2026-12-15 from a residential IP for all 33 wrappers; SIHF publishes no open replacement. | `https://data.sihf.ch/statistic/api/cms/table` | — | `season` → `Season`, `league_id` → `League`, `phase_id` → `Phase`, `language` | `parse_sihf_table` | — |

### Returns — `sihf_game_goalie_stats` / `sihfGameGoalieStats`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id (Int64 join key; the details link of sihf_results, the searchQuery of the game wrappers). |
| `team_side` | character | Side of the game the row belongs to: "home" or "away". |
| `team_id` | integer | SIHF team id of the row's side. |
| `team_name` | character | Team name of the row's side. |
| `player_number` | integer | Jersey number worn in this game. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"). |
| `goals_against` | integer | Goals allowed by the goaltender. |
| `saves` | integer | Shots on goal saved by the goaltender. |
| `shots_against` | integer | Shots on goal faced. |
| `saves_percentage` | double | Save percentage on a 0-100 scale (91.25 = .9125). |
| `seconds_played` | character | Ice time as "mm:ss" (a string, despite the upstream name). Minutes are not capped at 59: an overtime game reads "65:00", a season total "3615:02". |
| `goals_against_average` | double | Goals against per 60 minutes in this game. |
| `penalty_in_minutes` | integer | Penalty minutes. |
| `row_type` | character | "data" for every row: a game goalie box has no summary rows. |
| `player_id` | integer | SIHF license number of the player (Int64 join key), resolved from the game's roster. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_game_info` / `sihfGameInfo`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id (Int64 join key; the details link of sihf_results, the searchQuery of the game wrappers). |
| `season` | integer | Season by its END year (2026 = 2025-26). |
| `round` | integer | Round number within the season. |
| `league_id` | integer | SIHF league id of the game (1 = National League). |
| `league_name` | character | League name (e.g., "National League"). |
| `region_id` | integer | SIHF region id of the game (1 = national). |
| `region_name` | character | Region name (e.g., "National"). |
| `group_id` | integer | SIHF group id (0 = no group). |
| `group_name` | character | Name of the league group the game belongs to ('Keine' = none). |
| `tournament_id` | integer | SIHF tournament id (1 = championship). |
| `tournament_name` | character | Tournament name, German (e.g., 'Meisterschaft' = championship). |
| `qualification_id` | integer | SIHF id of the stage of the season (1 = regular season). |
| `qualification_name` | character | Stage of the season (e.g., "Regular Season", "Playoff Final"). |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...). |
| `phase_name` | character | Phase name (e.g., "NL Playoff Final"). |
| `start_date_time` | character | Scheduled start, ISO-8601 with UTC offset, as a string. |
| `end_date_time` | character | End of the game, ISO-8601 with UTC offset, as a string. |
| `update_date_time` | character | When SIHF last updated the record, ISO-8601 with UTC offset, as a string. |
| `status_id` | integer | SIHF game-status id (12 = finished). |
| `status_name` | character | Game-status name; German whatever the language (e.g., "Ende"). |
| `status_percent` | integer | Game progress, 0-100 (100 once the game is over). |
| `status_canceled` | logical | Whether the game was canceled. |
| `home_team_id` | integer | SIHF team id of the home team. |
| `home_team_name` | character | Home team display name. |
| `home_team_acronym` | character | Home team abbreviation. |
| `away_team_id` | integer | SIHF team id of the away team. |
| `away_team_name` | character | Away team display name. |
| `away_team_acronym` | character | Away team abbreviation. |
| `home_score` | integer | Final home score. |
| `away_score` | integer | Final away score. |
| `home_score_by_period` | list | Home goals per period, aligned with period_indicators. |
| `away_score_by_period` | list | Away goals per period, aligned with period_indicators. |
| `home_shots_by_period` | list | Home shots on goal per period, aligned with period_indicators. |
| `away_shots_by_period` | list | Away shots on goal per period, aligned with period_indicators. |
| `period_indicators` | list | Period labels: "1", "2", "3", then "OT1", ... |
| `venue_name` | character | Name of the arena the game was played in. |
| `venue_city` | character | City of the arena with its canton code (e.g., 'Davos-Platz GR'). |
| `spectators` | integer | Attendance as SIHF reports it. |
| `referees` | character | Referee names, comma-joined. |
| `linesmen` | character | Linesman names, comma-joined. |
| `broadcasts` | character | Broadcasters, comma-joined (e.g., "MYSPORTS,TV24"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_game_lineups` / `sihfGameLineups`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id (Int64 join key; the details link of sihf_results, the searchQuery of the game wrappers). |
| `team_side` | character | Side of the game the row belongs to: "home" or "away". |
| `team_id` | integer | SIHF team id (Int64 join key). |
| `unit` | character | Lineup unit: "goalkeeper", "defense_left" / "_right", "forward_left" / "_center" / "_right", "other"; null for an absentee. |
| `slot` | integer | 1-based position in SIHF's listing of the unit. |
| `player_id` | integer | SIHF license number of the player (Int64 join key), resolved from the game's roster. |
| `player_name` | character | Player name from the game's roster, last name first. |
| `player_jersey` | integer | Jersey number from the game's roster. |
| `is_captain` | logical | Whether the lineup tags the player as captain. |
| `is_first_goalkeeper` | logical | Whether the lineup tags the player as the starting goaltender. |
| `absence_code` | character | Absence code for an absentee ("SU", "IN", "AB"). |
| `absence_reason` | character | Absence reason, German (e.g., "Überzählig", "Verletzt", "Abwesend"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_game_player_stats` / `sihfGamePlayerStats`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id (Int64 join key; the details link of sihf_results, the searchQuery of the game wrappers). |
| `team_side` | character | Side of the game the row belongs to: "home" or "away". |
| `team_id` | integer | SIHF team id of the row's side. |
| `team_name` | character | Team name of the row's side. |
| `player_number` | integer | Jersey number worn in this game. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"). |
| `player_position` | character | Position, German whatever the language (e.g., "Verteidiger"). |
| `goals` | integer | Goals scored by the player. |
| `assists` | integer | Assists (primary + secondary). |
| `assists1` | integer | Primary assists. |
| `assists2` | integer | Secondary assists. |
| `points` | integer | Points (goals + assists). |
| `pim_total` | integer | Penalty minutes. |
| `plus_minus` | integer | Plus-minus: even-strength and shorthanded goals for, minus against, while on ice. |
| `shots_on_goal` | integer | Shots on goal taken by the player. |
| `sog_missed` | integer | Shots that missed the net. |
| `sog_post` | integer | Shots off the post or crossbar. |
| `blockings` | integer | Opponent shots blocked by the player. |
| `faceoffs_won` | integer | Faceoffs won by the player. |
| `faceoffs_lost` | integer | Faceoffs lost by the player. |
| `faceoffs_percent` | double | Faceoff win percentage, 0-100; null with no faceoffs. |
| `time_on_ice` | character | Ice time, "mm:ss". |
| `time_on_ice_pp` | character | Power-play ice time, "mm:ss". |
| `time_on_ice_pk` | character | Penalty-kill ice time, "mm:ss". |
| `row_type` | character | "data" per player, "total" for the side's total row. |
| `player_id` | integer | SIHF license number of the player (Int64 join key), resolved from the game's roster. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_game_team_stats` / `sihfGameTeamStats`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id (Int64 join key; the details link of sihf_results, the searchQuery of the game wrappers). |
| `statistic` | character | Statistic label as SIHF prints it (e.g., "SOG Total", "FO% 1P", "PPT"). |
| `home_value` | character | Home team's value, as a string (counts, percentages and mm:ss times share the column). |
| `away_value` | character | Away team's value, as a string. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_goalie_shootouts` / `sihfGoalieShootouts`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `pen_shots_against` | integer | Shootout/penalty shots faced. |
| `pen_shot_goals_against` | integer | Shootout/penalty goals allowed. |
| `pen_shot_saves` | integer | Shootout/penalty shots saved. |
| `pen_shot_saves_percent` | double | Shootout/penalty save percentage. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_goalie_shots` / `sihfGoalieShots`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `soga_sog` | integer | Shots on goal against, total. |
| `soga_sog_per_game` | double | Shots on goal against per game. |
| `soga_sog_slot` | integer | Slot shots on goal against. |
| `soga_sog_slot_per_game` | double | Slot shots on goal against per game. |
| `soga_missed` | integer | Missed shots against. |
| `soga_missed_per_game` | double | Missed shots against per game. |
| `soga_post` | integer | Post/crossbar shots against. |
| `soga_post_per_game` | double | Post/crossbar shots against per game. |
| `saves_slot_percentage` | double | Save percentage on slot shots. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_goalie_stats` / `sihfGoalieStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"). |
| `team_id` | integer | SIHF team id (Int64 join key). |
| `team_name` | character | Team display name as SIHF publishes it. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"). |
| `games_played` | integer | Games the goaltender dressed for. |
| `first_keeper` | integer | Games listed as the starting goaltender. |
| `goals_against` | integer | Goals allowed by the goaltender. |
| `goals_against_average` | double | Goals against per 60 minutes. |
| `shots_against` | integer | Shots on goal faced. |
| `saves` | integer | Shots on goal saved by the goaltender. |
| `saves_percentage` | double | Save percentage on a 0-100 scale (91.25 = .9125). |
| `seconds_played` | character | Ice time as "mm:ss" (a string, despite the upstream name). Minutes are not capped at 59: an overtime game reads "65:00", a season total "3615:02". |
| `penalty_in_minutes` | integer | Penalty minutes. |
| `goals` | integer | Goals scored by the goaltender (almost always 0). |
| `assists` | integer | Assists by the goaltender. |
| `row_type` | character | "data" for a regular row; "average" or "total" for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_goalie_wins` / `sihfGoalieWins`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `first_keeper` | integer | Games started as goalkeeper (GPI). |
| `wins` | integer | Wins, all decision types. |
| `wins_intime` | integer | Wins in regulation. |
| `wins_overtime` | integer | Games won in overtime. |
| `wins_penalty` | integer | Games won in a shootout. |
| `losses` | integer | Losses, all decision types. |
| `losses_intime` | integer | Losses in regulation. |
| `losses_overtime` | integer | Overtime losses. |
| `losses_penalty` | integer | Shootout losses. |
| `shutout` | integer | Shutouts (games with no goal against). |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_pbp` / `sihfPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id (Int64 join key; the details link of sihf_results, the searchQuery of the game wrappers). |
| `event_index` | integer | 1-based event order within the game. |
| `period_number` | integer | 1-based period (4 = first overtime); the shootout follows the last period. |
| `period` | character | Period name as SIHF prints it, German (e.g., "1. Drittel", "Shootout"). |
| `event_type` | character | Event kind: "goal", "penalty", "goalie", "revoked_goal" or "shootout". |
| `time` | character | Elapsed game time of the event, "mm:ss" (null on shootout rows). |
| `game_seconds` | integer | Elapsed game time of the event in seconds. |
| `team_id` | integer | SIHF team id of the team the event belongs to. |
| `team_side` | character | Side of the game the row belongs to: "home" or "away". |
| `player_id` | integer | License number of the scorer, penalized player, goaltender (goalie rows) or shooter. |
| `player_name` | character | Name of the scorer, penalized player, goaltender (goalie rows) or shooter. |
| `player_jersey` | integer | Jersey number of the player in player_id. |
| `assist1_player_id` | integer | License number of the first assist. |
| `assist1_player_name` | character | Name of the first assist. |
| `assist2_player_id` | integer | License number of the second assist. |
| `assist2_player_name` | character | Name of the second assist. |
| `goalie_id` | integer | License number of the goaltender faced (shootout rows). |
| `goalie_name` | character | Name of the goaltender faced (shootout rows). |
| `strength` | character | First goal tag: "EQ" even strength, "PP1" power play, "SH1" shorthanded, ... |
| `goal_tags` | character | Every goal tag, comma-joined as SIHF prints them (e.g., "PP1,GWG"). |
| `score_home` | integer | Home score after the goal. |
| `score_away` | integer | Away score after the goal. |
| `plus_player_ids` | list | License numbers credited +1 on the goal (listed only where plus-minus applies). |
| `minus_player_ids` | list | License numbers charged -1 on the goal (listed only where plus-minus applies). |
| `penalty_id` | integer | SIHF penalty-type id. |
| `penalty_name` | character | Penalty name, German whatever the language (e.g., "Haken"). |
| `penalty_minutes` | integer | Penalty length in minutes. |
| `penalty_start` | character | Game time the penalty starts, "mm:ss". |
| `penalty_end` | character | Game time the penalty ended, "mm:ss" (earlier than its full length when a goal ended it). |
| `goalie_change` | character | Goaltender change direction: "in" or "out". |
| `revoke_reason` | character | Why the goal was disallowed, as SIHF prints it (e.g., "CC-Offiside"). |
| `shootout_number` | integer | 1-based shootout attempt number. |
| `shootout_scored` | logical | Whether the shootout attempt scored. |
| `text` | character | Event text exactly as SIHF prints it (markdown bold included). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_phases` / `sihfPhases`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (Int64), the value the phase_id argument of sihf_results, sihf_standings, sihf_player_stats and sihf_goalie_stats takes. Ids differ by league, season and table. |
| `phase_name` | character | Phase name as SIHF publishes it, without the trailing count (e.g., "Regular Season", "Playoff 1/4 Final", "Playoff Overall"). |
| `n_games` | integer | Games played in the phase, from the results table's phase list; null for the other tables and for a phase still in progress. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_faceoffs` / `sihfPlayerFaceoffs`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"); null when SIHF prints "-". |
| `games_played` | integer | Games played in the table's scope. |
| `faceoffs` | integer | Faceoffs taken, total. |
| `faceoffs_per_game` | double | Faceoffs taken per game. |
| `faceoffs_percent` | double | Faceoff win percentage; '-' with no faceoffs. |
| `faceoffs_won` | integer | Number of faceoffs won. |
| `faceoffs_lost` | integer | Number of faceoffs lost. |
| `faceoffs_won_per_game` | double | Faceoffs won per game. |
| `faceoffs_lost_per_game` | double | Faceoffs lost per game. |
| `faceoffs_offensive_percent` | double | Faceoff win percentage, offensive zone. |
| `faceoffs_neutral_percent` | double | Faceoff win percentage, neutral zone. |
| `faceoffs_defensive_percent` | double | Faceoff win percentage, defensive zone. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_faceoffs_by_zone` / `sihfPlayerFaceoffsByZone`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"); null when SIHF prints "-". |
| `games_played` | integer | Games played in the table's scope. |
| `faceoffs_offensive` | integer | Faceoffs taken, offensive zone. |
| `faceoffs_offensive_percent` | double | Faceoff win percentage, offensive zone. |
| `faceoffs_won_offensive` | integer | Faceoffs won, offensive zone. |
| `faceoffs_lost_offensive` | integer | Faceoffs lost, offensive zone. |
| `faceoffs_neutral` | integer | Faceoffs taken, neutral zone. |
| `faceoffs_neutral_percent` | double | Faceoff win percentage, neutral zone. |
| `faceoffs_won_neutral` | integer | Faceoffs won, neutral zone. |
| `faceoffs_lost_neutral` | integer | Faceoffs lost, neutral zone. |
| `faceoffs_defensive` | integer | Faceoffs taken, defensive zone. |
| `faceoffs_defensive_percent` | double | Faceoff win percentage, defensive zone. |
| `faceoffs_won_defensive` | integer | Faceoffs won, defensive zone. |
| `faceoffs_lost_defensive` | integer | Faceoffs lost, defensive zone. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_faceoffs_by_zone_per_game` / `sihfPlayerFaceoffsByZonePerGame`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"); null when SIHF prints "-". |
| `games_played` | integer | Games played in the table's scope. |
| `faceoffs_offensive_per_game` | double | Faceoffs taken per game, offensive zone. |
| `faceoffs_won_offensive_per_game` | double | Faceoffs won per game, offensive zone. |
| `faceoffs_lost_offensive_per_game` | double | Faceoffs lost per game, offensive zone. |
| `faceoffs_neutral_per_game` | double | Faceoffs taken per game, neutral zone. |
| `faceoffs_won_neutral_per_game` | double | Faceoffs won per game, neutral zone. |
| `faceoffs_lost_neutral_per_game` | double | Faceoffs lost per game, neutral zone. |
| `faceoffs_defensive_per_game` | double | Faceoffs taken per game, defensive zone. |
| `faceoffs_won_defensive_per_game` | double | Faceoffs won per game, defensive zone. |
| `faceoffs_lost_defensive_per_game` | double | Faceoffs lost per game, defensive zone. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_goals_assists` / `sihfPlayerGoalsAssists`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"); null when SIHF prints "-". |
| `games_played` | integer | Games played in the table's scope. |
| `goals` | integer | Goals scored (total). |
| `assists` | integer | Assists credited. |
| `assists1` | integer | Primary assists. |
| `assists2` | integer | Secondary assists. |
| `game_winning_goals` | integer | Game-winning goals. |
| `eq_goals` | integer | Even-strength goals. |
| `eq_assists` | integer | Even-strength assists. |
| `pp_goals` | integer | Power-play goals. |
| `pp_assists` | integer | Power-play assists. |
| `pk_goals` | integer | Short-handed goals. |
| `pk_assists` | integer | Short-handed assists. |
| `overtime_goals` | integer | Overtime goals. |
| `hattricks` | integer | Hat tricks (games with three or more goals). |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_penalties` / `sihfPlayerPenalties`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"); null when SIHF prints "-". |
| `games_played` | integer | Games played in the table's scope. |
| `pim_total` | integer | Penalty minutes, total. |
| `pim2` | integer | Number of 2-minute minor penalties. |
| `pim5` | integer | Number of 5-minute major penalties. |
| `pim10` | integer | Number of 10-minute misconducts. |
| `game_misconducts` | integer | Number of game misconducts. |
| `match_penalties` | integer | Number of match penalties. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_shootouts` / `sihfPlayerShootouts`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"); null when SIHF prints "-". |
| `games_played` | integer | Games played in the table's scope. |
| `pen_shots` | integer | Shootout/penalty shots taken. |
| `pen_shot_goals` | integer | Shootout/penalty goals. |
| `pen_shots_missed` | integer | Shootout/penalty shots missed. |
| `pen_shots_percent` | double | Shootout/penalty conversion percentage. |
| `pen_shot_winning_goals` | integer | Deciding shootout goals. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_shots` / `sihfPlayerShots`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"); null when SIHF prints "-". |
| `games_played` | integer | Games played in the table's scope. |
| `sog_sog` | integer | Shots on goal (saved or scored). |
| `sog_sog_percent` | double | Shooting percentage (goals / shots on goal). |
| `sog_sog_quotient` | double | Shots on goal per game. |
| `sog_sog_slot` | integer | Slot shots on goal. |
| `sog_sog_slot_per_game` | double | Slot shots on goal per game. |
| `sog_missed` | integer | Missed shots, total. |
| `sog_missed_per_game` | double | Missed shots per game. |
| `sog_post` | integer | Post/crossbar shots, total. |
| `sog_post_per_game` | double | Post/crossbar shots per game. |
| `blockings` | integer | Number of shots blocked. |
| `blockings_per_game` | double | Blocked shots per game. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_stats` / `sihfPlayerStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"). |
| `team_id` | integer | SIHF team id (Int64 join key). |
| `team_name` | character | Team display name as SIHF publishes it. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"). |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"). |
| `games_played` | integer | Games the player played in the selection. |
| `goals` | integer | Goals scored by the player. |
| `assists` | integer | Assists (primary + secondary). |
| `points` | integer | Points (goals + assists). |
| `points_per_game` | double | Points per game. |
| `pim_total` | integer | Penalty minutes. |
| `plus_minus` | integer | Plus-minus: even-strength and shorthanded goals for, minus against, while on ice. |
| `row_type` | character | "data" for a regular row; "average" or "total" for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_player_time_on_ice` / `sihfPlayerTimeOnIce`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `player` | character | Player name as SIHF prints it, last name first (e.g., "Dahlbeck Klas"); season tables carry no player id. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `position` | character | Position, German whatever the language (e.g., "Stürmer"); null when SIHF prints "-". |
| `games_played` | integer | Games played in the table's scope. |
| `time_on_ice_eq` | character | Even-strength time on ice, mm:ss string (minutes may exceed 59), not seconds. |
| `time_on_ice_eq_per_game` | character | Even-strength time on ice per game, mm:ss string (minutes may exceed 59), not seconds. |
| `time_on_ice_pp` | character | Power-play time on ice, mm:ss string (minutes may exceed 59), not seconds. |
| `time_on_ice_pp_per_game` | character | Power-play time on ice per game, mm:ss string (minutes may exceed 59), not seconds. |
| `time_on_ice_pk` | character | Short-handed time on ice, mm:ss string (minutes may exceed 59), not seconds. |
| `time_on_ice_pk_per_game` | character | Short-handed time on ice per game, mm:ss string (minutes may exceed 59), not seconds. |
| `time_on_ice` | character | Time on ice, total, mm:ss string (minutes may exceed 59), not seconds. |
| `time_on_ice_per_game` | character | Time on ice per game, mm:ss string (minutes may exceed 59), not seconds. |
| `shifts` | integer | Number of shifts on ice. |
| `time_on_ice_per_shift` | character | Average time on ice per shift, mm:ss string (minutes may exceed 59), not seconds; '-' with no shifts. |
| `shifts_per_game` | double | Shifts per game. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_results` / `sihfResults`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `day` | character | Weekday abbreviation, German (e.g., "Di"). |
| `date` | date | Game date (local). |
| `time` | character | Scheduled local start time, "hh:mm". |
| `home_team_id` | integer | SIHF team id of the home team. |
| `home_team_name` | character | Home team display name. |
| `home_team_acronym` | character | Home team abbreviation. |
| `away_team_id` | integer | SIHF team id of the away team. |
| `away_team_name` | character | Away team display name. |
| `away_team_acronym` | character | Away team abbreviation. |
| `score_home` | integer | Final home score. |
| `score_away` | integer | Final away score. |
| `score_per_period_home` | list | Home goals per period (overtime included as its own period). |
| `score_per_period_away` | list | Away goals per period (overtime included as its own period). |
| `decision` | character | How the game was decided beyond regulation: "OT" or "SO"; null in regulation. |
| `status_id` | integer | SIHF game-status id (12 = finished). |
| `status_name` | character | Game-status name; German whatever the language (e.g., "Ende"). |
| `status_percent` | integer | Game progress, 0-100 (100 once the game is over). |
| `status_canceled` | logical | Whether the game was canceled. |
| `start_date_time` | character | Scheduled start, ISO-8601 with UTC offset, as a string. |
| `end_date_time` | character | End of the game, ISO-8601 with UTC offset, as a string. |
| `update_date_time` | character | When SIHF last updated the record, ISO-8601 with UTC offset, as a string. |
| `game_id` | integer | SIHF game id (Int64 join key; the details link of sihf_results, the searchQuery of the game wrappers). |
| `broadcasts` | character | Broadcasters, comma-joined (e.g., "MYSPORTS,TV24"). |
| `row_type` | character | "data" for a regular row; "average" or "total" for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_standings` / `sihfStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row. |
| `team_id` | integer | SIHF team id (Int64 join key). |
| `team_name` | character | Team display name as SIHF publishes it. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"). |
| `games_played` | integer | Games the team played in the selection (every game, or home / away games only, per venue). |
| `points` | integer | Table points earned in the standings. |
| `points_quotient` | double | Points per game. |
| `games_won_in_time` | integer | Wins in regulation. |
| `games_won_extra_time` | integer | Wins in overtime. |
| `games_won_penalty` | integer | Wins in a shootout. |
| `games_lost_penalty` | integer | Losses in a shootout. |
| `games_lost_extra_time` | integer | Losses in overtime. |
| `games_lost_in_time` | integer | Losses in regulation. |
| `goals_for` | integer | Goals scored by the team. |
| `goals_against` | integer | Goals allowed by the team. |
| `goals_difference` | integer | Goal difference. |
| `streak` | character | Recent results, newest first, as SIHF prints them (e.g., "W+L-"; "+" regulation, "-" after regulation). |
| `row_type` | character | "data" for a regular row; "average" or "total" for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_attendance` / `sihfTeamAttendance`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `home_games` | integer | Number of home games. |
| `spectators` | integer | Total home attendance (SIHF prints a ’ thousands separator; dropped here). |
| `stadium_capacity_quotient` | double | Average arena capacity. |
| `spectators_quotient` | double | Average home attendance per game. |
| `stadium_capacity_percent` | double | Average arena utilization, percent. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_faceoffs` / `sihfTeamFaceoffs`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `faceoffs` | integer | Faceoffs taken, total. |
| `faceoffs_per_game` | double | Faceoffs taken per game. |
| `faceoffs_percent` | double | Faceoff win percentage; '-' with no faceoffs. |
| `faceoffs_won` | integer | Number of faceoffs won. |
| `faceoffs_lost` | integer | Number of faceoffs lost. |
| `faceoffs_won_per_game` | double | Faceoffs won per game. |
| `faceoffs_lost_per_game` | double | Faceoffs lost per game. |
| `faceoffs_offensive_percent` | double | Faceoff win percentage, offensive zone. |
| `faceoffs_neutral_percent` | double | Faceoff win percentage, neutral zone. |
| `faceoffs_defensive_percent` | double | Faceoff win percentage, defensive zone. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_faceoffs_by_zone` / `sihfTeamFaceoffsByZone`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `faceoffs_offensive` | integer | Faceoffs taken, offensive zone. |
| `faceoffs_offensive_percent` | double | Faceoff win percentage, offensive zone. |
| `faceoffs_won_offensive` | integer | Faceoffs won, offensive zone. |
| `faceoffs_lost_offensive` | integer | Faceoffs lost, offensive zone. |
| `faceoffs_neutral` | integer | Faceoffs taken, neutral zone. |
| `faceoffs_neutral_percent` | double | Faceoff win percentage, neutral zone. |
| `faceoffs_won_neutral` | integer | Faceoffs won, neutral zone. |
| `faceoffs_lost_neutral` | integer | Faceoffs lost, neutral zone. |
| `faceoffs_defensive` | integer | Faceoffs taken, defensive zone. |
| `faceoffs_defensive_percent` | double | Faceoff win percentage, defensive zone. |
| `faceoffs_won_defensive` | integer | Faceoffs won, defensive zone. |
| `faceoffs_lost_defensive` | integer | Faceoffs lost, defensive zone. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_faceoffs_by_zone_per_game` / `sihfTeamFaceoffsByZonePerGame`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `faceoffs_offensive_per_game` | double | Faceoffs taken per game, offensive zone. |
| `faceoffs_won_offensive_per_game` | double | Faceoffs won per game, offensive zone. |
| `faceoffs_lost_offensive_per_game` | double | Faceoffs lost per game, offensive zone. |
| `faceoffs_neutral_per_game` | double | Faceoffs taken per game, neutral zone. |
| `faceoffs_won_neutral_per_game` | double | Faceoffs won per game, neutral zone. |
| `faceoffs_lost_neutral_per_game` | double | Faceoffs lost per game, neutral zone. |
| `faceoffs_defensive_per_game` | double | Faceoffs taken per game, defensive zone. |
| `faceoffs_won_defensive_per_game` | double | Faceoffs won per game, defensive zone. |
| `faceoffs_lost_defensive_per_game` | double | Faceoffs lost per game, defensive zone. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_goals` / `sihfTeamGoals`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `goals_for` | integer | Goals scored (goals for). |
| `goals_for_quotient` | double | Goals for per game. |
| `goals_against` | integer | Goals conceded (goals against). |
| `goals_against_quotient` | double | Goals against per game. |
| `even_goals_for` | integer | Even-strength goals for. |
| `even_goals_for_quotient` | double | Even-strength goals for per game. |
| `even_goals_against` | integer | Even-strength goals against. |
| `even_goals_against_quotient` | double | Even-strength goals against per game. |
| `pp_goals_for` | integer | Power-play goals for. |
| `pp_goals_for_quotient` | double | Power-play goals for per game. |
| `pp_goals_against` | integer | Goals against while on the power play. |
| `pp_goals_against_quotient` | double | Goals against while on the power play, per game. |
| `sh_goals` | integer | Short-handed goals for. |
| `sh_goals_quotient` | double | Short-handed goals for per game. |
| `pk_goals_against` | integer | Goals against while short-handed. |
| `pk_goals_against_quotient` | double | Goals against while short-handed, per game. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_goals_by_position` / `sihfTeamGoalsByPosition`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `goals_for_fw_df` | integer | Goals by forwards and defensemen. |
| `goals_for_fw` | integer | Goals by forwards. |
| `goals_for_fw_percent` | double | Share of goals by forwards, percent. |
| `goals_for_df` | integer | Goals by defensemen. |
| `goals_for_df_percent` | double | Share of goals by defensemen, percent. |
| `goals_for_im` | integer | Goals by import (foreign-license) players. |
| `goals_for_im_percent` | double | Share of goals by import players, percent. |
| `sow_goals_for` | integer | Deciding shootout goals scored. |
| `sow_goals_against` | integer | Deciding shootout goals conceded. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_penalties` / `sihfTeamPenalties`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `pim2` | integer | Number of 2-minute minor penalties. |
| `pim5` | integer | Number of 5-minute major penalties. |
| `pim10` | integer | Number of 10-minute misconducts. |
| `game_misconducts` | integer | Number of game misconducts. |
| `match_penalties` | integer | Number of match penalties. |
| `pim_total` | integer | Penalty minutes, total. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_penalty_kill` / `sihfTeamPenaltyKill`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `pk_situations` | integer | Short-handed situations. |
| `pk_situations_quotient` | double | Short-handed situations per game. |
| `pk_goals_against` | integer | Goals against while short-handed. |
| `pk_goals_against_quotient` | double | Goals against while short-handed, per game. |
| `pk_percent` | double | Penalty-kill percentage. |
| `penalty_kill_time` | character | Time short-handed, mm:ss string (minutes may exceed 59), not seconds. |
| `penalty_kill_time_quotient` | character | Time short-handed per game, mm:ss string (minutes may exceed 59), not seconds. |
| `sh_goals` | integer | Short-handed goals for. |
| `sh_goals_quotient` | double | Short-handed goals for per game. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_power_play` / `sihfTeamPowerPlay`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `pp_opportunities` | integer | Power-play opportunities. |
| `pp_opportunities_quotient` | double | Power-play opportunities per game. |
| `pp_goals_for` | integer | Power-play goals for. |
| `pp_goals_for_quotient` | double | Power-play goals for per game. |
| `pp_percent` | double | Power-play percentage. |
| `power_play_time` | character | Time on the power play, mm:ss string (minutes may exceed 59), not seconds. |
| `power_play_time_quotient` | character | Time on the power play per game, mm:ss string (minutes may exceed 59), not seconds. |
| `pp_goals_against` | integer | Goals against while on the power play. |
| `pp_goals_against_quotient` | double | Goals against while on the power play, per game. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_shootouts` / `sihfTeamShootouts`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `games_won_penalty` | integer | Games won in a shootout. |
| `games_lost_penalty` | integer | Shootout losses. |
| `pen_shots` | integer | Shootout/penalty shots taken. |
| `pen_shot_goals` | integer | Shootout/penalty goals. |
| `pen_shots_missed` | integer | Shootout/penalty shots missed. |
| `pen_shots_percent` | double | Shootout/penalty conversion percentage. |
| `pen_shots_against` | integer | Shootout/penalty shots faced. |
| `pen_shot_goals_against` | integer | Shootout/penalty goals allowed. |
| `pen_shot_saves` | integer | Shootout/penalty shots saved. |
| `pen_shot_saves_percent` | double | Shootout/penalty save percentage. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sihf_team_shots` / `sihfTeamShots`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season by its END year (2026 = 2025-26), from the body's echo of the Season filter. |
| `phase_id` | integer | SIHF phase id (regular season, a playoff round, ...); null unless a phase filter is passed. |
| `rank` | integer | Rank in the table; null on a summary row, and on a goaltender below the qualification line. |
| `team_id` | integer | SIHF team id (Int64 join key); null on a summary row (the pseudo-team 100000). |
| `team_name` | character | Team display name as SIHF publishes it; "Durchschnitt" on the league-average row, "Total" on the attendance total row. |
| `team_acronym` | character | Team abbreviation as SIHF publishes it (e.g., "HCD"); null on a summary row. |
| `games_played` | integer | Games played in the table's scope. |
| `sog_sog` | integer | Shots on goal (saved or scored). |
| `sog_sog_percent` | double | Shooting percentage (goals / shots on goal). |
| `sog_sog_quotient` | double | Shots on goal per game. |
| `sog_sog_slot` | integer | Slot shots on goal. |
| `sog_sog_slot_per_game` | double | Slot shots on goal per game. |
| `sog_missed` | integer | Missed shots, total. |
| `sog_missed_per_game` | double | Missed shots per game. |
| `sog_post` | integer | Post/crossbar shots, total. |
| `sog_post_per_game` | double | Post/crossbar shots per game. |
| `blockings` | integer | Number of shots blocked. |
| `blockings_per_game` | double | Blocked shots per game. |
| `soga_sog` | integer | Shots on goal against, total. |
| `soga_sog_per_game` | double | Shots on goal against per game. |
| `soga_sog_slot` | integer | Slot shots on goal against. |
| `soga_sog_slot_per_game` | double | Slot shots on goal against per game. |
| `row_type` | character | "data" for a regular row; "average" (league average) or "total" (attendance total) for a summary row SIHF mixes into the table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/sihf_api_web.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
