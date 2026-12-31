---
title: euroleague
sidebar_label: euroleague
sidebar_position: 70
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


# `euroleague` — native provider reference

- **namespace:** `sdv.euroleague` *(standalone — not an ESPN league)*
- **families:** EuroLeague Competition Engine
- **wrappers:** 15 native

`euroleague` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.euroleague`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.euroleague.euroleagueGames({ competition_code: 'E', season_code: 'E2025', parsed: true });
```

## Native API — EuroLeague Competition Engine

Flat (non-ESPN) wrappers for [EuroLeague Competition Engine](https://api-live.euroleague.net). Host: `https://api-live.euroleague.net/v2`. Each method is exposed under BOTH its snake_case name `euroleague_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.euroleague`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `euroleague_clubs` / `euroleagueClubs` | `https://api-live.euroleague.net/v2/competitions/{competition_code}/seasons/{season_code}/clubs` | `competition_code`\*, `season_code`\* | — | `parse_euroleague` | — |
| `euroleague_competitions` / `euroleagueCompetitions` | `https://api-live.euroleague.net/v2/competitions` | — | — | `parse_euroleague` | — |
| `euroleague_game_boxscore` / `euroleagueGameBoxscore` | `https://live.euroleague.net/api/Boxscore` | — | `game_code` → `gamecode`, `season_code` → `seasoncode` | `parse_euroleague_boxscore` | — |
| `euroleague_game_header` / `euroleagueGameHeader` | `https://live.euroleague.net/api/Header` | — | `game_code` → `gamecode`, `season_code` → `seasoncode` | `parse_euroleague_header` | — |
| `euroleague_game_pbp` / `euroleagueGamePbp` | `https://live.euroleague.net/api/PlayByPlay` | — | `game_code` → `gamecode`, `season_code` → `seasoncode` | `parse_euroleague_pbp` | — |
| `euroleague_game_points` / `euroleagueGamePoints` | `https://live.euroleague.net/api/Points` | — | `game_code` → `gamecode`, `season_code` → `seasoncode` | `parse_euroleague_points` | — |
| `euroleague_game_report` / `euroleagueGameReport` | `https://api-live.euroleague.net/v3/competitions/{competition_code}/seasons/{season_code}/games/{game_code}/report` | `competition_code`\*, `season_code`\*, `game_code`\* | — | `parse_euroleague` | — |
| `euroleague_game_stats` / `euroleagueGameStats` | `https://api-live.euroleague.net/v2/competitions/{competition_code}/seasons/{season_code}/games/{game_code}/stats` | `competition_code`\*, `season_code`\*, `game_code`\* | — | `parse_euroleague` | — |
| `euroleague_games` / `euroleagueGames` | `https://api-live.euroleague.net/v2/competitions/{competition_code}/seasons/{season_code}/games` | `competition_code`\*, `season_code`\* | `limit`, `offset` | `parse_euroleague` | — |
| `euroleague_people` / `euroleaguePeople` | `https://api-live.euroleague.net/v2/competitions/{competition_code}/seasons/{season_code}/people` | `competition_code`\*, `season_code`\* | `limit`, `offset` | `parse_euroleague` | — |
| `euroleague_player_stats` / `euroleaguePlayerStats` | `https://api-live.euroleague.net/v3/competitions/{competition_code}/statistics/players/{mode}` | `competition_code`\*, `mode` | `season_mode` → `SeasonMode`, `season_code` → `SeasonCode`, `statistic_mode` → `statisticMode`, `limit`, `offset` | `parse_euroleague` | — |
| `euroleague_rounds` / `euroleagueRounds` | `https://api-live.euroleague.net/v2/competitions/{competition_code}/seasons/{season_code}/rounds` | `competition_code`\*, `season_code`\* | — | `parse_euroleague` | — |
| `euroleague_seasons` / `euroleagueSeasons` | `https://api-live.euroleague.net/v2/competitions/{competition_code}/seasons` | `competition_code`\* | — | `parse_euroleague` | — |
| `euroleague_standings` / `euroleagueStandings` | `https://api-live.euroleague.net/v3/competitions/{competition_code}/seasons/{season_code}/rounds/{round}/{kind}` | `competition_code`\*, `season_code`\*, `round`\*, `kind` | — | `parse_euroleague` | — |
| `euroleague_team_stats` / `euroleagueTeamStats` | `https://api-live.euroleague.net/v3/competitions/{competition_code}/statistics/teams/{mode}` | `competition_code`\*, `mode` | `season_mode` → `SeasonMode`, `season_code` → `SeasonCode`, `statistic_mode` → `statisticMode`, `limit`, `offset` | `parse_euroleague` | — |

### Returns — `euroleague_clubs` / `euroleagueClubs`

| col_name | type | description |
|---|---|---|
| `code` | character | EuroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `name` | character | Display name. |
| `abbreviated_name` | character | Abbreviated display name. |
| `editorial_name` | character | Editorial (long-form) display name. |
| `tv_code` | character | Three-letter broadcast abbreviation of the club. |
| `is_virtual` | logical | Whether the club is a placeholder rather than a real club. |
| `sponsor` | character | Club sponsor. |
| `club_permanent_name` | character | Permanent club name independent of sponsor naming. |
| `club_permanent_alias` | character | Permanent club alias independent of sponsor naming. |
| `address` | character | Street address. |
| `website` | character | Official website URL. |
| `tickets_url` | character | Ticketing URL. |
| `twitter_account` | character | Twitter / X handle. |
| `venue_code` | character | Code of the venue the club or game plays at (Utf8 join key). |
| `city` | character | City the club is based in. |
| `president` | character | Club president. |
| `phone` | character | Contact phone number. |
| `images_crest` | character | URL of the club crest image. |
| `country_code` | character | ISO country code. |
| `country_name` | character | Country name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_competitions` / `euroleagueCompetitions`

| col_name | type | description |
|---|---|---|
| `name` | character | Display name. |
| `code` | character | EuroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_game_boxscore` / `euroleagueGameBoxscore`

| col_name | type | description |
|---|---|---|
| `row_type` | character | Row kind: player, team (team-only rebounds) or total (side totals). |
| `team_name` | character | Club display name. |
| `coach` | character | Head coach name. |
| `attendance` | character | Attendance, as reported by the box score (repeated on every row). |
| `referees` | character | Referees of the game, comma-separated SURNAME, GIVEN NAME (repeated on every row). |
| `by_quarter_q1` | integer | Points the row's team scored in quarter 1 (from the box score's ByQuarter block). |
| `by_quarter_q2` | integer | Points the row's team scored in quarter 2 (from the box score's ByQuarter block). |
| `by_quarter_q3` | integer | Points the row's team scored in quarter 3 (from the box score's ByQuarter block). |
| `by_quarter_q4` | integer | Points the row's team scored in quarter 4 (from the box score's ByQuarter block). |
| `end_of_quarter_q1` | integer | Score of the row's team at the end of quarter 1 (cumulative; from the box score's EndOfQuarter block). |
| `end_of_quarter_q2` | integer | Score of the row's team at the end of quarter 2 (cumulative; from the box score's EndOfQuarter block). |
| `end_of_quarter_q3` | integer | Score of the row's team at the end of quarter 3 (cumulative; from the box score's EndOfQuarter block). |
| `end_of_quarter_q4` | integer | Score of the row's team at the end of quarter 4 (cumulative; from the box score's EndOfQuarter block). |
| `player_id` | character | EuroLeague player code (Utf8 join key; space padding stripped; blank on team rows). |
| `is_starter` | integer | Whether the player started (1 / 0). |
| `is_playing` | integer | Whether the player appeared in the game (1 / 0). |
| `team` | character | EuroLeague club code of the team (Utf8 join key; space padding stripped). |
| `dorsal` | character | Jersey number as displayed. |
| `player` | character | Player display name (SURNAME, GIVEN NAME). |
| `minutes` | character | Minutes played (mm:ss). |
| `points` | integer | Points. |
| `field_goals_made2` | integer | Two-point field goals made. |
| `field_goals_attempted2` | integer | Two-point field goals attempted. |
| `field_goals_made3` | integer | Three-point field goals made. |
| `field_goals_attempted3` | integer | Three-point field goals attempted. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `total_rebounds` | integer | Total rebounds. |
| `assistances` | integer | Assists. |
| `steals` | integer | Steals. |
| `turnovers` | integer | Turnovers. |
| `blocks_favour` | integer | Blocks made. |
| `blocks_against` | integer | Shots blocked by the opponent. |
| `fouls_commited` | integer | Personal fouls committed. |
| `fouls_received` | integer | Fouls drawn. |
| `valuation` | integer | Performance index rating (PIR). |
| `plusminus` | integer | Plus/minus. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_game_header` / `euroleagueGameHeader`

| col_name | type | description |
|---|---|---|
| `live` | logical | Whether the game is in progress. |
| `round` | integer | Round number (Int64, as the v2 rounds and games routes carry it). |
| `date` | character | Game date (venue local, dd/mm/yyyy). |
| `hour` | character | Scheduled tip-off time (venue local, HH:MM). |
| `stadium` | character | Venue name. |
| `capacity` | character | Capacity as reported by the API (equals the box score's attendance on the captured game; semantics unverified). |
| `team_a` | character | Display name of team A (= the home side, measured on one game). |
| `team_b` | character | Display name of team B (= the away side, measured on one game). |
| `code_team_a` | character | EuroLeague club code of team A (= the home side, measured on one game); Utf8 join key. |
| `tv_code_a` | character | Three-letter broadcast abbreviation of team A. |
| `code_team_b` | character | EuroLeague club code of team B (= the away side, measured on one game); Utf8 join key. |
| `tv_code_b` | character | Three-letter broadcast abbreviation of team B. |
| `im_a` | character | Crest image file name of team A. |
| `im_b` | character | Crest image file name of team B. |
| `score_a` | character | Score of team A (= the home side, measured on one game). |
| `score_b` | character | Score of team B (= the away side, measured on one game). |
| `coach_a` | character | Head coach of team A. |
| `coach_b` | character | Head coach of team B. |
| `game_time` | character | Elapsed game time (mm:ss). |
| `remaining_partial_time` | character | Time remaining in the current period (mm:ss). |
| `wid` | character | Live-feed widget identifier of the game. |
| `quarter` | character | Current period of the game. |
| `foults_a` | character | Team fouls of team A in the current period (sic: the API spells it this way). |
| `foults_b` | character | Team fouls of team B in the current period (sic: the API spells it this way). |
| `timeouts_a` | character | Timeouts used by team A. |
| `timeouts_b` | character | Timeouts used by team B. |
| `score_quarter1_a` | integer | Score of team A at the end of quarter 1 (cumulative). |
| `score_quarter2_a` | integer | Score of team A at the end of quarter 2 (cumulative). |
| `score_quarter3_a` | integer | Score of team A at the end of quarter 3 (cumulative). |
| `score_quarter4_a` | integer | Score of team A at the end of quarter 4 (cumulative). |
| `score_extra_time_a` | integer | Points scored by team A in overtime (0 when none). |
| `score_quarter1_b` | integer | Score of team B at the end of quarter 1 (cumulative). |
| `score_quarter2_b` | integer | Score of team B at the end of quarter 2 (cumulative). |
| `score_quarter3_b` | integer | Score of team B at the end of quarter 3 (cumulative). |
| `score_quarter4_b` | integer | Score of team B at the end of quarter 4 (cumulative). |
| `score_extra_time_b` | integer | Points scored by team B in overtime (0 when none). |
| `phase` | character | Phase name (Regular Season, Playoffs, ...). |
| `phase_reduced_name` | character | Short phase name. |
| `competition` | character | Competition name. |
| `competition_reduced_name` | character | Short competition name. |
| `pcom` | character | Competition code of the live feed (E = EuroLeague, U = EuroCup). |
| `referee1` | character | First referee. |
| `referee2` | character | Second referee. |
| `referee3` | character | Third referee. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_game_pbp` / `euroleagueGamePbp`

