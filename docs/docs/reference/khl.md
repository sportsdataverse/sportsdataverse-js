---
title: khl
sidebar_label: khl
sidebar_position: 97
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


# `khl` — native provider reference

- **namespace:** `sdv.khl` *(standalone — not an ESPN league)*
- **families:** KHL (site REST + webcaster API), KHL (site REST + webcaster API)
- **wrappers:** 23 native

`khl` is a Hockey provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.khl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.khl.khlSchedule({ season: 2026, parsed: true });
```

## Native API — KHL (site REST + webcaster API)

Flat (non-ESPN) wrappers for [KHL (site REST + webcaster API)](https://www.khl.ru). Host: `https://www.khl.ru/rest`. Each method is exposed under BOTH its snake_case name `khl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.khl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Needs the optional package `impit` (`npm install impit`): khl.ru refuses clients whose TLS handshake is not a browser's.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `khl_game_header` / `khlGameHeader` | `https://www.khl.ru/rest/game/header/` | — | `game_id` → `values[gameid]`, `season`, `stage`, `tournament_id` → `values[tournament]` | `parse_khl_game_header` | — |
| `khl_game_info` / `khlGameInfo` | `https://www.khl.ru/rest/game/text/` | — | `game_id` → `values[gameid]`, `season`, `stage`, `tournament_id` → `values[tournament]` | `parse_khl_game_info` | — |
| `khl_game_protocol` / `khlGameProtocol` | `https://www.khl.ru/rest/game/protocol/` | — | `game_id` → `values[gameid]`, `season`, `stage`, `tournament_id` → `values[tournament]` | `parse_khl_game_protocol` | — |
| `khl_pbp` / `khlPbp` | `https://www.khl.ru/rest/game/text/` | — | `game_id` → `values[gameid]`, `season`, `stage`, `tournament_id` → `values[tournament]` | `parse_khl_pbp` | — |
| `khl_player_box` / `khlPlayerBox` | `https://www.khl.ru/rest/game/text/` | — | `game_id` → `values[gameid]`, `season`, `stage`, `tournament_id` → `values[tournament]` | `parse_khl_player_box` | — |
| `khl_player_career` / `khlPlayerCareer` | `https://www.khl.ru/rest/players/stats/` | — | `player_id` → `values[id]` | `parse_khl_player_career` | — |
| `khl_player_profile` / `khlPlayerProfile` | `https://www.khl.ru/rest/players/profile/` | — | `player_id` → `values[id]` | `parse_khl_player_profile` | — |
| `khl_player_stats` / `khlPlayerStats` | `https://www.khl.ru/rest/stat/players/` | — | `season`, `stage`, `tournament_id` → `values[tournament]`, `position` → `values[amplua_full]`, `club` → `values[clubs_full]`, `page` → `nav[page]`, `per_page` → `nav[count]` | `parse_khl_player_stats` | — |
| `khl_playoff_bracket` / `khlPlayoffBracket` | `https://www.khl.ru/rest/standings/playoff/` | — | `season`, `tournament_id` → `values[tournament]` | `parse_khl_playoff_bracket` | — |
| `khl_roster` / `khlRoster` | `https://www.khl.ru/rest/clubs/team/` | — | `club_id` → `values[club_id]` | `parse_khl_roster` | — |
| `khl_schedule` / `khlSchedule` | `https://www.khl.ru/rest/calendar/list/` | — | `season`, `stage`, `tournament_id` → `values[tournament]` | `parse_khl_schedule` | — |
| `khl_shots` / `khlShots` | `https://www.khl.ru/rest/game/text/` | — | `game_id` → `values[gameid]`, `season`, `stage`, `tournament_id` → `values[tournament]` | `parse_khl_shots` | — |
| `khl_standings` / `khlStandings` | `https://www.khl.ru/rest/standings/regular/` | — | `season`, `tournament_id` → `values[tournament]` | `parse_khl_standings` | — |
| `khl_stat_filters` / `khlStatFilters` | `https://www.khl.ru/rest/filters/statplayers/` | — | `season`, `stage`, `tournament_id` → `values[tournament]` | `parse_khl_stat_filters` | — |

