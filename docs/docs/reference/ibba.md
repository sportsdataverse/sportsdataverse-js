---
title: ibba
sidebar_label: ibba
sidebar_position: 103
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


# `ibba` — native provider reference

- **namespace:** `sdv.ibba` *(standalone — not an ESPN league)*
- **families:** IBBA (Israeli Premier League) and Segev Stats, IBBA (Israeli Premier League) and Segev Stats
- **wrappers:** 22 native

`ibba` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.ibba`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.ibba.ibbaGames({ board_id: 5, board_round: 1, season: 2026, parsed: true });
```

## Native API — IBBA (Israeli Premier League) and Segev Stats

Flat (non-ESPN) wrappers for [IBBA (Israeli Premier League) and Segev Stats](https://basket.co.il). Host: `https://basket.co.il/ws/ws.asmx`. Each method is exposed under BOTH its snake_case name `ibba_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.ibba`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `ibba_boards` / `ibbaBoards` | `https://basket.co.il/ws/ws.asmx/Boards` | — | `season` → `cYear` | `parse_ibba_boards` | — |
| `ibba_boards_ex` / `ibbaBoardsEx` | `https://basket.co.il/ws/ws.asmx/BoardsEx` | — | `team_uid`, `season` → `cYear` | `parse_ibba_boards_ex` | — |
| `ibba_box_score` / `ibbaBoxScore` | `https://basket.co.il/ws/ws.asmx/Boxscore` | — | `game_id`, `season` → `cYear` | `parse_ibba_box_score` | — |
| `ibba_coaches` / `ibbaCoaches` | `https://basket.co.il/ws/ws.asmx/Coaches` | — | `team_id`, `team_uid`, `season` → `cYear` | `parse_ibba_coaches` | — |
| `ibba_configuration` / `ibbaConfiguration` | `https://basket.co.il/ws/ws.asmx/Configuration` | — | `season` → `cYear` | `parse_ibba_configuration` | — |
| `ibba_games` / `ibbaGames` | `https://basket.co.il/ws/ws.asmx/Games` | — | `season` → `cYear`, `board_id`, `board_round`, `team_id`, `team_uid`, `game_id` | `parse_ibba_games` | — |
| `ibba_games_by_team` / `ibbaGamesByTeam` | `https://basket.co.il/ws/ws.asmx/GamesByTeam` | — | `team_uid`, `season` → `cYear` | `parse_ibba_games_by_team` | — |
| `ibba_games_ex` / `ibbaGamesEx` | `https://basket.co.il/ws/ws.asmx/GamesEx` | — | `team_uid`, `season` → `cYear`, `board_id` | `parse_ibba_games_ex` | — |
| `ibba_leaders` / `ibbaLeaders` | `https://basket.co.il/ws/ws.asmx/LeaderByType` | — | `stat_type`, `season` → `cYear`, `team_id` | `parse_ibba_leaders` | — |
| `ibba_player` / `ibbaPlayer` | `https://basket.co.il/ws/ws.asmx/PlayerById` | — | `player_id`, `season` → `cYear` | `parse_ibba_player` | — |
| `ibba_player_stats` / `ibbaPlayerStats` | `https://basket.co.il/ws/ws.asmx/PlayerStatsById` | — | `player_id`, `season` → `cYear`, `is_averages` → `isAverages`, `is_playoff` → `isPlayOff` | `parse_ibba_player_stats` | — |
| `ibba_players` / `ibbaPlayers` | `https://basket.co.il/ws/ws.asmx/Players` | — | `team_id`, `team_uid`, `season` → `cYear` | `parse_ibba_players` | — |
| `ibba_stats_types` / `ibbaStatsTypes` | `https://basket.co.il/ws/ws.asmx/StatsTypes` | — | — | `parse_ibba_stats_types` | — |
| `ibba_team` / `ibbaTeam` | `https://basket.co.il/ws/ws.asmx/TeamById` | — | `team_id`, `team_uid`, `season` → `cYear` | `parse_ibba_team` | — |
| `ibba_team_stats` / `ibbaTeamStats` | `https://basket.co.il/ws/ws.asmx/TeamStatsById` | — | `team_id`, `season` → `cYear`, `is_averages` → `isAverages`, `is_playoff` → `isPlayOff` | `parse_ibba_team_stats` | — |
| `ibba_teams` / `ibbaTeams` | `https://basket.co.il/ws/ws.asmx/Teams` | — | `season` → `cYear`, `board_id` | `parse_ibba_teams` | — |

### Returns — `ibba_boards` / `ibbaBoards`

| col_name | type | description |
|---|---|---|
| `board_id` | integer | Competition (board) id: 5 league, 10 cup, 16 / 26 / 17 playoff quarterfinals / semifinals / final, 33 play-in, 34 Supercup, 11 the 2004-05 semifinal group; 1001+ external competitions (1001 EuroLeague, 1003 Champions League, 1005 pre-season, 1008 EuroBasket, 1012 EuroCup, 1013 State Cup). |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `board_name_he` | character | Competition name in Hebrew, HTML-unescaped. |
| `board_title_he` | character | Sponsor-branded competition name in Hebrew ('ליגת Winner סל' = Winner League). |
| `category_he` | character | Competition format in Hebrew: 'טבלה' = table, 'נוק אאוט' = knockout, 'סדרה' = series. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_boards_ex` / `ibbaBoardsEx`

| col_name | type | description |
|---|---|---|
| `board_id` | integer | Competition (board) id: 5 league, 10 cup, 16 / 26 / 17 playoff quarterfinals / semifinals / final, 33 play-in, 34 Supercup, 11 the 2004-05 semifinal group; 1001+ external competitions (1001 EuroLeague, 1003 Champions League, 1005 pre-season, 1008 EuroBasket, 1012 EuroCup, 1013 State Cup). |
| `board_name_he` | character | Competition name in Hebrew, HTML-unescaped. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_box_score` / `ibbaBoxScore`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player-season id (key space: IBBA player registrations; a NEW id every season, e.g. Jaylen Hoard = 21912 in 2025-26 and 25997 in 2026-27; the ASMX host has no cross-season person id). Joins ibba_players, ibba_player, ibba_box_score and ibba_leaders; null on the team-credited and TOTAL box rows. |
| `jersey` | character | Jersey number as a zero-padded string ('02'); a box score also uses '_TEAM' and 'TOTAL' for its two non-player lines. |
| `team_id` | integer | Team-season id (key space: IBBA team registrations; a NEW id every season for the same club, e.g. Maccabi Tel Aviv = 1109 in 2025-26 and 2111 in 2026-27). Joins ibba_teams, ibba_players, ibba_coaches, ibba_box_score and the games' home / away ids. |
| `game_id` | integer | IBBA game id (key space: basket.co.il games). Joins ibba_games to ibba_box_score; in ibba_games_ex it is an EXTERNAL game id (the ig_ space, e.g. 8888 for a pre-season game). |
| `board_id` | integer | Board id of the game (5 = league). |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `round` | integer | Round (game number) of the game within its board. |
| `starter` | logical | True when the player started the game. |
| `minutes` | integer | Minutes played, whole minutes; a TOTAL line holds the team's player-minutes (200 plus 25 per overtime). |
| `pts` | integer | Points scored by the player or team (free throws included). |
| `fg2m` | integer | Two-point field goals made. |
| `fg2a` | integer | Two-point field goals attempted (verified equal to Segev made + missed). |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3m` | integer | Three-point field goals made. |
| `fg3a` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ftm` | integer | Free throws made. |
| `fta` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `dreb` | integer | Defensive rebounds. |
| `oreb` | integer | Offensive rebounds. |
| `reb` | integer | Total rebounds. |
| `fouls_drawn` | integer | Fouls DRAWN: fouls opponents committed against the player or team (the wire's fouls_against; verified equal to Segev f_drawn). |
| `fouls` | integer | Fouls COMMITTED by the player or team (the wire's fouls_for; verified equal to Segev f). |
| `steals` | integer | Steals made by the player or team. |
| `turnovers` | integer | Turnovers (the wire's misspelt tournovers). |
| `assists` | integer | Assists credited to the player or team. |
| `blocks` | integer | Shots the player or team blocked. |
| `blocks_against` | integer | Own shots that were blocked. |
| `val` | integer | Efficiency rating (valuation; verified equal to Segev rate); -1 on 2004-05 team-credited lines. |
| `plus_minus` | integer | Plus-minus; 0 on every line of the 2004-05 sample (not recorded then, inferred). |
| `dunks` | integer | Dunks made by the player or team. |
| `row_type` | character | Kind of box line: player, team (actions credited to the team: team rebounds and turnovers) or total (the team's TOTAL line, equal to players plus team lines). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_coaches` / `ibbaCoaches`

| col_name | type | description |
|---|---|---|
| `coach_id` | integer | Coach id in the IBBA coach table (per team-season registration as far as the samples show; stability across seasons is unverified). |
| `coach_type` | integer | Staff role code: 1 = head coach, 2 = assistant coach (inferred from the Maccabi Tel Aviv sample). |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `team_id` | integer | Team-season id (key space: IBBA team registrations; a NEW id every season for the same club, e.g. Maccabi Tel Aviv = 1109 in 2025-26 and 2111 in 2026-27). Joins ibba_teams, ibba_players, ibba_coaches, ibba_box_score and the games' home / away ids. |
| `coach_name_he` | character | Coach name in Hebrew, HTML-unescaped. |
| `coach_name` | character | Coach name in English. |
| `is_replaced` | logical | True when the person was replaced during the season (left the roster or staff). |
| `photo_path` | character | Site-relative path of the photo (team or player picture); prefix with https://www.basket.co.il. |
| `sort_order` | integer | Display order of the coach within the staff list (mOrder). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_configuration` / `ibbaConfiguration`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `season_label` | character | Season label as 'YYYY-YY' ('2025-26', '2004-05'). |
| `red_line` | integer | Standings position the site draws its cut line under (12 in 2025-26, 10 in 2004-05); meaning inferred. |
| `active_board_id` | integer | Board id the site treats as the active competition (17 = final series in 2025-26, 5 = league in 2004-05); meaning inferred. |
| `next_round` | integer | Next round (game number) to be played; meaning inferred. |
| `total_rounds` | integer | Rounds in the regular season (32 in 2025-26, 22 in 2004-05); meaning inferred. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_games` / `ibbaGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | IBBA game id (key space: basket.co.il games). Joins ibba_games to ibba_box_score; in ibba_games_ex it is an EXTERNAL game id (the ig_ space, e.g. 8888 for a pre-season game). |
| `game_date` | date | Local Israel date of the game. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `home_team_id` | integer | Home team-season id (team1 on the wire; verified home against Segev). On external boards (board_id \>= 1001) an external-team id (the ig_team_ space), not a team-season. |
| `away_team_id` | integer | Away team-season id (team2 on the wire). On external boards an external-team id. |
| `home_team_he` | character | Home team name in Hebrew, HTML-unescaped. |
| `away_team_he` | character | Away team name in Hebrew, HTML-unescaped. |
| `home_team` | character | Home team name in English; null for external games, which carry Hebrew names only. |
| `away_team` | character | Away team name in English; null for external games. |
| `home_logo_url` | character | Absolute URL of the home team logo. |
| `away_logo_url` | character | Absolute URL of the away team logo. |
| `home_score` | integer | Home final score; 0 before the game is played. |
| `away_score` | integer | Away final score; 0 before the game is played. |
| `board_id` | integer | Competition (board) id: 5 league, 10 cup, 16 / 26 / 17 playoff quarterfinals / semifinals / final, 33 play-in, 34 Supercup, 11 the 2004-05 semifinal group; 1001+ external competitions (1001 EuroLeague, 1003 Champions League, 1005 pre-season, 1008 EuroBasket, 1012 EuroCup, 1013 State Cup). |
| `board_name_he` | character | Competition name in Hebrew, HTML-unescaped. |
| `board_name` | character | Competition name in English ('Winner League'); null for external boards. |
| `round` | integer | Round (game number) within the board; null for external games. |
| `tip_off` | character | Tip-off 'HH:MM', local Israel time, as text; null in 2004-05. It can disagree with Segev (game 26646: 20:15 here, 19:30 in Segev). |
| `venue_he` | character | Venue in Hebrew, HTML-unescaped; null in 2004-05. |
| `venue` | character | Venue in English, HTML-unescaped; null in 2004-05. |
| `referees_he` | character | Referees' names in Hebrew, comma-separated; ', , ' when unknown. |
| `attendance` | integer | Attendance; 0 when unknown. |
| `overtime` | logical | True when the game went to overtime. |
| `overtimes` | integer | Number of overtime periods played. |
| `home_score_by_period` | character | Home points per period, pipe-separated ('18\|23\|30\|21'); null for external games. |
| `away_score_by_period` | character | Away points per period, pipe-separated ('29\|26\|27\|22'); null for external games. |
| `tickets_url` | character | Ticketing URL; null when none. |
| `external_id` | character | The wire's ExternalID: the Segev game id (a string) for league games, a news URL for pre-season games. An id from before 2020-21 now belongs to another game at Segev. |
| `segev_game_id` | integer | external_id read as an integer Segev game id (digits only) for games from 2020-21 on, else null; joins ibba_segev_* game_id. Derived by the parser. |
| `is_external` | logical | True when board_id \>= 1001 (an external competition, whose team ids are not team-seasons). Derived by the parser. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_games_by_team` / `ibbaGamesByTeam`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | IBBA game id (key space: basket.co.il games). Joins ibba_games to ibba_box_score; in ibba_games_ex it is an EXTERNAL game id (the ig_ space, e.g. 8888 for a pre-season game). |
| `game_date` | date | Local Israel date of the game. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `home_team_id` | integer | Home team-season id (team1 on the wire; verified home against Segev). On external boards (board_id \>= 1001) an external-team id (the ig_team_ space), not a team-season. |
| `away_team_id` | integer | Away team-season id (team2 on the wire). On external boards an external-team id. |
| `home_team_he` | character | Home team name in Hebrew, HTML-unescaped. |
| `away_team_he` | character | Away team name in Hebrew, HTML-unescaped. |
| `home_team` | character | Home team name in English; null for external games, which carry Hebrew names only. |
| `away_team` | character | Away team name in English; null for external games. |
| `home_logo_url` | character | Absolute URL of the home team logo. |
| `away_logo_url` | character | Absolute URL of the away team logo. |
| `home_score` | integer | Home final score; 0 before the game is played. |
| `away_score` | integer | Away final score; 0 before the game is played. |
| `board_id` | integer | Competition (board) id: 5 league, 10 cup, 16 / 26 / 17 playoff quarterfinals / semifinals / final, 33 play-in, 34 Supercup, 11 the 2004-05 semifinal group; 1001+ external competitions (1001 EuroLeague, 1003 Champions League, 1005 pre-season, 1008 EuroBasket, 1012 EuroCup, 1013 State Cup). |
| `board_name_he` | character | Competition name in Hebrew, HTML-unescaped. |
| `board_name` | character | Competition name in English ('Winner League'); null for external boards. |
| `round` | integer | Round (game number) within the board; null for external games. |
| `tip_off` | character | Tip-off 'HH:MM', local Israel time, as text; null in 2004-05. It can disagree with Segev (game 26646: 20:15 here, 19:30 in Segev). |
| `venue_he` | character | Venue in Hebrew, HTML-unescaped; null in 2004-05. |
| `venue` | character | Venue in English, HTML-unescaped; null in 2004-05. |
| `referees_he` | character | Referees' names in Hebrew, comma-separated; ', , ' when unknown. |
| `attendance` | integer | Attendance; 0 when unknown. |
| `overtime` | logical | True when the game went to overtime. |
| `overtimes` | integer | Number of overtime periods played. |
| `home_score_by_period` | character | Home points per period, pipe-separated ('18\|23\|30\|21'); null for external games. |
| `away_score_by_period` | character | Away points per period, pipe-separated ('29\|26\|27\|22'); null for external games. |
| `tickets_url` | character | Ticketing URL; null when none. |
| `external_id` | character | The wire's ExternalID: the Segev game id (a string) for league games, a news URL for pre-season games. An id from before 2020-21 now belongs to another game at Segev. |
| `segev_game_id` | integer | external_id read as an integer Segev game id (digits only) for games from 2020-21 on, else null; joins ibba_segev_* game_id. Derived by the parser. |
| `is_external` | logical | True when board_id \>= 1001 (an external competition, whose team ids are not team-seasons). Derived by the parser. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_games_ex` / `ibbaGamesEx`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | IBBA game id (key space: basket.co.il games). Joins ibba_games to ibba_box_score; in ibba_games_ex it is an EXTERNAL game id (the ig_ space, e.g. 8888 for a pre-season game). |
| `game_date` | date | Local Israel date of the game. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `home_team_id` | integer | Home team-season id (team1 on the wire; verified home against Segev). On external boards (board_id \>= 1001) an external-team id (the ig_team_ space), not a team-season. |
| `away_team_id` | integer | Away team-season id (team2 on the wire). On external boards an external-team id. |
| `home_team_he` | character | Home team name in Hebrew, HTML-unescaped. |
| `away_team_he` | character | Away team name in Hebrew, HTML-unescaped. |
| `home_logo_url` | character | Absolute URL of the home team logo. |
| `away_logo_url` | character | Absolute URL of the away team logo. |
| `home_score` | integer | Home final score; 0 before the game is played. |
| `away_score` | integer | Away final score; 0 before the game is played. |
| `board_id` | integer | Competition (board) id: 5 league, 10 cup, 16 / 26 / 17 playoff quarterfinals / semifinals / final, 33 play-in, 34 Supercup, 11 the 2004-05 semifinal group; 1001+ external competitions (1001 EuroLeague, 1003 Champions League, 1005 pre-season, 1008 EuroBasket, 1012 EuroCup, 1013 State Cup). |
| `board_name_he` | character | Competition name in Hebrew, HTML-unescaped. |
| `round` | integer | Round (game number) within the board; null for external games. |
| `tip_off` | character | Tip-off 'HH:MM', local Israel time, as text; null in 2004-05. It can disagree with Segev (game 26646: 20:15 here, 19:30 in Segev). |
| `venue_he` | character | Venue in Hebrew, HTML-unescaped; null in 2004-05. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_leaders` / `ibbaLeaders`

| col_name | type | description |
|---|---|---|
| `value` | numeric | The leader's value in the requested category (per-game average, percentage or count). |
| `games` | integer | Games the leader played. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `team_id` | integer | Team-season id of the leader's team. |
| `jersey` | character | The leader's jersey number as a zero-padded string. |
| `player_id` | integer | Player-season id (key space: IBBA player registrations; a NEW id every season, e.g. Jaylen Hoard = 21912 in 2025-26 and 25997 in 2026-27; the ASMX host has no cross-season person id). Joins ibba_players, ibba_player, ibba_box_score and ibba_leaders; null on the team-credited and TOTAL box rows. |
| `player_name_he` | character | Player name in Hebrew, HTML-unescaped. |
| `photo_path` | character | Site-relative path of the photo (team or player picture); prefix with https://www.basket.co.il. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_player` / `ibbaPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player-season id (key space: IBBA player registrations; a NEW id every season, e.g. Jaylen Hoard = 21912 in 2025-26 and 25997 in 2026-27; the ASMX host has no cross-season person id). Joins ibba_players, ibba_player, ibba_box_score and ibba_leaders; null on the team-credited and TOTAL box rows. |
| `jersey` | character | Jersey number as a zero-padded string ('02'); a box score also uses '_TEAM' and 'TOTAL' for its two non-player lines. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `team_id` | integer | Team-season id (key space: IBBA team registrations; a NEW id every season for the same club, e.g. Maccabi Tel Aviv = 1109 in 2025-26 and 2111 in 2026-27). Joins ibba_teams, ibba_players, ibba_coaches, ibba_box_score and the games' home / away ids. |
| `player_name_he` | character | Player name in Hebrew, HTML-unescaped. |
| `player_name` | character | Player name in English, HTML-unescaped. |
| `is_replaced` | logical | True when the person was replaced during the season (left the roster or staff). |
| `is_local` | logical | True for an Israeli (local) player; the isr_ leader categories count only these. |
| `photo_path` | character | Site-relative path of the photo (team or player picture); prefix with https://www.basket.co.il. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_player_stats` / `ibbaPlayerStats`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player-season id (key space: IBBA player registrations; a NEW id every season, e.g. Jaylen Hoard = 21912 in 2025-26 and 25997 in 2026-27; the ASMX host has no cross-season person id). Joins ibba_players, ibba_player, ibba_box_score and ibba_leaders; null on the team-credited and TOTAL box rows. |
| `jersey` | character | Jersey number as a zero-padded string ('02'); a box score also uses '_TEAM' and 'TOTAL' for its two non-player lines. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `team_id` | integer | Team-season id (key space: IBBA team registrations; a NEW id every season for the same club, e.g. Maccabi Tel Aviv = 1109 in 2025-26 and 2111 in 2026-27). Joins ibba_teams, ibba_players, ibba_coaches, ibba_box_score and the games' home / away ids. |
| `games` | integer | Games played (in the standings or in the season stats). |
| `minutes` | numeric | Minutes played, whole minutes; a TOTAL line holds the team's player-minutes (200 plus 25 per overtime). Season total, or the per-game average when is_averages is true. |
| `pts` | numeric | Points scored by the player or team (free throws included). Season total, or the per-game average when is_averages is true. |
| `fg2m` | numeric | Two-point field goals made. Season total, or the per-game average when is_averages is true. |
| `fg2a` | numeric | Two-point field goals attempted (verified equal to Segev made + missed). Season total, or the per-game average when is_averages is true. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. Season total, or the per-game average when is_averages is true. |
| `fg3m` | numeric | Three-point field goals made. Season total, or the per-game average when is_averages is true. |
| `fg3a` | numeric | Three-point field goals attempted. Season total, or the per-game average when is_averages is true. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. Season total, or the per-game average when is_averages is true. |
| `ftm` | numeric | Free throws made. Season total, or the per-game average when is_averages is true. |
| `fta` | numeric | Free throws attempted. Season total, or the per-game average when is_averages is true. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. Season total, or the per-game average when is_averages is true. |
| `dreb` | numeric | Defensive rebounds. Season total, or the per-game average when is_averages is true. |
| `oreb` | numeric | Offensive rebounds. Season total, or the per-game average when is_averages is true. |
| `reb` | numeric | Total rebounds. Season total, or the per-game average when is_averages is true. |
| `fouls_drawn` | numeric | Fouls DRAWN: fouls opponents committed against the player or team (the wire's fouls_against; verified equal to Segev f_drawn). Season total, or the per-game average when is_averages is true. |
| `fouls` | numeric | Fouls COMMITTED by the player or team (the wire's fouls_for; verified equal to Segev f). Season total, or the per-game average when is_averages is true. |
| `steals` | numeric | Steals made by the player or team. Season total, or the per-game average when is_averages is true. |
| `turnovers` | numeric | Turnovers (the wire's misspelt tournovers). Season total, or the per-game average when is_averages is true. |
| `assists` | numeric | Assists credited to the player or team. Season total, or the per-game average when is_averages is true. |
| `blocks` | numeric | Shots the player or team blocked. Season total, or the per-game average when is_averages is true. |
| `blocks_against` | numeric | Own shots that were blocked. Season total, or the per-game average when is_averages is true. |
| `val` | numeric | Efficiency rating (valuation; verified equal to Segev rate); -1 on 2004-05 team-credited lines. Season total, or the per-game average when is_averages is true. |
| `plus_minus` | numeric | Plus-minus; 0 on every line of the 2004-05 sample (not recorded then, inferred). Season total, or the per-game average when is_averages is true. |
| `dunks` | numeric | Dunks made by the player or team. Season total, or the per-game average when is_averages is true. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_players` / `ibbaPlayers`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player-season id (key space: IBBA player registrations; a NEW id every season, e.g. Jaylen Hoard = 21912 in 2025-26 and 25997 in 2026-27; the ASMX host has no cross-season person id). Joins ibba_players, ibba_player, ibba_box_score and ibba_leaders; null on the team-credited and TOTAL box rows. |
| `jersey` | character | Jersey number as a zero-padded string ('02'); a box score also uses '_TEAM' and 'TOTAL' for its two non-player lines. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `team_id` | integer | Team-season id (key space: IBBA team registrations; a NEW id every season for the same club, e.g. Maccabi Tel Aviv = 1109 in 2025-26 and 2111 in 2026-27). Joins ibba_teams, ibba_players, ibba_coaches, ibba_box_score and the games' home / away ids. |
| `player_name_he` | character | Player name in Hebrew, HTML-unescaped. |
| `player_name` | character | Player name in English, HTML-unescaped. |
| `is_replaced` | logical | True when the person was replaced during the season (left the roster or staff). |
| `is_local` | logical | True for an Israeli (local) player; the isr_ leader categories count only these. |
| `photo_path` | character | Site-relative path of the photo (team or player picture); prefix with https://www.basket.co.il. |
| `height_m` | numeric | Height in meters (1.93). |
| `position_he` | character | Position in Hebrew. |
| `position` | character | Position code: PG, G, G-F, F, F-C or C. |
| `birth_date` | date | Date of birth (public player bio); null when not published. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_stats_types` / `ibbaStatsTypes`

| col_name | type | description |
|---|---|---|
| `stat_type` | character | Stat category code to pass to ibba_leaders as stat_type (bracketed codes such as '[OR]' are literal). |
| `stat_name_he` | character | Stat category name in Hebrew. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_team` / `ibbaTeam`

| col_name | type | description |
|---|---|---|
| `team_uid` | integer | IBBA CLUB id, stable across seasons (Maccabi Tel Aviv = 10): the team_uid parameter of the roster routes. Not the per-season team_id. |
| `team_id` | integer | Team-season id (key space: IBBA team registrations; a NEW id every season for the same club, e.g. Maccabi Tel Aviv = 1109 in 2025-26 and 2111 in 2026-27). Joins ibba_teams, ibba_players, ibba_coaches, ibba_box_score and the games' home / away ids. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `team_name_he` | character | Team name in Hebrew, HTML-unescaped. |
| `team_short_name_he` | character | Short team name in Hebrew, HTML-unescaped. |
| `team_name` | character | Team name in English as registered for the season. |
| `team_short_name` | character | Short team name in English. |
| `wins` | integer | Games won in the season so far (standings line). |
| `losses` | integer | Games lost in the season so far (standings line). |
| `points_for` | integer | Points scored over the games played. |
| `points_against` | integer | Points conceded over the games played. |
| `table_points` | integer | Standings points (2 per win, 1 per loss in the league table). |
| `place` | integer | Rank in the standings of the board (1 = first). |
| `website_url` | character | Club website URL. |
| `photo_path` | character | Site-relative path of the photo (team or player picture); prefix with https://www.basket.co.il. |
| `icon_path` | character | Site-relative path of the small team icon. |
| `logo_url` | character | Absolute URL of the team logo. |
| `icon3_path` | character | Site-relative path of the third team icon variant. |
| `arena_id` | integer | Home arena id in the IBBA site's own arena table (no arena route is modeled). |
| `address_he` | character | Club address in Hebrew, HTML-unescaped. |
| `address` | character | Club address in English, HTML-unescaped. |
| `colors_he` | character | Team colors in Hebrew. |
| `colors` | character | Team colors in English. |
| `sponsors_he` | character | Club sponsors in Hebrew, comma-separated. |
| `sponsors` | character | Club sponsors in English, comma-separated. |
| `about_he` | character | Club profile in Hebrew as HTML markup (honors, history); not stripped. |
| `about` | character | Club profile in English as HTML markup; null when the club has none. |
| `facebook_url` | character | Club Facebook page URL; null when none. |
| `twitter_url` | character | Club Twitter / X profile URL; null when none. |
| `instagram_url` | character | Club Instagram profile URL; null when none. |
| `youtube_url` | character | Club YouTube channel URL; null when none. |
| `subscribe_url` | character | Season-ticket subscription URL; null when none. |
| `diary_url` | character | Calendar-subscription (add-to-diary) URL of the club's fixtures. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_team_stats` / `ibbaTeamStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `team_id` | integer | Team-season id (key space: IBBA team registrations; a NEW id every season for the same club, e.g. Maccabi Tel Aviv = 1109 in 2025-26 and 2111 in 2026-27). Joins ibba_teams, ibba_players, ibba_coaches, ibba_box_score and the games' home / away ids. |
| `games` | integer | Games played (in the standings or in the season stats). |
| `minutes` | numeric | Minutes played, whole minutes; a TOTAL line holds the team's player-minutes (200 plus 25 per overtime). Season total, or the per-game average when is_averages is true. |
| `pts` | numeric | Points scored by the player or team (free throws included). Season total, or the per-game average when is_averages is true. |
| `fg2m` | numeric | Two-point field goals made. Season total, or the per-game average when is_averages is true. |
| `fg2a` | numeric | Two-point field goals attempted (verified equal to Segev made + missed). Season total, or the per-game average when is_averages is true. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. Season total, or the per-game average when is_averages is true. |
| `fg3m` | numeric | Three-point field goals made. Season total, or the per-game average when is_averages is true. |
| `fg3a` | numeric | Three-point field goals attempted. Season total, or the per-game average when is_averages is true. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. Season total, or the per-game average when is_averages is true. |
| `ftm` | numeric | Free throws made. Season total, or the per-game average when is_averages is true. |
| `fta` | numeric | Free throws attempted. Season total, or the per-game average when is_averages is true. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. Season total, or the per-game average when is_averages is true. |
| `dreb` | numeric | Defensive rebounds. Season total, or the per-game average when is_averages is true. |
| `oreb` | numeric | Offensive rebounds. Season total, or the per-game average when is_averages is true. |
| `reb` | numeric | Total rebounds. Season total, or the per-game average when is_averages is true. |
| `fouls_drawn` | numeric | Fouls DRAWN: fouls opponents committed against the player or team (the wire's fouls_against; verified equal to Segev f_drawn). Season total, or the per-game average when is_averages is true. |
| `fouls` | numeric | Fouls COMMITTED by the player or team (the wire's fouls_for; verified equal to Segev f). Season total, or the per-game average when is_averages is true. |
| `steals` | numeric | Steals made by the player or team. Season total, or the per-game average when is_averages is true. |
| `turnovers` | numeric | Turnovers (the wire's misspelt tournovers). Season total, or the per-game average when is_averages is true. |
| `assists` | numeric | Assists credited to the player or team. Season total, or the per-game average when is_averages is true. |
| `blocks` | numeric | Shots the player or team blocked. Season total, or the per-game average when is_averages is true. |
| `blocks_against` | numeric | Own shots that were blocked. Season total, or the per-game average when is_averages is true. |
| `val` | numeric | Efficiency rating (valuation; verified equal to Segev rate); -1 on 2004-05 team-credited lines. Season total, or the per-game average when is_averages is true. |
| `plus_minus` | numeric | Plus-minus; 0 on every line of the 2004-05 sample (not recorded then, inferred). Season total, or the per-game average when is_averages is true. |
| `dunks` | numeric | Dunks made by the player or team. Season total, or the per-game average when is_averages is true. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_teams` / `ibbaTeams`

| col_name | type | description |
|---|---|---|
| `team_uid` | integer | IBBA CLUB id, stable across seasons (Maccabi Tel Aviv = 10): the team_uid parameter of the roster routes. Not the per-season team_id. |
| `team_id` | integer | Team-season id (key space: IBBA team registrations; a NEW id every season for the same club, e.g. Maccabi Tel Aviv = 1109 in 2025-26 and 2111 in 2026-27). Joins ibba_teams, ibba_players, ibba_coaches, ibba_box_score and the games' home / away ids. |
| `season` | integer | Season END year as an integer (2026 = 2025-26): the host's own cYear, no mapping. |
| `team_name_he` | character | Team name in Hebrew, HTML-unescaped. |
| `team_short_name_he` | character | Short team name in Hebrew, HTML-unescaped. |
| `team_name` | character | Team name in English as registered for the season. |
| `team_short_name` | character | Short team name in English. |
| `board_id` | integer | Competition (board) id: 5 league, 10 cup, 16 / 26 / 17 playoff quarterfinals / semifinals / final, 33 play-in, 34 Supercup, 11 the 2004-05 semifinal group; 1001+ external competitions (1001 EuroLeague, 1003 Champions League, 1005 pre-season, 1008 EuroBasket, 1012 EuroCup, 1013 State Cup). |
| `place` | integer | Rank in the standings of the board (1 = first). |
| `games` | integer | Games played (in the standings or in the season stats). |
| `wins` | integer | Games won in the season so far (standings line). |
| `losses` | integer | Games lost in the season so far (standings line). |
| `points_for` | integer | Points scored over the games played. |
| `points_against` | integer | Points conceded over the games played. |
| `table_points` | integer | Standings points (2 per win, 1 per loss in the league table). |
| `logo_url` | character | Absolute URL of the team logo. |
| `photo_path` | character | Site-relative path of the photo (team or player picture); prefix with https://www.basket.co.il. |
| `address_he` | character | Club address in Hebrew, HTML-unescaped. |
| `sponsors_he` | character | Club sponsors in Hebrew, comma-separated. |
| `facebook_url` | character | Club Facebook page URL; null when none. |
| `twitter_url` | character | Club Twitter / X profile URL; null when none. |
| `instagram_url` | character | Club Instagram profile URL; null when none. |
| `youtube_url` | character | Club YouTube channel URL; null when none. |
| `ticket_url` | character | Ticket-sales URL; null when none. |
| `subscribe_url` | character | Season-ticket subscription URL; null when none. |
| `coaches_he` | character | Coaching staff as one Hebrew text ('מאמן: ..., עוזר מאמן: ...'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — IBBA (Israeli Premier League) and Segev Stats

Flat (non-ESPN) wrappers for [IBBA (Israeli Premier League) and Segev Stats](https://basket.co.il). Host: `https://stats.segevstats.com`. Each method is exposed under BOTH its snake_case name `ibba_segev_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.ibba`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `ibba_segev_game_info` / `ibbaSegevGameInfo` | `https://stats.segevstats.com/realtimestat_heb/api/` | — | `game_id` | `parse_ibba_segev_game_info` | — |
| `ibba_segev_pbp` / `ibbaSegevPbp` | `https://stats.segevstats.com/realtimestat_heb/api/` | — | `game_id` | `parse_ibba_segev_pbp` | — |
| `ibba_segev_period_scores` / `ibbaSegevPeriodScores` | `https://stats.segevstats.com/realtimestat_heb/api/` | — | `game_id` | `parse_ibba_segev_period_scores` | — |
| `ibba_segev_player_box` / `ibbaSegevPlayerBox` | `https://stats.segevstats.com/realtimestat_heb/api/` | — | `game_id` | `parse_ibba_segev_player_box` | — |
| `ibba_segev_rosters` / `ibbaSegevRosters` | `https://stats.segevstats.com/realtimestat_heb/api/` | — | `game_id` | `parse_ibba_segev_rosters` | — |
| `ibba_segev_team_box` / `ibbaSegevTeamBox` | `https://stats.segevstats.com/realtimestat_heb/api/` | — | `game_id` | `parse_ibba_segev_team_box` | — |

### Returns — `ibba_segev_game_info` / `ibbaSegevGameInfo`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Segev game id (key space: one flat sequence across seasons and competitions); equals the IBBA ibba_games segev_game_id (filled from 2020-21). Not an IBBA game id. |
| `start_time` | datetime | Scheduled tip-off in Israel local time as a naive datetime (the feed has no offset; it can differ from the IBBA tip_off by minutes). |
| `competition` | character | Competition name ('Winner League', 'Winner Cup', 'Women', 'Leumit', 'Noar', 'School', 'Preparation Games'): the reliable men's / women's discriminator. |
| `home_team_id` | integer | Home Segev team id (key space: Segev teams, stable across seasons and competitions; Maccabi Tel Aviv = 2). Not an IBBA team-season id. |
| `home_team` | character | Home team name in English, upper case; some women's teams end in ' (W)', not all. |
| `home_team_local` | character | Home team name in Hebrew (Latin sponsor words kept). |
| `home_short_name` | character | Home team short name in English, upper case. |
| `away_team_id` | integer | Away Segev team id (key space: Segev teams, stable across seasons and competitions). |
| `away_team` | character | Away team name in English, upper case. |
| `away_team_local` | character | Away team name in Hebrew (Latin sponsor words kept). |
| `away_short_name` | character | Away team short name in English, upper case. |
| `periods` | integer | Regulation periods in the game (4). |
| `finished` | logical | True once the game is final (the wrappers read finished games only). |
| `current_period` | integer | Current period, the last one played for a finished game (5+ means overtime). |
| `clock` | character | Game clock remaining as 'mm:ss' ('00:00' for a finished game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_segev_pbp` / `ibbaSegevPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Segev game id (key space: one flat sequence across seasons and competitions); equals the IBBA ibba_games segev_game_id (filled from 2020-21). Not an IBBA game id. |
| `action_id` | integer | Action id (key space: Segev actions; unique and increasing within one game, 500001 ... for game 50). |
| `parent_action_id` | integer | Id of the action this one follows from (rebound -\> missed shot, steal -\> turnover, assist or block -\> shot); null when none. |
| `period` | integer | Period number (1-4 regulation, 5+ overtime). |
| `clock` | character | Game clock remaining in the period as 'mm:ss', counting down from 10:00. |
| `user_time_utc` | character | Wall-clock time the scorer logged the action, 'HH:MM:SS', UTC (inferred: game 50 tipped at 18:40 Israel time and its first tick reads 15:42). |
| `type` | character | Action type: game, quarter, clock, substitution, shot, freeThrow, rebound, assist, steal, turnover, block, deflection, foul, foul-drawn or timeout. |
| `subtype` | character | Subtype by type: shot jump-shot / lay-up / dunk; rebound offensive / defensive; turnover bad-pass, ball-handling, travelling, ...; foul personal / technical / unsportsmanlike; start-of-game, end-of-quarter, ... |
| `team_id` | integer | Segev team id of the acting side (stable across seasons); null on game-level actions. |
| `player_id` | integer | Segev player id (key space: Segev players, stable across seasons: Jaylen Hoard = 1000 in games 50 and 419); null on team lines and on actions without a player. Not an IBBA player-season id. |
| `team_side` | character | Side of the game: home or away (the feed's homeTeam / awayTeam; an action's parameters.team 1 = home, 2 = away). |
| `jersey` | character | Jersey number (a string, not an id) of the acting player; null when none (team rebound, timeout). |
| `score_away` | integer | Away running score after a scoring action (the feed's score reads away-home); null otherwise. |
| `score_home` | integer | Home running score after a scoring action; null otherwise. |
| `player_points` | integer | The scorer's running points after a scoring action; null otherwise. |
| `points` | integer | Shot value, 2 or 3; null on other actions. |
| `made` | character | Shot or free-throw result: made, missed, or blocked (shots only). |
| `x` | numeric | Shot x: across the half court, sideline to sideline, 0-1470, basket near 735; which sideline is 0 and the metric scale are unverified. |
| `y` | numeric | Shot y: distance out from the baseline, rim near 112-140, deepest observed 1176; metric scale unverified. |
| `fast_break` | logical | True when the shot or free throw came on a fast break. |
| `second_chance` | logical | True when the attempt followed an offensive rebound. |
| `points_from_turnover` | logical | True when the attempt came off an opponent turnover. |
| `free_throw_number` | integer | Which free throw of the set (1, 2, 3). |
| `free_throws_awarded` | integer | Free throws in the set. |
| `foul_kind` | character | Foul kind, shooting or offensive; absent on some fouls. 'shooting' also appears on technical and offensive-unsportsmanlike fouls, so it does not prove a shooting foul. |
| `fouled_on_jersey` | character | Jersey number (string) of the fouled player. |
| `foul_free_throws` | integer | Free throws the foul awards (the feed sends a string when non-zero, 0 otherwise). |
| `is_coach_foul` | logical | True on a foul charged to the coach or bench (player_id null); null otherwise. |
| `player_in_jersey` | character | Substitution: jersey of the player coming in; null on the row that records the player going out. |
| `player_out_jersey` | character | Substitution: jersey of the player going out; null on the row that records the player coming in. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_segev_period_scores` / `ibbaSegevPeriodScores`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Segev game id (key space: one flat sequence across seasons and competitions); equals the IBBA ibba_games segev_game_id (filled from 2020-21). Not an IBBA game id. |
| `period` | integer | Period number (1-4 regulation, 5+ overtime). |
| `home_points` | integer | Points the home side scored IN this period (not cumulative). |
| `away_points` | integer | Points the away side scored IN this period (not cumulative). |
| `home_fouls` | integer | Team fouls the home side committed in this period. |
| `away_fouls` | integer | Team fouls the away side committed in this period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_segev_player_box` / `ibbaSegevPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Segev game id (key space: one flat sequence across seasons and competitions); equals the IBBA ibba_games segev_game_id (filled from 2020-21). Not an IBBA game id. |
| `team_side` | character | Side of the game: home or away (the feed's homeTeam / awayTeam; an action's parameters.team 1 = home, 2 = away). |
| `team_id` | integer | Segev team id of the side (key space: Segev teams, stable across seasons). Not an IBBA team-season id; null on game-level actions. |
| `row_type` | character | player (one player's line) or team (actions credited to the team and no player, such as team rebounds and turnovers). |
| `player_id` | integer | Segev player id (key space: Segev players, stable across seasons: Jaylen Hoard = 1000 in games 50 and 419); null on team lines and on actions without a player. Not an IBBA player-season id. |
| `jersey_number` | integer | Jersey number as an integer. |
| `starter` | logical | True when the player was in the starting five. |
| `on_court` | logical | True when the player was on court at the final buzzer or the feed's last state. |
| `minutes` | character | Time played as 'mm:ss'. |
| `seconds_played` | integer | Time played in seconds, derived from minutes. |
| `plus_minus` | integer | Plus-minus while the player was on court, signed. |
| `fg2m` | integer | Two-point field goals made. |
| `fg2_missed` | integer | Two-point field goals MISSED (not attempted; attempts = made + missed, verified against the IBBA box score). |
| `fg3m` | integer | Three-point field goals made. |
| `fg3_missed` | integer | Three-point field goals MISSED (not attempted). |
| `ftm` | integer | Free throws made. |
| `ft_missed` | integer | Free throws MISSED (not attempted). |
| `dreb` | integer | Defensive rebounds. |
| `oreb` | integer | Offensive rebounds. |
| `fouls` | integer | Fouls committed (the feed's f; equals the IBBA fouls). |
| `fouls_drawn` | integer | Fouls drawn (the feed's f_drawn; equals the IBBA fouls_drawn). |
| `steals` | integer | Steals made by the player or team. |
| `turnovers` | integer | Turnovers committed by the player or team. |
| `assists` | integer | Assists credited to the player or team. |
| `blocks` | integer | Shots the player or team blocked. |
| `blocks_against` | integer | Own shots that were blocked. |
| `fast_break_pts` | integer | Fast-break points; for a team total it equals the P of the feed's 'P of N' fast-break stat. |
| `second_chance_pts` | integer | Second-chance points (scored after an offensive rebound). |
| `pts` | integer | Points scored by the player or side (free throws included). |
| `val` | integer | Efficiency rating (the feed's rate; equals the IBBA VAL). |
| `deflections` | integer | Deflections (count of deflection actions). |
| `recoveries` | integer | The feed's rec count; unverified, probably loose-ball recoveries. |
| `dunks` | integer | Dunks made by the player or side. |
| `offensive_fouls_drawn` | integer | Offensive fouls drawn (charges taken); inferred. |
| `and_ones` | integer | And-one plays (a made basket plus a foul); inferred. |
| `vps` | numeric | The feed's vps ratio with two decimals; its definition is unverified (it matches neither points per shot nor rate per minute). |
| `fg2a` | integer | Two-point field goals attempted, derived as made + missed. |
| `fg3a` | integer | Three-point field goals attempted, derived as made + missed. |
| `fta` | integer | Free throws attempted, derived as made + missed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_segev_rosters` / `ibbaSegevRosters`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Segev game id (key space: one flat sequence across seasons and competitions); equals the IBBA ibba_games segev_game_id (filled from 2020-21). Not an IBBA game id. |
| `team_side` | character | Side of the game: home or away (the feed's homeTeam / awayTeam; an action's parameters.team 1 = home, 2 = away). |
| `team_id` | integer | Segev team id of the roster's side (stable across seasons). |
| `player_id` | integer | Segev player id (key space: Segev players, stable across seasons: Jaylen Hoard = 1000 in games 50 and 419); null on team lines and on actions without a player. Not an IBBA player-season id. |
| `jersey_number` | integer | Jersey number as an integer. |
| `first_name` | character | First name in English, upper case. |
| `last_name` | character | Last name in English, upper case. |
| `first_name_local` | character | First name in Hebrew. |
| `last_name_local` | character | Last name in Hebrew. |
| `in_roster` | integer | Roster flag, 0 or 2 in the samples; meaning unverified. |
| `api_id` | integer | External player id as an integer: null or equal to the Segev player_id (both occur within one game); its source is unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibba_segev_team_box` / `ibbaSegevTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Segev game id (key space: one flat sequence across seasons and competitions); equals the IBBA ibba_games segev_game_id (filled from 2020-21). Not an IBBA game id. |
| `team_side` | character | Side of the game: home or away (the feed's homeTeam / awayTeam; an action's parameters.team 1 = home, 2 = away). |
| `team_id` | integer | Segev team id of the side (key space: Segev teams, stable across seasons). Not an IBBA team-season id; null on game-level actions. |
| `score` | integer | Final score of the side (homeScore / awayScore). |
| `timeouts` | integer | Timeouts the side took (the feed's homeTimeOut / awayTimeOut). |
| `time_leading` | character | Time the side led as 'mm:ss'. |
| `biggest_lead` | integer | The side's biggest lead in points. |
| `times_tied` | integer | Times the score was tied (same value for both sides). |
| `lead_changes` | integer | Lead changes (same value for both sides). |
| `fg2m` | integer | Two-point field goals made. |
| `fg2_missed` | integer | Two-point field goals MISSED (not attempted; attempts = made + missed, verified against the IBBA box score). |
| `fg3m` | integer | Three-point field goals made. |
| `fg3_missed` | integer | Three-point field goals MISSED (not attempted). |
| `ftm` | integer | Free throws made. |
| `ft_missed` | integer | Free throws MISSED (not attempted). |
| `dreb` | integer | Defensive rebounds. |
| `oreb` | integer | Offensive rebounds. |
| `fouls` | integer | Fouls committed (the feed's f; equals the IBBA fouls). |
| `fouls_drawn` | integer | Fouls drawn (the feed's f_drawn; equals the IBBA fouls_drawn). |
| `steals` | integer | Steals made by the player or team. |
| `turnovers` | integer | Turnovers committed by the player or team. |
| `assists` | integer | Assists credited to the player or team. |
| `blocks` | integer | Shots the player or team blocked. |
| `blocks_against` | integer | Own shots that were blocked. |
| `fast_break_pts` | integer | Fast-break points; for a team total it equals the P of the feed's 'P of N' fast-break stat. |
| `second_chance_pts` | integer | Second-chance points (scored after an offensive rebound). |
| `pts` | integer | Points scored by the player or side (free throws included). |
| `val` | integer | Efficiency rating (the feed's rate; equals the IBBA VAL). |
| `deflections` | integer | Deflections (count of deflection actions). |
| `recoveries` | integer | The feed's rec count; unverified, probably loose-ball recoveries. |
| `dunks` | integer | Dunks made by the player or side. |
| `offensive_fouls_drawn` | integer | Offensive fouls drawn (charges taken); inferred. |
| `and_ones` | integer | And-one plays (a made basket plus a foul); inferred. |
| `vps` | numeric | The feed's vps ratio with two decimals; its definition is unverified (it matches neither points per shot nor rate per minute). |
| `fg2a` | integer | Two-point field goals attempted, derived as made + missed. |
| `fg3a` | integer | Three-point field goals attempted, derived as made + missed. |
| `fta` | integer | Free throws attempted, derived as made + missed. |
| `pts_from_turnovers` | integer | Points scored off opponent turnovers (the feed renamed the key in 2026-27). |
| `pts_in_paint` | integer | Points scored in the paint (the feed renamed the key in 2026-27). |
| `starting_points` | integer | Points scored by the starting five. |
| `bench_points` | integer | Points scored by the bench. |
| `fast_break_possessions` | integer | The N of the feed's 'P of N' fast-break stat (fast-break possessions or attempts); unverified. Null before 2026-27 where the key differs. |
| `defensive_stops` | integer | Defensive stops; the feed adds it in 2026-27, null before. |
| `biggest_scoring_run` | character | Biggest scoring run as the feed prints it ('23-0 (36-6)'); 2026-27 on, null before. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/ibba.yaml (vendored from sdv-py) + tools/codegen/endpoints/ibba_segev.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
