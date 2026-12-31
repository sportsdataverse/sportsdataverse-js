---
title: wpbl
sidebar_label: wpbl
sidebar_position: 81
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


# `wpbl` — native provider reference

- **namespace:** `sdv.wpbl` *(standalone — not an ESPN league)*
- **families:** Women's Pro Baseball League stats feed
- **wrappers:** 15 native

`wpbl` is a Baseball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.wpbl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.wpbl.wpblSchedule({ season_id: 'c9sgab9f9yx00z75', parsed: true });
```

## Native API — Women's Pro Baseball League stats feed

Flat (non-ESPN) wrappers for [Women's Pro Baseball League stats feed](https://www.womensprobaseballleague.com). Host: `https://stats.womensprobaseballleague.com`. Each method is exposed under BOTH its snake_case name `wpbl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.wpbl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented feed behind womensprobaseballleague.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `wpbl_batting` / `wpblBatting` | `https://stats.womensprobaseballleague.com/v1/games/{game_id}/boxscore` | `game_id`\* | — | `parse_wpbl_batting` | — |
| `wpbl_fielding` / `wpblFielding` | `https://stats.womensprobaseballleague.com/v1/games/{game_id}/boxscore` | `game_id`\* | — | `parse_wpbl_fielding` | — |
| `wpbl_leaders` / `wpblLeaders` | `https://stats.womensprobaseballleague.com/v1/seasons/{season_id}/leaders` | `season_id`\* | `stat`, `limit` | `parse_wpbl_leaders` | — |
| `wpbl_line_score` / `wpblLineScore` | `https://stats.womensprobaseballleague.com/v1/games/{game_id}/boxscore` | `game_id`\* | — | `parse_wpbl_line_score` | — |
| `wpbl_pitches` / `wpblPitches` | `https://stats.womensprobaseballleague.com/v1/games/{game_id}/boxscore` | `game_id`\* | — | `parse_wpbl_pitches` | — |
| `wpbl_pitching` / `wpblPitching` | `https://stats.womensprobaseballleague.com/v1/games/{game_id}/boxscore` | `game_id`\* | — | `parse_wpbl_pitching` | — |
| `wpbl_play_by_play` / `wpblPlayByPlay` | `https://stats.womensprobaseballleague.com/v1/games/{game_id}/boxscore` | `game_id`\* | — | `parse_wpbl_play_by_play` | — |
| `wpbl_player` / `wpblPlayer` | `https://stats.womensprobaseballleague.com/v1/players/{player_id}` | `player_id`\* | — | `parse_wpbl_player` | — |
| `wpbl_player_stats` / `wpblPlayerStats` | `https://stats.womensprobaseballleague.com/v1/players/{player_id}/stats` | `player_id`\* | `season_id` | `parse_wpbl_player_stats` | — |
| `wpbl_roster` / `wpblRoster` | `https://stats.womensprobaseballleague.com/v1/teams/{team_id}/players` | `team_id`\* | — | `parse_wpbl_roster` | — |
| `wpbl_schedule` / `wpblSchedule` | `https://stats.womensprobaseballleague.com/v1/games` | — | `season_id` | `parse_wpbl_schedule` | — |
| `wpbl_seasons` / `wpblSeasons` | `https://stats.womensprobaseballleague.com/v1/seasons` | — | — | `parse_wpbl_seasons` | — |
| `wpbl_standings` / `wpblStandings` | `https://stats.womensprobaseballleague.com/v1/seasons/{season_id}/standings` | `season_id`\* | — | `parse_wpbl_standings` | — |
| `wpbl_team_stats` / `wpblTeamStats` | `https://stats.womensprobaseballleague.com/v1/teams/{team_id}/stats` | `team_id`\* | `season_id` | `parse_wpbl_team_stats` | — |
| `wpbl_teams` / `wpblTeams` | `https://stats.womensprobaseballleague.com/v1/teams` | — | `season_id` | `parse_wpbl_teams` | — |

