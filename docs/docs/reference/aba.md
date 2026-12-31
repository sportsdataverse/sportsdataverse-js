---
title: aba
sidebar_label: aba
sidebar_position: 112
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


# `aba` — native provider reference

- **namespace:** `sdv.aba` *(standalone — not an ESPN league)*
- **families:** ABA League
- **wrappers:** 12 native

`aba` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.aba`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.aba.abaPlayerGames({ player_id: 4807, season: 2026, parsed: true });
```

## Native API — ABA League

Flat (non-ESPN) wrappers for [ABA League](https://www.aba-liga.com). Host: `https://www.aba-liga.com`. Each method is exposed under BOTH its snake_case name `aba_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.aba`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `aba_box_players` / `abaBoxPlayers` | `https://www.aba-liga.com/match/{game_no}/{season}/Overview` | `game_no`\*, `season`\* | `league` | `parse_aba_box_players` | — |
| `aba_box_teams` / `abaBoxTeams` | `https://www.aba-liga.com/match/{game_no}/{season}/Overview` | `game_no`\*, `season`\* | `league` | `parse_aba_box_teams` | — |
| `aba_calendar` / `abaCalendar` | `https://www.aba-liga.com/calendar/{season}/` | `season`\* | `league` | `parse_aba_calendar` | — |
| `aba_game` / `abaGame` | `https://www.aba-liga.com/match/{game_no}/{season}/Overview` | `game_no`\*, `season`\* | `league` | `parse_aba_game` | — |
| `aba_pbp` / `abaPbp` | `https://www.aba-liga.com/match/{game_no}/{season}/Overview` | `game_no`\*, `season`\* | `league` | `parse_aba_pbp` | — |
| `aba_periods` / `abaPeriods` | `https://www.aba-liga.com/match/{game_no}/{season}/Overview` | `game_no`\*, `season`\* | `league` | `parse_aba_periods` | — |
| `aba_player` / `abaPlayer` | `https://www.aba-liga.com/player/{player_id}/{season}/` | `player_id`\*, `season`\* | `league` | `parse_aba_player` | — |
| `aba_player_games` / `abaPlayerGames` | `https://www.aba-liga.com/player/{player_id}/{season}/` | `player_id`\*, `season`\* | `league` | `parse_aba_player_games` | — |
| `aba_score_difference` / `abaScoreDifference` | `https://www.aba-liga.com/live-match/rezultati-1718/create_scoredifference.php` | — | `game_no`, `season`, `league` | `parse_aba_score_difference` | — |
| `aba_score_flow` / `abaScoreFlow` | `https://www.aba-liga.com/live-match/rezultati-1718/create_json.php` | — | `game_no`, `season`, `league` | `parse_aba_score_flow` | — |
| `aba_shots` / `abaShots` | `https://www.aba-liga.com/live-match/rezultati-1718/create_shooting_chart.php` | — | `game_no`, `season`, `league` | `parse_aba_shots` | — |
| `aba_standings` / `abaStandings` | `https://www.aba-liga.com/standings/{season}/` | `season`\* | `league` | `parse_aba_standings` | — |

### Returns — `aba_box_players` / `abaBoxPlayers`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `side` | character | 'home' or 'away' (the home team is listed first everywhere on the site). |
| `team_id` | integer | ABA club id (global: the same id in every season and in both leagues, e.g. Partizan = 22 in 2008-09 and 2025-26). Joins every frame that carries it; the calendar has club names only. |
| `jersey` | integer | Jersey number worn in the game (the box lists players by jersey number). |
| `player_id` | integer | ABA player id (global: one person keeps one id across seasons and both leagues, e.g. Carlik Jones = 4807), cast to an integer. Join on it, never on the printed name. |
| `player_name` | character | Name as the box prints it: 'Surname I.' (diacritics kept). |
| `starter` | logical | In the starting five: the box marks it with '*' (matches the play-by-play 'in starting lineup' rows on every sample). Null for the whole game when no row carries a '*' (box-only seasons, 2008-09 sample). |
| `on_court_at_end` | logical | On court at the final buzzer: the box prints the name in bold (matches the substitutions in the play-by-play on every sample). Null for the whole game when no name is bold (box-only seasons). |
| `played` | logical | False on a did-not-play row (minutes '00:00' and one empty cell across the stat columns); its stat columns are null. |
| `minutes` | character | Minutes played, 'mm:ss' text. '00:00' on did-not-play rows. |
| `points` | integer | Points scored (overall Pts). Null on did-not-play rows (played = false). |
| `fg_pct` | numeric | Field-goal percentage over 2- and 3-point attempts, 0-100 with one decimal (FG2 + FG3 made / attempted); 0 when no attempt. Header 'overall %'. Null on did-not-play rows (played = false). |
| `fg2_made` | integer | 2-point field goals made (FG2 M). Null on did-not-play rows (played = false). |
| `fg2_att` | integer | 2-point field goals attempted (FG2 A). Null on did-not-play rows (played = false). |
| `fg2_pct` | numeric | 2-point percentage, 0-100 with one decimal; 0 when no attempt. Null on did-not-play rows (played = false). |
| `fg3_made` | integer | 3-point field goals made (FG3 M). Null on did-not-play rows (played = false). |
| `fg3_att` | integer | 3-point field goals attempted (FG3 A). Null on did-not-play rows (played = false). |
| `fg3_pct` | numeric | 3-point percentage, 0-100 with one decimal; 0 when no attempt. Null on did-not-play rows (played = false). |
| `ft_made` | integer | Free throws made (FT M). Null on did-not-play rows (played = false). |
| `ft_att` | integer | Free throws attempted (FT A). Null on did-not-play rows (played = false). |
| `ft_pct` | numeric | Free-throw percentage, 0-100 with one decimal; 0 when no attempt. Null on did-not-play rows (played = false). |
| `reb_def` | integer | Defensive rebounds (Rebs D). Null on did-not-play rows (played = false). |
| `reb_off` | integer | Offensive rebounds (Rebs O). Null on did-not-play rows (played = false). |
| `reb_tot` | integer | Total rebounds (Rebs T). Null on did-not-play rows (played = false). |
| `assists` | integer | Assists made (the Ass column). |
| `steals` | integer | Steals made (the St column). |
| `turnovers` | integer | Turnovers (To). Null on did-not-play rows (played = false). |
| `blocks` | integer | Shots blocked by this player or team (Blck Fv, 'in favor'). Null on did-not-play rows (played = false). |
| `blocks_against` | integer | Own shots blocked by an opponent (Blck Ag, 'against'). Null on did-not-play rows (played = false). |
| `fouls` | integer | Fouls committed (Foul Cm). Null on did-not-play rows (played = false). |
| `fouls_drawn` | integer | Fouls drawn / received (Foul Rv). Null on did-not-play rows (played = false). |
| `pts_paint` | integer | Points in the paint (Points from Paint). Null where the season has no such column (2008-09), on did-not-play rows and on a row the site prints without it. |
| `pts_second_chance` | integer | Second-chance points (Points from 2ndCh). Null where the season has no such column (2008-09), on did-not-play rows and on a row the site prints without it. |
| `pts_fast_break` | integer | Fast-break points (Points from FstBr). Null where the season has no such column (2008-09), on did-not-play rows and on a row the site prints without it. |
| `plus_minus` | integer | Plus/minus while on court (+/-). 0 on every row of the 2008-09 sample (not tracked then). Null on did-not-play rows (played = false). |
| `valuation` | integer | Valuation (Val, 'rank Value'): the efficiency rating (PIR-style index) the site ranks players by. Null on did-not-play rows (played = false). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_box_teams` / `abaBoxTeams`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `side` | character | 'home' or 'away' (the home team is listed first everywhere on the site). |
| `team_id` | integer | ABA club id (global: the same id in every season and in both leagues, e.g. Partizan = 22 in 2008-09 and 2025-26). Joins every frame that carries it; the calendar has club names only. |
| `team_name` | character | Club name as the site prints it now (see game.home_team). |
| `minutes` | character | Minutes played, 'mmm:ss' text: the five on court together, '200:00', '225:00' with one overtime. The site's one-digit seconds of a double-overtime game ('250:1') are written '250:01'. |
| `points` | integer | Points scored (overall Pts). |
| `fg_pct` | numeric | Field-goal percentage over 2- and 3-point attempts, 0-100 with one decimal (FG2 + FG3 made / attempted); 0 when no attempt. Header 'overall %'. |
| `fg2_made` | integer | 2-point field goals made (FG2 M). |
| `fg2_att` | integer | 2-point field goals attempted (FG2 A). |
| `fg2_pct` | numeric | 2-point percentage, 0-100 with one decimal; 0 when no attempt. |
| `fg3_made` | integer | 3-point field goals made (FG3 M). |
| `fg3_att` | integer | 3-point field goals attempted (FG3 A). |
| `fg3_pct` | numeric | 3-point percentage, 0-100 with one decimal; 0 when no attempt. |
| `ft_made` | integer | Free throws made (FT M). |
| `ft_att` | integer | Free throws attempted (FT A). |
| `ft_pct` | numeric | Free-throw percentage, 0-100 with one decimal; 0 when no attempt. |
| `reb_def` | integer | Defensive rebounds (Rebs D). |
| `reb_off` | integer | Offensive rebounds (Rebs O). |
| `reb_tot` | integer | Total rebounds (Rebs T). Team rows equal the players' sum on every sample (team rebounds are not added). |
| `assists` | integer | Assists made (the Ass column). |
| `steals` | integer | Steals made (the St column). |
| `turnovers` | integer | Turnovers (To). |
| `blocks` | integer | Shots blocked by this player or team (Blck Fv, 'in favor'). |
| `blocks_against` | integer | Own shots blocked by an opponent (Blck Ag, 'against'). |
| `fouls` | integer | Fouls committed (Foul Cm). |
| `fouls_drawn` | integer | Fouls drawn / received (Foul Rv). |
| `pts_paint` | integer | Points in the paint (Points from Paint). Null where the season has no such column (2008-09) and on did-not-play rows. |
| `pts_second_chance` | integer | Second-chance points (Points from 2ndCh). Null where the season has no such column (2008-09) and on did-not-play rows. |
| `pts_fast_break` | integer | Fast-break points (Points from FstBr). Null where the season has no such column (2008-09) and on did-not-play rows. |
| `plus_minus` | numeric | The players' plus/minus summed and divided by 5, as the site prints it (a tiny value in scientific notation is read as 0.0): the final margin, or a decimal off it (-17.4 in a 20-point loss) where the site's player values do not add up. 0 on the 2008-09 sample (not tracked then). |
| `valuation` | integer | Valuation (Val, 'rank Value'): the efficiency rating (PIR-style index) the site ranks players by. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_calendar` / `abaCalendar`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `season_label` | character | Season label as the page prints it ('2025/26' on the match page, 'Season 2025/26' on the calendar and standings pages). |
| `round` | character | Round or phase label, the accordion panel title ('ROUND 1', 'Top8 - R1', 'Quarter-finals, Round 1', 'Finals, Round 4'). |
| `group` | character | Group letter ('A', 'B') from the Group column, which exists only in seasons with groups; null after the groups (Top8, Play-out, playoffs) and where the page has no Group column. |
| `home_team` | character | Home club name as the site prints it now (see the match page's game.home_team). Null while a playoff pairing is not set (' : '): seen on the live 2026-27 page (122 of 302 games), which is NOT banked, so no committed sample shows it. |
| `away_team` | character | Away club name; null like home_team while a pairing is not set (live 2026-27 page, not banked). |
| `home_abbr` | character | Home club's three-letter code ('PAR', 'CZV'), from the mobile copy of the cell. |
| `away_abbr` | character | Away club's three-letter code. |
| `home_score` | integer | Home final score. Null for a game not played yet (empty Result cell): seen on the live 2026-27 page (282 of 302 games), which is NOT banked. |
| `away_score` | integer | Away final score; null like home_score for a game not played yet (live 2026-27 page, not banked). |
| `when` | character | Date and Time cell verbatim: 'Monday, 06.10.2025 18:00 CET', with '(19:00 Dubai local time)' for arenas outside Central Europe, 'Local time' on ABA League 2, a date window or 'TBA' before scheduling. |
| `date` | date | Game date, from the date-and-time line (the first date of a window); null for 'TBA', for a cancelled game and for a forfeit printed without a date. |
| `date_to` | date | Last date of a 'dd.mm.yyyy - dd.mm.yyyy' window printed before a game is scheduled; null on a game with a single date. |
| `time` | character | Tip-off 'hh:mm' in time_zone. Null when only a date window or 'TBA' is printed (live 2026-27 page, NOT banked). |
| `time_zone` | character | 'CET' = Central European wall-clock time INCLUDING summer time (CET in winter, CEST in summer; the label never changes); 'local' = arena local time ('Local time', ABA League 2). Null with a date window or 'TBA' (live 2026-27 page, NOT banked). |
| `local_time` | character | Arena-local tip-off 'hh:mm' when the arena is outside Central Europe ('(19:00 Dubai local time)'); null otherwise. |
| `local_place` | character | City of local_time ('Dubai', 'Cluj-Napoca'); null when the arena is in Central Europe. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_game` / `abaGame`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `season_label` | character | Season label as the page prints it ('2025/26' on the match page, 'Season 2025/26' on the calendar and standings pages). |
| `round` | character | Round / phase label as the page prints it: 'ROUND 1', 'Top8 - R2', 'Quarter-finals, Round 1', 'Finals, Round 4', 'Semifinal'. Same vocabulary as calendar games[].round. |
| `competition` | character | Competition name as printed, sponsor included and applied to every season: 'AdmiralBet ABA League' (2017-18 and 2025-26), 'Regional League' (2008-09), '2. ABA liga' (ABA League 2). |
| `group` | character | Group letter of a two-group regular season ('A', 'B'). ABSENT when the season has no groups (2008-09, 2017-18 and ABA League 2 samples). |
| `when` | character | Date-and-time line verbatim (English weekday, dd.mm.yyyy, hh:mm, time-zone label). |
| `date` | date | Game date, from the date-and-time line (the first date of a window); null for 'TBA'. |
| `date_to` | date | Last date of a 'dd.mm.yyyy - dd.mm.yyyy' window printed before a game is scheduled; null on a game with a single date. |
| `time` | character | Tip-off time 'hh:mm' in time_zone. |
| `time_zone` | character | 'CET' = Central European wall-clock time INCLUDING summer time (the label never changes; the Dubai local times prove CEST in October/June, CET in winter); 'local' = the arena's local time (ABA League 2 prints 'Local time'). |
| `local_time` | character | Arena-local tip-off 'hh:mm' when the arena is outside Central Europe ('(19:00 Dubai local time)'); null otherwise. |
| `local_place` | character | City of local_time ('Dubai', 'Cluj-Napoca'); null when the arena is in Central Europe. |
| `attendance` | integer | Spectators (the users icon). The parser sets null when the page prints none (never seen: every banked page prints it; null is part of the record contract). |
| `venue` | character | Arena name ('Venue: ...'). ABSENT on the 2008-09 sample (the page has no venue line). |
| `home_team_id` | integer | ABA team id (key space: aba-liga.com clubs, the same id in every season and in both leagues, e.g. Partizan = 22 in 2008-09 and 2025-26, Krka = 10). The first number of /team/\{id\}/\{sez\}/\{lea\}/0/\{slug\}/ and of the logo images/club/\{size\}/\{id\}.png. Joins match game.*_team_id / players / teams / pbp, standings rows and the player page. Not a player id. |
| `home_team` | character | Home club name as the site prints it NOW: a club's current name is applied to every season (2008-09 shows 'Partizan Mozzart Bet'); a club that no longer plays keeps its last name (2008-09 'Petrol Olimpija'). Join on the team id. |
| `home_city` | character | Home club city (local spelling: 'Beograd', 'Novo Mesto'). |
| `home_score` | integer | Home final score. |
| `away_team_id` | integer | ABA team id (key space: aba-liga.com clubs, the same id in every season and in both leagues, e.g. Partizan = 22 in 2008-09 and 2025-26, Krka = 10). The first number of /team/\{id\}/\{sez\}/\{lea\}/0/\{slug\}/ and of the logo images/club/\{size\}/\{id\}.png. Joins match game.*_team_id / players / teams / pbp, standings rows and the player page. Not a player id. |
| `away_team` | character | Away club name as the site prints it now (see home_team). |
| `away_city` | character | Away club city (local spelling). |
| `away_score` | integer | Away final score. |
| `commissioner` | character | Game commissioner's name ('Commissioner:' line); 2008-09 adds an IOC-style country code in parentheses ('(SRB)'). Null when not printed. |
| `referees` | character | Referees' names in page order (crew chief first), joined with '; ' (2008-09 adds an IOC-style country code in parentheses). Names only. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_pbp` / `abaPbp`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `seq` | integer | 1-based position in game order across the whole game (after the reversal). |
| `period` | integer | 1-4 = quarters, 5 = overtime (the #q5 tab; every overtime of the game). |
| `clock` | character | Clock in the period, 'mm:ss' REMAINING (counts down from 10:00; overtime from 05:00). Null on the starting-lineup rows and on game / period start and end markers. |
| `seconds_left` | integer | The clock as whole seconds REMAINING in the period (08:34 = 514), derived by the parser; null where the clock is. |
| `home_score` | integer | Home score after this event: only set on scoring events (the page prints the score only there); null otherwise. Carry it forward for a running score. |
| `away_score` | integer | Away score after this event, as home_score. |
| `side` | character | Which column the event sits in: 'home', 'away', or null for game/period markers and bare-clock rows. A timeout row gets the side of its team badge. |
| `team_id` | integer | ABA club id (global: the same id in every season and in both leagues, e.g. Partizan = 22 in 2008-09 and 2025-26). Joins every frame that carries it; the calendar has club names only. |
| `jersey` | integer | Jersey number as printed; the play-by-play omits it on some rows (all starting-lineup rows and many home rows), so it is null there. |
| `player_id` | integer | ABA player id (global: one person keeps one id across seasons and both leagues, e.g. Carlik Jones = 4807), cast to an integer. Join on it, never on the printed name. |
| `player_name` | character | Name as the play-by-play prints it: 'SURNAME I' upper case (the trailing '.' belongs to the event text on the page and is dropped). |
| `text` | character | Event text in English after the player's name: '\<action\> (\<qualifier\>)', 'in starting lineup', or the whole text of a team / game row ('(defensive)', 'Timeout', 'start of 1. quarter'). Null on bare-clock rows ('10:00' with nothing else, opening some periods). |
| `action` | character | text without its parenthesized qualifier; see the action table below the route. Null on team rows (they print only '(qualifier)') and bare-clock rows. |
| `qualifier` | character | The parenthesized part of text (shot type, rebound side, free-throw 'n of m', foul or turnover type); see the qualifier table. Null when the text has none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_periods` / `abaPeriods`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `period` | character | 'Q1'..'Q4', then 'OT1', 'OT2' ... for overtimes. |
| `period_no` | integer | 1-based position of the period: 1-4 for Q1-Q4, then 5 for OT1, 6 for OT2. |
| `home_points` | integer | Home points scored IN the period (not cumulative). |
| `away_points` | integer | Away points scored IN the period (not cumulative). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_player` / `abaPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ABA player id (global: one person keeps one id across seasons and both leagues, e.g. Carlik Jones = 4807), cast to an integer. Join on it, never on the printed name. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `name` | character | Full name from the h1, 'First Last' (checked against the expected name). |
| `team_id` | integer | ABA club id (global: the same id in every season and in both leagues, e.g. Partizan = 22 in 2008-09 and 2025-26). Joins every frame that carries it; the calendar has club names only. |
| `club` | character | Club name of the 'Club:' row. |
| `position` | character | Position in English as printed ('Guard' on the sample). |
| `height_cm` | integer | Height in centimeters ('185 cm'). |
| `birth_date` | date | Date of birth, ISO 'YYYY-MM-DD' (public player bio). |
| `birth_place` | character | Place of birth as printed, 'City, COUNTRY' ('Cincinnati, USA'). |
| `nationality` | character | Sporting nationality, a three-letter code as printed ('SSD' = South Sudan; IOC/FIBA-style codes). |
| `career` | character | The Clubs box, one free-text line per stint, oldest first, joined with '; ' ('2021/22 - Texas Legends; 2024-27 - Partizan Mozzart Bet'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_player_games` / `abaPlayerGames`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ABA player id (global: one person keeps one id across seasons and both leagues, e.g. Carlik Jones = 4807), cast to an integer. Join on it, never on the printed name. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `round_no` | integer | Season-wide round index of the game: 1-18 = regular season, later phases continue the count (ABA 2025-26: 'Top8 - R2' = 21, 'Finals, Round 4' = 48). |
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `game` | character | Short pairing label 'Home-Away' with short club names ('Partizan-Krka', 'C. Zvezda-Partizan'). |
| `minutes` | character | Minutes played, 'mm:ss' text. |
| `points` | integer | Points scored (overall Pts). |
| `fg_pct` | numeric | Field-goal percentage over 2- and 3-point attempts, 0-100 with one decimal (FG2 + FG3 made / attempted); 0 when no attempt. Header 'overall %'. |
| `fg2_made` | integer | 2-point field goals made (FG2 M). |
| `fg2_att` | integer | 2-point field goals attempted (FG2 A). |
| `fg2_pct` | numeric | 2-point percentage, 0-100 with one decimal; 0 when no attempt. |
| `fg3_made` | integer | 3-point field goals made (FG3 M). |
| `fg3_att` | integer | 3-point field goals attempted (FG3 A). |
| `fg3_pct` | numeric | 3-point percentage, 0-100 with one decimal; 0 when no attempt. |
| `ft_made` | integer | Free throws made (FT M). |
| `ft_att` | integer | Free throws attempted (FT A). |
| `ft_pct` | numeric | Free-throw percentage, 0-100 with one decimal; 0 when no attempt. |
| `reb_def` | integer | Defensive rebounds (Rebs D). |
| `reb_off` | integer | Offensive rebounds (Rebs O). |
| `reb_tot` | integer | Total rebounds (Rebs T). |
| `assists` | integer | Assists made (the Ass column). |
| `steals` | integer | Steals made (the St column). |
| `turnovers` | integer | Turnovers (To). |
| `blocks` | integer | Shots blocked by this player or team (Blck Fv, 'in favor'). |
| `blocks_against` | integer | Own shots blocked by an opponent (Blck Ag, 'against'). |
| `fouls` | integer | Fouls committed (Foul Cm). |
| `fouls_drawn` | integer | Fouls drawn / received (Foul Rv). |
| `pts_paint` | integer | Points in the paint (Points from Paint). Null where the season has no such column (2008-09) and on did-not-play rows. |
| `pts_second_chance` | integer | Second-chance points (Points from 2ndCh). Null where the season has no such column (2008-09) and on did-not-play rows. |
| `pts_fast_break` | integer | Fast-break points (Points from FstBr). Null where the season has no such column (2008-09) and on did-not-play rows. |
| `plus_minus` | integer | Plus/minus while on court (+/-). 0 on every row of the 2008-09 sample (not tracked then). |
| `valuation` | integer | Valuation (Val, 'rank Value'): the efficiency rating (PIR-style index) the site ranks players by. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_score_difference` / `abaScoreDifference`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `minute` | integer | Elapsed game minute: 0 (tip-off) to 40, then 41-45 per overtime; every minute once, in order. |
| `home_score` | integer | Home cumulative score at the end of that minute (the site sends a numeric string). The last row equals the final score. |
| `away_score` | integer | Away cumulative score at the end of that minute (the site sends a numeric string). The last row equals the final score. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_score_flow` / `abaScoreFlow`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `minute` | integer | Elapsed game minute: 0 (tip-off) to 40, then 41-45 per overtime; every minute once, in order. |
| `home_score` | integer | Home cumulative score at the end of that minute (the site sends a numeric string). The last row equals the final score. |
| `away_score` | integer | Away cumulative score at the end of that minute (the site sends a numeric string). The last row equals the final score. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_shots` / `abaShots`

| col_name | type | description |
|---|---|---|
| `game_no` | integer | Game number, per season AND league: it restarts at 1 for every season and league, so a game's key is (game_no, season, league_id). Unplayed playoff games leave gaps. The \{gameNo\} of the match route. |
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `side` | character | Which team took the shot: home or away (the site's ekipa, a string '1' / '2'). |
| `x` | numeric | Shot x as a PERCENTAGE (0-100) of the court LENGTH from the LEFT baseline of the site's 1000x535 px full-court image. Home shoots at x \< 50 and away at x \> 50. The site sends it as a string in one half of a game and a number in the other; cast to float. |
| `y` | numeric | Shot y as a PERCENTAGE (0-100) of the court WIDTH, drawn upward from the bottom edge (the line through both baskets is 50). Whether 'up' is the scorer's table side is unverified. |
| `made` | logical | True when the attempt was made (the site's koordinata_uspeh '1'), false when missed. |
| `player_id` | integer | Shooter's ABA player id (global), cast from the site's string; null when the shooter was not recorded (id 0). Join to the box score on it, never on the name. |
| `player_name` | character | Shooter's full name, 'First Last' (the box prints 'Last F.'); null when not recorded. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `aba_standings` / `abaStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26): the site's START-year key sez (25) plus 2001. |
| `league_id` | integer | League code, the site's lea: 1 = ABA League, 2 = ABA League 2. |
| `league` | character | League label: aba (ABA League, lea 1) or aba2 (ABA League 2, lea 2), the wrapper's league argument. |
| `season_label` | character | Season label as the page prints it ('2025/26' on the match page, 'Season 2025/26' on the calendar and standings pages). |
| `table` | character | Title of the table's phase heading (h2): 'Top 8 Season 2025/26', 'Play-out Season 2025/26', 'Regular Season 2025/26'. |
| `group` | character | Group heading under the phase ('Group A', 'Group B'); null when the table has no group heading. |
| `rank` | integer | Position in this table (#). |
| `team_id` | integer | ABA club id (global: the same id in every season and in both leagues, e.g. Partizan = 22 in 2008-09 and 2025-26). Joins every frame that carries it; the calendar has club names only. |
| `team_name` | character | Club name as the site prints it now (see the match page's game.home_team). |
| `games` | integer | Games played (GP). |
| `wins` | integer | Games won in this table (the W column). |
| `losses` | integer | Games lost in this table (the L column). |
| `points_for` | integer | Points scored (left side of 'Overall' 'for:against'). |
| `points_against` | integer | Points allowed (right side of 'Overall'). |
| `point_diff` | integer | Point difference (Diff), points_for - points_against. |
| `standing_points` | integer | Standings points (Points): 2 per win, 1 per loss and 0 per forfeit (FIBA), e.g. 21-3 = 45. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/aba.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
