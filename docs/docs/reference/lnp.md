---
title: lnp
sidebar_label: lnp
sidebar_position: 101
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


# `lnp` — native provider reference

- **namespace:** `sdv.lnp` *(standalone — not an ESPN league)*
- **families:** LNP (Italy, Serie A2)
- **wrappers:** 10 native

`lnp` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.lnp`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.lnp.lnpSchedule({ season: 2026, parsed: true });
```

## Native API — LNP (Italy, Serie A2)

Flat (non-ESPN) wrappers for [LNP (Italy, Serie A2)](https://www.legapallacanestro.com). Host: `https://www.legapallacanestro.com`. Each method is exposed under BOTH its snake_case name `lnp_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.lnp`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `lnp_box_players` / `lnpBoxPlayers` | `https://www.legapallacanestro.com/wp/match/{game_id}/{competition}/{season}` | `season`\*, `competition`\*, `game_id`\* | — | `parse_lnp_box_players` | — |
| `lnp_box_teams` / `lnpBoxTeams` | `https://www.legapallacanestro.com/wp/match/{game_id}/{competition}/{season}` | `season`\*, `competition`\*, `game_id`\* | — | `parse_lnp_box_teams` | — |
| `lnp_game` / `lnpGame` | `https://www.legapallacanestro.com/wp/match/{game_id}/{competition}/{season}` | `season`\*, `competition`\*, `game_id`\* | — | `parse_lnp_game` | — |
| `lnp_pbp` / `lnpPbp` | `https://www.legapallacanestro.com/wp/match/{game_id}/{competition}/{season}/play-by-play` | `season`\*, `competition`\*, `game_id`\* | — | `parse_lnp_pbp` | — |
| `lnp_periods` / `lnpPeriods` | `https://www.legapallacanestro.com/wp/match/{game_id}/{competition}/{season}` | `season`\*, `competition`\*, `game_id`\* | — | `parse_lnp_periods` | — |
| `lnp_player` / `lnpPlayer` | `https://www.legapallacanestro.com/giocatore/wp/{player_id}` | `player_id`\* | — | `parse_lnp_player` | — |
| `lnp_player_seasons` / `lnpPlayerSeasons` | `https://www.legapallacanestro.com/giocatore/wp/{player_id}` | `player_id`\* | — | `parse_lnp_player_seasons` | — |
| `lnp_roster` / `lnpRoster` | `https://www.legapallacanestro.com/squadra/wp/{team_id}` | `team_id`\* | — | `parse_lnp_roster` | — |
| `lnp_schedule` / `lnpSchedule` | `https://www.legapallacanestro.com/serie/1/archivio-storico/{season}` | `season`\* | — | `parse_lnp_schedule` | — |
| `lnp_standings` / `lnpStandings` | `https://www.legapallacanestro.com/serie/1/archivio-storico/classifiche/{season}/{competition}` | `season`\*, `competition`\* | — | `parse_lnp_standings` | — |

### Returns — `lnp_box_players` / `lnpBoxPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition` | character | The site's competition code within the season, e.g. ita2, ita2_a, ita2_ply; part of a game's key. |
| `game_id` | character | The site's game id. Ids are numbered anew every season, so a game's key is season, competition and game_id. |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; null when an old page carries none. |
| `team` | character | Team name of that season, sponsor included. |
| `opponent_id` | integer | The site's team id of the opponent; null when an old page carries none. |
| `opponent` | character | Name of the opponent. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `player_id` | character | The site's player id (A and digits), stable across seasons and clubs; null when the page gives none. |
| `player_name` | character | Player name as the page prints it. |
| `jersey_number` | character | Shirt number as text (0 and 00 differ); null in old games. |
| `is_starter` | logical | Whether the player was in the starting five. |
| `points` | integer | Points scored by the player in the game. |
| `minutes` | integer | Minutes played, rounded by the site to whole minutes; the players' sum on a team row. |
| `fouls` | integer | Personal fouls committed. |
| `fouls_drawn` | integer | Opponents' fouls committed on the player in the game. |
| `two_points_made` | integer | Two-point field goals made. |
| `two_points_attempted` | integer | Two-point field goals attempted. |
| `three_points_made` | integer | Three-point field goals made. |
| `three_points_attempted` | integer | Three-point field goals attempted. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `rebounds` | integer | Offensive and defensive rebounds together. |
| `blocks` | integer | Opponents' shots blocked by the player in the game. |
| `blocks_received` | integer | Own shots blocked by the opponent. |
| `turnovers` | integer | Turnovers committed. |
| `steals` | integer | Steals credited. |
| `assists` | integer | Assists credited. |
| `valuation` | integer | The league's valuation (index rating). |
| `offensive_efficiency` | numeric | The site's OER: points per possession used. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_box_teams` / `lnpBoxTeams`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition` | character | The site's competition code within the season, e.g. ita2, ita2_a, ita2_ply; part of a game's key. |
| `game_id` | character | The site's game id. Ids are numbered anew every season, so a game's key is season, competition and game_id. |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; null when an old page carries none. |
| `team` | character | Team name of that season, sponsor included. |
| `opponent_id` | integer | The site's team id of the opponent; null when an old page carries none. |
| `opponent` | character | Name of the opponent. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `points` | integer | Points scored by the team in the game. |
| `minutes` | integer | Minutes played, rounded by the site to whole minutes; the players' sum on a team row. |
| `fouls` | integer | Personal fouls committed. |
| `fouls_drawn` | integer | Opponents' fouls committed on the team's players in the game. |
| `two_points_made` | integer | Two-point field goals made. |
| `two_points_attempted` | integer | Two-point field goals attempted. |
| `three_points_made` | integer | Three-point field goals made. |
| `three_points_attempted` | integer | Three-point field goals attempted. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `rebounds` | integer | Offensive and defensive rebounds together. |
| `blocks` | integer | Opponents' shots blocked by the team in the game. |
| `blocks_received` | integer | Own shots blocked by the opponent. |
| `turnovers` | integer | Turnovers committed. |
| `steals` | integer | Steals credited. |
| `assists` | integer | Assists credited. |
| `valuation` | integer | The league's valuation (index rating). |
| `offensive_efficiency` | numeric | The site's OER: points per possession used. Null in four 2001-02 playoff games, where the site adds one player's line to both teams' totals; the other totals of these games leave it out. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_game` / `lnpGame`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition` | character | The site's competition code within the season, e.g. ita2, ita2_a, ita2_ply; part of a game's key. |
| `game_id` | character | The site's game id. Ids are numbered anew every season, so a game's key is season, competition and game_id. |
| `game_date` | date | Local (Italian) calendar date of the game. |
| `tipoff_local` | datetime | Scheduled start in Italian local time, without a time zone; null when the site has no time. |
| `home_team_id` | integer | The site's team id of the home team; null when the site gives names only (before 2016-17, clock rounds). |
| `home_team` | character | Home team name of that season. |
| `away_team_id` | integer | The site's team id of the away team; null when the site gives names only (before 2016-17, clock rounds). |
| `away_team` | character | Away team name of that season. |
| `home_score` | integer | Final points of the home team; null until the game is finished. |
| `away_score` | integer | Final points of the away team; null until the game is finished. |
| `overtimes` | integer | Number of overtimes played, from the period line. Where the line is level after four quarters and prints fewer, or there is no whole line, from the minutes both teams played. |
| `periods_match_final` | logical | Whether the points by period add up to the final score; null without a whole period line. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_pbp` / `lnpPbp`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition` | character | The site's competition code within the season, e.g. ita2, ita2_a, ita2_ply; part of a game's key. |
| `game_id` | character | The site's game id. Ids are numbered anew every season, so a game's key is season, competition and game_id. |
| `event_index` | integer | Position of the event in the game, from 1. |
| `period` | integer | Period number, read from the game clock: 1 to 4 for quarters, 5 on for overtimes. |
| `clock` | character | Time left in the period as MM:SS; null in 2012-13, when plays carry no time. |
| `seconds_remaining` | integer | Seconds left in the period; null in 2012-13. |
| `seconds_elapsed` | integer | Seconds played in the game so far, the clock the site prints; null in 2012-13. |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names; null when an old page carries none. |
| `team` | character | Team name of that season, sponsor included. |
| `opponent_id` | integer | The site's team id of the opponent; null when an old page carries none. |
| `opponent` | character | Name of the opponent. |
| `is_home` | logical | Whether the row's team is the home team; null on rows that belong to neither team. |
| `player_id` | character | The site's player id; null on team events, in 2012-13, and where the site links a player to a placeholder instead of an id (player_name is kept). |
| `player_name` | character | Player name as the plays print it, last name first; null on team events. |
| `event_type` | character | Kind of event: shot, free_throw, offensive_rebound, defensive_rebound, assist, turnover, steal, block, block_received (own shot blocked; through 2019-20 that shot has no missed-shot row of its own), block_or_received (2012-13, when the site does not tell the two apart), foul, technical_foul, foul_drawn, substitution_in, timeout, period_end, unlabeled (the site prints a blank row) or other. The site records no player going out. |
| `event_text` | character | The site's Italian text of the event. |
| `shot_value` | integer | Points the shot or free throw is worth; null on other events. |
| `shot_made` | logical | Whether the shot or free throw went in; null on other events. |
| `shot_zone` | character | Where the site's wording puts a field goal: area, outside_area, three or dunk. |
| `points` | integer | Points the event scored; 0 when none. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |
| `is_reordered` | logical | Whether the page's rows were out of game order, so they were put back in order by the clock and the running score was counted again from the plays. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_periods` / `lnpPeriods`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition` | character | The site's competition code within the season, e.g. ita2, ita2_a, ita2_ply; part of a game's key. |
| `game_id` | character | The site's game id. Ids are numbered anew every season, so a game's key is season, competition and game_id. |
| `period` | integer | Period number: 1 to 4 for quarters, 5 on for overtimes. In a few games the site prints all overtimes as one row 5, or none of them. |
| `home_score` | integer | Points the home team scored in the period. |
| `away_score` | integer | Points the away team scored in the period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_player` / `lnpPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | character | The site's player id (A and digits), stable across seasons and clubs; null when the page gives none. |
| `player_name` | character | Player name as the page prints it. |
| `jersey_number` | character | Shirt number as text (0 and 00 differ); null in old games. |
| `position` | character | Playing position in Italian. |
| `birth_date` | date | Player's date of birth, as the league publishes it. |
| `height_cm` | integer | Player's height in centimeters. |
| `weight_kg` | integer | Player's weight in kilograms. |
| `nationality` | character | Player's nationality as the site writes it. |
| `team_id` | integer | The site's team id of the player's current club. |
| `team` | character | Name of the player's current club. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_player_seasons` / `lnpPlayerSeasons`

| col_name | type | description |
|---|---|---|
| `player_id` | character | The site's player id (A and digits), stable across seasons and clubs. |
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition` | character | The site's competition code; cups and Serie B are listed too. |
| `competition_name` | character | The site's Italian name of the competition. |
| `team_id` | integer | The site's team id, stable across seasons and sponsor names. |
| `team` | character | Team name of that season, sponsor included. |
| `games` | integer | Games played by the player for the club in the competition of this row. |
| `points` | integer | Points scored by the player for the club in the competition of this row. |
| `minutes` | integer | Minutes played over the season. |
| `fouls` | integer | Personal fouls committed. |
| `fouls_drawn` | integer | Opponents' fouls committed on the player in the competition of this row. |
| `two_points_made` | integer | Two-point field goals made. |
| `two_points_attempted` | integer | Two-point field goals attempted. |
| `three_points_made` | integer | Three-point field goals made. |
| `three_points_attempted` | integer | Three-point field goals attempted. |
| `free_throws_made` | integer | Free throws made. |
| `free_throws_attempted` | integer | Free throws attempted. |
| `offensive_rebounds` | integer | Offensive rebounds. |
| `defensive_rebounds` | integer | Defensive rebounds. |
| `rebounds` | integer | Offensive and defensive rebounds together. |
| `blocks` | integer | Opponents' shots blocked by the player for the club in the competition of this row. |
| `blocks_received` | integer | Own shots blocked by the opponent. |
| `turnovers` | integer | Turnovers committed. |
| `steals` | integer | Steals credited. |
| `assists` | integer | Assists credited. |
| `valuation` | integer | The league's valuation (index rating). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_roster` / `lnpRoster`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `team_id` | integer | The site's team id. |
| `team` | character | Name of the team as the site writes it. |
| `player_id` | character | The site's player id (A and digits), stable across seasons and clubs; null when the page gives none. |
| `player_name` | character | Player name as the page prints it. |
| `jersey_number` | character | Shirt number as text (0 and 00 differ); null in old games. |
| `position` | character | Playing position in Italian. |
| `birth_date` | date | Player's date of birth, as the league publishes it. |
| `height_cm` | integer | Player's height in centimeters. |
| `weight_kg` | integer | Player's weight in kilograms. |
| `nationality` | character | Player's nationality as the site writes it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_schedule` / `lnpSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition` | character | The site's competition code within the season, e.g. ita2, ita2_a, ita2_ply; part of a game's key. |
| `game_id` | character | The site's game id. Ids are numbered anew every season, so a game's key is season, competition and game_id. |
| `stage` | character | Stage of the season: regular, second_phase, clock_round, play_in, playoff or playout. |
| `round` | character | Round as the site numbers or names it; all where the archive lists a competition in one table. |
| `round_name` | character | The site's Italian name of the round; null in regular rounds from 2016-17 on. |
| `group` | character | Group of a second phase, e.g. GIALLO or SALVEZZA. |
| `game_date` | date | Local (Italian) calendar date of the game. |
| `tipoff_local` | datetime | Scheduled start in Italian local time, without a time zone; null when the site has no time. |
| `is_finished` | logical | Whether the game has been played. |
| `home_team_id` | integer | The site's team id of the home team; null when the site gives names only (before 2016-17, clock rounds). |
| `home_team` | character | Home team name of that season. |
| `away_team_id` | integer | The site's team id of the away team; null when the site gives names only (before 2016-17, clock rounds). |
| `away_team` | character | Away team name of that season. |
| `home_score` | integer | Final points of the home team; null until the game is finished. |
| `away_score` | integer | Final points of the away team; null until the game is finished. |
| `arena` | character | Arena name; null when the site has none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnp_standings` / `lnpStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26). |
| `competition` | character | The site's competition code within the season, e.g. ita2, ita2_a, ita2_ply; part of a game's key. |
| `position` | integer | Place in the table. |
| `team_id` | integer | The site's team id; null for a table that only the archive has. |
| `team` | character | Team name of that season, sponsor included. |
| `points` | integer | Standings points, any penalty included. |
| `games` | integer | Games the team has played in this table. |
| `wins` | integer | Games the team has won in this table. |
| `losses` | integer | Games the team has lost in this table. |
| `win_percentage` | numeric | Share of games won, 0 to 100. |
| `points_for` | integer | Points scored over the season. |
| `points_against` | integer | Points allowed over the season. |
| `home_wins` | integer | Home games won. |
| `home_losses` | integer | Home games lost. |
| `away_wins` | integer | Away games won. |
| `away_losses` | integer | Away games lost. |
| `last_five` | character | Record over the last five games as wins-losses. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/lnp.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
