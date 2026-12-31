---
title: unrivaled
sidebar_label: unrivaled
sidebar_position: 83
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


# `unrivaled` — native provider reference

- **namespace:** `sdv.unrivaled` *(standalone — not an ESPN league)*
- **families:** Unrivaled page data
- **wrappers:** 9 native

`unrivaled` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.unrivaled`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.unrivaled.unrivaledSchedule({ season: 2026, parsed: true });
```

## Native API — Unrivaled page data

Flat (non-ESPN) wrappers for [Unrivaled page data](https://www.unrivaled.basketball). Host: `https://www.unrivaled.basketball`. Each method is exposed under BOTH its snake_case name `unrivaled_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.unrivaled`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** The data its own pages carry.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `unrivaled_box_score` / `unrivaledBoxScore` | `https://www.unrivaled.basketball/game/{game_id}/box-score` | `game_id`\* | — | `parse_unrivaled_box_score` | — |
| `unrivaled_game_summary` / `unrivaledGameSummary` | `https://www.unrivaled.basketball/game/{game_id}` | `game_id`\* | — | `parse_unrivaled_game_summary` | — |
| `unrivaled_play_by_play` / `unrivaledPlayByPlay` | `https://www.unrivaled.basketball/game/{game_id}/play-by-play` | `game_id`\* | — | `parse_unrivaled_play_by_play` | — |
| `unrivaled_player_games` / `unrivaledPlayerGames` | `https://www.unrivaled.basketball/player/{player}` | `player`\* | `season` | `parse_unrivaled_player_games` | — |
| `unrivaled_player_stats` / `unrivaledPlayerStats` | `https://www.unrivaled.basketball/stats/player` | — | `season` | `parse_unrivaled_player_stats` | — |
| `unrivaled_players` / `unrivaledPlayers` | `https://www.unrivaled.basketball/players` | — | — | `parse_unrivaled_players` | — |
| `unrivaled_schedule` / `unrivaledSchedule` | `https://www.unrivaled.basketball/schedule` | — | `season`, `games` | `parse_unrivaled_schedule` | — |
| `unrivaled_standings` / `unrivaledStandings` | `https://www.unrivaled.basketball/standings` | — | `season` | `parse_unrivaled_standings` | — |
| `unrivaled_team_stats` / `unrivaledTeamStats` | `https://www.unrivaled.basketball/stats/team` | — | `season` | `parse_unrivaled_team_stats` | — |

### Returns — `unrivaled_box_score` / `unrivaledBoxScore`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, the text id in the site's addresses. |
| `team` | character | Club name, such as Lunar Owls. |
| `player_id` | character | Player id, the text id in the site's addresses. |
| `player` | character | Name of the player. |
| `jersey` | character | Jersey number worn in the game. |
| `starter` | logical | True when the player started the game. |
| `played` | logical | False for a player who did not get into the game. |
| `minutes` | number | Minutes played. |
| `points` | integer | Points scored in the game or season. |
| `field_goals_made` | integer | Field goals made, threes included. |
| `field_goals_attempted` | integer | Field goals attempted, threes included. |
| `three_pointers_made` | integer | Three-point shots made. |
| `three_pointers_attempted` | integer | Three-point shots attempted. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `rebounds` | integer | Total rebounds, offensive and defensive. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `assists` | integer | Assists credited to the player or club. |
| `steals` | integer | Steals credited to the player or club. |
| `blocks` | integer | Shots blocked by the player or club. |
| `turnovers` | integer | Turnovers committed. |
| `fouls` | integer | Personal fouls committed. |
| `plus_minus` | integer | Club's points minus the opponent's while the player was on court. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `unrivaled_game_summary` / `unrivaledGameSummary`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, the text id in the site's addresses. |
| `team` | character | Club name, such as Lunar Owls. |
| `home` | logical | True for the home club. |
| `quarter_1` | integer | Points scored in quarter 1. |
| `quarter_2` | integer | Points scored in quarter 2. |
| `quarter_3` | integer | Points scored in quarter 3. |
| `quarter_4` | integer | Points scored in quarter 4, played to a target score. |
| `points` | integer | Points scored in the game. |
| `field_goals_made` | integer | Field goals made, threes included. |
| `field_goals_attempted` | integer | Field goals attempted, threes included. |
| `field_goal_pct` | number | Field goal percentage, 0 to 100. |
| `three_pointers_made` | integer | Three-point shots made. |
| `three_point_pct` | number | Three-point percentage, 0 to 100. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `free_throw_pct` | number | Free throw percentage, 0 to 100. |
| `rebounds` | integer | Total rebounds, offensive and defensive. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `assists` | integer | Assists credited to the player or club. |
| `steals` | integer | Steals credited to the player or club. |
| `blocks` | integer | Shots blocked by the player or club. |
| `turnovers` | integer | Turnovers committed. |
| `fouls` | integer | Personal fouls committed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `unrivaled_play_by_play` / `unrivaledPlayByPlay`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, the text id in the site's addresses. |
| `play` | integer | Order of the play in the game, from 1. |
| `quarter` | integer | Quarter of the game, 1 to 4. |
| `clock` | character | Clock as shown: time left in quarters 1 to 3, time played in quarter 4. |
| `clock_counts_up` | logical | True in quarter 4, which is played to a target score. |
| `team` | character | Club the play belongs to; missing for a neutral event. On a block it is the shooter's club, not the blocker's. |
| `text` | character | Description of the play as published. |
| `away_score` | integer | Away side's score after the play. |
| `home_score` | integer | Home side's score after the play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `unrivaled_player_games` / `unrivaledPlayerGames`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it is played in. |
| `player_id` | character | Player id, the text id in the site's addresses. |
| `game_id` | character | Game id, the text id in the site's addresses. |
| `game_date` | date | Date of the game, Eastern time. |
| `away_team` | character | Club name of the away side. |
| `home_team` | character | Club name of the home side. |
| `minutes` | number | Minutes played. |
| `points` | integer | Points scored in the game or season. |
| `field_goals_made` | integer | Field goals made, threes included. |
| `field_goals_attempted` | integer | Field goals attempted, threes included. |
| `three_pointers_made` | integer | Three-point shots made. |
| `three_pointers_attempted` | integer | Three-point shots attempted. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `rebounds` | integer | Total rebounds, offensive and defensive. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `assists` | integer | Assists credited to the player or club. |
| `steals` | integer | Steals credited to the player or club. |
| `blocks` | integer | Shots blocked by the player or club. |
| `turnovers` | integer | Turnovers committed. |
| `fouls` | integer | Personal fouls committed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `unrivaled_player_stats` / `unrivaledPlayerStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it is played in. |
| `player_id` | character | Player id, the text id in the site's addresses. |
| `player` | character | Name of the player. |
| `team` | character | Club name, such as Lunar Owls. |
| `games` | integer | Games played this season. |
| `seconds_played` | integer | Seconds played over the whole season. |
| `minutes` | number | Minutes a game. |
| `points` | number | Points scored a game. |
| `field_goals_made` | number | Field goals made a game. |
| `field_goals_attempted` | number | Field goals attempted a game. |
| `field_goal_pct` | number | Field goal percentage, 0 to 100. |
| `three_pointers_made` | number | Three-pointers made a game. |
| `three_pointers_attempted` | number | Three-pointers attempted a game. |
| `three_point_pct` | number | Three-point percentage, 0 to 100. |
| `free_throws_made` | number | Free throws made a game. |
| `free_throws_attempted` | number | Free throws attempted a game. |
| `free_throw_pct` | number | Free throw percentage, 0 to 100. |
| `offensive_rebounds` | number | Offensive rebounds a game. |
| `defensive_rebounds` | number | Defensive rebounds a game. |
| `rebounds` | number | Rebounds a game. |
| `assists` | number | Assists per game played. |
| `steals` | number | Steals per game played. |
| `blocks` | number | Shots blocked a game. |
| `turnovers` | number | Turnovers a game. |
| `fouls` | number | Fouls committed a game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `unrivaled_players` / `unrivaledPlayers`

| col_name | type | description |
|---|---|---|
| `player_id` | character | Player id, the text id in the site's addresses. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `position` | character | Position as a letter: G guard, W wing, F forward; missing where the site has none. |
| `height` | character | Height as feet and inches, such as 6-0. |
| `jersey` | character | Jersey number; missing where the site has none. |
| `team` | character | Club name, such as Lunar Owls. |
| `on_roster` | logical | True for a player on a club, False for one in the league's Player Pool. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `unrivaled_schedule` / `unrivaledSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it is played in. |
| `game_id` | character | Game id, the text id in the site's addresses. |
| `game_date` | date | Date of the game, Eastern time. |
| `start_time` | datetime | Scheduled start (UTC); missing once the game is played. |
| `event` | character | Round or special event the game belongs to; missing for a normal league night. |
| `venue` | character | Arena the game is played in. |
| `playoffs` | logical | True for a playoff game. |
| `away_team` | character | Club name of the away side. |
| `away_score` | integer | Points scored by the away side; missing before the game. |
| `home_team` | character | Club name of the home side. |
| `home_score` | integer | Points scored by the home side; missing before the game. |
| `final` | logical | True once the game is finished. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `unrivaled_standings` / `unrivaledStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it is played in. |
| `rank` | integer | Place in the standings. |
| `team` | character | Club name, such as Lunar Owls. |
| `wins` | integer | Games won this season. |
| `losses` | integer | Games lost this season. |
| `win_pct` | number | Share of games won, 0 to 1. |
| `games_back` | number | Games behind the leader. |
| `points_for` | integer | Points scored over the season. |
| `points_against` | integer | Points allowed over the season. |
| `point_differential` | integer | Points scored minus points allowed. |
| `streak` | character | Current run of results, such as W3 or L1. |
| `clinched_playoffs` | logical | True once the club has a playoff place. |
| `eliminated` | logical | True once the club can no longer reach the playoffs. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `unrivaled_team_stats` / `unrivaledTeamStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it is played in. |
| `team_id` | character | Club id, the site's own text id. |
| `team` | character | Club name, such as Lunar Owls. |
| `games` | integer | Games played this season. |
| `points` | number | Points scored a game. |
| `offensive_rebounds` | number | Offensive rebounds a game. |
| `defensive_rebounds` | number | Defensive rebounds a game. |
| `rebounds` | number | Rebounds a game. |
| `assists` | number | Assists per game played. |
| `steals` | number | Steals per game played. |
| `blocks` | number | Shots blocked a game. |
| `turnovers` | number | Turnovers a game. |
| `fouls` | number | Fouls committed a game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/unrivaled.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
