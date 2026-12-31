---
title: kbl
sidebar_label: kbl
sidebar_position: 116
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


# `kbl` — native provider reference

- **namespace:** `sdv.kbl` *(standalone — not an ESPN league)*
- **families:** KBL (Korea)
- **wrappers:** 22 native

`kbl` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.kbl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.kbl.kblSchedule({ season: 2026, parsed: true });
```

## Native API — KBL (Korea)

Flat (non-ESPN) wrappers for [KBL (Korea)](https://www.kbl.or.kr). Host: `https://api.kbl.or.kr`. Each method is exposed under BOTH its snake_case name `kbl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.kbl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `kbl_current_standings` / `kblCurrentStandings` | `https://api.kbl.or.kr/league/rank/team` | — | — | `parse_kbl_current_standings` | — |
| `kbl_game` / `kblGame` | `https://api.kbl.or.kr/match/{gmkey}` | `gmkey`\* | — | `parse_kbl_game` | — |
| `kbl_game_leaders` / `kblGameLeaders` | `https://api.kbl.or.kr/match/{gmkey}/match-chart` | `gmkey`\* | — | `parse_kbl_game_leaders` | — |
| `kbl_pbp` / `kblPbp` | `https://api.kbl.or.kr/match/{gmkey}/text-cast` | `gmkey`\* | — | `parse_kbl_pbp` | — |
| `kbl_period_scores` / `kblPeriodScores` | `https://api.kbl.or.kr/match/{gmkey}` | `gmkey`\* | — | `parse_kbl_period_scores` | — |
| `kbl_player_box` / `kblPlayerBox` | `https://api.kbl.or.kr/match/{gmkey}/player-stat` | `gmkey`\* | — | `parse_kbl_player_box` | — |
| `kbl_player_totals` / `kblPlayerTotals` | `https://api.kbl.or.kr/leagues/{season}/stats/players` | `season`\* | `division`, `game_code` → `gameCode` | `parse_kbl_player_totals` | — |
| `kbl_players` / `kblPlayers` | `https://api.kbl.or.kr/players` | — | — | `parse_kbl_players` | — |
| `kbl_playoff_games` / `kblPlayoffGames` | `https://api.kbl.or.kr/league/playoff/{season}` | `season`\* | — | `parse_kbl_playoff_games` | — |
| `kbl_playoff_seeds` / `kblPlayoffSeeds` | `https://api.kbl.or.kr/league/playoff/{season}` | `season`\* | — | `parse_kbl_playoff_seeds` | — |
| `kbl_playoff_series` / `kblPlayoffSeries` | `https://api.kbl.or.kr/league/playoff/{season}` | `season`\* | — | `parse_kbl_playoff_series` | — |
| `kbl_round_mvps` / `kblRoundMvps` | `https://api.kbl.or.kr/league/round-mvp/{season}` | `season`\* | — | `parse_kbl_round_mvps` | — |
| `kbl_rounds` / `kblRounds` | `https://api.kbl.or.kr/league/rank/{season}/team-tracks` | `season`\* | `division`, `game_code` → `gameCode` | `parse_kbl_rounds` | — |
| `kbl_schedule` / `kblSchedule` | `https://api.kbl.or.kr/match/list` | — | `season`, `from_date` → `fromDate`, `to_date` → `toDate` | `parse_kbl_schedule` | — |
| `kbl_score_track` / `kblScoreTrack` | `https://api.kbl.or.kr/match/{gmkey}/match-chart` | `gmkey`\* | — | `parse_kbl_score_track` | — |
| `kbl_season_leaders` / `kblSeasonLeaders` | `https://api.kbl.or.kr/league/season-leader` | — | — | `parse_kbl_season_leaders` | — |
| `kbl_seasons` / `kblSeasons` | `https://api.kbl.or.kr/season/list` | — | — | `parse_kbl_seasons` | — |
| `kbl_shots` / `kblShots` | `https://api.kbl.or.kr/match/{gmkey}/match-chart` | `gmkey`\* | — | `parse_kbl_shots` | — |
| `kbl_standings` / `kblStandings` | `https://api.kbl.or.kr/league/rank/{season}` | `season`\* | `division`, `game_code` → `gameCode` | `parse_kbl_standings` | — |
| `kbl_team_box` / `kblTeamBox` | `https://api.kbl.or.kr/match/{gmkey}/team-record` | `gmkey`\* | — | `parse_kbl_team_box` | — |
| `kbl_team_tracks` / `kblTeamTracks` | `https://api.kbl.or.kr/league/rank/{season}/team-tracks` | `season`\* | `division`, `game_code` → `gameCode` | `parse_kbl_team_tracks` | — |
| `kbl_teams` / `kblTeams` | `https://api.kbl.or.kr/common/teamList` | — | — | `parse_kbl_teams` | — |

### Returns — `kbl_current_standings` / `kblCurrentStandings`

