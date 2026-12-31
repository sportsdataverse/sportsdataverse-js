---
title: scb
sidebar_label: scb
sidebar_position: 99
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


# `scb` — native provider reference

- **namespace:** `sdv.scb` *(standalone — not an ESPN league)*
- **families:** SCB basketball API (BBL, DBBL)
- **wrappers:** 23 native

`scb` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.scb`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.scb.scbPlayoffGames({ season: 2026, parsed: true });
```

## Native API — SCB basketball API (BBL, DBBL)

Flat (non-ESPN) wrappers for [SCB basketball API (BBL, DBBL)](https://www.easycredit-bbl.de). Host: `https://api.basketball-bundesliga.de`. Each method is exposed under BOTH its snake_case name `scb_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.scb`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `scb_game` / `scbGame` | `https://api.basketball-bundesliga.de/games/{game_id}` | `game_id`\* | `league` | `parse_scb_games` | — |
| `scb_game_actions` / `scbGameActions` | `https://api.basketball-bundesliga.de/games/{game_id}/stats` | `game_id`\* | `league` | `parse_scb_game_actions` | — |
| `scb_game_players` / `scbGamePlayers` | `https://api.basketball-bundesliga.de/games/{game_id}/stats` | `game_id`\* | `league` | `parse_scb_game_players` | — |
| `scb_game_teams` / `scbGameTeams` | `https://api.basketball-bundesliga.de/games/{game_id}/stats` | `game_id`\* | `league` | `parse_scb_game_teams` | — |
| `scb_games` / `scbGames` | `https://api.basketball-bundesliga.de/games` | — | `league`, `season` → `seasonId`, `competition`, `game_type` → `gameType`, `team_id` → `seasonTeamId`, `page_size` → `pageSize` | `parse_scb_games` | — |
| `scb_games_recent` / `scbGamesRecent` | `https://api.basketball-bundesliga.de/games/recent` | — | `league`, `slot_size` → `slotSize` | `parse_scb_games_recent` | — |
| `scb_player_statistics` / `scbPlayerStatistics` | `https://api.basketball-bundesliga.de/seasons/{season}/player-statistics` | `season`\* | `league`, `display_type` → `displayType` | `parse_scb_player_statistics` | — |
| `scb_playoff_games` / `scbPlayoffGames` | `https://api.basketball-bundesliga.de/seasons/{season}/playoff-tree` | `season`\* | `league` | `parse_scb_playoff_games` | — |
| `scb_playoff_series` / `scbPlayoffSeries` | `https://api.basketball-bundesliga.de/seasons/{season}/playoff-tree` | `season`\* | `league` | `parse_scb_playoff_series` | — |
| `scb_records_per_game` / `scbRecordsPerGame` | `https://api.basketball-bundesliga.de/records/per-game/{season}` | `season`\* | `league` | `parse_scb_records_per_game` | — |
| `scb_records_season_averages` / `scbRecordsSeasonAverages` | `https://api.basketball-bundesliga.de/records/season-averages` | — | `league` | `parse_scb_records_season_averages` | — |
| `scb_referees` / `scbReferees` | `https://api.basketball-bundesliga.de/referees` | — | `page_size` → `pageSize` | `parse_scb_referees` | — |
| `scb_season_player` / `scbSeasonPlayer` | `https://api.basketball-bundesliga.de/season-players/{season_player_id}` | `season_player_id`\* | `league` | `parse_scb_season_player` | — |
| `scb_season_players` / `scbSeasonPlayers` | `https://api.basketball-bundesliga.de/seasons/{season}` | `season`\* | `league` | `parse_scb_season_players` | — |
| `scb_season_teams` / `scbSeasonTeams` | `https://api.basketball-bundesliga.de/seasons/{season}` | `season`\* | `league` | `parse_scb_season_teams` | — |
| `scb_seasons` / `scbSeasons` | `https://api.basketball-bundesliga.de/seasons` | — | `league` | `parse_scb_seasons` | — |
| `scb_standings` / `scbStandings` | `https://api.basketball-bundesliga.de/standings` | — | `league`, `season` → `seasonId`, `competition` | `parse_scb_standings` | — |
| `scb_team` / `scbTeam` | `https://api.basketball-bundesliga.de/teams/{team_id}` | `team_id`\* | `league` | `parse_scb_team` | — |
| `scb_team_rosters` / `scbTeamRosters` | `https://api.basketball-bundesliga.de/transfers/teams` | — | — | `parse_scb_team_rosters` | — |
| `scb_team_seasons` / `scbTeamSeasons` | `https://api.basketball-bundesliga.de/teams/{team_id}` | `team_id`\* | `league` | `parse_scb_team_seasons` | — |
| `scb_team_statistics` / `scbTeamStatistics` | `https://api.basketball-bundesliga.de/seasons/{season}/team-statistics` | `season`\* | `league`, `display_type` → `displayType` | `parse_scb_team_statistics` | — |
| `scb_transfers` / `scbTransfers` | `https://api.basketball-bundesliga.de/transfers` | — | — | `parse_scb_transfers` | — |
| `scb_transfers_teams` / `scbTransfersTeams` | `https://api.basketball-bundesliga.de/transfers/teams` | — | — | `parse_scb_transfers_teams` | — |

### Returns — `scb_game` / `scbGame`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `game_id` | character | Game id, a string; unique within a league only (BBL and DBBL overlap), and not chronological. |
| `competition` | character | Competition: BBL, BBL_CUP (Pokal), ALLSTAR, CHAMPIONS_CUP on the BBL host; DBBL, DBBL_CUP on the DBBL host. |
| `stage` | character | Stage: MAIN_ROUND (Hauptrunde, regular season), PLAYINS, FIRST_ROUND, SECOND_ROUND, ROUND_OF_16 (Achtelfinale), ROUND_OF_8 (Viertelfinale), SEMI_FINALS, FINALS, THIRD_PLACE_GAME, QUALIFICATION, GROUP_STAGE. |
| `status` | character | Game status: PRE (scheduled), LIVE, POST (ended, not yet official), OFFICIAL (final). |
| `stat_status` | character | Live-stats feed status code. Observed: E (ended; German Ende), N (not started), 1 (old games), empty string. Meaning inferred. |
| `game_progress` | character | Live progress code: E (ended), empty or null before the game. Meaning inferred. |
| `scheduled_time` | character | Scheduled tip-off, ISO 8601 UTC. |
| `match_day` | integer | Round number within the stage (Spieltag). |
| `is_tbd` | logical | Date or time not yet fixed. |
| `is_hidden` | logical | True when the API hides the game (0/1 on /games, a boolean on the header). |
| `home_team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `home_season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `home_team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `home_tlc` | character | Three-letter club code. |
| `home_is_foreign` | logical | The team is not in this league (cup opponents from the ProA / ProB). |
| `home_rank` | integer | The team's current table position. |
| `home_streak` | character | Current streak: W or L; empty when none. |
| `home_streak_count` | integer | Length of the current streak. |
| `home_last10_victories` | integer | Wins in the last 10 games. |
| `home_last10_losses` | integer | Losses in the last 10 games. |
| `home_total_games` | integer | Games the home team has played so far (the API sends it as a string). |
| `guest_team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `guest_season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `guest_team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `guest_tlc` | character | Three-letter club code. |
| `guest_is_foreign` | logical | The team is not in this league (cup opponents from the ProA / ProB). |
| `guest_rank` | integer | The team's current table position. |
| `guest_streak` | character | Current streak: W or L; empty when none. |
| `guest_streak_count` | integer | Length of the current streak. |
| `guest_last10_victories` | integer | Wins in the last 10 games. |
| `guest_last10_losses` | integer | Losses in the last 10 games. |
| `guest_total_games` | integer | Games the guest team has played so far (the API sends it as a string). |
| `home_score` | integer | Home team final score. |
| `guest_score` | integer | Guest team final score. |
| `latest_period` | integer | Number of the last period played (4 = Q4, 5 = OT1, ...); the API sends `Q4` on /games and 4 on /games/recent. Null before the game. |
| `spectators` | integer | Attendance; 0 when not recorded. |
| `home_q1_score` | integer | Home team points in quarter 1; 0 when quarter scores were not recorded. |
| `home_q2_score` | integer | Home team points in quarter 2; 0 when quarter scores were not recorded. |
| `home_q3_score` | integer | Home team points in quarter 3; 0 when quarter scores were not recorded. |
| `home_q4_score` | integer | Home team points in quarter 4; 0 when quarter scores were not recorded. |
| `home_ot1_score` | integer | Home team points in overtime 1; 0 when not played (null from OT5 on in old seasons). |
| `home_ot2_score` | integer | Home team points in overtime 2; 0 when not played (null from OT5 on in old seasons). |
| `home_ot3_score` | integer | Home team points in overtime 3; 0 when not played (null from OT5 on in old seasons). |
| `home_ot4_score` | integer | Home team points in overtime 4; 0 when not played (null from OT5 on in old seasons). |
| `home_ot5_score` | integer | Home team points in overtime 5; 0 when not played (null from OT5 on in old seasons). |
| `home_ot6_score` | integer | Home team points in overtime 6; 0 when not played (null from OT5 on in old seasons). |
| `home_ot7_score` | integer | Home team points in overtime 7; 0 when not played (null from OT5 on in old seasons). |
| `home_ot8_score` | integer | Home team points in overtime 8; 0 when not played (null from OT5 on in old seasons). |
| `home_ot9_score` | integer | Home team points in overtime 9; 0 when not played (null from OT5 on in old seasons). |
| `guest_q1_score` | integer | Guest team points in quarter 1; 0 when quarter scores were not recorded. |
| `guest_q2_score` | integer | Guest team points in quarter 2; 0 when quarter scores were not recorded. |
| `guest_q3_score` | integer | Guest team points in quarter 3; 0 when quarter scores were not recorded. |
| `guest_q4_score` | integer | Guest team points in quarter 4; 0 when quarter scores were not recorded. |
| `guest_ot1_score` | integer | Guest team points in overtime 1; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot2_score` | integer | Guest team points in overtime 2; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot3_score` | integer | Guest team points in overtime 3; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot4_score` | integer | Guest team points in overtime 4; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot5_score` | integer | Guest team points in overtime 5; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot6_score` | integer | Guest team points in overtime 6; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot7_score` | integer | Guest team points in overtime 7; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot8_score` | integer | Guest team points in overtime 8; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot9_score` | integer | Guest team points in overtime 9; 0 when not played (null from OT5 on in old seasons). |
| `referee1_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee1_first_name` | character | Official's given name. |
| `referee1_last_name` | character | Official's family name. |
| `referee2_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee2_first_name` | character | Official's given name. |
| `referee2_last_name` | character | Official's family name. |
| `referee3_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee3_first_name` | character | Official's given name. |
| `referee3_last_name` | character | Official's family name. |
| `commissioner_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `commissioner_first_name` | character | Official's given name. |
| `commissioner_last_name` | character | Official's family name. |
| `venue_id` | character | Arena id, stable across seasons (Uber Arena = 2 in both 2025-26 and 2026-27); a different key space from /teams `seasonVenues.id`, and no captured route is keyed by it. A string in /games and /games/\{gameId\}, an integer in /games/recent. |
| `venue_name` | character | Name of the arena the game is played in; `venue_id` is its stable arena id. |
| `venue_address` | character | Postal address, German. |
| `venue_capacity` | integer | Arena capacity, spectators. |
| `venue_is_main` | logical | The club's main arena. |
| `tv_channel` | character | TV channel(s) showing the game, comma-joined (a list on some routes, an empty string when none). |
| `tv_type` | character | TV coverage type; empty or null in every sample. |
| `is_free_tv` | logical | Shown on free-to-air TV. |
| `live_stream_url` | character | Live-stream link (DBBL games link YouTube); empty when none. |
| `top_score` | integer | Points of the game's top scorer; null before the game. |
| `top_scorer_season_player_id` | character | Season-player id. BBL: a string equal to `id`. DBBL: an INTEGER that matches /seasons/\{seasonId\} `seasonPlayerId` (5 of 5 rows checked, 2026-27). Joins to /season-players/\{seasonPlayerId\}. |
| `top_scorer_real_player_id` | character | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `top_scorer_first_name` | character | Player's given name. |
| `top_scorer_last_name` | character | Player's family name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_game_actions` / `scbGameActions`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `game_id` | character | Game id, a string; unique within a league only (BBL and DBBL overlap), and not chronological. |
| `action_id` | integer | Action id, an integer unique across games of a league. |
| `order_id` | integer | Chronological sequence of the action within the game. |
| `action_identifier` | character | Provider action key `\<n\>:\<seq\>` (opaque; the first part is not the period). |
| `period` | integer | Period: 1-4 quarters, 5+ overtimes. |
| `game_time` | character | Game clock as HH:MM:SS: in an action, the time LEFT in the period (00:10:00 at the start of a 10-minute quarter); in a game header, 00:00:00 in every sample. |
| `seconds_left` | integer | Seconds left in the period at the action: `game_time` as seconds. |
| `real_time` | character | Wall-clock time of the action, ISO 8601 UTC. Pre-2011 games carry a placeholder: local midnight of the game day (23:00 UTC the day before) on every row. |
| `type` | character | Action type; see the action-type table. Records and videos use their own `type` (see those routes). |
| `qualifiers` | character | Action qualifiers (shot kind, rebound side, foul kind, turnover kind); see the qualifier table. |
| `is_successful` | logical | Made / successful (shots, free throws); for other types see the action-type table. |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `side` | character | `home` or `guest` (the away side), for the team the row belongs to. |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move; see README). Joins to box-score `seasonPlayer.id`, action `seasonPlayerId` and /season-players/\{seasonPlayerId\}. Null on team and period rows. |
| `assisting_season_player_id` | character | Season-player id of the assisting player on an assisted made shot. On a SUBSTITUTION row (2008-09 to 2016-17 and 2023-24 on; null between) it is the player coming in, and `season_player_id` the player going out. Joins to box-score `seasonPlayer.id` and action `seasonPlayerId`. |
| `shot_x` | integer | Shot x on the site's half-court chart (0-280 across, 140 through the rim); null without a location. Scale and orientation unverified. |
| `shot_y` | integer | Shot y along the court from behind the baseline (rim near 45, arc top near 147); null without a location. Scale and orientation unverified. |
| `home_team_points` | integer | Home score after this action; only on scoring actions. |
| `guest_team_points` | integer | Guest score after this action; only on scoring actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_game_players` / `scbGamePlayers`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `game_id` | character | Game id, a string. Joins to /games/\{gameId\}. |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `side` | character | `home` or `guest` (the away side), for the team the row belongs to. |
| `team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move; see README). Joins to box-score `seasonPlayer.id`, action `seasonPlayerId` and /season-players/\{seasonPlayerId\}. |
| `real_player_id` | integer | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |
| `shirt_number` | character | Jersey number. A number or a numeric string across rows. |
| `position` | character | Position: POINT_GUARD, SHOOTING_GUARD, SMALL_FORWARD, POWER_FORWARD, CENTER. |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `team_tlc` | character | Three-letter club code. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `seconds_played` | integer | The player's playing time in SECONDS in the game. |
| `points` | integer | The player's points in the game. |
| `two_point_shots_made` | integer | The player's 2-point field goals made in the game. |
| `two_point_shots_attempted` | integer | The player's 2-point field goals attempted in the game. |
| `two_point_shot_success_percent` | numeric | The player's 2-point field-goal percentage in the game, 0-100 (one decimal); 0 when no attempts. |
| `three_point_shots_made` | integer | The player's 3-point field goals made in the game. |
| `three_point_shots_attempted` | integer | The player's 3-point field goals attempted in the game. |
| `three_point_shot_success_percent` | numeric | The player's 3-point field-goal percentage in the game, 0-100 (one decimal); 0 when no attempts. |
| `field_goals_made` | integer | The player's field goals made in the game. |
| `field_goals_attempted` | integer | The player's field goals attempted in the game. |
| `field_goals_success_percent` | numeric | The player's field-goal percentage in the game, 0-100 (one decimal); 0 when no attempts. |
| `free_throws_made` | integer | The player's free throws made in the game. |
| `free_throws_attempted` | integer | The player's free throws attempted in the game. |
| `free_throws_success_percent` | numeric | The player's free-throw percentage in the game, 0-100 (one decimal); 0 when no attempts. |
| `offensive_rebounds` | integer | The player's offensive rebounds in the game. |
| `defensive_rebounds` | integer | The player's defensive rebounds in the game. |
| `total_rebounds` | integer | The player's rebounds (offensive + defensive) in the game. |
| `assists` | integer | The player's assists in the game. |
| `steals` | integer | The player's steals in the game. |
| `turnovers` | integer | The player's turnovers in the game. |
| `blocks` | integer | The player's blocked shots in the game. |
| `fouls_committed` | integer | The player's fouls committed in the game. |
| `efficiency` | integer | The player's efficiency (EFF = PTS + REB + AST + STL + BLK - missed FG - missed FT - TO; checked on a 2026 box score) in the game. |
| `plus_minus` | integer | The player's plus-minus (point margin while on court); null when the API sends an empty string (2005-06). |
| `is_starting_five` | logical | Started the game. |
| `double_double` | integer | The player's double-doubles in the game. |
| `triple_double` | integer | The player's triple-doubles in the game. |
| `fouls_received` | integer | The player's fouls drawn in the game. |
| `opponent_team_name` | character | Opponent's name. |
| `field_goals_recomputed` | logical | True when the API's field-goal totals disagreed with its 2-point plus 3-point parts (2005-06 box scores, and team rows up to 2016-17) and were recomputed from the parts. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_game_teams` / `scbGameTeams`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `game_id` | character | Game id, a string. Joins to /games/\{gameId\}. |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `side` | character | `home` or `guest` (the away side), for the team the row belongs to. |
| `team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `head_coach_name` | character | Name of the team's head coach. |
| `status` | character | Game status: PRE (scheduled), LIVE, POST (ended, not yet official) or OFFICIAL (final). |
| `scheduled_time` | character | Scheduled tip-off, ISO 8601 UTC. |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `team_tlc` | character | Three-letter club code. |
| `competition` | character | Competition: BBL, BBL_CUP (Pokal), ALLSTAR, CHAMPIONS_CUP on the BBL host; DBBL, DBBL_CUP on the DBBL host. |
| `stage` | character | Stage: MAIN_ROUND (Hauptrunde, regular season), PLAYINS, FIRST_ROUND, SECOND_ROUND, ROUND_OF_16 (Achtelfinale), ROUND_OF_8 (Viertelfinale), SEMI_FINALS, FINALS, THIRD_PLACE_GAME, QUALIFICATION, GROUP_STAGE. |
| `seconds_played` | integer | The team's playing time in SECONDS in the game (players plus the team line) (12000 = 5 x 40 min). |
| `points` | integer | The team's points in the game (players plus the team line). |
| `two_point_shots_made` | integer | The team's 2-point field goals made in the game (players plus the team line). |
| `two_point_shots_attempted` | integer | The team's 2-point field goals attempted in the game (players plus the team line). |
| `two_point_shot_success_percent` | numeric | The team's 2-point field-goal percentage in the game (players plus the team line), 0-100 (one decimal); 0 when no attempts. |
| `three_point_shots_made` | integer | The team's 3-point field goals made in the game (players plus the team line). |
| `three_point_shots_attempted` | integer | The team's 3-point field goals attempted in the game (players plus the team line). |
| `three_point_shot_success_percent` | numeric | The team's 3-point field-goal percentage in the game (players plus the team line), 0-100 (one decimal); 0 when no attempts. |
| `field_goals_made` | integer | The team's field goals made in the game (players plus the team line). |
| `field_goals_attempted` | integer | The team's field goals attempted in the game (players plus the team line). |
| `field_goals_success_percent` | numeric | The team's field-goal percentage in the game (players plus the team line), 0-100 (one decimal); 0 when no attempts. |
| `free_throws_made` | integer | The team's free throws made in the game (players plus the team line). |
| `free_throws_attempted` | integer | The team's free throws attempted in the game (players plus the team line). |
| `free_throws_success_percent` | numeric | The team's free-throw percentage in the game (players plus the team line), 0-100 (one decimal); 0 when no attempts. |
| `offensive_rebounds` | integer | The team's offensive rebounds in the game (players plus the team line). |
| `defensive_rebounds` | integer | The team's defensive rebounds in the game (players plus the team line). |
| `total_rebounds` | integer | The team's rebounds (offensive + defensive) in the game (players plus the team line). |
| `assists` | integer | The team's assists in the game (players plus the team line). |
| `steals` | integer | The team's steals in the game (players plus the team line). |
| `turnovers` | integer | The team's turnovers in the game (players plus the team line). |
| `blocks` | integer | The team's blocked shots in the game (players plus the team line). |
| `fouls_committed` | integer | The team's fouls committed in the game (players plus the team line). |
| `efficiency` | integer | The team's efficiency (EFF = PTS + REB + AST + STL + BLK - missed FG - missed FT - TO; checked on a 2026 box score) in the game (players plus the team line). |
| `plus_minus` | integer | The team's point margin in the game. |
| `team_line_seconds_played` | integer | Team-line playing time in SECONDS (not credited to a player). |
| `team_line_points` | integer | Team-line points (not credited to a player). |
| `team_line_two_point_shots_made` | integer | Team-line 2-point field goals made (not credited to a player). |
| `team_line_two_point_shots_attempted` | integer | Team-line 2-point field goals attempted (not credited to a player). |
| `team_line_two_point_shot_success_percent` | numeric | Team-line 2-point field-goal percentage (not credited to a player), 0-100 (one decimal); 0 when no attempts. |
| `team_line_three_point_shots_made` | integer | Team-line 3-point field goals made (not credited to a player). |
| `team_line_three_point_shots_attempted` | integer | Team-line 3-point field goals attempted (not credited to a player). |
| `team_line_three_point_shot_success_percent` | numeric | Team-line 3-point field-goal percentage (not credited to a player), 0-100 (one decimal); 0 when no attempts. |
| `team_line_field_goals_made` | integer | Team-line field goals made (not credited to a player). |
| `team_line_field_goals_attempted` | integer | Team-line field goals attempted (not credited to a player). |
| `team_line_field_goals_success_percent` | numeric | Team-line field-goal percentage (not credited to a player), 0-100 (one decimal); 0 when no attempts. |
| `team_line_free_throws_made` | integer | Team-line free throws made (not credited to a player). |
| `team_line_free_throws_attempted` | integer | Team-line free throws attempted (not credited to a player). |
| `team_line_free_throws_success_percent` | numeric | Team-line free-throw percentage (not credited to a player), 0-100 (one decimal); 0 when no attempts. |
| `team_line_offensive_rebounds` | integer | Team-line offensive rebounds (not credited to a player). |
| `team_line_defensive_rebounds` | integer | Team-line defensive rebounds (not credited to a player). |
| `team_line_total_rebounds` | integer | Team-line rebounds (offensive + defensive) (not credited to a player). |
| `team_line_assists` | integer | Team-line assists (not credited to a player). |
| `team_line_steals` | integer | Team-line steals (not credited to a player). |
| `team_line_turnovers` | integer | Team-line turnovers (not credited to a player). |
| `team_line_blocks` | integer | Team-line blocked shots (not credited to a player). |
| `team_line_fouls_committed` | integer | Team-line fouls committed (not credited to a player). |
| `team_line_efficiency` | integer | Team-line efficiency (EFF = PTS + REB + AST + STL + BLK - missed FG - missed FT - TO; checked on a 2026 box score) (not credited to a player). |
| `team_line_plus_minus` | integer | Team-line plus-minus: the team line has no court time, so this is not a margin. |
| `field_goals_recomputed` | logical | True when the API's field-goal totals disagreed with its 2-point plus 3-point parts (2005-06 box scores, and team rows up to 2016-17) and were recomputed from the parts. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_games` / `scbGames`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `game_id` | character | Game id, a string; unique within a league only (BBL and DBBL overlap), and not chronological. |
| `competition` | character | Competition: BBL, BBL_CUP (Pokal), ALLSTAR, CHAMPIONS_CUP on the BBL host; DBBL, DBBL_CUP on the DBBL host. |
| `stage` | character | Stage: MAIN_ROUND (Hauptrunde, regular season), PLAYINS, FIRST_ROUND, SECOND_ROUND, ROUND_OF_16 (Achtelfinale), ROUND_OF_8 (Viertelfinale), SEMI_FINALS, FINALS, THIRD_PLACE_GAME, QUALIFICATION, GROUP_STAGE. |
| `status` | character | Game status: PRE (scheduled), LIVE, POST (ended, not yet official), OFFICIAL (final). |
| `scheduled_time` | character | Scheduled tip-off, ISO 8601 UTC. |
| `match_day` | integer | Round number within the stage (Spieltag). |
| `is_tbd` | logical | Date or time not yet fixed. |
| `is_hidden` | logical | True when the API hides the game (0/1 on /games, a boolean on the header). |
| `home_team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `home_season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `home_team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `home_tlc` | character | Three-letter club code. |
| `home_is_foreign` | logical | The team is not in this league (cup opponents from the ProA / ProB). |
| `home_rank` | integer | The team's current table position. |
| `home_streak` | character | Current streak: W or L; empty when none. |
| `home_streak_count` | integer | Length of the current streak. |
| `home_last10_victories` | integer | Wins in the last 10 games. |
| `home_last10_losses` | integer | Losses in the last 10 games. |
| `home_total_games` | integer | Games the home team has played so far (the API sends it as a string). |
| `guest_team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `guest_season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `guest_team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `guest_tlc` | character | Three-letter club code. |
| `guest_is_foreign` | logical | The team is not in this league (cup opponents from the ProA / ProB). |
| `guest_rank` | integer | The team's current table position. |
| `guest_streak` | character | Current streak: W or L; empty when none. |
| `guest_streak_count` | integer | Length of the current streak. |
| `guest_last10_victories` | integer | Wins in the last 10 games. |
| `guest_last10_losses` | integer | Losses in the last 10 games. |
| `guest_total_games` | integer | Games the guest team has played so far (the API sends it as a string). |
| `home_score` | integer | Home team final score. |
| `guest_score` | integer | Guest team final score. |
| `latest_period` | integer | Number of the last period played (4 = Q4, 5 = OT1, ...); the API sends `Q4` on /games and 4 on /games/recent. Null before the game. |
| `spectators` | integer | Attendance; 0 when not recorded. |
| `home_q1_score` | integer | Home team points in quarter 1; 0 when quarter scores were not recorded. |
| `home_q2_score` | integer | Home team points in quarter 2; 0 when quarter scores were not recorded. |
| `home_q3_score` | integer | Home team points in quarter 3; 0 when quarter scores were not recorded. |
| `home_q4_score` | integer | Home team points in quarter 4; 0 when quarter scores were not recorded. |
| `home_ot1_score` | integer | Home team points in overtime 1; 0 when not played (null from OT5 on in old seasons). |
| `home_ot2_score` | integer | Home team points in overtime 2; 0 when not played (null from OT5 on in old seasons). |
| `home_ot3_score` | integer | Home team points in overtime 3; 0 when not played (null from OT5 on in old seasons). |
| `home_ot4_score` | integer | Home team points in overtime 4; 0 when not played (null from OT5 on in old seasons). |
| `home_ot5_score` | integer | Home team points in overtime 5; 0 when not played (null from OT5 on in old seasons). |
| `home_ot6_score` | integer | Home team points in overtime 6; 0 when not played (null from OT5 on in old seasons). |
| `home_ot7_score` | integer | Home team points in overtime 7; 0 when not played (null from OT5 on in old seasons). |
| `home_ot8_score` | integer | Home team points in overtime 8; 0 when not played (null from OT5 on in old seasons). |
| `home_ot9_score` | integer | Home team points in overtime 9; 0 when not played (null from OT5 on in old seasons). |
| `guest_q1_score` | integer | Guest team points in quarter 1; 0 when quarter scores were not recorded. |
| `guest_q2_score` | integer | Guest team points in quarter 2; 0 when quarter scores were not recorded. |
| `guest_q3_score` | integer | Guest team points in quarter 3; 0 when quarter scores were not recorded. |
| `guest_q4_score` | integer | Guest team points in quarter 4; 0 when quarter scores were not recorded. |
| `guest_ot1_score` | integer | Guest team points in overtime 1; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot2_score` | integer | Guest team points in overtime 2; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot3_score` | integer | Guest team points in overtime 3; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot4_score` | integer | Guest team points in overtime 4; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot5_score` | integer | Guest team points in overtime 5; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot6_score` | integer | Guest team points in overtime 6; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot7_score` | integer | Guest team points in overtime 7; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot8_score` | integer | Guest team points in overtime 8; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot9_score` | integer | Guest team points in overtime 9; 0 when not played (null from OT5 on in old seasons). |
| `referee1_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee1_first_name` | character | Official's given name. |
| `referee1_last_name` | character | Official's family name. |
| `referee2_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee2_first_name` | character | Official's given name. |
| `referee2_last_name` | character | Official's family name. |
| `referee3_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee3_first_name` | character | Official's given name. |
| `referee3_last_name` | character | Official's family name. |
| `commissioner_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `commissioner_first_name` | character | Official's given name. |
| `commissioner_last_name` | character | Official's family name. |
| `venue_id` | character | Arena id, stable across seasons (Uber Arena = 2 in both 2025-26 and 2026-27); a different key space from /teams `seasonVenues.id`, and no captured route is keyed by it. A string in /games and /games/\{gameId\}, an integer in /games/recent. |
| `venue_name` | character | Name of the arena the game is played in; `venue_id` is its stable arena id. |
| `venue_address` | character | Postal address, German. |
| `venue_capacity` | integer | Arena capacity, spectators. |
| `venue_is_main` | logical | The club's main arena. |
| `tv_channel` | character | TV channel(s) showing the game, comma-joined (a list on some routes, an empty string when none). |
| `tv_type` | character | TV coverage type; empty or null in every sample. |
| `is_free_tv` | logical | Shown on free-to-air TV. |
| `live_stream_url` | character | Live-stream link (DBBL games link YouTube); empty when none. |
| `top_score` | integer | Points of the game's top scorer; null before the game. |
| `top_scorer_season_player_id` | character | Season-player id. BBL: a string equal to `id`. DBBL: an INTEGER that matches /seasons/\{seasonId\} `seasonPlayerId` (5 of 5 rows checked, 2026-27). Joins to /season-players/\{seasonPlayerId\}. |
| `top_scorer_real_player_id` | character | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `top_scorer_first_name` | character | Player's given name. |
| `top_scorer_last_name` | character | Player's family name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_games_recent` / `scbGamesRecent`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `game_id` | character | Game id, a string; unique within a league only (BBL and DBBL overlap), and not chronological. |
| `competition` | character | Competition: BBL, BBL_CUP (Pokal), ALLSTAR, CHAMPIONS_CUP on the BBL host; DBBL, DBBL_CUP on the DBBL host. |
| `stage` | character | Stage: MAIN_ROUND (Hauptrunde, regular season), PLAYINS, FIRST_ROUND, SECOND_ROUND, ROUND_OF_16 (Achtelfinale), ROUND_OF_8 (Viertelfinale), SEMI_FINALS, FINALS, THIRD_PLACE_GAME, QUALIFICATION, GROUP_STAGE. |
| `status` | character | Game status: PRE (scheduled), LIVE, POST (ended, not yet official), OFFICIAL (final). |
| `bucket` | character | Which list of `/games/recent` the game came from: `past` (finished), `present` (today or live) or `future` (scheduled). |
| `game_progress` | character | Live progress code: E (ended), empty or null before the game. Meaning inferred. |
| `scheduled_time` | character | Scheduled tip-off, ISO 8601 UTC. |
| `match_day` | integer | Round number within the stage (Spieltag). |
| `is_tbd` | logical | Date or time not yet fixed. |
| `is_hidden` | logical | True when the API hides the game (0/1 on /games, a boolean on the header). |
| `home_team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `home_season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `home_team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `home_tlc` | character | Three-letter club code. |
| `home_is_foreign` | logical | The team is not in this league (cup opponents from the ProA / ProB). |
| `home_rank` | integer | The team's current table position. |
| `home_streak` | character | Current streak: W or L; empty when none. |
| `home_streak_count` | integer | Length of the current streak. |
| `home_last10_victories` | integer | Wins in the last 10 games. |
| `home_last10_losses` | integer | Losses in the last 10 games. |
| `home_total_games` | integer | Games the home team has played so far (the API sends it as a string). |
| `guest_team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `guest_season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `guest_team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `guest_tlc` | character | Three-letter club code. |
| `guest_is_foreign` | logical | The team is not in this league (cup opponents from the ProA / ProB). |
| `guest_rank` | integer | The team's current table position. |
| `guest_streak` | character | Current streak: W or L; empty when none. |
| `guest_streak_count` | integer | Length of the current streak. |
| `guest_last10_victories` | integer | Wins in the last 10 games. |
| `guest_last10_losses` | integer | Losses in the last 10 games. |
| `guest_total_games` | integer | Games the guest team has played so far (the API sends it as a string). |
| `home_score` | integer | Home team final score. |
| `guest_score` | integer | Guest team final score. |
| `latest_period` | integer | Number of the last period played (4 = Q4, 5 = OT1, ...); the API sends `Q4` on /games and 4 on /games/recent. Null before the game. |
| `spectators` | integer | Attendance; 0 when not recorded. |
| `home_q1_score` | integer | Home team points in quarter 1; 0 when quarter scores were not recorded. |
| `home_q2_score` | integer | Home team points in quarter 2; 0 when quarter scores were not recorded. |
| `home_q3_score` | integer | Home team points in quarter 3; 0 when quarter scores were not recorded. |
| `home_q4_score` | integer | Home team points in quarter 4; 0 when quarter scores were not recorded. |
| `home_ot1_score` | integer | Home team points in overtime 1; 0 when not played (null from OT5 on in old seasons). |
| `home_ot2_score` | integer | Home team points in overtime 2; 0 when not played (null from OT5 on in old seasons). |
| `home_ot3_score` | integer | Home team points in overtime 3; 0 when not played (null from OT5 on in old seasons). |
| `home_ot4_score` | integer | Home team points in overtime 4; 0 when not played (null from OT5 on in old seasons). |
| `home_ot5_score` | integer | Home team points in overtime 5; 0 when not played (null from OT5 on in old seasons). |
| `home_ot6_score` | integer | Home team points in overtime 6; 0 when not played (null from OT5 on in old seasons). |
| `home_ot7_score` | integer | Home team points in overtime 7; 0 when not played (null from OT5 on in old seasons). |
| `home_ot8_score` | integer | Home team points in overtime 8; 0 when not played (null from OT5 on in old seasons). |
| `home_ot9_score` | integer | Home team points in overtime 9; 0 when not played (null from OT5 on in old seasons). |
| `guest_q1_score` | integer | Guest team points in quarter 1; 0 when quarter scores were not recorded. |
| `guest_q2_score` | integer | Guest team points in quarter 2; 0 when quarter scores were not recorded. |
| `guest_q3_score` | integer | Guest team points in quarter 3; 0 when quarter scores were not recorded. |
| `guest_q4_score` | integer | Guest team points in quarter 4; 0 when quarter scores were not recorded. |
| `guest_ot1_score` | integer | Guest team points in overtime 1; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot2_score` | integer | Guest team points in overtime 2; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot3_score` | integer | Guest team points in overtime 3; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot4_score` | integer | Guest team points in overtime 4; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot5_score` | integer | Guest team points in overtime 5; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot6_score` | integer | Guest team points in overtime 6; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot7_score` | integer | Guest team points in overtime 7; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot8_score` | integer | Guest team points in overtime 8; 0 when not played (null from OT5 on in old seasons). |
| `guest_ot9_score` | integer | Guest team points in overtime 9; 0 when not played (null from OT5 on in old seasons). |
| `referee1_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee1_first_name` | character | Official's given name. |
| `referee1_last_name` | character | Official's family name. |
| `referee2_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee2_first_name` | character | Official's given name. |
| `referee2_last_name` | character | Official's family name. |
| `referee3_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `referee3_first_name` | character | Official's given name. |
| `referee3_last_name` | character | Official's family name. |
| `commissioner_id` | character | Official id; joins to /referees `refId` (= its `id`). /referees lists only the current officials (44), so older games' officials can be missing there: all 40 of 2026-27's matched, 6 of 10 of 2008-09's. |
| `commissioner_first_name` | character | Official's given name. |
| `commissioner_last_name` | character | Official's family name. |
| `venue_id` | character | Arena id, stable across seasons (Uber Arena = 2 in both 2025-26 and 2026-27); a different key space from /teams `seasonVenues.id`, and no captured route is keyed by it. A string in /games and /games/\{gameId\}, an integer in /games/recent. |
| `venue_name` | character | Name of the arena the game is played in; `venue_id` is its stable arena id. |
| `venue_address` | character | Postal address, German. |
| `venue_capacity` | integer | Arena capacity, spectators. |
| `venue_is_main` | logical | The club's main arena. |
| `tv_channel` | character | TV channel(s) showing the game, comma-joined (a list on some routes, an empty string when none). |
| `tv_type` | character | TV coverage type; empty or null in every sample. |
| `is_free_tv` | logical | Shown on free-to-air TV. |
| `live_stream_url` | character | Live-stream link (DBBL games link YouTube); empty when none. |
| `top_score` | integer | Points of the game's top scorer; null before the game. |
| `top_scorer_season_player_id` | character | Season-player id. BBL: a string equal to `id`. DBBL: an INTEGER that matches /seasons/\{seasonId\} `seasonPlayerId` (5 of 5 rows checked, 2026-27). Joins to /season-players/\{seasonPlayerId\}. |
| `top_scorer_real_player_id` | character | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `top_scorer_first_name` | character | Player's given name. |
| `top_scorer_last_name` | character | Player's family name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_player_statistics` / `scbPlayerStatistics`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `display_type` | character | Which games the table covers, echoed from the request (MAIN_ROUND, PLAYOFFS, PLAYOFFS_TOTAL, MAIN_ROUND_AND_PLAY_OFFS or CUP). |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move; see README). Joins to box-score `seasonPlayer.id`, action `seasonPlayerId` and /season-players/\{seasonPlayerId\}. |
| `real_player_id` | integer | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |
| `shirt_number` | character | Jersey number of the player, kept as text so a `00` jersey survives. |
| `position` | character | Position: POINT_GUARD, SHOOTING_GUARD, SMALL_FORWARD, POWER_FORWARD, CENTER. |
| `team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `team_tlc` | character | Three-letter club code. |
| `season_id` | integer | The API's own season key, the START year (2025 = 2025-26); `season` minus one. |
| `round_code` | integer | Provider round code; 1 for MAIN_ROUND in every sample (mapping unverified). |
| `competition` | character | Competition: BBL, BBL_CUP (Pokal), ALLSTAR, CHAMPIONS_CUP on the BBL host; DBBL, DBBL_CUP on the DBBL host. |
| `seconds_played` | integer | The player's season total playing time in SECONDS over displayType. |
| `points` | integer | The player's season total points over displayType. |
| `two_point_shots_made` | integer | The player's season total 2-point field goals made over displayType. |
| `two_point_shots_attempted` | integer | The player's season total 2-point field goals attempted over displayType. |
| `two_point_shot_success_percent` | numeric | The player's season total 2-point field-goal percentage over displaytype, 0-100 (one decimal); 0 when no attempts. |
| `three_point_shots_made` | integer | The player's season total 3-point field goals made over displayType. |
| `three_point_shots_attempted` | integer | The player's season total 3-point field goals attempted over displayType. |
| `three_point_shot_success_percent` | numeric | The player's season total 3-point field-goal percentage over displaytype, 0-100 (one decimal); 0 when no attempts. |
| `field_goals_made` | integer | The player's season total field goals made over displayType. |
| `field_goals_attempted` | integer | The player's season total field goals attempted over displayType. |
| `field_goals_success_percent` | numeric | The player's season total field-goal percentage over displaytype, 0-100 (one decimal); 0 when no attempts. |
| `free_throws_made` | integer | The player's season total free throws made over displayType. |
| `free_throws_attempted` | integer | The player's season total free throws attempted over displayType. |
| `free_throws_success_percent` | numeric | The player's season total free-throw percentage over displaytype, 0-100 (one decimal); 0 when no attempts. |
| `offensive_rebounds` | integer | The player's season total offensive rebounds over displayType. |
| `defensive_rebounds` | integer | The player's season total defensive rebounds over displayType. |
| `total_rebounds` | integer | The player's season total rebounds (offensive + defensive) over displayType. |
| `assists` | integer | The player's season total assists over displayType. |
| `steals` | integer | The player's season total steals over displayType. |
| `turnovers` | integer | The player's season total turnovers over displayType. |
| `blocks` | integer | The player's season total blocked shots over displayType. |
| `fouls_committed` | integer | The player's season total fouls committed over displayType. |
| `efficiency` | integer | The player's season total efficiency (EFF = PTS + REB + AST + STL + BLK - missed FG - missed FT - TO; checked on a 2026 box score) over displayType. |
| `plus_minus` | integer | The player's season total plus-minus over displaytype. |
| `games_played` | integer | The player's season total games played over displayType. |
| `seconds_per_game` | numeric | Per-game average of seconds, seconds. |
| `points_per_game` | numeric | Per-game average of points. |
| `two_point_shots_made_per_game` | numeric | Per-game average of 2-point field goals made. |
| `two_point_shots_attempted_per_game` | numeric | Per-game average of 2-point field goals attempted. |
| `three_point_shots_made_per_game` | numeric | Per-game average of 3-point field goals made. |
| `three_point_shots_attempted_per_game` | numeric | Per-game average of 3-point field goals attempted. |
| `field_goals_made_per_game` | numeric | Per-game average of field goals made. |
| `field_goals_attempted_per_game` | numeric | Per-game average of field goals attempted. |
| `field_goals_success_percent_per_game` | numeric | Per-game average of field-goal percentage (0 in every sample: unusable). |
| `free_throws_made_per_game` | numeric | Per-game average of free throws made. |
| `free_throws_attempted_per_game` | numeric | Per-game average of free throws attempted. |
| `defensive_rebounds_per_game` | numeric | Per-game average of defensive rebounds. |
| `offensive_rebounds_per_game` | numeric | Per-game average of offensive rebounds. |
| `total_rebounds_per_game` | numeric | Per-game average of rebounds (offensive + defensive). |
| `assists_per_game` | numeric | Per-game average of assists. |
| `steals_per_game` | numeric | Per-game average of steals. |
| `turnovers_per_game` | numeric | Per-game average of turnovers. |
| `blocks_per_game` | numeric | Per-game average of blocked shots. |
| `fouls_committed_per_game` | numeric | Per-game average of fouls committed. |
| `efficiency_per_game` | numeric | Per-game average of efficiency (EFF = PTS + REB + AST + STL + BLK - missed FG - missed FT - TO; checked on a 2026 box score). |
| `plus_minus_per_game` | numeric | Per-game average of plus-minus (point margin while on court). |
| `double_double` | integer | The player's season total double-doubles over displayType. |
| `double_double_per_game` | numeric | Per-game average of double-doubles. |
| `games_started` | integer | The player's season total games started over displayType. |
| `triple_double` | integer | The player's season total triple-doubles over displayType. |
| `triple_double_per_game` | numeric | Per-game average of triple-doubles. |
| `fouls_received` | integer | The player's season total fouls drawn over displayType. |
| `fouls_received_per_game` | numeric | Per-game average of fouls drawn. |
| `overall` | logical | False in every sample (meaning unverified). |
| `stage` | character | Stage: MAIN_ROUND (Hauptrunde, regular season), PLAYINS, FIRST_ROUND, SECOND_ROUND, ROUND_OF_16 (Achtelfinale), ROUND_OF_8 (Viertelfinale), SEMI_FINALS, FINALS, THIRD_PLACE_GAME, QUALIFICATION, GROUP_STAGE. |
| `aggregation` | character | Aggregation label as sent: STAGE in player tables, MAIN_ROUND in team tables. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_playoff_games` / `scbPlayoffGames`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | The API's own season key, the START year (2025 = 2025-26); `season` minus one. |
| `round` | character | Round of the bracket: `quarter_finals`, `semi_finals` or `finals`. |
| `series` | integer | 1-based position of the game's series within its round, in the order the API lists them. |
| `game_id` | character | Game id, a string (the playoff tree sends an integer); joins `scb_games.game_id`. |
| `scheduled_time` | character | Scheduled tip-off, ISO 8601 UTC. |
| `timestamp` | integer | Tip-off, Unix seconds. |
| `game_winner_id` | character | Season-team id of the game winner, a string (the playoff tree sends an integer). |
| `home_team_id` | character | Season-team id of the home team, a string (the playoff tree sends an integer). |
| `guest_team_id` | character | Season-team id of the guest (away) team, a string (the playoff tree sends an integer). |
| `team_a_id` | character | Season-team id of the series' team A (the higher seed); `points_team_a` is its score, whichever side hosted. |
| `team_b_id` | character | Season-team id of the series' team B; `points_team_b` is its score, whichever side hosted. |
| `points_team_a` | integer | Team A's points in the game. |
| `points_team_b` | integer | Team B's points in the game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_playoff_series` / `scbPlayoffSeries`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `round` | character | Round of the bracket: `quarter_finals`, `semi_finals` or `finals`. |
| `series` | integer | 1-based position of the series within its round, in the order the API lists them. |
| `match_winner_id` | character | Season-team id of the series winner, a string (the playoff tree sends an integer). |
| `is_match_finished` | logical | The series is decided. |
| `team_a_id` | character | Season-team id of series team A (the higher seed is A), a string (the playoff tree sends it as an integer); equals the club team id. |
| `team_a_name` | character | Name of series team A (the higher seed is A) as listed that season. |
| `team_a_tlc` | character | Three-letter club code of series team A (the higher seed is A). |
| `team_a_rank` | integer | Regular-season table position (the seed) of series team A (the higher seed is A). |
| `team_a_victories` | integer | Series wins of team A. |
| `team_b_id` | character | Season-team id of series team B (the higher seed is A), a string (the playoff tree sends it as an integer); equals the club team id. |
| `team_b_name` | character | Name of series team B (the higher seed is A) as listed that season. |
| `team_b_tlc` | character | Three-letter club code of series team B (the higher seed is A). |
| `team_b_rank` | integer | Regular-season table position (the seed) of series team B (the higher seed is A). |
| `team_b_victories` | integer | Series wins of team B. |
| `games` | integer | Games of the series. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_records_per_game` / `scbRecordsPerGame`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | The API's own season key, the START year (2025 = 2025-26); `season` minus one. |
| `scope` | character | `season` for the requested season's records, `all_time` for the all-time list. |
| `stat` | character | The record's stat: points, rebounds, assists, steals, blocks, turnovers, efficiency, free_throws_made, three_point_shots_made or free_throws_success_percentage. |
| `place` | integer | Rank within the list (1 = best); 0 on some rows. |
| `all_time_place` | integer | Rank on the all-time list; null when not on it. |
| `order_id` | integer | Sort order within the list. |
| `all_time_order_id` | integer | Sort order on the all-time list; null when not on it. |
| `value` | numeric | The record value. A STRING in /records/per-game ('52'); a number in /records/season-averages. |
| `ratio` | numeric | [made, attempted] as strings, on percentage records only; null otherwise. |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move; see README). Joins to box-score `seasonPlayer.id`, action `seasonPlayerId` and /season-players/\{seasonPlayerId\}. |
| `real_player_id` | integer | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |
| `team_name` | character | Team name as listed that season (sponsor names included). |
| `team_tlc` | character | The player's team code. |
| `home_tlc` | character | Three-letter code of the home team of the record game. |
| `guest_tlc` | character | Three-letter code of the guest team of the record game. |
| `game_id` | character | Game id, a string. Joins to /games/\{gameId\}. |
| `scheduled_time` | character | Scheduled tip-off, ISO 8601 UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_records_season_averages` / `scbRecordsSeasonAverages`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `stat` | character | The record's stat list: assist_average, block_average, efficiency_average, foul_average, free_throws_success_percentage, points_average, rebound_average, steal_average, three_point_shot_average or turnover_average. |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `place` | integer | Rank within the list (1 = best); 0 on some rows. |
| `order_id` | integer | Sort order within the list. |
| `value` | numeric | The record value. A STRING in /records/per-game ('52'); a number in /records/season-averages. |
| `ratio` | numeric | [made, attempted] as strings, on percentage records only; null otherwise. |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move; see README). Joins to box-score `seasonPlayer.id`, action `seasonPlayerId` and /season-players/\{seasonPlayerId\}. |
| `real_player_id` | integer | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |
| `team_name` | character | Team name as listed that season (sponsor names included). |
| `team_tlc` | character | The player's team code. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_referees` / `scbReferees`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `referee_id` | character | Official id (`refId`, equal to the API's `id`); joins `referee1_id` .. `commissioner_id` of `scb_games`. |
| `first_name` | character | Official's given name. |
| `last_name` | character | Official's family name. |
| `official_function` | character | REFEREE or COMMISSIONER. |
| `participations` | integer | League games officiated. |
| `year_joined_bbl` | integer | Year the official joined the league. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_season_player` / `scbSeasonPlayer`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move). Joins box-score lines, actions, records and `scb_season_player`. |
| `real_player_id` | integer | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `active_season_player_id` | character | The player's current season-player id (their latest club engagement). Joins to /season-players/\{seasonPlayerId\}. |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |
| `birth_date` | character | Date of birth, YYYY-MM-DD. |
| `position` | character | Position: POINT_GUARD, SHOOTING_GUARD, SMALL_FORWARD, POWER_FORWARD, CENTER. |
| `shirt_number` | character | Jersey number. A number or a numeric string across rows. |
| `height` | numeric | Height in meters (float32 noise: 1.77 arrives as 1.7699999809265137). |
| `weight` | integer | Weight in kg; 0 when unknown. |
| `nationalities` | character | Nationalities, ISO 3166-1 alpha-2 codes. |
| `is_all_star` | logical | All-Star selection flag. |
| `is_young` | logical | Young-player flag (German-trained youth rule; inferred). |
| `has_changed_teams` | logical | Moved clubs during the season. |
| `bbl_games_played` | integer | Career league games played (BBL host; 0 on DBBL). |
| `team_id` | character | Club id, a string; equal to `season_team_id` in every sample. Joins to `scb_team` and `scb_season_teams`. |
| `team_name` | character | Team name as listed that season (sponsor names included). |
| `previous_teams` | character | Former clubs, free text (German names). |
| `season_ids` | character | Seasons (start years) with this player or club. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_season_players` / `scbSeasonPlayers`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | The API's own season key, the START year (2025 = 2025-26); `season` minus one. |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move; see README). Joins to box-score `seasonPlayer.id`, action `seasonPlayerId` and /season-players/\{seasonPlayerId\}. |
| `real_player_id` | integer | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_season_teams` / `scbSeasonTeams`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | The API's own season key, the START year (2025 = 2025-26); `season` minus one. |
| `team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `team_name` | character | Team name as listed that season (sponsor names included). |
| `tlc` | character | Three-letter club code. |
| `logo_url` | character | Logo image URL (per season). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_seasons` / `scbSeasons`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | The API's own season key, the START year (2025 = 2025-26); `season` minus one. |
| `is_active` | logical | True for the season in progress. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_standings` / `scbStandings`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `standing_id` | character | Opaque id of the standings row, a string. |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). An integer here. |
| `team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `team_name` | character | Team name; null on some rows. |
| `team_tlc` | character | Three-letter club code. |
| `team_name_short` | character | Short team name (null on DBBL). |
| `has_reached_playoffs` | logical | Clinched a playoff place. |
| `has_reached_playins` | logical | Clinched at least the play-ins. |
| `is_relegation_certain` | logical | Relegated for certain. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `competition` | character | Competition: BBL, BBL_CUP (Pokal), ALLSTAR, CHAMPIONS_CUP on the BBL host; DBBL, DBBL_CUP on the DBBL host. |
| `stage` | character | Stage: MAIN_ROUND (Hauptrunde, regular season), PLAYINS, FIRST_ROUND, SECOND_ROUND, ROUND_OF_16 (Achtelfinale), ROUND_OF_8 (Viertelfinale), SEMI_FINALS, FINALS, THIRD_PLACE_GAME, QUALIFICATION, GROUP_STAGE. |
| `rank` | integer | Table position. |
| `streak` | character | Current streak: W or L; empty when none. |
| `streak_count` | integer | Length of the current streak. |
| `point_corrections` | character | Table-point deductions; [] in every sample. |
| `home_victories` | integer | Home games: wins. |
| `home_losses` | integer | Home games: number of losses in the table. |
| `home_victory_percentage` | numeric | Home games: win percentage, 0-100. |
| `away_victories` | integer | Away games: wins. |
| `away_losses` | integer | Away games: number of losses in the table. |
| `away_victory_percentage` | numeric | Away games: win percentage, 0-100. |
| `table_points` | integer | Table points scored (2 per win), from the API's `totalPointsMade`; the provider's notes call its 'Points' fields table points. |
| `table_points_against` | integer | Table points conceded (2 per loss), from the API's `totalPointsAgainst`; per the provider's notes, table points. |
| `total_victory_percentage` | numeric | All games: win percentage, 0-100. |
| `total_games` | integer | Games played in the table (home and away together). |
| `total_victories` | integer | All games: wins. |
| `total_losses` | integer | Losses in the table over all games. |
| `last10_victories` | integer | Wins in the last 10 games. |
| `last10_losses` | integer | Losses in the last 10 games. |
| `last10_percentage` | numeric | Win percentage over the last 10 games, 0-100. |
| `last10_outcomes` | character | Results of the last games, newest first: W or L. |
| `home_last10_victories` | integer | Home games: last 10 games, wins. |
| `home_last10_losses` | integer | Home games: last 10 games, losses. |
| `home_last10_victory_percentage` | numeric | Home games: last 10 games, win percentage, 0-100. |
| `home_streak` | character | Home games: current streak, W or L. |
| `home_streak_count` | integer | Home games: length of the current streak. |
| `away_last10_victories` | integer | Away games: last 10 games, wins. |
| `away_last10_losses` | integer | Away games: last 10 games, losses. |
| `away_last10_victory_percentage` | numeric | Away games: last 10 games, win percentage, 0-100. |
| `away_streak` | character | Away games: current streak, W or L. |
| `away_streak_count` | integer | Away games: length of the current streak. |
| `updated_date` | character | Last update of the row, ISO 8601 UTC. |
| `ranking_comparison_info` | character | Tie-break detail among teams level on record. |
| `home_points_for` | integer | Home games: basketball points scored (the API's football-style `GoalsMade`). |
| `away_points_for` | integer | Away games: basketball points scored (the API's football-style `GoalsMade`). |
| `total_points_for` | integer | All games: basketball points scored (the API's football-style `GoalsMade`). |
| `home_points_against` | integer | Home games: basketball points allowed (the API's football-style `GoalsAgainst`). |
| `away_points_against` | integer | Away games: basketball points allowed (the API's football-style `GoalsAgainst`). |
| `total_points_against` | integer | All games: basketball points allowed (the API's football-style `GoalsAgainst`). |
| `home_point_difference` | integer | Home games: point differential, scored minus allowed (the API's `GoalDifference`). |
| `away_point_difference` | integer | Away games: point differential, scored minus allowed (the API's `GoalDifference`). |
| `total_point_difference` | integer | All games: point differential, scored minus allowed (the API's `GoalDifference`). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_team` / `scbTeam`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `team_id` | character | Club id, a string; equal to `season_team_id` in every sample. Joins to `scb_team` and `scb_season_teams`. |
| `tlc` | character | Three-letter club code. |
| `name_full` | character | Full club name as the API lists it today. |
| `name_short` | character | Short name (often the city); null on DBBL. |
| `mascot` | character | Club mascot name (null when none). |
| `homepage_url` | character | Club website address as sent (it can lack the scheme). |
| `ticket_url` | character | Ticket shop URL. |
| `year_joined_bbl` | integer | Year the club joined the league. |
| `order_id` | integer | Display order of the club on the site; null on some clubs. |
| `best_achievements` | character | Honors, German free text (Deutscher Meister = German champion, Pokalsieger = cup winner, Vizepokalsieger = cup runner-up). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_team_rosters` / `scbTeamRosters`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `team_id` | character | Club id, a string; equal to `season_team_id` in every sample. Joins to `scb_team` and `scb_season_teams`. |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move). Joins box-score lines, actions, records and `scb_season_player`. |
| `real_player_id` | integer | Global person id: the same across clubs and seasons. Joins to `realPlayerId` everywhere. |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |
| `birth_date` | character | Date of birth, YYYY-MM-DD. |
| `position` | character | Position: POINT_GUARD, SHOOTING_GUARD, SMALL_FORWARD, POWER_FORWARD, CENTER. |
| `shirt_number` | character | Jersey number as sent (a string: it can be `00`). |
| `height` | numeric | Height in meters (float32 noise: 1.77 arrives as 1.7699999809265137). |
| `weight` | integer | Weight in kg; 0 when unknown. |
| `nationalities` | character | Nationalities, ISO 3166-1 alpha-2 codes. |
| `is_all_star` | logical | All-Star selection flag. |
| `is_young` | logical | Young-player flag (German-trained youth rule; inferred). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_team_seasons` / `scbTeamSeasons`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `team_id` | character | Club id, a string; equal to `season_team_id` in every sample. Joins to `scb_team` and `scb_season_teams`. |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `season_team_id` | character | Season-team id, a string; equal to the club `team_id` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `team_name` | character | Team name as listed that season (sponsor names included). |
| `is_championship_winner` | logical | Won the championship that season. |
| `is_cup_winner` | logical | Won the cup that season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_team_statistics` / `scbTeamStatistics`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `season` | integer | Season END year (2026 = 2025-26), the sdv key; the API's `season_id` plus one. |
| `display_type` | character | Which games the table covers, echoed from the request (MAIN_ROUND, PLAYOFFS, PLAYOFFS_TOTAL, MAIN_ROUND_AND_PLAY_OFFS or CUP). |
| `team_id` | character | Club id; equal to `seasonTeamId` in every sample. Joins to /teams/\{teamId\}. |
| `season_team_id` | character | Season-team id; equal to the club `teamId` in every sample (BBL 2005-2026, DBBL 2024-2026). |
| `team_name` | character | Team name as listed that season (sponsor names included, e.g. 'EWE Baskets Oldenburg'). |
| `team_tlc` | character | Three-letter club code. |
| `season_id` | integer | Season, START year (2026 = 2026-27). |
| `round_code` | integer | Provider round code; 1 for MAIN_ROUND in every sample (mapping unverified). |
| `competition` | character | Competition: BBL, BBL_CUP (Pokal), ALLSTAR, CHAMPIONS_CUP on the BBL host; DBBL, DBBL_CUP on the DBBL host. |
| `aggregation` | character | Aggregation label as sent: STAGE in player tables, MAIN_ROUND in team tables. |
| `seconds_played` | integer | The team's season total playing time in SECONDS over displayType. |
| `points` | integer | The team's season total points over displayType. |
| `two_point_shots_made` | integer | The team's season total 2-point field goals made over displayType. |
| `two_point_shots_attempted` | integer | The team's season total 2-point field goals attempted over displayType. |
| `two_point_shot_success_percent` | numeric | The team's season total 2-point field-goal percentage over displaytype, 0-100 (one decimal); 0 when no attempts. |
| `three_point_shots_made` | integer | The team's season total 3-point field goals made over displayType. |
| `three_point_shots_attempted` | integer | The team's season total 3-point field goals attempted over displayType. |
| `three_point_shot_success_percent` | numeric | The team's season total 3-point field-goal percentage over displaytype, 0-100 (one decimal); 0 when no attempts. |
| `field_goals_made` | integer | The team's season total field goals made over displayType. |
| `field_goals_attempted` | integer | The team's season total field goals attempted over displayType. |
| `field_goals_success_percent` | numeric | The team's season total field-goal percentage over displaytype, 0-100 (one decimal); 0 when no attempts. |
| `free_throws_made` | integer | The team's season total free throws made over displayType. |
| `free_throws_attempted` | integer | The team's season total free throws attempted over displayType. |
| `free_throws_success_percent` | numeric | The team's season total free-throw percentage over displaytype, 0-100 (one decimal); 0 when no attempts. |
| `offensive_rebounds` | integer | The team's season total offensive rebounds over displayType. |
| `defensive_rebounds` | integer | The team's season total defensive rebounds over displayType. |
| `total_rebounds` | integer | The team's season total rebounds (offensive + defensive) over displayType. |
| `assists` | integer | The team's season total assists over displayType. |
| `steals` | integer | The team's season total steals over displayType. |
| `turnovers` | integer | The team's season total turnovers over displayType. |
| `blocks` | integer | The team's season total blocked shots over displayType. |
| `fouls_committed` | integer | The team's season total fouls committed over displayType. |
| `efficiency` | integer | The team's season total efficiency (EFF = PTS + REB + AST + STL + BLK - missed FG - missed FT - TO; checked on a 2026 box score) over displayType. |
| `plus_minus` | integer | The team's season total plus-minus over displaytype. |
| `games_played` | integer | The team's season total games played over displayType. |
| `seconds_per_game` | numeric | Per-game average of seconds, seconds. |
| `points_per_game` | numeric | Per-game average of points. |
| `two_point_shots_made_per_game` | numeric | Per-game average of 2-point field goals made. |
| `two_point_shots_attempted_per_game` | numeric | Per-game average of 2-point field goals attempted. |
| `three_point_shots_made_per_game` | numeric | Per-game average of 3-point field goals made. |
| `three_point_shots_attempted_per_game` | numeric | Per-game average of 3-point field goals attempted. |
| `field_goals_made_per_game` | numeric | Per-game average of field goals made. |
| `field_goals_attempted_per_game` | numeric | Per-game average of field goals attempted. |
| `field_goals_success_percent_per_game` | numeric | Per-game average of field-goal percentage (0 in every sample: unusable). |
| `free_throws_made_per_game` | numeric | Per-game average of free throws made. |
| `free_throws_attempted_per_game` | numeric | Per-game average of free throws attempted. |
| `defensive_rebounds_per_game` | numeric | Per-game average of defensive rebounds. |
| `offensive_rebounds_per_game` | numeric | Per-game average of offensive rebounds. |
| `total_rebounds_per_game` | numeric | Per-game average of rebounds (offensive + defensive). |
| `assists_per_game` | numeric | Per-game average of assists. |
| `steals_per_game` | numeric | Per-game average of steals. |
| `turnovers_per_game` | numeric | Per-game average of turnovers. |
| `blocks_per_game` | numeric | Per-game average of blocked shots. |
| `fouls_committed_per_game` | numeric | Per-game average of fouls committed. |
| `efficiency_per_game` | numeric | Per-game average of efficiency (EFF = PTS + REB + AST + STL + BLK - missed FG - missed FT - TO; checked on a 2026 box score). |
| `plus_minus_per_game` | numeric | Per-game average of plus-minus (point margin while on court). |
| `double_double` | integer | The team's season total double-doubles over displayType. |
| `double_double_per_game` | numeric | Per-game average of double-doubles. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_transfers` / `scbTransfers`

