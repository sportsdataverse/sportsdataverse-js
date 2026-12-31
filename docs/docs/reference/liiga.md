---
title: liiga
sidebar_label: liiga
sidebar_position: 92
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


# `liiga` — native provider reference

- **namespace:** `sdv.liiga` *(standalone — not an ESPN league)*
- **families:** Liiga API
- **wrappers:** 23 native

`liiga` is a Hockey provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.liiga`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.liiga.liigaSchedule({ season: 2026, tournament: 'runkosarja', parsed: true });
```

## Native API — Liiga API

Flat (non-ESPN) wrappers for [Liiga API](https://liiga.fi). Host: `https://liiga.fi/api/v2`. Each method is exposed under BOTH its snake_case name `liiga_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.liiga`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `liiga_game` / `liigaGame` | `https://liiga.fi/api/v2/games/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_game` | — |
| `liiga_game_goals` / `liigaGameGoals` | `https://liiga.fi/api/v2/games/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_game_goals` | — |
| `liiga_game_lineups` / `liigaGameLineups` | `https://liiga.fi/api/v2/games/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_game_lineups` | — |
| `liiga_game_penalties` / `liigaGamePenalties` | `https://liiga.fi/api/v2/games/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_game_penalties` | — |
| `liiga_game_players_stats` / `liigaGamePlayersStats` | `https://liiga.fi/api/v2/games/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_game_players_stats` | — |
| `liiga_game_shootout` / `liigaGameShootout` | `https://liiga.fi/api/v2/games/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_game_shootout` | — |
| `liiga_game_stats` / `liigaGameStats` | `https://liiga.fi/api/v2/games/stats/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_game_stats` | — |
| `liiga_game_team_stats` / `liigaGameTeamStats` | `https://liiga.fi/api/v2/games/stats/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_game_team_stats` | — |
| `liiga_games` / `liigaGames` | `https://liiga.fi/api/v2/games` | — | `season`, `tournament` | `parse_liiga_games` | — |
| `liiga_gameweeks` / `liigaGameweeks` | `https://liiga.fi/api/v2/gameweeks` | — | `season`, `tournament` | `parse_liiga` | — |
| `liiga_goals` / `liigaGoals` | `https://liiga.fi/api/v2/games` | — | `season`, `tournament` | `parse_liiga_goals` | — |
| `liiga_player` / `liigaPlayer` | `https://liiga.fi/api/v2/players/info/{player_id}` | `player_id`\* | — | `parse_liiga_player` | — |
| `liiga_player_career` / `liigaPlayerCareer` | `https://liiga.fi/api/v2/players/info/{player_id}` | `player_id`\* | — | `parse_liiga_player_career` | — |
| `liiga_player_game_log` / `liigaPlayerGameLog` | `https://liiga.fi/api/v2/players/info/{player_id}/games/{season}` | `player_id`\*, `season`\* | — | `parse_liiga_player_game_log` | — |
| `liiga_player_stats` / `liigaPlayerStats` | `https://liiga.fi/api/v2/players/stats/summed/{season_from}/{season_to}/{tournament}/true` | `season_from`\*, `season_to`\*, `tournament`\* | `data_type` → `dataType` | `parse_liiga` | — |
| `liiga_players_info` / `liigaPlayersInfo` | `https://liiga.fi/api/v2/players/info` | — | `season_from` → `fromSeason`, `season_to` → `toSeason`, `tournament` | `parse_liiga_players_info` | — |
| `liiga_schedule` / `liigaSchedule` | `https://liiga.fi/api/v2/schedule` | — | `season`, `tournament` | `parse_liiga_schedule` | — |
| `liiga_shotmap` / `liigaShotmap` | `https://liiga.fi/api/v2/shotmap/{season}/{game_id}` | `season`\*, `game_id`\* | — | `parse_liiga_shotmap` | — |
| `liiga_standings` / `liigaStandings` | `https://liiga.fi/api/v2/standings/` | — | `season` | `parse_liiga_standings` | — |
| `liiga_team_stats` / `liigaTeamStats` | `https://liiga.fi/api/v2/teams/stats` | — | `data_type` → `dataType`, `season_from` → `seasonFrom`, `season_to` → `seasonTo`, `tournament` | `parse_liiga` | — |
| `liiga_teams` / `liigaTeams` | `https://liiga.fi/api/v2/teams/info` | — | — | `parse_liiga_teams` | — |
| `liiga_teams_history` / `liigaTeamsHistory` | `https://liiga.fi/api/v2/teams/info` | — | — | `parse_liiga` | — |
| `liiga_tournament` / `liigaTournament` | `https://liiga.fi/api/v2/tournament` | — | — | `parse_liiga` | — |

### Returns — `liiga_game` / `liigaGame`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `season` | integer | Season END year (2026 = 2025-26). |
| `start` | character | Scheduled start, ISO 8601 UTC. |
| `periods` | character | JSON list of the game's periods: index, home and away goals, category, start and end second. |
| `finished_type` | character | How the game ended: ENDED_DURING_REGULAR_GAME_TIME, ENDED_DURING_EXTENDED_GAME_TIME (overtime), ENDED_DURING_WINNING_SHOT_COMPETITION (shootout). |
| `started` | logical | Game has started. |
| `ended` | logical | Game has ended. |
| `game_time` | integer | Seconds from the start of the game. Regular season: 3900 (65:00) = the end of the 5-minute overtime; playoff overtime runs past it. |
| `spectators` | integer | Attendance (spectators) reported for the game. |
| `ice_rink_id` | integer | Liiga's id of the rink (ice arena). |
| `ice_rink_name` | character | Name of the rink (ice arena). |
| `ice_rink_latitude` | numeric | Rink latitude, decimal degrees. |
| `ice_rink_longitude` | numeric | Rink longitude, decimal degrees. |
| `ice_rink_street_address` | character | Street address of the rink. |
| `ice_rink_zip` | character | Postal code of the rink. |
| `ice_rink_city` | character | City where the rink is located. |
| `current_period` | integer | Last period played (3 = regulation; 4 and up = overtime periods or the shootout; 2026 values 3, 4, 5, 7). |
| `referees` | character | Game officials. |
| `stale` | logical | Live data is stale. |
| `serie` | character | Tournament code, uppercase (RUNKOSARJA, PLAYOFFS, PRACTICE, ...); in /schedule the integer tournament id instead (see serieId and Divergence notes). |
| `game_week` | integer | Game week of the season. |
| `home_team_id` | integer | Home team id (the number of the `\<num\>:\<slug\>` key). |
| `home_team_slug` | character | Home team slug (e.g. hpk). |
| `home_placeholder` | character | Home team: placeholder label for an undecided playoff team, else null. |
| `home_name` | character | Home team: display name of the team, e.g. HPK. |
| `home_goals` | integer | Home team: goals scored by the team in the game. |
| `home_time_out` | integer | Home team: second of the game (from game start) at which the team called its timeout. |
| `home_powerplay_instances` | integer | Home team: power plays the team had in the game. |
| `home_powerplay_goals` | integer | Home team: power-play goals the team scored in the game. |
| `home_short_handed_instances` | integer | Home team: times the team played short-handed in the game. |
| `home_short_handed_goals` | integer | Home team: short-handed goals the team scored in the game. |
| `home_expected_goals` | numeric | Home team: expected goals (xG) for the team in the game, from Liiga's undocumented model. |
| `home_ranking` | integer | Home team: table position. |
| `home_game_start_date_time` | character | Home team: scheduled start, ISO 8601 UTC. |
| `home_logos_dark_bg` | character | Home team: logo image URL for dark backgrounds. |
| `home_logos_light_bg` | character | Home team: logo image URL for light backgrounds. |
| `home_logos_dark_bg_original` | character | Home team: original-file logo URL for dark backgrounds; null in every capture. |
| `home_logos_light_bg_original` | character | Home team: original-file logo URL for light backgrounds; null in every capture. |
| `away_team_id` | integer | Away team id (the number of the `\<num\>:\<slug\>` key). |
| `away_team_slug` | character | Away team slug (e.g. tps). |
| `away_placeholder` | character | Away team: placeholder label for an undecided playoff team, else null. |
| `away_name` | character | Away team: display name of the team, e.g. HPK. |
| `away_goals` | integer | Away team: goals scored by the team in the game. |
| `away_time_out` | integer | Away team: second of the game (from game start) at which the team called its timeout. |
| `away_powerplay_instances` | integer | Away team: power plays the team had in the game. |
| `away_powerplay_goals` | integer | Away team: power-play goals the team scored in the game. |
| `away_short_handed_instances` | integer | Away team: times the team played short-handed in the game. |
| `away_short_handed_goals` | integer | Away team: short-handed goals the team scored in the game. |
| `away_expected_goals` | numeric | Away team: expected goals (xG) for the team in the game, from Liiga's undocumented model. |
| `away_ranking` | integer | Away team: table position. |
| `away_game_start_date_time` | character | Away team: scheduled start, ISO 8601 UTC. |
| `away_logos_dark_bg` | character | Away team: logo image URL for dark backgrounds. |
| `away_logos_light_bg` | character | Away team: logo image URL for light backgrounds. |
| `away_logos_dark_bg_original` | character | Away team: original-file logo URL for dark backgrounds; null in every capture. |
| `away_logos_light_bg_original` | character | Away team: original-file logo URL for light backgrounds; null in every capture. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_game_goals` / `liigaGameGoals`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `side` | character | Which team of the game the row belongs to: home or away. |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `log_time` | character | Wall-clock time the event was logged, ISO 8601 UTC. |
| `winning_goal` | logical | Game-winning goal. |
| `game_time` | integer | Seconds from the start of the game. Regular season: 3900 (65:00) = the end of the 5-minute overtime; playoff overtime runs past it. |
| `period` | integer | Period number: 1-3 are regulation, 4 and up overtime (or the shootout). |
| `event_id` | integer | Event id within the game. |
| `home_team_score` | integer | Home score after the event. |
| `away_team_score` | integer | Away score after the event. |
| `goals_so_far_in_season` | integer | Scorer's season goal count after this goal. |
| `video_clip_url` | character | URL of the goal's video clip; null in every capture. |
| `video_clip_playlist_url` | character | URL of the goal's video clip playlist; null in every capture. |
| `video_thumbnail_url` | character | URL of the goal video's thumbnail image; null in every capture. |
| `scorer_player_id` | integer | Scorer's player id. |
| `scorer_first_name` | character | Scorer's first name. |
| `scorer_last_name` | character | Scorer's last name. |
| `assist1_player_id` | integer | First assist's player id. |
| `assist1_first_name` | character | First assist's first name. |
| `assist1_last_name` | character | First assist's last name. |
| `assist1_season_assists` | integer | First assister's season assist count after this goal. |
| `assist2_player_id` | integer | Second assist's player id. |
| `assist2_first_name` | character | Second assist's first name. |
| `assist2_last_name` | character | Second assist's last name. |
| `assist2_season_assists` | integer | Second assister's season assist count after this goal. |
| `goal_types` | character | Goal type codes, comma-separated Finnish abbreviations: YV power play, AV short-handed, TM empty net, RL penalty shot (others undocumented). |
| `plus_jerseys` | character | Jersey NUMBERS of this team's skaters on ice for the goal, space-separated. |
| `minus_jerseys` | character | Jersey NUMBERS of the other team's skaters on ice for the goal, space-separated. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_game_lineups` / `liigaGameLineups`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `side` | character | Which team of the game the row belongs to: home or away. |
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `team_name` | character | Team's display name, e.g. HPK or Tappara. |
| `line` | integer | Line number 1-4; null for goalkeepers and extras. |
| `country_of_birth` | character | Country of birth, 3-letter code. |
| `place_of_birth` | character | Player's place of birth (town or city). |
| `date_of_birth` | character | Date of birth, YYYY-MM-DD. |
| `nationality` | character | Nationality, 3-letter code. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `role` | character | Position: CENTER, LEFT_WING, RIGHT_WING, LEFT_DEFENSEMAN, RIGHT_DEFENSEMAN, SEVENTH_DEFENSEMAN, GOALIE. |
| `role_code` | character | Position code, Finnish: KH = center, VL/OL = left/right wing, VP/OP = left/right defense, 7. P = seventh defenseman, MV = goalkeeper. |
| `handedness` | character | Shoots LEFT or RIGHT. |
| `height` | integer | Player's height in centimeters. |
| `weight` | integer | Player's weight in kilograms. |
| `captain` | logical | True when the player is the team captain (C). |
| `rookie` | logical | True when Liiga flags the player as a rookie. |
| `alternate_captain` | logical | True when the player is an alternate captain (A). |
| `jersey` | integer | Jersey (sweater) number the player wore. |
| `picture_url` | character | URL of the player's photo. |
| `injured` | logical | True when the player is listed as injured. |
| `suspended` | logical | True when the player is listed as suspended. |
| `removed` | logical | Removed from the roster. |
| `awards` | character | Player awards of the game (stars). |
| `sponsors` | character | Player's sponsors; null in every capture (unverified). |
| `extra_description` | character | Extra profile text for the player; null in every capture (meaning unverified). |
| `extra_strengths` | character | Extra profile field for the player's strengths; null in every capture (unverified). |
| `extra_rookie_picture` | logical | Flag for an extra rookie picture on the player's profile (meaning unverified). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_game_penalties` / `liigaGamePenalties`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `side` | character | Which team of the game the row belongs to: home or away. |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `sufferer_player_id` | integer | Player who served the penalty. |
| `event_id` | integer | Event id within the game. |
| `log_time` | character | Wall-clock time the event was logged, ISO 8601 UTC. |
| `game_time` | integer | Seconds from the start of the game. Regular season: 3900 (65:00) = the end of the 5-minute overtime; playoff overtime runs past it. |
| `period` | integer | Period number: 1-3 are regulation, 4 and up overtime (or the shootout). |
| `penalty_begintime` | integer | Penalty start, seconds from game start. |
| `penalty_endtime` | integer | Penalty end, seconds from game start. |
| `penalty_fault_name` | character | Infraction, in Finnish. |
| `penalty_fault_type` | character | Infraction code. |
| `penalty_info` | character | Extra penalty code ('' or a letter such as K; meaning unverified). |
| `penalty_minutes` | integer | Length of the penalty in minutes (2, 5, 10, 20, ...). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_game_players_stats` / `liigaGamePlayersStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `side` | character | Which team of the game the row belongs to: home or away. |
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `team_name` | character | Team's display name, e.g. HPK or Tappara. |
| `line` | integer | Line number 1-4; null for goalkeepers and extras. |
| `country_of_birth` | character | Country of birth, 3-letter code. |
| `place_of_birth` | character | Player's place of birth (town or city). |
| `date_of_birth` | character | Date of birth, YYYY-MM-DD. |
| `nationality` | character | Nationality, 3-letter code. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `role` | character | Position: CENTER, LEFT_WING, RIGHT_WING, LEFT_DEFENSEMAN, RIGHT_DEFENSEMAN, SEVENTH_DEFENSEMAN, GOALIE. |
| `role_code` | character | Position code, Finnish: KH = center, VL/OL = left/right wing, VP/OP = left/right defense, 7. P = seventh defenseman, MV = goalkeeper. |
| `handedness` | character | Shoots LEFT or RIGHT. |
| `height` | integer | Player's height in centimeters. |
| `weight` | integer | Player's weight in kilograms. |
| `captain` | logical | True when the player is the team captain (C). |
| `rookie` | logical | True when Liiga flags the player as a rookie. |
| `alternate_captain` | logical | True when the player is an alternate captain (A). |
| `jersey` | integer | Jersey (sweater) number the player wore. |
| `picture_url` | character | URL of the player's photo. |
| `injured` | logical | True when the player is listed as injured. |
| `suspended` | logical | True when the player is listed as suspended. |
| `removed` | logical | Removed from the roster. |
| `awards` | character | Player awards of the game (stars). |
| `sponsors` | character | Player's sponsors; null in every capture (unverified). |
| `extra_description` | character | Extra profile text for the player; null in every capture (meaning unverified). |
| `extra_strengths` | character | Extra profile field for the player's strengths; null in every capture (unverified). |
| `extra_rookie_picture` | logical | Flag for an extra rookie picture on the player's profile (meaning unverified). |
| `all_time_stats_games` | integer | Games (player, all-time). |
| `all_time_stats_goals` | integer | Goals (player, all-time). |
| `all_time_stats_assists` | integer | Assists (player, all-time). |
| `all_time_stats_points` | integer | Points (player, all-time). |
| `all_time_stats_plus` | integer | On ice for goals for, the + of plus/minus (all-time). |
| `all_time_stats_minus` | integer | On ice for goals against, the - of plus/minus (all-time). |
| `all_time_stats_plus_minus` | integer | Plus/minus, on-ice goals for minus against (all-time). |
| `all_time_stats_shots` | integer | Shots (player, all-time). |
| `all_time_stats_shot_percentage` | numeric | Shot percentage (player, all-time). Percent, 0-100. |
| `all_time_stats_penalty_minutes` | integer | Penalty minutes (player, all-time). |
| `season_stats_games` | integer | Games (player, this season). |
| `season_stats_goals` | integer | Goals (player, this season). |
| `season_stats_assists` | integer | Assists (player, this season). |
| `season_stats_points` | integer | Points (player, this season). |
| `season_stats_plus` | integer | On ice for goals for, the + of plus/minus (this season). |
| `season_stats_minus` | integer | On ice for goals against, the - of plus/minus (this season). |
| `season_stats_plus_minus` | integer | Plus/minus, on-ice goals for minus against (this season). |
| `season_stats_shots` | integer | Shots (player, this season). |
| `season_stats_shot_percentage` | numeric | Shot percentage (player, this season). Percent, 0-100. |
| `season_stats_penalty_minutes` | integer | Penalty minutes (player, this season). |
| `season_stats_in_team_games` | integer | Games (player, this season for this team). |
| `season_stats_in_team_goals` | integer | Goals (player, this season for this team). |
| `season_stats_in_team_assists` | integer | Assists (player, this season for this team). |
| `season_stats_in_team_points` | integer | Points (player, this season for this team). |
| `season_stats_in_team_plus` | integer | On ice for goals for, the + of plus/minus (this season with this team). |
| `season_stats_in_team_minus` | integer | On ice for goals against, the - of plus/minus (this season with this team). |
| `season_stats_in_team_plus_minus` | integer | Plus/minus, on-ice goals for minus against (this season with this team). |
| `season_stats_in_team_shots` | integer | Shots (player, this season for this team). |
| `season_stats_in_team_shot_percentage` | numeric | Shot percentage (player, this season for this team). Percent, 0-100. |
| `season_stats_in_team_penalty_minutes` | integer | Penalty minutes (player, this season for this team). |
| `vs_team_stats_games` | integer | Games played by the player against this game's opponent (span unverified). |
| `vs_team_stats_goals` | integer | Goals by the player against this game's opponent (span unverified). |
| `vs_team_stats_assists` | integer | Assists by the player against this game's opponent (span unverified). |
| `vs_team_stats_points` | integer | Points by the player against this game's opponent (span unverified). |
| `vs_team_stats_plus` | integer | On ice for goals for, the + of plus/minus (against this game's opponent; span unverified). |
| `vs_team_stats_minus` | integer | On ice for goals against, the - of plus/minus (against this game's opponent; span unverified). |
| `vs_team_stats_plus_minus` | integer | Plus/minus, on-ice goals for minus against (against this game's opponent; span unverified). |
| `vs_team_stats_shots` | integer | Shots by the player against this game's opponent (span unverified). |
| `vs_team_stats_shot_percentage` | numeric | Shot percentage against this game's opponent, 0-100 (span unverified). |
| `vs_team_stats_penalty_minutes` | integer | Penalty minutes by the player against this game's opponent (span unverified). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_game_shootout` / `liigaGameShootout`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `shooting_player_id` | integer | Shooter's player id. |
| `blocking_player_id` | integer | Goalkeeper's player id. |
| `shot_number` | integer | Attempt number in the shootout. |
| `shooting_team_id` | integer | Team id of the shooter's team (the number of the `\<num\>:\<slug\>` key). |
| `shooting_team_slug` | character | Slug of the shooter's team (e.g. hpk). |
| `blocking_team_id` | integer | Goalkeeper's team id. |
| `blocking_team_slug` | character | Goalkeeper's team slug. |
| `goal_scored` | logical | The attempt scored. |
| `winning_goal` | logical | Game-winning goal. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_game_stats` / `liigaGameStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `side` | character | Which team of the game the row belongs to: home or away. |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `period` | integer | Period number: 1-3 are regulation, 4 and up overtime (or the shootout). |
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `jersey` | integer | Jersey (sweater) number the player wore. |
| `is_goalie` | logical | Row is a goalkeeper's (goalie columns filled). |
| `points` | integer | Points (player, this period). |
| `assists` | integer | Assists (player, this period). |
| `goals` | integer | Goals (player, this period). |
| `plusminus` | integer | plus minus minus, this period. |
| `plus` | integer | On ice for goals for (the + of plus/minus). |
| `minus` | integer | On ice for goals against (the - of plus/minus). |
| `shots` | integer | Shots (player, this period). |
| `penaltyminutes` | integer | Penaltyminutes (player, this period). |
| `timeofice` | integer | Timeofice (player, this period). Seconds. |
| `powerplay_goals` | integer | Powerplay goals (player, this period). |
| `short_handed_goals` | integer | Short handed goals (player, this period). |
| `winning_goal` | logical | Game-winning goal. |
| `blocked_shots` | integer | Blocked shots (player, this period). |
| `faceoffs_total` | integer | Faceoffs the player took in the period; null for every player in the 2026 captures. |
| `faceoffs_won` | integer | Faceoffs the player won in the period; null for every player in the 2026 captures. |
| `corsi_for` | integer | Corsi (shot attempts) for (player, this period). |
| `corsi_against` | integer | Corsi (shot attempts) against (player, this period). |
| `faceoffs_center_total` | integer | Faceoffs the player took at center ice in the period; null for every player in the 2026 captures. |
| `faceoffs_center_won` | integer | Faceoffs the player won at center ice in the period; null for every player in the 2026 captures. |
| `faceoffs_defence_total` | integer | Faceoffs the player took in the defensive zone in the period; null for every player in the 2026 captures. |
| `faceoffs_defence_won` | integer | Faceoffs the player won in the defensive zone in the period; null for every player in the 2026 captures. |
| `faceoffs_offence_total` | integer | Faceoffs the player took in the offensive zone in the period; null for every player in the 2026 captures. |
| `faceoffs_offence_won` | integer | Faceoffs the player won in the offensive zone in the period; null for every player in the 2026 captures. |
| `fs_zone_starts_oz` | integer | Full-strength (fs, unverified) zone starts offensive zone (player, this period). |
| `fs_zone_starts_dz` | integer | Full-strength (fs, unverified) zone starts defensive zone (player, this period). |
| `powerplay2_goals` | integer | Powerplay 2 goals (player, this period). |
| `penaltykill2_goals` | integer | Penaltykill 2 goals (player, this period). |
| `powerplay_assists` | integer | Powerplay assists (player, this period). |
| `penaltykill_assists` | integer | Penaltykill assists (player, this period). |
| `goals_to_empty_goal` | integer | Goals to empty goal (player, this period). |
| `fs_team_shots` | integer | Full-strength (fs, unverified) team shots (player, this period). |
| `fs_team_goals` | integer | Full-strength (fs, unverified) team goals (player, this period). |
| `fs_team_shots_against` | integer | Full-strength (fs, unverified) team shots against (player, this period). |
| `fs_team_goals_against` | integer | Full-strength (fs, unverified) team goals against (player, this period). |
| `distance` | numeric | Distance (player, this period). Distance; unit not stated (unverified). |
| `total_passes` | integer | Total passes (player, this period). |
| `successful_passes` | integer | Successful passes (player, this period). |
| `player_passes_under_pressure` | integer | Player passes under pressure (player, this period). |
| `player_successful_passes_under_pressure` | integer | Player successful passes under pressure (player, this period). |
| `player_passes_under_high_pressure` | integer | Player passes under high pressure (player, this period). |
| `player_successful_passes_under_high_pressure` | integer | Player successful passes under high pressure (player, this period). |
| `expected_goals_player` | numeric | Expected goals (xG) of the player's own shots in the period, provider-computed (unverified scope). |
| `expected_goals_team` | numeric | Team expected goals (xG) while the player was on ice in the period, provider-computed (unverified scope). |
| `expected_goals_against` | numeric | Expected goals against (xG) faced in the period, provider-computed. |
| `expected_goals_against_shot_on_goal` | numeric | Expected goals against (xG) of the shots on goal only, provider-computed. |
| `saves` | integer | Saves (goalkeeper, this period). |
| `goals_allowed` | integer | Goals allowed (goalkeeper, this period). |
| `saves_percentage` | numeric | Save percentage, 0-100, sent as a STRING (e.g. "92.86"; "" when no shots), this period. |
| `shots_on_goal` | integer | Shots on goal (goalkeeper, this period). |
| `top_speed` | numeric | Player's top skating speed in the game (unit not stated; values near 9 fit m/s). |
| `hardest_shot` | numeric | Player's hardest shot in the game (unit not stated; values near 23 fit m/s). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_game_team_stats` / `liigaGameTeamStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `side` | character | Which team of the game the row belongs to: home or away. |
| `period` | integer | Period number: 1-3 are regulation, 4 and up overtime (or the shootout). |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `goals` | integer | Goals (team, this period). |
| `shots` | integer | Shots (team, this period). |
| `power_play_instances` | character | JSON list of Liiga's codes for the team's power plays in the period, one per power play (code meaning undocumented). |
| `power_play_goals` | integer | Power play goals (team, this period). |
| `short_handed_instances` | character | JSON list of Liiga's codes for the team's short-handed spells in the period, one per spell (code meaning undocumented). |
| `short_handed_goals_against` | integer | Short handed goals against (team, this period). |
| `penalty_minutes` | integer | Penalty minutes (team, this period). |
| `face_off_wins` | integer | Face off wins (team, this period). |
| `two_minute_penalties` | integer | Two minute penalties (team, this period). |
| `five_minute_penalties` | integer | Five minute penalties (team, this period). |
| `ten_minute_penalties` | integer | Ten minute penalties (team, this period). |
| `twenty_minute_penalties` | integer | Twenty minute penalties (team, this period). |
| `total_distance_travelled` | numeric | Distance skated by the team in the period (unit not stated). |
| `puck_control_duration` | numeric | Seconds this team controlled the puck in the period. |
| `opponent_puck_control_duration` | numeric | Seconds the other team controlled the puck in the period. |
| `contested_control_duration` | numeric | Seconds the puck was contested in the period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_games` / `liigaGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `season` | integer | Season END year (2026 = 2025-26). |
| `start` | character | Scheduled start, ISO 8601 UTC. |
| `end` | character | Time the game ended, ISO 8601 UTC (absent from the refs captures; seen in the full 2026 playoff body). |
| `periods` | character | JSON list of the game's periods: index, home and away goals, category, start and end second. |
| `finished_type` | character | How the game ended: ENDED_DURING_REGULAR_GAME_TIME, ENDED_DURING_EXTENDED_GAME_TIME (overtime), ENDED_DURING_WINNING_SHOT_COMPETITION (shootout). |
| `started` | logical | Game has started. |
| `ended` | logical | Game has ended. |
| `game_time` | integer | Seconds from the start of the game. Regular season: 3900 (65:00) = the end of the 5-minute overtime; playoff overtime runs past it. |
| `spectators` | integer | Attendance (spectators) reported for the game. |
| `play_off_pair` | integer | Playoff pairing number, else null. |
| `play_off_phase` | integer | Playoff round, else null. |
| `play_off_req_wins` | integer | Wins needed to take the playoff series, else null. |
| `buy_tickets_url` | character | Ticket link for the game, else null. |
| `ice_rink_id` | integer | Liiga's id of the rink (ice arena). |
| `ice_rink_name` | character | Name of the rink (ice arena). |
| `ice_rink_latitude` | numeric | Rink latitude, decimal degrees. |
| `ice_rink_longitude` | numeric | Rink longitude, decimal degrees. |
| `ice_rink_street_address` | character | Street address of the rink. |
| `ice_rink_zip` | character | Postal code of the rink. |
| `ice_rink_city` | character | City where the rink is located. |
| `current_period` | integer | Last period played (3 = regulation; 4 and up = overtime periods or the shootout; 2026 values 3, 4, 5, 7). |
| `stale` | logical | Live data is stale. |
| `serie` | character | Tournament code, uppercase (RUNKOSARJA, PLAYOFFS, PRACTICE, ...); in /schedule the integer tournament id instead (see serieId and Divergence notes). |
| `game_week` | integer | Game week of the season. |
| `home_team_id` | integer | Home team id (the number of the `\<num\>:\<slug\>` key). |
| `home_team_slug` | character | Home team slug (e.g. hpk). |
| `home_placeholder` | character | Home team: placeholder label for an undecided playoff team, else null. |
| `home_name` | character | Home team: display name of the team, e.g. HPK. |
| `home_goals` | integer | Home team: goals scored by the team in the game. |
| `home_time_out` | integer | Home team: second of the game (from game start) at which the team called its timeout. |
| `home_powerplay_instances` | integer | Home team: power plays the team had in the game. |
| `home_powerplay_goals` | integer | Home team: power-play goals the team scored in the game. |
| `home_short_handed_instances` | integer | Home team: times the team played short-handed in the game. |
| `home_short_handed_goals` | integer | Home team: short-handed goals the team scored in the game. |
| `home_expected_goals` | numeric | Home team: expected goals (xG) for the team in the game, from Liiga's undocumented model. |
| `home_ranking` | integer | Home team: table position. |
| `home_game_start_date_time` | character | Home team: scheduled start, ISO 8601 UTC. |
| `home_logos_dark_bg` | character | Home team: logo image URL for dark backgrounds. |
| `home_logos_light_bg` | character | Home team: logo image URL for light backgrounds. |
| `home_logos_dark_bg_original` | character | Home team: original-file logo URL for dark backgrounds; null in every capture. |
| `home_logos_light_bg_original` | character | Home team: original-file logo URL for light backgrounds; null in every capture. |
| `away_team_id` | integer | Away team id (the number of the `\<num\>:\<slug\>` key). |
| `away_team_slug` | character | Away team slug (e.g. tps). |
| `away_placeholder` | character | Away team: placeholder label for an undecided playoff team, else null. |
| `away_name` | character | Away team: display name of the team, e.g. HPK. |
| `away_goals` | integer | Away team: goals scored by the team in the game. |
| `away_time_out` | integer | Away team: second of the game (from game start) at which the team called its timeout. |
| `away_powerplay_instances` | integer | Away team: power plays the team had in the game. |
| `away_powerplay_goals` | integer | Away team: power-play goals the team scored in the game. |
| `away_short_handed_instances` | integer | Away team: times the team played short-handed in the game. |
| `away_short_handed_goals` | integer | Away team: short-handed goals the team scored in the game. |
| `away_expected_goals` | numeric | Away team: expected goals (xG) for the team in the game, from Liiga's undocumented model. |
| `away_ranking` | integer | Away team: table position. |
| `away_game_start_date_time` | character | Away team: scheduled start, ISO 8601 UTC. |
| `away_logos_dark_bg` | character | Away team: logo image URL for dark backgrounds. |
| `away_logos_light_bg` | character | Away team: logo image URL for light backgrounds. |
| `away_logos_dark_bg_original` | character | Away team: original-file logo URL for dark backgrounds; null in every capture. |
| `away_logos_light_bg_original` | character | Away team: original-file logo URL for light backgrounds; null in every capture. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_gameweeks` / `liigaGameweeks`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `serie` | character | Tournament code, uppercase (RUNKOSARJA, PLAYOFFS, PRACTICE, ...); in /schedule the integer tournament id instead (see serieId and Divergence notes). |
| `nb_weeks` | integer | Number of game weeks. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_goals` / `liigaGoals`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `side` | character | Which team of the game the row belongs to: home or away. |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `log_time` | character | Wall-clock time the event was logged, ISO 8601 UTC. |
| `winning_goal` | logical | Game-winning goal. |
| `game_time` | integer | Seconds from the start of the game. Regular season: 3900 (65:00) = the end of the 5-minute overtime; playoff overtime runs past it. |
| `period` | integer | Period number: 1-3 are regulation, 4 and up overtime (or the shootout). |
| `event_id` | integer | Event id within the game. |
| `home_team_score` | integer | Home score after the event. |
| `away_team_score` | integer | Away score after the event. |
| `goals_so_far_in_season` | integer | Scorer's season goal count after this goal. |
| `video_clip_url` | character | URL of the goal's video clip; null in every capture. |
| `video_clip_playlist_url` | character | URL of the goal's video clip playlist; null in every capture. |
| `video_thumbnail_url` | character | URL of the goal video's thumbnail image; null in every capture. |
| `scorer_player_id` | integer | Scorer's player id. |
| `scorer_first_name` | character | Scorer's first name. |
| `scorer_last_name` | character | Scorer's last name. |
| `assist1_player_id` | integer | First assist's player id. |
| `assist1_first_name` | character | First assist's first name. |
| `assist1_last_name` | character | First assist's last name. |
| `assist1_season_assists` | integer | First assister's season assist count after this goal. |
| `assist2_player_id` | integer | Second assist's player id. |
| `assist2_first_name` | character | Second assist's first name. |
| `assist2_last_name` | character | Second assist's last name. |
| `assist2_season_assists` | integer | Second assister's season assist count after this goal. |
| `goal_types` | character | Goal type codes, comma-separated Finnish abbreviations: YV power play, AV short-handed, TM empty net, RL penalty shot (others undocumented). |
| `plus_jerseys` | character | Jersey NUMBERS of this team's skaters on ice for the goal, space-separated. |
| `minus_jerseys` | character | Jersey NUMBERS of the other team's skaters on ice for the goal, space-separated. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_player` / `liigaPlayer`

| col_name | type | description |
|---|---|---|
| `active_seasons` | character | Seasons (END year) the player appears in. |
| `team_seasons` | character | Map team id -\> seasons (END year) with that team. |
| `team_list` | character | Map team name -\> team as `\<num\>:\<slug\>`. |
| `birth_locality_country_code` | character | Player's birth country, 3-letter code (e.g. FIN). |
| `birth_locality_country_name` | character | Player's birth country name, in Finnish (e.g. Suomi). |
| `birth_locality_name` | character | Player's birth place (town or city). |
| `date_of_birth` | character | Date of birth, YYYY-MM-DD. |
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `handedness` | character | Shoots LEFT or RIGHT. |
| `height` | integer | Player's height in centimeters. |
| `is_suspended` | logical | True when the player is listed as suspended. |
| `is_removed` | logical | Removed from the roster. |
| `nationality_code` | character | Player's nationality, 3-letter country code (e.g. FIN). |
| `nationality_name` | character | Player's nationality as a country name, in Finnish (e.g. Suomi). |
| `weight` | integer | Player's weight in kilograms. |
| `teams` | character | Map keyed by an id -\> one of the player's team seasons (season, jersey, teamId, slug). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_player_career` / `liigaPlayerCareer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `season` | integer | Season END year (2026 = 2025-26). |
| `games` | integer | Games (player, that season and tournament). |
| `played_games` | integer | Played games (player, that season and tournament). |
| `goals` | integer | Goals (player, that season and tournament). |
| `assists` | integer | Assists (player, that season and tournament). |
| `points` | integer | Points (player, that season and tournament). |
| `penalty_minutes` | integer | Penalty minutes (player, that season and tournament). |
| `plus` | integer | On ice for goals for (the + of plus/minus). |
| `minus` | integer | On ice for goals against (the - of plus/minus). |
| `plus_minus` | integer | Plus/minus: on-ice goals for minus on-ice goals against. |
| `power_play_goals` | integer | Power play goals (player, that season and tournament). |
| `short_handed_goals` | integer | Short handed goals (player, that season and tournament). |
| `winning_goals` | integer | Winning goals (player, that season and tournament). |
| `shots` | integer | Shots (player, that season and tournament). |
| `shots_into_goal` | integer | Shots into goal (player, that season and tournament). |
| `shot_percentage` | numeric | Shot percentage (player, that season and tournament). Percent, 0-100, sent as a STRING. |
| `shot_into_goal_percentage` | numeric | Shot into goal percentage (player, that season and tournament). Percent, 0-100, sent as a STRING. |
| `tournament` | character | Tournament of the career row, uppercase: RUNKOSARJA (regular season), PLAYOFFS, PRACTICE (preseason), ... |
| `league_name` | character | Name of the league of that career row, e.g. Liiga. |
| `team_name` | character | Team's display name, e.g. HPK or Tappara. |
| `end_time` | character | ISO 8601 UTC timestamp, not game seconds: the end of that season-tournament for finished seasons (2026-03-17T23:59:59Z for the 2025-26 regular season) and the request time for the season in progress. Looks like the end of the stats window; meaning unverified. |
| `team_short_name` | character | Team abbreviation. |
| `time_on_ice` | integer | Time on ice (player, that season and tournament). Seconds. |
| `save_percentage` | numeric | Save percentage (player, that season and tournament). Percent, 0-100, sent as a STRING. |
| `goals_against_average` | numeric | Goals against per game (goalkeeper), that season and tournament; sent as a string. |
| `win_percentage` | numeric | (wins + 0.5 x ties) / games x 10,000, NOT 0-100 (sent as "4,583.33", comma = thousands separator): divide by 10,000 for the standings 0-1 scale. Practice rows can show 0.00 despite wins; unreliable there. |
| `shut_out` | character | Shutouts (goalkeeper), that season and tournament; sent as a string (e.g. "0"). |
| `faceoffs_won` | integer | Faceoffs won (player, that season and tournament). |
| `faceoffs_percentage` | numeric | Faceoffs percentage (player, that season and tournament). Percent, 0-100, sent as a STRING. |
| `wins` | integer | Wins (player, that season and tournament). |
| `losses` | integer | Losses (player, that season and tournament). |
| `ties` | integer | Ties (player, that season and tournament). |
| `gk_wins` | integer | Goalkeeper wins (player, that season and tournament). |
| `gk_losses` | integer | Goalkeeper losses (player, that season and tournament). |
| `gk_ties` | integer | Goalkeeper ties (player, that season and tournament). |
| `saves` | integer | Saves (player, that season and tournament). |
| `goals_against` | integer | Goals against (player, that season and tournament). |
| `faceoff_total` | integer | Faceoff total (player, that season and tournament). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_player_game_log` / `liigaPlayerGameLog`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `season` | integer | Season END year (2026 = 2025-26). |
| `tournament` | character | Tournament of the game (the body's list key): regular, playoffs, practice, qualifications, playout, chl or pitsiturnaus. |
| `game_str` | character | Matchup label, e.g. `HPK - LUK`. |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `date` | character | Game start, ISO 8601 UTC. |
| `assists` | integer | Assists (player, this game). |
| `blocked_or_saved_shots` | integer | Blocked or saved shots (player, this game). |
| `faceoffs_total` | integer | Faceoffs total (player, this game). |
| `faceoffs_won` | integer | Faceoffs won (player, this game). |
| `faceoffs_percentage` | numeric | Faceoffs percentage (player, this game). Percent, 0-100, sent as a STRING. |
| `goals` | integer | Goals (player, this game). |
| `minus` | integer | On ice for goals against (the - of plus/minus). |
| `total_points` | integer | Total points (player, this game). |
| `home_team_name` | character | Display name of the home team of the game, e.g. HPK. |
| `away_team_name` | character | Display name of the away team of the game, e.g. Lukko. |
| `penalty_minutes` | integer | Penalty minutes (player, this game). |
| `penaltykill_assists` | integer | Penaltykill assists (player, this game). |
| `penaltykill_goals` | integer | Penaltykill goals (player, this game). |
| `penaltykill_points` | integer | Penaltykill points (player, this game). |
| `plus` | integer | On ice for goals for (the + of plus/minus). |
| `plus_minus` | integer | Plus/minus: on-ice goals for minus on-ice goals against. |
| `powerplay_assists` | integer | Powerplay assists (player, this game). |
| `powerplay_goals` | integer | Powerplay goals (player, this game). |
| `powerplay_seconds` | integer | Powerplay seconds (player, this game). Seconds. |
| `time_on_ice` | integer | Time on ice (player, this game). Seconds. |
| `saves` | integer | Saves (player, this game). |
| `save_percentage` | numeric | Save percentage (player, this game). Percent, 0-100, sent as a STRING. |
| `block_or_saved_shots_percentage` | numeric | Block or saved shots percentage (player, this game). Percent, 0-100, sent as a STRING. |
| `shots` | integer | Shots (player, this game). |
| `shots_into_goal` | integer | Shots into goal (player, this game). |
| `shut_out` | integer | 1 for a goalkeeper's shutout in this game, else 0. |
| `shots_saved` | integer | Shots saved (player, this game). |
| `shots_saved_by_skater` | integer | Shots saved by skater (player, this game). |
| `shot_percentage` | numeric | Shot percentage (player, this game). Percent, 0-100, sent as a STRING. |
| `shot_into_goal_percentage` | numeric | Shot into goal percentage (player, this game). Percent, 0-100, sent as a STRING. |
| `goals_against` | integer | Goals against (player, this game). |
| `goalkeeper` | logical | True when the player is a goalkeeper. |
| `winning_goals` | integer | Winning goals (player, this game). |
| `won` | integer | 1 when the player's team won the game, else 0. |
| `tied` | integer | 1 when Liiga counts the game as a tie for the player's team, else 0 (overtime handling unverified). |
| `lost` | integer | 1 when the player's team lost the game, else 0. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_player_stats` / `liigaPlayerStats`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_name` | character | Team's display name, e.g. HPK or Tappara. |
| `team_short_name` | character | Team abbreviation. |
| `role` | character | Position: CENTER, LEFT_WING, RIGHT_WING, LEFT_DEFENSEMAN, RIGHT_DEFENSEMAN, SEVENTH_DEFENSEMAN, GOALIE. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `nationality` | character | Nationality, 3-letter code. |
| `tournament` | character | Tournament of the summed row as Liiga labels it, e.g. regular. |
| `picture_url` | character | URL of the player's photo. |
| `previous_teams_for_tournament` | character | Earlier teams of a player traded during the tournament. |
| `injured` | logical | True when the player is listed as injured. |
| `jersey` | integer | Jersey (sweater) number the player wore. |
| `last_season` | integer | Last season (END year) of the range in which the player appears. |
| `goalkeeper` | logical | True when the player is a goalkeeper. |
| `games` | integer | Games (player, summed over the season range). |
| `played_games` | integer | Played games (player, summed over the season range). |
| `rookie` | logical | True when Liiga flags the player as a rookie. |
| `suspended` | logical | True when the player is listed as suspended. |
| `removed` | logical | Removed from the roster. |
| `time_on_ice` | integer | Time on ice (player, summed over the season range). Seconds. |
| `current` | logical | Player is on the team now. |
| `is_u20` | logical | True when Liiga flags the player as under 20 (U20). |
| `golden_helmets` | integer | Golden helmets (Liiga's team points-leader helmet; reading unverified), summed over the season range. |
| `alumni_points` | integer | Alumni points (meaning undocumented by Liiga), summed over the season range. |
| `goals` | integer | Goals (player, summed over the season range). |
| `assists` | integer | Assists (player, summed over the season range). |
| `points` | integer | Points (player, summed over the season range). |
| `plus` | integer | On ice for goals for (the + of plus/minus). |
| `minus` | integer | On ice for goals against (the - of plus/minus). |
| `plus_minus` | integer | Plus/minus: on-ice goals for minus on-ice goals against. |
| `penalty_minutes` | integer | Penalty minutes (player, summed over the season range). |
| `powerplay_goals` | integer | Powerplay goals (player, summed over the season range). |
| `penaltykill_goals` | integer | Penaltykill goals (player, summed over the season range). |
| `winning_goals` | integer | Winning goals (player, summed over the season range). |
| `shots` | integer | Shots (player, summed over the season range). |
| `shots_into_goal` | integer | Shots into goal (player, summed over the season range). |
| `expected_goals` | numeric | Expected goals (xG) of the player's shots summed over the season range, from Liiga's undocumented model. |
| `contest_won` | integer | Contests (puck battles; definition unverified) the player won, summed over the season range. |
| `contest_lost` | integer | Contests (puck battles; definition unverified) the player lost, summed over the season range. |
| `goals_to_empty_goal` | integer | Goals to empty goal (player, summed over the season range). |
| `time_on_ice_avg` | numeric | Time on ice (player, summed over the season range). Seconds per game. |
| `contest_won_percentage` | numeric | Share of contests won, 0-100, over the season range (definition unverified). |
| `xge` | numeric | Goals minus expectedGoals over the season range (4 goals on 5.0956 xG = -1.0956). |
| `shot_percentage` | numeric | Shot percentage (player, summed over the season range). Percent, 0-100. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_players_info` / `liigaPlayersInfo`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player id; the same number in lineups, rosters, stat tables and the profile (fihaId). |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `team_name` | character | Team's display name, e.g. HPK or Tappara. |
| `country_of_birth` | character | Country of birth, 3-letter code. |
| `place_of_birth` | character | Player's place of birth (town or city). |
| `date_of_birth` | character | Date of birth, YYYY-MM-DD. |
| `nationality` | character | Nationality, 3-letter code. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `role` | character | Position: CENTER, LEFT_WING, RIGHT_WING, LEFT_DEFENSEMAN, RIGHT_DEFENSEMAN, SEVENTH_DEFENSEMAN, GOALIE. |
| `role_code` | character | Position code, Finnish: KH = center, VL/OL = left/right wing, VP/OP = left/right defense, 7. P = seventh defenseman, MV = goalkeeper. |
| `handedness` | character | Shoots LEFT or RIGHT. |
| `height` | integer | Player's height in centimeters. |
| `weight` | integer | Player's weight in kilograms. |
| `rookie` | logical | True when Liiga flags the player as a rookie. |
| `jersey` | integer | Jersey (sweater) number the player wore. |
| `injured` | logical | True when the player is listed as injured. |
| `suspended` | logical | True when the player is listed as suspended. |
| `removed` | logical | Removed from the roster. |
| `captain` | logical | True when the player is the team captain (C). |
| `alternate_captain` | logical | True when the player is an alternate captain (A). |
| `picture_url` | character | URL of the player's photo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_schedule` / `liigaSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `serie_id` | integer | Tournament id, the same every season: 1188 regular season, 1189 playoffs, 1194 preseason, 1890 CHL. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `home_team_name` | character | Display name of the home team, e.g. HPK. |
| `away_team_name` | character | Display name of the away team, e.g. TPS. |
| `home_team_id` | integer | Home team id (the number of the `\<num\>:\<slug\>` key). |
| `home_team_slug` | character | Home team slug (e.g. hpk). |
| `away_team_id` | integer | Away team id (the number of the `\<num\>:\<slug\>` key). |
| `away_team_slug` | character | Away team slug (e.g. tps). |
| `home_team_placeholder` | character | Placeholder label for an undecided playoff home team, else null. |
| `away_team_placeholder` | character | Placeholder label for an undecided playoff away team, else null. |
| `home_team_goals` | integer | Goals scored by the home team in the game. |
| `away_team_goals` | integer | Goals scored by the away team in the game. |
| `expected_home_team_goals` | numeric | Home team's expected goals (xG) for the game, provider-computed (same value as /games `homeTeam.expectedGoals`). |
| `expected_away_team_goals` | numeric | Away team's expected goals (xG) for the game, provider-computed. |
| `game_time` | integer | Seconds from the start of the game. Regular season: 3900 (65:00) = the end of the 5-minute overtime; playoff overtime runs past it. |
| `started` | logical | Game has started. |
| `ended` | logical | Game has ended. |
| `home_team_winner` | logical | True when the home team won the game. |
| `spectators` | integer | Attendance (spectators) reported for the game. |
| `home_team_ranking` | integer | Home team's table position; null in every capture. |
| `away_team_ranking` | integer | Away team's table position; null in every capture. |
| `play_off_pair` | integer | Playoff pairing number, else null. |
| `play_off_phase` | integer | Playoff round, else null. |
| `play_off_req_wins` | integer | Wins needed to take the series, else null. |
| `start` | character | Scheduled start, ISO 8601 UTC. |
| `buy_tickets_url` | character | Ticket link, else null. |
| `finished_type` | character | How the game ended: ENDED_DURING_REGULAR_GAME_TIME, ENDED_DURING_EXTENDED_GAME_TIME (overtime), ENDED_DURING_WINNING_SHOT_COMPETITION (shootout). |
| `ice_rink_id` | integer | Liiga's id of the rink (ice arena). |
| `ice_rink_name` | character | Name of the rink (ice arena). |
| `ice_rink_latitude` | numeric | Rink latitude, decimal degrees. |
| `ice_rink_longitude` | numeric | Rink longitude, decimal degrees. |
| `ice_rink_street_address` | character | Street address of the rink. |
| `ice_rink_zip` | character | Postal code of the rink. |
| `ice_rink_city` | character | City where the rink is located. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_shotmap` / `liigaShotmap`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `game_id` | integer | Game id, unique only within a season: key a game as (season, game_id). |
| `type` | character | Strength of the shot, e.g. EvenStrengthShot, PowerplayShot. |
| `shooting_team_id` | integer | Team id of the shooter's team (the number of the `\<num\>:\<slug\>` key). |
| `left_team_id` | integer | Team whose shots are drawn at the right end of the rink image (x grows toward it). |
| `right_team_id` | integer | Team whose shots are drawn at the left end of the rink image. |
| `game_time` | integer | Seconds from the start of the game. Regular season: 3900 (65:00) = the end of the 5-minute overtime; playoff overtime runs past it. |
| `period` | integer | Period number: 1-3 are regulation, 4 and up overtime (or the shootout). |
| `shot_x` | integer | Shot x on the site's rink drawing. Game 1 of 2026: x 90-932; the leftTeam's shots lie at x 188-932 and the rightTeam's at 90-379, so x grows toward the right end. Origin, unit and image width are not stated (unverified). |
| `shot_y` | integer | Shot y on the site's rink drawing. Game 1 of 2026: y 9-514. Origin, direction and image height are not stated (unverified). |
| `blocker_id` | integer | Player id of the goalkeeper or skater who stopped the shot, else null. |
| `shooter_id` | integer | Shooter's player id. |
| `event_type` | character | Shot outcome: GOAL, GOALIE_BLOCKED (saved), MISSED, PLAYER_BLOCKED. |
| `own_team_players_on_ice` | integer | Shooting team's skaters on ice. |
| `other_team_players_on_ice` | integer | Defending team's skaters on ice. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_standings` / `liigaStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `tournament` | character | Table the row belongs to, in the request vocabulary: runkosarja, playoffs, valmistavat_ottelut, playout or qualifications. |
| `internal_id` | integer | Team id (same number as team_id). |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `team_name` | character | Team's display name, e.g. HPK or Tappara. |
| `team_logos_dark_bg` | character | Logo image URL for dark backgrounds. |
| `team_logos_light_bg` | character | Logo image URL for light backgrounds. |
| `team_logos_dark_bg_original` | character | Original-file logo URL for dark backgrounds; null in every capture. |
| `team_logos_light_bg_original` | character | Original-file logo URL for light backgrounds; null in every capture. |
| `ranking` | integer | Table position. |
| `live_ranking` | integer | Table position counting games in progress. |
| `games` | integer | Games (team, season to date in that table's tournament). |
| `live_games` | integer | Games counting games in progress (team, season to date in that table's tournament). |
| `wins` | integer | Wins (team, season to date in that table's tournament). |
| `live_wins` | integer | Wins counting games in progress (team, season to date in that table's tournament). |
| `overtime_wins` | integer | Overtime wins (team, season to date in that table's tournament). |
| `losses` | integer | Losses (team, season to date in that table's tournament). |
| `live_losses` | integer | Losses counting games in progress (team, season to date in that table's tournament). |
| `ties` | integer | Ties (team, season to date in that table's tournament). |
| `live_ties` | integer | Ties counting games in progress (team, season to date in that table's tournament). |
| `overtime_losses` | integer | Overtime losses (team, season to date in that table's tournament). |
| `points` | integer | Points (team, season to date in that table's tournament). |
| `live_points` | integer | Points counting games in progress (team, season to date in that table's tournament). |
| `goals` | integer | Goals (team, season to date in that table's tournament). |
| `goals_against` | integer | Goals against (team, season to date in that table's tournament). |
| `live_goals` | integer | Goals counting games in progress (team, season to date in that table's tournament). |
| `live_goals_against` | integer | Goals against counting games in progress (team, season to date in that table's tournament). |
| `power_play_instances` | integer | Power play instances (team, season to date in that table's tournament). |
| `power_play_time` | integer | Seconds on the power play, season to date. |
| `power_play_goals` | integer | Power play goals (team, season to date in that table's tournament). |
| `short_handed_instances` | integer | Short handed instances (team, season to date in that table's tournament). |
| `short_handed_time` | integer | Seconds short-handed, season to date. |
| `short_handed_goals_against` | integer | Short handed goals against (team, season to date in that table's tournament). |
| `penalty_minutes` | integer | Penalty minutes (team, season to date in that table's tournament). |
| `two_minute_penalties` | integer | Two minute penalties (team, season to date in that table's tournament). |
| `five_minute_penalties` | integer | Five minute penalties (team, season to date in that table's tournament). |
| `ten_minute_penalties` | integer | Ten minute penalties (team, season to date in that table's tournament). |
| `twenty_minute_penalties` | integer | Twenty minute penalties (team, season to date in that table's tournament). |
| `twenty_five_minute_penalties` | integer | Twenty five minute penalties (team, season to date in that table's tournament). |
| `total_penalties` | integer | Total penalties (team, season to date in that table's tournament). |
| `distance` | numeric | Distance (team, season to date in that table's tournament). Distance; unit not stated (unverified). |
| `serie` | character | Tournament code, uppercase (RUNKOSARJA, PLAYOFFS, PRACTICE, ...); in /schedule the integer tournament id instead (see serieId and Divergence notes). |
| `live_points_per_game` | numeric | Points per game counting games in progress (team, season to date in that table's tournament). |
| `power_play_percentage` | numeric | Power-play conversion, a 0-1 FRACTION sent as a STRING (e.g. "0.277"), season to date. |
| `short_handed_percentage` | numeric | Penalty-kill success, a 0-1 FRACTION sent as a STRING (e.g. "0.815"), season to date. |
| `distance_per_game` | numeric | Distance per game (team, season to date in that table's tournament). Distance; unit not stated (unverified). |
| `points_per_game` | numeric | Points per game (team, season to date in that table's tournament). |
| `win_percentage` | numeric | Share of games won, a 0-1 FRACTION sent as a STRING (e.g. "0.583"), season to date. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_team_stats` / `liigaTeamStats`

| col_name | type | description |
|---|---|---|
| `sort_desc` | logical | Default sort is descending. |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_name` | character | Team's display name, e.g. HPK or Tappara. |
| `team_short_name` | character | Team abbreviation. |
| `team_logos_dark_bg` | character | Logo image URL for dark backgrounds. |
| `team_logos_light_bg` | character | Logo image URL for light backgrounds. |
| `team_logos_dark_bg_original` | character | Original-file logo URL for dark backgrounds; null in every capture. |
| `team_logos_light_bg_original` | character | Original-file logo URL for light backgrounds; null in every capture. |
| `games` | integer | Games (team, over the season range). |
| `ranking` | integer | Table position. |
| `previous_game_day_ranking` | integer | Table position after the previous game day. |
| `shots` | integer | Shots (team, over the season range). |
| `shots_saved` | integer | Shots saved (team, over the season range). |
| `shots_even_strength` | integer | Shots at even strength (team, over the season range). |
| `shots_powerplay` | integer | Shots on the power play (team, over the season range). |
| `shots_penalty_kill` | integer | Shots on the penalty kill (team, over the season range). |
| `shots_against` | integer | Shots against (team, over the season range). |
| `goals` | integer | Goals (team, over the season range). |
| `goals_against` | integer | Goals against (team, over the season range). |
| `shots_against_even_strength` | integer | Shots against at even strength (team, over the season range). |
| `shots_against_powerplay` | integer | Shots against on the power play (team, over the season range). |
| `shots_against_penalty_kill` | integer | Shots against on the penalty kill (team, over the season range). |
| `non_blocked_shots` | integer | Non blocked shots (team, over the season range). |
| `non_blocked_shots_even_strength` | integer | Non blocked shots at even strength (team, over the season range). |
| `non_blocked_shots_powerplay` | integer | Non blocked shots on the power play (team, over the season range). |
| `non_blocked_shots_penalty_kill` | integer | Non blocked shots on the penalty kill (team, over the season range). |
| `non_blocked_shots_against` | integer | Non blocked shots against (team, over the season range). |
| `non_blocked_shots_against_even_strength` | integer | Non blocked shots against at even strength (team, over the season range). |
| `non_blocked_shots_against_powerplay` | integer | Non blocked shots against on the power play (team, over the season range). |
| `non_blocked_shots_against_penalty_kill` | integer | Non blocked shots against on the penalty kill (team, over the season range). |
| `powerplay_goals` | integer | Powerplay goals (team, over the season range). |
| `powerplay_goals_against` | integer | Powerplay goals against (team, over the season range). |
| `penalty_kill_goals` | integer | Penalty kill goals (team, over the season range). |
| `penalty_kill_goals_against` | integer | Penalty kill goals against (team, over the season range). |
| `even_strength_goals` | integer | Even strength goals (team, over the season range). |
| `even_strength_goals_against` | integer | Even strength goals against (team, over the season range). |
| `previous_game_day_goals` | integer | Goals as of the previous game day (team, over the season range). |
| `previous_game_day_shots` | integer | Shots as of the previous game day (team, over the season range). |
| `previous_game_day_shots_percentage` | numeric | Shots percentage as of the previous game day (team, over the season range). Percent, 0-100. |
| `shots_percentage_even_strength` | numeric | Shots percentage at even strength (team, over the season range). Percent, 0-100. |
| `shots_percentage_powerplay` | numeric | Shots percentage on the power play (team, over the season range). Percent, 0-100. |
| `shots_percentage_penalty_kill` | numeric | Shots percentage on the penalty kill (team, over the season range). Percent, 0-100. |
| `shots_difference_even_strength` | integer | Shots difference at even strength (team, over the season range). |
| `shots_difference_powerplay` | integer | Shots difference on the power play (team, over the season range). |
| `shots_difference_penalty_kill` | integer | Shots difference on the penalty kill (team, over the season range). |
| `shots_for_shots_against_percentage` | numeric | Shots for shots against percentage (team, over the season range). Percent, 0-100. |
| `non_blocked_shots_difference` | integer | Non blocked shots difference (team, over the season range). |
| `save_percentage_even_strength` | numeric | Save percentage at even strength (team, over the season range). Percent, 0-100. |
| `save_percentage_powerplay` | numeric | Save percentage on the power play (team, over the season range). Percent, 0-100. |
| `save_percentage_penalty_kill` | numeric | Save percentage on the penalty kill (team, over the season range). Percent, 0-100. |
| `shots_difference` | integer | Shots difference (team, over the season range). |
| `pdo_penalty_kill` | numeric | PDO (on-ice shooting % + save %) on the penalty kill (team, over the season range). Percent, 0-100. |
| `pdo_even_strength` | numeric | PDO (on-ice shooting % + save %) at even strength (team, over the season range). Percent, 0-100. |
| `pdo_powerplay` | numeric | PDO (on-ice shooting % + save %) on the power play (team, over the season range). Percent, 0-100. |
| `shots_percentage` | numeric | Shots percentage (team, over the season range). Percent, 0-100. |
| `non_blocked_shots_for_shots_against_percentage_even_strength` | numeric | Non blocked shots for shots against percentage at even strength (team, over the season range). Percent, 0-100. |
| `non_blocked_shots_for_shots_against_percentage_powerplay` | numeric | Non blocked shots for shots against percentage on the power play (team, over the season range). Percent, 0-100. |
| `non_blocked_shots_for_shots_against_percentage_penalty_kill` | numeric | Non blocked shots for shots against percentage on the penalty kill (team, over the season range). Percent, 0-100. |
| `shots_for_shots_against_percentage_even_strength` | numeric | Shots for shots against percentage at even strength (team, over the season range). Percent, 0-100. |
| `shots_for_shots_against_percentage_powerplay` | numeric | Shots for shots against percentage on the power play (team, over the season range). Percent, 0-100. |
| `shots_for_shots_against_percentage_penalty_kill` | numeric | Shots for shots against percentage on the penalty kill (team, over the season range). Percent, 0-100. |
| `non_blocked_shots_difference_powerplay` | integer | Non blocked shots difference on the power play (team, over the season range). |
| `non_blocked_shots_difference_penalty_kill` | integer | Non blocked shots difference on the penalty kill (team, over the season range). |
| `non_blocked_shots_for_shots_against_percentage` | numeric | Non blocked shots for shots against percentage (team, over the season range). Percent, 0-100. |
| `pdo` | numeric | PDO (on-ice shooting % + save %) (team, over the season range). Percent, 0-100. |
| `non_blocked_shots_difference_even_strength` | integer | Non blocked shots difference at even strength (team, over the season range). |
| `save_percentage` | numeric | Save percentage (team, over the season range). Percent, 0-100. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_teams` / `liigaTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `team_slug` | character | Team slug, the part of Liiga's `\<num\>:\<slug\>` team key after the colon (e.g. hpk). |
| `name` | character | Club name as Liiga lists it, e.g. HIFK or K-Espoo. |
| `contact_info` | character | Club contact details as HTML, in Finnish (company, address, phone). |
| `externals` | character | JSON list of the club's external links (url, label), e.g. its ticket shops. |
| `country_code` | character | Club's country, 3-letter code (e.g. FIN). |
| `country_name` | character | Club's country name, e.g. Finland. |
| `current_venue_capacity` | integer | Capacity of the team's current home arena (spectators). |
| `general_info` | character | Club history and facts as an HTML table, in Finnish (founding year, titles, ...). |
| `url` | character | Club website URL. |
| `locality` | character | Club's home locality; null in every capture (unverified). |
| `logo` | character | Team logo image URL (old.liiga.fi media). |
| `short_name` | character | Team abbreviation. |
| `teamtournamentstats` | character | Team totals per season and tournament, snake_case, percentages and averages sent as STRINGS. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_teams_history` / `liigaTeamsHistory`

| col_name | type | description |
|---|---|---|
| `id` | integer | Row id of this team-season row (NOT a team id; `teamId` is the team). |
| `season` | integer | Season END year (2026 = 2025-26). |
| `league_id` | integer | League id: 1 = Liiga (SM-liiga) on every /teams/info row 1976-2027. |
| `serie_id` | integer | Tournament id, the same every season: 1188 regular season, 1189 playoffs, 1194 preseason, 1890 CHL. |
| `team_id` | integer | Team id, the number of Liiga's `\<num\>:\<slug\>` team key (sent as that string, a bare integer or a digit string depending on the route). |
| `away_games` | integer | Away games (team, that regular season). |
| `away_losses` | integer | Away losses (team, that regular season). |
| `away_ties` | integer | Away ties (team, that regular season). |
| `away_wins` | integer | Away wins (team, that regular season). |
| `away_wins_in_extra_time` | integer | Away wins in extra time (team, that regular season). |
| `games` | integer | Games (team, that regular season). |
| `goals_against` | integer | Goals against (team, that regular season). |
| `goals_scored` | integer | Goals scored (team, that regular season). |
| `home_games` | integer | Home games (team, that regular season). |
| `home_losses` | integer | Home losses (team, that regular season). |
| `home_ties` | integer | Home ties (team, that regular season). |
| `home_wins` | integer | Home wins (team, that regular season). |
| `home_wins_in_extra_time` | integer | Home wins in extra time (team, that regular season). |
| `losses` | integer | Losses (team, that regular season). |
| `playoff_rank` | integer | Playoff rank (team, that regular season). |
| `points` | integer | Points (team, that regular season). |
| `regular_season_rank` | integer | Regular season rank (team, that regular season). |
| `ties` | integer | Ties (team, that regular season). |
| `wins` | integer | Wins (team, that regular season). |
| `wins_in_extra_time` | integer | Wins in extra time (team, that regular season). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `liiga_tournament` / `liigaTournament`

| col_name | type | description |
|---|---|---|
| `cachebust` | logical | Cache-busting flag for the site. |
| `game_week` | integer | Game week of the season. |
| `max_game_week` | integer | Last game week of the season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/liiga.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