### Returns — `khl_game_header` / `khlGameHeader`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | khl.ru game id; equals webcaster event khl_id / match_id |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `home_club_id` | integer | Home CLUB id (stable across seasons; joins webcaster team khl_id) |
| `home_team_season_id` | integer | Home team-season id (one per tournament; joins nothing in the webcaster API) |
| `away_club_id` | integer | Visitor CLUB id (stable across seasons; joins webcaster team khl_id) |
| `away_team_season_id` | integer | Visitor team-season id (one per tournament; joins nothing in the webcaster API) |
| `arena_id` | integer | khl.ru arena id |
| `home_score` | integer | Home goals (final, shootout winner counted) |
| `away_score` | integer | Visitor goals (final, shootout winner counted) |
| `round` | integer | Playoff round number |
| `roundname` | character | Round label in Russian ('Неделя 29' = Week 29) |
| `roundname_en` | character | Round label in English |
| `date` | character | Game date YYYY-MM-DD (Moscow time) |
| `dayofweek` | integer | Day of week, 1 = Sunday (6 = Friday 2026-03-20) |
| `time` | character | Start time hh:mm:ss (Moscow time); not a game clock |
| `changes` | integer | Count of changes to the game record (0 in the captured bodies; unverified) |
| `number` | integer | Game number within the tournament |
| `home_name_l3` | character | Home club 3-letter code in Russian |
| `home_name_en` | character | Home club name in English |
| `home_name_l3_en` | character | Home club 3-letter code in English |
| `home_city_en` | character | Home club city in English |
| `visitor_name_l3` | character | Visiting club 3-letter code in Russian |
| `visitor_name_en` | character | Visiting club name in English |
| `visitor_name_l3_en` | character | Visiting club 3-letter code in English |
| `visitor_city_en` | character | Visiting club city in English |
| `arena` | character | Arena name in Russian |
| `arena_en` | character | Arena name in English |
| `arena_city` | character | Arena city in Russian |
| `arena_city_en` | character | Arena city in English |
| `msktime_sft` | integer | Offset of local time from Moscow time, hours (unverified) |
| `gmttime_sft` | integer | Offset of Moscow time from GMT, hours (unverified) |
| `temp` | character |  |
| `score` | character | Final score 'home:visitor' |
| `ots` | character | How the game ended: empty = regulation, OT = overtime, SO = shootout |
| `attendance` | integer | Attendance (numeric string) |
| `approved` | integer | 1 = result confirmed by the league |
| `format_date_day` | character | Game date YYYY-MM-DD (Moscow time), as the site formats it |
| `time_format` | character | Start time hh:mm (Moscow time) |
| `full_date` | integer | Start time, unix seconds (UTC) |
| `date_type` | character | Front-end date bucket of the game relative to today ('last' = already played; other values unverified) |
| `type` | character | Game state/type code (sogame = finished in a shootout) |
| `winner` | character | Winning side: A = home, B = visitor |
| `visible_date` | character | Short display date in Russian ('20 мар' = 20 March) |
| `visible_date_full` | character | Display date in Russian without the year ('20 марта') |
| `visible_date_full2` | character | Display date in Russian with the year ('20 марта 2026') |
| `visible_date_day` | character | Abbreviated weekday in Russian ('пт' = Friday) |
| `win` | integer | True when this club won |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_game_info` / `khlGameInfo`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | khl.ru game id; equals webcaster event khl_id / match_id |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `home_club_id` | integer | Home CLUB id (stable across seasons; joins webcaster team khl_id) |
| `home_team_season_id` | integer | Home team-season id (one per tournament; joins nothing in the webcaster API) |
| `away_club_id` | integer | Visitor CLUB id (stable across seasons; joins webcaster team khl_id) |
| `away_team_season_id` | integer | Visitor team-season id (one per tournament; joins nothing in the webcaster API) |
| `arena_id` | integer | khl.ru arena id |
| `home_score` | integer | Home goals (final, shootout winner counted) |
| `away_score` | integer | Visitor goals (final, shootout winner counted) |
| `round` | integer | Playoff round number |
| `roundname` | character | Round label in Russian ('Неделя 29' = Week 29) |
| `roundname_en` | character | Round label in English |
| `date` | character | Game date YYYY-MM-DD (Moscow time) |
| `dayofweek` | integer | Day of week, 1 = Sunday (6 = Friday 2026-03-20) |
| `time` | character | Start time hh:mm:ss (Moscow time); not a game clock |
| `changes` | integer | Count of changes to the game record (0 in the captured bodies; unverified) |
| `number` | integer | Game number within the tournament |
| `home_name_l3` | character | Home club 3-letter code in Russian |
| `home_name_en` | character | Home club name in English |
| `home_name_l3_en` | character | Home club 3-letter code in English |
| `home_city_en` | character | Home club city in English |
| `visitor_name_l3` | character | Visiting club 3-letter code in Russian |
| `visitor_name_en` | character | Visiting club name in English |
| `visitor_name_l3_en` | character | Visiting club 3-letter code in English |
| `visitor_city_en` | character | Visiting club city in English |
| `arena` | character | Arena name in Russian |
| `arena_en` | character | Arena name in English |
| `arena_city` | character | Arena city in Russian |
| `arena_city_en` | character | Arena city in English |
| `msktime_sft` | integer | Offset of local time from Moscow time, hours (unverified) |
| `gmttime_sft` | integer | Offset of Moscow time from GMT, hours (unverified) |
| `temp` | character |  |
| `score` | character | Final score 'home:visitor' |
| `ots` | character | How the game ended: empty = regulation, OT = overtime, SO = shootout |
| `sc_p1` | character | 1st-period score 'home:visitor' |
| `sc_p2` | character | 2nd-period score 'home:visitor' |
| `sc_p3` | character | 3rd-period score 'home:visitor' |
| `sc_p4` | character | Overtime or shootout score 'home:visitor' |
| `attendance` | integer | Attendance (numeric string) |
| `approved` | integer | 1 = result confirmed by the league |
| `format_date_day` | character | Game date YYYY-MM-DD (Moscow time), as the site formats it |
| `time_format` | character | Start time hh:mm (Moscow time) |
| `full_date` | integer | Start time, unix seconds (UTC) |
| `date_type` | character | Front-end date bucket of the game relative to today ('last' = already played; other values unverified) |
| `type` | character | Game state/type code (sogame = finished in a shootout) |
| `winner` | character | Winning side: A = home, B = visitor |
| `visible_date` | character | Short display date in Russian ('20 мар' = 20 March) |
| `visible_date_full` | character | Display date in Russian without the year ('20 марта') |
| `visible_date_full2` | character | Display date in Russian with the year ('20 марта 2026') |
| `visible_date_day` | character | Abbreviated weekday in Russian ('пт' = Friday) |
| `statusvalue` | character | Game status in Russian (матч завершен = match finished) |
| `pernum` | integer | Number of regulation periods played |
| `numlines` | integer | Number of lines on the line-up card |
| `gk_a_jn` | integer | Home starting goalie's JERSEY number (gameItem.gkA), not an id |
| `gk_b_jn` | integer | Visitor starting goalie's JERSEY number (gameItem.gkB), not an id |
| `is_events_have_multi_ovt` | logical | True when the game has more than one overtime period (playoff) |
| `idmainref1` | integer | Referee 1: khl.ru referee id |
| `idmainref2` | integer | Referee 2: khl.ru referee id |
| `idlineref1` | integer | Linesman 1: khl.ru referee id |
| `idlineref2` | integer | Linesman 2: khl.ru referee id |
| `jnmainref1` | character | Referee 1 sweater number |
| `jnmainref2` | character | Referee 2 sweater number |
| `jnlineref1` | character | Linesman 1 sweater number |
| `jnlineref2` | character | Linesman 2 sweater number |
| `refm1` | character | Referee 1, name in Russian |
| `refm2` | character | Referee 2, name in Russian |
| `refl1` | character | Linesman 1, name in Russian |
| `refl2` | character | Linesman 2, name in Russian |
| `status` | integer | Game status code (90 = finished; other codes UNVERIFIED) |
| `gk_a_player_id` | integer | khl.ru player id of the home starting goalie (gk_a_jn resolved through players) |
| `gk_b_player_id` | integer | khl.ru player id of the visitor starting goalie (gk_b_jn resolved through players) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_game_protocol` / `khlGameProtocol`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | khl.ru game id; equals webcaster event khl_id / match_id |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `period` | integer | Period number (box score: 0 = the whole game; 4+ = overtime) |
| `goal_number` | integer | Goal number in the game |
| `time` | character | Game clock mm:ss (game-elapsed); period marker rows keep their wall-clock HH:MM |
| `team_side` | character | A = home, B = visitor |
| `score_a` | integer | Home goals after the goal |
| `score_b` | integer | Visitor goals after the goal |
| `strength` | character | Strength code as the site prints it (Russian: РАВ even, БОЛ power play, МЕН short-handed) |
| `strength_text` | character | Strength label as the site prints it |
| `scorer_player_id` | integer | Scorer's khl.ru player id |
| `scorer_name` | character | Scorer's name with the season count in brackets |
| `scorer_jn` | integer | Scorer's jersey |
| `assist_1_player_id` | integer | First assistant's khl.ru player id |
| `assist_1_name` | character | First assistant's name with the season count in brackets |
| `assist_1_jn` | integer | First assistant's jersey |
| `assist_2_player_id` | integer | Second assistant's khl.ru player id |
| `assist_2_name` | character | Second assistant's name with the season count in brackets |
| `assist_2_jn` | integer | Second assistant's jersey |
| `on_ice_a` | character | Home jerseys on the ice, comma-separated |
| `on_ice_b` | character | Visitor jerseys on the ice, comma-separated |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_pbp` / `khlPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | khl.ru game id; equals webcaster event khl_id / match_id |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `period` | integer | Period number (box score: 0 = the whole game; 4+ = overtime) |
| `event_index` | integer | 0-based order of the event in the game, oldest first |
| `event_type` | character | period (start / end marker), faceoff, shot, block, action, penalty or goal |
| `time` | character | Game clock mm:ss (game-elapsed); period marker rows keep their wall-clock HH:MM |
| `time_seconds` | integer | Game-elapsed seconds (null on period marker rows) |
| `team_side` | character | A = home, B = visitor |
| `jn` | integer | Jersey number (not an id; 0 on a team event) |
| `player_id` | integer | khl.ru player id; equals webcaster player khl_id |
| `result` | character | Event result code (shots: goal / saved / miss; actions: hit, gva = giveaway, tka = takeaway, intc = interception) |
| `result_text` | character | Event result label |
| `penalty_minutes` | integer | Penalty minutes (penalty events) |
| `score_a` | integer | Home goals after the goal |
| `score_b` | integer | Visitor goals after the goal |
| `won_side` | character | Faceoff winner's side (A / B) |
| `won_jn` | integer | Faceoff winner's jersey |
| `won_player_id` | integer | Faceoff winner's khl.ru player id |
| `lost_side` | character | Faceoff loser's side (A / B) |
| `lost_jn` | integer | Faceoff loser's jersey |
| `lost_player_id` | integer | Faceoff loser's khl.ru player id |
| `won_zone` | character | Zone of the faceoff from the winner's view: offensive, neutral or defensive |
| `shooter_side` | character | Blocked shooter's side (A / B) |
| `shooter_jn` | integer | Blocked shooter's jersey |
| `shooter_player_id` | integer | Blocked shooter's khl.ru player id |
| `period_action` | character | Period marker: 0 = start, 1 = end (inferred) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_player_box` / `khlPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | khl.ru game id; equals webcaster event khl_id / match_id |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `period` | integer | Period number (box score: 0 = the whole game; 4+ = overtime) |
| `team_side` | character | A = home, B = visitor |
| `jn` | integer | Jersey number (not an id; 0 on a team event) |
| `player_id` | integer | khl.ru player id; equals webcaster player khl_id |
| `player_name` | character | Player name as the site prints it (Russian on www.khl.ru) |
| `position` | character | Position code (Russian letter on www.khl.ru) |
| `g` | integer | Goals scored in the period block |
| `a` | integer | Home roster keyed by jersey number |
| `p` | character | Points (empty string when none) |
| `shots` | integer | Shots on goal in the period block |
| `pim` | integer | Penalty minutes |
| `fo` | integer | Faceoffs taken in the period block |
| `fow` | integer | Faceoffs won in the period block |
| `fow_pct` | numeric | Stat code the bar is computed from |
| `bls` | integer | Shots blocked in the period block |
| `hits` | integer | Hits (body checks) |
| `fa` | integer | Takeaways (the site labels this column 'Отборы', takeaways) |
| `p_intc` | integer | Pass interceptions |
| `sft` | character | Time on ice 'mm:ss(shifts)' |
| `sfte` | character | Even-strength time on ice 'mm:ss(shifts)' |
| `sftpp` | character | Power-play time on ice 'mm:ss(shifts)' |
| `sftsh` | character | Short-handed time on ice 'mm:ss(shifts)' |
| `sften` | character | Empty-net time on ice 'mm:ss(shifts)' |
| `tiams` | character | Time in the attacking zone (mm:ss) |
| `ts` | numeric | Top speed, km/h (tracking; present by 2019/20) |
| `dt` | numeric | Distance skated, km (tracking) |
| `as` | numeric | Average speed, km/h (tracking) |
| `pcd` | numeric | Puck-control duration (tracking; unit unverified) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_player_career` / `khlPlayerCareer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | khl.ru player id; equals webcaster player khl_id |
| `season_label` | character | Season label as sent (26/27, 2025/2026) |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `team_season_id` | integer | Team-season id (tid; one per tournament; joins nothing in the webcaster API) |
| `club_id` | integer | khl.ru CLUB id (stable across seasons; joins webcaster team khl_id) |
| `team_name` | character | Team name as the site prints it |
| `jn` | integer | Jersey number (not an id; 0 on a team event) |
| `gp` | integer | Games played by the player |
| `g` | integer | Goals scored by the player |
| `a` | integer | Assists credited to the player |
| `pts` | integer | Points (goals plus assists) |
| `pm` | integer | Plus-minus rating of the player |
| `plus` | integer | Plus (on ice for a goal for) |
| `minus` | integer | Minus (on ice for a goal against) |
| `pim` | integer | Penalty minutes |
| `eqg` | integer | Even-strength goals |
| `ppg` | integer | Power-play goals |
| `shg` | integer | Short-handed goals |
| `otg` | integer | Overtime goals scored by the player |
| `gwg` | integer | Game-winning goals |
| `sds` | integer | Shootout-deciding goals |
| `sog` | integer | Shots on goal by the player |
| `sog_pct` | numeric | Shooting percentage |
| `sog_avg` | numeric | Shots on goal per game |
| `fo` | integer | Faceoffs taken by the player |
| `fow` | integer | Faceoffs won by the player |
| `fo_pct` | numeric | Faceoff win percentage |
| `toi_avg` | character | Average time on ice per game (mm:ss) |
| `sft_avg` | numeric | Average shifts per game |
| `tie_avg` | character | Average even-strength time on ice per game |
| `sfte_avg` | numeric | Average even-strength shifts per game |
| `tipp_avg` | character | Average power-play time on ice per game |
| `sftpp_avg` | numeric | Average power-play shifts per game |
| `tish_avg` | character | Average short-handed time on ice per game |
| `sftsh_avg` | numeric | Average short-handed shifts per game |
| `hits` | integer | Hits (body checks) |
| `bls` | integer | Shots blocked by the player |
| `foa` | integer | Faceoffs lost by the player |
| `tka` | integer | Takeaways by the player |
| `p_intc` | integer | Pass interceptions |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_player_profile` / `khlPlayerProfile`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | khl.ru player id; equals webcaster player khl_id |
| `firstname` | character | First name in Russian |
| `lastname` | character | Last name in Russian |
| `photo` | character | Player photo URL on khl.ru (protocol-relative) |
| `position` | character | Position code (Russian letter on www.khl.ru) |
| `position_code` | character | Position key in English (goaltender, defender, forward) |
| `biography` | character | Biography text in Russian (HTML) |
| `is_hero` | logical | Site 'hero' flag (unverified meaning) |
| `is_rip` | logical | True for a deceased player |
| `links_stats` | character | Relative khl.ru page path |
| `pagelink` | character | Relative khl.ru page path |
| `summary_stats_gp` | integer | Career KHL games played (profile summary) |
| `summary_stats_a` | integer | Career KHL assists (profile summary) |
| `summary_stats_pm` | integer | Career KHL plus-minus (profile summary) |
| `summary_stats_g` | integer | Career KHL goals (profile summary) |
| `summary_stats_pts` | integer | Career KHL points (profile summary) |
| `jn` | integer | Jersey number (not an id; 0 on a team event) |
| `club_name` | character | Name in Russian (Cyrillic); the *_en / *en sibling holds the English transliteration |
| `club_logo` | character | Current club logo URL on khl.ru (protocol-relative) |
| `club_code` | character | Club slug (/clubs/\<slug\>/) |
| `height` | character | Height with its Russian unit ('183 см' = 183 cm) |
| `weight` | character | Weight with its Russian unit ('85 кг' = 85 kg) |
| `birthdate` | character | Birth date (Russian display format) |
| `age` | character | Age with its Russian unit ('27 лет' = 27 years) |
| `contract_name` | character | Contract label in Russian |
| `contract_date` | character | Contract end date |
| `country_name` | character | Name in Russian (Cyrillic); the *_en / *en sibling holds the English transliteration |
| `country_flag` | character | Flag image path of the player's country (citizenship) |
| `sport_country_name` | character | Name in Russian (Cyrillic); the *_en / *en sibling holds the English transliteration |
| `sport_country_flag` | character | Flag image path of the country the player represents in sport |
| `stick` | character | Shooting hand: l = left, r = right |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_player_stats` / `khlPlayerStats`

