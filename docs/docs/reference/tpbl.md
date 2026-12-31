---
title: tpbl
sidebar_label: tpbl
sidebar_position: 119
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


# `tpbl` — native provider reference

- **namespace:** `sdv.tpbl` *(standalone — not an ESPN league)*
- **families:** TPBL (Taiwan)
- **wrappers:** 17 native

`tpbl` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.tpbl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.tpbl.tpblGames({ season: 2026, parsed: true });
```

## Native API — TPBL (Taiwan)

Flat (non-ESPN) wrappers for [TPBL (Taiwan)](https://tpbl.basketball). Host: `https://api.tpbl.basketball/api`. Each method is exposed under BOTH its snake_case name `tpbl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.tpbl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `tpbl_box_player_periods` / `tpblBoxPlayerPeriods` | `https://api.tpbl.basketball/api/games/{game_id}/stats` | `game_id`\* | — | `parse_tpbl_box_player_periods` | — |
| `tpbl_box_players` / `tpblBoxPlayers` | `https://api.tpbl.basketball/api/games/{game_id}/stats` | `game_id`\* | — | `parse_tpbl_box_players` | — |
| `tpbl_box_team_periods` / `tpblBoxTeamPeriods` | `https://api.tpbl.basketball/api/games/{game_id}/stats` | `game_id`\* | — | `parse_tpbl_box_team_periods` | — |
| `tpbl_box_teams` / `tpblBoxTeams` | `https://api.tpbl.basketball/api/games/{game_id}/stats` | `game_id`\* | — | `parse_tpbl_box_teams` | — |
| `tpbl_divisions` / `tpblDivisions` | `https://api.tpbl.basketball/api/events/{season}/divisions` | `season`\* | — | `parse_tpbl_divisions` | — |
| `tpbl_game` / `tpblGame` | `https://api.tpbl.basketball/api/games/{game_id}` | `game_id`\* | — | `parse_tpbl_game` | — |
| `tpbl_games` / `tpblGames` | `https://api.tpbl.basketball/api/seasons/{season}/games` | `season`\* | `team_id`, `verify` | `parse_tpbl_games` | — |
| `tpbl_pbp` / `tpblPbp` | `https://api.tpbl.basketball/api/games/{game_id}/broadcasts` | `game_id`\* | — | `parse_tpbl_pbp` | — |
| `tpbl_player_games` / `tpblPlayerGames` | `https://api.tpbl.basketball/api/players/{player_id}/games/stats` | `player_id`\* | `division_id` | `parse_tpbl_player_games` | — |
| `tpbl_player_shots` / `tpblPlayerShots` | `https://api.tpbl.basketball/api/divisions/{division_id}/players/{player_id}/shooting-spots` | `division_id`\*, `player_id`\* | — | `parse_tpbl_player_shots` | — |
| `tpbl_referees` / `tpblReferees` | `https://api.tpbl.basketball/api/games/{game_id}` | `game_id`\* | — | `parse_tpbl_referees` | — |
| `tpbl_roster` / `tpblRoster` | `https://api.tpbl.basketball/api/divisions/{division_id}/teams/{team_id}/players` | `division_id`\*, `team_id`\* | — | `parse_tpbl_roster` | — |
| `tpbl_seasons` / `tpblSeasons` | `https://api.tpbl.basketball/api/seasons` | — | — | `parse_tpbl_seasons` | — |
| `tpbl_standings` / `tpblStandings` | `https://api.tpbl.basketball/api/divisions/{division_id}/games/standings` | `division_id`\* | — | `parse_tpbl_standings` | — |
| `tpbl_standings_against` / `tpblStandingsAgainst` | `https://api.tpbl.basketball/api/divisions/{division_id}/games/standings` | `division_id`\* | — | `parse_tpbl_standings_against` | — |
| `tpbl_team_shots` / `tpblTeamShots` | `https://api.tpbl.basketball/api/divisions/{division_id}/teams/{team_id}/shooting-spots` | `division_id`\*, `team_id`\* | `rounds` | `parse_tpbl_team_shots` | — |
| `tpbl_teams` / `tpblTeams` | `https://api.tpbl.basketball/api/events/{season}/teams` | `season`\* | — | `parse_tpbl_teams` | — |