| col_name | type | description |
|---|---|---|
| `quarter` | integer | Period of the play: 1-4, then 5, 6, ... for each overtime period. |
| `team_a` | character | Display name of team A (= the home side, measured on one game). |
| `team_b` | character | Display name of team B (= the away side, measured on one game). |
| `code_team_a` | character | EuroLeague club code of team A (= the home side, measured on one game); Utf8 join key. |
| `code_team_b` | character | EuroLeague club code of team B (= the away side, measured on one game); Utf8 join key. |
| `type` | integer | Play type (engine integer). |
| `numberofplay` | integer | Sequence number of the play within the game. |
| `codeteam` | character | EuroLeague club code of the team on the play (Utf8 join key; blank on administrative plays). |
| `player_id` | character | EuroLeague player code (Utf8 join key; space padding stripped; blank on team rows). |
| `playtype` | character | Play type code (BP = begin period, 2FGM, 3FGA, FTM, AS = assist, TO, RV, CM, ...). |
| `player` | character | Player display name (SURNAME, GIVEN NAME). |
| `team` | character | Display name of the team on the play (null on administrative plays). |
| `dorsal` | character | Jersey number as displayed. |
| `minute` | integer | Game minute of the event (1-based; 41+ in overtime). |
| `markertime` | character | Clock exactly as the feed prints it. EuroCup up to 2014-15 freezes its minute after the first period (10:ss), and a play on the exact minute reads one minute too high up to 2015-16 and now and then since. Use clock. |
| `points_a` | integer | Running score of team A (= the home side, measured on one game) after the event. |
| `points_b` | integer | Running score of team B (= the away side, measured on one game) after the event. |
| `comment` | character | Free-text annotation of the play. |
| `playinfo` | character | Play description. |
| `clock` | character | Time left in the period (mm:ss), with the minute read from minute. Null where the feed does not settle it: rows without a time (BP, EP, EG, ND), a play on the exact minute that its neighbors do not place, and games recorded without seconds (every game sampled up to 2010-11). It is the time the scorer recorded: where that clock stood still or plays were entered late, many plays share one second. The box scores of 2011-12 to 2015-16 keep the misprinted minute, so time on court rebuilt from clock can differ from them. |
| `clock_seconds` | integer | clock in seconds. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_game_points` / `euroleagueGamePoints`

| col_name | type | description |
|---|---|---|
| `num_anot` | integer | Sequence number of the scoring annotation within the game. |
| `team` | character | EuroLeague club code of the team (Utf8 join key; space padding stripped). |
| `id_player` | character | EuroLeague player code (Utf8 join key; space padding stripped). |
| `player` | character | Player display name (SURNAME, GIVEN NAME). |
| `id_action` | character | Shot type code: 2FGM / 2FGA / 3FGM / 3FGA (made / attempted field goal) or FTM (made free throw). |
| `action` | character | Shot type label (Two Pointer, Three Pointer, Free Throw In, ...). |
| `points` | integer | Points the shot is worth (1, 2 or 3). |
| `coord_x` | integer | Shot x in integer centimeters from the hoop, signed left/right of it (-683 to 696 cm measured): both teams are mapped onto one basket; 3-point zone H is x \< 0 and I is x \> 0; which sideline is positive (from the shooter's view or from the scorer's table) is UNVERIFIED from the data alone. Made free throws (FTM) carry the -1 sentinel. |
| `coord_y` | integer | Shot y in integer centimeters from the hoop, growing away from the baseline toward the court (-6 to 865 cm measured; 3FG rows at 414-865): both teams are mapped onto one basket, negative y is behind the hoop. Made free throws (FTM) carry the -1 sentinel. |
| `zone` | character | Court zone letter: A rim, B/C close left/right, D/E mid, F/G long two, H/I three; blank on free throws. |
| `fastbreak` | character | Whether a made shot came on a fast break (0 / 1 as a string). A miss is always 0. |
| `second_chance` | character | Whether a made shot was a second-chance one (0 / 1 as a string). A miss is always 0. |
| `points_off_turnover` | character | Whether a made shot came off a turnover (0 / 1 as a string). A miss is always 0. |
| `minute` | integer | Game minute of the event (1-based; 41+ in overtime). |
| `console` | character | Game clock at the event (mm:ss remaining in the period). |
| `points_a` | integer | Running score of team A (= the home side, measured on one game) after the event. |
| `points_b` | integer | Running score of team B (= the away side, measured on one game) after the event. |
| `utc` | character | UTC timestamp of the event (yyyymmddHHMMSS). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_game_report` / `euroleagueGameReport`

