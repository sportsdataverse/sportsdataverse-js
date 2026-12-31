---
title: kls
sidebar_label: kls
sidebar_position: 105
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


# `kls` — native provider reference

- **namespace:** `sdv.kls` *(standalone — not an ESPN league)*
- **families:** Košarkaška liga Srbije (Serbia)
- **wrappers:** 10 native

`kls` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.kls`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.kls.klsSchedule({ season: 2026, parsed: true });
```

## Native API — Košarkaška liga Srbije (Serbia)

Flat (non-ESPN) wrappers for [Košarkaška liga Srbije (Serbia)](https://kss-live.com). Host: `https://kss-live.com`. Each method is exposed under BOTH its snake_case name `kls_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.kls`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `kls_box_players` / `klsBoxPlayers` | `https://kss-live.com/{game_id}/box.php` | `game_id`\* | — | `parse_kls_box_players` | — |
| `kls_box_teams` / `klsBoxTeams` | `https://kss-live.com/{game_id}/box.php` | `game_id`\* | — | `parse_kls_box_teams` | — |
| `kls_game` / `klsGame` | `https://kss-live.com/{game_id}/box.php` | `game_id`\* | — | `parse_kls_game` | — |
| `kls_pbp` / `klsPbp` | `https://kss-live.com/{game_id}/play_by_play.php` | `game_id`\* | — | `parse_kls_pbp` | — |
| `kls_periods` / `klsPeriods` | `https://kss-live.com/{game_id}/box.php` | `game_id`\* | — | `parse_kls_periods` | — |
| `kls_player_games` / `klsPlayerGames` | `https://kss-live.com/{season}/{phase}/{player_id}/igrac_stat.php` | `season`\*, `phase`\*, `player_id`\* | — | `parse_kls_player_games` | — |
| `kls_player_season_stats` / `klsPlayerSeasonStats` | `https://kss-live.com/{season}/{phase}/{team_id}/tim_podaci.php` | `season`\*, `phase`\*, `team_id`\* | — | `parse_kls_player_season_stats` | — |
| `kls_schedule` / `klsSchedule` | `https://kss-live.com/{season}/rezultati.php` | `season`\* | — | `parse_kls_schedule` | — |
| `kls_standings` / `klsStandings` | `https://kss-live.com/{season}/tabela.php` | `season`\* | — | `parse_kls_standings` | — |
| `kls_team_games` / `klsTeamGames` | `https://kss-live.com/{season}/{phase}/{team_id}/tim_podaci.php` | `season`\*, `phase`\*, `team_id`\* | — | `parse_kls_team_games` | — |

### Returns — `kls_box_players` / `klsBoxPlayers`

| col_name | type | description |
|---|---|---|
| `game_id` | character | END year, phase and the site's game number, e.g. 2026-2-10; unique over all seasons. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `team_id` | integer | The site's id of the team, numbered anew in each season and phase, so join on season and phase too. |
| `team` | character | Team name as the site writes it, in capitals and with the sponsor. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `player_id` | integer | The site's id of the player, numbered anew in each season and phase, so join on season and phase too. |
| `player_name` | character | Player's name as the site writes it, last name first. |
| `jersey_number` | character | Shirt number as text. |
| `is_starter` | logical | Whether the player was in the starting five. |
| `minutes` | integer | Minutes played, whole; five players' minutes added up for a team. |
| `points` | integer | Points scored by the player in the game. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds by players; team rebounds are in the plays only. |
| `defensive_rebounds` | integer | Defensive rebounds by players; team rebounds are in the plays only. |
| `assists` | integer | Assists credited to the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `blocks` | integer | Opponents' shots blocked by the player in the game. |
| `shots_blocked_against` | integer | Own shots blocked by the opponent. |
| `fouls` | integer | Fouls committed, a player's technical fouls included. |
| `fouls_drawn` | integer | Opponents' fouls committed on the player in the game. |
| `efficiency` | integer | The site's efficiency index (Ind.). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_box_teams` / `klsBoxTeams`

| col_name | type | description |
|---|---|---|
| `game_id` | character | END year, phase and the site's game number, e.g. 2026-2-10; unique over all seasons. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `team_id` | integer | The site's id of the team, numbered anew in each season and phase, so join on season and phase too. |
| `team` | character | Team name as the site writes it, in capitals and with the sponsor. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `minutes` | integer | Minutes played, whole; five players' minutes added up for a team. |
| `points` | integer | Points scored by the team in the game. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds by players; team rebounds are in the plays only. |
| `defensive_rebounds` | integer | Defensive rebounds by players; team rebounds are in the plays only. |
| `assists` | integer | Assists credited to the team in the game. |
| `steals` | integer | Steals credited to the team in the game. |
| `turnovers` | integer | Turnovers committed by the team in the game. |
| `blocks` | integer | Opponents' shots blocked by the team in the game. |
| `shots_blocked_against` | integer | Own shots blocked by the opponent. |
| `fouls` | integer | Fouls committed, a player's technical fouls included. |
| `fouls_drawn` | integer | Opponents' fouls committed on the team's players in the game. |
| `efficiency` | integer | The site's efficiency index (Ind.). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_game` / `klsGame`

| col_name | type | description |
|---|---|---|
| `game_id` | character | END year, phase and the site's game number, e.g. 2026-2-10; unique over all seasons. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `game_number` | integer | The site's number of the game; it starts at 1 in each season and phase. |
| `home_team_id` | integer | The site's id of the home team, numbered anew in each season and phase, so join on season and phase too. |
| `home_team` | character | Home team name as the site writes it, in capitals and with the sponsor. |
| `away_team_id` | integer | The site's id of the away team, numbered anew in each season and phase, so join on season and phase too. |
| `away_team` | character | Away team name as the site writes it, in capitals and with the sponsor. |
| `home_score` | integer | Points of the home team. |
| `away_score` | integer | Points of the away team. |
| `status` | character | final, or awarded for a result without a played game (such a game has no box score and no plays). |
| `attendance` | integer | Number of spectators; 0 when the site has none. |
| `officials` | character | The referees, last name first, joined with a semicolon. |
| `delegate` | character | The league's delegate (commissioner) at the game, last name first. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_pbp` / `klsPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | character | END year, phase and the site's game number, e.g. 2026-2-10; unique over all seasons. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `event_index` | integer | Position of the play in the game, from 1, oldest first. |
| `period` | integer | Period number: 1 to 4 for quarters, 5 on for overtimes. |
| `minute` | integer | Minute of the game the play falls in, from 1 (41 to 45 is the first overtime). 0 for the starters. A substitution in a break has the last minute played. Null on the rows that start or end a period or the game. |
| `team_id` | integer | The site's id of the team, numbered anew in each season and phase, so join on season and phase too. |
| `team` | character | Team name as the site writes it, in capitals and with the sponsor. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `event_type` | character | Kind of play: field_goal_made, field_goal_missed, free_throw_made, free_throw_missed, offensive_rebound, defensive_rebound, assist, steal, turnover, block, foul, technical_foul, bench_technical_foul, substitution, timeout, starter, game_start, period_end or game_end. |
| `description` | character | The site's own words, in Serbian. |
| `player_id` | integer | The site's id of the player, numbered anew in each season and phase, so join on season and phase too. Null on team rows. |
| `player_name` | character | Player's name as the site writes it, last name first. |
| `jersey_number` | character | Shirt number as text. |
| `other_player_id` | integer | The second player's id: who was fouled, whose shot was blocked, or who left the court; numbered anew in each season and phase, so join on season and phase too. |
| `other_player_name` | character | The second player's name, last name first. |
| `other_jersey_number` | character | The second player's shirt number as text. |
| `shot_value` | integer | Points the attempt is worth: 1, 2 or 3; null on rows that are no attempt. |
| `shot_made` | logical | Whether the attempt went in; null on rows that are no attempt. |
| `shot_zone` | integer | The site's number (1 to 6) of the court zone a field goal was tried from. The site has no key to the numbers; about 85% of the two-pointers in 30 games are from 5, and no three-pointer is. In a 2023-24 game all two-pointers are from 5 and all but one of the threes from 1, which looks like a default. |
| `points` | integer | Points the play scored: 0 for a miss, null on rows that are no attempt. |
| `turnover_type` | character | The site's Serbian word for the turnover, e.g. koraci (traveling) or loše dodavanje (bad pass). |
| `home_score` | integer | Home score after the play; null on the rows that start or end a period or the game. |
| `away_score` | integer | Away score after the play; null on the rows that start or end a period or the game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_periods` / `klsPeriods`

| col_name | type | description |
|---|---|---|
| `game_id` | character | END year, phase and the site's game number, e.g. 2026-2-10; unique over all seasons. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `period` | integer | Period number: 1 to 4 for quarters, 5 for overtime (the site has one column for it). |
| `home_team_id` | integer | The site's id of the home team, numbered anew in each season and phase, so join on season and phase too. |
| `away_team_id` | integer | The site's id of the away team, numbered anew in each season and phase, so join on season and phase too. |
| `home_score` | integer | Points the home team scored in the period. |
| `away_score` | integer | Points the away team scored in the period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_player_games` / `klsPlayerGames`

| col_name | type | description |
|---|---|---|
| `game_id` | character | END year, phase and the site's game number, e.g. 2026-2-10; unique over all seasons. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `matchup` | character | The two teams' three-letter codes, home team first, e.g. PAR-SLO. |
| `player_id` | integer | The site's id of the player, numbered anew in each season and phase, so join on season and phase too. |
| `player` | character | Player's name, last name first, with the team in brackets. |
| `minutes` | integer | Minutes played, whole. |
| `points` | integer | Points scored by the player in the game. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds by players; team rebounds are in the plays only. |
| `defensive_rebounds` | integer | Defensive rebounds by players; team rebounds are in the plays only. |
| `assists` | integer | Assists credited to the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `blocks` | integer | Opponents' shots blocked by the player in the game. |
| `shots_blocked_against` | integer | Own shots blocked by the opponent. |
| `fouls` | integer | Fouls committed, a player's technical fouls included. |
| `fouls_drawn` | integer | Opponents' fouls committed on the player in the game. |
| `efficiency` | integer | The site's efficiency index (Ind.). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_player_season_stats` / `klsPlayerSeasonStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `team_id` | integer | The site's id of the team, numbered anew in each season and phase, so join on season and phase too. |
| `team` | character | Team name as the site writes it, in capitals and with the sponsor. |
| `player_id` | integer | The site's id of the player, numbered anew in each season and phase, so join on season and phase too. |
| `player_name` | character | Player's name as the site writes it, last name first. |
| `games` | integer | Games played by the player over the season's phase. |
| `minutes` | integer | Minutes played, whole. |
| `points` | integer | Points scored by the player over the season's phase. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds by players; team rebounds are in the plays only. |
| `defensive_rebounds` | integer | Defensive rebounds by players; team rebounds are in the plays only. |
| `assists` | integer | Assists credited to the player over the season's phase. |
| `steals` | integer | Steals credited to the player over the season's phase. |
| `turnovers` | integer | Turnovers committed by the player over the season's phase. |
| `blocks` | integer | Opponents' shots blocked by the player over the season's phase. |
| `shots_blocked_against` | integer | Own shots blocked by the opponent. |
| `fouls` | integer | Fouls committed, a player's technical fouls included. |
| `fouls_drawn` | integer | Opponents' fouls committed on the player over the season's phase. |
| `efficiency` | integer | The site's efficiency index (Ind.). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_schedule` / `klsSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | character | END year, phase and the site's game number, e.g. 2026-2-10; unique over all seasons. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `game_number` | integer | The site's number of the game; it starts at 1 in each season and phase. |
| `round` | integer | Round (kolo) of the regular season; null in the playoffs. |
| `game_date` | date | Local (Serbian) calendar date of the game; null for a postponed game without a new date, and in the playoffs, for which the site gives none. |
| `tipoff_local` | datetime | Scheduled start in Serbian local time, without a time zone; null while the site gives no hour, and in the playoffs. |
| `is_postponed` | logical | Whether the calendar shows the game as postponed (odloženo), without a new date; null in the playoffs, which have no calendar. |
| `home_team_id` | integer | The site's id of the home team, numbered anew in each season and phase, so join on season and phase too. |
| `home_team` | character | Home team name as the site writes it, in capitals and with the sponsor. |
| `away_team_id` | integer | The site's id of the away team, numbered anew in each season and phase, so join on season and phase too. |
| `away_team` | character | Away team name as the site writes it, in capitals and with the sponsor. |
| `home_score` | integer | Points of the home team; null until the game is played. While a regular-season game is played it may be the running score. |
| `away_score` | integer | Points of the away team; null until the game is played. While a regular-season game is played it may be the running score. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_standings` / `klsStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `position` | integer | Place in the table. |
| `team_id` | integer | The site's id of the team, numbered anew in each season and phase, so join on season and phase too. |
| `team` | character | Team name as the site writes it, in capitals and with the sponsor. |
| `games` | integer | Games the team has played in this table. |
| `wins` | integer | Games the team has won in this table. |
| `losses` | integer | Games the team has lost in this table. |
| `points_for` | integer | Points the team has scored in all games of this table. |
| `points_against` | integer | Points allowed. |
| `points` | integer | Table points: two for a win, one for a loss. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kls_team_games` / `klsTeamGames`

| col_name | type | description |
|---|---|---|
| `game_id` | character | END year, phase and the site's game number, e.g. 2026-2-10; unique over all seasons. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `phase` | integer | 1 for the regular season, 2 for the playoffs. |
| `matchup` | character | The two teams' three-letter codes, home team first, e.g. PAR-SLO. |
| `team_id` | integer | The site's id of the team, numbered anew in each season and phase, so join on season and phase too. |
| `team` | character | Team name as the site writes it, in capitals and with the sponsor. |
| `points` | integer | Points scored by the team in the game. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds by players; team rebounds are in the plays only. |
| `defensive_rebounds` | integer | Defensive rebounds by players; team rebounds are in the plays only. |
| `assists` | integer | Assists credited to the team in the game. |
| `steals` | integer | Steals credited to the team in the game. |
| `turnovers` | integer | Turnovers committed by the team in the game. |
| `blocks` | integer | Opponents' shots blocked by the team in the game. |
| `shots_blocked_against` | integer | Own shots blocked by the opponent. |
| `fouls` | integer | Fouls committed, a player's technical fouls included. |
| `fouls_drawn` | integer | Opponents' fouls committed on the team's players in the game. |
| `efficiency` | integer | The site's efficiency index (Ind.). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/kls.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
