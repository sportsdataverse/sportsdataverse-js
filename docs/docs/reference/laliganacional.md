---
title: laliganacional
sidebar_label: laliganacional
sidebar_position: 74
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


# `laliganacional` — native provider reference

- **namespace:** `sdv.laliganacional` *(standalone — not an ESPN league)*
- **families:** Liga Nacional and Liga Femenina (Argentina)
- **wrappers:** 11 native

`laliganacional` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.laliganacional`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.laliganacional.laliganacionalSchedule({ league: 'laliga', parsed: true });
```

## Native API — Liga Nacional and Liga Femenina (Argentina)

Flat (non-ESPN) wrappers for [Liga Nacional and Liga Femenina (Argentina)](https://www.laliganacional.com.ar). Host: `https://www.laliganacional.com.ar`. Each method is exposed under BOTH its snake_case name `laliganacional_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.laliganacional`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `laliganacional_box_players` / `laliganacionalBoxPlayers` | `https://www.laliganacional.com.ar/{league}/partido/{game_token}` | `league`\*, `game_token`\* | — | `parse_laliganacional_box_players` | — |
| `laliganacional_box_teams` / `laliganacionalBoxTeams` | `https://www.laliganacional.com.ar/{league}/partido/{game_token}` | `league`\*, `game_token`\* | — | `parse_laliganacional_box_teams` | — |
| `laliganacional_game` / `laliganacionalGame` | `https://www.laliganacional.com.ar/{league}/partido/{game_token}` | `league`\*, `game_token`\* | — | `parse_laliganacional_game` | — |
| `laliganacional_groups` / `laliganacionalGroups` | `https://www.laliganacional.com.ar/api/clasificacion/{phase_id}/grupos` | `phase_id`\* | — | `parse_laliganacional_groups` | — |
| `laliganacional_pbp` / `laliganacionalPbp` | `https://www.laliganacional.com.ar/{league}/partido/{game_token}` | `league`\*, `game_token`\* | — | `parse_laliganacional_pbp` | — |
| `laliganacional_periods` / `laliganacionalPeriods` | `https://www.laliganacional.com.ar/{league}/partido/{game_token}` | `league`\*, `game_token`\* | — | `parse_laliganacional_periods` | — |
| `laliganacional_phases` / `laliganacionalPhases` | `https://www.laliganacional.com.ar/{league}` | `league`\* | — | `parse_laliganacional_phases` | — |
| `laliganacional_roster` / `laliganacionalRoster` | `https://www.laliganacional.com.ar/{league}/equipo/{club_id}/{team_id}/roster` | `league`\*, `club_id`\*, `team_id`\* | — | `parse_laliganacional_roster` | — |
| `laliganacional_schedule` / `laliganacionalSchedule` | `https://www.laliganacional.com.ar/api/fixture/{league}` | `league`\* | — | `parse_laliganacional_schedule` | — |
| `laliganacional_shots` / `laliganacionalShots` | `https://www.laliganacional.com.ar/{league}/partido/{game_token}` | `league`\*, `game_token`\* | — | `parse_laliganacional_shots` | — |
| `laliganacional_standings` / `laliganacionalStandings` | `https://www.laliganacional.com.ar/{league}/clasificacion/{phase_id}/{group_id}` | `league`\*, `phase_id`\*, `group_id`\* | — | `parse_laliganacional_standings` | — |

### Returns — `laliganacional_box_players` / `laliganacionalBoxPlayers`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Date and both team ids, e.g. 20261203-112566-114607; joins the schedule and the tables of a game. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `team_id` | integer | The site's id of the team in this season. |
| `team` | character | Name of the team as the site writes it. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `player_id` | integer | The site's player id. |
| `player_name` | character | Player's name, last name first. |
| `jersey_number` | character | Shirt number as text (0 and 00 differ). |
| `is_starter` | logical | Whether the player was in the starting five. |
| `minutes` | numeric | Minutes played, seconds as a fraction; five players' minutes added up for a team. |
| `points` | integer | Points scored by the player in the game. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `rebounds` | integer | Total rebounds. |
| `assists` | integer | Assists credited to the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `blocks` | integer | Opponents' shots blocked by the player in the game. |
| `shots_blocked_against` | integer | Own shots blocked by the opponent. |
| `fouls` | integer | Fouls committed. |
| `fouls_drawn` | integer | Opponents' fouls committed on the player in the game. |
| `efficiency` | integer | The site's efficiency rating (valoración). |
| `plus_minus` | integer | Point difference while the player was on the court. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_box_teams` / `laliganacionalBoxTeams`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Date and both team ids, e.g. 20261203-112566-114607; joins the schedule and the tables of a game. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `team_id` | integer | The site's id of the team in this season. |
| `team` | character | Name of the team as the site writes it. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `minutes` | numeric | Minutes played, seconds as a fraction; five players' minutes added up for a team. |
| `points` | integer | Points scored by the team in the game. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `rebounds` | integer | Total rebounds. |
| `assists` | integer | Assists credited to the team in the game. |
| `steals` | integer | Steals credited to the team in the game. |
| `turnovers` | integer | Turnovers committed by the team in the game. |
| `blocks` | integer | Opponents' shots blocked by the team in the game. |
| `shots_blocked_against` | integer | Own shots blocked by the opponent. |
| `fouls` | integer | Fouls committed. |
| `fouls_drawn` | integer | Opponents' fouls committed on the team's players in the game. |
| `efficiency` | integer | The site's efficiency rating (valoración). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_game` / `laliganacionalGame`

| col_name | type | description |
|---|---|---|
| `league` | character | The league: laliga (men) or lfb (women). |
| `game_id` | character | Date and both team ids, e.g. 20261203-112566-114607; joins the schedule and the tables of a game. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `game_date` | date | Local (Argentine) calendar date of the game. |
| `tipoff_local` | datetime | Scheduled start in Argentine local time, without a time zone; null while the site shows 00:00. |
| `venue` | character | Name of the arena where the game is played. |
| `home_club_id` | integer | The site's id of the home club; home_team_id is its team of this season. |
| `home_team_id` | integer | The site's id of the home team in this season. |
| `home_team` | character | Name of the home team as the site writes it. |
| `away_club_id` | integer | The site's id of the away club; away_team_id is its team of this season. |
| `away_team_id` | integer | The site's id of the away team in this season. |
| `away_team` | character | Name of the away team as the site writes it. |
| `home_score` | integer | Points of the home team. |
| `away_score` | integer | Points of the away team. |
| `home_coach` | character | Head coach of the home team, last name first. |
| `away_coach` | character | Head coach of the away team, last name first. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_groups` / `laliganacionalGroups`

| col_name | type | description |
|---|---|---|
| `phase_id` | integer | The site's id of the phase. |
| `group_id` | integer | The site's id of the group. |
| `group` | character | Group name in Spanish, e.g. CONFERENCIA NORTE. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_pbp` / `laliganacionalPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Date and both team ids, e.g. 20261203-112566-114607; joins the schedule and the tables of a game. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `event_index` | integer | Position of the play in the game, from 1, oldest first. |
| `action_number` | integer | The scoring software's number of the action; unique in a game, with gaps. |
| `period` | integer | Period number: 1 to 4 for quarters, 5 on for overtimes; null on the rows that start the game. |
| `clock` | character | Time left in the period as MM:SS; null on the rows that start or end a period or the game. |
| `seconds_remaining` | integer | Seconds left in the period; null where clock is. |
| `wall_clock` | character | Local time of day as HH:MM:SS; only on the rows that start or end a period or the game. |
| `team_id` | integer | The site's id of the team in this season. |
| `team` | character | Name of the team as the site writes it. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `player_id` | integer | The site's player id; null on team rows and on fouls of the bench. |
| `player_name` | character | Player's name, last name first. |
| `jersey_number` | character | Shirt number as text (0 and 00 differ). |
| `coach_id` | integer | The site's id of the coach a bench foul is called on; null on every other row. |
| `event_type` | character | The site's Spanish code: CANASTA-2P (two-pointer made), TIRO2-FALLADO (missed), ASISTENCIA (assist), REBOTE-DEFENSIVO (defensive rebound), PERDIDA (turnover), FALTA-COMETIDA (foul) and others. The site's list has one to three fouls fewer than its box score in the games checked. |
| `shot_value` | integer | Points the attempt is worth: 1, 2 or 3; null on rows that are no attempt. |
| `shot_made` | logical | Whether the attempt went in; null on rows that are no attempt. |
| `points` | integer | Points the play scored: 0 for a miss, null on rows that are no attempt. |
| `home_score` | integer | Home score after a basket; null on other rows. |
| `away_score` | integer | Away score after a basket; null on other rows. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_periods` / `laliganacionalPeriods`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Date and both team ids, e.g. 20261203-112566-114607; joins the schedule and the tables of a game. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `period` | integer | Period number: 1 to 4 for quarters, 5 on for overtimes. |
| `home_team_id` | integer | The site's id of the home team in this season. |
| `away_team_id` | integer | The site's id of the away team in this season. |
| `home_score` | integer | Points the home team scored in the period. |
| `away_score` | integer | Points the away team scored in the period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_phases` / `laliganacionalPhases`

| col_name | type | description |
|---|---|---|
| `league` | character | The league: laliga (men) or lfb (women). |
| `phase_id` | integer | The site's id of the phase. |
| `phase` | character | Phase name in Spanish, e.g. APERTURA \| SERIE REGULAR. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_roster` / `laliganacionalRoster`

| col_name | type | description |
|---|---|---|
| `league` | character | The league: laliga (men) or lfb (women). |
| `club_id` | integer | The site's id of the club; team_id is its team of this season. |
| `team_id` | integer | The site's id of the team in this season. |
| `player_id` | integer | The site's player id. |
| `player_name` | character | Player's name, last name first. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_schedule` / `laliganacionalSchedule`

| col_name | type | description |
|---|---|---|
| `league` | character | The league: laliga (men) or lfb (women). |
| `game_id` | character | Date and both team ids, e.g. 20261203-112566-114607; joins the tables of a game. Null for a game without a date. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `game_date` | date | Local (Argentine) calendar date of the game. |
| `tipoff_local` | datetime | Scheduled start in Argentine local time, without a time zone; null while the site shows 00:00. |
| `home_club_id` | integer | The site's id of the home club; home_team_id is its team of this season. |
| `home_team_id` | integer | The site's id of the home team in this season. |
| `home_team` | character | Name of the home team as the site writes it. |
| `away_club_id` | integer | The site's id of the away club; away_team_id is its team of this season. |
| `away_team_id` | integer | The site's id of the away team in this season. |
| `away_team` | character | Name of the away team as the site writes it. |
| `home_score` | integer | Points of the home team; null until the game has a score. The list has no status, so this may be a running score while a game is played. |
| `away_score` | integer | Points of the away team; null until the game has a score, and like home_score otherwise. |
| `tv_channels` | character | Broadcasters, joined with a semicolon; null when none is listed. |
| `game_token` | character | The site's token for the game page, to pass as game_token; a new one on every request, so no key. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_shots` / `laliganacionalShots`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Date and both team ids, e.g. 20261203-112566-114607; joins the schedule and the tables of a game. |
| `season` | integer | Season END year (2027 = 2026-27). |
| `shot_index` | integer | Position of the attempt in the game, from 1, oldest first. |
| `action_number` | integer | The action's number, the join to laliganacional_pbp; null when the site's plays and shots differ. |
| `period` | integer | Period number: 1 to 4 for quarters, 5 on for overtimes. |
| `clock` | character | Time left in the period as MM:SS; null when the site's plays and shots differ. |
| `seconds_remaining` | integer | Seconds left in the period; null when the site's plays and shots differ. |
| `team_id` | integer | The site's id of the team in this season. |
| `team` | character | Name of the team as the site writes it. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `player_id` | integer | The site's player id. |
| `player_name` | character | Player's name, last name first; null when the site's plays and shots differ. |
| `jersey_number` | character | Shirt number as text (0 and 00 differ). |
| `shot_value` | integer | Points the attempt is worth, 2 or 3. |
| `shot_made` | logical | Whether the attempt went in. |
| `zone` | character | The site's code of the court zone, e.g. Z2-IZ (IZ = left, DE = right). |
| `x_percent` | numeric | Position along the court's length in percent of the site's chart; the home team shoots at the left basket and the away team at the right one, all game. |
| `y_percent` | numeric | Position across the court's width in percent of the site's chart, from the top. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `laliganacional_standings` / `laliganacionalStandings`

| col_name | type | description |
|---|---|---|
| `league` | character | The league: laliga (men) or lfb (women). |
| `phase_id` | integer | The site's id of the phase. |
| `group_id` | integer | The site's id of the group. |
| `position` | integer | Place in the table. |
| `club_id` | integer | The site's id of the club; team_id is its team of this season. |
| `team_id` | integer | The site's id of the team in this season. |
| `team` | character | Name of the team as the site writes it. |
| `games` | integer | Games the team has played in this table. |
| `wins` | integer | Games the team has won in this table. |
| `losses` | integer | Games the team has lost in this table. |
| `points_for` | integer | Points the team has scored in all games of this table. |
| `points_against` | integer | Points allowed. |
| `points` | integer | Table points: two for a win, one for a loss. |
| `win_percentage` | numeric | Share of games won, in percent. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/laliganacional.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
