---
title: Native API
sidebar_label: Native API
sidebar_position: 3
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


# `sdv.rugby_league` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.rugby_league` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.rugby_league`.

## Native API — NRL.com page data

Flat (non-ESPN) wrappers for [NRL.com page data](https://www.nrl.com/draw/). Host: `https://www.nrl.com`. Each method is exposed under BOTH its snake_case name `nrl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.rugby_league`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented routes behind nrl.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `nrl_ladder` / `nrlLadder` | `https://www.nrl.com/ladder/data` | — | `season`, `competition_id` → `competition` | `parse_nrl_ladder` | — |
| `nrl_match_lineups` / `nrlMatchLineups` | `https://www.nrl.com/draw/{match_path}/data` | `match_path`\* | — | `parse_nrl_match_lineups` | — |
| `nrl_match_player_stats` / `nrlMatchPlayerStats` | `https://www.nrl.com/draw/{match_path}/data` | `match_path`\* | — | `parse_nrl_match_player_stats` | — |
| `nrl_match_team_stats` / `nrlMatchTeamStats` | `https://www.nrl.com/draw/{match_path}/data` | `match_path`\* | — | `parse_nrl_match_team_stats` | — |
| `nrl_match_timeline` / `nrlMatchTimeline` | `https://www.nrl.com/draw/{match_path}/data` | `match_path`\* | — | `parse_nrl_match_timeline` | — |
| `nrl_players` / `nrlPlayers` | `https://www.nrl.com/players/data` | — | `team_id` → `team`, `competition_id` → `competition` | `parse_nrl_players` | — |
| `nrl_schedule` / `nrlSchedule` | `https://www.nrl.com/draw/data` | — | `season`, `round`, `competition_id` → `competition` | `parse_nrl_schedule` | — |
| `nrl_season_leaders` / `nrlSeasonLeaders` | `https://www.nrl.com/stats/data` | — | `season`, `competition_id` → `competition` | `parse_nrl_season_leaders` | — |

### Returns — `nrl_ladder` / `nrlLadder`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | NRL competition id (111 is the NRL Premiership). |
| `season` | integer | Season year, such as 2026. |
| `position` | integer | Position on the ladder. |
| `movement` | character | Move on the ladder since last round: up, down or none. |
| `team` | character | Nickname of the club. |
| `played` | integer | Matches played this season. |
| `wins` | integer | Matches won this season. |
| `draws` | integer | Matches drawn this season. |
| `losses` | integer | Matches lost this season. |
| `byes` | integer | Byes taken this season. |
| `points` | integer | Competition points. |
| `bonus_points` | integer | Bonus competition points. |
| `points_for` | integer | Points scored this season. |
| `points_against` | integer | Points conceded this season. |
| `point_differential` | integer | Points scored minus points conceded. |
| `home_record` | character | Home record, wins - losses. |
| `away_record` | character | Away record, wins - losses. |
| `day_record` | character | Record in day matches, as wins-draws-losses. |
| `night_record` | character | Record in night matches, as wins-draws-losses. |
| `streak` | character | Current run, such as 3W. |
| `form` | character | Wins - losses over the last five matches. |
| `average_winning_margin` | number | Average margin of the club's wins, in points. |
| `average_losing_margin` | number | Average margin of the club's losses, in points. |
| `golden_point_games` | integer | Matches that went to golden point. |
| `close_games` | integer | Matches the NRL counts as close. |
| `players_used` | integer | Players used this season. |
| `next_opponent_id` | integer | Club id of the next opponent. |
| `next_opponent` | character | Nickname of the next opponent. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nrl_match_lineups` / `nrlMatchLineups`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | NRL id of the match. |
| `home_away` | character | home or away side of the match. |
| `team_id` | integer | NRL id of the club. |
| `team` | character | Nickname of the club. |
| `player_id` | integer | NRL id of the player. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `jersey` | integer | Jersey number in the match. |
| `position` | character | Position the player was named in. |
| `captain` | logical | True for the captain; null otherwise. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nrl_match_player_stats` / `nrlMatchPlayerStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | NRL id of the match. |
| `home_away` | character | home or away side of the match. |
| `team_id` | integer | NRL id of the club. |
| `team` | character | Nickname of the club. |
| `player_id` | integer | NRL id of the player. |
| `all_run_metres` | integer | Metres run with the ball. |
| `all_runs` | integer | Runs with the ball. |
| `bomb_kicks` | integer | High kicks (bombs) put up. |
| `cross_field_kicks` | integer | Kicks across the field. |
| `conversions` | integer | Conversions kicked; before 2013 penalty goals are counted here too. |
| `conversion_attempts` | integer | Conversions tried. |
| `dummy_half_runs` | integer | Runs from dummy half. |
| `dummy_half_run_metres` | integer | Metres run from dummy half. |
| `dummy_passes` | integer | Dummy passes thrown. |
| `errors` | integer | Errors with the ball. |
| `fantasy_points_total` | integer | NRL Fantasy points for the match. |
| `field_goals` | integer | Field goals kicked. |
| `forced_drop_out_kicks` | integer | Kicks that forced a goal-line drop-out. |
| `forty_thirty_kicks` | integer | 40/30 kicks made. |
| `forty_twenty_kicks` | integer | 40/20 kicks made. |
| `goals` | integer | NRL.com sends 0 for every player; use tries, conversions and penalty_goals. |
| `goal_conversion_rate` | number | Percentage of kicks at goal made. |
| `grubber_kicks` | integer | Grubber kicks along the ground. |
| `handling_errors` | integer | Errors in handling the ball. |
| `hit_ups` | integer | Runs straight into the defense. |
| `hit_up_run_metres` | integer | Metres from hit-ups; the feed has shown 0 for every player. |
| `ineffective_tackles` | integer | Tackles that failed to stop the ball carrier. |
| `intercepts` | integer | Passes intercepted by the player. |
| `kicks` | integer | Kicks in general play. |
| `kicks_dead` | integer | Kicks that went dead in goal. |
| `kicks_defused` | integer | Opposition kicks caught or cleaned up. |
| `kick_metres` | integer | Metres gained by kicking. |
| `kick_return_metres` | integer | Metres run returning kicks. |
| `line_break_assists` | integer | Passes or kicks that set up a line break. |
| `line_breaks` | integer | Breaks through the defensive line. |
| `line_engaged_runs` | integer | Runs that engaged the defensive line. |
| `minutes_played` | integer | Minutes on the field. |
| `missed_tackles` | integer | Tackles missed by the player. |
| `offloads` | integer | Passes made while being tackled. |
| `offside_within_ten_metres` | integer | Offsides inside the ten metres. |
| `one_on_one_lost` | integer | Balls lost in one-on-one strips. |
| `one_on_one_steal` | integer | Balls won in one-on-one strips. |
| `one_point_field_goals` | integer | One-point field goals kicked. |
| `on_report` | integer | Times the player was placed on report. |
| `passes_to_run_ratio` | number | Passes made per run. |
| `passes` | integer | Passes made by the player. |
| `play_the_ball_total` | integer | Play-the-balls counted by the feed. |
| `play_the_ball_average_speed` | number | Average play-the-ball time in seconds. |
| `penalties` | integer | Penalties conceded by the player. |
| `points` | integer | Points scored by the player. |
| `penalty_goals` | integer | Penalty goals kicked; 0 before 2013, when NRL.com counts them in conversions. |
| `post_contact_metres` | integer | Metres made after first contact. |
| `receipts` | integer | Times the player received the ball. |
| `ruck_infringements` | integer | Ruck infringements conceded. |
| `send_offs` | integer | Times the player was sent off. |
| `sin_bins` | integer | Times the player was sent to the sin bin. |
| `stint_one_seconds` | integer | Length of the player's first spell on the field in seconds. |
| `tackle_breaks` | integer | Tackles broken by the player. |
| `tackle_efficiency` | number | Percentage of tackles that were effective. |
| `tackles_made` | integer | Tackles made by the player. |
| `tries` | integer | Tries scored by the player. |
| `try_assists` | integer | Passes or kicks that set up a try. |
| `twenty_fifty_kicks` | integer | 20/50 kicks made. |
| `twenty_forty_kicks` | integer | 20/40 kicks made. |
| `two_point_field_goals` | integer | Two-point field goals kicked. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nrl_match_team_stats` / `nrlMatchTeamStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | NRL id of the match. |
| `home_away` | character | home or away side of the match. |
| `team_id` | integer | NRL id of the club. |
| `team` | character | Nickname of the club. |
| `stat_group` | character | Heading the statistic is listed under. |
| `stat` | character | Name of the statistic. |
| `stat_type` | character | How the NRL shows the value, such as Number or PercentageAndFraction. |
| `units` | character | Unit of the value when there is one, such as Minutes. |
| `value` | number | Value of the statistic. |
| `numerator` | integer | Count above the line of a percentage. |
| `denominator` | integer | Count below the line of a percentage. |
| `leader` | logical | True for the side that leads the statistic. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nrl_match_timeline` / `nrlMatchTimeline`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | NRL id of the match. |
| `event_number` | integer | Place of the event in this table, from 1, in NRL.com's order without the repeated field goals; events of one second are not always in order. |
| `game_seconds` | integer | Match clock in seconds; before 2013 null for every event but kick-off and full time. |
| `type` | character | Kind of event, such as Try, Penalty or Interchange. |
| `title` | character | Headline of the event. |
| `description` | character | Further detail, such as the outcome of a challenge. |
| `team_id` | integer | NRL id of the club; null for clock events. |
| `player_id` | integer | NRL id of the player. |
| `off_player_id` | integer | Player leaving the field in an interchange. |
| `home_score` | integer | Score of the home team after the event, given on scoring and video referee events; null while it has none. Before 2013 one score, often short of the final one, on every scoring event. |
| `away_score` | integer | Score of the away team after the event, given on scoring and video referee events; null while it has none. Before 2013 one score, often short of the final one, on every scoring event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nrl_players` / `nrlPlayers`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | NRL competition id (111 is the NRL Premiership). |
| `team_id` | integer | NRL id of the club. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `team` | character | Nickname of the club. |
| `position` | character | Player's usual position. |
| `player_path` | character | Address of the player's page on nrl.com. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nrl_schedule` / `nrlSchedule`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | NRL competition id (111 is the NRL Premiership). |
| `season` | integer | Season year, such as 2026. |
| `round` | character | Name of the round. |
| `match_path` | character | Match address, the argument of the match functions. |
| `kickoff` | datetime | Kick-off time, UTC. |
| `status` | character | State of the match, such as FullTime. |
| `clock` | character | Match clock as MM:SS; past 80:00 is golden point. |
| `home_team_id` | integer | NRL club id of the home team. |
| `home_team` | character | Nickname of the home team. |
| `home_score` | integer | Points scored by the home team. |
| `away_team_id` | integer | NRL club id of the away team. |
| `away_team` | character | Nickname of the away team. |
| `away_score` | integer | Points scored by the away team. |
| `venue` | character | Name of the ground. |
| `venue_city` | character | City of the ground. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nrl_season_leaders` / `nrlSeasonLeaders`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | NRL competition id (111 is the NRL Premiership). |
| `season` | integer | Season year, such as 2026. |
| `leader_type` | character | player for a player's row, team for a club's. |
| `stat_group` | character | Heading the statistic is listed under. |
| `stat_id` | integer | NRL id of the statistic. |
| `stat` | character | Name of the statistic. |
| `leader_order` | integer | Place in the statistic, from 1. |
| `player_id` | integer | NRL id of the player. |
| `first_name` | character | Player's first name; null for a club. |
| `last_name` | character | Player's last name; null for a club. |
| `team` | character | Nickname of the club. |
| `value` | number | Value of the statistic. |
| `played` | integer | Matches the leader has played this season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/nrl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