| col_name | type | description |
|---|---|---|
| `group` | character | List the row comes from (position group / roster section) |
| `rank` | integer | 1-based position in its table / list |
| `player_id` | integer | khl.ru player id; equals webcaster player khl_id |
| `player_name` | character | Player name as the site prints it (Russian on www.khl.ru) |
| `image` | character | Player photo URL on khl.ru (team-season specific) |
| `jn` | integer | Jersey number (not an id; 0 on a team event) |
| `gp` | integer | Games played by the player |
| `g` | integer | Goals scored by the player |
| `a` | integer | Assists credited to the player |
| `pts` | integer | Points (goals plus assists) |
| `pm` | integer | Plus-minus rating of the player |
| `plus` | integer | Plus (on ice for a goal for) |
| `minus` | integer | Minus (on ice for a goal against) |
| `pim` | integer | Penalty minutes |
| `eqg` | integer | Even-strength goals |
| `ppg` | integer | Power-play goals |
| `shg` | integer | Short-handed goals |
| `otg` | integer | Overtime goals scored by the player |
| `gwg` | integer | Game-winning goals |
| `sds` | integer | Shootout-deciding goals |
| `sog` | integer | Shots on goal by the player (shots faced for a goalie) |
| `sog_pct` | numeric | Shooting percentage |
| `sog_avg` | numeric | Shots on goal per game |
| `fo` | integer | Faceoffs taken by the player |
| `fow` | integer | Faceoffs won by the player |
| `fo_pct` | numeric | Faceoff win percentage |
| `toi_avg` | character | Average time on ice per game (mm:ss) |
| `sft_avg` | numeric | Average shifts per game |
| `tie_avg` | character | Average even-strength time on ice per game |
| `sfte_avg` | numeric | Average even-strength shifts per game |
| `tipp_avg` | character | Average power-play time on ice per game |
| `sftpp_avg` | numeric | Average power-play shifts per game |
| `tish_avg` | character | Average short-handed time on ice per game |
| `sftsh_avg` | numeric | Average short-handed shifts per game |
| `hits` | integer | Hits (body checks) |
| `bls` | integer | Shots blocked by the player |
| `w` | integer | Wins (goalies only) |
| `l` | integer | Losses (goalies only) |
| `sop` | integer | Games that went to a shootout (goalies only) |
| `ga` | integer | Goals against (goalies only) |
| `sv` | integer | Saves, shots on goal stopped (goalies only) |
| `sv_pct` | numeric | Save percentage on a 0-100 scale, saves / shots on goal x 100 (92.2 = .922; goalies only) |
| `gaa` | numeric | Goals-against average, goals against per 60 minutes of ice time (goalies only) |
| `so` | integer | Shutouts, games without a goal against (goalies only) |
| `toi` | character | Total time on the ice over the stage, text "minutes:seconds" (e.g. "3521:21"; goalies only, null when none) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_playoff_bracket` / `khlPlayoffBracket`

| col_name | type | description |
|---|---|---|
| `round` | integer | Playoff round number |
| `wins_to_advance` | integer | Wins needed to win a series of the round |
| `pair` | integer | Series number within the round |
| `conference` | character | Conference (west / east) |
| `seed` | integer | Conference seed |
| `club_id` | integer | khl.ru CLUB id (stable across seasons; joins webcaster team khl_id) |
| `name` | character | Name in Russian (Cyrillic); the *_en / *en sibling holds the English transliteration |
| `series_wins` | integer | Wins in the series so far |
| `game_ids` | list | khl.ru game ids of the series games, a List(Int64) in feed order (unplayed slots skipped) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_roster` / `khlRoster`