| col_name | type | description |
|---|---|---|
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `transfer_date` | character | Date of the transfer, YYYY-MM-DD (the API's `sortingDate`). |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move). Joins box-score lines, actions, records and `scb_season_player`. |
| `real_player_id` | integer | Global person id (integer): the same player across clubs and seasons. Join players across seasons on this. |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |
| `position` | character | Position: POINT_GUARD, SHOOTING_GUARD, SMALL_FORWARD, POWER_FORWARD, CENTER. |
| `source_team_id` | character | Club id the player left; null when the source is not a league club. |
| `source_team_name` | character | Name of the club the player left (the free-text field, else the short club name). |
| `destination_team_id` | character | Club id the player joined; null when the destination is not a league club. |
| `destination_team_name` | character | Name of the club the player joined (the free-text field, else the short club name). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `scb_transfers_teams` / `scbTransfersTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | character | Club id, a string; equal to `season_team_id` in every sample. Joins to `scb_team` and `scb_season_teams`. |
| `direction` | character | `joining` or `leaving`: whether `team_id` is the destination or the source of the move. |
| `league` | character | League the row belongs to: `bbl` (men) or `dbbl` (women); BBL and DBBL game ids overlap, so a game is (league, game_id). |
| `transfer_date` | character | Date of the transfer, YYYY-MM-DD (the API's `sortingDate`). |
| `season_player_id` | character | Season-player id: one player's engagement with one club (kept across seasons while they stay, new after a move). Joins box-score lines, actions, records and `scb_season_player`. |
| `real_player_id` | integer | Global person id (integer): the same player across clubs and seasons. Join players across seasons on this. |
| `first_name` | character | Player's given name. |
| `last_name` | character | Player's family name. |
| `position` | character | Position: POINT_GUARD, SHOOTING_GUARD, SMALL_FORWARD, POWER_FORWARD, CENTER. |
| `source_team_id` | character | Club id the player left; null when the source is not a league club. |
| `source_team_name` | character | Name of the club the player left (the free-text field, else the short club name). |
| `destination_team_id` | character | Club id the player joined; null when the destination is not a league club. |
| `destination_team_name` | character | Name of the club the player joined (the free-text field, else the short club name). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/scb.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
