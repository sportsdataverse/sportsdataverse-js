---
title: Dataset loaders
sidebar_label: Dataset loaders
sidebar_position: 50
---

:::danger Breaking in 5.0.0

- **Four cfb usage loaders start later** — `load_cfb_usage_position_groups`, `load_cfb_usage_tackles` and `load_cfb_usage_position_group_tackles` accept seasons from 2014, `load_cfb_usage_st_blocks` from 2008 (all took 2004; nothing earlier was published). A range that starts earlier now throws. ([changelog](/CHANGELOG#four-cfb-usage-loaders-start-later))
- **`load_cfb_pbp`: `yds_penalty` is a number, not text** — The republished release holds it as an integer in every season (sdv-py #1544), so the row type is `number | bigint | null`, not `string | null`. ([changelog](/CHANGELOG#load_cfb_pbp-yds_penalty-is-a-number-not-text))
- **Six columns of three loader row types are retyped** — TypeScript only. `LoadNflModelPbpRow`: `drive_start_yard_line` and `drive_end_yard_line` are text, and `series` and `series_success` may be `bigint`. `LoadCfbModelPbpRow`: `sequenceNumber` is a number or `bigint`, not text. `LoadPwhlRostersRow`: `jersey_number` may be `bigint`. ([changelog](/CHANGELOG#six-columns-of-three-loader-row-types-are-retyped))
- **Two college play-by-play row types lose seven columns** — TypeScript only. `LoadNcaaMbbPbpRow` and `LoadNcaaWbbPbpRow` no longer list `assist_player`, `ft_awarded`, `is_fastbreak`, `is_from_turnover`, `is_paint`, `is_second_chance` and `turnover_type`, which the published files do not carry. ([changelog](/CHANGELOG#two-college-play-by-play-row-types-lose-seven-columns))
- **Two college football loader row types change seven columns** — TypeScript only. `LoadCfbPlayerBoxRow` no longer lists `stat_1` to `stat_5`; in `LoadCfbPbpRRow`, `pass_breakup_player` is text and `pass_breakup_stat` a number (both were `boolean`). ([changelog](/CHANGELOG#two-college-football-loader-row-types-change-seven-columns))

:::

:::danger Breaking in 4.0.0

- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))

:::


# `sdv.nhl` — dataset loaders

57 loaders reading the published sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadNhlPbp`](#loadnhlpbp) | [nhl_pbp_full](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_pbp_full) | 2010+ |
| [`loadNhlPlayerBoxscore`](#loadnhlplayerboxscore) | [nhl_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_player_boxscores) | 2010+ |
| [`loadNhlSchedule`](#loadnhlschedule) | [nhl_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_schedules) | 2010+ |
| [`loadNhlTeamBoxscore`](#loadnhlteamboxscore) | [nhl_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_team_boxscores) | 2010+ |
| [`loadNhlDepthCharts`](#loadnhldepthcharts) | [espn_nhl_depthcharts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_depthcharts) | 2027+ |
| [`loadNhlGameInfo`](#loadnhlgameinfo) | [nhl_game_info](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_game_info) | 2010+ |
| [`loadNhlGameRosters`](#loadnhlgamerosters) | [nhl_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_game_rosters) | 2010+ |
| [`loadNhlGoalieBoxscores`](#loadnhlgoalieboxscores) | [nhl_goalie_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_goalie_boxscores) | 2010+ |
| [`loadNhlLinescore`](#loadnhllinescore) | [nhl_linescore](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_linescore) | 2010+ |
| [`loadNhlOfficials`](#loadnhlofficials) | [nhl_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_officials) | 2010+ |
| [`loadNhlPbpFull`](#loadnhlpbpfull) | [nhl_pbp_full](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_pbp_full) | 2010+ |
| [`loadNhlPbpLite`](#loadnhlpbplite) | [nhl_pbp_lite](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_pbp_lite) | 2010+ |
| [`loadNhlPenalties`](#loadnhlpenalties) | [nhl_penalties](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_penalties) | 2010+ |
| [`loadNhlPlayerBoxscores`](#loadnhlplayerboxscores) | [nhl_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_player_boxscores) | 2010+ |
| [`loadNhlPregameSnapshots`](#loadnhlpregamesnapshots) | [nhl_pregame_snapshots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_pregame_snapshots) | 2027+ |
| [`loadNhlRosters`](#loadnhlrosters) | [nhl_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_rosters) | 2010+ |
| [`loadNhlSchedules`](#loadnhlschedules) | [nhl_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_schedules) | 2010+ |
| [`loadNhlScoring`](#loadnhlscoring) | [nhl_scoring](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_scoring) | 2010+ |
| [`loadNhlScratches`](#loadnhlscratches) | [nhl_scratches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_scratches) | 2010+ |
| [`loadNhlShifts`](#loadnhlshifts) | [nhl_shifts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_shifts) | 2010+ |
| [`loadNhlShootout`](#loadnhlshootout) | [nhl_shootout](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_shootout) | 2010+ |
| [`loadNhlShotsByPeriod`](#loadnhlshotsbyperiod) | [nhl_shots_by_period](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_shots_by_period) | 2010+ |
| [`loadNhlSkaterBoxscores`](#loadnhlskaterboxscores) | [nhl_skater_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_skater_boxscores) | 2010+ |
| [`loadNhlTeamBoxscores`](#loadnhlteamboxscores) | [nhl_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_team_boxscores) | 2010+ |
| [`loadNhlThreeStars`](#loadnhlthreestars) | [nhl_three_stars](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_three_stars) | 2010+ |
| [`loadNhlGroups`](#loadnhlgroups) | [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) | one asset |
| [`loadNhlGroupSeasons`](#loadnhlgroupseasons) | [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) | one asset |
| [`loadNhlGroupAliases`](#loadnhlgroupaliases) | [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) | one asset |
| [`loadNhlTeamGroupSeasons`](#loadnhlteamgroupseasons) | [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) | 1918+ |
| [`loadNhlTeamAliases`](#loadnhlteamaliases) | [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) | one asset |
| [`loadNcaaMhockeyGroups`](#loadncaamhockeygroups) | [ncaa_mhockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mhockey_groups) | one asset |
| [`loadNcaaMhockeyGroupSeasons`](#loadncaamhockeygroupseasons) | [ncaa_mhockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mhockey_groups) | one asset |
| [`loadNcaaMhockeyGroupAliases`](#loadncaamhockeygroupaliases) | [ncaa_mhockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mhockey_groups) | one asset |
| [`loadNcaaMhockeyTeamGroupSeasons`](#loadncaamhockeyteamgroupseasons) | [ncaa_mhockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mhockey_groups) | 1999+ |
| [`loadNcaaWhockeyGroups`](#loadncaawhockeygroups) | [ncaa_whockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_whockey_groups) | one asset |
| [`loadNcaaWhockeyGroupSeasons`](#loadncaawhockeygroupseasons) | [ncaa_whockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_whockey_groups) | one asset |
| [`loadNcaaWhockeyGroupAliases`](#loadncaawhockeygroupaliases) | [ncaa_whockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_whockey_groups) | one asset |
| [`loadNcaaWhockeyTeamGroupSeasons`](#loadncaawhockeyteamgroupseasons) | [ncaa_whockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_whockey_groups) | 1999+ |
| [`loadNhlFutures`](#loadnhlfutures) | [espn_nhl_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_futures) | 2027+ |
| [`loadNhlEdgeSkaterSeason`](#loadnhledgeskaterseason) | [nhl_edge_skater_season](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_edge_skater_season) | 2022+ |
| [`loadNhlEdgeGoalieSeason`](#loadnhledgegoalieseason) | [nhl_edge_goalie_season](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_edge_goalie_season) | 2022+ |
| [`loadNhlEdgeTeamSeason`](#loadnhledgeteamseason) | [nhl_edge_team_season](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_edge_team_season) | 2022+ |
| [`loadNhlEdgeSkatingValue`](#loadnhledgeskatingvalue) | [nhl_edge_skating_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_edge_skating_value) | 2022+ |
| [`loadNhlCoaches`](#loadnhlcoaches) | [espn_nhl_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_coaches) | 2027+ |
| [`loadNhlEventOdds`](#loadnhleventodds) | [espn_nhl_event_odds](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_event_odds) | 2027+ |
| [`loadNhlInjuries`](#loadnhlinjuries) | [espn_nhl_injuries](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_injuries) | 2026+ |
| [`loadNhlTransactions`](#loadnhltransactions) | [espn_nhl_transactions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_transactions) | 2027+ |
| [`loadNhlUnitRatings`](#loadnhlunitratings) | [nhl_unit_ratings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_unit_ratings) | 2010+ |
| [`loadNhlTotalGoalsDistribution`](#loadnhltotalgoalsdistribution) | [nhl_total_goals_distribution](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_total_goals_distribution) | 2010+ |
| [`loadNhlTeamRatings`](#loadnhlteamratings) | [nhl_team_ratings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_team_ratings) | 2010+ |
| [`loadNhlSpecialTeamsValue`](#loadnhlspecialteamsvalue) | [nhl_special_teams_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_special_teams_value) | 2010+ |
| [`loadNhlSkaterWar`](#loadnhlskaterwar) | [nhl_skater_war](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_skater_war) | 2010+ |
| [`loadNhlSkaterRapm`](#loadnhlskaterrapm) | [nhl_skater_rapm](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_skater_rapm) | 2010+ |
| [`loadNhlScoreDistribution`](#loadnhlscoredistribution) | [nhl_score_distribution](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_score_distribution) | 2010+ |
| [`loadNhlPlayerProps`](#loadnhlplayerprops) | [nhl_player_props](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_player_props) | 2010+ |
| [`loadNhlGoalieGsax`](#loadnhlgoaliegsax) | [nhl_goalie_gsax](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_goalie_gsax) | 2010+ |
| [`loadNhlGamePredictions`](#loadnhlgamepredictions) | [nhl_game_predictions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_game_predictions) | 2010+ |

## `loadNhlPbp`

Release: [nhl_pbp_full](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_pbp_full) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_pbp_full/play_by_play_{season}.parquet`

:::caution[Coverage]
Shootouts: each attempt is a row with ``period_type == "SHOOTOUT"`` (period 5; shootouts are regular season only), a null ``xg`` and ``strength_state`` ``"1v0"`` or ``"0v1"`` (a few 2010 and 2020 rows read null or a skater count such as ``"5v5"``); an attempt that scores has ``event_type == "GOAL"``, as the NHL API reports it. From season 2015 (2014-15) on, those goals leave ``home_score`` / ``away_score`` level (in every game since 2021, and in all but at most two a season from 2015 to 2020), and the goal the official final credits the shootout winner is on no row. Earlier, the deciding goal's row often adds that one goal instead: every game in 2011-2013, 120 of 183 in 2010 and 29 of 178 in 2014. Count goals with ``pl.col("period_type") != "SHOOTOUT"`` (a penalty shot is also ``"1v0"``) and take a shootout game's final score from ``load_nhl_schedule()``.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlPbp({ seasons: 2024, columns: ['game_id', 'period', 'event_type', 'description', 'strength_state'] });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `event_type` | `string` | Normalized NHL event type: GOAL, SHOT, MISSED_SHOT, BLOCKED_SHOT, FACEOFF, HIT, GIVEAWAY, TAKEAWAY, PENALTY, DELAYED_PENALTY, FAILED_SHOT_ATTEMPT, STOP, PERIOD_START, PERIOD_END, SHOOTOUT_COMPLETE, GAME_END, and CHANGE (shift changes, which load_nhl_pbp_lite drops). A shootout attempt that scores is GOAL with period_type SHOOTOUT; exclude period_type == "SHOOTOUT" to count goals. |
| `event` | `string` | Event description label. |
| `secondary_type` | `string` | Shot type on shots, or the infraction on penalties. |
| `event_team_abbr` | `string` | Abbreviation of the team credited with the event. |
| `event_team_type` | `string` | Whether the event team is home or away. |
| `description` | `string` | Full text description of the event. |
| `period` | `number \| bigint` | Period number. |
| `period_type` | `string` | REGULAR, OVERTIME or SHOOTOUT. Shootouts are regular season only and are period 5 (a playoff overtime can also reach period 5, as OVERTIME); every shootout row has a null xg, and strength_state is "1v0" or "0v1" (a few 2010 and 2020 rows read null or a skater count such as "5v5"). |
| `period_time` | `string` | Elapsed time in the period (MM:SS). |
| `period_seconds` | `number \| bigint` | Elapsed seconds in the period. |
| `period_seconds_remaining` | `number \| bigint` | Seconds left in the period at the time of the event. |
| `period_time_remaining` | `string` | Time remaining in the period (MM:SS). |
| `game_seconds` | `number \| bigint` | Elapsed seconds in the game. |
| `game_seconds_remaining` | `number \| bigint` | Seconds remaining in regulation. |
| `home_score` | `number \| bigint` | Home goals after the event (a GOAL row includes its own goal). From season 2015 on, shootout goals are not counted, so the score stays level through the shootout and the goal the official final credits the winner is on no row; in earlier seasons the deciding shootout goal often adds it. Take a shootout game's final score from load_nhl_schedule. |
| `away_score` | `number \| bigint` | Away goals after the event (a GOAL row includes its own goal). From season 2015 on, shootout goals are not counted, so the score stays level through the shootout and the goal the official final credits the winner is on no row; in earlier seasons the deciding shootout goal often adds it. Take a shootout game's final score from load_nhl_schedule. |
| `event_player_1_name` | `string` | Name of the primary event player. |
| `event_player_1_type` | `string` | Role of the primary event player. |
| `event_player_1_id` | `string` | Player id of the primary event player. |
| `event_player_2_name` | `string` | Name of the secondary event player. |
| `event_player_2_type` | `string` | Role of the secondary event player. |
| `event_player_2_id` | `string` | Player id of the secondary event player. |
| `event_player_3_name` | `string` | Name of the tertiary event player. |
| `event_player_3_type` | `string` | Role of the tertiary event player. |
| `event_player_3_id` | `string` | Player ID of the tertiary event player. |
| `event_goalie_name` | `string` | Name of the goalie facing the shot. |
| `event_goalie_id` | `string` | Player id of the goalie on the event. |
| `penalty_severity` | `string` | Class of the penalty, for example "Minor" or "Major". |
| `penalty_minutes` | `number \| bigint` | Penalty minutes. |
| `strength_state` | `string` | Strength state (e.g. 5v5, 5v4). |
| `strength_code` | `string` | Strength state code (e.g., all, even, pp, pk). |
| `strength` | `string` | Strength label (Even, Power Play, Shorthanded). |
| `empty_net` | `boolean` | Whether the net was empty. |
| `extra_attacker` | `boolean` | Whether an extra attacker was on the ice. |
| `x` | `number \| bigint` | Horizontal rink coordinate in feet, -99 to 99, center ice at 0. |
| `y` | `number \| bigint` | Vertical rink coordinate in feet, -42 to 42, center ice at 0. |
| `x_fixed` | `number \| bigint` | Normalized x coordinate (home shoots right). |
| `y_fixed` | `number \| bigint` | Normalized y coordinate (home shoots right). |
| `shot_distance` | `number` | Distance of the shot from the net. |
| `shot_angle` | `number` | Angle of the shot relative to the net. |
| `home_skaters` | `number \| bigint` | Number of home skaters on the ice. |
| `away_skaters` | `number \| bigint` | Number of away skaters on the ice. |
| `home_on_1` | `string` | Name of home skater 1 on the ice. |
| `home_on_2` | `string` | Name of home skater 2 on the ice. |
| `home_on_3` | `string` | Name of home skater 3 on the ice. |
| `home_on_4` | `string` | Name of home skater 4 on the ice. |
| `home_on_5` | `string` | Name of home skater 5 on the ice. |
| `home_on_6` | `string` | Name of home skater 6 on the ice. |
| `home_on_7` | `string` | Name of a seventh home skater listed on the ice; almost always null. |
| `away_on_1` | `string` | Name of away skater 1 on the ice. |
| `away_on_2` | `string` | Name of away skater 2 on the ice. |
| `away_on_3` | `string` | Name of away skater 3 on the ice. |
| `away_on_4` | `string` | Name of away skater 4 on the ice. |
| `away_on_5` | `string` | Name of away skater 5 on the ice. |
| `away_on_6` | `string` | Name of away skater 6 on the ice. |
| `away_on_7` | `string` | Name of a seventh away skater listed on the ice; almost always null. |
| `home_goalie` | `string` | Name of the home goalie on the ice. |
| `away_goalie` | `string` | Name of the away goalie on the ice. |
| `num_on` | `number \| bigint` | Number of players coming on (line change). |
| `players_on` | `string` | Names of players coming on. |
| `num_off` | `number \| bigint` | Number of players going off (line change). |
| `players_off` | `string` | Names of players going off. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `string` | Season year (echoed from arg). |
| `season_type` | `string` | Season phase: R for regular season, P for playoffs. |
| `home_abbr` | `string` | Home team abbreviation. |
| `away_abbr` | `string` | Away team abbreviation. |
| `event_idx` | `number \| bigint` | Sequential event index within the game. |
| `event_id` | `string` | Event number within the game; the same value as event_idx. |
| `pptReplayUrl` | `string` | URL to the play replay, if available. |
| `away_goalie_in` | `number \| bigint` | Whether the away goalie is on the ice (1/0). |
| `home_goalie_in` | `number \| bigint` | Whether the home goalie is on the ice (1/0). |
| `reason` | `string` | Reason for a stoppage, miss or other event, as the NHL codes it. |
| `secondaryReason` | `string` | Secondary reason for a stoppage. |
| `ids_on` | `string` | Player ids coming on. |
| `ids_off` | `string` | Player ids going off. |
| `home_on_1_id` | `string` | Player id of home skater 1 on the ice. |
| `away_on_1_id` | `string` | Player id of away skater 1 on the ice. |
| `home_on_2_id` | `string` | Player id of home skater 2 on the ice. |
| `away_on_2_id` | `string` | Player id of away skater 2 on the ice. |
| `home_on_3_id` | `string` | Player id of home skater 3 on the ice. |
| `away_on_3_id` | `string` | Player id of away skater 3 on the ice. |
| `home_on_4_id` | `string` | Player id of home skater 4 on the ice. |
| `away_on_4_id` | `string` | Player id of away skater 4 on the ice. |
| `home_on_5_id` | `string` | Player id of home skater 5 on the ice. |
| `away_on_5_id` | `string` | Player id of away skater 5 on the ice. |
| `home_on_6_id` | `string` | Player id of home skater 6 on the ice. |
| `away_on_6_id` | `string` | Player id of away skater 6 on the ice. |
| `home_on_7_id` | `string` | Player id of home skater 7 on the ice. |
| `away_on_7_id` | `string` | Player id of away skater 7 on the ice. |
| `home_goalie_id` | `string` | Player ID of the home goalie on the ice. |
| `away_goalie_id` | `string` | Player ID of the away goalie on the ice. |
| `xg` | `number` | Expected goals value for the shot event. |
| `game_date` | `string` | Game date. |
| `home_win_prob` | `number` | Live probability (0 to 1) that the home team wins, as of this play, from the score and the regulation time left. Every game starts from the same home-ice value, about 0.54, not from the two teams' strength. It settles to 1 or 0 once no regulation clock is left and a side is ahead. Shootout rows are scored as tied, even-strength overtime. |
| `away_win_prob` | `number` | Live probability (0 to 1) that the away team wins, as of this play: 1 - home_win_prob. |

## `loadNhlPlayerBoxscore`

Release: [nhl_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_player_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_player_boxscores/player_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlPlayerBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_player_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlPlayerBoxscoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `home_away` | `string` | Home or away indicator. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbrev` | `string` | Team abbreviation. |
| `player_id` | `string` | Unique player identifier. |
| `player_name` | `string` | Player name. |
| `sweater_number` | `number \| bigint` | Jersey number. |
| `position` | `string` | Player position. |
| `goals` | `number \| bigint` | Goals scored. |
| `assists` | `number \| bigint` | Assists. |
| `points` | `number \| bigint` | Total points (goals + assists). |
| `plus_minus` | `number \| bigint` | Plus/minus rating. |
| `pim` | `number \| bigint` | Penalty minutes. |
| `hits` | `number \| bigint` | Hits. |
| `power_play_goals` | `number \| bigint` | Goals scored on the power play. |
| `shots_on_goal` | `number \| bigint` | Shots that were saved or scored. |
| `faceoff_winning_pctg` | `number` | Faceoff win percentage. |
| `toi` | `string` | Time on ice. |
| `blocked_shots` | `number \| bigint` | Opponents' shot attempts blocked by the player. |
| `shifts` | `number \| bigint` | CONSTANT false in every published row: the shift-chart block is not carried on this asset. An availability flag, not a shift count. |
| `giveaways` | `number \| bigint` | Giveaways. |
| `takeaways` | `number \| bigint` | Takeaways. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |
| `even_strength_shots_against` | `string` | Even-strength shots against (saves/total). |
| `power_play_shots_against` | `string` | Power-play shots against (saves/total). |
| `shorthanded_shots_against` | `string` | Shorthanded shots against (saves/total). |
| `save_shots_against` | `string` | Total shots against (saves/total). |
| `save_pctg` | `number` | Save percentage. |
| `even_strength_goals_against` | `number \| bigint` | Goals the goalie allowed at even strength. |
| `power_play_goals_against` | `number \| bigint` | Goals the goalie allowed while the other team was on the power play. |
| `shorthanded_goals_against` | `number \| bigint` | Goals the goalie allowed while the other team was shorthanded. |
| `goals_against` | `number \| bigint` | Goals against. |
| `starter` | `boolean` | Whether the goalie started the game. |
| `decision` | `string` | Goalie decision (W/L/O). |
| `shots_against` | `number \| bigint` | Shots faced. |
| `saves` | `number \| bigint` | Saves made. |

## `loadNhlSchedule`

Release: [nhl_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_schedules/nhl_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlSchedule({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlScheduleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season_full` | `string` | Both years of the season run together, for example "20252026". |
| `game_type` | `string` | Season phase: R for regular season, P for playoffs. |
| `game_date` | `string` | Game date. |
| `game_time` | `string` | Scheduled start in UTC. |
| `home_team_abbr` | `string` | Home team abbreviation. |
| `away_team_abbr` | `string` | Away team abbreviation. |
| `home_team_name` | `string` | Home team name. |
| `away_team_name` | `string` | Away team name. |
| `home_score` | `number` | Home team final score. |
| `away_score` | `number` | Away team final score. |
| `game_state` | `string` | NHL status code of the game, for example "OFF" once the result is official. |
| `venue` | `string` | Venue where the game was played. |
| `series_letter` | `string` | Playoff series identifier letter, populated only for postseason games (88 of 1,400 rows in 2024) and null for the regular season. |
| `playoff_round` | `number` | Playoff round, 1 to 4; null in the regular season. |
| `series_game_number` | `number` | Game number within the playoff series (e.g., 7 for a Game 7), populated only for postseason games and null for all other games. |
| `season` | `number` | Season year (echoed from arg). |
| `game_json` | `boolean` | Whether processed game JSON is available. |
| `game_json_url` | `string` | URL to the processed game JSON. |
| `PBP` | `boolean` | Whether play-by-play data is available. |
| `team_box` | `boolean` | Whether team box score data is available. |
| `player_box` | `boolean` | Whether player box score data is available. |
| `skater_box` | `boolean` | Whether skater box data is available. |
| `goalie_box` | `boolean` | Whether goalie box data is available. |
| `game_info` | `boolean` | CONSTANT true: marks that the source game record carried a game-info block. |
| `game_rosters` | `boolean` | Whether game rosters data is available. |
| `scoring` | `boolean` | CONSTANT true: marks that the source game record carried a scoring-summary block. It is an availability flag, not a count or a scoring event. |
| `penalties` | `boolean` | CONSTANT true: marks that the source game record carried a penalty-summary block. It is an availability flag, not a penalty count. |
| `scratches` | `boolean` | True when the source game record carried a scratches block for the game. |
| `linescore` | `boolean` | CONSTANT: true on every published row, so it carries no information as shipped. It marks that a linescore block existed on the source game record. |
| `three_stars` | `boolean` | CONSTANT true: marks that the source game record carried a three-stars block. |
| `shifts` | `boolean` | CONSTANT false in every published row: the shift-chart block is not carried on this asset. An availability flag, not a shift count. |
| `officials` | `boolean` | Whether officials data is available. |
| `shots_by_period` | `boolean` | Whether shots-by-period data is available. |
| `shootout` | `boolean` | True when shootout data is available for the game. |

## `loadNhlTeamBoxscore`

Release: [nhl_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_team_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_team_boxscores/team_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlTeamBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_team_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlTeamBoxscoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `home_away` | `string` | Home or away indicator. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbrev` | `string` | Team abbreviation. |
| `team_name` | `string` | Team name. |
| `goals` | `number \| bigint` | Goals scored. |
| `shots_on_goal` | `number \| bigint` | Shots that were saved or scored. |
| `pim` | `number \| bigint` | Penalty minutes. |
| `hits` | `number \| bigint` | Hits. |
| `blocked_shots` | `number \| bigint` | Opponents' shot attempts blocked by the team. |
| `giveaways` | `number \| bigint` | Giveaways. |
| `takeaways` | `number \| bigint` | Takeaways. |
| `power_play_goals` | `number \| bigint` | Goals scored on the power play. |
| `faceoff_win_pctg` | `number` | Faceoff win percentage. |
| `saves` | `number \| bigint` | Saves made. |
| `save_pctg` | `number` | Save percentage. |
| `goals_against` | `number \| bigint` | Goals against. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |

## `loadNhlDepthCharts`

Release: [espn_nhl_depthcharts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_depthcharts) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nhl_depthcharts/depthcharts_{season}.parquet`

:::caution[Coverage]
Daily ESPN NHL depth charts start on December 16, 2026, in the 2026-27 season (season 2027). Each row identifies a date, team, group, position slot and depth rank. For the current chart, filter as_of_date to its latest value and select one group_name (Default, Power Play or Penalty Kill). Default includes C, LW, RW, LD, RD and G. The team_id and athlete_id columns use ESPN IDs. To find NHL team IDs in load_nhl_team_aliases, cast team_id to a string and look up source_id for source 'nhl' on the snapshot date.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlDepthCharts({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_depth_charts(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlDepthChartsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Date of the daily snapshot the row belongs to; one ESPN depth chart per team per as_of_date, so filter to one date (the latest is the current chart). |
| `league` | `string` | League slug of the source ESPN depth chart, always 'nhl'. |
| `season` | `number \| bigint` | ESPN season, the ENDING year (2027 = 2026-27). |
| `season_type` | `number \| bigint` | ESPN season type at the snapshot (1 preseason, 2 regular season, 3 postseason, 4 offseason). |
| `team_id` | `string` | ESPN team id (Int64, e.g. 1 for the Boston Bruins), not the NHL's own team id, which the load_nhl_* box score and roster loaders carry (there 1 is the New Jersey Devils). To map them, cast team_id to String and join load_nhl_team_aliases rows with source 'nhl' whose valid_from / valid_to cover the season; source_id is the NHL id. |
| `team_display_name` | `string` | Full team name as ESPN displays it (e.g. 'Boston Bruins'). |
| `team_abbreviation` | `string` | ESPN team abbreviation (e.g. 'BOS'). |
| `group_id` | `string` | ESPN depth-chart group id; NHL teams publish three, 1 Default (the lineup), 91 Power Play and 92 Penalty Kill. |
| `group_name` | `string` | Name of the ESPN depth-chart group, 'Default', 'Power Play' or 'Penalty Kill'. |
| `position_slot` | `string` | Lower-case position key of the slot within its group (c, lw, rw, ld, rd, g in Default; c, lw, rw, ld, rd on the Power Play; c, lw, rw, d on the Penalty Kill). |
| `position_id` | `string` | ESPN position id of the slot (1 C, 2 LW, 3 RW, 4 D, 5 G, 13 LD, 14 RD). |
| `position_abbreviation` | `string` | Upper-case position abbreviation of the slot (C, LW, RW, LD, RD, D, G). |
| `position_name` | `string` | Full position name of the slot (e.g. 'Center', 'Left Defense', 'Goaltender'). |
| `depth_rank` | `number \| bigint` | Order of the athlete within the slot, 1 = first on ESPN's chart. In the g slot that is ESPN's first-listed goalie, not a confirmed starter for a game. |
| `athlete_id` | `string` | ESPN athlete id of the listed player (e.g. 3899949 for Pavel Zacha), not the NHL player_id of the load_nhl_* box score and roster loaders (8478401 for Pavel Zacha). |
| `athlete_display_name` | `string` | Player's full name as ESPN displays it. |
| `athlete_short_name` | `string` | Player's abbreviated name as ESPN displays it (e.g. 'P. Zacha'). |
| `espn_timestamp` | `string` | ESPN's payload timestamp at capture, ISO 8601 UTC text; the time ESPN served the chart, not when the chart was last edited. |

## `loadNhlGameInfo`

Release: [nhl_game_info](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_game_info) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_game_info/game_info_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlGameInfo({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_game_info(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlGameInfoRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_type` | `string` | Season phase: R for regular season, P for playoffs. |
| `game_date` | `string` | Game date. |
| `venue` | `string` | Venue where the game was played. |
| `home_team_abbr` | `string` | Home team abbreviation. |
| `away_team_abbr` | `string` | Away team abbreviation. |
| `home_score` | `number \| bigint` | Home team final score. |
| `away_score` | `number \| bigint` | Away team final score. |
| `game_state` | `string` | NHL status code of the game, for example "OFF" once the result is official. |

## `loadNhlGameRosters`

Release: [nhl_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_game_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_game_rosters/game_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlGameRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_game_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlGameRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Unique player identifier. |
| `full_name` | `string` | Player full name. |
| `first_name` | `string` | Player first name. |
| `last_name` | `string` | Player last name. |
| `team_abbr` | `string` | Team abbreviation. |
| `team_id` | `string` | Unique team identifier. |
| `position_code` | `string` | Player position code. |
| `sweater_number` | `number \| bigint` | Jersey number. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |
| `shoots_catches` | `string` | Handedness (shoots/catches). |

## `loadNhlGoalieBoxscores`

Release: [nhl_goalie_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_goalie_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_goalie_boxscores/goalie_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlGoalieBoxscores({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_goalie_boxscores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlGoalieBoxscoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `home_away` | `string` | Home or away indicator. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbrev` | `string` | Team abbreviation. |
| `player_id` | `string` | Unique player identifier. |
| `player_name` | `string` | Player name. |
| `sweater_number` | `number \| bigint` | Jersey number. |
| `even_strength_shots_against` | `string` | Even-strength shots against (saves/total). |
| `power_play_shots_against` | `string` | Power-play shots against (saves/total). |
| `shorthanded_shots_against` | `string` | Shorthanded shots against (saves/total). |
| `save_shots_against` | `string` | Total shots against (saves/total). |
| `save_pctg` | `number` | Save percentage. |
| `even_strength_goals_against` | `number \| bigint` | Goals the goalie allowed at even strength. |
| `power_play_goals_against` | `number \| bigint` | Goals the goalie allowed while the other team was on the power play. |
| `shorthanded_goals_against` | `number \| bigint` | Goals the goalie allowed while the other team was shorthanded. |
| `pim` | `number \| bigint` | Penalty minutes. |
| `goals_against` | `number \| bigint` | Goals against. |
| `toi` | `string` | Time on ice. |
| `starter` | `boolean` | Whether the goalie started the game. |
| `decision` | `string` | Goalie decision (W/L/O). |
| `shots_against` | `number \| bigint` | Shots faced. |
| `saves` | `number \| bigint` | Saves made. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |

## `loadNhlLinescore`

Release: [nhl_linescore](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_linescore) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_linescore/linescore_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlLinescore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_linescore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlLinescoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `home_team_id` | `string` | Home team identifier. |
| `home_team_abbr` | `string` | Home team abbreviation. |
| `home_goals` | `number \| bigint` | Goals by the home team in the game. |
| `home_shots` | `number \| bigint` | Shots on goal by the home team in the game. |
| `away_team_id` | `string` | Away team identifier. |
| `away_team_abbr` | `string` | Away team abbreviation. |
| `away_goals` | `number \| bigint` | Goals by the away team in the game. |
| `away_shots` | `number \| bigint` | Shots on goal by the away team in the game. |
| `has_shootout` | `boolean` | True when the game went to a shootout. |

## `loadNhlOfficials`

Release: [nhl_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_officials/officials_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlOfficials({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `role` | `string` | Grouped official role (Referee/Linesperson). |
| `name` | `string` | Team mascot name. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |

## `loadNhlPbpFull`

Release: [nhl_pbp_full](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_pbp_full) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_pbp_full/play_by_play_{season}.parquet`

:::caution[Coverage]
Shootouts: each attempt is a row with ``period_type == "SHOOTOUT"`` (period 5; shootouts are regular season only), a null ``xg`` and ``strength_state`` ``"1v0"`` or ``"0v1"`` (a few 2010 and 2020 rows read null or a skater count such as ``"5v5"``); an attempt that scores has ``event_type == "GOAL"``, as the NHL API reports it. From season 2015 (2014-15) on, those goals leave ``home_score`` / ``away_score`` level (in every game since 2021, and in all but at most two a season from 2015 to 2020), and the goal the official final credits the shootout winner is on no row. Earlier, the deciding goal's row often adds that one goal instead: every game in 2011-2013, 120 of 183 in 2010 and 29 of 178 in 2014. Count goals with ``pl.col("period_type") != "SHOOTOUT"`` (a penalty shot is also ``"1v0"``) and take a shootout game's final score from ``load_nhl_schedule()``.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlPbpFull({ seasons: 2010, columns: ['game_id', 'period', 'event_type', 'description', 'event'] });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_pbp_full(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlPbpFullRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `event_type` | `string` | Normalized NHL event type: GOAL, SHOT, MISSED_SHOT, BLOCKED_SHOT, FACEOFF, HIT, GIVEAWAY, TAKEAWAY, PENALTY, DELAYED_PENALTY, FAILED_SHOT_ATTEMPT, STOP, PERIOD_START, PERIOD_END, SHOOTOUT_COMPLETE, GAME_END, and CHANGE (shift changes, which load_nhl_pbp_lite drops). A shootout attempt that scores is GOAL with period_type SHOOTOUT; exclude period_type == "SHOOTOUT" to count goals. |
| `event` | `string` | Event description label. |
| `secondary_type` | `string` | Secondary event type (e.g. shot type). |
| `event_team_abbr` | `string` | Abbreviation of the team credited with the event. |
| `event_team_type` | `string` | Whether the event team is home or away. |
| `description` | `string` | Full text description of the event. |
| `period` | `number \| bigint` | Period number. |
| `period_type` | `string` | REGULAR, OVERTIME or SHOOTOUT. Shootouts are regular season only and are period 5 (a playoff overtime can also reach period 5, as OVERTIME); every shootout row has a null xg, and strength_state is "1v0" or "0v1" (a few 2010 and 2020 rows read null or a skater count such as "5v5"). |
| `period_time` | `string` | Elapsed time in the period (MM:SS). |
| `period_seconds` | `number \| bigint` | Elapsed seconds in the period. |
| `period_seconds_remaining` | `number \| bigint` | Seconds remaining in the period. |
| `period_time_remaining` | `string` | Time remaining in the period (MM:SS). |
| `game_seconds` | `number \| bigint` | Elapsed seconds in the game. |
| `game_seconds_remaining` | `number \| bigint` | Seconds remaining in regulation. |
| `home_score` | `number \| bigint` | Home goals after the event (a GOAL row includes its own goal). From season 2015 on, shootout goals are not counted, so the score stays level through the shootout and the goal the official final credits the winner is on no row; in earlier seasons the deciding shootout goal often adds it. Take a shootout game's final score from load_nhl_schedule. |
| `away_score` | `number \| bigint` | Away goals after the event (a GOAL row includes its own goal). From season 2015 on, shootout goals are not counted, so the score stays level through the shootout and the goal the official final credits the winner is on no row; in earlier seasons the deciding shootout goal often adds it. Take a shootout game's final score from load_nhl_schedule. |
| `event_player_1_name` | `string` | Name of the primary event player. |
| `event_player_1_type` | `string` | Role of the primary event player. |
| `event_player_1_id` | `string` | Player id of the primary event player. |
| `event_player_2_name` | `string` | Name of the secondary event player. |
| `event_player_2_type` | `string` | Role of the secondary event player. |
| `event_player_2_id` | `string` | Player id of the secondary event player. |
| `event_player_3_name` | `string` | Name of the tertiary event player. |
| `event_player_3_type` | `string` | Role of the tertiary event player. |
| `event_player_3_id` | `string` | Player ID of the tertiary event player. |
| `event_goalie_name` | `string` | Name of the goalie on the event. |
| `event_goalie_id` | `string` | Player id of the goalie on the event. |
| `penalty_severity` | `string` | Severity of the penalty. |
| `penalty_minutes` | `number \| bigint` | Penalty minutes. |
| `strength_state` | `string` | Strength state (e.g. 5v5, 5v4). |
| `strength_code` | `string` | Strength state code (e.g., all, even, pp, pk). |
| `strength` | `string` | Strength label (Even, Power Play, Shorthanded). |
| `empty_net` | `boolean` | Whether the net was empty. |
| `extra_attacker` | `boolean` | Whether an extra attacker was on the ice. |
| `x` | `number \| bigint` | Raw x-coordinate of the event. |
| `y` | `number \| bigint` | Raw y-coordinate of the event. |
| `x_fixed` | `number \| bigint` | Normalized x coordinate (home shoots right). |
| `y_fixed` | `number \| bigint` | Normalized y coordinate (home shoots right). |
| `shot_distance` | `number` | Distance of the shot from the net. |
| `shot_angle` | `number` | Angle of the shot relative to the net. |
| `home_skaters` | `number \| bigint` | Number of home skaters on the ice. |
| `away_skaters` | `number \| bigint` | Number of away skaters on the ice. |
| `home_on_1` | `string` | Name of home skater 1 on the ice. |
| `home_on_2` | `string` | Name of home skater 2 on the ice. |
| `home_on_3` | `string` | Name of home skater 3 on the ice. |
| `home_on_4` | `string` | Name of home skater 4 on the ice. |
| `home_on_5` | `string` | Name of home skater 5 on the ice. |
| `home_on_6` | `string` | Name of home skater 6 on the ice. |
| `home_on_7` | `string` | Name of home skater 7 on the ice. |
| `away_on_1` | `string` | Name of away skater 1 on the ice. |
| `away_on_2` | `string` | Name of away skater 2 on the ice. |
| `away_on_3` | `string` | Name of away skater 3 on the ice. |
| `away_on_4` | `string` | Name of away skater 4 on the ice. |
| `away_on_5` | `string` | Name of away skater 5 on the ice. |
| `away_on_6` | `string` | Name of away skater 6 on the ice. |
| `away_on_7` | `string` | Name of away skater 7 on the ice. |
| `home_goalie` | `string` | Name of the home goalie on the ice. |
| `away_goalie` | `string` | Name of the away goalie on the ice. |
| `num_on` | `number \| bigint` | Number of players coming on (line change). |
| `players_on` | `string` | Names of players coming on. |
| `num_off` | `number \| bigint` | Number of players going off (line change). |
| `players_off` | `string` | Names of players going off. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `string` | Season year (echoed from arg). |
| `season_type` | `string` | Season type code (echoed from arg). |
| `home_abbr` | `string` | Home team abbreviation. |
| `away_abbr` | `string` | Away team abbreviation. |
| `event_idx` | `number \| bigint` | Sequential event index within the game. |
| `event_id` | `string` | ESPN event id (echoed from arg). |
| `pptReplayUrl` | `string` | URL to the play replay, if available. |
| `away_goalie_in` | `number \| bigint` | Whether the away goalie is on the ice (1/0). |
| `home_goalie_in` | `number \| bigint` | Whether the home goalie is on the ice (1/0). |
| `reason` | `string` | Reason for the event (e.g. stoppage reason). |
| `secondaryReason` | `string` | Secondary reason for a stoppage. |
| `ids_on` | `string` | Player ids coming on. |
| `ids_off` | `string` | Player ids going off. |
| `home_on_1_id` | `string` | Player id of home skater 1 on the ice. |
| `away_on_1_id` | `string` | Player id of away skater 1 on the ice. |
| `home_on_2_id` | `string` | Player id of home skater 2 on the ice. |
| `away_on_2_id` | `string` | Player id of away skater 2 on the ice. |
| `home_on_3_id` | `string` | Player id of home skater 3 on the ice. |
| `away_on_3_id` | `string` | Player id of away skater 3 on the ice. |
| `home_on_4_id` | `string` | Player id of home skater 4 on the ice. |
| `away_on_4_id` | `string` | Player id of away skater 4 on the ice. |
| `home_on_5_id` | `string` | Player id of home skater 5 on the ice. |
| `away_on_5_id` | `string` | Player id of away skater 5 on the ice. |
| `home_on_6_id` | `string` | Player id of home skater 6 on the ice. |
| `away_on_6_id` | `string` | Player id of away skater 6 on the ice. |
| `home_on_7_id` | `string` | Player id of home skater 7 on the ice. |
| `away_on_7_id` | `string` | Player id of away skater 7 on the ice. |
| `home_goalie_id` | `string` | Player ID of the home goalie on the ice. |
| `away_goalie_id` | `string` | Player ID of the away goalie on the ice. |
| `xg` | `number` | Expected goals value for the shot event. |
| `game_date` | `string` | Game date. |
| `home_win_prob` | `number` | Live probability (0 to 1) that the home team wins, as of this play, from the score and the regulation time left. Every game starts from the same home-ice value, about 0.54, not from the two teams' strength. It settles to 1 or 0 once no regulation clock is left and a side is ahead. Shootout rows are scored as tied, even-strength overtime. |
| `away_win_prob` | `number` | Live probability (0 to 1) that the away team wins, as of this play: 1 - home_win_prob. |

## `loadNhlPbpLite`

Release: [nhl_pbp_lite](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_pbp_lite) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_pbp_lite/play_by_play_lite_{season}.parquet`

:::caution[Coverage]
Shootouts: each attempt is a row with ``period_type == "SHOOTOUT"`` (period 5; shootouts are regular season only), a null ``xg`` and ``strength_state`` ``"1v0"`` or ``"0v1"`` (a few 2010 and 2020 rows read null or a skater count such as ``"5v5"``); an attempt that scores has ``event_type == "GOAL"``, as the NHL API reports it. From season 2015 (2014-15) on, those goals leave ``home_score`` / ``away_score`` level (in every game since 2021, and in all but at most two a season from 2015 to 2020), and the goal the official final credits the shootout winner is on no row. Earlier, the deciding goal's row often adds that one goal instead: every game in 2011-2013, 120 of 183 in 2010 and 29 of 178 in 2014. Count goals with ``pl.col("period_type") != "SHOOTOUT"`` (a penalty shot is also ``"1v0"``) and take a shootout game's final score from ``load_nhl_schedule()``.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlPbpLite({ seasons: 2010, columns: ['game_id', 'period', 'event_type', 'description', 'event'] });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_pbp_lite(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlPbpLiteRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `event_type` | `string` | Normalized NHL event type: GOAL, SHOT, MISSED_SHOT, BLOCKED_SHOT, FACEOFF, HIT, GIVEAWAY, TAKEAWAY, PENALTY, DELAYED_PENALTY, FAILED_SHOT_ATTEMPT, STOP, PERIOD_START, PERIOD_END, SHOOTOUT_COMPLETE, GAME_END (the lite release drops the CHANGE shift rows that load_nhl_pbp_full carries). A shootout attempt that scores is GOAL with period_type SHOOTOUT; exclude period_type == "SHOOTOUT" to count goals. |
| `event` | `string` | Event description label. |
| `secondary_type` | `string` | Secondary event type (e.g. shot type). |
| `event_team_abbr` | `string` | Abbreviation of the team credited with the event. |
| `event_team_type` | `string` | Whether the event team is home or away. |
| `description` | `string` | Full text description of the event. |
| `period` | `number` | Period number. |
| `period_type` | `string` | REGULAR, OVERTIME or SHOOTOUT. Shootouts are regular season only and are period 5 (a playoff overtime can also reach period 5, as OVERTIME); every shootout row has a null xg, and strength_state is "1v0" or "0v1" (a few 2010 and 2020 rows read null or a skater count such as "5v5"). |
| `period_time` | `string` | Elapsed time in the period (MM:SS). |
| `period_seconds` | `number` | Elapsed seconds in the period. |
| `period_seconds_remaining` | `number` | Seconds remaining in the period. |
| `period_time_remaining` | `string` | Time remaining in the period (MM:SS). |
| `game_seconds` | `number` | Elapsed seconds in the game. |
| `game_seconds_remaining` | `number` | Seconds remaining in regulation. |
| `home_score` | `number` | Home goals after the event (a GOAL row includes its own goal). From season 2015 on, shootout goals are not counted, so the score stays level through the shootout and the goal the official final credits the winner is on no row; in earlier seasons the deciding shootout goal often adds it. Take a shootout game's final score from load_nhl_schedule. |
| `away_score` | `number` | Away goals after the event (a GOAL row includes its own goal). From season 2015 on, shootout goals are not counted, so the score stays level through the shootout and the goal the official final credits the winner is on no row; in earlier seasons the deciding shootout goal often adds it. Take a shootout game's final score from load_nhl_schedule. |
| `event_player_1_name` | `string` | Name of the primary event player. |
| `event_player_1_type` | `string` | Role of the primary event player. |
| `event_player_1_id` | `string` | Player id of the primary event player. |
| `event_player_2_name` | `string` | Name of the secondary event player. |
| `event_player_2_type` | `string` | Role of the secondary event player. |
| `event_player_2_id` | `string` | Player id of the secondary event player. |
| `event_player_3_name` | `string` | Name of the tertiary event player. |
| `event_player_3_type` | `string` | Role of the tertiary event player. |
| `event_player_3_id` | `string` | Player ID of the tertiary event player. |
| `event_goalie_name` | `string` | Name of the goalie on the event. |
| `event_goalie_id` | `string` | Player id of the goalie on the event. |
| `penalty_severity` | `string` | Severity of the penalty. |
| `penalty_minutes` | `number` | Penalty minutes. |
| `strength_state` | `string` | Strength state (e.g. 5v5, 5v4). |
| `strength_code` | `string` | Strength state code (e.g., all, even, pp, pk). |
| `strength` | `string` | Strength label (Even, Power Play, Shorthanded). |
| `empty_net` | `boolean` | Whether the net was empty. |
| `extra_attacker` | `boolean` | Whether an extra attacker was on the ice. |
| `x` | `number` | Raw x-coordinate of the event. |
| `y` | `number` | Raw y-coordinate of the event. |
| `x_fixed` | `number` | Normalized x coordinate (home shoots right). |
| `y_fixed` | `number` | Normalized y coordinate (home shoots right). |
| `shot_distance` | `number` | Distance of the shot from the net. |
| `shot_angle` | `number` | Angle of the shot relative to the net. |
| `home_skaters` | `number` | Number of home skaters on the ice. |
| `away_skaters` | `number` | Number of away skaters on the ice. |
| `home_on_1` | `string` | Name of home skater 1 on the ice. |
| `home_on_2` | `string` | Name of home skater 2 on the ice. |
| `home_on_3` | `string` | Name of home skater 3 on the ice. |
| `home_on_4` | `string` | Name of home skater 4 on the ice. |
| `home_on_5` | `string` | Name of home skater 5 on the ice. |
| `home_on_6` | `string` | Name of home skater 6 on the ice. |
| `home_on_7` | `string` | Name of home skater 7 on the ice. |
| `away_on_1` | `string` | Name of away skater 1 on the ice. |
| `away_on_2` | `string` | Name of away skater 2 on the ice. |
| `away_on_3` | `string` | Name of away skater 3 on the ice. |
| `away_on_4` | `string` | Name of away skater 4 on the ice. |
| `away_on_5` | `string` | Name of away skater 5 on the ice. |
| `away_on_6` | `string` | Name of away skater 6 on the ice. |
| `away_on_7` | `string` | Name of away skater 7 on the ice. |
| `home_goalie` | `string` | Name of the home goalie on the ice. |
| `away_goalie` | `string` | Name of the away goalie on the ice. |
| `num_on` | `number` | Number of players coming on (line change). |
| `players_on` | `string` | Names of players coming on. |
| `num_off` | `number` | Number of players going off (line change). |
| `players_off` | `string` | Names of players going off. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year (echoed from arg). |
| `season_type` | `string` | Season type code (echoed from arg). |
| `home_abbr` | `string` | Home team abbreviation. |
| `away_abbr` | `string` | Away team abbreviation. |
| `event_idx` | `number` | Sequential event index within the game. |
| `event_id` | `string` | ESPN event id (echoed from arg). |
| `pptReplayUrl` | `string` | URL to the play replay, if available. |
| `away_goalie_in` | `number` | Whether the away goalie is on the ice (1/0). |
| `home_goalie_in` | `number` | Whether the home goalie is on the ice (1/0). |
| `reason` | `string` | Reason for the event (e.g. stoppage reason). |
| `secondaryReason` | `string` | Secondary reason for a stoppage. |
| `ids_on` | `string` | Player ids coming on. |
| `ids_off` | `string` | Player ids going off. |
| `home_on_1_id` | `string` | Player id of home skater 1 on the ice. |
| `away_on_1_id` | `string` | Player id of away skater 1 on the ice. |
| `home_on_2_id` | `string` | Player id of home skater 2 on the ice. |
| `away_on_2_id` | `string` | Player id of away skater 2 on the ice. |
| `home_on_3_id` | `string` | Player id of home skater 3 on the ice. |
| `away_on_3_id` | `string` | Player id of away skater 3 on the ice. |
| `home_on_4_id` | `string` | Player id of home skater 4 on the ice. |
| `away_on_4_id` | `string` | Player id of away skater 4 on the ice. |
| `home_on_5_id` | `string` | Player id of home skater 5 on the ice. |
| `away_on_5_id` | `string` | Player id of away skater 5 on the ice. |
| `home_on_6_id` | `string` | Player id of home skater 6 on the ice. |
| `away_on_6_id` | `string` | Player id of away skater 6 on the ice. |
| `home_on_7_id` | `string` | Player id of home skater 7 on the ice. |
| `away_on_7_id` | `string` | Player id of away skater 7 on the ice. |
| `home_goalie_id` | `string` | Player ID of the home goalie on the ice. |
| `away_goalie_id` | `string` | Player ID of the away goalie on the ice. |
| `xg` | `number` | Expected goals value for the shot event. |
| `game_date` | `string` | Game date. |
| `home_win_prob` | `number` | Live probability (0 to 1) that the home team wins, as of this play, from the score and the regulation time left. Every game starts from the same home-ice value, about 0.54, not from the two teams' strength. It settles to 1 or 0 once no regulation clock is left and a side is ahead. Shootout rows are scored as tied, even-strength overtime. |
| `away_win_prob` | `number` | Live probability (0 to 1) that the away team wins, as of this play: 1 - home_win_prob. |

## `loadNhlPenalties`

Release: [nhl_penalties](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_penalties) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_penalties/penalties_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlPenalties({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_penalties(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlPenaltiesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `timeInPeriod` | `string` | Time within the period the penalty occurred. |
| `type` | `string` | Class of penalty: MIN (minor), MAJ (major), BEN (bench), MIS (misconduct), GAM (game misconduct), MAT (match) or PS (penalty shot). |
| `duration` | `number \| bigint` | Penalty duration in minutes. |
| `committedByPlayer.firstName.default` | `string` | Given name of the penalized player as published in the NHL feed's default English locale. |
| `committedByPlayer.firstName.cs` | `string` | Alternate given name for the penalized player under the NHL feed's Czech key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `committedByPlayer.firstName.de` | `string` | Alternate given name for the penalized player under the NHL feed's German key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `committedByPlayer.firstName.es` | `string` | Alternate given name for the penalized player under the NHL feed's Spanish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `committedByPlayer.firstName.fi` | `string` | Alternate given name for the penalized player under the NHL feed's Finnish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `committedByPlayer.firstName.sk` | `string` | Alternate given name for the penalized player under the NHL feed's Slovak key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `committedByPlayer.firstName.sv` | `string` | Alternate given name for the penalized player under the NHL feed's Swedish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `committedByPlayer.firstName.fr` | `string` | Alternate given name for the penalized player under the NHL feed's French key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `committedByPlayer.lastName.default` | `string` | Family name of the penalized player as published in the NHL feed's default English locale. |
| `committedByPlayer.lastName.cs` | `string` | Alternate rendering of the family name published under the NHL feed's Czech key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `committedByPlayer.lastName.de` | `string` | Alternate rendering of the penalized player's family name under the NHL feed's German key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `committedByPlayer.lastName.es` | `string` | Alternate rendering of the penalized player's family name under the NHL feed's Spanish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `committedByPlayer.lastName.fi` | `string` | Alternate rendering of the family name published under the NHL feed's Finnish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `committedByPlayer.lastName.sk` | `string` | Alternate rendering of the family name published under the NHL feed's Slovak key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `committedByPlayer.lastName.sv` | `string` | Alternate rendering of the family name published under the NHL feed's Swedish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `committedByPlayer.lastName.fr` | `string` | Alternate rendering of the family name published under the NHL feed's French key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `committedByPlayer.sweaterNumber` | `number \| bigint` | Jersey number of the penalized player on the play. |
| `teamAbbrev.default` | `string` | Three-letter code of the team charged with the penalty, matching the committing player's boxscore team rather than the team that drew it. |
| `drawnBy.firstName.default` | `string` | Given name, in the feed's default English locale, of the opposing player credited with drawing the penalty. |
| `drawnBy.firstName.cs` | `string` | Alternate given name for the opposing player credited with drawing the penalty under the NHL feed's Czech key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `drawnBy.firstName.de` | `string` | Alternate given name for the opposing player credited with drawing the penalty under the NHL feed's German key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `drawnBy.firstName.es` | `string` | Alternate given name for the opposing player credited with drawing the penalty under the NHL feed's Spanish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `drawnBy.firstName.fi` | `string` | Alternate given name for the opposing player credited with drawing the penalty under the NHL feed's Finnish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `drawnBy.firstName.sk` | `string` | Alternate given name for the opposing player credited with drawing the penalty under the NHL feed's Slovak key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `drawnBy.firstName.sv` | `string` | Alternate given name for the opposing player credited with drawing the penalty under the NHL feed's Swedish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `drawnBy.firstName.fr` | `string` | Alternate given name for the opposing player credited with drawing the penalty under the NHL feed's French key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `drawnBy.lastName.default` | `string` | Family name, in the feed's default English locale, of the opposing player credited with drawing the penalty. |
| `drawnBy.lastName.cs` | `string` | Alternate rendering of the family name published under the NHL feed's Czech key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `drawnBy.lastName.de` | `string` | Alternate rendering of the opposing player credited with drawing the penalty's family name under the NHL feed's German key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `drawnBy.lastName.es` | `string` | Alternate rendering of the opposing player credited with drawing the penalty's family name under the NHL feed's Spanish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `drawnBy.lastName.fi` | `string` | Alternate rendering of the family name published under the NHL feed's Finnish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `drawnBy.lastName.sk` | `string` | Alternate rendering of the family name published under the NHL feed's Slovak key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `drawnBy.lastName.sv` | `string` | Alternate rendering of the family name published under the NHL feed's Swedish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `drawnBy.lastName.fr` | `string` | Alternate rendering of the family name published under the NHL feed's French key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `drawnBy.sweaterNumber` | `number \| bigint` | Jersey number of the opposing player credited with drawing the infraction; null whenever no victim is credited, as on all bench and game-misconduct penalties. |
| `descKey` | `string` | Infraction as the NHL codes it, for example "tripping". |
| `game_id` | `string` | Unique game identifier. |
| `period_number` | `number \| bigint` | Period number (1-3 regulation, 4+ OT). |
| `period_type` | `string` | Period type (REG/OT/SO). |
| `servedBy.default` | `string` | Abbreviated name, in the feed's default English locale, of the player serving the penalty. |
| `servedBy.cs` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Czech key, differing from the default by diacritics or by an alternate given-name form. |
| `servedBy.de` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's German key, differing from the default by diacritics or by an alternate given-name form. |
| `servedBy.es` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Spanish key, differing from the default by diacritics or by an alternate given-name form. |
| `servedBy.fi` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Finnish key, differing from the default by diacritics or by an alternate given-name form. |
| `servedBy.sk` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Slovak key, differing from the default by diacritics or by an alternate given-name form. |
| `servedBy.sv` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Swedish key, differing from the default by diacritics or by an alternate given-name form. |

## `loadNhlPlayerBoxscores`

Release: [nhl_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_player_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_player_boxscores/player_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlPlayerBoxscores({ seasons: 2010 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_player_boxscores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlPlayerBoxscoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `home_away` | `string` | Home or away indicator. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbrev` | `string` | Team abbreviation. |
| `player_id` | `string` | Unique player identifier. |
| `player_name` | `string` | Player name. |
| `sweater_number` | `number \| bigint` | Jersey number. |
| `position` | `string` | Player position. |
| `goals` | `number \| bigint` | Goals scored. |
| `assists` | `number \| bigint` | Assists. |
| `points` | `number \| bigint` | Total points (goals + assists). |
| `plus_minus` | `number \| bigint` | Plus/minus rating. |
| `pim` | `number \| bigint` | Penalty minutes. |
| `hits` | `number \| bigint` | Hits. |
| `power_play_goals` | `number \| bigint` | Goals scored on the power play. |
| `shots_on_goal` | `number \| bigint` | Shots that were saved or scored. |
| `faceoff_winning_pctg` | `number` | Faceoff win percentage. |
| `toi` | `string` | Time on ice. |
| `blocked_shots` | `number \| bigint` | Opponents' shot attempts blocked by the player. |
| `shifts` | `number \| bigint` | CONSTANT false in every published row: the shift-chart block is not carried on this asset. An availability flag, not a shift count. |
| `giveaways` | `number \| bigint` | Giveaways. |
| `takeaways` | `number \| bigint` | Takeaways. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |
| `even_strength_shots_against` | `string` | Even-strength shots against (saves/total). |
| `power_play_shots_against` | `string` | Power-play shots against (saves/total). |
| `shorthanded_shots_against` | `string` | Shorthanded shots against (saves/total). |
| `save_shots_against` | `string` | Total shots against (saves/total). |
| `save_pctg` | `number` | Save percentage. |
| `even_strength_goals_against` | `number \| bigint` | Goals the goalie allowed at even strength. |
| `power_play_goals_against` | `number \| bigint` | Goals the goalie allowed while the other team was on the power play. |
| `shorthanded_goals_against` | `number \| bigint` | Goals the goalie allowed while the other team was shorthanded. |
| `goals_against` | `number \| bigint` | Goals against. |
| `starter` | `boolean` | Whether the goalie started the game. |
| `decision` | `string` | Goalie decision (W/L/O). |
| `shots_against` | `number \| bigint` | Shots faced. |
| `saves` | `number \| bigint` | Saves made. |

## `loadNhlPregameSnapshots`

Release: [nhl_pregame_snapshots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_pregame_snapshots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_pregame_snapshots/nhl_pregame_snapshots_{season}.parquet`

:::caution[Coverage]
Pregame state captured every 30 minutes on game days (probable goalies with ESPN's Expected / Confirmed status, and the ESPN injury list), one row per state interval. Read it as of a decision time t with pregame_state_as_of (valid_from \<= t \< valid_to, null valid_to = still current), never past it: a row whose valid_from is after t was not known at t. Capture began 2026-11-25 (season 2027) and cannot be backfilled.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlPregameSnapshots({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_pregame_snapshots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlPregameSnapshotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | NHL season, the ENDING year (2027 = 2026-27). |
| `game_date` | `string` | ET game date (YYYY-MM-DD) of the game the state belongs to. |
| `game_id` | `string` | NHL game id, bridged from the ESPN event by ET date and both team abbreviations; null when the bridge fails. |
| `espn_event_id` | `string` | ESPN event id of the game. |
| `start_time_utc` | `Date` | Scheduled puck drop (UTC) as ESPN lists it; subtract a lead (e.g. 3 hours) to get a decision time. |
| `team_id` | `string` | NHL team id of the team the state belongs to. |
| `team_abbr` | `string` | NHL team abbreviation (NJD, TBL, SJS, LAK where ESPN writes NJ, TB, SJ, LA). |
| `kind` | `string` | 'probable_goalie' (the listed starting goalie) or 'injury' (a player on the ESPN injury list). |
| `player_id` | `string` | NHL player id, matched by folded name against the season roster, then any season's when the name is unique league-wide; null when ambiguous or unknown. |
| `espn_athlete_id` | `string` | ESPN athlete id; always present, also where player_id is null. |
| `player_name` | `string` | Player name as ESPN lists it. |
| `status` | `string` | For a goalie, ESPN's 'Expected' or 'Confirmed'; for an injury, ESPN's status ('Out', 'Day-To-Day', 'Injured Reserve', 'Suspension', ...). |
| `valid_from` | `Date` | First capture (UTC) that showed this state; the state was not known before it. |
| `valid_to` | `Date` | First capture (UTC) that no longer showed this state; null while it is still current. The interval is half-open: valid_from \<= t \< valid_to. |
| `source` | `string` | 'espn_scoreboard' (probable goalies) or 'espn_injuries' (the league injury list). |

## `loadNhlRosters`

Release: [nhl_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_rosters/rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlRosters({ seasons: 2010 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Unique player identifier. |
| `full_name` | `string` | Player full name. |
| `first_name` | `string` | Player first name. |
| `last_name` | `string` | Player last name. |
| `team_abbr` | `string` | Team abbreviation. |
| `team_id` | `string` | Unique team identifier. |
| `position_code` | `string` | Player position code. |
| `sweater_number` | `number` | Jersey number. |
| `season` | `number` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |
| `shoots_catches` | `string` | Handedness (shoots/catches). |

## `loadNhlSchedules`

Release: [nhl_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_schedules/nhl_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlSchedules({ seasons: 2010 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_schedules(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlSchedulesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season_full` | `string` | Full season label (e.g. 20212022). |
| `game_type` | `string` | Game type the row belongs to. |
| `game_date` | `string` | Game date. |
| `game_time` | `string` | Scheduled start time of the game. |
| `home_team_abbr` | `string` | Home team abbreviation. |
| `away_team_abbr` | `string` | Away team abbreviation. |
| `home_team_name` | `string` | Home team name. |
| `away_team_name` | `string` | Away team name. |
| `home_score` | `number` | Home team final score. |
| `away_score` | `number` | Away team final score. |
| `game_state` | `string` | Game state (e.g., FINAL, LIVE). |
| `venue` | `string` | Venue where the game was played. |
| `series_letter` | `string` | NHL API letter code identifying the playoff series the game belongs to (null for regular-season games). |
| `playoff_round` | `number` | Playoff round identifier. |
| `series_game_number` | `number` | Game number within the playoff series (e.g., 4 for Game 4); null for non-playoff games. |
| `season` | `number` | Season year (echoed from arg). |
| `game_json` | `boolean` | Whether processed game JSON is available. |
| `game_json_url` | `string` | URL to the processed game JSON. |
| `PBP` | `boolean` | Whether play-by-play data is available. |
| `team_box` | `boolean` | Whether team box score data is available. |
| `player_box` | `boolean` | Whether player box score data is available. |
| `skater_box` | `boolean` | Whether skater box data is available. |
| `goalie_box` | `boolean` | Whether goalie box data is available. |
| `game_info` | `boolean` | Whether game info data is available. |
| `game_rosters` | `boolean` | Whether game rosters data is available. |
| `scoring` | `boolean` | Whether scoring data is available. |
| `penalties` | `boolean` | Penalty count. |
| `scratches` | `boolean` | Flag indicating a scratches payload was captured for this game in the NHL raw store. |
| `linescore` | `boolean` | Flag indicating a period-by-period linescore payload was captured for this game in the NHL raw store. |
| `three_stars` | `boolean` | Whether three stars data is available. |
| `shifts` | `boolean` | Number of shifts. |
| `officials` | `boolean` | Whether officials data is available. |
| `shots_by_period` | `boolean` | Whether shots-by-period data is available. |
| `shootout` | `boolean` | Whether shootout data is available. |

## `loadNhlScoring`

Release: [nhl_scoring](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_scoring) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_scoring/scoring_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlScoring({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_scoring(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlScoringRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `situationCode` | `string` | Four digits for the players on the ice: away goalie, away skaters, home skaters, home goalie. |
| `eventId` | `string` | Event identifier within the game. |
| `strength` | `string` | Strength of the scoring team: ev (even), pp (power play) or sh (shorthanded). |
| `playerId` | `string` | NHL player id of the scorer. |
| `firstName.default` | `string` | Given name of the goal scorer as rendered in the NHL feed's default English locale. |
| `firstName.cs` | `string` | Alternate given name for the player under the NHL feed's Czech key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.de` | `string` | Alternate given name for the player under the NHL feed's German key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.es` | `string` | Alternate given name for the player under the NHL feed's Spanish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.fi` | `string` | Alternate given name for the player under the NHL feed's Finnish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.sk` | `string` | Alternate given name for the player under the NHL feed's Slovak key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.sv` | `string` | Alternate given name for the player under the NHL feed's Swedish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.fr` | `string` | Alternate given name for the player under the NHL feed's French key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `lastName.default` | `string` | Family name of the goal scorer as rendered in the NHL feed's default English locale. |
| `lastName.cs` | `string` | Alternate rendering of the family name published under the NHL feed's Czech key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.fi` | `string` | Alternate rendering of the family name published under the NHL feed's Finnish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.sk` | `string` | Alternate rendering of the family name published under the NHL feed's Slovak key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.sv` | `string` | Alternate rendering of the family name published under the NHL feed's Swedish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.de` | `string` | Alternate rendering of the player's family name under the NHL feed's German key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.es` | `string` | Alternate rendering of the player's family name under the NHL feed's Spanish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.fr` | `string` | Alternate rendering of the family name published under the NHL feed's French key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `name.default` | `string` | Abbreviated name of the player as published in the NHL feed's default English locale. |
| `name.cs` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Czech key, differing from the default by diacritics or by an alternate given-name form. |
| `name.de` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's German key, differing from the default by diacritics or by an alternate given-name form. |
| `name.es` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Spanish key, differing from the default by diacritics or by an alternate given-name form. |
| `name.fi` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Finnish key, differing from the default by diacritics or by an alternate given-name form. |
| `name.sk` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Slovak key, differing from the default by diacritics or by an alternate given-name form. |
| `name.sv` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Swedish key, differing from the default by diacritics or by an alternate given-name form. |
| `name.fr` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's French key, differing from the default by diacritics or by an alternate given-name form. |
| `teamAbbrev.default` | `string` | Three-letter code of the team that scored the goal, resolving to the home club exactly when isHome is true and to the visitor otherwise. |
| `headshot` | `string` | URL to the player headshot image. |
| `highlightClipSharingUrl` | `string` | Shareable URL for the goal highlight clip. |
| `highlightClip` | `number \| bigint` | Highlight clip identifier. |
| `discreteClip` | `number \| bigint` | Discrete clip identifier. |
| `goalsToDate` | `number \| bigint` | Goals the scorer has this season, this one included. |
| `awayScore` | `number \| bigint` | Away team score after the goal. |
| `homeScore` | `number \| bigint` | Home team score after the goal. |
| `leadingTeamAbbrev.default` | `string` | Three-letter code of the team ahead on the scoreboard immediately after this goal, null exactly when the goal tied the game and not always the scoring team. |
| `timeInPeriod` | `string` | Time elapsed in the period when the goal was scored (MM:SS). |
| `shotType` | `string` | Type of shot on the goal. |
| `goalModifier` | `string` | Special kind of goal, for example "empty-net" or "own-goal"; "none" otherwise. |
| `assists` | `string` | Assists. |
| `pptReplayUrl` | `string` | URL to the play replay, if available. |
| `homeTeamDefendingSide` | `string` | Side of the ice the home team is defending. |
| `isHome` | `boolean` | Whether the scoring team is the home team. |
| `game_id` | `string` | Unique game identifier. |
| `period_number` | `number \| bigint` | Period number (1-3 regulation, 4+ OT). |
| `period_type` | `string` | Period type (REG/OT/SO). |
| `goalInGame` | `number \| bigint` | Running goal count credited to the scorer within this game at the time of the goal. |
| `discreteClipFr` | `number \| bigint` | Numeric NHL video identifier of the French-language standalone clip of the goal, always a different asset id from discreteClip. |
| `highlightClipSharingUrlFr` | `string` | Shareable nhl.com URL for the French-language highlight clip; its trailing numeric segment is the same id carried in highlightClipFr. |
| `highlightClipFr` | `number \| bigint` | NHL video id of the French-language highlight clip for the goal. Stored as Float64 even though it is a whole 13-digit identifier, so cast before using it as a key. |

## `loadNhlScratches`

Release: [nhl_scratches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_scratches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_scratches/scratches_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlScratches({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_scratches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlScratchesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `id` | `string` | Unique player identifier. |
| `firstName` | `string` | Scorer first name (localized list). |
| `lastName` | `string` | Scorer last name (localized list). |
| `game_id` | `string` | Unique game identifier. |

## `loadNhlShifts`

Release: [nhl_shifts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_shifts) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_shifts/shifts_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlShifts({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_shifts(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlShiftsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `event_team` | `string` | Team associated with the shift change. |
| `period` | `number \| bigint` | Period number. |
| `period_time` | `string` | Elapsed time in the period (MM:SS). |
| `period_seconds` | `number \| bigint` | Elapsed seconds in the period. |
| `game_seconds` | `number \| bigint` | Elapsed seconds in the game. |
| `num_on` | `number \| bigint` | Number of players coming on (line change). |
| `players_on` | `string` | Names of players coming on. |
| `ids_on` | `string` | Player ids coming on. |
| `num_off` | `number \| bigint` | Number of players going off (line change). |
| `players_off` | `string` | Names of players going off. |
| `ids_off` | `string` | Player ids going off. |
| `event` | `string` | Event description label. |
| `event_type` | `string` | Standardized event type code. |
| `game_seconds_remaining` | `number \| bigint` | Seconds remaining in regulation. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |

## `loadNhlShootout`

Release: [nhl_shootout](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_shootout) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_shootout/shootout_summary_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlShootout({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_shootout(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlShootoutRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `home` | `number \| bigint` | Whether the player's team was home. |
| `away` | `number \| bigint` | Away team shots in the period. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |
| `sequence` | `number \| bigint` | Sequence order of the season row. |
| `playerId` | `string` | Player identifier involved in the event. |
| `teamAbbrev.default` | `string` | Three-letter code of the shooting player's team; null on the per-game summary row that instead carries the home and away shootout goal totals. |
| `firstName.default` | `string` | Given name of the shooter in the feed's default English locale; null on the per-game summary row. |
| `firstName.cs` | `string` | Alternate given name published under the NHL feed's Czech key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.de` | `string` | Alternate given name published under the NHL feed's German key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.es` | `string` | Alternate given name published under the NHL feed's Spanish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.fi` | `string` | Alternate given name published under the NHL feed's Finnish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.sk` | `string` | Alternate given name published under the NHL feed's Slovak key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `firstName.sv` | `string` | Alternate given name published under the NHL feed's Swedish key. Verified against the data it is frequently a different name form rather than a re-spelling (Joshua published as Josh, Aliaksei as Alexei), so it is not a reliable transliteration of the default. |
| `lastName.default` | `string` | Family name of the shooter in the feed's default English locale; null on the per-game summary row. |
| `lastName.cs` | `string` | Alternate rendering of the family name published under the NHL feed's Czech key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.fi` | `string` | Alternate rendering of the family name published under the NHL feed's Finnish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.sk` | `string` | Alternate rendering of the family name published under the NHL feed's Slovak key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `lastName.sv` | `string` | Alternate rendering of the family name published under the NHL feed's Swedish key. It differs from the default in orthography -- usually restoring diacritics the default folds to ASCII, though for some names it strips them instead -- so treat it as an alternate spelling, not a canonical one. |
| `shotType` | `string` | Type of shot on the goal. |
| `result` | `string` | Attempt result (goal/save/miss). |
| `headshot` | `string` | URL to the player headshot image. |
| `gameWinner` | `boolean` | True on the single attempt per shootout credited as the game-deciding goal, false on every other attempt and null on the per-game summary row. |
| `homeScore` | `number \| bigint` | Home team score after the goal. |
| `awayScore` | `number \| bigint` | Away team score after the goal. |
| `discreteClip` | `number \| bigint` | Discrete clip identifier. |
| `discreteClipFr` | `number \| bigint` | Numeric NHL video identifier of the French-language clip of the shootout attempt, distinct from the id in discreteClip. |
| `highlightClipSharingUrl` | `string` | Shareable URL for the goal highlight clip. |
| `highlightClipSharingUrlFr` | `string` | Shareable URL of the French-language broadcast highlight clip for the shootout attempt. |
| `highlightClip` | `number \| bigint` | Highlight clip identifier. |
| `highlightClipFr` | `number \| bigint` | NHL video identifier of the French-language highlight clip for the shootout attempt. |

## `loadNhlShotsByPeriod`

Release: [nhl_shots_by_period](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_shots_by_period) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_shots_by_period/shots_by_period_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlShotsByPeriod({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_shots_by_period(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlShotsByPeriodRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `period` | `number \| bigint` | Period number. |
| `period_type` | `string` | Period type (REG/OT/SO). |
| `max_regulation_periods` | `number \| bigint` | Number of regulation periods the game format defines before overtime, constant at 3 for every row in the published seasons. |
| `ot_periods` | `number \| bigint` | Overtime period ordinal taken from the NHL period descriptor, populated only from the second overtime onward so period 5 rows carry 2 and all other rows are null. |
| `away` | `number \| bigint` | Away team shots in the period. |
| `home` | `number \| bigint` | Whether the player's team was home. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |

## `loadNhlSkaterBoxscores`

Release: [nhl_skater_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_skater_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_skater_boxscores/skater_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlSkaterBoxscores({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_skater_boxscores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlSkaterBoxscoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `home_away` | `string` | Home or away indicator. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbrev` | `string` | Team abbreviation. |
| `player_id` | `string` | Unique player identifier. |
| `player_name` | `string` | Player name. |
| `sweater_number` | `number \| bigint` | Jersey number. |
| `position` | `string` | Player position. |
| `goals` | `number \| bigint` | Goals scored. |
| `assists` | `number \| bigint` | Assists. |
| `points` | `number \| bigint` | Total points (goals + assists). |
| `plus_minus` | `number \| bigint` | Plus/minus rating. |
| `pim` | `number \| bigint` | Penalty minutes. |
| `hits` | `number \| bigint` | Hits. |
| `power_play_goals` | `number \| bigint` | Goals scored on the power play. |
| `shots_on_goal` | `number \| bigint` | Shots that were saved or scored. |
| `faceoff_winning_pctg` | `number` | Faceoff win percentage. |
| `toi` | `string` | Time on ice. |
| `blocked_shots` | `number \| bigint` | Opponents' shot attempts blocked by the player. |
| `shifts` | `number \| bigint` | CONSTANT false in every published row: the shift-chart block is not carried on this asset. An availability flag, not a shift count. |
| `giveaways` | `number \| bigint` | Giveaways. |
| `takeaways` | `number \| bigint` | Takeaways. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |

## `loadNhlTeamBoxscores`

Release: [nhl_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_team_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_team_boxscores/team_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlTeamBoxscores({ seasons: 2010 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_team_boxscores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlTeamBoxscoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `home_away` | `string` | Home or away indicator. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbrev` | `string` | Team abbreviation. |
| `team_name` | `string` | Team name. |
| `goals` | `number \| bigint` | Goals scored. |
| `shots_on_goal` | `number \| bigint` | Shots that were saved or scored. |
| `pim` | `number \| bigint` | Penalty minutes. |
| `hits` | `number \| bigint` | Hits. |
| `blocked_shots` | `number \| bigint` | Opponents' shot attempts blocked by the team. |
| `giveaways` | `number \| bigint` | Giveaways. |
| `takeaways` | `number \| bigint` | Takeaways. |
| `power_play_goals` | `number \| bigint` | Goals scored on the power play. |
| `faceoff_win_pctg` | `number` | Faceoff win percentage. |
| `saves` | `number \| bigint` | Saves made. |
| `save_pctg` | `number` | Save percentage. |
| `goals_against` | `number \| bigint` | Goals against. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year (echoed from arg). |
| `game_date` | `string` | Game date. |

## `loadNhlThreeStars`

Release: [nhl_three_stars](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_three_stars) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_three_stars/three_stars_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlThreeStars({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_three_stars(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlThreeStarsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `star` | `number \| bigint` | Star ranking (1, 2, or 3). |
| `playerId` | `string` | NHL player id of the star. |
| `teamAbbrev` | `string` | Team abbreviation of the star. |
| `headshot` | `string` | URL to the player headshot image. |
| `name.default` | `string` | Abbreviated name of the player as published in the NHL feed's default English locale. |
| `name.cs` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Czech key, differing from the default by diacritics or by an alternate given-name form. |
| `name.sk` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Slovak key, differing from the default by diacritics or by an alternate given-name form. |
| `name.fi` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Finnish key, differing from the default by diacritics or by an alternate given-name form. |
| `name.sv` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Swedish key, differing from the default by diacritics or by an alternate given-name form. |
| `name.de` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's German key, differing from the default by diacritics or by an alternate given-name form. |
| `name.es` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's Spanish key, differing from the default by diacritics or by an alternate given-name form. |
| `name.fr` | `string` | Alternate abbreviated name (first initial plus family name) published under the NHL feed's French key, differing from the default by diacritics or by an alternate given-name form. |
| `sweaterNo` | `number \| bigint` | Jersey number. |
| `position` | `string` | Player position. |
| `goals` | `number \| bigint` | Goals scored. |
| `assists` | `number \| bigint` | Assists. |
| `points` | `number \| bigint` | Total points (goals + assists). |
| `goalsAgainstAverage` | `number` | Goals-against average (goalies). |
| `savePctg` | `number` | Save percentage (goalies). |
| `game_id` | `string` | Unique game identifier. |
| `winner_id` | `string` | NHL player id of the winning goalie. |
| `winner_name` | `string` | Name of the winning goalie. |
| `loser_id` | `string` | NHL player id of the losing goalie. |
| `loser_name` | `string` | Name of the losing goalie. |

## `loadNhlGroups`

Release: [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_groups/nhl_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. nhl:metropolitan) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlGroups();
// snake_case alias (py/R parity): sdv.nhl.load_nhl_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nhl"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (ENDING year: 2025 = the 2024-25 season). |
| `last_season` | `number` | Last season in which the group had at least one member (ENDING year: 2025 = the 2024-25 season). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadNhlGroupSeasons`

Release: [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_groups/nhl_group_seasons.parquet`

:::caution[Coverage]
One season-less file: one row per group per season it existed, with its name, short name, abbreviation and parent group AS OF that season (never today's label applied to the past) and its member count. season is the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlGroupSeasons();
// snake_case alias (py/R parity): sdv.nhl.load_nhl_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nhl"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (ENDING year: 2025 = the 2024-25 season). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadNhlGroupAliases`

Release: [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_groups/nhl_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (espn, nhl) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlGroupAliases();
// snake_case alias (py/R parity): sdv.nhl.load_nhl_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nhl"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: espn, nhl); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (ENDING year: 2025 = the 2024-25 season); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (ENDING year: 2025 = the 2024-25 season); null = unbounded (still in use). |

## `loadNhlTeamGroupSeasons`

Release: [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_groups/nhl_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team per season: the SDV subdivision, conference and division group ids the team belonged to that season (null where a level does not apply), the team name as of that season, where the membership came from, and whether a second source agreed (null when only one source covers the season). team_id is a string: the ESPN team id where ESPN covers the team, otherwise the NHL id; team_id_source names the id space. season is the ENDING year (2025 = the 2024-25 season); seasons 1918-2026. No 2005 asset (the 2004-05 lockout).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1918) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlTeamGroupSeasons({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nhl"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (ENDING year: 2025 = the 2024-25 season). |
| `team_id` | `string` | Team id as a string: the ESPN team id where ESPN covers the team, otherwise the league's own id; team_id_source says which. |
| `team_id_source` | `string` | Id space of team_id (in this table: espn, nhl). |
| `team_name` | `string` | Team name as of that season, not today's. |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season (e.g. FBS / FCS, Division I); null where the league has no subdivision level. |
| `conference_id` | `string` | SDV group_id of the team's conference that season; null where the team had no conference (an independent, or a season played without conferences). |
| `division_id` | `string` | SDV group_id of the team's division that season; null where the level does not apply. |
| `source` | `string` | Source the membership was taken from -- the most reliable per-season source for that era. |
| `sources_agree` | `boolean` | Whether a second source agreed on the membership; null when only one source covers the season. |
| `notes` | `string` | Builder notes on the team-season, such as a source disagreement or which of several listed memberships was kept. |

## `loadNhlTeamAliases`

Release: [nhl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_groups/nhl_team_aliases.parquet`

:::caution[Coverage]
One season-less file: every id and name another source (cbs, fox, nhl, yahoo) uses for a team, keyed on the ESPN team id (team_id, a string; team_id_source = espn), with the seasons the source shows it on that team (valid_from / valid_to, inclusive; both null for an undated curated map). id_kind says whether source_id is the source's id for this sport's team or one id for every sport of a school; a name-only row has a null source_id. A source id means something only within its source (Fox 25 is not ESPN 25), so filter on source before joining on source_id. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlTeamAliases();
// snake_case alias (py/R parity): sdv.nhl.load_nhl_team_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlTeamAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nhl"). |
| `team_id` | `string` | ESPN team id the alias points to, as a string (e.g. "150"); the same id as team_id in load_nhl_team_group_seasons. Join on it to reach ESPN team data. |
| `team_id_source` | `string` | Id space of team_id; always "espn" in this table. |
| `source` | `string` | Provider that uses this id or name (in this table: cbs, fox, nhl, yahoo). |
| `source_id` | `string` | The source's own id for the team (e.g. Fox 25, Yahoo nba.t.1); null for a name-only row. It means something only within its source (Fox 25 is Ohio State, ESPN 25 is California), so filter on source first. |
| `id_kind` | `string` | "team" when source_id is the source's id for this sport's team, or "school" when it is one id for every sport of a school (the stats.ncaa.org org id, 247Sports institutionKey, On3 orgKey). |
| `name_kind` | `string` | Kind of label in value: "name" or "abbreviation"; null when the row carries only an id. An id with both a name and an abbreviation is two rows. |
| `value` | `string` | The source's own spelling of the team name or abbreviation; null when the row carries only an id. |
| `valid_from` | `number` | First season the source shows this id or name on the team, inclusive (ENDING year: 2025 = the 2024-25 season); null, with valid_to, for an undated curated map. |
| `valid_to` | `number` | Last season the source shows this id or name on the team, inclusive (ENDING year: 2025 = the 2024-25 season); null, with valid_from, for an undated curated map. A gap in the source splits the window into two rows. |
| `match_method` | `string` | How the row was tied to the ESPN team: "deterministic" (a formula or shared key, e.g. Yahoo \{league\}.t.\{espn id\}; CFBD ids are ESPN ids), "crosswalk" (carried from a published crosswalk leg), "curated" (a cited map), or for a hand-captured team directory row "alias", "exact_name" (normalized name) or "dict" (curated name dictionary). |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadNcaaMhockeyGroups`

Release: [ncaa_mhockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mhockey_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mhockey_groups/ncaa_mhockey_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the D-I root subdivision ncaa_mhockey:d1 and the conferences) with the first and last season it had members. group_id is SDV's own id (e.g. ncaa_mhockey:hockey-east) and names a lineage: a rename that keeps continuity keeps the id (the MAAC's hockey league, Atlantic Hockey and Atlantic Hockey America are one id), a new body gets a new one (the CCHA revived in 2021-22 is ncaa_mhockey:ccha, the original ncaa_mhockey:ccha-1971), and notes records each call. Seasons are the ENDING year (2026 = the 2025-26 season); coverage is men's D-I from 1999 (1998-99, USCHO's first archived season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNcaaMhockeyGroups();
// snake_case alias (py/R parity): sdv.nhl.load_ncaa_mhockey_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMhockeyGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_mhockey"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\} (e.g. ncaa_mhockey:hockey-east). It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "subdivision" (the D-I root, ncaa_mhockey:d1) or "conference"; college hockey has no league or division level here. |
| `first_season` | `number` | First season in which the group had at least one member (ENDING year (2026 = the 2025-26 season)). |
| `last_season` | `number` | Last season in which the group had at least one member (ENDING year (2026 = the 2025-26 season)); 2027 for a group still active in the current season. |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats (e.g. a past member ESPN still lists); null when there are none. |

## `loadNcaaMhockeyGroupSeasons`

Release: [ncaa_mhockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mhockey_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mhockey_groups/ncaa_mhockey_group_seasons.parquet`

:::caution[Coverage]
One season-less file: one row per group per season it existed, with its name, short name, abbreviation and parent group AS OF that season (never today's label applied to the past) and its member count. USCHO shows today's conference names, so the per-season labels come from sdv-reference-data's cited curated/ncaa_mhockey_groups.csv windows. season is the ENDING year (2026 = the 2025-26 season); 1999-2027.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNcaaMhockeyGroupSeasons();
// snake_case alias (py/R parity): sdv.nhl.load_ncaa_mhockey_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMhockeyGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_mhockey"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\} (e.g. ncaa_mhockey:hockey-east). It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (ENDING year (2026 = the 2025-26 season)). |
| `level` | `string` | Hierarchy level of the group: "subdivision" (the D-I root, ncaa_mhockey:d1) or "conference"; college hockey has no league or division level here. |
| `name` | `string` | Full name of the group as of that season, not today's name (e.g. 'ECAC Hockey League' through 2007, 'ECAC Hockey' from 2008). |
| `short_name` | `string` | Short display name of the group as of that season (e.g. 'Hockey East'). |
| `abbreviation` | `string` | Abbreviation of the group as of that season (e.g. 'HEA', 'D-I'). |
| `parent_group_id` | `string` | group_id one level up as of that season: ncaa_mhockey:d1 for every conference; null for the ncaa_mhockey:d1 root itself. |
| `n_teams` | `number` | Number of member teams in the group that season (for the d1 root, every D-I team in USCHO's standings that season). |

## `loadNcaaMhockeyGroupAliases`

Release: [ncaa_mhockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mhockey_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mhockey_groups/ncaa_mhockey_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug, code and source id that a source (espn, uscho, sdv) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null valid_to = still in use). ESPN rows start in 2025 (2024-25), the first season ESPN's core groups track membership. Match a source's conference label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNcaaMhockeyGroupAliases();
// snake_case alias (py/R parity): sdv.nhl.load_ncaa_mhockey_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMhockeyGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_mhockey"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\} (e.g. ncaa_mhockey:hockey-east). It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: espn, uscho, sdv); 'uscho' is USCHO's standings, 'espn' ESPN's core college-hockey groups, and 'sdv' marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group as a string: USCHO's conference id or ESPN's group id (e.g. '52' for Hockey East); null for sdv rows. |
| `name_kind` | `string` | Kind of label in value: 'name', 'short_name', 'abbreviation' (sdv, espn), 'slug' (espn) or 'code' (USCHO's conference code, e.g. 'he'). |
| `value` | `string` | The label exactly as the source writes it; match a source's conference label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (ENDING year (2026 = the 2025-26 season)); never null in the published table. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (ENDING year (2026 = the 2025-26 season)); null = unbounded (still in use). |

## `loadNcaaMhockeyTeamGroupSeasons`

Release: [ncaa_mhockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mhockey_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mhockey_groups/ncaa_mhockey_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team per season: the SDV subdivision (always ncaa_mhockey:d1) and conference group ids the team belonged to that season (conference_id null for an independent; division_id always null), the team name as USCHO listed it that season, the source (uscho: USCHO's D-I standings, on every row), and whether ESPN's core groups agreed (set from 2025 = 2024-25 on, null before, as ESPN's older trees are frozen, and null for a team ESPN's group lists do not carry, such as Maryville in 2027). team_id is a string ESPN team id (team_id_source espn on every row), mapped from USCHO's team slug by sdv-reference-data's curated/ncaa_hockey_espn_teams.csv; usually the school id, but some newer programs have one id per gender (LIU: men 110133, women 2341). season is the ENDING year (2026 = the 2025-26 season); seasons 1999-2027, and 2021 (2020-21) holds only the 51 teams USCHO's standings list that season.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNcaaMhockeyTeamGroupSeasons({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_ncaa_mhockey_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMhockeyTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_mhockey"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (ENDING year (2026 = the 2025-26 season)). |
| `team_id` | `string` | ESPN men's college-hockey team id as a string (Utf8, as published), e.g. '103' for Boston College; usually the school's ESPN id, but a few newer programs have a separate id per gender. |
| `team_id_source` | `string` | Id space of team_id; always 'espn' in this table. |
| `team_name` | `string` | Team name as USCHO listed it that season, not today's (e.g. 'MSU-Mankato' in 1999, 'Minnesota State' from 2000). |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season; always 'ncaa_mhockey:d1'. |
| `conference_id` | `string` | SDV group_id of the team's conference that season (e.g. 'ncaa_mhockey:hockey-east'); null for a D-I independent. |
| `division_id` | `string` | SDV group_id of the team's division; always null, as college hockey has no division level. |
| `source` | `string` | Source the membership was taken from; always 'uscho' (USCHO's per-season D-I standings). |
| `sources_agree` | `boolean` | Whether ESPN's core college-hockey groups put the team in the same conference that season (an independent agrees when ESPN files it under its Independent group); null before 2025 and for a team missing from ESPN's group lists. |
| `notes` | `string` | Builder notes: 'uscho=\<USCHO team slug\>', then '; independent' for a team with no conference, and an ESPN disagreement or gap ('; ESPN: \<group_id\>', '; not in ESPN's group lists') where there is one. |

## `loadNcaaWhockeyGroups`

Release: [ncaa_whockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_whockey_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_whockey_groups/ncaa_whockey_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the D-I root subdivision ncaa_whockey:d1 and the conferences) with the first and last season it had members. group_id is SDV's own id (e.g. ncaa_whockey:hockey-east) and names a lineage: a rename that keeps continuity keeps the id (the CHA's women's division and Atlantic Hockey America are one id), a new body gets a new one, and notes records each call. Seasons are the ENDING year (2026 = the 2025-26 season); coverage is women's D-I from 1999 (1998-99, USCHO's first archived season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNcaaWhockeyGroups();
// snake_case alias (py/R parity): sdv.nhl.load_ncaa_whockey_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWhockeyGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_whockey"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\} (e.g. ncaa_whockey:hockey-east). It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "subdivision" (the D-I root, ncaa_whockey:d1) or "conference"; college hockey has no league or division level here. |
| `first_season` | `number` | First season in which the group had at least one member (ENDING year (2026 = the 2025-26 season)). |
| `last_season` | `number` | Last season in which the group had at least one member (ENDING year (2026 = the 2025-26 season)); 2027 for a group still active in the current season. |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats (e.g. a past member ESPN still lists); null when there are none. |

## `loadNcaaWhockeyGroupSeasons`

Release: [ncaa_whockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_whockey_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_whockey_groups/ncaa_whockey_group_seasons.parquet`

:::caution[Coverage]
One season-less file: one row per group per season it existed, with its name, short name, abbreviation and parent group AS OF that season (never today's label applied to the past) and its member count. USCHO shows today's conference names, so the per-season labels come from sdv-reference-data's cited curated/ncaa_whockey_groups.csv windows. season is the ENDING year (2026 = the 2025-26 season); 1999-2027.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNcaaWhockeyGroupSeasons();
// snake_case alias (py/R parity): sdv.nhl.load_ncaa_whockey_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWhockeyGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_whockey"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\} (e.g. ncaa_whockey:hockey-east). It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (ENDING year (2026 = the 2025-26 season)). |
| `level` | `string` | Hierarchy level of the group: "subdivision" (the D-I root, ncaa_whockey:d1) or "conference"; college hockey has no league or division level here. |
| `name` | `string` | Full name of the group as of that season, not today's name (e.g. 'College Hockey America' through 2024, 'Atlantic Hockey America' from 2025). |
| `short_name` | `string` | Short display name of the group as of that season (e.g. 'Hockey East'). |
| `abbreviation` | `string` | Abbreviation of the group as of that season (e.g. 'HEA', 'D-I'). |
| `parent_group_id` | `string` | group_id one level up as of that season: ncaa_whockey:d1 for every conference; null for the ncaa_whockey:d1 root itself. |
| `n_teams` | `number` | Number of member teams in the group that season (for the d1 root, every D-I team in USCHO's standings that season). |

## `loadNcaaWhockeyGroupAliases`

Release: [ncaa_whockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_whockey_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_whockey_groups/ncaa_whockey_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, code and source id that a source (uscho, sdv) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null valid_to = still in use). ESPN lists no women's college-hockey groups, so there are no espn rows. Match a source's conference label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNcaaWhockeyGroupAliases();
// snake_case alias (py/R parity): sdv.nhl.load_ncaa_whockey_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWhockeyGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_whockey"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\} (e.g. ncaa_whockey:hockey-east). It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: uscho, sdv); 'uscho' is USCHO's standings and 'sdv' marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group as a string: USCHO's conference id (e.g. '5' for women's Hockey East); null for sdv rows. |
| `name_kind` | `string` | Kind of label in value: 'name', 'short_name', 'abbreviation' (sdv) or 'code' (USCHO's conference code, e.g. 'he'). |
| `value` | `string` | The label exactly as the source writes it; match a source's conference label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (ENDING year (2026 = the 2025-26 season)); never null in the published table. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (ENDING year (2026 = the 2025-26 season)); null = unbounded (still in use). |

## `loadNcaaWhockeyTeamGroupSeasons`

Release: [ncaa_whockey_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_whockey_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_whockey_groups/ncaa_whockey_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team per season: the SDV subdivision (always ncaa_whockey:d1) and conference group ids the team belonged to that season (conference_id null for an independent; division_id always null), the team name as USCHO listed it that season and the source (uscho: USCHO's D-I standings, on every row); ESPN lists no women's groups, so sources_agree is null on every row. team_id is a string ESPN team id (team_id_source espn on every row), mapped from USCHO's team slug by sdv-reference-data's curated/ncaa_hockey_espn_teams.csv; usually the school id, but some newer programs have one id per gender (LIU: women 2341, men 110133). season is the ENDING year (2026 = the 2025-26 season); seasons 1999-2027 (1999 and 2000, before the 2001 start of the NCAA women's championship, are the top level the builder treats as D-I), and 2021 (2020-21) holds only the 30 teams USCHO's standings list that season.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNcaaWhockeyTeamGroupSeasons({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_ncaa_whockey_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWhockeyTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_whockey"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (ENDING year (2026 = the 2025-26 season)). |
| `team_id` | `string` | ESPN women's college-hockey team id as a string (Utf8, as published), e.g. '103' for Boston College; usually the school's ESPN id, but a few newer programs have a separate id per gender. |
| `team_id_source` | `string` | Id space of team_id; always 'espn' in this table. |
| `team_name` | `string` | Team name as USCHO listed it that season, not today's (e.g. 'MSU-Mankato' through 2003, 'Minnesota State' from 2004). |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season; always 'ncaa_whockey:d1'. |
| `conference_id` | `string` | SDV group_id of the team's conference that season (e.g. 'ncaa_whockey:hockey-east'); null for a D-I independent. |
| `division_id` | `string` | SDV group_id of the team's division; always null, as college hockey has no division level. |
| `source` | `string` | Source the membership was taken from; always 'uscho' (USCHO's per-season D-I standings). |
| `sources_agree` | `boolean` | Whether a second source agreed on the membership; always null here, because ESPN lists no women's college-hockey groups and USCHO is the only source. |
| `notes` | `string` | Builder notes: 'uscho=\<USCHO team slug\>', then '; independent' for a team with no conference. |

## `loadNhlFutures`

Release: [espn_nhl_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_futures) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nhl_futures/futures_{season}.parquet`

:::caution[Coverage]
ESPN's NHL futures board as captured daily: one row per (snapshot day, market, sportsbook, player or team). Every price so far is DraftKings'. A market still open repeats on every as_of_date, so filter to one snapshot before counting. season is the END year like the other NHL loaders, so 2027 is the 2026-27 season and the first one published. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlFutures({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_futures(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlFuturesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). A market still open repeats on every snapshot, so filter to one as_of_date before counting rows. |
| `league` | `string` | League code ("nhl" on every row). |
| `season` | `number \| bigint` | Season the market belongs to (Int64), keyed by its END year (2027 for the 2026-27 season). |
| `future_id` | `string` | ESPN id of the futures market (Int64); with as_of_date, provider_id and the athlete or team id it keys the row. |
| `future_name` | `string` | Name of the futures market as ESPN writes it. |
| `provider_id` | `string` | ESPN id of the sportsbook that set the price (Int64; 100 = DraftKings). |
| `provider_name` | `string` | Name of the sportsbook that set the price. |
| `athlete_id` | `string` | ESPN athlete id of the player the price is for (Int64); null in a team market. |
| `team_id` | `string` | ESPN team id the price is for (Int64); null in a player market. |
| `value` | `string` | American price as ESPN writes it, a signed string ("+50000", "-150"). |
| `odds_american` | `number \| bigint` | value as a number (Int64): the profit on a 100 stake when positive, the stake that wins 100 when negative. |

## `loadNhlEdgeSkaterSeason`

Release: [nhl_edge_skater_season](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_edge_skater_season) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_edge_skater_season/nhl_edge_skater_season_{season}.parquet`

:::caution[Coverage]
One row per (skater, game type): skating speed, bursts and distance, shot speed, zone time, zone starts, and shots by distance. Built from the public NHL EDGE pages. EDGE starts in 2021-22, and season is the END year like the other NHL loaders, so 2022 is the first season. game_type is 2 for the regular season and 3 for the playoffs: filter on it before adding or ranking rows. current_team_abbrev is the club EDGE lists for the player today, not the season's club. Percentiles are among the season's forwards or defensemen, whichever the skater is. Speeds are in km/h, while burst and shot-speed bands are in mph. The live source is nhl_edge_season.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2022) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlEdgeSkaterSeason({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_edge_skater_season(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlEdgeSkaterSeasonRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season's end year (2024 for 2023-24). |
| `game_type` | `number \| bigint` | 2 for the regular season, 3 for the playoffs. |
| `player_id` | `string` | NHL player id of the skater (Int64). |
| `player_name` | `string` | Player's first and last name. |
| `current_team_abbrev` | `string` | The player's current or last club as EDGE lists it today, not the season's club. |
| `position` | `string` | Skater's position: C, L, R or D. |
| `shoots` | `string` | Hand the skater shoots with, L or R. |
| `games_played` | `number \| bigint` | Games played, over every club the player was with that season. |
| `assists` | `number \| bigint` | Assists by the skater. |
| `points` | `number \| bigint` | Points: goals plus assists. |
| `top_speed` | `number` | Top skating speed in km/h. |
| `top_speed_percentile` | `number` | EDGE percentile of top_speed among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `speed_bursts_18` | `number \| bigint` | Skating bursts from 18 to 20 mph. |
| `speed_bursts_18_percentile` | `number` | EDGE percentile of speed_bursts_18 among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `speed_bursts_20` | `number \| bigint` | Skating bursts from 20 to 22 mph. |
| `speed_bursts_20_percentile` | `number` | EDGE percentile of speed_bursts_20 among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `speed_bursts_22` | `number \| bigint` | Skating bursts over 22 mph. |
| `speed_bursts_22_percentile` | `number` | EDGE percentile of speed_bursts_22 among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `distance_km` | `number` | Kilometers skated. |
| `distance_km_percentile` | `number` | EDGE percentile of distance_km among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `distance_km_per_60` | `number` | Kilometers skated per 60 minutes. |
| `distance_km_per_60_percentile` | `number` | EDGE percentile of distance_km_per_60 among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `distance_km_es` | `number` | Kilometers skated at even strength. |
| `distance_km_per_60_es` | `number` | Kilometers skated per 60 minutes at even strength. |
| `distance_km_pp` | `number` | Kilometers skated on the power play. |
| `distance_km_per_60_pp` | `number` | Kilometers skated per 60 minutes on the power play. |
| `distance_km_pk` | `number` | Kilometers skated on the penalty kill. |
| `distance_km_per_60_pk` | `number` | Kilometers skated per 60 minutes on the penalty kill. |
| `distance_km_max_game` | `number` | Most kilometers skated in one game. |
| `distance_km_max_game_percentile` | `number` | EDGE percentile of distance_km_max_game among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `distance_km_max_period` | `number` | Most kilometers skated in one period. |
| `distance_km_max_period_percentile` | `number` | EDGE percentile of distance_km_max_period among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `top_shot_speed` | `number` | Hardest shot in km/h. |
| `top_shot_speed_percentile` | `number` | EDGE percentile of top_shot_speed among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `avg_shot_speed` | `number` | Average shot speed in km/h. |
| `avg_shot_speed_percentile` | `number` | EDGE percentile of avg_shot_speed among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `shots_70_to_80_mph` | `number \| bigint` | Shot attempts at 70 to 80 mph. |
| `shots_70_to_80_mph_percentile` | `number` | EDGE percentile of shots_70_to_80_mph among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `shots_80_to_90_mph` | `number \| bigint` | Shot attempts at 80 to 90 mph. |
| `shots_80_to_90_mph_percentile` | `number` | EDGE percentile of shots_80_to_90_mph among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `shots_90_to_100_mph` | `number \| bigint` | Shot attempts at 90 to 100 mph. |
| `shots_90_to_100_mph_percentile` | `number` | EDGE percentile of shots_90_to_100_mph among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `shots_over_100_mph` | `number \| bigint` | Shot attempts over 100 mph. |
| `shots_over_100_mph_percentile` | `number` | EDGE percentile of shots_over_100_mph among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `oz_time_pct` | `number` | Share of time with the puck in the offensive zone, 0 to 1. |
| `oz_time_pct_percentile` | `number` | EDGE percentile of oz_time_pct among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `nz_time_pct` | `number` | Share of time with the puck in the neutral zone, 0 to 1. |
| `nz_time_pct_percentile` | `number` | EDGE percentile of nz_time_pct among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `dz_time_pct` | `number` | Share of time with the puck in the defensive zone, 0 to 1. |
| `dz_time_pct_percentile` | `number` | EDGE percentile of dz_time_pct among the season's forwards or defensemen, whichever the skater is, 0 to 1; a lower value gets a higher percentile. |
| `oz_time_pct_es` | `number` | Share of time with the puck in the offensive zone at even strength, 0 to 1. |
| `nz_time_pct_es` | `number` | Share of time with the puck in the neutral zone at even strength, 0 to 1. |
| `dz_time_pct_es` | `number` | Share of time with the puck in the defensive zone at even strength, 0 to 1. |
| `oz_time_pct_pp` | `number` | Share of time with the puck in the offensive zone on the power play, 0 to 1. |
| `nz_time_pct_pp` | `number` | Share of time with the puck in the neutral zone on the power play, 0 to 1. |
| `dz_time_pct_pp` | `number` | Share of time with the puck in the defensive zone on the power play, 0 to 1. |
| `oz_time_pct_pk` | `number` | Share of time with the puck in the offensive zone on the penalty kill, 0 to 1. |
| `nz_time_pct_pk` | `number` | Share of time with the puck in the neutral zone on the penalty kill, 0 to 1. |
| `dz_time_pct_pk` | `number` | Share of time with the puck in the defensive zone on the penalty kill, 0 to 1. |
| `oz_start_pct` | `number` | Share of the skater's zone starts that were in the offensive zone, 0 to 1. |
| `oz_start_pct_percentile` | `number` | EDGE percentile of oz_start_pct among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `nz_start_pct` | `number` | Share of the skater's zone starts that were in the neutral zone, 0 to 1. |
| `nz_start_pct_percentile` | `number` | EDGE percentile of nz_start_pct among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `dz_start_pct` | `number` | Share of the skater's zone starts that were in the defensive zone, 0 to 1. |
| `dz_start_pct_percentile` | `number` | EDGE percentile of dz_start_pct among the season's forwards or defensemen, whichever the skater is, 0 to 1; a lower value gets a higher percentile. |
| `sog` | `number \| bigint` | Shots on goal in the season's games of that type. |
| `sog_percentile` | `number` | EDGE percentile of sog among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `goals` | `number \| bigint` | Goals scored in the season's games of that type. |
| `goals_percentile` | `number` | EDGE percentile of goals among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `shooting_pct` | `number` | Goals per shot on goal, 0 to 1. |
| `shooting_pct_percentile` | `number` | EDGE percentile of shooting_pct among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `sog_high` | `number \| bigint` | Shots on goal from the high-danger area. |
| `sog_high_percentile` | `number` | EDGE percentile of sog_high among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `goals_high` | `number \| bigint` | Goals scored from the high-danger area. |
| `goals_high_percentile` | `number` | EDGE percentile of goals_high among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `shooting_pct_high` | `number` | Goals per shot on goal from the high-danger area, 0 to 1. |
| `shooting_pct_high_percentile` | `number` | EDGE percentile of shooting_pct_high among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `sog_mid` | `number \| bigint` | Shots on goal from mid-range. |
| `sog_mid_percentile` | `number` | EDGE percentile of sog_mid among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `goals_mid` | `number \| bigint` | Goals scored from mid-range. |
| `goals_mid_percentile` | `number` | EDGE percentile of goals_mid among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `shooting_pct_mid` | `number` | Goals per shot on goal from mid-range, 0 to 1. |
| `shooting_pct_mid_percentile` | `number` | EDGE percentile of shooting_pct_mid among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `sog_long` | `number \| bigint` | Shots on goal from long range. |
| `sog_long_percentile` | `number` | EDGE percentile of sog_long among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `goals_long` | `number \| bigint` | Goals scored from long range. |
| `goals_long_percentile` | `number` | EDGE percentile of goals_long among the season's forwards or defensemen, whichever the skater is, 0 to 1. |
| `shooting_pct_long` | `number` | Goals per shot on goal from long range, 0 to 1. |
| `shooting_pct_long_percentile` | `number` | EDGE percentile of shooting_pct_long among the season's forwards or defensemen, whichever the skater is, 0 to 1. |

## `loadNhlEdgeGoalieSeason`

Release: [nhl_edge_goalie_season](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_edge_goalie_season) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_edge_goalie_season/nhl_edge_goalie_season_{season}.parquet`

:::caution[Coverage]
One row per (goalie, game type): save percentage overall, at five on five and by shot distance, with EDGE percentiles among the season's goalies. Built from the public NHL EDGE pages. EDGE starts in 2021-22, and season is the END year like the other NHL loaders, so 2022 is the first season. game_type is 2 for the regular season and 3 for the playoffs: filter on it before adding or ranking rows. current_team_abbrev is the club EDGE lists for the player today, not the season's club. For a few goalies EDGE's goals_against is one off the league's official total. The live source is nhl_edge_season with kind='goalie'.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2022) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlEdgeGoalieSeason({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_edge_goalie_season(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlEdgeGoalieSeasonRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season's end year (2024 for 2023-24). |
| `game_type` | `number \| bigint` | 2 for the regular season, 3 for the playoffs. |
| `player_id` | `string` | NHL player id of the goalie (Int64). |
| `player_name` | `string` | Player's first and last name. |
| `current_team_abbrev` | `string` | The player's current or last club as EDGE lists it today, not the season's club. |
| `catches` | `string` | Hand the goalie catches with, L or R. |
| `games_played` | `number \| bigint` | Games played, over every club the player was with that season. |
| `wins` | `number \| bigint` | Games won by the goalie. |
| `losses` | `number \| bigint` | Regulation losses by the goalie. |
| `ot_losses` | `number \| bigint` | Overtime and shootout losses by the goalie. |
| `goals_against_avg` | `number` | Goals the goalie allowed per 60 minutes. |
| `goals_against_avg_percentile` | `number` | EDGE percentile of goals_against_avg among the season's goalies, 0 to 1; a lower value gets a higher percentile. |
| `goal_differential_per_60` | `number` | Goals for minus goals against with the goalie in net, per 60 minutes. |
| `goal_differential_per_60_percentile` | `number` | EDGE percentile of goal_differential_per_60 among the season's goalies, 0 to 1. |
| `goal_support_avg` | `number` | Goals the goalie's team scored with the goalie in net, per 60 minutes. |
| `goal_support_avg_percentile` | `number` | EDGE percentile of goal_support_avg among the season's goalies, 0 to 1. |
| `point_pct` | `number` | Share of possible standings points won in the goalie's games, 0 to 1. |
| `point_pct_percentile` | `number` | EDGE percentile of point_pct among the season's goalies, 0 to 1. |
| `games_above_900` | `number \| bigint` | Starts in which the goalie's save percentage was above .900. |
| `games_above_900_percentile` | `number` | EDGE percentile of games_above_900 among the season's goalies, 0 to 1. |
| `games_above_900_pct` | `number` | Share of the goalie's starts with a save percentage above .900, 0 to 1. |
| `games_above_900_pct_percentile` | `number` | EDGE percentile of games_above_900_pct among the season's goalies, 0 to 1. |
| `save_pct_5v5` | `number` | Goalie's save percentage at five on five, 0 to 1. |
| `save_pct_5v5_percentile` | `number` | EDGE percentile of save_pct_5v5 among the season's goalies, 0 to 1. |
| `save_pct_5v5_close` | `number` | Goalie's save percentage at five on five with the score close, 0 to 1. |
| `save_pct_5v5_close_percentile` | `number` | EDGE percentile of save_pct_5v5_close among the season's goalies, 0 to 1. |
| `shots_against_5v5` | `number \| bigint` | Shots on goal the goalie faced at five on five. |
| `shots_against_5v5_percentile` | `number` | EDGE percentile of shots_against_5v5 among the season's goalies, 0 to 1. |
| `shots_against_5v5_per_60` | `number` | Shots on goal the goalie faced per 60 minutes at five on five. |
| `shots_against_5v5_per_60_percentile` | `number` | EDGE percentile of shots_against_5v5_per_60 among the season's goalies, 0 to 1. |
| `shots_against` | `number \| bigint` | Shots on goal the goalie faced. |
| `shots_against_percentile` | `number` | EDGE percentile of shots_against among the season's goalies, 0 to 1. |
| `saves` | `number \| bigint` | Saves by the goalie. |
| `saves_percentile` | `number` | EDGE percentile of saves among the season's goalies, 0 to 1. |
| `goals_against` | `number \| bigint` | Goals the goalie allowed. |
| `goals_against_percentile` | `number` | EDGE percentile of goals_against among the season's goalies, 0 to 1; a lower value gets a higher percentile. |
| `save_pct` | `number` | Goalie's saves per shot faced, 0 to 1. |
| `save_pct_percentile` | `number` | EDGE percentile of save_pct among the season's goalies, 0 to 1. |
| `shots_against_high` | `number \| bigint` | Shots on goal the goalie faced from the high-danger area. |
| `shots_against_high_percentile` | `number` | EDGE percentile of shots_against_high among the season's goalies, 0 to 1. |
| `saves_high` | `number \| bigint` | Saves by the goalie on shots from the high-danger area. |
| `saves_high_percentile` | `number` | EDGE percentile of saves_high among the season's goalies, 0 to 1. |
| `goals_against_high` | `number \| bigint` | Goals the goalie allowed from the high-danger area. |
| `goals_against_high_percentile` | `number` | EDGE percentile of goals_against_high among the season's goalies, 0 to 1; a lower value gets a higher percentile. |
| `save_pct_high` | `number` | Goalie's saves per shot faced from the high-danger area, 0 to 1. |
| `save_pct_high_percentile` | `number` | EDGE percentile of save_pct_high among the season's goalies, 0 to 1. |
| `shots_against_mid` | `number \| bigint` | Shots on goal the goalie faced from mid-range. |
| `shots_against_mid_percentile` | `number` | EDGE percentile of shots_against_mid among the season's goalies, 0 to 1. |
| `saves_mid` | `number \| bigint` | Saves by the goalie on shots from mid-range. |
| `saves_mid_percentile` | `number` | EDGE percentile of saves_mid among the season's goalies, 0 to 1. |
| `goals_against_mid` | `number \| bigint` | Goals the goalie allowed from mid-range. |
| `goals_against_mid_percentile` | `number` | EDGE percentile of goals_against_mid among the season's goalies, 0 to 1; a lower value gets a higher percentile. |
| `save_pct_mid` | `number` | Goalie's saves per shot faced from mid-range, 0 to 1. |
| `save_pct_mid_percentile` | `number` | EDGE percentile of save_pct_mid among the season's goalies, 0 to 1. |
| `shots_against_long` | `number \| bigint` | Shots on goal the goalie faced from long range. |
| `shots_against_long_percentile` | `number` | EDGE percentile of shots_against_long among the season's goalies, 0 to 1. |
| `saves_long` | `number \| bigint` | Saves by the goalie on shots from long range. |
| `saves_long_percentile` | `number` | EDGE percentile of saves_long among the season's goalies, 0 to 1. |
| `goals_against_long` | `number \| bigint` | Goals the goalie allowed from long range. |
| `goals_against_long_percentile` | `number` | EDGE percentile of goals_against_long among the season's goalies, 0 to 1; a lower value gets a higher percentile. |
| `save_pct_long` | `number` | Goalie's saves per shot faced from long range, 0 to 1. |
| `save_pct_long_percentile` | `number` | EDGE percentile of save_pct_long among the season's goalies, 0 to 1. |

## `loadNhlEdgeTeamSeason`

Release: [nhl_edge_team_season](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_edge_team_season) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_edge_team_season/nhl_edge_team_season_{season}.parquet`

:::caution[Coverage]
One row per (team, game type): the team's skating, shot speed, zone time and shots by distance, with EDGE's ranks. Built from the public NHL EDGE pages. EDGE starts in 2021-22, and season is the END year like the other NHL loaders, so 2022 is the first season. game_type is 2 for the regular season and 3 for the playoffs: filter on it before adding or ranking rows. The live source is nhl_edge_season with kind='team'.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2022) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlEdgeTeamSeason({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_edge_team_season(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlEdgeTeamSeasonRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season's end year (2024 for 2023-24). |
| `game_type` | `number \| bigint` | 2 for the regular season, 3 for the playoffs. |
| `team_id` | `string` | NHL id of the team (Int64). |
| `team_abbrev` | `string` | Team abbreviation, e.g. "TOR". |
| `team_name` | `string` | Team nickname, e.g. "Maple Leafs". |
| `conference` | `string` | Name of the team's conference, e.g. "Eastern". |
| `division` | `string` | Name of the team's division, e.g. "Atlantic". |
| `games_played` | `number \| bigint` | Games the team played, of that game type. |
| `wins` | `number \| bigint` | Games the team won, of that game type. |
| `losses` | `number \| bigint` | Games the team lost in regulation. |
| `ot_losses` | `number \| bigint` | Games the team lost in overtime or a shootout. |
| `points` | `number \| bigint` | Standings points the team earned. |
| `top_speed` | `number` | Top skating speed in km/h of the team's fastest skater. |
| `top_speed_rank` | `number \| bigint` | Team's EDGE rank in top_speed, 1 is best. |
| `speed_bursts_18` | `number \| bigint` | Skating bursts from 18 to 20 mph. |
| `speed_bursts_18_rank` | `number \| bigint` | Team's EDGE rank in speed_bursts_18, 1 is best. |
| `speed_bursts_20` | `number \| bigint` | Skating bursts from 20 to 22 mph. |
| `speed_bursts_20_rank` | `number \| bigint` | Team's EDGE rank in speed_bursts_20, 1 is best. |
| `speed_bursts_22` | `number \| bigint` | Skating bursts over 22 mph. |
| `speed_bursts_22_rank` | `number \| bigint` | Team's EDGE rank in speed_bursts_22, 1 is best. |
| `distance_km` | `number` | Kilometers skated. |
| `distance_km_rank` | `number \| bigint` | Team's EDGE rank in distance_km, 1 is best. |
| `distance_km_per_60` | `number` | Kilometers skated per 60 minutes. |
| `distance_km_per_60_rank` | `number \| bigint` | Team's EDGE rank in distance_km_per_60, 1 is best. |
| `distance_km_es` | `number` | Kilometers skated at even strength. |
| `distance_km_per_60_es` | `number` | Kilometers skated per 60 minutes at even strength. |
| `distance_km_pp` | `number` | Kilometers skated on the power play. |
| `distance_km_per_60_pp` | `number` | Kilometers skated per 60 minutes on the power play. |
| `distance_km_pk` | `number` | Kilometers skated on the penalty kill. |
| `distance_km_per_60_pk` | `number` | Kilometers skated per 60 minutes on the penalty kill. |
| `distance_km_max_game` | `number` | Most kilometers skated in one game. |
| `distance_km_max_game_rank` | `number \| bigint` | Team's EDGE rank in distance_km_max_game, 1 is best. |
| `distance_km_max_period` | `number` | Most kilometers skated in one period. |
| `distance_km_max_period_rank` | `number \| bigint` | Team's EDGE rank in distance_km_max_period, 1 is best. |
| `top_shot_speed` | `number` | Hardest shot in km/h. |
| `top_shot_speed_rank` | `number \| bigint` | Team's EDGE rank in top_shot_speed, 1 is best. |
| `avg_shot_speed` | `number` | Average shot speed in km/h. |
| `avg_shot_speed_rank` | `number \| bigint` | Team's EDGE rank in avg_shot_speed, 1 is best. |
| `shots_70_to_80_mph` | `number \| bigint` | Shot attempts at 70 to 80 mph. |
| `shots_80_to_90_mph` | `number \| bigint` | Shot attempts at 80 to 90 mph. |
| `shots_90_to_100_mph` | `number \| bigint` | Shot attempts at 90 to 100 mph. |
| `shots_90_to_100_mph_rank` | `number \| bigint` | Team's EDGE rank in shots_90_to_100_mph, 1 is best. |
| `shots_over_100_mph` | `number \| bigint` | Shot attempts over 100 mph. |
| `shots_over_100_mph_rank` | `number \| bigint` | Team's EDGE rank in shots_over_100_mph, 1 is best. |
| `oz_time_pct` | `number` | Share of time with the puck in the offensive zone, 0 to 1. |
| `oz_time_pct_rank` | `number \| bigint` | Team's EDGE rank in oz_time_pct, 1 is best. |
| `nz_time_pct` | `number` | Share of time with the puck in the neutral zone, 0 to 1. |
| `nz_time_pct_rank` | `number \| bigint` | Team's EDGE rank in nz_time_pct, 1 is best. |
| `dz_time_pct` | `number` | Share of time with the puck in the defensive zone, 0 to 1. |
| `dz_time_pct_rank` | `number \| bigint` | Team's EDGE rank in dz_time_pct, 1 is best (lowest first). |
| `oz_time_pct_es` | `number` | Share of time with the puck in the offensive zone at even strength, 0 to 1. |
| `nz_time_pct_es` | `number` | Share of time with the puck in the neutral zone at even strength, 0 to 1. |
| `dz_time_pct_es` | `number` | Share of time with the puck in the defensive zone at even strength, 0 to 1. |
| `oz_time_pct_pp` | `number` | Share of time with the puck in the offensive zone on the power play, 0 to 1. |
| `nz_time_pct_pp` | `number` | Share of time with the puck in the neutral zone on the power play, 0 to 1. |
| `dz_time_pct_pp` | `number` | Share of time with the puck in the defensive zone on the power play, 0 to 1. |
| `oz_time_pct_pk` | `number` | Share of time with the puck in the offensive zone on the penalty kill, 0 to 1. |
| `nz_time_pct_pk` | `number` | Share of time with the puck in the neutral zone on the penalty kill, 0 to 1. |
| `dz_time_pct_pk` | `number` | Share of time with the puck in the defensive zone on the penalty kill, 0 to 1. |
| `shot_attempt_differential` | `number` | Team shot attempts for minus against, per game. |
| `shot_attempt_differential_rank` | `number \| bigint` | Team's EDGE rank in shot_attempt_differential, 1 is best. |
| `sog_differential` | `number` | Team shots on goal for minus against, per game. |
| `sog_differential_rank` | `number \| bigint` | Team's EDGE rank in sog_differential, 1 is best. |
| `sog` | `number \| bigint` | Shots on goal in the season's games of that type. |
| `sog_rank` | `number \| bigint` | Team's EDGE rank in sog, 1 is best. |
| `goals` | `number \| bigint` | Goals scored in the season's games of that type. |
| `goals_rank` | `number \| bigint` | Team's EDGE rank in goals, 1 is best. |
| `shooting_pct` | `number` | Goals per shot on goal, 0 to 1. |
| `shooting_pct_rank` | `number \| bigint` | Team's EDGE rank in shooting_pct, 1 is best. |
| `sog_high` | `number \| bigint` | Shots on goal from the high-danger area. |
| `sog_high_rank` | `number \| bigint` | Team's EDGE rank in sog_high, 1 is best. |
| `goals_high` | `number \| bigint` | Goals scored from the high-danger area. |
| `goals_high_rank` | `number \| bigint` | Team's EDGE rank in goals_high, 1 is best. |
| `shooting_pct_high` | `number` | Goals per shot on goal from the high-danger area, 0 to 1. |
| `shooting_pct_high_rank` | `number \| bigint` | Team's EDGE rank in shooting_pct_high, 1 is best. |
| `sog_mid` | `number \| bigint` | Shots on goal from mid-range. |
| `sog_mid_rank` | `number \| bigint` | Team's EDGE rank in sog_mid, 1 is best. |
| `goals_mid` | `number \| bigint` | Goals scored from mid-range. |
| `goals_mid_rank` | `number \| bigint` | Team's EDGE rank in goals_mid, 1 is best. |
| `shooting_pct_mid` | `number` | Goals per shot on goal from mid-range, 0 to 1. |
| `shooting_pct_mid_rank` | `number \| bigint` | Team's EDGE rank in shooting_pct_mid, 1 is best. |
| `sog_long` | `number \| bigint` | Shots on goal from long range. |
| `sog_long_rank` | `number \| bigint` | Team's EDGE rank in sog_long, 1 is best. |
| `goals_long` | `number \| bigint` | Goals scored from long range. |
| `goals_long_rank` | `number \| bigint` | Team's EDGE rank in goals_long, 1 is best. |
| `shooting_pct_long` | `number` | Goals per shot on goal from long range, 0 to 1. |
| `shooting_pct_long_rank` | `number \| bigint` | Team's EDGE rank in shooting_pct_long, 1 is best. |

## `loadNhlEdgeSkatingValue`

Release: [nhl_edge_skating_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_edge_skating_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_edge_skating_value/nhl_edge_skating_value_{season}.parquet`

:::caution[Coverage]
One row per skater of the regular season: nhl_edge_skating_value over load_nhl_edge_skater_season, an equal-weight composite of top speed, distance, bursts of 20 to 22 mph and offensive-zone time. Built from the public NHL EDGE pages. EDGE starts in 2021-22, and season is the END year like the other NHL loaders, so 2022 is the first season. Scores are relative to every skater with a game, few or many, so a skater with little ice time scores low on distance: join games_played from load_nhl_edge_skater_season to set a floor.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2022) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlEdgeSkatingValue({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_edge_skating_value(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlEdgeSkatingValueRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | NHL player id of the skater (Int64). |
| `season` | `number \| bigint` | Season's end year (2024 for 2023-24). |
| `top_speed` | `number` | Skater's top skating speed from the EDGE data, used as a component of `skating_value`. |
| `distance_km` | `number` | Distance the skater covered on the ice, in kilometers, used as a component of `skating_value`. |
| `speed_bursts_20` | `number` | Skating bursts from 20 to 22 mph, used as a component of `skating_value`. |
| `oz_time_pct` | `number` | Share of time spent in the offensive zone, as a fraction from 0 to 1, used as a component of `skating_value`. |
| `skating_value` | `number` | Weighted mean z-score of top_speed, distance_km, speed_bursts_20 and oz_time_pct across the season's skaters. |
| `skating_value_rank` | `number \| bigint` | Rank of skating_value in the season, 1 = highest. |

## `loadNhlCoaches`

Release: [espn_nhl_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nhl_coaches/coaches_{season}.parquet`

:::caution[Coverage]
ESPN's NHL head coaches as captured daily: one row per (snapshot day, coach), 32 a day. team_id is null on every row so far, because ESPN's coach record for this league names no team. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. season is the END year like the other NHL loaders, so 2027 is the 2026-27 season and the first one published.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlCoaches({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). Every coach repeats on every snapshot, so filter to one as_of_date for the current list. |
| `league` | `string` | League code ("nhl" on every row). |
| `season` | `number \| bigint` | Season of the snapshot (Int64), keyed by its END year (2027 for the 2026-27 season). |
| `coach_id` | `string` | ESPN coach id (Int64). |
| `first_name` | `string` | Coach's first name. |
| `last_name` | `string` | Coach's last name. |
| `team_id` | `string` | ESPN team id of the team they coach (Int64); null on every row so far, because ESPN's coach record for this league names no team. Use coach_id. |
| `experience` | `number \| bigint` | Years of head-coaching experience as ESPN lists it (Int64); null on most rows. |

## `loadNhlEventOdds`

Release: [espn_nhl_event_odds](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_event_odds) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nhl_event_odds/event_odds_{season}.parquet`

:::caution[Coverage]
ESPN's NHL pregame betting lines as captured daily: one row per (snapshot day, game, sportsbook) with the moneyline, puck line and total, each as opened and as it stood at the snapshot. Every line so far is DraftKings'. A game still to be played repeats on every as_of_date. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. seasons is the END year, so 2027 is the 2026-27 season and the first one published; the file has no season column.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlEventOdds({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_event_odds(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlEventOddsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). A game still to be played repeats on every snapshot, so filter to one as_of_date, or keep the last one per event_id, before counting games. |
| `league` | `string` | League code ("nhl" on every row). |
| `event_id` | `string` | ESPN event (game) id (Int64). |
| `event_date` | `Date` | Scheduled start of the game (UTC). |
| `status_state` | `string` | State of the game at the snapshot; "pre" (not started) on every row so far. |
| `provider_id` | `string` | ESPN id of the sportsbook (Int64; 100 = DraftKings). |
| `provider_name` | `string` | Name of the sportsbook; ESPN writes the same book as both "DraftKings" and "Draft Kings", so group on provider_id. |
| `details` | `string` | ESPN's short text of the line, naming the favorite (e.g. "FLA -125"). |
| `spread` | `number` | Current puck line from the home team's side, in goals: negative when the home team is favored. |
| `over_under` | `number` | Current over/under line for the total goals. |
| `home_team_id` | `string` | ESPN team id of the home team (Int64). |
| `away_team_id` | `string` | ESPN team id of the away team (Int64). |
| `home_favorite` | `boolean` | ESPN's flag that the home team is the favorite. |
| `away_favorite` | `boolean` | ESPN's flag that the away team is the favorite. |
| `home_moneyline_open` | `number \| bigint` | American moneyline price on the home team when the book opened the game (Int64). |
| `home_moneyline_close` | `number \| bigint` | American moneyline price on the home team at the snapshot (Int64). ESPN calls the latest price the close, also before the game starts. |
| `away_moneyline_open` | `number \| bigint` | American moneyline price on the away team when the book opened the game (Int64). |
| `away_moneyline_close` | `number \| bigint` | American moneyline price on the away team at the snapshot (Int64). ESPN calls the latest price the close, also before the game starts. |
| `home_spread_open` | `number` | Opening puck line from the home team's side, in goals; negative when the home team was favored. |
| `home_spread_close` | `number` | Puck line at the snapshot from the home team's side, in goals; negative when the home team is favored. |
| `home_spread_odds_open` | `number \| bigint` | American price on the home team's side of the opening puck line (Int64). |
| `home_spread_odds_close` | `number \| bigint` | American price on the home team's side of the puck line at the snapshot (Int64). |
| `away_spread_odds_open` | `number \| bigint` | American price on the away team's side of the opening puck line (Int64). |
| `away_spread_odds_close` | `number \| bigint` | American price on the away team's side of the puck line at the snapshot (Int64). |
| `total_open` | `number` | Opening over/under line for the total goals. |
| `total_close` | `number` | Over/under line for the total goals at the snapshot. |
| `over_odds_open` | `number \| bigint` | American price on the over of the opening total (Int64). |
| `over_odds_close` | `number \| bigint` | American price on the over of the total at the snapshot (Int64). |
| `under_odds_open` | `number \| bigint` | American price on the under of the opening total (Int64). |
| `under_odds_close` | `number \| bigint` | American price on the under of the total at the snapshot (Int64). |

## `loadNhlInjuries`

Release: [espn_nhl_injuries](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_injuries) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nhl_injuries/injuries_{season}.parquet`

:::caution[Coverage]
ESPN's NHL injury list as captured daily: one row per (snapshot day, athlete). A player still listed repeats on every as_of_date, so filter to one snapshot for the current list. Snapshots start on September 8, 2026 and are only added to: ESPN lists the present, not the past. season is the END year like the other NHL loaders; the 2026 file holds only the September 8 to 14, 2026 snapshots, taken before ESPN moved to the new season, and 2027 starts on September 15.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlInjuries({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_injuries(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlInjuriesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | UTC date the snapshot was taken. ESPN reports current state only, so the file stacks one snapshot per day (a rerun replaces that day's rows). |
| `league` | `string` | League code ("nhl" on every row). |
| `season` | `number \| bigint` | Season ESPN's injuries payload reports (Int64), keyed by its END year (2027 for the 2026-27 season). |
| `team_id` | `string` | ESPN team id (Int64; joins to the ESPN roster and schedule assets). |
| `team_display_name` | `string` | Team's full display name on ESPN (e.g. Edmonton Oilers). |
| `injury_id` | `string` | ESPN identifier of the injury record. Several players can share one, so key rows on as_of_date and athlete_id. |
| `athlete_id` | `string` | ESPN athlete id (Int64), recovered from the player-card link (or the headshot URL) because ESPN omits athlete.id on this endpoint. |
| `athlete_display_name` | `string` | Athlete's full name on ESPN. |
| `athlete_short_name` | `string` | Athlete's short name on ESPN (e.g. A. Thompson). |
| `athlete_position` | `string` | Position abbreviation (e.g. D, LW). |
| `athlete_position_name` | `string` | Position name (e.g. Left Wing). |
| `status` | `string` | Injury status as displayed (e.g. Injured Reserve, Day-To-Day). |
| `injury_date` | `string` | Date and time ESPN gives the injury record, ISO 8601 in UTC (e.g. 2026-09-08T20:42Z); can be long before as_of_date. |
| `type_id` | `string` | ESPN identifier of the injury status type. |
| `type_name` | `string` | ESPN constant naming the injury status (e.g. INJURY_STATUS_OUT). |
| `type_abbreviation` | `string` | Injury status abbreviation (e.g. IR, DD). |
| `type_description` | `string` | Injury status in words, mostly lower case (e.g. out, day-to-day). |
| `detail_type` | `string` | Body part or kind of injury from ESPN's details object (e.g. Lower Body, Undisclosed). |
| `detail_location` | `string` | Body region of the injury; null in every NHL row published so far. |
| `detail_detail` | `string` | Finer detail of the injury (e.g. Surgery, Fracture); null on most rows. |
| `detail_side` | `string` | Side of the body injured (Left, Right or Not Specified); null when not given. |
| `detail_return_date` | `string` | Expected return date as ESPN lists it, a YYYY-MM-DD string. |
| `detail_fantasy_status` | `string` | Fantasy-game status label (e.g. IR, OUT, IR-LT). |
| `short_comment` | `string` | Short news note on the injury; often only the status word. |
| `long_comment` | `string` | Longer news note on the injury; often only the status word. |
| `source_id` | `string` | ESPN identifier of the injury record's source. |
| `source_description` | `string` | Where ESPN's injury record came from (e.g. basic/manual). |

## `loadNhlTransactions`

Release: [espn_nhl_transactions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nhl_transactions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nhl_transactions/transactions_{season}.parquet`

:::caution[Coverage]
ESPN's NHL transactions feed as captured daily since December 16, 2026: one row per team and day of moves, each kept once (unique transaction_key). ESPN's feed reached back to the start of January 2026 at the first capture, so moves of the season before are in the file too: go by transaction_date. The file is named by the season's END year (2027 is 2026-27).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlTransactions({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_transactions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlTransactionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day the transaction was first captured (Date, UTC), not the day it happened; see transaction_date. |
| `league` | `string` | League code ("nhl" on every row). |
| `season` | `number \| bigint` | Season ESPN's transactions feed reported at capture (Int64), keyed by its END year (2027 for the 2026-27 season). It is the same on every row of the file, so moves made before that season began carry it too. |
| `transaction_date` | `Date` | Day ESPN dates the transaction, stored as midnight Pacific time in UTC (07:00 or 08:00 UTC). |
| `team_id` | `string` | ESPN team id of the team that made the move (Int64); joins to the ESPN NHL teams and schedule datasets. |
| `team_abbreviation` | `string` | ESPN abbreviation of the team that made the move. |
| `team_display_name` | `string` | Team's full display name on ESPN (e.g. Edmonton Oilers). |
| `description` | `string` | ESPN's text of the team's moves that day; one row can describe several moves and several players. |
| `transaction_key` | `string` | SHA-1 key of the row, unique in the file: it is how a move already captured is not added twice. |

## `loadNhlUnitRatings`

Release: [nhl_unit_ratings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_unit_ratings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_unit_ratings/nhl_unit_ratings_{season}.parquet`

:::caution[Coverage]
One row per forward line or defense pair, team and season with at least 20 minutes together at 5v5: ice time, expected goals for and against, and a rating shrunk toward the average of the team's units of the same type (its forward lines or its defense pairs). Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlUnitRatings({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_unit_ratings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlUnitRatingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `unit_type` | `string` | "forward_line" (three forwards) or "defense_pair" (two defensemen). |
| `team` | `string` | Abbreviation of the team the unit played for. |
| `unit_ids` | `string` | Player ids of the skaters in the unit, sorted ascending and joined with hyphens in "id-id-id" form; three ids for forward lines, two for defense pairs. |
| `unit_players` | `string` | Last names of the unit's players in the order of unit_ids, joined with hyphens. |
| `toi_minutes` | `number` | Minutes the unit was on the ice together at 5v5. |
| `on_ice_xgf` | `number` | Expected goals for while the unit was on the ice together at 5v5. |
| `on_ice_xga` | `number` | Expected goals against while the unit was on the ice together at 5v5. |
| `on_ice_xgf_pct` | `number` | Share of on-ice expected goals in the unit's favor, as a 0-1 fraction: on_ice_xgf / (on_ice_xgf + on_ice_xga). It is 0.5 when both are zero. |
| `summed_rapm` | `number` | Sum of the unit members' individual 5v5 RAPM ratings in expected goals per 60 minutes (the season's load_nhl_skater_rapm). Players without a rating count as 0. |
| `unit_value` | `number` | Shrinkage-blended unit rating that weights summed_rapm by toi_minutes / (toi_minutes + K) and the team's mean summed_rapm by the remainder, so units with little ice time are pulled toward the team average. |

## `loadNhlTotalGoalsDistribution`

Release: [nhl_total_goals_distribution](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_total_goals_distribution) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_total_goals_distribution/nhl_total_goals_distribution_{season}.parquet`

:::caution[Coverage]
One row per game and total of goals: the probability that the final score adds up to it, from the pregame expected goals. A game's rows sum to 1. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlTotalGoalsDistribution({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_total_goals_distribution(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlTotalGoalsDistributionRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `game_id` | `string` | NHL game id (Int64, e.g. 2025020004): the year the season starts, the game type (02 regular season, 03 playoffs) and the game number. |
| `total_goals` | `number \| bigint` | Total goals in the final score, both teams (0 to 32; an overtime or shootout win adds one). |
| `prob` | `number` | Probability the final score totals exactly total_goals; a game's rows sum to 1, and their prob-weighted mean of total_goals is exp_total in load_nhl_game_predictions. |
| `prob_over` | `number` | Probability the total is above total_goals, the over price for a line of total_goals + 0.5. |

## `loadNhlTeamRatings`

Release: [nhl_team_ratings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_team_ratings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_team_ratings/nhl_team_ratings_{season}.parquet`

:::caution[Coverage]
One row per team and game date: opponent-adjusted expected goals and goals for and against, from the games played before that day, with ranks. Filter to one as_of_date for a table of the league. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlTeamRatings({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_team_ratings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlTeamRatingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `as_of_date` | `Date` | Date the rating is for (Date): it uses only games played before that day. |
| `team` | `string` | Team abbreviation. |
| `adj_xgf` | `number` | Opponent-adjusted, shrunk even-strength expected-goals-for rate of the team. It is the primary offensive rating, where higher is better. |
| `adj_xga` | `number` | Opponent-adjusted, shrunk even-strength expected-goals-against rate of the team. It is the primary defensive rating, where lower is better. |
| `adj_xg_net` | `number` | Net opponent-adjusted, shrunk even-strength expected-goals rating of the team, combining the for and against xG rates. Higher is better. |
| `adj_gf` | `number` | Opponent-adjusted, shrunk even-strength rate of actual goals scored. It is computed alongside the xG rating as a realized-goal sanity check. |
| `adj_ga` | `number` | Opponent-adjusted, shrunk even-strength rate of actual goals allowed. It is computed alongside the xG rating as a realized-goal sanity check, where lower is better. |
| `games` | `number \| bigint` | Regular-season games of the team behind the rating. |
| `off_rank` | `number \| bigint` | Ordinal rank of the team's adj_xgf among the rated teams, where 1 is the highest adjusted xG-for rate. Ties get distinct ranks. |
| `def_rank` | `number \| bigint` | Ordinal rank of the team's adj_xga among the rated teams, where 1 is the lowest adjusted xG-against rate. Ties get distinct ranks. |
| `net_rank` | `number \| bigint` | Ordinal rank of the team's adj_xg_net among the rated teams, where 1 is the best net xG rating. Ties get distinct ranks. |
| `net_z` | `number` | Z-score of the team's adj_xg_net relative to the mean and standard deviation across the rated teams. It is 0.0 when that spread is zero or undefined. |

## `loadNhlSpecialTeamsValue`

Release: [nhl_special_teams_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_special_teams_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_special_teams_value/nhl_special_teams_value_{season}.parquet`

:::caution[Coverage]
One row per skater and season with ice time on the power play or penalty kill: minutes and goals above average in each. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlSpecialTeamsValue({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_special_teams_value(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlSpecialTeamsValueRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `player_id` | `string` | NHL player id (Int64), as in the NHL play-by-play and roster datasets. |
| `pp_toi_minutes` | `number` | Minutes the skater spent on the ice on the power-play side of special-teams stints (any unequal skater count, including a pulled-goalie 6v5 for the trailing team). |
| `pk_toi_minutes` | `number` | Minutes the skater spent on the ice on the shorthanded (penalty-kill) side of special-teams stints with unequal skater counts. |
| `pp_value` | `number` | Power-play value in goals: the skater's equal share of the unit's expected goals for minus the league power-play xG rate applied to that share of ice time, so a unit's skaters sum to its value. |
| `pk_value` | `number` | Penalty-kill value in goals: the league penalty-kill xG-against rate applied to the skater's equal share of shorthanded ice time minus their share of the unit's expected goals against; positive means fewer chances allowed than the league rate. |

## `loadNhlSkaterWar`

Release: [nhl_skater_war](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_skater_war) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_skater_war/nhl_skater_war_{season}.parquet`

:::caution[Coverage]
One row per skater and season: goals and wins above replacement, split into even-strength offense and defense, power play, penalty kill, penalties and faceoffs. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlSkaterWar({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_skater_war(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlSkaterWarRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `player_id` | `string` | NHL player id (Int64), as in the NHL play-by-play and roster datasets. |
| `ev_off` | `number` | Goals above replacement from even-strength offense: the 5v5 offensive rating less the replacement rate, times even-strength ice time. Read it together with ev_def, as the split between the two is less certain than their sum. |
| `ev_def` | `number` | Goals above replacement from even-strength defense: the 5v5 defensive rating less the replacement rate, times even-strength ice time. Read it together with ev_off. |
| `pp` | `number` | Goals above replacement on the power play. |
| `pk` | `number` | Goals above replacement on the penalty kill. |
| `pens` | `number` | Goals above replacement from penalties drawn less penalties taken. |
| `faceoffs` | `number` | Goals above replacement from faceoffs. |
| `gar` | `number` | Goals above replacement: ev_off + ev_def + pp + pk + pens + faceoffs. |
| `war` | `number` | Wins above replacement: gar divided by goals per win, one value for every season (6.596 in the tables published before December 27, 2026). |

## `loadNhlSkaterRapm`

Release: [nhl_skater_rapm](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_skater_rapm) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_skater_rapm/nhl_skater_rapm_{season}.parquet`

:::caution[Coverage]
One row per skater and season: the regularized adjusted plus-minus in expected goals per 60 minutes at 5v5, offense and defense. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlSkaterRapm({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_skater_rapm(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlSkaterRapmRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `player_id` | `string` | NHL player id (Int64), as in the NHL play-by-play and roster datasets. |
| `xg_rapm_off` | `number` | The skater's ridge-regression coefficient on their team's 5v5 expected goals per 60 minutes, with teammates and opponents held fixed; higher is better. |
| `xg_rapm_def` | `number` | The skater's coefficient on the opponent's 5v5 expected goals per 60 minutes, with the sign turned round: positive means fewer expected goals allowed. |
| `xg_rapm` | `number` | xg_rapm_off + xg_rapm_def, in expected goals per 60 minutes of 5v5. |
| `toi_minutes` | `number` | The skater's 5v5 minutes in the season. |

## `loadNhlScoreDistribution`

Release: [nhl_score_distribution](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_score_distribution) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_score_distribution/nhl_score_distribution_{season}.parquet`

:::caution[Coverage]
One row per game and final score: the probability of each of the game's ten most likely scores, from the pregame expected goals. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlScoreDistribution({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_score_distribution(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlScoreDistributionRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `game_id` | `string` | NHL game id (Int64, e.g. 2025020004): the year the season starts, the game type (02 regular season, 03 playoffs) and the game number. |
| `rank` | `number \| bigint` | Scoreline's rank within the game, 1 for the most likely final score. |
| `home_goals` | `number \| bigint` | Home team's goals in this final score (an overtime or shootout win counts as one goal). |
| `away_goals` | `number \| bigint` | Away team's goals in this final score (an overtime or shootout win counts as one goal). |
| `prob` | `number` | Probability the game ends with exactly this score. Only the ten most likely scores of a game are published, so a game's rows sum to less than 1. |
| `prob_beyond_regulation` | `number` | Part of prob from games tied after 60 minutes and settled in overtime or a shootout; zero unless the score is a one-goal margin. |

## `loadNhlPlayerProps`

Release: [nhl_player_props](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_player_props) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_player_props/nhl_player_props_{season}.parquet`

:::caution[Coverage]
One row per player, game and statistic: the pregame projection of shots on goal and of points, with its standard deviation. No market line is attached, so line and p_over are null. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlPlayerProps({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_player_props(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlPlayerPropsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `game_id` | `string` | NHL game id (Int64, e.g. 2025020004): the year the season starts, the game type (02 regular season, 03 playoffs) and the game number. |
| `player_id` | `string` | NHL player id (Int64), as in the NHL play-by-play and roster datasets. |
| `team` | `string` | Abbreviation of the player's team in the game. |
| `opp_team` | `string` | Abbreviation of the opposing team in the game, taken as the other team abbreviation in the same game's skater box scores. Null when no opponent rows are present. |
| `stat` | `string` | Stat family being projected: "shots" (shots on goal) or "points". |
| `proj_mean` | `number` | Projected count of the stat for this player-game. It starts from the player's per-game average over strictly prior games, shrunk toward a forward or defense position prior. That rate is multiplied by an opponent matchup factor (the opponent's adj_xga divided by the league average) and a team game-script volume factor. |
| `proj_sd` | `number` | Standard deviation of the projection, assuming a Poisson distribution, so it equals the square root of proj_mean. |
| `p_over` | `number` | Probability that the stat goes over the prop line. Always null in this output because no market line is attached. |
| `line` | `number` | Prop betting line for the stat. Always null in this output because the projections never use a market line. |
| `game_date` | `Date` | Date of the game (Date). |

## `loadNhlGoalieGsax`

Release: [nhl_goalie_gsax](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_goalie_gsax) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_goalie_gsax/nhl_goalie_gsax_{season}.parquet`

:::caution[Coverage]
One row per goalie and season: unblocked shots faced, expected goals against, goals allowed and goals saved above expected. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlGoalieGsax({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_goalie_gsax(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlGoalieGsaxRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `player_id` | `string` | Goalie's NHL player id (Int64). |
| `goalie` | `string` | Full name of the goalie the shots were credited to (the defending side's goalie on each shot). |
| `shots` | `number \| bigint` | Unblocked shots faced, excluding empty-net shots. |
| `xga` | `number` | Expected goals against, the sum of xg over the shots faced. |
| `ga` | `number \| bigint` | Goals allowed on those shots. |
| `gsax` | `number` | Goals saved above expected, xga minus ga. |
| `gsax_per_60` | `number` | gsax per 60 minutes of the event-span time-on-ice proxy. |

## `loadNhlGamePredictions`

Release: [nhl_game_predictions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nhl_game_predictions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nhl_game_predictions/nhl_game_predictions_{season}.parquet`

:::caution[Coverage]
One row per game: pregame expected goals, win and regulation-tie probabilities from the two teams' ratings on that day. The first games of a season, before a team has a rating, are null. Built by fastRhockey-nhl-data from the NHL's play-by-play and shift charts. season is the END year, 2010 on.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nhl.loadNhlGamePredictions({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nhl.load_nhl_game_predictions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNhlGamePredictionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `game_id` | `string` | NHL game id (Int64, e.g. 2025020004): the year the season starts, the game type (02 regular season, 03 playoffs) and the game number. |
| `game_date` | `Date` | Date of the game (Date). |
| `as_of_date` | `Date` | Date the prediction is made for (Date): it uses only games played before that day. |
| `home_team` | `string` | Home team abbreviation. |
| `away_team` | `string` | Away team abbreviation. |
| `neutral_site` | `boolean` | Whether the game counts as neutral-site, where no home-ice edge is applied. False on every row so far, the games played abroad included. |
| `exp_margin` | `number` | Expected home margin in goals from the two teams' ratings on that day. Null, like every projection column, on the season's first games, when a team has no rating yet. |
| `home_win_prob` | `number` | Probability the home team wins, overtime and shootout included. |
| `exp_total` | `number` | Expected total goals in the final score. |
| `market_edge` | `number` | exp_margin less the closing puck line; null when no closing line is attached. |
| `home_reg_win_prob` | `number` | Probability the home team leads after 60 minutes. |
| `reg_tie_prob` | `number` | Probability the game is tied after 60 minutes. |
| `away_reg_win_prob` | `number` | Probability the away team leads after 60 minutes. |
| `exp_home_reg_goals` | `number` | Expected home goals in the first 60 minutes. |
| `exp_away_reg_goals` | `number` | Expected away goals in the first 60 minutes. |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