| col_name | type | description |
|---|---|---|
| `game_code` | character | Game number within the season (1-based; Utf8 join key). |
| `round` | integer | Round number within the season. |
| `round_alias` | character | Short alias of the round. |
| `round_name` | character | Display name of the round. |
| `played` | logical | Whether the game has been played. |
| `date` | character | Scheduled tip-off (ISO 8601, venue local time). |
| `confirmed_date` | logical | Whether the game date is confirmed. |
| `confirmed_hour` | logical | Whether the tip-off time is confirmed. |
| `local_time_zone` | integer | UTC offset of the venue, in hours. |
| `local_date` | character | Scheduled tip-off in venue local time (ISO 8601). |
| `utc_date` | character | Scheduled tip-off in UTC (ISO 8601). |
| `local_last5_form` | character | Home side: results of the last five games, oldest first (W / L), JSON-encoded. |
| `road_last5_form` | character | Away side: results of the last five games, oldest first (W / L), JSON-encoded. |
| `season_name` | character | Season: display name. |
| `season_code` | character | Season code: competition code + start year, e.g. E2025 for 2025-26 (Utf8 join key). |
| `season_alias` | character | Season: short display alias. |
| `season_competition_code` | character | Season: competition code (E = EuroLeague, U = EuroCup; Utf8 join key). |
| `season_year` | integer | Season: start year of the season. |
| `season_start_date` | character | Season: start date (ISO 8601). |
| `group_id` | character | Group: provider identifier for the entity (Utf8 join key). |
| `group_order` | integer | Group: display order within the roster. |
| `group_name` | character | Group: display name. |
| `group_raw_name` | character | Group: group name as stored by the engine. |
| `phase_type_code` | character | Phase type code (RS = regular season, PO = playoffs, ...). |
| `phase_type_alias` | character | Phase type: short display alias. |
| `phase_type_name` | character | Phase type: display name. |
| `phase_type_is_group_phase` | logical | Phase type: whether the phase is played in groups. |
| `local_club_code` | character | Home side: club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `local_club_name` | character | Home side: club: display name. |
| `local_club_abbreviated_name` | character | Home side: club: abbreviated display name. |
| `local_club_editorial_name` | character | Home side: club: editorial (long-form) display name. |
| `local_club_tv_code` | character | Home side: club: three-letter broadcast abbreviation of the club. |
| `local_club_is_virtual` | logical | Home side: club: whether the club is a placeholder rather than a real club. |
| `local_club_images_crest` | character | Home side: club: URL of the club crest image. |
| `local_score` | integer | Home side: final score of the side. |
| `local_standings_score` | integer | Home side: score of the side as counted for the standings. |
| `road_club_code` | character | Away side: club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `road_club_name` | character | Away side: club: display name. |
| `road_club_abbreviated_name` | character | Away side: club: abbreviated display name. |
| `road_club_editorial_name` | character | Away side: club: editorial (long-form) display name. |
| `road_club_tv_code` | character | Away side: club: three-letter broadcast abbreviation of the club. |
| `road_club_is_virtual` | logical | Away side: club: whether the club is a placeholder rather than a real club. |
| `road_club_images_crest` | character | Away side: club: URL of the club crest image. |
| `road_score` | integer | Away side: final score of the side. |
| `road_standings_score` | integer | Away side: score of the side as counted for the standings. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_game_stats` / `euroleagueGameStats`

| col_name | type | description |
|---|---|---|
| `local_coach_code` | character | Home side: head coach code (Utf8 join key). |
| `local_coach_name` | character | Home side: head coach name. |
| `local_players` | character | Home side: per-player box-score rows for the side, JSON-encoded. |
| `local_team_time_played` | numeric | Home side: team-only (not attributed to a player): seconds played. |
| `local_team_valuation` | numeric | Home side: team-only (not attributed to a player): performance index rating (PIR). |
| `local_team_points` | numeric | Home side: team-only (not attributed to a player): points. |
| `local_team_field_goals_made2` | numeric | Home side: team-only (not attributed to a player): two-point field goals made. |
| `local_team_field_goals_attempted2` | numeric | Home side: team-only (not attributed to a player): two-point field goals attempted. |
| `local_team_field_goals_made3` | numeric | Home side: team-only (not attributed to a player): three-point field goals made. |
| `local_team_field_goals_attempted3` | numeric | Home side: team-only (not attributed to a player): three-point field goals attempted. |
| `local_team_free_throws_made` | numeric | Home side: team-only (not attributed to a player): free throws made. |
| `local_team_free_throws_attempted` | numeric | Home side: team-only (not attributed to a player): free throws attempted. |
| `local_team_field_goals_made_total` | numeric | Home side: team-only (not attributed to a player): field goals made. |
| `local_team_field_goals_attempted_total` | numeric | Home side: team-only (not attributed to a player): field goals attempted. |
| `local_team_accuracy_made` | numeric | Home side: team-only (not attributed to a player): shots made (accuracy numerator). |
| `local_team_accuracy_attempted` | numeric | Home side: team-only (not attributed to a player): shots attempted (accuracy denominator). |
| `local_team_total_rebounds` | numeric | Home side: team-only (not attributed to a player): total rebounds. |
| `local_team_defensive_rebounds` | numeric | Home side: team-only (not attributed to a player): defensive rebounds. |
| `local_team_offensive_rebounds` | numeric | Home side: team-only (not attributed to a player): offensive rebounds. |
| `local_team_assistances` | numeric | Home side: team-only (not attributed to a player): assists. |
| `local_team_steals` | numeric | Home side: team-only (not attributed to a player): steals. |
| `local_team_turnovers` | numeric | Home side: team-only (not attributed to a player): turnovers. |
| `local_team_blocks_favour` | numeric | Home side: team-only (not attributed to a player): blocks made. |
| `local_team_blocks_against` | numeric | Home side: team-only (not attributed to a player): shots blocked by the opponent. |
| `local_team_fouls_commited` | numeric | Home side: team-only (not attributed to a player): personal fouls committed. |
| `local_team_fouls_received` | numeric | Home side: team-only (not attributed to a player): fouls drawn. |
| `local_team_plus_minus` | numeric | Home side: team-only (not attributed to a player): plus/minus. |
| `local_total_time_played` | numeric | Home side: totals: seconds played. |
| `local_total_valuation` | numeric | Home side: totals: performance index rating (PIR). |
| `local_total_points` | numeric | Home side: totals: points. |
| `local_total_field_goals_made2` | numeric | Home side: totals: two-point field goals made. |
| `local_total_field_goals_attempted2` | numeric | Home side: totals: two-point field goals attempted. |
| `local_total_field_goals_made3` | numeric | Home side: totals: three-point field goals made. |
| `local_total_field_goals_attempted3` | numeric | Home side: totals: three-point field goals attempted. |
| `local_total_free_throws_made` | numeric | Home side: totals: free throws made. |
| `local_total_free_throws_attempted` | numeric | Home side: totals: free throws attempted. |
| `local_total_field_goals_made_total` | numeric | Home side: totals: field goals made. |
| `local_total_field_goals_attempted_total` | numeric | Home side: totals: field goals attempted. |
| `local_total_accuracy_made` | numeric | Home side: totals: shots made (accuracy numerator). |
| `local_total_accuracy_attempted` | numeric | Home side: totals: shots attempted (accuracy denominator). |
| `local_total_total_rebounds` | numeric | Home side: totals: total rebounds. |
| `local_total_defensive_rebounds` | numeric | Home side: totals: defensive rebounds. |
| `local_total_offensive_rebounds` | numeric | Home side: totals: offensive rebounds. |
| `local_total_assistances` | numeric | Home side: totals: assists. |
| `local_total_steals` | numeric | Home side: totals: steals. |
| `local_total_turnovers` | numeric | Home side: totals: turnovers. |
| `local_total_blocks_favour` | numeric | Home side: totals: blocks made. |
| `local_total_blocks_against` | numeric | Home side: totals: shots blocked by the opponent. |
| `local_total_fouls_commited` | numeric | Home side: totals: personal fouls committed. |
| `local_total_fouls_received` | numeric | Home side: totals: fouls drawn. |
| `local_total_plus_minus` | numeric | Home side: totals: plus/minus. |
| `road_coach_code` | character | Away side: head coach code (Utf8 join key). |
| `road_coach_name` | character | Away side: head coach name. |
| `road_players` | character | Away side: per-player box-score rows for the side, JSON-encoded. |
| `road_team_time_played` | numeric | Away side: team-only (not attributed to a player): seconds played. |
| `road_team_valuation` | numeric | Away side: team-only (not attributed to a player): performance index rating (PIR). |
| `road_team_points` | numeric | Away side: team-only (not attributed to a player): points. |
| `road_team_field_goals_made2` | numeric | Away side: team-only (not attributed to a player): two-point field goals made. |
| `road_team_field_goals_attempted2` | numeric | Away side: team-only (not attributed to a player): two-point field goals attempted. |
| `road_team_field_goals_made3` | numeric | Away side: team-only (not attributed to a player): three-point field goals made. |
| `road_team_field_goals_attempted3` | numeric | Away side: team-only (not attributed to a player): three-point field goals attempted. |
| `road_team_free_throws_made` | numeric | Away side: team-only (not attributed to a player): free throws made. |
| `road_team_free_throws_attempted` | numeric | Away side: team-only (not attributed to a player): free throws attempted. |
| `road_team_field_goals_made_total` | numeric | Away side: team-only (not attributed to a player): field goals made. |
| `road_team_field_goals_attempted_total` | numeric | Away side: team-only (not attributed to a player): field goals attempted. |
| `road_team_accuracy_made` | numeric | Away side: team-only (not attributed to a player): shots made (accuracy numerator). |
| `road_team_accuracy_attempted` | numeric | Away side: team-only (not attributed to a player): shots attempted (accuracy denominator). |
| `road_team_total_rebounds` | numeric | Away side: team-only (not attributed to a player): total rebounds. |
| `road_team_defensive_rebounds` | numeric | Away side: team-only (not attributed to a player): defensive rebounds. |
| `road_team_offensive_rebounds` | numeric | Away side: team-only (not attributed to a player): offensive rebounds. |
| `road_team_assistances` | numeric | Away side: team-only (not attributed to a player): assists. |
| `road_team_steals` | numeric | Away side: team-only (not attributed to a player): steals. |
| `road_team_turnovers` | numeric | Away side: team-only (not attributed to a player): turnovers. |
| `road_team_blocks_favour` | numeric | Away side: team-only (not attributed to a player): blocks made. |
| `road_team_blocks_against` | numeric | Away side: team-only (not attributed to a player): shots blocked by the opponent. |
| `road_team_fouls_commited` | numeric | Away side: team-only (not attributed to a player): personal fouls committed. |
| `road_team_fouls_received` | numeric | Away side: team-only (not attributed to a player): fouls drawn. |
| `road_team_plus_minus` | numeric | Away side: team-only (not attributed to a player): plus/minus. |
| `road_total_time_played` | numeric | Away side: totals: seconds played. |
| `road_total_valuation` | numeric | Away side: totals: performance index rating (PIR). |
| `road_total_points` | numeric | Away side: totals: points. |
| `road_total_field_goals_made2` | numeric | Away side: totals: two-point field goals made. |
| `road_total_field_goals_attempted2` | numeric | Away side: totals: two-point field goals attempted. |
| `road_total_field_goals_made3` | numeric | Away side: totals: three-point field goals made. |
| `road_total_field_goals_attempted3` | numeric | Away side: totals: three-point field goals attempted. |
| `road_total_free_throws_made` | numeric | Away side: totals: free throws made. |
| `road_total_free_throws_attempted` | numeric | Away side: totals: free throws attempted. |
| `road_total_field_goals_made_total` | numeric | Away side: totals: field goals made. |
| `road_total_field_goals_attempted_total` | numeric | Away side: totals: field goals attempted. |
| `road_total_accuracy_made` | numeric | Away side: totals: shots made (accuracy numerator). |
| `road_total_accuracy_attempted` | numeric | Away side: totals: shots attempted (accuracy denominator). |
| `road_total_total_rebounds` | numeric | Away side: totals: total rebounds. |
| `road_total_defensive_rebounds` | numeric | Away side: totals: defensive rebounds. |
| `road_total_offensive_rebounds` | numeric | Away side: totals: offensive rebounds. |
| `road_total_assistances` | numeric | Away side: totals: assists. |
| `road_total_steals` | numeric | Away side: totals: steals. |
| `road_total_turnovers` | numeric | Away side: totals: turnovers. |
| `road_total_blocks_favour` | numeric | Away side: totals: blocks made. |
| `road_total_blocks_against` | numeric | Away side: totals: shots blocked by the opponent. |
| `road_total_fouls_commited` | numeric | Away side: totals: personal fouls committed. |
| `road_total_fouls_received` | numeric | Away side: totals: fouls drawn. |
| `road_total_plus_minus` | numeric | Away side: totals: plus/minus. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_games` / `euroleagueGames`

