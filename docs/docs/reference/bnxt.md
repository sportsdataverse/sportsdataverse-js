---
title: bnxt
sidebar_label: bnxt
sidebar_position: 113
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


# `bnxt` — native provider reference

- **namespace:** `sdv.bnxt` *(standalone — not an ESPN league)*
- **families:** BNXT League (Sportpress)
- **wrappers:** 28 native

`bnxt` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.bnxt`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.bnxt.sportpressSchedule({ season: 2026, parsed: true });
```

## Native API — BNXT League (Sportpress)

Flat (non-ESPN) wrappers for [BNXT League (Sportpress)](https://bnxt.sportpress.info). Host: `https://bnxt.sportpress.info/api/v1`. Each method is exposed under BOTH its snake_case name `sportpress_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.bnxt`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `sportpress_club_seasons` / `sportpressClubSeasons` | `https://bnxt.sportpress.info/api/v1/competition-team/club/seasons` | — | — | `parse_sportpress_club_seasons` | — |
| `sportpress_competition_staff` / `sportpressCompetitionStaff` | `https://bnxt.sportpress.info/api/v1/competition-team/all` | — | `competition_id` | `parse_sportpress_competition_staff` | — |
| `sportpress_competition_teams` / `sportpressCompetitionTeams` | `https://bnxt.sportpress.info/api/v1/competition-team/all` | — | `competition_id` | `parse_sportpress_competition_teams` | — |
| `sportpress_game_box` / `sportpressGameBox` | `https://bnxt.sportpress.info/api/v1/boxscore/game/{competition_id}/{game_id}` | `competition_id`\*, `game_id`\* | — | `parse_sportpress_game_box` | — |
| `sportpress_game_film` / `sportpressGameFilm` | `https://bnxt.sportpress.info/api/v1/film/game/{competition_id}/{game_id}` | `competition_id`\*, `game_id`\* | — | `parse_sportpress_game_film` | — |
| `sportpress_game_find` / `sportpressGameFind` | `https://bnxt.sportpress.info/api/v1/schedule/find/{game_id}` | `game_id`\* | — | `parse_sportpress_game_find` | — |
| `sportpress_game_leaders` / `sportpressGameLeaders` | `https://bnxt.sportpress.info/api/v1/schedule/overview/{game_id}` | `game_id`\* | — | `parse_sportpress_game_leaders` | — |
| `sportpress_game_overview` / `sportpressGameOverview` | `https://bnxt.sportpress.info/api/v1/schedule/overview/{game_id}` | `game_id`\* | — | `parse_sportpress_game_overview` | — |
| `sportpress_game_periods` / `sportpressGamePeriods` | `https://bnxt.sportpress.info/api/v1/schedule/find/{game_id}` | `game_id`\* | — | `parse_sportpress_game_periods` | — |
| `sportpress_game_slider` / `sportpressGameSlider` | `https://bnxt.sportpress.info/api/v1/schedule/game-slider/{competition_id}` | `competition_id`\* | — | `parse_sportpress_game_slider` | — |
| `sportpress_game_team_box` / `sportpressGameTeamBox` | `https://bnxt.sportpress.info/api/v1/boxscore/game/{competition_id}/{game_id}` | `competition_id`\*, `game_id`\* | — | `parse_sportpress_game_team_box` | — |
| `sportpress_game_top_performers` / `sportpressGameTopPerformers` | `https://bnxt.sportpress.info/api/v1/schedule/overview/{game_id}` | `game_id`\* | — | `parse_sportpress_game_top_performers` | — |
| `sportpress_nationality_codes` / `sportpressNationalityCodes` | `https://bnxt.sportpress.info/api/v1/roster/season-nationality-codes/{season}` | `season`\* | — | `parse_sportpress_nationality_codes` | — |
| `sportpress_phases` / `sportpressPhases` | `https://bnxt.sportpress.info/api/v1/phase/season/{season}` | `season`\* | — | `parse_sportpress_phases` | — |
| `sportpress_player_career` / `sportpressPlayerCareer` | `https://bnxt.sportpress.info/api/v1/player/career-averages/{roster_id}` | `roster_id`\* | — | `parse_sportpress_player_career` | — |
| `sportpress_player_games` / `sportpressPlayerGames` | `https://bnxt.sportpress.info/api/v1/boxscore/player/season-games/{roster_id}` | `roster_id`\* | — | `parse_sportpress_player_games` | — |
| `sportpress_player_rankings` / `sportpressPlayerRankings` | `https://bnxt.sportpress.info/api/v1/player/average-rankings/{competition_id}` | `competition_id`\* | `phase_id`, `limit`, `type` | `parse_sportpress_player_rankings` | — |
| `sportpress_referees` / `sportpressReferees` | `https://bnxt.sportpress.info/api/v1/staff/list` | — | — | `parse_sportpress_referees` | — |
| `sportpress_roster_find` / `sportpressRosterFind` | `https://bnxt.sportpress.info/api/v1/roster/find/{roster_id}` | `roster_id`\* | — | `parse_sportpress_roster_find` | — |
| `sportpress_schedule` / `sportpressSchedule` | `https://bnxt.sportpress.info/api/v1/schedule/club/{season}` | `season`\* | `month`, `phase_id` | `parse_sportpress_schedule` | — |
| `sportpress_season_roster` / `sportpressSeasonRoster` | `https://bnxt.sportpress.info/api/v1/roster/season-players/{season}` | `season`\* | — | `parse_sportpress_season_roster` | — |
| `sportpress_standings` / `sportpressStandings` | `https://bnxt.sportpress.info/api/v1/standings/competition/{competition_id}/phase/{phase_id}` | `competition_id`\*, `phase_id`\* | — | `parse_sportpress_standings` | — |
| `sportpress_team_find` / `sportpressTeamFind` | `https://bnxt.sportpress.info/api/v1/competition-team/find/{competition_team_id}` | `competition_team_id`\* | — | `parse_sportpress_team_find` | — |
| `sportpress_team_games` / `sportpressTeamGames` | `https://bnxt.sportpress.info/api/v1/competition-team/statistics-by-game/total/{competition_team_id}` | `competition_team_id`\* | — | `parse_sportpress_team_games` | — |
| `sportpress_team_player_averages` / `sportpressTeamPlayerAverages` | `https://bnxt.sportpress.info/api/v1/competition-team/player-averages/{competition_team_id}` | `competition_team_id`\* | — | `parse_sportpress_team_player_averages` | — |
| `sportpress_team_rankings` / `sportpressTeamRankings` | `https://bnxt.sportpress.info/api/v1/competition-team/average-rankings/{competition_id}` | `competition_id`\* | `phase_id`, `limit` | `parse_sportpress_team_rankings` | — |
| `sportpress_team_roster` / `sportpressTeamRoster` | `https://bnxt.sportpress.info/api/v1/roster/team-players/{competition_team_id}` | `competition_team_id`\* | — | `parse_sportpress_team_roster` | — |
| `sportpress_ui_strings` / `sportpressUiStrings` | `https://bnxt.sportpress.info/api/v1/server-config` | — | — | `parse_sportpress_ui_strings` | — |

### Returns — `sportpress_club_seasons` / `sportpressClubSeasons`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year in which the clubs (countries) have teams; includes 2021 = 2020-21. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_competition_staff` / `sportpressCompetitionStaff`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id of the team the staff member works for. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `staff_id` | integer | Staff member id (key space: sportpress staff). |
| `name` | character | Staff member name 'First Last' (free text). |
| `title_id` | integer | Staff title id: 1 = Head coach; Assistant coach has its own id. |
| `title_name` | character | Staff title in English: Head coach or Assistant coach. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_competition_teams` / `sportpressCompetitionTeams`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id the team plays in (key space: sportpress competitions); the competition_id the route was asked for. |
| `season` | integer | Season END year of the team's competition. |
| `uu_team_id` | integer | Stable club key across seasons (key space: sportpress clubs-as-teams); competition_team_id changes every season, this does not. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `club_id` | integer | Country of the team (key space: sportpress clubs): 1 = Belgium, 2 = Netherlands. The provider calls the country a club. |
| `club_name` | character | Country name in English, Belgium or Netherlands. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_box` / `sportpressGameBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id the box score was asked for (the body does not echo it). |
| `competition_id` | integer | Competition id the box score was asked for; checked against the game. |
| `team_side` | character | Side of the game the row belongs to: home or away (the provider's is_home, or side 1 / 2). |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `roster_id` | integer | Roster id of the line; null when the line has no player (15 of 14,142 sampled lines). |
| `player_id` | integer | Player id (key space: sportpress persons): stable across seasons and teams, distinct from roster_id. Not a Genius or FIBA person id. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |
| `position_id` | integer | Playing position id (key space: sportpress positions); null on 21 of 14,142 sampled lines. |
| `position` | character | Playing position: point_guard, shooting_guard, small_forward, power_forward or center. |
| `starter` | logical | True when the player was in the starting five. |
| `jersey` | character | Shirt number as text; the box score sends it as an integer, so a zero-padded '00' is already lost there. |
| `minute` | integer | Minutes played; for a team total, the sum over its players (200 + 25 per overtime). |
| `foul` | integer | Personal fouls committed. |
| `defensive_foul` | integer | Fouls DRAWN (suffered), despite the name: equals the opponent's foul count up to scorer corrections. |
| `dunk_made` | integer | Dunks made (a subset of the two-point field goals). |
| `dunk_all` | integer | Dunks attempted. |
| `dunk_percent` | numeric | Dunk percentage 0-100; 0 when none were attempted. |
| `two_point_made` | integer | Two-point field goals made. |
| `two_point_all` | integer | Two-point field goals attempted. |
| `two_point_percent` | numeric | Two-point percentage 0-100. |
| `three_point_made` | integer | Three-point field goals made. |
| `three_point_all` | integer | Three-point field goals attempted. |
| `three_point_percent` | numeric | Three-point percentage 0-100. |
| `throw_made` | integer | All field goals made, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_all` | integer | All field goals attempted, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_percent` | numeric | Field-goal percentage 0-100. |
| `free_throw_made` | integer | Free throws made. |
| `free_throw_all` | integer | Free throws attempted. |
| `free_throw_percent` | numeric | Free-throw percentage 0-100. |
| `offensive_rebound` | integer | Offensive rebounds. |
| `defensive_rebound` | integer | Defensive rebounds. |
| `total_rebound` | integer | Total rebounds (offensive plus defensive). |
| `block` | integer | Shots blocked by the player. |
| `block_against` | integer | Own shots blocked by an opponent. |
| `turnover` | integer | Turnovers committed. |
| `steal` | integer | Steals (balls taken from an opponent). |
| `assist` | integer | Assists (passes leading directly to a made basket). |
| `points` | integer | Points scored (2 x two-pointers + 3 x three-pointers + free throws). |
| `value` | integer | Efficiency rating (PIR with fouls drawn): points + rebounds + assists + steals + blocks + fouls drawn - missed field goals - missed free throws - turnovers. |
| `plusminus` | integer | Plus/minus: the score margin while the player (or team) was on court; for a team total it is the game margin. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_film` / `sportpressGameFilm`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id the film was asked for (the body does not echo it). |
| `competition_id` | integer | Competition id the film was asked for; checked against the game. |
| `order` | integer | Event number in the game, from 0. The rows are in game order; in a few games timeouts have each other's numbers. |
| `period` | integer | Period of the event: 1-4 quarters, 5 and up overtimes. |
| `minute` | integer | Whole minutes ELAPSED in the period (not clock remaining). |
| `second` | integer | Seconds elapsed within that minute. |
| `team_side` | character | Side of the game the row belongs to: home or away (the provider's is_home, or side 1 / 2). |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `event_code` | integer | Provider event code: 1000 made shot, 1001 missed shot, 1002 defensive rebound, 1003 offensive rebound, 1004 steal, 1005 turnover, 1006 foul drawn, 1007 foul committed, 1008 assist, 1009 block, 1011 substitution, 1101 period marker; 2xxx team events (meaning unverified). |
| `event_subcode` | integer | Provider sub-type of the event: for shots 1, 2 and 5 = two-pointer, 3 = three-pointer, 4 = free throw; turnover and foul sub-types are unnamed by the provider. |
| `x` | integer | Court x position of the event in the provider's integer court coordinates (0 on events with none); the coordinate system and orientation are unverified. |
| `y` | integer | Court y position of the event in the provider's integer court coordinates (0 on events with none); the coordinate system and orientation are unverified. |
| `home_score` | integer | Running home score AFTER the event; the maximum is the final score. |
| `away_score` | integer | Running away score AFTER the event; the maximum is the final score. |
| `player_id` | integer | Player id of the actor; null on team events and period markers. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |
| `player2_id` | integer | Player id of the second player; filled on substitutions only. |
| `player2_first_name` | character | Given name of the second player; substitutions only. |
| `player2_last_name` | character | Family name of the second player; substitutions only. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_find` / `sportpressGameFind`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (key space: sportpress games), unique across seasons: the key of every game route. |
| `game_time` | datetime | Tip-off as a naive datetime. The source carries no offset; the league's local time is assumed and unverified. |
| `status` | character | Game status: finished, or ready for an upcoming game. |
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `season` | integer | Season END year (2026 = 2025-26), the sdv convention and the API's own season key. |
| `phase_id` | integer | Phase id (key space: sportpress phases), a stage of one competition such as the regular season or the playoffs; new every season. |
| `phase_name` | character | Phase name as entered in the CMS ('Regular season 2026-27'). |
| `round_name` | character | Round label as entered in the CMS; often empty. |
| `round_priority` | integer | Sort order of the round within the phase (provider's priority); meaning of the values is unverified. |
| `period_name` | character | Name of the period the game is in or ended in; 'Extra2' means the second overtime. |
| `arena` | character | Name of the arena where the game is played. |
| `home_competition_team_id` | integer | Home side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `home_team` | character | Home side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `home_team_short_name` | character | Home side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `home_score` | integer | Home side. Final points of the side, including overtime. |
| `away_competition_team_id` | integer | Away side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `away_team` | character | Away side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `away_team_short_name` | character | Away side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `away_score` | integer | Away side. Final points of the side, including overtime. |
| `last_game_id` | integer | Latest finished meeting of the same two teams in the competition, which can be LATER than this game; null when none. |
| `next_game_id` | integer | Next meeting of the same two teams; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_leaders` / `sportpressGameLeaders`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id the overview was asked for (the body does not echo it). |
| `team_side` | character | Side of the game the row belongs to: home or away (the provider's is_home, or side 1 / 2). |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `stat` | character | Statistic the leader leads, in the provider's column name (points, total_rebound, value, ...). |
| `player_id` | integer | Player id (key space: sportpress persons): stable across seasons and teams, distinct from roster_id. Not a Genius or FIBA person id. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |
| `value` | numeric | The leader's count (or percentage) in that statistic in this game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_overview` / `sportpressGameOverview`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id the overview was asked for (the body does not echo it). |
| `team_side` | character | Side of the game the row belongs to: home or away (the provider's is_home, or side 1 / 2). |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `score` | integer | Final score of the side. |
| `minute` | integer | The team's total: minutes played; for a team total, the sum over its players (200 + 25 per overtime). |
| `foul` | integer | The team's total: personal fouls committed. |
| `defensive_foul` | integer | The team's total: fouls DRAWN (suffered), despite the name: equals the opponent's foul count up to scorer corrections. |
| `dunk_made` | integer | The team's total: dunks made (a subset of the two-point field goals). |
| `dunk_all` | integer | The team's total: dunks attempted. |
| `dunk_percent` | numeric | The team's total: dunk percentage 0-100; 0 when none were attempted. |
| `two_point_made` | integer | The team's total: two-point field goals made. |
| `two_point_all` | integer | The team's total: two-point field goals attempted. |
| `two_point_percent` | numeric | The team's total: two-point percentage 0-100. |
| `three_point_made` | integer | The team's total: three-point field goals made. |
| `three_point_all` | integer | The team's total: three-point field goals attempted. |
| `three_point_percent` | numeric | The team's total: three-point percentage 0-100. |
| `throw_made` | integer | The team's total: all field goals made, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_all` | integer | The team's total: all field goals attempted, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_percent` | numeric | The team's total: field-goal percentage 0-100. |
| `free_throw_made` | integer | The team's total: free throws made. |
| `free_throw_all` | integer | The team's total: free throws attempted. |
| `free_throw_percent` | numeric | The team's total: free-throw percentage 0-100. |
| `offensive_rebound` | integer | The team's total: offensive rebounds. |
| `defensive_rebound` | integer | The team's total: defensive rebounds. |
| `total_rebound` | integer | The team's total: total rebounds (offensive plus defensive). |
| `block` | integer | The team's total: shots blocked by the player. |
| `block_against` | integer | The team's total: own shots blocked by an opponent. |
| `turnover` | integer | The team's total: turnovers committed. |
| `steal` | integer | The team's total: steals (balls taken from an opponent). |
| `assist` | integer | The team's total: assists (passes leading directly to a made basket). |
| `points` | integer | The team's total: points scored (2 x two-pointers + 3 x three-pointers + free throws). |
| `value` | integer | The team's total: efficiency rating (PIR with fouls drawn): points + rebounds + assists + steals + blocks + fouls drawn - missed field goals - missed free throws - turnovers. |
| `plusminus` | integer | The team's total: plus/minus: the score margin while the player (or team) was on court; for a team total it is the game margin. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_periods` / `sportpressGamePeriods`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (key space: sportpress games), unique across seasons: the key of every game route. |
| `team_side` | character | Side of the game the row belongs to: home or away (the provider's is_home, or side 1 / 2). |
| `competition_team_id` | integer | Competition-team id of the side. |
| `period` | integer | Period number: 1-4 are the quarters, 5 and up are overtimes (5 = first overtime). |
| `score` | integer | Points the side scored IN that period (not cumulative). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_slider` / `sportpressGameSlider`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (key space: sportpress games), unique across seasons: the key of every game route. |
| `genius_id` | integer | Genius Sports LiveStats match id (organization BNXT): the join to the genius family. Upcoming games already carry one; null for the 2020-21 competition. |
| `game_time` | datetime | Tip-off as a naive datetime. The source carries no offset; the league's local time is assumed and unverified. |
| `status` | character | Game status: finished, or ready for an upcoming game. |
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `season` | integer | Season END year (2026 = 2025-26), the sdv convention and the API's own season key. |
| `phase_id` | integer | Phase id (key space: sportpress phases), a stage of one competition such as the regular season or the playoffs; new every season. |
| `phase_name` | character | Phase name as entered in the CMS ('Regular season 2026-27'). |
| `home_competition_team_id` | integer | Home side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `home_team` | character | Home side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `home_team_short_name` | character | Home side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `home_score` | integer | Home side. Final points of the side, including overtime. |
| `away_competition_team_id` | integer | Away side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `away_team` | character | Away side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `away_team_short_name` | character | Away side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `away_score` | integer | Away side. Final points of the side, including overtime. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_team_box` / `sportpressGameTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id the box score was asked for (the body does not echo it). |
| `competition_id` | integer | Competition id the box score was asked for; checked against the game. |
| `team_side` | character | Side of the game the row belongs to: home or away (the provider's is_home, or side 1 / 2). |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `minute` | integer | The team's total: minutes played; for a team total, the sum over its players (200 + 25 per overtime). |
| `foul` | integer | The team's total: personal fouls committed. |
| `defensive_foul` | integer | The team's total: fouls DRAWN (suffered), despite the name: equals the opponent's foul count up to scorer corrections. |
| `dunk_made` | integer | The team's total: dunks made (a subset of the two-point field goals). |
| `dunk_all` | integer | The team's total: dunks attempted. |
| `dunk_percent` | numeric | The team's total: dunk percentage 0-100; 0 when none were attempted. |
| `two_point_made` | integer | The team's total: two-point field goals made. |
| `two_point_all` | integer | The team's total: two-point field goals attempted. |
| `two_point_percent` | numeric | The team's total: two-point percentage 0-100. |
| `three_point_made` | integer | The team's total: three-point field goals made. |
| `three_point_all` | integer | The team's total: three-point field goals attempted. |
| `three_point_percent` | numeric | The team's total: three-point percentage 0-100. |
| `throw_made` | integer | The team's total: all field goals made, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_all` | integer | The team's total: all field goals attempted, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_percent` | numeric | The team's total: field-goal percentage 0-100. |
| `free_throw_made` | integer | The team's total: free throws made. |
| `free_throw_all` | integer | The team's total: free throws attempted. |
| `free_throw_percent` | numeric | The team's total: free-throw percentage 0-100. |
| `offensive_rebound` | integer | The team's total: offensive rebounds. |
| `defensive_rebound` | integer | The team's total: defensive rebounds. |
| `total_rebound` | integer | The team's total: total rebounds (offensive plus defensive). |
| `block` | integer | The team's total: shots blocked by the player. |
| `block_against` | integer | The team's total: own shots blocked by an opponent. |
| `turnover` | integer | The team's total: turnovers committed. |
| `steal` | integer | The team's total: steals (balls taken from an opponent). |
| `assist` | integer | The team's total: assists (passes leading directly to a made basket). |
| `points` | integer | Team points in the box score; can differ from the schedule final score (about 18 of 1,246 sampled team boxes, by 2-21 points). |
| `value` | integer | The team's total: efficiency rating (PIR with fouls drawn): points + rebounds + assists + steals + blocks + fouls drawn - missed field goals - missed free throws - turnovers. |
| `plusminus` | integer | The team's total: plus/minus: the score margin while the player (or team) was on court; for a team total it is the game margin. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_game_top_performers` / `sportpressGameTopPerformers`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id the overview was asked for (the body does not echo it). |
| `team_side` | character | Side of the game the row belongs to: home or away (the provider's is_home, or side 1 / 2). |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `player_id` | integer | Player id (key space: sportpress persons): stable across seasons and teams, distinct from roster_id. Not a Genius or FIBA person id. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |
| `jersey` | character | Shirt number as text. |
| `starter` | logical | True when the player started the game. |
| `minute` | integer | Minutes played; for a team total, the sum over its players (200 + 25 per overtime). |
| `foul` | integer | Personal fouls committed. |
| `defensive_foul` | integer | Fouls DRAWN (suffered), despite the name: equals the opponent's foul count up to scorer corrections. |
| `dunk_made` | integer | Dunks made (a subset of the two-point field goals). |
| `dunk_all` | integer | Dunks attempted. |
| `dunk_percent` | numeric | Dunk percentage 0-100; 0 when none were attempted. |
| `two_point_made` | integer | Two-point field goals made. |
| `two_point_all` | integer | Two-point field goals attempted. |
| `two_point_percent` | numeric | Two-point percentage 0-100. |
| `three_point_made` | integer | Three-point field goals made. |
| `three_point_all` | integer | Three-point field goals attempted. |
| `three_point_percent` | numeric | Three-point percentage 0-100. |
| `throw_made` | integer | All field goals made, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_all` | integer | All field goals attempted, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_percent` | numeric | Field-goal percentage 0-100. |
| `free_throw_made` | integer | Free throws made. |
| `free_throw_all` | integer | Free throws attempted. |
| `free_throw_percent` | numeric | Free-throw percentage 0-100. |
| `offensive_rebound` | integer | Offensive rebounds. |
| `defensive_rebound` | integer | Defensive rebounds. |
| `total_rebound` | integer | Total rebounds (offensive plus defensive). |
| `block` | integer | Shots blocked by the player. |
| `block_against` | integer | Own shots blocked by an opponent. |
| `turnover` | integer | Turnovers committed. |
| `steal` | integer | Steals (balls taken from an opponent). |
| `assist` | integer | Assists (passes leading directly to a made basket). |
| `points` | integer | Points scored (2 x two-pointers + 3 x three-pointers + free throws). |
| `value` | integer | Efficiency rating (PIR with fouls drawn): points + rebounds + assists + steals + blocks + fouls drawn - missed field goals - missed free throws - turnovers. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_nationality_codes` / `sportpressNationalityCodes`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year the codes were asked for. |
| `nationality_code` | character | A distinct nationality code of the season's players, as served (dirty). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_phases` / `sportpressPhases`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), the sdv convention and the API's own season key. |
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `competition_name` | character | Competition name, 'BNXT League 2025-2026'. |
| `phase_id` | integer | Phase id (key space: sportpress phases); the \{phaseId\} of the standings route. New every season. |
| `phase_name` | character | Phase name as entered in the CMS; names differ every season. |
| `standings_visible` | logical | Whether the phase shows standings; false for playoff phases, which answer the standings route empty. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_player_career` / `sportpressPlayerCareer`

| col_name | type | description |
|---|---|---|
| `roster_id` | integer | Roster id the career was asked for; the rows are the person's seasons, each with its own roster. |
| `competition_id` | integer | Competition id of the season row. |
| `season` | integer | Season END year of the row. |
| `competition_name` | character | Competition name of the season row. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `club_id` | integer | Country of the team (key space: sportpress clubs): 1 = Belgium, 2 = Netherlands. The provider calls the country a club. |
| `club_name` | character | Country name in English, Belgium or Netherlands. |
| `position` | character | Playing position; null in every sample. |
| `jersey` | character | Shirt number as text; the box score sends it as an integer, so a zero-padded '00' is already lost there. |
| `played_games` | integer | Games played in the season. |
| `games_started` | integer | Games started (a count, not a mean). |
| `minute` | numeric | Minutes played; for a team total, the sum over its players (200 + 25 per overtime). Per-game mean over the games played (fractional). |
| `foul` | numeric | Personal fouls committed. Per-game mean over the games played (fractional). |
| `defensive_foul` | numeric | Fouls DRAWN (suffered), despite the name: equals the opponent's foul count up to scorer corrections. Per-game mean over the games played (fractional). |
| `dunk_made` | numeric | Dunks made (a subset of the two-point field goals). Per-game mean over the games played (fractional). |
| `dunk_all` | numeric | Dunks attempted. Per-game mean over the games played (fractional). |
| `dunk_percent` | numeric | Dunk percentage 0-100; 0 when none were attempted. Per-game mean over the games played (fractional). |
| `two_point_made` | numeric | Two-point field goals made. Per-game mean over the games played (fractional). |
| `two_point_all` | numeric | Two-point field goals attempted. Per-game mean over the games played (fractional). |
| `two_point_percent` | numeric | Two-point percentage 0-100. Per-game mean over the games played (fractional). |
| `three_point_made` | numeric | Three-point field goals made. Per-game mean over the games played (fractional). |
| `three_point_all` | numeric | Three-point field goals attempted. Per-game mean over the games played (fractional). |
| `three_point_percent` | numeric | Three-point percentage 0-100. Per-game mean over the games played (fractional). |
| `throw_made` | numeric | All field goals made, two- plus three-pointers (the provider calls them 'throw'). Per-game mean over the games played (fractional). |
| `throw_all` | numeric | All field goals attempted, two- plus three-pointers (the provider calls them 'throw'). Per-game mean over the games played (fractional). |
| `throw_percent` | numeric | Field-goal percentage 0-100. Per-game mean over the games played (fractional). |
| `free_throw_made` | numeric | Free throws made. Per-game mean over the games played (fractional). |
| `free_throw_all` | numeric | Free throws attempted. Per-game mean over the games played (fractional). |
| `free_throw_percent` | numeric | Free-throw percentage 0-100. Per-game mean over the games played (fractional). |
| `offensive_rebound` | numeric | Offensive rebounds. Per-game mean over the games played (fractional). |
| `defensive_rebound` | numeric | Defensive rebounds. Per-game mean over the games played (fractional). |
| `total_rebound` | numeric | Total rebounds (offensive plus defensive). Per-game mean over the games played (fractional). |
| `block` | numeric | Shots blocked by the player. Per-game mean over the games played (fractional). |
| `block_against` | numeric | Own shots blocked by an opponent. Per-game mean over the games played (fractional). |
| `turnover` | numeric | Turnovers committed. Per-game mean over the games played (fractional). |
| `steal` | numeric | Steals (balls taken from an opponent). Per-game mean over the games played (fractional). |
| `assist` | numeric | Assists (passes leading directly to a made basket). Per-game mean over the games played (fractional). |
| `points` | numeric | Points scored (2 x two-pointers + 3 x three-pointers + free throws). Per-game mean over the games played (fractional). |
| `value` | numeric | Efficiency rating (PIR with fouls drawn): points + rebounds + assists + steals + blocks + fouls drawn - missed field goals - missed free throws - turnovers. Per-game mean over the games played (fractional). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_player_games` / `sportpressPlayerGames`

| col_name | type | description |
|---|---|---|
| `roster_id` | integer | Roster id the lines were asked for. |
| `game_id` | integer | Game id (key space: sportpress games), unique across seasons: the key of every game route. |
| `game_time` | datetime | Tip-off as a naive datetime. The source carries no offset; the league's local time is assumed and unverified. |
| `status` | character | Game status: finished, or ready for an upcoming game. |
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `season` | integer | Season END year of the game's competition. |
| `phase_id` | integer | Phase id (key space: sportpress phases), a stage of one competition such as the regular season or the playoffs; new every season. |
| `phase_name` | character | Phase name as entered in the CMS ('Regular season 2026-27'). |
| `round_name` | character | Round label as entered in the CMS; often empty. |
| `round_priority` | integer | Sort order of the round within the phase (provider's priority); meaning of the values is unverified. |
| `period_name` | character | Name of the period the game is in or ended in; 'Extra2' means the second overtime. |
| `arena` | character | Name of the arena where the game is played. |
| `home_competition_team_id` | integer | Home side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `home_team` | character | Home side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `home_team_short_name` | character | Home side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `home_score` | integer | Home side. Final points of the side, including overtime. |
| `away_competition_team_id` | integer | Away side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `away_team` | character | Away side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `away_team_short_name` | character | Away side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `away_score` | integer | Away side. Final points of the side, including overtime. |
| `competition_team_id` | integer | Competition-team id the player played for in the game. |
| `starter` | logical | True when the player started the game. |
| `jersey` | character | Shirt number as text; the box score sends it as an integer, so a zero-padded '00' is already lost there. |
| `minute` | integer | Minutes played; for a team total, the sum over its players (200 + 25 per overtime). |
| `foul` | integer | Personal fouls committed. |
| `defensive_foul` | integer | Fouls DRAWN (suffered), despite the name: equals the opponent's foul count up to scorer corrections. |
| `dunk_made` | integer | Dunks made (a subset of the two-point field goals). |
| `dunk_all` | integer | Dunks attempted. |
| `dunk_percent` | numeric | Dunk percentage 0-100; 0 when none were attempted. |
| `two_point_made` | integer | Two-point field goals made. |
| `two_point_all` | integer | Two-point field goals attempted. |
| `two_point_percent` | numeric | Two-point percentage 0-100. |
| `three_point_made` | integer | Three-point field goals made. |
| `three_point_all` | integer | Three-point field goals attempted. |
| `three_point_percent` | numeric | Three-point percentage 0-100. |
| `throw_made` | integer | All field goals made, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_all` | integer | All field goals attempted, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_percent` | numeric | Field-goal percentage 0-100. |
| `free_throw_made` | integer | Free throws made. |
| `free_throw_all` | integer | Free throws attempted. |
| `free_throw_percent` | numeric | Free-throw percentage 0-100. |
| `offensive_rebound` | integer | Offensive rebounds. |
| `defensive_rebound` | integer | Defensive rebounds. |
| `total_rebound` | integer | Total rebounds (offensive plus defensive). |
| `block` | integer | Shots blocked by the player. |
| `block_against` | integer | Own shots blocked by an opponent. |
| `turnover` | integer | Turnovers committed. |
| `steal` | integer | Steals (balls taken from an opponent). |
| `assist` | integer | Assists (passes leading directly to a made basket). |
| `points` | integer | Points scored (2 x two-pointers + 3 x three-pointers + free throws). |
| `value` | integer | Efficiency rating (PIR with fouls drawn): points + rebounds + assists + steals + blocks + fouls drawn - missed field goals - missed free throws - turnovers. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_player_rankings` / `sportpressPlayerRankings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `category` | character | Ranking category: efficiency, points, total_rebound, block, assist, steal, two_point_percent, three_point_percent or free_throw_percent. |
| `rank` | integer | Place in the category list, 1 = the leader (the list is sorted best first). |
| `roster_id` | integer | Roster id (key space: sportpress roster entries): one player on one competition team in one season, so a player has a new roster_id for every team and season. player_id is the person. |
| `player_id` | integer | Player id (key space: sportpress persons): stable across seasons and teams, distinct from roster_id. Not a Genius or FIBA person id. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `value` | numeric | The player's per-game mean (or percentage 0-100) in the row's category. |
| `throw_made` | numeric | Field goals made per game; filled in the three percentage categories only. |
| `throw_attempted` | numeric | Field goals attempted per game; filled in the three percentage categories only. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_referees` / `sportpressReferees`

| col_name | type | description |
|---|---|---|
| `staff_id` | integer | Staff member id (key space: sportpress staff); the referees are title 2. |
| `name` | character | Referee name 'First Last' (free text). |
| `title_id` | integer | Staff title id: 1 = Head coach, 2 = Referee; Assistant coach has its own id. |
| `title_name` | character | Staff title in English: Head coach, Assistant coach or Referee. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_roster_find` / `sportpressRosterFind`

| col_name | type | description |
|---|---|---|
| `roster_id` | integer | Roster id (key space: sportpress roster entries): one player on one competition team in one season, so a player has a new roster_id for every team and season. player_id is the person. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `jersey` | character | Shirt number as text; the box score sends it as an integer, so a zero-padded '00' is already lost there. |
| `weight` | integer | Weight in kg; null when unknown. |
| `height` | integer | Height in cm; null when unknown. |
| `active` | logical | True for a current roster entry; former entries are false. |
| `position_id` | integer | Position id (key space: sportpress positions; 3 = small_forward). |
| `position` | character | Position code: point_guard, shooting_guard, small_forward, power_forward, center, and the hybrids point_guard-shooting_guard, shooting_guard-small_forward, small_forward-power_forward, power_forward-center. |
| `player_id` | integer | Player id (key space: sportpress persons): stable across seasons and teams, distinct from roster_id. Not a Genius or FIBA person id. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |
| `uu_team_id` | integer | Stable club key across seasons of the team. |
| `team` | character | Team display name including the sponsor. |
| `team_short_name` | character | Three-letter club code of the team. |
| `competition_id` | integer | Competition id the roster entry's team plays in. |
| `season` | integer | Season END year of the roster entry's competition. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_schedule` / `sportpressSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (key space: sportpress games), unique across seasons: the key of every game route. |
| `game_time` | datetime | Tip-off as a naive datetime. The source carries no offset; the league's local time is assumed and unverified. |
| `status` | character | Game status: finished, or ready for an upcoming game. |
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `season` | integer | Season END year of the game's competition. |
| `phase_id` | integer | Phase id (key space: sportpress phases), a stage of one competition such as the regular season or the playoffs; new every season. |
| `phase_name` | character | Phase name as entered in the CMS ('Regular season 2026-27'). |
| `round_name` | character | Round label as entered in the CMS; often empty. |
| `round_priority` | integer | Sort order of the round within the phase (provider's priority); meaning of the values is unverified. |
| `period_name` | character | Name of the period the game is in or ended in; 'Extra2' means the second overtime. |
| `arena` | character | Name of the arena where the game is played. |
| `home_competition_team_id` | integer | Home side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `home_team` | character | Home side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `home_team_short_name` | character | Home side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `home_score` | integer | Home side. Final points of the side, including overtime. |
| `away_competition_team_id` | integer | Away side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `away_team` | character | Away side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `away_team_short_name` | character | Away side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `away_score` | integer | Away side. Final points of the side, including overtime. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_season_roster` / `sportpressSeasonRoster`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year the roster was asked for. |
| `roster_id` | integer | Roster id (key space: sportpress roster entries): one player on one competition team in one season, so a player has a new roster_id for every team and season. player_id is the person. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `jersey` | character | Shirt number as text; the box score sends it as an integer, so a zero-padded '00' is already lost there. |
| `weight` | integer | Weight in kg; null when unknown. |
| `height` | integer | Height in cm; null when unknown. |
| `active` | logical | True for a current roster entry; the lists hold current entries only. |
| `position_id` | integer | Position id (key space: sportpress positions; 3 = small_forward). |
| `position` | character | Position code: point_guard, shooting_guard, small_forward, power_forward, center, and the hybrids point_guard-shooting_guard, shooting_guard-small_forward, small_forward-power_forward, power_forward-center. |
| `player_id` | integer | Player id (key space: sportpress persons): stable across seasons and teams, distinct from roster_id. Not a Genius or FIBA person id. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_standings` / `sportpressStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `phase_id` | integer | Phase id (key space: sportpress phases), a stage of one competition such as the regular season or the playoffs; new every season. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `club_id` | integer | Country of the team (key space: sportpress clubs): 1 = Belgium, 2 = Netherlands. The provider calls the country a club. |
| `club_name` | character | Country name in English, Belgium or Netherlands. |
| `position` | integer | Rank in the table, 1 = first. |
| `played` | integer | Games played in the phase (win + loss + even). |
| `win` | integer | Games won in the phase. |
| `loss` | integer | Games lost in the phase. |
| `even` | integer | Games drawn; 0 in every sample (basketball has no draws). |
| `score` | integer | Points scored in the phase. |
| `against` | integer | Points conceded in the phase. |
| `score_difference` | integer | score - against. |
| `percent` | numeric | Win percentage 0-100, rounded to 1 decimal. |
| `point` | integer | League points: 2 per win plus 1 per loss. |
| `point_percent` | numeric | Share of the possible league points won, 0-1 rounded to 2 decimals. |
| `home_win` | integer | Wins in home games. |
| `home_loss` | integer | Losses in home games. |
| `away_win` | integer | Wins in away games. |
| `away_loss` | integer | Losses in away games. |
| `last5_win` | integer | Wins among the last five games. |
| `last5_loss` | integer | Losses among the last five games. |
| `streak_is_win` | logical | True for a winning streak, false for a losing one. |
| `streak_count` | integer | Length of the current streak in games. |
| `group` | character | Group label for split phases; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_team_find` / `sportpressTeamFind`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `season` | integer | Season END year of the team's competition. |
| `competition_name` | character | Competition name, 'BNXT League 2026-2027'. |
| `uu_team_id` | integer | Stable club key across seasons (key space: sportpress clubs-as-teams); competition_team_id changes every season, this does not. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `club_id` | integer | Country of the team (key space: sportpress clubs): 1 = Belgium, 2 = Netherlands. The provider calls the country a club. |
| `club_name` | character | Country name in English, Belgium or Netherlands. |
| `average_score_for` | numeric | Points scored per game by the team over the season; null for a team with no statistics. |
| `average_score_against` | numeric | Points conceded per game; null for a team with no statistics. |
| `field_goal_percent` | numeric | Team field-goal percentage 0-100; null for a team with no statistics. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_team_games` / `sportpressTeamGames`

| col_name | type | description |
|---|---|---|
| `competition_team_id` | integer | Competition-team id the games were asked for (the team the totals belong to). |
| `game_id` | integer | Game id (key space: sportpress games), unique across seasons: the key of every game route. |
| `game_time` | datetime | Tip-off as a naive datetime. The source carries no offset; the league's local time is assumed and unverified. |
| `status` | character | Game status: finished, or ready for an upcoming game. |
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `season` | integer | Season END year of the game's competition. |
| `phase_id` | integer | Phase id (key space: sportpress phases), a stage of one competition such as the regular season or the playoffs; new every season. |
| `phase_name` | character | Phase name as entered in the CMS ('Regular season 2026-27'). |
| `round_name` | character | Round label as entered in the CMS; often empty. |
| `round_priority` | integer | Sort order of the round within the phase (provider's priority); meaning of the values is unverified. |
| `period_name` | character | Name of the period the game is in or ended in; 'Extra2' means the second overtime. |
| `arena` | character | Name of the arena where the game is played. |
| `home_competition_team_id` | integer | Home side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `home_team` | character | Home side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `home_team_short_name` | character | Home side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `home_score` | integer | Home side. Final points of the side, including overtime. |
| `away_competition_team_id` | integer | Away side. Competition-team id (key space: sportpress competition teams): a team in ONE competition, so the same club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). Joins competitors, rosters, box scores, film and standings. The stable club key across seasons is `uu_team_id`. |
| `away_team` | character | Away side. Display name incl. the sponsor. Teams of the playoff phases carry a ' playoff' suffix (2025-26), and standings names vary with X-Localization ('Partena Professional Okapi Aalst Playoff' (en) vs 'Okapi Aalst Playoff' (nl, fr)): never join on it. |
| `away_team_short_name` | character | Away side. Three-letter club code (CHA, OOS, ANT, MON, LIM, ...), stable across seasons in the samples. |
| `away_score` | integer | Away side. Final points of the side, including overtime. |
| `minute` | integer | The team's own minutes played; for a team total, the sum over its players (200 + 25 per overtime). |
| `foul` | integer | The team's own personal fouls committed. |
| `defensive_foul` | integer | The team's own fouls DRAWN (suffered), despite the name: equals the opponent's foul count up to scorer corrections. |
| `dunk_made` | integer | The team's own dunks made (a subset of the two-point field goals). |
| `dunk_all` | integer | The team's own dunks attempted. |
| `dunk_percent` | numeric | The team's own dunk percentage 0-100; 0 when none were attempted. |
| `two_point_made` | integer | The team's own two-point field goals made. |
| `two_point_all` | integer | The team's own two-point field goals attempted. |
| `two_point_percent` | numeric | The team's own two-point percentage 0-100. |
| `three_point_made` | integer | The team's own three-point field goals made. |
| `three_point_all` | integer | The team's own three-point field goals attempted. |
| `three_point_percent` | numeric | The team's own three-point percentage 0-100. |
| `throw_made` | integer | The team's own all field goals made, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_all` | integer | The team's own all field goals attempted, two- plus three-pointers (the provider calls them 'throw'). |
| `throw_percent` | numeric | The team's own field-goal percentage 0-100. |
| `free_throw_made` | integer | The team's own free throws made. |
| `free_throw_all` | integer | The team's own free throws attempted. |
| `free_throw_percent` | numeric | The team's own free-throw percentage 0-100. |
| `offensive_rebound` | integer | The team's own offensive rebounds. |
| `defensive_rebound` | integer | The team's own defensive rebounds. |
| `total_rebound` | integer | The team's own total rebounds (offensive plus defensive). |
| `block` | integer | The team's own shots blocked by the player. |
| `block_against` | integer | The team's own own shots blocked by an opponent. |
| `turnover` | integer | The team's own turnovers committed. |
| `steal` | integer | The team's own steals (balls taken from an opponent). |
| `assist` | integer | The team's own assists (passes leading directly to a made basket). |
| `points` | integer | The team's own points scored (2 x two-pointers + 3 x three-pointers + free throws). |
| `value` | integer | The team's own efficiency rating (PIR with fouls drawn): points + rebounds + assists + steals + blocks + fouls drawn - missed field goals - missed free throws - turnovers. |
| `plusminus` | integer | The team's own plus/minus: the score margin while the player (or team) was on court; for a team total it is the game margin. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_team_player_averages` / `sportpressTeamPlayerAverages`

| col_name | type | description |
|---|---|---|
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `roster_id` | integer | Roster id (key space: sportpress roster entries): one player on one competition team in one season, so a player has a new roster_id for every team and season. player_id is the person. |
| `player_id` | integer | Player id (key space: sportpress persons): stable across seasons and teams, distinct from roster_id. Not a Genius or FIBA person id. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |
| `played_games` | integer | Games the player played in the season. |
| `games_started` | integer | Games started (a count, not a mean). |
| `minute` | numeric | Minutes played; for a team total, the sum over its players (200 + 25 per overtime). Per-game mean over the games played (fractional). |
| `foul` | numeric | Personal fouls committed. Per-game mean over the games played (fractional). |
| `defensive_foul` | numeric | Fouls DRAWN (suffered), despite the name: equals the opponent's foul count up to scorer corrections. Per-game mean over the games played (fractional). |
| `dunk_made` | numeric | Dunks made (a subset of the two-point field goals). Per-game mean over the games played (fractional). |
| `dunk_all` | numeric | Dunks attempted. Per-game mean over the games played (fractional). |
| `dunk_percent` | numeric | Dunk percentage 0-100; 0 when none were attempted. Per-game mean over the games played (fractional). |
| `two_point_made` | numeric | Two-point field goals made. Per-game mean over the games played (fractional). |
| `two_point_all` | numeric | Two-point field goals attempted. Per-game mean over the games played (fractional). |
| `two_point_percent` | numeric | Two-point percentage 0-100. Per-game mean over the games played (fractional). |
| `three_point_made` | numeric | Three-point field goals made. Per-game mean over the games played (fractional). |
| `three_point_all` | numeric | Three-point field goals attempted. Per-game mean over the games played (fractional). |
| `three_point_percent` | numeric | Three-point percentage 0-100. Per-game mean over the games played (fractional). |
| `throw_made` | numeric | All field goals made, two- plus three-pointers (the provider calls them 'throw'). Per-game mean over the games played (fractional). |
| `throw_all` | numeric | All field goals attempted, two- plus three-pointers (the provider calls them 'throw'). Per-game mean over the games played (fractional). |
| `throw_percent` | numeric | Field-goal percentage 0-100. Per-game mean over the games played (fractional). |
| `free_throw_made` | numeric | Free throws made. Per-game mean over the games played (fractional). |
| `free_throw_all` | numeric | Free throws attempted. Per-game mean over the games played (fractional). |
| `free_throw_percent` | numeric | Free-throw percentage 0-100. Per-game mean over the games played (fractional). |
| `offensive_rebound` | numeric | Offensive rebounds. Per-game mean over the games played (fractional). |
| `defensive_rebound` | numeric | Defensive rebounds. Per-game mean over the games played (fractional). |
| `total_rebound` | numeric | Total rebounds (offensive plus defensive). Per-game mean over the games played (fractional). |
| `block` | numeric | Shots blocked by the player. Per-game mean over the games played (fractional). |
| `block_against` | numeric | Own shots blocked by an opponent. Per-game mean over the games played (fractional). |
| `turnover` | numeric | Turnovers committed. Per-game mean over the games played (fractional). |
| `steal` | numeric | Steals (balls taken from an opponent). Per-game mean over the games played (fractional). |
| `assist` | numeric | Assists (passes leading directly to a made basket). Per-game mean over the games played (fractional). |
| `points` | numeric | Points scored (2 x two-pointers + 3 x three-pointers + free throws). Per-game mean over the games played (fractional). |
| `value` | numeric | Efficiency rating (PIR with fouls drawn): points + rebounds + assists + steals + blocks + fouls drawn - missed field goals - missed free throws - turnovers. Per-game mean over the games played (fractional). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_team_rankings` / `sportpressTeamRankings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id (key space: sportpress competitions): ONE season of the league (24 = 2025-26, 25 = 2026-27). Not the season number. The key of the standings, ranking, slider and box routes. |
| `category` | character | Ranking category: efficiency, points, total_rebound, block, assist, steal, two_point_percent, three_point_percent or free_throw_percent. |
| `rank` | integer | Place in the category list, 1 = the leader (the list is sorted best first). |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `team` | character | Team display name including the sponsor; varies with language and playoff suffixes: never join on it. |
| `team_short_name` | character | Three-letter club code (ANT, MON, ...), stable across seasons in the samples. |
| `value` | numeric | The team's per-game mean (or percentage 0-100) in the row's category. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_team_roster` / `sportpressTeamRoster`

| col_name | type | description |
|---|---|---|
| `roster_id` | integer | Roster id (key space: sportpress roster entries): one player on one competition team in one season, so a player has a new roster_id for every team and season. player_id is the person. |
| `competition_team_id` | integer | Competition-team id (key space: sportpress competition teams): a team in ONE competition, so a club has a new id every season (Antwerp = 3 in 2021-22, 506 in 2025-26, 541 in 2026-27). uu_team_id is the stable club key. |
| `jersey` | character | Shirt number as text; the box score sends it as an integer, so a zero-padded '00' is already lost there. |
| `weight` | integer | Weight in kg; null when unknown. |
| `height` | integer | Height in cm; null when unknown. |
| `active` | logical | True for a current roster entry; the lists hold current entries only. |
| `position_id` | integer | Position id (key space: sportpress positions; 3 = small_forward). |
| `position` | character | Position code: point_guard, shooting_guard, small_forward, power_forward, center, and the hybrids point_guard-shooting_guard, shooting_guard-small_forward, small_forward-power_forward, power_forward-center. |
| `player_id` | integer | Player id (key space: sportpress persons): stable across seasons and teams, distinct from roster_id. Not a Genius or FIBA person id. |
| `first_name` | character | Given name of the player as entered in the CMS. |
| `last_name` | character | Family name of the player as entered in the CMS. |
| `nationality_code` | character | Nationality code in FIBA style (USA, BEL, NED): DIRTY, with lower-case variants, '/'-joined pairs (USA/BEL), the empty string and 'HOL'; normalize before joining. |
| `birth_date` | date | Date of birth as shown on the public player page; null when unknown. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sportpress_ui_strings` / `sportpressUiStrings`

| col_name | type | description |
|---|---|---|
| `language` | character | ISO 639-1 code of the UI language: en, fr (French) or nl (Dutch). |
| `key` | character | Dotted UI string key such as 'statistics.individual.points'; 302 keys per language. |
| `text` | character | The UI text in that language; 11 keys label statistics columns, the rest are menus and buttons. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/sportpress.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