### Returns — `wpbl_batting` / `wpblBatting`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, as in wpbl_schedule(). |
| `team_id` | character | Team id, as in wpbl_teams(); another one in the playoffs. |
| `team` | character | Full name of the team. |
| `is_home` | logical | Whether this is the home team. |
| `player_id` | character | Player id, as in wpbl_roster(); another one in the playoffs. |
| `player` | character | Full name of the player. |
| `uniform` | character | Uniform number, as text. |
| `position` | character | Position played, such as ss or p; several joined by a slash in the order played. |
| `is_starter` | logical | Whether the player started the game. |
| `batting_order` | integer | Place in the batting order, 1 to 9; a substitute has the place of the player replaced. |
| `bats` | character | Batting hand: L, R or S for both. |
| `plate_appearances` | integer | Plate appearances: at-bats, walks, hit by pitch and sacrifices added up. |
| `at_bats` | integer | Official at-bats. |
| `runs` | integer | Runs scored by the player or team. |
| `hits` | integer | Hits of any kind. |
| `doubles` | integer | Hits good for two bases. |
| `triples` | integer | Hits good for three bases. |
| `home_runs` | integer | Home runs hit at bat. |
| `total_bases` | integer | Total bases: one for a single up to four for a home run. |
| `rbi` | integer | Runs batted in. |
| `walks` | integer | Walks drawn, intentional ones included. |
| `intentional_walks` | integer | Intentional walks drawn. |
| `strikeouts` | integer | Times struck out batting. |
| `strikeouts_looking` | integer | Strikeouts on a called third strike. |
| `hit_by_pitch` | integer | Times hit by a pitch. |
| `sacrifice_hits` | integer | Sacrifice bunts. |
| `sacrifice_flies` | integer | Sacrifice flies hit. |
| `stolen_bases` | integer | Bases stolen as a runner. |
| `caught_stealing` | integer | Times caught stealing. |
| `picked_off` | integer | Times picked off base. |
| `hit_into_double_plays` | integer | Double plays hit into. |
| `grounded_into_double_plays` | integer | Double plays grounded into. |
| `ground_outs` | integer | Ground outs made at bat. |
| `fly_outs` | integer | Fly outs made at bat. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_fielding` / `wpblFielding`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, as in wpbl_schedule(). |
| `team_id` | character | Team id, as in wpbl_teams(); another one in the playoffs. |
| `team` | character | Full name of the team. |
| `is_home` | logical | Whether this is the home team. |
| `player_id` | character | Player id, as in wpbl_roster(); another one in the playoffs. |
| `player` | character | Full name of the player. |
| `uniform` | character | Uniform number, as text. |
| `position` | character | Position played, such as ss or p; several joined by a slash in the order played. |
| `is_starter` | logical | Whether the player started the game. |
| `putouts` | integer | Putouts made in the field. |
| `assists` | integer | Assists on outs. |
| `errors` | integer | Fielding errors made. |
| `double_plays` | integer | Double plays taken part in. |
| `stolen_bases_allowed` | integer | Bases stolen against the player as pitcher or catcher. |
| `caught_stealing` | integer | Runners caught stealing with the player as pitcher or catcher. |
| `passed_balls` | integer | Passed balls by the catcher. |
| `catcher_interference` | integer | Times called for catcher's interference. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_leaders` / `wpblLeaders`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id, as in wpbl_seasons(); the playoffs have their own. |
| `stat` | character | Statistic the board ranks by. |
| `rank` | integer | Place on the board; ties share one. |
| `is_tied` | logical | Whether the place is shared. |
| `player_id` | character | Player id, as in wpbl_roster(); another one in the playoffs. |
| `player` | character | Full name of the player. |
| `team_ids` | list | Ids of the teams the player appeared for. |
| `value` | numeric | Value of the ranked statistic. |
| `games_played` | integer | Games the player played. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_line_score` / `wpblLineScore`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, as in wpbl_schedule(). |
| `team_id` | character | Team id, as in wpbl_teams(); another one in the playoffs. |
| `team` | character | Full name of the team. |
| `is_home` | logical | Whether this is the home team. |
| `record` | character | Team's record as the feed gives it with the game, wins then losses. |
| `runs_by_inning` | list | Runs in each inning, in order; null for a half that was not played. |
| `runs` | integer | Runs in the game. |
| `hits` | integer | Hits in the game. |
| `errors` | integer | Errors in the game. |
| `left_on_base` | integer | Runners left on base. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_pitches` / `wpblPitches`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, as in wpbl_schedule(). |
| `play` | integer | Number of the play within the game, from 1. |
| `inning` | integer | Inning of the play, from 1. |
| `half` | character | Half of the inning: top or bottom. |
| `batting_team_id` | character | Team id of the side at bat. |
| `outs` | integer | Outs before the play. |
| `batter_id` | character | Player id of the batter; null where the feed names nobody. |
| `batter` | character | Full name of the batter. |
| `pitcher_id` | character | Player id of the pitcher. |
| `pitcher` | character | Full name of the pitcher. |
| `pitch_number` | integer | Number of the pitch within the play, from 1. |
| `balls` | integer | Balls before the pitch. |
| `strikes` | integer | Strikes before the pitch. |
| `pitch_code` | character | Code of the pitch: B, K, S, F, P or H. |
| `pitch_result` | character | What the code means: ball, called_strike, swinging_strike, foul, in_play or hit_by_pitch. |
| `is_strike` | logical | Whether the pitch counts as a strike, a ball put in play included. |
| `is_last_pitch` | logical | Whether the pitch ended the play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_pitching` / `wpblPitching`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, as in wpbl_schedule(). |
| `team_id` | character | Team id, as in wpbl_teams(); another one in the playoffs. |
| `team` | character | Full name of the team. |
| `is_home` | logical | Whether this is the home team. |
| `player_id` | character | Player id, as in wpbl_roster(); another one in the playoffs. |
| `player` | character | Full name of the player. |
| `uniform` | character | Uniform number, as text. |
| `position` | character | Position played, such as ss or p; several joined by a slash in the order played. |
| `is_starter` | logical | Whether the player started the game. |
| `throws` | character | Throwing hand: L or R. |
| `decision` | character | Decision credited: W, L or S; null without one. |
| `innings_pitched` | character | Innings pitched as text: 4.2 is four innings and two outs. |
| `outs_pitched` | integer | Outs recorded while pitching. |
| `batters_faced` | integer | Batters faced by the pitcher or staff. |
| `at_bats` | integer | Official at-bats against the pitcher. |
| `hits` | integer | Hits allowed by the pitcher or staff. |
| `runs` | integer | Runs allowed, earned or not. |
| `earned_runs` | integer | Earned runs allowed. |
| `walks` | integer | Walks allowed, intentional ones included. |
| `intentional_walks` | integer | Intentional walks given. |
| `strikeouts` | integer | Batters struck out. |
| `strikeouts_looking` | integer | Strikeouts on a called third strike. |
| `home_runs` | integer | Home runs allowed. |
| `doubles` | integer | Doubles allowed. |
| `triples` | integer | Triples allowed. |
| `hit_batters` | integer | Batters hit by a pitch. |
| `wild_pitches` | integer | Wild pitches thrown. |
| `balks` | integer | Balks committed. |
| `sacrifice_hits` | integer | Sacrifice bunts allowed. |
| `sacrifice_flies` | integer | Sacrifice flies allowed. |
| `pickoffs` | integer | Runners picked off. |
| `ground_outs` | integer | Outs on the ground. |
| `fly_outs` | integer | Outs in the air. |
| `pitches` | integer | Pitches thrown. |
| `strikes` | integer | Strikes thrown, balls put in play included. |
| `is_complete_game` | logical | Whether the pitcher pitched the whole game. |
| `is_shutout` | logical | Whether the pitcher is credited with a shutout. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_play_by_play` / `wpblPlayByPlay`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Game id, as in wpbl_schedule(). |
| `play` | integer | Number of the play within the game, from 1. |
| `inning` | integer | Inning of the play, from 1. |
| `half` | character | Half of the inning: top or bottom. |
| `batting_team_id` | character | Team id of the side at bat. |
| `batting_team` | character | Full name of the side at bat. |
| `outs` | integer | Outs before the play. |
| `runner_on_first` | character | Name of the runner on first before the play. |
| `runner_on_second` | character | Name of the runner on second before the play. |
| `runner_on_third` | character | Name of the runner on third before the play. |
| `batter_id` | character | Player id of the batter; null where the feed names nobody. |
| `batter` | character | Full name of the batter. |
| `pitcher_id` | character | Player id of the pitcher. |
| `pitcher` | character | Full name of the pitcher. |
| `event_type` | character | Result of the play, such as single or groundout; read from the text where the feed says unknown. |
| `is_hit` | logical | Whether the play is a hit. |
| `is_scoring_play` | logical | Whether a run scored on the play. |
| `runs_scored` | integer | Runs scored on the play, the batter of a home run included. |
| `balls` | integer | Balls on the batter once the play is over: 4 after a walk. |
| `strikes` | integer | Strikes on the batter once the play is over: 3 after a strikeout. |
| `pitches` | integer | Pitches thrown during the play. |
| `pitch_sequence` | character | Codes of the pitches in order; wpbl_pitches() has one row for each. |
| `description` | character | Text of the play as the scorer wrote it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_player` / `wpblPlayer`

| col_name | type | description |
|---|---|---|
| `team_id` | character | Team id, as in wpbl_teams(); another one in the playoffs. |
| `player_id` | character | Player id, as in wpbl_roster(); another one in the playoffs. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `position` | character | Listed position, such as SS or P. |
| `uniform` | character | Uniform number, as text. |
| `bats` | character | Batting hand: L, R or S for both. |
| `throws` | character | Throwing hand: L or R. |
| `is_active` | logical | Whether the feed lists the player as active. |
| `player_status` | character | Roster status as the feed words it, such as ACTIVE. |
| `profile_url` | character | Player's page on the league's website. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_player_stats` / `wpblPlayerStats`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id, as in wpbl_seasons(); the playoffs have their own. |
| `player_id` | character | Player id, as in wpbl_roster(); another one in the playoffs. |
| `player` | character | Full name of the player. |
| `team_ids` | list | Ids of the teams the player appeared for. |
| `batting_games` | integer | Games counted in the batting totals. |
| `plate_appearances` | integer | Plate appearances: at-bats, walks, hit by pitch and sacrifices added up. |
| `at_bats` | integer | Official at-bats. |
| `runs` | integer | Runs scored by the player or team. |
| `hits` | integer | Hits of any kind. |
| `doubles` | integer | Hits good for two bases. |
| `triples` | integer | Hits good for three bases. |
| `home_runs` | integer | Home runs hit at bat. |
| `rbi` | integer | Runs batted in. |
| `walks` | integer | Walks drawn, intentional ones included. |
| `hit_by_pitch` | integer | Times hit by a pitch. |
| `strikeouts` | integer | Times struck out batting. |
| `sacrifice_hits` | integer | Sacrifice bunts. |
| `sacrifice_flies` | integer | Sacrifice flies hit. |
| `stolen_bases` | integer | Bases stolen as a runner. |
| `caught_stealing` | integer | Times caught stealing. |
| `total_bases` | integer | Total bases: one for a single up to four for a home run. |
| `batting_average` | numeric | Hits per at-bat; null without an at-bat. |
| `on_base_percentage` | numeric | On-base percentage; null without a plate appearance. |
| `slugging_percentage` | numeric | Total bases per at-bat, worked out here because the feed sends 0. |
| `ops` | numeric | On-base plus slugging percentage, worked out here because the feed leaves slugging out. |
| `pitching_games` | integer | Games pitched in. |
| `pitching_games_started` | integer | Games started as the pitcher. |
| `outs_pitched` | integer | Outs recorded while pitching. |
| `innings_pitched` | character | Innings pitched as text: 4.2 is four innings and two outs. |
| `hits_allowed` | integer | Hits allowed by the pitcher or staff. |
| `runs_allowed` | integer | Runs allowed, earned or not. |
| `earned_runs` | integer | Earned runs allowed. |
| `era` | numeric | Earned runs allowed per seven innings; null without an out. |
| `walks_allowed` | integer | Walks allowed by the pitcher or staff. |
| `pitching_strikeouts` | integer | Strikeouts by the pitcher or staff. |
| `home_runs_allowed` | integer | Home runs allowed. |
| `batters_faced` | integer | Batters faced by the pitcher or staff. |
| `pitch_count` | integer | Pitches thrown. |
| `pitching_wins` | integer | Wins credited to the pitcher or staff. |
| `pitching_losses` | integer | Losses charged to the pitcher or staff. |
| `saves` | integer | Saves credited. |
| `fielding_games` | integer | Games counted in the fielding totals. |
| `putouts` | integer | Putouts made in the field. |
| `assists` | integer | Assists on outs. |
| `errors` | integer | Fielding errors made. |
| `total_chances` | integer | Putouts, assists and errors added up. |
| `passed_balls` | integer | Passed balls by the catcher. |
| `fielding_percentage` | numeric | Share of total chances handled without an error; null without a chance. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_roster` / `wpblRoster`

| col_name | type | description |
|---|---|---|
| `team_id` | character | Team id, as in wpbl_teams(); another one in the playoffs. |
| `player_id` | character | Player id, as in wpbl_roster(); another one in the playoffs. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `position` | character | Listed position, such as SS or P. |
| `uniform` | character | Uniform number, as text. |
| `bats` | character | Batting hand: L, R or S for both. |
| `throws` | character | Throwing hand: L or R. |
| `is_active` | logical | Whether the feed lists the player as active. |
| `player_status` | character | Roster status as the feed words it, such as ACTIVE. |
| `profile_url` | character | Player's page on the league's website. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_schedule` / `wpblSchedule`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id, as in wpbl_seasons(); the playoffs have their own. |
| `game_id` | character | Game id that the box score functions take. |
| `game_type` | character | Kind of game as the feed codes it: regularSeason or postSeason. |
| `start_time` | datetime | Scheduled start, in UTC. |
| `status` | character | Status as the feed words it, such as Not Started or Final - 8 innings. |
| `is_final` | logical | Whether the game has been completed. |
| `innings` | integer | Innings played in a completed game; seven is regulation. |
| `away_team_id` | character | Team id of the away team. |
| `away_team` | character | Full name of the away team. |
| `away_score` | integer | Runs of the away team; null before the game. |
| `home_team_id` | character | Team id of the home team. |
| `home_team` | character | Full name of the home team. |
| `home_score` | integer | Runs of the home team; null before the game. |
| `counts_in_standings` | logical | Whether the game counts in the standings. |
| `is_weather_delay` | logical | Whether the feed marks the game as delayed by weather. |
| `completed_at` | datetime | When the feed recorded the end of the game, in UTC. |
| `updated_at` | datetime | When the feed last changed the game, in UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_seasons` / `wpblSeasons`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id that the other functions take. |
| `season` | integer | Year of the season. |
| `season_name` | character | Name of the season as the league gives it. |
| `is_default` | logical | Whether this is the season the feed uses when none is asked for. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_standings` / `wpblStandings`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id, as in wpbl_seasons(); the playoffs have their own. |
| `rank` | integer | Place in the table. |
| `is_tied` | logical | Whether the place is shared. |
| `team_id` | character | Team id, as in wpbl_teams(); another one in the playoffs. |
| `team` | character | Full name of the team. |
| `games_played` | integer | Games played by the team. |
| `wins` | integer | Games won by the team. |
| `losses` | integer | Games lost by the team. |
| `ties` | integer | Games tied by the team. |
| `winning_percentage` | numeric | Share of games won. |
| `games_behind` | numeric | Games behind the leader. |
| `runs_for` | integer | Runs scored by the team. |
| `runs_against` | integer | Runs allowed by the team. |
| `run_differential` | integer | Runs scored less runs allowed. |
| `hits` | integer | Hits by the team. |
| `errors` | integer | Errors by the team. |
| `left_on_base` | integer | Runners the team left on base. |
| `home_wins` | integer | Games won at home. |
| `home_losses` | integer | Games lost at home. |
| `away_wins` | integer | Games won on the road. |
| `away_losses` | integer | Games lost on the road. |
| `last_ten_wins` | integer | Wins in the last ten games. |
| `last_ten_losses` | integer | Losses in the last ten games. |
| `streak_type` | character | Kind of the current streak as the feed codes it. |
| `streak_length` | integer | Games in the current streak. |
| `logo_url` | character | Address of the team's logo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_team_stats` / `wpblTeamStats`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id, as in wpbl_seasons(); the playoffs have their own. |
| `team_id` | character | Team id, as in wpbl_teams(); another one in the playoffs. |
| `team` | character | Full name of the team. |
| `wins` | integer | Games won by the team. |
| `losses` | integer | Games lost by the team. |
| `ties` | integer | Games tied by the team. |
| `batting_games` | integer | Games counted in the batting totals. |
| `plate_appearances` | integer | Plate appearances: at-bats, walks, hit by pitch and sacrifices added up. |
| `at_bats` | integer | Official at-bats. |
| `runs` | integer | Runs scored by the player or team. |
| `hits` | integer | Hits of any kind. |
| `doubles` | integer | Hits good for two bases. |
| `triples` | integer | Hits good for three bases. |
| `home_runs` | integer | Home runs hit at bat. |
| `rbi` | integer | Runs batted in. |
| `walks` | integer | Walks drawn, intentional ones included. |
| `hit_by_pitch` | integer | Times hit by a pitch. |
| `strikeouts` | integer | Times struck out batting. |
| `sacrifice_hits` | integer | Sacrifice bunts. |
| `sacrifice_flies` | integer | Sacrifice flies hit. |
| `stolen_bases` | integer | Bases stolen as a runner. |
| `caught_stealing` | integer | Times caught stealing. |
| `total_bases` | integer | Total bases: one for a single up to four for a home run. |
| `batting_average` | numeric | Hits per at-bat; null without an at-bat. |
| `on_base_percentage` | numeric | On-base percentage; null without a plate appearance. |
| `slugging_percentage` | numeric | Total bases per at-bat, worked out here because the feed sends 0. |
| `ops` | numeric | On-base plus slugging percentage, worked out here because the feed leaves slugging out. |
| `pitching_games` | integer | Games pitched in. |
| `pitching_games_started` | integer | Games started as the pitcher. |
| `outs_pitched` | integer | Outs recorded while pitching. |
| `innings_pitched` | character | Innings pitched as text: 4.2 is four innings and two outs. |
| `hits_allowed` | integer | Hits allowed by the pitcher or staff. |
| `runs_allowed` | integer | Runs allowed, earned or not. |
| `earned_runs` | integer | Earned runs allowed. |
| `era` | numeric | Earned runs allowed per seven innings; null without an out. |
| `walks_allowed` | integer | Walks allowed by the pitcher or staff. |
| `pitching_strikeouts` | integer | Strikeouts by the pitcher or staff. |
| `home_runs_allowed` | integer | Home runs allowed. |
| `batters_faced` | integer | Batters faced by the pitcher or staff. |
| `pitch_count` | integer | Pitches thrown. |
| `pitching_wins` | integer | Wins credited to the pitcher or staff. |
| `pitching_losses` | integer | Losses charged to the pitcher or staff. |
| `saves` | integer | Saves credited. |
| `fielding_games` | integer | Games counted in the fielding totals. |
| `putouts` | integer | Putouts made in the field. |
| `assists` | integer | Assists on outs. |
| `errors` | integer | Fielding errors made. |
| `total_chances` | integer | Putouts, assists and errors added up. |
| `passed_balls` | integer | Passed balls by the catcher. |
| `fielding_percentage` | numeric | Share of total chances handled without an error; null without a chance. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wpbl_teams` / `wpblTeams`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id, as in wpbl_seasons(); the playoffs have their own. |
| `team_id` | character | Team id that the roster and statistics functions take. |
| `team` | character | Full name of the team. |
| `team_code` | character | Code of the team, the same in the playoffs. |
| `team_url` | character | Team's page on the league's website. |
| `logo_url` | character | Address of the team's logo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/wpbl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
