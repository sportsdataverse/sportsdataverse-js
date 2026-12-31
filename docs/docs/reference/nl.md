---
title: nl
sidebar_label: nl
sidebar_position: 95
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


# `nl` — native provider reference

- **namespace:** `sdv.nl` *(standalone — not an ESPN league)*
- **families:** National League app API
- **wrappers:** 17 native

`nl` is a Hockey provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.nl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.nl.nlSchedule({ season: 2026, parsed: true });
```

## Native API — National League app API

Flat (non-ESPN) wrappers for [National League app API](https://www.nationalleague.ch). Host: `https://www.nationalleague.ch/api`. Each method is exposed under BOTH its snake_case name `nl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.nl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `nl_current_games` / `nlCurrentGames` | `https://www.nationalleague.ch/api/games/current` | — | `season` | `parse_nationalleague_games` | — |
| `nl_game_overview` / `nlGameOverview` | `https://www.nationalleague.ch/api/games/{game_id}` | `game_id`\* | — | `parse_nationalleague_game_overview` | — |
| `nl_lineups` / `nlLineups` | `https://www.nationalleague.ch/api/games/{game_id}` | `game_id`\* | — | `parse_nationalleague_lineups` | — |
| `nl_pbp` / `nlPbp` | `https://www.nationalleague.ch/api/games/{game_id}` | `game_id`\* | — | `parse_nationalleague_pbp` | — |
| `nl_player_box` / `nlPlayerBox` | `https://www.nationalleague.ch/api/games/{game_id}` | `game_id`\* | — | `parse_nationalleague_player_box` | — |
| `nl_player_season` / `nlPlayerSeason` | `https://www.nationalleague.ch/api/player/{player_id}` | `player_id`\* | `season`, `phase` | `parse_nationalleague_player_stats` | — |
| `nl_player_stats` / `nlPlayerStats` | `https://www.nationalleague.ch/api/player` | — | `season`, `phase` | `parse_nationalleague_player_stats` | — |
| `nl_playoffs` / `nlPlayoffs` | `https://www.nationalleague.ch/api/games/playoffs` | — | `season` | `parse_nationalleague_bracket` | — |
| `nl_playouts` / `nlPlayouts` | `https://www.nationalleague.ch/api/games/playouts` | — | `season` | `parse_nationalleague_bracket` | — |
| `nl_schedule` / `nlSchedule` | `https://www.nationalleague.ch/api/games` | — | `season` | `parse_nationalleague_games` | — |
| `nl_shots` / `nlShots` | `https://www.nationalleague.ch/api/games/{game_id}` | `game_id`\* | — | `parse_nationalleague_shots` | — |
| `nl_standings` / `nlStandings` | `https://www.nationalleague.ch/api/teams` | — | `season`, `phase` | `parse_nationalleague_standings` | — |
| `nl_team_info` / `nlTeamInfo` | `https://www.nationalleague.ch/api/teams/{team_id}/info` | `team_id`\* | — | `parse_nationalleague_team_info` | — |
| `nl_team_player_stats` / `nlTeamPlayerStats` | `https://www.nationalleague.ch/api/player/team/{team_id}` | `team_id`\* | `season`, `phase` | `parse_nationalleague_player_stats` | — |
| `nl_team_schedule` / `nlTeamSchedule` | `https://www.nationalleague.ch/api/games/team/{team_id}` | `team_id`\* | `season` | `parse_nationalleague_games` | — |
| `nl_team_stats` / `nlTeamStats` | `https://www.nationalleague.ch/api/games/{game_id}` | `game_id`\* | — | `parse_nationalleague_team_stats` | — |
| `nl_top_scorers` / `nlTopScorers` | `https://www.nationalleague.ch/api/player/topscorer` | — | `take`, `season`, `phase` | `parse_nationalleague_player_stats` | — |

