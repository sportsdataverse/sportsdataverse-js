---
title: wjbl
sidebar_label: wjbl
sidebar_position: 115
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


# `wjbl` — native provider reference

- **namespace:** `sdv.wjbl` *(standalone — not an ESPN league)*
- **families:** W League (Japan)
- **wrappers:** 19 native

`wjbl` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.wjbl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.wjbl.wjblSchedule({ game_month: '2026-04', season: 2026, parsed: true });
```

## Native API — W League (Japan)

Flat (non-ESPN) wrappers for [W League (Japan)](https://www.wjbl.org). Host: `https://api.wjbl.01core.app/api`. Each method is exposed under BOTH its snake_case name `wjbl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.wjbl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `wjbl_box_score` / `wjblBoxScore` | `https://api.wjbl.01core.app/api/boxscore` | — | `play_schedule_id` | `parse_wjbl_box_score` | — |
| `wjbl_game` / `wjblGame` | `https://api.wjbl.01core.app/api/play-schedule/detail` | — | `play_schedule_id` | `parse_wjbl_game` | — |
| `wjbl_game_info` / `wjblGameInfo` | `https://api.wjbl.01core.app/api/play-schedule` | — | `play_schedule_id` | `parse_wjbl_game_info` | — |
| `wjbl_game_months` / `wjblGameMonths` | `https://api.wjbl.01core.app/api/play-schedule-months` | — | `season` | `parse_wjbl_game_months` | — |
| `wjbl_head_to_head` / `wjblHeadToHead` | `https://api.wjbl.01core.app/api/team-standings` | — | `season_ids` | `parse_wjbl_head_to_head` | — |
| `wjbl_leagues` / `wjblLeagues` | `https://api.wjbl.01core.app/api/leagues` | — | — | `parse_wjbl_leagues` | — |
| `wjbl_pbp` / `wjblPbp` | `https://api.wjbl.01core.app/api/pbp/play-by-play` | — | `play_schedule_id` | `parse_wjbl_pbp` | — |
| `wjbl_period_scores` / `wjblPeriodScores` | `https://api.wjbl.01core.app/api/play-schedule/detail` | — | `play_schedule_id` | `parse_wjbl_period_scores` | — |
| `wjbl_player` / `wjblPlayer` | `https://api.wjbl.01core.app/api/player` | — | `player_id` | `parse_wjbl_player` | — |
| `wjbl_player_period_leaders` / `wjblPlayerPeriodLeaders` | `https://api.wjbl.01core.app/api/pbp/player-stats` | — | `play_schedule_id` | `parse_wjbl_player_period_leaders` | — |
| `wjbl_roster` / `wjblRoster` | `https://api.wjbl.01core.app/api/team/roster` | — | `team_id`, `season_id` | `parse_wjbl_roster` | — |
| `wjbl_schedule` / `wjblSchedule` | `https://api.wjbl.01core.app/api/play-schedules` | — | `season`, `game_month`, `team_id` | `parse_wjbl_schedule` | — |
| `wjbl_staff` / `wjblStaff` | `https://api.wjbl.01core.app/api/team/roster` | — | `team_id`, `season_id` | `parse_wjbl_staff` | — |
| `wjbl_standing_seasons` / `wjblStandingSeasons` | `https://api.wjbl.01core.app/api/seasons/standings` | — | — | `parse_wjbl_standing_seasons` | — |
| `wjbl_team_box_score` / `wjblTeamBoxScore` | `https://api.wjbl.01core.app/api/boxscore` | — | `play_schedule_id` | `parse_wjbl_team_box_score` | — |
| `wjbl_team_period_stats` / `wjblTeamPeriodStats` | `https://api.wjbl.01core.app/api/pbp/team-stats` | — | `play_schedule_id` | `parse_wjbl_team_period_stats` | — |
| `wjbl_team_ranking` / `wjblTeamRanking` | `https://api.wjbl.01core.app/api/team-ranking` | — | `season_ids` | `parse_wjbl_team_ranking` | — |
| `wjbl_team_standings` / `wjblTeamStandings` | `https://api.wjbl.01core.app/api/team-standings` | — | `season_ids` | `parse_wjbl_team_standings` | — |
| `wjbl_teams` / `wjblTeams` | `https://api.wjbl.01core.app/api/teams/base` | — | — | `parse_wjbl_teams` | — |

### Returns — `wjbl_box_score` / `wjblBoxScore`

