---
title: proa
sidebar_label: proa
sidebar_position: 111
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


# `proa` — native provider reference

- **namespace:** `sdv.proa` *(standalone — not an ESPN league)*
- **families:** BARMER 2. Basketball Bundesliga ProA (Germany)
- **wrappers:** 12 native

`proa` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.proa`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.proa.proaSchedule({ season: 2027, parsed: true });
```

## Native API — BARMER 2. Basketball Bundesliga ProA (Germany)

Flat (non-ESPN) wrappers for [BARMER 2. Basketball Bundesliga ProA (Germany)](https://www.2basketballbundesliga.de). Host: `https://www.2basketballbundesliga.de`. Each method is exposed under BOTH its snake_case name `proa_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.proa`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `proa_box_players` / `proaBoxPlayers` | `https://live.2basketballbundesliga.de/init/{game_id}` | `game_id`\* | — | `parse_proa_box_players` | — |
| `proa_box_teams` / `proaBoxTeams` | `https://live.2basketballbundesliga.de/init/{game_id}` | `game_id`\* | — | `parse_proa_box_teams` | — |
| `proa_game` / `proaGame` | `https://live.2basketballbundesliga.de/init/{game_id}` | `game_id`\* | — | `parse_proa_game` | — |
| `proa_pbp` / `proaPbp` | `https://live.2basketballbundesliga.de/init/{game_id}` | `game_id`\* | — | `parse_proa_pbp` | — |
| `proa_periods` / `proaPeriods` | `https://live.2basketballbundesliga.de/init/{game_id}` | `game_id`\* | — | `parse_proa_periods` | — |
| `proa_player` / `proaPlayer` | `https://www.2basketballbundesliga.de/teams/kader/spieler/{player_id}/` | `player_id`\* | `season` | `parse_proa_player` | — |
| `proa_player_games` / `proaPlayerGames` | `https://www.2basketballbundesliga.de/teams/kader/spieler/{player_id}/` | `player_id`\* | `season` | `parse_proa_player_games` | — |
| `proa_roster` / `proaRoster` | `https://www.2basketballbundesliga.de/teams/kader/{team_id}/` | `team_id`\* | `season` | `parse_proa_roster` | — |
| `proa_schedule` / `proaSchedule` | `https://www.2basketballbundesliga.de/spielplan/` | — | `season` | `parse_proa_schedule` | — |
| `proa_shots` / `proaShots` | `https://live.2basketballbundesliga.de/init/{game_id}` | `game_id`\* | — | `parse_proa_shots` | — |
| `proa_standings` / `proaStandings` | `https://www.2basketballbundesliga.de/tabelle-proa/` | — | `season` | `parse_proa_standings` | — |
| `proa_team_players` / `proaTeamPlayers` | `https://www.2basketballbundesliga.de/teams/kader/{team_id}/` | `team_id`\* | `season` | `parse_proa_team_players` | — |

### Returns — `proa_box_players` / `proaBoxPlayers`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, one number range for ProA, ProB and BBL-Pokal games. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `league` | character | Competition as the site labels it: ProA, BBL-Pokal, or ProB Nord / ProB Süd for a ProB game id. |
| `side` | character | Team's side in the game: home or away. |
| `team_id` | integer | The site's team id, the same in every season. |
| `player_id` | integer | The site's player id, the same in every season and on every page. Null when the site credits no player. |
| `player_name` | character | Player's full name. |
| `jersey` | integer | Jersey number, as the site lists it. |
| `starter` | logical | Whether the player was in the first five; null where the site lists no full five for the team. |
| `minutes` | character | Playing time, mm:ss. |
| `seconds` | integer | Playing time in seconds; 0 for a player who did not play. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (twos and threes). |
| `fg_att` | integer | Field goals attempted (twos and threes). |
| `fg2_made` | integer | Two-pointers made. |
| `fg2_att` | integer | Two-pointers attempted. |
| `fg2_pct` | numeric | Two-point percentage, 0-100, as the site rounds it; null without an attempt. |
| `fg3_made` | integer | Three-pointers made. |
| `fg3_att` | integer | Three-pointers attempted. |
| `fg3_pct` | numeric | Three-point percentage, 0-100, as the site rounds it; null without an attempt. |
| `ft_made` | integer | Free throws made. |
| `ft_att` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100, as the site rounds it; null without an attempt. |
| `reb_def` | integer | Defensive rebounds; null in 2014-15 and 2015-16. |
| `reb_off` | integer | Offensive rebounds; null in 2014-15 and 2015-16. |
| `reb_tot` | integer | Total rebounds. |
| `assists` | integer | Assists credited. |
| `steals` | integer | Steals credited. |
| `turnovers` | integer | Turnovers, offensive fouls included. |
| `blocks` | integer | Opponents' shots blocked. |
| `fouls` | integer | Fouls committed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_box_teams` / `proaBoxTeams`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, one number range for ProA, ProB and BBL-Pokal games. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `league` | character | Competition as the site labels it: ProA, BBL-Pokal, or ProB Nord / ProB Süd for a ProB game id. |
| `side` | character | Team's side in the game: home or away. |
| `team_id` | integer | The site's team id, the same in every season. |
| `team` | character | Team name as the site writes it for that season. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (twos and threes). |
| `fg_att` | integer | Field goals attempted (twos and threes). |
| `fg2_made` | integer | Two-pointers made. |
| `fg2_att` | integer | Two-pointers attempted. |
| `fg2_pct` | numeric | Two-point percentage, 0-100, as the site rounds it; null without an attempt. |
| `fg3_made` | integer | Three-pointers made. |
| `fg3_att` | integer | Three-pointers attempted. |
| `fg3_pct` | numeric | Three-point percentage, 0-100, as the site rounds it; null without an attempt. |
| `ft_made` | integer | Free throws made. |
| `ft_att` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100, as the site rounds it; null without an attempt. |
| `reb_def` | integer | Defensive rebounds, team rebounds included. |
| `reb_off` | integer | Offensive rebounds, team rebounds included. |
| `reb_tot` | integer | Total rebounds, team rebounds included. |
| `assists` | integer | Assists, summed over the team's players (the site sends no team figure). |
| `steals` | integer | Steals credited. |
| `turnovers` | integer | Turnovers, offensive fouls and team turnovers included. |
| `blocks` | integer | Opponents' shots blocked. |
| `fouls` | integer | Fouls committed, technical fouls of the coach and bench included. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_game` / `proaGame`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, one number range for ProA, ProB and BBL-Pokal games. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `league` | character | Competition as the site labels it: ProA, BBL-Pokal, or ProB Nord / ProB Süd for a ProB game id. |
| `round` | character | Competition round as the site labels it, in German (Hauptrunde = regular season). |
| `round_no` | integer | Matchday within the round. |
| `date` | date | Date of the game in Germany. |
| `time` | character | Tip-off, German local time, HH:MM. |
| `home_team_id` | integer | The site's id of the home team. |
| `home_team` | character | Name of the home team. |
| `home_abbr` | character | Three-letter code of the home team. |
| `home_score` | integer | Points of the home team, overtime included. |
| `away_team_id` | integer | The site's id of the away team. |
| `away_team` | character | Name of the away team. |
| `away_abbr` | character | Three-letter code of the away team. |
| `away_score` | integer | Points of the away team, overtime included. |
| `periods` | integer | Periods played: 4, plus one for each overtime. |
| `home_coach_id` | integer | The site's person id of the home head coach. |
| `home_coach` | character | Home head coach's name. |
| `away_coach_id` | integer | The site's person id of the away head coach. |
| `away_coach` | character | Away head coach's name. |
| `venue_id` | integer | The site's id of the arena; null before 2025-26. |
| `venue` | character | Arena name; null before 2025-26. |
| `city` | character | City of the arena; null before 2025-26. |
| `capacity` | integer | Seats and standing places of the arena; null before 2025-26. |
| `officials` | character | Names of the game's officials, separated by semicolons; null before 2025-26. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_pbp` / `proaPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, one number range for ProA, ProB and BBL-Pokal games. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `league` | character | Competition as the site labels it: ProA, BBL-Pokal, or ProB Nord / ProB Süd for a ProB game id. |
| `seq` | integer | Order of the row within the game, from 1, as the site sends the plays. |
| `play_id` | integer | The site's number of the play within the game; numbers of plays it took back are missing, and a period mark can have the number of a play. |
| `period` | integer | Period number: 1-4 are quarters, 5 and up overtimes. |
| `clock` | character | Time left in the period, mm:ss. |
| `seconds_left` | integer | Seconds left in the period, counting down from 600 (300 in overtime). |
| `home_score` | integer | Home team's running score after the play, as the site gives it. |
| `away_score` | integer | Away team's running score after the play, as the site gives it. |
| `side` | character | home or away; null on a period mark and on a play of no team. |
| `team_id` | integer | The site's team id, the same in every season. |
| `player_id` | integer | The site's player id, the same in every season and on every page. Null when the site credits no player. |
| `player_name` | character | Player's full name. |
| `event` | character | Typed event, e.g. two_made, free_throw_missed, rebound_defensive, turnover, substitution, period_end. |
| `qualifier` | character | Detail of the event: shot type, free-throw number, turnover or foul kind, or team. |
| `points` | integer | Points the play scored: 1, 2 or 3 for a made shot, else 0. |
| `related_player_id` | integer | Second player: the passer on a made field goal or free throw, the player coming in on a substitution, at times a teammate on a jump ball won. |
| `related_player_name` | character | Name of the second player. |
| `free_throws_awarded` | integer | Free throws the foul gave the other team; null on other events. |
| `info1` | integer | The site's first detail code of the play, raw (named in qualifier where the meaning is known). |
| `info2` | integer | The site's second detail code of the play, raw. |
| `info3` | integer | The site's third detail code of the play, raw; the running team-foul count on a foul. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_periods` / `proaPeriods`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, one number range for ProA, ProB and BBL-Pokal games. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `league` | character | Competition as the site labels it: ProA, BBL-Pokal, or ProB Nord / ProB Süd for a ProB game id. |
| `period` | integer | Period number: 1-4 are quarters, 5 and up overtimes. |
| `home_points` | integer | Points of the home team in the period (not cumulative). |
| `away_points` | integer | Points of the away team in the period (not cumulative). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_player` / `proaPlayer`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = 2026-27). |
| `player_id` | integer | The site's player id, the same in every season and on every page. Null when the site credits no player. |
| `team` | character | Team name as the site writes it for that season. |
| `jersey` | integer | Jersey number, as the site lists it. |
| `first_name` | character | Given name or names. |
| `last_name` | character | Family name, without the site's asterisk. |
| `position` | character | Position as the site writes it (PG, SG, SF, PF, C); a coach's role for staff. |
| `birth_date` | date | Birth date of the person. |
| `height_cm` | integer | Height in centimeters. |
| `nationality` | character | Nationality as a German country name. |
| `nationality_code` | character | Two-letter country code of the nationality's flag. |
| `at_club_since` | date | First day at the current club. |
| `career` | character | Clubs of the career with their dates and country codes, newest first, separated by semicolons. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_player_games` / `proaPlayerGames`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = 2026-27). |
| `player_id` | integer | The site's player id, the same in every season and on every page. Null when the site credits no player. |
| `round_code` | character | HR regular season, PO playoffs, null for a BBL-Pokal game. |
| `round_no` | integer | Matchday within the round. |
| `date` | date | Date of the game in Germany. |
| `side` | character | home or away, the player's team. |
| `opponent_abbr` | character | Three-letter code of the opponent. |
| `home_score` | integer | Points of the home team, overtime included. |
| `away_score` | integer | Points of the away team, overtime included. |
| `minutes` | character | Playing time, mm:ss. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (twos and threes). |
| `fg_att` | integer | Field goals attempted (twos and threes). |
| `fg2_made` | integer | Two-pointers made. |
| `fg2_att` | integer | Two-pointers attempted. |
| `fg3_made` | integer | Three-pointers made. |
| `fg3_att` | integer | Three-pointers attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_att` | integer | Free throws attempted. |
| `reb_def` | integer | Defensive rebounds. |
| `reb_off` | integer | Offensive rebounds. |
| `reb_tot` | integer | Total rebounds. |
| `assists` | integer | Assists credited. |
| `steals` | integer | Steals credited. |
| `turnovers` | integer | Turnovers, offensive fouls included. |
| `blocks` | integer | Opponents' shots blocked. |
| `fouls` | integer | Fouls committed. |
| `efficiency` | integer | The site's efficiency rating (its EFF column). |
| `plus_minus` | integer | Point difference while on court (the site's +/- column). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_roster` / `proaRoster`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = 2026-27). |
| `team_id` | integer | The site's team id, the same in every season. |
| `role` | character | player or staff (a coach). |
| `player_id` | integer | The site's person id; coaches have ids of the same kind. |
| `jersey` | integer | Jersey number, as the site lists it. |
| `first_name` | character | Given name or names. |
| `last_name` | character | Family name, without the site's asterisk. |
| `position` | character | Position as the site writes it (PG, SG, SF, PF, C); a coach's role for staff. |
| `birth_date` | date | Birth date of the person. |
| `height_cm` | integer | Height in centimeters. |
| `nationality` | character | Nationality as a German country name. |
| `nationality_code` | character | Two-letter country code of the nationality's flag. |
| `marked` | logical | Whether the site puts an asterisk after the name. |
| `last_club` | character | The person's previous club as the site gives it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_schedule` / `proaSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id for the game wrappers; null for a game without a result. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `stage` | character | regular, playoffs or cup (a BBL-Pokal game listed with the ProA season). |
| `round` | character | Round or matchday heading as the site writes it, in German. |
| `group` | character | Group of the game where the site has groups (the 2020-21 season), else null. |
| `date` | date | Date of the game in Germany; null when none is set. |
| `time` | character | Tip-off, German local time, HH:MM. |
| `home_team_id` | integer | The site's id of the home team. |
| `home_team` | character | Name of the home team. |
| `home_score` | integer | Points of the home team; null without a result. |
| `away_team_id` | integer | The site's id of the away team. |
| `away_team` | character | Name of the away team. |
| `away_score` | integer | Points of the away team; null without a result. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_shots` / `proaShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | The site's game id, one number range for ProA, ProB and BBL-Pokal games. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `league` | character | Competition as the site labels it: ProA, BBL-Pokal, or ProB Nord / ProB Süd for a ProB game id. |
| `play_id` | integer | The site's number of the play within the game; numbers of plays it took back are missing, and a period mark can have the number of a play. |
| `period` | integer | Period number: 1-4 are quarters, 5 and up overtimes. |
| `clock` | character | Time left in the period, mm:ss. |
| `seconds_left` | integer | Seconds left in the period, counting down from 600 (300 in overtime). |
| `side` | character | Team's side in the game: home or away. |
| `team_id` | integer | The site's team id, the same in every season. |
| `player_id` | integer | The site's player id, the same in every season and on every page. Null when the site credits no player. |
| `player_name` | character | Player's full name. |
| `shot_value` | integer | Points the shot is worth: 2 or 3. |
| `shot_type` | character | jump_shot, layup, dunk, alley_oop or tip_in; null when the site names none. |
| `made` | logical | Whether the shot went in. |
| `blocked` | logical | Whether the missed shot was blocked. |
| `assist_player_id` | integer | The site's id of the passer on a made shot; null when unassisted. |
| `assist_player_name` | character | Name of the passer on a made shot. |
| `x` | integer | Position along the baseline, in the units of the drawing the shot was entered on. |
| `y` | integer | Distance from the baseline, in the units of the drawing the shot was entered on. |
| `canvas_width` | integer | Width of that drawing, 280 or 470, worked out per game from where the threes lie; 15 m of floor. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_standings` / `proaStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = 2026-27). |
| `table` | character | Heading of the table, in German (Hauptrunde = regular season). |
| `rank` | integer | Place in the table. |
| `team_id` | integer | The site's team id, the same in every season. |
| `team` | character | Team name as the site writes it for that season. |
| `marked` | logical | Whether the site puts an asterisk after the team's name (a note on its table points). |
| `games` | integer | Games played, the site's own figure; it can differ from wins plus losses (30 for every team in 2020-21). |
| `wins` | integer | Number of games won. |
| `losses` | integer | Number of games lost. |
| `table_points` | integer | Table points; null where the table has no such column. |
| `points_for` | integer | Points scored in all games. |
| `points_against` | integer | Points allowed in all games. |
| `point_diff` | integer | Points scored minus points allowed. |
| `home_record` | character | Home record, wins-losses. |
| `away_record` | character | Away record, wins-losses. |
| `last_10` | character | Record in the last ten games, wins-losses. |
| `streak` | integer | Current streak: positive for wins, negative for losses. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `proa_team_players` / `proaTeamPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = 2026-27). |
| `team_id` | integer | The site's team id, the same in every season. |
| `round` | character | Round the totals cover, in German (Hauptrunde = regular season). |
| `player_id` | integer | The site's player id; null where the totals do not link the player. |
| `player_name` | character | Player's full name; null where the site leaves it out. |
| `jersey` | integer | Jersey number, as the site lists it. |
| `games` | integer | Number of games played. |
| `minutes` | character | Playing time over the season, mm:ss. |
| `points` | integer | Points scored over the season. |
| `fg_made` | integer | Field goals made (twos and threes). |
| `fg_att` | integer | Field goals attempted (twos and threes). |
| `fg2_made` | integer | Two-pointers made. |
| `fg2_att` | integer | Two-pointers attempted. |
| `fg3_made` | integer | Three-pointers made. |
| `fg3_att` | integer | Three-pointers attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_att` | integer | Free throws attempted. |
| `reb_def` | integer | Defensive rebounds; null where the site has no split (2014-15). |
| `reb_off` | integer | Offensive rebounds; null where the site has no split (2014-15). |
| `reb_tot` | integer | Total rebounds. |
| `assists` | integer | Assists credited. |
| `steals` | integer | Steals credited. |
| `turnovers` | integer | Turnovers, offensive fouls included. |
| `blocks` | integer | Opponents' shots blocked. |
| `fouls` | integer | Fouls committed. |
| `efficiency` | integer | The site's efficiency rating (its EFF column). |
| `plus_minus` | integer | Point difference while on court (the site's +/- column). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/proa.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