### Returns — `nl_current_games` / `nlCurrentGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `home_team_short_name` | character | Home team abbreviation (e.g. HCD) |
| `home_team_name` | character | Home team display name |
| `away_team_short_name` | character | Away team abbreviation |
| `away_team_name` | character | Away team display name |
| `home_team_id` | integer | Home team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `away_team_id` | integer | Away team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `vimeo_video_id` | integer | Full-game video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `date` | character | Scheduled start, ISO 8601 with UTC offset |
| `status` | character | Game state: finished, canceled, beforeStartOfPlay (others appear live) |
| `base_status` | character | Coarse game state; equal to status in every sampled game |
| `home_team_result` | integer | Home team goals (final or current score; 0 before the game) |
| `away_team_result` | integer | Away team goals (final or current score; 0 before the game) |
| `is_overtime` | logical | Game went to overtime |
| `is_shootout` | logical | Game went to a shootout |
| `highlight_vimeo_video_id` | integer | Highlights video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `has_highlight` | logical | A highlight video exists |
| `is_current` | logical | Game belongs to the current game day |
| `is_current_for_team` | logical | Game is the team's current game (team-scoped views) |
| `tv_partner` | character | Broadcaster logo image URLs |
| `spectators` | integer | Attendance (Int64; the API sends a digit string). |
| `has_my_sports` | logical | Broadcast on MySports |
| `referees` | character | Officials as '#\<number\> \<name\>' strings (referees and linesmen; one entry in some games); unobserved: null, absent or empty in every sampled row |
| `is_exhibition` | logical | Exhibition game, not NL competition (competition code other than 1105) |
| `home_team_coach` | character | Home head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `away_team_coach` | character | Away head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `game_time` | integer | Elapsed game minutes; 0 on every game in the season lists, 60 in a finished game's overview |
| `show_game_time` | logical | App flag: show gameTime |
| `arena` | character | Name of the arena the game is played in |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_game_overview` / `nlGameOverview`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `home_team_short_name` | character | Home team abbreviation (e.g. HCD) |
| `home_team_name` | character | Home team display name |
| `away_team_short_name` | character | Away team abbreviation |
| `away_team_name` | character | Away team display name |
| `home_team_id` | integer | Home team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `away_team_id` | integer | Away team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `vimeo_video_id` | integer | Full-game video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `date` | character | Scheduled start, ISO 8601 with UTC offset |
| `status` | character | Game state: finished, canceled, beforeStartOfPlay (others appear live) |
| `base_status` | character | Coarse game state; equal to status in every sampled game |
| `home_team_result` | integer | Home team goals (final or current score; 0 before the game) |
| `away_team_result` | integer | Away team goals (final or current score; 0 before the game) |
| `is_overtime` | logical | Game went to overtime |
| `is_shootout` | logical | Game went to a shootout |
| `highlight_vimeo_video_id` | integer | Highlights video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `has_highlight` | logical | A highlight video exists |
| `is_current` | logical | Game belongs to the current game day |
| `is_current_for_team` | logical | Game is the team's current game (team-scoped views) |
| `tv_partner` | character | Broadcaster logo image URLs |
| `spectators` | integer | Attendance (Int64; the API sends a digit string). |
| `has_my_sports` | logical | Broadcast on MySports |
| `referees` | character | Officials as '#\<number\> \<name\>' strings (referees and linesmen; one entry in some games) |
| `is_exhibition` | logical | Exhibition game, not NL competition (competition code other than 1105) |
| `home_team_coach` | character | Home head coach name; filled in a game's `overview`, null in the season lists |
| `away_team_coach` | character | Away head coach name; filled in a game's `overview`, null in the season lists |
| `game_time` | integer | Elapsed game minutes; 0 on every game in the season lists, 60 in a finished game's overview |
| `show_game_time` | logical | App flag: show gameTime |
| `arena` | character | Name of the arena the game is played in |
| `home_team_first_result` | integer | Home goals in the 1st period |
| `away_team_first_result` | integer | Away goals in the 1st period |
| `home_team_second_result` | integer | Home goals in the 2nd period |
| `away_team_second_result` | integer | Away goals in the 2nd period |
| `home_team_third_result` | integer | Home goals in the 3rd period |
| `away_team_third_result` | integer | Away goals in the 3rd period |
| `home_team_overtime_result` | integer | Home overtime goals, all overtime periods |
| `away_team_overtime_result` | integer | Away overtime goals, all overtime periods |
| `home_team_overtime1_result` | integer | Home goals in overtime period 1 (playoff games can have several) |
| `away_team_overtime1_result` | integer | Away goals in overtime period 1 |
| `home_team_overtime2_result` | integer | Home goals in overtime period 2 |
| `away_team_overtime2_result` | integer | Away goals in overtime period 2 |
| `home_team_overtime3_result` | integer | Home goals in overtime period 3 |
| `away_team_overtime3_result` | integer | Away goals in overtime period 3 |
| `home_team_shootout_result` | integer | Home shootout goals |
| `away_team_shootout_result` | integer | Away shootout goals |
| `home_aggregated_score` | character | Home aggregate over a two-legged tie; unobserved: null or empty in every sampled row |
| `away_aggregated_score` | character | Away aggregate over a two-legged tie; unobserved: null or empty in every sampled row |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_lineups` / `nlLineups`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `team_side` | character | home or away: the side of the team this row belongs to. |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `unit` | character | Lineup group: goalkeeper, or the line number 1-4 as a string. |
| `player_id` | integer | SIHF license number (Int64; e.g. 305519 = Tobias Geisser). Joins the sihf family's player_id and every SIHF *LicenceNr. |
| `position` | character | goalkeeper, defender or forwarder (sic) |
| `line` | integer | Line number, an integer (goalkeepers 1-2 = first / backup) |
| `first_name` | character | First (given) name of the player |
| `last_name` | character | Last (family) name of the player |
| `number` | character | Sweater number, a string |
| `is_topscorer` | logical | Wears the team's PostFinance Top Scorer jersey |
| `is_captain` | logical | Whether the player is the team captain |
| `first_goalkeeper` | logical | Starting goaltender |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_pbp` / `nlPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `event_index` | integer | 1-based position of the event in the game's timeline. |
| `team_side` | character | home or away: the side of the team this row belongs to. |
| `game_seconds` | integer | Elapsed game time of the event in seconds, from the MMSS `time` (822 = 8:22 -\> 502). |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `home_team` | logical | Event belongs to the home team |
| `time` | character | Game clock elapsed as an MMSS string without separator ('822' = 8:22, '5954' = 59:54) |
| `video_time` | integer | Seconds into the game video; 0 when there is no clip |
| `video_vimeo_id` | integer | Clip of this event. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `action` | character | Event type: goal, foul (penalty), in / out (goaltender enters / leaves), revokedGoal |
| `foul_type` | integer | SIHF penalty code (116-125 in the sample); 0 on non-penalty events |
| `foul_minutes` | integer | Penalty minutes; 0 on non-penalty events |
| `player_first_name` | character | Shooter's first name, from the game's lineup. |
| `player_last_name` | character | Shooter's last name, from the game's lineup. |
| `player_number` | character | Shooter's sweater number, from the game's lineup (a string). |
| `player_total` | integer | Scorer's goals this season including this one; 0 on non-goal events |
| `period` | integer | Period number, an integer (the parent `third` is a string) |
| `overtime` | integer | Overtime period number; 0 in regulation |
| `goal_situation` | character | Goal kind; 'normal' on every sampled event |
| `home_team_result` | integer | Home score after the event |
| `away_team_result` | integer | Away score after the event |
| `assist1_first_name` | character | First assist: first name |
| `assist1_last_name` | character | First assist: last name |
| `assist1_number` | character | First assist: sweater number, a string |
| `assist1_total` | integer | First assister's assists this season including this one |
| `assist2_first_name` | character | Second assist: first name |
| `assist2_last_name` | character | Second assist: last name |
| `assist2_number` | character | Second assist: sweater number, a string |
| `assist2_total` | integer | Second assister's assists this season including this one |
| `situation` | character | Goal tags, comma-separated: EQ (even strength), PP1 (power play), GWG (game-winning goal); null on non-goals |
| `revoked_goal_type` | integer | Revoked-goal category code (1 on every sampled event) |
| `revoked_goal_sub_type` | integer | Revoked-goal reason code (1 on the revoked goal, 0 elsewhere) |
| `review_successful` | character | Video-review outcome; unobserved: null or empty in every sampled row |
| `review_goal_counts` | logical | Goal stood after review |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_player_box` / `nlPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `team_side` | character | home or away: the side of the team this row belongs to. |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `player_id` | integer | SIHF license number (Int64; e.g. 305519 = Tobias Geisser). Joins the sihf family's player_id and every SIHF *LicenceNr. |
| `number` | character | Sweater number, a string |
| `first_name` | character | First (given) name of the player |
| `last_name` | character | Last (family) name of the player |
| `short_name` | character | Initial and last name, e.g. 'S. Aeschlimann' |
| `name` | character | First and last name |
| `position` | character | goalkeeper, defender or forwarder (sic) |
| `fow` | integer | Number of faceoffs won |
| `fol` | integer | Number of faceoffs lost |
| `sog` | integer | Number of shots on goal |
| `shm` | integer | Shots that missed the net |
| `shp` | integer | Shots that hit the post |
| `shb` | integer | Own shots blocked by an opponent |
| `bks` | integer | Opponent shots blocked |
| `toi` | integer | Time on ice, seconds |
| `toi_eq` | integer | Even-strength time on ice, seconds |
| `toi_pp` | integer | Power-play time on ice, seconds |
| `toi_pk` | integer | Shorthanded time on ice, seconds |
| `pim` | integer | Penalty minutes |
| `g` | integer | Number of goals scored |
| `a1` | integer | First (primary) assists credited |
| `a2` | integer | Second (secondary) assists credited |
| `pl` | integer | Plus count: on ice for an even-strength or shorthanded goal for |
| `mi` | integer | Minus count: on ice for a goal against |
| `mip` | integer | Goaltender time played, hundredths of a minute (6000 = 60:00; = seconds / 0.6) |
| `ga` | integer | Goals against: number of goals conceded |
| `svs` | integer | Number of saves made by the goaltender |
| `sa` | integer | Shots on goal against |
| `gaa` | numeric | Goals-against average; 0 in every sampled row, even for goaltenders who conceded |
| `save_percentage` | numeric | Save percentage, 0-100 |
| `faceoffs` | integer | Faceoffs taken (upstream `fo`: fow + fol). Not penalties. |
| `faceoffs_percentage` | numeric | Faceoff win percentage (upstream `foPercentage`); -1 without faceoffs. |
| `a` | integer | Assists (a1 + a2) |
| `pts` | integer | Points (goals + assists) |
| `pl_mi` | integer | Plus/minus (pl - mi) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_player_season` / `nlPlayerSeason`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | SIHF license number (Int64; e.g. 305519 = Tobias Geisser). Joins the sihf family's player_id and every SIHF *LicenceNr. |
| `first_name` | character | First (given) name of the player |
| `last_name` | character | Last (family) name of the player |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `team_short_name` | character | Team abbreviation |
| `team_name` | character | Team name as the league app displays it |
| `number` | character | Sweater number, a string |
| `position` | character | goalkeeper, defender or forwarder (sic); one of 502 rows in the full 2026 body has the integer 0 |
| `topscorer_points` | integer | PostFinance Top Scorer game score (an app fantasy rating, not on-ice points) |
| `topscorer_point_average` | numeric | PostFinance Top Scorer game score per game |
| `topscorer_market_value` | integer | PostFinance Top Scorer game market value |
| `topscorer_market_value_trend` | integer | Market-value trend: 1 up, 0 flat, -1 down |
| `topscorer_amount` | integer | CHF amount credited to the team's Top Scorer jersey holder (non-zero for 14 players, one per team) |
| `is_topscorer` | logical | Wears the team's PostFinance Top Scorer jersey (one per team) |
| `nationality` | character | Nationality; unobserved: null or empty in every sampled row |
| `birth` | character | Date of birth, YYYY-MM-DD |
| `height` | integer | Height; unobserved: null or empty in every sampled row |
| `weight` | integer | Weight; unobserved: null or empty in every sampled row |
| `hand` | character | Shooting or catching hand; unobserved: null or empty in every sampled row |
| `lcrid` | integer | Not determined (small integer, 0-4 in 2026) |
| `noc` | integer | Not determined (small integer, 0-2 in 2026) |
| `gp` | integer | Number of games played |
| `g` | integer | Number of goals scored |
| `a1` | integer | First (primary) assists credited |
| `a2` | integer | Second (secondary) assists credited |
| `penalties` | integer | Penalties taken (upstream `fo`: fo2 + fo5 + fo10 + gm + mp). Not faceoffs: see face_offs / fot. |
| `pim` | integer | Penalty minutes |
| `geq` | integer | Even-strength goals |
| `gpp` | integer | Power-play goals |
| `gpk` | integer | Shorthanded goals |
| `gwg` | integer | Game-winning goals |
| `ps` | integer | Shootout shots taken |
| `pg` | integer | Not determined; 0 on every 2026 row |
| `pl` | integer | Plus count: on ice for an even-strength or shorthanded goal for |
| `mi` | integer | Minus count: on ice for a goal against |
| `toi` | integer | Time on ice, seconds |
| `toi_eq` | integer | Even-strength time on ice, seconds |
| `toipp` | integer | Power-play time on ice, seconds (lower-case pp, unlike the box score's toiPp) |
| `toi_pk` | integer | Shorthanded time on ice, seconds |
| `sog` | integer | Number of shots on goal |
| `shm` | integer | Shots that missed the net |
| `shp` | integer | Shots that hit the post |
| `shb` | integer | Own shots blocked by an opponent |
| `bks` | integer | Opponent shots blocked |
| `fow` | integer | Number of faceoffs won |
| `fol` | integer | Number of faceoffs lost |
| `shi` | integer | Number of shifts played |
| `gwgk` | integer | Not determined; 0 on every 2026 row |
| `gw` | integer | Goaltender wins (incl. overtime and shootout) |
| `gl` | integer | Goaltender losses (incl. overtime and shootout) |
| `fk` | integer | Games started in goal (inferred: fk \<= gp; 42 of 44 for the 2026 games-played leader) |
| `ga` | integer | Goals against: number of goals conceded |
| `sa` | integer | Shots on goal against |
| `svs` | integer | Number of saves made by the goaltender |
| `so` | integer | Number of shutouts (games without a goal conceded) |
| `mip` | integer | Goaltender time played, hundredths of a minute (6000 = 60:00; = seconds / 0.6) |
| `assists` | integer | Assists (a1 + a2; verified on every 2026 row) |
| `points` | integer | Points (g + assists; verified) |
| `goal_efficiency` | numeric | Shooting percentage, 100 * g / sog (verified); -1 with no shots |
| `save_percentage` | numeric | Save percentage, 0-100 |
| `face_offs_percentage` | numeric | Faceoff win percentage, 0-100; -1 with no faceoffs |
| `face_offs` | integer | Faceoffs taken (fow + fol; verified) |
| `is_captain` | logical | Whether the player is the team captain |
| `first_goalkeeper` | logical | Team's first-choice goaltender |
| `ga_per_game` | numeric | Goals against per game (ga / gp; verified) |
| `points_per_game` | numeric | Points per game |
| `svs_per_game` | numeric | Goaltender saves per game played |
| `bks_per_game` | numeric | Blocked shots per game |
| `sog_per_game` | numeric | Shots on goal per game |
| `shm_per_game` | numeric | Missed shots per game |
| `shp_per_game` | numeric | Post hits per game |
| `fow_per_game` | numeric | Faceoffs won per game |
| `fol_per_game` | numeric | Faceoffs lost per game |
| `toi_eq_per_game` | numeric | Even-strength time on ice per game, seconds |
| `toi_pp_per_game` | numeric | Power-play time on ice per game, seconds |
| `toi_pk_per_game` | numeric | Shorthanded time on ice per game, seconds |
| `face_offs_per_game_percentage` | numeric | Not determined; 0 on the sampled rows |
| `toi_average` | numeric | Time on ice per game, seconds |
| `plus_minus` | integer | Plus/minus (pl - mi; verified) |
| `tgs` | integer | Team's total game time, seconds (about 3600 per game incl. overtime) |
| `sep` | integer | Goaltender time played, seconds |
| `toi_percentage` | numeric | Share of the team's game time in goal, 100 * sep / tgs (verified) |
| `gwit` | integer | Wins in regulation time (gw = gwit + overtime/shootout wins; verified) |
| `glit` | integer | Losses in regulation time (gl = glit + overtime/shootout losses; verified) |
| `sag` | integer | Shots on goal against that were saved (= svs on every 2026 goaltender row) |
| `sago` | integer | Shots on goal against that went in (= ga on every 2026 goaltender row) |
| `sam` | integer | Shots against that missed the net |
| `sap` | integer | Shots against that hit the post |
| `sab` | integer | Shots against that were blocked |
| `saslot` | integer | Slot shots against |
| `sagoslot` | integer | Slot shots against that went in |
| `aeq` | integer | Even-strength assists |
| `app` | integer | Power-play assists |
| `apk` | integer | Shorthanded assists |
| `ha` | integer | Hat tricks (inferred; at most 2 in 2026) |
| `fo2` | integer | Minor (2-minute) penalties |
| `fo5` | integer | Major (5-minute) penalties |
| `fo10` | integer | 10-minute misconducts |
| `gm` | integer | Game misconducts |
| `mp` | integer | Match penalties |
| `pm` | integer | Not determined; 0 on every 2026 row |
| `pwg` | integer | Not determined; 0 on every 2026 row |
| `sgo` | integer | Not determined. Equals gff + gfd on every team row; skater values are close to but not always g |
| `fowoz` | integer | Offensive-zone faceoffs won |
| `fownz` | integer | Neutral-zone faceoffs won |
| `fowdz` | integer | Defensive-zone faceoffs won |
| `foloz` | integer | Offensive-zone faceoffs lost |
| `folnz` | integer | Neutral-zone faceoffs lost |
| `foldz` | integer | Defensive-zone faceoffs lost |
| `psg` | integer | Goals scored in shootouts |
| `pssvs` | integer | Saves made in shootouts |
| `got` | integer | Overtime goals (a subset of g) |
| `ot_rank` | integer | Overtime-scoring rank; 0 on the 2026 rows (filled in 2027) |
| `ot_g` | integer | Overtime goals in the overtime table; 0 on every 2026 row |
| `ot_a1` | integer | Overtime first assists; 0 on every 2026 row |
| `ot_a2` | integer | Overtime second assists; 0 on every 2026 row |
| `ot_toi` | integer | Overtime time on ice, seconds; 0 on every 2026 row |
| `ot_a` | integer | Overtime assists; 0 on every 2026 row |
| `ot_p` | integer | Overtime points; 0 on every 2026 row |
| `psgwg` | integer | Game-deciding shootout goals; 0 on every 2026 row |
| `sogslot` | integer | Shots on goal from the slot |
| `pswg` | integer | Shootout winners (inferred) |
| `toishi` | numeric | Time on ice per shift, seconds |
| `shigp` | numeric | Shifts per game |
| `saslotgp` | numeric | Slot shots against per game |
| `samgp` | numeric | Missed shots against per game |
| `sapgp` | numeric | Post hits against per game |
| `svs_pslot` | numeric | Slot save percentage, 100 * (saslot - sagoslot) / saslot |
| `sa_per_game` | numeric | Shots on goal against per game |
| `otw` | integer | Goaltender overtime or shootout wins |
| `otl` | integer | Goaltender overtime or shootout losses |
| `fopoz` | numeric | Offensive-zone faceoff win percentage, 0-100 |
| `fopnz` | numeric | Neutral-zone faceoff win percentage, 0-100 |
| `fopdz` | numeric | Defensive-zone faceoff win percentage, 0-100 |
| `fot` | integer | Faceoffs taken (fow + fol) |
| `fogp` | numeric | Faceoffs taken per game |
| `psm` | integer | Shootout misses (inferred; ps = psg + psm fails for 67 of 447 skaters) |
| `ps_percentage` | numeric | Shootout success percentage, 0-100 |
| `gw_shutout` | integer | Not determined; equals gw on goaltender rows |
| `sogslot_per_game` | numeric | Slot shots on goal per game |
| `psag` | integer | Shootout goals against (equals ps on goaltender rows) |
| `pssvs_percentage` | numeric | Shootout save percentage, 0-100; -1 with no shootout shots faced |
| `show_rank` | logical | App flag: show the row's rank |
| `chf` | integer | CHF credited for the player's points: 300 * points on every 2026 row (PostFinance youth-fund scheme; inferred) |
| `team_stats` | character | Per-team split for a player who changed teams; unobserved: null or empty in every sampled row |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_player_stats` / `nlPlayerStats`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | SIHF license number (Int64; e.g. 305519 = Tobias Geisser). Joins the sihf family's player_id and every SIHF *LicenceNr. |
| `first_name` | character | First (given) name of the player |
| `last_name` | character | Last (family) name of the player |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `team_short_name` | character | Team abbreviation |
| `team_name` | character | Team name as the league app displays it |
| `number` | character | Sweater number, a string |
| `position` | character | goalkeeper, defender or forwarder (sic); one of 502 rows in the full 2026 body has the integer 0 |
| `topscorer_points` | integer | PostFinance Top Scorer game score (an app fantasy rating, not on-ice points) |
| `topscorer_point_average` | numeric | PostFinance Top Scorer game score per game |
| `topscorer_market_value` | integer | PostFinance Top Scorer game market value |
| `topscorer_market_value_trend` | integer | Market-value trend: 1 up, 0 flat, -1 down |
| `topscorer_amount` | integer | CHF amount credited to the team's Top Scorer jersey holder (non-zero for 14 players, one per team) |
| `is_topscorer` | logical | Wears the team's PostFinance Top Scorer jersey (one per team) |
| `nationality` | character | Nationality; unobserved: null or empty in every sampled row |
| `birth` | character | Date of birth, YYYY-MM-DD |
| `height` | integer | Height; unobserved: null or empty in every sampled row |
| `weight` | integer | Weight; unobserved: null or empty in every sampled row |
| `hand` | character | Shooting or catching hand; unobserved: null or empty in every sampled row |
| `lcrid` | integer | Not determined (small integer, 0-4 in 2026) |
| `noc` | integer | Not determined (small integer, 0-2 in 2026) |
| `gp` | integer | Number of games played |
| `g` | integer | Number of goals scored |
| `a1` | integer | First (primary) assists credited |
| `a2` | integer | Second (secondary) assists credited |
| `penalties` | integer | Penalties taken (upstream `fo`: fo2 + fo5 + fo10 + gm + mp). Not faceoffs: see face_offs / fot. |
| `pim` | integer | Penalty minutes |
| `geq` | integer | Even-strength goals |
| `gpp` | integer | Power-play goals |
| `gpk` | integer | Shorthanded goals |
| `gwg` | integer | Game-winning goals |
| `ps` | integer | Shootout shots taken |
| `pg` | integer | Not determined; 0 on every 2026 row |
| `pl` | integer | Plus count: on ice for an even-strength or shorthanded goal for |
| `mi` | integer | Minus count: on ice for a goal against |
| `toi` | integer | Time on ice, seconds |
| `toi_eq` | integer | Even-strength time on ice, seconds |
| `toipp` | integer | Power-play time on ice, seconds (lower-case pp, unlike the box score's toiPp) |
| `toi_pk` | integer | Shorthanded time on ice, seconds |
| `sog` | integer | Number of shots on goal |
| `shm` | integer | Shots that missed the net |
| `shp` | integer | Shots that hit the post |
| `shb` | integer | Own shots blocked by an opponent |
| `bks` | integer | Opponent shots blocked |
| `fow` | integer | Number of faceoffs won |
| `fol` | integer | Number of faceoffs lost |
| `shi` | integer | Number of shifts played |
| `gwgk` | integer | Not determined; 0 on every 2026 row |
| `gw` | integer | Goaltender wins (incl. overtime and shootout) |
| `gl` | integer | Goaltender losses (incl. overtime and shootout) |
| `fk` | integer | Games started in goal (inferred: fk \<= gp; 42 of 44 for the 2026 games-played leader) |
| `ga` | integer | Goals against: number of goals conceded |
| `sa` | integer | Shots on goal against |
| `svs` | integer | Number of saves made by the goaltender |
| `so` | integer | Number of shutouts (games without a goal conceded) |
| `mip` | integer | Goaltender time played, hundredths of a minute (6000 = 60:00; = seconds / 0.6) |
| `assists` | integer | Assists (a1 + a2; verified on every 2026 row) |
| `points` | integer | Points (g + assists; verified) |
| `goal_efficiency` | numeric | Shooting percentage, 100 * g / sog (verified); -1 with no shots |
| `save_percentage` | numeric | Save percentage, 0-100 |
| `face_offs_percentage` | numeric | Faceoff win percentage, 0-100; -1 with no faceoffs |
| `face_offs` | integer | Faceoffs taken (fow + fol; verified) |
| `is_captain` | logical | Whether the player is the team captain |
| `first_goalkeeper` | logical | Team's first-choice goaltender |
| `ga_per_game` | numeric | Goals against per game (ga / gp; verified) |
| `points_per_game` | numeric | Points per game |
| `svs_per_game` | numeric | Goaltender saves per game played |
| `bks_per_game` | numeric | Blocked shots per game |
| `sog_per_game` | numeric | Shots on goal per game |
| `shm_per_game` | numeric | Missed shots per game |
| `shp_per_game` | numeric | Post hits per game |
| `fow_per_game` | numeric | Faceoffs won per game |
| `fol_per_game` | numeric | Faceoffs lost per game |
| `toi_eq_per_game` | numeric | Even-strength time on ice per game, seconds |
| `toi_pp_per_game` | numeric | Power-play time on ice per game, seconds |
| `toi_pk_per_game` | numeric | Shorthanded time on ice per game, seconds |
| `face_offs_per_game_percentage` | numeric | Not determined; 0 on the sampled rows |
| `toi_average` | numeric | Time on ice per game, seconds |
| `plus_minus` | integer | Plus/minus (pl - mi; verified) |
| `tgs` | integer | Team's total game time, seconds (about 3600 per game incl. overtime) |
| `sep` | integer | Goaltender time played, seconds |
| `toi_percentage` | numeric | Share of the team's game time in goal, 100 * sep / tgs (verified) |
| `gwit` | integer | Wins in regulation time (gw = gwit + overtime/shootout wins; verified) |
| `glit` | integer | Losses in regulation time (gl = glit + overtime/shootout losses; verified) |
| `sag` | integer | Shots on goal against that were saved (= svs on every 2026 goaltender row) |
| `sago` | integer | Shots on goal against that went in (= ga on every 2026 goaltender row) |
| `sam` | integer | Shots against that missed the net |
| `sap` | integer | Shots against that hit the post |
| `sab` | integer | Shots against that were blocked |
| `saslot` | integer | Slot shots against |
| `sagoslot` | integer | Slot shots against that went in |
| `aeq` | integer | Even-strength assists |
| `app` | integer | Power-play assists |
| `apk` | integer | Shorthanded assists |
| `ha` | integer | Hat tricks (inferred; at most 2 in 2026) |
| `fo2` | integer | Minor (2-minute) penalties |
| `fo5` | integer | Major (5-minute) penalties |
| `fo10` | integer | 10-minute misconducts |
| `gm` | integer | Game misconducts |
| `mp` | integer | Match penalties |
| `pm` | integer | Not determined; 0 on every 2026 row |
| `pwg` | integer | Not determined; 0 on every 2026 row |
| `sgo` | integer | Not determined. Equals gff + gfd on every team row; skater values are close to but not always g |
| `fowoz` | integer | Offensive-zone faceoffs won |
| `fownz` | integer | Neutral-zone faceoffs won |
| `fowdz` | integer | Defensive-zone faceoffs won |
| `foloz` | integer | Offensive-zone faceoffs lost |
| `folnz` | integer | Neutral-zone faceoffs lost |
| `foldz` | integer | Defensive-zone faceoffs lost |
| `psg` | integer | Goals scored in shootouts |
| `pssvs` | integer | Saves made in shootouts |
| `got` | integer | Overtime goals (a subset of g) |
| `ot_rank` | integer | Overtime-scoring rank; 0 on the 2026 rows (filled in 2027) |
| `ot_g` | integer | Overtime goals in the overtime table; 0 on every 2026 row |
| `ot_a1` | integer | Overtime first assists; 0 on every 2026 row |
| `ot_a2` | integer | Overtime second assists; 0 on every 2026 row |
| `ot_toi` | integer | Overtime time on ice, seconds; 0 on every 2026 row |
| `ot_a` | integer | Overtime assists; 0 on every 2026 row |
| `ot_p` | integer | Overtime points; 0 on every 2026 row |
| `psgwg` | integer | Game-deciding shootout goals; 0 on every 2026 row |
| `sogslot` | integer | Shots on goal from the slot |
| `pswg` | integer | Shootout winners (inferred) |
| `toishi` | numeric | Time on ice per shift, seconds |
| `shigp` | numeric | Shifts per game |
| `saslotgp` | numeric | Slot shots against per game |
| `samgp` | numeric | Missed shots against per game |
| `sapgp` | numeric | Post hits against per game |
| `svs_pslot` | numeric | Slot save percentage, 100 * (saslot - sagoslot) / saslot |
| `sa_per_game` | numeric | Shots on goal against per game |
| `otw` | integer | Goaltender overtime or shootout wins |
| `otl` | integer | Goaltender overtime or shootout losses |
| `fopoz` | numeric | Offensive-zone faceoff win percentage, 0-100 |
| `fopnz` | numeric | Neutral-zone faceoff win percentage, 0-100 |
| `fopdz` | numeric | Defensive-zone faceoff win percentage, 0-100 |
| `fot` | integer | Faceoffs taken (fow + fol) |
| `fogp` | numeric | Faceoffs taken per game |
| `psm` | integer | Shootout misses (inferred; ps = psg + psm fails for 67 of 447 skaters) |
| `ps_percentage` | numeric | Shootout success percentage, 0-100 |
| `gw_shutout` | integer | Not determined; equals gw on goaltender rows |
| `sogslot_per_game` | numeric | Slot shots on goal per game |
| `psag` | integer | Shootout goals against (equals ps on goaltender rows) |
| `pssvs_percentage` | numeric | Shootout save percentage, 0-100; -1 with no shootout shots faced |
| `show_rank` | logical | App flag: show the row's rank |
| `chf` | integer | CHF credited for the player's points: 300 * points on every 2026 row (PostFinance youth-fund scheme; inferred) |
| `team_stats` | character | Per-team split for a player who changed teams; unobserved: null or empty in every sampled row |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_playoffs` / `nlPlayoffs`

| col_name | type | description |
|---|---|---|
| `series_group` | integer | Series number within the round (1 = first pairing; 0 seen in playouts) |
| `series_home_team_short_name` | character | Abbreviation of the team with home ice |
| `series_away_team_short_name` | character | Abbreviation of the other team |
| `series_home_team_id` | integer | Team with home ice in the series. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `series_away_team_id` | integer | The other team in the series. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `series_home_team_result` | integer | Series wins of the team with home ice |
| `series_away_team_result` | integer | Series wins of the other team |
| `series_best_of` | integer | Series length in games (7; 2 in the play-in) |
| `series_title` | character | Series length label, e.g. 'Best of 7' |
| `round` | character | Round key: final, semifinal, quarterfinal, playIn (/playoffs); leagueQualifications, playoutFinal (/playouts) |
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `home_team_short_name` | character | Home team abbreviation (e.g. HCD) |
| `home_team_name` | character | Home team display name |
| `away_team_short_name` | character | Away team abbreviation |
| `away_team_name` | character | Away team display name |
| `home_team_id` | integer | Home team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `away_team_id` | integer | Away team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `vimeo_video_id` | integer | Full-game video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `date` | character | Scheduled start, ISO 8601 with UTC offset |
| `status` | character | Game state: finished, canceled, beforeStartOfPlay (others appear live) |
| `base_status` | character | Coarse game state; equal to status in every sampled game |
| `home_team_result` | integer | Home team goals (final or current score; 0 before the game) |
| `away_team_result` | integer | Away team goals (final or current score; 0 before the game) |
| `is_overtime` | logical | Game went to overtime |
| `is_shootout` | logical | Game went to a shootout |
| `highlight_vimeo_video_id` | integer | Highlights video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `has_highlight` | logical | A highlight video exists |
| `is_current` | logical | Game belongs to the current game day |
| `is_current_for_team` | logical | Game is the team's current game (team-scoped views) |
| `tv_partner` | character | Broadcaster logo image URLs |
| `spectators` | integer | Attendance (Int64; the API sends a digit string). |
| `has_my_sports` | logical | Broadcast on MySports |
| `referees` | character | Officials as '#\<number\> \<name\>' strings (referees and linesmen; one entry in some games) |
| `is_exhibition` | logical | Exhibition game, not NL competition (competition code other than 1105) |
| `home_team_coach` | character | Home head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `away_team_coach` | character | Away head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `game_time` | integer | Elapsed game minutes; 0 on every game in the season lists, 60 in a finished game's overview |
| `show_game_time` | logical | App flag: show gameTime |
| `arena` | character | Name of the arena the game is played in |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_playouts` / `nlPlayouts`

| col_name | type | description |
|---|---|---|
| `series_group` | integer | Series number within the round (1 = first pairing; 0 seen in playouts) |
| `series_home_team_short_name` | character | Abbreviation of the team with home ice |
| `series_away_team_short_name` | character | Abbreviation of the other team |
| `series_home_team_id` | integer | Team with home ice in the series. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `series_away_team_id` | integer | The other team in the series. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `series_home_team_result` | integer | Series wins of the team with home ice |
| `series_away_team_result` | integer | Series wins of the other team |
| `series_best_of` | integer | Series length in games (7; 2 in the play-in) |
| `series_title` | character | Series length label, e.g. 'Best of 7' |
| `round` | character | Round key: final, semifinal, quarterfinal, playIn (/playoffs); leagueQualifications, playoutFinal (/playouts) |
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `home_team_short_name` | character | Home team abbreviation (e.g. HCD) |
| `home_team_name` | character | Home team display name |
| `away_team_short_name` | character | Away team abbreviation |
| `away_team_name` | character | Away team display name |
| `home_team_id` | integer | Home team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `away_team_id` | integer | Away team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `vimeo_video_id` | integer | Full-game video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `date` | character | Scheduled start, ISO 8601 with UTC offset |
| `status` | character | Game state: finished, canceled, beforeStartOfPlay (others appear live) |
| `base_status` | character | Coarse game state; equal to status in every sampled game |
| `home_team_result` | integer | Home team goals (final or current score; 0 before the game) |
| `away_team_result` | integer | Away team goals (final or current score; 0 before the game) |
| `is_overtime` | logical | Game went to overtime |
| `is_shootout` | logical | Game went to a shootout |
| `highlight_vimeo_video_id` | integer | Highlights video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `has_highlight` | logical | A highlight video exists |
| `is_current` | logical | Game belongs to the current game day |
| `is_current_for_team` | logical | Game is the team's current game (team-scoped views) |
| `tv_partner` | character | Broadcaster logo image URLs |
| `spectators` | integer | Attendance (Int64; the API sends a digit string). |
| `has_my_sports` | logical | Broadcast on MySports |
| `referees` | character | Officials as '#\<number\> \<name\>' strings (referees and linesmen; one entry in some games) |
| `is_exhibition` | logical | Exhibition game, not NL competition (competition code other than 1105) |
| `home_team_coach` | character | Home head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `away_team_coach` | character | Away head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `game_time` | integer | Elapsed game minutes; 0 on every game in the season lists, 60 in a finished game's overview |
| `show_game_time` | logical | App flag: show gameTime |
| `arena` | character | Name of the arena the game is played in |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_schedule` / `nlSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `home_team_short_name` | character | Home team abbreviation (e.g. HCD) |
| `home_team_name` | character | Home team display name |
| `away_team_short_name` | character | Away team abbreviation |
| `away_team_name` | character | Away team display name |
| `home_team_id` | integer | Home team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `away_team_id` | integer | Away team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `vimeo_video_id` | integer | Full-game video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `date` | character | Scheduled start, ISO 8601 with UTC offset |
| `status` | character | Game state: finished, canceled, beforeStartOfPlay (others appear live) |
| `base_status` | character | Coarse game state; equal to status in every sampled game |
| `home_team_result` | integer | Home team goals (final or current score; 0 before the game) |
| `away_team_result` | integer | Away team goals (final or current score; 0 before the game) |
| `is_overtime` | logical | Game went to overtime |
| `is_shootout` | logical | Game went to a shootout |
| `highlight_vimeo_video_id` | integer | Highlights video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `has_highlight` | logical | A highlight video exists |
| `is_current` | logical | Game belongs to the current game day |
| `is_current_for_team` | logical | Game is the team's current game (team-scoped views) |
| `tv_partner` | character | Broadcaster logo image URLs; unobserved: null, absent or empty in every sampled row |
| `spectators` | integer | Attendance (Int64; the API sends a digit string). |
| `has_my_sports` | logical | Broadcast on MySports |
| `referees` | character | Officials as '#\<number\> \<name\>' strings (referees and linesmen; one entry in some games) |
| `is_exhibition` | logical | Exhibition game, not NL competition (competition code other than 1105) |
| `home_team_coach` | character | Home head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `away_team_coach` | character | Away head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `game_time` | integer | Elapsed game minutes; 0 on every game in the season lists, 60 in a finished game's overview |
| `show_game_time` | logical | App flag: show gameTime |
| `arena` | character | Name of the arena the game is played in |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_shots` / `nlShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `team_side` | character | home or away: the side of the team this row belongs to. |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `player_id` | integer | SIHF license number (Int64; e.g. 305519 = Tobias Geisser). Joins the sihf family's player_id and every SIHF *LicenceNr. |
| `player_number` | character | Shooter's sweater number, from the game's lineup (a string). |
| `player_first_name` | character | Shooter's first name, from the game's lineup. |
| `player_last_name` | character | Shooter's last name, from the game's lineup. |
| `period` | integer | Period number (1-3; overtime follows) |
| `time` | integer | Game clock elapsed in seconds (period 2 starts at 1200) |
| `strength` | character | Strength: EQ (even), PP (power play), PK (shorthanded) |
| `shot_type` | character | Outcome: SOG (saved shot on goal), MISS, POST, BLOCK, GOAL |
| `pos_x` | numeric | Across-ice position in meters, 0-30 (rink width). Both axes run in meters on a 30 x 60 m rink. |
| `pos_y` | numeric | Distance in meters from the end boards of the attacked end, 0-60 along the rink length. Shots are mirrored to one attacking end (inferred); above 30 is a shot from beyond center; the goal line is 4 m out. |
| `pos_x_percentage` | numeric | posX / 30 (verified on 475 shots) |
| `pos_y_percentage` | numeric | pos_y / 24, the depth of the app's zone drawing; above 1 for long shots. |
| `video_time` | integer | Seconds into the game video (= unix - unixStart; verified on 475 shots) |
| `xg` | numeric | Expected goals of this shot, 0-1. Non-zero from the 2023 season (one sampled game per season; 0 in the 2021 and 2022 games); always 0 on a BLOCK. |
| `xg_sum` | numeric | Running sum of this team's xg up to and including this shot |
| `unix` | integer | Wall-clock time of the shot, Unix epoch seconds |
| `unix_start` | integer | Wall-clock start of the game video, Unix epoch seconds |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_standings` / `nlStandings`

| col_name | type | description |
|---|---|---|
| `rank` | integer | Position of the team in the standings table |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `name` | character | Team name as the league app displays it |
| `short_name` | character | Team abbreviation |
| `streak` | character | Last results, most recent first: W or L |
| `gp` | integer | Number of games played |
| `gw` | integer | Wins, all kinds |
| `gwot` | integer | Overtime + shootout wins (gwo + gwpe) |
| `gwpe` | integer | Number of wins decided in a shootout |
| `gl` | integer | Losses, all kinds |
| `glot` | integer | Overtime + shootout losses (glo + glpe) |
| `glpe` | integer | Shootout losses |
| `po` | integer | Standings points: 3 per regulation win, 2 per overtime/shootout win, 1 per overtime/shootout loss (verified) |
| `g` | integer | Number of goals scored |
| `geq` | integer | Even-strength goals (geq + gpp + gpk can fall short of g) |
| `gpp` | integer | Power-play goals |
| `gpk` | integer | Shorthanded goals |
| `ga` | integer | Goals against: number of goals conceded |
| `gaeq` | integer | Even-strength goals against |
| `gapp` | integer | Shorthanded goals allowed on the power play |
| `gapk` | integer | Power-play goals allowed while shorthanded |
| `go` | integer | Goal difference, g - ga (verified) |
| `ppo` | integer | Power-play opportunities |
| `pks` | integer | Times shorthanded |
| `sog` | integer | Number of shots on goal |
| `penalties` | integer | Penalties taken (upstream `fo`: fo2 + fo5 + fo10 + gm + mp). Not faceoffs: see face_offs / fot. |
| `pim` | integer | Penalty minutes |
| `fow` | integer | Number of faceoffs won |
| `fol` | integer | Number of faceoffs lost |
| `shm` | integer | Shots that missed the net |
| `shp` | integer | Shots that hit the post |
| `shb` | integer | Own shots blocked by an opponent |
| `bks` | integer | Opponent shots blocked |
| `sa` | integer | Shots on goal against |
| `sam` | integer | Shots against that missed the net; 0 on every 2026 team row |
| `sap` | integer | Shots against that hit the post; 0 on every 2026 team row |
| `sab` | integer | Shots against that were blocked; 0 on every 2026 team row |
| `sort_order` | integer | App sort key; not the rank |
| `website` | character | Club website URL |
| `position_change` | character | Rank movement since the last round ('none' on every 2026 row) |
| `is_live` | logical | Team is playing now |
| `current_result` | integer | Team's goals in a live game; 0 otherwise |
| `current_opponent_result` | integer | Opponent's goals in a live game; 0 otherwise |
| `pos` | integer | Standings position (= rank on every 2026 row) |
| `hg` | integer | Home games played (gp / 2 on every 2026 row) |
| `gsow` | integer | Shootout wins; duplicate of gwpe (equal on every 2026 row) |
| `gfd` | integer | Goals by defenders |
| `gff` | integer | Goals by forwards |
| `gfi` | integer | Goals by import (non-Swiss-license) players (inferred; cf. the sihf/ teamGoalPosNation table) |
| `gasow` | integer | Shootout losses; duplicate of glpe (equal on every 2026 row) |
| `pp` | integer | Power-play time, seconds |
| `bp` | integer | Shorthanded (box-play) time, seconds |
| `fo2` | integer | Minor (2-minute) penalties |
| `fo5` | integer | Major (5-minute) penalties |
| `fo10` | integer | 10-minute misconducts |
| `gm` | integer | Game misconducts |
| `mp` | integer | Match penalties |
| `ps` | integer | Shootout attempts taken |
| `psg` | integer | Goals scored in shootouts |
| `psm` | integer | Shootout misses (ps = psg + psm on every 2026 team row) |
| `psa` | integer | Shootout shots faced (psga + pssvs) |
| `psga` | integer | Shootout goals against |
| `pssvs` | integer | Saves made in shootouts |
| `spec` | integer | Total home attendance |
| `cap` | integer | Total home arena capacity over the home games |
| `fowoz` | integer | Offensive-zone faceoffs won |
| `fownz` | integer | Neutral-zone faceoffs won |
| `fowdz` | integer | Defensive-zone faceoffs won |
| `foloz` | integer | Offensive-zone faceoffs lost |
| `folnz` | integer | Neutral-zone faceoffs lost |
| `foldz` | integer | Defensive-zone faceoffs lost |
| `sgo` | integer | Not determined. Equals gff + gfd on every team row; skater values are close to but not always g |
| `sslot` | integer | Shots from the slot |
| `sag` | integer | Shots on goal against that were saved; 0 on every 2026 team row (use sa) |
| `sago` | integer | Shots on goal against that went in; 0 on every 2026 team row (use ga) |
| `saslot` | integer | Slot shots against |
| `qualification_status` | character | Clinch marker ('none' on every 2026 row) |
| `is_qualified_chl` | logical | Qualified for the Champions Hockey League |
| `goal_efficiency` | numeric | Shooting percentage, 100 * g / sog (verified); -1 with no shots |
| `ppg_efficiency` | numeric | Power-play percentage, 100 * gpp / ppo (verified) |
| `ppggp` | numeric | Power-play goals per game |
| `ppopgp` | numeric | Power-play opportunities per game |
| `ppgp` | numeric | Power-play time per game, seconds |
| `gpg` | numeric | Goals scored per game played |
| `gagp` | numeric | Goals against per game |
| `gappgp` | numeric | Shorthanded goals against per game |
| `geqgp` | numeric | Even-strength goals per game |
| `gaeqgp` | numeric | Even-strength goals against per game |
| `bks_per_game` | numeric | Blocked shots per game |
| `pim_per_game` | numeric | Penalty minutes per game |
| `ps_percentage` | numeric | Shootout success percentage, 0-100 |
| `attendance` | integer | Average home attendance (spec / hg) |
| `capacity` | integer | Arena capacity (cap / hg) |
| `utilization` | numeric | Capacity utilization, 100 * spec / cap |
| `soggp` | numeric | Shots on goal per game |
| `sslotgp` | numeric | Slot shots per game |
| `shmgp` | numeric | Missed shots per game |
| `shpgp` | numeric | Post hits per game |
| `gpkgp` | numeric | Shorthanded goals per game |
| `pk_efficiency` | numeric | Penalty-kill percentage, 100 * (1 - gapk / pks) (verified) |
| `pksgp` | numeric | Times shorthanded per game |
| `gapkgp` | numeric | Power-play goals against per game |
| `bpgp` | numeric | Shorthanded time per game, seconds |
| `fot` | integer | Faceoffs taken (fow + fol) |
| `face_offs_percentage` | numeric | Faceoff win percentage, 0-100; -1 with no faceoffs |
| `fogp` | numeric | Faceoffs taken per game |
| `fowgp` | numeric | Faceoffs won per game |
| `folgp` | numeric | Faceoffs lost per game |
| `fopoz` | numeric | Offensive-zone faceoff win percentage, 0-100 |
| `fopnz` | numeric | Neutral-zone faceoff win percentage, 0-100 |
| `fopdz` | numeric | Defensive-zone faceoff win percentage, 0-100 |
| `sagp` | numeric | Shots on goal against per game |
| `saslotgp` | numeric | Slot shots against per game |
| `gffd` | integer | Goals by forwards and defenders (gff + gfd; verified) |
| `gffp` | numeric | Share of goals by forwards, 100 * gff / g |
| `gfdp` | numeric | Share of goals by defenders, 100 * gfd / g |
| `gfip` | numeric | Share of goals by import players, 100 * gfi / g |
| `pssvs_percentage` | numeric | Shootout save percentage, 0-100; -1 with no shootout shots faced |
| `pgp` | numeric | Standings points per game |
| `gwit` | integer | Wins in regulation time (gw = gwit + overtime/shootout wins; verified) |
| `gwo` | integer | Number of wins in overtime |
| `glit` | integer | Losses in regulation time (gl = glit + overtime/shootout losses; verified) |
| `glo` | integer | Overtime losses |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_team_info` / `nlTeamInfo`

| col_name | type | description |
|---|---|---|
| `name` | character | Club name from the club's CMS record |
| `cms_node_id` | integer | Umbraco CMS node id of the club page (Int64; not a team id). |
| `url_segment` | character | URL slug of the club page |
| `type` | character | CMS node kind ('Content') |
| `content_type` | character | CMS document type ('club') |
| `url` | character | Site path of the club page |
| `fields_grid` | character | Page layout blocks; unobserved: null or empty in every sampled row |
| `fields_logo_name` | character | Title of the club logo media item in the club CMS |
| `fields_logo_id` | integer | Umbraco CMS media id; not a team id |
| `fields_logo_url_segment` | character | URL slug; unobserved: null or empty in every sampled row |
| `fields_logo_type` | character | CMS node kind ('Media') |
| `fields_logo_content_type` | character | Media kind ('Image') |
| `fields_logo_url` | character | Site path of the image |
| `fields_logo_fields_umbraco_file_src` | character | Site path of the file |
| `fields_logo_fields_umbraco_file_focal_point` | character | Crop focal point; unobserved: null or empty in every sampled row |
| `fields_logo_fields_umbraco_file_crops` | character | Crop presets; unobserved: null or empty in every sampled row |
| `fields_logo_fields_umbraco_width` | integer | Image width, pixels |
| `fields_logo_fields_umbraco_height` | integer | Image height, pixels |
| `fields_logo_fields_umbraco_bytes` | integer | File size, bytes |
| `fields_logo_fields_umbraco_extension` | character | File extension of the club logo media file |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `fields_website` | character | Club website URL |
| `fields_ticket_url` | character | Club ticket-shop URL |
| `fields_game_ticket_url` | character | Per-game ticket URL template; empty string in the sample |
| `fields_overriden_name` | character | Display-name override (sic); empty string in the sample |
| `fields_players` | character | Roster override; empty string in the sample |
| `fields_api_name` | character | Club key in the app's backend (e.g. 'evz') |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_team_player_stats` / `nlTeamPlayerStats`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | SIHF license number (Int64; e.g. 305519 = Tobias Geisser). Joins the sihf family's player_id and every SIHF *LicenceNr. |
| `first_name` | character | First (given) name of the player |
| `last_name` | character | Last (family) name of the player |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `team_short_name` | character | Team abbreviation |
| `team_name` | character | Team name as the league app displays it |
| `number` | character | Sweater number, a string |
| `position` | character | goalkeeper, defender or forwarder (sic); one of 502 rows in the full 2026 body has the integer 0 |
| `topscorer_points` | integer | PostFinance Top Scorer game score (an app fantasy rating, not on-ice points) |
| `topscorer_point_average` | numeric | PostFinance Top Scorer game score per game |
| `topscorer_market_value` | integer | PostFinance Top Scorer game market value |
| `topscorer_market_value_trend` | integer | Market-value trend: 1 up, 0 flat, -1 down |
| `topscorer_amount` | integer | CHF amount credited to the team's Top Scorer jersey holder (non-zero for 14 players, one per team) |
| `is_topscorer` | logical | Wears the team's PostFinance Top Scorer jersey (one per team) |
| `nationality` | character | Nationality; unobserved: null or empty in every sampled row |
| `birth` | character | Date of birth, YYYY-MM-DD |
| `height` | integer | Height; unobserved: null or empty in every sampled row |
| `weight` | integer | Weight; unobserved: null or empty in every sampled row |
| `hand` | character | Shooting or catching hand; unobserved: null or empty in every sampled row |
| `lcrid` | integer | Not determined (small integer, 0-4 in 2026) |
| `noc` | integer | Not determined (small integer, 0-2 in 2026) |
| `gp` | integer | Number of games played |
| `g` | integer | Number of goals scored |
| `a1` | integer | First (primary) assists credited |
| `a2` | integer | Second (secondary) assists credited |
| `penalties` | integer | Penalties taken (upstream `fo`: fo2 + fo5 + fo10 + gm + mp). Not faceoffs: see face_offs / fot. |
| `pim` | integer | Penalty minutes |
| `geq` | integer | Even-strength goals |
| `gpp` | integer | Power-play goals |
| `gpk` | integer | Shorthanded goals |
| `gwg` | integer | Game-winning goals |
| `ps` | integer | Shootout shots taken |
| `pg` | integer | Not determined; 0 on every 2026 row |
| `pl` | integer | Plus count: on ice for an even-strength or shorthanded goal for |
| `mi` | integer | Minus count: on ice for a goal against |
| `toi` | integer | Time on ice, seconds |
| `toi_eq` | integer | Even-strength time on ice, seconds |
| `toipp` | integer | Power-play time on ice, seconds (lower-case pp, unlike the box score's toiPp) |
| `toi_pk` | integer | Shorthanded time on ice, seconds |
| `sog` | integer | Number of shots on goal |
| `shm` | integer | Shots that missed the net |
| `shp` | integer | Shots that hit the post |
| `shb` | integer | Own shots blocked by an opponent |
| `bks` | integer | Opponent shots blocked |
| `fow` | integer | Number of faceoffs won |
| `fol` | integer | Number of faceoffs lost |
| `shi` | integer | Number of shifts played |
| `gwgk` | integer | Not determined; 0 on every 2026 row |
| `gw` | integer | Goaltender wins (incl. overtime and shootout) |
| `gl` | integer | Goaltender losses (incl. overtime and shootout) |
| `fk` | integer | Games started in goal (inferred: fk \<= gp; 42 of 44 for the 2026 games-played leader) |
| `ga` | integer | Goals against: number of goals conceded |
| `sa` | integer | Shots on goal against |
| `svs` | integer | Number of saves made by the goaltender |
| `so` | integer | Number of shutouts (games without a goal conceded) |
| `mip` | integer | Goaltender time played, hundredths of a minute (6000 = 60:00; = seconds / 0.6) |
| `assists` | integer | Assists (a1 + a2; verified on every 2026 row) |
| `points` | integer | Points (g + assists; verified) |
| `goal_efficiency` | numeric | Shooting percentage, 100 * g / sog (verified); -1 with no shots |
| `save_percentage` | numeric | Save percentage, 0-100 |
| `face_offs_percentage` | numeric | Faceoff win percentage, 0-100; -1 with no faceoffs |
| `face_offs` | integer | Faceoffs taken (fow + fol; verified) |
| `is_captain` | logical | Whether the player is the team captain |
| `first_goalkeeper` | logical | Team's first-choice goaltender |
| `ga_per_game` | numeric | Goals against per game (ga / gp; verified) |
| `points_per_game` | numeric | Points per game |
| `svs_per_game` | numeric | Goaltender saves per game played |
| `bks_per_game` | numeric | Blocked shots per game |
| `sog_per_game` | numeric | Shots on goal per game |
| `shm_per_game` | numeric | Missed shots per game |
| `shp_per_game` | numeric | Post hits per game |
| `fow_per_game` | numeric | Faceoffs won per game |
| `fol_per_game` | numeric | Faceoffs lost per game |
| `toi_eq_per_game` | numeric | Even-strength time on ice per game, seconds |
| `toi_pp_per_game` | numeric | Power-play time on ice per game, seconds |
| `toi_pk_per_game` | numeric | Shorthanded time on ice per game, seconds |
| `face_offs_per_game_percentage` | numeric | Not determined; 0 on the sampled rows |
| `toi_average` | numeric | Time on ice per game, seconds |
| `plus_minus` | integer | Plus/minus (pl - mi; verified) |
| `tgs` | integer | Team's total game time, seconds (about 3600 per game incl. overtime) |
| `sep` | integer | Goaltender time played, seconds |
| `toi_percentage` | numeric | Share of the team's game time in goal, 100 * sep / tgs (verified) |
| `gwit` | integer | Wins in regulation time (gw = gwit + overtime/shootout wins; verified) |
| `glit` | integer | Losses in regulation time (gl = glit + overtime/shootout losses; verified) |
| `sag` | integer | Shots on goal against that were saved (= svs on every 2026 goaltender row) |
| `sago` | integer | Shots on goal against that went in (= ga on every 2026 goaltender row) |
| `sam` | integer | Shots against that missed the net |
| `sap` | integer | Shots against that hit the post |
| `sab` | integer | Shots against that were blocked |
| `saslot` | integer | Slot shots against |
| `sagoslot` | integer | Slot shots against that went in |
| `aeq` | integer | Even-strength assists |
| `app` | integer | Power-play assists |
| `apk` | integer | Shorthanded assists |
| `ha` | integer | Hat tricks (inferred; at most 2 in 2026) |
| `fo2` | integer | Minor (2-minute) penalties |
| `fo5` | integer | Major (5-minute) penalties |
| `fo10` | integer | 10-minute misconducts |
| `gm` | integer | Game misconducts |
| `mp` | integer | Match penalties |
| `pm` | integer | Not determined; 0 on every 2026 row |
| `pwg` | integer | Not determined; 0 on every 2026 row |
| `sgo` | integer | Not determined. Equals gff + gfd on every team row; skater values are close to but not always g |
| `fowoz` | integer | Offensive-zone faceoffs won |
| `fownz` | integer | Neutral-zone faceoffs won |
| `fowdz` | integer | Defensive-zone faceoffs won |
| `foloz` | integer | Offensive-zone faceoffs lost |
| `folnz` | integer | Neutral-zone faceoffs lost |
| `foldz` | integer | Defensive-zone faceoffs lost |
| `psg` | integer | Goals scored in shootouts |
| `pssvs` | integer | Saves made in shootouts |
| `got` | integer | Overtime goals (a subset of g) |
| `ot_rank` | integer | Overtime-scoring rank; 0 on the 2026 rows (filled in 2027) |
| `ot_g` | integer | Overtime goals in the overtime table; 0 on every 2026 row |
| `ot_a1` | integer | Overtime first assists; 0 on every 2026 row |
| `ot_a2` | integer | Overtime second assists; 0 on every 2026 row |
| `ot_toi` | integer | Overtime time on ice, seconds; 0 on every 2026 row |
| `ot_a` | integer | Overtime assists; 0 on every 2026 row |
| `ot_p` | integer | Overtime points; 0 on every 2026 row |
| `psgwg` | integer | Game-deciding shootout goals; 0 on every 2026 row |
| `sogslot` | integer | Shots on goal from the slot |
| `pswg` | integer | Shootout winners (inferred) |
| `toishi` | numeric | Time on ice per shift, seconds |
| `shigp` | numeric | Shifts per game |
| `saslotgp` | numeric | Slot shots against per game |
| `samgp` | numeric | Missed shots against per game |
| `sapgp` | numeric | Post hits against per game |
| `svs_pslot` | numeric | Slot save percentage, 100 * (saslot - sagoslot) / saslot |
| `sa_per_game` | numeric | Shots on goal against per game |
| `otw` | integer | Goaltender overtime or shootout wins |
| `otl` | integer | Goaltender overtime or shootout losses |
| `fopoz` | numeric | Offensive-zone faceoff win percentage, 0-100 |
| `fopnz` | numeric | Neutral-zone faceoff win percentage, 0-100 |
| `fopdz` | numeric | Defensive-zone faceoff win percentage, 0-100 |
| `fot` | integer | Faceoffs taken (fow + fol) |
| `fogp` | numeric | Faceoffs taken per game |
| `psm` | integer | Shootout misses (inferred; ps = psg + psm fails for 67 of 447 skaters) |
| `ps_percentage` | numeric | Shootout success percentage, 0-100 |
| `gw_shutout` | integer | Not determined; equals gw on goaltender rows |
| `sogslot_per_game` | numeric | Slot shots on goal per game |
| `psag` | integer | Shootout goals against (equals ps on goaltender rows) |
| `pssvs_percentage` | numeric | Shootout save percentage, 0-100; -1 with no shootout shots faced |
| `show_rank` | logical | App flag: show the row's rank |
| `chf` | integer | CHF credited for the player's points: 300 * points on every 2026 row (PostFinance youth-fund scheme; inferred) |
| `team_stats` | character | Per-team split for a player who changed teams; unobserved: null or empty in every sampled row |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_team_schedule` / `nlTeamSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `home_team_short_name` | character | Home team abbreviation (e.g. HCD) |
| `home_team_name` | character | Home team display name |
| `away_team_short_name` | character | Away team abbreviation |
| `away_team_name` | character | Away team display name |
| `home_team_id` | integer | Home team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `away_team_id` | integer | Away team. SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `vimeo_video_id` | integer | Full-game video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `date` | character | Scheduled start, ISO 8601 with UTC offset |
| `status` | character | Game state: finished, canceled, beforeStartOfPlay (others appear live) |
| `base_status` | character | Coarse game state; equal to status in every sampled game |
| `home_team_result` | integer | Home team goals (final or current score; 0 before the game) |
| `away_team_result` | integer | Away team goals (final or current score; 0 before the game) |
| `is_overtime` | logical | Game went to overtime |
| `is_shootout` | logical | Game went to a shootout |
| `highlight_vimeo_video_id` | integer | Highlights video. Vimeo video id (Int64): vimeo.com/\<id\>. |
| `has_highlight` | logical | A highlight video exists |
| `is_current` | logical | Game belongs to the current game day |
| `is_current_for_team` | logical | Game is the team's current game (team-scoped views) |
| `tv_partner` | character | Broadcaster logo image URLs; unobserved: null, absent or empty in every sampled row |
| `spectators` | integer | Attendance (Int64; the API sends a digit string). |
| `has_my_sports` | logical | Broadcast on MySports |
| `referees` | character | Officials as '#\<number\> \<name\>' strings (referees and linesmen; one entry in some games) |
| `is_exhibition` | logical | Exhibition game, not NL competition (competition code other than 1105) |
| `home_team_coach` | character | Home head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `away_team_coach` | character | Away head coach name; filled in a game's `overview`, null in the season lists; unobserved: null, absent or empty in every sampled row |
| `game_time` | integer | Elapsed game minutes; 0 on every game in the season lists, 60 in a finished game's overview |
| `show_game_time` | logical | App flag: show gameTime |
| `arena` | character | Name of the arena the game is played in |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_team_stats` / `nlTeamStats`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | SIHF game id `\<season(4)\>\<competition(4)\>\<sequence(6)\>` (Int64; e.g. 20261105000325, 1105 = National League). The same id as the sihf family's game_id; its first four digits are the season END year. |
| `team_side` | character | home or away: the side of the team this row belongs to. |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `g` | integer | Number of goals scored |
| `ga` | integer | Goals against: number of goals conceded |
| `sa` | integer | Shots on goal against |
| `sog1` | integer | Shots on goal in the 1st period |
| `sog2` | integer | Shots on goal in the 2nd period |
| `sog3` | integer | Shots on goal in the 3rd period |
| `sog_ot` | integer | Shots on goal in overtime, all periods |
| `sog_ot1` | integer | Shots on goal in overtime period 1 |
| `sog_ot2` | integer | Shots on goal in overtime period 2 |
| `sog_ot3` | integer | Shots on goal in overtime period 3 |
| `shm` | integer | Shots that missed the net |
| `shp` | integer | Shots that hit the post |
| `shb` | integer | Own shots blocked by an opponent |
| `bks` | integer | Opponent shots blocked |
| `fow_d` | integer | Defensive-zone faceoffs won (0 in every sampled game) |
| `fow_n` | integer | Neutral-zone faceoffs won (0 in every sampled game) |
| `fow_o` | integer | Offensive-zone faceoffs won (0 in every sampled game) |
| `fol_n` | integer | Neutral-zone faceoffs lost (0 in every sampled game) |
| `fol_o` | integer | Offensive-zone faceoffs lost (0 in every sampled game) |
| `fol_d` | integer | Defensive-zone faceoffs lost (0 in every sampled game) |
| `ppt` | integer | Power-play time, seconds |
| `ppo` | integer | Power-play opportunities |
| `ppg` | integer | Power-play goals |
| `ppga` | integer | Shorthanded goals allowed while on the power play |
| `pkt` | integer | Shorthanded time, seconds |
| `pks` | integer | Times shorthanded |
| `pkg` | integer | Shorthanded goals scored |
| `pkga` | integer | Power-play goals allowed while shorthanded |
| `faceoffs` | integer | Faceoffs taken (upstream `fo`: fow + fol). Not penalties. |
| `pim` | integer | Penalty minutes |
| `sog` | integer | Number of shots on goal |
| `sog_percentage` | numeric | Shooting percentage, 100 * g / sog |
| `pp_percentage` | numeric | Power-play percentage, 100 * ppg / ppo |
| `pk_percentage` | numeric | Penalty-kill percentage, 0-100 |
| `fow` | integer | Number of faceoffs won |
| `fol` | integer | Number of faceoffs lost |
| `faceoffs_percentage` | numeric | Faceoff win percentage (upstream `foPercentage`); -1 without faceoffs. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nl_top_scorers` / `nlTopScorers`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | SIHF license number (Int64; e.g. 305519 = Tobias Geisser). Joins the sihf family's player_id and every SIHF *LicenceNr. |
| `first_name` | character | First (given) name of the player |
| `last_name` | character | Last (family) name of the player |
| `team_id` | integer | SIHF team id (Int64; e.g. 101151 = HC Davos). The same key space as the sihf family's team_id. |
| `team_short_name` | character | Team abbreviation |
| `team_name` | character | Team name as the league app displays it |
| `number` | character | Sweater number, a string |
| `position` | character | goalkeeper, defender or forwarder (sic); one of 502 rows in the full 2026 body has the integer 0 |
| `topscorer_points` | integer | PostFinance Top Scorer game score (an app fantasy rating, not on-ice points) |
| `topscorer_point_average` | numeric | PostFinance Top Scorer game score per game |
| `topscorer_market_value` | integer | PostFinance Top Scorer game market value |
| `topscorer_market_value_trend` | integer | Market-value trend: 1 up, 0 flat, -1 down |
| `topscorer_amount` | integer | CHF amount credited to the team's Top Scorer jersey holder (non-zero for 14 players, one per team) |
| `is_topscorer` | logical | Wears the team's PostFinance Top Scorer jersey (one per team) |
| `nationality` | character | Nationality; unobserved: null or empty in every sampled row |
| `birth` | character | Date of birth, YYYY-MM-DD |
| `height` | integer | Height; unobserved: null or empty in every sampled row |
| `weight` | integer | Weight; unobserved: null or empty in every sampled row |
| `hand` | character | Shooting or catching hand; unobserved: null or empty in every sampled row |
| `lcrid` | integer | Not determined (small integer, 0-4 in 2026) |
| `noc` | integer | Not determined (small integer, 0-2 in 2026) |
| `gp` | integer | Number of games played |
| `g` | integer | Number of goals scored |
| `a1` | integer | First (primary) assists credited |
| `a2` | integer | Second (secondary) assists credited |
| `penalties` | integer | Penalties taken (upstream `fo`: fo2 + fo5 + fo10 + gm + mp). Not faceoffs: see face_offs / fot. |
| `pim` | integer | Penalty minutes |
| `geq` | integer | Even-strength goals |
| `gpp` | integer | Power-play goals |
| `gpk` | integer | Shorthanded goals |
| `gwg` | integer | Game-winning goals |
| `ps` | integer | Shootout shots taken |
| `pg` | integer | Not determined; 0 on every 2026 row |
| `pl` | integer | Plus count: on ice for an even-strength or shorthanded goal for |
| `mi` | integer | Minus count: on ice for a goal against |
| `toi` | integer | Time on ice, seconds |
| `toi_eq` | integer | Even-strength time on ice, seconds |
| `toipp` | integer | Power-play time on ice, seconds (lower-case pp, unlike the box score's toiPp) |
| `toi_pk` | integer | Shorthanded time on ice, seconds |
| `sog` | integer | Number of shots on goal |
| `shm` | integer | Shots that missed the net |
| `shp` | integer | Shots that hit the post |
| `shb` | integer | Own shots blocked by an opponent |
| `bks` | integer | Opponent shots blocked |
| `fow` | integer | Number of faceoffs won |
| `fol` | integer | Number of faceoffs lost |
| `shi` | integer | Number of shifts played |
| `gwgk` | integer | Not determined; 0 on every 2026 row |
| `gw` | integer | Goaltender wins (incl. overtime and shootout) |
| `gl` | integer | Goaltender losses (incl. overtime and shootout) |
| `fk` | integer | Games started in goal (inferred: fk \<= gp; 42 of 44 for the 2026 games-played leader) |
| `ga` | integer | Goals against: number of goals conceded |
| `sa` | integer | Shots on goal against |
| `svs` | integer | Number of saves made by the goaltender |
| `so` | integer | Number of shutouts (games without a goal conceded) |
| `mip` | integer | Goaltender time played, hundredths of a minute (6000 = 60:00; = seconds / 0.6) |
| `assists` | integer | Assists (a1 + a2; verified on every 2026 row) |
| `points` | integer | Points (g + assists; verified) |
| `goal_efficiency` | numeric | Shooting percentage, 100 * g / sog (verified); -1 with no shots |
| `save_percentage` | numeric | Save percentage, 0-100 |
| `face_offs_percentage` | numeric | Faceoff win percentage, 0-100; -1 with no faceoffs |
| `face_offs` | integer | Faceoffs taken (fow + fol; verified) |
| `is_captain` | logical | Whether the player is the team captain |
| `first_goalkeeper` | logical | Team's first-choice goaltender |
| `ga_per_game` | numeric | Goals against per game (ga / gp; verified) |
| `points_per_game` | numeric | Points per game |
| `svs_per_game` | numeric | Goaltender saves per game played |
| `bks_per_game` | numeric | Blocked shots per game |
| `sog_per_game` | numeric | Shots on goal per game |
| `shm_per_game` | numeric | Missed shots per game |
| `shp_per_game` | numeric | Post hits per game |
| `fow_per_game` | numeric | Faceoffs won per game |
| `fol_per_game` | numeric | Faceoffs lost per game |
| `toi_eq_per_game` | numeric | Even-strength time on ice per game, seconds |
| `toi_pp_per_game` | numeric | Power-play time on ice per game, seconds |
| `toi_pk_per_game` | numeric | Shorthanded time on ice per game, seconds |
| `face_offs_per_game_percentage` | numeric | Not determined; 0 on the sampled rows |
| `toi_average` | numeric | Time on ice per game, seconds |
| `plus_minus` | integer | Plus/minus (pl - mi; verified) |
| `tgs` | integer | Team's total game time, seconds (about 3600 per game incl. overtime) |
| `sep` | integer | Goaltender time played, seconds |
| `toi_percentage` | numeric | Share of the team's game time in goal, 100 * sep / tgs (verified) |
| `gwit` | integer | Wins in regulation time (gw = gwit + overtime/shootout wins; verified) |
| `glit` | integer | Losses in regulation time (gl = glit + overtime/shootout losses; verified) |
| `sag` | integer | Shots on goal against that were saved (= svs on every 2026 goaltender row) |
| `sago` | integer | Shots on goal against that went in (= ga on every 2026 goaltender row) |
| `sam` | integer | Shots against that missed the net |
| `sap` | integer | Shots against that hit the post |
| `sab` | integer | Shots against that were blocked |
| `saslot` | integer | Slot shots against |
| `sagoslot` | integer | Slot shots against that went in |
| `aeq` | integer | Even-strength assists |
| `app` | integer | Power-play assists |
| `apk` | integer | Shorthanded assists |
| `ha` | integer | Hat tricks (inferred; at most 2 in 2026) |
| `fo2` | integer | Minor (2-minute) penalties |
| `fo5` | integer | Major (5-minute) penalties |
| `fo10` | integer | 10-minute misconducts |
| `gm` | integer | Game misconducts |
| `mp` | integer | Match penalties |
| `pm` | integer | Not determined; 0 on every 2026 row |
| `pwg` | integer | Not determined; 0 on every 2026 row |
| `sgo` | integer | Not determined. Equals gff + gfd on every team row; skater values are close to but not always g |
| `fowoz` | integer | Offensive-zone faceoffs won |
| `fownz` | integer | Neutral-zone faceoffs won |
| `fowdz` | integer | Defensive-zone faceoffs won |
| `foloz` | integer | Offensive-zone faceoffs lost |
| `folnz` | integer | Neutral-zone faceoffs lost |
| `foldz` | integer | Defensive-zone faceoffs lost |
| `psg` | integer | Goals scored in shootouts |
| `pssvs` | integer | Saves made in shootouts |
| `got` | integer | Overtime goals (a subset of g) |
| `ot_rank` | integer | Overtime-scoring rank; 0 on the 2026 rows (filled in 2027) |
| `ot_g` | integer | Overtime goals in the overtime table; 0 on every 2026 row |
| `ot_a1` | integer | Overtime first assists; 0 on every 2026 row |
| `ot_a2` | integer | Overtime second assists; 0 on every 2026 row |
| `ot_toi` | integer | Overtime time on ice, seconds; 0 on every 2026 row |
| `ot_a` | integer | Overtime assists; 0 on every 2026 row |
| `ot_p` | integer | Overtime points; 0 on every 2026 row |
| `psgwg` | integer | Game-deciding shootout goals; 0 on every 2026 row |
| `sogslot` | integer | Shots on goal from the slot |
| `pswg` | integer | Shootout winners (inferred) |
| `toishi` | numeric | Time on ice per shift, seconds |
| `shigp` | numeric | Shifts per game |
| `saslotgp` | numeric | Slot shots against per game |
| `samgp` | numeric | Missed shots against per game |
| `sapgp` | numeric | Post hits against per game |
| `svs_pslot` | numeric | Slot save percentage, 100 * (saslot - sagoslot) / saslot |
| `sa_per_game` | numeric | Shots on goal against per game |
| `otw` | integer | Goaltender overtime or shootout wins |
| `otl` | integer | Goaltender overtime or shootout losses |
| `fopoz` | numeric | Offensive-zone faceoff win percentage, 0-100 |
| `fopnz` | numeric | Neutral-zone faceoff win percentage, 0-100 |
| `fopdz` | numeric | Defensive-zone faceoff win percentage, 0-100 |
| `fot` | integer | Faceoffs taken (fow + fol) |
| `fogp` | numeric | Faceoffs taken per game |
| `psm` | integer | Shootout misses (inferred; ps = psg + psm fails for 67 of 447 skaters) |
| `ps_percentage` | numeric | Shootout success percentage, 0-100 |
| `gw_shutout` | integer | Not determined; equals gw on goaltender rows |
| `sogslot_per_game` | numeric | Slot shots on goal per game |
| `psag` | integer | Shootout goals against (equals ps on goaltender rows) |
| `pssvs_percentage` | numeric | Shootout save percentage, 0-100; -1 with no shootout shots faced |
| `show_rank` | logical | App flag: show the row's rank |
| `chf` | integer | CHF credited for the player's points: 300 * points on every 2026 row (PostFinance youth-fund scheme; inferred) |
| `team_stats` | character | Per-team split for a player who changed teams; unobserved: null or empty in every sampled row |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/nationalleague.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
