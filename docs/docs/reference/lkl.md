---
title: lkl
sidebar_label: lkl
sidebar_position: 107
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


# `lkl` — native provider reference

- **namespace:** `sdv.lkl` *(standalone — not an ESPN league)*
- **families:** LKL (Lithuania)
- **wrappers:** 14 native

`lkl` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.lkl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.lkl.lklStandings({ season: 2026, parsed: true });
```

## Native API — LKL (Lithuania)

Flat (non-ESPN) wrappers for [LKL (Lithuania)](https://lkl.lt). Host: `https://lkl.lt/api/livestream`. Each method is exposed under BOTH its snake_case name `lkl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.lkl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `lkl_game_info` / `lklGameInfo` | `https://lkl.lt/rungtynes/{game_id}` | `game_id`\* | — | `parse_lkl_game_info` | — |
| `lkl_game_players` / `lklGamePlayers` | `https://lkl.lt/rungtynes/{game_id}` | `game_id`\* | — | `parse_lkl_game_players` | — |
| `lkl_game_score` / `lklGameScore` | `https://lkl.lt/api/livestream/game-score/{game_id}` | `game_id`\* | — | `parse_lkl_game_score` | — |
| `lkl_game_stats` / `lklGameStats` | `https://lkl.lt/api/livestream/game-stats/{game_id}` | `game_id`\* | — | `parse_lkl_game_stats` | — |
| `lkl_lead_chart` / `lklLeadChart` | `https://lkl.lt/api/livestream/game-stats/{game_id}` | `game_id`\* | — | `parse_lkl_lead_chart` | — |
| `lkl_leaders` / `lklLeaders` | `https://lkl.lt/api/livestream/leaders/{game_id}` | `game_id`\* | — | `parse_lkl_leaders` | — |
| `lkl_pbp` / `lklPbp` | `https://lkl.lt/api/livestream/play-by-play/{game_id}` | `game_id`\* | — | `parse_lkl_pbp` | — |
| `lkl_period_scores` / `lklPeriodScores` | `https://lkl.lt/api/livestream/boxscore/{game_id}` | `game_id`\* | — | `parse_lkl_period_scores` | — |
| `lkl_player_box` / `lklPlayerBox` | `https://lkl.lt/api/livestream/boxscore/{game_id}` | `game_id`\* | — | `parse_lkl_player_box` | — |
| `lkl_results` / `lklResults` | `https://lkl.lt/loadResults` | — | `season` | `parse_lkl_results` | — |
| `lkl_shots` / `lklShots` | `https://lkl.lt/api/livestream/shot-chart/{game_id}` | `game_id`\* | — | `parse_lkl_shots` | — |
| `lkl_standings` / `lklStandings` | `https://lkl.lt/loadStandings/{season}` | `season`\* | — | `parse_lkl_standings` | — |
| `lkl_summary` / `lklSummary` | `https://lkl.lt/api/livestream/summary/{game_id}` | `game_id`\* | — | `parse_lkl_summary` | — |
| `lkl_team_box` / `lklTeamBox` | `https://lkl.lt/api/livestream/boxscore/{game_id}` | `game_id`\* | — | `parse_lkl_team_box` | — |