| col_name | type | description |
|---|---|---|
| `group` | character | List the row comes from (position group / roster section) |
| `player_id` | integer | khl.ru player id; equals webcaster player khl_id |
| `photo` | character | Player photo URL on khl.ru (protocol-relative) |
| `country` | character | Citizenship (Russian) |
| `lastname` | character | Last name in Russian |
| `firstname` | character | First name in Russian |
| `jn` | integer | Jersey number (not an id; 0 on a team event) |
| `age` | integer | Player age in years |
| `favorite` | logical | Front-end favorite flag of the signed-in user (always False here) |
| `link` | character | Relative khl.ru page path |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_schedule` / `khlSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | khl.ru game id; equals webcaster event khl_id / match_id |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `date` | character | Game date YYYY-MM-DD (Moscow time) |
| `time` | character | Start time hh:mm (Moscow time); not a game clock |
| `home_club_id` | integer | Home CLUB id (stable across seasons; joins webcaster team khl_id) |
| `home_name` | character | Home team name (Russian on www.khl.ru) |
| `away_club_id` | integer | Visitor CLUB id (stable across seasons; joins webcaster team khl_id) |
| `away_name` | character | Visitor team name (Russian on www.khl.ru) |
| `home_score` | integer | Home goals (final, shootout winner counted) |
| `away_score` | integer | Visitor goals (final, shootout winner counted) |
| `decision` | character | OT or SO when decided in overtime / a shootout; null in regulation |
| `period_scores` | character | Per-period home:away scores, comma-joined |
| `winner_club_id` | integer | Club id of the winner |
| `approved` | integer | 1 = result confirmed by the league |
| `arena_id` | integer | khl.ru arena id |
| `arena_name` | character | Arena (city) name, from data.ARENAS |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_shots` / `khlShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | khl.ru game id; equals webcaster event khl_id / match_id |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `period` | integer | Period number (box score: 0 = the whole game; 4+ = overtime) |
| `time` | character | Game clock mm:ss (game-elapsed); period marker rows keep their wall-clock HH:MM |
| `time_seconds` | integer | Game-elapsed seconds (null on period marker rows) |
| `team_side` | character | A = home, B = visitor |
| `jn` | integer | Jersey number (not an id; 0 on a team event) |
| `player_id` | integer | khl.ru player id; equals webcaster player khl_id |
| `shot_type` | integer | 1 = goal, 2 = saved (inferred upstream; unverified) |
| `x` | integer | Shot x on the site's 1000 x 500 rink grid, origin top-left (indent_left = x/10 %); goal lines near x = 55 and 945. Team A (home) attacks +x and team B -x in every period, overtime included |
| `y` | integer | Shot y on the site's 1000 x 500 grid, origin top-left, increasing downward (indent_top = y/5 %); the grid is stretched in y, about 1.18x against a 200 x 85 ft rink |
| `indent_left` | numeric | Shot position as percent from the left edge |
| `indent_top` | numeric | Shot position as percent from the top edge |
| `indent_right` | numeric | Shot position as percent from the right edge |
| `indent_bottom` | numeric | Shot position as percent from the bottom edge |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_standings` / `khlStandings`

| col_name | type | description |
|---|---|---|
| `table` | character | Standings table: league, a conference (west / east) or a division key |
| `rank` | integer | 1-based position in its table / list |
| `club_id` | integer | khl.ru CLUB id (stable across seasons; joins webcaster team khl_id) |
| `name` | character | Name in Russian (Cyrillic); the *_en / *en sibling holds the English transliteration |
| `gp` | integer | Games played (gp = w + otw + sow + sol + otl + l) |
| `w` | integer | Regulation wins only: overtime (otw) and shootout (sow) wins are separate columns |
| `otw` | integer | Overtime wins (not counted in w) |
| `sow` | integer | Shootout wins (not counted in w) |
| `sol` | integer | Shootout losses |
| `otl` | integer | Overtime losses |
| `otl_en` | integer | Overtime losses with the net empty |
| `l` | integer | Regulation losses only: overtime (otl) and shootout (sol) losses are separate columns |
| `pts` | integer | Points: 2 per win of any kind, 1 per overtime or shootout loss (3-2-1 in early seasons such as 2013-14) |
| `goals_for` | integer | Goals scored by the team |
| `goals_against` | integer | Goals allowed by the team |
| `is_out_playoff` | logical | Eliminated from playoff contention |
| `link` | character | Relative khl.ru page path |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_stat_filters` / `khlStatFilters`

| col_name | type | description |
|---|---|---|
| `filter` | character | Filter code: season, tournament, amplua_full or clubs_full |
| `filter_name` | character | Filter label as the site prints it |
| `value` | character | Option code to send for the filter (a tournament id, a season code such as s19, a club slug) |
| `name` | character | Option label (Russian) |
| `def` | integer | Default tournament id (tnId) of a season option |
| `active` | integer | 1 when the option is selectable |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — KHL (site REST + webcaster API)