| col_name | type | description |
|---|---|---|
| `id` | character | Provider identifier for the entity (Utf8 join key). |
| `identifier` | character | Season-qualified game identifier, e.g. E2025_1. |
| `game_code` | character | Game number within the season (1-based; Utf8 join key). |
| `round` | integer | Round number within the season. |
| `round_alias` | character | Short alias of the round. |
| `round_name` | character | Display name of the round. |
| `played` | logical | Whether the game has been played. |
| `date` | character | Scheduled tip-off (ISO 8601, venue local time). |
| `confirmed_date` | logical | Whether the game date is confirmed. |
| `confirmed_hour` | logical | Whether the tip-off time is confirmed. |
| `local_time_zone` | integer | UTC offset of the venue, in hours. |
| `local_date` | character | Scheduled tip-off in venue local time (ISO 8601). |
| `utc_date` | character | Scheduled tip-off in UTC (ISO 8601). |
| `audience` | integer | Attendance. |
| `audience_confirmed` | logical | Whether the attendance figure is confirmed. |
| `social_feed` | character | Social-media hashtag or feed tag for the game. |
| `operations_code` | character | Engine operations code of the game. |
| `referee4` | character | Fourth referee (null unless a fourth official is assigned). |
| `is_neutral_venue` | logical | Whether the game is played at a neutral venue. |
| `game_status` | character | Game status (scheduled, live, result). |
| `season_name` | character | Season: display name. |
| `season_code` | character | Season code: competition code + start year, e.g. E2025 for 2025-26 (Utf8 join key). |
| `season_alias` | character | Season: short display alias. |
| `season_competition_code` | character | Season: competition code (E = EuroLeague, U = EuroCup; Utf8 join key). |
| `season_year` | integer | Season: start year of the season. |
| `season_start_date` | character | Season: start date (ISO 8601). |
| `group_id` | character | Group: provider identifier for the entity (Utf8 join key). |
| `group_order` | integer | Group: display order within the roster. |
| `group_name` | character | Group: display name. |
| `group_raw_name` | character | Group: group name as stored by the engine. |
| `phase_type_code` | character | Phase type code (RS = regular season, PO = playoffs, ...). |
| `phase_type_alias` | character | Phase type: short display alias. |
| `phase_type_name` | character | Phase type: display name. |
| `phase_type_is_group_phase` | logical | Phase type: whether the phase is played in groups. |
| `local_club_code` | character | Home side: club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `local_club_name` | character | Home side: club: display name. |
| `local_club_abbreviated_name` | character | Home side: club: abbreviated display name. |
| `local_club_editorial_name` | character | Home side: club: editorial (long-form) display name. |
| `local_club_tv_code` | character | Home side: club: three-letter broadcast abbreviation of the club. |
| `local_club_is_virtual` | logical | Home side: club: whether the club is a placeholder rather than a real club. |
| `local_club_images_crest` | character | Home side: club: URL of the club crest image. |
| `local_score` | integer | Home side: final score of the side. |
| `local_standings_score` | integer | Home side: score of the side as counted for the standings. |
| `local_partials_partials1` | integer | Home side: quarter scores: points scored in the 1st quarter. |
| `local_partials_partials2` | integer | Home side: quarter scores: points scored in the 2nd quarter. |
| `local_partials_partials3` | integer | Home side: quarter scores: points scored in the 3rd quarter. |
| `local_partials_partials4` | integer | Home side: quarter scores: points scored in the 4th quarter. |
| `road_club_code` | character | Away side: club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `road_club_name` | character | Away side: club: display name. |
| `road_club_abbreviated_name` | character | Away side: club: abbreviated display name. |
| `road_club_editorial_name` | character | Away side: club: editorial (long-form) display name. |
| `road_club_tv_code` | character | Away side: club: three-letter broadcast abbreviation of the club. |
| `road_club_is_virtual` | logical | Away side: club: whether the club is a placeholder rather than a real club. |
| `road_club_images_crest` | character | Away side: club: URL of the club crest image. |
| `road_score` | integer | Away side: final score of the side. |
| `road_standings_score` | integer | Away side: score of the side as counted for the standings. |
| `road_partials_partials1` | integer | Away side: quarter scores: points scored in the 1st quarter. |
| `road_partials_partials2` | integer | Away side: quarter scores: points scored in the 2nd quarter. |
| `road_partials_partials3` | integer | Away side: quarter scores: points scored in the 3rd quarter. |
| `road_partials_partials4` | integer | Away side: quarter scores: points scored in the 4th quarter. |
| `referee1_code` | character | First referee: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `referee1_name` | character | First referee: display name. |
| `referee1_alias` | character | First referee: short display alias. |
| `referee1_country_code` | character | First referee: ISO country code. |
| `referee1_country_name` | character | First referee: country name. |
| `referee1_images_vertical_small` | character | First referee: URL of the small portrait image. |
| `referee1_active` | logical | First referee: whether the record is currently active. |
| `referee2_code` | character | Second referee: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `referee2_name` | character | Second referee: display name. |
| `referee2_alias` | character | Second referee: short display alias. |
| `referee2_country_code` | character | Second referee: ISO country code. |
| `referee2_country_name` | character | Second referee: country name. |
| `referee2_images_vertical_small` | character | Second referee: URL of the small portrait image. |
| `referee2_active` | logical | Second referee: whether the record is currently active. |
| `referee3_code` | character | Third referee: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `referee3_name` | character | Third referee: display name. |
| `referee3_alias` | character | Third referee: short display alias. |
| `referee3_country_code` | character | Third referee: ISO country code. |
| `referee3_country_name` | character | Third referee: country name. |
| `referee3_images_vertical_small` | character | Third referee: URL of the small portrait image. |
| `referee3_active` | logical | Third referee: whether the record is currently active. |
| `venue_name` | character | Venue: display name. |
| `venue_code` | character | Code of the venue the club or game plays at (Utf8 join key). |
| `venue_capacity` | integer | Venue: seating capacity of the venue. |
| `venue_address` | character | Venue: street address. |
| `venue_images_medium` | character | Venue: URL of the medium-size venue image. |
| `venue_active` | logical | Venue: whether the record is currently active. |
| `venue_notes` | character | Venue: venue notes. |
| `winner_code` | character | Winning club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `winner_name` | character | Winning club: display name. |
| `winner_abbreviated_name` | character | Winning club: abbreviated display name. |
| `winner_editorial_name` | character | Winning club: editorial (long-form) display name. |
| `winner_tv_code` | character | Winning club: three-letter broadcast abbreviation of the club. |
| `winner_is_virtual` | logical | Winning club: whether the club is a placeholder rather than a real club. |
| `winner_images_crest` | character | Winning club: URL of the club crest image. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_people` / `euroleaguePeople`

| col_name | type | description |
|---|---|---|
| `type` | character | Person type code (J = player, E = coach, ...). |
| `type_name` | character | Person type name. |
| `active` | logical | Whether the record is currently active. |
| `start_date` | character | Start date (ISO 8601). |
| `end_date` | character | End date (ISO 8601). |
| `order` | integer | Display order within the roster. |
| `dorsal` | character | Jersey number as displayed. |
| `dorsal_raw` | character | Jersey number as stored by the engine. |
| `position` | integer | Position code of the player (engine integer). |
| `position_name` | character | Position name of the player. |
| `last_team` | character | Previous club of the person. |
| `external_id` | character | External (statistics-provider) identifier of the person (Utf8 join key). |
| `person_code` | character | Person: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `person_name` | character | Person: display name. |
| `person_alias` | character | Person: short display alias. |
| `person_alias_raw` | character | Person: short alias as stored by the engine. |
| `person_passport_name` | character | Person: given name as on the passport. |
| `person_passport_surname` | character | Person: surname as on the passport. |
| `person_jersey_name` | character | Person: name printed on the jersey. |
| `person_abbreviated_name` | character | Person: abbreviated display name. |
| `person_country_code` | character | Person: ISO country code. |
| `person_country_name` | character | Person: country name. |
| `person_height` | integer | Person: height in centimeters. |
| `person_weight` | integer | Person: weight in kilograms. |
| `person_birth_date` | character | Person: date of birth (ISO 8601). |
| `person_birth_country_code` | character | Person: birth country: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `person_birth_country_name` | character | Person: birth country: display name. |
| `person_twitter_account` | character | Person: twitter / X handle. |
| `person_instagram_account` | character | Person: instagram handle. |
| `person_facebook_account` | character | Person: facebook handle. |
| `person_is_referee` | logical | Person: whether the person is a referee. |
| `club_code` | character | Club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `club_name` | character | Club: display name. |
| `club_abbreviated_name` | character | Club: abbreviated display name. |
| `club_editorial_name` | character | Club: editorial (long-form) display name. |
| `club_tv_code` | character | Club: three-letter broadcast abbreviation of the club. |
| `club_is_virtual` | logical | Club: whether the club is a placeholder rather than a real club. |
| `club_images_crest` | character | Club: URL of the club crest image. |
| `season_name` | character | Season: display name. |
| `season_code` | character | Season code: competition code + start year, e.g. E2025 for 2025-26 (Utf8 join key). |
| `season_alias` | character | Season: short display alias. |
| `season_competition_code` | character | Season: competition code (E = EuroLeague, U = EuroCup; Utf8 join key). |
| `season_year` | integer | Season: start year of the season. |
| `season_start_date` | character | Season: start date (ISO 8601). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_player_stats` / `euroleaguePlayerStats`

