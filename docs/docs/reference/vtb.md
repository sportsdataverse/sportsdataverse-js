---
title: vtb
sidebar_label: vtb
sidebar_position: 104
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


# `vtb` — native provider reference

- **namespace:** `sdv.vtb` *(standalone — not an ESPN league)*
- **families:** VTB United League, VTB United League
- **wrappers:** 38 native

`vtb` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.vtb`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.vtb.vtbInfobasketPlayoffGames({ comp_id: 54281, parsed: true });
```

## Native API — VTB United League

Flat (non-ESPN) wrappers for [VTB United League](https://www.vtb-league.com). Host: `https://org.infobasket.su`. Each method is exposed under BOTH its snake_case name `vtb_infobasket_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.vtb`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `vtb_infobasket_best_player_parameters` / `vtbInfobasketBestPlayerParameters` | `https://org.infobasket.su/Widget/GetBestPlayerParameters/` | — | `lang` | `parse_vtb_infobasket_best_player_parameters` | — |
| `vtb_infobasket_best_players` / `vtbInfobasketBestPlayers` | `https://org.infobasket.su/Comp/GetBestPlayers/{season}` | `season`\* | `count`, `lang`, `tag` | `parse_vtb_infobasket_best_players` | — |
| `vtb_infobasket_best_team_parameters` / `vtbInfobasketBestTeamParameters` | `https://org.infobasket.su/Widget/GetBestTeamParameters/` | — | `lang` | `parse_vtb_infobasket_best_team_parameters` | — |
| `vtb_infobasket_best_teams` / `vtbInfobasketBestTeams` | `https://org.infobasket.su/Comp/GetBestTeams/{season}` | `season`\* | `count`, `lang`, `tag` | `parse_vtb_infobasket_best_teams` | — |
| `vtb_infobasket_box_score` / `vtbInfobasketBoxScore` | `https://org.infobasket.su/Widget/GetOnline/{game_id}` | `game_id`\* | — | `parse_vtb_infobasket_box_score` | — |
| `vtb_infobasket_calendar` / `vtbInfobasketCalendar` | `https://org.infobasket.su/Comp/GetCalendar/` | — | `season`, `tag` | `parse_vtb_infobasket_calendar` | — |
| `vtb_infobasket_coach` / `vtbInfobasketCoach` | `https://org.infobasket.su/Widget/CoachPage/{person_id}` | `person_id`\* | — | `parse_vtb_infobasket_coach` | — |
| `vtb_infobasket_comp_issue` / `vtbInfobasketCompIssue` | `https://org.infobasket.su/Widget/CompIssue/{season}` | `season`\* | `tag` | `parse_vtb_infobasket_comp_issue` | — |
| `vtb_infobasket_cross_table` / `vtbInfobasketCrossTable` | `https://org.infobasket.su/Widget/CrossTable/{comp_id}` | `comp_id`\* | — | `parse_vtb_infobasket_cross_table` | — |
| `vtb_infobasket_game` / `vtbInfobasketGame` | `https://org.infobasket.su/Widget/GetOnline/{game_id}` | `game_id`\* | — | `parse_vtb_infobasket_game` | — |
| `vtb_infobasket_game_page` / `vtbInfobasketGamePage` | `https://org.infobasket.su/Widget/GamePage/{game_id}` | `game_id`\* | — | `parse_vtb_infobasket_game_page` | — |
| `vtb_infobasket_game_staff` / `vtbInfobasketGameStaff` | `https://org.infobasket.su/Widget/GetOnline/{game_id}` | `game_id`\* | — | `parse_vtb_infobasket_game_staff` | — |
| `vtb_infobasket_pbp` / `vtbInfobasketPbp` | `https://org.infobasket.su/Widget/GetOnline/{game_id}` | `game_id`\* | — | `parse_vtb_infobasket_pbp` | — |
| `vtb_infobasket_player` / `vtbInfobasketPlayer` | `https://org.infobasket.su/Widget/PlayerPage/{person_id}` | `person_id`\* | `tag` | `parse_vtb_infobasket_player` | — |
| `vtb_infobasket_player_career_stats` / `vtbInfobasketPlayerCareerStats` | `https://org.infobasket.su/Widget/PlayerSeasonStats/{person_id}` | `person_id`\* | `tag` | `parse_vtb_infobasket_player_career_stats` | — |
| `vtb_infobasket_player_game_log` / `vtbInfobasketPlayerGameLog` | `https://org.infobasket.su/Widget/PlayerStats/{person_id}` | `person_id`\* | `season`, `team`, `filter`, `tag` | `parse_vtb_infobasket_player_game_log` | — |
| `vtb_infobasket_player_season_stats` / `vtbInfobasketPlayerSeasonStats` | `https://org.infobasket.su/Widget/PlayerSeasonStats/{person_id}` | `person_id`\* | `tag` | `parse_vtb_infobasket_player_season_stats` | — |
| `vtb_infobasket_playoff` / `vtbInfobasketPlayoff` | `https://org.infobasket.su/Widget/PlayOff/{comp_id}` | `comp_id`\* | — | `parse_vtb_infobasket_playoff` | — |
| `vtb_infobasket_playoff_games` / `vtbInfobasketPlayoffGames` | `https://org.infobasket.su/Widget/PlayOff/{comp_id}` | `comp_id`\* | — | `parse_vtb_infobasket_playoff_games` | — |
| `vtb_infobasket_roster` / `vtbInfobasketRoster` | `https://org.infobasket.su/Widget/TeamRoster/{team_id}` | `team_id`\* | `season`, `lang`, `tag` | `parse_vtb_infobasket_roster` | — |
| `vtb_infobasket_roster_coaches` / `vtbInfobasketRosterCoaches` | `https://org.infobasket.su/Widget/TeamRoster/{team_id}` | `team_id`\* | `season`, `lang`, `tag` | `parse_vtb_infobasket_roster_coaches` | — |
| `vtb_infobasket_seasons` / `vtbInfobasketSeasons` | `https://org.infobasket.su/Comp/GetSeasonsForTag` | — | `tag` | `parse_vtb_infobasket_seasons` | — |
| `vtb_infobasket_standings` / `vtbInfobasketStandings` | `https://org.infobasket.su/Widget/CompTeamResults/{comp_id}` | `comp_id`\* | — | `parse_vtb_infobasket_standings` | — |
| `vtb_infobasket_team` / `vtbInfobasketTeam` | `https://org.infobasket.su/Widget/TeamPage/{team_id}` | `team_id`\* | `lang`, `tag` | `parse_vtb_infobasket_team` | — |
| `vtb_infobasket_team_box_score` / `vtbInfobasketTeamBoxScore` | `https://org.infobasket.su/Widget/GetOnline/{game_id}` | `game_id`\* | — | `parse_vtb_infobasket_team_box_score` | — |
| `vtb_infobasket_team_coach_stats` / `vtbInfobasketTeamCoachStats` | `https://org.infobasket.su/Widget/TeamStats/{team_id}` | `team_id`\* | `season`, `lang`, `tag` | `parse_vtb_infobasket_team_coach_stats` | — |
| `vtb_infobasket_team_comps` / `vtbInfobasketTeamComps` | `https://org.infobasket.su/Widget/GetTeamComps/{team_id}` | `team_id`\* | `season`, `lang`, `tag` | `parse_vtb_infobasket_team_comps` | — |
| `vtb_infobasket_team_games` / `vtbInfobasketTeamGames` | `https://org.infobasket.su/Widget/TeamGames/{team_id}` | `team_id`\* | `season`, `tag` | `parse_vtb_infobasket_team_games` | — |
| `vtb_infobasket_team_player_stats` / `vtbInfobasketTeamPlayerStats` | `https://org.infobasket.su/Widget/TeamStats/{team_id}` | `team_id`\* | `season`, `lang`, `tag` | `parse_vtb_infobasket_team_player_stats` | — |
| `vtb_infobasket_team_preview` / `vtbInfobasketTeamPreview` | `https://org.infobasket.su/Comp/GetTeamStatsForPreview/{game_id}` | `game_id`\* | `season`, `tag` | `parse_vtb_infobasket_team_preview` | — |
| `vtb_infobasket_team_season_stats` / `vtbInfobasketTeamSeasonStats` | `https://org.infobasket.su/Widget/TeamStats/{team_id}` | `team_id`\* | `season`, `lang`, `tag` | `parse_vtb_infobasket_team_season_stats` | — |
| `vtb_infobasket_team_seasons` / `vtbInfobasketTeamSeasons` | `https://org.infobasket.su/Widget/GetTeamSeasons/{team_id}` | `team_id`\* | `lang`, `tag` | `parse_vtb_infobasket_team_seasons` | — |
| `vtb_infobasket_team_stats` / `vtbInfobasketTeamStats` | `https://org.infobasket.su/Comp/GetTeamStats/{season}` | `season`\* | `tag` | `parse_vtb_infobasket_team_stats` | — |
| `vtb_infobasket_team_stats_coaches` / `vtbInfobasketTeamStatsCoaches` | `https://org.infobasket.su/Comp/GetTeamStats/{season}` | `season`\* | `tag` | `parse_vtb_infobasket_team_stats_coaches` | — |
| `vtb_infobasket_team_stats_players` / `vtbInfobasketTeamStatsPlayers` | `https://org.infobasket.su/Comp/GetTeamStats/{season}` | `season`\* | `tag` | `parse_vtb_infobasket_team_stats_players` | — |

### Returns — `vtb_infobasket_best_player_parameters` / `vtbInfobasketBestPlayerParameters`

| col_name | type | description |
|---|---|---|
| `param` | integer | Leader-category id; pass it as `param` to /Widget/BestPlayers or /Widget/BestTeams. |
| `name` | character | Leader-category name, English (double spaces as sent). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_best_players` / `vtbInfobasketBestPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `param_id` | integer | Leader-category id (the `param` of the parameter lists). |
| `param_name` | character | Leader category name (ParamName), e.g. 'Points'. |
| `param_short_name` | character | Leader category short label, e.g. 'Points in a game'. |
| `param_label` | character | Leader category label in the requested language (lang). |
| `param_group` | integer | Category group; 0 in the samples. |
| `rank` | integer | Rank in the leader list. |
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `team_short_name_ru` | character | The the team's short name in Russian (as the competition names it). |
| `team_short_name_en` | character | The the team's short name in English (as the competition names it). |
| `team_name_ru` | character | The the team's name in Russian (as the competition names it). |
| `team_name_en` | character | The the team's name in English (as the competition names it). |
| `team_region_name_ru` | character | The the team's region or city in Russian (as the competition names it). |
| `team_region_name_en` | character | The the team's region or city in English (as the competition names it). |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_first_name_en` | character | First name, English. |
| `person_full_name_ru` | character | Full name, 'Last First', Russian. |
| `person_full_name_en` | character | Full name, 'Last First', English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |
| `game_id` | integer | Infobasket GameID of the game (the v2 matches' match_id); global across seasons. |
| `game_count` | integer | Games the value is averaged over. |
| `res` | numeric | The leader's value (a per-game average for 'in a game' categories). |
| `pre_res` | character | The value as displayed, a string (e.g. '1070' for 10.70 without separator; format unverified). |
| `is_same` | logical | True when the row ties the previous one. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_best_team_parameters` / `vtbInfobasketBestTeamParameters`

| col_name | type | description |
|---|---|---|
| `param` | integer | Leader-category id; pass it as `param` to /Widget/BestPlayers or /Widget/BestTeams. |
| `name` | character | Leader-category name, English (double spaces as sent). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_best_teams` / `vtbInfobasketBestTeams`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `param_id` | integer | Leader-category id (the `param` of the parameter lists). |
| `param_name` | character | Leader category name (ParamName), e.g. 'Points'. |
| `param_short_name` | character | Leader category short label, e.g. 'Points in a game'. |
| `param_label` | character | Leader category label in the requested language (lang). |
| `param_group` | integer | Category group; 0 in the samples. |
| `rank` | integer | Rank in the leader list. |
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `team_short_name_ru` | character | The the team's short name in Russian (as the competition names it). |
| `team_short_name_en` | character | The the team's short name in English (as the competition names it). |
| `team_name_ru` | character | The the team's name in Russian (as the competition names it). |
| `team_name_en` | character | The the team's name in English (as the competition names it). |
| `team_region_name_ru` | character | The the team's region or city in Russian (as the competition names it). |
| `team_region_name_en` | character | The the team's region or city in English (as the competition names it). |
| `game_id` | integer | Infobasket GameID of the game (the v2 matches' match_id); global across seasons. |
| `game_count` | integer | Games the value is averaged over. |
| `res` | numeric | The leader's value (a per-game average for 'in a game' categories). |
| `pre_res` | character | The value as displayed, a string (e.g. '1070' for 10.70 without separator; format unverified). |
| `is_same` | logical | True when the row ties the previous one. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_box_score` / `vtbInfobasketBoxScore`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Infobasket GameID of the game (the v2 matches' match_id); global across seasons. |
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `is_home` | logical | True for team 1, the team listed first (team A, the home side in the calendar); the body has no explicit home flag (unverified). |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `team_number` | integer | Side of the player's team: 1 team A (home), 2 team B (away). |
| `player_number` | integer | Shirt number as an integer (-1 when none); null when the feed lists the player twice with different ones. |
| `display_number` | character | Shirt number as displayed ('0' and '00' differ); null when the feed lists the player twice with different ones. |
| `last_name_ru` | character | Last name in Russian. |
| `last_name_en` | character | Last name in English. |
| `first_name_ru` | character | First name in Russian. |
| `first_name_en` | character | First name in English. |
| `person_name_ru` | character | Name 'Last First' in Russian. |
| `person_name_en` | character | Name 'Last First' in English. |
| `is_captain` | logical | 1 for the team captain, else 0. |
| `birth_date` | character | Birth date (ISO 8601 date) of a player: public bio, kept; coaches' and officials' birth data is never output. |
| `pos_id` | integer | Position code: 1 point guard, 2 shooting guard, 3 small forward, 4 power forward, 5 center; null when the feed lists the player twice with different ones. |
| `country_code_ioc` | character | Nationality code: ISO 3166 alpha-2 in most rows ('RU', 'US'), IOC alpha-3 in some ('BLR'). |
| `country_name_ru` | character | Nationality code (same as CountryCodeIOC), not a name. |
| `country_name_en` | character | Nationality code (same as CountryCodeIOC), not a name. |
| `rank_ru` | character | Sporting title, Russian; empty or null in the samples. |
| `rank_en` | character | Sporting title, English; empty or null in the samples. |
| `height` | integer | Height in centimeters. |
| `weight` | integer | Weight in kilograms. |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `is_start` | logical | True for a starter. |
| `start_mark` | character | '+' for a starter, else empty. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_calendar` / `vtbInfobasketCalendar`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `comp_id` | integer | Season-level Infobasket CompID of the season (50714 = 2025-26): the id every season-keyed route takes. |
| `game_id` | integer | Infobasket game id (GameID); equals the v2 API `matchId`. Joins to /Widget/GetOnline/\{gameId\} and /Widget/GamePage/\{gameId\}. |
| `game_number` | character | Game number within the competition, e.g. 'RS-002' (RS = regular season); playoff games use the series code. |
| `game_date` | character | Game date as an ISO 8601 date (YYYY-MM-DD); the wire sends DD.MM.YYYY. |
| `has_time` | logical | True when a tip-off time is set. |
| `game_time` | character | Tip-off local time, 'HH:MM'. |
| `game_time_msk` | character | Tip-off time in Moscow time ('HH:MM' on calendar rows, 'HH.MM' in GetOnline). |
| `game_date_time` | character | Tip-off instant as an ISO 8601 string in Moscow time with its +03:00 offset (the wire sends a .NET /Date(ms)/ value). |
| `game_date_time_moscow` | character | Tip-off instant as an ISO 8601 string in Moscow time with its +03:00 offset (the wire's second .NET date; equal to game_date_time in every sample). |
| `game_status` | integer | Game status in the calendar code set: 0 planned, 1 completed, 2 live. |
| `team_a_id` | integer | Team A (home) TeamID. Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `team_b_id` | integer | Team B (away) TeamID. Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `short_team_name_aru` | character | Team short name of team A (home), Russian. |
| `short_team_name_bru` | character | Team short name of team B (away), Russian. |
| `team_name_aru` | character | Team name with city in brackets of team A (home), Russian. |
| `team_name_bru` | character | Team name with city in brackets of team B (away), Russian. |
| `comp_team_name_aru` | character | Team name as registered in the competition of team A (home), Russian. |
| `comp_team_name_bru` | character | Team name as registered in the competition of team B (away), Russian. |
| `region_team_name_aru` | character | Team's city or region of team A (home), Russian. |
| `region_team_name_bru` | character | Team's city or region of team B (away), Russian. |
| `short_team_name_aen` | character | Team short name of team A (home), English. |
| `short_team_name_ben` | character | Team short name of team B (away), English. |
| `team_name_aen` | character | Team name with city in brackets of team A (home), English. |
| `team_name_ben` | character | Team name with city in brackets of team B (away), English. |
| `comp_team_name_aen` | character | Team name as registered in the competition of team A (home), English. |
| `comp_team_name_ben` | character | Team name as registered in the competition of team B (away), English. |
| `region_team_name_aen` | character | Team's city or region of team A (home), English. |
| `region_team_name_ben` | character | Team's city or region of team B (away), English. |
| `score_a` | integer | Final score of team A (home). |
| `score_b` | integer | Final score of team B (away). |
| `tv_ru` | character | TV channels, in Russian. |
| `tv_en` | character | TV channels, in English. |
| `region_ru` | character | City or region of the game's venue in Russian. |
| `region_en` | character | City or region of the game's venue in English. |
| `arena_en` | character | Arena name, English. |
| `arena_ru` | character | Arena, Russian ('СК' = sports complex). |
| `arena_id` | integer | Infobasket arena id; equals the v2 API `venueId` (11687 = SK Basket-Hall, Krasnodar). |
| `game_attendance` | integer | Spectators at the game (null when not recorded). |
| `comp_name_ru` | character | Stage name, Russian ('Регулярный чемпионат' = 'Regular Season', 'Группа А' = 'Group A'). |
| `comp_name_en` | character | Stage name (e.g. 'Regular Season'), English. |
| `league_name_ru` | character | League name, Russian ('Единая лига ВТБ' / 'Чемпионат Единой лиги ВТБ' = 'VTB United League' / 'VTB United League Championship'). |
| `league_name_en` | character | League name, English. |
| `league_short_name_ru` | character | League short name, Russian ('ВТБ' = 'VTB'). |
| `league_short_name_en` | character | League short name, English. |
| `gender` | integer | Competition gender: 0 on every VTB sample (men). Other values unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_coach` / `vtbInfobasketCoach`

| col_name | type | description |
|---|---|---|
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). The scope check compares it with the request. |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_en` | character | First name, English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |
| `person_height` | integer | Height in centimeters. |
| `person_weight` | integer | Weight in kilograms. |
| `person_status` | integer | Person record status (1 active, 0 otherwise); meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_comp_issue` / `vtbInfobasketCompIssue`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `season_comp_id` | integer | Season-level Infobasket CompID of the season (50714 = 2025-26): the id every season-keyed route takes. |
| `level` | integer | Depth in the stage tree: 1 = a stage of the season, 2 = a series or group below it. |
| `comp_id` | integer | Stage CompID (the id vtb_infobasket_standings, _cross_table and _playoff take). |
| `parent_comp_id` | integer | CompID of the parent stage (0 at the top). |
| `comp_type` | integer | Stage type code: 0 season, regular season or group; 10 playoff container; 5 and 7 playoff series; -5 seen in season lists. Meanings inferred from the stage names, unverified. |
| `comp_sort` | integer | Sort order among sibling stages. |
| `comp_round` | integer | Playoff round as the number of series in it (4 = quarter-finals, 2 = semi-finals, 1 = final); 0 outside the playoff. |
| `comp_short_name_ru` | character | Stage name, Russian. |
| `comp_short_name_en` | character | Stage name, English. |
| `comp_abc_name_ru` | character | Stage abbreviation ('1/4-1' = quarter-final 1), Russian. |
| `comp_abc_name_en` | character | Stage abbreviation ('1/4-1' = quarter-final 1), English. |
| `comp_gender` | integer | Competition gender: 0 on every sample (men). |
| `comp_state` | integer | Stage state code: 0 or 2 seen (2 on finished stages, but some finished stages show 0); unverified. |
| `is_public` | logical | True when the site shows the stage. |
| `note_ru` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `note_en` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_cross_table` / `vtbInfobasketCrossTable`

| col_name | type | description |
|---|---|---|
| `comp_id` | integer | Stage CompID the request asked for (50720 = the 2025-26 regular season): a stage below the season, not an END year. |
| `game_id` | integer | Infobasket game id (GameID); equals the v2 API `matchId`. Joins to /Widget/GetOnline/\{gameId\} and /Widget/GamePage/\{gameId\}. |
| `game_status` | integer | Game status in the game-record code set: 21 on every completed game sampled (not the calendar's 0/1/2). |
| `score` | character | Final score 'row team:opponent'. Every game appears twice, once from each side. |
| `plus_minus` | integer | Point difference from the row team's side. |
| `game_date` | character | Day and month of the game as the host sends them ('04.04.'): there is no year in this route. |
| `team1_id` | integer | TeamID of the row team. Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `team2_id` | integer | TeamID of the opponent. Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `team1_place` | integer | Standings place of the row team. |
| `team2_place` | integer | Standings place of the opponent. |
| `home_team` | integer | Which side was at home: 1 the row team, 2 the opponent. |
| `win_team` | integer | Which side won: 1 the row team, 2 the opponent. |
| `score1` | integer | Points of team 1, parsed from the 'a:b' score string. |
| `score2` | integer | Points of team 2, parsed from the 'a:b' score string. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_game` / `vtbInfobasketGame`

| col_name | type | description |
|---|---|---|
| `is_online` | logical | True while the game is live; False for a completed game. |
| `game_status` | integer | Game status: 0 planned, 1 completed, 2 live (the site's widget code). Samples are completed games. |
| `max_period` | integer | Last period played (4 = regulation; 5+ = overtime). |
| `from_date` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `game_date` | character | Game date (ISO), local. |
| `has_time` | logical | True when a tip-off time is set. |
| `game_time` | character | Tip-off time of day as 'HH.MM' (a dot, local time). |
| `game_time_msk` | character | Tip-off time of day as 'HH.MM' in Moscow time. |
| `has_video` | logical | True when a video embed is attached. |
| `tv_ru` | character | TV channels, in Russian ('Матч ТВ' = Match TV). |
| `tv_en` | character | TV channels, in English. |
| `comp_name_ru` | character | Stage name, Russian ('Регулярный чемпионат' = 'Regular Season'). |
| `comp_name_en` | character | Stage name (e.g. 'Regular Season'), English. |
| `league_name_ru` | character | League name, Russian ('Единая лига ВТБ' = 'VTB United League'). |
| `league_name_en` | character | League name, English. |
| `league_short_name_ru` | character | League short name, Russian. |
| `league_short_name_en` | character | League short name, English. |
| `gender` | integer | Competition gender code from the host (1 male, 0 unspecified). |
| `comp_id` | integer | Stage CompID of the game (50720 = the 2025-26 regular season): a stage below the season. |
| `is3x3` | logical | True for a 3x3 competition (False in every sample). |
| `season_comp_id` | integer | Season-level CompID of the game (the body calls it LeagueID). |
| `game_id` | integer | Infobasket GameID of the game (the v2 matches' match_id); global across seasons. |
| `game_number` | character | Game number within the competition, e.g. 'RS-002' (RS = regular season); playoff games use the series code. |
| `game_date_time` | character | Tip-off as an ISO 8601 string in Moscow time (+03:00), from Online.GameTime. |
| `region_id` | integer | Infobasket region (city) id of the venue. |
| `arena_id` | integer | Infobasket arena id; equals the v2 API `venueId` (11687 = SK Basket-Hall, Krasnodar). |
| `venue_en` | character | Venue, 'City, Arena', in English. |
| `venue_ru` | character | Venue, 'City, Arena', in Russian. |
| `attendance` | integer | Spectators at the game (null when not recorded). |
| `period_count` | integer | Regulation periods (4). |
| `period_extra_seconds` | integer | Overtime length in seconds (300 = 5 minutes). |
| `period_minutes` | character | Period lengths in minutes, comma separated ('10,10,10,10'). |
| `intervals_minutes` | character | Break lengths in minutes after each period, comma separated ('2,15,2,2'). |
| `personal_fouls` | integer | Personal fouls that disqualify a player (5). |
| `team_fouls` | character | Team-foul setting per period, comma separated (4 or 5 seen; exact meaning unverified). |
| `players_on_court` | integer | Players per team on the court (5). |
| `free_throw_value` | integer | Points for a made free throw (1). |
| `field_goal_value` | integer | Points for a made 2-point shot (2). |
| `long_shot_value` | integer | Points for a made 3-point shot (3). |
| `left_team_number` | integer | Team number drawn on the left in the widget (1 in every sample). |
| `team_a_id` | integer | Infobasket TeamID of team A, the team listed first (the home side in the calendar). |
| `score_a` | integer | Final points of team A (listed first). |
| `team_a_short_name_ru` | character | The team A (the home side in the calendar)'s short name in Russian (as the competition names it). |
| `team_a_short_name_en` | character | The team A (the home side in the calendar)'s short name in English (as the competition names it). |
| `team_a_name_ru` | character | The team A (the home side in the calendar)'s name in Russian (as the competition names it). |
| `team_a_name_en` | character | The team A (the home side in the calendar)'s name in English (as the competition names it). |
| `team_a_region_name_ru` | character | The team A (the home side in the calendar)'s region or city in Russian (as the competition names it). |
| `team_a_region_name_en` | character | The team A (the home side in the calendar)'s region or city in English (as the competition names it). |
| `team_b_id` | integer | Infobasket TeamID of team B, the team listed second (the away side). |
| `score_b` | integer | Final points of team B. |
| `team_b_short_name_ru` | character | The team B (the away side)'s short name in Russian (as the competition names it). |
| `team_b_short_name_en` | character | The team B (the away side)'s short name in English (as the competition names it). |
| `team_b_name_ru` | character | The team B (the away side)'s name in Russian (as the competition names it). |
| `team_b_name_en` | character | The team B (the away side)'s name in English (as the competition names it). |
| `team_b_region_name_ru` | character | The team B (the away side)'s region or city in Russian (as the competition names it). |
| `team_b_region_name_en` | character | The team B (the away side)'s region or city in English (as the competition names it). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_game_page` / `vtbInfobasketGamePage`

| col_name | type | description |
|---|---|---|
| `comp_name_ru` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `comp_name_en` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `league_name_ru` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `league_name_en` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `league_short_name_ru` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `league_short_name_en` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `gender` | integer | Competition gender: 0 on every VTB sample (men). Other values unverified. |
| `comp_id` | integer | Always 0 on this thin header; use vtb_infobasket_game for the stage. |
| `league_id` | integer | Season-level competition id of the game (50714 = VTB 2025-26); 0 in GamePage. |
| `game_id` | integer | Infobasket game id (GameID); equals the v2 API `matchId`. Joins to /Widget/GetOnline/\{gameId\} and /Widget/GamePage/\{gameId\}. The scope check compares it with the request. |
| `game_date` | character | Game date as an ISO 8601 string in Moscow time (+03:00), midnight. |
| `game_time` | character | Tip-off as an ISO 8601 string in Moscow time (+03:00). |
| `game_date_time` | character | Tip-off as an ISO 8601 string in Moscow time (+03:00). |
| `game_number` | character | Game number within the competition, e.g. 'RS-002' (RS = regular season); playoff games use the series code. |
| `game_region` | integer | Region (city) id of the game. |
| `game_arena` | integer | Arena id of the game. Infobasket arena id; equals the v2 API `venueId` (11687 = SK Basket-Hall, Krasnodar). |
| `game_rules` | integer | Rules code (1 in the samples; unverified). |
| `game_forfeit` | integer | 1 when the game was forfeited, else 0. |
| `game_attendance` | integer | Spectators at the game (null when not recorded). |
| `game_status` | integer | Game status: 0 planned, 1 completed, 2 live (the site's widget code). Samples are completed games. |
| `game_stats_status` | integer | Stats status of the game; 0 in the samples. |
| `game_time_moscow_string` | character | Tip-off time in Moscow time, 'HH:MM'. |
| `region_name_ru` | character | City or region in Russian. |
| `region_name_en` | character | City or region in English. |
| `arena_name_ru` | character | Arena name in Russian. |
| `arena_name_en` | character | Arena name in English. |
| `arena_full_name_ru` | character | Arena full name in Russian. |
| `arena_full_name_en` | character | Arena full name in English. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_game_staff` / `vtbInfobasketGameStaff`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Infobasket GameID of the game (the v2 matches' match_id); global across seasons. |
| `team_number` | integer | Side: 1 team A (home), 2 team B (away), 0 neither (officials, the placeholder row). |
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `start_id` | integer | Line-up slot id within this game; not a person id. |
| `start_type` | integer | Line-up row type: 3 coach, 4 official. |
| `role` | character | English role of the person: head coach, assistant coach, referee, commissioner, table official (from start_type and pos_id). |
| `pos_id` | integer | Position code of the coach or official (coach 1000 head / 1001 assistant; referees 101-103, commissioner 104, table officials 111-123). |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). 0 on team and placeholder rows. |
| `person_name_en` | character | Name in English, as 'Last First'. |
| `person_name_ru` | character | Name in Russian, as 'Last First'. |
| `country_code_ioc` | character | Country code as the host sends it (ISO alpha-2 in most rows, IOC alpha-3 in some). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_pbp` / `vtbInfobasketPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Infobasket GameID of the game (the v2 matches' match_id); global across seasons. |
| `play_id` | integer | Play id within the game (the row-0 header play included); parent_play_id points at another play_id. |
| `parent_play_id` | integer | play_id of the parent play (a made shot's children: shot type, assist, possession change). |
| `play_type_id` | integer | Play type code (see play_type; the full table is in vtb-returns.md). |
| `play_type` | character | English label of play_type_id from the site widget's table (null for a code the table lacks). |
| `play_period` | integer | Period: 1-4 quarters, 5+ overtimes. |
| `play_second` | integer | Time ELAPSED in the period, in tenths of a second (6000 = 600 s = the end of a 10-minute quarter); null for a play the feed puts after the end of its period; header (type 0), correction (69) and clock-stopped (70) rows keep the feed's time there. Game clock = period length - play_second / 10. |
| `play_sort_order` | integer | Order among plays sharing the same play_second. |
| `play_flag` | integer | Play flag; 0 in every sample (meaning unverified). |
| `start_id` | integer | Line-up slot id within this game's line-up (0 = the placeholder row); not a person id. |
| `team_number` | integer | Side (1 or 2) of the line-up slot the play belongs to; null for a play of neither team. |
| `team_id` | integer | Infobasket TeamID of the team the play belongs to (coach and bench fouls included); null for a play of neither team. |
| `person_id` | integer | Infobasket PersonID of the player of the line-up slot; null for a play with no player, a coach or bench foul included. |
| `play_zone` | integer | Court zone code of a shot: 1-3 count as paint in the site's widget, 3-pointers sit in zones 7-12; the full map is unverified. |
| `play_x` | integer | Shot x in decimeters across the court, -75..75, origin at the basket center (orientation from the renderer, unverified). |
| `play_y` | integer | Shot y in decimeters from the basket toward midcourt (about -16 baseline, 124 midcourt). |
| `video_from` | integer | Video clip start, Unix epoch seconds; 0 when none. |
| `video_to` | integer | Video clip end, Unix epoch seconds; 0 when none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_player` / `vtbInfobasketPlayer`

| col_name | type | description |
|---|---|---|
| `person_id` | integer | Infobasket PersonID: one person across clubs and seasons; players, coaches and officials share the space. |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_en` | character | First name, English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |
| `birth_date` | character | Birth date (ISO 8601 date) of a player: public bio, kept; coaches' and officials' birth data is never output. |
| `person_height` | integer | Height in centimeters. |
| `person_weight` | integer | Weight in kilograms. |
| `person_status` | integer | Person record status (1 active, 0 otherwise); meaning unverified. |
| `player_position` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `player_hand` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `is_naturalized` | logical | True for naturalized players. |
| `position_id` | integer | Position id of the player (PosID), with its names in position_name_ru / position_name_en. |
| `position_name_ru` | character | Position name in Russian. |
| `position_name_en` | character | Position name in English. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_player_career_stats` / `vtbInfobasketPlayerCareerStats`

| col_name | type | description |
|---|---|---|
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). The scope check compares it with the request. |
| `game_count` | integer | Games in the totals. |
| `in_game_count` | integer | Games actually played (on the court). |
| `start_count` | integer | Games the person started. |
| `has_more_seasons` | logical | True when the host holds more seasons than listed (False in every sample). |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `avg_points` | numeric | Per-game average of: points; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_assist` | numeric | Per-game average of: assists; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_blocks` | numeric | Per-game average of: blocked shots; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_def_rebound` | numeric | Per-game average of: defensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_off_rebound` | numeric | Per-game average of: offensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_rebound` | numeric | Per-game average of: total rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_steal` | numeric | Per-game average of: steals; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_turnover` | numeric | Per-game average of: turnovers; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_foul` | numeric | Per-game average of: personal fouls committed; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_opponent_foul` | numeric | Per-game average of: fouls drawn; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_plus_minus` | numeric | Per-game average of: plus-minus: point differential while on the court; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `avg_played_time` | character | Average playing time per game as 'minutes:seconds'. |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_player_game_log` / `vtbInfobasketPlayerGameLog`

| col_name | type | description |
|---|---|---|
| `person_id` | integer | 0 on every game row (the player is the body's PersonID). |
| `game_id` | integer | Infobasket game id (GameID); equals the v2 API `matchId`. Joins to /Widget/GetOnline/\{gameId\} and /Widget/GamePage/\{gameId\}. |
| `game_number` | character | Game number within the competition, e.g. 'RS-002' (RS = regular season); playoff games use the series code. |
| `game_status` | integer | Game status in the game-record code set: 21 completed. |
| `team_id` | integer | Infobasket TeamID the player played for in that game. |
| `team_a_id` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `team_b_id` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `score_a` | integer | Final points of team A (listed first). |
| `score_b` | integer | Final points of team B (listed second). |
| `team_a_short_name_ru` | character | The team A (the home side in the calendar)'s short name in Russian (as the competition names it). |
| `team_a_short_name_en` | character | The team A (the home side in the calendar)'s short name in English (as the competition names it). |
| `team_a_name_ru` | character | The team A (the home side in the calendar)'s name in Russian (as the competition names it). |
| `team_a_name_en` | character | The team A (the home side in the calendar)'s name in English (as the competition names it). |
| `team_a_region_name_ru` | character | The team A (the home side in the calendar)'s region or city in Russian (as the competition names it). |
| `team_a_region_name_en` | character | The team A (the home side in the calendar)'s region or city in English (as the competition names it). |
| `team_b_short_name_ru` | character | The team B (the away side)'s short name in Russian (as the competition names it). |
| `team_b_short_name_en` | character | The team B (the away side)'s short name in English (as the competition names it). |
| `team_b_name_ru` | character | The team B (the away side)'s name in Russian (as the competition names it). |
| `team_b_name_en` | character | The team B (the away side)'s name in English (as the competition names it). |
| `team_b_region_name_ru` | character | The team B (the away side)'s region or city in Russian (as the competition names it). |
| `team_b_region_name_en` | character | The team B (the away side)'s region or city in English (as the competition names it). |
| `game_date` | character | Game date as an ISO 8601 date (YYYY-MM-DD); the wire sends DD.MM.YYYY. |
| `team_number` | integer | Side (1 or 2) the player's team had in the game. |
| `player_number` | integer | Shirt number as an integer (-1 when none). |
| `display_number` | character | Shirt number as displayed ('0' and '00' differ). |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot23` | integer | Field goals (2 + 3 points) attempted. The wire's null is 0 here (null counts are filled). |
| `goal23` | integer | Field goals (2 + 3 points) made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot23_percent` | numeric | Field-goal percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |
| `is_start` | logical | True for a starter. |
| `start_mark` | character | '+' for a starter, else empty. |
| `kpi` | integer | Efficiency index (KPI, the platform's 'КПИ'); formula unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_player_season_stats` / `vtbInfobasketPlayerSeasonStats`

| col_name | type | description |
|---|---|---|
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `season` | integer | Season END year (2026 = 2025-26). The wire sends it as Season.CompID, a third meaning of CompID. |
| `season_name_ru` | character | Season name in Russian ('Сезон 2025/2026'). |
| `season_name_en` | character | Season name in English ('Season 2025/2026'). |
| `team_short_name_ru` | character | The the team's short name in Russian (as the competition names it). |
| `team_short_name_en` | character | The the team's short name in English (as the competition names it). |
| `team_name_ru` | character | The the team's name in Russian (as the competition names it). |
| `team_name_en` | character | The the team's name in English (as the competition names it). |
| `team_region_name_ru` | character | The the team's region or city in Russian (as the competition names it). |
| `team_region_name_en` | character | The the team's region or city in English (as the competition names it). |
| `team_id` | integer | Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `game_count` | integer | Games in the totals. |
| `in_game_count` | integer | Games actually played (on the court). |
| `start_count` | integer | Games the person started. |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `avg_points` | numeric | Per-game average of: points; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_assist` | numeric | Per-game average of: assists; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_blocks` | numeric | Per-game average of: blocked shots; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_def_rebound` | numeric | Per-game average of: defensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_off_rebound` | numeric | Per-game average of: offensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_rebound` | numeric | Per-game average of: total rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_steal` | numeric | Per-game average of: steals; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_turnover` | numeric | Per-game average of: turnovers; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_foul` | numeric | Per-game average of: personal fouls committed; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_opponent_foul` | numeric | Per-game average of: fouls drawn; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_plus_minus` | numeric | Per-game average of: plus-minus: point differential while on the court; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `avg_played_time` | character | Average playing time per game as 'minutes:seconds'. |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_playoff` / `vtbInfobasketPlayoff`

| col_name | type | description |
|---|---|---|
| `comp_id` | integer | Stage CompID the request asked for (50720 = the 2025-26 regular season): a stage below the season, not an END year. |
| `tree` | integer | Bracket tree number (1 = the main bracket). |
| `round` | integer | Round as the number of series in it (4 = quarter-finals, 2 = semi-finals, 1 = final). |
| `is_current_round` | logical | True for the round in progress. |
| `sort` | integer | Series order within the round. |
| `round_name_ru` | character | Round name, Russian. |
| `round_name_en` | character | Round name, English. |
| `score1` | integer | Series wins of side 1. |
| `score2` | integer | Series wins of side 2. |
| `is_final` | logical | True for a final (decided) result. |
| `winner` | integer | Series winner: 1 side 1, 2 side 2. |
| `team1_id` | integer | Infobasket TeamID of team 1. |
| `team1_short_name_ru` | character | The team 1 of the series's short name in Russian (as the competition names it). |
| `team1_short_name_en` | character | The team 1 of the series's short name in English (as the competition names it). |
| `team1_name_ru` | character | The team 1 of the series's name in Russian (as the competition names it). |
| `team1_name_en` | character | The team 1 of the series's name in English (as the competition names it). |
| `team1_region_name_ru` | character | The team 1 of the series's region or city in Russian (as the competition names it). |
| `team1_region_name_en` | character | The team 1 of the series's region or city in English (as the competition names it). |
| `team2_id` | integer | Infobasket TeamID of team 2. |
| `team2_short_name_ru` | character | The team 2 of the series's short name in Russian (as the competition names it). |
| `team2_short_name_en` | character | The team 2 of the series's short name in English (as the competition names it). |
| `team2_name_ru` | character | The team 2 of the series's name in Russian (as the competition names it). |
| `team2_name_en` | character | The team 2 of the series's name in English (as the competition names it). |
| `team2_region_name_ru` | character | The team 2 of the series's region or city in Russian (as the competition names it). |
| `team2_region_name_en` | character | The team 2 of the series's region or city in English (as the competition names it). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_playoff_games` / `vtbInfobasketPlayoffGames`

| col_name | type | description |
|---|---|---|
| `comp_id` | integer | Stage CompID the request asked for (50720 = the 2025-26 regular season): a stage below the season, not an END year. |
| `tree` | integer | Bracket tree number (1 = the main bracket). |
| `round` | integer | Round as the number of series in it (4 = quarter-finals, 2 = semi-finals, 1 = final). |
| `sort` | integer | Series order within the round. |
| `game_id` | integer | Infobasket game id (GameID); equals the v2 API `matchId`. Joins to /Widget/GetOnline/\{gameId\} and /Widget/GamePage/\{gameId\}. |
| `game_status` | integer | Game status in the game-record code set: 21 on every completed game sampled (not the calendar's 0/1/2). |
| `score` | character | Final score 'side1:side2'. |
| `plus_minus` | integer | Point difference from side 1's view. |
| `game_date` | character | Game date as an ISO 8601 date (YYYY-MM-DD); the wire sends DD.MM.YYYY. |
| `team1_id` | integer | TeamID of side 1. |
| `team2_id` | integer | TeamID of side 2. |
| `team1_place` | integer | Seed of side 1. |
| `team2_place` | integer | Seed of side 2. |
| `home_team` | integer | Home side of that game (1 or 2). |
| `win_team` | integer | Winning side of that game (1 or 2). |
| `score1` | integer | Series wins of side 1. |
| `score2` | integer | Series wins of side 2. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_roster` / `vtbInfobasketRoster`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `player_number` | integer | Shirt number as an integer (-1 when none). |
| `display_number` | character | Shirt number as displayed ('0' and '00' differ). |
| `is_captain` | logical | 1 for the team captain, else 0. |
| `birth_date` | character | Birth date (ISO 8601 date) of a player: public bio, kept; coaches' and officials' birth data is never output. |
| `pos_id` | integer | Position code: players 1 point guard, 2 shooting guard, 3 small forward, 4 power forward, 5 center; coaches 1000 head coach, 1001 assistant; officials 101-103 referees, 104 commissioner, 111-123 table officials (exact roles unverified). |
| `position` | character | Playing position: a record (PlayerPage) or its English name (TeamRoster). |
| `nationality_code` | character | Nationality, ISO 3166 alpha-2. |
| `country_code` | character | Nationality, ISO 3166 alpha-2. |
| `country_code_ioc` | character | Nationality code: ISO 3166 alpha-2 in most rows ('RU', 'US'), IOC alpha-3 in some ('BLR'). |
| `country_name` | character | Nationality, English country name. |
| `rank` | integer | Unobserved: the roster sends an empty string for every player and coach (null here); the field belongs to the leader lists (best_players), so its meaning on the roster is unconfirmed. |
| `height` | integer | Height in centimeters. |
| `weight` | integer | Weight in kilograms. |
| `is_active` | logical | True while the person is on the current roster. |
| `active_status` | character | Roster status text ('Accepted'), empty otherwise. |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_first_name_en` | character | First name, English. |
| `person_full_name_ru` | character | Full name, 'Last First', Russian. |
| `person_full_name_en` | character | Full name, 'Last First', English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_roster_coaches` / `vtbInfobasketRosterCoaches`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `coach_number` | integer | Coach order on the team sheet (1 = head coach). |
| `display_number` | character | Shirt number as displayed ('0' and '00' differ). |
| `post_id` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `post` | character | Coaching post ('Head Coach', 'Assistant Coach'). |
| `country_code_ioc` | character | Nationality code: ISO 3166 alpha-2 in most rows ('RU', 'US'), IOC alpha-3 in some ('BLR'). |
| `country_name` | character | Nationality, English country name. |
| `rank` | integer | Unobserved: the roster sends an empty string for every player and coach (null here); the field belongs to the leader lists (best_players), so its meaning on the roster is unconfirmed. |
| `is_active` | logical | True while the person is on the current roster. |
| `active_status` | character | Roster status text ('Accepted'), empty otherwise. |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_first_name_en` | character | First name, English. |
| `person_full_name_ru` | character | Full name, 'Last First', Russian. |
| `person_full_name_en` | character | Full name, 'Last First', English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_seasons` / `vtbInfobasketSeasons`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `comp_id` | integer | Season-level CompID of that season (50714 = VTB 2025-26). Pass it as `comps` to /Comp/GetCalendar/. |
| `name_ru` | character | Season name in Russian ('Сезон 2025/2026' = 'Season 2025/2026'). |
| `name_en` | character | Season name in English. |
| `db` | character | Infobasket database the competition lives in ('org'). |
| `tag` | character | Competition tag of the request (vtb is the VTB United League; vtbyouth, wbc, wpremier and rfb also answer). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_standings` / `vtbInfobasketStandings`

| col_name | type | description |
|---|---|---|
| `comp_id` | integer | Stage CompID the request asked for (50720 = the 2025-26 regular season): a stage below the season, not an END year. |
| `comp_team_id` | integer | Infobasket competition-team id: one team's registration in one competition stage (a different key space from TeamID). |
| `team_id` | integer | Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `place` | integer | Current place in the standings. |
| `start_place` | integer | Place before the latest round (unverified). |
| `games` | integer | Games played in the stage (top-level copy of standing_game). |
| `won` | integer | Games won in the stage (top-level copy of standing_win). |
| `lost` | integer | Games lost in the stage (top-level copy of standing_lose). |
| `standing_game` | integer | Games played in the stage. |
| `standing_win` | integer | Games won in the stage. |
| `standing_draw` | character | Draws; null in basketball. |
| `standing_lose` | integer | Games lost in the stage. |
| `standing_forfeit` | integer | Games lost by forfeit in the stage. |
| `standing_points` | integer | League points (2 per win, 1 per loss). |
| `standing_goal_plus` | integer | Points scored in the stage. |
| `standing_goal_minus` | integer | Points conceded in the stage. |
| `standing_goal_difference` | integer | Point difference (scored minus conceded). |
| `standing_penalty` | integer | Points deducted. |
| `standing_is_play` | logical | True while the team is still playing in the stage. |
| `victory_percent` | numeric | Win percentage as a number (83 = 83%). |
| `avg_goal_plus` | numeric | Average points scored per game. |
| `avg_goal_minus` | numeric | Average points conceded per game. |
| `team_short_name_ru` | character | The the team's short name in Russian (as the competition names it). |
| `team_short_name_en` | character | The the team's short name in English (as the competition names it). |
| `team_name_ru` | character | The the team's name in Russian (as the competition names it). |
| `team_name_en` | character | The the team's name in English (as the competition names it). |
| `team_region_name_ru` | character | The the team's region or city in Russian (as the competition names it). |
| `team_region_name_en` | character | The the team's region or city in English (as the competition names it). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team` / `vtbInfobasketTeam`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. The scope check compares it with the request. |
| `team_type` | integer | Team type code: 1 on the club record. |
| `team_name_ru` | character | Club name, Russian. |
| `team_name_en` | character | Club name, English. |
| `team_short_name_ru` | character | Club short name, Russian. |
| `team_short_name_en` | character | Club short name, English. |
| `team_abc_name_ru` | character | Club abbreviation, Russian (the full name in the sample). |
| `team_abc_name_en` | character | Club abbreviation, English. |
| `team_gender` | integer | Team gender code: 0 on every sample (men). |
| `team_region` | integer | Infobasket region id of the club's city. |
| `team_country` | integer | Country id of the club (1 = Russia, unverified). |
| `team_logo` | integer | Logo flag; 0 in the samples. |
| `team_uniform1` | integer | First uniform color code. |
| `team_uniform2` | integer | Second uniform color code. |
| `team_status` | integer | Club record status (1 active). |
| `team_record_id` | integer | Id of the club-record name (CurrentTeamName.TeamID, 2259 for team 2650): a different key space from team_id. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_box_score` / `vtbInfobasketTeamBoxScore`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Infobasket GameID of the game (the v2 matches' match_id); global across seasons. |
| `is_home` | logical | True for team 1, the team listed first (team A, the home side in the calendar); the body has no explicit home flag (unverified). |
| `team_number` | integer | Side: 1 team A (home), 2 team B (away). |
| `team_id` | integer | Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. The scope check compares both sides with the request. |
| `score` | integer | Final points of the team. |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `team_def_rebound` | integer | Team defensive rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_off_rebound` | integer | Team offensive rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_rebound` | integer | Team rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_steal` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `team_turnover` | integer | Team turnovers (not credited to a player, e.g. shot-clock violations). The wire's null is 0 here (null counts are filled). |
| `foul` | integer | Personal fouls committed by the team. |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `plus_minus` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `team_short_name_ru` | character | The the team's short name in Russian (as the competition names it). |
| `team_short_name_en` | character | The the team's short name in English (as the competition names it). |
| `team_name_ru` | character | The the team's name in Russian (as the competition names it). |
| `team_name_en` | character | The the team's name in English (as the competition names it). |
| `team_region_name_ru` | character | The the team's region or city in Russian (as the competition names it). |
| `team_region_name_en` | character | The the team's region or city in English (as the competition names it). |
| `coach_person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `coach_name_en` | character | Head coach's name in English, as 'Last First'. |
| `coach_name_ru` | character | Head coach's name in Russian, as 'Last First'. |
| `coach_foul_c` | integer | Technical fouls on the head coach for their own conduct (scoresheet 'C'). |
| `coach_foul_b` | integer | Technical fouls on the head coach for bench conduct (scoresheet 'B'). |
| `coach_foul_d` | integer | Disqualifying fouls on the coach (scoresheet 'D'). |
| `coach_foul` | integer | Fouls charged to the coach (C + B + D). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_coach_stats` / `vtbInfobasketTeamCoachStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `player_number` | integer | Coach order (1 head coach). |
| `display_number` | character | Coach order (1 head coach). |
| `is_active` | logical | True while the person is on the current roster. |
| `active_status` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `foul_c` | integer | Technical fouls on the head coach for their own conduct (scoresheet 'C'). |
| `foul_b` | integer | Technical fouls on the head coach for bench conduct (scoresheet 'B'). |
| `foul_d` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `game_count` | integer | Games in the totals (the whole competition, all stages, for the season-level CompID). |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_first_name_en` | character | First name, English. |
| `person_full_name_ru` | character | Full name, 'Last First', Russian. |
| `person_full_name_en` | character | Full name, 'Last First', English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_comps` / `vtbInfobasketTeamComps`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `comp_id` | integer | Competition id (the season or a stage of it). |
| `comp_type` | integer | Stage type code: 0 season, regular season or group; 10 playoff container; 5 and 7 playoff series; -5 seen in season lists. Meanings inferred from the stage names, unverified. |
| `comp_sort` | integer | Sort order among sibling stages. |
| `level` | integer | Depth of the competition in the tree (1 = season level). |
| `comp_name_ru` | character | Competition name, Russian ('Единая лига ВТБ' = 'VTB United League'). |
| `comp_name_en` | character | Stage name (e.g. 'Regular Season'), English. |
| `parent_comp_id` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_games` / `vtbInfobasketTeamGames`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `comp_id` | integer | Season-level Infobasket CompID of the season (50714 = 2025-26): the id every season-keyed route takes. |
| `game_id` | integer | Infobasket game id (GameID); equals the v2 API `matchId`. Joins to /Widget/GetOnline/\{gameId\} and /Widget/GamePage/\{gameId\}. |
| `game_number` | character | Game number within the competition, e.g. 'RS-002' (RS = regular season); playoff games use the series code. |
| `game_date` | character | Game date as an ISO 8601 date (YYYY-MM-DD); the wire sends DD.MM.YYYY. |
| `has_time` | logical | True when a tip-off time is set. |
| `game_time` | character | Tip-off local time, 'HH:MM'. |
| `game_time_msk` | character | Tip-off time in Moscow time ('HH:MM' on calendar rows, 'HH.MM' in GetOnline). |
| `game_date_time` | character | Tip-off instant as an ISO 8601 string in Moscow time with its +03:00 offset (the wire sends a .NET /Date(ms)/ value). |
| `game_date_time_moscow` | character | Tip-off instant as an ISO 8601 string in Moscow time with its +03:00 offset (the wire's second .NET date; equal to game_date_time in every sample). |
| `game_status` | integer | Game status: 0 planned, 1 completed, 2 live (the site's widget code). Samples are completed games. |
| `team_a_id` | integer | Team A (home) TeamID. Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `team_b_id` | integer | Team B (away) TeamID. Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `short_team_name_aru` | character | Team short name of team A (home), Russian. |
| `short_team_name_bru` | character | Team short name of team B (away), Russian. |
| `team_name_aru` | character | Team name with city in brackets of team A (home), Russian. |
| `team_name_bru` | character | Team name with city in brackets of team B (away), Russian. |
| `comp_team_name_aru` | character | Team name as registered in the competition of team A (home), Russian. |
| `comp_team_name_bru` | character | Team name as registered in the competition of team B (away), Russian. |
| `region_team_name_aru` | character | Team's city or region of team A (home), Russian. |
| `region_team_name_bru` | character | Team's city or region of team B (away), Russian. |
| `short_team_name_aen` | character | Team short name of team A (home), English. |
| `short_team_name_ben` | character | Team short name of team B (away), English. |
| `team_name_aen` | character | Team name with city in brackets of team A (home), English. |
| `team_name_ben` | character | Team name with city in brackets of team B (away), English. |
| `comp_team_name_aen` | character | Team name as registered in the competition of team A (home), English. |
| `comp_team_name_ben` | character | Team name as registered in the competition of team B (away), English. |
| `region_team_name_aen` | character | Team's city or region of team A (home), English. |
| `region_team_name_ben` | character | Team's city or region of team B (away), English. |
| `score_a` | integer | Final score of team A (home). |
| `score_b` | integer | Final score of team B (away). |
| `tv_ru` | character | TV channels, in Russian. |
| `tv_en` | character | TV channels, in English. |
| `region_ru` | character | City or region of the game's venue in Russian. |
| `region_en` | character | City or region of the game's venue in English. |
| `arena_en` | character | Arena name, English. |
| `arena_ru` | character | Arena, Russian ('СК' = sports complex). |
| `arena_id` | integer | Infobasket arena id; equals the v2 API `venueId` (11687 = SK Basket-Hall, Krasnodar). |
| `game_attendance` | integer | Spectators at the game (null when not recorded). |
| `comp_name_ru` | character | Stage name, Russian ('Регулярный чемпионат' = 'Regular Season', 'Группа А' = 'Group A'). |
| `comp_name_en` | character | Stage name (e.g. 'Regular Season'), English. |
| `league_name_ru` | character | League name, Russian ('Единая лига ВТБ' / 'Чемпионат Единой лиги ВТБ' = 'VTB United League' / 'VTB United League Championship'). |
| `league_name_en` | character | League name, English. |
| `league_short_name_ru` | character | League short name, Russian ('ВТБ' = 'VTB'). |
| `league_short_name_en` | character | League short name, English. |
| `gender` | integer | Competition gender: 0 on every VTB sample (men). Other values unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_player_stats` / `vtbInfobasketTeamPlayerStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `player_number` | integer | Shirt number as an integer (0 when the player has none or wears 00). |
| `display_number` | character | Shirt number as displayed ('0', '7'); a coach's is the coach order (1 = head coach). |
| `is_active` | logical | True while the person is on the current roster. |
| `active_status` | character | Roster status text ('Accepted'), empty otherwise. |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot23` | integer | Field goals (2 + 3 points) attempted. The wire's null is 0 here (null counts are filled). |
| `goal23` | integer | Field goals (2 + 3 points) made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot23_percent` | numeric | Field-goal percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |
| `kpi` | integer | Efficiency index (KPI, the platform's 'КПИ'); formula unverified. |
| `avg_points` | numeric | Per-game average of: points; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_assist` | numeric | Per-game average of: assists; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_blocks` | numeric | Per-game average of: blocked shots; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_def_rebound` | numeric | Per-game average of: defensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_off_rebound` | numeric | Per-game average of: offensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_rebound` | numeric | Per-game average of: total rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_steal` | numeric | Per-game average of: steals; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_turnover` | numeric | Per-game average of: turnovers; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_foul` | numeric | Per-game average of: personal fouls committed; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_opponent_foul` | numeric | Per-game average of: fouls drawn; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_plus_minus` | numeric | Per-game average of: plus-minus: point differential while on the court; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_kpi` | numeric | Per-game average of: efficiency index (kpi, the platform's 'кпи'); formula unverified; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `avg_played_time` | character | Average playing time per game as 'minutes:seconds'. |
| `in_game_count` | integer | Games actually played (on the court). |
| `game_count` | integer | Games in the totals (the whole competition, all stages, for the season-level CompID). |
| `start_count` | integer | Games the person started. |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_first_name_en` | character | First name, English. |
| `person_full_name_ru` | character | Full name, 'Last First', Russian. |
| `person_full_name_en` | character | Full name, 'Last First', English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |
| `birth_date` | character | Birth date (ISO 8601 date) of a player: public bio, kept; coaches' and officials' birth data is never output. |
| `height` | integer | Height in centimeters. |
| `weight` | integer | Weight in kilograms. |
| `player_position` | integer | Player position code from the host (1 point guard, 2 shooting guard, 3 small forward ... 5 center; see position_id for the named position). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_preview` / `vtbInfobasketTeamPreview`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Infobasket GameID of the game (the v2 matches' match_id); global across seasons. |
| `team_id` | integer | Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `game_count` | integer | Games in the totals (the whole competition, all stages, for the season-level CompID). |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot23` | integer | Field goals (2 + 3 points) attempted. The wire's null is 0 here (null counts are filled). |
| `goal23` | integer | Field goals (2 + 3 points) made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot23_percent` | numeric | Field-goal percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `team_def_rebound` | integer | Team defensive rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_off_rebound` | integer | Team offensive rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_rebound` | integer | Team rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_steal` | integer | Team steals (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_turnover` | integer | Team turnovers (not credited to a player, e.g. shot-clock violations). The wire's null is 0 here (null counts are filled). |
| `kpi` | integer | Efficiency index (KPI, the platform's 'КПИ'); formula unverified. |
| `avg_points` | numeric | Per-game average of: points; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_assist` | numeric | Per-game average of: assists; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_blocks` | numeric | Per-game average of: blocked shots; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_def_rebound` | numeric | Per-game average of: defensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_off_rebound` | numeric | Per-game average of: offensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_rebound` | numeric | Per-game average of: total rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_steal` | numeric | Per-game average of: steals; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_turnover` | numeric | Per-game average of: turnovers; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_foul` | numeric | Per-game average of: personal fouls committed; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_opponent_foul` | numeric | Per-game average of: fouls drawn; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_plus_minus` | numeric | Per-game average of: plus-minus: point differential while on the court; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_def_rebound` | numeric | Per-game average of: team defensive rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_off_rebound` | numeric | Per-game average of: team offensive rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_rebound` | numeric | Per-game average of: team rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_steal` | numeric | Per-game average of: team steals (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_turnover` | numeric | Per-game average of: team turnovers (not credited to a player, e.g. shot-clock violations); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `avg_played_time` | character | Average playing time per game as 'minutes:seconds'. |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |
| `team_short_name_ru` | character | The the team's short name in Russian (as the competition names it). |
| `team_short_name_en` | character | The the team's short name in English (as the competition names it). |
| `team_name_ru` | character | The the team's name in Russian (as the competition names it). |
| `team_name_en` | character | The the team's name in English (as the competition names it). |
| `team_region_name_ru` | character | The the team's region or city in Russian (as the competition names it). |
| `team_region_name_en` | character | The the team's region or city in English (as the competition names it). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_season_stats` / `vtbInfobasketTeamSeasonStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `team_id` | integer | Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. The scope check compares it with the request. |
| `game_count` | integer | Games in the totals (the whole competition, all stages, for the season-level CompID). |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot23` | integer | Field goals (2 + 3 points) attempted. The wire's null is 0 here (null counts are filled). |
| `goal23` | integer | Field goals (2 + 3 points) made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot23_percent` | numeric | Field-goal percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `team_def_rebound` | integer | Team defensive rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_off_rebound` | integer | Team offensive rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_rebound` | integer | Team rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_steal` | integer | Team steals (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_turnover` | integer | Team turnovers (not credited to a player, e.g. shot-clock violations). The wire's null is 0 here (null counts are filled). |
| `kpi` | integer | Efficiency index (KPI, the platform's 'КПИ'); formula unverified. |
| `avg_points` | numeric | Per-game average of: points; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_assist` | numeric | Per-game average of: assists; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_blocks` | numeric | Per-game average of: blocked shots; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_def_rebound` | numeric | Per-game average of: defensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_off_rebound` | numeric | Per-game average of: offensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_rebound` | numeric | Per-game average of: total rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_steal` | numeric | Per-game average of: steals; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_turnover` | numeric | Per-game average of: turnovers; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_foul` | numeric | Per-game average of: personal fouls committed; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_opponent_foul` | numeric | Per-game average of: fouls drawn; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_plus_minus` | numeric | Per-game average of: plus-minus: point differential while on the court; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_def_rebound` | numeric | Per-game average of: team defensive rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_off_rebound` | numeric | Per-game average of: team offensive rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_rebound` | numeric | Per-game average of: team rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_steal` | numeric | Per-game average of: team steals (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_turnover` | numeric | Per-game average of: team turnovers (not credited to a player, e.g. shot-clock violations); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `avg_played_time` | character | Average playing time per game as 'minutes:seconds'. |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |
| `team_short_name_ru` | character | The the team's short name in Russian (as the competition names it). |
| `team_short_name_en` | character | The the team's short name in English (as the competition names it). |
| `team_name_ru` | character | The the team's name in Russian (as the competition names it). |
| `team_name_en` | character | The the team's name in English (as the competition names it). |
| `team_region_name_ru` | character | The the team's region or city in Russian (as the competition names it). |
| `team_region_name_en` | character | The the team's region or city in English (as the competition names it). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_seasons` / `vtbInfobasketTeamSeasons`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `season` | integer | Season END year of the club's season entry (2027 = 2026/2027). |
| `comp_id` | integer | Competition id of the season in the club's rfb tag (56293 for 2027), not the VTB tag's season CompID. |
| `season_name` | character | Season name in Russian ('Сезон 2026/2027' = 'Season 2026/2027'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_stats` / `vtbInfobasketTeamStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `team_id` | integer | Infobasket team id (TeamID): one club's entry in a competition family (Lokomotiv Kuban = 2650). Joins to /Widget/Team*/\{teamId\} and equals the v2 API `teamId`. |
| `game_count` | integer | Games in the totals (the whole competition, all stages, for the season-level CompID). |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot23` | integer | Field goals (2 + 3 points) attempted. The wire's null is 0 here (null counts are filled). |
| `goal23` | integer | Field goals (2 + 3 points) made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot23_percent` | numeric | Field-goal percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `team_def_rebound` | integer | Team defensive rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_off_rebound` | integer | Team offensive rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_rebound` | integer | Team rebounds (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_steal` | integer | Team steals (not credited to a player). The wire's null is 0 here (null counts are filled). |
| `team_turnover` | integer | Team turnovers (not credited to a player, e.g. shot-clock violations). The wire's null is 0 here (null counts are filled). |
| `kpi` | integer | Efficiency index (KPI, the platform's 'КПИ'); formula unverified. |
| `avg_points` | numeric | Per-game average of: points; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_assist` | numeric | Per-game average of: assists; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_blocks` | numeric | Per-game average of: blocked shots; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_def_rebound` | numeric | Per-game average of: defensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_off_rebound` | numeric | Per-game average of: offensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_rebound` | numeric | Per-game average of: total rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_steal` | numeric | Per-game average of: steals; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_turnover` | numeric | Per-game average of: turnovers; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_foul` | numeric | Per-game average of: personal fouls committed; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_opponent_foul` | numeric | Per-game average of: fouls drawn; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_plus_minus` | numeric | Per-game average of: plus-minus: point differential while on the court; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_def_rebound` | numeric | Per-game average of: team defensive rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_off_rebound` | numeric | Per-game average of: team offensive rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_rebound` | numeric | Per-game average of: team rebounds (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_steal` | numeric | Per-game average of: team steals (not credited to a player); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_team_turnover` | numeric | Per-game average of: team turnovers (not credited to a player, e.g. shot-clock violations); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `avg_played_time` | character | Average playing time per game as 'minutes:seconds'. |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |
| `team_short_name_ru` | character | The the team's short name in Russian (as the competition names it). |
| `team_short_name_en` | character | The the team's short name in English (as the competition names it). |
| `team_name_ru` | character | The the team's name in Russian (as the competition names it). |
| `team_name_en` | character | The the team's name in English (as the competition names it). |
| `team_region_name_ru` | character | The the team's region or city in Russian (as the competition names it). |
| `team_region_name_en` | character | The the team's region or city in English (as the competition names it). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_stats_coaches` / `vtbInfobasketTeamStatsCoaches`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `player_number` | integer | Coach order (1 head coach). |
| `display_number` | character | Coach order (1 head coach). |
| `is_active` | logical | True while the person is on the current roster. |
| `active_status` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `foul_c` | integer | Technical fouls on the head coach for their own conduct (scoresheet 'C'). |
| `foul_b` | integer | Technical fouls on the head coach for bench conduct (scoresheet 'B'). |
| `foul_d` | integer | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `game_count` | integer | Games in the totals (the whole competition, all stages, for the season-level CompID). |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_first_name_en` | character | First name, English. |
| `person_full_name_ru` | character | Full name, 'Last First', Russian. |
| `person_full_name_en` | character | Full name, 'Last First', English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_infobasket_team_stats_players` / `vtbInfobasketTeamStatsPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the season the request asked for, stamped by the runtime. |
| `team_id` | integer | Infobasket TeamID (2650 = Lokomotiv Kuban); the v2 teamId. Not a club-record id and not a registration id. |
| `person_id` | integer | Infobasket person id (PersonID): one person (player, coach or official) across clubs and seasons. Joins to /Widget/PlayerPage/\{personId\} (players) and /Widget/CoachPage/\{personId\} (coaches). |
| `player_number` | integer | Shirt number as an integer (0 when the player has none or wears 00). |
| `display_number` | character | Shirt number as displayed ('0', '7'); a coach's is the coach order (1 = head coach). |
| `is_active` | logical | True while the person is on the current roster. |
| `active_status` | character | Roster status text ('Accepted'), empty otherwise. |
| `points` | integer | Points. The wire's null is 0 here (null counts are filled). |
| `shot1` | integer | Free throws attempted. The wire's null is 0 here (null counts are filled). |
| `goal1` | integer | Free throws made. The wire's null is 0 here (null counts are filled). |
| `shot2` | integer | 2-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal2` | integer | 2-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot3` | integer | 3-point field goals attempted. The wire's null is 0 here (null counts are filled). |
| `goal3` | integer | 3-point field goals made. The wire's null is 0 here (null counts are filled). |
| `shot23` | integer | Field goals (2 + 3 points) attempted. The wire's null is 0 here (null counts are filled). |
| `goal23` | integer | Field goals (2 + 3 points) made. The wire's null is 0 here (null counts are filled). |
| `shot1_percent` | numeric | Free-throw percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot2_percent` | numeric | 2-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot3_percent` | numeric | 3-point percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `shot23_percent` | numeric | Field-goal percentage (0-100); parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `assist` | integer | Assists. The wire's null is 0 here (null counts are filled). |
| `blocks` | integer | Blocked shots. The wire's null is 0 here (null counts are filled). |
| `def_rebound` | integer | Defensive rebounds. The wire's null is 0 here (null counts are filled). |
| `off_rebound` | integer | Offensive rebounds. The wire's null is 0 here (null counts are filled). |
| `rebound` | integer | Total rebounds. The wire's null is 0 here (null counts are filled). |
| `steal` | integer | Steals. The wire's null is 0 here (null counts are filled). |
| `turnover` | integer | Turnovers. The wire's null is 0 here (null counts are filled). |
| `foul` | integer | Personal fouls committed. The wire's null is 0 here (null counts are filled). |
| `opponent_foul` | integer | Fouls drawn. The wire's null is 0 here (null counts are filled). |
| `plus_minus` | integer | Plus-minus: point differential while on the court. Null where the host sends none. |
| `kpi` | integer | Efficiency index (KPI, the platform's 'КПИ'); formula unverified. |
| `avg_points` | numeric | Per-game average of: points; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_assist` | numeric | Per-game average of: assists; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_blocks` | numeric | Per-game average of: blocked shots; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_def_rebound` | numeric | Per-game average of: defensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_off_rebound` | numeric | Per-game average of: offensive rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_rebound` | numeric | Per-game average of: total rebounds; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_steal` | numeric | Per-game average of: steals; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_turnover` | numeric | Per-game average of: turnovers; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_foul` | numeric | Per-game average of: personal fouls committed; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_opponent_foul` | numeric | Per-game average of: fouls drawn; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_plus_minus` | numeric | Per-game average of: plus-minus: point differential while on the court; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `avg_kpi` | numeric | Per-game average of: efficiency index (kpi, the platform's 'кпи'); formula unverified; parsed to a number (the wire sends a comma-decimal string, null when there were no attempts). |
| `seconds` | integer | Playing time in seconds. |
| `played_time` | character | Playing time as 'minutes:seconds' (team rows sum the five players: '200:00' = 40 minutes x 5). |
| `avg_played_time` | character | Average playing time per game as 'minutes:seconds'. |
| `in_game_count` | integer | Games actually played (on the court). |
| `game_count` | integer | Games in the totals (the whole competition, all stages, for the season-level CompID). |
| `start_count` | integer | Games the person started. |
| `person_last_name_ru` | character | Last name, Russian. |
| `person_last_name_en` | character | Last name, English. |
| `person_first_name_ru` | character | First name, Russian. |
| `person_first_name_en` | character | First name, English. |
| `person_full_name_ru` | character | Full name, 'Last First', Russian. |
| `person_full_name_en` | character | Full name, 'Last First', English. |
| `person_gender` | integer | Person gender: 1 on every sampled (male) person. |
| `birth_date` | character | Birth date (ISO 8601 date) of a player: public bio, kept; coaches' and officials' birth data is never output. |
| `height` | integer | Height in centimeters. |
| `weight` | integer | Weight in kilograms. |
| `player_position` | integer | Player position code from the host (1 point guard, 2 shooting guard, 3 small forward ... 5 center; see position_id for the named position). |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — VTB United League

Flat (non-ESPN) wrappers for [VTB United League](https://www.vtb-league.com). Host: `https://api.vtb-league.com`. Each method is exposed under BOTH its snake_case name `vtb_league_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.vtb`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `vtb_league_leagues` / `vtbLeagueLeagues` | `https://api.vtb-league.com/v2/leagues` | — | — | `parse_vtb_league_leagues` | — |
| `vtb_league_matches` / `vtbLeagueMatches` | `https://api.vtb-league.com/v2/leagues/{league_slug}/seasons/{season}/matches` | `league_slug`\*, `season`\* | — | `parse_vtb_league_matches` | — |
| `vtb_league_seasons` / `vtbLeagueSeasons` | `https://api.vtb-league.com/v2/leagues/{league_slug}/seasons` | `league_slug`\* | — | `parse_vtb_league_seasons` | — |

### Returns — `vtb_league_leagues` / `vtbLeagueLeagues`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | v2 league id (1 vtb, 2 vtbyouth, 3 wbc). Not an Infobasket id. |
| `league` | character | League slug used in the paths: 'vtb' (VTB United League), 'vtbyouth' (youth league), 'wbc' (WINLINE Basket Cup). |
| `league_name_en` | character | The league name in English. |
| `league_name_ru` | character | The league name in Russian. |
| `league_abbrev_en` | character | The league abbreviation in English. |
| `league_abbrev_ru` | character | The league abbreviation in Russian. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_league_matches` / `vtbLeagueMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id; equals the Infobasket GameID (/Widget/GetOnline/\{gameId\}). |
| `league` | character | League slug, echoed. |
| `season` | integer | Season END year, echoed. |
| `competition` | character | Competition slug: 'vtb' (league games), 'vtb-supercup', 'vtb-allstars', 'wbc'. |
| `phase_id` | integer | v2 phase id of the stage (not an Infobasket CompID). |
| `phase_name_en` | character | The stage name in English. |
| `phase_name_ru` | character | The stage name in Russian. |
| `match_number` | character | Game number ('1/2-2' = semi-final 2; regular-season numbers otherwise). |
| `match_type` | character | Game type: REGULAR, FINALS (any playoff or cup knockout game), ALLSTARS. |
| `match_status` | character | Status: SCHEDULED, IN_PROGRESS, COMPLETE, POSTPONED, CANCELLED, UNKNOWN (the site filters on the first four). |
| `match_time` | character | Tip-off in venue local time, ISO 8601 with offset. |
| `match_time_msk` | character | Tip-off in Moscow time (UTC+3), ISO 8601. |
| `match_time_utc` | character | Tip-off in UTC, ISO 8601. |
| `is_time_set` | logical | True when the tip-off time is fixed. |
| `time_actual` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `time_end_actual` | character | Unobserved: null in every sample, so its type and meaning are unconfirmed. |
| `duration` | integer | Game duration; 0 in every sample (unverified). |
| `periods` | integer | Periods played (4 in regulation). |
| `extra_periods_used` | logical | True when the game went to overtime. |
| `attendance` | integer | Spectators (null when not recorded). |
| `hosting_team_id` | integer | Home team id (Infobasket TeamID). |
| `venue_id` | integer | Venue id; equals the Infobasket arena id (ArenaId). |
| `venue_name_en` | character | The venue name in English. |
| `venue_name_ru` | character | The venue name in Russian. |
| `venue_region_name_en` | character | The venue city in English. |
| `venue_region_name_ru` | character | The venue city in Russian. |
| `home_team_id` | integer | Infobasket TeamID of the home team. |
| `home_score` | integer | Final points of the home team (an integer; 0 for a canceled match). |
| `home_team_name_en` | character | The home team's name in English. |
| `home_team_name_ru` | character | The home team's name in Russian. |
| `home_team_code_en` | character | The home team's short code in English. |
| `home_team_code_ru` | character | The home team's short code in Russian. |
| `home_region_name_en` | character | Region or city of the home team in English. |
| `home_region_name_ru` | character | Region or city of the home team in Russian. |
| `away_team_id` | integer | Infobasket TeamID of the away team. |
| `away_score` | integer | Final points of the away team (an integer; 0 for a canceled match). |
| `away_team_name_en` | character | The away team's name in English. |
| `away_team_name_ru` | character | The away team's name in Russian. |
| `away_team_code_en` | character | The away team's short code in English. |
| `away_team_code_ru` | character | The away team's short code in Russian. |
| `away_region_name_en` | character | Region or city of the away team in English. |
| `away_region_name_ru` | character | Region or city of the away team in Russian. |
| `subtitle_en` | character | The site subtitle of the match in English. |
| `subtitle_ru` | character | The site subtitle of the match in Russian. |
| `necessary_label_en` | character | The site label of the match in English. |
| `necessary_label_ru` | character | The site label of the match in Russian. |
| `points_by_quarters` | character | Points per period as [home, away] pairs; null before the game. The home team (isHomeCompetitor true) is listed first in `competitors` on every probed row (vtb seasons 2025 and 2026, wbc 2026: 620 of 620), and the first value of each pair summed to that team's score on every finished one. |
| `home_q1` | integer | Points of the home team in period 1. |
| `away_q1` | integer | Points of the away team in period 1. |
| `home_q2` | integer | Points of the home team in period 2. |
| `away_q2` | integer | Points of the away team in period 2. |
| `home_q3` | integer | Points of the home team in period 3. |
| `away_q3` | integer | Points of the away team in period 3. |
| `home_q4` | integer | Points of the home team in period 4. |
| `away_q4` | integer | Points of the away team in period 4. |
| `home_ot` | integer | Points of the home team in all overtimes together (null without overtime). |
| `away_ot` | integer | Points of the away team in all overtimes together (null without overtime). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `vtb_league_seasons` / `vtbLeagueSeasons`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26); the sdv season key and the `\{season\}` path param. |
| `league` | character | League slug, echoed. |
| `is_current` | logical | True for the current season. |
| `season_name` | character | Season name ('Season 2025/2026'). |
| `season_abbrev` | character | Season abbreviation ('25/26'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/vtb_infobasket.yaml (vendored from sdv-py) + tools/codegen/endpoints/vtb_league.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
