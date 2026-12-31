---
title: hunbasket
sidebar_label: hunbasket
sidebar_position: 110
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


# `hunbasket` — native provider reference

- **namespace:** `sdv.hunbasket` *(standalone — not an ESPN league)*
- **families:** Hunbasket
- **wrappers:** 12 native

`hunbasket` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.hunbasket`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.hunbasket.hunbasketSchedule({ season: 2026, parsed: true });
```

## Native API — Hunbasket

Flat (non-ESPN) wrappers for [Hunbasket](https://hunbasket.hu). Host: `https://hunbasket.hu`. Each method is exposed under BOTH its snake_case name `hunbasket_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.hunbasket`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `hunbasket_box_players` / `hunbasketBoxPlayers` | `https://hunbasket.hu/merkozes/{season}/{game_code}` | `season`\*, `game_code`\* | — | `parse_hunbasket_box_players` | — |
| `hunbasket_box_teams` / `hunbasketBoxTeams` | `https://hunbasket.hu/merkozes/{season}/{game_code}` | `season`\*, `game_code`\* | — | `parse_hunbasket_box_teams` | — |
| `hunbasket_game` / `hunbasketGame` | `https://hunbasket.hu/merkozes/{season}/{game_code}` | `season`\*, `game_code`\* | — | `parse_hunbasket_game` | — |
| `hunbasket_pbp` / `hunbasketPbp` | `https://hunbasket.hu/merkozes-esemenylista/{season}/{game_code}` | `season`\*, `game_code`\* | — | `parse_hunbasket_pbp` | — |
| `hunbasket_periods` / `hunbasketPeriods` | `https://hunbasket.hu/merkozes/{season}/{game_code}` | `season`\*, `game_code`\* | — | `parse_hunbasket_periods` | — |
| `hunbasket_player` / `hunbasketPlayer` | `https://hunbasket.hu/jatekos/{season}/{player_id}` | `season`\*, `player_id`\* | `league` | `parse_hunbasket_player` | — |
| `hunbasket_player_career` / `hunbasketPlayerCareer` | `https://hunbasket.hu/jatekos/{season}/{player_id}` | `season`\*, `player_id`\* | `league` | `parse_hunbasket_player_career` | — |
| `hunbasket_roster` / `hunbasketRoster` | `https://hunbasket.hu/csapat/{season}/{team_id}` | `season`\*, `team_id`\* | `league` | `parse_hunbasket_roster` | — |
| `hunbasket_schedule` / `hunbasketSchedule` | `https://hunbasket.hu/menetrend-teljes/{season}` | `season`\* | `league`, `stage` | `parse_hunbasket_schedule` | — |
| `hunbasket_shots` / `hunbasketShots` | `https://hunbasket.hu/dobasterkep/{season}/{game_code}` | `season`\*, `game_code`\* | — | `parse_hunbasket_shots` | — |
| `hunbasket_stages` / `hunbasketStages` | `https://hunbasket.hu/menetrend/{season}` | `season`\* | `league` | `parse_hunbasket_stages` | — |
| `hunbasket_standings` / `hunbasketStandings` | `https://hunbasket.hu/tabella/{season}` | `season`\* | `league`, `stage` | `parse_hunbasket_standings` | — |

### Returns — `hunbasket_box_players` / `hunbasketBoxPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code: hun / whun is the regular season; a suffix names the part (_ply playoffs, _plo relegation). |
| `game_code` | character | The site's game key, e.g. hun_123069; unique together with season. |
| `game_no` | integer | Number inside game_code. In older seasons a number can come back in another season or stage. |
| `side` | character | Which club the row belongs to: home or away. |
| `team_id` | integer | Club id, the same in every season; join on it, not on the name. |
| `team` | character | Club name that season. |
| `player_id` | character | The site's player id, mostly a letter and digits (A53266). Null on the team row. |
| `player_name` | character | Player name, family name first. Null on the team row. |
| `jersey` | character | Shirt number as text (0 and 00 differ). Null when the site leaves it blank. |
| `is_team` | logical | True for the row of rebounds, turnovers and fouls charged to the team, not to a player. |
| `starter` | logical | True for a player of the starting five. |
| `points` | integer | Points scored, from field goals and free throws. |
| `minutes` | integer | Minutes played, whole minutes. |
| `close_made` | integer | Close two-pointers made (közeli). In 2026-27 it seems to hold all two-pointers: the mid-range columns are 0. |
| `close_att` | integer | Close two-pointers attempted (közeli). In 2026-27 it seems to hold all two-pointers: the mid-range columns are 0. |
| `close_pct` | numeric | Close two-point percentage, 0-100; 0 when there was no attempt. |
| `mid_made` | integer | Mid-range two-pointers made (középtávoli). In 2026-27 always 0 so far; see close_made. |
| `mid_att` | integer | Mid-range two-pointers attempted (középtávoli). In 2026-27 always 0 so far; see close_att. |
| `mid_pct` | numeric | Mid-range percentage, 0-100; 0 when there was no attempt. |
| `fg3_made` | integer | Three-pointers made. |
| `fg3_att` | integer | Three-pointers attempted. |
| `fg3_pct` | numeric | Three-point percentage, 0-100; 0 when there was no attempt. |
| `ft_made` | integer | Free throws made. |
| `ft_att` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100; 0 when there was no attempt. |
| `reb_def` | integer | Defensive rebounds. |
| `reb_off` | integer | Offensive rebounds. |
| `reb_tot` | integer | Total rebounds. |
| `steals` | integer | Steals (labdaszerzés). |
| `turnovers` | integer | Turnovers (eladott labda). |
| `fouls` | integer | Fouls committed. |
| `fouls_drawn` | integer | Fouls drawn (kiharcolt fault). |
| `assists` | integer | Assists (gólpassz). |
| `blocks` | integer | Opponent shots blocked. |
| `blocks_against` | integer | Own shots blocked by an opponent. |
| `valuation` | integer | Valuation (VAL), the site's single-number rating of the box score line. |
| `off_rtg` | numeric | Offensive rating as the site computes it; 0 in older seasons, where it is not computed. |
| `def_rtg` | numeric | Defensive rating as the site computes it; 0 in older seasons, where it is not computed. |
| `ts_pct` | numeric | True shooting percentage as the site prints it (TS%); 0 where it is not computed. |
| `efg_pct` | numeric | Effective field-goal percentage as the site prints it (ES%); 0 where it is not computed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_box_teams` / `hunbasketBoxTeams`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code: hun / whun is the regular season; a suffix names the part (_ply playoffs, _plo relegation). |
| `game_code` | character | The site's game key, e.g. hun_123069; unique together with season. |
| `game_no` | integer | Number inside game_code. In older seasons a number can come back in another season or stage. |
| `side` | character | Which club the row belongs to: home or away. |
| `team_id` | integer | Club id, the same in every season; join on it, not on the name. |
| `team` | character | Club name that season. |
| `points` | integer | Points scored, from field goals and free throws. |
| `minutes` | integer | Minutes played, whole minutes. |
| `close_made` | integer | Close two-pointers made (közeli). In 2026-27 it seems to hold all two-pointers: the mid-range columns are 0. |
| `close_att` | integer | Close two-pointers attempted (közeli). In 2026-27 it seems to hold all two-pointers: the mid-range columns are 0. |
| `close_pct` | numeric | Close two-point percentage, 0-100; 0 when there was no attempt. |
| `mid_made` | integer | Mid-range two-pointers made (középtávoli). In 2026-27 always 0 so far; see close_made. |
| `mid_att` | integer | Mid-range two-pointers attempted (középtávoli). In 2026-27 always 0 so far; see close_att. |
| `mid_pct` | numeric | Mid-range percentage, 0-100; 0 when there was no attempt. |
| `fg3_made` | integer | Three-pointers made. |
| `fg3_att` | integer | Three-pointers attempted. |
| `fg3_pct` | numeric | Three-point percentage, 0-100; 0 when there was no attempt. |
| `ft_made` | integer | Free throws made. |
| `ft_att` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100; 0 when there was no attempt. |
| `reb_def` | integer | Defensive rebounds. |
| `reb_off` | integer | Offensive rebounds. |
| `reb_tot` | integer | Total rebounds. |
| `steals` | integer | Steals (labdaszerzés). |
| `turnovers` | integer | Turnovers (eladott labda). |
| `fouls` | integer | Fouls committed. |
| `fouls_drawn` | integer | Fouls drawn (kiharcolt fault). |
| `assists` | integer | Assists (gólpassz). |
| `blocks` | integer | Opponent shots blocked. |
| `blocks_against` | integer | Own shots blocked by an opponent. |
| `valuation` | integer | Valuation (VAL), the site's single-number rating of the box score line. |
| `off_rtg` | numeric | Offensive rating as the site computes it; 0 in older seasons, where it is not computed. |
| `def_rtg` | numeric | Defensive rating as the site computes it; 0 in older seasons, where it is not computed. |
| `ts_pct` | numeric | True shooting percentage as the site prints it (TS%); 0 where it is not computed. |
| `efg_pct` | numeric | Effective field-goal percentage as the site prints it (ES%); 0 where it is not computed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_game` / `hunbasketGame`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code: hun / whun is the regular season; a suffix names the part (_ply playoffs, _plo relegation). |
| `game_code` | character | The site's game key, e.g. hun_123069; unique together with season. |
| `game_no` | integer | Number inside game_code. In older seasons a number can come back in another season or stage. |
| `competition` | character | Competition name as the site prints it that season. |
| `round` | character | Round number, or the playoff round in Hungarian (Negyeddöntő, Elődöntő, Döntő). Null when not printed. |
| `date` | date | Date of the game in Hungary. Null when the site has none, as for some games between 2008-09 and 2012-13. |
| `time` | character | Tip-off as HH:MM, local time in Hungary. |
| `home_team_id` | integer | Club id of the home club, the same in every season. |
| `home_team` | character | Name of the home club as this page prints it; join on the id, the schedule and the game page can differ. |
| `home_score` | integer | Points of the home club. |
| `away_team_id` | integer | Club id of the away club, the same in every season. |
| `away_team` | character | Name of the away club as this page prints it; join on the id, the schedule and the game page can differ. |
| `away_score` | integer | Points of the away club. |
| `overtimes` | integer | Number of overtimes played. |
| `venue` | character | Arena name. Null when the site leaves it blank. |
| `referees` | character | Referees, separated by semicolons. Null when the site leaves it blank. |
| `commissioner` | character | Game commissioner (Ellenőr). Null when the site leaves it blank. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_pbp` / `hunbasketPbp`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code: hun / whun is the regular season; a suffix names the part (_ply playoffs, _plo relegation). |
| `game_code` | character | The site's game key, e.g. hun_123069; unique together with season. |
| `game_no` | integer | Number inside game_code. In older seasons a number can come back in another season or stage. |
| `play_no` | integer | Order of the play in the game, from 1. |
| `period` | integer | Period: 1-4 are the quarters, 5 and up the overtimes. Null, with a warning, where the site contradicts itself. |
| `clock` | character | Time gone in the period as MM:SS, counting up. Null on period_end, game_end and impossible times. |
| `seconds_elapsed` | integer | Seconds gone in the period. Null where the site prints an impossible time. |
| `seconds_left` | integer | Seconds left in the period (10-minute quarters, 5-minute overtimes). |
| `home_score` | integer | Points of the home club after the play. |
| `away_score` | integer | Points of the away club after the play. |
| `side` | character | Club of the play: home or away. Null on period_end and game_end. |
| `team_id` | integer | Club id of the play. Null on period_end and game_end. |
| `player_id` | character | Player of the play; on a substitution, the one coming in. Null on a team play or when the site names nobody. |
| `player_name` | character | Name of that player as the play prints it, family name first. |
| `jersey` | character | Shirt number as text (0 and 00 differ). Null when the site leaves it blank. |
| `event_type` | character | made_2pt, missed_2pt, made_3pt, missed_3pt, made_ft, missed_ft, rebound_off, rebound_def, assist, turnover, steal, block, blocked, foul_drawn, substitution, timeout, period_end, game_end or other. |
| `shot_type` | character | two (a two-pointer the plays call close, which in practice is any but a dunk), mid_range, dunk, three or free_throw. Null on other plays. |
| `made` | logical | True for a made shot or free throw, false for a miss, null on other plays. |
| `points` | integer | Points of the play: 0, 1, 2 or 3. |
| `player_out_id` | character | On a substitution, the player going out. Null when that name has no other play in the game. |
| `player_out_name` | character | On a substitution, the name of the player going out. |
| `event_text` | character | The play in Hungarian as the site prints it. Rows that say only 2020, 9011 or 0 are typed other. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_periods` / `hunbasketPeriods`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code: hun / whun is the regular season; a suffix names the part (_ply playoffs, _plo relegation). |
| `game_code` | character | The site's game key, e.g. hun_123069; unique together with season. |
| `game_no` | integer | Number inside game_code. In older seasons a number can come back in another season or stage. |
| `period` | integer | Period: 1-4 are the quarters, 5 and up the overtimes. Null, with a warning, where the site contradicts itself. |
| `home_points` | integer | Points of the home club in the period. |
| `away_points` | integer | Points of the away club in the period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_player` / `hunbasketPlayer`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `player_id` | character | The site's player id, a letter and digits (A53266), the same in every season. |
| `player_name` | character | Player name as the site prints it, family name first. |
| `jersey` | character | Shirt number as text (0 and 00 differ). Null when the site leaves it blank. |
| `team_id` | integer | Club id of the player in the season asked for. Null when the page's header names no club; hunbasket_player_career can still have it. |
| `team` | character | Club of the player in the season asked for. Null when the page's header names no club. |
| `position` | character | Playing position: numbers 1-5 on a roster, Hungarian words on a player page. Null when the site leaves it blank. |
| `height_cm` | integer | Height in centimeters. Null when the site leaves it blank. |
| `birth_year` | integer | Year of birth. Null when the site leaves it blank. |
| `nationality` | character | Country code of the flag beside the name, e.g. HUN, USA. Null when the site leaves it blank. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_player_career` / `hunbasketPlayerCareer`

| col_name | type | description |
|---|---|---|
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `player_id` | character | The site's player id, a letter and digits (A53266), the same in every season. |
| `player_name` | character | Player name as the site prints it, family name first. |
| `season` | integer | Season END year of the row (2026 = 2025-26). |
| `part` | character | Part of the season: regular, second_phase, playoff (relegation round included) or cup. |
| `competition` | character | Competition name as the site prints it that season. |
| `team_id` | integer | Club id, the same in every season; join on it, not on the name. |
| `team` | character | Club name that season. |
| `games` | integer | Number of games played. |
| `starts` | integer | Games in the starting five. |
| `points` | integer | Points scored, from field goals and free throws. |
| `minutes` | integer | Minutes played, whole minutes. |
| `fg2_made` | integer | Two-pointers made. |
| `fg2_att` | integer | Two-pointers attempted. |
| `fg2_pct` | numeric | Two-point percentage, 0-100; 0 when there was no attempt. |
| `fg3_made` | integer | Three-pointers made. |
| `fg3_att` | integer | Three-pointers attempted. |
| `fg3_pct` | numeric | Three-point percentage, 0-100; 0 when there was no attempt. |
| `ft_made` | integer | Free throws made. |
| `ft_att` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100; 0 when there was no attempt. |
| `reb_def` | integer | Defensive rebounds. |
| `reb_off` | integer | Offensive rebounds. |
| `reb_tot` | integer | Total rebounds. |
| `steals` | integer | Steals (labdaszerzés). |
| `turnovers` | integer | Turnovers (eladott labda). |
| `fouls` | integer | Fouls committed. |
| `fouls_drawn` | integer | Fouls drawn (kiharcolt fault). |
| `assists` | integer | Assists (gólpassz). |
| `blocks` | integer | Opponent shots blocked. |
| `blocks_against` | integer | Own shots blocked by an opponent. |
| `valuation` | integer | Valuation (VAL), the site's single-number rating of the box score line. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_roster` / `hunbasketRoster`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `team_id` | integer | Club id, the same in every season; join on it, not on the name. |
| `team` | character | Club name that season. |
| `player_id` | character | The site's player id, a letter and digits (A53266), the same in every season. |
| `player_name` | character | Player name as the site prints it, family name first. |
| `jersey` | character | Shirt number as text (0 and 00 differ). Null when the site leaves it blank. |
| `position` | character | Playing position: numbers 1-5 on a roster, Hungarian words on a player page. Null when the site leaves it blank. |
| `height_cm` | integer | Height in centimeters. Null when the site leaves it blank. |
| `birth_year` | integer | Year of birth. Null when the site leaves it blank. |
| `nationality` | character | Country code of the flag beside the name, e.g. HUN, USA. Null when the site leaves it blank. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_schedule` / `hunbasketSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code: hun / whun is the regular season; a suffix names the part (_ply playoffs, _plo relegation). |
| `game_code` | character | The site's game key, e.g. hun_123069; unique together with season. |
| `game_no` | integer | Number inside game_code. In older seasons a number can come back in another season or stage. |
| `round` | character | Round number, or the playoff round in Hungarian (Negyeddöntő, Elődöntő, Döntő). Null when not printed. |
| `date` | date | Date of the game in Hungary. Null when the site has none, as for some games between 2008-09 and 2012-13. |
| `time` | character | Tip-off as HH:MM, local time in Hungary. |
| `status` | character | final, scheduled, in_progress (a score that is level, or of a game dated today or later), or the site's own words when it prints neither a score nor its preview link. |
| `home_team_id` | integer | Club id of the home club, the same in every season. |
| `home_team` | character | Name of the home club as this page prints it; join on the id, the schedule and the game page can differ. |
| `home_score` | integer | Points of the home club. Null until the game starts; while it is played, possibly the score so far. |
| `away_team_id` | integer | Club id of the away club, the same in every season. |
| `away_team` | character | Name of the away club as this page prints it; join on the id, the schedule and the game page can differ. |
| `away_score` | integer | Points of the away club. Null until the game starts; while it is played, possibly the score so far. |
| `venue` | character | Arena name. Null when the site leaves it blank. |
| `referees` | character | Referees, separated by semicolons. Null when the site leaves it blank. |
| `commissioner` | character | Game commissioner (Ellenőr). Null when the site leaves it blank. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_shots` / `hunbasketShots`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code: hun / whun is the regular season; a suffix names the part (_ply playoffs, _plo relegation). |
| `game_code` | character | The site's game key, e.g. hun_123069; unique together with season. |
| `game_no` | integer | Number inside game_code. In older seasons a number can come back in another season or stage. |
| `shot_no` | integer | Order of the attempt in the game, from 1. |
| `play_no` | integer | play_no of the attempt in hunbasket_pbp. |
| `period` | integer | Period: 1-4 are the quarters, 5 and up the overtimes. Null, with a warning, where the site contradicts itself. |
| `clock` | character | Time gone in the period as MM:SS, counting up from 00:00. Null where the site prints an impossible time. |
| `seconds_elapsed` | integer | Seconds gone in the period. Null where the site prints an impossible time. |
| `seconds_left` | integer | Seconds left in the period (10-minute quarters, 5-minute overtimes). |
| `home_score` | integer | Points of the home club after the attempt. |
| `away_score` | integer | Points of the away club after the attempt. |
| `side` | character | Which club the row belongs to: home or away. |
| `team_id` | integer | Club id, the same in every season; join on it, not on the name. |
| `player_id` | character | The site's player id, a letter and digits (A53266), the same in every season. |
| `player_name` | character | Player name as the site prints it, family name first. |
| `jersey` | character | Shirt number as text (0 and 00 differ). Null when the site leaves it blank. |
| `shot_type` | character | two (any two-pointer but a dunk), dunk or three. |
| `shot_value` | integer | Points the attempt is worth: 2 or 3. |
| `made` | logical | True for a made shot, false for a miss. |
| `points` | integer | Points scored on the attempt. |
| `x` | numeric | Court position along the length, 0-100 percent of the full court. Home shoots at the left basket. |
| `y` | numeric | Court position across the width, 0-100 percent. Null, like x, where the chart gives no clear place, mostly dunks. |
| `chart_player_id` | character | Player id in the chart; in some games another id of the same player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_stages` / `hunbasketStages`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code, the ``stage`` argument of hunbasket_schedule and hunbasket_standings. |
| `stage_name` | character | Name of the stage in Hungarian. |
| `is_league` | logical | True for a stage of the league itself, false for a cup or another competition in the list. |
| `groups` | integer | How often the site lists the code. Above 1 it holds several groups and the site serves one. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `hunbasket_standings` / `hunbasketStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `league` | character | League asked for: hun (men's NB I/A) or whun (women's NB I/A). |
| `stage` | character | Stage code: hun / whun is the regular season; a suffix names the part (_ply playoffs, _plo relegation). |
| `rank` | integer | Place in the table. |
| `team_id` | integer | Club id, the same in every season; join on it, not on the name. |
| `team` | character | Club name that season. |
| `games` | integer | Number of games played. |
| `wins` | integer | Number of games won. |
| `losses` | integer | Number of games lost. |
| `table_points` | integer | Table points: 2 for a win, 1 for a loss, less any deduction. |
| `points_pct` | numeric | Table points won as a share of those possible, 0-1 with two decimals. |
| `points_for` | integer | Points the club scored in total. |
| `points_against` | integer | Points allowed. |
| `streak` | character | Current streak: W or L and its length, e.g. W3. |
| `home_record` | character | Wins and losses at home, e.g. 12-1. |
| `away_record` | character | Wins and losses away, e.g. 11-2. |
| `last_five` | character | Wins and losses in the last five games, e.g. 3-2. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/hunbasket.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