With `{ parsed: true }`: a single table, whose columns depend on `mode` (one set per value below).

**When `mode` is `traditional`**

| col_name | type | description |
|---|---|---|
| `player_ranking` | integer | Rank of the player on the requested statistic mode. |
| `games_played` | numeric | Games played. |
| `games_started` | numeric | Games started. |
| `minutes_played` | numeric | Minutes played. |
| `points_scored` | numeric | Points scored. |
| `two_pointers_made` | numeric | Two-point field goals made. |
| `two_pointers_attempted` | numeric | Two-point field goals attempted. |
| `two_pointers_percentage` | character | Two-point field-goal percentage, formatted. |
| `three_pointers_made` | numeric | Three-point field goals made. |
| `three_pointers_attempted` | numeric | Three-point field goals attempted. |
| `three_pointers_percentage` | character | Three-point field-goal percentage, formatted. |
| `free_throws_made` | numeric | Free throws made. |
| `free_throws_attempted` | numeric | Free throws attempted. |
| `free_throws_percentage` | character | Free-throw percentage, formatted. |
| `offensive_rebounds` | numeric | Offensive rebounds. |
| `defensive_rebounds` | numeric | Defensive rebounds. |
| `total_rebounds` | numeric | Total rebounds. |
| `assists` | numeric | Assists. |
| `steals` | numeric | Steals. |
| `turnovers` | numeric | Turnovers. |
| `blocks` | numeric | Blocks made. |
| `blocks_against` | numeric | Shots blocked by the opponent. |
| `fouls_commited` | numeric | Personal fouls committed. |
| `fouls_drawn` | numeric | Fouls drawn. |
| `pir` | numeric | Performance index rating (PIR). |
| `player_code` | character | Player: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `player_name` | character | Player: display name. |
| `player_age` | integer | Age of the player in years. |
| `player_image_url` | character | Player: URL of the image. |
| `player_team_code` | character | Player: euroLeague club code (Utf8 join key). |
| `player_team_tv_codes` | character | Player: three-letter broadcast abbreviation(s) of the club. |
| `player_team_name` | character | Player: club display name. |
| `player_team_image_url` | character | Player: URL of the club crest image. |