Flat (non-ESPN) wrappers for [KHL (site REST + webcaster API)](https://www.khl.ru). Host: `https://khl.api.webcaster.pro/api/khl_mobile`. Each method is exposed under BOTH its snake_case name `khl_webcaster_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.khl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `khl_webcaster_event` / `khlWebcasterEvent` | `https://khl.api.webcaster.pro/api/khl_mobile/event_v2.json` | — | `event_id` → `id`, `locale` | `parse_khl_webcaster` | — |
| `khl_webcaster_events` / `khlWebcasterEvents` | `https://khl.api.webcaster.pro/api/khl_mobile/events_v2.json` | — | `season`, `stage`, `stage_id`, `page`, `team_ids` → `q[team_a_or_team_b_in][]`, `start_after` → `q[start_at_gt_time_from_unixtime]`, `start_before` → `q[start_at_lt_time_from_unixtime]`, `locale` | `parse_khl_webcaster` | — |
| `khl_webcaster_leaders` / `khlWebcasterLeaders` | `https://khl.api.webcaster.pro/api/khl_mobile/leaders_v2.json` | — | `season`, `stage`, `stage_id`, `locale` | `parse_khl_webcaster_leaders` | — |
| `khl_webcaster_players` / `khlWebcasterPlayers` | `https://khl.api.webcaster.pro/api/khl_mobile/players_v2.json` | — | `player_ids` → `q[id_in][]`, `season`, `stage`, `stage_id`, `locale` | `parse_khl_webcaster` | — |
| `khl_webcaster_players_light` / `khlWebcasterPlayersLight` | `https://khl.api.webcaster.pro/api/khl_mobile/players_v2_light.json` | — | `locale` | `parse_khl_webcaster` | — |
| `khl_webcaster_stages` / `khlWebcasterStages` | `https://khl.api.webcaster.pro/api/khl_mobile/data.json` | — | `locale` | `parse_khl_webcaster_stages` | — |
| `khl_webcaster_tables` / `khlWebcasterTables` | `https://khl.api.webcaster.pro/api/khl_mobile/tables_v2.json` | — | `locale` | `parse_khl_webcaster_tables` | — |
| `khl_webcaster_team` / `khlWebcasterTeam` | `https://khl.api.webcaster.pro/api/khl_mobile/team_v2.json` | — | `team_id` → `id`, `season`, `stage`, `stage_id`, `locale` | `parse_khl_webcaster` | — |
| `khl_webcaster_teams` / `khlWebcasterTeams` | `https://khl.api.webcaster.pro/api/khl_mobile/teams_v2.json` | — | `season`, `stage`, `stage_id`, `locale` | `parse_khl_webcaster` | — |

### Returns — `khl_webcaster_event` / `khlWebcasterEvent`

| col_name | type | description |
|---|---|---|
| `game_state_key` | character | Game state key (finished, ...) |
| `period` | integer | Period number (box score: 0 = the whole game; 4+ = overtime) |
| `hd` | logical | True when the broadcast is in HD |
| `id` | integer | Webcaster id of the `arena` object (webcaster key space); no khl.ru counterpart in the body |
| `season` | character | Season END year (2026 = 2025-26) |
| `stage_id` | integer | Webcaster stage id (its own id space; not a khl.ru tournament id) |
| `type_id` | integer | Webcaster event type code |
| `commentator` | logical | True when the broadcast has a commentator |
| `likes_enabled` | logical | True when likes are enabled on the broadcast page |
| `is_vertical_video` | logical | True when the broadcast video is vertical (portrait) |
| `khl_id` | integer | khl.ru game id of the `event` object (site key space): the join key to khl-rest |
| `arena_id` | integer | khl.ru arena id |
| `arena_capacity` | integer | Arena seating capacity |
| `arena_phone` | character | Arena phone number as published |
| `arena_website` | character | Arena website URL |
| `arena_name` | character | Arena (city) name, from data.ARENAS |
| `arena_address` | character | Arena street address (English with locale=en) |
| `arena_city` | character | Arena city (English with locale=en) |
| `arena_image` | character | Arena photo URL on khl.ru |
| `arena_geo_lat` | numeric | Arena latitude, decimal degrees |
| `arena_geo_long` | numeric | Arena longitude, decimal degrees |
| `team_a_id` | integer | Webcaster id of the `team_a` object (webcaster key space); join to khl.ru through its khl_id |
| `team_a_khl_id` | integer | khl.ru club id of the `team_a` object (site key space): the join key to khl-rest |
| `team_a_image` | character | Home team logo URL (webcaster thumbnail) |
| `team_a_name` | character | Home team name (English with locale=en) |
| `team_a_location` | character | Home team city / region (English with locale=en) |
| `team_a_shots` | integer | Home shots on goal |
| `team_a_gf` | integer | Home team goals (final) |
| `team_a_ppg` | integer | Power-play goals |
| `team_a_shg` | integer | Short-handed goals |
| `team_a_ppc` | integer | Count; equals the team's own penalties in the sample (5 for 10 PIM), so probably penalties taken. UNVERIFIED |
| `team_a_vbr` | integer | Faceoffs won ('vbr' from Russian вбрасывания; = game/text fow) |
| `team_a_pim` | integer | Penalty minutes |
| `team_a_total_puck_control_time` | numeric | Team puck-control time, decimal MINUTES (21.81 = 21:48) |
| `team_a_total_distance_travelled` | numeric | Distance skated by the team, km (= game/text dtA) |
| `team_a_offensive_blue_line_crossings_count` | integer | Offensive blue-line crossings |
| `team_a_top_players` | character | Home game leaders (hardest shot, ...), JSON list with the webcaster and khl.ru player ids |
| `team_a_start_fives` | character | Home starting lineup, JSON list of players (webcaster id, khl_id, jersey, role) |
| `team_a_players` | character | Home game roster, JSON list of players (webcaster id, khl_id, jersey, role) |
| `team_a_active` | logical | True when the home team is active in the webcaster app |
| `team_b_id` | integer | Webcaster id of the `team_b` object (webcaster key space); join to khl.ru through its khl_id |
| `team_b_khl_id` | integer | khl.ru club id of the `team_b` object (site key space): the join key to khl-rest |
| `team_b_image` | character | Visitor team logo URL (webcaster thumbnail) |
| `team_b_name` | character | Visitor team name (English with locale=en) |
| `team_b_location` | character | Visitor team city / region (English with locale=en) |
| `team_b_shots` | integer | Visitor shots on goal |
| `team_b_gf` | integer | Visitor team goals (final) |
| `team_b_ppg` | integer | Power-play goals |
| `team_b_shg` | integer | Short-handed goals |
| `team_b_ppc` | integer | Count; equals the team's own penalties in the sample (3 for 6 PIM), so probably penalties taken. UNVERIFIED |
| `team_b_vbr` | integer | Faceoffs won ('vbr' from Russian вбрасывания; = game/text fow) |
| `team_b_pim` | integer | Penalty minutes |
| `team_b_total_puck_control_time` | numeric | Team puck-control time, decimal MINUTES (21.81 = 21:48) |
| `team_b_total_distance_travelled` | numeric | Distance skated by the team, km (= game/text dtA) |
| `team_b_offensive_blue_line_crossings_count` | integer | Offensive blue-line crossings |
| `team_b_top_players` | character | Visitor game leaders (hardest shot, ...), JSON list with the webcaster and khl.ru player ids |
| `team_b_start_fives` | character | Visitor starting lineup, JSON list of players (webcaster id, khl_id, jersey, role) |
| `team_b_players` | character | Visitor game roster, JSON list of players (webcaster id, khl_id, jersey, role) |
| `team_b_active` | logical | True when the visitor team is active in the webcaster app |
| `quotes` | character | Video clips (webcaster quotes) |
| `goals` | character | Goals of the game, JSON list (time in game seconds, score, status, author, assistants) |
| `violations` | character | Penalties in order |
| `other_events_with_both_teams` | character | Other games between the two teams, JSON list of webcaster events |
| `social_tags` | character | Social-media hashtags of the game, JSON list |
| `free` | logical | True when the broadcast is free to watch (no subscription) |
| `yandex_rights` | logical | True when Yandex holds rights to the broadcast (unverified) |
| `yandex_id` | character | Yandex video id of the broadcast (m-prefixed) |
| `match_id` | integer | khl.ru game id as a string (= khl_id) |
| `balancer_type` | character | Video delivery type (record = archived broadcast) |
| `event_or_quote_type_name` | character | Video category label in Russian (Архив = archive) |
| `outer_stage_id` | integer | khl.ru tournament id of the event's stage (= stage.khl_id) |
| `stage_name` | character | Stage label (Regular 2025/2026) |
| `parent_id` | integer |  |
| `name` | character | Name (English with locale=en) |
| `mref1` | character | Referee 1, name in Russian |
| `mref2` | character | Referee 2, name in Russian |
| `lref1` | character | Linesman 1, name in Russian |
| `lref2` | character | Linesman 2, name in Russian |
| `announce` | character |  |
| `views` | character | Broadcast view count as display text ('7,579') |
| `stage_type` | character | Stage type: regular or playoff |
| `audio_tracks` | character | Broadcast audio tracks, JSON list of id / title (main, intersound) |
| `image_big` | character | Large broadcast thumbnail image URL |
| `location` | character | Home team city / region (English with locale=en) |
| `start_at_day` | integer | Game day start (midnight Moscow time), unix seconds |
| `start_at` | integer | Start time, unix milliseconds |
| `event_start_at` | integer | Puck-drop time, unix milliseconds |
| `end_at` | integer | End time, unix milliseconds |
| `tickets` | character |  |
| `text_events` | character | Summary text events only; no shot-level play-by-play |
| `not_regular` | logical | True for a game outside the regular schedule (False in the captured bodies; unverified) |
| `infographics` | character | Scoreboard overlay label of the broadcast (With scoreboard) |
| `infographics_enabled` | logical | True when the broadcast carries the scoreboard overlay |
| `score` | character | Score after the goal 'a:b' |
| `condensed_game_id` | integer | Webcaster id of the `condensed_game` object (webcaster key space); no khl.ru counterpart in the body |
| `condensed_game_name` | character | Condensed-game video title |
| `condensed_game_start_ts` | integer | Condensed-game video start time, unix milliseconds |
| `condensed_game_m3u8_url` | character | Condensed-game video HLS (m3u8) stream URL; signed and expiring |
| `condensed_game_feed_url` | character | Condensed-game video webcaster player feed URL; signed and expiring |
| `condensed_game_iframe_url` | character | Condensed-game video embeddable player (iframe) URL |
| `condensed_game_iframe_code` | character | Condensed-game video embed HTML (an iframe tag) |
| `condensed_game_finish_ts` | integer | Condensed-game video end time, unix milliseconds |
| `condensed_game_image_url` | character | Condensed-game video thumbnail image URL |
| `condensed_game_description` | character | Condensed-game video description text (HTML-escaped; Russian goal list on highlights) |
| `condensed_game_audio_tracks` | character | Condensed-game video audio tracks, JSON list of id / title (main, intersound) |
| `condensed_game_is_vertical_video` | logical | Condensed-game video: True when the video is vertical (portrait) |
| `condensed_game_stage_id` | integer | Condensed-game video: webcaster stage id (its own id space; not a khl.ru tournament id) |
| `condensed_game_free` | logical | Condensed-game video: True when free to watch (no subscription) |
| `condensed_game_yandex_rights` | logical | Condensed-game video: True when Yandex holds rights to the video (unverified) |
| `condensed_game_yandex_id` | character | Condensed-game video: Yandex video id of the broadcast (m-prefixed) |
| `condensed_game_match_id` | integer | khl.ru game id as a string (= khl_id) |
| `condensed_game_balancer_type` | character | Condensed-game video: video delivery type (record = archived broadcast, file = clip) |
| `condensed_game_event_or_quote_type_name` | character | Condensed-game video: video category label (Архив = archive, Хайлайты = highlights) |
| `condensed_game_outer_stage_id` | integer | khl.ru tournament id of the event's stage (= stage.khl_id) |
| `condensed_game_stage_name` | character | Condensed-game video: stage label (Regular 2025/2026) |
| `highlight_id` | integer | Webcaster id of the `highlight` object (webcaster key space); no khl.ru counterpart in the body |
| `highlight_name` | character | Highlights video title |
| `highlight_start_ts` | integer | Highlights video start time, unix milliseconds |
| `highlight_m3u8_url` | character | Highlights video HLS (m3u8) stream URL; signed and expiring |
| `highlight_feed_url` | character | Highlights video webcaster player feed URL; signed and expiring |
| `highlight_iframe_url` | character | Highlights video embeddable player (iframe) URL |
| `highlight_iframe_code` | character | Highlights video embed HTML (an iframe tag) |
| `highlight_finish_ts` | integer | Highlights video end time, unix milliseconds |
| `highlight_image_url` | character | Highlights video thumbnail image URL |
| `highlight_description` | character | Highlights video description text (HTML-escaped; Russian goal list on highlights) |
| `highlight_audio_tracks` | character | Highlights video audio tracks, JSON list of id / title (main, intersound) |
| `highlight_is_vertical_video` | logical | Highlights video: True when the video is vertical (portrait) |
| `highlight_stage_id` | integer | Highlights video: webcaster stage id (its own id space; not a khl.ru tournament id) |
| `highlight_free` | logical | Highlights video: True when free to watch (no subscription) |
| `highlight_yandex_rights` | logical | Highlights video: True when Yandex holds rights to the video (unverified) |
| `highlight_yandex_id` | character | Highlights video: Yandex video id of the broadcast (m-prefixed) |
| `highlight_match_id` | integer | khl.ru game id as a string (= khl_id) |
| `highlight_balancer_type` | character | Highlights video: video delivery type (record = archived broadcast, file = clip) |
| `highlight_event_or_quote_type_name` | character | Highlights video: video category label (Архив = archive, Хайлайты = highlights) |
| `highlight_outer_stage_id` | integer | khl.ru tournament id of the event's stage (= stage.khl_id) |
| `highlight_stage_name` | character | Highlights video: stage label (Regular 2025/2026) |
| `outer_url` | character | khl.ru page of the game (the game_id and tournament_id are in its path) |
| `m3u8_url` | character | Broadcast HLS (m3u8) stream URL; empty without rights |
| `feed_url` | character | Broadcast webcaster player feed URL; empty without rights |
| `iframe_url` | character | Broadcast embeddable player (iframe) URL |
| `iframe_code` | character | Broadcast embed HTML (an iframe tag) |
| `scores_first_period` | character | 1st-period score 'a:b' |
| `scores_second_period` | character | 2nd-period score 'a:b' |
| `scores_third_period` | character | 3rd-period score 'a:b' |
| `scores_overtime` | character | Overtime score 'a:b' (null if none) |
| `scores_bullitt` | character | Shootout score 'a:b' (null if none); 'bullitt' is Russian for shootout |
| `this_pair_stat_events_count` | integer | Head-to-head: games between the two teams on record (scope unverified) |
| `this_pair_stat_team_a_wins_count` | integer | Head-to-head: home team wins in those games |
| `this_pair_stat_team_a_goals_count` | integer | Head-to-head: home team goals in those games |
| `this_pair_stat_team_a_points_count` | integer | Head-to-head: home team standings points in those games |
| `this_pair_stat_team_b_wins_count` | integer | Head-to-head: visitor team wins in those games |
| `this_pair_stat_team_b_goals_count` | integer | Head-to-head: visitor team goals in those games |
| `this_pair_stat_team_b_points_count` | integer | Head-to-head: visitor team standings points in those games |
| `transaction_types` | character | Paid video products (app store) |
| `sscore` | character |  |
| `commentators_names` | character | Broadcast commentators, comma-separated |
| `transactions` | character | JSON-encoded list of the team's roster transactions over the requested window. |
| `has_video` | logical | True when the broadcast has a video |
| `geo_error` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_webcaster_events` / `khlWebcasterEvents`

| col_name | type | description |
|---|---|---|
| `game_state_key` | character | Game state key (only finished observed) |
| `period` | integer | Period number (box score: 0 = the whole game; 4+ = overtime) |
| `hd` | logical | HD video available |
| `id` | integer | Webcaster id of the `event` object (webcaster key space); join to khl.ru through its khl_id |
| `stage_id` | integer | Webcaster stage id (its own id space; not a khl.ru tournament id) |
| `type_id` | integer | Webcaster event type code |
| `commentator` | logical | Commentary track available |
| `likes_enabled` | logical | True when likes are enabled on the broadcast page |
| `is_vertical_video` | logical | True when the broadcast video is vertical (portrait) |
| `khl_id` | integer | khl.ru game id of the `event` object (site key space): the join key to khl-rest |
| `team_a_id` | integer | Webcaster id of the `team_a` object (webcaster key space); join to khl.ru through its khl_id |
| `team_a_khl_id` | integer | khl.ru club id of the `team_a` object (site key space): the join key to khl-rest |
| `team_a_image` | character | Home team logo URL (webcaster thumbnail) |
| `team_a_name` | character | Home team name (English with locale=en) |
| `team_a_location` | character | Home team city / region (English with locale=en) |
| `team_b_id` | integer | Webcaster id of the `team_b` object (webcaster key space); join to khl.ru through its khl_id |
| `team_b_khl_id` | integer | khl.ru club id of the `team_b` object (site key space): the join key to khl-rest |
| `team_b_image` | character | Visitor team logo URL (webcaster thumbnail) |
| `team_b_name` | character | Visitor team name (English with locale=en) |
| `team_b_location` | character | Visitor team city / region (English with locale=en) |
| `name` | character | Matchup label in English |
| `tickets` | character |  |
| `location` | character | Home team city / region (English with locale=en) |
| `start_at_day` | integer | Game day start (midnight Moscow time), unix seconds |
| `start_at` | integer | Start time, unix milliseconds |
| `event_start_at` | integer | Puck-drop time, unix milliseconds |
| `end_at` | integer | End time, unix milliseconds |
| `not_regular` | logical | True for a game outside the regular schedule (False in the captured bodies; unverified) |
| `score` | character | Final score 'team_a:team_b' |
| `scores_first_period` | character | 1st-period score 'a:b' |
| `scores_second_period` | character | 2nd-period score 'a:b' |
| `scores_third_period` | character | 3rd-period score 'a:b' |
| `scores_overtime` | character | Overtime score 'a:b' (null if none) |
| `scores_bullitt` | character | Shootout score 'a:b' (null if none); 'bullitt' is Russian for shootout |
| `sscore` | character |  |
| `image` | character | Broadcast thumbnail image URL |
| `condensed_game_id` | integer | Webcaster event id of the condensed-game video |
| `highlight_id` | integer | Webcaster event id of the highlights video |
| `infographics` | character | Scoreboard overlay label of the broadcast (With scoreboard) |
| `infographics_enabled` | logical | True when the broadcast carries the scoreboard overlay |
| `has_video` | logical | Video available |
| `m3u8_url` | character | Broadcast HLS (m3u8) stream URL; empty without rights |
| `feed_url` | character | Broadcast webcaster player feed URL; empty without rights |
| `iframe_url` | character | Broadcast embeddable player (iframe) URL |
| `iframe_code` | character | Broadcast embed HTML (an iframe tag) |
| `free` | logical | Video free to watch |
| `yandex_rights` | logical | Yandex broadcast rights flag |
| `yandex_id` | character | Yandex video id of the broadcast (m-prefixed) |
| `match_id` | integer | khl.ru game id as a string (= khl_id) |
| `balancer_type` | character | Video delivery type (record = archived broadcast) |
| `event_or_quote_type_name` | character | Video category label in Russian (Архив = archive) |
| `outer_stage_id` | integer | khl.ru tournament id of the event's stage (= stage.khl_id) |
| `stage_name` | character | Stage label (Regular 2025/2026) |
| `previews` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_webcaster_leaders` / `khlWebcasterLeaders`

| col_name | type | description |
|---|---|---|
| `category` | character | Leader category |
| `rank` | integer | 1-based position in its table / list |
| `id` | integer | Webcaster id of the `players` object (webcaster key space); join to khl.ru through its khl_id |
| `khl_id` | integer | khl.ru player id of the `players` object (site key space): the join key to khl-rest |
| `name` | character | Name (English with locale=en) |
| `image` | character | Player photo URL on khl.ru |
| `shirt_number` | integer | Jersey number (not an id) |
| `role_key` | character | Position key: goaltender, defensemen, forward |
| `team_id` | integer | Webcaster id of the `team` object (webcaster key space); join to khl.ru through its khl_id |
| `team_khl_id` | integer | khl.ru club id of the `team` object (site key space): the join key to khl-rest |
| `team_name` | character | Team name as the site prints it |
| `team_location` | character | Team city / region (English with locale=en) |
| `pos` | character | Leader position in the category, as text ('1' = leader) |
| `stats` | character | Category value(s) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_webcaster_players` / `khlWebcasterPlayers`

| col_name | type | description |
|---|---|---|
| `id` | integer | Webcaster id of the `player` object (webcaster key space); join to khl.ru through its khl_id |
| `height` | integer | Player height in cm |
| `weight` | integer | Player weight in kg |
| `age` | integer | Player age in years |
| `shirt_number` | integer | Jersey number (not an id) |
| `khl_id` | integer | khl.ru player id of the `player` object (site key space): the join key to khl-rest |
| `role` | character | Position: goaltender, defensemen or forward |
| `role_key` | character | Position key: goaltender, defensemen, forward |
| `country` | character | Country (English with locale=en) |
| `image` | character | Player photo URL on khl.ru |
| `flag_image_url` | character | Country flag image URL |
| `name` | character | Player name (English with locale=en) |
| `birthday` | integer | Birth date, unix seconds |
| `stick` | character | Shooting hand: l or r |
| `team_id` | integer | Webcaster id of the `team` object (webcaster key space); join to khl.ru through its khl_id |
| `team_khl_id` | integer | khl.ru club id of the `team` object (site key space): the join key to khl-rest |
| `team_name` | character | Team name as the site prints it |
| `team_location` | character | Team city / region (English with locale=en) |
| `team_image` | character | Team logo URL (webcaster thumbnail) |
| `team_division` | character | Team division name (English with locale=en) |
| `team_division_key` | character | Team division key (bobrov, tarasov, kharlamov, chernyshev) |
| `team_conference` | character | Team conference name (West / East) |
| `team_conference_key` | character | Team conference key (west / east) |
| `stats` | character | Stage-scoped stat lines |
| `teams` | character | Teams played for |
| `quotes` | character | Video clips (webcaster quotes) |
| `seasons_count_khl` | integer | KHL seasons played |
| `seasons_count_team` | integer | Seasons played for the current team |
| `positions` | character | Positions played |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_webcaster_players_light` / `khlWebcasterPlayersLight`

| col_name | type | description |
|---|---|---|
| `id` | integer | Webcaster id of the `row` object (webcaster key space); join to khl.ru through its khl_id |
| `shirt_number` | integer | Jersey number (not an id) |
| `khl_id` | integer | khl.ru id of the `row` object (site key space): the join key to khl-rest |
| `image` | character | Player photo URL on khl.ru |
| `name` | character | Name (English with locale=en) |
| `team_id` | integer | Webcaster id of the `team` object (webcaster key space); join to khl.ru through its khl_id |
| `team_khl_id` | integer | khl.ru club id of the `team` object (site key space): the join key to khl-rest |
| `team_name` | character | Team name as the site prints it |
| `team_location` | character | Team city / region (English with locale=en) |
| `team` | character | Team (webcaster) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_webcaster_stages` / `khlWebcasterStages`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26) |
| `type` | character | regular or playoff |
| `tournament_id` | integer | khl.ru tournament (stage) id, tnId: 1369 = 2025-26 regular season, 1370 its playoff; equals webcaster stage khl_id |
| `stage_id` | integer | Webcaster stage id (its own id space; not a khl.ru tournament id) |
| `season_label` | character | Season label as sent (26/27, 2025/2026) |
| `title` | character | Stage title (Regular / Playoff) |
| `display_rule` | character | Front-end display rule key |
| `percent_points_scored` | logical | Front-end flag: rank the stage by points percentage (False in every stage captured; unverified) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_webcaster_tables` / `khlWebcasterTables`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26) |
| `season_label` | character | Season label as sent (26/27, 2025/2026) |
| `rank` | integer | 1-based position in its table / list |
| `gp` | integer | Games played (gp = w + otw + sow + sol + otl + l) |
| `w` | integer | Regulation wins only: overtime (otw) and shootout (sow) wins are separate columns |
| `otw` | integer | Overtime wins (not counted in w) |
| `sow` | integer | Shootout wins (not counted in w) |
| `sol` | integer | Shootout losses |
| `otl` | integer | Overtime losses |
| `otl_en` | integer | Overtime losses with the net empty |
| `l` | integer | Regulation losses only: overtime (otl) and shootout (sol) losses are separate columns |
| `pts` | integer | Points: 2 per win of any kind, 1 per overtime or shootout loss (3-2-1 in early seasons such as 2013-14) |
| `pts_pct` | numeric | Points percentage |
| `soa` | integer | Shutouts against, 1-7 a season (the refs say shots on goal against; the values do not fit that; unverified) |
| `so` | integer | Shutouts (refs: khl-returns.md tables_v2) |
| `gf` | integer | Goals scored by the team |
| `ga` | integer | Goals allowed by the team |
| `pim` | integer | Penalty minutes |
| `pima` | integer | Opponents' penalty minutes |
| `id` | integer | Webcaster id of the `stages` object (webcaster key space); no khl.ru counterpart in the body |
| `khl_id` | integer | khl.ru club id of the `championship` object (site key space): the join key to khl-rest |
| `image` | character | Team logo URL (webcaster thumbnail) |
| `tv_image` | character | Team logo path on the KHL TV front end |
| `name` | character | Name (English with locale=en) |
| `location` | character | Team city / region (English with locale=en) |
| `division` | character | Division name (English with locale=en) |
| `division_key` | character | Division key (bobrov, tarasov, kharlamov, chernyshev) |
| `conference` | character | Conference (west / east) |
| `conference_key` | character | Conference key (east / west) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_webcaster_team` / `khlWebcasterTeam`

| col_name | type | description |
|---|---|---|
| `id` | integer | Webcaster id of the `team` object (webcaster key space); join to khl.ru through its khl_id |
| `stage` | character | Stage type the team page answers for: regular or playoff |
| `khl_id` | integer | khl.ru club id of the `team` object (site key space): the join key to khl-rest |
| `name` | character | Name (English with locale=en) |
| `location` | character | Team city / region (English with locale=en) |
| `feed_items` | character | Team news feed, JSON list (type, date, id, title, image) |
| `arena_id` | integer | Webcaster id of the team's home arena |
| `arena_capacity` | integer | Arena seating capacity |
| `arena_phone` | character | Arena phone number as published |
| `arena_website` | character | Arena website URL |
| `arena_name` | character | Home arena name (English with locale=en) |
| `arena_address` | character | Arena street address (English with locale=en) |
| `arena_city` | character | Arena city (English with locale=en) |
| `arena_image` | character | Arena photo URL on khl.ru |
| `arena_geo_lat` | numeric | Arena latitude, decimal degrees |
| `arena_geo_long` | numeric | Arena longitude, decimal degrees |
| `arenas` | character | Home arenas, JSON list (id, capacity, phone, website, name, address) |
| `calendar_events` | character | Team schedule, JSON list of webcaster events |
| `recent_events` | character | Recent team games, JSON list of webcaster events |
| `website` | character | Club website URL |
| `mail` | character | Club e-mail address as published |
| `foundation_year` | character | Year the club was founded, as text |
| `photo` | character | Team photo URL on khl.ru |
| `phone` | character | Club phone number as published |
| `head_coach_photo` | character | Head coach photo URL on khl.ru |
| `head_coach_name` | character | Head coach name (English with locale=en) |
| `social_networks_tw` | character | Club Twitter / X page URL (empty when none) |
| `social_networks_vk` | character | Club VKontakte page URL |
| `social_networks_ok` | character | Club Odnoklassniki page URL |
| `social_networks_fb` | character | Club Facebook page URL (empty when none) |
| `social_networks_instagram` | character | Club Instagram page URL |
| `social_networks_youtube` | character | Club YouTube channel URL (empty when none) |
| `social_networks_telegram` | character | Club Telegram channel URL |
| `apps_ios` | character |  |
| `apps_android` | character |  |
| `apps_windows` | character |  |
| `address` | character | Club office address (English with locale=en) |
| `image` | character | Team logo URL (webcaster thumbnail) |
| `division` | character | Division name (English with locale=en) |
| `division_key` | character | Division key (bobrov, tarasov, kharlamov, chernyshev) |
| `conference` | character | Conference (west / east) |
| `conference_key` | character | Conference key (east / west) |
| `stats` | character | Team stat lines |
| `players` | character | Roster (webcaster players) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `khl_webcaster_teams` / `khlWebcasterTeams`

| col_name | type | description |
|---|---|---|
| `id` | integer | Webcaster id of the `team` object (webcaster key space); join to khl.ru through its khl_id |
| `khl_id` | integer | khl.ru club id of the `team` object (site key space): the join key to khl-rest |
| `name` | character | Team name (English with locale=en) |
| `location` | character | Team city / region (English with locale=en) |
| `image` | character | Team logo URL (webcaster thumbnail) |
| `division` | character | Division name (English with locale=en) |
| `division_key` | character | Division key (bobrov, tarasov, kharlamov, chernyshev) |
| `conference` | character | Conference (west / east) |
| `conference_key` | character | Conference key (east/west) |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/khl_rest.yaml (vendored from sdv-py) + tools/codegen/endpoints/khl_webcaster.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
