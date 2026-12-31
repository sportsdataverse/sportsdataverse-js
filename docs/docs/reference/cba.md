---
title: cba
sidebar_label: cba
sidebar_position: 121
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


# `cba` — native provider reference

- **namespace:** `sdv.cba` *(standalone — not an ESPN league)*
- **families:** CBA data API (China)
- **wrappers:** 27 native

`cba` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.cba`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.cba.cbaTeams({ parsed: true });
```

## Native API — CBA data API (China)

Flat (non-ESPN) wrappers for [CBA data API (China)](https://www.cbaleague.com). Host: `https://data-server.cbaleague.com/api`. Each method is exposed under BOTH its snake_case name `cba_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.cba`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `cba_best_player` / `cbaBestPlayer` | `https://data-server.cbaleague.com/api/team-match-datas/getMatchDataReport/bestPlayer/{schedule_id}` | `schedule_id`\* | — | `parse_cba_best_player` | — |
| `cba_best_stats` / `cbaBestStats` | `https://data-server.cbaleague.com/api/team-match-datas/getMatchDataReport/bestDataQuota/{schedule_id}` | `schedule_id`\* | — | `parse_cba_best_stats` | — |
| `cba_game_info` / `cbaGameInfo` | `https://data-server.cbaleague.com/api/team-match-datas/getMatchDataReport/baseInfo/{schedule_id}` | `schedule_id`\* | — | `parse_cba_game_info` | — |
| `cba_game_team_four` / `cbaGameTeamFour` | `https://data-server.cbaleague.com/api/teams/schedule-four-elements` | — | `schedule_id` → `scheduleId` | `parse_cba_game_team_four` | — |
| `cba_game_team_shots` / `cbaGameTeamShots` | `https://data-server.cbaleague.com/api/team-match-datas/schedule-shoot-list` | — | `schedule_id` → `scheduleId` | `parse_cba_game_team_shots` | — |
| `cba_match_types` / `cbaMatchTypes` | `https://data-server.cbaleague.com/api/com-code-tables/getMatchType` | — | — | `parse_cba_match_types` | — |
| `cba_pbp` / `cbaPbp` | `https://data-server.cbaleague.com/api/schedule-eventses/filterPage` | — | `schedule_id` → `scheduleId`, `quarter_num` → `quarterNum` | `parse_cba_pbp` | — |
| `cba_period_scores` / `cbaPeriodScores` | `https://data-server.cbaleague.com/api/schedule-quarters/getQuarterInfo` | — | `schedule_id` → `scheduleId` | `parse_cba_period_scores` | — |
| `cba_player_advanced` / `cbaPlayerAdvanced` | `https://data-server.cbaleague.com/api/player-match-datas/advance-count` | — | `schedule_id` → `scheduleId` | `parse_cba_player_advanced` | — |
| `cba_player_base` / `cbaPlayerBase` | `https://data-server.cbaleague.com/api/player-base-list` | — | `season`, `match_type_id` → `matchTypeId`, `count_ranger` → `countRanger`, `player_ranger` → `playerRanger`, `team_id` → `teamId`, `page_number` → `pageNumber`, `page_size` → `pageSize` | `parse_cba_player_base` | — |
| `cba_player_box` / `cbaPlayerBox` | `https://data-server.cbaleague.com/api/player-match-datas/data-count` | — | `schedule_id` → `scheduleId` | `parse_cba_player_box` | — |
| `cba_player_defensive` / `cbaPlayerDefensive` | `https://data-server.cbaleague.com/api/player-defensive-list` | — | `season`, `match_type_id` → `matchTypeId`, `count_ranger` → `countRanger`, `player_ranger` → `playerRanger`, `team_id` → `teamId`, `sort`, `rank`, `page_number` → `pageNumber`, `page_size` → `pageSize` | `parse_cba_player_defensive` | — |
| `cba_player_extras` / `cbaPlayerExtras` | `https://data-server.cbaleague.com/api/player-match-datas/schedule-other-data` | — | `schedule_id` → `scheduleId` | `parse_cba_player_extras` | — |
| `cba_player_offensive` / `cbaPlayerOffensive` | `https://data-server.cbaleague.com/api/player-offensive-list` | — | `season`, `match_type_id` → `matchTypeId`, `count_ranger` → `countRanger`, `player_ranger` → `playerRanger`, `team_id` → `teamId`, `sort`, `rank`, `page_number` → `pageNumber`, `page_size` → `pageSize` | `parse_cba_player_offensive` | — |
| `cba_player_shots` / `cbaPlayerShots` | `https://data-server.cbaleague.com/api/player-shoot-list` | — | `season`, `match_type_id` → `matchTypeId`, `count_ranger` → `countRanger`, `player_ranger` → `playerRanger`, `team_id` → `teamId`, `sort`, `rank`, `page_number` → `pageNumber`, `page_size` → `pageSize` | `parse_cba_player_shots` | — |
| `cba_report_status` / `cbaReportStatus` | `https://data-server.cbaleague.com/api/team-match-datas/getMatchDataReportStatues/{schedule_id}` | `schedule_id`\* | — | `parse_cba_report_status` | — |
| `cba_rosters` / `cbaRosters` | `https://data-server.cbaleague.com/api/schedules/getPlayersByScheduleId/{schedule_id}` | `schedule_id`\* | — | `parse_cba_rosters` | — |
| `cba_schedule_day` / `cbaScheduleDay` | `https://data-server.cbaleague.com/api/schedules/day` | — | `day` | `parse_cba_schedule_day` | — |
| `cba_schedule_month` / `cbaScheduleMonth` | `https://data-server.cbaleague.com/api/schedules/month` | — | `year`, `month` | `parse_cba_schedule_month` | — |
| `cba_seasons` / `cbaSeasons` | `https://data-server.cbaleague.com/api/com-code-tables/getSeason` | — | — | `parse_cba_seasons` | — |
| `cba_team_basic` / `cbaTeamBasic` | `https://data-server.cbaleague.com/api/teams/basic-data` | — | `team_id` → `targetId`, `match_type_id` → `matchTypeId`, `statistical_dimension` → `statisticalDimension`, `self_or_other` → `selfOrOther` | `parse_cba_team_basic` | — |
| `cba_team_counts` / `cbaTeamCounts` | `https://data-server.cbaleague.com/api/team-count/season` | — | `season` | `parse_cba_team_counts` | — |
| `cba_team_four` / `cbaTeamFour` | `https://data-server.cbaleague.com/api/teams/four-elements` | — | `team_id` → `targetId`, `match_type_id` → `matchTypeId` | `parse_cba_team_four` | — |
| `cba_team_options` / `cbaTeamOptions` | `https://data-server.cbaleague.com/api/com-code-tables/getTeam` | — | `season` | `parse_cba_team_options` | — |
| `cba_team_overview` / `cbaTeamOverview` | `https://data-server.cbaleague.com/api/team-match-datas/team-entirety-list` | — | `team_id` → `teamId`, `match_type_id` → `matchTypeId`, `page_number` → `pageNumber`, `page_size` → `pageSize` | `parse_cba_team_overview` | — |
| `cba_team_shots` / `cbaTeamShots` | `https://data-server.cbaleague.com/api/team-match-datas/team-shoot-list` | — | `team_id` → `teamId`, `match_type_id` → `matchTypeId`, `page_number` → `pageNumber`, `page_size` → `pageSize` | `parse_cba_team_shots` | — |
| `cba_teams` / `cbaTeams` | `https://data-server.cbaleague.com/api/teams/teamList` | — | — | `parse_cba_teams` | — |

### Returns — `cba_best_player` / `cbaBestPlayer`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `side` | character | Side of the game the row belongs to: home (the API's host / home block) or away (guest / visiting block). |
| `assists` | integer | Assists by the player in this game. |
| `blocked` | integer | Blocks by the player in this game. |
| `fouls` | integer | Personal fouls by the player in this game. |
| `free_throw_str` | character | Free throws as the string 'made/attempted'. |
| `minutes` | integer | Minutes played (whole minutes). |
| `number` | character | Jersey number as a string. |
| `player_img` | character | Absolute URL of the player's photo; null when there is none. |
| `player_name` | character | Full player name (Chinese, may include the first name: 贾卡尔-桑普森). Null on some rows (the short name is in playerNameStr). |
| `player_name_str` | character | Short display name (Chinese surname form: 桑普森). |
| `points` | integer | Points scored by the player in this game. |
| `real_point_rate` | numeric | 真实命中率 true-shooting percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'). |
| `rebounds` | integer | Total rebounds by the player in this game. |
| `steals` | integer | Steals by the player in this game. |
| `three_points_str` | character | Three-point field goals as the string 'made/attempted'. |
| `turn_share` | numeric | 回合占有率 possession share (see advance-count turnShare). A FRACTION 0-1 (the API sends a percent string such as '39.4%'). |
| `turnovers` | integer | Turnovers by the player in this game. |
| `two_points_str` | character | Two-point field goals as the string 'made/attempted' ('3/5'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_best_stats` / `cbaBestStats`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `side` | character | Side of the game the row belongs to: home (the API's host / home block) or away (guest / visiting block). |
| `ctype` | character | Statistic the row leads: points, assists, steals, rebounds, blocked (five rows per side in every sample). See the code table. |
| `cvalue` | character | The leader's value of ctype, as a STRING ('16'). |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. A STRING here ('100005271'), an integer on every box route. |
| `player_name` | character | Player name (Chinese). Null on rows whose name the report does not repeat (the same player's earlier row carries it). |
| `player_no` | character | Jersey number as a string. Null where playerName is null. |
| `seconds` | integer | The leader's time on court in SECONDS. |
| `team_id` | integer | Unobserved: null in every sample (the side is the enclosing list). |
| `type` | integer | Side flag: 0 on home rows, 2 on visiting rows (differs from advance-count, where the visiting side is 1). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_game_info` / `cbaGameInfo`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `count` | integer | Unverified: an integer shown in the report header (83 in the 2025-26 sample, 99 in 2017-18). Not the play-by-play row count; plausibly possessions per team, which the bundle does not confirm. |
| `guest_color` | character | Visiting team color as a '#RRGGBB' hex string. |
| `guest_score` | integer | Visiting team final points. |
| `guest_team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. Visiting team. |
| `guest_team_logo` | character | Absolute URL of the visiting team logo. |
| `guest_team_name` | character | Visiting team name (Chinese) at the time of the game. Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `host_color` | character | Home team color as a '#RRGGBB' hex string (the game report's theme color). |
| `host_score` | integer | Home team final points. |
| `host_team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. Home team. |
| `host_team_logo` | character | Absolute URL of the home team logo. |
| `host_team_name` | character | Home team name (Chinese) at the time of the game (e.g. 广东东莞银行 in 2017-18). Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `schedule_time` | character | Tip-off as 'YYYY-MM-DD HH:MM:SS' (China local time); equals schedules/day scheduleTime. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_game_team_four` / `cbaGameTeamFour`

| col_name | type | description |
|---|---|---|
| `effective_hit_rate` | numeric | 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `effective_hit_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `effective_hit_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `free_throw_rate` | numeric | 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `free_throw_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `free_throw_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `loss_average` | numeric | League-average losses; 0.0 in every sample. |
| `loss_num` | integer | Losses of the team in the table's season. |
| `offensive_rebound_rate` | numeric | 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `offensive_rebound_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `offensive_rebound_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `other_effective_hit_rate` | numeric | The same measure for the team's OPPONENTS (the site's 'other' block): 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `other_effective_hit_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `other_effective_hit_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `other_free_throw_rate` | numeric | The same measure for the team's OPPONENTS (the site's 'other' block): 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `other_free_throw_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `other_free_throw_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `other_offensive_rebound_rate` | numeric | The same measure for the team's OPPONENTS (the site's 'other' block): 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `other_offensive_rebound_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `other_offensive_rebound_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `other_points_hundred_round` | numeric | 百回合失分 points allowed per 100 possessions (defensive rating): the opponents' points per 100 possessions. |
| `other_points_hundred_round_average` | numeric | League average of the metric. Metric: 百回合失分 points allowed per 100 possessions (defensive rating): the opponents' points per 100 possessions. |
| `other_points_hundred_round_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 百回合失分 points allowed per 100 possessions (defensive rating): the opponents' points per 100 possessions. |
| `other_turnovers_rate` | numeric | The same measure for the team's OPPONENTS (the site's 'other' block): 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `other_turnovers_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `other_turnovers_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `points_hundred_round` | numeric | 百回合得分 points scored per 100 possessions (offensive rating). |
| `points_hundred_round_average` | numeric | League average of the metric. Metric: 百回合得分 points scored per 100 possessions (offensive rating). |
| `points_hundred_round_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 百回合得分 points scored per 100 possessions (offensive rating). |
| `rhythm` | numeric | 节奏 pace: possessions per 48 minutes (site definition: 每48分钟回合数). |
| `rhythm_num` | numeric | Pace; same value as rhythm. A number (the API sends it as display text). |
| `rhythm_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 节奏 pace: possessions per 48 minutes (site definition: 每48分钟回合数). |
| `schedule_season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. The season of this table: one before the game's season (2025 game -\> 2024). |
| `season` | integer | Season of the table ('2024' = the START year of 2024-25; sdv END year = value + 1); equals scheduleSeason. NOT the season of the game: the table is the PREVIOUS season's. An integer (the API sends it as digit text). |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `team_name` | character | Team name (Chinese) in the table's season (can differ from the game's: 四川锦城 in the 2016 table of a 2017 Sichuan game). |
| `turnovers_rate` | numeric | 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `turnovers_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `turnovers_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `win_num` | integer | Wins of the team in the table's season (regular season). |
| `win_points_hundred_round` | numeric | 百回合净胜分 net points per 100 possessions. |
| `win_points_hundred_round_average` | numeric | League average of the metric. Metric: 百回合净胜分 net points per 100 possessions. |
| `wine_average` | numeric | League-average wins (field name sic); 0.0 in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_game_team_shots` / `cbaGameTeamShots`

| col_name | type | description |
|---|---|---|
| `bout_no_points_sort` | numeric | Unobserved: null in every sample (numeric value behind 百回合失分 points allowed per 100 possessions). Typed Float64 like the family's other routes. |
| `bout_point_sort` | numeric | Unobserved: null in every sample (numeric value behind 百回合得分 points per 100 possessions). Typed Float64 like the family's other routes. |
| `bout_subtract_points_sort` | numeric | Unobserved: null in every sample (numeric value behind 百回合净胜分 net points per 100 possessions). Typed Float64 like the family's other routes. |
| `guard_field_goals_at_rim` | numeric | 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_field_goals_at_rim_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_field_goals_at_rim_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_hit_at_rim_made_rate` | numeric | 篮下命中率 at-rim shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_hit_at_rim_made_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 篮下命中率 at-rim shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_hit_at_rim_made_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 篮下命中率 at-rim shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_hit_middle_rate` | numeric | 中距离命中率 mid-range shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_hit_middle_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 中距离命中率 mid-range shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_hit_middle_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 中距离命中率 mid-range shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_middle_rate` | numeric | 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_middle_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_middle_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_real_point` | numeric | 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_real_point_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_real_point_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_three_goals_rate` | numeric | 三分命中率 three-point shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_three_goals_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 三分命中率 three-point shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_three_goals_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 三分命中率 three-point shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_three_rate` | numeric | 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_three_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_three_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `is_avg` | integer | Row kind: 2 on every sampled row = a team's own row; 1 is presumed to mark a league-average row but is unobserved. |
| `num` | numeric | Games the profile covers (the site's 场数 'games'), e.g. 42.0; a number typed as float. |
| `offensive_field_goals_at_rim` | numeric | 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_field_goals_at_rim_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the team's own shots (攻, offense). |
| `offensive_field_goals_at_rim_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the team's own shots (攻, offense). |
| `offensive_hit_at_rim_made_rate` | numeric | 篮下命中率 at-rim shooting percentage, for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_hit_at_rim_made_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 篮下命中率 at-rim shooting percentage, for the team's own shots (攻, offense). |
| `offensive_hit_at_rim_made_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 篮下命中率 at-rim shooting percentage, for the team's own shots (攻, offense). |
| `offensive_hit_middle_rate` | numeric | 中距离命中率 mid-range shooting percentage, for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_hit_middle_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 中距离命中率 mid-range shooting percentage, for the team's own shots (攻, offense). |
| `offensive_hit_middle_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 中距离命中率 mid-range shooting percentage, for the team's own shots (攻, offense). |
| `offensive_middle_rate` | numeric | 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_middle_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the team's own shots (攻, offense). |
| `offensive_middle_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the team's own shots (攻, offense). |
| `offensive_real_point` | numeric | 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_real_point_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the team's own shots (攻, offense). |
| `offensive_real_point_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the team's own shots (攻, offense). |
| `offensive_three_goals_rate` | numeric | 三分命中率 three-point shooting percentage, for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_three_goals_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 三分命中率 three-point shooting percentage, for the team's own shots (攻, offense). |
| `offensive_three_goals_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 三分命中率 three-point shooting percentage, for the team's own shots (攻, offense). |
| `offensive_three_rate` | numeric | 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_three_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the team's own shots (攻, offense). |
| `offensive_three_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the team's own shots (攻, offense). |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `team_name` | character | Team name (Chinese) in that season; changes with the sponsor. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_match_types` / `cbaMatchTypes`

| col_name | type | description |
|---|---|---|
| `is_default` | integer | Default-selection flag: 1 = the site's default (the preseason, '3', at capture time: it follows the calendar), 2 = not the default. |
| `key` | character | Match type name (Chinese): 常规赛 regular season, 季后赛 playoffs, 季前赛 preseason, 全明星 all-star, 保级赛 relegation play-off. |
| `value` | character | Match type id as a string ('1' regular season, '2' playoffs, '3' preseason, '4' all-star, '9' relegation); the matchTypeId of every other route. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_pbp` / `cbaPbp`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `bt_textual_format` | character | Second copy of the description; equal to textualFormat on every sampled row (unverified difference). |
| `color` | character | Hex color of the acting team (homeColor or visitingColor). |
| `distance` | character | Unobserved: null in every sample (a shot distance slot). The API has NO shot x/y coordinates. |
| `home_color` | character | Home team color '#RRGGBB'. |
| `home_score` | integer | Home team points after the play. NOT monotone row by row: a substitution row can carry a stale score (2017 game, Q1 0:40); the game's final score is the maximum. |
| `minutes` | integer | Game clock, minutes REMAINING in the period (counts down: 10 or 12 at the start, depending on the era). |
| `player_cn_names` | character | Names (Chinese surnames/short names) of the players in textualFormat, in order of mention (shooter or fouler first, then assister, rebounder or fouled player). 0-3 names. There are NO player ids in the play-by-play. |
| `player_fouls` | character | Unobserved: null in every sample (a player's fouls slot). |
| `player_score` | character | Unobserved: null in every sample (a player's points slot). |
| `quarter_num` | integer | Period of the row (1-4; 5+ would be overtime). Equals the request's quarterNum on every row. |
| `seconds` | integer | Game clock, seconds remaining within the minute. |
| `team_cn_alias1` | character | Unobserved: null in every sample (a team-name slot). |
| `team_cn_alias2` | character | Unobserved: null in every sample (a team-name slot). |
| `team_cn_alias3` | character | Unobserved: null in every sample (a team-name slot). |
| `textual_format` | character | Play description sentence (Chinese) naming the players; the phrase glossary translates every form seen. Team names inside it can be a different era's name than the game header (a 2025-26 text reads 浙江方兴渡队). Sentence forms (\{P\} a player, \{T\} a team): \{T\}队换人，\{P\}换下了\{P\} = \{T\} substitution, \{P\} replaces \{P\}; \{P\}三分跳投不中，\{P\}获得防守篮板 = \{P\} three-point jump shot, misses, \{P\} gets the defensive rebound; \{P\}带球上篮得分 = \{P\} layup (driving), scores; \{P\}两罚，第二罚命中 = \{P\} takes two free throws, free throw 2 made; \{P\}在对方投篮时犯规 (造成了犯规) = \{P\} shooting foul on the opponent's shot (drawn by an unnamed player); \{P\}接到\{P\}的助攻，跳投，三分入网 = \{P\} receives an assist from \{P\}, jump shot, three-pointer made; the full glossary is in cba_glossary.yaml. |
| `type` | integer | Team the play belongs to: 1 = home, 2 = visiting (checked on all 667 rows of two games: color equals homeColor when 1 and visitingColor when 2). See the code table. |
| `visiting_color` | character | Visiting team color '#RRGGBB'. |
| `visitor_score` | integer | Visiting team points after the play (same caveat as homeScore). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_period_scores` / `cbaPeriodScores`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `side` | character | Side of the game the row belongs to: home (the API's host / home block) or away (guest / visiting block). |
| `period` | integer | Period number: 1-4 regulation, 5 and up overtime (the API holds up to seven periods). |
| `points` | integer | Points the side scored IN this period (not cumulative); overtime periods included. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_player_advanced` / `cbaPlayerAdvanced`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `side` | character | Side of the game the row belongs to: home (the API's host / home block) or away (guest / visiting block). |
| `assists_percentage` | numeric | 助攻率 assist rate: the share of teammates' made field goals the player assisted while on the court (site definition: 球员在场时队友受其助攻命中数占所有命中数的比例). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `assists_percentage_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 助攻率 assist rate: the share of teammates' made field goals the player assisted while on the court (site definition: 球员在场时队友受其助攻命中数占所有命中数的比例). Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `assists_percentage_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 助攻率 assist rate: the share of teammates' made field goals the player assisted while on the court (site definition: 球员在场时队友受其助攻命中数占所有命中数的比例). |
| `blocked_percentage` | numeric | 盖帽率 block rate: blocks as a share of the opponent's two-point attempts while the player is on the court (site definition). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `blocked_percentage_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 盖帽率 block rate: blocks as a share of the opponent's two-point attempts while the player is on the court (site definition). Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `blocked_percentage_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 盖帽率 block rate: blocks as a share of the opponent's two-point attempts while the player is on the court (site definition). |
| `cn_alias` | character | Player name (Chinese). |
| `field_goals_at_rim_percentage` | character | At-the-rim (篮下, inside the restricted area 合理冲撞区) field goals as the string 'made/attempted'. Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `field_goals_at_rim_percentage_rank` | character | Unobserved: null in every sample. When filled: color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: At-the-rim (篮下, inside the restricted area 合理冲撞区) field goals as the string 'made/attempted'. |
| `field_goals_at_rim_percentage_sort` | character | Unobserved: null in every sample. When filled: unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: At-the-rim (篮下, inside the restricted area 合理冲撞区) field goals as the string 'made/attempted'. |
| `field_goals_mid_percentage` | character | Mid-range (中距离, two-point shots outside the restricted area) field goals as the string 'made/attempted'. Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `field_goals_mid_percentage_rank` | character | Unobserved: null in every sample. When filled: color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: Mid-range (中距离, two-point shots outside the restricted area) field goals as the string 'made/attempted'. |
| `field_goals_mid_percentage_sort` | character | Unobserved: null in every sample. When filled: unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: Mid-range (中距离, two-point shots outside the restricted area) field goals as the string 'made/attempted'. |
| `game_start` | integer | Starter flag: 1 = started the game. |
| `is_color` | integer | Highlight flag, 1 on every sampled row (unverified meaning; the site uses it to color the row). |
| `number` | character | Jersey number as a string. |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. |
| `player_times` | integer | 0 on every sampled row; meaning unverified (a games-played slot the game route does not fill). |
| `position` | character | Position label (Chinese). Eras differ: coarse 后卫 (guard) / 前锋 (forward) / 中锋 (center) in older seasons, five-way 控球后卫 (point guard) / 得分后卫 (shooting guard) / 小前锋 (small forward) / 大前锋 (power forward) / 中锋 (center) in newer ones; dual positions are joined with '/' (e.g. 小前锋/大前锋). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `rebounds_defensive_percentage` | numeric | 防守篮板率 defensive-rebound rate: the player's defensive rebounds as a share of the defensive rebounds available while they are on the court (site definition). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `rebounds_defensive_percentage_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 防守篮板率 defensive-rebound rate: the player's defensive rebounds as a share of the defensive rebounds available while they are on the court (site definition). Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `rebounds_defensive_percentage_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 防守篮板率 defensive-rebound rate: the player's defensive rebounds as a share of the defensive rebounds available while they are on the court (site definition). |
| `rebounds_offensive_percentage` | numeric | 进攻篮板率 offensive-rebound rate: the player's offensive rebounds as a share of the offensive rebounds available while they are on the court (site definition). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `rebounds_offensive_percentage_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 进攻篮板率 offensive-rebound rate: the player's offensive rebounds as a share of the offensive rebounds available while they are on the court (site definition). Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `rebounds_offensive_percentage_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 进攻篮板率 offensive-rebound rate: the player's offensive rebounds as a share of the offensive rebounds available while they are on the court (site definition). |
| `steals_percentage` | numeric | 抢断率 steal rate: steals as a share of the opponent's possessions while the player is on the court (site definition). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `steals_percentage_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 抢断率 steal rate: steals as a share of the opponent's possessions while the player is on the court (site definition). Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `steals_percentage_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 抢断率 steal rate: steals as a share of the opponent's possessions while the player is on the court (site definition). |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `true_shooting_percentage` | numeric | 真实命中率 true-shooting percentage: scoring efficiency counting field goals and free throws, all attempts converted to two-point attempts (site definition: 球员运动战出手和罚球出手都折算为两分出手时的命中率). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `true_shooting_percentage_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 真实命中率 true-shooting percentage: scoring efficiency counting field goals and free throws, all attempts converted to two-point attempts (site definition: 球员运动战出手和罚球出手都折算为两分出手时的命中率). Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `true_shooting_percentage_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 真实命中率 true-shooting percentage: scoring efficiency counting field goals and free throws, all attempts converted to two-point attempts (site definition: 球员运动战出手和罚球出手都折算为两分出手时的命中率). |
| `turn_share` | numeric | 回合占有率 'possession share': the share of the team's possessions the player ends while on the court (site definition: 球员在场时终结回合占球队总回合的比例). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `turn_share_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 回合占有率 'possession share': the share of the team's possessions the player ends while on the court (site definition: 球员在场时终结回合占球队总回合的比例). Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `turn_share_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 回合占有率 'possession share': the share of the team's possessions the player ends while on the court (site definition: 球员在场时终结回合占球队总回合的比例). |
| `turnovers_percentage` | numeric | 失误率 turnover rate: the share of the player's possession-ending plays that are turnovers (site definition: 球员以失误终结的回合占他所有终结回合的比例). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `turnovers_percentage_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 失误率 turnover rate: the share of the player's possession-ending plays that are turnovers (site definition: 球员以失误终结的回合占他所有终结回合的比例). Null on every row of some eras: the 2017-18 and 2009-10 samples have no Rank values, and the at-rim / mid-range strings are null in 2009-10 and '0/0' strings in 2025-26. |
| `turnovers_percentage_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 失误率 turnover rate: the share of the player's possession-ending plays that are turnovers (site definition: 球员以失误终结的回合占他所有终结回合的比例). |
| `type` | integer | Side flag: 0 on every home row, 1 on every visiting row (differs from best_quota, where the visiting side is 2). |
| `up_time` | integer | Time on court in SECONDS (1692 = 28:12). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_player_base` / `cbaPlayerBase`

| col_name | type | description |
|---|---|---|
| `age` | integer | Age in years in that season. |
| `assists` | numeric | Assists per game when countRanger is 1. A number (the API sends it as display text). |
| `birth_date` | character | Date of birth 'YYYY-MM-DD' (a public player bio field; midnight-suffixed 'YYYY-MM-DD 00:00:00' on player-base-list). |
| `blocked` | numeric | Blocks per game when countRanger is 1. A number (the API sends it as display text). |
| `cn_alias` | character | Player name (Chinese). Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `field_goals` | numeric | Field goals made per game when countRanger is 1. A number (the API sends it as display text). |
| `field_goals_at_rim_attempted` | numeric | At-the-rim (inside the restricted area) field goals attempted in the season (total), a float. |
| `field_goals_at_rim_made` | numeric | At-the-rim field goals made in the season (total), a float. |
| `field_goals_attempted` | numeric | Field goals attempted per game when countRanger is 1. A number (the API sends it as display text). |
| `field_goals_mid_range_attempted` | numeric | Mid-range (two-point shots outside the restricted area) field goals attempted in the season (total), a float. |
| `field_goals_mid_range_made` | numeric | Mid-range field goals made in the season (total), a float. |
| `field_goals_percentage` | numeric | Field-goal percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `field_goals_percentage_sort` | numeric | Field-goal percentage as a FRACTION 0-1 for sorting. |
| `fouls` | numeric | Personal fouls per game when countRanger is 1. A number (the API sends it as display text). |
| `fouls_defensive` | numeric | Defensive personal fouls in the season (total), a float. |
| `free_throws` | numeric | Free throws made per game when countRanger is 1. A number (the API sends it as display text). |
| `free_throws_attempted` | numeric | Free throws attempted per game when countRanger is 1. A number (the API sends it as display text). |
| `free_throws_percentage` | numeric | Free-throw percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `free_throws_percentage_sort` | numeric | Free-throw percentage as a FRACTION 0-1 for sorting. |
| `game_start_num` | integer | Games started (首发). |
| `minutes` | numeric | Minutes: per game; a whole-season total integer on the offensive/defensive/shot lists (827). A number (the API sends it as display text). |
| `nationality` | character | Nationality (Chinese country name; see the nationality code table for every value seen and its English name). Chinese country names seen: 中国 = China; 美国 = United States; 加拿大 = Canada; 法国 = France; 中国台湾 = Chinese Taipei; 伊朗 = Iran; 尼日利亚 = Nigeria; 约旦 = Jordan. |
| `number` | character | Jersey number as a string. |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. |
| `player_times` | numeric | Games played (场数), a float (39.0). |
| `player_times2` | character | Unobserved: null in every sample. |
| `points` | numeric | Points per game when countRanger is 1 (the request value); other countRanger values change the unit (2 total, 3 per 36 minutes, 4 per 100 possessions). A number (the API sends it as display text). |
| `position` | character | Position label (Chinese). Eras differ: coarse 后卫 (guard) / 前锋 (forward) / 中锋 (center) in older seasons, five-way 控球后卫 (point guard) / 得分后卫 (shooting guard) / 小前锋 (small forward) / 大前锋 (power forward) / 中锋 (center) in newer ones; dual positions are joined with '/' (e.g. 小前锋/大前锋). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `position_num` | numeric | Position as a number 1-5 (1 point guard, 2 shooting guard, 3 small forward, 4 power forward, 5 center); a fraction such as 4.5 averages a dual position; typed as float. |
| `rank_sort` | character | Unobserved: null in every sample. |
| `rebounds` | numeric | Total rebounds per game when countRanger is 1. A number (the API sends it as display text). |
| `rebounds_defensive` | numeric | Defensive rebounds per game when countRanger is 1. A number (the API sends it as display text). |
| `rebounds_offensive` | numeric | Offensive rebounds per game when countRanger is 1. A number (the API sends it as display text). |
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. |
| `seconds` | numeric | Seconds: per-game average; a whole-season total integer elsewhere. A number (the API sends it as display text). |
| `steals` | numeric | Steals per game when countRanger is 1. A number (the API sends it as display text). |
| `team_cn_alias` | character | Team short name (Chinese) in that season. Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `three_point_attempted` | numeric | Three-pointers attempted per game when countRanger is 1. A number (the API sends it as display text). |
| `three_point_goals` | numeric | Three-pointers made per game when countRanger is 1. A number (the API sends it as display text). |
| `three_point_percentage` | numeric | Three-point percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `three_point_percentage_sort` | numeric | Three-point percentage as a FRACTION 0-1 for sorting. |
| `turnovers` | numeric | Turnovers per game when countRanger is 1. A number (the API sends it as display text). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_player_box` / `cbaPlayerBox`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `side` | character | Side of the game the row belongs to: home (the API's host / home block) or away (guest / visiting block). |
| `assists` | integer | Assists in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `blocked` | integer | Blocks in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `cn_alias` | character | Player name (Chinese). The team row reads 团队篮板/失误 = 'team rebounds / turnovers' (rebounds and turnovers not credited to a player; that row does not exist in the 2009-10 sample). |
| `field_goals` | integer | Field goals made in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `field_goals_attempted` | integer | Field goals attempted in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `field_goals_percentage` | numeric | Field-goal percentage as a FRACTION 0-1 (0.308), null when no attempt (0/0) as well as on the team row. |
| `fouls` | integer | Personal fouls in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `free_throws` | integer | Free throws made in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `free_throws_attempted` | integer | Free throws attempted in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `free_throws_percentage` | numeric | Free-throw percentage as a FRACTION 0-1, null on the team row. |
| `game_start` | integer | Starter flag: 1 = started the game. Null on the team row. |
| `number` | character | Jersey number as a string. Null on the team row. |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. Null on the team row. |
| `plus_minus` | integer | Plus-minus while on court. Null on the team row and on every row of the 2009-10 sample (not tracked then). |
| `points` | integer | Points in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `rebounds` | integer | Total rebounds in this game (integer). The team row carries the team's own total here. |
| `rebounds_defensive` | integer | Defensive rebounds in this game (integer). The team row carries the team's own total here. |
| `rebounds_offensive` | integer | Offensive rebounds in this game (integer). The team row carries the team's own total here. |
| `steals` | integer | Steals in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `three_point_attempted` | integer | Three-pointers attempted in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `three_point_goals` | integer | Three-pointers made in this game (integer). Null on the team row (the 团队篮板/失误 rebounds/turnovers row). |
| `three_point_percentage` | numeric | Three-point percentage as a FRACTION 0-1, null on the team row. |
| `turnovers` | integer | Turnovers in this game (integer). The team row carries the team's own total here. |
| `up_time` | integer | Time on court in SECONDS (1692 = 28:12). Null on the team row. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_player_defensive` / `cbaPlayerDefensive`

| col_name | type | description |
|---|---|---|
| `age` | integer | Age in years in that season. |
| `blocked_rate` | numeric | 盖帽率 block rate (site definition, as blockedPercentage). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `blocked_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 盖帽率 block rate (site definition, as blockedPercentage). |
| `blocked_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 盖帽率 block rate (site definition, as blockedPercentage). |
| `first_position` | character | Primary position label (Chinese; see position for the label set). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `fouls_rate` | numeric | 犯规率 foul rate: defensive fouls per 100 possessions (site definition: 每百回合防守犯规数). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `fouls_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 犯规率 foul rate: defensive fouls per 100 possessions (site definition: 每百回合防守犯规数). |
| `fouls_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 犯规率 foul rate: defensive fouls per 100 possessions (site definition: 每百回合防守犯规数). |
| `is_color` | integer | Highlight flag, 1 or 2 (unverified meaning; the site uses it to color the row). |
| `minutes` | integer | Minutes played in the season (whole-season total, integer; cba_player_base gives the per-game average). |
| `nationality` | character | Nationality (Chinese country name; see the nationality code table for every value seen and its English name). Chinese country names seen: 中国 = China; 美国 = United States; 加拿大 = Canada; 法国 = France; 中国台湾 = Chinese Taipei; 伊朗 = Iran; 尼日利亚 = Nigeria; 约旦 = Jordan. |
| `number` | character | Jersey number as a string. |
| `play_times` | integer | Games played (场数), integer. |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. |
| `player_name` | character | Player name (Chinese). |
| `position` | character | Position label (Chinese). Eras differ: coarse 后卫 (guard) / 前锋 (forward) / 中锋 (center) in older seasons, five-way 控球后卫 (point guard) / 得分后卫 (shooting guard) / 小前锋 (small forward) / 大前锋 (power forward) / 中锋 (center) in newer ones; dual positions are joined with '/' (e.g. 小前锋/大前锋). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `position_num` | numeric | Position as a number 1-5 (1 point guard, 2 shooting guard, 3 small forward, 4 power forward, 5 center); a fraction such as 4.5 averages a dual position; typed as float. |
| `rank` | character | Unobserved: null in every sample (a row-rank slot; the site numbers rows itself). |
| `rebounds_defensive_rate` | numeric | 防守篮板率 defensive-rebound rate (site definition, as reboundsDefensivePercentage). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `rebounds_defensive_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 防守篮板率 defensive-rebound rate (site definition, as reboundsDefensivePercentage). |
| `rebounds_defensive_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 防守篮板率 defensive-rebound rate (site definition, as reboundsDefensivePercentage). |
| `rebounds_offensive_rate` | numeric | 进攻篮板率 offensive-rebound rate (site definition, as reboundsOffensivePercentage). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `rebounds_offensive_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 进攻篮板率 offensive-rebound rate (site definition, as reboundsOffensivePercentage). |
| `rebounds_offensive_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 进攻篮板率 offensive-rebound rate (site definition, as reboundsOffensivePercentage). |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. |
| `seconds` | integer | Seconds played in the season (whole-season total, integer; cba_player_base gives the per-game average). |
| `steals_rate` | numeric | 抢断率 steal rate (site definition, as stealsPercentage). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `steals_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 抢断率 steal rate (site definition, as stealsPercentage). |
| `steals_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 抢断率 steal rate (site definition, as stealsPercentage). |
| `team_cn_alias` | character | Team short name (Chinese) in that season. |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_player_extras` / `cbaPlayerExtras`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `side` | character | Side of the game the row belongs to: home (the API's host / home block) or away (guest / visiting block). |
| `cn_alias` | character | Player name (Chinese). |
| `dunks_points` | integer | 扣篮得分 points scored on dunks. |
| `fast_break_points` | integer | 快攻得分 fast-break points scored by the player. |
| `field_goals_at_rim_made` | integer | 油漆区得分 points scored in the paint (the site's own column title). The field name says 'made' but the value is a POINTS count: it exceeds field goals made for 15 of 65 sampled players (e.g. 10 against 9 field goals made, 28 points). |
| `game_start` | integer | Starter flag: 1 = started the game. |
| `number` | character | Jersey number as a string. |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. |
| `up_time` | integer | Time on court in SECONDS. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_player_offensive` / `cbaPlayerOffensive`

| col_name | type | description |
|---|---|---|
| `age` | integer | Age in years in that season. |
| `assists` | integer | Assists in the season (total, integer). |
| `assists_rate` | numeric | 助攻率 assist rate (site definition, as assistsPercentage). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `assists_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 助攻率 assist rate (site definition, as assistsPercentage). |
| `assists_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 助攻率 assist rate (site definition, as assistsPercentage). |
| `assists_round_rate` | numeric | 助攻率/回合占有率 assist rate divided by possession share (site definition: 球员助攻率和回合占有率的比值). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `assists_round_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 助攻率/回合占有率 assist rate divided by possession share (site definition: 球员助攻率和回合占有率的比值). |
| `assists_round_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 助攻率/回合占有率 assist rate divided by possession share (site definition: 球员助攻率和回合占有率的比值). |
| `birth_date` | character | Date of birth 'YYYY-MM-DD' (a public player bio field; midnight-suffixed 'YYYY-MM-DD 00:00:00' on player-base-list). |
| `field_goals_attempted` | integer | Field goals attempted in the season (total, integer). |
| `first_position` | character | Primary position label (Chinese; see position for the label set). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `free_throws` | integer | Free throws made in the season (total, integer). |
| `is_color` | integer | Highlight flag, 1 or 2 (unverified meaning). |
| `minutes` | integer | Minutes played in the season (whole-season total, integer; cba_player_base gives the per-game average). |
| `nationality` | character | Nationality (Chinese country name; see the nationality code table for every value seen and its English name). Chinese country names seen: 中国 = China; 美国 = United States; 加拿大 = Canada; 法国 = France; 中国台湾 = Chinese Taipei; 伊朗 = Iran; 尼日利亚 = Nigeria; 约旦 = Jordan. |
| `number` | character | Jersey number as a string. |
| `play_times` | integer | Games played (场数), integer. |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. |
| `player_name` | character | Player name (Chinese). |
| `position` | character | Position label (Chinese). Eras differ: coarse 后卫 (guard) / 前锋 (forward) / 中锋 (center) in older seasons, five-way 控球后卫 (point guard) / 得分后卫 (shooting guard) / 小前锋 (small forward) / 大前锋 (power forward) / 中锋 (center) in newer ones; dual positions are joined with '/' (e.g. 小前锋/大前锋). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `position_num` | numeric | Position as a number 1-5 (1 point guard, 2 shooting guard, 3 small forward, 4 power forward, 5 center); a fraction such as 4.5 averages a dual position; typed as float. |
| `rank` | character | Unobserved: null in every sample (a row-rank slot; the site numbers rows itself). |
| `real_rate` | numeric | 真实命中率 true-shooting percentage (site definition, as trueShootingPercentage). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `real_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 真实命中率 true-shooting percentage (site definition, as trueShootingPercentage). |
| `real_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 真实命中率 true-shooting percentage (site definition, as trueShootingPercentage). |
| `round_rate` | numeric | 回合占有率 'possession share': the share of the team's possessions the player ends while on the court (site definition). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `round_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 回合占有率 'possession share': the share of the team's possessions the player ends while on the court (site definition). |
| `round_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 回合占有率 'possession share': the share of the team's possessions the player ends while on the court (site definition). |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. |
| `seconds` | integer | Seconds played in the season (whole-season total, integer; cba_player_base gives the per-game average). |
| `team_cn_alias` | character | Team short name (Chinese) in that season. |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `turnovers` | integer | Turnovers in the season (total, integer). |
| `turnovers_rate` | numeric | 失误率 turnover rate: for a player, the share of their possession-ending plays that are turnovers; for a team, the share of the team's possessions ending in a turnover (site definitions). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `turnovers_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 失误率 turnover rate: for a player, the share of their possession-ending plays that are turnovers; for a team, the share of the team's possessions ending in a turnover (site definitions). |
| `turnovers_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 失误率 turnover rate: for a player, the share of their possession-ending plays that are turnovers; for a team, the share of the team's possessions ending in a turnover (site definitions). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_player_shots` / `cbaPlayerShots`

| col_name | type | description |
|---|---|---|
| `age` | integer | Age in years in that season. |
| `at_rim_made_rate` | numeric | 篮下频率 at-rim frequency: restricted-area attempts per 100 possessions (site definition: 每百回合合理冲撞区内的出手数). A number (the API sends it as display text). |
| `at_rim_made_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 篮下频率 at-rim frequency: restricted-area attempts per 100 possessions (site definition: 每百回合合理冲撞区内的出手数). |
| `at_rim_made_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 篮下频率 at-rim frequency: restricted-area attempts per 100 possessions (site definition: 每百回合合理冲撞区内的出手数). |
| `first_position` | character | Primary position label (Chinese; see position for the label set). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `free_rate` | numeric | 罚球频率 free-throw frequency: free-throw attempts per 100 possessions (site definition). A number (the API sends it as display text). |
| `free_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 罚球频率 free-throw frequency: free-throw attempts per 100 possessions (site definition). |
| `free_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 罚球频率 free-throw frequency: free-throw attempts per 100 possessions (site definition). |
| `hit_at_rim_made_rate` | numeric | 篮下命中率 at-rim shooting percentage: restricted-area field-goal percentage (site definition). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `hit_at_rim_made_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 篮下命中率 at-rim shooting percentage: restricted-area field-goal percentage (site definition). |
| `hit_at_rim_made_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 篮下命中率 at-rim shooting percentage: restricted-area field-goal percentage (site definition). |
| `hit_free_rate` | numeric | 罚球命中率 free-throw percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `hit_free_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 罚球命中率 free-throw percentage. |
| `hit_free_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 罚球命中率 free-throw percentage. |
| `hit_middle_rate` | numeric | 中距离命中率 mid-range shooting percentage: percentage on two-point attempts outside the restricted area (site definition). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `hit_middle_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 中距离命中率 mid-range shooting percentage: percentage on two-point attempts outside the restricted area (site definition). |
| `hit_middle_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 中距离命中率 mid-range shooting percentage: percentage on two-point attempts outside the restricted area (site definition). |
| `hit_rate` | numeric | 有效命中率 effective field-goal percentage: all field-goal attempts converted to two-point attempts (site definition: 球员所有运动战出手都折算为两分出手时的命中率). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `hit_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 有效命中率 effective field-goal percentage: all field-goal attempts converted to two-point attempts (site definition: 球员所有运动战出手都折算为两分出手时的命中率). |
| `hit_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 有效命中率 effective field-goal percentage: all field-goal attempts converted to two-point attempts (site definition: 球员所有运动战出手都折算为两分出手时的命中率). |
| `hit_three_rate` | numeric | 三分命中率 three-point shooting percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `hit_three_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 三分命中率 three-point shooting percentage. |
| `hit_three_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 三分命中率 three-point shooting percentage. |
| `is_color` | integer | Highlight flag, 1 or 2 (unverified meaning; the site uses it to color the row). |
| `middle_rate` | numeric | 中距离频率 mid-range frequency: two-point attempts outside the restricted area per 100 possessions (site definition). A number (the API sends it as display text). |
| `middle_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 中距离频率 mid-range frequency: two-point attempts outside the restricted area per 100 possessions (site definition). |
| `middle_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 中距离频率 mid-range frequency: two-point attempts outside the restricted area per 100 possessions (site definition). |
| `minutes` | integer | Minutes played in the season (whole-season total, integer; cba_player_base gives the per-game average). |
| `nationality` | character | Nationality (Chinese country name; see the nationality code table for every value seen and its English name). Chinese country names seen: 中国 = China; 美国 = United States; 加拿大 = Canada; 法国 = France; 中国台湾 = Chinese Taipei; 伊朗 = Iran; 尼日利亚 = Nigeria; 约旦 = Jordan. |
| `number` | character | Jersey number as a string. |
| `play_times` | integer | Games played (场数), integer. |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. |
| `player_name` | character | Player name (Chinese). |
| `position` | character | Position label (Chinese). Eras differ: coarse 后卫 (guard) / 前锋 (forward) / 中锋 (center) in older seasons, five-way 控球后卫 (point guard) / 得分后卫 (shooting guard) / 小前锋 (small forward) / 大前锋 (power forward) / 中锋 (center) in newer ones; dual positions are joined with '/' (e.g. 小前锋/大前锋). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `position_num` | numeric | Position as a number 1-5 (1 point guard, 2 shooting guard, 3 small forward, 4 power forward, 5 center); a fraction such as 4.5 averages a dual position; typed as float. |
| `rank` | character | Unobserved: null in every sample (a row-rank slot; the site numbers rows itself). |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. |
| `seconds` | integer | Seconds played in the season (whole-season total, integer; cba_player_base gives the per-game average). |
| `team_cn_alias` | character | Team short name (Chinese) in that season. |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `three_rate` | numeric | 三分频率 three-point frequency: three-point attempts per 100 possessions (site definition). A number (the API sends it as display text). |
| `three_rate_rank` | numeric | Color rank for the metric, a fraction 0-1 (1 = best, inverted for 'bad' statistics such as turnovers) that the site uses to color the cell (inferred from the sample values; the base population is not documented). Metric: 三分频率 three-point frequency: three-point attempts per 100 possessions (site definition). |
| `three_rate_sort` | numeric | Unformatted numeric value behind the formatted string of the same metric (a fraction 0-1 for percentages), used by the site to sort the table. Metric: 三分频率 three-point frequency: three-point attempts per 100 possessions (site definition). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_report_status` / `cbaReportStatus`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `is_report` | logical | True when the game report page exists (equals schedules/day isReport == 1 in every sample). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_rosters` / `cbaRosters`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `side` | character | Side of the game the row belongs to: home (the API's host / home block) or away (guest / visiting block). |
| `age` | integer | Age in years as registered (0 on every sampled row: not maintained). |
| `birth_date` | character | Date of birth 'YYYY-MM-DD'. A public player bio field of the roster (kept; officials' and coaches' dates would be redacted by the capture). |
| `body_data` | character | JSON string of physical-testing results as the league stores it (wingspan, standing reach, vertical reach, hand size); null where not tested. |
| `cn_alias` | character | Player short name (Chinese). |
| `cn_alias_show` | character | Display name (Chinese); '---' for a placeholder row. |
| `cn_name` | character | Player full name (Chinese; may include a first-name form for foreigners). |
| `created_date` | character | Audit field: row creation time 'YYYY-MM-DD HH:MM:SS'. |
| `first_name` | character | Given name in Latin letters as registered, in capitals (e.g. 'CAI S.L.S.'). |
| `height` | integer | Height in cm (integer). |
| `id` | integer | Internal row id of the (player, team, season) registration, a 19-digit integer beyond 2^53: read it as a string/int64, never as a JS number. Not the playerId. |
| `is_captain` | logical | Team captain flag (false on every sampled row). |
| `is_delete` | logical | Soft-delete flag (false on every sampled row). |
| `is_injury` | logical | Injury flag (false on every sampled row). |
| `is_three` | integer | Flag, 2 on every sampled row; meaning unverified. |
| `last_modified_date` | character | Audit field: last modification time; null on rows never modified. |
| `last_name` | character | Family name in Latin letters; '' when none, and null on some older rows. |
| `match_type_id` | integer | Match type id (1 = regular season) of the registration. |
| `nationality` | character | Nationality (Chinese country name; see the nationality code table for every value seen and its English name). Chinese country names seen: 中国 = China; 美国 = United States; 加拿大 = Canada; 法国 = France; 中国台湾 = Chinese Taipei; 伊朗 = Iran; 尼日利亚 = Nigeria; 约旦 = Jordan. |
| `number` | character | Jersey number as a string. |
| `player_cba_id` | integer | A registration id from the league's own system (e.g. 502672); 0 when unset (27 of 101 sampled rows). Not the playerId (unverified beyond that). |
| `player_id` | integer | playerId (key space: CBA persons, stable across seasons and clubs; 3-9 digits, older players have short ids (393433) and newer ones 100xxxxxx). Joins the player box routes, the season player lists and getPlayersByScheduleId. Not a team id. |
| `player_pic` | character | Absolute URL of the player's photo; null when there is none. |
| `position` | character | Position code as registered: SG, SF, PG, PF, C and their '/' pairs, or the coarse G (guard) / F (forward) on older rows (see positionDescription). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `position_description` | character | Position label (Chinese). Eras differ: coarse 后卫 (guard) / 前锋 (forward) / 中锋 (center) in older seasons, five-way 控球后卫 (point guard) / 得分后卫 (shooting guard) / 小前锋 (small forward) / 大前锋 (power forward) / 中锋 (center) in newer ones; dual positions are joined with '/' (e.g. 小前锋/大前锋). Label glosses: C = 中锋; C/PF = 中锋/大前锋; F = 前锋; G = 后卫; PF = 大前锋; PF/C = 大前锋/中锋; PF/SF = 大前锋/小前锋; PG = 控球后卫; PG/SG = 控球后卫/得分后卫; SF = 小前锋; SF/PF = 小前锋/大前锋; SF/SG = 小前锋/得分后卫; SG = 得分后卫; SG/PG = 得分后卫/控球后卫; SG/SF = 得分后卫/小前锋; 中锋 = 中锋; 中锋/大前锋 = 中锋/大前锋; 前锋 = 前锋; 后卫 = 后卫; 大前锋 = 大前锋; 大前锋/中锋 = 大前锋/中锋; 大前锋/小前锋 = 大前锋/小前锋; 小前锋 = 小前锋; 小前锋/大前锋 = 小前锋/大前锋; 小前锋/得分后卫 = 小前锋/得分后卫; 得分后卫 = 得分后卫; 控球后卫 = 控球后卫; 控球后卫/得分后卫 = 控球后卫/得分后卫. |
| `position_string` | character | Unobserved: null in every sample. |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. |
| `season_id` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. Same value as season. |
| `season_name` | character | Unobserved: null in every sample. |
| `season_year` | character | Unobserved: null in every sample. |
| `team_cba_id` | integer | teamId again as an integer (29128); meaning unverified beyond equaling team_id in the sample. |
| `team_cn_alias` | character | Team short name (Chinese) in that season. |
| `team_cn_name` | character | Team full legal name (Chinese), e.g. 浙江广厦雄狮俱乐部浙商证券篮球队 'Zhejiang Guangsha Lions Club Zheshang Securities basketball team'. |
| `team_en_alias` | character | Team code or English city name as registered: a three-letter code on recent rows ('ZGL', 'SBW'), an English city name on older ones ('Guangdong', 'Sichuan'), '' when none. |
| `team_en_name` | character | Team English name as the league registers it (the sample reads 'GUANG SHA'). |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `weight` | integer | Weight in kg (integer). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_schedule_day` / `cbaScheduleDay`

| col_name | type | description |
|---|---|---|
| `home_team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `home_team_logo` | character | Absolute URL of the home team logo (300x300 png). |
| `home_team_lose` | integer | Home team's cumulative losses after this game. An integer (the API sends it as digit text). |
| `home_team_name` | character | Home team name (Chinese) as of the game's season; changes with the sponsor. Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `home_team_score` | integer | Home team final points (a game not yet played has no score; a scheduled 2026-27 game outside the samples showed null). |
| `home_team_win` | integer | Home team's cumulative wins after this game in the match type. An integer (the API sends it as digit text). |
| `is_events` | integer | Play-by-play flag: 1 = play-by-play exists (2017-18 and later in the samples), 2 = none (the 2009-10 sample answers empty pages). |
| `is_report` | integer | Game-report flag: 1 = a game report page exists (every sample). |
| `match_order` | integer | Sequence number of the game within its season and match type (1-based). |
| `match_type_id` | integer | Match type id (1 regular season, 2 playoffs, 3 preseason, 4 all-star, 9 relegation; see getMatchType). |
| `minutes` | integer | Regulation length of the game in minutes: 40 (4 x 10) in the 2025-26 sample, 48 (4 x 12) in the 2009-10 and 2017-18 samples. |
| `quarter` | integer | Number of periods played (4 = no overtime; 5 and up would be overtime periods). |
| `round` | integer | Round number within the match type (1-based). |
| `round_desc` | character | Unobserved: null in every sample, so no meaning is claimed beyond its name (round description). |
| `schedule_id` | integer | CBA game id (key space: CBA games, ONE global 9-digit sequence 100xxxxxx across seasons and match types; the \{scheduleId\} of every game route). Stamped by the runtime from the request; null on a body parsed without it. |
| `schedule_num` | integer | Unobserved: null in every sample on this route (the game count is filled on schedules/month). Typed Int64 like the family's other routes. |
| `schedule_time` | character | Tip-off as 'YYYY-MM-DD HH:MM:SS' (China local time, no zone). |
| `schedule_type_name` | character | Round label (Chinese), e.g. 常规赛第1轮 = regular season, round 1. |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. |
| `seconds` | numeric | Unobserved: null in every sample (the clock seconds of a live game, by its name). Typed Float64 like the family's other routes. |
| `status` | integer | Game status: 4 = finished (every sampled game). 1 = not started and 2 = in progress are inferred from the site's polling logic; 3 is unobserved. See the code table. |
| `visiting_team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `visiting_team_logo` | character | Absolute URL of the visiting team logo (300x300 png). |
| `visiting_team_lose` | integer | Visiting team's cumulative losses after this game. An integer (the API sends it as digit text). |
| `visiting_team_name` | character | Visiting team name (Chinese) as of the game's season; changes with the sponsor. Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `visiting_team_score` | integer | Visiting team final points. |
| `visiting_team_win` | integer | Visiting team's cumulative wins after this game. An integer (the API sends it as digit text). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_schedule_month` / `cbaScheduleMonth`

| col_name | type | description |
|---|---|---|
| `schedule_num` | integer | Number of games scheduled on that day (0 = none). |
| `schedule_time` | character | The day as 'YYYY-MM-DD 00:00:00' (China local time, no zone); one row per calendar day of the month. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_seasons` / `cbaSeasons`

| col_name | type | description |
|---|---|---|
| `is_default` | integer | Default-selection flag: 1 = the site's default season (exactly one row: the season in progress or next), 2 = not the default. |
| `key` | character | Season label 'YYYY-YYYY' (START year - END year), e.g. '2025-2026'; the sdv season key is the second year. The list runs from the upcoming season (2026-2027, 32 rows) down to 1995-1996 with no gap. |
| `value` | character | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. String of digits ('2025'); the value every season parameter takes. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_team_basic` / `cbaTeamBasic`

| col_name | type | description |
|---|---|---|
| `assists` | numeric | Assists, formatted by statisticalDimension. A number (the API sends it as display text). |
| `blocked` | numeric | Blocks, formatted by statisticalDimension. A number (the API sends it as display text). |
| `cba_rank` | character | Unobserved: null in every sample (a league-rank slot). |
| `field_goals` | numeric | Field goals made, formatted by statisticalDimension. A number (the API sends it as display text). |
| `field_goals_attempted` | numeric | Field goals attempted, formatted by statisticalDimension. A number (the API sends it as display text). |
| `field_goals_percentage_rate` | numeric | Field-goal percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'). |
| `fouls` | numeric | Personal fouls, formatted by statisticalDimension. A number (the API sends it as display text). |
| `free_throws` | numeric | Free throws made, formatted by statisticalDimension. A number (the API sends it as display text). |
| `free_throws_attempted` | numeric | Free throws attempted, formatted by statisticalDimension. A number (the API sends it as display text). |
| `free_throws_percentage_rate` | numeric | Free-throw percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'). |
| `losses_number` | integer | Losses (负场). (as the API names it) |
| `points` | numeric | Points, formatted by statisticalDimension (1 per-game average, 2 season total, 3 and 4 per 100 possessions: both give the same values, 120.1 = boutPoints). A number (the API sends it as display text). |
| `real_player_times` | integer | Games counted for the averages (实际场数 by its name); equals scheduleNumber in the sample except in short seasons (unverified). |
| `rebounds` | numeric | Total rebounds, formatted by statisticalDimension. A number (the API sends it as display text). |
| `rebounds_defensive` | numeric | Defensive rebounds, formatted by statisticalDimension. A number (the API sends it as display text). |
| `rebounds_offensive` | numeric | Offensive rebounds, formatted by statisticalDimension. A number (the API sends it as display text). |
| `round` | numeric | Possessions in the season (回合数) as a float (4074.09); identical for statisticalDimension 1-4. |
| `schedule_number` | integer | Games played in that season and match type (场数). |
| `schedule_season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. One row per season of the team. |
| `season` | character | Season label 'YYYY-YYYY' as a string ('2024-2025' = start year - end year; the sdv END year is the second one); scheduleSeason is the numeric START year. |
| `steals` | numeric | Steals, formatted by statisticalDimension. A number (the API sends it as display text). |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `team_name` | character | Team name (Chinese) in that season; changes with the sponsor (the sampled team 29128 has 9 different names across 20 seasons). Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `three_point_attempted` | numeric | Three-pointers attempted, formatted by statisticalDimension. A number (the API sends it as display text). |
| `three_point_goals` | numeric | Three-pointers made, formatted by statisticalDimension. A number (the API sends it as display text). |
| `three_point_percentage_rate` | numeric | Three-point percentage. A FRACTION 0-1 (the API sends a percent string such as '39.4%'). |
| `time` | numeric | Team minutes per game (statisticalDimension 1) or in total (2). A number (the API sends it as display text). |
| `turnovers` | numeric | Turnovers, formatted by statisticalDimension. A number (the API sends it as display text). |
| `win_number` | integer | Wins (胜场). (as the API names it) |
| `win_rate` | numeric | Win rate (胜率). A FRACTION 0-1 (the API sends a percent string such as '39.4%'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_team_counts` / `cbaTeamCounts`

| col_name | type | description |
|---|---|---|
| `key` | character | Match type id as a string ('1' regular season, '2' playoffs); see getMatchType. |
| `value` | integer | Number of teams in that match type in the requested season (inferred: 20 for key '1' in 2025, equal to the 2025 getTeam list length; the playoff count is smaller). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_team_four` / `cbaTeamFour`

| col_name | type | description |
|---|---|---|
| `effective_hit_rate` | numeric | 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `effective_hit_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `effective_hit_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `effective_hit_sort` | numeric | Unformatted fraction 0-1 behind effectiveHitRate. |
| `field_goals` | integer | Field goals made in the season (sum). |
| `field_goals_attempted` | integer | Field goals attempted in the season (sum). |
| `free_throw_rate` | numeric | 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `free_throw_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `free_throw_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `free_throw_sort` | numeric | Unformatted fraction 0-1 behind freeThrowRate. |
| `free_throws` | integer | Free throws made in the season (sum). |
| `loss_average` | numeric | League-average losses; 0.0 in every sample. |
| `loss_num` | integer | Losses in that season. |
| `offensive_rebound_rate` | numeric | 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `offensive_rebound_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `offensive_rebound_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `offensive_rebound_sort` | numeric | Unformatted fraction 0-1 behind offensiveReboundRate. |
| `other_effective_hit_rate` | numeric | The same measure for the team's OPPONENTS (the site's 'other' block): 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `other_effective_hit_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `other_effective_hit_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 有效命中率 effective field-goal percentage, in PERCENT as a number (53.6 = 53.6%) (site definition: 球队所有运动战出手都折算为两分出手时的命中率). |
| `other_effective_hit_sort` | numeric | Unformatted fraction 0-1 behind otherEffectiveHitRate. |
| `other_field_goals` | integer | Field goals made by the team's opponents (sum). |
| `other_field_goals_attempted` | integer | Field goals attempted by the opponents (sum). |
| `other_free_throw_rate` | numeric | The same measure for the team's OPPONENTS (the site's 'other' block): 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `other_free_throw_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `other_free_throw_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 罚球率 free-throw rate: free throws made relative to field-goal attempts, in percent as a number (site definition: 球队罚球命中数和运动战出手数的比值). |
| `other_free_throw_sort` | numeric | Unformatted fraction 0-1 behind otherFreeThrowRate. |
| `other_free_throws` | integer | Free throws made by the opponents (sum). |
| `other_offensive_rebound_rate` | numeric | The same measure for the team's OPPONENTS (the site's 'other' block): 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `other_offensive_rebound_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `other_offensive_rebound_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 进攻篮板率 offensive-rebound rate: the team's offensive rebounds as a share of all offensive-rebound chances, in percent as a number (site definition). |
| `other_offensive_rebound_sort` | numeric | Unformatted fraction 0-1 behind otherOffensiveReboundRate. |
| `other_points_hundred_round` | numeric | 百回合失分 points allowed per 100 possessions (defensive rating): the opponents' points per 100 possessions. |
| `other_points_hundred_round_average` | numeric | League average of the metric. Metric: 百回合失分 points allowed per 100 possessions (defensive rating): the opponents' points per 100 possessions. |
| `other_points_hundred_round_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 百回合失分 points allowed per 100 possessions (defensive rating): the opponents' points per 100 possessions. |
| `other_rebounds_defensive` | integer | Defensive rebounds by the opponents (sum). |
| `other_rebounds_offensive` | integer | Offensive rebounds by the opponents (sum). |
| `other_three_point_goals` | integer | Three-pointers made by the opponents (sum). |
| `other_turnovers` | integer | Turnovers by the opponents (sum). |
| `other_turnovers_rate` | numeric | The same measure for the team's OPPONENTS (the site's 'other' block): 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `other_turnovers_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `other_turnovers_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: The same measure for the team's OPPONENTS (the site's 'other' block): 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `other_turnovers_sort` | numeric | Unformatted fraction 0-1 behind otherTurnoversRate. |
| `other_win_points_hundred_round` | numeric | Net points per 100 possessions as seen from the opponents' side (the site's 'other' block). |
| `points_hundred_round` | numeric | 百回合得分 points scored per 100 possessions (offensive rating). |
| `points_hundred_round_average` | numeric | League average of the metric. Metric: 百回合得分 points scored per 100 possessions (offensive rating). |
| `points_hundred_round_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 百回合得分 points scored per 100 possessions (offensive rating). |
| `rhythm` | numeric | 节奏 pace: possessions per 48 minutes (site definition: 每48分钟回合数). A number (the API sends it as display text). |
| `rhythm_num` | numeric | Unobserved: null in every sample (a numeric form of the pace; the schedule-four-elements route fills it). Typed Float64 like the family's other routes. |
| `rhythm_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 节奏 pace: possessions per 48 minutes (site definition: 每48分钟回合数). |
| `round` | numeric | Possessions in the season (回合数), a float such as 2606.36. |
| `round_jingque` | numeric | Possessions in the season computed 'precisely' (精确回合数 by its name); equals round in the sample (unverified difference). |
| `schedule_season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. One row per season of the team. |
| `season` | integer | Season of the row ('2025' = the START year of 2025-26; sdv END year = value + 1); equals scheduleSeason. An integer (the API sends it as digit text). |
| `self_rebounds_defensive` | integer | Defensive rebounds by the team in the season (sum). |
| `self_rebounds_offensive` | integer | Offensive rebounds by the team in the season (sum). |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `team_name` | character | Team name (Chinese) in that season; changes with the sponsor. Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `three_point_goals` | integer | Three-pointers made in the season (sum). |
| `total_minute` | integer | Team minutes played in the season (sum, 1440 = 30 games x 48). |
| `total_other_points` | integer | Points the team's opponents scored in the season (sum). |
| `total_points` | integer | Points the team scored in the season (sum). |
| `turnovers` | integer | Turnovers in the season (sum). |
| `turnovers_rate` | numeric | 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `turnovers_rate_average` | character | Unobserved: null in every sample. When filled: league average of the metric. Metric: 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `turnovers_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 失误率 turnover rate: the share of the team's possessions ending in a turnover, in percent as a number (site definition). |
| `turnovers_sort` | numeric | Unformatted fraction 0-1 behind turnoversRate. |
| `win_num` | integer | Wins in that season (regular season for matchTypeId 1). |
| `win_points_hundred_round` | numeric | 百回合净胜分 net points per 100 possessions. |
| `win_points_hundred_round_average` | numeric | League average of the metric. Metric: 百回合净胜分 net points per 100 possessions. |
| `win_points_hundred_round_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 百回合净胜分 net points per 100 possessions. |
| `wine_average` | numeric | League-average wins (field name sic); 0.0 in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_team_options` / `cbaTeamOptions`

| col_name | type | description |
|---|---|---|
| `is_default` | integer | Default-selection flag: 2 = not the default on every row (the site prepends its own 'all teams' row, which this route does not send). |
| `key` | character | Team display name (Chinese) in the requested season; names change with the sponsor, the teamId does not. |
| `value` | character | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. Here a string of digits. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_team_overview` / `cbaTeamOverview`

| col_name | type | description |
|---|---|---|
| `bout_no_points` | numeric | 百回合失分 points allowed per 100 possessions (defensive rating), a float. |
| `bout_no_points_rank` | numeric | Rank among the teams of that season for boutNoPoints (integer-valued float; direction undocumented). |
| `bout_no_points_sort` | numeric | Unobserved: null in every sample (numeric value behind boutNoPoints). |
| `bout_point_sort` | numeric | Unobserved: null in every sample (numeric value behind boutPoints). |
| `bout_points` | numeric | 百回合得分 points scored per 100 possessions (offensive rating), a float (120.1). |
| `bout_points_rank` | numeric | Rank among the teams of that season for boutPoints (integer-valued float; direction undocumented). |
| `bout_subtract_points` | numeric | 百回合净胜分 net points per 100 possessions (boutPoints - boutNoPoints), a float. |
| `bout_subtract_points_rank` | numeric | Rank among the teams of that season for boutSubtractPoints (integer-valued float). |
| `bout_subtract_points_sort` | numeric | Unobserved: null in every sample (numeric value behind boutSubtractPoints). |
| `is_avg` | integer | Row kind: 2 on every sampled row = a team's own row (1 presumed league average, unobserved). |
| `loss_num` | numeric | Losses in that season, a float. |
| `player_times` | numeric | Games played, a float (42.0). |
| `rhythm` | numeric | 节奏 pace: possessions per 48 minutes ('75.7'; site definition: 每48分钟回合数). A number (the API sends it as display text). |
| `rhythm_rank` | numeric | Unobserved: null in every sample (a rank slot for pace). Typed Float64 like the family's other routes. |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. One row per season of the team. |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `team_name` | character | Team name (Chinese) in that season; changes with the sponsor. Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `win_num` | numeric | Wins in that season (match type of the request), a number typed as float (33.0). |
| `win_rate` | numeric | Win rate. A FRACTION 0-1 (the API sends a percent string such as '39.4%'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_team_shots` / `cbaTeamShots`

| col_name | type | description |
|---|---|---|
| `bout_no_points_sort` | numeric | Unobserved: null in every sample (numeric value behind 百回合失分 points allowed per 100 possessions). Typed Float64 like the family's other routes. |
| `bout_point_sort` | numeric | Unobserved: null in every sample (numeric value behind 百回合得分 points per 100 possessions). Typed Float64 like the family's other routes. |
| `bout_subtract_points_sort` | numeric | Unobserved: null in every sample (numeric value behind 百回合净胜分 net points per 100 possessions). Typed Float64 like the family's other routes. |
| `guard_field_goals_at_rim` | numeric | 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle).. Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_field_goals_at_rim_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `guard_field_goals_at_rim_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `guard_hit_at_rim_made_rate` | numeric | 篮下命中率 at-rim shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle).. Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_hit_at_rim_made_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 篮下命中率 at-rim shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `guard_hit_at_rim_made_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 篮下命中率 at-rim shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `guard_hit_middle_rate` | numeric | 中距离命中率 mid-range shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle).. Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_hit_middle_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 中距离命中率 mid-range shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `guard_hit_middle_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 中距离命中率 mid-range shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `guard_middle_rate` | numeric | 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle).. Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_middle_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `guard_middle_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `guard_real_point` | numeric | 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_real_point_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_real_point_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_three_goals_rate` | numeric | 三分命中率 three-point shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_three_goals_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 三分命中率 three-point shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_three_goals_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 三分命中率 three-point shooting percentage, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_three_rate` | numeric | 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `guard_three_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `guard_three_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the shots of the OPPONENTS against this team (守, defense; the 'guard' prefix is inferred from the site's 攻/防 offense/defense toggle). |
| `is_avg` | integer | Row kind: 2 on every sampled row = a team's own row; 1 is presumed to mark a league-average row but is unobserved. |
| `num` | numeric | Games the profile covers (the site's 场数 'games'), e.g. 42.0; a number typed as float. |
| `offensive_field_goals_at_rim` | numeric | 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the team's own shots (攻, offense).. Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_field_goals_at_rim_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the team's own shots (攻, offense). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `offensive_field_goals_at_rim_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 篮下占比 at-rim share: the share of field-goal attempts taken at the rim (inside the restricted area 合理冲撞区), for the team's own shots (攻, offense). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `offensive_hit_at_rim_made_rate` | numeric | 篮下命中率 at-rim shooting percentage, for the team's own shots (攻, offense).. Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_hit_at_rim_made_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 篮下命中率 at-rim shooting percentage, for the team's own shots (攻, offense). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `offensive_hit_at_rim_made_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 篮下命中率 at-rim shooting percentage, for the team's own shots (攻, offense). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `offensive_hit_middle_rate` | numeric | 中距离命中率 mid-range shooting percentage, for the team's own shots (攻, offense).. Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_hit_middle_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 中距离命中率 mid-range shooting percentage, for the team's own shots (攻, offense). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `offensive_hit_middle_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 中距离命中率 mid-range shooting percentage, for the team's own shots (攻, offense). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `offensive_middle_rate` | numeric | 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the team's own shots (攻, offense).. Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_middle_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the team's own shots (攻, offense). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `offensive_middle_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 中距离占比 mid-range share: the share of field-goal attempts that are two-pointers outside the restricted area, for the team's own shots (攻, offense). Null for the seasons 2006-2016 (sampled team 29128): the at-rim and mid-range zone splits start with 2017-18. |
| `offensive_real_point` | numeric | 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_real_point_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the team's own shots (攻, offense). |
| `offensive_real_point_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 有效命中率 effective field-goal percentage (all field goals counted as two-point attempts), for the team's own shots (攻, offense). |
| `offensive_three_goals_rate` | numeric | 三分命中率 three-point shooting percentage, for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_three_goals_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 三分命中率 three-point shooting percentage, for the team's own shots (攻, offense). |
| `offensive_three_goals_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 三分命中率 three-point shooting percentage, for the team's own shots (攻, offense). |
| `offensive_three_rate` | numeric | 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the team's own shots (攻, offense). A FRACTION 0-1 (the API sends a percent string such as '39.4%'; the _sort column holds the same fraction). |
| `offensive_three_rate_rank` | numeric | Rank among the teams of that season (integer-valued number; direction per metric undocumented). Metric: 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the team's own shots (攻, offense). |
| `offensive_three_rate_sort` | numeric | Unformatted fraction 0-1 behind the formatted string of the metric. Metric: 三分占比 three-point share: the share of field-goal attempts that are three-pointers, for the team's own shots (攻, offense). |
| `season` | integer | Season START year (2025 = the 2025-26 season). The sdv season key is the END year = season + 1; map at the boundary. |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `team_name` | character | Team name (Chinese) in that season; changes with the sponsor. Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cba_teams` / `cbaTeams`

| col_name | type | description |
|---|---|---|
| `club` | character | Empty string on every row; meaning unverified (a club-code slot the site leaves unused). |
| `team_cn_alias` | character | Current team name (Chinese short name, e.g. 北京控股 'Beijing Holdings'). Names change with the sponsor, the id does not; teamId -\> English glossary in cba_glossary.yaml. |
| `team_id` | integer | teamId (key space: CBA clubs; 5 digits 29115-29140 for the long-standing clubs, 9 digits for newer ones (100074683 = Ningbo); stable across seasons and club renames, but the display name changes with the sponsor: 29128 = 浙江广厦 'Zhejiang Guangsha' under many sponsor names, 浙江浙商证券 in 2025-26). Joins getTeam / teamList and the team and player routes. Not a player or schedule id. |
| `team_logo` | character | Protocol-relative URL of the 300x300 team logo ('//image.cbaleague.com/cbaleague/teamlogo/300x300/\<teamId\>_300.png'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/cba.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