**When `mode` is `advanced`**

| col_name | type | description |
|---|---|---|
| `player_ranking` | integer | Rank of the player on the requested statistic mode. |
| `games_played` | numeric | Games played. |
| `minutes_played` | numeric | Minutes played. |
| `effective_field_goal_percentage` | character | Effective field-goal percentage, formatted. |
| `true_shooting_percentage` | character | True shooting percentage, formatted. |
| `offensive_rebounds_percentage` | character | Offensive rebound percentage, formatted. |
| `defensive_rebounds_percentage` | character | Defensive rebound percentage, formatted. |
| `rebounds_percentage` | character | Total rebound percentage, formatted. |
| `assists_to_turnovers_ratio` | numeric | Assist-to-turnover ratio. |
| `assists_ratio` | character | Assist ratio (assists per 100 possessions used), formatted. |
| `turnovers_ratio` | character | Turnover ratio (turnovers per 100 possessions used), formatted. |
| `two_point_attempts_ratio` | character | Share of field-goal attempts that are two-pointers, formatted. |
| `three_point_attempts_ratio` | character | Share of field-goal attempts that are three-pointers, formatted. |
| `free_throws_rate` | character | Free-throw rate (free-throw attempts per field-goal attempt), formatted. |
| `possesions` | numeric | Possessions (sic: the API spells it this way). |
| `player_code` | character | Player: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `player_name` | character | Player: display name. |
| `player_age` | integer | Age of the player in years. |
| `player_image_url` | character | Player: URL of the image. |
| `player_team_code` | character | Player: euroLeague club code (Utf8 join key). |
| `player_team_tv_codes` | character | Player: three-letter broadcast abbreviation(s) of the club. |
| `player_team_name` | character | Player: club display name. |
| `player_team_image_url` | character | Player: URL of the club crest image. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_rounds` / `euroleagueRounds`

| col_name | type | description |
|---|---|---|
| `season_code` | character | Season code: competition code + start year, e.g. E2025 for 2025-26 (Utf8 join key). |
| `phase_type_code` | character | Phase type code (RS = regular season, PO = playoffs, ...). |
| `round` | integer | Round number within the season. |
| `index` | integer | Ordinal position of the round within the season. |
| `name` | character | Display name. |
| `min_game_start_date` | character | Earliest game start in the round (ISO 8601). |
| `max_game_start_date` | character | Latest game start in the round (ISO 8601). |
| `dates_formmated` | character | Human-readable date range of the round (sic: the API spells it this way). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_seasons` / `euroleagueSeasons`