### Returns — `lkl_game_info` / `lklGameInfo`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `game_status` | character | Game state label in Lithuanian: 'Pasibaigė' = finished, the only value served (the runtime refuses an unfinished game). |
| `start_date` | date | Game date (Europe/Vilnius), parsed from the page header 'YYYY m. \<month\> D d., HH:MM'. |
| `start_time` | character | Tip-off 'HH:MM' local time (Europe/Vilnius by the site's wording; the page carries no offset). |
| `arena` | character | Arena name as printed on the game page header. |
| `attendance` | character | Attendance text as printed ('1097 žiūrovai' = 1097 spectators). |
| `attendance_count` | integer | Attendance as an integer, parsed from the attendance text; null when the page has none. |
| `referees` | character | Referee names, comma-separated, crew chief first; 'Nepaskelbta' = not announced (old games). Names only: the site publishes no official's contact or birth data. |
| `has_actions` | logical | True when the game has play-by-play events (2024-25 onward); false on older games. |
| `is_streaming` | logical | True while a live stream is on; false on finished games. |
| `home_team_id` | integer | Home team id (key space: lkl.lt clubs, stable across seasons and renamings; joins the team_id of every other frame). Not the Genius team id. |
| `home_team` | character | Home team name as of that game (historical: 'Lietuvos Rytas' in 2007-08). |
| `home_short_name` | character | Home three-letter team code ('RYT'); can be the club's current code on old games. |
| `home_slug` | character | Home team slug (key space: lkl.lt clubs; the \{slug\} of lkl.lt/komandos/\{slug\}); joins the team slugs of lkl_results and lkl_standings. |
| `home_winner` | logical | True when the home team won the game. |
| `home_coach` | character | Home head coach's full name as stored for the team: on old games the CURRENT coach, not the historical one. |
| `home_assistant_coach` | character | Home assistant coach's full name (same caveat as the head coach: current staff on old games). |
| `away_team_id` | integer | Away team id (key space: lkl.lt clubs, stable across seasons and renamings; joins the team_id of every other frame). Not the Genius team id. |
| `away_team` | character | Away team name as of that game (historical: 'Lietuvos Rytas' in 2007-08). |
| `away_short_name` | character | Away three-letter team code ('RYT'); can be the club's current code on old games. |
| `away_slug` | character | Away team slug (key space: lkl.lt clubs; the \{slug\} of lkl.lt/komandos/\{slug\}); joins the team slugs of lkl_results and lkl_standings. |
| `away_winner` | logical | True when the away team won the game. |
| `away_coach` | character | Away head coach's full name as stored for the team: on old games the CURRENT coach, not the historical one. |
| `away_assistant_coach` | character | Away assistant coach's full name (same caveat as the head coach: current staff on old games). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_game_players` / `lklGamePlayers`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `team_side` | character | Side of the game the row belongs to: home or away (the game page's teams_info side; the box score, leaders and plays say home / away, and gameStatistics is keyed by team id so the runtime supplies the side). |
| `team_id` | integer | lkl.lt team id (key space: lkl.lt clubs, STABLE across seasons and renamings: 6 = Rytas). Joins lkl_game_info home_team_id / away_team_id; not the Genius team id. Null on a frame parsed from a bare body. |
| `player_id` | integer | lkl.lt player id (key space: lkl.lt persons, stable across seasons). Joins the shot chart's player_id; the box score, leaders and play-by-play carry the slug, which this frame maps. |
| `player` | character | Full player name as the game page prints it. |
| `jersey` | character | Shirt number as a string (so '00' and '0' stay distinct). |
| `slug` | character | Player slug (key space: lkl.lt persons; the \{slug\} of lkl.lt/zaidejai/\{slug\}). Join key to the player_slug of the box score, leaders and play-by-play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_game_score` / `lklGameScore`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `home_score` | integer | Home team points on the score line. |
| `away_score` | integer | Away team points on the score line. |
| `clock` | character | Clock text, NOT a state flag: an old game keeps '1 KĖLINYS - 10:00' after the final; a finished overtime game reads '1 pratęsimas - 00:00'. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_game_stats` / `lklGameStats`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `group` | character | Bar group the tab also shows the line in: shooting (2PT, 3PT, free throws) or main (rebounds, assists, steals); null for lines only in the full list. |
| `stat` | character | English code for the site's Lithuanian label (field_goals, two_pointers, three_pointers, free_throws, rebounds, assists, steals, blocks, turnovers, fouls, points, ...); null for a label this package does not know. |
| `label` | character | Row label in LITHUANIAN: 'Metimai iš žaidimo' = field goals, 'Dvitaškiai metimai' = 2PT, 'Tritaškiai metimai' = 3PT, 'Baudų metimai' = free throws, 'Atkovoti kamuoliai' = rebounds, 'Atkovoti kamuoliai gynyboje' = defensive rebounds, 'Atkovoti kamuoliai puolime' = offensive rebounds, 'Rezultatyvūs perdavimai' = assists, 'Perimti kamuoliai' = steals, 'Blokai' = blocks, 'Klaidos' = turnovers, 'Pražangos' = fouls, 'Taškai' = points, 'Taškai po klaidų' = points off turnovers, 'Taškai greitose atakose' = fast-break points, 'Taškai antru bandymu' = second-chance points, 'Atsarginių žaidėjų taškai' = bench points. |
| `home_value` | character | Shooting rows: 'made/attempted' string ('25/35'); counting rows: integer. |
| `home_percentage` | numeric | Shooting rows only (absent on counting rows): percentage with ONE decimal and a % sign ('71.4%'). |
| `home_graph_length` | numeric | Bar length in percent: shooting rows = the percentage as a string ('71.4'); counting rows = this side's share of the two values, 0-100, a number (43 vs 37 -\> 53.75). |
| `home_winning` | logical | True when this side's bar is highlighted as the better one (both false on a tie). |
| `away_value` | character | Shooting rows: 'made/attempted' string ('25/35'); counting rows: integer. |
| `away_percentage` | numeric | Shooting rows only (absent on counting rows): percentage with ONE decimal and a % sign ('71.4%'). |
| `away_graph_length` | numeric | Bar length in percent: shooting rows = the percentage as a string ('71.4'); counting rows = this side's share of the two values, 0-100, a number (43 vs 37 -\> 53.75). |
| `away_winning` | logical | True when this side's bar is highlighted as the better one (both false on a tie). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_lead_chart` / `lklLeadChart`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `period` | integer | Period number: 1-4 regulation, 5 the first overtime, 6 the second. |
| `diff` | integer | Home minus away score at that chart point (signed integer). |
| `clock` | character | Clock REMAINING in the period as the site's 'mm:ss:00' text (a trailing ':00'): '10:00:00' is the period start. |
| `score_home` | integer | Home cumulative score at that point (the site sends a string). |
| `score_away` | integer | Away cumulative score at that point (the site sends a string). |
| `column_height` | numeric | Bar height for the site's chart: \|diff\| / maxDiff x 50 (percent of the chart). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_leaders` / `lklLeaders`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `category` | character | Leader category: points, total_rebounds, assists, efficiency, steals or blocks. |
| `category_label` | character | Category label in Lithuanian ('Pelnomi taškai' = points scored, 'Naudingumas' = efficiency rating). |
| `team_side` | character | Side of the game the row belongs to: home or away (the game page's teams_info side; the box score, leaders and plays say home / away, and gameStatistics is keyed by team id so the runtime supplies the side). |
| `team_id` | integer | lkl.lt team id (key space: lkl.lt clubs, STABLE across seasons and renamings: 6 = Rytas). Joins lkl_game_info home_team_id / away_team_id; not the Genius team id. Null on a frame parsed from a bare body. |
| `rank` | integer | Place in the team's category list: 1 = the category leader, 2 and up = the runners-up in the order the site lists them (up to 4). |
| `player` | character | Player name as the site prints it in this route (the box score short form 'I. Surname', other routes the full name). |
| `player_slug` | character | lkl.lt player slug (key space: lkl.lt persons; the \{slug\} of lkl.lt/zaidejai/\{slug\}, stable across seasons). Join key to lkl_game_players.slug. |
| `player_id` | integer | lkl.lt player id (key space: lkl.lt persons, stable across seasons). Resolved from the player slug through the game roster the runtime stamps from the game page; null on a bare body or a slug the roster lacks. |
| `value` | integer | The player's count in the row's category. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_pbp` / `lklPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `event_num` | integer | Play sequence number the parser assigns, 1 = the first play of the game (the site lists plays newest first per period, with no id). |
| `period` | integer | Period of the play. Regulation lines carry it in the site's body; overtime lines come as one merged list without it, so the parser derives it (oldest overtime = 5, each period-end line closes one): checked on a one-overtime game only, so multi-overtime numbering is unverified. |
| `period_type` | character | regular for periods 1-4, overtime from period 5. |
| `clock` | character | Game clock REMAINING in the period as 'mm:ss' (it counts down from 10:00, from 05:00 in overtime). |
| `clock_seconds` | integer | The clock REMAINING as whole seconds (08:34 = 514), derived by the parser. |
| `team_side` | character | Side of the acting team (the line's is_home flag): home or away. |
| `team_id` | integer | lkl.lt team id (key space: lkl.lt clubs, STABLE across seasons and renamings: 6 = Rytas). Joins lkl_game_info home_team_id / away_team_id; not the Genius team id. Null on a frame parsed from a bare body. |
| `player` | character | Player name as the site prints it in this route (the box score short form 'I. Surname', other routes the full name). |
| `player_slug` | character | lkl.lt player slug (key space: lkl.lt persons; the \{slug\} of lkl.lt/zaidejai/\{slug\}, stable across seasons). Join key to lkl_game_players.slug. |
| `player_id` | integer | lkl.lt player id (key space: lkl.lt persons, stable across seasons). Resolved from the player slug through the game roster the runtime stamps from the game page; null on a bare body or a slug the roster lacks. |
| `type` | character | Event type (English code): 2pt, 3pt, freethrow, rebound, assist, steal, block, turnover, foul, foulon (foul drawn), substitution, timeout, jumpball, headcoachchallenge, period, game. |
| `subtype` | character | Event subtype (English code; '' when none). 2pt/3pt: shot kind (jumpshot, layup, drivinglayup, reverselayup, dunk, alleyoop, alleyoopdunk, tipinlayup, tipindunk, hookshot, fadeaway, floatingjumpshot, pullupjumpshot, stepbackjumpshot, turnaroundjumpshot, eurostep). freethrow: 'NofM' = attempt N of M (1of1, 1of2, 2of2, 1of3, 2of3, 3of3). rebound: offensive / defensive. foul: personal, offensive, technical, benchTechnical. turnover: badpass, ballhandling, offensive, outofbounds, travel, backcourt (backcourt violation), 3sec, 24sec. substitution: in / out. timeout: full (team), officials. jumpball: startperiod, won, lost, heldball. headcoachchallenge: the challenged call (foul, outofbounds). period / game: start, end. |
| `description` | character | Event text in Lithuanian, one fixed phrase per type and subtype ('3 taškų metimas pataikytas' = 3-point shot made). |
| `success` | logical | Shots and free throws: true = made. Every other type: always true. |
| `is_points_info` | logical | True on lines that changed the score (made shots and free throws). |
| `score_home` | integer | Home points after the play (on every line, not only scoring lines). |
| `score_away` | integer | Away points after the play (on every line, not only scoring lines). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_period_scores` / `lklPeriodScores`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `team_id` | integer | lkl.lt team id (key space: lkl.lt clubs, STABLE across seasons and renamings: 6 = Rytas). Joins lkl_game_info home_team_id / away_team_id; not the Genius team id. Null on a frame parsed from a bare body. |
| `team_side` | character | Side of the game the row belongs to: home or away (the game page's teams_info side; the box score, leaders and plays say home / away, and gameStatistics is keyed by team id so the runtime supplies the side). |
| `period` | integer | Period number: 1-4 regulation, 5 the first overtime, 6 the second. |
| `period_type` | character | regular for periods 1-4, overtime from period 5. |
| `points` | integer | Points the team scored IN this period (not cumulative); keyed by period in the site's quarter_scores. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_player_box` / `lklPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `team_side` | character | Side of the game the row belongs to: home or away (the game page's teams_info side; the box score, leaders and plays say home / away, and gameStatistics is keyed by team id so the runtime supplies the side). |
| `team_id` | integer | lkl.lt team id (key space: lkl.lt clubs, STABLE across seasons and renamings: 6 = Rytas). Joins lkl_game_info home_team_id / away_team_id; not the Genius team id. Null on a frame parsed from a bare body. |
| `player_slug` | character | lkl.lt player slug (key space: lkl.lt persons; the \{slug\} of lkl.lt/zaidejai/\{slug\}, stable across seasons). Join key to lkl_game_players.slug. |
| `player_id` | integer | lkl.lt player id (key space: lkl.lt persons, stable across seasons). Resolved from the player slug through the game roster the runtime stamps from the game page; null on a bare body or a slug the roster lacks. |
| `player` | character | Player name as the site prints it in this route (the box score short form 'I. Surname', other routes the full name). |
| `jersey` | character | Cell: Shirt number, a STRING ('77'); page column # (Marškinėlių numeris). |
| `is_starter` | logical | True for the five starters. |
| `is_captain` | logical | True for the team captain. |
| `is_active` | logical | False in every sample, finished games included; by name the player is on court right now (live games), unverified. |
| `seconds_played` | integer | Time on court in seconds (the page's 'mm:ss' minutes: 32:54 = 1974). |
| `points` | integer | Cell: Points (TŠK, Taškai). |
| `fg_made` | integer | Field goals made, 2PT + 3PT (the 'made' half of the 'made/attempted' cell). |
| `fg_attempted` | integer | Field goals attempted, 2PT + 3PT. |
| `fg_pct` | numeric | Field-goal percentage, 0-100 (the site's one-decimal string; 0 when there were no attempts). |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point percentage, 0-100 (one-decimal string on the site; 0 when there were no attempts). |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point percentage, 0-100 (one-decimal string on the site; 0 when there were no attempts). |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100 (one-decimal string on the site; 0 when there were no attempts). |
| `total_rebounds` | integer | Cell: Total rebounds (AK, Atkovoti kamuoliai). |
| `offensive_rebounds` | integer | Cell: Offensive rebounds (AKP, Atkovoti kamuoliai puolime). |
| `defensive_rebounds` | integer | Cell: Defensive rebounds (AKG, Atkovoti kamuoliai gynyboje). |
| `assists` | integer | Cell: Assists (RP, Rezultatyvūs perdavimai). |
| `steals` | integer | Cell: Steals (PK, Perimti kamuoliai). |
| `turnovers` | integer | Cell: Turnovers (KL, Klaidos). |
| `blocks` | integer | Cell: Blocks made (BL, Blokai). |
| `blocks_received` | integer | Cell: Shots of this player/team that were blocked (GB, Gauti blokai). |
| `fouls` | integer | Cell: Personal fouls committed (AP, Asmeninės pražangos). |
| `fouls_on` | integer | Cell: Fouls drawn (IP, Išprovokuotos pražangos). |
| `plus_minus` | integer | Cell: Plus/minus while on court (+/- rodiklis). |
| `efficiency` | integer | Cell: Efficiency rating (EF, Efektyvumas; see gameStatistics efficiency). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_results` / `lklResults`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | Results season id (key space: lkl.lt championships; LKL 2026-27 = 49436). From 2016-17 it is the Genius LiveStats competition id (leagueId 110). |
| `season_end_year` | integer | Season END year (2026 = 2025-26), read from the season label 'YYYY-YYYY m. sezonas'. |
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `date` | date | Game date from the site's Lithuanian day header; checked to fall in the season (Aug 1 - Jul 31). |
| `weekday` | character | Weekday of the header, translated to English ('šeštadienis' -\> 'Saturday'). |
| `time` | character | Tip-off 'HH:MM', Europe/Vilnius. |
| `arena` | character | Arena name ('Arena dar nežinoma' = arena not yet known, on some 2007-08 games). |
| `city` | character | City, from 'Arena , City'; null when the venue line has no city (2007-08 'Arena dar nežinoma'). |
| `home_slug` | character | Home team: Team slug (key space: lkl.lt clubs; the \{slug\} of https://lkl.lt/komandos/\{slug\}; one per club, stable across renamings: 'rytas' for Lietuvos Rytas / Rytas). The results and standings rows carry only this; the game page teams_info gives slug + id. |
| `home_code` | character | Home three-letter team code ('LIE'). |
| `home_name` | character | Home team name as printed (the logo alt text; the CURRENT club name even on old games: 2007-08 'Rytas'). |
| `home_score` | integer | Home team points in the game (the final score). |
| `away_slug` | character | Away team: Team slug (key space: lkl.lt clubs; the \{slug\} of https://lkl.lt/komandos/\{slug\}; one per club, stable across renamings: 'rytas' for Lietuvos Rytas / Rytas). The results and standings rows carry only this; the game page teams_info gives slug + id. |
| `away_code` | character | Away three-letter team code. |
| `away_name` | character | Away team name as printed. |
| `away_score` | integer | Away team points in the game (the final score). |
| `winner_highlighted` | character | Which side's score the page sets in bold: home or away (the winner). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_shots` / `lklShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `shot_id` | integer | Shot event id (key space: lkl.lt shot events, increasing over time); joins nothing else and is not the Genius action number. |
| `period` | integer | Period number: 1-4 regulation, 5 the first overtime, 6 the second. |
| `period_type` | character | regular for periods 1-4, overtime from period 5. |
| `team_side` | character | Side of the shooter's team (the line's is_home flag): home or away. |
| `team_id` | integer | lkl.lt team id (key space: lkl.lt clubs, STABLE across seasons and renamings: 6 = Rytas). Joins lkl_game_info home_team_id / away_team_id; not the Genius team id. Null on a frame parsed from a bare body. |
| `player_id` | integer | lkl.lt player id (key space: lkl.lt persons, stable across seasons). Resolved from the player slug through the game roster the runtime stamps from the game page; null on a bare body or a slug the roster lacks. |
| `player_slug` | character | lkl.lt player slug (key space: lkl.lt persons; the \{slug\} of lkl.lt/zaidejai/\{slug\}, stable across seasons). Join key to lkl_game_players.slug. |
| `type` | character | 2pt or 3pt (free throws are not in the chart). |
| `made` | logical | True when the shot was made, false when missed. |
| `x` | numeric | Court x position: percent (0-100) of the LENGTH of a horizontal full court from the left baseline (baskets near 5 and 95). Teams switch baskets at half-time; meters (x / 100 x 28) are an inference. |
| `y` | numeric | Court y position: percent (0-100) of the court WIDTH (baskets at 50). Meters (y / 100 x 15) are an inference; which sideline is y = 0 is unverified. |
| `side` | character | Basket half the shot is at: LEFT (x \< 50) or RIGHT, except backcourt heaves (area backcourt). |
| `area` | character | Court zone code (e.g. inthepaint, underbasket, outsideleft); left and right are from the shooter's view, so zones are point-symmetric between the two baskets. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_standings` / `lklStandings`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | STANDINGS season id (a separate small key space: 35 = 2026-27, 1 = 2016-17, 24 = 1993-94); NOT the results season id. |
| `season_end_year` | integer | Season END year (2026 = 2025-26), read from the season label 'YYYY-YYYY m. sezonas'. |
| `table` | character | Which table the row comes from: full (overall), home, away or final (the final ranking). |
| `position` | integer | Rank in the table (Poz.); in the final table the final place. |
| `team_slug` | character | Team slug (key space: lkl.lt clubs; the \{slug\} of https://lkl.lt/komandos/\{slug\}; one per club, stable across renamings: 'rytas' for Lietuvos Rytas / Rytas). The results and standings rows carry only this; the game page teams_info gives slug + id. |
| `team_name` | character | Team name as printed for that season ('Lietuvos Rytas' in 2007-08). |
| `played` | integer | Games played (Rng., rungtynės); null in the final table. |
| `won` | integer | Wins (Per., pergalės); null in the final table. |
| `lost` | integer | Losses (Pr., pralaimėjimai); null in the final table. |
| `win_pct` | numeric | Win percentage 0-100 (Laim.%); null in the home, away and final tables and when the site prints '-' (2007-08). |
| `streak` | integer | Current streak (Serija) as a signed integer: 27 = 27 wins in a row, -1 = one loss. Null outside the full table. |
| `points_for_avg` | numeric | Points scored per game (first number of Tšk. vid.); null in the final table. |
| `points_against_avg` | numeric | Points allowed per game (second number of Tšk. vid.); null in the final table. |
| `last5` | character | Last five results (Paskutinės 5) as W / L letters in the order the page renders them, left to right; fewer than five early in a season; null in the final table. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_summary` / `lklSummary`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `group` | character | Always null here: the flat comparison list has no groups (lkl_game_stats labels them). |
| `stat` | character | English code for the site's Lithuanian label (field_goals, two_pointers, three_pointers, free_throws, rebounds, assists, steals, blocks, turnovers, fouls, points, ...); null for a label this package does not know. |
| `label` | character | Row label in LITHUANIAN: 'Metimai iš žaidimo' = field goals, 'Dvitaškiai metimai' = 2PT, 'Tritaškiai metimai' = 3PT, 'Baudų metimai' = free throws, 'Atkovoti kamuoliai' = rebounds, 'Atkovoti kamuoliai gynyboje' = defensive rebounds, 'Atkovoti kamuoliai puolime' = offensive rebounds, 'Rezultatyvūs perdavimai' = assists, 'Perimti kamuoliai' = steals, 'Blokai' = blocks, 'Klaidos' = turnovers, 'Pražangos' = fouls, 'Taškai' = points, 'Taškai po klaidų' = points off turnovers, 'Taškai greitose atakose' = fast-break points, 'Taškai antru bandymu' = second-chance points, 'Atsarginių žaidėjų taškai' = bench points. |
| `home_value` | character | Shooting rows: 'made/attempted' string ('25/35'); counting rows: integer. |
| `home_percentage` | numeric | Shooting rows only (absent on counting rows): percentage with ONE decimal and a % sign ('71.4%'). |
| `home_graph_length` | numeric | Bar length in percent: shooting rows = the percentage as a string ('71.4'); counting rows = this side's share of the two values, 0-100, a number (43 vs 37 -\> 53.75). |
| `home_winning` | logical | True when this side's bar is highlighted as the better one (both false on a tie). |
| `away_value` | character | Shooting rows: 'made/attempted' string ('25/35'); counting rows: integer. |
| `away_percentage` | numeric | Shooting rows only (absent on counting rows): percentage with ONE decimal and a % sign ('71.4%'). |
| `away_graph_length` | numeric | Bar length in percent: shooting rows = the percentage as a string ('71.4'); counting rows = this side's share of the two values, 0-100, a number (43 vs 37 -\> 53.75). |
| `away_winning` | logical | True when this side's bar is highlighted as the better one (both false on a tie). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lkl_team_box` / `lklTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | lkl.lt game id (key space: LKL games; the \{gameId\} of every route). Not sequential by season before 2018-19; not the Genius matchId. A frame parsed from a bare body has a null game_id when the body does not echo it (the runtime stamps it under _request). |
| `team_id` | integer | lkl.lt team id (key space: lkl.lt clubs, STABLE across seasons and renamings: 6 = Rytas). Joins lkl_game_info home_team_id / away_team_id; not the Genius team id. Null on a frame parsed from a bare body. |
| `team_side` | character | Side of the game the row belongs to: home or away (the game page's teams_info side; the box score, leaders and plays say home / away, and gameStatistics is keyed by team id so the runtime supplies the side). |
| `points` | integer | Team points: the final score (the capture banks finished games only). |
| `seconds_played` | integer | Summed playing time of all the team's players in seconds (12000 = 5 x 40:00; 13500 with one overtime). |
| `field_goals_made_total` | integer | Field goals made, 2PT + 3PT. |
| `field_goals_attempted_total` | integer | Field goals attempted, 2PT + 3PT. |
| `field_goals_made_2pt` | integer | Two-point field goals made. |
| `field_goals_attempted_2pt` | integer | Two-point field goals attempted. |
| `field_goals_made_3pt` | integer | Three-point field goals made. |
| `field_goals_attempted_3pt` | integer | Three-point field goals attempted. |
| `free_throws_made` | integer | Free throws made by the team in the game (count). |
| `free_throws_attempted` | integer | Free throws attempted by the team in the game (count). |
| `offensive_rebounds` | integer | Team offensive rebounds in the game (count). |
| `defensive_rebounds` | integer | Team defensive rebounds in the game (count). |
| `total_rebounds` | integer | Team rebounds, offensive + defensive (count). |
| `assists` | integer | Team assists in the game (count). |
| `steals` | integer | Team steals in the game (count). |
| `blocks` | integer | Blocks made by the team in the game (count). |
| `blocks_received` | integer | Shots of this team that were blocked. |
| `turnovers` | integer | Team turnovers in the game (count). |
| `fouls` | integer | Fouls committed. |
| `fouls_on` | integer | Fouls drawn (fouls committed on this team). |
| `efficiency` | integer | Team efficiency rating (Efektyvumas), a PIR-style index (points + rebounds + assists + steals + blocks + fouls drawn - missed shots - turnovers - shots blocked - fouls). The exact formula is unverified: game 11590 home gives 121 where that formula gives 122. |
| `points_off_turnovers` | integer | Points off the opponent's turnovers; 0 on the 2007-08 sample (not tracked then). |
| `fast_break_points` | integer | Fast-break points; 0 on the 2007-08 sample. |
| `second_chance_points` | integer | Second-chance points (after an offensive rebound); 0 on the 2007-08 sample. |
| `points_in_paint` | integer | Points in the paint; 0 on the 2007-08 sample. |
| `bench_points` | integer | Points by players who did not start. |
| `biggest_lead` | integer | This team's biggest lead in points (0 when it never led). |
| `biggest_scoring_run` | integer | This team's longest unanswered scoring run, in points. |
| `lead_changes` | integer | Lead changes in the game (the same value on both rows). |
| `tie_results` | integer | Times the score was tied (the same value on both rows). |
| `time_leading` | integer | Seconds this team led during the game (the site sends it as a string; 1892 = 31:32). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 float (the site sends a two-decimal string). |
| `field_goals_2pt_percentage` | numeric | Two-point percentage, 0-100 float (the site sends a two-decimal string). |
| `field_goals_3pt_percentage` | numeric | Three-point percentage, 0-100 float (the site sends a two-decimal string). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 float (the site sends a two-decimal string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/lkl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
