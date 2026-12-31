---
title: plk
sidebar_label: plk
sidebar_position: 109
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


# `plk` — native provider reference

- **namespace:** `sdv.plk` *(standalone — not an ESPN league)*
- **families:** PLK (Polish Basketball League)
- **wrappers:** 8 native

`plk` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.plk`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.plk.plkGames({ season: 2026, parsed: true });
```

## Native API — PLK (Polish Basketball League)

Flat (non-ESPN) wrappers for [PLK (Polish Basketball League)](https://plk.pl). Host: `https://plk.pl`. Each method is exposed under BOTH its snake_case name `plk_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.plk`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `plk_box_players` / `plkBoxPlayers` | `https://plk.pl/api/webpage/game/{game_id}` | `game_id`\* | — | `parse_plk_box_players` | — |
| `plk_box_teams` / `plkBoxTeams` | `https://plk.pl/api/webpage/game/{game_id}` | `game_id`\* | — | `parse_plk_box_teams` | — |
| `plk_game` / `plkGame` | `https://plk.pl/api/webpage/game/{game_id}` | `game_id`\* | — | `parse_plk_game` | — |
| `plk_games` / `plkGames` | `https://plk.pl/archiwum/{season}/terminarz` | `season`\* | — | `parse_plk_games` | — |
| `plk_pbp` / `plkPbp` | `https://plk.pl/api/webpage/game/{game_id}` | `game_id`\* | — | `parse_plk_pbp` | — |
| `plk_players` / `plkPlayers` | `https://plk.pl/archiwum/{season}/zawodnicy` | `season`\* | — | `parse_plk_players` | — |
| `plk_shots` / `plkShots` | `https://plk.pl/api/webpage/game/{game_id}` | `game_id`\* | — | `parse_plk_shots` | — |
| `plk_standings` / `plkStandings` | `https://plk.pl/archiwum/{season}/tabele` | `season`\* | — | `parse_plk_standings` | — |

### Returns — `plk_box_players` / `plkBoxPlayers`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, the key of every game wrapper. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; joins every plk table. |
| `team` | character | Team name of that season, sponsor included. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team, and on a few plays before 2012-13 whose team the site does not say. |
| `player_id` | integer | The site's player id, stable across seasons and clubs; joins plk_players. In plays it is null when the name fits no player of the game or more than one; before 2012-13 it can also differ from the box score's. |
| `player_name` | character | Player's first and last name; the initial and last name when the play names a player the game's roster does not list, null when it names nobody. |
| `jersey_number` | character | Shirt number as text (0 and 00 differ). |
| `is_starter` | logical | Whether the player was in the starting five; null when the site marks no starter of the team. |
| `seconds_played` | integer | Time on court in seconds; the sum over the players on a team row. |
| `points` | integer | Points scored by the player in the game. |
| `two_points_made` | integer | Two-point field goals made. |
| `two_points_attempted` | integer | Two-point field goals attempted. |
| `three_points_made` | integer | Three-point field goals made. |
| `three_points_attempted` | integer | Three-point field goals attempted. |
| `field_goals_made` | integer | Field goals made, twos and threes. |
| `field_goals_attempted` | integer | Field goals attempted, twos and threes. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `rebounds` | integer | Offensive and defensive rebounds together. |
| `assists` | integer | Assists credited. |
| `turnovers` | integer | Turnovers committed. |
| `steals` | integer | Steals credited. |
| `blocks` | integer | Opponents' shots blocked by the player in the game. |
| `blocks_received` | integer | Own shots blocked by the opponent; 0 before 2007-08, when it was not scored. |
| `personal_fouls` | integer | Personal fouls committed. |
| `fouls_drawn` | integer | Fouls drawn; 0 before 2007-08, when it was not scored. |
| `technical_fouls` | integer | Technical fouls; 0 before 2017-18, when they were not scored. |
| `unsportsmanlike_fouls` | integer | Unsportsmanlike fouls; 0 before 2017-18, when they were not scored. |
| `disqualifying_fouls` | integer | Disqualifying fouls; 0 before 2017-18, when they were not scored. |
| `plus_minus` | integer | Points scored minus points allowed while on court, as the site reports it; null before 2010-11 and in a few games of 2010-11 and 2011-12, where the site has none. |
| `evaluation` | integer | The league's evaluation index (EVAL). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `plk_box_teams` / `plkBoxTeams`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, the key of every game wrapper. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; joins every plk table. |
| `team` | character | Team name of that season, sponsor included. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team, and on a few plays before 2012-13 whose team the site does not say. |
| `seconds_played` | integer | Time on court in seconds; the sum over the players on a team row. |
| `points` | integer | Points scored by the team in the game. |
| `two_points_made` | integer | Two-point field goals made. |
| `two_points_attempted` | integer | Two-point field goals attempted. |
| `three_points_made` | integer | Three-point field goals made. |
| `three_points_attempted` | integer | Three-point field goals attempted. |
| `field_goals_made` | integer | Field goals made, twos and threes. |
| `field_goals_attempted` | integer | Field goals attempted, twos and threes. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `rebounds` | integer | Offensive and defensive rebounds together. |
| `assists` | integer | Assists credited. |
| `turnovers` | integer | Turnovers committed. |
| `steals` | integer | Steals credited. |
| `blocks` | integer | Opponents' shots blocked by the team in the game. |
| `blocks_received` | integer | Own shots blocked by the opponent; 0 before 2007-08, when it was not scored. |
| `personal_fouls` | integer | Personal fouls committed. |
| `fouls_drawn` | integer | Fouls drawn; 0 before 2007-08, when it was not scored. |
| `technical_fouls` | integer | Technical fouls; 0 before 2017-18, when they were not scored. |
| `unsportsmanlike_fouls` | integer | Unsportsmanlike fouls; 0 before 2017-18, when they were not scored. |
| `disqualifying_fouls` | integer | Disqualifying fouls; 0 before 2017-18, when they were not scored. |
| `plus_minus` | integer | Sum of the players' plus-minus: five times the final margin; null where the players have none. |
| `evaluation` | integer | The league's evaluation index (EVAL). |
| `team_offensive_rebounds` | integer | Offensive rebounds credited to the team rather than to a player; 0 in most seasons before 2010-11, when they were not scored. |
| `team_defensive_rebounds` | integer | Defensive rebounds credited to the team rather than to a player. |
| `team_turnovers` | integer | Turnovers charged to the team rather than to a player. |
| `points_from_turnovers` | integer | Points scored after opponent turnovers. |
| `points_in_the_paint` | integer | Points scored in the paint. |
| `points_in_the_paint_made` | integer | Field goals made in the paint. |
| `points_in_the_paint_attempted` | integer | Field goals attempted in the paint. |
| `second_chance_points` | integer | Points scored after offensive rebounds. |
| `fast_break_points` | integer | Points scored on fast breaks. |
| `bench_points` | integer | Points scored by players who did not start. |
| `biggest_lead` | integer | Largest lead in points. |
| `biggest_scoring_run` | integer | Longest run of unanswered points. |
| `lead_changes` | integer | Lead changes in the game. |
| `times_level` | integer | Times the score was level. |
| `seconds_leading` | integer | Seconds the team was ahead. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `plk_game` / `plkGame`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, the key of every game wrapper. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition_id` | integer | Competition: 2 = the league (PLK), 22 = Polish Cup, 29 = Supercup, 32 = All-Star Game. |
| `competition` | character | Competition name with its sponsor, in Polish. |
| `stage_id` | integer | The site's id of the phase, e.g. 1 = regular season. |
| `stage` | character | Phase in Polish: Runda Zasadnicza (regular season), Ćwierćfinały (quarterfinals), Finał (final) ... |
| `round` | character | Round within the phase in Polish, e.g. 11 kolejka (round 11) or 2 mecz (game 2 of a series). |
| `game_number` | character | The league's game number within the season, zero-padded. |
| `game_date` | date | Local (Polish) calendar date of the game. |
| `tipoff_local` | datetime | Scheduled start in Polish local time, without a time zone. |
| `tipoff_utc` | datetime | Scheduled start in UTC. |
| `is_finished` | logical | Whether the site marks the game as finished. |
| `home_team_id` | integer | The site's team id of the home team. |
| `home_team` | character | Home team name of that season. |
| `away_team_id` | integer | The site's team id of the away team. |
| `away_team` | character | Away team name of that season. |
| `home_score` | integer | Final points of the home team. |
| `away_score` | integer | Final points of the away team. |
| `period_scores` | character | Points by period as home:away, joined with a semicolon; overtimes can be missing. |
| `slug` | character | Last part of the page's URL on plk.pl. |
| `attendance` | integer | Attendance; null when the site has 0 (unknown or closed doors). |
| `venue_id` | integer | The site's arena id. |
| `venue` | character | Name of the arena where the game is played. |
| `venue_city` | character | City of the arena. |
| `home_coaches` | character | Home team's coaches, head coach first, joined with a semicolon. |
| `away_coaches` | character | Away team's coaches, head coach first, joined with a semicolon. |
| `referees` | character | Names of the referees, joined with a semicolon. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `plk_games` / `plkGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, the key of every game wrapper. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition_id` | integer | Competition: 2 = the league (PLK), 22 = Polish Cup, 29 = Supercup, 32 = All-Star Game. |
| `competition` | character | Competition name with its sponsor, in Polish. |
| `stage_id` | integer | The site's id of the phase, e.g. 1 = regular season. |
| `stage` | character | Phase in Polish: Runda Zasadnicza (regular season), Ćwierćfinały (quarterfinals), Finał (final) ... |
| `round` | character | Round within the phase in Polish, e.g. 11 kolejka (round 11) or 2 mecz (game 2 of a series). |
| `game_number` | character | The league's game number within the season, zero-padded. |
| `game_date` | date | Local (Polish) calendar date of the game. |
| `tipoff_local` | datetime | Scheduled start in Polish local time, without a time zone. |
| `tipoff_utc` | datetime | Scheduled start in UTC. |
| `is_finished` | logical | Whether the site marks the game as finished. |
| `home_team_id` | integer | The site's team id of the home team. |
| `home_team` | character | Home team name of that season. |
| `away_team_id` | integer | The site's team id of the away team. |
| `away_team` | character | Away team name of that season. |
| `home_score` | integer | Final points of the home team. |
| `away_score` | integer | Final points of the away team. |
| `period_scores` | character | Points by period as home:away, joined with a semicolon; overtimes can be missing. |
| `slug` | character | Last part of the page's URL on plk.pl. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `plk_pbp` / `plkPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, the key of every game wrapper. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `event_index` | integer | Row number in playing order, from 1; with game_id it identifies the row. |
| `event_number` | integer | The site's play number. One 2012-13 to 2016-17 play can fill several rows (see event_part). |
| `event_part` | integer | Position of the event within its play, from 1. |
| `action_number` | integer | The scoring software's action number; joins plk_shots from 2017-18. |
| `period` | integer | Period number: 1 to 4 for quarters, 5 on for overtimes. Null before 2010-11, when plays carry none. |
| `clock` | character | Time left in the period as MM:SS. Null before 2010-11. |
| `seconds_remaining` | numeric | Seconds left in the period, with hundredths from 2017-18. Null before 2010-11. |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; joins every plk table. |
| `team` | character | Team name of that season, sponsor included. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team, and on a few plays before 2012-13 whose team the site does not say. |
| `player_id` | integer | The site's player id, stable across seasons and clubs; joins plk_players. In plays it is null when the name fits no player of the game or more than one; before 2012-13 it can also differ from the box score's. |
| `player_name` | character | Player's first and last name; the initial and last name when the play names a player the game's roster does not list, null when it names nobody. |
| `event_type` | character | Event in English: shot, free_throw, offensive_rebound, defensive_rebound, team_rebound, assist, steal, block, block_received, turnover, foul, foul_drawn, substitution_in, substitution_out, timeout, jump_ball, starter, game_start, game_end, period_start, period_end, cancellation or other. |
| `event_text` | character | The site's own Polish text of the event, without the player's name. |
| `shot_value` | integer | Points the attempt is worth: 1, 2 or 3; null when the row is not an attempt. |
| `shot_made` | logical | Whether the attempt went in; null when the row is not an attempt. |
| `points` | integer | Points the event scored; 0 on a miss, null on a canceled attempt and on other events. |
| `home_score` | integer | Home score after the basket; null on rows that do not change the score. |
| `away_score` | integer | Away score after the basket; null on rows that do not change the score. |
| `is_canceled` | logical | Whether the scorers took the play back; true on the cancellation too. Before 2012-13 only. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `plk_players` / `plkPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `player_id` | integer | The site's player id, stable across seasons and clubs; joins plk_players. In plays it is null when the name fits no player of the game or more than one; before 2012-13 it can also differ from the box score's. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `player_name` | character | Player's first and last name; the initial and last name when the play names a player the game's roster does not list, null when it names nobody. |
| `birth_date` | date | Player's date of birth, as the league publishes it. |
| `height_cm` | integer | Player's height in centimeters; null when the site has none. |
| `nationality` | character | Country of the player's passport for the league, in Polish. |
| `positions` | character | Playing positions in Polish, joined with a semicolon. |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; joins every plk table. |
| `team` | character | Team name of that season, sponsor included. |
| `has_left_league` | logical | Whether the player left the league during the season. |
| `slug` | character | Last part of the page's URL on plk.pl. |
| `photo_url` | character | URL of the player's photo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `plk_shots` / `plkShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, the key of every game wrapper. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `shot_index` | integer | Row number within the game, from 1. |
| `action_number` | integer | The scoring software's action number, the join to plk_pbp; null before 2017-18. |
| `period` | integer | Period number: 1 to 4 for quarters, 5 on for overtimes. Null before 2010-11, when plays carry none. |
| `clock` | character | Time left in the period as MM:SS. Null before 2010-11. |
| `seconds_remaining` | numeric | Seconds left in the period, with hundredths from 2017-18. Null before 2010-11. |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; joins every plk table. |
| `team` | character | Team name of that season, sponsor included. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team, and on a few plays before 2012-13 whose team the site does not say. |
| `player_id` | integer | The site's player id, stable across seasons and clubs; joins plk_players. In plays it is null when the name fits no player of the game or more than one; before 2012-13 it can also differ from the box score's. |
| `player_name` | character | Player's first and last name; the initial and last name when the play names a player the game's roster does not list, null when it names nobody. |
| `event_text` | character | The play's Polish text (shot type); null when no play matches the shot. |
| `shot_value` | integer | Points the attempt is worth, 2 or 3; null when no play matches the shot. |
| `shot_made` | logical | Whether the attempt went in; null when no play matches the shot. |
| `x` | numeric | Horizontal position: 0-100 along the court from 2017-18, pixels before; null when not placed. |
| `y` | numeric | Vertical position: 0-100 across the court from 2017-18, pixels before; null when not placed. |
| `side` | character | Half of the court the shot was taken in, left or right, from x; null before 2017-18. |
| `coordinate_system` | character | court_percent (whole court, 0-100, from 2017-18) or half_court_pixels (one basket near x 750, y 150, 2012-13 to 2016-17). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `plk_standings` / `plkStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `position` | integer | Place in the league table. |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; joins every plk table. |
| `team` | character | Team name of that season, sponsor included. |
| `games` | integer | Games the team has played in this table. |
| `points` | integer | League points: 2 for a win, 1 for a loss. |
| `wins` | integer | Games the team has won in this table. |
| `losses` | integer | Games the team has lost in this table. |
| `home_wins` | integer | Home games won. |
| `home_losses` | integer | Home games lost. |
| `away_wins` | integer | Away games won. |
| `away_losses` | integer | Away games lost. |
| `points_for` | integer | Points scored over the season. |
| `points_against` | integer | Points allowed over the season. |
| `points_for_average` | numeric | Points scored per game. |
| `points_against_average` | numeric | Points allowed per game. |
| `points_for_max` | integer | Most points scored in one game. |
| `points_against_max` | integer | Most points allowed in one game. |
| `points_ratio` | numeric | Points scored divided by points allowed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/plk.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