| col_name | type | description |
|---|---|---|
| `name` | character | Display name. |
| `code` | character | EuroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `alias` | character | Short display alias. |
| `competition_code` | character | Competition code (E = EuroLeague, U = EuroCup; Utf8 join key). |
| `year` | integer | Start year of the season. |
| `start_date` | character | Start date (ISO 8601). |
| `activation_date` | character | Date the season was activated in the engine (ISO 8601). |
| `end_date` | character | End date (ISO 8601). |
| `winner` | character | Winning club of the season (null while in progress). |
| `winner_code` | character | Winning club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `winner_name` | character | Winning club: display name. |
| `winner_abbreviated_name` | character | Winning club: abbreviated display name. |
| `winner_editorial_name` | character | Winning club: editorial (long-form) display name. |
| `winner_tv_code` | character | Winning club: three-letter broadcast abbreviation of the club. |
| `winner_is_virtual` | logical | Winning club: whether the club is a placeholder rather than a real club. |
| `winner_images_crest` | character | Winning club: URL of the club crest image. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_standings` / `euroleagueStandings`

With `{ parsed: true }`: a single table, whose columns depend on `kind` (one set per value below).

**When `kind` is `basicstandings`**

| col_name | type | description |
|---|---|---|
| `position` | integer | Position code of the player (engine integer). |
| `position_change` | character | Movement since the previous round (Up, Down, Equal). |
| `games_played` | integer | Games played. |
| `games_won` | integer | Games won. |
| `games_lost` | integer | Games lost. |
| `qualified` | logical | Whether the team has clinched qualification for the next phase. |
| `win_percentage` | character | Win percentage, formatted (e.g. 100%). |
| `points_difference` | character | Points for minus points against, signed and formatted (e.g. +19). |
| `points_for` | integer | Points scored. |
| `points_against` | integer | Points conceded. |
| `home_record` | character | Home win-loss record (W-L). |
| `away_record` | character | Away win-loss record (W-L). |
| `neutral_record` | character | Neutral-venue win-loss record (W-L). |
| `overtime_record` | character | Overtime win-loss record (W-L). |
| `last_ten_record` | character | Win-loss record over the last ten games (W-L). |
| `group_name` | character | Group: display name. |
| `last5_form` | character | Results of the last five games, oldest first (W / L), JSON-encoded. |
| `club_code` | character | Club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `club_name` | character | Club: display name. |
| `club_abbreviated_name` | character | Club: abbreviated display name. |
| `club_editorial_name` | character | Club: editorial (long-form) display name. |
| `club_tv_code` | character | Club: three-letter broadcast abbreviation of the club. |
| `club_is_virtual` | logical | Club: whether the club is a placeholder rather than a real club. |
| `club_images_crest` | character | Club: URL of the club crest image. |

**When `kind` is `calendarstandings`**

| col_name | type | description |
|---|---|---|
| `position` | integer | Position code of the player (engine integer). |
| `position_change` | character | Movement since the previous round (Up, Down, Equal). |
| `games_played` | integer | Games played. |
| `games_won` | integer | Games won. |
| `games_lost` | integer | Games lost. |
| `qualified` | logical | Whether the team has clinched qualification for the next phase. |
| `group_name` | character | Group: display name. |
| `streaks` | character | Per-round result streaks: start date, end date and W-L record of each run, JSON-encoded. |
| `club_code` | character | Club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `club_name` | character | Club: display name. |
| `club_abbreviated_name` | character | Club: abbreviated display name. |
| `club_editorial_name` | character | Club: editorial (long-form) display name. |
| `club_tv_code` | character | Club: three-letter broadcast abbreviation of the club. |
| `club_is_virtual` | logical | Club: whether the club is a placeholder rather than a real club. |
| `club_images_crest` | character | Club: URL of the club crest image. |

**When `kind` is `streaks`**

| col_name | type | description |
|---|---|---|
| `position` | integer | Position code of the player (engine integer). |
| `position_change` | character | Movement since the previous round (Up, Down, Equal). |
| `games_played` | integer | Games played. |
| `games_won` | integer | Games won. |
| `games_lost` | integer | Games lost. |
| `qualified` | logical | Whether the team has clinched qualification for the next phase. |
| `home_record` | character | Home win-loss record (W-L). |
| `away_record` | character | Away win-loss record (W-L). |
| `last10` | character | Win-loss record over the last ten games (W-L). |
| `home_last5` | character | Win-loss record over the last five home games (W-L). |
| `away_last5` | character | Win-loss record over the last five away games (W-L). |
| `longest_wins_streak_current_season` | integer | Longest winning streak this season. |
| `longest_loses_streak_current_season` | integer | Longest losing streak this season. |
| `longest_wins_streak_any_season` | integer | Longest winning streak in any season. |
| `longest_loses_streak_any_season` | integer | Longest losing streak in any season. |
| `group_name` | character | Group: display name. |
| `club_code` | character | Club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `club_name` | character | Club: display name. |
| `club_abbreviated_name` | character | Club: abbreviated display name. |
| `club_editorial_name` | character | Club: editorial (long-form) display name. |
| `club_tv_code` | character | Club: three-letter broadcast abbreviation of the club. |
| `club_is_virtual` | logical | Club: whether the club is a placeholder rather than a real club. |
| `club_images_crest` | character | Club: URL of the club crest image. |

**When `kind` is `aheadbehind`**

| col_name | type | description |
|---|---|---|
| `position` | integer | Position code of the player (engine integer). |
| `position_change` | character | Movement since the previous round (Up, Down, Equal). |
| `games_played` | integer | Games played. |
| `games_won` | integer | Games won. |
| `games_lost` | integer | Games lost. |
| `qualified` | logical | Whether the team has clinched qualification for the next phase. |
| `wins_percentage` | character | Win percentage, formatted (e.g. 100%). |
| `quater1_ahead` | character | Win-loss record when ahead after the 1st quarter (W-L; sic: the API spells quarter this way). |
| `quater1_behind` | character | Win-loss record when behind after the 1st quarter (W-L; sic: the API spells quarter this way). |
| `quater1_tied` | character | Win-loss record when tied after the 1st quarter (W-L; sic: the API spells quarter this way). |
| `half1_ahead` | character | Win-loss record when ahead at the half (W-L; sic: the API spells quarter this way). |
| `half1_behind` | character | Win-loss record when behind at the half (W-L; sic: the API spells quarter this way). |
| `half1_tied` | character | Win-loss record when tied at the half (W-L; sic: the API spells quarter this way). |
| `quater3_ahead` | character | Win-loss record when ahead after the 3rd quarter (W-L; sic: the API spells quarter this way). |
| `quater3_behind` | character | Win-loss record when behind after the 3rd quarter (W-L; sic: the API spells quarter this way). |
| `quater3_tied` | character | Win-loss record when tied after the 3rd quarter (W-L; sic: the API spells quarter this way). |
| `group_name` | character | Group: display name. |
| `club_code` | character | Club: euroLeague code of the entity (competition, season, club, person or venue; Utf8 join key). |
| `club_name` | character | Club: display name. |
| `club_abbreviated_name` | character | Club: abbreviated display name. |
| `club_editorial_name` | character | Club: editorial (long-form) display name. |
| `club_tv_code` | character | Club: three-letter broadcast abbreviation of the club. |
| `club_is_virtual` | logical | Club: whether the club is a placeholder rather than a real club. |
| `club_images_crest` | character | Club: URL of the club crest image. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `euroleague_team_stats` / `euroleagueTeamStats`

With `{ parsed: true }`: a single table, whose columns depend on `mode` (one set per value below).

**When `mode` is `traditional`**

| col_name | type | description |
|---|---|---|
| `team_ranking` | integer | Rank of the team on the requested statistic mode. |
| `games_played` | numeric | Games played. |
| `minutes_played` | numeric | Minutes played. |
| `points_scored` | numeric | Points scored. |
| `two_pointers_made` | numeric | Two-point field goals made. |
| `two_pointers_attempted` | numeric | Two-point field goals attempted. |
| `two_pointers_percentage` | character | Two-point field-goal percentage, formatted. |
| `three_pointers_made` | numeric | Three-point field goals made. |
| `three_pointers_attempted` | numeric | Three-point field goals attempted. |
| `three_pointers_percentage` | character | Three-point field-goal percentage, formatted. |
| `free_throws_made` | numeric | Free throws made. |
| `free_throws_attempted` | numeric | Free throws attempted. |
| `free_throws_percentage` | character | Free-throw percentage, formatted. |
| `offensive_rebounds` | numeric | Offensive rebounds. |
| `defensive_rebounds` | numeric | Defensive rebounds. |
| `total_rebounds` | numeric | Total rebounds. |
| `assists` | numeric | Assists. |
| `steals` | numeric | Steals. |
| `turnovers` | numeric | Turnovers. |
| `blocks` | numeric | Blocks made. |
| `blocks_against` | numeric | Shots blocked by the opponent. |
| `fouls_commited` | numeric | Personal fouls committed. |
| `fouls_drawn` | numeric | Fouls drawn. |
| `pir` | numeric | Performance index rating (PIR). |
| `team_code` | character | EuroLeague club code (Utf8 join key). |
| `team_tv_codes` | character | Three-letter broadcast abbreviation(s) of the club. |
| `team_name` | character | Club display name. |
| `team_image_url` | character | URL of the club crest image. |

**When `mode` is `advanced`**

| col_name | type | description |
|---|---|---|
| `team_ranking` | integer | Rank of the team on the requested statistic mode. |
| `games_played` | numeric | Games played. |
| `effective_field_goal_percentage` | character | Effective field-goal percentage, formatted. |
| `true_shooting_percentage` | character | True shooting percentage, formatted. |
| `offensive_rebounds_percentage` | character | Offensive rebound percentage, formatted. |
| `defensive_rebounds_percentage` | character | Defensive rebound percentage, formatted. |
| `rebounds_percentage` | character | Total rebound percentage, formatted. |
| `assists_to_turnovers_ratio` | numeric | Assist-to-turnover ratio. |
| `assists_ratio` | character | Assist ratio (assists per 100 possessions used), formatted. |
| `turnovers_ratio` | character | Turnover ratio (turnovers per 100 possessions used), formatted. |
| `two_point_rate` | character | Share of field-goal attempts that are two-pointers, formatted. |
| `three_point_rate` | character | Share of field-goal attempts that are three-pointers, formatted. |
| `free_throws_rate` | character | Free-throw rate (free-throw attempts per field-goal attempt), formatted. |
| `points_from_two_pointers_percentage` | character | Share of points from two-pointers, formatted. |
| `points_from_three_pointers_percentage` | character | Share of points from three-pointers, formatted. |
| `points_from_free_throws_percentage` | character | Share of points from free throws, formatted. |
| `team_code` | character | EuroLeague club code (Utf8 join key). |
| `team_tv_codes` | character | Three-letter broadcast abbreviation(s) of the club. |
| `team_name` | character | Club display name. |
| `team_image_url` | character | URL of the club crest image. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/euroleague.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