### Returns — `tpbl_box_player_periods` / `tpblBoxPlayerPeriods`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The box score echoes no game id, so a box frame parsed without the request stamp has a null game_id. |
| `side` | character | Side of the game: home or away (the API lists the home team first and never infers it from the venue). |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `team` | character | Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `gohoops_squad_id` | integer | GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `period` | integer | Quarter number of the row: 1-4 regulation, 5 = the first overtime, 6 = the second. |
| `player_id` | integer | TPBL player id (key space: TPBL players; one per person across seasons and teams): the \{player_id\} of the player routes. Not the GoHoops person id and not the roster id. |
| `gohoops_person_id` | integer | GoHoops person id (key space: GoHoops persons; one per human). Not the TPBL player id and not the roster id. |
| `gohoops_roster_id` | integer | GoHoops roster id (key space: GoHoops rosters = one player registered with one squad in one season; it changes when the player changes season or team). The key of the box score players: join tpbl_box_players to tpbl_roster on it. Not the TPBL player id and not the person id. |
| `player` | character | Player name (Traditional Chinese, or a transliteration for foreign players). |
| `number` | character | Jersey number as text (so '0' and '00' stay distinct). |
| `position` | character | Playing position as a PascalCase enum: PointGuard, ShootingGuard, SmallForward, PowerForward, Center, and the combinations PointGuardAndShootingGuard, ShootingGuardAndSmallForward, SmallForwardAndPowerForward and PowerForwardAndCenter; '' when unset. |
| `status` | character | Registration status of the player on the squad as of the request, not at game time: 'official', or 'withdrawn' / 'WITHDRAWN' (one state in two spellings: the player left the squad later; most withdrawn players still played). |
| `roster_status` | character | Roster registration status as an upper-case enum: 'OFFICIAL' in the 2026-27 preseason game; null in the 2024-25 and 2025-26 box scores (an era difference in the feed). |
| `is_starting` | logical | True when the player was in the starting five of the game. |
| `entered` | logical | Always true here: only quarters in which the player was on court are rows. |
| `time_on_court` | integer | Seconds on court by the player in this quarter (436 = 7:16). A team quarter sums its five players: 3600 = 5 x 720 s (12-minute quarter), 1500 = 5 x 300 s (5-minute overtime). |
| `score` | integer | Points scored by the player in this quarter. The stat keys are absent for a player who did not enter the game (11 keys in all); a few players who did not play carry them with time_on_court 0. |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on court (standard definition; not independently checked). |
| `field_goals_made` | integer | Field goals made by the player in this quarter. |
| `field_goals_missed` | integer | Field goals missed by the player in this quarter. |
| `field_goals_attempted` | integer | Field goals attempted by the player in this quarter. |
| `field_goals_percentage` | numeric | Field goals percentage by the player in this quarter, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `two_pointers_made` | integer | 2-point field goals made by the player in this quarter. |
| `two_pointers_missed` | integer | 2-point field goals missed by the player in this quarter. |
| `two_pointers_attempted` | integer | 2-point field goals attempted by the player in this quarter. |
| `two_pointers_percentage` | numeric | 2-point field goals percentage by the player in this quarter, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `three_pointers_made` | integer | 3-point field goals made by the player in this quarter. |
| `three_pointers_missed` | integer | 3-point field goals missed by the player in this quarter. |
| `three_pointers_attempted` | integer | 3-point field goals attempted by the player in this quarter. |
| `three_pointers_percentage` | numeric | 3-point field goals percentage by the player in this quarter, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `free_throws_made` | integer | Free throws made by the player in this quarter. |
| `free_throws_missed` | integer | Free throws missed by the player in this quarter. |
| `free_throws_attempted` | integer | Free throws attempted by the player in this quarter. |
| `free_throws_percentage` | numeric | Free throws percentage by the player in this quarter, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `rebounds` | integer | Total rebounds by the player in this quarter (offensive + defensive). |
| `defensive_rebounds` | integer | Defensive rebounds by the player in this quarter. |
| `offensive_rebounds` | integer | Offensive rebounds by the player in this quarter. |
| `defensive_fouls` | integer | Fouls committed on defense by the player in this quarter. |
| `offensive_fouls` | integer | Fouls committed on offense by the player in this quarter. |
| `personal_fouls` | integer | Personal fouls by the player in this quarter (excludes technical, unsportsmanlike and disqualifying fouls). |
| `fouls` | integer | Fouls charged by the player in this quarter: personal + technical + unsportsmanlike + disqualifying; equals defensive_fouls + offensive_fouls (checked on 4,237 played player lines of 189 games). |
| `assists` | integer | Assists by the player in this quarter. |
| `steals` | integer | Steals by the player in this quarter. |
| `blocks` | integer | Blocked shots by the player in this quarter. |
| `turnovers` | integer | Turnovers committed by the player in this quarter; equals the sum of the *_turnovers type columns (checked on 4,237 played player lines of 189 games). |
| `points_in_paint` | integer | Points scored in the paint by the player in this quarter. |
| `second_chance_points` | integer | Points scored on second chances (after an offensive rebound) by the player in this quarter. |
| `fast_break_points` | integer | Points scored on the fast break by the player in this quarter. |
| `efg` | numeric | Effective field-goal percentage by the player in this quarter, 0-100 as a string with one decimal rounded half up: (FGM + 0.5 x 3PM) / FGA; '0.0' without attempts. |
| `tsp` | numeric | True shooting percentage by the player in this quarter, 0-100 as a string with one decimal rounded half up: points / (2 x (FGA + 0.44 x FTA)); '0.0' without attempts. |
| `pir` | integer | Performance Index Rating by the player in this quarter: efficiency - fouls (verified on all 4,237 played player lines of 189 games). |
| `field_goals_made_in_the_paint` | integer | Field goals made in the paint by the player in this quarter. |
| `field_goals_missed_in_the_paint` | integer | Field goals missed in the paint by the player in this quarter. |
| `field_goals_attempted_in_the_paint` | integer | Field goals attempted in the paint by the player in this quarter. |
| `field_goals_made_on_fast_break` | integer | Field goals made on the fast break by the player in this quarter. |
| `field_goals_missed_on_fast_break` | integer | Field goals missed on the fast break by the player in this quarter. |
| `field_goals_attempted_on_fast_break` | integer | Field goals attempted on the fast break by the player in this quarter. |
| `field_goals_made_on_second_chance` | integer | Field goals made on a second chance (after an offensive rebound) by the player in this quarter. |
| `field_goals_missed_on_second_chance` | integer | Field goals missed on a second chance (after an offensive rebound) by the player in this quarter. |
| `field_goals_attempted_on_second_chance` | integer | Field goals attempted on a second chance (after an offensive rebound) by the player in this quarter. |
| `technical_fouls` | integer | Technical fouls by the player in this quarter. |
| `unsportsmanlike_fouls` | integer | Unsportsmanlike fouls by the player in this quarter. |
| `disqualifying_fouls` | integer | Disqualifying fouls by the player in this quarter. |
| `bad_pass_turnovers` | integer | Turnovers of type 'bad pass' by the player in this quarter. |
| `ball_handling_turnovers` | integer | Turnovers of type 'ball-handling error' by the player in this quarter. |
| `out_of_bounds_turnovers` | integer | Turnovers of type 'out of bounds' by the player in this quarter. |
| `travel_turnovers` | integer | Turnovers of type 'traveling' by the player in this quarter. |
| `three_seconds_turnovers` | integer | Turnovers of type 'three-second violation' by the player in this quarter. |
| `five_seconds_turnovers` | integer | Turnovers of type 'five-second violation' by the player in this quarter. |
| `back_court_turnovers` | integer | Turnovers of type 'back-court violation' by the player in this quarter. |
| `offensive_goal_tending_turnovers` | integer | Turnovers of type 'offensive goaltending' by the player in this quarter. |
| `double_dribble_turnovers` | integer | Turnovers of type 'double dribble' by the player in this quarter. |
| `carry_turnovers` | integer | Turnovers of type 'carrying' by the player in this quarter. |
| `offensive_foul_turnovers` | integer | Turnovers of type 'offensive foul' by the player in this quarter. |
| `other_turnovers` | integer | Turnovers of type 'other' by the player in this quarter. |
| `points_off_turnovers` | integer | Points scored off opponent turnovers by the player in this quarter. |
| `two_pointers_jump_shot_made` | integer | 2-point field goals made that were a jump shot (standing or catch-and-shoot) by the player in this quarter. |
| `two_pointers_jump_shot_missed` | integer | 2-point field goals missed that were a jump shot (standing or catch-and-shoot) by the player in this quarter. |
| `two_pointers_jump_shot_attempted` | integer | 2-point field goals attempted that were a jump shot (standing or catch-and-shoot) by the player in this quarter. |
| `three_pointers_jump_shot_made` | integer | 3-point field goals made that were a jump shot (standing or catch-and-shoot) by the player in this quarter. |
| `three_pointers_jump_shot_missed` | integer | 3-point field goals missed that were a jump shot (standing or catch-and-shoot) by the player in this quarter. |
| `three_pointers_jump_shot_attempted` | integer | 3-point field goals attempted that were a jump shot (standing or catch-and-shoot) by the player in this quarter. |
| `two_pointers_layup_made` | integer | 2-point field goals made that were a layup by the player in this quarter. |
| `two_pointers_layup_missed` | integer | 2-point field goals missed that were a layup by the player in this quarter. |
| `two_pointers_layup_attempted` | integer | 2-point field goals attempted that were a layup by the player in this quarter. |
| `two_pointers_driving_layup_made` | integer | 2-point field goals made that were a driving layup by the player in this quarter. |
| `two_pointers_driving_layup_missed` | integer | 2-point field goals missed that were a driving layup by the player in this quarter. |
| `two_pointers_driving_layup_attempted` | integer | 2-point field goals attempted that were a driving layup by the player in this quarter. |
| `two_pointers_dunk_made` | integer | 2-point field goals made that were a dunk by the player in this quarter. |
| `two_pointers_dunk_missed` | integer | 2-point field goals missed that were a dunk by the player in this quarter. |
| `two_pointers_dunk_attempted` | integer | 2-point field goals attempted that were a dunk by the player in this quarter. |
| `two_pointers_putback_dunk_made` | integer | 2-point field goals made that were a putback dunk (off an offensive rebound) by the player in this quarter. |
| `two_pointers_putback_dunk_missed` | integer | 2-point field goals missed that were a putback dunk (off an offensive rebound) by the player in this quarter. |
| `two_pointers_putback_dunk_attempted` | integer | 2-point field goals attempted that were a putback dunk (off an offensive rebound) by the player in this quarter. |
| `two_pointers_putback_tip_in_made` | integer | 2-point field goals made that were a putback tip-in (off an offensive rebound) by the player in this quarter. |
| `two_pointers_putback_tip_in_missed` | integer | 2-point field goals missed that were a putback tip-in (off an offensive rebound) by the player in this quarter. |
| `two_pointers_putback_tip_in_attempted` | integer | 2-point field goals attempted that were a putback tip-in (off an offensive rebound) by the player in this quarter. |
| `two_pointers_alley_oop_made` | integer | 2-point field goals made that were a alley-oop by the player in this quarter. |
| `two_pointers_alley_oop_missed` | integer | 2-point field goals missed that were a alley-oop by the player in this quarter. |
| `two_pointers_alley_oop_attempted` | integer | 2-point field goals attempted that were a alley-oop by the player in this quarter. |
| `two_pointers_hook_shot_made` | integer | 2-point field goals made that were a hook shot by the player in this quarter. |
| `two_pointers_hook_shot_missed` | integer | 2-point field goals missed that were a hook shot by the player in this quarter. |
| `two_pointers_hook_shot_attempted` | integer | 2-point field goals attempted that were a hook shot by the player in this quarter. |
| `three_pointers_hook_shot_made` | integer | 3-point field goals made that were a hook shot by the player in this quarter. |
| `three_pointers_hook_shot_missed` | integer | 3-point field goals missed that were a hook shot by the player in this quarter. |
| `three_pointers_hook_shot_attempted` | integer | 3-point field goals attempted that were a hook shot by the player in this quarter. |
| `two_pointers_floating_jump_shot_made` | integer | 2-point field goals made that were a floating jump shot (floater) by the player in this quarter. |
| `two_pointers_floating_jump_shot_missed` | integer | 2-point field goals missed that were a floating jump shot (floater) by the player in this quarter. |
| `two_pointers_floating_jump_shot_attempted` | integer | 2-point field goals attempted that were a floating jump shot (floater) by the player in this quarter. |
| `three_pointers_floating_jump_shot_made` | integer | 3-point field goals made that were a floating jump shot (floater) by the player in this quarter. |
| `three_pointers_floating_jump_shot_missed` | integer | 3-point field goals missed that were a floating jump shot (floater) by the player in this quarter. |
| `three_pointers_floating_jump_shot_attempted` | integer | 3-point field goals attempted that were a floating jump shot (floater) by the player in this quarter. |
| `two_pointers_fadeaway_jump_shot_made` | integer | 2-point field goals made that were a fadeaway jump shot by the player in this quarter. |
| `two_pointers_fadeaway_jump_shot_missed` | integer | 2-point field goals missed that were a fadeaway jump shot by the player in this quarter. |
| `two_pointers_fadeaway_jump_shot_attempted` | integer | 2-point field goals attempted that were a fadeaway jump shot by the player in this quarter. |
| `three_pointers_fadeaway_jump_shot_made` | integer | 3-point field goals made that were a fadeaway jump shot by the player in this quarter. |
| `three_pointers_fadeaway_jump_shot_missed` | integer | 3-point field goals missed that were a fadeaway jump shot by the player in this quarter. |
| `three_pointers_fadeaway_jump_shot_attempted` | integer | 3-point field goals attempted that were a fadeaway jump shot by the player in this quarter. |
| `two_pointers_turnaround_jump_shot_made` | integer | 2-point field goals made that were a turnaround jump shot by the player in this quarter. |
| `two_pointers_turnaround_jump_shot_missed` | integer | 2-point field goals missed that were a turnaround jump shot by the player in this quarter. |
| `two_pointers_turnaround_jump_shot_attempted` | integer | 2-point field goals attempted that were a turnaround jump shot by the player in this quarter. |
| `three_pointers_turnaround_jump_shot_made` | integer | 3-point field goals made that were a turnaround jump shot by the player in this quarter. |
| `three_pointers_turnaround_jump_shot_missed` | integer | 3-point field goals missed that were a turnaround jump shot by the player in this quarter. |
| `three_pointers_turnaround_jump_shot_attempted` | integer | 3-point field goals attempted that were a turnaround jump shot by the player in this quarter. |
| `two_pointers_step_back_jump_shot_made` | integer | 2-point field goals made that were a step-back jump shot by the player in this quarter. |
| `two_pointers_step_back_jump_shot_missed` | integer | 2-point field goals missed that were a step-back jump shot by the player in this quarter. |
| `two_pointers_step_back_jump_shot_attempted` | integer | 2-point field goals attempted that were a step-back jump shot by the player in this quarter. |
| `three_pointers_step_back_jump_shot_made` | integer | 3-point field goals made that were a step-back jump shot by the player in this quarter. |
| `three_pointers_step_back_jump_shot_missed` | integer | 3-point field goals missed that were a step-back jump shot by the player in this quarter. |
| `three_pointers_step_back_jump_shot_attempted` | integer | 3-point field goals attempted that were a step-back jump shot by the player in this quarter. |
| `two_pointers_pull_up_jump_shot_made` | integer | 2-point field goals made that were a pull-up jump shot by the player in this quarter. |
| `two_pointers_pull_up_jump_shot_missed` | integer | 2-point field goals missed that were a pull-up jump shot by the player in this quarter. |
| `two_pointers_pull_up_jump_shot_attempted` | integer | 2-point field goals attempted that were a pull-up jump shot by the player in this quarter. |
| `three_pointers_pull_up_jump_shot_made` | integer | 3-point field goals made that were a pull-up jump shot by the player in this quarter. |
| `three_pointers_pull_up_jump_shot_missed` | integer | 3-point field goals missed that were a pull-up jump shot by the player in this quarter. |
| `three_pointers_pull_up_jump_shot_attempted` | integer | 3-point field goals attempted that were a pull-up jump shot by the player in this quarter. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_box_players` / `tpblBoxPlayers`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The box score echoes no game id, so a box frame parsed without the request stamp has a null game_id. |
| `side` | character | Side of the game: home or away (the API lists the home team first and never infers it from the venue). |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `team` | character | Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `gohoops_squad_id` | integer | GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `player_id` | integer | TPBL player id (key space: TPBL players; one per person across seasons and teams): the \{player_id\} of the player routes. Not the GoHoops person id and not the roster id. |
| `gohoops_person_id` | integer | GoHoops person id (key space: GoHoops persons; one per human). Not the TPBL player id and not the roster id. |
| `gohoops_roster_id` | integer | GoHoops roster id (key space: GoHoops rosters = one player registered with one squad in one season; it changes when the player changes season or team). The key of the box score players: join tpbl_box_players to tpbl_roster on it. Not the TPBL player id and not the person id. |
| `player` | character | Player name (Traditional Chinese, or a transliteration for foreign players). |
| `number` | character | Jersey number as text (so '0' and '00' stay distinct). |
| `position` | character | Playing position as a PascalCase enum: PointGuard, ShootingGuard, SmallForward, PowerForward, Center, and the combinations PointGuardAndShootingGuard, ShootingGuardAndSmallForward, SmallForwardAndPowerForward and PowerForwardAndCenter; '' when unset. |
| `status` | character | Registration status of the player on the squad as of the request, not at game time: 'official', or 'withdrawn' / 'WITHDRAWN' (one state in two spellings: the player left the squad later; most withdrawn players still played). |
| `roster_status` | character | Roster registration status as an upper-case enum: 'OFFICIAL' in the 2026-27 preseason game; null in the 2024-25 and 2025-26 box scores (an era difference in the feed). |
| `is_starting` | logical | True when the player was in the starting five. |
| `entered` | logical | True when the player has a stat line (they entered the game; a few such players have 0 seconds on court); false for a registered player who did not play, whose stats are all null. |
| `time_on_court` | integer | Seconds on court by the player over the whole game (436 = 7:16). A team quarter sums its five players: 3600 = 5 x 720 s (12-minute quarter), 1500 = 5 x 300 s (5-minute overtime). |
| `score` | integer | Points scored by the player over the whole game. The stat keys are absent for a player who did not enter the game (11 keys in all); a few players who did not play carry them with time_on_court 0. |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on court (standard definition; not independently checked). |
| `field_goals_made` | integer | Field goals made by the player over the whole game. |
| `field_goals_missed` | integer | Field goals missed by the player over the whole game. |
| `field_goals_attempted` | integer | Field goals attempted by the player over the whole game. |
| `field_goals_percentage` | numeric | Field goals percentage by the player over the whole game, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `two_pointers_made` | integer | 2-point field goals made by the player over the whole game. |
| `two_pointers_missed` | integer | 2-point field goals missed by the player over the whole game. |
| `two_pointers_attempted` | integer | 2-point field goals attempted by the player over the whole game. |
| `two_pointers_percentage` | numeric | 2-point field goals percentage by the player over the whole game, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `three_pointers_made` | integer | 3-point field goals made by the player over the whole game. |
| `three_pointers_missed` | integer | 3-point field goals missed by the player over the whole game. |
| `three_pointers_attempted` | integer | 3-point field goals attempted by the player over the whole game. |
| `three_pointers_percentage` | numeric | 3-point field goals percentage by the player over the whole game, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `free_throws_made` | integer | Free throws made by the player over the whole game. |
| `free_throws_missed` | integer | Free throws missed by the player over the whole game. |
| `free_throws_attempted` | integer | Free throws attempted by the player over the whole game. |
| `free_throws_percentage` | numeric | Free throws percentage by the player over the whole game, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `rebounds` | integer | Total rebounds by the player over the whole game (offensive + defensive). |
| `defensive_rebounds` | integer | Defensive rebounds by the player over the whole game. |
| `offensive_rebounds` | integer | Offensive rebounds by the player over the whole game. |
| `defensive_fouls` | integer | Fouls committed on defense by the player over the whole game. |
| `offensive_fouls` | integer | Fouls committed on offense by the player over the whole game. |
| `personal_fouls` | integer | Personal fouls by the player over the whole game (excludes technical, unsportsmanlike and disqualifying fouls). |
| `fouls` | integer | Fouls charged by the player over the whole game: personal + technical + unsportsmanlike + disqualifying; equals defensive_fouls + offensive_fouls (checked on 4,237 played player lines of 189 games). |
| `assists` | integer | Assists by the player over the whole game. |
| `steals` | integer | Steals by the player over the whole game. |
| `blocks` | integer | Blocked shots by the player over the whole game. |
| `turnovers` | integer | Turnovers committed by the player over the whole game; equals the sum of the *_turnovers type columns (checked on 4,237 played player lines of 189 games). |
| `points_in_paint` | integer | Points scored in the paint by the player over the whole game. |
| `second_chance_points` | integer | Points scored on second chances (after an offensive rebound) by the player over the whole game. |
| `fast_break_points` | integer | Points scored on the fast break by the player over the whole game. |
| `efficiency` | integer | Efficiency rating by the player over the whole game: (points + rebounds + assists + steals + blocks) - (missed field goals + missed free throws + turnovers); verified on all 4,237 played player lines of 189 games. |
| `efg` | numeric | Effective field-goal percentage by the player over the whole game, 0-100 as a string with one decimal rounded half up: (FGM + 0.5 x 3PM) / FGA; '0.0' without attempts. |
| `tsp` | numeric | True shooting percentage by the player over the whole game, 0-100 as a string with one decimal rounded half up: points / (2 x (FGA + 0.44 x FTA)); '0.0' without attempts. |
| `pir` | integer | Performance Index Rating by the player over the whole game: efficiency - fouls (verified on all 4,237 played player lines of 189 games). |
| `field_goals_made_in_the_paint` | integer | Field goals made in the paint by the player over the whole game. |
| `field_goals_missed_in_the_paint` | integer | Field goals missed in the paint by the player over the whole game. |
| `field_goals_attempted_in_the_paint` | integer | Field goals attempted in the paint by the player over the whole game. |
| `field_goals_made_on_fast_break` | integer | Field goals made on the fast break by the player over the whole game. |
| `field_goals_missed_on_fast_break` | integer | Field goals missed on the fast break by the player over the whole game. |
| `field_goals_attempted_on_fast_break` | integer | Field goals attempted on the fast break by the player over the whole game. |
| `field_goals_made_on_second_chance` | integer | Field goals made on a second chance (after an offensive rebound) by the player over the whole game. |
| `field_goals_missed_on_second_chance` | integer | Field goals missed on a second chance (after an offensive rebound) by the player over the whole game. |
| `field_goals_attempted_on_second_chance` | integer | Field goals attempted on a second chance (after an offensive rebound) by the player over the whole game. |
| `technical_fouls` | integer | Technical fouls by the player over the whole game. |
| `unsportsmanlike_fouls` | integer | Unsportsmanlike fouls by the player over the whole game. |
| `disqualifying_fouls` | integer | Disqualifying fouls by the player over the whole game. |
| `bad_pass_turnovers` | integer | Turnovers of type 'bad pass' by the player over the whole game. |
| `ball_handling_turnovers` | integer | Turnovers of type 'ball-handling error' by the player over the whole game. |
| `out_of_bounds_turnovers` | integer | Turnovers of type 'out of bounds' by the player over the whole game. |
| `travel_turnovers` | integer | Turnovers of type 'traveling' by the player over the whole game. |
| `three_seconds_turnovers` | integer | Turnovers of type 'three-second violation' by the player over the whole game. |
| `five_seconds_turnovers` | integer | Turnovers of type 'five-second violation' by the player over the whole game. |
| `back_court_turnovers` | integer | Turnovers of type 'back-court violation' by the player over the whole game. |
| `offensive_goal_tending_turnovers` | integer | Turnovers of type 'offensive goaltending' by the player over the whole game. |
| `double_dribble_turnovers` | integer | Turnovers of type 'double dribble' by the player over the whole game. |
| `carry_turnovers` | integer | Turnovers of type 'carrying' by the player over the whole game. |
| `offensive_foul_turnovers` | integer | Turnovers of type 'offensive foul' by the player over the whole game. |
| `other_turnovers` | integer | Turnovers of type 'other' by the player over the whole game. |
| `points_off_turnovers` | integer | Points scored off opponent turnovers by the player over the whole game. |
| `two_pointers_jump_shot_made` | integer | 2-point field goals made that were a jump shot (standing or catch-and-shoot) by the player over the whole game. |
| `two_pointers_jump_shot_missed` | integer | 2-point field goals missed that were a jump shot (standing or catch-and-shoot) by the player over the whole game. |
| `two_pointers_jump_shot_attempted` | integer | 2-point field goals attempted that were a jump shot (standing or catch-and-shoot) by the player over the whole game. |
| `three_pointers_jump_shot_made` | integer | 3-point field goals made that were a jump shot (standing or catch-and-shoot) by the player over the whole game. |
| `three_pointers_jump_shot_missed` | integer | 3-point field goals missed that were a jump shot (standing or catch-and-shoot) by the player over the whole game. |
| `three_pointers_jump_shot_attempted` | integer | 3-point field goals attempted that were a jump shot (standing or catch-and-shoot) by the player over the whole game. |
| `two_pointers_layup_made` | integer | 2-point field goals made that were a layup by the player over the whole game. |
| `two_pointers_layup_missed` | integer | 2-point field goals missed that were a layup by the player over the whole game. |
| `two_pointers_layup_attempted` | integer | 2-point field goals attempted that were a layup by the player over the whole game. |
| `two_pointers_driving_layup_made` | integer | 2-point field goals made that were a driving layup by the player over the whole game. |
| `two_pointers_driving_layup_missed` | integer | 2-point field goals missed that were a driving layup by the player over the whole game. |
| `two_pointers_driving_layup_attempted` | integer | 2-point field goals attempted that were a driving layup by the player over the whole game. |
| `two_pointers_dunk_made` | integer | 2-point field goals made that were a dunk by the player over the whole game. |
| `two_pointers_dunk_missed` | integer | 2-point field goals missed that were a dunk by the player over the whole game. |
| `two_pointers_dunk_attempted` | integer | 2-point field goals attempted that were a dunk by the player over the whole game. |
| `two_pointers_putback_dunk_made` | integer | 2-point field goals made that were a putback dunk (off an offensive rebound) by the player over the whole game. |
| `two_pointers_putback_dunk_missed` | integer | 2-point field goals missed that were a putback dunk (off an offensive rebound) by the player over the whole game. |
| `two_pointers_putback_dunk_attempted` | integer | 2-point field goals attempted that were a putback dunk (off an offensive rebound) by the player over the whole game. |
| `two_pointers_putback_tip_in_made` | integer | 2-point field goals made that were a putback tip-in (off an offensive rebound) by the player over the whole game. |
| `two_pointers_putback_tip_in_missed` | integer | 2-point field goals missed that were a putback tip-in (off an offensive rebound) by the player over the whole game. |
| `two_pointers_putback_tip_in_attempted` | integer | 2-point field goals attempted that were a putback tip-in (off an offensive rebound) by the player over the whole game. |
| `two_pointers_alley_oop_made` | integer | 2-point field goals made that were a alley-oop by the player over the whole game. |
| `two_pointers_alley_oop_missed` | integer | 2-point field goals missed that were a alley-oop by the player over the whole game. |
| `two_pointers_alley_oop_attempted` | integer | 2-point field goals attempted that were a alley-oop by the player over the whole game. |
| `two_pointers_hook_shot_made` | integer | 2-point field goals made that were a hook shot by the player over the whole game. |
| `two_pointers_hook_shot_missed` | integer | 2-point field goals missed that were a hook shot by the player over the whole game. |
| `two_pointers_hook_shot_attempted` | integer | 2-point field goals attempted that were a hook shot by the player over the whole game. |
| `three_pointers_hook_shot_made` | integer | 3-point field goals made that were a hook shot by the player over the whole game. |
| `three_pointers_hook_shot_missed` | integer | 3-point field goals missed that were a hook shot by the player over the whole game. |
| `three_pointers_hook_shot_attempted` | integer | 3-point field goals attempted that were a hook shot by the player over the whole game. |
| `two_pointers_floating_jump_shot_made` | integer | 2-point field goals made that were a floating jump shot (floater) by the player over the whole game. |
| `two_pointers_floating_jump_shot_missed` | integer | 2-point field goals missed that were a floating jump shot (floater) by the player over the whole game. |
| `two_pointers_floating_jump_shot_attempted` | integer | 2-point field goals attempted that were a floating jump shot (floater) by the player over the whole game. |
| `three_pointers_floating_jump_shot_made` | integer | 3-point field goals made that were a floating jump shot (floater) by the player over the whole game. |
| `three_pointers_floating_jump_shot_missed` | integer | 3-point field goals missed that were a floating jump shot (floater) by the player over the whole game. |
| `three_pointers_floating_jump_shot_attempted` | integer | 3-point field goals attempted that were a floating jump shot (floater) by the player over the whole game. |
| `two_pointers_fadeaway_jump_shot_made` | integer | 2-point field goals made that were a fadeaway jump shot by the player over the whole game. |
| `two_pointers_fadeaway_jump_shot_missed` | integer | 2-point field goals missed that were a fadeaway jump shot by the player over the whole game. |
| `two_pointers_fadeaway_jump_shot_attempted` | integer | 2-point field goals attempted that were a fadeaway jump shot by the player over the whole game. |
| `three_pointers_fadeaway_jump_shot_made` | integer | 3-point field goals made that were a fadeaway jump shot by the player over the whole game. |
| `three_pointers_fadeaway_jump_shot_missed` | integer | 3-point field goals missed that were a fadeaway jump shot by the player over the whole game. |
| `three_pointers_fadeaway_jump_shot_attempted` | integer | 3-point field goals attempted that were a fadeaway jump shot by the player over the whole game. |
| `two_pointers_turnaround_jump_shot_made` | integer | 2-point field goals made that were a turnaround jump shot by the player over the whole game. |
| `two_pointers_turnaround_jump_shot_missed` | integer | 2-point field goals missed that were a turnaround jump shot by the player over the whole game. |
| `two_pointers_turnaround_jump_shot_attempted` | integer | 2-point field goals attempted that were a turnaround jump shot by the player over the whole game. |
| `three_pointers_turnaround_jump_shot_made` | integer | 3-point field goals made that were a turnaround jump shot by the player over the whole game. |
| `three_pointers_turnaround_jump_shot_missed` | integer | 3-point field goals missed that were a turnaround jump shot by the player over the whole game. |
| `three_pointers_turnaround_jump_shot_attempted` | integer | 3-point field goals attempted that were a turnaround jump shot by the player over the whole game. |
| `two_pointers_step_back_jump_shot_made` | integer | 2-point field goals made that were a step-back jump shot by the player over the whole game. |
| `two_pointers_step_back_jump_shot_missed` | integer | 2-point field goals missed that were a step-back jump shot by the player over the whole game. |
| `two_pointers_step_back_jump_shot_attempted` | integer | 2-point field goals attempted that were a step-back jump shot by the player over the whole game. |
| `three_pointers_step_back_jump_shot_made` | integer | 3-point field goals made that were a step-back jump shot by the player over the whole game. |
| `three_pointers_step_back_jump_shot_missed` | integer | 3-point field goals missed that were a step-back jump shot by the player over the whole game. |
| `three_pointers_step_back_jump_shot_attempted` | integer | 3-point field goals attempted that were a step-back jump shot by the player over the whole game. |
| `two_pointers_pull_up_jump_shot_made` | integer | 2-point field goals made that were a pull-up jump shot by the player over the whole game. |
| `two_pointers_pull_up_jump_shot_missed` | integer | 2-point field goals missed that were a pull-up jump shot by the player over the whole game. |
| `two_pointers_pull_up_jump_shot_attempted` | integer | 2-point field goals attempted that were a pull-up jump shot by the player over the whole game. |
| `three_pointers_pull_up_jump_shot_made` | integer | 3-point field goals made that were a pull-up jump shot by the player over the whole game. |
| `three_pointers_pull_up_jump_shot_missed` | integer | 3-point field goals missed that were a pull-up jump shot by the player over the whole game. |
| `three_pointers_pull_up_jump_shot_attempted` | integer | 3-point field goals attempted that were a pull-up jump shot by the player over the whole game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_box_team_periods` / `tpblBoxTeamPeriods`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The box score echoes no game id, so a box frame parsed without the request stamp has a null game_id. |
| `side` | character | Side of the game: home or away (the API lists the home team first and never infers it from the venue). |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `team` | character | Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `gohoops_squad_id` | integer | GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `period` | integer | Quarter number of the row: 1-4 regulation, 5 = the first overtime, 6 = the second. |
| `won_score` | integer | Team-row field: points the team scored in this quarter alone. Player stat lines carry no value for it. |
| `time_on_court` | integer | Seconds on court by the team in this quarter (436 = 7:16). A team quarter sums its five players: 3600 = 5 x 720 s (12-minute quarter), 1500 = 5 x 300 s (5-minute overtime). |
| `lost_score` | integer | Team-row field: points the team conceded in this quarter alone. Not a player stat. |
| `total_won_score` | integer | Team-row field: points the team has scored up to and including this quarter (the last quarter's value is the final score). Not a player stat. |
| `total_lost_score` | integer | Team-row field: points the team has conceded up to and including this quarter. Not a player stat. |
| `field_goals_made` | integer | Field goals made by the team in this quarter. |
| `field_goals_missed` | integer | Field goals missed by the team in this quarter. |
| `field_goals_attempted` | integer | Field goals attempted by the team in this quarter. |
| `field_goals_percentage` | numeric | Field goals percentage by the team in this quarter, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `two_pointers_made` | integer | 2-point field goals made by the team in this quarter. |
| `two_pointers_missed` | integer | 2-point field goals missed by the team in this quarter. |
| `two_pointers_attempted` | integer | 2-point field goals attempted by the team in this quarter. |
| `two_pointers_percentage` | numeric | 2-point field goals percentage by the team in this quarter, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `three_pointers_made` | integer | 3-point field goals made by the team in this quarter. |
| `three_pointers_missed` | integer | 3-point field goals missed by the team in this quarter. |
| `three_pointers_attempted` | integer | 3-point field goals attempted by the team in this quarter. |
| `three_pointers_percentage` | numeric | 3-point field goals percentage by the team in this quarter, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `free_throws_made` | integer | Free throws made by the team in this quarter. |
| `free_throws_missed` | integer | Free throws missed by the team in this quarter. |
| `free_throws_attempted` | integer | Free throws attempted by the team in this quarter. |
| `free_throws_percentage` | numeric | Free throws percentage by the team in this quarter, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `rebounds` | integer | Total rebounds by the team in this quarter (offensive + defensive). |
| `defensive_rebounds` | integer | Defensive rebounds by the team in this quarter. |
| `offensive_rebounds` | integer | Offensive rebounds by the team in this quarter. |
| `defensive_fouls` | integer | Fouls committed on defense by the team in this quarter. |
| `offensive_fouls` | integer | Fouls committed on offense by the team in this quarter. |
| `personal_fouls` | integer | Personal fouls by the team in this quarter (excludes technical, unsportsmanlike and disqualifying fouls). |
| `fouls` | integer | Fouls charged by the team in this quarter: personal + technical + unsportsmanlike + disqualifying; equals defensive_fouls + offensive_fouls (checked on 4,237 played player lines of 189 games). |
| `assists` | integer | Assists by the team in this quarter. |
| `steals` | integer | Steals by the team in this quarter. |
| `blocks` | integer | Blocked shots by the team in this quarter. |
| `turnovers` | integer | Turnovers committed by the team in this quarter; equals the sum of the *_turnovers type columns (checked on 4,237 played player lines of 189 games). |
| `points_in_paint` | integer | Points scored in the paint by the team in this quarter. |
| `second_chance_points` | integer | Points scored on second chances (after an offensive rebound) by the team in this quarter. |
| `fast_break_points` | integer | Points scored on the fast break by the team in this quarter. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_box_teams` / `tpblBoxTeams`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The box score echoes no game id, so a box frame parsed without the request stamp has a null game_id. |
| `side` | character | Side of the game: home or away (the API lists the home team first and never infers it from the venue). |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `team` | character | Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `gohoops_squad_id` | integer | GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `opponent_team_id` | integer | TPBL team id of the other side of the game (franchise, 2-8). Joins team_id. |
| `field_goals_made` | integer | Field goals made by the team over the whole game. |
| `field_goals_missed` | integer | Field goals missed by the team over the whole game. |
| `field_goals_attempted` | integer | Field goals attempted by the team over the whole game. |
| `field_goals_percentage` | numeric | Field goals percentage by the team over the whole game, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `two_pointers_made` | integer | 2-point field goals made by the team over the whole game. |
| `two_pointers_missed` | integer | 2-point field goals missed by the team over the whole game. |
| `two_pointers_attempted` | integer | 2-point field goals attempted by the team over the whole game. |
| `two_pointers_percentage` | numeric | 2-point field goals percentage by the team over the whole game, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `three_pointers_made` | integer | 3-point field goals made by the team over the whole game. |
| `three_pointers_missed` | integer | 3-point field goals missed by the team over the whole game. |
| `three_pointers_attempted` | integer | 3-point field goals attempted by the team over the whole game. |
| `three_pointers_percentage` | numeric | 3-point field goals percentage by the team over the whole game, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `free_throws_made` | integer | Free throws made by the team over the whole game. |
| `free_throws_missed` | integer | Free throws missed by the team over the whole game. |
| `free_throws_attempted` | integer | Free throws attempted by the team over the whole game. |
| `free_throws_percentage` | numeric | Free throws percentage by the team over the whole game, 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `won_score` | integer | Team-row field: points the team scored in the whole game (the final score). |
| `total_won_score` | integer | Team-row field: points the team scored in the whole game (the final score; equals won_score on this line). |
| `lost_score` | integer | Team-row field: points the team conceded in the whole game (the opponent's final score). |
| `total_lost_score` | integer | Team-row field: points the team conceded in the whole game (equals lost_score on this line). |
| `rebounds` | integer | Total rebounds by the team over the whole game (offensive + defensive). |
| `defensive_rebounds` | integer | Defensive rebounds by the team over the whole game. |
| `offensive_rebounds` | integer | Offensive rebounds by the team over the whole game. |
| `defensive_fouls` | integer | Fouls committed on defense by the team over the whole game. |
| `offensive_fouls` | integer | Fouls committed on offense by the team over the whole game. |
| `personal_fouls` | integer | Personal fouls by the team over the whole game (excludes technical, unsportsmanlike and disqualifying fouls). |
| `fouls` | integer | Fouls charged by the team over the whole game: personal + technical + unsportsmanlike + disqualifying; equals defensive_fouls + offensive_fouls (checked on 4,237 played player lines of 189 games). |
| `assists` | integer | Assists by the team over the whole game. |
| `steals` | integer | Steals by the team over the whole game. |
| `blocks` | integer | Blocked shots by the team over the whole game. |
| `turnovers` | integer | Turnovers committed by the team over the whole game; equals the sum of the *_turnovers type columns (checked on 4,237 played player lines of 189 games). |
| `points_in_paint` | integer | Points scored in the paint by the team over the whole game. |
| `second_chance_points` | integer | Points scored on second chances (after an offensive rebound) by the team over the whole game. |
| `fast_break_points` | integer | Points scored on the fast break by the team over the whole game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_divisions` / `tpblDivisions`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = the 2025-26 season), the year asked for. Null when the body was parsed without the request stamp. |
| `season_id` | integer | TPBL season id (key space: TPBL seasons on api.tpbl.basketball; 1 = 2024-25, 2 = 2025-26, 3 = 2026-27): the \{season_id\} of the season game list and, equal to it, the \{event_id\} of /events/\{event_id\}/*. Not the GoHoops season id. Null when the body was parsed without the request stamp. |
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. Not the GoHoops division id. |
| `gohoops_division_id` | integer | GoHoops division id (key space: GoHoops divisions; e.g. 64 = the 2024-25 preseason, 65 = the 2024-25 regular season). Not the TPBL division id. |
| `gohoops_event_id` | integer | GoHoops event id (key space: GoHoops events, one per TPBL season; 319 = 2024-25, 490 = 2025-26, 613 = 2026-27). Not the TPBL season id and not the GoHoops season id. |
| `name` | character | Division name (Traditional Chinese: 熱身賽 = preseason (warm-up games), 例行賽 = regular season, 季後挑戰賽 = postseason challenge (play-in round), 季後賽 = playoffs, 冠軍賽 = finals). |
| `status` | character | Division status: COMPLETED or IN_PROGRESS. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_game` / `tpblGame`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = the 2025-26 season), the year asked for. Null when the body was parsed without the request stamp. |
| `season_id` | integer | TPBL season id (key space: TPBL seasons on api.tpbl.basketball; 1 = 2024-25, 2 = 2025-26, 3 = 2026-27): the \{season_id\} of the season game list and, equal to it, the \{event_id\} of /events/\{event_id\}/*. Not the GoHoops season id. Null when the body was parsed without the request stamp. |
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The box score echoes no game id, so a box frame parsed without the request stamp has a null game_id. |
| `gohoops_game_id` | integer | GoHoops game id (key space: GoHoops games; 1242 for TPBL game 6). Not the TPBL game id. |
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. Not the GoHoops division id. |
| `gohoops_division_id` | integer | GoHoops division id (key space: GoHoops divisions; e.g. 64 = the 2024-25 preseason, 65 = the 2024-25 regular season). Not the TPBL division id. |
| `gohoops_season_id` | integer | GoHoops season id (key space: GoHoops seasons, the id system the API echoes beside its own; 101 = 2024-25, 213 = 2025-26, 275 = 2026-27). Not the TPBL season id. Read from the home team. |
| `gohoops_event_id` | integer | GoHoops event id (key space: GoHoops events, one per TPBL season; 319 = 2024-25, 490 = 2025-26, 613 = 2026-27). Not the TPBL season id and not the GoHoops season id. Read from the home team. |
| `code` | character | Game code inside the division: the game number as text in the regular season ('1' ... '42'), a series label in the playoffs ('AG1' = series A game 1, 'G7' = finals game 7), '' for preseason games. |
| `status` | character | Game status. Observed: COMPLETED (finished) and NOT_STARTED (scheduled). A game in progress has is_live true. |
| `is_live` | logical | True while the game is being played; false for finished and scheduled games. |
| `periods` | integer | Number of quarters played: 4 for a regulation game, 5 for one overtime, 6 for two; 0 before tip-off. |
| `game_date` | date | Game date (Taiwan local date). |
| `game_day_of_week` | character | Traditional Chinese weekday in parentheses: (一) Mon, (二) Tue, (三) Wed, (四) Thu, (五) Fri, (六) Sat, (日) Sun. |
| `game_time` | character | Scheduled tip-off 'HH:MM:SS'. Taiwan local date and time (UTC+8 by every tip-off seen; the API sends no zone). |
| `tipoff` | datetime | Scheduled tip-off as a naive timestamp (no zone). Taiwan local date and time (UTC+8 by every tip-off seen; the API sends no zone). |
| `venue` | character | Venue name in Traditional Chinese (新莊體育館 = Xinzhuang Gymnasium, 和平籃球館 = Heping Basketball Gymnasium, 臺中洲際迷你蛋 = Taichung Intercontinental Mini Dome, 新竹縣體育館 = Hsinchu County Gymnasium, 高雄巨蛋 = Kaohsiung Arena, 桃園巨蛋 = Taoyuan Arena). |
| `attendance` | integer | Attendance as an integer, parsed from the API's visitors string; null before the game, when the API sends none or on a postponed game. |
| `home_team_id` | integer | Home TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `home_gohoops_team_id` | integer | Home GoHoops franchise id (key space: GoHoops franchises, 940-946; stable across seasons; = the TPBL team id + 938). |
| `home_gohoops_squad_id` | integer | Home GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `home_team` | character | Home team name. Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `home_alt_name` | character | Home team slug. Lowercase English slug of the team: aquas, dreamers, lioneers, leopards, dea, kings, mars. |
| `home_score` | integer | Home team final score (points scored); null before tip-off. |
| `away_team_id` | integer | Away TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `away_gohoops_team_id` | integer | Away GoHoops franchise id (key space: GoHoops franchises, 940-946; stable across seasons; = the TPBL team id + 938). |
| `away_gohoops_squad_id` | integer | Away GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `away_team` | character | Away team name. Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `away_alt_name` | character | Away team slug. Lowercase English slug of the team: aquas, dreamers, lioneers, leopards, dea, kings, mars. |
| `away_score` | integer | Away team final score (points scored); null before tip-off. |
| `recap_url` | character | YouTube recap URL; null when the game has none (the list can omit it, the game detail carries it). |
| `live_stream_url` | character | YouTube live-stream URL of the game; null when the API omits it. |
| `judgement_report_url` | character | URL of the referees' judgment report (a Google Drive file); null when none. |
| `ticket_url` | character | URL of the ticket page; null on most rows. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_games` / `tpblGames`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = the 2025-26 season), the year asked for. Null when the body was parsed without the request stamp. |
| `season_id` | integer | TPBL season id (key space: TPBL seasons on api.tpbl.basketball; 1 = 2024-25, 2 = 2025-26, 3 = 2026-27): the \{season_id\} of the season game list and, equal to it, the \{event_id\} of /events/\{event_id\}/*. Not the GoHoops season id. Null when the body was parsed without the request stamp. |
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The box score echoes no game id, so a box frame parsed without the request stamp has a null game_id. |
| `gohoops_game_id` | integer | GoHoops game id (key space: GoHoops games; 1242 for TPBL game 6). Not the TPBL game id. |
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. Not the GoHoops division id. |
| `gohoops_division_id` | integer | GoHoops division id (key space: GoHoops divisions; e.g. 64 = the 2024-25 preseason, 65 = the 2024-25 regular season). Not the TPBL division id. |
| `gohoops_season_id` | integer | GoHoops season id (key space: GoHoops seasons, the id system the API echoes beside its own; 101 = 2024-25, 213 = 2025-26, 275 = 2026-27). Not the TPBL season id. Read from the home team. |
| `gohoops_event_id` | integer | GoHoops event id (key space: GoHoops events, one per TPBL season; 319 = 2024-25, 490 = 2025-26, 613 = 2026-27). Not the TPBL season id and not the GoHoops season id. Read from the home team. |
| `code` | character | Game code inside the division: the game number as text in the regular season ('1' ... '42'), a series label in the playoffs ('AG1' = series A game 1, 'G7' = finals game 7), '' for preseason games. |
| `status` | character | Game status. Observed: COMPLETED (finished) and NOT_STARTED (scheduled). A game in progress has is_live true. |
| `is_live` | logical | True while the game is being played; false for finished and scheduled games. |
| `periods` | integer | Number of quarters played: 4 for a regulation game, 5 for one overtime, 6 for two; 0 before tip-off. |
| `game_date` | date | Game date (Taiwan local date). |
| `game_day_of_week` | character | Traditional Chinese weekday in parentheses: (一) Mon, (二) Tue, (三) Wed, (四) Thu, (五) Fri, (六) Sat, (日) Sun. |
| `game_time` | character | Scheduled tip-off 'HH:MM:SS'. Taiwan local date and time (UTC+8 by every tip-off seen; the API sends no zone). |
| `tipoff` | datetime | Scheduled tip-off as a naive timestamp (no zone). Taiwan local date and time (UTC+8 by every tip-off seen; the API sends no zone). |
| `venue` | character | Venue name in Traditional Chinese (新莊體育館 = Xinzhuang Gymnasium, 和平籃球館 = Heping Basketball Gymnasium, 臺中洲際迷你蛋 = Taichung Intercontinental Mini Dome, 新竹縣體育館 = Hsinchu County Gymnasium, 高雄巨蛋 = Kaohsiung Arena, 桃園巨蛋 = Taoyuan Arena). |
| `attendance` | integer | Attendance as an integer, parsed from the API's visitors string; null before the game, when the API sends none or on a postponed game. |
| `home_team_id` | integer | Home TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `home_gohoops_team_id` | integer | Home GoHoops franchise id (key space: GoHoops franchises, 940-946; stable across seasons; = the TPBL team id + 938). |
| `home_gohoops_squad_id` | integer | Home GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `home_team` | character | Home team name. Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `home_alt_name` | character | Home team slug. Lowercase English slug of the team: aquas, dreamers, lioneers, leopards, dea, kings, mars. |
| `home_score` | integer | Home team final score (points scored); null before tip-off. |
| `away_team_id` | integer | Away TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `away_gohoops_team_id` | integer | Away GoHoops franchise id (key space: GoHoops franchises, 940-946; stable across seasons; = the TPBL team id + 938). |
| `away_gohoops_squad_id` | integer | Away GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `away_team` | character | Away team name. Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `away_alt_name` | character | Away team slug. Lowercase English slug of the team: aquas, dreamers, lioneers, leopards, dea, kings, mars. |
| `away_score` | integer | Away team final score (points scored); null before tip-off. |
| `recap_url` | character | YouTube recap URL; null when the game has none (the list can omit it, the game detail carries it). |
| `live_stream_url` | character | YouTube live-stream URL of the game; null when the API omits it. |
| `judgement_report_url` | character | URL of the referees' judgment report (a Google Drive file); null when none. |
| `ticket_url` | character | URL of the ticket page; null on most rows. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_pbp` / `tpblPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The plays echo no game id, so a frame parsed without the request stamp has a null game_id. |
| `play_num` | integer | Number of the play in the feed's own order, from 1. The key of a row, with game_id. |
| `period` | integer | Quarter number of the row: 1-4 regulation, 5 = the first overtime, 6 = the second. |
| `seconds_left` | numeric | Seconds left in the quarter (720 at its start, 300 in overtime), with decimals. Plays are entered late now and then, so it can go up from one row to the next; null on a few rows. |
| `event_type` | character | Kind of play as a PascalCase enum: TwoPointer, ThreePointer, FreeThrow, Rebound, Assist, Steal, Block, Turnover, RosterFoul (a player's foul), BenchFoul, CrewFoul (the coach or the bench), Timeout, Rotation (a substitution). |
| `event_outcome` | character | Detail of the play: Made, Missed or AndOne (made with a foul) for a shot, Offensive or Defensive for a rebound, Entering or Leaving for a substitution, the kind of a foul, turnover or timeout; null for assists, steals and blocks. |
| `shot_type` | character | Kind of field goal as a PascalCase enum (JumpShot, Layup, DrivingLayup, Dunk, ...); null for free throws and for plays that are no shot. |
| `is_made` | logical | True when the shot or free throw went in; null for a play that is no shot. |
| `points` | integer | Points the play made: 0 for a miss, null for a play that is no shot. |
| `side` | character | Side of the team that made the play: home or away. |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `gohoops_squad_id` | integer | GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `team` | character | Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `player_id` | integer | TPBL player id (key space: TPBL players; one per person across seasons and teams): the \{player_id\} of the player routes. Not the GoHoops person id and not the roster id. |
| `gohoops_person_id` | integer | GoHoops person id (key space: GoHoops persons; one per human). Not the TPBL player id and not the roster id. |
| `gohoops_roster_id` | integer | GoHoops roster id (key space: GoHoops rosters = one player registered with one squad in one season; it changes when the player changes season or team). Joins tpbl_box_players and tpbl_roster; null for a play of the team. Not the TPBL player id and not the person id. |
| `player` | character | Player name (Traditional Chinese, or a transliteration for foreign players); null for a play of the team, such as a team rebound, a timeout or a coach's foul. |
| `number` | character | Jersey number as text (so '0' and '00' stay distinct). |
| `home_score` | integer | Home team score after the play (the API sends the score before it). |
| `away_score` | integer | Away team score after the play (the API sends the score before it). |
| `point_x` | integer | Shot position in MILLIMETERS, 0-28000 along the court length (a 28 m court). The hoops sit at x = 1575 (offense_basket 0) and x = 26425 (offense_basket 1), y = 7500. Same frame as the team shot list; null for free throws and for plays that are no shot. |
| `point_y` | integer | Shot position in MILLIMETERS, 0-15000 across the court (a 15 m court). The hoops sit at x = 1575 (offense_basket 0) and x = 26425 (offense_basket 1), y = 7500. The direction of y is unverified. Null for free throws and for plays that are no shot. |
| `offense_basket` | integer | Basket that the team of the play attacks in the quarter, on its defensive plays too: 0 = the hoop at x = 1575, 1 = the hoop at x = 26425; null for substitutions, timeouts and most free throws. |
| `event_order` | integer | Time stamp of the entry in milliseconds since 1970, the feed's own order field. Not a key: plays can share one, and it can fall from one quarter to the next. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_player_games` / `tpblPlayerGames`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | TPBL player id (key space: TPBL players; one per person across seasons and teams): the \{player_id\} of the player routes. Not the GoHoops person id and not the roster id. |
| `gohoops_person_id` | integer | GoHoops person id (key space: GoHoops persons; one per human). Not the TPBL player id and not the roster id. |
| `gohoops_roster_id` | integer | GoHoops roster id (key space: GoHoops rosters = one player registered with one squad in one season; it changes when the player changes season or team). Their roster in the division: join tpbl_box_players to tpbl_roster on it. Not the TPBL player id and not the person id. |
| `player` | character | Player name (Traditional Chinese, or a transliteration for foreign players). |
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. The division asked for. Not the GoHoops division id. |
| `gohoops_division_id` | integer | GoHoops division id (key space: GoHoops divisions; e.g. 64 = the 2024-25 preseason, 65 = the 2024-25 regular season). Not the TPBL division id. |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. The team the player played for in that game. |
| `team` | character | Name of the team the player played for in that game. Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The box score echoes no game id, so a box frame parsed without the request stamp has a null game_id. |
| `gohoops_game_id` | integer | GoHoops game id (key space: GoHoops games; 1242 for TPBL game 6). Not the TPBL game id. |
| `game_title` | character | Game title: the division name and the game number counted from the end ('例行賽 Game 124' = regular season, game 124). |
| `home_team_id` | integer | TPBL team id of the home team of the game (franchise, 2-8). |
| `away_team_id` | integer | TPBL team id of the away team of the game (franchise, 2-8). |
| `home_score` | integer | Home team final score in the game. |
| `away_score` | integer | Away team final score in the game. |
| `venue` | character | Venue name in Traditional Chinese (the API's game location). |
| `tipoff` | datetime | Scheduled tip-off as a naive timestamp (no zone). Taiwan local date and time (UTC+8 by every tip-off seen; the API sends no zone). |
| `periods_played` | integer | Number of quarters in which the player was on court in this game. |
| `score` | integer | Points scored by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `rebounds` | integer | Total rebounds by the player in the game of this row (accumulated_stats of a one-game row is that game's total) (offensive + defensive). |
| `assists` | integer | Assists by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `steals` | integer | Steals by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `blocks` | integer | Blocked shots by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `turnovers` | integer | Turnovers committed by the player in the game of this row (accumulated_stats of a one-game row is that game's total); equals the sum of the *_turnovers type columns (checked on 4,237 played player lines of 189 games). |
| `fouls` | integer | Fouls charged by the player in the game of this row (accumulated_stats of a one-game row is that game's total): personal + technical + unsportsmanlike + disqualifying; equals defensive_fouls + offensive_fouls (checked on 4,237 played player lines of 189 games). |
| `roster_fouls` | integer | Fouls charged to the roster member by the player in the game of this row (accumulated_stats of a one-game row is that game's total); equals fouls in the committed samples (meaning inferred from the name). |
| `bench_fouls` | integer | Fouls charged to the bench by the player in the game of this row (accumulated_stats of a one-game row is that game's total); 0 in every committed sample (meaning inferred from the name). |
| `time_on_court` | integer | Seconds on court by the player in the game of this row (accumulated_stats of a one-game row is that game's total) (436 = 7:16). A team quarter sums its five players: 3600 = 5 x 720 s (12-minute quarter), 1500 = 5 x 300 s (5-minute overtime). |
| `two_pointers_made` | integer | 2-point field goals made by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_missed` | integer | 2-point field goals missed by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_attempted` | integer | 2-point field goals attempted by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_made` | integer | 3-point field goals made by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_missed` | integer | 3-point field goals missed by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_attempted` | integer | 3-point field goals attempted by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `free_throws_made` | integer | Free throws made by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `free_throws_missed` | integer | Free throws missed by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `free_throws_attempted` | integer | Free throws attempted by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_made` | integer | Field goals made by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_missed` | integer | Field goals missed by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_attempted` | integer | Field goals attempted by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_made_in_the_paint` | integer | Field goals made in the paint by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_missed_in_the_paint` | integer | Field goals missed in the paint by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_attempted_in_the_paint` | integer | Field goals attempted in the paint by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_made_on_fast_break` | integer | Field goals made on the fast break by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_missed_on_fast_break` | integer | Field goals missed on the fast break by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_attempted_on_fast_break` | integer | Field goals attempted on the fast break by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_made_on_second_chance` | integer | Field goals made on a second chance (after an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_missed_on_second_chance` | integer | Field goals missed on a second chance (after an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `field_goals_attempted_on_second_chance` | integer | Field goals attempted on a second chance (after an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `defensive_rebounds` | integer | Defensive rebounds by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `offensive_rebounds` | integer | Offensive rebounds by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `offensive_fouls` | integer | Fouls committed on offense by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `defensive_fouls` | integer | Fouls committed on defense by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `personal_fouls` | integer | Personal fouls by the player in the game of this row (accumulated_stats of a one-game row is that game's total) (excludes technical, unsportsmanlike and disqualifying fouls). |
| `technical_fouls` | integer | Technical fouls by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `unsportsmanlike_fouls` | integer | Unsportsmanlike fouls by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `disqualifying_fouls` | integer | Disqualifying fouls by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `bad_pass_turnovers` | integer | Turnovers of type 'bad pass' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `ball_handling_turnovers` | integer | Turnovers of type 'ball-handling error' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `out_of_bounds_turnovers` | integer | Turnovers of type 'out of bounds' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `travel_turnovers` | integer | Turnovers of type 'traveling' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_seconds_turnovers` | integer | Turnovers of type 'three-second violation' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `five_seconds_turnovers` | integer | Turnovers of type 'five-second violation' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `back_court_turnovers` | integer | Turnovers of type 'back-court violation' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `offensive_goal_tending_turnovers` | integer | Turnovers of type 'offensive goaltending' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `double_dribble_turnovers` | integer | Turnovers of type 'double dribble' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `carry_turnovers` | integer | Turnovers of type 'carrying' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `offensive_foul_turnovers` | integer | Turnovers of type 'offensive foul' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `other_turnovers` | integer | Turnovers of type 'other' by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on court (standard definition; not independently checked). |
| `fast_break_points` | integer | Points scored on the fast break by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `second_chance_points` | integer | Points scored on second chances (after an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `points_in_paint` | integer | Points scored in the paint by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `points_off_turnovers` | integer | Points scored off opponent turnovers by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_jump_shot_made` | integer | 2-point field goals made that were a jump shot (standing or catch-and-shoot) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_jump_shot_missed` | integer | 2-point field goals missed that were a jump shot (standing or catch-and-shoot) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_jump_shot_attempted` | integer | 2-point field goals attempted that were a jump shot (standing or catch-and-shoot) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_jump_shot_made` | integer | 3-point field goals made that were a jump shot (standing or catch-and-shoot) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_jump_shot_missed` | integer | 3-point field goals missed that were a jump shot (standing or catch-and-shoot) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_jump_shot_attempted` | integer | 3-point field goals attempted that were a jump shot (standing or catch-and-shoot) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_layup_made` | integer | 2-point field goals made that were a layup by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_layup_missed` | integer | 2-point field goals missed that were a layup by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_layup_attempted` | integer | 2-point field goals attempted that were a layup by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_driving_layup_made` | integer | 2-point field goals made that were a driving layup by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_driving_layup_missed` | integer | 2-point field goals missed that were a driving layup by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_driving_layup_attempted` | integer | 2-point field goals attempted that were a driving layup by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_dunk_made` | integer | 2-point field goals made that were a dunk by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_dunk_missed` | integer | 2-point field goals missed that were a dunk by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_dunk_attempted` | integer | 2-point field goals attempted that were a dunk by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_putback_dunk_made` | integer | 2-point field goals made that were a putback dunk (off an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_putback_dunk_missed` | integer | 2-point field goals missed that were a putback dunk (off an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_putback_dunk_attempted` | integer | 2-point field goals attempted that were a putback dunk (off an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_putback_tip_in_made` | integer | 2-point field goals made that were a putback tip-in (off an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_putback_tip_in_missed` | integer | 2-point field goals missed that were a putback tip-in (off an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_putback_tip_in_attempted` | integer | 2-point field goals attempted that were a putback tip-in (off an offensive rebound) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_alley_oop_made` | integer | 2-point field goals made that were a alley-oop by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_alley_oop_missed` | integer | 2-point field goals missed that were a alley-oop by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_alley_oop_attempted` | integer | 2-point field goals attempted that were a alley-oop by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_hook_shot_made` | integer | 2-point field goals made that were a hook shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_hook_shot_missed` | integer | 2-point field goals missed that were a hook shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_hook_shot_attempted` | integer | 2-point field goals attempted that were a hook shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_hook_shot_made` | integer | 3-point field goals made that were a hook shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_hook_shot_missed` | integer | 3-point field goals missed that were a hook shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_hook_shot_attempted` | integer | 3-point field goals attempted that were a hook shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_floating_jump_shot_made` | integer | 2-point field goals made that were a floating jump shot (floater) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_floating_jump_shot_missed` | integer | 2-point field goals missed that were a floating jump shot (floater) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_floating_jump_shot_attempted` | integer | 2-point field goals attempted that were a floating jump shot (floater) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_floating_jump_shot_made` | integer | 3-point field goals made that were a floating jump shot (floater) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_floating_jump_shot_missed` | integer | 3-point field goals missed that were a floating jump shot (floater) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_floating_jump_shot_attempted` | integer | 3-point field goals attempted that were a floating jump shot (floater) by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_fadeaway_jump_shot_made` | integer | 2-point field goals made that were a fadeaway jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_fadeaway_jump_shot_missed` | integer | 2-point field goals missed that were a fadeaway jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_fadeaway_jump_shot_attempted` | integer | 2-point field goals attempted that were a fadeaway jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_fadeaway_jump_shot_made` | integer | 3-point field goals made that were a fadeaway jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_fadeaway_jump_shot_missed` | integer | 3-point field goals missed that were a fadeaway jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_fadeaway_jump_shot_attempted` | integer | 3-point field goals attempted that were a fadeaway jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_turnaround_jump_shot_made` | integer | 2-point field goals made that were a turnaround jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_turnaround_jump_shot_missed` | integer | 2-point field goals missed that were a turnaround jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_turnaround_jump_shot_attempted` | integer | 2-point field goals attempted that were a turnaround jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_turnaround_jump_shot_made` | integer | 3-point field goals made that were a turnaround jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_turnaround_jump_shot_missed` | integer | 3-point field goals missed that were a turnaround jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_turnaround_jump_shot_attempted` | integer | 3-point field goals attempted that were a turnaround jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_step_back_jump_shot_made` | integer | 2-point field goals made that were a step-back jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_step_back_jump_shot_missed` | integer | 2-point field goals missed that were a step-back jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_step_back_jump_shot_attempted` | integer | 2-point field goals attempted that were a step-back jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_step_back_jump_shot_made` | integer | 3-point field goals made that were a step-back jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_step_back_jump_shot_missed` | integer | 3-point field goals missed that were a step-back jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_step_back_jump_shot_attempted` | integer | 3-point field goals attempted that were a step-back jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_pull_up_jump_shot_made` | integer | 2-point field goals made that were a pull-up jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_pull_up_jump_shot_missed` | integer | 2-point field goals missed that were a pull-up jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `two_pointers_pull_up_jump_shot_attempted` | integer | 2-point field goals attempted that were a pull-up jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_pull_up_jump_shot_made` | integer | 3-point field goals made that were a pull-up jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_pull_up_jump_shot_missed` | integer | 3-point field goals missed that were a pull-up jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `three_pointers_pull_up_jump_shot_attempted` | integer | 3-point field goals attempted that were a pull-up jump shot by the player in the game of this row (accumulated_stats of a one-game row is that game's total). |
| `efficiency` | integer | Efficiency rating by the player in the game of this row (accumulated_stats of a one-game row is that game's total): (points + rebounds + assists + steals + blocks) - (missed field goals + missed free throws + turnovers); verified on all 4,237 played player lines of 189 games. |
| `pir` | integer | Performance index rating: efficiency minus fouls (the API's performance_index_rating; checked on 189 games of the box-score lines). |
| `two_pointers_percentage` | numeric | 2-point field goals percentage , 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `three_pointers_percentage` | numeric | 3-point field goals percentage , 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `free_throws_percentage` | numeric | Free throws percentage , 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `field_goals_percentage` | numeric | Field goals percentage , 0-100 as a string with one decimal ('57.1'); '0.0' without attempts. |
| `turnovers_percentage` | numeric | Turnover percentage, 0-100 (a one-decimal string on the API; the exact formula is not documented). |
| `efg` | numeric | Effective field-goal percentage, 0-100 (the API's effective_field_goals_percentage, a one-decimal string). |
| `tsp` | numeric | True-shooting percentage, 0-100 (the API's true_shooting_percentage, a one-decimal string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_player_shots` / `tpblPlayerShots`

| col_name | type | description |
|---|---|---|
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. Not the GoHoops division id. |
| `player_id` | integer | TPBL player id (key space: TPBL players; one per person across seasons and teams): the \{player_id\} of the player routes. Not the GoHoops person id and not the roster id. |
| `is_made` | logical | True when the shot went in. |
| `point_x` | integer | Shot position in MILLIMETERS, 0-28000 along the court length (a 28 m court). The hoops sit at x = 1575 (offense_basket 0) and x = 26425 (offense_basket 1), y = 7500. Same frame as the team list, where it was verified; here it is only checked to stay on the court. |
| `point_y` | integer | Shot position in MILLIMETERS, 0-15000 across the court (a 15 m court). The hoops sit at x = 1575 (offense_basket 0) and x = 26425 (offense_basket 1), y = 7500. The direction of y is unverified. |
| `offense_basket` | integer | Basket the player's team attacked: 0 = the hoop at x = 1575, 1 = the hoop at x = 26425. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_referees` / `tpblReferees`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | TPBL game id (key space: TPBL games on api.tpbl.basketball): the \{game_id\} of the game routes. Not sequential by date (2024-25 = 1-1367, 2025-26 = 1371-8641, 2026-27 = 27535-27667). The box score echoes no game id, so a box frame parsed without the request stamp has a null game_id. |
| `sequence` | integer | Position in the crew as the API lists it: 1 = the chief referee. |
| `referee_id` | integer | TPBL referee id (key space: TPBL referees on api.tpbl.basketball). Not the GoHoops referee id. |
| `gohoops_referee_id` | integer | GoHoops referee id (key space: GoHoops referees). Not the TPBL referee id. |
| `name` | character | Referee name in Traditional Chinese. Names only: no contact or birth data is published. |
| `role` | character | Crew role enum: BASKETBALL_CHIEF_REFEREE = crew chief, BASKETBALL_FIRST_ASSISTANT_REFEREE = first assistant (umpire 1), BASKETBALL_SECOND_ASSISTANT_REFEREE = second assistant (umpire 2). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_roster` / `tpblRoster`

| col_name | type | description |
|---|---|---|
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. Not the GoHoops division id. |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `team` | character | Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `player_id` | integer | TPBL player id (key space: TPBL players; one per person across seasons and teams): the \{player_id\} of the player routes. Not the GoHoops person id and not the roster id. |
| `gohoops_person_id` | integer | GoHoops person id (key space: GoHoops persons; one per human). Not the TPBL player id and not the roster id. |
| `gohoops_roster_id` | integer | GoHoops roster id (key space: GoHoops rosters = one player registered with one squad in one season; it changes when the player changes season or team). The key of the box score players: join tpbl_box_players to tpbl_roster on it. Not the TPBL player id and not the person id. |
| `gohoops_squad_id` | integer | GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `gohoops_event_id` | integer | GoHoops event id (key space: GoHoops events, one per TPBL season; 319 = 2024-25, 490 = 2025-26, 613 = 2026-27). Not the TPBL season id and not the GoHoops season id. |
| `gohoops_season_id` | integer | GoHoops season id (key space: GoHoops seasons, the id system the API echoes beside its own; 101 = 2024-25, 213 = 2025-26, 275 = 2026-27). Not the TPBL season id. |
| `player` | character | Player name (Traditional Chinese, or a transliteration for foreign players). |
| `alt_name` | character | Romanized name (e.g. 'Chian Kuang-Chien'); '' when none. |
| `number` | character | Jersey number as text (so '0' and '00' stay distinct). |
| `position` | character | Playing position as a PascalCase enum: PointGuard, ShootingGuard, SmallForward, PowerForward, Center, and the combinations PointGuardAndShootingGuard, ShootingGuardAndSmallForward, SmallForwardAndPowerForward and PowerForwardAndCenter; '' when unset. |
| `birth_date` | date | Date of birth; null when the API has none, or sends no YYYY-MM-DD date. |
| `height_cm` | integer | Height in centimeters. |
| `weight_kg` | numeric | Weight in kilograms (a number; fractions possible). |
| `nationality` | character | Nationality text: 'Local' for a Taiwan-born player, '' when unset. |
| `national_identity` | character | Player category: 'Local' (Taiwanese), '' when unset (foreign and naturalized categories use other strings). |
| `national_identity_detail` | character | Free-text detail on the category; '' in every sample. |
| `registered` | logical | True when the player is registered with the squad. |
| `is_listing` | logical | True when the player is shown on the team's public roster page. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_seasons` / `tpblSeasons`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year, read from the label '2024-2025 賽季' (賽季 = season): 2025 for 2024-25. |
| `season_id` | integer | TPBL season id (key space: TPBL seasons on api.tpbl.basketball; 1 = 2024-25, 2 = 2025-26, 3 = 2026-27): the \{season_id\} of the season game list and, equal to it, the \{event_id\} of /events/\{event_id\}/*. Not the GoHoops season id. |
| `gohoops_season_id` | integer | GoHoops season id (key space: GoHoops seasons, the id system the API echoes beside its own; 101 = 2024-25, 213 = 2025-26, 275 = 2026-27). Not the TPBL season id. |
| `name` | character | Season label in Traditional Chinese: '2024-2025 賽季' = 'season 2024-2025'. |
| `status` | character | Season status: COMPLETED or IN_PROGRESS. |
| `started_at` | character | Season start, 'YYYY-MM-DD 00:00:00' text. Preseason games can be played before it (the 2026-27 start is 2026-10-17, its first games were played 2026-10-09). |
| `ended_at` | character | Season end, 'YYYY-MM-DD 00:00:00' text (the planned end for a season in progress). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_standings` / `tpblStandings`

| col_name | type | description |
|---|---|---|
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. Not the GoHoops division id. |
| `rank` | integer | Rank in the division, 1-based. |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `gohoops_team_id` | integer | GoHoops franchise id (key space: GoHoops franchises, 940-946; stable across seasons; = the TPBL team id + 938). |
| `gohoops_squad_id` | integer | GoHoops squad id (key space: GoHoops squads = one team in one season: 8209-8215 in 2024-25, 11931-11937 in 2025-26, 15536-15542 in 2026-27; it changes every season). |
| `team` | character | Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `alt_name` | character | Lowercase English slug of the team: aquas, dreamers, lioneers, leopards, dea, kings, mars. |
| `won` | integer | Games won in the division so far. |
| `lost` | integer | Games lost in the division so far. |
| `drawn` | integer | Games drawn (always 0 in basketball). |
| `games_behind` | numeric | Games behind the leader (0 for the leader); a whole number in every captured division, read as a float so half games cannot break the dtype. |
| `streak` | character | Current streak: 'W' + count for wins, 'L' + count for losses (W2 = two straight wins). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_standings_against` / `tpblStandingsAgainst`

| col_name | type | description |
|---|---|---|
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. Not the GoHoops division id. |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. The ranked team. |
| `opponent_team_id` | integer | TPBL team id of the opponent (franchise, 2-8). Joins team_id. |
| `opponent_gohoops_team_id` | integer | GoHoops franchise id (key space: GoHoops franchises, 940-946; stable across seasons; = the TPBL team id + 938). The opponent. |
| `opponent` | character | Opponent name. Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `won` | integer | Games the ranked team won against this opponent in the division. |
| `lost` | integer | Games the ranked team lost against this opponent in the division. |
| `drawn` | integer | Games drawn against this opponent (always 0). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_team_shots` / `tpblTeamShots`

| col_name | type | description |
|---|---|---|
| `division_id` | integer | TPBL division id (key space: TPBL divisions, one competition phase of one season; 1, 2, 5, 6, 7 = 2024-25, 8, 9, 11, 12, 35 = 2025-26, 655, 656 = 2026-27): the \{division_id\} of every division route. Not the GoHoops division id. |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `rounds` | character | The quarter filter asked for, comma-separated ('1' or '1,2'); null when all quarters were asked. |
| `is_made` | logical | True when the shot went in. |
| `point_x` | integer | Shot position in MILLIMETERS, 0-28000 along the court length (a 28 m court). The hoops sit at x = 1575 (offense_basket 0) and x = 26425 (offense_basket 1), y = 7500. Verified on 2,971 shots of one team: the made rate within 1.2 m of the hoop is 62-71 %. Which baseline is x = 0 is unverified. |
| `point_y` | integer | Shot position in MILLIMETERS, 0-15000 across the court (a 15 m court). The hoops sit at x = 1575 (offense_basket 0) and x = 26425 (offense_basket 1), y = 7500. The direction of y is unverified. |
| `offense_basket` | integer | Basket the team attacked: 0 = the hoop at x = 1575, 1 = the hoop at x = 26425. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tpbl_teams` / `tpblTeams`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = the 2025-26 season), the year asked for. Null when the body was parsed without the request stamp. |
| `season_id` | integer | TPBL season id (key space: TPBL seasons on api.tpbl.basketball; 1 = 2024-25, 2 = 2025-26, 3 = 2026-27): the \{season_id\} of the season game list and, equal to it, the \{event_id\} of /events/\{event_id\}/*. Not the GoHoops season id. Null when the body was parsed without the request stamp. |
| `team_id` | integer | TPBL team id (key space: TPBL teams = franchises, 2-8 so far; stable across seasons): the \{team_id\} of the division team routes. Not the GoHoops franchise id and not the squad id. |
| `gohoops_team_id` | integer | GoHoops franchise id (key space: GoHoops franchises, 940-946; stable across seasons; = the TPBL team id + 938). |
| `name` | character | Team name in Traditional Chinese with the sponsor (高雄全家海神 = Kaohsiung Aquas, 福爾摩沙夢想家 = Formosa Dreamers, 新竹御嵿攻城獅 = Hsinchu Lioneers, 桃園台啤永豐雲豹 = Taoyuan Leopards, 新北中信特攻 = New Taipei CTBC DEA, 新北國王 = New Taipei Kings, 臺北台新戰神 = Taipei Mars). |
| `is_real_team` | logical | True for a real club; false for a bracket placeholder (67 '高順位隊伍' = higher-seed team, 68 '低順位隊伍' = lower-seed team in 2025-26). |
| `status` | character | Team status. 'ACTIVE' is the only value seen in every sampled route; the full set of statuses is unknown. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/tpbl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