| col_name | type | description |
|---|---|---|
| `rank` | integer | Standing (1 = first). |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `team_name` | character | Team short name (Korean, e.g. '창원 LG' = Changwon LG), as it was at the time. English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `team_name_full` | character | Team full name (Korean, e.g. '창원 LG 세이커스' = Changwon LG Sakers). |
| `wins` | integer | Wins (a count on this route; on /league/rank/\{glkey\} win is a boolean about the latest game). |
| `losses` | integer | Losses (a count on this route). |
| `draws` | integer | Draws (always 0 in basketball). |
| `win_diff` | numeric | Games behind the leader. |
| `home_wins` | integer | Wins in the team's home games. |
| `home_losses` | integer | Losses in the team's home games. |
| `away_wins` | integer | Wins in the team's away games. |
| `away_losses` | integer | Losses in the team's away games. |
| `conti_win` | integer | Current winning streak (0 when the last game was a loss). |
| `conti_loss` | integer | Current losing streak (0 when the last game was a win). |
| `max_win` | integer | Longest winning streak of the season. |
| `max_loss` | integer | Longest losing streak of the season. |
| `last_five` | character | The last five results as a comma-separated string, most recent first: 1 win, 0 loss. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_game` / `kblGame`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key `S\{seasonCode\}G\{gameCode\}N\{gameNo\}` (e.g. S47G01N49): the id of every /match/\{gmkey\} route. |
| `glkey` | character | Competition key `S\{seasonCode\}G\{gameCode\}` (e.g. S47G01 = 2025-26 regular season): the id of the /leagues and /league/rank routes. |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: sequential over every season and D-League edition (2 = 1997-98, 47 = 2025-26); the crosswalk to the sdv END year is in the README. |
| `season_name` | character | Season label: 'YYYY-YYYY' for a KBL season (e.g. '2025-2026'), '1997' for the 1997 inaugural season, or the D-League edition name (e.g. '2010KBLWINTER', '2024 KBL D리그' = 2024 KBL D-League). |
| `season_grade` | integer | Division: 1 = the KBL itself, 2 = the KBL D-League (reserve league). |
| `game_code` | character | Competition type within the season (2-digit string; code table in the README and below): 01 regular season, 03 playoffs, 04 final, ... |
| `game_no` | integer | Game number within the competition (glkey); the N part of the gmkey. |
| `season_category_name` | character | Category name in Korean: '정규시즌' regular season, '플레이오프' playoffs, '챔피언결정전' championship final, 'D리그 1차' / 'D리그 2차' D-League stage 1 / 2, '올스타게임' All-Star Game, '컵대회' cup, 'KBL컵대회' KBL Cup, 'EASL', 'OPEN MATCH DAY'. |
| `game_date` | date | Game date (KST). |
| `week_day` | character | Day of the week in Korean: 월 Mon, 화 Tue, 수 Wed, 목 Thu, 금 Fri, 토 Sat, 일 Sun. |
| `game_start` | character | Tip-off time, HHMM (KST). |
| `game_end` | character | End time, HHMM (KST); '0000' or blanks when not recorded. |
| `game_time` | integer | Duration of the game in minutes. |
| `home_team_code` | character | Home team code. KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `away_team_code` | character | Away team code. KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `home_team_name` | character | Home team short name (Korean, e.g. '고양 소노' = Goyang Sono). English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `away_team_name` | character | Away team short name (Korean, e.g. '창원 LG' = Changwon LG). English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `home_team_name_full` | character | Home team full name (Korean). |
| `away_team_name_full` | character | Away team full name (Korean). |
| `home_score` | integer | Home team final points, summed from the period scores (the header carries no totals). |
| `away_score` | integer | Away team final points, summed from the period scores (the header carries no totals). |
| `overtimes` | integer | Number of overtime periods played (0 for a game decided in regulation). |
| `is_started` | integer | 1 when the game has started. Unreliable for old games (0 on finished 1997-2006 games in /match/list). |
| `is_ended` | integer | 1 when the game is over. Unreliable: 0 on every finished game through 2005-06 and on some later ones (e.g. S45G01N95's header); the capture treats a past-dated game with scores as final. |
| `playing_quarter` | character | Period in progress: 'X' when none (before or after the game), else e.g. 'Q4' or 'EQ1'. Can stay stale after the game (the overtime sample says 'EQ1'). |
| `stadium_name` | character | Venue short name (Korean). |
| `stadium_name_full` | character | Venue full name (Korean). |
| `stadium_name_en` | character | Venue name in English; an empty string, or the Korean name, for some old venues. |
| `crowds` | integer | Attendance of the game (spectators). |
| `tv` | character | Broadcaster name(s), e.g. 'tvN SPORTS', 'SPOTV2 / SPOTV ON'. |
| `tv_code` | character | Broadcaster code(s), comma-separated (e.g. 'T24,T25'); the site uses it instead of `tv` from seasonCode 45. |
| `detail_url` | character | Path of the game page on www.kbl.or.kr. |
| `highlight_url` | character | URL of the game's page on Naver Sports. |
| `referee_main` | character | Crew chief's name (officials appear by name only). |
| `referees_sub` | character | JSON list of the umpires' names (officials appear by name only). |
| `home_manager` | character | Home head coach's name (officials and coaches appear by name only). |
| `away_manager` | character | Away head coach's name (officials and coaches appear by name only). |
| `home_coaches` | character | JSON list of the home assistant coaches' names (staff appear by name only). |
| `away_coaches` | character | JSON list of the away assistant coaches' names (staff appear by name only). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_game_leaders` / `kblGameLeaders`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key S\{seasonCode\}G\{gameCode\}N\{gameNo\} (e.g. S47G01N49): the id of every game route and game frame. |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `game_no` | integer | Game number inside the competition (glkey): the N part of the gmkey. |
| `part` | character | Category code: score points, rb rebounds, ast assists, stl steals, bs blocks. |
| `side` | character | Side of the leader: home or away. |
| `pcode` | character | KBL player code (six-digit string) of the team's leader in the category. |
| `player_name` | character | Leader's name in Korean (foreign players in Hangul transliteration). |
| `player_name_en` | character | Leader's name in English / romanized. |
| `team_name` | character | The leader's team short name (Korean). |
| `value` | numeric | The leader's total in the category in this game. |
| `play_min` | integer | Minutes the leader played this game; add play_sec seconds. |
| `play_sec` | integer | Seconds part of the leader's playing time (0-59). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_pbp` / `kblPbp`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key S\{seasonCode\}G\{gameCode\}N\{gameNo\} (e.g. S47G01N49): the id of every game route and game frame. |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `game_no` | integer | Game number inside the competition (glkey): the N part of the gmkey. |
| `action_number` | integer | 1-based position of the event in the feed, which is in game order (the wire's n is 0 on every row of some games). |
| `event_number` | integer | Sequence number of the event in the game (1-based); 0 on every row of some games (e.g. S45G01N95), so order by array position. |
| `period` | integer | Period number: 1-4 for the quarters, 5, 6, ... for the overtimes (the wire says X1 in the play-by-play, EQ1 in the match chart). |
| `period_label` | character | Period label: Q1-Q4, then OT1, OT2, ... (normalized from the wire's X1 / EQ1 / eq1). |
| `minutes_left` | integer | Minutes remaining in the period (10-minute quarters, 5-minute overtimes). |
| `seconds_left` | integer | Seconds part of the time remaining (0-59). |
| `clock_seconds_left` | integer | Seconds left in the period (minutes_left * 60 + seconds_left); quarters are 10 minutes, overtimes 5. Null when the site gives more than the whole period; minutes_left and seconds_left keep what it gave. |
| `team_code` | character | Team code of the acting team (the KBL team code, as `tcodeH`/`tcodeA`); '' (or ' ' in 1997-98) on game events such as period start/end. |
| `player_name` | character | Player name in Korean; absent on team and game events. |
| `player_name_en` | character | Player name in English / romanized; absent on team and game events. |
| `action_code` | character | Action code (string, e.g. '201'); table in the returns md. |
| `action` | character | English meaning of action_code (kbl_codes.ACTIONS), translated from the site's Korean label; null for an unknown code. |
| `action_ko` | character | The site's own Korean label of action_code (e.g. 2점슛성공 = two-point field goal made). |
| `points` | integer | Points the event scored: 2 for a made two-point shot or dunk (201, 207), 3 for a made three (205), 1 for a made free throw (203); null otherwise. |
| `substitution_code` | character | Substitution sub-type code on substitution-out (102) rows (e.g. '101_0'); table in the returns md. |
| `substitution` | character | English meaning of substitution_code on substitution-out rows (e.g. 106_1 = fouled out, five fouls); null otherwise. |
| `foul_code` | character | Foul type code (the site reads an f field; no sampled row carries it): PNF personal, TCF technical, FRF unsportsmanlike, FTF fighting, PCF punching, EBF elbow. |
| `foul` | character | English meaning of foul_code (e.g. TCF = technical foul). No sampled row carries a foul code, so this is unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_period_scores` / `kblPeriodScores`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key S\{seasonCode\}G\{gameCode\}N\{gameNo\} (e.g. S47G01N49): the id of every game route and game frame. |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `game_no` | integer | Game number inside the competition (glkey): the N part of the gmkey. |
| `side` | character | Which side of the game the row belongs to: home or away. |
| `team_code` | character | Team code: the KBL club in that season (two-digit string with a leading zero, e.g. '50' = Changwon LG). Joins kbl_teams team_code; not stable across ownership changes (the Anyang club is '40' in 1997-98, '70' today). |
| `period` | integer | Period number: 1-4 for the quarters, 5, 6, ... for the overtimes (the wire says X1 in the play-by-play, EQ1 in the match chart). |
| `period_label` | character | Period label: Q1-Q4, then OT1, OT2, ... (normalized from the wire's X1 / EQ1 / eq1). |
| `score` | integer | Points the side scored in the period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_player_box` / `kblPlayerBox`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key S\{seasonCode\}G\{gameCode\}N\{gameNo\} (e.g. S47G01N49): the id of every game route and game frame. |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `game_no` | integer | Game number inside the competition (glkey): the N part of the gmkey. |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `home_away` | character | Side (string): '1' home, '2' away; '3' on both teams' rows in the 1997-98 sample, so join on `player.tcode` instead. |
| `started` | integer | 1 when the player started the game, else 0. |
| `pcode` | character | KBL player code (6-digit string). Joins to `pcode` on every route and to `playerNo` in /league/round-mvp. |
| `player_name` | character | Player name in Korean (foreign players in Hangul transliteration). |
| `player_name_en` | character | Player name in English / romanized (sometimes Hangul for former players, e.g. 'CJ 레슬리'). |
| `team_name` | character | Team short name (Korean, e.g. '창원 LG' = Changwon LG), as it was at the time. English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `back_num` | character | Jersey number (string). |
| `pos` | character | Position code (string): C center, FD forward, GD guard, FC forward-center, GF guard-forward; table in the returns md. |
| `player_flag` | character | Player type (string): '0' domestic, '1' foreign import, '2' Asian-quota player. |
| `score` | integer | Points. This game. |
| `fg` | integer | Two-point field goals made, dunks included: 201 + 207 rows (score = 2*fg + 3*threep + ft holds on every sampled box). This game. |
| `fg_a` | integer | Two-point field-goal attempts, made + missed, dunks included: 201 + 202 + 207 + 208 rows (checked per team on S47G01N49). This game. |
| `fgt` | integer | Field goals made, two- and three-point (fg + threep). This game. |
| `fgt_a` | integer | Field-goal attempts, two- and three-point (fgA + threepA). This game. |
| `threep` | integer | Three-point field goals made (action 205). This game. |
| `threep_a` | integer | Three-point attempts, made + missed (205 + 206). This game. |
| `ft` | integer | Free throws made (action 203). This game. |
| `ft_a` | integer | Free-throw attempts, made + missed (203 + 204). This game. |
| `dk` | integer | Dunks made (action 207); included in `fg`. This game. |
| `dk_a` | integer | Dunk attempts (made + missed, actions 207 + 208). This game. |
| `rb` | integer | Total rebounds (offr + defr; team rebounds are `teamR`). This game. |
| `offr` | integer | Offensive rebounds (action 209). This game. |
| `defr` | integer | Defensive rebounds (action 210). This game. |
| `ast` | integer | Assists (action 211). This game. |
| `stl` | integer | Steals (action 212). This game. |
| `bs` | integer | Blocked shots (action 213). This game. |
| `to` | integer | Turnovers (action 214). This game. |
| `foul` | integer | Personal fouls (wft + woft). This game. |
| `wft` | integer | Fouls that awarded free throws (action 215). This game. |
| `woft` | integer | Fouls that awarded no free throws (action 216). This game. |
| `pp` | integer | Field goals made in the paint. This game. |
| `pp_a` | integer | Field-goal attempts in the paint. This game. |
| `pscore` | integer | Points in the paint (2 * pp). This game. |
| `sast` | integer | Screen assists (action 226; tracked in recent seasons only, 0 before). This game. |
| `dfl` | integer | Deflections (action 227; tracked in recent seasons only, 0 before). This game. |
| `gd` | integer | Good-defense plays (action 221). This game. |
| `idf` | integer | Illegal-defense violations (action 219; an early-KBL rule, so non-zero only in old seasons). This game. |
| `fb` | integer | Fast breaks credited to the player (action 217 rows that name a player, as in 1997-98); 0 in recent seasons, where fast breaks are team rows (`tfb`). This game. |
| `ef` | integer | Meaning unverified (0 in every game sample; non-zero in some season totals). This game. |
| `tf` | integer | Probably technical fouls (unverified; 0 in most rows). This game. |
| `inout` | integer | Times the player entered the game, the start included (checked on the 2025-26 sample game); a team row sums its players. This game. |
| `inout1` | integer | Times the player was substituted out before the end (checked on the 2025-26 sample game); a team row sums its players. This game. |
| `play_min` | integer | Minutes of playing time; add `playSec` seconds. This game. |
| `play_sec` | integer | Seconds part of the playing time (0-59), added to `playMin`. This game. |
| `fo` | integer | Fouls drawn (the player rows of a team sum to the opponent's `foul`, checked on the 2025-26 sample game). This game. |
| `margin_cn` | integer | Plus-minus: the point margin while the player was on court. This game. |
| `offrtg` | numeric | Offensive rating: points scored per 100 possessions (estimated). This game. |
| `defrtg` | numeric | Defensive rating: points allowed per 100 possessions (estimated). This game. |
| `netrtg` | numeric | Net rating: offrtg - defrtg. This game. |
| `efg_rt` | numeric | Effective field-goal percentage, 0-100. This game. |
| `ts_rt` | numeric | True-shooting percentage, 0-100. This game. |
| `ast_rt` | numeric | Assist rate: share of teammates' field goals assisted while on court, 0-100. This game. |
| `ast_to` | numeric | Assist-to-turnover ratio. This game. |
| `ast_ratio` | numeric | Assist ratio: assists per 100 possessions used. This game. |
| `oreb_rt` | numeric | Offensive-rebound percentage, 0-100. This game. |
| `dreb_rt` | numeric | Defensive-rebound percentage, 0-100. This game. |
| `reb_rt` | numeric | Total-rebound percentage, 0-100. This game. |
| `pace` | numeric | Possessions per 40 minutes (estimated; a player row covers their minutes on court). This game. |
| `tov_rt` | numeric | Turnover rate: turnovers per 100 possessions, 0-100. This game. |
| `poss` | numeric | Possessions (estimated). This game. |
| `per` | numeric | Player efficiency rating (KBL's formula; scale unverified). This game. |
| `pie` | numeric | Player impact estimate: share of the game's positive events, as a percentage. This game. |
| `usg_rt` | numeric | Usage rate: share of team possessions used while on court, 0-100. This game. |
| `to_ratio` | numeric | Turnover ratio: turnovers per 100 possessions used. This game. |
| `minutes_played` | numeric | Playing time in minutes (play_min + play_sec / 60), derived. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_player_totals` / `kblPlayerTotals`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `glkey` | character | Competition key S\{seasonCode\}G\{gameCode\} (e.g. S47G01 = 2025-26 regular season): the id of the season routes. |
| `pcode` | character | KBL player code (six-digit string). |
| `player_name` | character | Player name in Korean (foreign players in Hangul transliteration). |
| `player_name_en` | character | Player name in English / romanized (sometimes Hangul for former players, e.g. 'CJ 레슬리'). |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `team_name` | character | Team short name (Korean, e.g. '창원 LG' = Changwon LG), as it was at the time. English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `back_num` | character | Jersey number (string). |
| `pos` | character | Position code (string): C center, FD forward, GD guard, FC forward-center, GF guard-forward; table in the returns md. |
| `player_flag` | character | Player type (string): '0' domestic, '1' foreign import, '2' Asian-quota player. |
| `game_count` | integer | Games played (this season or competition). |
| `start_count` | integer | Meaning unverified: up to 4 x gameCount in every sampled row, so probably quarters started. |
| `score` | integer | Points. Season total for the competition (glkey). |
| `fg` | integer | Two-point field goals made, dunks included: 201 + 207 rows (score = 2*fg + 3*threep + ft holds on every sampled box). Season total for the competition (glkey). |
| `fg_a` | integer | Two-point field-goal attempts, made + missed, dunks included: 201 + 202 + 207 + 208 rows (checked per team on S47G01N49). Season total for the competition (glkey). |
| `fgt` | integer | Field goals made, two- and three-point (fg + threep). Season total for the competition (glkey). |
| `fgt_a` | integer | Field-goal attempts, two- and three-point (fgA + threepA). Season total for the competition (glkey). |
| `threep` | integer | Three-point field goals made (action 205). Season total for the competition (glkey). |
| `threep_a` | integer | Three-point attempts, made + missed (205 + 206). Season total for the competition (glkey). |
| `ft` | integer | Free throws made (action 203). Season total for the competition (glkey). |
| `ft_a` | integer | Free-throw attempts, made + missed (203 + 204). Season total for the competition (glkey). |
| `dk` | integer | Dunks made (action 207); included in `fg`. Season total for the competition (glkey). |
| `dk_a` | integer | Dunk attempts (made + missed, actions 207 + 208). Season total for the competition (glkey). |
| `rb` | integer | Total rebounds (offr + defr; team rebounds are `teamR`). Season total for the competition (glkey). |
| `offr` | integer | Offensive rebounds (action 209). Season total for the competition (glkey). |
| `defr` | integer | Defensive rebounds (action 210). Season total for the competition (glkey). |
| `ast` | integer | Assists (action 211). Season total for the competition (glkey). |
| `stl` | integer | Steals (action 212). Season total for the competition (glkey). |
| `bs` | integer | Blocked shots (action 213). Season total for the competition (glkey). |
| `to` | integer | Turnovers (action 214). Season total for the competition (glkey). |
| `foul` | integer | Personal fouls (wft + woft). Season total for the competition (glkey). |
| `wft` | integer | Fouls that awarded free throws (action 215). Season total for the competition (glkey). |
| `woft` | integer | Fouls that awarded no free throws (action 216). Season total for the competition (glkey). |
| `pp` | integer | Field goals made in the paint. Season total for the competition (glkey). |
| `pp_a` | integer | Field-goal attempts in the paint. Season total for the competition (glkey). |
| `pscore` | integer | Points in the paint (2 * pp). Season total for the competition (glkey). |
| `sast` | integer | Screen assists (action 226; tracked in recent seasons only, 0 before). Season total for the competition (glkey). |
| `dfl` | integer | Deflections (action 227; tracked in recent seasons only, 0 before). Season total for the competition (glkey). |
| `gd` | integer | Good-defense plays (action 221). Season total for the competition (glkey). |
| `idf` | integer | Illegal-defense violations (action 219; an early-KBL rule, so non-zero only in old seasons). Season total for the competition (glkey). |
| `fb` | integer | Fast breaks credited to the player (action 217 rows that name a player, as in 1997-98); 0 in recent seasons, where fast breaks are team rows (`tfb`). Season total for the competition (glkey). |
| `ef` | integer | Meaning unverified (0 in every game sample; non-zero in some season totals). Season total for the competition (glkey). |
| `tf` | integer | Probably technical fouls (unverified; 0 in most rows). Season total for the competition (glkey). |
| `inout` | integer | Times the player entered the game, the start included (checked on the 2025-26 sample game); a team row sums its players. Season total for the competition (glkey). |
| `inout1` | integer | Times the player was substituted out before the end (checked on the 2025-26 sample game); a team row sums its players. Season total for the competition (glkey). |
| `play_min` | integer | Minutes of playing time; add `playSec` seconds. Season total for the competition (glkey). |
| `play_sec` | integer | Seconds part of the playing time (0-59), added to `playMin`. Season total for the competition (glkey). |
| `foulout` | integer | Meaning unverified: values exceed games played (70 for a 40-game player with 74 fouls); possibly fouls drawn, as this route has no `fo`. |
| `minutes_played` | numeric | Playing time in minutes (play_min + play_sec / 60), derived. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_players` / `kblPlayers`

| col_name | type | description |
|---|---|---|
| `pcode` | character | KBL player code (6-digit string). Joins to `pcode` on every route and to `playerNo` in /league/round-mvp. |
| `player_name` | character | Player name in Korean (foreign players in Hangul transliteration). |
| `player_name_en` | character | Player name in English / romanized (sometimes Hangul for former players, e.g. 'CJ 레슬리'). |
| `team_code` | character | Team code of the player's current or last team. KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `team_name` | character | Short name (Korean) of the player's current or last team. |
| `team_name_en` | character | Current team short name in English (e.g. 'JUNG KWAN JANG'). |
| `back_num` | character | Jersey number (string). |
| `pos` | character | Position code (string): C center, FD forward, GD guard, FC forward-center, GF guard-forward; table in the returns md. |
| `player_flag` | character | Player type (string): '0' domestic, '1' foreign import, '2' Asian-quota player. |
| `last_career` | character | Meaning unverified: a season-code-like number, 'A' or ''. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_playoff_games` / `kblPlayoffGames`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code of the game (from the bracket's gmkey object). |
| `gmkey` | character | Game key S\{seasonCode\}G\{gameCode\}N\{gameNo\} (e.g. S47G01N49): the id of every game route and game frame. |
| `game_code` | character | Competition type of the game: 03 playoffs, 04 championship final. |
| `game_no` | integer | Game number inside the competition, from the bracket's gmkey object. |
| `round` | character | Playoff round: quarterfinal (6강, seeds 3-6), semifinal (4강) or final; on the round-MVP and rounds frames the round number of the season. |
| `series_no` | integer | Series number inside the round (1 or 2 for the quarterfinals and semifinals, 1 for the final). |
| `game_date` | date | Game date, KST. |
| `home_team_code` | character | Home team code. Team code: the KBL club in that season (two-digit string with a leading zero, e.g. '50' = Changwon LG). Joins kbl_teams team_code; not stable across ownership changes (the Anyang club is '40' in 1997-98, '70' today). |
| `away_team_code` | character | Away team code. Team code: the KBL club in that season (two-digit string with a leading zero, e.g. '50' = Changwon LG). Joins kbl_teams team_code; not stable across ownership changes (the Anyang club is '40' in 1997-98, '70' today). |
| `home_team_name` | character | Home team short name (Korean). |
| `away_team_name` | character | Away team short name (Korean). |
| `home_score` | integer | Home team points. |
| `away_score` | integer | Away team points. |
| `home_win` | logical | 1 when the home team won, else 0. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_playoff_seeds` / `kblPlayoffSeeds`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: sequential over every season and D-League edition (2 = 1997-98, 47 = 2025-26); the crosswalk to the sdv END year is in the README. |
| `game_code` | character | Competition type of the standings: '01' regular season. |
| `seed` | integer | Final regular-season standing, i.e. the playoff seed (1-6). |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `team_name` | character | Team short name (Korean, e.g. '원주 DB' = Wonju DB). English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `team_name_full` | character | Team full name (Korean). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_playoff_series` / `kblPlayoffSeries`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `bracket_format` | character | Playoff bracket format: old (seasons through 2023-24, per-team series results) or new (2024-25 on, bracket numbers and games). |
| `round` | character | Playoff round: quarterfinal (6강, seeds 3-6), semifinal (4강) or final; on the round-MVP and rounds frames the round number of the season. |
| `series_no` | integer | Series number inside the round (the wire's gameHoi, '1' or '2'; 1 for the final). |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `opponent_code` | character | Team code of the series opponent; null when the opponent cannot be told from the body. |
| `seed` | integer | Regular-season finish that seeded the team (1-6), from the bracket's seed table; null for a team outside it. |
| `wins` | integer | Wins of the team in the series. |
| `losses` | integer | Losses of the team in the series. |
| `game_date` | date | Date of a game of the series, KST (which one is unverified); old bracket format only. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_round_mvps` / `kblRoundMvps`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: sequential over every season and D-League edition (2 = 1997-98, 47 = 2025-26); the crosswalk to the sdv END year is in the README. |
| `round` | integer | Round number of the season (the KBL plays six rounds). |
| `pcode` | character | KBL player code (six-digit string) of the round MVP (the wire's playerNo). |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `player_name` | character | Round MVP's name in Korean (kname). |
| `player_name_en` | character | Player name in English / romanized (sometimes Hangul for former players, e.g. 'CJ 레슬리'). |
| `game_count` | integer | Games played in the round. |
| `total_seconds` | integer | Playing time over the round in seconds (totalHour * 3600 + totalMinute * 60 + totalSecond; only the seconds part is non-zero in the samples). |
| `total_score` | integer | Points over the round. |
| `total_rebound` | integer | Rebounds over the round. |
| `total_assist` | integer | Assists over the round. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_rounds` / `kblRounds`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `glkey` | character | Competition key S\{seasonCode\}G\{gameCode\} (e.g. S47G01 = 2025-26 regular season): the id of the season routes. |
| `round` | integer | Round number of the season (the KBL plays six rounds). |
| `from_date` | date | First date of the round, YYYYMMDD. |
| `to_date` | date | Last date of the round, YYYYMMDD. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_schedule` / `kblSchedule`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key `S\{seasonCode\}G\{gameCode\}N\{gameNo\}` (e.g. S47G01N49): the id of every /match/\{gmkey\} route. |
| `glkey` | character | Competition key `S\{seasonCode\}G\{gameCode\}` (e.g. S47G01 = 2025-26 regular season): the id of the /leagues and /league/rank routes. |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: sequential over every season and D-League edition (2 = 1997-98, 47 = 2025-26); the crosswalk to the sdv END year is in the README. |
| `season_name` | character | Season label as sent: 'YYYY-YYYY' for a KBL season, '1997' for the inaugural one, a D-League edition label, or an empty string on EASL rows. |
| `season_grade` | integer | Division: 1 = the KBL itself, 2 = the KBL D-League (reserve league). |
| `game_code` | character | Competition type within the season (2-digit string; code table in the README and below): 01 regular season, 03 playoffs, 04 final, ... |
| `game_no` | integer | Game number within the competition (glkey); the N part of the gmkey. |
| `season_category` | character | Category code of the competition: R regular season, PO playoffs, CP final, D1/D2 D-League stages, AS All-Star, EG/CU cups, EA EASL, OM Open Match Day (table below). |
| `season_category_name` | character | Category name in Korean: '정규시즌' regular season, '플레이오프' playoffs, '챔피언결정전' championship final, 'D리그 1차' / 'D리그 2차' D-League stage 1 / 2, '올스타게임' All-Star Game, '컵대회' cup, 'KBL컵대회' KBL Cup, 'EASL', 'OPEN MATCH DAY'. |
| `game_date` | date | Game date (KST). |
| `week_day` | character | Day of the week in Korean: 월 Mon, 화 Tue, 수 Wed, 목 Thu, 금 Fri, 토 Sat, 일 Sun. |
| `game_start` | character | Tip-off time, HHMM (KST). |
| `game_end` | character | End time, HHMM (KST); '0000' or blanks when not recorded. |
| `game_time` | integer | Duration of the game in minutes (a numeric string on the wire; null on some rows). |
| `home_team_code` | character | Home team code. KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `away_team_code` | character | Away team code. KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `home_team_name` | character | Home team short name (Korean, e.g. '고양 소노' = Goyang Sono). English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `away_team_name` | character | Away team short name (Korean, e.g. '창원 LG' = Changwon LG). English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `home_team_name_full` | character | Home team full name (Korean). |
| `away_team_name_full` | character | Away team full name (Korean). |
| `home_score` | integer | Home team points (scoreH). |
| `away_score` | integer | Away team points (scoreA). |
| `is_started` | integer | 1 when the game has started. Unreliable for old games (0 on finished 1997-2006 games in /match/list). |
| `is_ended` | integer | 1 when the game is over. Unreliable: 0 on every finished game through 2005-06 and on some later ones (e.g. S45G01N95's header); the capture treats a past-dated game with scores as final. |
| `playing_quarter` | character | Period in progress: 'X' when none (before or after the game), else e.g. 'Q4' or 'EQ1'. Can stay stale after the game (the overtime sample says 'EQ1'). |
| `stadium_name` | character | Venue short name (Korean). |
| `stadium_name_full` | character | Venue full name (Korean). |
| `stadium_name_en` | character | Venue name in English; an empty string, or the Korean name, for some old venues. |
| `tv` | character | Broadcaster name(s), e.g. 'tvN SPORTS', 'SPOTV2 / SPOTV ON'. |
| `tv_code` | character | Broadcaster code(s), comma-separated (e.g. 'T24,T25'); the site uses it instead of `tv` from seasonCode 45. |
| `article_id` | integer | Id of the game's news article on kbl.or.kr; null when none. |
| `challenge_id` | integer | Id of the game in KBL Challenge (the site's prediction game); null when none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_score_track` / `kblScoreTrack`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key S\{seasonCode\}G\{gameCode\}N\{gameNo\} (e.g. S47G01N49): the id of every game route and game frame. |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `game_no` | integer | Game number inside the competition (glkey): the N part of the gmkey. |
| `period` | integer | Period number: 1-4 for the quarters, 5, 6, ... for the overtimes (the wire says X1 in the play-by-play, EQ1 in the match chart). |
| `period_label` | character | Period label: Q1-Q4, then OT1, OT2, ... (normalized from the wire's X1 / EQ1 / eq1). |
| `checkpoint` | integer | 1-based checkpoint inside the period: eight per period, evenly spaced is assumed (every 75 s of a quarter; unverified), the last at the period's end. |
| `home_margin` | integer | Home margin (home minus away points) at the checkpoint. |
| `home_score` | integer | Home team points: cumulative at the checkpoint on the score track, the final total (all periods summed) on a game row, the full-time score in the schedule. |
| `away_score` | integer | Away team points: cumulative at the checkpoint on the score track, the final total (all periods summed) on a game row, the full-time score in the schedule. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_season_leaders` / `kblSeasonLeaders`

| col_name | type | description |
|---|---|---|
| `part` | character | Leader category code: score, rb, ast, bs, stl, fgt, threep, ftR, fgtR, threepR or dk. |
| `part_label` | character | English meaning of part (kbl_codes.LEADER_PARTS), e.g. score = points per game. |
| `rank` | integer | Rank in the category. |
| `value` | numeric | The player's value in the category: a per-game average, or a percentage for the *R categories. |
| `game_count` | integer | Games played this season. |
| `pcode` | character | KBL player code (6-digit string). Joins to `pcode` on every route and to `playerNo` in /league/round-mvp. |
| `player_name` | character | Player name in Korean (foreign players in Hangul transliteration). |
| `player_name_en` | character | Player name in English / romanized (sometimes Hangul for former players, e.g. 'CJ 레슬리'). |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `team_name` | character | Team short name (Korean, e.g. '창원 LG' = Changwon LG), as it was at the time. English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `back_num` | character | Jersey number (string). |
| `pos` | character | Position code (string): C center, FD forward, GD guard, FC forward-center, GF guard-forward; table in the returns md. |
| `player_flag` | character | Player type (string): '0' domestic, '1' foreign import, '2' Asian-quota player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_seasons` / `kblSeasons`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: sequential over every season and D-League edition (2 = 1997-98, 47 = 2025-26); the crosswalk to the sdv END year is in the README. |
| `glkey` | character | Competition key `S\{seasonCode\}G\{gameCode\}` (e.g. S47G01 = 2025-26 regular season): the id of the /leagues and /league/rank routes. |
| `season_name` | character | Season label: 'YYYY-YYYY' for a KBL season (e.g. '2025-2026'), '1997' for the inaugural season. |
| `season_name_full` | character | Division label: '1군시즌' = first-team (top-division) season. |
| `season_grade` | integer | Division: 1 = the KBL itself, 2 = the KBL D-League (reserve league). |
| `season_category` | character | Category code of the competition: R regular season, PO playoffs, CP final, D1/D2 D-League stages, AS All-Star, EG/CU cups, EA EASL, OM Open Match Day (table below). |
| `game_code` | character | Competition type within the season: 01 regular season (the only value the list returns). |
| `start_date` | date | First date of the season, YYYYMMDD. |
| `end_date` | date | Last date of the season, YYYYMMDD. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_shots` / `kblShots`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key S\{seasonCode\}G\{gameCode\}N\{gameNo\} (e.g. S47G01N49): the id of every game route and game frame. |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `game_no` | integer | Game number inside the competition (glkey): the N part of the gmkey. |
| `pcode` | character | KBL player code (six-digit string) of the shooter. |
| `player_name` | character | Shooter's name in Korean. |
| `player_name_en` | character | Shooter's name in English / romanized. |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). The club that the box score has the player in; the chart can file him under a former one. Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `period` | integer | Period number: 1-4 for the quarters, 5, 6, ... for the overtimes (the wire says X1 in the play-by-play, EQ1 in the match chart). |
| `period_label` | character | Period label: Q1-Q4, then OT1, OT2, ... (normalized from the wire's X1 / EQ1 / eq1). |
| `x` | integer | Shot location x, pixels on the site's 726 x 412 full-court image (origin top-left, x along the court, right); see basket. |
| `y` | integer | Shot location y, pixels on the 726 x 412 full-court image (origin top-left, y down). |
| `made` | logical | True when the shot went in (wire o = 'O'), False when it missed ('X'). |
| `basket` | character | Target basket: '1' the right-hand one (x \> 363), '2' the left-hand one; teams switch baskets at half-time. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_standings` / `kblStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `game_code` | character | Competition type within the season (2-digit string; code table in the README and below): 01 regular season, 03 playoffs, 04 final, ... |
| `rank` | integer | Standing (1 = first). |
| `team_code` | character | Team code: the KBL club in that season (two-digit string with a leading zero, e.g. '50' = Changwon LG). Joins kbl_teams team_code; not stable across ownership changes (the Anyang club is '40' in 1997-98, '70' today). |
| `team_name` | character | Team short name (Korean, e.g. '원주 DB' = Wonju DB). English names: /common/teamList `teamNameEn` / `teamNameFullEn`, joined on the team code. |
| `team_name_full` | character | Team full name (Korean). |
| `game_count` | integer | Games played (this season or competition). |
| `wins` | integer | Season wins of the team (the wire's TWin). |
| `losses` | integer | Season losses of the team (the wire's TLoss). |
| `draws` | integer | Draws (TDraw, always 0). |
| `win_rate` | numeric | Win fraction, 0-1. |
| `win_diff` | numeric | Games behind the leader. |
| `home_wins` | integer | Wins in the team's home games. |
| `home_losses` | integer | Losses in the team's home games. |
| `away_wins` | integer | Wins in the team's away games. |
| `away_losses` | integer | Losses in the team's away games. |
| `conti_win` | integer | Current winning streak (0 when the last game was a loss). |
| `conti_loss` | integer | Current losing streak (0 when the last game was a win). |
| `conti_date` | date | Date (YYYYMMDD) the current streak started (inferred; unverified). |
| `max_win` | integer | Longest winning streak of the season. |
| `max_loss` | integer | Longest losing streak of the season. |
| `last_game_date` | date | Date of the latest game counted in the row, YYYYMMDD. |
| `last_five` | character | The last five results as a comma-separated string, most recent first: 1 win, 0 loss (the name is cut short in the API). |
| `last_game_won` | logical | True when the team's latest game was a win (the wire's win; a boolean, not a count). |
| `last_game_lost` | logical | True when the team's latest game was a loss (inferred from conti_loss). |
| `last_game_drawn` | logical | True when the team's latest game was a draw (always false). |
| `game_flag` | logical | Boolean flag in the standings row; meaning unverified (true in the sample). |
| `updated_at` | character | When the standings row was written (ISO 8601 UTC timestamp). |
| `score` | integer | Points. Team season total for the competition (glkey). |
| `fg` | integer | Two-point field goals made, dunks included: 201 + 207 rows (score = 2*fg + 3*threep + ft holds on every sampled box). Team season total for the competition (glkey). |
| `fg_a` | integer | Two-point field-goal attempts, made + missed, dunks included: 201 + 202 + 207 + 208 rows (checked per team on S47G01N49). Team season total for the competition (glkey). |
| `threep` | integer | Three-point field goals made (action 205). Team season total for the competition (glkey). |
| `threep_a` | integer | Three-point attempts, made + missed (205 + 206). Team season total for the competition (glkey). |
| `ft` | integer | Free throws made (action 203). Team season total for the competition (glkey). |
| `ft_a` | integer | Free-throw attempts, made + missed (203 + 204). Team season total for the competition (glkey). |
| `dk` | integer | Dunks made (action 207); included in `fg`. Team season total for the competition (glkey). |
| `dk_a` | integer | Dunk attempts (made + missed, actions 207 + 208). Team season total for the competition (glkey). |
| `ast` | integer | Assists. Team season total for the competition (glkey). |
| `bs` | integer | Blocked shots. Team season total for the competition (glkey). |
| `defr` | integer | Defensive rebounds. Team season total for the competition (glkey). |
| `offr` | integer | Offensive rebounds. Team season total for the competition (glkey). |
| `stl` | integer | Steals. Team season total for the competition (glkey). |
| `to` | integer | Turnovers. Team season total for the competition (glkey). |
| `team_r` | integer | Team rebounds (action 218), unverified against `teamR`. Team season total for the competition (glkey). |
| `pp` | integer | Paint field goals made: 0 in every sampled row (see PScore). |
| `pp_a` | integer | Paint field-goal attempts: 0 in every sampled row (see PScore). |
| `pscore` | integer | Points in the paint (pp/ppA are 0 on this route in every sampled row). Team season total for the competition (glkey). |
| `wft` | integer | Fouls that awarded free throws (action 215). Team season total for the competition (glkey). |
| `woft` | integer | Fouls that awarded no free throws (action 216). Team season total for the competition (glkey). |
| `foul_total` | integer | Personal fouls over the season (foulTot). |
| `tfb` | integer | Team fast breaks (action 217). Team season total for the competition (glkey). |
| `tto` | integer | Team turnovers (action 223). Team season total for the competition (glkey). |
| `tf` | integer | Probably technical fouls (unverified; 0 in most rows). Team season total for the competition (glkey). |
| `fb` | integer | Fast breaks credited to the player (action 217 rows that name a player, as in 1997-98); 0 in recent seasons, where fast breaks are team rows (`tfb`). Team season total for the competition (glkey). |
| `ef` | integer | Meaning unverified (0 in every game sample; non-zero in some season totals). Team season total for the competition (glkey). |
| `bf` | integer | Meaning unverified (probably bench fouls; 0 in every game sample). Team season total for the competition (glkey). |
| `gd` | integer | Good-defense plays (action 221). Team season total for the competition (glkey). |
| `idf` | integer | Illegal-defense violations (action 219; an early-KBL rule, so non-zero only in old seasons). Team season total for the competition (glkey). |
| `inout` | integer | Times the player entered the game, the start included (checked on the 2025-26 sample game); a team row sums its players. Team season total for the competition (glkey). |
| `inout1` | integer | Times the player was substituted out before the end (checked on the 2025-26 sample game); a team row sums its players. Team season total for the competition (glkey). |
| `foulout` | integer | Players fouled out (unverified). Team season total for the competition (glkey). |
| `play_min` | integer | Minutes of playing time; add `playSec` seconds. Team season total for the competition (glkey). |
| `play_sec` | integer | Seconds part of the playing time (0-59), added to `playMin`. Team season total for the competition (glkey). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_team_box` / `kblTeamBox`

| col_name | type | description |
|---|---|---|
| `gmkey` | character | Game key S\{seasonCode\}G\{gameCode\}N\{gameNo\} (e.g. S47G01N49): the id of every game route and game frame. |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `game_no` | integer | Game number inside the competition (glkey): the N part of the gmkey. |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `score` | integer | Points. This game, team total. |
| `fg` | integer | Two-point field goals made, dunks included: 201 + 207 rows (score = 2*fg + 3*threep + ft holds on every sampled box). This game, team total. |
| `fg_a` | integer | Two-point field-goal attempts, made + missed, dunks included: 201 + 202 + 207 + 208 rows (checked per team on S47G01N49). This game, team total. |
| `fgt` | integer | Field goals made, two- and three-point (fg + threep). This game, team total. |
| `fgt_a` | integer | Field-goal attempts, two- and three-point (fgA + threepA). This game, team total. |
| `threep` | integer | Three-point field goals made (action 205). This game, team total. |
| `threep_a` | integer | Three-point attempts, made + missed (205 + 206). This game, team total. |
| `ft` | integer | Free throws made (action 203). This game, team total. |
| `ft_a` | integer | Free-throw attempts, made + missed (203 + 204). This game, team total. |
| `dk` | integer | Dunks made (action 207); included in `fg`. This game, team total. |
| `dk_a` | integer | Dunk attempts (made + missed, actions 207 + 208). This game, team total. |
| `rb` | integer | Total rebounds (offr + defr; team rebounds are `teamR`). This game, team total. |
| `offr` | integer | Offensive rebounds (action 209). This game, team total. |
| `defr` | integer | Defensive rebounds (action 210). This game, team total. |
| `ast` | integer | Assists (action 211). This game, team total. |
| `stl` | integer | Steals (action 212). This game, team total. |
| `bs` | integer | Blocked shots (action 213). This game, team total. |
| `to` | integer | Turnovers (action 214). This game, team total. |
| `foul` | integer | Personal fouls (wft + woft). This game, team total. |
| `wft` | integer | Fouls that awarded free throws (action 215). This game, team total. |
| `woft` | integer | Fouls that awarded no free throws (action 216). This game, team total. |
| `pp` | integer | Field goals made in the paint. This game, team total. |
| `pp_a` | integer | Field-goal attempts in the paint. This game, team total. |
| `pscore` | integer | Points in the paint (2 * pp). This game, team total. |
| `sast` | integer | Screen assists (action 226; tracked in recent seasons only, 0 before). This game, team total. |
| `dfl` | integer | Deflections (action 227; tracked in recent seasons only, 0 before). This game, team total. |
| `gd` | integer | Good-defense plays (action 221). This game, team total. |
| `idf` | integer | Illegal-defense violations (action 219; an early-KBL rule, so non-zero only in old seasons). This game, team total. |
| `fb` | integer | Fast breaks credited to the player (action 217 rows that name a player, as in 1997-98); 0 in recent seasons, where fast breaks are team rows (`tfb`). This game, team total. |
| `ef` | integer | Meaning unverified (0 in every game sample; non-zero in some season totals). This game, team total. |
| `tf` | integer | Probably technical fouls (unverified; 0 in most rows). This game, team total. |
| `inout` | integer | Times the player entered the game, the start included (checked on the 2025-26 sample game); a team row sums its players. This game, team total. |
| `inout1` | integer | Times the player was substituted out before the end (checked on the 2025-26 sample game); a team row sums its players. This game, team total. |
| `play_min` | integer | Minutes of playing time summed over the players (200 = 5 x 40 in regulation); add playSec. This game, team total. |
| `play_sec` | integer | Seconds part of the playing time (0-59), added to `playMin`. This game, team total. |
| `bf` | integer | Meaning unverified (probably bench fouls; 0 in every game sample). This game, team total. |
| `foulout` | integer | Players fouled out (unverified). This game, team total. |
| `team_r` | integer | Team rebounds (action 218). This game, team total. |
| `tfb` | integer | Team fast breaks (action 217). This game, team total. |
| `tto` | integer | Team turnovers (action 223). This game, team total. |
| `fb_score_cn` | integer | Fast-break points. This game, team total. |
| `turnover_score_cn` | integer | Points off turnovers. This game, team total. |
| `sec_chance_score_cn` | integer | Second-chance points. This game, team total. |
| `bench_score_cn` | integer | Bench points. This game, team total. |
| `max_conti_score_cn` | integer | Longest scoring run: the most consecutive points without an opponent score. This game, team total. |
| `max_lead_score_cn` | integer | Largest lead, in points. This game, team total. |
| `score_high_time_cn` | integer | Seconds the team led (the two teams' values sum to less than the 2,400-second game when it was tied or level at times). This game, team total. |
| `offrtg` | numeric | Offensive rating: points scored per 100 possessions (estimated). This game, team total. |
| `defrtg` | numeric | Defensive rating: points allowed per 100 possessions (estimated). This game, team total. |
| `netrtg` | numeric | Net rating: offrtg - defrtg. This game, team total. |
| `efg_rt` | numeric | Effective field-goal percentage, 0-100. This game, team total. |
| `ts_rt` | numeric | True-shooting percentage, 0-100. This game, team total. |
| `ast_rt` | numeric | Assist rate: share of teammates' field goals assisted while on court, 0-100. This game, team total. |
| `ast_to` | numeric | Assist-to-turnover ratio. This game, team total. |
| `ast_ratio` | numeric | Assist ratio: assists per 100 possessions used. This game, team total. |
| `oreb_rt` | numeric | Offensive-rebound percentage, 0-100. This game, team total. |
| `dreb_rt` | numeric | Defensive-rebound percentage, 0-100. This game, team total. |
| `reb_rt` | numeric | Total-rebound percentage, 0-100. This game, team total. |
| `pace` | numeric | Possessions per 40 minutes (estimated; a player row covers their minutes on court). This game, team total. |
| `tov_rt` | numeric | Turnover rate: turnovers per 100 possessions, 0-100. This game, team total. |
| `poss` | numeric | Possessions (estimated). This game, team total. |
| `minutes_played` | numeric | Playing time in minutes (play_min + play_sec / 60), derived. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_team_tracks` / `kblTeamTracks`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025-26), derived from season_code through the crosswalk (kbl_codes.SEASONS). |
| `season_code` | integer | KBL season code: one sequential number over every season and D-League edition (47 = 2025-26, 48 = the 2025 D-League). |
| `game_code` | character | Competition inside the season, two digits: 01 regular season, 03 playoffs, 04 final, 07 EASL, 08 D-League stage 2, 10 All-Star, 11/13 cups, 14 Open Match Day. |
| `glkey` | character | Competition key S\{seasonCode\}G\{gameCode\} (e.g. S47G01 = 2025-26 regular season): the id of the season routes. |
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `team_name` | character | Team short name in English (e.g. 'KT'). |
| `game_number` | integer | 1-based game number in the team's season: the n-th entry of the team's rank track. |
| `rank` | integer | Standing (1 = first): after the game_number-th game on the rank track, the current rank on the standings routes. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kbl_teams` / `kblTeams`

| col_name | type | description |
|---|---|---|
| `team_code` | character | KBL team code (2-digit string, e.g. '50' = Changwon LG). Joins to /common/teamList `teamCode`, game `tcodeH`/`tcodeA`, `t` in text-cast. Not stable across ownership changes: the Anyang club is '40' (SBS) in 1997-98 and '70' today. D-League sides have their own codes (`teamCodeD`). |
| `team_code_d` | character | Team code of the club's D-League (reserve) side, in the same team-code space as `teamCode`. |
| `team_name` | character | Team short name (Korean, no space, e.g. '창원LG' = Changwon LG); the English form is `teamNameEn`. |
| `team_name_full` | character | Team full name (Korean). |
| `team_name_en` | character | Team short name in English. |
| `team_name_full_en` | character | Team full name in English (e.g. 'CHANGWON LG SAKERS'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/kbl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