| col_name | type | description |
|---|---|---|
| `play_schedule_id` | integer | Game id play_schedule_id (key space: W League games, ONE global sequence across every league_id and season, e.g. 4243 = 2013-14 final, 7987 = 2025-26 final). The play_schedule_id parameter of every game route and of the site's /schedule_result/detail/*?play_schedule_id= pages. |
| `team_side` | character | Which side of the game the row belongs to: home or away (the API's home / away blocks). |
| `team_id` | integer | Franchise id team_id of the side (stable across seasons and sponsor renames; 13 = Toyota Antelopes). |
| `player_id` | integer | Player id player_id (key space: W League persons, STABLE across seasons and teams). The player_id of /player and the pi= of the site's /player/detail?pi=; joins the play-by-play player_id1 / player_id2. |
| `player_name` | character | Player name in Japanese, 'SURNAME GIVEN' with a space (foreign players in katakana). |
| `player_number` | character | Shirt number, a string. |
| `gs` | integer | Game started: 1 = starter, 0 = bench (integer). |
| `pts` | integer | Points. Integer. |
| `p2m` | integer | Two-point field goals made. Integer. |
| `p2a` | integer | Two-point field goals attempted. Integer. |
| `p3m` | integer | Three-point field goals made. Integer. |
| `p3a` | integer | Three-point field goals attempted. Integer. |
| `ftm` | integer | Free throws made. Integer. |
| `fta` | integer | Free throws attempted. Integer. |
| `f` | integer | Personal fouls committed. Integer. |
| `off` | integer | Offensive rebounds. Integer. |
| `def` | integer | Defensive rebounds. Integer. |
| `tot` | integer | Total rebounds (off + def). Integer. |
| `ast` | integer | Assists. Integer. |
| `stl` | integer | Steals. Integer. |
| `blk` | integer | Blocked shots (made by this player / team). Integer. |
| `to` | integer | Turnovers. Integer. |
| `min` | character | Minutes played 'mm:ss' ('22:19'), a string. |
| `min_seconds` | integer | Minutes played in whole seconds, from the 'mm:ss' clock string min (null when it does not parse). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_game` / `wjblGame`

| col_name | type | description |
|---|---|---|
| `play_schedule_id` | integer | Game id: ONE global sequence across every league edition and season (7987 = 2025-26 playoff final game 1); the play_schedule_id of the request. |
| `game_status` | character | Game state; always fixed (final) here, the wrapper refuses a game that is not final. |
| `home_team_id` | integer | Home team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `home_season_team_name` | character | Home team name: Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `home_season_team_short_name` | character | Home team short name: Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `home_team_logo_image` | character | Home team logo: Team logo path, relative to https://www.wjbl.org ('/static/images/base_team/...png' or '/assets/img/team/...png'). |
| `home_team_entry_flg` | integer | Official-league participant flag (公式戦参加フラグ): 1 = a W League member team (the site links its roster), 0 = not (guest or all-star side). Integer. |
| `home_season_team_area` | character | Unobserved: null in every sample, so no type and no meaning is claimed. (By the site's standings JS: 0 = East, 1 = West conference when season_league_flg = 2.) |
| `home_free_text` | character | Free-text team label used when the slot has no team (e.g. 'winner of game X'); empty string in every sample. |
| `home_winner_flg` | integer | Result for this side: 1 = won, -1 = lost (integer; a 0 tie code is unobserved). |
| `home_score` | integer | Home points after the play, parsed from score ('HOME-AWAY'); null on plays that carry no score. |
| `home_score_p1` | integer | Points scored IN the 1st quarter (not cumulative). |
| `home_score_p2` | integer | Points scored in the 2nd quarter. |
| `home_score_p3` | integer | Points scored in the 3rd quarter. |
| `home_score_p4` | integer | Points scored in the 4th quarter. |
| `home_score_ot1` | integer | Points scored in the 1st overtime (5 min); null when there was none. |
| `home_score_ot2` | integer | Unobserved: null in every sample. When filled: Points in the 2nd overtime; null when none. |
| `home_score_ot3` | integer | Unobserved: null in every sample. When filled: Points in the 3rd overtime; null when none. |
| `home_score_ot4` | integer | Unobserved: null in every sample. When filled: Points in the 4th overtime; null when none. There is no score_ot5+: overtimes 5-10 appear only as play-by-play period 9-14 and in the /pbp/team-stats and /pbp/player-stats periods maps. |
| `away_team_id` | integer | Away team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `away_season_team_name` | character | Away team name: Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `away_season_team_short_name` | character | Away team short name: Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `away_team_logo_image` | character | Away team logo: Team logo path, relative to https://www.wjbl.org ('/static/images/base_team/...png' or '/assets/img/team/...png'). |
| `away_team_entry_flg` | integer | Official-league participant flag (公式戦参加フラグ): 1 = a W League member team (the site links its roster), 0 = not (guest or all-star side). Integer. |
| `away_season_team_area` | character | Unobserved: null in every sample, so no type and no meaning is claimed. (By the site's standings JS: 0 = East, 1 = West conference when season_league_flg = 2.) |
| `away_free_text` | character | Free-text team label used when the slot has no team (e.g. 'winner of game X'); empty string in every sample. |
| `away_winner_flg` | integer | Result for this side: 1 = won, -1 = lost (integer; a 0 tie code is unobserved). |
| `away_score` | integer | Away points after the play, parsed from score ('HOME-AWAY'); null on plays that carry no score. |
| `away_score_p1` | integer | Points scored IN the 1st quarter (not cumulative). |
| `away_score_p2` | integer | Points scored in the 2nd quarter. |
| `away_score_p3` | integer | Points scored in the 3rd quarter. |
| `away_score_p4` | integer | Points scored in the 4th quarter. |
| `away_score_ot1` | integer | Points scored in the 1st overtime (5 min); null when there was none. |
| `away_score_ot2` | integer | Unobserved: null in every sample. When filled: Points in the 2nd overtime; null when none. |
| `away_score_ot3` | integer | Unobserved: null in every sample. When filled: Points in the 3rd overtime; null when none. |
| `away_score_ot4` | integer | Unobserved: null in every sample. When filled: Points in the 4th overtime; null when none. There is no score_ot5+: overtimes 5-10 appear only as play-by-play period 9-14 and in the /pbp/team-stats and /pbp/player-stats periods maps. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_game_info` / `wjblGameInfo`

| col_name | type | description |
|---|---|---|
| `play_schedule_id` | integer | Game id play_schedule_id (key space: W League games, ONE global sequence across every league_id and season, e.g. 4243 = 2013-14 final, 7987 = 2025-26 final). The play_schedule_id parameter of every game route and of the site's /schedule_result/detail/*?play_schedule_id= pages. |
| `league_id` | integer | Competition-edition id league_id (key space: W League competitions; sequential, ONE id per season of the league AND per all-star game, cup or camp: 45 = '25-26 Wリーグ', 47 = '26-27', 20 = '13-14', 46 = All-Star 2025-26). The league_id parameter of /play-schedules and /play-schedule-months; enumerate with /leagues. The sdv season is the END year of league_title (END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000). |
| `league_title` | character | Competition-edition title in Japanese: '25-26 Wリーグ' = 2025-26 W League (sdv END year 2026; END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000); also 'Wリーグオールスター2025-26' = All-Star game, 'オータムカップ2021' = Autumn Cup, 'サマーキャンプ2019' = Summer Camp, 'WリーグSUPERGAMES'. |
| `season` | integer | Season END year (2025-26 = 2026, 1999-2000 = 2000) from league_title ('25-26 Wリーグ'); null for an all-star game, cup or camp. |
| `season_id` | integer | Season-phase id season_id (key space: phases WITHIN a league_id, e.g. 169 = 25-26 regular season Premier, 170 = 25-26 regular season Future, 176 = 25-26 playoff final). Not a year: one league_id has several season_ids. The season_ids parameter of /team-standings and /team-ranking and the season_id of /team/roster. |
| `season_title` | character | Phase title in Japanese: 'レギュラーシーズン' = regular season, 'プレーオフ　ファイナル' / 'プレーオフ／ファイナル' = playoff final, 'プレーオフ／セミファイナル' = playoff semifinal (the separator varies by era). |
| `season_full_name` | character | league_title + phase (+ division) in Japanese: '25-26 Wリーグ レギュラーシーズン プレミア' = 2025-26 regular season, Premier division ('フューチャー' = Future division, from 2024-25). |
| `game_date` | character | Game date in Japanese, 'YYYY年M月D日(曜)' ('2026年4月4日(土)' = Saturday 4 April 2026). |
| `game_day` | character | Game date as an ISO date (YYYY-MM-DD, Japan time), built from the game year and the game date. |
| `game_start_time` | character | Scheduled tip-off 'HH:MM', Japan time (JST, UTC+9). |
| `started_at` | character | Actual tip-off 'HH:MM', JST, as recorded ('15:01'); junk on 2013-14 games ('05:06' for a 19:00 game, and it CHANGES between requests: 05:06 / 05:16 / 05:25 for game 4243), so ignore it there. |
| `opening_time` | character | Doors-open time 'HH:MM', JST; empty when not published. |
| `venue` | character | Arena name, Japanese. |
| `game_icon` | integer | Icon code shown next to the game: 0 = none, 1 = home-game icon (home.svg), 2 = neutral-site icon (neutral.svg). |
| `venue_address` | character | Arena postal address, Japanese. |
| `venue_others` | character | Access directions to the arena (nearest station, walking time), Japanese free text. |
| `allow_shoes_on` | integer | Outdoor shoes allowed in the arena (土足): 1 = not stated, 2 = yes (◯), 3 or 4 = no (×). Integer. |
| `allow_shoes_on_others` | character | Extra note on outdoor shoes; empty string in every sample. |
| `ticket_info` | character | Ticket information, Japanese free text with CRLF line breaks and HTML links. |
| `ticket_url` | character | Ticket sale URL; empty string in every sample. |
| `event_info` | character | Event-day information (gate times, food, shoes, tip-off), Japanese free text with CRLF line breaks. |
| `live_link` | character | Live-stream URL; empty when none. |
| `vod_link` | character | Video-on-demand URL (Basketball LIVE / W-TV); empty when none. |
| `bs_url` | character | Satellite-TV (BS) broadcast URL; empty string in every sample. |
| `cs_url` | character | Cable/satellite (CS) broadcast URL; empty string in every sample. |
| `ground_url` | character | Terrestrial-TV broadcast URL; empty string in every sample. |
| `other_url` | character | Other broadcast URL; empty string in every sample. |
| `cancel_flg` | integer | Canceled flag: 1 = canceled, 0 = not. |
| `delay_flg` | integer | Postponed flag: 1 = postponed, 0 = not. |
| `game_status` | character | Game state: 'fixed' = final (confirmed result), 'scheduled' = not played yet (seen on 26-27 games); the site's JS also handles 'live', 'canceled' and 'delayed'. The capture banks only 'fixed' games. |
| `box_flg` | integer | Box-score flag (integer). 1 on every sampled game, scheduled ones included, so it does NOT prove a box score exists. |
| `pbp_flg` | integer | Play-by-play flag: 1 = /pbp/* routes have data (2018-19 onward), 0 = not (they answer []). |
| `referee_name` | character | Crew chief (主審 / クルーチーフ), 'SURNAME GIVEN' in Japanese; empty on 2013-14 (names are in comment); placeholder '審判01' (= 'referee 01') on game 5533. |
| `sub_referee_name1` | character | First umpire (副審 / ファーストアンパイア), Japanese name; empty when not recorded. |
| `sub_referee_name2` | character | Second umpire (セカンドアンパイア), Japanese name; empty when not recorded. |
| `comment` | character | Officials block, Japanese free text: 'クルーチーフ：' crew chief, 'ファーストアンパイア：' first umpire, 'セカンドアンパイア：' second umpire, 2013-14 '主審' referee / '副審' umpires / 'コミッショナー' commissioner; CRLF or &lt;br\> separated. |
| `report` | character | Game report (quarter-by-quarter narrative) in Japanese HTML; filled on 2013-14, empty on the newer samples. |
| `home_team_id` | integer | Home team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `home_season_team_name` | character | Home team name: Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `home_season_team_short_name` | character | Home team short name: Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `home_team_logo_image` | character | Home team logo: Team logo path, relative to https://www.wjbl.org ('/static/images/base_team/...png' or '/assets/img/team/...png'). |
| `home_free_text` | character | Free-text team label used when the slot has no team (e.g. 'winner of game X'); empty string in every sample. |
| `away_team_id` | integer | Away team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `away_season_team_name` | character | Away team name: Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `away_season_team_short_name` | character | Away team short name: Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `away_team_logo_image` | character | Away team logo: Team logo path, relative to https://www.wjbl.org ('/static/images/base_team/...png' or '/assets/img/team/...png'). |
| `away_free_text` | character | Free-text team label used when the slot has no team (e.g. 'winner of game X'); empty string in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_game_months` / `wjblGameMonths`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Competition edition id league_id, cast to an integer (the API echoes a string here and an integer elsewhere). |
| `season` | integer | Season END year of the request (2026 = 2025-26); the body itself does not carry it. |
| `game_month` | character | Month 'YYYY-MM': the game_month parameter of /play-schedules. |
| `game_month_jpn` | character | The month in Japanese, 'YYYY年M月' ('2026年4月' = April 2026). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_head_to_head` / `wjblHeadToHead`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | Season phase id of the grid, e.g. 169 (2025-26 regular season, Premier division). |
| `team_id` | integer | Franchise id team_id of the ROW team (the team whose points are win). |
| `opponent_team_id` | integer | Franchise id team_id of the opponent in that game. |
| `game_number` | integer | 1-based order of the game within the pair of teams in the grid (the wire list has no number). |
| `win` | integer | The ROW team's points in that game (a string on the wire, whatever the result; 56 on a loss). |
| `losg` | integer | The OPPONENT's points in that game (a string on the wire; the wire key is spelled losg). |
| `result` | character | '○ 63-56' = row team won, '● 56-63' = lost (row team's points first); '○ 20-0' is a forfeit win (FIBA forfeit score). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_leagues` / `wjblLeagues`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Competition-edition id league_id (key space: W League competitions; sequential, ONE id per season of the league AND per all-star game, cup or camp: 45 = '25-26 Wリーグ', 47 = '26-27', 20 = '13-14', 46 = All-Star 2025-26). The league_id parameter of /play-schedules and /play-schedule-months; enumerate with /leagues. The sdv season is the END year of league_title (END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000). |
| `league_title` | character | Competition-edition title in Japanese: '25-26 Wリーグ' = 2025-26 W League (sdv END year 2026; END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000); also 'Wリーグオールスター2025-26' = All-Star game, 'オータムカップ2021' = Autumn Cup, 'サマーキャンプ2019' = Summer Camp, 'WリーグSUPERGAMES'. |
| `season` | integer | Season END year (2025-26 = 2026, 1999-2000 = 2000) from league_title ('25-26 Wリーグ'); null for an all-star game, cup or camp. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_pbp` / `wjblPbp`

| col_name | type | description |
|---|---|---|
| `play_schedule_id` | integer | Game id play_schedule_id (key space: W League games, ONE global sequence across every league_id and season, e.g. 4243 = 2013-14 final, 7987 = 2025-26 final). The play_schedule_id parameter of every game route and of the site's /schedule_result/detail/*?play_schedule_id= pages. |
| `no` | integer | Play sequence number, ascending, 1 = first; numbers can skip (deleted plays: 443 numbers for 439 rows on 7987). |
| `period` | integer | Period: 1-4 = quarters, 5-14 = overtime 1-10 (the site's tab map). Integer. |
| `rest_time` | character | Game clock REMAINING in the period, 'm:ss' without a leading zero ('9:38'; '10:00' at the start, 5:00 in overtime). |
| `seconds_remaining` | integer | Seconds remaining in the period, from the 'm:ss' clock string rest_time. |
| `team_id` | integer | Acting team: franchise id team_id; null on period and game-end lines. |
| `team_name` | character | Acting team name, Japanese (may contain a full-width space and differ from the box score's spelling); empty on period/game-end lines. |
| `team_side` | character | Side of the acting team, home or away (from home_away: 1 home, 2 away); null on period and game-end lines. |
| `player_number1` | character | Shirt number of the first actor (the player going OUT on a substitution), a string; '' on team and period lines. |
| `player_number2` | character | Shirt number of the second actor (the player coming IN on a substitution), a string; '' otherwise. |
| `player_name1` | character | Name of the first actor, Japanese; '' on team and period lines. |
| `player_name2` | character | Name of the second actor (substitution in), Japanese; '' otherwise. |
| `player_id1` | integer | First actor (the player going OUT on a substitution): Player id (key space: W League persons, STABLE across seasons and teams). Joins /boxscore home/away.players[].player_id and the player_id of /player (the pi= of the site's /player/detail?pi=). Null on team and period lines. |
| `player_id2` | integer | Second actor, filled on substitutions only (the player coming IN; verified 89/89 on game 7987): Player id (key space: W League persons, STABLE across seasons and teams). Joins /boxscore home/away.players[].player_id and the player_id of /player (the pi= of the site's /player/detail?pi=). Null otherwise. |
| `play_text` | character | Display text in Japanese: '#11 岡本 2Pシュート○(2点)'. Bracketed running counts: shots '(N点)' = the player's points so far, assists/steals/blocks/turnovers '(N本)' = count so far, rebounds '(o-d-t)' = the player's offensive-defensive-total so far, fouls '(a-b:c)' = a the player's personal fouls, b the team's fouls in the period, c free throws awarded (verified on 7987), substitution '#15 A → #7 B' = A out, B in. Empty on period and game-end lines. |
| `score` | character | Score 'HOME-AWAY' after the play ('4-3'); filled on scoring plays and period/game-end lines, '' otherwise. |
| `home_score` | integer | Home points after the play, parsed from score ('HOME-AWAY'); null on plays that carry no score. |
| `away_score` | integer | Away points after the play, parsed from score ('HOME-AWAY'); null on plays that carry no score. |
| `end_period_flg` | integer | End-of-period flag (integer); 0 on every observed row, the period end is the 'クォーターエンド' action instead. |
| `end_game_flg` | integer | End-of-game flag: 1 on the final '試合終了' line only (the site skips that row), else 0. |
| `action1` | character | Action in Japanese (vocabulary of 8 full games, 2018-19 to 2025-26): 'プレイヤーイン' = player in (the starting five at the start of the game), 'プレイヤーインアウト' = substitution (player_id1 OUT, player_id2 IN), '2Pシュート アウトサイドペイント○' / '×' = two-point shot outside the paint made / missed ('インサイドペイント' inside-the-paint is not in the sample games), '3Pシュート○' / '×' = three-point shot made / missed, 'フリースロー○' / '×' = free throw made / missed, 'アシスト' = assist, 'オフェンスリバウンド' = offensive rebound, 'ディフェンスリバウンド' = defensive rebound, 'チームオフェンスリバウンド' / 'チームディフェンスリバウンド' = team offensive / defensive rebound, 'スティール' = steal, 'ブロックショット' = blocked shot, 'ターンオーバー' = turnover, 'チームターンオーバー' = team turnover, 'パーソナルファウル' = personal foul, 'オフェンスファウル' = offensive foul, 'アンスポーツマンファウル' = unsportsmanlike foul, 'タイムアウト' = timeout, 'クォーターエンド' = end of period (quarter or overtime), '試合終了' = end of game. ○ = made, × = missed. |
| `action2` | character | Sub-action in Japanese: 'ジャンプショット' = jump shot (on field-goal attempts), 'フリースローオンファウルN' = free throws awarded on this foul, N = 0-3; '' otherwise. |
| `action3` | character | Second qualifier in Japanese: 'シュートファウル' = shooting foul; '' otherwise. |
| `home_away` | integer | Side of the acting team: 1 = home, 2 = away; null on period/game-end lines. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_period_scores` / `wjblPeriodScores`

| col_name | type | description |
|---|---|---|
| `play_schedule_id` | integer | Game id play_schedule_id (key space: W League games, ONE global sequence across every league_id and season, e.g. 4243 = 2013-14 final, 7987 = 2025-26 final). The play_schedule_id parameter of every game route and of the site's /schedule_result/detail/*?play_schedule_id= pages. |
| `team_side` | character | Which side of the game the row belongs to: home or away (the API's home / away blocks). |
| `team_id` | integer | Franchise id team_id of the side (stable across seasons and sponsor renames; 13 = Toyota Antelopes). |
| `period` | integer | Period number: 1-4 are the quarters and 5-8 the first to fourth overtime (score_ot1 to score_ot4). |
| `period_label` | character | Readable period: Q1-Q4 quarters, OT1-OT10 overtimes (period categories 5-14), H1 / H2 halves (15 / 16), OT all overtimes together (17), GAME the whole game (18). |
| `score` | integer | Points the side scored in that period (null periods, such as overtimes not played, have no row). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_player` / `wjblPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player id player_id (key space: W League persons, STABLE across seasons and teams). The player_id of /player and the pi= of the site's /player/detail?pi=; joins the play-by-play player_id1 / player_id2. |
| `player_name` | character | Name in Japanese, 'SURNAME GIVEN'. |
| `player_name_en` | character | Name in romaji, uppercase, 'SURNAME GIVEN' ('OKAMOTO MIYUU'). |
| `player_furigana` | character | Name reading in hiragana ('おかもと みゆう'). |
| `team_id` | integer | Current (or last) team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `season_team_name` | character | Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `season_team_short_name` | character | Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `season_team_player_number` | character | Shirt number this season, a string. |
| `team_logo_image` | character | Team logo path, relative to https://www.wjbl.org ('/static/images/base_team/...png' or '/assets/img/team/...png'). |
| `team_url` | character | Team's own website URL. |
| `player_birthday` | character | Date of birth 'YYYY/MM/DD' (public player bio). |
| `player_nickname` | character | Nickname, Japanese. |
| `player_position` | character | Playing position code ('PG', 'SG', 'SF', 'PF', 'C'). |
| `player_home_town` | character | Home prefecture, Japanese ('北海道' = Hokkaido). |
| `player_height` | character | Height with unit, a string ('179cm'). |
| `player_weight` | character | Weight with unit, a string ('77kg'). |
| `player_height_cm` | integer | Height in whole centimeters, parsed from player_height ('179cm'). |
| `player_weight_kg` | integer | Weight in whole kilograms, parsed from player_weight ('77kg'). |
| `player_affiliation_history` | character | Career path, Japanese, '→'-separated (mini-basketball club → junior high → high school → university → team). |
| `player_independent_flg` | integer | Retired flag (the site grays the team and hides the number): 1 = retired / no longer registered, 0 = active. |
| `player_national_team` | character | National-team history, Japanese free text ('ユニバ' = Universiade). |
| `player_awards` | character | Awards and honors, Japanese free text. |
| `player_coach_history` | character | Coaching history (for players who became coaches); empty string in the sample. |
| `player_coach_record` | character | Coaching record; empty string in the sample. |
| `player_picture` | character | Photo path relative to https://www.wjbl.org. |
| `player_wjbl_flg` | integer | 1 = a W League player (0 presumably for others; unverified). |
| `player_rookie` | integer | Rookie (ルーキー icon): 1 = yes, 0 = no. |
| `player_early_entry` | integer | Early-entry player (アーリーエントリー, a student who joined before graduating): 1 = yes, 0 = no. |
| `player_foreign_national_flg` | integer | Foreign national (外国籍 icon): 1 = yes, 0 = no. |
| `player_naturalized_flg` | integer | Naturalized player (帰化 icon): 1 = yes, 0 = no. |
| `player_appeal` | character | Self-introduction text; empty string in the sample. |
| `player_championships` | character | Championships text; empty string in the sample. |
| `player_url` | character | Personal website URL; empty string in the sample. |
| `player_facebook_url` | character | Facebook URL; empty string in the sample. |
| `player_twitter_url` | character | X (Twitter) URL; empty string in the sample. |
| `player_instagram_url` | character | Instagram URL; empty string in the sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_player_period_leaders` / `wjblPlayerPeriodLeaders`

| col_name | type | description |
|---|---|---|
| `play_schedule_id` | integer | Game id play_schedule_id (key space: W League games, ONE global sequence across every league_id and season, e.g. 4243 = 2013-14 final, 7987 = 2025-26 final). The play_schedule_id parameter of every game route and of the site's /schedule_result/detail/*?play_schedule_id= pages. |
| `home_team_id` | integer | Home team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `away_team_id` | integer | Away team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `period_category` | integer | The period category again, as an integer (camelCase here, period_category on /pbp/team-stats). |
| `period_label` | character | Readable period: Q1-Q4 quarters, OT1-OT10 overtimes (period categories 5-14), H1 / H2 halves (15 / 16), OT all overtimes together (17), GAME the whole game (18). |
| `home_point_player` | character | Home points leader(s) in the period as '#NUMBER NAME' (Japanese); ties are joined with ' , '. |
| `home_point_value` | character | Their points with the counter 点 ('5点'); ties joined with ' , ' in the same order. |
| `home_assist_player` | character | Home assist leader(s), '#NUMBER NAME', ties joined with ' , '. |
| `home_assist_value` | character | Their assists with the counter 本 ('2本'), ' , '-joined for ties. |
| `home_rebound_player` | character | Home rebound leader(s), '#NUMBER NAME', ties joined with ' , '. |
| `home_rebound_value` | character | Their rebounds 'offensive-defensive-total' ('0-3-3'), ' , '-joined for ties. |
| `away_point_player` | character | Away points leader(s) in the period as '#NUMBER NAME' (Japanese); ties are joined with ' , '. |
| `away_point_value` | character | Their points with the counter 点 ('5点'); ties joined with ' , ' in the same order. |
| `away_assist_player` | character | Away assist leader(s), '#NUMBER NAME', ties joined with ' , '. |
| `away_assist_value` | character | Their assists with the counter 本 ('2本'), ' , '-joined for ties. |
| `away_rebound_player` | character | Away rebound leader(s), '#NUMBER NAME', ties joined with ' , '. |
| `away_rebound_value` | character | Their rebounds 'offensive-defensive-total' ('0-3-3'), ' , '-joined for ties. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_roster` / `wjblRoster`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Competition-edition id league_id (key space: W League competitions; sequential, ONE id per season of the league AND per all-star game, cup or camp: 45 = '25-26 Wリーグ', 47 = '26-27', 20 = '13-14', 46 = All-Star 2025-26). The league_id parameter of /play-schedules and /play-schedule-months; enumerate with /leagues. The sdv season is the END year of league_title (END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000). |
| `league_title` | character | Competition-edition title in Japanese: '25-26 Wリーグ' = 2025-26 W League (sdv END year 2026; END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000); also 'Wリーグオールスター2025-26' = All-Star game, 'オータムカップ2021' = Autumn Cup, 'サマーキャンプ2019' = Summer Camp, 'WリーグSUPERGAMES'. |
| `season` | integer | Season END year (2025-26 = 2026, 1999-2000 = 2000) from league_title ('25-26 Wリーグ'); null for an all-star game, cup or camp. |
| `season_id` | integer | The season_id asked for: Season-phase id season_id (key space: phases WITHIN a league_id, e.g. 169 = 25-26 regular season Premier, 170 = 25-26 regular season Future, 176 = 25-26 playoff final). Not a year: one league_id has several season_ids. The season_ids parameter of /team-standings and /team-ranking and the season_id of /team/roster. |
| `season_full_name` | character | league_title + phase (+ division) in Japanese: '25-26 Wリーグ レギュラーシーズン プレミア' = 2025-26 regular season, Premier division ('フューチャー' = Future division, from 2024-25). |
| `season_team_id` | integer | Team-season registration id (key space: one per team per season phase; 1343 = Toyota in season 169). Not team_id. |
| `team_id` | integer | The team_id asked for: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `coach_id` | integer | Head-coach id (key space: W League coaches; the coach_id of /coach and of the site's /coach/?coach_id=). |
| `coach_name` | character | Head coach name, Japanese. |
| `team_comment` | character | Free text the league shows with the roster (captains and other notes, HTML with \<br\>), as sent. |
| `player_id` | integer | Player id player_id (key space: W League persons, STABLE across seasons and teams). The player_id of /player and the pi= of the site's /player/detail?pi=; joins the play-by-play player_id1 / player_id2. |
| `player_name` | character | Player name, Japanese. |
| `player_number` | character | Shirt number, a string. |
| `captain_flg` | integer | Captain: 1 = yes, 0 = no. |
| `sub_captain_flg` | integer | Vice-captain: 1 = yes, 0 = no. |
| `transfer_flg` | integer | Transferred in this season (移籍 icon): 1 = yes, 0 = no. |
| `position` | character | Playing position (G / F / C style code); empty in every sampled row. |
| `rookie` | integer | Rookie (ルーキー icon): 1 = yes, 0 = no. |
| `early_entry` | integer | Early-entry player (アーリーエントリー, a student who joined before graduating): 1 = yes, 0 = no. |
| `picture` | character | Player photo path relative to https://www.wjbl.org. |
| `foreign_national_flg` | integer | Foreign national (外国籍 icon): 1 = yes, 0 = no. |
| `naturalized_flg` | integer | Naturalized player (帰化 icon): 1 = yes, 0 = no. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_schedule` / `wjblSchedule`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | The league_id asked for (integer): Competition-edition id league_id (key space: W League competitions; sequential, ONE id per season of the league AND per all-star game, cup or camp: 45 = '25-26 Wリーグ', 47 = '26-27', 20 = '13-14', 46 = All-Star 2025-26). The league_id parameter of /play-schedules and /play-schedule-months; enumerate with /leagues. The sdv season is the END year of league_title (END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000). |
| `league_title` | character | Competition-edition title in Japanese: '25-26 Wリーグ' = 2025-26 W League (sdv END year 2026; END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000); also 'Wリーグオールスター2025-26' = All-Star game, 'オータムカップ2021' = Autumn Cup, 'サマーキャンプ2019' = Summer Camp, 'WリーグSUPERGAMES'. |
| `season` | integer | Season END year (2025-26 = 2026, 1999-2000 = 2000) from league_title ('25-26 Wリーグ'); null for an all-star game, cup or camp. |
| `season_id` | integer | Season-phase id season_id (key space: phases WITHIN a league_id, e.g. 169 = 25-26 regular season Premier, 170 = 25-26 regular season Future, 176 = 25-26 playoff final). Not a year: one league_id has several season_ids. The season_ids parameter of /team-standings and /team-ranking and the season_id of /team/roster. |
| `season_title` | character | Phase title in Japanese: 'レギュラーシーズン' = regular season, 'プレーオフ　ファイナル' / 'プレーオフ／ファイナル' = playoff final, 'プレーオフ／セミファイナル' = playoff semifinal (the separator varies by era). |
| `season_full_name` | character | league_title + phase (+ division) in Japanese: '25-26 Wリーグ レギュラーシーズン プレミア' = 2025-26 regular season, Premier division ('フューチャー' = Future division, from 2024-25). |
| `play_schedule_id` | integer | Game id play_schedule_id (key space: W League games, ONE global sequence across every league_id and season, e.g. 4243 = 2013-14 final, 7987 = 2025-26 final). The play_schedule_id parameter of every game route and of the site's /schedule_result/detail/*?play_schedule_id= pages. |
| `game_year` | integer | Calendar year of the game, 'YYYY' string (not the season); parsed to an integer. |
| `game_date` | character | Game day 'MM.DD' ('04.04'); with game_year it is the date, Japan time. |
| `game_day` | character | Game day 'MM.DD' ('04.04'); with game_year it is the date, Japan time. |
| `game_date_week_day_name` | character | Weekday in Japanese, one character: 月 Mon, 火 Tue, 水 Wed, 木 Thu, 金 Fri, 土 Sat, 日 Sun. |
| `game_start_time` | character | Scheduled tip-off 'HH:MM', Japan time (JST, UTC+9). |
| `started_at` | character | Actual tip-off 'HH:MM', JST, as recorded ('15:01'); junk on 2013-14 games ('05:06' for a 19:00 game, and it CHANGES between requests: 05:06 / 05:16 / 05:25 for game 4243), so ignore it there. |
| `opening_time` | character | Doors-open time 'HH:MM', JST; empty when not published. |
| `venue` | character | Arena name, Japanese. |
| `venue_address` | character | Arena postal address, Japanese. |
| `game_icon` | integer | Icon code shown next to the game: 0 = none, 1 = home-game icon (home.svg), 2 = neutral-site icon (neutral.svg). |
| `ticket_url` | character | Ticket sale URL; empty string in every sample. |
| `vod_link` | character | Video-on-demand URL (Basketball LIVE / W-TV); empty when none. |
| `live_link` | character | Live-stream URL; empty when none. |
| `game_status` | character | Game state: 'fixed' = final (confirmed result), 'scheduled' = not played yet (seen on 26-27 games); the site's JS also handles 'live', 'canceled' and 'delayed'. The capture banks only 'fixed' games. |
| `box_flg` | integer | Box-score flag (integer). 1 on every sampled game, scheduled ones included, so it does NOT prove a box score exists. |
| `pbp_flg` | integer | Play-by-play flag: 1 = /pbp/* routes have data (2018-19 onward), 0 = not (they answer []). |
| `cancel_flg` | integer | Canceled flag: 1 = canceled, 0 = not. |
| `delay_flg` | integer | Postponed flag: 1 = postponed, 0 = not. |
| `ot_flg` | integer | Overtime flag: 1 = the game went to overtime, 0 = not. |
| `home_team_id` | integer | Home team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `home_season_team_name` | character | Home team name: Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `home_season_team_short_name` | character | Home team short name: Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `home_team_logo_image` | character | Home team logo: Team logo path, relative to https://www.wjbl.org ('/static/images/base_team/...png' or '/assets/img/team/...png'). |
| `home_team_free_text` | character | Free-text team label used when the slot has no team (e.g. 'winner of game X'); empty string in every sample. |
| `home_team_score` | integer | Home final points (integer). Every sampled game is finished, so null is not in the type; unplayed games (2026-27 'scheduled') carry null. |
| `home_team_entry_flg` | integer | Official-league participant flag (公式戦参加フラグ): 1 = a W League member team (the site links its roster), 0 = not (guest or all-star side). Integer. |
| `away_team_id` | integer | Away team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `away_season_team_name` | character | Away team name: Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `away_season_team_short_name` | character | Away team short name: Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `away_team_logo_image` | character | Away team logo: Team logo path, relative to https://www.wjbl.org ('/static/images/base_team/...png' or '/assets/img/team/...png'). |
| `away_team_free_text` | character | Free-text team label used when the slot has no team (e.g. 'winner of game X'); empty string in every sample. |
| `away_team_score` | integer | Away final points (integer). Null on unplayed games, as for home_team_score (not in the finished samples). |
| `away_team_entry_flg` | integer | Official-league participant flag (公式戦参加フラグ): 1 = a W League member team (the site links its roster), 0 = not (guest or all-star side). Integer. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_staff` / `wjblStaff`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Competition-edition id league_id (key space: W League competitions; sequential, ONE id per season of the league AND per all-star game, cup or camp: 45 = '25-26 Wリーグ', 47 = '26-27', 20 = '13-14', 46 = All-Star 2025-26). The league_id parameter of /play-schedules and /play-schedule-months; enumerate with /leagues. The sdv season is the END year of league_title (END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000). |
| `league_title` | character | Competition-edition title in Japanese: '25-26 Wリーグ' = 2025-26 W League (sdv END year 2026; END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000); also 'Wリーグオールスター2025-26' = All-Star game, 'オータムカップ2021' = Autumn Cup, 'サマーキャンプ2019' = Summer Camp, 'WリーグSUPERGAMES'. |
| `season` | integer | Season END year (2025-26 = 2026, 1999-2000 = 2000) from league_title ('25-26 Wリーグ'); null for an all-star game, cup or camp. |
| `season_id` | integer | The season_id asked for: Season-phase id season_id (key space: phases WITHIN a league_id, e.g. 169 = 25-26 regular season Premier, 170 = 25-26 regular season Future, 176 = 25-26 playoff final). Not a year: one league_id has several season_ids. The season_ids parameter of /team-standings and /team-ranking and the season_id of /team/roster. |
| `season_full_name` | character | league_title + phase (+ division) in Japanese: '25-26 Wリーグ レギュラーシーズン プレミア' = 2025-26 regular season, Premier division ('フューチャー' = Future division, from 2024-25). |
| `season_team_id` | integer | Team-season registration id (key space: one per team per season phase; 1343 = Toyota in season 169). Not team_id. |
| `team_id` | integer | The team_id asked for: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `staff_name` | character | Staff member name, Japanese. |
| `position` | character | Staff role, Japanese: アソシエイトヘッドコーチ associate head coach, アシスタントコーチ assistant coach, ゼネラルマネージャー general manager, 総括 team director, サポートスタッフ support staff. |
| `url` | character | Link attached to the staff entry; empty in most rows. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_standing_seasons` / `wjblStandingSeasons`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | Season-phase id season_id (key space: phases WITHIN a league_id, e.g. 169 = 25-26 regular season Premier, 170 = 25-26 regular season Future, 176 = 25-26 playoff final). Not a year: one league_id has several season_ids. The season_ids parameter of /team-standings and /team-ranking and the season_id of /team/roster. |
| `season_full_name` | character | Edition name with the sponsor, Japanese, e.g. '26-27 Wリーグ 大樹生命 Wリーグ ユナイテッド' (truncated by the API). |
| `season` | integer | Season END year (2025-26 = 2026, 1999-2000 = 2000) from league_title ('25-26 Wリーグ'); null for an all-star game, cup or camp. Read from the start of season_full_name. |
| `season_league_name` | character | Phase / division label in Japanese: 'プレミア' = Premier, 'フューチャー' = Future, 'グループステージ' = group stage, '2次ラウンド 下位リーグ' = second round, lower league; empty for a single-table phase. |
| `team_standings_flg` | integer | 1 = the phase has a standings grid (/team-standings), 0 = not (cups, all-star games, phases not started). |
| `season_tournament_text_flg` | integer | 1 = the phase shows a tournament text instead of a table, 0 = not; 0 in every sample. |
| `season_tournament_text` | character | Tournament text (HTML) for knockout phases; empty in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_team_box_score` / `wjblTeamBoxScore`

| col_name | type | description |
|---|---|---|
| `play_schedule_id` | integer | Game id play_schedule_id (key space: W League games, ONE global sequence across every league_id and season, e.g. 4243 = 2013-14 final, 7987 = 2025-26 final). The play_schedule_id parameter of every game route and of the site's /schedule_result/detail/*?play_schedule_id= pages. |
| `team_side` | character | Which side of the game the row belongs to: home or away (the API's home / away blocks). |
| `team_id` | integer | Franchise id team_id of the side (stable across seasons and sponsor renames; 13 = Toyota Antelopes). |
| `row_type` | character | Which line of the side: team (stats credited to the team itself) or total (the whole side). |
| `pts` | integer | Points scored by the side (the sum of its players' points). |
| `p2m` | integer | Two-point field goals made. |
| `p2a` | integer | Two-point field goals attempted. |
| `p3m` | integer | Three-point field goals made. |
| `p3a` | integer | Three-point field goals attempted. |
| `ftm` | integer | Free throws made. |
| `fta` | integer | Free throws attempted. |
| `f` | integer | Personal fouls committed. |
| `off` | integer | Offensive rebounds. |
| `def` | integer | Defensive rebounds. |
| `tot` | integer | Total rebounds (offensive plus defensive). |
| `ast` | integer | Assists credited to the side. |
| `stl` | integer | Steals credited to the side. |
| `blk` | integer | Blocked shots credited to the side. |
| `to` | integer | Turnovers committed by the side. |
| `min` | character | Minutes: summed minutes 'mmm:ss' on the total row ('200:00' = 5 x 40:00), always '00:00' on the team row. |
| `min_seconds` | integer | Minutes played in whole seconds, from the 'mm:ss' clock string min (null when it does not parse). |
| `p2p` | numeric | Two-point field-goal percentage 0-100 (a string on the wire); total row only. |
| `p3p` | numeric | Three-point field-goal percentage 0-100 (a string on the wire); total row only. |
| `ftp` | numeric | Free-throw percentage 0-100 (a string on the wire); total row only. |
| `fgp` | numeric | Field-goal percentage 0-100, two- and three-pointers together (a string on the wire); total row only. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_team_period_stats` / `wjblTeamPeriodStats`

| col_name | type | description |
|---|---|---|
| `play_schedule_id` | integer | Game id play_schedule_id (key space: W League games, ONE global sequence across every league_id and season, e.g. 4243 = 2013-14 final, 7987 = 2025-26 final). The play_schedule_id parameter of every game route and of the site's /schedule_result/detail/*?play_schedule_id= pages. |
| `home_team_id` | integer | Home team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `away_team_id` | integer | Away team: Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `period_category` | integer | The period category again, as an integer (see periods). |
| `period_label` | character | Readable period: Q1-Q4 quarters, OT1-OT10 overtimes (period categories 5-14), H1 / H2 halves (15 / 16), OT all overtimes together (17), GAME the whole game (18). |
| `home_ptr` | numeric | Home field-goal percentage (2PT + 3PT) in the period, 0-100, a NUMBER with up to one decimal (61.5; whole values come as integers). |
| `home_pt2r` | numeric | Home two-point percentage, 0-100, number. |
| `home_pt3r` | numeric | Home three-point percentage, 0-100, number. |
| `home_ftr` | numeric | Home free-throw percentage, 0-100, number (0 when no attempts). |
| `home_rebound_off` | integer | Home offensive rebounds in the period, the first number of the wire's 'off-def-total' string. |
| `home_rebound_def` | integer | Home defensive rebounds in the period, the second number of the wire's 'off-def-total' string. |
| `home_rebound_tot` | integer | Home total rebounds in the period, the third number of the wire's 'off-def-total' string. |
| `home_assist` | integer | Home assists (integer). |
| `home_turnovers` | integer | Home turnovers in the period, from the wire's counted string ('6本' = 6); the wire key is spelled home_trun_over. |
| `home_max_difference` | integer | Home team's largest lead in the period, in points; the wire key is spelled home_max_differenct. |
| `away_ptr` | numeric | Away field-goal percentage (2PT + 3PT) in the period, 0-100, a NUMBER with up to one decimal (61.5; whole values come as integers). |
| `away_pt2r` | numeric | Away two-point percentage, 0-100, number. |
| `away_pt3r` | numeric | Away three-point percentage, 0-100, number. |
| `away_ftr` | numeric | Away free-throw percentage, 0-100, number (0 when no attempts). |
| `away_rebound_off` | integer | Away offensive rebounds in the period, the first number of the wire's 'off-def-total' string. |
| `away_rebound_def` | integer | Away defensive rebounds in the period, the second number of the wire's 'off-def-total' string. |
| `away_rebound_tot` | integer | Away total rebounds in the period, the third number of the wire's 'off-def-total' string. |
| `away_assist` | integer | Away assists (integer). |
| `away_turnovers` | integer | Away turnovers in the period, from the wire's counted string ('6本' = 6); the wire key is spelled away_trun_over. |
| `away_max_difference` | integer | Away team's largest lead in the period, points (integer). |
| `lead_count` | integer | Lead changes in the period, from the wire's counted string ('0回' = 0 times). |
| `tie_count` | integer | Times the score was tied in the period, from the wire's counted string ('4回' = 4 times). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_team_ranking` / `wjblTeamRanking`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Competition-edition id league_id (key space: W League competitions; sequential, ONE id per season of the league AND per all-star game, cup or camp: 45 = '25-26 Wリーグ', 47 = '26-27', 20 = '13-14', 46 = All-Star 2025-26). The league_id parameter of /play-schedules and /play-schedule-months; enumerate with /leagues. The sdv season is the END year of league_title (END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000). |
| `league_title` | character | Competition-edition title in Japanese: '25-26 Wリーグ' = 2025-26 W League (sdv END year 2026; END = 2000 + the second YY: '25-26' -\> 2026, '99-00' -\> 2000); also 'Wリーグオールスター2025-26' = All-Star game, 'オータムカップ2021' = Autumn Cup, 'サマーキャンプ2019' = Summer Camp, 'WリーグSUPERGAMES'. |
| `season` | integer | Season END year (2025-26 = 2026, 1999-2000 = 2000) from league_title ('25-26 Wリーグ'); null for an all-star game, cup or camp. |
| `season_id` | integer | Season-phase id season_id (key space: phases WITHIN a league_id, e.g. 169 = 25-26 regular season Premier, 170 = 25-26 regular season Future, 176 = 25-26 playoff final). Not a year: one league_id has several season_ids. The season_ids parameter of /team-standings and /team-ranking and the season_id of /team/roster. |
| `season_title` | character | Phase title in Japanese: 'レギュラーシーズン' = regular season, 'プレーオフ　ファイナル' / 'プレーオフ／ファイナル' = playoff final, 'プレーオフ／セミファイナル' = playoff semifinal (the separator varies by era). |
| `season_full_name` | character | league_title + phase (+ division) in Japanese: '25-26 Wリーグ レギュラーシーズン プレミア' = 2025-26 regular season, Premier division ('フューチャー' = Future division, from 2024-25). |
| `season_league_name` | character | Phase / division label in Japanese: 'プレミア' = Premier, 'フューチャー' = Future, 'グループステージ' = group stage, '2次ラウンド 下位リーグ' = second round, lower league; empty for a single-table phase. |
| `season_league_flg` | integer | Division layout flag: 1 = one table per division (Premier / Future), 2 = split by season_team_area (East / West, by the site's JS), 0 = cup / group stage. |
| `season_league_img` | character | Division badge image path relative to https://www.wjbl.org. |
| `season_tournament_text` | character | Tournament text (HTML); empty in every sample. |
| `update_info` | character | As-of note in Japanese, 'YYYY年M月D日現在' ('2026年2月8日現在' = as of 8 Feb 2026). |
| `team_id` | integer | Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `season_team_name` | character | Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `season_team_short_name` | character | Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `team_entry_flg` | integer | Official-league participant flag (公式戦参加フラグ): 1 = a W League member team (the site links its roster), 0 = not (guest or all-star side). Integer. |
| `position` | integer | Rank of the team in the phase (a string on the wire). |
| `season_team_area` | character | Unobserved: null in every sample, so no type and no meaning is claimed. (By the site's standings JS: 0 = East, 1 = West conference when season_league_flg = 2.) |
| `win` | integer | Wins (勝), integer. |
| `lost` | integer | Losses (負), integer. |
| `winning_rate` | numeric | Winning percentage as a FRACTION 0-1 with three decimals, a string ('0.821'); parsed to a number. |
| `ppg` | numeric | Points per game, a string with two decimals; parsed to a number. |
| `opp` | numeric | Opponent points per game (OPP), a string with two decimals; parsed to a number. |
| `fg` | numeric | Field-goal percentage 0-100 with a '%' sign, a string ('41.99%'); parsed to a number. |
| `opp_fg` | numeric | Opponents' field-goal percentage 0-100 with '%', a string; parsed to a number. |
| `p3pg` | numeric | Three-pointers made per game (3PPG), a string; parsed to a number. |
| `rpg` | numeric | Rebounds per game, a string; parsed to a number. |
| `apg` | numeric | Assists per game, a string; parsed to a number. |
| `spg` | numeric | Steals per game, a string; parsed to a number. |
| `bpg` | numeric | Blocks per game, a string; parsed to a number. |
| `tpg` | numeric | Turnovers per game, a string; parsed to a number. |
| `gpd` | numeric | Point differential summed over the season (GPD), NOT per game: (ppg - opp) x games ('193.00'), a string; parsed to a number. |
| `win_point` | character | Unobserved: null in every sample, so no type and no meaning is claimed. (By the site's JS: league points, a column shown only when filled.) |
| `unsatisfied` | character | Unobserved: null in every sample, so no type and no meaning is claimed. (By the site's JS: a column shown only when filled; meaning unverified.) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_team_standings` / `wjblTeamStandings`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | Season-phase id season_id (key space: phases WITHIN a league_id, e.g. 169 = 25-26 regular season Premier, 170 = 25-26 regular season Future, 176 = 25-26 playoff final). Not a year: one league_id has several season_ids. The season_ids parameter of /team-standings and /team-ranking and the season_id of /team/roster. |
| `season_title` | character | Phase title in Japanese: 'レギュラーシーズン' = regular season, 'プレーオフ　ファイナル' / 'プレーオフ／ファイナル' = playoff final, 'プレーオフ／セミファイナル' = playoff semifinal (the separator varies by era). |
| `league_name` | character | Division name, Japanese ('プレミア' = Premier). |
| `season_league_name` | character | Phase / division label in Japanese: 'プレミア' = Premier, 'フューチャー' = Future, 'グループステージ' = group stage, '2次ラウンド 下位リーグ' = second round, lower league; empty for a single-table phase. |
| `season_league_flg` | integer | Division layout flag: 1 = one table per division (Premier / Future), 2 = split by season_team_area (East / West, by the site's JS), 0 = cup / group stage. |
| `update_date` | character | As-of date in Japanese, 'YYYY年M月D日(曜)'. |
| `team_id` | integer | Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `season_team_name` | character | Team name as registered for the season, in Japanese (company + nickname: 'トヨタ自動車 アンテロープス' = Toyota Antelopes). |
| `season_team_short_name` | character | Short team name for that season, Japanese ('トヨタ自動車' = Toyota). |
| `team_entry_flg` | integer | Official-league participant flag (公式戦参加フラグ): 1 = a W League member team (the site links its roster), 0 = not (guest or all-star side). Integer. |
| `position` | integer | Rank of the team in the phase (a string on the wire, equal to the map key). |
| `season_team_area` | character | Unobserved: null in every sample, so no type and no meaning is claimed. (By the site's standings JS: 0 = East, 1 = West conference when season_league_flg = 2.) |
| `win_lost` | character | Record in Japanese, 'N勝M負' ('23勝5負' = 23 wins, 5 losses). |
| `wins` | integer | Wins in the record, parsed from win_lost ('23勝5負' = 23 wins). |
| `losses` | integer | Losses in the record, parsed from win_lost ('23勝5負' = 5 losses). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wjbl_teams` / `wjblTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Franchise id team_id (key space: W League franchises, STABLE across seasons and sponsor renames: 13 = Toyota Antelopes, 12 = Denso Iris, 8 = ENEOS Sunflowers; all-star sides have their own ids, e.g. 591). The team_id of /team/roster and of the site's /team/roster/?team_id=. Not season_team_id. |
| `team_name` | character | Franchise name, Japanese or English ('富士通レッドウェーブ' = Fujitsu Red Wave; 'TEAM シリウス' = all-star side Team Sirius). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/wjbl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
