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


# `sdv.nba` — dataset loaders

92 loaders reading the published sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadNbaPbp`](#loadnbapbp) | [espn_nba_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_pbp) | 2002+ |
| [`loadNbaPercentiles`](#loadnbapercentiles) | [espn_nba_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_percentiles) | 1994+ |
| [`loadNbaPlayerBoxscore`](#loadnbaplayerboxscore) | [espn_nba_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_player_boxscores) | 1994+ |
| [`loadNbaSchedule`](#loadnbaschedule) | [espn_nba_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_schedules) | 1994+ |
| [`loadNbaTeamBoxscore`](#loadnbateamboxscore) | [espn_nba_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_team_boxscores) | 1994+ |
| [`loadNbaGameRosters`](#loadnbagamerosters) | [espn_nba_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_game_rosters) | 1994+ |
| [`loadNbaOfficials`](#loadnbaofficials) | [espn_nba_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_officials) | 1994+ |
| [`loadNbaShots`](#loadnbashots) | [espn_nba_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_shots) | 2002+ |
| [`loadNbaStandings`](#loadnbastandings) | [espn_nba_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_standings) | 2002+ |
| [`loadNbaPlayerSeasonStats`](#loadnbaplayerseasonstats) | [espn_nba_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_player_season_stats) | 1994+ |
| [`loadNbaTeamSeasonStats`](#loadnbateamseasonstats) | [espn_nba_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_team_season_stats) | 1994+ |
| [`loadNbaDraft`](#loadnbadraft) | [espn_nba_draft](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_draft) | 2003+ |
| [`loadNbaRosters`](#loadnbarosters) | [espn_nba_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_rosters) | 2025+ |
| [`loadNbaDepthCharts`](#loadnbadepthcharts) | [espn_nba_depthcharts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_depthcharts) | 2027+ |
| [`loadNbaStatsSchedules`](#loadnbastatsschedules) | [nba_stats_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_schedules) | 1996+ |
| [`loadNbaStatsCoaches`](#loadnbastatscoaches) | [nba_stats_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_coaches) | 1996+ |
| [`loadNbaStatsDraft`](#loadnbastatsdraft) | [nba_stats_draft](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_draft) | 1996+ |
| [`loadNbaStatsGameRosters`](#loadnbastatsgamerosters) | [nba_stats_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_rosters) | 1996+ |
| [`loadNbaStatsLineups`](#loadnbastatslineups) | [nba_stats_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_lineups) | 2007+ |
| [`loadNbaStatsLineupsV3`](#loadnbastatslineupsv3) *(deprecated)* | [nba_stats_game_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_lineups) | 1996+ |
| [`loadNbaStatsMetricCurves`](#loadnbastatsmetriccurves) | [nba_stats_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_metric_curves) | 1996+ |
| [`loadNbaStatsOfficials`](#loadnbastatsofficials) | [nba_stats_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_officials) | 1996+ |
| [`loadNbaStatsPbp`](#loadnbastatspbp) | [nba_stats_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_pbp) | 1996+ |
| [`loadNbaStatsPossessions`](#loadnbastatspossessions) | [nba_stats_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_possessions) | 1996+ |
| [`loadNbaStatsGameLineups`](#loadnbastatsgamelineups) | [nba_stats_game_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_lineups) | 1996+ |
| [`loadNbaStatsGameMatchups`](#loadnbastatsgamematchups) | [nba_stats_game_matchups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_matchups) | 2017+ |
| [`loadNbaStatsInjuryReport`](#loadnbastatsinjuryreport) | [nba_stats_injury_report](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_injury_report) | 2018+ |
| [`loadNbaStatsPbpV3`](#loadnbastatspbpv3) *(deprecated)* | [nba_stats_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_pbp) | 1996+ |
| [`loadNbaStatsPlayerBoxscores`](#loadnbastatsplayerboxscores) | [nba_stats_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_player_boxscores) | 1993+ |
| [`loadNbaStatsPlayerGameLogs`](#loadnbastatsplayergamelogs) | [nba_stats_player_game_logs](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_player_game_logs) | 1996+ |
| [`loadNbaStatsTeamGameLogs`](#loadnbastatsteamgamelogs) | [nba_stats_team_game_logs](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_team_game_logs) | 1996+ |
| [`loadNbaStatsPlayerSeasonStats`](#loadnbastatsplayerseasonstats) | [nba_stats_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_player_season_stats) | 1996+ |
| [`loadNbaStatsPossessionsV3`](#loadnbastatspossessionsv3) *(deprecated)* | [nba_stats_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_possessions) | 1996+ |
| [`loadNbaStatsRollingWindows`](#loadnbastatsrollingwindows) | [nba_stats_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_rolling_windows) | 1996+ |
| [`loadNbaStatsRosters`](#loadnbastatsrosters) | [nba_stats_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_rosters) | 1996+ |
| [`loadNbaStatsShots`](#loadnbastatsshots) | [nba_stats_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_shots) | 1996+ |
| [`loadNbaStatsStandings`](#loadnbastatsstandings) | [nba_stats_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_standings) | 1996+ |
| [`loadNbaStatsTeamBoxscores`](#loadnbastatsteamboxscores) | [nba_stats_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_team_boxscores) | 1993+ |
| [`loadNbaStatsTeamSeasonStats`](#loadnbastatsteamseasonstats) | [nba_stats_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_team_season_stats) | 1996+ |
| [`loadNbaPlayerCrosswalk`](#loadnbaplayercrosswalk) | [nba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_crosswalk) | 2002+ |
| [`loadNbaScheduleCrosswalk`](#loadnbaschedulecrosswalk) | [nba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_crosswalk) | 2002+ |
| [`loadNbaTeamCrosswalk`](#loadnbateamcrosswalk) | [nba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_crosswalk) | 2002+ |
| [`loadNbaPlayerCore`](#loadnbaplayercore) | [espn_nba_player_core](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_player_core) | 1994+ |
| [`loadNbaPlayerImpact`](#loadnbaplayerimpact) | [nba_player_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_player_impact) | 1997+ |
| [`loadNbaBestStretches`](#loadnbabeststretches) | [nba_best_stretches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_best_stretches) | one asset |
| [`loadNbaPlayersFromCollege`](#loadnbaplayersfromcollege) | [nba_college_to_pro](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_college_to_pro) | one asset |
| [`loadNbaCollegeSeasons`](#loadnbacollegeseasons) | [nba_college_to_pro](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_college_to_pro) | one asset |
| [`loadNbaCurrentImpact`](#loadnbacurrentimpact) | [nba_current_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_current_impact) | 2007+ |
| [`loadNbaShotValue`](#loadnbashotvalue) | [nba_shot_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_shot_value) | 1997+ |
| [`loadNbaShotXfg`](#loadnbashotxfg) | [nba_shot_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_shot_value) | 1997+ |
| [`loadNbaTeamPowerIndex`](#loadnbateampowerindex) | [espn_nba_team_power_index](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_team_power_index) | 2017+ |
| [`loadNbaTrackingValue`](#loadnbatrackingvalue) | [nba_tracking_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_tracking_value) | 2014+ |
| [`loadNbaPlaytype`](#loadnbaplaytype) | [nba_playtype](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_playtype) | 2016+ |
| [`loadNbaPlayContextTeam`](#loadnbaplaycontextteam) | [nba_play_context](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_play_context) | 1997+ |
| [`loadNbaPlayContextLineup`](#loadnbaplaycontextlineup) | [nba_play_context](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_play_context) | 1997+ |
| [`loadNbaPlayContextPlayer`](#loadnbaplaycontextplayer) | [nba_play_context](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_play_context) | 1997+ |
| [`loadNbaPlayContextShots`](#loadnbaplaycontextshots) | [nba_play_context](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_play_context) | 1997+ |
| [`loadNbaGroups`](#loadnbagroups) | [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) | one asset |
| [`loadNbaGroupSeasons`](#loadnbagroupseasons) | [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) | one asset |
| [`loadNbaGroupAliases`](#loadnbagroupaliases) | [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) | one asset |
| [`loadNbaTeamGroupSeasons`](#loadnbateamgroupseasons) | [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) | 1971+ |
| [`loadNbaTeamAliases`](#loadnbateamaliases) | [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) | one asset |
| [`loadNbaPlayerAliases`](#loadnbaplayeraliases) | [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) | one asset |
| [`loadNbaStatsDunkScores`](#loadnbastatsdunkscores) | [nba_stats_dunk_scores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_dunk_scores) | 2024+ |
| [`loadNbaStatsGameReportMoments`](#loadnbastatsgamereportmoments) | [nba_stats_game_report_moments](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_report_moments) | 2026+ |
| [`loadNbaStatsGameReportShots`](#loadnbastatsgamereportshots) | [nba_stats_game_report_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_report_shots) | 2026+ |
| [`loadNbaStatsGameReportSpotlights`](#loadnbastatsgamereportspotlights) | [nba_stats_game_report_spotlights](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_report_spotlights) | 2026+ |
| [`loadNbaStatsHandleScores`](#loadnbastatshandlescores) | [nba_stats_handle_scores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_handle_scores) | 2025+ |
| [`loadNbaStatsShotQuality`](#loadnbastatsshotquality) | [nba_stats_shot_quality](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_shot_quality) | 2025+ |
| [`loadNbaStatsTeamStrength`](#loadnbastatsteamstrength) | [nba_stats_team_strength](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_team_strength) | 1996+ |
| [`loadNbaStatsZoneDefense`](#loadnbastatszonedefense) | [nba_stats_zone_defense](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_zone_defense) | 2025+ |
| [`loadNbaOdds`](#loadnbaodds) | [yahoo_nba_odds](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/yahoo_nba_odds) | 2026+ |
| [`loadNbaStatsGravity`](#loadnbastatsgravity) | [nba_stats_gravity](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_gravity) | 2025+ |
| [`loadNbaStatsLeverage`](#loadnbastatsleverage) | [nba_stats_leverage](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_leverage) | 2025+ |
| [`loadNbaOfficialSeasons`](#loadnbaofficialseasons) | [espn_nba_official_seasons](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_official_seasons) | 2000+ |
| [`loadNbaGameTeamSplits`](#loadnbagameteamsplits) | [espn_nba_game_team_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_game_team_splits) | 2007+ |
| [`loadNbaGamePlayerSplits`](#loadnbagameplayersplits) | [espn_nba_game_player_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_game_player_splits) | 2007+ |
| [`loadNbaShotLineups`](#loadnbashotlineups) | [nba_shot_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_shot_lineups) | 1997+ |
| [`loadNbaCoaches`](#loadnbacoaches) | [espn_nba_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_coaches) | 2027+ |
| [`loadNbaFutures`](#loadnbafutures) | [espn_nba_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_futures) | 2027+ |
| [`loadNbaEventOdds`](#loadnbaeventodds) | [espn_nba_event_odds](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_event_odds) | 2027+ |
| [`loadNbaInjuries`](#loadnbainjuries) | [espn_nba_injuries](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_injuries) | 2027+ |
| [`loadNbaTransactions`](#loadnbatransactions) | [espn_nba_transactions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_transactions) | 2027+ |
| [`loadNbaStatsGameRotations`](#loadnbastatsgamerotations) | [nba_stats_game_rotations](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_rotations) | 2015+ |
| [`loadNbaStatsGameHustle`](#loadnbastatsgamehustle) | [nba_stats_game_hustle](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_hustle) | 2015+ |
| [`loadNbaStatsL2m`](#loadnbastatsl2m) | [nba_stats_l2m](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_l2m) | 2018+ |
| [`loadNbaStatsRefereeAssignments`](#loadnbastatsrefereeassignments) | [nba_stats_referee_assignments](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_referee_assignments) | 2015+ |
| [`loadNbaTimeoutHabitsTeam`](#loadnbatimeouthabitsteam) | [nba_timeout_habits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_timeout_habits) | one asset |
| [`loadNbaTimeoutHabitsCoach`](#loadnbatimeouthabitscoach) | [nba_timeout_habits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_timeout_habits) | one asset |
| [`loadNbaGameStints`](#loadnbagamestints) | [nba_game_stints](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_game_stints) | 1997+ |
| [`loadNbaGameUnits`](#loadnbagameunits) | [nba_game_units](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_game_units) | 1997+ |
| [`loadNbaGameOnOff`](#loadnbagameonoff) | [nba_game_on_off](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_game_on_off) | 1997+ |

## `loadNbaPbp`

Release: [espn_nba_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_pbp/play_by_play_{season}.parquet`

:::caution[Coverage]
ESPN sends made free throws with score_value 0 in every season from 2013 to 2019 and on a tenth of them in 2020; those files keep the 0 until they are next rebuilt, so count a made free throw as 1 there. ESPN also left some baskets and free throws out of its feed, so the plays can stop short of the final score: in 16 (2013) and 19 (2016) of 40 sampled games. Files through 2019 also carry older column names not listed here (lag_game_half, lead_game_half).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPbp({ seasons: 2024, columns: ['game_id', 'sequence_number', 'type_text', 'text', 'score_value'] });
// snake_case alias (py/R parity): sdv.nba.load_nba_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_play_number` | `number` | ESPN's play number within the game, starting at 1. Some plays are numbered out of step with the score. Season files carry the corrected order in order_index and in their row order: sort by order_index when the column is there, else by game_play_number. |
| `id` | `string` | Id. |
| `play_id` | `string` | ESPN play id, the same value as id as an Int64, under the name the game-story and win-probability frames use; sdv-py adds it at load when the release does not ship it. |
| `sequence_number` | `number` | ESPN's sequence number for the play. Don't sort by it: in most games some plays would move out of time order. Season files carry the corrected order in order_index; without that column, use game_play_number. |
| `type_id` | `string` | Type identifier (numeric). |
| `type_text` | `string` | Display text for the type field. |
| `text` | `string` | Text description of the play / record. |
| `away_score` | `number` | Away team's score after the play. Rebuilt from the scoring plays in feed order when that reaches the official final (score_source 'rebuilt', or 'patched' where points the feed is missing were filled in from ESPN's scores), otherwise ESPN's per-play value (score_source 'espn'). Seasons published before the repair carry ESPN's per-play value. |
| `home_score` | `number` | Home team's score after the play. Rebuilt from the scoring plays in feed order when that reaches the official final (score_source 'rebuilt', or 'patched' where points the feed is missing were filled in from ESPN's scores), otherwise ESPN's per-play value (score_source 'espn'). Seasons published before the repair carry ESPN's per-play value. |
| `period_number` | `number` | Numeric period (1-4 for quarters; 5+ for OT). |
| `period_display_value` | `string` | Period display label (e.g. '1st Quarter', 'OT'). |
| `clock_display_value` | `string` | Game clock display string (e.g. '8:32'). |
| `scoring_play` | `boolean` | TRUE if the play resulted in points scored. |
| `score_value` | `number` | Point value of the play (2 / 3 / 1). |
| `team_id` | `string` | Unique team identifier. |
| `athlete_id_1` | `string` | Primary athlete identifier (e.g. shooter). |
| `athlete_id_2` | `string` | Secondary athlete identifier (e.g. assister / fouler). |
| `athlete_id_3` | `string` | ESPN athlete id of the third player named on the play; usually null. |
| `wallclock` | `string` | Wallclock. |
| `shooting_play` | `boolean` | TRUE if the play was a shooting attempt. |
| `coordinate_x_raw` | `number` | X coordinate as returned by the API before any adjustment. |
| `coordinate_y_raw` | `number` | Y coordinate as returned by the API before any adjustment. |
| `points_attempted` | `number` | Point value attempted on the shot (2 or 3; 1 for a free throw). |
| `short_description` | `string` | Short text description of the play from ESPN. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type` | `number` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `home_team_id` | `string` | Unique identifier for the home team. |
| `home_team_name` | `string` | Home team name. |
| `home_team_mascot` | `string` | Nickname of the home team, for example "Blue Devils". |
| `home_team_abbrev` | `string` | Home team three-letter abbreviation. |
| `home_team_name_alt` | `string` | Alternate home team name. |
| `away_team_id` | `string` | Unique identifier for the away team. |
| `away_team_name` | `string` | Away team name. |
| `away_team_mascot` | `string` | Nickname of the away team, for example "Tar Heels". |
| `away_team_abbrev` | `string` | Away team three-letter abbreviation. |
| `away_team_name_alt` | `string` | Alternate away team name. |
| `game_spread` | `number` | The home team's line as ESPN gives it (negative = home favored, e.g. -5.5), the negation of home_team_spread. Null when the game has no line. |
| `home_favorite` | `boolean` | TRUE when the home team is favored by the line (game_spread \< 0, so home_team_spread \> 0; a pick'em keeps the stored flag). Null when the game has no line. |
| `game_spread_available` | `boolean` | TRUE if a point spread was available. |
| `home_team_spread` | `number` | The line as the expected home margin (positive = home favored, negative = away favored). Null when the game has no line. |
| `qtr` | `number` | Quarter (1-4) or OT period (5+). |
| `time` | `string` | Time / clock value. |
| `clock_minutes` | `number` | Clock minutes split out for convenience. |
| `clock_seconds` | `number` | Clock seconds split out for convenience. |
| `home_timeout_called` | `boolean` | Whether the play is a timeout called by the home team. |
| `away_timeout_called` | `boolean` | Whether the play is a timeout called by the away team. |
| `half` | `number` | Half of the game (1 or 2). |
| `game_half` | `number` | Half of the game (1 or 2). |
| `lag_qtr` | `number` | Quarter lag (the previous-play's quarter). |
| `lead_qtr` | `number` | Quarter lead (the next-play's quarter). |
| `lag_half` | `number` | Half of the previous play. |
| `lead_half` | `number` | Half of the next play. |
| `start_quarter_seconds_remaining` | `number` | Seconds remaining in the period at the start of the play. |
| `start_half_seconds_remaining` | `number` | Seconds remaining in the half at the start of the play. |
| `start_game_seconds_remaining` | `number` | Seconds remaining in the game at the start of the play. |
| `end_quarter_seconds_remaining` | `number` | Seconds remaining in the period at the end of the play. |
| `end_half_seconds_remaining` | `number` | Seconds remaining in the half at the end of the play. |
| `end_game_seconds_remaining` | `number` | Seconds remaining in the game at the end of the play. |
| `period` | `number` | Period of the game (1-4 quarters; 5+ for OT). |
| `coordinate_x` | `number` | X coordinate on the court (half-court layout). |
| `coordinate_y` | `number` | Y coordinate on the court (half-court layout). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `athlete_name_1` | `string` | Name of the primary athlete involved in the play (pairs with athlete_id_1). |
| `athlete_name_2` | `string` | Name of the secondary athlete involved in the play (e.g. the assister or fouled player). |
| `athlete_name_3` | `string` | Name of the tertiary athlete involved in the play. |
| `type_abbreviation` | `string` | Type abbreviation. |
| `score_source` | `string` | Where this game's home_score/away_score come from: 'rebuilt' (summed from the scoring plays and equal to the official final on the last play), 'patched' (the feed is missing scoring plays and ESPN's scores fall somewhere: the same sum plus the missing points, placed where ESPN's scores show them, so it never falls) or 'espn' (ESPN's per-play values, kept for every other game). Absent from seasons published before the repair. Select it by name: it is the play-by-play builder's last column, but a release can carry columns after it. |
| `order_index` | `number \| bigint` | 0-based position of the play in the placed order within its game (Int64); game_play_number keeps ESPN's array position. |
| `order_repair` | `string` | The R1 / R2 repair that moved this row, in a game left to R1 / R2 or in a tick of a v3-placed game where no row aligned to v3: "andone_ft_after_basket" (R1, a made basket moved ahead of the foul and free throw of its own trip) or "putback_rebound_before_basket" (R2, a rebound moved ahead of its putback); null for a row no named repair moved, including every row v3 placement ordered. |
| `order_source` | `string` | Per game: "v3_placement" when its rows were ordered inside each ESPN clock tick by the aligned stats.nba.com / stats.wnba.com v3 actions; otherwise the R1 / R2 result, "espn_array+R1/R2" when a repair moved any row, else "espn_array". The helper_\<lg\>_play_by_play builders give "espn_array+scores_kept" to a game they leave in array order because it keeps ESPN's posted scores although a move applies. |
| `v3_game_id` | `string` | The zero-padded stats.nba.com / stats.wnba.com game id (String, e.g. "0021400168") the game was aligned to, from the schedule crosswalk; null unless order_source is "v3_placement". |
| `v3_action_number` | `number \| bigint` | The v3 actionNumber of the action this row aligned to (same event class and period, at most 1.5 s of game clock and 3 numbers apart); null for an unaligned row and in a game that was not v3-placed. |
| `shooter_player_id` | `string` | ESPN athlete id of the player who took the shot, field goal or free throw: ``athlete_id_1`` on a shooting play; null on a make the text credits to no shooter (``team makes ... (X assists)``). The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `shooter_player_name` | `string` | Box-score display name of ``shooter_player_id``; for a player the box score leaves out, the name the play text gives. |
| `assist_player_id` | `string` | ESPN athlete id of the passer credited with the assist on a made field goal: ``athlete_id_2`` (the text's ``(X assists)`` / ``Assisted by X.``). The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `assist_player_name` | `string` | Box-score display name of ``assist_player_id``; for a player the box score leaves out, the name the play text gives. |
| `block_player_id` | `string` | ESPN athlete id of the player who blocked the shot: ``athlete_id_2`` on a missed NBA / WNBA field goal (``X blocks Y's ...``), ``athlete_id_1`` on a college ``Block Shot`` row (``X Block.``). The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `block_player_name` | `string` | Box-score display name of ``block_player_id``; for a player the box score leaves out, the name the play text gives. |
| `steal_player_id` | `string` | ESPN athlete id of the player credited with the steal: ``athlete_id_2`` on an NBA / WNBA turnover (``(X steals)``), ``athlete_id_1`` on a college ``Steal`` row (``X Steal.``) and on an older turnover that lists the stealer first. The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `steal_player_name` | `string` | Box-score display name of ``steal_player_id``; for a player the box score leaves out, the name the play text gives. |
| `turnover_player_id` | `string` | ESPN athlete id of the player charged with the turnover: ``athlete_id_1`` on a turnover play (``athlete_id_2`` when an older play lists the stealer first). The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `turnover_player_name` | `string` | Box-score display name of ``turnover_player_id``; for a player the box score leaves out, the name the play text gives. |
| `foul_player_id` | `string` | ESPN athlete id of the player charged with the foul (personal, shooting, offensive, loose ball, blocking, take, technical, flagrant): ``athlete_id_1`` on a foul play (``X personal foul`` / ``Foul on X.``); ESPN does not name the player fouled. The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `foul_player_name` | `string` | Box-score display name of ``foul_player_id``; for a player the box score leaves out, the name the play text gives. |
| `rebound_player_id` | `string` | ESPN athlete id of the rebounder: ``athlete_id_1`` on an offensive or defensive rebound; null on a team rebound. The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `rebound_player_name` | `string` | Box-score display name of ``rebound_player_id``; for a player the box score leaves out, the name the play text gives. |
| `sub_in_player_id` | `string` | ESPN athlete id of the player entering the game: ``athlete_id_1`` on an NBA / WNBA substitution (``X enters the game for Y``); the player of a college ``X subbing in for TEAM`` row. The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `sub_in_player_name` | `string` | Box-score display name of ``sub_in_player_id``; for a player the box score leaves out, the name the play text gives. |
| `sub_out_player_id` | `string` | ESPN athlete id of the player leaving the game: ``athlete_id_2`` on an NBA / WNBA substitution; the player of a college ``X subbing out for TEAM`` row. The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `sub_out_player_name` | `string` | Box-score display name of ``sub_out_player_id``; for a player the box score leaves out, the name the play text gives. |
| `jump_ball_winner_player_id` | `string` | ESPN athlete id of the jumper who won the jump ball: on an NBA / WNBA jump ball (``A vs. B (C gains possession)``), the jumper (``athlete_id_1`` or ``athlete_id_2``) on the box-score team of the recoverer C, null when no player gains possession; the player of a college ``Jump Ball won by TEAM`` row. The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `jump_ball_winner_player_name` | `string` | Box-score display name of ``jump_ball_winner_player_id``. |
| `jump_ball_loser_player_id` | `string` | ESPN athlete id of the jumper who lost the jump ball: on an NBA / WNBA jump ball, the other jumper (not on the recoverer's team), null when no player gains possession; the player of a college ``Jump Ball lost by TEAM`` row. The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `jump_ball_loser_player_name` | `string` | Box-score display name of ``jump_ball_loser_player_id``. |
| `jump_ball_recoverer_player_id` | `string` | ESPN athlete id of the player who gained possession off the jump ball (the winner's teammate): ``athlete_id_3`` (``(C gains possession)``); NBA / WNBA only. The play text decides it where the slot is empty or the row is typed as another event, and only with a player in the game's box score. |
| `jump_ball_recoverer_player_name` | `string` | Box-score display name of ``jump_ball_recoverer_player_id``; for a player the box score leaves out, the name the play text gives. |
| `shot_distance` | `number` | Field-goal distance in feet: the play text's ``N-foot``, else the distance from the hoop by ESPN's shot coordinates, truncated to whole feet (within a foot of the text where both exist); null on free throws, non-shots and unlocated shots. |
| `is_field_goal` | `boolean` | True on a field-goal attempt: a play ESPN marks ``shooting_play`` that is not a free throw. False otherwise. Files rebuilt after December 23, 2026 let the play text decide first and use this rule when the text names no event. |
| `is_made_shot` | `boolean` | True on a made field goal (a field-goal attempt ESPN marks ``scoring_play``); False otherwise, free throws included. In files rebuilt after December 23, 2026, when the play text names the shot, its makes or made decides instead. |
| `is_missed_shot` | `boolean` | True on a missed field goal (a field-goal attempt that is not a ``scoring_play``); False otherwise, free throws included. In files rebuilt after December 23, 2026, when the play text names the shot, its makes or made decides instead. |
| `is_free_throw` | `boolean` | True on a free-throw attempt (``type_text`` names a free throw); False otherwise. Files rebuilt after December 23, 2026 let the play text decide first and use this rule when the text names no event. |
| `is_rebound` | `boolean` | True on a rebound row (``type_text`` contains rebound: offensive, defensive, team or dead-ball); False otherwise. Files rebuilt after December 23, 2026 let the play text decide first and use this rule when the text names no event. |
| `is_turnover` | `boolean` | True on a turnover row (``type_text`` names a turnover, or ``Traveling``), but not an older WBB steal row typed ``Lost Ball Turnover`` (text ``X Steal.``) and not the foul half of a pre-2014 ``Foul Turnover`` row; False otherwise. Files rebuilt after December 23, 2026 let the play text decide first and use this rule when the text names no event. |
| `is_foul` | `boolean` | True on a committed foul: ``type_text`` names a foul, charge, technical, flagrant, take or blocking foul, and the row is no free throw, turnover or blocked-shot row (a pre-2014 ``Foul Turnover`` row is the foul when its text reads as one, ``Foul on X``); False otherwise. Files rebuilt after December 23, 2026 let the play text decide first and use this rule when the text names no event. |
| `is_substitution` | `boolean` | True on a substitution row; False otherwise. |
| `is_jump_ball` | `boolean` | True on a jump-ball row (``type_text`` ``Jump Ball``), not a jump-ball violation; False otherwise. |
| `is_timeout` | `boolean` | True on a timeout row (``type_text`` names a timeout, official and TV timeouts included) that is no turnover; False otherwise. |
| `is_steal` | `boolean` | True on a steal: a college row whose text reads ``X Steal.``, whatever its type (older WBB types it ``Lost Ball Turnover``), a ``Steal`` row whose text names no other play, or an NBA / WNBA turnover whose text names the stealer (``X steals``, ``Stolen by X``, ``Y lost ball turnover X``). False otherwise. |
| `is_block` | `boolean` | True on a block: a college row whose text reads ``X Block.``, whatever its type (WBB 2010-13 types it ``PersonalBlock``), a ``Block Shot`` row whose text names no other play, or an NBA / WNBA field-goal attempt whose text names the blocker (``X blocks``, ``Blocked by X``). False otherwise. |
| `shot_family` | `string` | Family of the field-goal attempt, read from ``type_text`` and ``text`` (the shooter's name and the assist clause cut), first match wins: heave, dunk, tip, hook, layup (a finger roll too), else jump_shot; a tip dunk is a dunk with is_tip. Null off field goals. |
| `is_driving` | `boolean` | True when the field-goal attempt's ``type_text`` or text says driving (``Driving Layup Shot``); False otherwise, and off field goals. |
| `is_pullup` | `boolean` | True when the field-goal attempt's ``type_text`` or text says pull-up (``Pullup Jump Shot``); False otherwise, and off field goals. |
| `is_step_back` | `boolean` | True when the field-goal attempt's ``type_text`` or text says step-back (``Step Back Jump Shot``); False otherwise, and off field goals. |
| `is_floater` | `boolean` | True when the field-goal attempt's ``type_text`` or text says floater (``Floating Jump Shot``); False otherwise, and off field goals. |
| `is_turnaround` | `boolean` | True when the field-goal attempt's ``type_text`` or text says turnaround (``Turnaround Jump Shot``); False otherwise, and off field goals. |
| `is_fadeaway` | `boolean` | True when the field-goal attempt's ``type_text`` or text says fadeaway (``Fade Away Jump Shot``); False otherwise, and off field goals. |
| `is_running` | `boolean` | True when the field-goal attempt's ``type_text`` or text says running (``Running Layup Shot``); False otherwise, and off field goals. |
| `is_cutting` | `boolean` | True when the field-goal attempt's ``type_text`` or text says cutting (``Cutting Dunk Shot``); False otherwise, and off field goals. |
| `is_alley_oop` | `boolean` | True when the field-goal attempt's ``type_text`` or text says alley-oop (``Alley Oop Dunk Shot``); False otherwise, and off field goals. |
| `is_putback_type` | `boolean` | True when the field-goal attempt's ``type_text`` or text says putback (``Putback Layup Shot``; the shot's type, not is_putback's timing); False otherwise, and off field goals. |
| `is_tip` | `boolean` | True when the field-goal attempt's ``type_text`` or text says tip (tip, tip-in, tipped) (``Tip Dunk Shot``, college ``TipShot``); False otherwise, and off field goals. |
| `is_bank` | `boolean` | True when the field-goal attempt's ``type_text`` or text says bank (``Driving Floating Bank Jump Shot``); False otherwise, and off field goals. |
| `is_reverse` | `boolean` | True when the field-goal attempt's ``type_text`` or text says reverse (``Reverse Layup Shot``); False otherwise, and off field goals. |
| `is_finger_roll` | `boolean` | True when the field-goal attempt's ``type_text`` or text says finger roll (``Finger Roll Layup Shot``); False otherwise, and off field goals. |
| `is_assisted` | `boolean` | True on a made field goal whose text credits an assist (``X assists``, ``Assisted by X``); False otherwise. |
| `is_blocked` | `boolean` | True on a missed field goal that was blocked: its text names the blocker (NBA / WNBA), or a college block row follows it in the game's play order (the next row, or the row after a rebound when the block is at the shot's clock, as ESPN sometimes orders shot, rebound, block). False otherwise. |
| `ft_number` | `number` | Attempt number of a free throw, the N of its ``N of M``, Int32; null off free throws and on a free throw that names none (a technical). |
| `ft_attempts` | `number` | Free throws in the trip, the M of ``N of M``, Int32; null where ft_number is. |
| `ft_kind` | `string` | Kind of free throw: technical or flagrant when its type or text says so, else regular; null off free throws. |
| `foul_class` | `string` | Canonical class of a committed foul from ``type_text`` and ``text``, first match wins: double_technical, defensive_three_seconds, flagrant_2, flagrant_1, transition_take, take, shooting_block, blocking, technical (flopping, hanging and bench technicals included), shooting, charge, offensive, loose_ball, away_from_play, clear_path, double_personal, inbound or personal; null off fouls. A college foul (``PersonalFoul``, ``Foul on X.``) names no class, so the possession context infers one: offensive when the fouler turns the ball over at its clock, shooting when the other team's regular free throws follow within 5 seconds and its field-goal attempt at that clock came first or the fouling team is short of the bonus, else personal. |
| `is_shooting_foul` | `boolean` | True on a shooting foul (foul_class shooting or shooting_block, an inferred college class included); False on other fouls and off fouls. |
| `is_offensive_foul` | `boolean` | True on an offensive foul or charge (an inferred college class included); False on other fouls and off fouls. |
| `is_flagrant` | `boolean` | True on a flagrant 1 or 2 foul; False on other fouls and off fouls; null on a college foul whose text names no class. |
| `is_technical` | `boolean` | True on a technical foul (technical, double technical or defensive three seconds); False on other fouls and off fouls; null on a college foul whose text names no class. |
| `is_take_foul` | `boolean` | True on a take or transition-take foul; False on other fouls and off fouls; null on a college foul whose text names no class. |
| `is_looseball_foul` | `boolean` | True on a loose-ball foul; False on other fouls and off fouls; null on a college foul whose text names no class. |
| `turnover_type_std` | `string` | Canonical turnover type, read from the text first, then from ``type_text`` (not the college catch-all ``Lost Ball Turnover``): offensive_goaltending, out_of_bounds_bad_pass, out_of_bounds_lost_ball, out_of_bounds_step, bad_pass, lost_ball, offensive_foul, shot_clock, traveling, backcourt, three_seconds, five_seconds, eight_seconds, ten_seconds, palming, double_dribble, discontinued_dribble, kicked_ball, inbound, lane_violation, jump_ball_violation, illegal_assist, illegal_screen, basket_from_below, too_many_players, excess_timeout or out_of_bounds; unspecified when neither names one; null off turnovers. |
| `is_live_ball_turnover` | `boolean` | True on a turnover the other team stole: its text names the stealer. False otherwise. |
| `is_team_turnover` | `boolean` | True on a turnover charged to the team: no athlete_id_1, nor a player in rebound_player_name or turnover_player_name, in a game whose plays name athletes, o, or a player id ESPN uses for the team, or text that starts ``Team``; False otherwise. |
| `violation_type` | `string` | Violation kind, from the text first, then from ``type_text``: kicked_ball, delay_of_game, defensive_goaltending, illegal_defense, jump_ball, lane, double_lane or no_violation; null on any other row, a violation scored as a turnover included. |
| `timeout_type` | `string` | Timeout kind: official (an official or TV timeout), short, or full (full or regular); null off timeouts and on a timeout that names no kind. |
| `challenge_outcome` | `string` | Ruling on a challenge or review row: overturned, stands (upheld) or supported, read from the text first (ESPN's college challenge types are swapped), then the type; null off those rows and on a review that names no ruling. |
| `is_ref_review` | `boolean` | True on a referee-initiated review (``ref-initiated`` in the type or text); False otherwise. |
| `challenge_timeout_retained` | `boolean` | On a challenge or review row, True when the text says the team retains its timeout and False when it names the timeout otherwise; null when the text names no timeout. False off those rows. |
| `is_offensive_rebound` | `boolean` | True on a rebound whose type or text says offensive; False otherwise. ESPN's ``Deadball Team Rebound`` never says offensive, so it is False there. |
| `is_deadball_rebound` | `boolean` | True on a rebound whose type or text says dead ball; False otherwise. |
| `is_team_play` | `boolean` | True on a rebound or turnover credited to the team (no athlete_id_1, nor a player in rebound_player_name or turnover_player_name, in a game whose plays name athletes, or a player id ESPN uses for the team), or a rebound, turnover, field goal or free throw whose text says team (``team rebound``, a text starting ``Team``); False otherwise. |
| `possession_start_type` | `string` | How the row's possession began: period_start for a period's first possession; otherwise the last hand-over since the previous possession began: after_made_fg, after_made_ft (not a technical or flagrant free throw, after which the ball stays), after_live_ball_turnover, after_dead_ball_turnover, after_jump_ball, or after_def_rebound for a missed shot or free throw that a player's rebound won (ESPN keys that rebound on the new possession); after_other_dead_ball when a team rebound won the miss (out of bounds, an inbound) or no hand-over came, unless a held ball opens the possession at the team rebound's clock (a tie-up on the rebound) or after no hand-over (after_jump_ball). Null on a row in no possession. |
| `is_ato` | `boolean` | True on every row of a possession that begins after a team timeout (not an official one) called between the hand-over (or the possession's first-row rebound, or a held ball that opens it as after_jump_ball) and its first field-goal attempt, free throw or turnover; False otherwise; null on a row in no possession. |
| `seconds_into_possession` | `number` | Period-clock seconds since the possession began, Float64: since the hand-over, the period's start for period_start (12:00 for an NBA quarter, 10:00 for a WNBA or women's college quarter, 20:00 for a half, 5:00 for an overtime), the rebound when the possession's first row is a rebound that won a miss, or the held ball that opens an after_jump_ball possession; never negative. Null on a row in no possession. |
| `is_putback` | `boolean` | True on an unassisted field-goal attempt whose previous attempt, rebound, free throw, timeout, held ball or foul (other than one at the shot's own clock) is a player's live (not dead-ball) offensive rebound in the same possession at most 3 seconds earlier (a dead ball since means an inbound came first); False otherwise. |
| `is_and_one` | `boolean` | True on a made field goal with a foul by the other team at its clock whose team then shoots the next free throw alone and regular (1 of 1) within 5 seconds, or listed that lone free throw just before the make at the same clock; False when that free throw is a technical or flagrant one, and on other rows; null where the next free throw names no n of m (older ESPN college finals: ``missed Free Throw.``). |
| `ft_trip_id` | `string` | On free-throw rows, the trip, numbered 1, 2, ... in the game by its first row, Int32: a run of one team's free throws, each within 5 seconds of the last, in which the j-th 1 of m, 2 of m, ... of one kind and length make trip j (so rows out of order, two trips run together or a technical keyed inside a trip read right). Null off free throws. |
| `ft_trip_kind` | `string` | The trip's kind, on its free-throw rows: technical or flagrant (the free throw, or the last foul within 5 seconds, says so), and_one, away_from_play, shooting (the other team's foul at that clock, or the last one within 5 seconds, is a shooting foul) or bonus (a classed non-shooting foul); null off free throws and when no foul tells the kind. |
| `is_end_period_heave` | `boolean` | True on a field-goal attempt with 4 seconds or less left in the period that is typed a heave or comes from 40 feet or more (shot_distance); False on other attempts and off field goals; null on an attempt with no period clock. |
| `is_clutch` | `boolean` | True in the last 5:00 of regulation's last period (the fourth quarter, or the second half of a halves game) or of an overtime, with the score within 5 points before the play; False otherwise. |
| `team_fouls_period` | `number` | On a foul row, the fouling team's counted fouls in the foul period so far, this one included, Int32. A pro (NBA, WNBA) foul period is the period, and every foul counts but an offensive foul, a charge, a technical or a defensive three seconds; a college one is the half (the quarter in a quarters game, and an overtime continues the last regulation period's count), and every foul counts but a technical (ESPN names no technical's class). A technical row reads the count so far. Null off fouls and in a game whose first period has no clock. |
| `in_penalty` | `boolean` | On a foul row, True when team_fouls_period has reached the penalty: a pro team's fifth foul of a quarter, fourth of an overtime, or second in the period's last two minutes; a college team's seventh of a half (the one-and-one; the tenth is the double bonus) or fifth of a quarter. A pro game in halves (the WNBA through 2005) applies the pro rule per half, with no fourth-foul rule in overtime. Null off fouls and on a foul with no clock. |
| `is_foul_to_give` | `boolean` | True on a non-shooting defensive foul (personal, take, loose ball, blocking or inbound; never a transition take or clear-path foul, which give free throws and the ball at any count) that leaves the fouling team short of the penalty, with a shot clock (24 seconds) or less left in the period; False otherwise. Null on a row with no clock. |
| `is_intentional_foul` | `boolean` | True on a non-shooting defensive foul by the trailing team, down 1 to 10 points before the play, in the last 60 seconds of regulation's last period or of an overtime (the foul to stop the clock, not the officials' intentional-foul call); False otherwise. Null on a row with no clock and in a game where no made shot moves the home score (a truncated frame). |
| `two_for_one` | `string` | Pro quarters games only, on every row of the possession: the 2-for-1 choice when the change clock (the previous possession's last row in the period; a period's first possession, its own first row) falls in (33, 46] seconds: went when the first field-goal attempt leaves at least 27 seconds, held when not and the possession ends with 24 or fewer left, other otherwise. Null outside the window, on a row in no possession, and in college and halves games. |
| `is_transition` | `boolean` | On every row of the possession: True when it starts after a made field goal or free throw, a defensive rebound or a live-ball turnover, has no team timeout before its first shot (is_ato), and gets that first field-goal attempt within 8 seconds (pro) or 10 (college) of the previous possession's last play (a substitution, timeout, foul or technical free throw logged after it does not count), or of its last row when the possession opens on the defensive rebound; False otherwise; null on a row in no possession. |
| `is_garbage_time` | `boolean` | On every row of the possession: True when some row of it, in regulation's last period, has a margin of 25 or more with 10:00 or less left, 20 with 5:00, or 15 with 2:00 (bigballR's bands), or comes in an overtime with a margin of 15 or more. ESPN names no on-floor players, so bigballR's starters clause is not applied. False otherwise; null on a row in no possession. |
| `possession_number` | `number \| bigint` | The play's possession, 1-based within the game, Int64: a field-goal attempt, a free throw that is not a technical, a turnover or a rebound names the offense, and a possession runs until such a play is the other team's or the period ends. Null on a play before its period's first play that names an offense. |
| `offense_team_id` | `string` | ESPN team id of the possession's offense, Int32; null where possession_number is. |
| `chance_number` | `number \| bigint` | 1 + the possession's offensive rebounds before this play (team rebounds included; not the dead-ball one between two free throws, one after a technical free throw or one with no time left). Null where possession_number is null. |
| `is_second_chance_possession` | `boolean` | The play's possession has an offensive rebound (true on every play of it, before the rebound too). Null where possession_number is null. |
| `is_second_chance_play` | `boolean` | The play is after the possession's first offensive rebound, to the end of the possession (chance_number \>= 2); the rebound itself is not, nor are the free throws of a technical called after the side's own basket. Defensive plays in the window are flagged but count nothing. Null where possession_number is null. |
| `sc_play_pts` | `number \| bigint` | Points the offense scored on this play as a counted second-chance make: 2, 3 or 1 (a free throw), else 0. A free throw's row whose text tells other baskets too counts each: at least 1, less what the other team's score rose on the row, at most what the offense's rose. |

## `loadNbaPercentiles`

Release: [espn_nba_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_percentiles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_percentiles/percentiles_{season}.parquet`

:::caution[Coverage]
The 1st to 99th percentile of a season's NBA team-games (regular season and playoffs): 99 rows a season, one per percentile, one column per team-game rate, built by sportsdataverse.analytics.basketball_percentiles.basketball_percentiles. Each column is ranked on its own, so a row is not one team's game, and a high rung of tov_pct is a turnover-prone game. The rates are the game page's own. The play-in, the All-Star games and the Cup final are left out. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPercentiles({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_percentiles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPercentilesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pctile` | `number` | Rung of the ladder, 0.01 to 0.99. Every other cell is the value at that quantile of the season's team-games. |
| `pts` | `number` | Points scored by a team in a game. |
| `possessions` | `number` | Estimated possessions in the game. |
| `pace` | `number` | Possessions per 48 minutes. |
| `off_rtg` | `number` | Points scored per 100 possessions. |
| `net_rtg` | `number` | Points scored minus points allowed, per 100 possessions. |
| `efg_pct` | `number` | Effective field-goal percentage as a fraction, (FGM + 0.5 * 3PM) / FGA. |
| `ts_pct` | `number` | True-shooting percentage as a fraction, points / (2 * (FGA + 0.44 * FTA)). |
| `fg_pct` | `number` | Field-goal percentage as a fraction. |
| `fg2_pct` | `number` | Two-point field-goal percentage as a fraction. |
| `fg3_pct` | `number` | Three-point field-goal percentage as a fraction. |
| `ft_pct` | `number` | Free-throw percentage as a fraction. |
| `fg3a_rate` | `number` | Share of field-goal attempts that were threes. |
| `ft_rate` | `number` | Free-throw attempts per field-goal attempt. |
| `tov_pct` | `number` | Share of plays ending in a turnover. A high rung is a turnover-prone game, not a good one. |
| `orb_pct` | `number` | Share of available offensive rebounds the team took. |
| `drb_pct` | `number` | Share of available defensive rebounds the team took. |
| `ast_pct` | `number` | Assists per made field goal. |
| `stl_pct` | `number` | Steals per opponent possession. |
| `blk_pct` | `number` | Blocks per opponent two-point attempt. |
| `reb` | `number` | Offensive plus defensive rebounds by a team in a game. Team rebounds are left out: ESPN counts them in some seasons only. |
| `ast` | `number` | Assists by a team in a game. |
| `stl` | `number` | Steals by a team in a game. |
| `blk` | `number` | Blocks by a team in a game. |
| `tov` | `number` | Turnovers by a team in a game. |
| `season` | `number \| bigint` | Season end-year (2026 = the 2025-26 season). |
| `team_games` | `number \| bigint` | Regular-season and playoff team-games the ladder ranks. |

## `loadNbaPlayerBoxscore`

Release: [espn_nba_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_player_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_boxscores/player_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayerBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nba.load_nba_player_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayerBoxscoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type` | `number` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `athlete_display_name` | `string` | Athlete display name (full). |
| `team_id` | `string` | Unique team identifier. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_location` | `string` | Team city or location string. |
| `team_short_display_name` | `string` | Short team display name (e.g. 'Aces'). |
| `minutes` | `number` | Minutes played, formatted MM:SS (V3 PT-duration parsed) or decimal minutes (V2). |
| `field_goals_made` | `number` | Field goals made (2-pt + 3-pt). |
| `field_goals_attempted` | `number` | Field goal attempts (2-pt + 3-pt). |
| `three_point_field_goals_made` | `number` | Three-point field goals made. |
| `three_point_field_goals_attempted` | `number` | Three-point field goal attempts. |
| `free_throws_made` | `number` | Free throws made. |
| `free_throws_attempted` | `number` | Free throw attempts. |
| `offensive_rebounds` | `number` | Offensive rebounds. |
| `defensive_rebounds` | `number` | Defensive rebounds. |
| `rebounds` | `number` | Total rebounds. |
| `assists` | `number` | Total assists. |
| `steals` | `number` | Total steals. |
| `blocks` | `number` | Total blocks. |
| `turnovers` | `number` | Total turnovers. |
| `fouls` | `number` | Personal fouls. |
| `plus_minus` | `string` | Plus/minus point differential while on court. |
| `points` | `number` | Points scored. |
| `starter` | `boolean` | TRUE if the player was in the starting lineup; FALSE otherwise. |
| `ejected` | `boolean` | TRUE if the player was ejected from the game. |
| `did_not_play` | `boolean` | True when ESPN lists the player and they did not play; such a row has no minutes. To find who played, check minutes too: up to 300 rows a season (6,600 to 10,900 in 2006 to 2012) are false with no minutes. |
| `reason` | `string` | ESPN's reason for not playing, such as an injury. Read it only when did_not_play is true: ESPN writes COACH'S DECISION for nearly every player who did play. Only 2013 on. |
| `active` | `boolean` | True for the players ESPN has on the floor when the game ended, normally five a team. It does not mean active for the game: a player who finished on the bench is false. Nobody is marked before 2002, nor in more than half of the 2002 team-games. |
| `athlete_jersey` | `string` | Athlete jersey number. |
| `athlete_short_name` | `string` | Athlete short display name. |
| `athlete_headshot_href` | `string` | Athlete headshot image URL. |
| `athlete_position_name` | `string` | Athlete position ('Guard', 'Forward', 'Center'). |
| `athlete_position_abbreviation` | `string` | Athlete position abbreviation (G / F / C). |
| `team_display_name` | `string` | Full team display name. |
| `team_uid` | `string` | ESPN universal team identifier (UID format 's:40~l:...~t:...'). |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_logo` | `string` | Team logo image URL. |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_color` | `string` | Team primary color (hex without leading '#'). |
| `team_alternate_color` | `string` | Team alternate color (hex without leading '#'). |
| `home_away` | `string` | Game venue label ('home' or 'away'). |
| `team_winner` | `boolean` | TRUE if the team won this game. |
| `team_score` | `number` | Team's score / final score. |
| `opponent_team_id` | `string` | Unique identifier for the opponent team. |
| `opponent_team_name` | `string` | Opponent team display name. |
| `opponent_team_location` | `string` | Opponent team city / location. |
| `opponent_team_display_name` | `string` | Opponent team full display name. |
| `opponent_team_abbreviation` | `string` | Opponent team abbreviation. |
| `opponent_team_logo` | `string` | Opponent team logo URL. |
| `opponent_team_color` | `string` | Opponent team primary color (hex). |
| `opponent_team_alternate_color` | `string` | Opponent team alternate color (hex). |
| `opponent_team_score` | `number` | Opponent team's score. |
| `sc_fga` | `number \| bigint` | Second-chance field-goal attempts: the offense's attempts after its first offensive rebound of the possession (a missed end-of-period heave left out, as the box leaves it out). |
| `sc_fgm` | `number \| bigint` | Second-chance field goals made. |
| `sc_fg3a` | `number \| bigint` | Second-chance three-point attempts. |
| `sc_fg3m` | `number \| bigint` | Second-chance threes made. |
| `sc_fta` | `number \| bigint` | Second-chance free-throw attempts (the offense's technical free throws in the window included). |
| `sc_ftm` | `number \| bigint` | Second-chance free throws made. |
| `sc_fg_pts` | `number \| bigint` | Second-chance field-goal points: 2 * sc_fgm + sc_fg3m. |
| `sc_ft_pts` | `number \| bigint` | Second-chance free-throw points: sc_ftm. |
| `sc_pts` | `number \| bigint` | The player's second-chance points: sc_fg_pts + sc_ft_pts. |
| `sc_ast` | `number \| bigint` | Second-chance field goals the player assisted (the make's play text names them as the passer). |
| `sc_fg_pct` | `number` | sc_fgm / sc_fga; null without an attempt. |

## `loadNbaSchedule`

Release: [espn_nba_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_schedules/nba_schedule_{season}.parquet`

:::caution[Coverage]
The JS loader returns the release as published; sdv-py also post-processes it in Python (`_retype_exhibitions`), which this sdv-py note describes: type_abbreviation and type_id differ from the release for the regular-season exhibitions ESPN files as STD (the 2013-2017 and 2019 All-Star games and the 2018-2020 Rising Stars): the loader types them ALLSTAR (type_id 4); sportsdataverse._common.schedule_types.STD_TYPED_EXHIBITIONS lists them.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaSchedule({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nba.load_nba_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaScheduleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `id` | `string` | ESPN game id, the same value as game_id. |
| `uid` | `string` | ESPN UID string. |
| `date` | `string` | Date in YYYY-MM-DD format. |
| `attendance` | `number` | Reported attendance. |
| `time_valid` | `boolean` | True when ESPN lists a confirmed start time; false when the time is still to be announced. |
| `neutral_site` | `boolean` | Neutral site. |
| `conference_competition` | `boolean` | Conference competition. |
| `play_by_play_available` | `boolean` | ESPN's flag for whether play-by-play data is available for the game. |
| `recent` | `boolean` | ESPN's flag for a recently played game. |
| `start_date` | `string` | Start date (YYYY-MM-DD). |
| `broadcast` | `string` | Networks and streams showing the game, separated by slashes. |
| `highlights` | `string` | Stringified list of ESPN highlight-video entries for the game (each with ad bundle, title, links and similar metadata); "[]" when the game has no highlights. |
| `notes_type` | `string` | Type of ESPN's note on the game ("event" for a named event or round); empty when there is none. |
| `notes_headline` | `string` | ESPN's headline for the game, such as the tournament and round; empty when there is none. |
| `broadcast_market` | `string` | Market of the listed broadcast ("national", "home" or "away"); empty when none is listed. |
| `broadcast_name` | `string` | Network or stream of the listed broadcast; empty when none is listed. |
| `type_id` | `string` | ESPN code for the kind of game; type_abbreviation spells it out. |
| `type_abbreviation` | `string` | ESPN's kind of game, for example "STD" (standard), "ALLSTAR", "SEMI" or "FINAL" (a playoff round). |
| `venue_id` | `string` | Unique venue identifier. |
| `venue_full_name` | `string` | Venue full name. |
| `venue_address_city` | `string` | Venue address city. |
| `venue_indoor` | `boolean` | TRUE if the venue is indoors. |
| `status_clock` | `number` | Seconds left on the game clock when the schedule was read. |
| `status_display_clock` | `string` | Game clock as text when the schedule was read, for example "0:00". |
| `status_period` | `number` | Period the game had reached when the schedule was read; for a finished game, the last period played. |
| `status_type_id` | `string` | ESPN's numeric game-status code, passed through unchanged. ESPN publishes no reference for these codes, so read status_type_name rather than hard-coding numbers. |
| `status_type_name` | `string` | ESPN's game-status enum (STATUS_FINAL, STATUS_SCHEDULED, STATUS_POSTPONED, STATUS_CANCELED, ...), passed through unchanged. ESPN does not document the full set, and no value certifies an ordinary final as distinct from a forfeit or an awarded result. |
| `status_type_state` | `string` | ESPN's coarse game state, passed through unchanged: pre, in or post. post covers every game that is over, whatever the reason. |
| `status_type_completed` | `boolean` | ESPN's completed flag, passed through unchanged: true once ESPN considers the game over. It does not separate an ordinary final from a forfeited, protested, replayed or awarded result; ESPN documents no such distinction. |
| `status_type_description` | `string` | ESPN's display text for the game status (for example "Final" or "Postponed"), passed through unchanged. |
| `status_type_detail` | `string` | ESPN's longer status text, passed through unchanged; an overtime final reads like "Final/OT". |
| `status_type_short_detail` | `string` | ESPN's short status text for scoreboards, passed through unchanged. |
| `format_regulation_periods` | `number` | Periods in regulation: 2 for halves, 4 for quarters. |
| `home_id` | `string` | ESPN team id of the home team. |
| `home_uid` | `string` | ESPN universal id string of the home team. |
| `home_location` | `string` | Home team's location. |
| `home_name` | `string` | Nickname of the home team, for example "Blue Devils". |
| `home_abbreviation` | `string` | Home team's abbreviation. |
| `home_display_name` | `string` | Full name of the home team, for example "Duke Blue Devils". |
| `home_short_display_name` | `string` | Short name of the home team, for example "Duke". |
| `home_color` | `string` | Primary color of the home team as a hex string without the leading "#". |
| `home_alternate_color` | `string` | Secondary color of the home team as a hex string without the leading "#". |
| `home_is_active` | `boolean` | ESPN's flag for whether the home team is an active program or franchise. |
| `home_venue_id` | `string` | ESPN venue id of the home team's usual arena, not always where this game was played. |
| `home_logo` | `string` | Home team logo URL. |
| `home_score` | `number` | Home team's points as ESPN reports them: once the game is final, the full-game total including every overtime period. ESPN corrects a score in place, so this is the value ESPN showed when the release was last built. Not a final score until status_type_completed is true. |
| `home_winner` | `boolean` | True when the home team won. |
| `home_linescores` | `string` | Period-by-period points for the home team, stringified from ESPN's linescores array. |
| `home_records` | `string` | Home team's records at game time (overall, home, away), stringified from ESPN. |
| `away_id` | `string` | ESPN team id of the away team. |
| `away_uid` | `string` | ESPN universal id string of the away team. |
| `away_location` | `string` | Away team's location. |
| `away_name` | `string` | Nickname of the away team, for example "Tar Heels". |
| `away_abbreviation` | `string` | Away team's abbreviation. |
| `away_display_name` | `string` | Full name of the away team, for example "North Carolina Tar Heels". |
| `away_short_display_name` | `string` | Short name of the away team, for example "North Carolina". |
| `away_color` | `string` | Primary color of the away team as a hex string without the leading "#". |
| `away_alternate_color` | `string` | Secondary color of the away team as a hex string without the leading "#". |
| `away_is_active` | `boolean` | ESPN's flag for whether the away team is an active program or franchise. |
| `away_venue_id` | `string` | ESPN venue id of the away team's usual arena. |
| `away_logo` | `string` | Away team logo URL. |
| `away_score` | `number` | Away team's points as ESPN reports them: once the game is final, the full-game total including every overtime period. ESPN corrects a score in place, so this is the value ESPN showed when the release was last built. Not a final score until status_type_completed is true. |
| `away_winner` | `boolean` | True when the away team won. |
| `away_linescores` | `string` | Period-by-period points for the away team, stringified from ESPN's linescores array. |
| `away_records` | `string` | Away team's records at game time (overall, home, away), stringified from ESPN. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type` | `number` | ESPN season phase: 2 for the regular season, 3 for the playoffs, 5 for the play-in. |
| `home_logo_dark` | `string` | URL of the home team's logo variant for dark backgrounds. |
| `away_logo_dark` | `string` | URL of the away team's logo variant for dark backgrounds. |
| `venue_address_state` | `string` | Venue address state / region. |
| `status_type_alt_detail` | `string` | Overtime label for a game that went past regulation ("OT", "2OT"); null otherwise. |
| `game_json` | `boolean` | True when the processed game file is available. |
| `game_json_url` | `string` | URL of the game's processed JSON file in the sportsdataverse hoopR-nba raw data repository on GitHub. |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `PBP` | `boolean` | True when play-by-play is available for the game. |
| `team_box` | `boolean` | True when a team box score is available for the game. |
| `player_box` | `boolean` | True when a player box score is available for the game. |

## `loadNbaTeamBoxscore`

Release: [espn_nba_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_team_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_team_boxscores/team_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTeamBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nba.load_nba_team_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTeamBoxscoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type` | `number` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `team_id` | `string` | Unique team identifier. |
| `team_uid` | `string` | ESPN universal team identifier (UID format 's:40~l:...~t:...'). |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_location` | `string` | Team city or location string. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_display_name` | `string` | Full team display name. |
| `team_short_display_name` | `string` | Short team display name (e.g. 'Aces'). |
| `team_color` | `string` | Team primary color (hex without leading '#'). |
| `team_alternate_color` | `string` | Team alternate color (hex without leading '#'). |
| `team_logo` | `string` | Team logo image URL. |
| `team_home_away` | `string` | Whether the row's team was "home" or "away". |
| `team_score` | `number` | Team's score / final score. |
| `team_winner` | `boolean` | TRUE if the team won this game. |
| `assists` | `number` | Total assists. |
| `blocks` | `number` | Total blocks. |
| `defensive_rebounds` | `number` | Defensive rebounds. |
| `fast_break_points` | `string` | Fast-break points scored. |
| `field_goal_pct` | `number` | Field goal percentage (0-1). |
| `field_goals_made` | `number` | Field goals made (2-pt + 3-pt). |
| `field_goals_attempted` | `number` | Field goal attempts (2-pt + 3-pt). |
| `flagrant_fouls` | `number` | Total flagrant fouls. |
| `fouls` | `number` | Personal fouls. |
| `free_throw_pct` | `number` | Free throw percentage (0-1). |
| `free_throws_made` | `number` | Free throws made. |
| `free_throws_attempted` | `number` | Free throw attempts. |
| `largest_lead` | `string` | Largest lead during the game. |
| `offensive_rebounds` | `number` | Offensive rebounds. |
| `points_in_paint` | `string` | Points scored in the paint. |
| `steals` | `number` | Total steals. |
| `team_turnovers` | `number` | Team turnovers (turnovers credited to the team rather than a player). |
| `technical_fouls` | `number` | Total technical fouls. |
| `three_point_field_goal_pct` | `number` | Three-point field goal percentage (0-1). |
| `three_point_field_goals_made` | `number` | Three-point field goals made. |
| `three_point_field_goals_attempted` | `number` | Three-point field goal attempts. |
| `total_rebounds` | `number` | Offensive plus defensive rebounds. |
| `total_technical_fouls` | `number` | Total technical fouls (player + team). |
| `total_turnovers` | `number` | Total turnovers (player + team). |
| `turnover_points` | `string` | Points scored off the opponent's turnovers. |
| `turnovers` | `number` | Total turnovers. |
| `opponent_team_id` | `string` | Unique identifier for the opponent team. |
| `opponent_team_uid` | `string` | ESPN universal id string of the opponent. |
| `opponent_team_slug` | `string` | URL slug of the opponent. |
| `opponent_team_location` | `string` | Opponent team city / location. |
| `opponent_team_name` | `string` | Opponent team display name. |
| `opponent_team_abbreviation` | `string` | Opponent team abbreviation. |
| `opponent_team_display_name` | `string` | Opponent team full display name. |
| `opponent_team_short_display_name` | `string` | Short name of the opponent. |
| `opponent_team_color` | `string` | Opponent team primary color (hex). |
| `opponent_team_alternate_color` | `string` | Opponent team alternate color (hex). |
| `opponent_team_logo` | `string` | Opponent team logo URL. |
| `opponent_team_score` | `number` | Opponent team's score. |
| `lead_changes` | `string` | Times the lead changed hands in the game. |
| `lead_percentage` | `string` | Percentage of the game the team held the lead, from ESPN's team box score stats. |
| `sc_poss` | `number \| bigint` | Possessions with an offensive rebound. |
| `sc_fga` | `number \| bigint` | Second-chance field-goal attempts: the offense's attempts after its first offensive rebound of the possession (a missed end-of-period heave left out, as the box leaves it out). |
| `sc_fgm` | `number \| bigint` | Second-chance field goals made. |
| `sc_fg3a` | `number \| bigint` | Second-chance three-point attempts. |
| `sc_fg3m` | `number \| bigint` | Second-chance threes made. |
| `sc_fta` | `number \| bigint` | Second-chance free-throw attempts (the offense's technical free throws in the window included). |
| `sc_ftm` | `number \| bigint` | Second-chance free throws made. |
| `sc_fg_pts` | `number \| bigint` | Second-chance field-goal points: 2 * sc_fgm + sc_fg3m. |
| `sc_ft_pts` | `number \| bigint` | Second-chance free-throw points: sc_ftm. |
| `sc_pts` | `number \| bigint` | Second-chance points from the running score: the rise of the offense's highest score so far on each play after its first offensive rebound, to the end of the possession. The game story's second_chance_points. |
| `sc_ast` | `number \| bigint` | Assisted second-chance field goals: makes whose play text credits an assist and names the passer. |
| `sc_pts_unattributed` | `number \| bigint` | sc_pts - sc_fg_pts - sc_ft_pts: 0 unless the feed's running score and its plays disagree (a stale or corrected score row). |
| `sc_fg_pct` | `number` | sc_fgm / sc_fga; null without an attempt. |
| `sc_fg3_pct` | `number` | sc_fg3m / sc_fg3a; null without an attempt. |
| `sc_ft_pct` | `number` | sc_ftm / sc_fta; null without an attempt. |
| `sc_ppp` | `number` | Second-chance points per second-chance possession, sc_pts / sc_poss; null without one. |
| `opp_sc_poss` | `number \| bigint` | The opponent's sc_poss. |
| `opp_sc_fga` | `number \| bigint` | The opponent's sc_fga. |
| `opp_sc_fgm` | `number \| bigint` | The opponent's sc_fgm. |
| `opp_sc_fg3a` | `number \| bigint` | The opponent's sc_fg3a. |
| `opp_sc_fg3m` | `number \| bigint` | The opponent's sc_fg3m. |
| `opp_sc_fta` | `number \| bigint` | The opponent's sc_fta. |
| `opp_sc_ftm` | `number \| bigint` | The opponent's sc_ftm. |
| `opp_sc_fg_pts` | `number \| bigint` | The opponent's sc_fg_pts. |
| `opp_sc_ft_pts` | `number \| bigint` | The opponent's sc_ft_pts. |
| `opp_sc_pts` | `number \| bigint` | The opponent's sc_pts. |
| `opp_sc_ast` | `number \| bigint` | The opponent's sc_ast. |
| `opp_sc_fg_pct` | `number` | The opponent's sc_fg_pct. |
| `opp_sc_ppp` | `number` | The opponent's sc_ppp. |

## `loadNbaGameRosters`

Release: [espn_nba_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_game_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_game_rosters/game_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaGameRosters({ seasons: 2002 });
// snake_case alias (py/R parity): sdv.nba.load_nba_game_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGameRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `game_id` | `string` | Unique game identifier. |
| `team_id` | `string` | Unique team identifier. |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_display_name` | `string` | Full team display name. |
| `home_away` | `string` | Game venue label ('home' or 'away'). |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `athlete_uid` | `string` | ESPN athlete UID (universal identifier). |
| `athlete_guid` | `string` | ESPN athlete GUID. |
| `athlete_display_name` | `string` | Athlete display name (full). |
| `athlete_short_name` | `string` | Athlete short display name. |
| `athlete_first_name` | `string` | Player's given (first) name as listed on the game roster. It can be null, and in the 2002 season release it is null on every row. |
| `athlete_last_name` | `string` | Player's family (last) name as listed on the game roster. It can be null, and in the 2002 season release it is null on every row. |
| `athlete_jersey` | `string` | Athlete jersey number. |
| `athlete_position` | `string` | Athlete position. |
| `athlete_headshot` | `string` | URL of the player's headshot image. |
| `starter` | `boolean` | TRUE if the player was in the starting lineup; FALSE otherwise. |
| `did_not_play` | `boolean` | True when ESPN lists the player and they did not play. Some rows are false for a player with no minutes; the player box score has the minutes. |
| `active` | `boolean` | True for the players ESPN has on the floor when the game ended, normally five a team. It does not mean active for the game: a player who finished on the bench is false. Nobody is marked before 2002, nor in more than half of the 2002 team-games. |
| `ejected` | `boolean` | TRUE if the player was ejected from the game. |
| `reason` | `string` | ESPN's reason for not playing, such as an injury. Read it only when did_not_play is true: ESPN writes COACH'S DECISION for nearly every player who did play. Empty before 2013. |

## `loadNbaOfficials`

Release: [espn_nba_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_officials/officials_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaOfficials({ seasons: 2002 });
// snake_case alias (py/R parity): sdv.nba.load_nba_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `game_id` | `string` | Unique game identifier. |
| `official_full_name` | `string` | Full name of an on-court game official as ESPN publishes it in the summary gameInfo.officials array; it is identical to official_display_name in every released NBA row. |
| `official_display_name` | `string` | ESPN's display-form name for the official, falling back to the full name when ESPN omits it; it never diverges from official_full_name in the released NBA data. |
| `official_position` | `string` | ESPN's label for the official's assignment slot; the NBA summary feed only ever ships Referee, so this reads the same on every released row. |
| `official_position_id` | `string` | ESPN's numeric identifier for the official's assignment slot, constant at 40 (Referee) across every released NBA season. |
| `official_order` | `number` | The official's listing index within the game's crew as ESPN orders them, normally 1 through 3 for a three-person crew; a fourth entry appears in a small share of recent-season games and the sequence is not guaranteed to be gap-free. |

## `loadNbaShots`

Release: [espn_nba_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_shots/shots_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaShots({ seasons: 2002 });
// snake_case alias (py/R parity): sdv.nba.load_nba_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `period_number` | `number` | Numeric period (1-4 for quarters; 5+ for OT). |
| `clock_display_value` | `string` | Game clock display string (e.g. '8:32'). |
| `team_id` | `string` | Unique team identifier. |
| `athlete_id_1` | `string` | Primary athlete identifier (e.g. shooter). |
| `athlete_id_2` | `string` | Secondary athlete identifier (e.g. assister / fouler). |
| `type_id` | `string` | Type identifier (numeric). |
| `type_text` | `string` | Display text for the type field. |
| `scoring_play` | `boolean` | TRUE if the play resulted in points scored. |
| `score_value` | `number` | Point value of the play (2 / 3 / 1). |
| `coordinate_x` | `number` | X coordinate on the court (half-court layout). |
| `coordinate_y` | `number` | Y coordinate on the court (half-court layout). |
| `coordinate_x_raw` | `number` | X coordinate as returned by the API before any adjustment. |
| `coordinate_y_raw` | `number` | Y coordinate as returned by the API before any adjustment. |
| `athlete_name_1` | `string` | Name of the shooter on the attempt. |
| `athlete_name_2` | `string` | Name of the secondary athlete on the attempt (e.g. the assister). |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_mascot` | `string` | Mascot (nickname) portion of the shooting team's name. |
| `team_abbrev` | `string` | Abbreviation for team. |

## `loadNbaStandings`

Release: [espn_nba_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_standings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_standings/standings_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStandings({ seasons: 2002 });
// snake_case alias (py/R parity): sdv.nba.load_nba_standings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStandingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `group_id` | `string` | ESPN group id. |
| `group_name` | `string` | Full name of the standings grouping (conference) the team sits in (e.g., "Eastern Conference"). |
| `group_abbreviation` | `string` | ESPN's abbreviated label for the standings grouping the team sits in (e.g., "East"). |
| `group_short_name` | `string` | ESPN's short name for the standings grouping the team sits in, read from the group node's shortName; the NBA standings payload supplies only the group name and abbreviation, so this is null throughout. |
| `team_id` | `string` | Unique team identifier. |
| `team_uid` | `string` | ESPN universal team identifier (UID format 's:40~l:...~t:...'). |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_location` | `string` | Team city or location string. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_display_name` | `string` | Full team display name. |
| `team_short_display_name` | `string` | Short team display name (e.g. 'Aces'). |
| `team_color` | `string` | Team primary color (hex without leading '#'). |
| `team_alternate_color` | `string` | Team alternate color (hex without leading '#'). |
| `team_logo` | `string` | Team logo image URL. |
| `stat_name` | `string` | Stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_short_display_name` | `string` | Compact display label for the standings statistic on this row (e.g., "OPP PPG", "CLINCH"). |
| `stat_description` | `string` | ESPN's prose gloss for the standings statistic on this row; for the clincher stat it is not a fixed label but the team's actual status text, such as Clinched Playoff Berth or Eliminated From Playoff. |
| `stat_abbreviation` | `string` | ESPN's short code for the standings statistic, such as PCT, GB or OPP PPG; it is null for the four record-style splits (Home, Road, vs. Conf., vs. Div.), which ship no abbreviation. |
| `stat_type` | `string` | Stat type code (e.g. "win", "loss"). |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadNbaPlayerSeasonStats`

Release: [espn_nba_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_player_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_season_stats/player_season_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayerSeasonStats({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_player_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayerSeasonStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `athlete_display_name` | `string` | Athlete display name (full). |
| `athlete_position_abbreviation` | `string` | Athlete position abbreviation (G / F / C). |
| `athlete_jersey` | `string` | Athlete jersey number. |
| `team_id` | `string` | Unique team identifier. |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_display_name` | `string` | Full team display name. |
| `category` | `string` | Category label. |
| `stat_label` | `string` | Short column-header abbreviation ESPN uses for the statistic on this row (e.g., "GP", "MIN", "FG"). |
| `stat_name` | `string` | Stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_description` | `string` | ESPN's prose definition of the statistic on this row, for example the ratio of field goals made to field goals attempted; for the paired Made-Attempted stats it is the two definitions joined with a hyphen. |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadNbaTeamSeasonStats`

Release: [espn_nba_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_team_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_team_season_stats/team_season_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTeamSeasonStats({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_team_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTeamSeasonStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `team_id` | `string` | Unique team identifier. |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_display_name` | `string` | Full team display name. |
| `team_short_display_name` | `string` | Short team display name (e.g. 'Aces'). |
| `team_color` | `string` | Team primary color (hex without leading '#'). |
| `team_alternate_color` | `string` | Team alternate color (hex without leading '#'). |
| `team_logo` | `string` | Team logo image URL. |
| `category` | `string` | Category label. |
| `stat_label` | `string` | Short abbreviated label for the team statistic on this row, as ESPN displays it in stat tables (e.g., "RPG", "AST/TO", "GP"). |
| `stat_name` | `string` | Stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_description` | `string` | ESPN's prose definition of the team statistic on this row, for example the average number of assists a team records per turnover. |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadNbaDraft`

Release: [espn_nba_draft](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_draft) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_draft/draft_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaDraft({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_draft(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaDraftRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `round` | `number` | Draft round the pick was made in, starting at 1. |
| `round_display_name` | `string` | ESPN's display label for the draft round a pick belongs to, read from the round object's displayName; the NBA payload supplies no round metadata, so this is null for every released season 2003 through 2025. |
| `pick` | `number` | Pick number within the round. |
| `overall_pick` | `number` | Pick number counted across all rounds. |
| `pick_traded` | `string` | ESPN's traded flag for the pick, carried through as a string rather than a boolean; every released NBA row reads FALSE, so it does not currently identify traded picks. |
| `pick_notes` | `string` | Free-text note ESPN can attach to a pick, read from the pick's notes or note field; the NBA draft payload never populates it, so it is null across all released seasons. |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `athlete_uid` | `string` | ESPN athlete UID (universal identifier). |
| `athlete_guid` | `string` | ESPN athlete GUID. |
| `athlete_first_name` | `string` | First name of the drafted player (e.g., "Cooper"). |
| `athlete_last_name` | `string` | Last name of the drafted player (e.g., "Flagg"). |
| `athlete_full_name` | `string` | Full name of the drafted player, first and last name joined (e.g., "Cooper Flagg"). |
| `athlete_display_name` | `string` | Athlete display name (full). |
| `athlete_short_name` | `string` | Athlete short display name. |
| `athlete_height` | `string` | Listed height of the drafted player as a feet-and-inches display string (e.g., "6' 8\""). |
| `athlete_weight` | `string` | Listed weight of the drafted player as a display string in pounds (e.g., "221 lbs"). |
| `athlete_position_abbreviation` | `string` | Athlete position abbreviation (G / F / C). |
| `athlete_position_name` | `string` | Athlete position ('Guard', 'Forward', 'Center'). |
| `athlete_headshot_href` | `string` | Athlete headshot image URL. |
| `college_id` | `string` | ESPN id of the player's college; null when ESPN lists none. |
| `college_name` | `string` | Name of the player's college; null when ESPN lists none. |
| `college_short_name` | `string` | Short name of the player's college; null when ESPN lists none. |
| `college_abbreviation` | `string` | Abbreviation of the drafted player's college taken from the pick's nested college block; the ESPN NBA draft feed omits that block entirely, so this and the other college columns are null throughout. |
| `team_id` | `string` | Unique team identifier. |
| `team_uid` | `string` | ESPN universal team identifier (UID format 's:40~l:...~t:...'). |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_location` | `string` | Team city or location string. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_display_name` | `string` | Full team display name. |
| `team_short_display_name` | `string` | Short team display name (e.g. 'Aces'). |
| `team_color` | `string` | Team primary color (hex without leading '#'). |
| `team_alternate_color` | `string` | Team alternate color (hex without leading '#'). |
| `team_logo` | `string` | Team logo image URL. |

## `loadNbaRosters`

Release: [espn_nba_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_rosters/rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaRosters({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `team_id` | `string` | Unique team identifier. |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_display_name` | `string` | Full team display name. |
| `team_short_display_name` | `string` | Short team display name (e.g. 'Aces'). |
| `team_color` | `string` | Team primary color (hex without leading '#'). |
| `team_alternate_color` | `string` | Team alternate color (hex without leading '#'). |
| `team_logo` | `string` | Team logo image URL. |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `uid` | `string` | ESPN UID string. |
| `guid` | `string` | Stable cross-league team GUID. |
| `full_name` | `string` | Player's full name. |
| `display_name` | `string` | Display name. |
| `short_name` | `string` | Short display name. |
| `first_name` | `string` | Player's first name. |
| `last_name` | `string` | Player's last name. |
| `jersey` | `string` | Jersey number worn by the player. |
| `position_abbreviation` | `string` | Position abbreviation ('G' / 'F' / 'C'). |
| `position_name` | `string` | Listed roster position ('Guard', 'Forward', 'Center'). |
| `position_id` | `string` | Unique position identifier. |
| `height` | `string` | Player height (string e.g. '6-2' or inches). |
| `weight` | `string` | Player weight in pounds. |
| `age` | `string` | Player age (in years). |
| `date_of_birth` | `string` | Date of birth (YYYY-MM-DD). |
| `birth_place_city` | `string` | Birth place city. |
| `birth_place_state` | `string` | Birth place state. |
| `birth_place_country` | `string` | Birth place country. |
| `experience_years` | `string` | Experience years. |
| `experience_display_value` | `string` | Experience display value. |
| `headshot_href` | `string` | Headshot image URL. |
| `headshot_alt` | `string` | Alternative-text label for the headshot. |
| `link_web` | `string` | Web link / URL. |
| `status_id` | `string` | Status identifier. |
| `status_name` | `string` | Status label. |
| `status_type` | `string` | Status type. |

## `loadNbaDepthCharts`

Release: [espn_nba_depthcharts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_depthcharts) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_depthcharts/depthcharts_{season}.parquet`

:::caution[Coverage]
ESPN team depth charts, snapshotted daily: one row per (as_of_date, team, position slot, depth rank), so filter to one as_of_date (the latest is the current chart) before counting players. The release starts with the 2026-27 season (season 2027), first snapshot 2026-09-08.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaDepthCharts({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nba.load_nba_depth_charts(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaDepthChartsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Date of the daily snapshot the row belongs to; one ESPN depth chart per team per as_of_date, so filter to one date (the latest is the current chart). |
| `league` | `string` | League slug of the source ESPN depth chart, always 'nba'. |
| `season` | `number \| bigint` | ESPN season, the ENDING year (2027 = 2026-27). |
| `season_type` | `number \| bigint` | ESPN season type at the snapshot (1 preseason, 2 regular season). |
| `team_id` | `string` | ESPN NBA team id of the depth chart (Int64, e.g. 1 for the Atlanta Hawks), the id the ESPN NBA schedule and box releases carry. |
| `team_display_name` | `string` | Full team name as ESPN displays it (e.g. 'Atlanta Hawks'). |
| `team_abbreviation` | `string` | ESPN team abbreviation (e.g. 'ATL'). |
| `group_id` | `string` | ESPN depth-chart group id; NBA teams publish a single group, 1. |
| `group_name` | `string` | Name of the ESPN depth-chart group, 'Depth Chart' for every NBA row. |
| `position_slot` | `string` | Lower-case position key of the slot on the chart (pg, sg, sf, pf, c). |
| `position_id` | `string` | ESPN position id of the slot (1 PG, 2 SG, 5 SF, 6 PF, 9 C). |
| `position_abbreviation` | `string` | Upper-case position abbreviation of the slot (PG, SG, SF, PF, C). |
| `position_name` | `string` | Full position name of the slot (e.g. 'Point Guard'). |
| `depth_rank` | `number \| bigint` | Order of the athlete within the slot, 1 = starter; the chart lists each team's whole roster. |
| `athlete_id` | `string` | ESPN athlete id of the listed player. |
| `athlete_display_name` | `string` | Player's full name as ESPN displays it. |
| `athlete_short_name` | `string` | Player's abbreviated name as ESPN displays it (e.g. 'O. Okongwu'). |
| `espn_timestamp` | `string` | ESPN's payload timestamp at capture, ISO 8601 UTC text; the time ESPN served the chart, not when the chart was last edited. |

## `loadNbaStatsSchedules`

Release: [nba_stats_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_schedules/nba_schedule_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsSchedules({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_schedules(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsSchedulesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season year. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `matchup` | `string` | Matchup. |
| `home_team_id` | `string` | Unique identifier for the home team. |
| `home_team_abbreviation` | `string` | Three-letter abbreviation of the home team (e.g., "LAL"). |
| `home_team_name` | `string` | Home team name. |
| `home_pts` | `number \| bigint` | Final points scored by the home team. |
| `home_wl` | `string` | Home team's result for the game (W or L). |
| `away_team_id` | `string` | Unique identifier for the away team. |
| `away_team_abbreviation` | `string` | Three-letter abbreviation of the away team (e.g., "PHX"). |
| `away_team_name` | `string` | Away team name. |
| `away_pts` | `number \| bigint` | Final points scored by the away team. |
| `away_wl` | `string` | Away team's result for the game (W or L). |

## `loadNbaStatsCoaches`

Release: [nba_stats_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_coaches/coaches_{season + 1}.parquet`

:::caution[Coverage]
Each file is the staff list stats.nba.com gave when the season was captured. For a finished season that is usually after it ended, so the list can hold the next season's hires and leave out a coach replaced during the season: ``load_nba_stats_coaches(2020)`` lists Ime Udoka at Boston, who took over for 2021-22. Don't use it to say who coached a season's games; ``nba_coach_seasons`` works that out.
:::

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsCoaches({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `season` | `number` | Season year. |
| `coach_id` | `string` | ESPN coach id. |
| `first_name` | `string` | Player's first name. |
| `last_name` | `string` | Player's last name. |
| `coach_name` | `string` | Coach's full name. |
| `is_assistant` | `number \| bigint` | Staff-role code, not a yes/no flag: 1 head coach, 2 assistant coach (0 in the 1996-97 to 1998-99 files). Higher codes include other coaches (15 interim head coach, 9 associate head coach) and trainers, so filter on coach_type, which names the role. |
| `coach_type` | `string` | Coach role description (e.g. "Head Coach", "Assistant Coach"). |
| `sort_sequence` | `number \| bigint` | Sort order of the coach within the team's staff listing. |
| `sub_sort_sequence` | `number \| bigint` | Secondary sort order within the coach type. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |

## `loadNbaStatsDraft`

Release: [nba_stats_draft](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_draft) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_draft/draft_{season + 1}.parquet`

:::caution[Coverage]
``seasons`` is the draft year: ``load_nba_stats_draft(2025)`` returns the June 2025 draft, read from ``draft_2026.parquet``, whose rows carry ``season`` 2026 (the END year of the 2025-26 season the picks enter). ``season`` is Int32 in this asset, not the Int64 of the other nba_stats loaders.
:::

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsDraft({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_draft(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsDraftRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `person_id` | `string` | stats.nba.com player identifier (PERSON_ID) of the pick; Int64, joins to ``player_id`` elsewhere. |
| `player_name` | `string` | Drafted player's name. |
| `season` | `number` | END year of the season the draft class enters (2026 = the June 2025 draft) -- one more than the ``seasons`` argument, which is the draft year. Int32 in this asset. |
| `round_number` | `number \| bigint` | Draft round (1 or 2). |
| `round_pick` | `number \| bigint` | Pick number within the round. |
| `overall_pick` | `number \| bigint` | Overall pick number. |
| `draft_type` | `string` | Selection type as stats.nba.com reports it (e.g. 'Draft'). |
| `team_id` | `string` | stats.nba.com identifier of the team that made the pick; Int64. |
| `team_city` | `string` | City of the team that made the pick. |
| `team_name` | `string` | Nickname of the team that made the pick. |
| `team_abbreviation` | `string` | Tricode of the team that made the pick. |
| `organization` | `string` | School, club or team the player was drafted from. |
| `organization_type` | `string` | Kind of organization drafted from (e.g. 'College/University', 'Other Team/Club'). |
| `player_profile_flag` | `number \| bigint` | 1 when stats.nba.com has a player profile page for the pick, else 0. |

## `loadNbaStatsGameRosters`

Release: [nba_stats_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_rosters/game_rosters_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGameRosters({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_game_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Unique player identifier. |
| `first_name` | `string` | Player's first name. |
| `last_name` | `string` | Player's last name. |
| `jersey_num` | `string` | Jersey number worn by the player. |
| `team_id` | `string` | Unique team identifier. |
| `team_city` | `string` | Team city or region (e.g. 'Las Vegas'). |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `season` | `number` | Season year. |
| `game_id` | `string` | Unique game identifier. |
| `season_type_id` | `string` | Season-type digit: the 3rd character of game_id (and the leading digit of season_id). 1 = preseason, 2 = regular season, 3 = All-Star, 4 = playoffs, 5 = play-in, 6 = NBA Cup final, 9 = international. |

## `loadNbaStatsLineups`

Release: [nba_stats_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_lineups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_lineups/lineups_{season + 1}.parquet`

Pass the season's START year (e.g. `2007` for the 2007-08 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2007) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsLineups({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_lineups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsLineupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `group_set` | `string` | Lineup grouping label from the NBA Stats API (e.g. "Lineups"). |
| `group_id` | `string` | ESPN group id. |
| `group_name` | `string` | Display label for the lineup: the players' abbreviated names (first initial and surname) joined by " - " (e.g., "K. Towns - O. Anunoby - J. Hart - M. Bridges - J. Brunson"). |
| `team_id` | `string` | Unique team identifier. |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `gp` | `number \| bigint` | Games played. |
| `w` | `number \| bigint` | Wins. |
| `l` | `number \| bigint` | Losses. |
| `w_pct` | `number` | Wins percentage (0-1 decimal). |
| `min` | `number` | Minutes played. |
| `e_off_rating` | `number` | Estimated offensive rating (NBA Stats estimated-metrics family) over the split. |
| `off_rating` | `number` | Offensive rating (points scored per 100 possessions) over the split. |
| `e_def_rating` | `number` | Estimated defensive rating (NBA Stats estimated-metrics family) over the split. |
| `def_rating` | `number` | Defensive rating (points allowed per 100 possessions) over the split. |
| `e_net_rating` | `number` | Estimated net rating (NBA Stats estimated-metrics family) over the split. |
| `net_rating` | `number` | Net rating (off rating - def rating). |
| `ast_pct` | `number` | Assist percentage. |
| `ast_to` | `number` | Assist-to-turnover ratio over the split. |
| `ast_ratio` | `number` | Assist ratio (assists per 100 possessions used) over the split. |
| `oreb_pct` | `number` | Offensive rebound percentage over the split, as a decimal. |
| `dreb_pct` | `number` | Defensive rebound percentage over the split, as a decimal. |
| `reb_pct` | `number` | Total rebound percentage over the split, as a decimal. |
| `tm_tov_pct` | `number` | Team turnover percentage (turnovers per 100 possessions) over the split, as a decimal. |
| `efg_pct` | `number` | Effective field goal percentage over the split, as a decimal. |
| `ts_pct` | `number` | True shooting percentage (0-1). |
| `e_pace` | `number` | Estimated pace (NBA Stats estimated-metrics family) over the split. |
| `pace` | `number` | Possessions per 48 minutes. |
| `pace_per40` | `number` | Pace per40. |
| `poss` | `number \| bigint` | Poss. |
| `pie` | `number` | Player Impact Estimate (0-1). |
| `gp_rank` | `number \| bigint` | League rank of the row's games played for the season and split. |
| `w_rank` | `number \| bigint` | League rank of the row's wins for the season and split. |
| `l_rank` | `number \| bigint` | League rank of the row's losses for the season and split. |
| `w_pct_rank` | `number \| bigint` | League rank of the row's win percentage for the season and split. |
| `min_rank` | `number \| bigint` | League rank of the row's minutes played for the season and split. |
| `off_rating_rank` | `number \| bigint` | League rank of the row's offensive rating (points scored per 100 possessions) for the season and split. |
| `def_rating_rank` | `number \| bigint` | League rank of the row's defensive rating (points allowed per 100 possessions) for the season and split. |
| `net_rating_rank` | `number \| bigint` | League rank of the row's net rating (offensive minus defensive rating) for the season and split. |
| `ast_pct_rank` | `number \| bigint` | League rank of the row's assist percentage (share of teammate field goals assisted while on the floor) for the season and split. |
| `ast_to_rank` | `number \| bigint` | League rank of the row's assist-to-turnover ratio for the season and split. |
| `ast_ratio_rank` | `number \| bigint` | League rank of the row's assist ratio (assists per 100 possessions used) for the season and split. |
| `oreb_pct_rank` | `number \| bigint` | League rank of the row's offensive rebound percentage for the season and split. |
| `dreb_pct_rank` | `number \| bigint` | League rank of the row's defensive rebound percentage for the season and split. |
| `reb_pct_rank` | `number \| bigint` | League rank of the row's total rebound percentage for the season and split. |
| `tm_tov_pct_rank` | `number \| bigint` | League rank of the row's team turnover percentage (turnovers per 100 possessions) for the season and split. |
| `efg_pct_rank` | `number \| bigint` | League rank of the row's effective field goal percentage for the season and split. |
| `ts_pct_rank` | `number \| bigint` | League rank of the row's true shooting percentage for the season and split. |
| `pace_rank` | `number \| bigint` | League rank of the row's pace (possessions per 48 minutes) for the season and split. |
| `pie_rank` | `number \| bigint` | League rank of the row's Player Impact Estimate (PIE, the NBA Stats catch-all impact metric) for the season and split. |
| `sum_time_played` | `number \| bigint` | Total time the five-man lineup was on the floor across the split. |
| `season` | `number` | Season year. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `measure_type` | `string` | NBA Stats measure type the row was pulled from (e.g. Base, Advanced, Misc, Scoring, Opponent, Usage, Defense). |
| `per_mode` | `string` | NBA Stats per-mode of the row values (e.g. Totals, PerGame, Per100Possessions). |
| `fgm` | `number` | Field goals made. |
| `fga` | `number` | Field goal attempts. |
| `fg_pct` | `number` | Field goal percentage (0-1). |
| `fg3m` | `number` | Three-point field goals made. |
| `fg3a` | `number` | Three-point field goal attempts. |
| `fg3_pct` | `number` | Three-point field goal percentage (0-1). |
| `ftm` | `number` | Free throws made. |
| `fta` | `number` | Free throw attempts. |
| `ft_pct` | `number` | Free throw percentage (0-1). |
| `oreb` | `number` | Offensive rebounds. |
| `dreb` | `number` | Defensive rebounds. |
| `reb` | `number` | Rebounds per game. |
| `ast` | `number` | Assists. |
| `tov` | `number` | Turnovers. |
| `stl` | `number` | Steals. |
| `blk` | `number` | Blocks. |
| `blka` | `number` | Shot attempts blocked by opponents (blocks against). |
| `pf` | `number` | Personal fouls. |
| `pfd` | `number` | Personal fouls drawn. |
| `pts` | `number` | Points scored. |
| `plus_minus` | `number` | Plus/minus point differential while on court. |
| `fgm_rank` | `number \| bigint` | League rank of the row's field goals made for the season and split. |
| `fga_rank` | `number \| bigint` | League rank of the row's field goals attempted for the season and split. |
| `fg_pct_rank` | `number \| bigint` | League rank of the row's field goal percentage for the season and split. |
| `fg3m_rank` | `number \| bigint` | League rank of the row's three-point field goals made for the season and split. |
| `fg3a_rank` | `number \| bigint` | League rank of the row's three-point field goals attempted for the season and split. |
| `fg3_pct_rank` | `number \| bigint` | League rank of the row's three-point field goal percentage for the season and split. |
| `ftm_rank` | `number \| bigint` | League rank of the row's free throws made for the season and split. |
| `fta_rank` | `number \| bigint` | League rank of the row's free throws attempted for the season and split. |
| `ft_pct_rank` | `number \| bigint` | League rank of the row's free throw percentage for the season and split. |
| `oreb_rank` | `number \| bigint` | League rank of the row's offensive rebounds for the season and split. |
| `dreb_rank` | `number \| bigint` | League rank of the row's defensive rebounds for the season and split. |
| `reb_rank` | `number \| bigint` | League rank of the row's total rebounds for the season and split. |
| `ast_rank` | `number \| bigint` | League rank of the row's assists for the season and split. |
| `tov_rank` | `number \| bigint` | League rank of the row's turnovers for the season and split. |
| `stl_rank` | `number \| bigint` | League rank of the row's steals for the season and split. |
| `blk_rank` | `number \| bigint` | League rank of the row's blocked shots for the season and split. |
| `blka_rank` | `number \| bigint` | League rank of the row's shot attempts blocked by opponents (blocks against) for the season and split. |
| `pf_rank` | `number \| bigint` | League rank of the row's personal fouls committed for the season and split. |
| `pfd_rank` | `number \| bigint` | League rank of the row's personal fouls drawn for the season and split. |
| `pts_rank` | `number \| bigint` | League rank of the row's points scored for the season and split. |
| `plus_minus_rank` | `number \| bigint` | League rank of the row's plus-minus point differential while on the floor for the season and split. |
| `fta_rate` | `number` | The lineup's free-throw attempts per field-goal attempt, as a decimal. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_efg_pct` | `number` | Opponents' effective field-goal percentage while the lineup is on the court, as a decimal (made threes count one and a half times). Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_fta_rate` | `number` | Opponents' free-throw attempts per field-goal attempt while the lineup is on the court, as a decimal. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_tov_pct` | `number` | Opponents' turnovers per possession while the lineup is on the court, as a decimal. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_oreb_pct` | `number` | Share of available offensive rebounds the opponents get while the lineup is on the court, as a decimal. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `fta_rate_rank` | `number \| bigint` | League rank of the row's fta_rate; 1 is the highest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_efg_pct_rank` | `number \| bigint` | League rank of the row's opp_efg_pct; 1 is the lowest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_fta_rate_rank` | `number \| bigint` | League rank of the row's opp_fta_rate; 1 is the lowest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_tov_pct_rank` | `number \| bigint` | League rank of the row's opp_tov_pct; 1 is the highest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_oreb_pct_rank` | `number \| bigint` | League rank of the row's opp_oreb_pct; 1 is the lowest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `pts_off_tov` | `number` | Points scored off opponent turnovers over the split. |
| `pts_2nd_chance` | `number` | Second-chance points over the split. |
| `pts_fb` | `number` | Fast-break points over the split. |
| `pts_paint` | `number` | Points in the paint over the split. |
| `opp_pts_off_tov` | `number` | Opponent points scored off opponent turnovers allowed over the split. |
| `opp_pts_2nd_chance` | `number` | Opponent second-chance points allowed over the split. |
| `opp_pts_fb` | `number` | Opponent fast-break points allowed over the split. |
| `opp_pts_paint` | `number` | Opponent points in the paint allowed over the split. |
| `pts_off_tov_rank` | `number \| bigint` | League rank of the row's points scored off opponent turnovers for the season and split. |
| `pts_2nd_chance_rank` | `number \| bigint` | League rank of the row's second-chance points for the season and split. |
| `pts_fb_rank` | `number \| bigint` | League rank of the row's fast-break points for the season and split. |
| `pts_paint_rank` | `number \| bigint` | League rank of the row's points in the paint for the season and split. |
| `opp_pts_off_tov_rank` | `number \| bigint` | League rank of the row's opponent points scored off opponent turnovers for the season and split. |
| `opp_pts_2nd_chance_rank` | `number \| bigint` | League rank of the row's opponent second-chance points for the season and split. |
| `opp_pts_fb_rank` | `number \| bigint` | League rank of the row's opponent fast-break points for the season and split. |
| `opp_pts_paint_rank` | `number \| bigint` | League rank of the row's opponent points in the paint for the season and split. |
| `opp_fgm` | `number` | Opponent field goals made allowed over the split. |
| `opp_fga` | `number` | Opponent field goals attempted allowed over the split. |
| `opp_fg_pct` | `number` | Opponent field goal percentage allowed over the split. |
| `opp_fg3m` | `number` | Opponent three-point field goals made allowed over the split. |
| `opp_fg3a` | `number` | Opponent three-point field goals attempted allowed over the split. |
| `opp_fg3_pct` | `number` | Opponent three-point field goal percentage allowed over the split. |
| `opp_ftm` | `number` | Opponent free throws made allowed over the split. |
| `opp_fta` | `number` | Opponent free throws attempted allowed over the split. |
| `opp_ft_pct` | `number` | Opponent free throw percentage allowed over the split. |
| `opp_oreb` | `number` | Opponent offensive rebounds allowed over the split. |
| `opp_dreb` | `number` | Opponent defensive rebounds allowed over the split. |
| `opp_reb` | `number` | Opponent total rebounds allowed over the split. |
| `opp_ast` | `number` | Opponent assists allowed over the split. |
| `opp_tov` | `number` | Opponent turnovers allowed over the split. |
| `opp_stl` | `number` | Opponent steals allowed over the split. |
| `opp_blk` | `number` | Opponent blocked shots allowed over the split. |
| `opp_blka` | `number` | Opponent shot attempts blocked by opponents (blocks against) allowed over the split. |
| `opp_pf` | `number` | Opponent personal fouls committed allowed over the split. |
| `opp_pfd` | `number` | Opponent personal fouls drawn allowed over the split. |
| `opp_pts` | `number` | Opponent points. |
| `opp_fgm_rank` | `number \| bigint` | League rank of the row's opponent field goals made for the season and split. |
| `opp_fga_rank` | `number \| bigint` | League rank of the row's opponent field goals attempted for the season and split. |
| `opp_fg_pct_rank` | `number \| bigint` | League rank of the row's opponent field goal percentage for the season and split. |
| `opp_fg3m_rank` | `number \| bigint` | League rank of the row's opponent three-point field goals made for the season and split. |
| `opp_fg3a_rank` | `number \| bigint` | League rank of the row's opponent three-point field goals attempted for the season and split. |
| `opp_fg3_pct_rank` | `number \| bigint` | League rank of the row's opponent three-point field goal percentage for the season and split. |
| `opp_ftm_rank` | `number \| bigint` | League rank of the row's opponent free throws made for the season and split. |
| `opp_fta_rank` | `number \| bigint` | League rank of the row's opponent free throws attempted for the season and split. |
| `opp_ft_pct_rank` | `number \| bigint` | League rank of the row's opponent free throw percentage for the season and split. |
| `opp_oreb_rank` | `number \| bigint` | League rank of the row's opponent offensive rebounds for the season and split. |
| `opp_dreb_rank` | `number \| bigint` | League rank of the row's opponent defensive rebounds for the season and split. |
| `opp_reb_rank` | `number \| bigint` | League rank of the row's opponent total rebounds for the season and split. |
| `opp_ast_rank` | `number \| bigint` | League rank of the row's opponent assists for the season and split. |
| `opp_tov_rank` | `number \| bigint` | League rank of the row's opponent turnovers for the season and split. |
| `opp_stl_rank` | `number \| bigint` | League rank of the row's opponent steals for the season and split. |
| `opp_blk_rank` | `number \| bigint` | League rank of the row's opponent blocked shots for the season and split. |
| `opp_blka_rank` | `number \| bigint` | League rank of the row's opponent shot attempts blocked by opponents (blocks against) for the season and split. |
| `opp_pf_rank` | `number \| bigint` | League rank of the row's opponent personal fouls committed for the season and split. |
| `opp_pfd_rank` | `number \| bigint` | League rank of the row's opponent personal fouls drawn for the season and split. |
| `opp_pts_rank` | `number \| bigint` | League rank of the row's opponent points scored for the season and split. |
| `pct_fga_2pt` | `number` | Share of field goal attempts taken as two-pointers, as a decimal. |
| `pct_fga_3pt` | `number` | Share of field goal attempts taken as three-pointers, as a decimal. |
| `pct_pts_2pt` | `number` | Share of points scored on two-point field goals, as a decimal. |
| `pct_pts_2pt_mr` | `number` | Share of points scored on mid-range two-pointers, as a decimal. |
| `pct_pts_3pt` | `number` | Share of points scored on three-pointers, as a decimal. |
| `pct_pts_fb` | `number` | Share of points scored on fast breaks, as a decimal. |
| `pct_pts_ft` | `number` | Share of points scored at the free throw line, as a decimal. |
| `pct_pts_off_tov` | `number` | Share of points scored off opponent turnovers, as a decimal. |
| `pct_pts_paint` | `number` | Share of points scored in the paint, as a decimal. |
| `pct_ast_2pm` | `number` | Percentage of made two-pointers that were assisted, as a decimal. |
| `pct_uast_2pm` | `number` | Percentage of made two-pointers that were unassisted, as a decimal. |
| `pct_ast_3pm` | `number` | Percentage of made three-pointers that were assisted, as a decimal. |
| `pct_uast_3pm` | `number` | Percentage of made three-pointers that were unassisted, as a decimal. |
| `pct_ast_fgm` | `number` | Percentage of made field goals that were assisted, as a decimal. |
| `pct_uast_fgm` | `number` | Percentage of made field goals that were unassisted, as a decimal. |
| `pct_fga_2pt_rank` | `number \| bigint` | League rank of the row's share of field goal attempts taken as two-pointers for the season and split. |
| `pct_fga_3pt_rank` | `number \| bigint` | League rank of the row's share of field goal attempts taken as three-pointers for the season and split. |
| `pct_pts_2pt_rank` | `number \| bigint` | League rank of the row's share of points scored on two-point field goals for the season and split. |
| `pct_pts_2pt_mr_rank` | `number \| bigint` | League rank of the row's share of points scored on mid-range two-pointers for the season and split. |
| `pct_pts_3pt_rank` | `number \| bigint` | League rank of the row's share of points scored on three-pointers for the season and split. |
| `pct_pts_fb_rank` | `number \| bigint` | League rank of the row's share of points scored on fast breaks for the season and split. |
| `pct_pts_ft_rank` | `number \| bigint` | League rank of the row's share of points scored at the free throw line for the season and split. |
| `pct_pts_off_tov_rank` | `number \| bigint` | League rank of the row's share of points scored off opponent turnovers for the season and split. |
| `pct_pts_paint_rank` | `number \| bigint` | League rank of the row's share of points scored in the paint for the season and split. |
| `pct_ast_2pm_rank` | `number \| bigint` | League rank of the row's percentage of made two-pointers that were assisted for the season and split. |
| `pct_uast_2pm_rank` | `number \| bigint` | League rank of the row's percentage of made two-pointers that were unassisted for the season and split. |
| `pct_ast_3pm_rank` | `number \| bigint` | League rank of the row's percentage of made three-pointers that were assisted for the season and split. |
| `pct_uast_3pm_rank` | `number \| bigint` | League rank of the row's percentage of made three-pointers that were unassisted for the season and split. |
| `pct_ast_fgm_rank` | `number \| bigint` | League rank of the row's percentage of made field goals that were assisted for the season and split. |
| `pct_uast_fgm_rank` | `number \| bigint` | League rank of the row's percentage of made field goals that were unassisted for the season and split. |

## `loadNbaStatsLineupsV3`

:::warning[Deprecated]
Use [`loadNbaStatsGameLineups`](#loadnbastatsgamelineups) — same `seasons` convention. Emits a one-time `DeprecationWarning`.
:::

Release: [nba_stats_game_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_lineups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_lineups/nba_lineups_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsLineupsV3({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_lineups_v3(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameLineupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `action_number` | `number \| bigint` | Sequential action number within a game (V3 PBP). |
| `order_index` | `number \| bigint` | The pbp row's own event order within the game (absent from releases built before the lineups carried it; null where the pbp had no usable row key). One row per pbp row; action_number repeats on paired events (block + miss, steal + turnover), so join the pbp on (game_id, order_index) when both releases come from the same build. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `home_player_1` | `number \| bigint` | NBA Stats player id of the home on-court player 1 of 5 for the row. |
| `home_player_2` | `number \| bigint` | NBA Stats player id of the home on-court player 2 of 5 for the row. |
| `home_player_3` | `number \| bigint` | NBA Stats player id of the home on-court player 3 of 5 for the row. |
| `home_player_4` | `number \| bigint` | NBA Stats player id of the home on-court player 4 of 5 for the row. |
| `home_player_5` | `number \| bigint` | NBA Stats player id of the home on-court player 5 of 5 for the row. |
| `away_player_1` | `number \| bigint` | NBA Stats player id of the away on-court player 1 of 5 for the row. |
| `away_player_2` | `number \| bigint` | NBA Stats player id of the away on-court player 2 of 5 for the row. |
| `away_player_3` | `number \| bigint` | NBA Stats player id of the away on-court player 3 of 5 for the row. |
| `away_player_4` | `number \| bigint` | NBA Stats player id of the away on-court player 4 of 5 for the row. |
| `away_player_5` | `number \| bigint` | NBA Stats player id of the away on-court player 5 of 5 for the row. |
| `season` | `number \| bigint` | Season year. |

## `loadNbaStatsMetricCurves`

Release: [nba_stats_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_metric_curves) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_metric_curves/metric_curves_{season + 1}.parquet`

:::caution[Coverage]
One row per (entity, metric, shot-distance bucket): the fg_pct_by_shot_distance curve, at league, team and player level, that sportsdataverse.analytics.metric_curves.metric_curves builds from the NBA Stats shots. entity_id and team_id are the NBA Stats team / person ids, cast to Int64: a player row's entity_id joins person_id in load_nba_stats_shots and player_id in load_nba_stats_rosters, and team_id joins their team_id.
:::

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsMetricCurves({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_metric_curves(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsMetricCurvesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the curve covers, the ENDING year as the nba_stats assets key it (1997 = 1996-97); WNBA rows carry the calendar year. |
| `entity_type` | `string` | Aggregation level of the row: "league" (every shot), "team" or "player". |
| `entity_id` | `string` | Id of the entity the row describes, Int64 - the stats team_id on team rows and the person_id on player rows; null on league rows. |
| `entity_name` | `string` | Display name of the player or team as the stats shots carry it; null on league rows. |
| `team_id` | `string` | On player rows, the stats team_id of most of the player's shots that season (Int64); null on league and team rows. |
| `id_source` | `string` | Id system of entity_id / team_id, 'nba_stats' (NBA) or 'wnba_stats' (WNBA). |
| `metric` | `string` | Curve name; every row is 'fg_pct_by_shot_distance'. |
| `down` | `number \| bigint` | Not used for shots (a football axis of the shared schema); always null. |
| `x_lo` | `number` | Inclusive lower edge of the shot-distance bucket, in feet (edges fixed in metric_curves.BUCKET_EDGES). |
| `x_hi` | `number` | Exclusive upper edge of the shot-distance bucket, in feet; a shot at exactly x_hi belongs to the next bucket up. |
| `attempts` | `number \| bigint` | Field-goal attempts in the bucket; always positive, since an empty bucket has no row. |
| `successes` | `number \| bigint` | Made field goals in the bucket. |
| `rate` | `number` | successes divided by attempts (field-goal percentage), computed exactly with no smoothing. |
| `epa_per_att` | `number` | Not used for shots; always null. |

## `loadNbaStatsOfficials`

Release: [nba_stats_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_officials/officials_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsOfficials({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `official_id` | `string` | Unique official / referee identifier. |
| `first_name` | `string` | Player's first name. |
| `last_name` | `string` | Player's last name. |
| `jersey_num` | `string` | Jersey number worn by the player. |
| `season` | `number` | Season year. |
| `game_id` | `string` | Unique game identifier. |
| `season_type_id` | `string` | Season-type digit: the 3rd character of game_id (and the leading digit of season_id). 1 = preseason, 2 = regular season, 3 = All-Star, 4 = playoffs, 5 = play-in, 6 = NBA Cup final, 9 = international. |

## `loadNbaStatsPbp`

Release: [nba_stats_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_pbp/nba_play_by_play_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsPbp({ seasons: 2025, columns: ['game_id', 'period', 'clock', 'event_type', 'description'] });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `order_index` | `number \| bigint` | Stable within-game ordering index for events after pbpstats-style reordering of the raw feed. |
| `action_number` | `number \| bigint` | Sequential action number within a game (V3 PBP). |
| `clock` | `string` | Game clock value. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `team_id` | `string` | Unique team identifier. |
| `team_tricode` | `string` | Three-letter team code (e.g. 'LAS' / 'NYL'). |
| `person_id` | `string` | Unique player identifier (V3 endpoints). |
| `player_name` | `string` | Player name. |
| `player_name_i` | `string` | Player name i. |
| `x_legacy` | `number \| bigint` | V2-format X coordinate (preserved for V3-to-V2 compatibility). |
| `y_legacy` | `number \| bigint` | V2-format Y coordinate (preserved for V3-to-V2 compatibility). |
| `shot_distance` | `number \| bigint` | Shot distance from the basket, in feet. |
| `shot_result` | `string` | Shot result ('Made' / 'Missed'). |
| `is_field_goal` | `number \| bigint` | 1 if the action was a field goal; 0 otherwise. |
| `score_home` | `string` | Score home. |
| `score_away` | `string` | Score away. |
| `points_total` | `number \| bigint` | Running total of points scored. |
| `location` | `string` | Location. |
| `description` | `string` | Long-form description text. |
| `action_type` | `string` | Action type label (e.g. 'Made Shot', 'Substitution'). |
| `sub_type` | `string` | Action sub-type label. |
| `video_available` | `number \| bigint` | Video available. |
| `shot_value` | `number \| bigint` | Point value of the shot (2 or 3). |
| `action_id` | `string` | Unique action identifier within a game (V3 PBP). |
| `game_id` | `string` | Unique game identifier. |
| `seconds_remaining` | `number` | Seconds remaining in the period. |
| `event_type` | `string` | Event / play type code (V2 PBP). |
| `is_made_shot` | `boolean` | Whether the event is a made field goal. |
| `is_missed_shot` | `boolean` | Whether the event is a missed field goal. |
| `is_free_throw` | `boolean` | Whether the event is a free throw attempt. |
| `is_rebound` | `boolean` | Whether the event is a rebound. |
| `is_turnover` | `boolean` | Whether the event is a turnover. |
| `is_foul` | `boolean` | Whether the event is a foul. |
| `is_substitution` | `boolean` | Whether the event is a substitution. |
| `is_jump_ball` | `boolean` | Whether the event is a jump ball. |
| `is_timeout` | `boolean` | Whether the event is a timeout. |
| `is_period` | `boolean` | Whether the event is a period start or end marker. |
| `order_repair` | `string` | The event-order repair that moved this row, when one did: sub_before_last_ft, putback_reb_before_make, reb_after_its_miss, replay_at_typed_position, period_row_at_typed_position, ft_in_typed_order, ft_in_trip_order or own_sub_after_own_events; null on a row left in its period, clock and action_id order. |
| `is_steal` | `boolean` | True on a v3 steal row (an empty action_type, X STEAL (n STL)); the turnover just before it is is_live_ball_turnover. False otherwise. |
| `is_block` | `boolean` | True on a v3 block row (an empty action_type, X BLOCK (n BLK)); the miss just before it is is_blocked. False otherwise. |
| `shot_family` | `string` | Family of the field-goal attempt from sub_type, first match wins: heave, dunk, tip, hook, layup (a finger roll too), else jump_shot; the ESPN vocabulary. Null off field goals. |
| `is_driving` | `boolean` | True when the field-goal attempt's sub_type says driving (Driving Layup Shot); False otherwise, and off field goals. |
| `is_pullup` | `boolean` | True when the field-goal attempt's sub_type says pull-up (Pullup Jump Shot); False otherwise, and off field goals. |
| `is_step_back` | `boolean` | True when the field-goal attempt's sub_type says step-back (Step Back Jump Shot); False otherwise, and off field goals. |
| `is_floater` | `boolean` | True when the field-goal attempt's sub_type says floater (Floating Jump Shot); False otherwise, and off field goals. |
| `is_turnaround` | `boolean` | True when the field-goal attempt's sub_type says turnaround (Turnaround Jump Shot); False otherwise, and off field goals. |
| `is_fadeaway` | `boolean` | True when the field-goal attempt's sub_type says fadeaway (Fade Away Jump Shot); False otherwise, and off field goals. |
| `is_running` | `boolean` | True when the field-goal attempt's sub_type says running (Running Layup Shot); False otherwise, and off field goals. |
| `is_cutting` | `boolean` | True when the field-goal attempt's sub_type says cutting (Cutting Dunk Shot); False otherwise, and off field goals. |
| `is_alley_oop` | `boolean` | True when the field-goal attempt's sub_type says alley-oop (Alley Oop Dunk Shot); False otherwise, and off field goals. |
| `is_putback_type` | `boolean` | True when the field-goal attempt's sub_type says putback (Putback Layup Shot; the shot's type, not is_putback's timing); False otherwise, and off field goals. |
| `is_tip` | `boolean` | True when the field-goal attempt's sub_type says tip (tip, tip-in, tipped) (Tip Dunk Shot); False otherwise, and off field goals. |
| `is_bank` | `boolean` | True when the field-goal attempt's sub_type says bank (Driving Floating Bank Jump Shot); False otherwise, and off field goals. |
| `is_reverse` | `boolean` | True when the field-goal attempt's sub_type says reverse (Reverse Layup Shot); False otherwise, and off field goals. |
| `is_finger_roll` | `boolean` | True when the field-goal attempt's sub_type says finger roll (Finger Roll Layup Shot); False otherwise, and off field goals. |
| `is_assisted` | `boolean` | True on a made field goal whose description credits an assist ((X n AST)); False otherwise. |
| `is_blocked` | `boolean` | True on a missed field goal whose next row in the event order is a block row; False otherwise. |
| `ft_number` | `number` | Which free throw of the trip this attempt is (the 1 of Free Throw 1 of 2; 1 on the G League's one-shot Free Throw 2PT); null on technical and other free throws without an n of m, and off free throws. |
| `ft_attempts` | `number` | Free throws in the trip (the 2 of Free Throw 1 of 2; 1 on the G League's one-shot Free Throw 2PT); null where ft_number is. |
| `ft_kind` | `string` | Kind of free throw from sub_type: technical, flagrant or regular; null off free throws and on a free throw with no sub_type. |
| `foul_class` | `string` | Foul class from sub_type, first match wins, the ESPN and NCAA vocabulary: double_technical, defensive_three_seconds, flagrant_2, flagrant_1, transition_take, take, shooting_block, blocking, technical, shooting, charge, offensive, loose_ball, away_from_play, clear_path, double_personal, inbound or personal. Null on non-foul rows and on a foul whose sub_type is blank or names no class. |
| `is_shooting_foul` | `boolean` | True on a shooting foul (foul_class shooting or shooting_block); False otherwise, a foul with no class included. |
| `is_offensive_foul` | `boolean` | True on an offensive foul or charge; False otherwise, a foul with no class included. |
| `is_flagrant` | `boolean` | True on a flagrant 1 or 2 foul; False otherwise, a foul with no class included. |
| `is_technical` | `boolean` | True on a technical foul (technical, double technical or defensive three seconds); False otherwise, a foul with no class included. |
| `is_take_foul` | `boolean` | True on a take or transition-take foul; False otherwise, a foul with no class included. |
| `is_looseball_foul` | `boolean` | True on a loose-ball foul; False otherwise, a foul with no class included. |
| `turnover_type_std` | `string` | Canonical turnover type from sub_type, the ESPN vocabulary (bad_pass, lost_ball, traveling, shot_clock, offensive_foul, also for a bare Foul, out_of_bounds_bad_pass, out_of_bounds_lost_ball, out_of_bounds_step, backcourt, three_seconds, five_seconds, eight_seconds, ten_seconds, palming, double_dribble, discontinued_dribble, kicked_ball, inbound, lane_violation, jump_ball_violation, illegal_assist, illegal_screen, basket_from_below, too_many_players, excess_timeout, offensive_goaltending or out_of_bounds); unspecified when it names none; null off turnovers. |
| `is_live_ball_turnover` | `boolean` | True on a turnover whose next row in the event order is a steal row; False otherwise. |
| `is_team_turnover` | `boolean` | True on a turnover charged to the team: a person_id set and either equal to team_id or with team_id 0 (the team's id is in person_id); False otherwise. |
| `violation_type` | `string` | Violation kind on a Violation row from sub_type: kicked_ball, delay_of_game, defensive_goaltending, lane, double_lane or jump_ball; null on other rows and on a kind not mapped. |
| `timeout_type` | `string` | Timeout kind: full (Regular), short, official (Official and Official TV) or challenge. Null on other rows and on a kind not mapped (the WNBA's Reset, blank). |
| `challenge_outcome` | `string` | Ruling of an Instant Replay row from sub_type: overturned (Overturn, the G League's Changed), stands or supported; null off replay rows and on one that names no ruling. |
| `is_ref_review` | `boolean` | True on an Instant Replay row that is not a coach's challenge (the referees' own review); False otherwise. |
| `challenge_timeout_retained` | `boolean` | False except on a coach's challenge, where it is null: v3 does not say whether the challenger kept its timeout. |
| `is_offensive_rebound` | `boolean` | True on a rebound by the team of the last missed shot or free throw in the event order, team rebounds included; False otherwise. Independent of is_deadball_rebound: the dead-ball board after a shooter's non-final miss is their team's, so offensive too. |
| `is_deadball_rebound` | `boolean` | True on a rebound after a missed free throw that is not the trip's last (its ft_number below ft_attempts); False otherwise. |
| `is_team_play` | `boolean` | True on a rebound, turnover, field goal or free throw credited to the team: a person_id set and either equal to team_id or with team_id 0; False otherwise. |
| `player_fouls` | `number` | On a foul row, the fouler's personal fouls so far, this one included, from the description's (P4.T3) (the 4); null on other rows and on a foul whose description carries no counter. |
| `team_fouls_period` | `number` | On a foul row, the fouling team's fouls in the period from the description's (P4.T3) (the 3); null on other rows, on a foul in the penalty ((P2.PN), no count) and on one that ships (P2) only. |
| `in_penalty` | `boolean` | On a foul row with a team counter, True when it reads PN ((P2.PN): the fouling team is in the penalty) and False when it reads a count ((P4.T3)); null on other rows and on a foul with no team counter ((P2) only, or none). |
| `official_name` | `string` | Name of the official stats.nba.com lists on the row, first initial and last name (e.g. J.Goble), read from the end of the description; null when none is named. |
| `assist_player_name` | `string` | On a made field goal, the assister's name from the description's (Miller 3 AST); null elsewhere and on an unassisted make. |
| `timeouts_remaining_full` | `number` | On a timeout row, the team's full timeouts left from the description's (Full 6 Short 0) / (Reg.5 Short 0) (the 6 / 5); null elsewhere and when the description carries no counter. |
| `timeouts_remaining_short` | `number` | On a timeout row, the team's short timeouts left from the description's (Full 6 Short 0) (the 0); null elsewhere and when the description carries no counter. |
| `jump_ball_recoverer_name` | `string` | On a jump-ball row, the player who gained the tip, from the description's Tip to X; null elsewhere and when none is named. |
| `possession_number` | `number \| bigint` | Possession number. |
| `off_player_1` | `number \| bigint` | NBA Stats player id of offensive on-court player 1 of 5 during the event. |
| `off_player_2` | `number \| bigint` | NBA Stats player id of offensive on-court player 2 of 5 during the event. |
| `off_player_3` | `number \| bigint` | NBA Stats player id of offensive on-court player 3 of 5 during the event. |
| `off_player_4` | `number \| bigint` | NBA Stats player id of offensive on-court player 4 of 5 during the event. |
| `off_player_5` | `number \| bigint` | NBA Stats player id of offensive on-court player 5 of 5 during the event. |
| `def_player_1` | `number \| bigint` | NBA Stats player id of defensive on-court player 1 of 5 during the event. |
| `def_player_2` | `number \| bigint` | NBA Stats player id of defensive on-court player 2 of 5 during the event. |
| `def_player_3` | `number \| bigint` | NBA Stats player id of defensive on-court player 3 of 5 during the event. |
| `def_player_4` | `number \| bigint` | NBA Stats player id of defensive on-court player 4 of 5 during the event. |
| `def_player_5` | `number \| bigint` | NBA Stats player id of defensive on-court player 5 of 5 during the event. |
| `possession_start_type` | `string` | How the row's possession began: period_start for a period's first possession; otherwise the last hand-over since the previous possession began: after_made_fg, after_made_ft (not a technical or flagrant free throw, after which the ball stays), after_live_ball_turnover, after_dead_ball_turnover, after_jump_ball, or after_def_rebound for a miss that a player rebounded; after_other_dead_ball when a team rebound won the miss (out of bounds, an inbound) or no hand-over came. A held ball that opens the possession on a team rebound, or with no hand-over, makes it after_jump_ball. Null on a row outside every possession (period rows and the opening jump ball). |
| `is_ato` | `boolean` | True on every row of a possession that begins after a team timeout (not an official one) called between the hand-over and the possession's first field-goal attempt, free throw or turnover; False otherwise. Null on a row outside every possession (period rows and the opening jump ball). |
| `seconds_into_possession` | `number` | Game-clock seconds since the possession began: since the hand-over, the start of the period for period_start, or the rebound or held ball when the possession's first row is one; never negative. Null on a row outside every possession (period rows and the opening jump ball). |
| `is_putback` | `boolean` | True on an unassisted field-goal attempt whose previous attempt, rebound, free throw or timeout is a live (not dead-ball) offensive rebound in the same possession at most 3 seconds earlier; False otherwise. |
| `is_and_one` | `boolean` | True on a made field goal with a foul by the other team at its clock whose team then shoots the next free throw alone and regular (1 of 1) within 5 seconds, or listed that lone free throw just before the make at the same clock; False when that free throw is a technical or flagrant one, and on other rows. |
| `ft_trip_id` | `string` | On free-throw rows, the trip, numbered 1, 2, ... in the game by its first row: one team's free throws, each within 5 seconds of the last, split by kind and length, so a technical taken inside a trip is its own trip. Null off free throws. |
| `ft_trip_kind` | `string` | The trip's kind, on its free-throw rows: technical or flagrant (the free throw says so), and_one, away_from_play, shooting (the other team's foul at that clock is a shooting foul) or bonus (a classed non-shooting foul); null off free throws and when no foul tells the kind. |
| `is_end_period_heave` | `boolean` | True on a field-goal attempt with 4 seconds or less left in the period that is typed a heave or comes from 40 feet or more; False on other attempts and off field goals; null on an attempt with no period clock. |
| `is_clutch` | `boolean` | True in the last 5:00 of the fourth quarter or of an overtime, with the score within 5 points before the play; False otherwise. |
| `is_foul_to_give` | `boolean` | True on a non-shooting defensive foul (personal, take, loose ball, blocking or inbound; never a transition take or clear-path foul) that leaves the fouling team short of the penalty, with 24 seconds or less left in the period; False otherwise. Null on a row with no clock. |
| `is_intentional_foul` | `boolean` | True on a non-shooting defensive foul by the trailing team, down 1 to 10 points before the play, in the last 60 seconds of the fourth quarter or of an overtime: the foul to stop the clock, not a call by the officials. False otherwise. Null on a row with no clock. |
| `season` | `number \| bigint` | Season year. |

## `loadNbaStatsPossessions`

Release: [nba_stats_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_possessions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_possessions/nba_possessions_{season + 1}.parquet`

:::caution[Coverage]
Read possessions from here, not from the hoopR-nba-stats-data repository: the files committed there are older than this release.
:::

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsPossessions({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_possessions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsPossessionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `possession_number` | `number \| bigint` | Possession number. |
| `offense_team_id` | `string` | Unique identifier for offense team. |
| `defense_team_id` | `string` | NBA Stats team id of the defending team for the possession. |
| `start_order_index` | `number \| bigint` | order_index of the play-by-play event that starts the possession. |
| `end_order_index` | `number \| bigint` | order_index of the play-by-play event that ends the possession. |
| `start_seconds_remaining` | `number` | Seconds remaining in the period when the possession started. |
| `end_seconds_remaining` | `number` | Seconds remaining in the period when the possession ended. |
| `points` | `number \| bigint` | Points the offense scored in the possession (its score step), plus any score it made while on defense since its previous possession (a technical free throw, say), credited here with its shots. |
| `is_second_chance` | `boolean` | Whether the row is a second-chance continuation following an offensive rebound. |
| `number_in_period` | `number \| bigint` | Sequential possession number for the offense within the period. |
| `possession_start_type` | `string` | How the possession began (e.g. off a made shot, defensive rebound, turnover, or period start). |
| `count_as_possession` | `boolean` | Whether the row counts as a true possession for per-possession rate stats. |
| `fg2a` | `number \| bigint` | Two-point field goal attempts during the possession. |
| `fg2m` | `number \| bigint` | Two-point field goals made during the possession. |
| `fg3a` | `number \| bigint` | Three-point field goal attempts. |
| `fg3m` | `number \| bigint` | Three-point field goals made. |
| `fta` | `number \| bigint` | Free throw attempts. |
| `ftm` | `number \| bigint` | Free throws made. |
| `oreb` | `number \| bigint` | Offensive rebounds. |
| `dreb` | `number \| bigint` | Defensive rebounds. |
| `tov` | `number \| bigint` | Turnovers. |
| `off_player_1` | `number \| bigint` | NBA Stats player id of offensive on-court player 1 of 5 for the possession. |
| `off_player_2` | `number \| bigint` | NBA Stats player id of offensive on-court player 2 of 5 for the possession. |
| `off_player_3` | `number \| bigint` | NBA Stats player id of offensive on-court player 3 of 5 for the possession. |
| `off_player_4` | `number \| bigint` | NBA Stats player id of offensive on-court player 4 of 5 for the possession. |
| `off_player_5` | `number \| bigint` | NBA Stats player id of offensive on-court player 5 of 5 for the possession. |
| `def_player_1` | `number \| bigint` | NBA Stats player id of defensive on-court player 1 of 5 for the possession. |
| `def_player_2` | `number \| bigint` | NBA Stats player id of defensive on-court player 2 of 5 for the possession. |
| `def_player_3` | `number \| bigint` | NBA Stats player id of defensive on-court player 3 of 5 for the possession. |
| `def_player_4` | `number \| bigint` | NBA Stats player id of defensive on-court player 4 of 5 for the possession. |
| `def_player_5` | `number \| bigint` | NBA Stats player id of defensive on-court player 5 of 5 for the possession. |
| `lineup_source` | `string` | Provenance of the on-court lineup identification for the row (how the five-man units were resolved). |
| `season` | `number \| bigint` | Season year. |
| `seconds_to_first_shot` | `number` | Seconds from the change of possession (change_clock) to the possession's first field-goal attempt; null when it has none. |
| `is_transition` | `boolean` | True when the possession starts off a made shot, a missed shot or a live-ball turnover, is not its period's first, and gets its first field-goal attempt within 8 seconds. |
| `is_garbage_time` | `boolean` | True from the possession where the game goes out of reach to its end: a lead of 25 or more with 10:00 or less left in regulation, 20 with 5:00, or 15 with 2:00 or in overtime, and at most 3 of the 10 starters on the floor. |
| `change_clock` | `number` | Seconds left in the period at the change of possession (the previous possession's last event; a period's first possession uses its own first event), the moment seconds_to_first_shot counts from. Set on every possession. |
| `first_shot_clock` | `number` | Seconds left in the period at the possession's first field-goal attempt (change_clock minus seconds_to_first_shot); null when it has no field-goal attempt. |
| `two_for_one` | `string` | The 2-for-1 choice, null outside the window, a change_clock above 33 and up to 46 seconds. went when the first shot leaves at least 27 seconds, held when not and the possession ends with 24 or fewer left (the opponent can hold for the last shot), other otherwise (an early turnover or foul trip, or an end between 24 and 27). |
| `extra_possession` | `boolean` | In the two_for_one window, whether the offense has the ball again after the defense has had it, in the same period, on a possession whose change clock is above 0 (a last-second heave counts; keeping the ball does not); null outside it. |
| `sequence_points` | `number \| bigint` | In the two_for_one window, the offense's points on this possession and its later ones in the period; null outside it. |
| `sequence_points_allowed` | `number \| bigint` | In the two_for_one window, the defense's points on its possessions after this one in the period; null outside it. |
| `sequence_net` | `number \| bigint` | sequence_points minus sequence_points_allowed; null outside the window. |
| `margin_at_change` | `number \| bigint` | The offense's score minus the defense's at the change of possession, from the play-by-play running score. Set on every possession, except null for a game whose home side the score cannot tell. |

## `loadNbaStatsGameLineups`

Release: [nba_stats_game_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_lineups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_lineups/nba_lineups_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGameLineups({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_game_lineups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameLineupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `action_number` | `number \| bigint` | Sequential action number within a game (V3 PBP). |
| `order_index` | `number \| bigint` | The pbp row's own event order within the game (absent from releases built before the lineups carried it; null where the pbp had no usable row key). One row per pbp row; action_number repeats on paired events (block + miss, steal + turnover), so join the pbp on (game_id, order_index) when both releases come from the same build. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `home_player_1` | `number \| bigint` | NBA Stats player id of the home on-court player 1 of 5 for the row. |
| `home_player_2` | `number \| bigint` | NBA Stats player id of the home on-court player 2 of 5 for the row. |
| `home_player_3` | `number \| bigint` | NBA Stats player id of the home on-court player 3 of 5 for the row. |
| `home_player_4` | `number \| bigint` | NBA Stats player id of the home on-court player 4 of 5 for the row. |
| `home_player_5` | `number \| bigint` | NBA Stats player id of the home on-court player 5 of 5 for the row. |
| `away_player_1` | `number \| bigint` | NBA Stats player id of the away on-court player 1 of 5 for the row. |
| `away_player_2` | `number \| bigint` | NBA Stats player id of the away on-court player 2 of 5 for the row. |
| `away_player_3` | `number \| bigint` | NBA Stats player id of the away on-court player 3 of 5 for the row. |
| `away_player_4` | `number \| bigint` | NBA Stats player id of the away on-court player 4 of 5 for the row. |
| `away_player_5` | `number \| bigint` | NBA Stats player id of the away on-court player 5 of 5 for the row. |
| `season` | `number \| bigint` | Season year. |

## `loadNbaStatsGameMatchups`

Release: [nba_stats_game_matchups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_matchups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_matchups/game_matchups_{season + 1}.parquet`

Pass the season's START year (e.g. `2017` for the 2017-18 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2017) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGameMatchups({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_game_matchups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameMatchupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `off_team_id` | `string` | Team id of the offensive player. Taken from the payload's team block. |
| `off_team_city` | `string` | City/market of the offensive player's team ("Indiana"). |
| `off_team_name` | `string` | Nickname of the offensive player's team ("Pacers") -- pair with `off_team_city` for the full club name. |
| `off_team_tricode` | `string` | Three-letter abbreviation of the offensive player's team ("IND"). |
| `off_team_slug` | `string` | URL slug of the offensive player's team ("pacers"). |
| `def_team_id` | `string` | Team id of the defender, read from the game envelope's homeTeamId/awayTeamId rather than the nested team object, which is 0 on uncovered captures. |
| `side` | `string` | Which side of the game the row's team was on: "home" or "away". In `game_matchups`, where a row carries two teams, it is the OFFENSIVE player's team (`off_team_id`) -- the defender is always the other side. |
| `off_person_id` | `string` | stats.nba.com person id of the offensive player -- the one being guarded. |
| `off_first_name` | `string` | First name of the offensive player. |
| `off_family_name` | `string` | Family name of the offensive player. |
| `off_name_i` | `string` | Offensive player's abbreviated display name ("B. Mathurin"). |
| `off_player_slug` | `string` | URL slug of the offensive player ("bennedict-mathurin"). |
| `off_position` | `string` | Starting position of the offensive player as the payload reports it; empty for players who did not start. |
| `off_comment` | `string` | Availability note on the offensive player (DNP reason); empty when they played. |
| `off_jersey_num` | `string` | Jersey number of the offensive player, as a string (it can carry a leading zero, e.g. "00"). |
| `def_person_id` | `string` | stats.nba.com person id of the defender guarding the offensive player. |
| `def_first_name` | `string` | First name of the defender. |
| `def_family_name` | `string` | Family name of the defender. |
| `def_name_i` | `string` | Defender's abbreviated display name ("J. Allen"). |
| `def_player_slug` | `string` | URL slug of the defender ("jarrett-allen"). |
| `def_jersey_num` | `string` | Jersey number of the defender, as a string (it can carry a leading zero). |
| `matchup_minutes` | `string` | Time the pair were matched up, as the payload's MM:SS string; use `matchup_minutes_sort` for arithmetic. |
| `matchup_minutes_sort` | `number` | The same matchup time in seconds, as a float -- the sortable/summable form. |
| `partial_possessions` | `number` | Possessions credited to the matchup. Fractional because a possession is split across every defender who guarded the ball-handler during it, which is why matchup counting stats do not sum exactly to a player's game totals. |
| `percentage_defender_total_time` | `number` | Share of the defender's floor time spent guarding this offensive player. |
| `percentage_offensive_total_time` | `number` | Share of the offensive player's floor time spent guarded by this defender. |
| `percentage_total_time_both_on` | `number` | Share of the time both players were on the floor together that they were matched up. |
| `switches_on` | `number \| bigint` | Times the defense switched this defender onto the offensive player. |
| `player_points` | `number \| bigint` | Points the offensive player scored while guarded by this defender. |
| `team_points` | `number \| bigint` | Points the offensive player's team scored while this matchup was on. |
| `matchup_assists` | `number \| bigint` | Assists by the offensive player while guarded by this defender. |
| `matchup_potential_assists` | `number \| bigint` | Passes by the offensive player that would have been assists had the shot fallen, while guarded by this defender. |
| `matchup_turnovers` | `number \| bigint` | Turnovers by the offensive player while guarded by this defender. |
| `matchup_blocks` | `number \| bigint` | Shots by the offensive player blocked by this defender. |
| `matchup_field_goals_made` | `number \| bigint` | Field goals made by the offensive player against this defender. |
| `matchup_field_goals_attempted` | `number \| bigint` | Field goals attempted by the offensive player against this defender. |
| `matchup_field_goals_percentage` | `number` | Field-goal percentage of the offensive player against this defender. |
| `matchup_three_pointers_made` | `number \| bigint` | Three-pointers made by the offensive player against this defender. |
| `matchup_three_pointers_attempted` | `number \| bigint` | Three-pointers attempted by the offensive player against this defender. |
| `matchup_three_pointers_percentage` | `number` | Three-point percentage of the offensive player against this defender. |
| `help_blocks` | `number \| bigint` | Blocks by this defender on the offensive player when helping off another assignment rather than as the primary defender. |
| `help_field_goals_made` | `number \| bigint` | Field goals the offensive player made against this defender in help defense. |
| `help_field_goals_attempted` | `number \| bigint` | Field goals the offensive player attempted against this defender in help defense. |
| `help_field_goals_percentage` | `number` | Field-goal percentage allowed by this defender in help defense. |
| `matchup_free_throws_made` | `number \| bigint` | Free throws made by the offensive player on trips drawn against this defender. |
| `matchup_free_throws_attempted` | `number \| bigint` | Free throws attempted by the offensive player on trips drawn against this defender. |
| `shooting_fouls` | `number \| bigint` | Shooting fouls committed by this defender on the offensive player. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type_id` | `string` | Season-type digit: the 3rd character of game_id (and the leading digit of season_id). 1 = preseason, 2 = regular season, 3 = All-Star, 4 = playoffs, 5 = play-in, 6 = NBA Cup final, 9 = international. |

## `loadNbaStatsInjuryReport`

Release: [nba_stats_injury_report](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_injury_report) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_injury_report/injury_report_{season + 1}.parquet`

Pass the season's START year (e.g. `2018` for the 2018-19 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2018) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsInjuryReport({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_injury_report(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsInjuryReportRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its ENDING year (2026 = the 2025-26 season), the published asset's stamp. |
| `report_datetime` | `Date` | Publish time of the report version the row comes from (US Eastern, naive). The league re-publishes the report through the day, so a listing repeats once per version. |
| `game_date` | `Date` | Game date as the report prints it (US Eastern). |
| `game_time` | `string` | Tip time as the report prints it ("07:30 (ET)", no AM/PM). |
| `report_matchup` | `string` | Game as the report prints it, away@home tricodes ("CLE@ATL"). |
| `away_team_abbr` | `string` | Away team tricode as the report prints it. |
| `home_team_abbr` | `string` | Home team tricode as the report prints it. |
| `team` | `string` | Team the listing belongs to, full name as printed ("Cleveland Cavaliers"). |
| `report_player_name` | `string` | Player as the report prints it, "Last, First" ("James, LeBron"); null on a team's NOT YET SUBMITTED row. |
| `current_status` | `string` | Listed status in that version: Available, Probable, Questionable, Doubtful or Out; null on a NOT YET SUBMITTED row. |
| `reason` | `string` | Reason as printed ("Injury/Illness - Left Ankle; Sprain"); "NOT YET SUBMITTED" for a team that had not filed by that version. |
| `category` | `string` | Category column of the early report format; last printed 2019-11-14, null after. |
| `previous_status` | `string` | Previous Status column of the early report format; last printed 2019-12-17, null after. |
| `game_id` | `string` | stats.nba.com game id, joined on the game date and tricodes; null for a game postponed off its printed date, a playoff game that was not needed, or a Summer League game. |
| `team_id` | `string` | stats.nba.com team id of the listing's team, from its printed name. |
| `person_id` | `string` | stats.nba.com person id matched from the printed name (see match_method); null when unmatched. |
| `match_method` | `string` | How person_id was matched: exact (full name on the team's boxscores that season), family (family name and first initial, unique on the team), league (name unique league-wide that season), roster (name on the team's roster, which lists players who have not played), or null. |

## `loadNbaStatsPbpV3`

:::warning[Deprecated]
Use [`loadNbaStatsPbp`](#loadnbastatspbp) — same `seasons` convention. Emits a one-time `DeprecationWarning`.
:::

Release: [nba_stats_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_pbp/nba_play_by_play_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsPbpV3({ seasons: 2025, columns: ['game_id', 'period', 'clock', 'event_type', 'description'] });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_pbp_v3(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `order_index` | `number \| bigint` | Stable within-game ordering index for events after pbpstats-style reordering of the raw feed. |
| `action_number` | `number \| bigint` | Sequential action number within a game (V3 PBP). |
| `clock` | `string` | Game clock value. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `team_id` | `string` | Unique team identifier. |
| `team_tricode` | `string` | Three-letter team code (e.g. 'LAS' / 'NYL'). |
| `person_id` | `string` | Unique player identifier (V3 endpoints). |
| `player_name` | `string` | Player name. |
| `player_name_i` | `string` | Player name i. |
| `x_legacy` | `number \| bigint` | V2-format X coordinate (preserved for V3-to-V2 compatibility). |
| `y_legacy` | `number \| bigint` | V2-format Y coordinate (preserved for V3-to-V2 compatibility). |
| `shot_distance` | `number \| bigint` | Shot distance from the basket, in feet. |
| `shot_result` | `string` | Shot result ('Made' / 'Missed'). |
| `is_field_goal` | `number \| bigint` | 1 if the action was a field goal; 0 otherwise. |
| `score_home` | `string` | Score home. |
| `score_away` | `string` | Score away. |
| `points_total` | `number \| bigint` | Running total of points scored. |
| `location` | `string` | Location. |
| `description` | `string` | Long-form description text. |
| `action_type` | `string` | Action type label (e.g. 'Made Shot', 'Substitution'). |
| `sub_type` | `string` | Action sub-type label. |
| `video_available` | `number \| bigint` | Video available. |
| `shot_value` | `number \| bigint` | Point value of the shot (2 or 3). |
| `action_id` | `string` | Unique action identifier within a game (V3 PBP). |
| `game_id` | `string` | Unique game identifier. |
| `seconds_remaining` | `number` | Seconds remaining in the period. |
| `event_type` | `string` | Event / play type code (V2 PBP). |
| `is_made_shot` | `boolean` | Whether the event is a made field goal. |
| `is_missed_shot` | `boolean` | Whether the event is a missed field goal. |
| `is_free_throw` | `boolean` | Whether the event is a free throw attempt. |
| `is_rebound` | `boolean` | Whether the event is a rebound. |
| `is_turnover` | `boolean` | Whether the event is a turnover. |
| `is_foul` | `boolean` | Whether the event is a foul. |
| `is_substitution` | `boolean` | Whether the event is a substitution. |
| `is_jump_ball` | `boolean` | Whether the event is a jump ball. |
| `is_timeout` | `boolean` | Whether the event is a timeout. |
| `is_period` | `boolean` | Whether the event is a period start or end marker. |
| `order_repair` | `string` | The event-order repair that moved this row, when one did: sub_before_last_ft, putback_reb_before_make, reb_after_its_miss, replay_at_typed_position, period_row_at_typed_position, ft_in_typed_order, ft_in_trip_order or own_sub_after_own_events; null on a row left in its period, clock and action_id order. |
| `is_steal` | `boolean` | True on a v3 steal row (an empty action_type, X STEAL (n STL)); the turnover just before it is is_live_ball_turnover. False otherwise. |
| `is_block` | `boolean` | True on a v3 block row (an empty action_type, X BLOCK (n BLK)); the miss just before it is is_blocked. False otherwise. |
| `shot_family` | `string` | Family of the field-goal attempt from sub_type, first match wins: heave, dunk, tip, hook, layup (a finger roll too), else jump_shot; the ESPN vocabulary. Null off field goals. |
| `is_driving` | `boolean` | True when the field-goal attempt's sub_type says driving (Driving Layup Shot); False otherwise, and off field goals. |
| `is_pullup` | `boolean` | True when the field-goal attempt's sub_type says pull-up (Pullup Jump Shot); False otherwise, and off field goals. |
| `is_step_back` | `boolean` | True when the field-goal attempt's sub_type says step-back (Step Back Jump Shot); False otherwise, and off field goals. |
| `is_floater` | `boolean` | True when the field-goal attempt's sub_type says floater (Floating Jump Shot); False otherwise, and off field goals. |
| `is_turnaround` | `boolean` | True when the field-goal attempt's sub_type says turnaround (Turnaround Jump Shot); False otherwise, and off field goals. |
| `is_fadeaway` | `boolean` | True when the field-goal attempt's sub_type says fadeaway (Fade Away Jump Shot); False otherwise, and off field goals. |
| `is_running` | `boolean` | True when the field-goal attempt's sub_type says running (Running Layup Shot); False otherwise, and off field goals. |
| `is_cutting` | `boolean` | True when the field-goal attempt's sub_type says cutting (Cutting Dunk Shot); False otherwise, and off field goals. |
| `is_alley_oop` | `boolean` | True when the field-goal attempt's sub_type says alley-oop (Alley Oop Dunk Shot); False otherwise, and off field goals. |
| `is_putback_type` | `boolean` | True when the field-goal attempt's sub_type says putback (Putback Layup Shot; the shot's type, not is_putback's timing); False otherwise, and off field goals. |
| `is_tip` | `boolean` | True when the field-goal attempt's sub_type says tip (tip, tip-in, tipped) (Tip Dunk Shot); False otherwise, and off field goals. |
| `is_bank` | `boolean` | True when the field-goal attempt's sub_type says bank (Driving Floating Bank Jump Shot); False otherwise, and off field goals. |
| `is_reverse` | `boolean` | True when the field-goal attempt's sub_type says reverse (Reverse Layup Shot); False otherwise, and off field goals. |
| `is_finger_roll` | `boolean` | True when the field-goal attempt's sub_type says finger roll (Finger Roll Layup Shot); False otherwise, and off field goals. |
| `is_assisted` | `boolean` | True on a made field goal whose description credits an assist ((X n AST)); False otherwise. |
| `is_blocked` | `boolean` | True on a missed field goal whose next row in the event order is a block row; False otherwise. |
| `ft_number` | `number` | Which free throw of the trip this attempt is (the 1 of Free Throw 1 of 2; 1 on the G League's one-shot Free Throw 2PT); null on technical and other free throws without an n of m, and off free throws. |
| `ft_attempts` | `number` | Free throws in the trip (the 2 of Free Throw 1 of 2; 1 on the G League's one-shot Free Throw 2PT); null where ft_number is. |
| `ft_kind` | `string` | Kind of free throw from sub_type: technical, flagrant or regular; null off free throws and on a free throw with no sub_type. |
| `foul_class` | `string` | Foul class from sub_type, first match wins, the ESPN and NCAA vocabulary: double_technical, defensive_three_seconds, flagrant_2, flagrant_1, transition_take, take, shooting_block, blocking, technical, shooting, charge, offensive, loose_ball, away_from_play, clear_path, double_personal, inbound or personal. Null on non-foul rows and on a foul whose sub_type is blank or names no class. |
| `is_shooting_foul` | `boolean` | True on a shooting foul (foul_class shooting or shooting_block); False otherwise, a foul with no class included. |
| `is_offensive_foul` | `boolean` | True on an offensive foul or charge; False otherwise, a foul with no class included. |
| `is_flagrant` | `boolean` | True on a flagrant 1 or 2 foul; False otherwise, a foul with no class included. |
| `is_technical` | `boolean` | True on a technical foul (technical, double technical or defensive three seconds); False otherwise, a foul with no class included. |
| `is_take_foul` | `boolean` | True on a take or transition-take foul; False otherwise, a foul with no class included. |
| `is_looseball_foul` | `boolean` | True on a loose-ball foul; False otherwise, a foul with no class included. |
| `turnover_type_std` | `string` | Canonical turnover type from sub_type, the ESPN vocabulary (bad_pass, lost_ball, traveling, shot_clock, offensive_foul, also for a bare Foul, out_of_bounds_bad_pass, out_of_bounds_lost_ball, out_of_bounds_step, backcourt, three_seconds, five_seconds, eight_seconds, ten_seconds, palming, double_dribble, discontinued_dribble, kicked_ball, inbound, lane_violation, jump_ball_violation, illegal_assist, illegal_screen, basket_from_below, too_many_players, excess_timeout, offensive_goaltending or out_of_bounds); unspecified when it names none; null off turnovers. |
| `is_live_ball_turnover` | `boolean` | True on a turnover whose next row in the event order is a steal row; False otherwise. |
| `is_team_turnover` | `boolean` | True on a turnover charged to the team: a person_id set and either equal to team_id or with team_id 0 (the team's id is in person_id); False otherwise. |
| `violation_type` | `string` | Violation kind on a Violation row from sub_type: kicked_ball, delay_of_game, defensive_goaltending, lane, double_lane or jump_ball; null on other rows and on a kind not mapped. |
| `timeout_type` | `string` | Timeout kind: full (Regular), short, official (Official and Official TV) or challenge. Null on other rows and on a kind not mapped (the WNBA's Reset, blank). |
| `challenge_outcome` | `string` | Ruling of an Instant Replay row from sub_type: overturned (Overturn, the G League's Changed), stands or supported; null off replay rows and on one that names no ruling. |
| `is_ref_review` | `boolean` | True on an Instant Replay row that is not a coach's challenge (the referees' own review); False otherwise. |
| `challenge_timeout_retained` | `boolean` | False except on a coach's challenge, where it is null: v3 does not say whether the challenger kept its timeout. |
| `is_offensive_rebound` | `boolean` | True on a rebound by the team of the last missed shot or free throw in the event order, team rebounds included; False otherwise. Independent of is_deadball_rebound: the dead-ball board after a shooter's non-final miss is their team's, so offensive too. |
| `is_deadball_rebound` | `boolean` | True on a rebound after a missed free throw that is not the trip's last (its ft_number below ft_attempts); False otherwise. |
| `is_team_play` | `boolean` | True on a rebound, turnover, field goal or free throw credited to the team: a person_id set and either equal to team_id or with team_id 0; False otherwise. |
| `player_fouls` | `number` | On a foul row, the fouler's personal fouls so far, this one included, from the description's (P4.T3) (the 4); null on other rows and on a foul whose description carries no counter. |
| `team_fouls_period` | `number` | On a foul row, the fouling team's fouls in the period from the description's (P4.T3) (the 3); null on other rows, on a foul in the penalty ((P2.PN), no count) and on one that ships (P2) only. |
| `in_penalty` | `boolean` | On a foul row with a team counter, True when it reads PN ((P2.PN): the fouling team is in the penalty) and False when it reads a count ((P4.T3)); null on other rows and on a foul with no team counter ((P2) only, or none). |
| `official_name` | `string` | Name of the official stats.nba.com lists on the row, first initial and last name (e.g. J.Goble), read from the end of the description; null when none is named. |
| `assist_player_name` | `string` | On a made field goal, the assister's name from the description's (Miller 3 AST); null elsewhere and on an unassisted make. |
| `timeouts_remaining_full` | `number` | On a timeout row, the team's full timeouts left from the description's (Full 6 Short 0) / (Reg.5 Short 0) (the 6 / 5); null elsewhere and when the description carries no counter. |
| `timeouts_remaining_short` | `number` | On a timeout row, the team's short timeouts left from the description's (Full 6 Short 0) (the 0); null elsewhere and when the description carries no counter. |
| `jump_ball_recoverer_name` | `string` | On a jump-ball row, the player who gained the tip, from the description's Tip to X; null elsewhere and when none is named. |
| `possession_number` | `number \| bigint` | Possession number. |
| `off_player_1` | `number \| bigint` | NBA Stats player id of offensive on-court player 1 of 5 during the event. |
| `off_player_2` | `number \| bigint` | NBA Stats player id of offensive on-court player 2 of 5 during the event. |
| `off_player_3` | `number \| bigint` | NBA Stats player id of offensive on-court player 3 of 5 during the event. |
| `off_player_4` | `number \| bigint` | NBA Stats player id of offensive on-court player 4 of 5 during the event. |
| `off_player_5` | `number \| bigint` | NBA Stats player id of offensive on-court player 5 of 5 during the event. |
| `def_player_1` | `number \| bigint` | NBA Stats player id of defensive on-court player 1 of 5 during the event. |
| `def_player_2` | `number \| bigint` | NBA Stats player id of defensive on-court player 2 of 5 during the event. |
| `def_player_3` | `number \| bigint` | NBA Stats player id of defensive on-court player 3 of 5 during the event. |
| `def_player_4` | `number \| bigint` | NBA Stats player id of defensive on-court player 4 of 5 during the event. |
| `def_player_5` | `number \| bigint` | NBA Stats player id of defensive on-court player 5 of 5 during the event. |
| `possession_start_type` | `string` | How the row's possession began: period_start for a period's first possession; otherwise the last hand-over since the previous possession began: after_made_fg, after_made_ft (not a technical or flagrant free throw, after which the ball stays), after_live_ball_turnover, after_dead_ball_turnover, after_jump_ball, or after_def_rebound for a miss that a player rebounded; after_other_dead_ball when a team rebound won the miss (out of bounds, an inbound) or no hand-over came. A held ball that opens the possession on a team rebound, or with no hand-over, makes it after_jump_ball. Null on a row outside every possession (period rows and the opening jump ball). |
| `is_ato` | `boolean` | True on every row of a possession that begins after a team timeout (not an official one) called between the hand-over and the possession's first field-goal attempt, free throw or turnover; False otherwise. Null on a row outside every possession (period rows and the opening jump ball). |
| `seconds_into_possession` | `number` | Game-clock seconds since the possession began: since the hand-over, the start of the period for period_start, or the rebound or held ball when the possession's first row is one; never negative. Null on a row outside every possession (period rows and the opening jump ball). |
| `is_putback` | `boolean` | True on an unassisted field-goal attempt whose previous attempt, rebound, free throw or timeout is a live (not dead-ball) offensive rebound in the same possession at most 3 seconds earlier; False otherwise. |
| `is_and_one` | `boolean` | True on a made field goal with a foul by the other team at its clock whose team then shoots the next free throw alone and regular (1 of 1) within 5 seconds, or listed that lone free throw just before the make at the same clock; False when that free throw is a technical or flagrant one, and on other rows. |
| `ft_trip_id` | `string` | On free-throw rows, the trip, numbered 1, 2, ... in the game by its first row: one team's free throws, each within 5 seconds of the last, split by kind and length, so a technical taken inside a trip is its own trip. Null off free throws. |
| `ft_trip_kind` | `string` | The trip's kind, on its free-throw rows: technical or flagrant (the free throw says so), and_one, away_from_play, shooting (the other team's foul at that clock is a shooting foul) or bonus (a classed non-shooting foul); null off free throws and when no foul tells the kind. |
| `is_end_period_heave` | `boolean` | True on a field-goal attempt with 4 seconds or less left in the period that is typed a heave or comes from 40 feet or more; False on other attempts and off field goals; null on an attempt with no period clock. |
| `is_clutch` | `boolean` | True in the last 5:00 of the fourth quarter or of an overtime, with the score within 5 points before the play; False otherwise. |
| `is_foul_to_give` | `boolean` | True on a non-shooting defensive foul (personal, take, loose ball, blocking or inbound; never a transition take or clear-path foul) that leaves the fouling team short of the penalty, with 24 seconds or less left in the period; False otherwise. Null on a row with no clock. |
| `is_intentional_foul` | `boolean` | True on a non-shooting defensive foul by the trailing team, down 1 to 10 points before the play, in the last 60 seconds of the fourth quarter or of an overtime: the foul to stop the clock, not a call by the officials. False otherwise. Null on a row with no clock. |
| `season` | `number \| bigint` | Season year. |

## `loadNbaStatsPlayerBoxscores`

Release: [nba_stats_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_player_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_player_boxscores/player_boxscores_{season + 1}.parquet`

:::caution[Coverage]
Regular season, playoffs, play-in and NBA Cup final only: no preseason or All-Star games.
:::

Pass the season's START year (e.g. `1993` for the 1993-94 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1993) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsPlayerBoxscores({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_player_boxscores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsPlayerBoxscoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `team_city` | `string` | City/market of the team ("Indiana"); pair with `team_name` for the full club name. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_tricode` | `string` | Three-letter team code (e.g. 'LAS' / 'NYL'). |
| `team_slug` | `string` | URL slug of the team ("pacers"). |
| `side` | `string` | Side label (e.g. 'home', 'away', or 'overUnder'). |
| `person_id` | `string` | Unique player identifier (V3 endpoints). |
| `first_name` | `string` | Player's first name. |
| `family_name` | `string` | Player's family / last name. |
| `name_i` | `string` | Initialed name (e.g. 'A. Wilson'). |
| `player_slug` | `string` | URL-safe player identifier. |
| `position` | `string` | Listed roster position (G, F, C, etc.). |
| `comment` | `string` | Player status / inactive reason (e.g. 'DNP - Coach's Decision', 'Inactive'). |
| `jersey_num` | `string` | Jersey number worn by the player. |
| `minutes` | `string` | Minutes played, formatted MM:SS (V3 PT-duration parsed) or decimal minutes (V2). |
| `field_goals_made` | `number \| bigint` | Field goals made (2-pt + 3-pt). |
| `field_goals_attempted` | `number \| bigint` | Field goal attempts (2-pt + 3-pt). |
| `field_goals_percentage` | `number` | Field goal percentage (0-1 decimal). |
| `three_pointers_made` | `number \| bigint` | Three-point field goals made. |
| `three_pointers_attempted` | `number \| bigint` | Three-point field goal attempts. |
| `three_pointers_percentage` | `number` | Three-point field goal percentage (0-1 decimal). |
| `free_throws_made` | `number \| bigint` | Free throws made. |
| `free_throws_attempted` | `number \| bigint` | Free throw attempts. |
| `free_throws_percentage` | `number` | Free throw percentage (0-1 decimal). |
| `rebounds_offensive` | `number \| bigint` | Offensive rebounds. |
| `rebounds_defensive` | `number \| bigint` | Defensive rebounds. |
| `rebounds_total` | `number \| bigint` | Total rebounds. |
| `assists` | `number \| bigint` | Total assists. |
| `steals` | `number \| bigint` | Total steals. |
| `blocks` | `number \| bigint` | Total blocks. |
| `turnovers` | `number \| bigint` | Total turnovers. |
| `fouls_personal` | `number \| bigint` | Personal fouls. |
| `points` | `number \| bigint` | Points scored. |
| `plus_minus_points` | `number` | Plus/minus point differential while on court. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type_id` | `string` | Season-type digit: the 3rd character of game_id (and the leading digit of season_id). 1 = preseason, 2 = regular season, 3 = All-Star, 4 = playoffs, 5 = play-in, 6 = NBA Cup final, 9 = international. |

## `loadNbaStatsPlayerGameLogs`

Release: [nba_stats_player_game_logs](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_player_game_logs) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_player_game_logs/player_game_logs_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsPlayerGameLogs({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_player_game_logs(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsPlayerGameLogsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season_id` | `string` | stats.nba.com composite season id: season-type digit + start year ('22023' = 2023-24 regular season). |
| `player_id` | `string` | stats.nba.com person id of the player. |
| `player_name` | `string` | Player display name, e.g. 'LeBron James'. |
| `team_id` | `string` | stats.nba.com id of the player's team. |
| `team_abbreviation` | `string` | Three-letter team abbreviation. |
| `team_name` | `string` | Team name as stats.nba.com ships it (nickname or full name, by season). |
| `game_id` | `string` | stats.nba.com game id (10-digit string, leading zeros kept). |
| `game_date` | `string` | Game date, 'YYYY-MM-DD'. |
| `matchup` | `string` | Matchup from the team's side: 'BOS vs. NYK' at home, 'BOS @ NYK' away. |
| `wl` | `string` | Game result for the player's team: 'W' or 'L'. |
| `min` | `number \| bigint` | Minutes played. |
| `fgm` | `number \| bigint` | Field goals made. |
| `fga` | `number \| bigint` | Field goals attempted. |
| `fg_pct` | `number` | Field-goal percentage (0-1). |
| `fg3m` | `number \| bigint` | Three-point field goals made. |
| `fg3a` | `number \| bigint` | Three-point field goals attempted. |
| `fg3_pct` | `number` | Three-point percentage (0-1). |
| `ftm` | `number \| bigint` | Free throws made. |
| `fta` | `number \| bigint` | Free throws attempted. |
| `ft_pct` | `number` | Free-throw percentage (0-1). |
| `oreb` | `number \| bigint` | Offensive rebounds collected. |
| `dreb` | `number \| bigint` | Defensive rebounds collected. |
| `reb` | `number \| bigint` | Total rebounds collected. |
| `ast` | `number \| bigint` | Assists credited. |
| `stl` | `number \| bigint` | Steals recorded. |
| `blk` | `number \| bigint` | Total shots blocked. |
| `tov` | `number \| bigint` | Turnovers committed. |
| `pf` | `number \| bigint` | Personal fouls committed. |
| `pts` | `number \| bigint` | Total points scored. |
| `plus_minus` | `number \| bigint` | Team point differential while the player was on court. |
| `fantasy_pts` | `number` | Fantasy points (stats.nba.com scoring). |
| `video_available` | `number \| bigint` | 1 when stats.nba.com has video for the game, else 0. |
| `season` | `number` | Season as its 4-digit END year (2025 = 2024-25), the published asset's stamp. |
| `season_type` | `string` | Portion of the season: 'regular-season' or 'playoffs'. |

## `loadNbaStatsTeamGameLogs`

Release: [nba_stats_team_game_logs](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_team_game_logs) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_team_game_logs/team_game_logs_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsTeamGameLogs({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_team_game_logs(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsTeamGameLogsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season_id` | `string` | stats.nba.com composite season id: season-type digit + start year ('22023' = 2023-24 regular season). |
| `team_id` | `string` | stats.nba.com team id. |
| `team_abbreviation` | `string` | Three-letter team abbreviation. |
| `team_name` | `string` | Team name as stats.nba.com ships it (nickname or full name, by season). |
| `game_id` | `string` | stats.nba.com game id (10-digit string, leading zeros kept). |
| `game_date` | `string` | Game date, 'YYYY-MM-DD'. |
| `matchup` | `string` | Matchup from the team's side: 'BOS vs. NYK' at home, 'BOS @ NYK' away. |
| `wl` | `string` | Game result for the team: 'W' or 'L'. |
| `min` | `number \| bigint` | Minutes played. |
| `fgm` | `number \| bigint` | Field goals made. |
| `fga` | `number \| bigint` | Field goals attempted. |
| `fg_pct` | `number` | Field-goal percentage (0-1). |
| `fg3m` | `number \| bigint` | Three-point field goals made. |
| `fg3a` | `number \| bigint` | Three-point field goals attempted. |
| `fg3_pct` | `number` | Three-point percentage (0-1). |
| `ftm` | `number \| bigint` | Free throws made. |
| `fta` | `number \| bigint` | Free throws attempted. |
| `ft_pct` | `number` | Free-throw percentage (0-1). |
| `oreb` | `number \| bigint` | Offensive rebounds collected. |
| `dreb` | `number \| bigint` | Defensive rebounds collected. |
| `reb` | `number \| bigint` | Total rebounds collected. |
| `ast` | `number \| bigint` | Assists credited. |
| `stl` | `number \| bigint` | Steals recorded. |
| `blk` | `number \| bigint` | Total shots blocked. |
| `tov` | `number \| bigint` | Turnovers committed. |
| `pf` | `number \| bigint` | Personal fouls committed. |
| `pts` | `number \| bigint` | Total points scored. |
| `plus_minus` | `number \| bigint` | Plus-minus point differential. |
| `video_available` | `number \| bigint` | 1 when stats.nba.com has video for the game, else 0. |
| `season` | `number` | Season as its 4-digit END year (2025 = 2024-25), the published asset's stamp. |
| `season_type` | `string` | Portion of the season: 'regular-season' or 'playoffs'. |

## `loadNbaStatsPlayerSeasonStats`

Release: [nba_stats_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_player_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_player_season_stats/player_season_stats_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsPlayerSeasonStats({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_player_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsPlayerSeasonStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Unique player identifier. |
| `player_name` | `string` | Player name. |
| `nickname` | `string` | Team or athlete nickname. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `age` | `number` | Player age (in years). |
| `gp` | `number \| bigint` | Games played. |
| `w` | `number \| bigint` | Wins. |
| `l` | `number \| bigint` | Losses. |
| `w_pct` | `number` | Wins percentage (0-1 decimal). |
| `min` | `number` | Minutes played. |
| `e_off_rating` | `number` | Estimated offensive rating (NBA Stats estimated-metrics family) over the split. |
| `off_rating` | `number` | Offensive rating (points scored per 100 possessions) over the split. |
| `sp_work_off_rating` | `number` | Offensive rating carried in the stats API's SP_WORK column set (mirrors off_rating) over the split. |
| `e_def_rating` | `number` | Estimated defensive rating (NBA Stats estimated-metrics family) over the split. |
| `def_rating` | `number` | Defensive rating (points allowed per 100 possessions) over the split. |
| `sp_work_def_rating` | `number` | Defensive rating carried in the stats API's SP_WORK column set (mirrors def_rating) over the split. |
| `e_net_rating` | `number` | Estimated net rating (NBA Stats estimated-metrics family) over the split. |
| `net_rating` | `number` | Net rating (off rating - def rating). |
| `sp_work_net_rating` | `number` | Net rating carried in the stats API's SP_WORK column set (mirrors net_rating) over the split. |
| `ast_pct` | `number` | Assist percentage. |
| `ast_to` | `number` | Assist-to-turnover ratio over the split. |
| `ast_ratio` | `number` | Assist ratio (assists per 100 possessions used) over the split. |
| `oreb_pct` | `number` | Offensive rebound percentage over the split, as a decimal. |
| `dreb_pct` | `number` | Defensive rebound percentage over the split, as a decimal. |
| `reb_pct` | `number` | Total rebound percentage over the split, as a decimal. |
| `tm_tov_pct` | `number` | Team turnover percentage (turnovers per 100 possessions) over the split, as a decimal. |
| `e_tov_pct` | `number` | Estimated turnover percentage (NBA Stats estimated-metrics family) over the split, as a decimal. |
| `efg_pct` | `number` | Effective field goal percentage over the split, as a decimal. |
| `ts_pct` | `number` | True shooting percentage (0-1). |
| `usg_pct` | `number` | Usage percentage (share of team plays used while on the floor) over the split, as a decimal. |
| `e_usg_pct` | `number` | Estimated usage percentage (NBA Stats estimated-metrics family) over the split, as a decimal. |
| `e_pace` | `number` | Estimated pace (NBA Stats estimated-metrics family) over the split. |
| `pace` | `number` | Possessions per 48 minutes. |
| `pace_per40` | `number` | Pace per40. |
| `sp_work_pace` | `number` | Pace carried in the stats API's SP_WORK column set (mirrors pace) over the split. |
| `pie` | `number` | Player Impact Estimate (0-1). |
| `poss` | `number \| bigint` | Poss. |
| `fgm` | `number` | Field goals made. |
| `fga` | `number` | Field goal attempts. |
| `fgm_pg` | `number` | Field goals made per game over the split. |
| `fga_pg` | `number` | Field goals attempted per game over the split. |
| `fg_pct` | `number` | Field goal percentage (0-1). |
| `gp_rank` | `number \| bigint` | League rank of the row's games played for the season and split. |
| `w_rank` | `number \| bigint` | League rank of the row's wins for the season and split. |
| `l_rank` | `number \| bigint` | League rank of the row's losses for the season and split. |
| `w_pct_rank` | `number \| bigint` | League rank of the row's win percentage for the season and split. |
| `min_rank` | `number \| bigint` | League rank of the row's minutes played for the season and split. |
| `e_off_rating_rank` | `number \| bigint` | League rank of the row's estimated offensive rating (NBA Stats estimated-metrics family) for the season and split. |
| `off_rating_rank` | `number \| bigint` | League rank of the row's offensive rating (points scored per 100 possessions) for the season and split. |
| `sp_work_off_rating_rank` | `number \| bigint` | League rank of the row's offensive rating carried in the stats API's SP_WORK column set (mirrors off_rating) for the season and split. |
| `e_def_rating_rank` | `number \| bigint` | League rank of the row's estimated defensive rating (NBA Stats estimated-metrics family) for the season and split. |
| `def_rating_rank` | `number \| bigint` | League rank of the row's defensive rating (points allowed per 100 possessions) for the season and split. |
| `sp_work_def_rating_rank` | `number \| bigint` | League rank of the row's defensive rating carried in the stats API's SP_WORK column set (mirrors def_rating) for the season and split. |
| `e_net_rating_rank` | `number \| bigint` | League rank of the row's estimated net rating (NBA Stats estimated-metrics family) for the season and split. |
| `net_rating_rank` | `number \| bigint` | League rank of the row's net rating (offensive minus defensive rating) for the season and split. |
| `sp_work_net_rating_rank` | `number \| bigint` | League rank of the row's net rating carried in the stats API's SP_WORK column set (mirrors net_rating) for the season and split. |
| `ast_pct_rank` | `number \| bigint` | League rank of the row's assist percentage (share of teammate field goals assisted while on the floor) for the season and split. |
| `ast_to_rank` | `number \| bigint` | League rank of the row's assist-to-turnover ratio for the season and split. |
| `ast_ratio_rank` | `number \| bigint` | League rank of the row's assist ratio (assists per 100 possessions used) for the season and split. |
| `oreb_pct_rank` | `number \| bigint` | League rank of the row's offensive rebound percentage for the season and split. |
| `dreb_pct_rank` | `number \| bigint` | League rank of the row's defensive rebound percentage for the season and split. |
| `reb_pct_rank` | `number \| bigint` | League rank of the row's total rebound percentage for the season and split. |
| `tm_tov_pct_rank` | `number \| bigint` | League rank of the row's team turnover percentage (turnovers per 100 possessions) for the season and split. |
| `e_tov_pct_rank` | `number \| bigint` | League rank of the row's estimated turnover percentage (NBA Stats estimated-metrics family) for the season and split. |
| `efg_pct_rank` | `number \| bigint` | League rank of the row's effective field goal percentage for the season and split. |
| `ts_pct_rank` | `number \| bigint` | League rank of the row's true shooting percentage for the season and split. |
| `usg_pct_rank` | `number \| bigint` | League rank of the row's usage percentage (share of team plays used while on the floor) for the season and split. |
| `e_usg_pct_rank` | `number \| bigint` | League rank of the row's estimated usage percentage (NBA Stats estimated-metrics family) for the season and split. |
| `e_pace_rank` | `number \| bigint` | League rank of the row's estimated pace (NBA Stats estimated-metrics family) for the season and split. |
| `pace_rank` | `number \| bigint` | League rank of the row's pace (possessions per 48 minutes) for the season and split. |
| `sp_work_pace_rank` | `number \| bigint` | League rank of the row's pace carried in the stats API's SP_WORK column set (mirrors pace) for the season and split. |
| `pie_rank` | `number \| bigint` | League rank of the row's Player Impact Estimate (PIE, the NBA Stats catch-all impact metric) for the season and split. |
| `fgm_rank` | `number \| bigint` | League rank of the row's field goals made for the season and split. |
| `fga_rank` | `number \| bigint` | League rank of the row's field goals attempted for the season and split. |
| `fgm_pg_rank` | `number \| bigint` | League rank of the row's field goals made per game for the season and split. |
| `fga_pg_rank` | `number \| bigint` | League rank of the row's field goals attempted per game for the season and split. |
| `fg_pct_rank` | `number \| bigint` | League rank of the row's field goal percentage for the season and split. |
| `team_count` | `number \| bigint` | Number of distinct teams aggregated into the split row. |
| `season` | `number` | Season year. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `measure_type` | `string` | NBA Stats measure type the row was pulled from (e.g. Base, Advanced, Misc, Scoring, Opponent, Usage, Defense). |
| `per_mode` | `string` | NBA Stats per-mode of the row values (e.g. Totals, PerGame, Per100Possessions). |
| `fg3m` | `number` | Three-point field goals made. |
| `fg3a` | `number` | Three-point field goal attempts. |
| `fg3_pct` | `number` | Three-point field goal percentage (0-1). |
| `ftm` | `number` | Free throws made. |
| `fta` | `number` | Free throw attempts. |
| `ft_pct` | `number` | Free throw percentage (0-1). |
| `oreb` | `number` | Offensive rebounds. |
| `dreb` | `number` | Defensive rebounds. |
| `reb` | `number` | Rebounds per game. |
| `ast` | `number` | Assists. |
| `tov` | `number` | Turnovers. |
| `stl` | `number` | Steals. |
| `blk` | `number` | Blocks. |
| `blka` | `number` | Shot attempts blocked by opponents (blocks against). |
| `pf` | `number` | Personal fouls. |
| `pfd` | `number` | Personal fouls drawn. |
| `pts` | `number` | Points scored. |
| `plus_minus` | `number` | Plus/minus point differential while on court. |
| `nba_fantasy_pts` | `number` | Fantasy points under the NBA's fantasy scoring formula. |
| `dd2` | `number \| bigint` | Double-doubles recorded over the split. |
| `td3` | `number \| bigint` | Triple-doubles recorded over the split. |
| `wnba_fantasy_pts` | `number` | Fantasy points under the WNBA's fantasy scoring formula. |
| `fp_high_score` | `number` | A second fantasy point total for the row, not a single-game high. On the totals rows it equals points + rebounds + 2 * assists + 3 * steals + 3 * blocks, with no charge for turnovers; nba_fantasy_pts weighs rebounds at 1.2, assists at 1.5 and turnovers at -1. Filled on measure_type "base" rows only, from the 2026-27 file on. |
| `fg3m_rank` | `number \| bigint` | League rank of the row's three-point field goals made for the season and split. |
| `fg3a_rank` | `number \| bigint` | League rank of the row's three-point field goals attempted for the season and split. |
| `fg3_pct_rank` | `number \| bigint` | League rank of the row's three-point field goal percentage for the season and split. |
| `ftm_rank` | `number \| bigint` | League rank of the row's free throws made for the season and split. |
| `fta_rank` | `number \| bigint` | League rank of the row's free throws attempted for the season and split. |
| `ft_pct_rank` | `number \| bigint` | League rank of the row's free throw percentage for the season and split. |
| `oreb_rank` | `number \| bigint` | League rank of the row's offensive rebounds for the season and split. |
| `dreb_rank` | `number \| bigint` | League rank of the row's defensive rebounds for the season and split. |
| `reb_rank` | `number \| bigint` | League rank of the row's total rebounds for the season and split. |
| `ast_rank` | `number \| bigint` | League rank of the row's assists for the season and split. |
| `tov_rank` | `number \| bigint` | League rank of the row's turnovers for the season and split. |
| `stl_rank` | `number \| bigint` | League rank of the row's steals for the season and split. |
| `blk_rank` | `number \| bigint` | League rank of the row's blocked shots for the season and split. |
| `blka_rank` | `number \| bigint` | League rank of the row's shot attempts blocked by opponents (blocks against) for the season and split. |
| `pf_rank` | `number \| bigint` | League rank of the row's personal fouls committed for the season and split. |
| `pfd_rank` | `number \| bigint` | League rank of the row's personal fouls drawn for the season and split. |
| `pts_rank` | `number \| bigint` | League rank of the row's points scored for the season and split. |
| `plus_minus_rank` | `number \| bigint` | League rank of the row's plus-minus point differential while on the floor for the season and split. |
| `nba_fantasy_pts_rank` | `number \| bigint` | League rank of the row's NBA fantasy points (league scoring formula) for the season and split. |
| `dd2_rank` | `number \| bigint` | League rank of the row's double-doubles for the season and split. |
| `td3_rank` | `number \| bigint` | League rank of the row's triple-doubles for the season and split. |
| `wnba_fantasy_pts_rank` | `number \| bigint` | League rank of the row's WNBA fantasy points (league scoring formula) for the season and split. |
| `fp_high_score_rank` | `number \| bigint` | League rank of the row's fp_high_score; 1 is the highest. Filled on measure_type "base" rows only, from the 2026-27 file on. |
| `pct_dreb` | `number` | Share of the team's defensive rebounds accounted for by the player while on the floor, as a decimal. |
| `pct_stl` | `number` | Share of the team's steals accounted for by the player while on the floor, as a decimal. |
| `pct_blk` | `number` | Share of the team's blocked shots accounted for by the player while on the floor, as a decimal. |
| `opp_pts_off_tov` | `number` | Opponent points scored off opponent turnovers allowed over the split. |
| `opp_pts_2nd_chance` | `number` | Opponent second-chance points allowed over the split. |
| `opp_pts_fb` | `number` | Opponent fast-break points allowed over the split. |
| `opp_pts_paint` | `number` | Opponent points in the paint allowed over the split. |
| `def_ws` | `number` | Defensive win shares credited to the player (NBA Stats defense dashboard metric). |
| `def_ws_raw` | `number` | Unscaled (raw) defensive win shares value carried alongside def_ws by the NBA Stats API. |
| `pct_dreb_rank` | `number \| bigint` | League rank of the row's share of the team's defensive rebounds accounted for by the player while on the floor for the season and split. |
| `pct_stl_rank` | `number \| bigint` | League rank of the row's share of the team's steals accounted for by the player while on the floor for the season and split. |
| `pct_blk_rank` | `number \| bigint` | League rank of the row's share of the team's blocked shots accounted for by the player while on the floor for the season and split. |
| `opp_pts_off_tov_rank` | `number \| bigint` | League rank of the row's opponent points scored off opponent turnovers for the season and split. |
| `opp_pts_2nd_chance_rank` | `number \| bigint` | League rank of the row's opponent second-chance points for the season and split. |
| `opp_pts_fb_rank` | `number \| bigint` | League rank of the row's opponent fast-break points for the season and split. |
| `opp_pts_paint_rank` | `number \| bigint` | League rank of the row's opponent points in the paint for the season and split. |
| `def_ws_rank` | `number \| bigint` | League rank of the row's defensive win shares (NBA Stats defense dashboard metric) for the season and split. |
| `pts_off_tov` | `number` | Points scored off opponent turnovers over the split. |
| `pts_2nd_chance` | `number` | Second-chance points over the split. |
| `pts_fb` | `number` | Fast-break points over the split. |
| `pts_paint` | `number` | Points in the paint over the split. |
| `pts_off_tov_rank` | `number \| bigint` | League rank of the row's points scored off opponent turnovers for the season and split. |
| `pts_2nd_chance_rank` | `number \| bigint` | League rank of the row's second-chance points for the season and split. |
| `pts_fb_rank` | `number \| bigint` | League rank of the row's fast-break points for the season and split. |
| `pts_paint_rank` | `number \| bigint` | League rank of the row's points in the paint for the season and split. |
| `pct_fga_2pt` | `number` | Share of field goal attempts taken as two-pointers, as a decimal. |
| `pct_fga_3pt` | `number` | Share of field goal attempts taken as three-pointers, as a decimal. |
| `pct_pts_2pt` | `number` | Share of points scored on two-point field goals, as a decimal. |
| `pct_pts_2pt_mr` | `number` | Share of points scored on mid-range two-pointers, as a decimal. |
| `pct_pts_3pt` | `number` | Share of points scored on three-pointers, as a decimal. |
| `pct_pts_fb` | `number` | Share of points scored on fast breaks, as a decimal. |
| `pct_pts_ft` | `number` | Share of points scored at the free throw line, as a decimal. |
| `pct_pts_off_tov` | `number` | Share of points scored off opponent turnovers, as a decimal. |
| `pct_pts_paint` | `number` | Share of points scored in the paint, as a decimal. |
| `pct_ast_2pm` | `number` | Percentage of made two-pointers that were assisted, as a decimal. |
| `pct_uast_2pm` | `number` | Percentage of made two-pointers that were unassisted, as a decimal. |
| `pct_ast_3pm` | `number` | Percentage of made three-pointers that were assisted, as a decimal. |
| `pct_uast_3pm` | `number` | Percentage of made three-pointers that were unassisted, as a decimal. |
| `pct_ast_fgm` | `number` | Percentage of made field goals that were assisted, as a decimal. |
| `pct_uast_fgm` | `number` | Percentage of made field goals that were unassisted, as a decimal. |
| `pct_fga_2pt_rank` | `number \| bigint` | League rank of the row's share of field goal attempts taken as two-pointers for the season and split. |
| `pct_fga_3pt_rank` | `number \| bigint` | League rank of the row's share of field goal attempts taken as three-pointers for the season and split. |
| `pct_pts_2pt_rank` | `number \| bigint` | League rank of the row's share of points scored on two-point field goals for the season and split. |
| `pct_pts_2pt_mr_rank` | `number \| bigint` | League rank of the row's share of points scored on mid-range two-pointers for the season and split. |
| `pct_pts_3pt_rank` | `number \| bigint` | League rank of the row's share of points scored on three-pointers for the season and split. |
| `pct_pts_fb_rank` | `number \| bigint` | League rank of the row's share of points scored on fast breaks for the season and split. |
| `pct_pts_ft_rank` | `number \| bigint` | League rank of the row's share of points scored at the free throw line for the season and split. |
| `pct_pts_off_tov_rank` | `number \| bigint` | League rank of the row's share of points scored off opponent turnovers for the season and split. |
| `pct_pts_paint_rank` | `number \| bigint` | League rank of the row's share of points scored in the paint for the season and split. |
| `pct_ast_2pm_rank` | `number \| bigint` | League rank of the row's percentage of made two-pointers that were assisted for the season and split. |
| `pct_uast_2pm_rank` | `number \| bigint` | League rank of the row's percentage of made two-pointers that were unassisted for the season and split. |
| `pct_ast_3pm_rank` | `number \| bigint` | League rank of the row's percentage of made three-pointers that were assisted for the season and split. |
| `pct_uast_3pm_rank` | `number \| bigint` | League rank of the row's percentage of made three-pointers that were unassisted for the season and split. |
| `pct_ast_fgm_rank` | `number \| bigint` | League rank of the row's percentage of made field goals that were assisted for the season and split. |
| `pct_uast_fgm_rank` | `number \| bigint` | League rank of the row's percentage of made field goals that were unassisted for the season and split. |
| `pct_fgm` | `number` | Share of the team's field goals made accounted for by the player while on the floor, as a decimal. |
| `pct_fga` | `number` | Share of the team's field goals attempted accounted for by the player while on the floor, as a decimal. |
| `pct_fg3m` | `number` | Share of the team's three-point field goals made accounted for by the player while on the floor, as a decimal. |
| `pct_fg3a` | `number` | Share of the team's three-point field goals attempted accounted for by the player while on the floor, as a decimal. |
| `pct_ftm` | `number` | Share of the team's free throws made accounted for by the player while on the floor, as a decimal. |
| `pct_fta` | `number` | Share of the team's free throws attempted accounted for by the player while on the floor, as a decimal. |
| `pct_oreb` | `number` | Share of the team's offensive rebounds accounted for by the player while on the floor, as a decimal. |
| `pct_reb` | `number` | Share of the team's total rebounds accounted for by the player while on the floor, as a decimal. |
| `pct_ast` | `number` | Share of the team's assists accounted for by the player while on the floor, as a decimal. |
| `pct_tov` | `number` | Share of the team's turnovers accounted for by the player while on the floor, as a decimal. |
| `pct_blka` | `number` | Share of the team's shot attempts blocked by opponents (blocks against) accounted for by the player while on the floor, as a decimal. |
| `pct_pf` | `number` | Share of the team's personal fouls committed accounted for by the player while on the floor, as a decimal. |
| `pct_pfd` | `number` | Share of the team's personal fouls drawn accounted for by the player while on the floor, as a decimal. |
| `pct_pts` | `number` | Share of the team's points scored accounted for by the player while on the floor, as a decimal. |
| `pct_fgm_rank` | `number \| bigint` | League rank of the row's share of the team's field goals made accounted for by the player while on the floor for the season and split. |
| `pct_fga_rank` | `number \| bigint` | League rank of the row's share of the team's field goals attempted accounted for by the player while on the floor for the season and split. |
| `pct_fg3m_rank` | `number \| bigint` | League rank of the row's share of the team's three-point field goals made accounted for by the player while on the floor for the season and split. |
| `pct_fg3a_rank` | `number \| bigint` | League rank of the row's share of the team's three-point field goals attempted accounted for by the player while on the floor for the season and split. |
| `pct_ftm_rank` | `number \| bigint` | League rank of the row's share of the team's free throws made accounted for by the player while on the floor for the season and split. |
| `pct_fta_rank` | `number \| bigint` | League rank of the row's share of the team's free throws attempted accounted for by the player while on the floor for the season and split. |
| `pct_oreb_rank` | `number \| bigint` | League rank of the row's share of the team's offensive rebounds accounted for by the player while on the floor for the season and split. |
| `pct_reb_rank` | `number \| bigint` | League rank of the row's share of the team's total rebounds accounted for by the player while on the floor for the season and split. |
| `pct_ast_rank` | `number \| bigint` | League rank of the row's share of the team's assists accounted for by the player while on the floor for the season and split. |
| `pct_tov_rank` | `number \| bigint` | League rank of the row's share of the team's turnovers accounted for by the player while on the floor for the season and split. |
| `pct_blka_rank` | `number \| bigint` | League rank of the row's share of the team's shot attempts blocked by opponents (blocks against) accounted for by the player while on the floor for the season and split. |
| `pct_pf_rank` | `number \| bigint` | League rank of the row's share of the team's personal fouls committed accounted for by the player while on the floor for the season and split. |
| `pct_pfd_rank` | `number \| bigint` | League rank of the row's share of the team's personal fouls drawn accounted for by the player while on the floor for the season and split. |
| `pct_pts_rank` | `number \| bigint` | League rank of the row's share of the team's points scored accounted for by the player while on the floor for the season and split. |

## `loadNbaStatsPossessionsV3`

:::warning[Deprecated]
Use [`loadNbaStatsPossessions`](#loadnbastatspossessions) — same `seasons` convention. Emits a one-time `DeprecationWarning`.
:::

Release: [nba_stats_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_possessions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_possessions/nba_possessions_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsPossessionsV3({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_possessions_v3(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsPossessionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `possession_number` | `number \| bigint` | Possession number. |
| `offense_team_id` | `string` | Unique identifier for offense team. |
| `defense_team_id` | `string` | NBA Stats team id of the defending team for the possession. |
| `start_order_index` | `number \| bigint` | order_index of the play-by-play event that starts the possession. |
| `end_order_index` | `number \| bigint` | order_index of the play-by-play event that ends the possession. |
| `start_seconds_remaining` | `number` | Seconds remaining in the period when the possession started. |
| `end_seconds_remaining` | `number` | Seconds remaining in the period when the possession ended. |
| `points` | `number \| bigint` | Points the offense scored in the possession (its score step), plus any score it made while on defense since its previous possession (a technical free throw, say), credited here with its shots. |
| `is_second_chance` | `boolean` | Whether the row is a second-chance continuation following an offensive rebound. |
| `number_in_period` | `number \| bigint` | Sequential possession number for the offense within the period. |
| `possession_start_type` | `string` | How the possession began (e.g. off a made shot, defensive rebound, turnover, or period start). |
| `count_as_possession` | `boolean` | Whether the row counts as a true possession for per-possession rate stats. |
| `fg2a` | `number \| bigint` | Two-point field goal attempts during the possession. |
| `fg2m` | `number \| bigint` | Two-point field goals made during the possession. |
| `fg3a` | `number \| bigint` | Three-point field goal attempts. |
| `fg3m` | `number \| bigint` | Three-point field goals made. |
| `fta` | `number \| bigint` | Free throw attempts. |
| `ftm` | `number \| bigint` | Free throws made. |
| `oreb` | `number \| bigint` | Offensive rebounds. |
| `dreb` | `number \| bigint` | Defensive rebounds. |
| `tov` | `number \| bigint` | Turnovers. |
| `off_player_1` | `number \| bigint` | NBA Stats player id of offensive on-court player 1 of 5 for the possession. |
| `off_player_2` | `number \| bigint` | NBA Stats player id of offensive on-court player 2 of 5 for the possession. |
| `off_player_3` | `number \| bigint` | NBA Stats player id of offensive on-court player 3 of 5 for the possession. |
| `off_player_4` | `number \| bigint` | NBA Stats player id of offensive on-court player 4 of 5 for the possession. |
| `off_player_5` | `number \| bigint` | NBA Stats player id of offensive on-court player 5 of 5 for the possession. |
| `def_player_1` | `number \| bigint` | NBA Stats player id of defensive on-court player 1 of 5 for the possession. |
| `def_player_2` | `number \| bigint` | NBA Stats player id of defensive on-court player 2 of 5 for the possession. |
| `def_player_3` | `number \| bigint` | NBA Stats player id of defensive on-court player 3 of 5 for the possession. |
| `def_player_4` | `number \| bigint` | NBA Stats player id of defensive on-court player 4 of 5 for the possession. |
| `def_player_5` | `number \| bigint` | NBA Stats player id of defensive on-court player 5 of 5 for the possession. |
| `lineup_source` | `string` | Provenance of the on-court lineup identification for the row (how the five-man units were resolved). |
| `season` | `number \| bigint` | Season year. |
| `seconds_to_first_shot` | `number` | Seconds from the change of possession (change_clock) to the possession's first field-goal attempt; null when it has none. |
| `is_transition` | `boolean` | True when the possession starts off a made shot, a missed shot or a live-ball turnover, is not its period's first, and gets its first field-goal attempt within 8 seconds. |
| `is_garbage_time` | `boolean` | True from the possession where the game goes out of reach to its end: a lead of 25 or more with 10:00 or less left in regulation, 20 with 5:00, or 15 with 2:00 or in overtime, and at most 3 of the 10 starters on the floor. |
| `change_clock` | `number` | Seconds left in the period at the change of possession (the previous possession's last event; a period's first possession uses its own first event), the moment seconds_to_first_shot counts from. Set on every possession. |
| `first_shot_clock` | `number` | Seconds left in the period at the possession's first field-goal attempt (change_clock minus seconds_to_first_shot); null when it has no field-goal attempt. |
| `two_for_one` | `string` | The 2-for-1 choice, null outside the window, a change_clock above 33 and up to 46 seconds. went when the first shot leaves at least 27 seconds, held when not and the possession ends with 24 or fewer left (the opponent can hold for the last shot), other otherwise (an early turnover or foul trip, or an end between 24 and 27). |
| `extra_possession` | `boolean` | In the two_for_one window, whether the offense has the ball again after the defense has had it, in the same period, on a possession whose change clock is above 0 (a last-second heave counts; keeping the ball does not); null outside it. |
| `sequence_points` | `number \| bigint` | In the two_for_one window, the offense's points on this possession and its later ones in the period; null outside it. |
| `sequence_points_allowed` | `number \| bigint` | In the two_for_one window, the defense's points on its possessions after this one in the period; null outside it. |
| `sequence_net` | `number \| bigint` | sequence_points minus sequence_points_allowed; null outside the window. |
| `margin_at_change` | `number \| bigint` | The offense's score minus the defense's at the change of possession, from the play-by-play running score. Set on every possession, except null for a game whose home side the score cannot tell. |

## `loadNbaStatsRollingWindows`

Release: [nba_stats_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_rolling_windows) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_rolling_windows/rolling_windows_{season + 1}.parquet`

:::caution[Coverage]
One row per (player, metric, window unit, window size): the rolling-window shooting form (fg_pct over field-goal attempts, fg3_pct over three-point attempts) that sportsdataverse.analytics.rolling_windows.rolling_windows builds from the NBA Stats shots through the season's last game (as_of_date). entity_id and team_id are cast to Int64, the NBA Stats person / team id dtype: entity_id joins person_id in load_nba_stats_shots and player_id in load_nba_stats_rosters.
:::

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsRollingWindows({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_rolling_windows(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsRollingWindowsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows describe, the ENDING year as the nba_stats assets key it (2026 = 2025-26); WNBA rows carry the calendar year. |
| `entity_type` | `string` | Aggregation level of the row; every published row is 'player'. |
| `entity_id` | `string` | The player's stats person_id (Int64). |
| `entity_name` | `string` | The player's name on their latest shot through the season. |
| `team_id` | `string` | Stats team_id (Int64) of the player's latest shot through the season, so a player traded mid-season carries the new team. |
| `metric` | `string` | Rate the window averages, 'fg_pct' (field-goal attempts) or 'fg3_pct' (three-point attempts). |
| `window_unit` | `string` | Event the window counts, 'fga' or 'fg3a'. |
| `window_n` | `number \| bigint` | Window size, in window_unit events. |
| `cur` | `number` | Mean of the player's last window_n events through the season. |
| `prev` | `number` | Mean of the window_n events immediately before cur's window; null unless a full window of earlier history exists. |
| `season_start` | `number` | Mean of the window_n events immediately before the season started (form entering the season). |
| `career_baseline` | `number` | Mean of every event before cur's window, earlier events in the same season included; null unless a full window of history precedes it. |
| `delta_prev` | `number` | cur minus prev. |
| `delta_season` | `number` | cur minus season_start. |
| `delta_career` | `number` | cur minus career_baseline. |
| `delta_prev_rank` | `number \| bigint` | Rank of delta_prev among qualified rows of the same metric and window (1 = biggest riser, ties share the lowest rank); null unless qualified and prev exists. |
| `n` | `number \| bigint` | Events in cur's window; below window_n for a short career. |
| `qualified` | `boolean` | True when n equals window_n (the window is full); filter on it before building a hottest-players list. |
| `last_event_date` | `Date` | Date of the player's latest event in the window. |
| `as_of_date` | `Date` | Date of the latest event in the season's shots, the cutoff every row is computed through. |
| `id_source` | `string` | Id system of entity_id / team_id, 'nba_stats' (NBA) or 'wnba_stats' (WNBA). |

## `loadNbaStatsRosters`

Release: [nba_stats_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_rosters/rosters_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsRosters({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `season` | `number` | Season year. |
| `league_id` | `string` | League identifier ('10' = WNBA). |
| `player` | `string` | Player name. |
| `nickname` | `string` | Team or athlete nickname. |
| `player_slug` | `string` | URL-safe player identifier. |
| `num` | `string` | Jersey number worn by the player. |
| `position` | `string` | Listed roster position (G, F, C, etc.). |
| `height` | `string` | Player height (string e.g. '6-2' or inches). |
| `weight` | `string` | Player weight in pounds. |
| `birth_date` | `string` | Date of birth (YYYY-MM-DD). |
| `age` | `number` | Player age (in years). |
| `exp` | `string` | Years of NBA playing experience entering the season ('R' = rookie). |
| `school` | `string` | Player school / pre-draft team. |
| `player_id` | `string` | Unique player identifier. |
| `how_acquired` | `string` | How the team acquired the player (e.g. draft, trade, free agency). |
| `supplemental_status` | `number \| bigint` | Numeric supplemental roster-status code from the stats.nba.com roster feed. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |

## `loadNbaStatsShots`

Release: [nba_stats_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_shots/shots_{season + 1}.parquet`

:::caution[Coverage]
Through 2009-10 the feed files a shot whose location was not recorded at x_legacy = y_legacy = 0 with shot_distance 0 (22 to 36% of a season's shots; none in the seasons just after). By sub_type 97 to 99.8% of a season's were at the rim; the others are jumpers, hooks, threes and a few untyped shots with no known spot. add_shot_zones and the shot-zone profiles handle both; a model on distance should drop them.
:::

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsShots({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type_id` | `string` | Season-type digit: the 3rd character of game_id (and the leading digit of season_id). 1 = preseason, 2 = regular season, 3 = All-Star, 4 = playoffs, 5 = play-in, 6 = NBA Cup final, 9 = international. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `clock` | `string` | Game clock value. |
| `team_id` | `string` | Unique team identifier. |
| `team_tricode` | `string` | Three-letter team code (e.g. 'LAS' / 'NYL'). |
| `person_id` | `string` | Unique player identifier (V3 endpoints). |
| `player_name` | `string` | Player name. |
| `action_type` | `string` | Action type label (e.g. 'Made Shot', 'Substitution'). |
| `sub_type` | `string` | Action sub-type label. |
| `shot_result` | `string` | Shot result ('Made' / 'Missed'). |
| `shot_value` | `number \| bigint` | Point value of the shot (2 or 3). |
| `shot_distance` | `number \| bigint` | Shot distance from the basket, in feet. |
| `x_legacy` | `number \| bigint` | V2-format X coordinate (preserved for V3-to-V2 compatibility). |
| `y_legacy` | `number \| bigint` | V2-format Y coordinate (preserved for V3-to-V2 compatibility). |
| `description` | `string` | Long-form description text. |
| `score_home` | `string` | Score home. |
| `score_away` | `string` | Score away. |

## `loadNbaStatsStandings`

Release: [nba_stats_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_standings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_standings/standings_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsStandings({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_standings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsStandingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league_id` | `string` | League identifier ('10' = WNBA). |
| `season_id` | `string` | Unique season identifier. |
| `team_id` | `string` | Unique team identifier. |
| `team_city` | `string` | Team city or region (e.g. 'Las Vegas'). |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `conference` | `string` | Conference name. |
| `conference_record` | `string` | Conference win-loss record. |
| `playoff_rank` | `number \| bigint` | League/season rank for playoff. |
| `clinch_indicator` | `string` | Playoff clinch indicator (e.g. 'x' clinched playoff, 'e' eliminated). |
| `division` | `string` | Team division. |
| `division_record` | `string` | Win-loss record against division opponents. |
| `division_rank` | `number \| bigint` | Team's rank within its division. |
| `wins` | `number \| bigint` | Total wins. |
| `losses` | `number \| bigint` | Total losses. |
| `win_pct` | `number` | Win percentage (0-1 decimal). |
| `league_rank` | `number \| bigint` | Team's rank in the overall league standings. |
| `record` | `string` | Overall win-loss record. |
| `home` | `string` | Home. |
| `road` | `string` | Road. |
| `l10` | `string` | Last-ten record. |
| `last10_home` | `string` | Win-loss record over the team's last 10 home games. |
| `last10_road` | `string` | Win-loss record over the team's last 10 road games. |
| `ot` | `string` | Ot. |
| `three_pts_or_less` | `string` | Win-loss record in games decided by three points or fewer. |
| `ten_pts_or_more` | `string` | Win-loss record in games decided by ten points or more. |
| `long_home_streak` | `number \| bigint` | Longest home streak of the season (positive counts wins, negative losses). |
| `str_long_home_streak` | `string` | Longest home streak of the season as display text (e.g. "W 5"). |
| `long_road_streak` | `number \| bigint` | Longest road streak of the season (positive counts wins, negative losses). |
| `str_long_road_streak` | `string` | Longest road streak of the season as display text (e.g. "W 5"). |
| `long_win_streak` | `number \| bigint` | Longest winning streak of the season, in games. |
| `long_loss_streak` | `number \| bigint` | Longest losing streak of the season, in games. |
| `current_home_streak` | `number \| bigint` | Current home streak (positive counts wins, negative losses). |
| `str_current_home_streak` | `string` | Current home streak as display text (e.g. "L 2"). |
| `current_road_streak` | `number \| bigint` | Current road streak (positive counts wins, negative losses). |
| `str_current_road_streak` | `string` | Current road streak as display text (e.g. "W 3"). |
| `current_streak` | `number \| bigint` | Current overall streak (positive counts wins, negative losses). |
| `str_current_streak` | `string` | Current overall streak as display text (e.g. "W 4"). |
| `conference_games_back` | `number` | Games behind the conference leader. |
| `division_games_back` | `number` | Games behind the division leader. |
| `clinched_conference_title` | `number \| bigint` | Flag (1/0) for whether the team has clinched the conference title. |
| `clinched_division_title` | `number \| bigint` | Flag (1/0) for whether the team has clinched its division. |
| `clinched_playoff_birth` | `number \| bigint` | Flag (1/0) for whether the team has clinched a playoff berth. |
| `clinched_play_in` | `number \| bigint` | Flag (1/0) for whether the team has clinched a play-in tournament spot. |
| `eliminated_conference` | `number \| bigint` | Flag (1/0) for whether the team is eliminated from conference contention. |
| `eliminated_division` | `number \| bigint` | Flag (1/0) for whether the team is eliminated from division contention. |
| `ahead_at_half` | `string` | Win-loss record when leading at halftime. |
| `behind_at_half` | `string` | Win-loss record when trailing at halftime. |
| `tied_at_half` | `string` | Win-loss record when tied at halftime. |
| `ahead_at_third` | `string` | Win-loss record when leading after three quarters. |
| `behind_at_third` | `string` | Win-loss record when trailing after three quarters. |
| `tied_at_third` | `string` | Win-loss record when tied after three quarters. |
| `score100_pts` | `string` | Win-loss record when scoring 100 or more points. |
| `opp_score100_pts` | `string` | Win-loss record when the opponent scores 100 or more points. |
| `opp_over500` | `string` | Win-loss record against teams with winning (over .500) records. |
| `lead_in_fgpct` | `string` | Win-loss record when posting the higher field goal percentage. |
| `lead_in_reb` | `string` | Win-loss record when out-rebounding the opponent. |
| `fewer_turnovers` | `string` | Win-loss record when committing fewer turnovers than the opponent. |
| `points_pg` | `number` | Points pg. |
| `opp_points_pg` | `number` | Opponent points pg. |
| `diff_points_pg` | `number` | Diff points pg. |
| `vs_east` | `string` | Win-loss record against Eastern Conference opponents. |
| `vs_atlantic` | `string` | Win-loss record against Atlantic Division opponents. |
| `vs_central` | `string` | Win-loss record against Central Division opponents. |
| `vs_southeast` | `string` | Win-loss record against Southeast Division opponents. |
| `vs_west` | `string` | Win-loss record against Western Conference opponents. |
| `vs_northwest` | `string` | Win-loss record against Northwest Division opponents. |
| `vs_pacific` | `string` | Win-loss record against Pacific Division opponents. |
| `vs_southwest` | `string` | Win-loss record against Southwest Division opponents. |
| `jan` | `string` | Win-loss record in games played in January. |
| `feb` | `string` | Win-loss record in games played in February. |
| `mar` | `string` | Win-loss record in games played in March. |
| `apr` | `string` | Win-loss record in games played in April. |
| `may` | `unknown` | Win-loss record in games played in May. |
| `jun` | `unknown` | Win-loss record in games played in June. |
| `jul` | `unknown` | Win-loss record in games played in July. |
| `aug` | `unknown` | Win-loss record in games played in August. |
| `sep` | `unknown` | Win-loss record in games played in September. |
| `oct` | `string` | Win-loss record in games played in October. |
| `nov` | `string` | Win-loss record in games played in November. |
| `dec` | `string` | Win-loss record in games played in December. |
| `score_80_plus` | `string` | Win-loss record when scoring 80 or more points. |
| `opp_score_80_plus` | `string` | Win-loss record when the opponent scores 80 or more points. |
| `score_below_80` | `string` | Win-loss record when scoring fewer than 80 points. |
| `opp_score_below_80` | `string` | Win-loss record when holding the opponent below 80 points. |
| `total_points` | `number \| bigint` | Total points scored by the team over the season to date. |
| `opp_total_points` | `number \| bigint` | Total points allowed by the team over the season to date. |
| `diff_total_points` | `number \| bigint` | Season point differential (points scored minus points allowed). |
| `league_games_back` | `number` | Games behind the overall league leader. |
| `playoff_seeding` | `number \| bigint` | Team's current playoff seed. |
| `clinched_post_season` | `number \| bigint` | Flag (1/0) for whether the team has clinched any postseason berth. |
| `neutral` | `string` | Neutral. |
| `season` | `number` | Season year. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |

## `loadNbaStatsTeamBoxscores`

Release: [nba_stats_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_team_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_team_boxscores/team_boxscores_{season + 1}.parquet`

:::caution[Coverage]
Regular season, playoffs, play-in and NBA Cup final only: no preseason or All-Star games. The 2012-13 file has two blank rows with team_id 0 for game 0021201214, which was canceled and never played.
:::

Pass the season's START year (e.g. `1993` for the 1993-94 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1993) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsTeamBoxscores({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_team_boxscores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsTeamBoxscoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `team_city` | `string` | City/market of the team ("Indiana"); pair with `team_name` for the full club name. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_tricode` | `string` | Three-letter team code (e.g. 'LAS' / 'NYL'). |
| `team_slug` | `string` | URL slug of the team ("pacers"). |
| `side` | `string` | Side label (e.g. 'home', 'away', or 'overUnder'). |
| `minutes` | `string` | Minutes played, formatted MM:SS (V3 PT-duration parsed) or decimal minutes (V2). |
| `field_goals_made` | `number \| bigint` | Field goals made (2-pt + 3-pt). |
| `field_goals_attempted` | `number \| bigint` | Field goal attempts (2-pt + 3-pt). |
| `field_goals_percentage` | `number` | Field goal percentage (0-1 decimal). |
| `three_pointers_made` | `number \| bigint` | Three-point field goals made. |
| `three_pointers_attempted` | `number \| bigint` | Three-point field goal attempts. |
| `three_pointers_percentage` | `number` | Three-point field goal percentage (0-1 decimal). |
| `free_throws_made` | `number \| bigint` | Free throws made. |
| `free_throws_attempted` | `number \| bigint` | Free throw attempts. |
| `free_throws_percentage` | `number` | Free throw percentage (0-1 decimal). |
| `rebounds_offensive` | `number \| bigint` | Offensive rebounds. |
| `rebounds_defensive` | `number \| bigint` | Defensive rebounds. |
| `rebounds_total` | `number \| bigint` | Total rebounds. |
| `assists` | `number \| bigint` | Total assists. |
| `steals` | `number \| bigint` | Total steals. |
| `blocks` | `number \| bigint` | Total blocks. |
| `turnovers` | `number \| bigint` | Total turnovers. |
| `fouls_personal` | `number \| bigint` | Personal fouls. |
| `points` | `number \| bigint` | Points scored. |
| `plus_minus_points` | `number` | Plus/minus point differential while on court. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type_id` | `string` | Season-type digit: the 3rd character of game_id (and the leading digit of season_id). 1 = preseason, 2 = regular season, 3 = All-Star, 4 = playoffs, 5 = play-in, 6 = NBA Cup final, 9 = international. |

## `loadNbaStatsTeamSeasonStats`

Release: [nba_stats_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_team_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_team_season_stats/team_season_stats_{season + 1}.parquet`

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsTeamSeasonStats({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_team_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsTeamSeasonStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `gp` | `number \| bigint` | Games played. |
| `w` | `number \| bigint` | Wins. |
| `l` | `number \| bigint` | Losses. |
| `w_pct` | `number` | Wins percentage (0-1 decimal). |
| `min` | `number` | Minutes played. |
| `e_off_rating` | `number` | Estimated offensive rating (NBA Stats estimated-metrics family) over the split. |
| `off_rating` | `number` | Offensive rating (points scored per 100 possessions) over the split. |
| `e_def_rating` | `number` | Estimated defensive rating (NBA Stats estimated-metrics family) over the split. |
| `def_rating` | `number` | Defensive rating (points allowed per 100 possessions) over the split. |
| `e_net_rating` | `number` | Estimated net rating (NBA Stats estimated-metrics family) over the split. |
| `net_rating` | `number` | Net rating (off rating - def rating). |
| `ast_pct` | `number` | Assist percentage. |
| `ast_to` | `number` | Assist-to-turnover ratio over the split. |
| `ast_ratio` | `number` | Assist ratio (assists per 100 possessions used) over the split. |
| `oreb_pct` | `number` | Offensive rebound percentage over the split, as a decimal. |
| `dreb_pct` | `number` | Defensive rebound percentage over the split, as a decimal. |
| `reb_pct` | `number` | Total rebound percentage over the split, as a decimal. |
| `tm_tov_pct` | `number` | Team turnover percentage (turnovers per 100 possessions) over the split, as a decimal. |
| `efg_pct` | `number` | Effective field goal percentage over the split, as a decimal. |
| `ts_pct` | `number` | True shooting percentage (0-1). |
| `e_pace` | `number` | Estimated pace (NBA Stats estimated-metrics family) over the split. |
| `pace` | `number` | Possessions per 48 minutes. |
| `pace_per40` | `number` | Pace per40. |
| `poss` | `number \| bigint` | Poss. |
| `pie` | `number` | Player Impact Estimate (0-1). |
| `gp_rank` | `number \| bigint` | League rank of the row's games played for the season and split. |
| `w_rank` | `number \| bigint` | League rank of the row's wins for the season and split. |
| `l_rank` | `number \| bigint` | League rank of the row's losses for the season and split. |
| `w_pct_rank` | `number \| bigint` | League rank of the row's win percentage for the season and split. |
| `min_rank` | `number \| bigint` | League rank of the row's minutes played for the season and split. |
| `off_rating_rank` | `number \| bigint` | League rank of the row's offensive rating (points scored per 100 possessions) for the season and split. |
| `def_rating_rank` | `number \| bigint` | League rank of the row's defensive rating (points allowed per 100 possessions) for the season and split. |
| `net_rating_rank` | `number \| bigint` | League rank of the row's net rating (offensive minus defensive rating) for the season and split. |
| `ast_pct_rank` | `number \| bigint` | League rank of the row's assist percentage (share of teammate field goals assisted while on the floor) for the season and split. |
| `ast_to_rank` | `number \| bigint` | League rank of the row's assist-to-turnover ratio for the season and split. |
| `ast_ratio_rank` | `number \| bigint` | League rank of the row's assist ratio (assists per 100 possessions used) for the season and split. |
| `oreb_pct_rank` | `number \| bigint` | League rank of the row's offensive rebound percentage for the season and split. |
| `dreb_pct_rank` | `number \| bigint` | League rank of the row's defensive rebound percentage for the season and split. |
| `reb_pct_rank` | `number \| bigint` | League rank of the row's total rebound percentage for the season and split. |
| `tm_tov_pct_rank` | `number \| bigint` | League rank of the row's team turnover percentage (turnovers per 100 possessions) for the season and split. |
| `efg_pct_rank` | `number \| bigint` | League rank of the row's effective field goal percentage for the season and split. |
| `ts_pct_rank` | `number \| bigint` | League rank of the row's true shooting percentage for the season and split. |
| `pace_rank` | `number \| bigint` | League rank of the row's pace (possessions per 48 minutes) for the season and split. |
| `pie_rank` | `number \| bigint` | League rank of the row's Player Impact Estimate (PIE, the NBA Stats catch-all impact metric) for the season and split. |
| `season` | `number` | Season year. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `measure_type` | `string` | NBA Stats measure type the row was pulled from (e.g. Base, Advanced, Misc, Scoring, Opponent, Usage, Defense). |
| `per_mode` | `string` | NBA Stats per-mode of the row values (e.g. Totals, PerGame, Per100Possessions). |
| `fgm` | `number` | Field goals made. |
| `fga` | `number` | Field goal attempts. |
| `fg_pct` | `number` | Field goal percentage (0-1). |
| `fg3m` | `number` | Three-point field goals made. |
| `fg3a` | `number` | Three-point field goal attempts. |
| `fg3_pct` | `number` | Three-point field goal percentage (0-1). |
| `ftm` | `number` | Free throws made. |
| `fta` | `number` | Free throw attempts. |
| `ft_pct` | `number` | Free throw percentage (0-1). |
| `oreb` | `number` | Offensive rebounds. |
| `dreb` | `number` | Defensive rebounds. |
| `reb` | `number` | Rebounds per game. |
| `ast` | `number` | Assists. |
| `tov` | `number` | Turnovers. |
| `stl` | `number` | Steals. |
| `blk` | `number` | Blocks. |
| `blka` | `number` | Shot attempts blocked by opponents (blocks against). |
| `pf` | `number` | Personal fouls. |
| `pfd` | `number` | Personal fouls drawn. |
| `pts` | `number` | Points scored. |
| `plus_minus` | `number` | Plus/minus point differential while on court. |
| `fgm_rank` | `number \| bigint` | League rank of the row's field goals made for the season and split. |
| `fga_rank` | `number \| bigint` | League rank of the row's field goals attempted for the season and split. |
| `fg_pct_rank` | `number \| bigint` | League rank of the row's field goal percentage for the season and split. |
| `fg3m_rank` | `number \| bigint` | League rank of the row's three-point field goals made for the season and split. |
| `fg3a_rank` | `number \| bigint` | League rank of the row's three-point field goals attempted for the season and split. |
| `fg3_pct_rank` | `number \| bigint` | League rank of the row's three-point field goal percentage for the season and split. |
| `ftm_rank` | `number \| bigint` | League rank of the row's free throws made for the season and split. |
| `fta_rank` | `number \| bigint` | League rank of the row's free throws attempted for the season and split. |
| `ft_pct_rank` | `number \| bigint` | League rank of the row's free throw percentage for the season and split. |
| `oreb_rank` | `number \| bigint` | League rank of the row's offensive rebounds for the season and split. |
| `dreb_rank` | `number \| bigint` | League rank of the row's defensive rebounds for the season and split. |
| `reb_rank` | `number \| bigint` | League rank of the row's total rebounds for the season and split. |
| `ast_rank` | `number \| bigint` | League rank of the row's assists for the season and split. |
| `tov_rank` | `number \| bigint` | League rank of the row's turnovers for the season and split. |
| `stl_rank` | `number \| bigint` | League rank of the row's steals for the season and split. |
| `blk_rank` | `number \| bigint` | League rank of the row's blocked shots for the season and split. |
| `blka_rank` | `number \| bigint` | League rank of the row's shot attempts blocked by opponents (blocks against) for the season and split. |
| `pf_rank` | `number \| bigint` | League rank of the row's personal fouls committed for the season and split. |
| `pfd_rank` | `number \| bigint` | League rank of the row's personal fouls drawn for the season and split. |
| `pts_rank` | `number \| bigint` | League rank of the row's points scored for the season and split. |
| `plus_minus_rank` | `number \| bigint` | League rank of the row's plus-minus point differential while on the floor for the season and split. |
| `opp_pts_off_tov` | `number` | Opponent points scored off opponent turnovers allowed over the split. |
| `opp_pts_2nd_chance` | `number` | Opponent second-chance points allowed over the split. |
| `opp_pts_fb` | `number` | Opponent fast-break points allowed over the split. |
| `opp_pts_paint` | `number` | Opponent points in the paint allowed over the split. |
| `opp_pts_off_tov_rank` | `number \| bigint` | League rank of the row's opponent points scored off opponent turnovers for the season and split. |
| `opp_pts_2nd_chance_rank` | `number \| bigint` | League rank of the row's opponent second-chance points for the season and split. |
| `opp_pts_fb_rank` | `number \| bigint` | League rank of the row's opponent fast-break points for the season and split. |
| `opp_pts_paint_rank` | `number \| bigint` | League rank of the row's opponent points in the paint for the season and split. |
| `fta_rate` | `number` | The team's free-throw attempts per field-goal attempt, as a decimal. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_efg_pct` | `number` | Opponents' effective field-goal percentage, as a decimal (made threes count one and a half times). Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_fta_rate` | `number` | Opponents' free-throw attempts per field-goal attempt, as a decimal. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_tov_pct` | `number` | Opponents' turnovers per possession, as a decimal. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_oreb_pct` | `number` | Share of available offensive rebounds the opponents get, as a decimal. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `fta_rate_rank` | `number \| bigint` | League rank of the row's fta_rate; 1 is the highest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_efg_pct_rank` | `number \| bigint` | League rank of the row's opp_efg_pct; 1 is the lowest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_fta_rate_rank` | `number \| bigint` | League rank of the row's opp_fta_rate; 1 is the lowest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_tov_pct_rank` | `number \| bigint` | League rank of the row's opp_tov_pct; 1 is the highest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `opp_oreb_pct_rank` | `number \| bigint` | League rank of the row's opp_oreb_pct; 1 is the lowest. Filled on measure_type "four-factors" rows only, from the 2026-27 file on. |
| `pts_off_tov` | `number` | Points scored off opponent turnovers over the split. |
| `pts_2nd_chance` | `number` | Second-chance points over the split. |
| `pts_fb` | `number` | Fast-break points over the split. |
| `pts_paint` | `number` | Points in the paint over the split. |
| `pts_off_tov_rank` | `number \| bigint` | League rank of the row's points scored off opponent turnovers for the season and split. |
| `pts_2nd_chance_rank` | `number \| bigint` | League rank of the row's second-chance points for the season and split. |
| `pts_fb_rank` | `number \| bigint` | League rank of the row's fast-break points for the season and split. |
| `pts_paint_rank` | `number \| bigint` | League rank of the row's points in the paint for the season and split. |
| `opp_fgm` | `number` | Opponent field goals made allowed over the split. |
| `opp_fga` | `number` | Opponent field goals attempted allowed over the split. |
| `opp_fg_pct` | `number` | Opponent field goal percentage allowed over the split. |
| `opp_fg3m` | `number` | Opponent three-point field goals made allowed over the split. |
| `opp_fg3a` | `number` | Opponent three-point field goals attempted allowed over the split. |
| `opp_fg3_pct` | `number` | Opponent three-point field goal percentage allowed over the split. |
| `opp_ftm` | `number` | Opponent free throws made allowed over the split. |
| `opp_fta` | `number` | Opponent free throws attempted allowed over the split. |
| `opp_ft_pct` | `number` | Opponent free throw percentage allowed over the split. |
| `opp_oreb` | `number` | Opponent offensive rebounds allowed over the split. |
| `opp_dreb` | `number` | Opponent defensive rebounds allowed over the split. |
| `opp_reb` | `number` | Opponent total rebounds allowed over the split. |
| `opp_ast` | `number` | Opponent assists allowed over the split. |
| `opp_tov` | `number` | Opponent turnovers allowed over the split. |
| `opp_stl` | `number` | Opponent steals allowed over the split. |
| `opp_blk` | `number` | Opponent blocked shots allowed over the split. |
| `opp_blka` | `number` | Opponent shot attempts blocked by opponents (blocks against) allowed over the split. |
| `opp_pf` | `number` | Opponent personal fouls committed allowed over the split. |
| `opp_pfd` | `number` | Opponent personal fouls drawn allowed over the split. |
| `opp_pts` | `number` | Opponent points. |
| `opp_fgm_rank` | `number \| bigint` | League rank of the row's opponent field goals made for the season and split. |
| `opp_fga_rank` | `number \| bigint` | League rank of the row's opponent field goals attempted for the season and split. |
| `opp_fg_pct_rank` | `number \| bigint` | League rank of the row's opponent field goal percentage for the season and split. |
| `opp_fg3m_rank` | `number \| bigint` | League rank of the row's opponent three-point field goals made for the season and split. |
| `opp_fg3a_rank` | `number \| bigint` | League rank of the row's opponent three-point field goals attempted for the season and split. |
| `opp_fg3_pct_rank` | `number \| bigint` | League rank of the row's opponent three-point field goal percentage for the season and split. |
| `opp_ftm_rank` | `number \| bigint` | League rank of the row's opponent free throws made for the season and split. |
| `opp_fta_rank` | `number \| bigint` | League rank of the row's opponent free throws attempted for the season and split. |
| `opp_ft_pct_rank` | `number \| bigint` | League rank of the row's opponent free throw percentage for the season and split. |
| `opp_oreb_rank` | `number \| bigint` | League rank of the row's opponent offensive rebounds for the season and split. |
| `opp_dreb_rank` | `number \| bigint` | League rank of the row's opponent defensive rebounds for the season and split. |
| `opp_reb_rank` | `number \| bigint` | League rank of the row's opponent total rebounds for the season and split. |
| `opp_ast_rank` | `number \| bigint` | League rank of the row's opponent assists for the season and split. |
| `opp_tov_rank` | `number \| bigint` | League rank of the row's opponent turnovers for the season and split. |
| `opp_stl_rank` | `number \| bigint` | League rank of the row's opponent steals for the season and split. |
| `opp_blk_rank` | `number \| bigint` | League rank of the row's opponent blocked shots for the season and split. |
| `opp_blka_rank` | `number \| bigint` | League rank of the row's opponent shot attempts blocked by opponents (blocks against) for the season and split. |
| `opp_pf_rank` | `number \| bigint` | League rank of the row's opponent personal fouls committed for the season and split. |
| `opp_pfd_rank` | `number \| bigint` | League rank of the row's opponent personal fouls drawn for the season and split. |
| `opp_pts_rank` | `number \| bigint` | League rank of the row's opponent points scored for the season and split. |
| `pct_fga_2pt` | `number` | Share of field goal attempts taken as two-pointers, as a decimal. |
| `pct_fga_3pt` | `number` | Share of field goal attempts taken as three-pointers, as a decimal. |
| `pct_pts_2pt` | `number` | Share of points scored on two-point field goals, as a decimal. |
| `pct_pts_2pt_mr` | `number` | Share of points scored on mid-range two-pointers, as a decimal. |
| `pct_pts_3pt` | `number` | Share of points scored on three-pointers, as a decimal. |
| `pct_pts_fb` | `number` | Share of points scored on fast breaks, as a decimal. |
| `pct_pts_ft` | `number` | Share of points scored at the free throw line, as a decimal. |
| `pct_pts_off_tov` | `number` | Share of points scored off opponent turnovers, as a decimal. |
| `pct_pts_paint` | `number` | Share of points scored in the paint, as a decimal. |
| `pct_ast_2pm` | `number` | Percentage of made two-pointers that were assisted, as a decimal. |
| `pct_uast_2pm` | `number` | Percentage of made two-pointers that were unassisted, as a decimal. |
| `pct_ast_3pm` | `number` | Percentage of made three-pointers that were assisted, as a decimal. |
| `pct_uast_3pm` | `number` | Percentage of made three-pointers that were unassisted, as a decimal. |
| `pct_ast_fgm` | `number` | Percentage of made field goals that were assisted, as a decimal. |
| `pct_uast_fgm` | `number` | Percentage of made field goals that were unassisted, as a decimal. |
| `pct_fga_2pt_rank` | `number \| bigint` | League rank of the row's share of field goal attempts taken as two-pointers for the season and split. |
| `pct_fga_3pt_rank` | `number \| bigint` | League rank of the row's share of field goal attempts taken as three-pointers for the season and split. |
| `pct_pts_2pt_rank` | `number \| bigint` | League rank of the row's share of points scored on two-point field goals for the season and split. |
| `pct_pts_2pt_mr_rank` | `number \| bigint` | League rank of the row's share of points scored on mid-range two-pointers for the season and split. |
| `pct_pts_3pt_rank` | `number \| bigint` | League rank of the row's share of points scored on three-pointers for the season and split. |
| `pct_pts_fb_rank` | `number \| bigint` | League rank of the row's share of points scored on fast breaks for the season and split. |
| `pct_pts_ft_rank` | `number \| bigint` | League rank of the row's share of points scored at the free throw line for the season and split. |
| `pct_pts_off_tov_rank` | `number \| bigint` | League rank of the row's share of points scored off opponent turnovers for the season and split. |
| `pct_pts_paint_rank` | `number \| bigint` | League rank of the row's share of points scored in the paint for the season and split. |
| `pct_ast_2pm_rank` | `number \| bigint` | League rank of the row's percentage of made two-pointers that were assisted for the season and split. |
| `pct_uast_2pm_rank` | `number \| bigint` | League rank of the row's percentage of made two-pointers that were unassisted for the season and split. |
| `pct_ast_3pm_rank` | `number \| bigint` | League rank of the row's percentage of made three-pointers that were assisted for the season and split. |
| `pct_uast_3pm_rank` | `number \| bigint` | League rank of the row's percentage of made three-pointers that were unassisted for the season and split. |
| `pct_ast_fgm_rank` | `number \| bigint` | League rank of the row's percentage of made field goals that were assisted for the season and split. |
| `pct_uast_fgm_rank` | `number \| bigint` | League rank of the row's percentage of made field goals that were unassisted for the season and split. |

## `loadNbaPlayerCrosswalk`

Release: [nba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_crosswalk/nba_player_crosswalk_{season}.parquet`

:::caution[Coverage]
nba_player_id is Int64, as NBA Stats ships player_id / person_id, so the bridge joins without a cast.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayerCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_player_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayerCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `espn_team_id` | `string` | ESPN team id (canonical key). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `player_name` | `string` | Player name. |
| `espn_athlete_id` | `string` | ESPN athlete id. |
| `espn_full_name` | `string` | ESPN full name. |
| `espn_jersey` | `string` | ESPN jersey number. |
| `espn_position` | `string` | ESPN position abbreviation. |
| `nba_player_id` | `string` | NBA Stats player id side of the ESPN-to-NBA player crosswalk. |
| `nba_player_name` | `string` | Player name as listed by the NBA Stats API. |
| `nba_jersey_num` | `string` | Player's jersey number as listed by the NBA Stats API. |
| `nba_position` | `string` | Player's position as listed by the NBA Stats API. |
| `fox_athlete_id` | `string` | Fox athlete id (NA if unmatched). |
| `fox_player` | `string` | Fox player name (NA if unmatched). |
| `fox_jersey` | `string` | Fox jersey number (NA if unmatched). |
| `fox_position_group` | `string` | Fox position group label (NA if unmatched). |
| `yahoo_player_id` | `string` | Yahoo player id (NA placeholder). |
| `yahoo_player_name` | `string` | Yahoo player name (NA placeholder). |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |
| `match_keys` | `string` | NA (reserved for future use). |

## `loadNbaScheduleCrosswalk`

Release: [nba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_crosswalk/nba_schedule_crosswalk_{season}.parquet`

:::caution[Coverage]
nba_game_id stays String, the zero-padded NBA Stats game id (0022300001); the nba_*_team_id bridge ids are Int64, as NBA Stats ships team_id.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaScheduleCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_schedule_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaScheduleCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `nba_game_id` | `string` | NBA Stats 10-character game id matched to the ESPN game in the crosswalk. |
| `nba_game_code` | `string` | NBA game code (date and matchup string) from the NBA Stats API. |
| `nba_home_team_id` | `string` | NBA Stats team id of the home team. |
| `nba_away_team_id` | `string` | NBA Stats team id of the away team. |
| `fox_game_id` | `string` | Fox Sports game id (string), filled when the crosswalk is built with fox=True from Fox's per-date scoreboard, matched on the US-Eastern date and the two teams in either home/away order; null otherwise and where Fox lists no matching game. |
| `fox_home_team_id` | `string` | Fox Sports team id of the side Fox calls home in fox_game_id, filled with fox=True; at a neutral site it can be the reverse of home_espn_team_id. Null when fox_game_id is. |
| `fox_away_team_id` | `string` | Fox Sports team id of the side Fox calls away in fox_game_id, filled with fox=True; at a neutral site it can be the reverse of away_espn_team_id. Null when fox_game_id is. |
| `yahoo_game_id` | `string` | Yahoo Sports game id, nba.g.\<YYYYMMDD US-Eastern date\>\<home ESPN team id, 2 digits\> (Yahoo's NBA team ids equal ESPN's), from the 2014 season on; null for earlier seasons. |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |

## `loadNbaTeamCrosswalk`

Release: [nba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_crosswalk/nba_team_crosswalk_{season}.parquet`

:::caution[Coverage]
nba_team_id is Int64, as NBA Stats ships team_id, so the bridge joins without a cast.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTeamCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_team_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTeamCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `espn_team_id` | `string` | ESPN team id (canonical key). |
| `espn_abbreviation` | `string` | ESPN abbreviation. |
| `espn_display_name` | `string` | ESPN display name (school + mascot). |
| `espn_short_name` | `string` | ESPN short name. |
| `espn_location` | `string` | ESPN school/location only. |
| `espn_mascot` | `string` | ESPN mascot/nickname. |
| `nba_team_id` | `string` | NBA Stats team id side of the ESPN-to-NBA team crosswalk. |
| `nba_team_abbreviation` | `string` | Team abbreviation as listed by the NBA Stats API. |
| `nba_team_name` | `string` | Full NBA team name from the NBA Stats API, city followed by nickname (e.g. 'Boston Celtics'). |
| `nba_team_city` | `string` | Team city as listed by the NBA Stats API. |
| `nba_team_slug` | `string` | URL-friendly slug for the team's name on NBA Stats. |
| `nba_conference` | `string` | Team's conference as listed by the NBA Stats API. |
| `nba_division` | `string` | Team's division as listed by the NBA Stats API. |
| `fox_team_id` | `string` | Fox Bifrost team id (NA if unmatched). |
| `fox_team_name` | `string` | Fox team name (NA if unmatched). |
| `yahoo_team_id` | `string` | Yahoo Sports team id, nba.t.\<espn_team_id\> (Yahoo's NBA ids equal ESPN's), from the 2014 season on; null for earlier seasons. |
| `yahoo_team_abbreviation` | `string` | Yahoo abbreviation (NA placeholder). |
| `yahoo_team_name` | `string` | Yahoo team name (NA placeholder). |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |

## `loadNbaPlayerCore`

Release: [espn_nba_player_core](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_player_core) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_player_core/player_core_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1994) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayerCore({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_player_core(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayerCoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `guid` | `string` | Stable cross-league team GUID. |
| `uid` | `string` | ESPN UID string. |
| `slug` | `string` | URL-safe identifier. |
| `type` | `string` | Record type / category. |
| `first_name` | `string` | Player's first name. |
| `last_name` | `string` | Player's last name. |
| `full_name` | `string` | Player's full name. |
| `display_name` | `string` | Display name. |
| `short_name` | `string` | Short display name. |
| `height` | `number` | Player height (string e.g. '6-2' or inches). |
| `display_height` | `string` | Player height in display format (e.g. '6-2'). |
| `weight` | `number` | Player weight in pounds. |
| `display_weight` | `string` | Player weight in display format (e.g. '180 lbs'). |
| `age` | `number` | Player age (in years). |
| `date_of_birth` | `string` | Date of birth (YYYY-MM-DD). |
| `birth_city` | `string` | Birth city. |
| `birth_state` | `string` | Birth state / region. |
| `birth_country` | `string` | Country where the player was born, as listed on the ESPN athlete profile (e.g., "USA", "France"); null when not reported. |
| `jersey` | `string` | Jersey number worn by the player. |
| `position_id` | `string` | Unique position identifier. |
| `position_name` | `string` | Listed roster position ('Guard', 'Forward', 'Center'). |
| `position_abbreviation` | `string` | Position abbreviation ('G' / 'F' / 'C'). |
| `position_display_name` | `string` | Position display name. |
| `college_id` | `string` | Unique identifier for college. |
| `current_team_id` | `string` | ESPN numeric team id of the player's current team on the athlete profile (e.g., 13). |
| `headshot_href` | `string` | Headshot image URL. |
| `experience_years` | `number` | Experience years. |
| `status_id` | `string` | Status identifier. |
| `status_name` | `string` | Status label. |
| `status_type` | `string` | Status type. |
| `draft_year` | `number` | Draft year (4-digit). |
| `draft_round` | `number` | Round of the draft selection. |
| `draft_selection` | `number` | Draft selection. |
| `active` | `boolean` | TRUE if the row represents an active record (player / team / season). |

## `loadNbaPlayerImpact`

Release: [nba_player_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_player_impact) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_player_impact/nba_player_impact_{season}.parquet`

:::caution[Coverage]
The BOBAN (Bayesian Online Box-Augmented Net) columns boban_filtered_skill, boban_projected_rating and boban_projected_sd were renamed from darko_*; the loader returns both names for one release, so move to boban_* now (darko_* is deprecated and will be removed).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayerImpact({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nba.load_nba_player_impact(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayerImpactRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Unique player identifier. |
| `player_name` | `string` | Player name. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `teams` | `string` | Nested list of member-team membership spans. |
| `season` | `number \| bigint` | Season year. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `o_rapm` | `number` | Offensive regularized adjusted plus-minus per 100 possessions from the single-season ridge fit over possession-level lineup indicators, at the fixed NBA penalty described under rapm; positive means the player raised their team's scoring rate while on offense. |
| `d_rapm` | `number` | Defensive regularized adjusted plus-minus per 100 possessions, negated from the raw points-allowed coefficient so a positive value marks a defender who suppresses opponent scoring; fit at the fixed NBA penalty described under rapm. |
| `rapm` | `number` | Total regularized adjusted plus-minus per 100 possessions, exactly the sum of o_rapm and d_rapm. The ridge penalty is one fixed NBA value (2,683, sportsdataverse.nba.nba_rapm.RAPM_PENALTY) in every season and season type, so the scale compares across seasons (regular-season sd 1.53 to 1.99 per 100 over players with 400 possessions, 1997-2026; a shorter season, such as the 1999 lockout (1.53), shrinks harder, so part of a spread difference is sample size). Seasons published before November 2026 were fit at a per-season RidgeCV pick (1,931 or 5,179 in the regular season, up to 37,276 in the playoffs), and their spread jumps with it (sd 1.15 to 2.34): do not compare those values across seasons or with values fit at the fixed penalty. |
| `off_poss` | `number \| bigint` | Number of possessions the player was on the floor on offense, the count of design-matrix rows carrying their offensive indicator and therefore the offensive-side sample size behind o_rapm. |
| `def_poss` | `number \| bigint` | Number of possessions the player was on the floor on defense, the sample size behind d_rapm; it tracks off_poss almost exactly because substitutions rarely split an offense-defense pair. |
| `o_adj_rapm` | `number` | Offensive prior-informed RAPM per 100 possessions: the ridge fit shrunk toward the player's box-score (SPM) prior. In releases fit with sportsdataverse-py #1137 or later it is relative to an average player, up to any offset the SPM prior carries (possession-weighted league mean near 0: 2025-26 +0.32). A player with no prior (a rookie, or no previous-season SPM) is shrunk toward 0 instead. Releases fit before #1137, whatever their build date, fit no intercept, so the league's points per possession leaked into every coefficient: o_adj_rapm averaged about +12.03 and d_adj_rapm -10.84 (2025-26), a thinly-used player kept less of that offset, and only their sum, adj_rapm, read on a common scale. |
| `d_adj_rapm` | `number` | Defensive prior-informed RAPM per 100 possessions, positive for a defender who lowers opponent scoring. In releases fit with sportsdataverse-py #1137 or later it is relative to an average player, up to any offset the SPM prior carries (possession-weighted league mean near 0: 2025-26 +0.06). Releases fit before #1137, whatever their build date, averaged about -10.84 here (see o_adj_rapm). |
| `adj_rapm` | `number` | Total prior-informed RAPM per 100 possessions, exactly the sum of o_adj_rapm and d_adj_rapm. Releases fit with sportsdataverse-py #1137 or later fit the ridge with an unpenalized intercept; releases fit before it (whatever their build date) fit none, which leaned this total toward heavy-minute players. Releases fit with #1150 or later also use one ridge penalty per league (NBA 3,728, WNBA 2,683) and the SPM prior doubled (nba_adj_rapm.ADJ_RAPM_PENALTY / ADJ_RAPM_PRIOR_SCALE); earlier ones took a per-season RidgeCV pick, whose spread collapsed in some seasons (WNBA 2004 sd 0.64 against plain RAPM's 1.47). |
| `ospm` | `number` | Offensive statistical plus-minus per 100 possessions: the player's per-100 box-score feature vector scored through ridge coefficients trained on that season's o_rapm target. |
| `dspm` | `number` | Defensive statistical plus-minus per 100 possessions from the same box-score feature vector scored through coefficients trained on the d_rapm target. |
| `spm` | `number` | Total statistical plus-minus per 100 possessions, exactly the sum of ospm and dspm. |
| `min` | `number` | Minutes played. |
| `gp` | `number \| bigint` | Games played. |
| `obpm` | `number` | Offensive box plus-minus per 100 possessions for this season and season type only, team-adjusted on its own so a team's minute-weighted obpm is its offensive rating minus the league's, divided by 5 (a traded player counted with their first team; league minute-weighted mean near 0). Releases fit before sportsdataverse-py #1148 put the whole team adjustment here (regular-season league minute-weighted mean about -2.9). |
| `dbpm` | `number` | Defensive box plus-minus per 100 possessions for this season and season type only: bpm minus obpm, so a team's minute-weighted dbpm is (the league's offensive rating minus its defensive rating) / 5, positive for a good defense (league minute-weighted mean near 0). Releases fit before sportsdataverse-py #1148 left it unadjusted (regular-season league minute-weighted mean about +2.9, mostly positive). |
| `bpm` | `number` | Box plus-minus (BPM 2.0) per 100 possessions for this season and season type only, not a career value: the box-score estimate of total impact. The team adjustment makes a team's minute-weighted bpm its net rating per 100 divided by 5 (the five %Min slots sum to the net rating; a traded player's minutes count with the first team they appear for in the logs). Releases fit before sportsdataverse-py #1148 targeted the full net rating, five times BPM 2.0's team mean. |
| `war` | `number` | Wins above replacement, computed as (rapm minus a replacement level of -2.0 per 100) times total possessions divided by 100, divided by a points-per-win constant calibrated each season by regressing team wins on full-season point margin. |
| `boban_filtered_skill` | `number` | BOBAN Kalman-filtered skill estimate at the end of the player's observed multi-season RAPM panel, i.e. their current-form rating after aging drift and possession-weighted observation noise. |
| `boban_projected_rating` | `number` | One-season-ahead BOBAN forecast, the filtered skill plus the empirical aging-curve drift at the player's last observed age; both season_type rows of a player-season carry the same value because the projection is not playoff-specific. |
| `boban_projected_sd` | `number` | Standard deviation of the one-season-ahead BOBAN forecast, the square root of the filtered state variance plus the Kalman process variance; it sits at roughly 10.19 for a player with only one season in the panel, whose diffuse prior variance was never updated. |
| `darko_filtered_skill` | `number` | Deprecated alias of boban_filtered_skill, kept for one release; use that column. |
| `darko_projected_rating` | `number` | Deprecated alias of boban_projected_rating, kept for one release; use that column. |
| `darko_projected_sd` | `number` | Deprecated alias of boban_projected_sd, kept for one release; use that column. |
| `o_rapm_n` | `number \| bigint` | Possessions o_rapm is measured over: off_poss, their offensive possessions. o_rapm_rank and o_rapm_pct are set only when it reaches 1,700, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `d_rapm_n` | `number \| bigint` | Possessions d_rapm is measured over: def_poss, their defensive possessions. d_rapm_rank and d_rapm_pct are set only when it reaches 1,600, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `rapm_n` | `number \| bigint` | Possessions rapm is measured over: off_poss + def_poss, their possessions at both ends. rapm_rank and rapm_pct are set only when it reaches 3,100, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `o_adj_rapm_n` | `number \| bigint` | Possessions o_adj_rapm is measured over: off_poss, their offensive possessions. o_adj_rapm_rank and o_adj_rapm_pct are set only when it reaches 1,700, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `d_adj_rapm_n` | `number \| bigint` | Possessions d_adj_rapm is measured over: def_poss, their defensive possessions. d_adj_rapm_rank and d_adj_rapm_pct are set only when it reaches 1,600, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `adj_rapm_n` | `number \| bigint` | Possessions adj_rapm is measured over: off_poss + def_poss, their possessions at both ends. adj_rapm_rank and adj_rapm_pct are set only when it reaches 3,100, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `ospm_n` | `number \| bigint` | Possessions ospm is measured over: off_poss, their offensive possessions. ospm_rank and ospm_pct are set only when it reaches 1,700, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `dspm_n` | `number \| bigint` | Possessions dspm is measured over: def_poss, their defensive possessions. dspm_rank and dspm_pct are set only when it reaches 1,600, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `spm_n` | `number \| bigint` | Possessions spm is measured over: off_poss + def_poss, their possessions at both ends. spm_rank and spm_pct are set only when it reaches 3,100, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `obpm_n` | `number \| bigint` | Possessions obpm is measured over: off_poss, their offensive possessions. obpm_rank and obpm_pct are set only when it reaches 1,700, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `dbpm_n` | `number \| bigint` | Possessions dbpm is measured over: def_poss, their defensive possessions. dbpm_rank and dbpm_pct are set only when it reaches 1,600, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `bpm_n` | `number \| bigint` | Possessions bpm is measured over: off_poss + def_poss, their possessions at both ends. bpm_rank and bpm_pct are set only when it reaches 3,100, the NBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `war_n` | `number \| bigint` | Possessions behind war: off_poss + def_poss. war is a count, not a rate, so its rank has no sample gate. |
| `boban_filtered_skill_n` | `number \| bigint` | Possessions behind boban_filtered_skill: off_poss + def_poss, this season's possessions at both ends. The boban filtered skill is a multi-season Kalman estimate with no single-side sample, so it takes the net on-court gate, the closest existing one: boban_filtered_skill_rank and boban_filtered_skill_pct are set only when this reaches 3,100. Conservative, since the filter also carries earlier seasons. |
| `boban_projected_rating_n` | `number \| bigint` | Possessions behind boban_projected_rating: off_poss + def_poss, this season's possessions at both ends. The boban next-season projection is a multi-season Kalman estimate with no single-side sample, so it takes the net on-court gate, the closest existing one: boban_projected_rating_rank and boban_projected_rating_pct are set only when this reaches 3,100. Conservative, since the filter also carries earlier seasons. |
| `boban_projected_sd_n` | `number \| bigint` | Possessions behind boban_projected_sd: off_poss + def_poss, this season's possessions at both ends. The boban projection's standard deviation is a multi-season Kalman estimate with no single-side sample, so it takes the net on-court gate, the closest existing one: boban_projected_sd_rank and boban_projected_sd_pct are set only when this reaches 3,100. Conservative, since the filter also carries earlier seasons. |
| `o_rapm_rank` | `number` | Rank of o_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when o_rapm_n is under 1,700, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `d_rapm_rank` | `number` | Rank of d_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when d_rapm_n is under 1,600, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `rapm_rank` | `number` | Rank of rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when rapm_n is under 3,100, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `o_adj_rapm_rank` | `number` | Rank of o_adj_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when o_adj_rapm_n is under 1,700, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `d_adj_rapm_rank` | `number` | Rank of d_adj_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when d_adj_rapm_n is under 1,600, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `adj_rapm_rank` | `number` | Rank of adj_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when adj_rapm_n is under 3,100, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `ospm_rank` | `number` | Rank of ospm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when ospm_n is under 1,700, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `dspm_rank` | `number` | Rank of dspm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when dspm_n is under 1,600, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `spm_rank` | `number` | Rank of spm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when spm_n is under 3,100, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `obpm_rank` | `number` | Rank of obpm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when obpm_n is under 1,700, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `dbpm_rank` | `number` | Rank of dbpm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when dbpm_n is under 1,600, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `bpm_rank` | `number` | Rank of bpm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when bpm_n is under 3,100, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `war_rank` | `number` | Rank of war among the season and season type's ranked players, 1 = best (higher is better), ties averaged; ungated (every player with a finite war qualifies), null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. |
| `boban_filtered_skill_rank` | `number` | Rank of boban_filtered_skill among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when boban_filtered_skill_n is under 3,100, when season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value is equal. |
| `boban_projected_rating_rank` | `number` | Rank of boban_projected_rating among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when boban_projected_rating_n is under 3,100, when season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value is equal. |
| `boban_projected_sd_rank` | `number` | Rank of boban_projected_sd among the season and season type's ranked players, ASCENDING: 1 = the smallest sd, the most certain projection; ties averaged; null when boban_projected_sd_n is under 3,100, when season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value is equal. |
| `o_rapm_pct` | `number` | Percentile of o_rapm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `d_rapm_pct` | `number` | Percentile of d_rapm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `rapm_pct` | `number` | Percentile of rapm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `o_adj_rapm_pct` | `number` | Percentile of o_adj_rapm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `d_adj_rapm_pct` | `number` | Percentile of d_adj_rapm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `adj_rapm_pct` | `number` | Percentile of adj_rapm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `ospm_pct` | `number` | Percentile of ospm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `dspm_pct` | `number` | Percentile of dspm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `spm_pct` | `number` | Percentile of spm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `obpm_pct` | `number` | Percentile of obpm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `dbpm_pct` | `number` | Percentile of dbpm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `bpm_pct` | `number` | Percentile of bpm_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `war_pct` | `number` | Percentile of war_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `boban_filtered_skill_pct` | `number` | Percentile of boban_filtered_skill_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `boban_projected_rating_pct` | `number` | Percentile of boban_projected_rating_rank, 100 * (n + 1 - rank) / (n + 1) over the n ranked players of the season and season type; null where the rank is. |
| `boban_projected_sd_pct` | `number` | Percentile of boban_projected_sd_rank, 100 * (n + 1 - rank) / (n + 1): high means a more certain projection (a smaller sd), not a larger one; null where the rank is. |
| `o_box_prior` | `number` | Offensive box-score prior, points per 100 possessions: the impact a model trained on other seasons expects from the player's box-score profile. Regular Season rows only; null on Playoffs rows and in a season with no box prior model. |
| `d_box_prior` | `number` | Defensive box-score prior, points per 100 possessions, positive for a better defender: the impact a model trained on other seasons expects from the player's box-score profile. Regular Season rows only; null on Playoffs rows and in a season with no box prior model. |
| `box_prior` | `number` | Box-score prior, points per 100 possessions: o_box_prior + d_box_prior. Regular Season rows only; null on Playoffs rows and in a season with no box prior model. |
| `o_reml_rapm` | `number` | Offensive RAPM shrunk toward o_box_prior instead of toward 0, points per 100 possessions. Regular Season rows only; null on Playoffs rows and in a season with no box prior model. |
| `d_reml_rapm` | `number` | Defensive RAPM shrunk toward d_box_prior instead of toward 0, points per 100 possessions, positive for a better defender. Regular Season rows only; null on Playoffs rows and in a season with no box prior model. |
| `reml_rapm` | `number` | RAPM shrunk toward the box-score prior instead of toward 0, points per 100 possessions: o_reml_rapm + d_reml_rapm. Regular Season rows only; null on Playoffs rows and in a season with no box prior model. |

## `loadNbaBestStretches`

Release: [nba_best_stretches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_best_stretches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_best_stretches/nba_best_stretches.parquet`

:::caution[Coverage]
One season-less file: one row per player and window of one to five straight regular seasons from 1996-97, from one regularized plus-minus fit over all of the window's possessions, in points per 100 possessions. A player needs at least 2,000 offensive possessions a season on average and 1,000 in every season of the window. Compare ratings only within one n_seasons: a longer window is pulled toward zero less. The typical rating_se is about 2.3 for one season and 1.4 for five, so the top places are close to ties.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaBestStretches();
// snake_case alias (py/R parity): sdv.nba.load_nba_best_stretches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaBestStretchesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `n_seasons` | `number \| bigint` | Length of the window in seasons, 1 to 5. Compare ratings only within one length. |
| `first_season` | `number \| bigint` | First season of the window (END year: 2025 for 2024-25). |
| `last_season` | `number \| bigint` | Last season of the window (END year). |
| `decade` | `number \| bigint` | Decade of the window's last season, e.g. 2010 for 2010 to 2019. |
| `player_id` | `string` | stats.nba.com player identifier; joins to the nba_stats loaders. |
| `player_name` | `string` | Player's full name. |
| `rating` | `number` | Regularized plus-minus per 100 possessions over the whole window, o_rating plus d_rating. Zero is the league average over the window. |
| `o_rating` | `number` | Offensive part of rating, in points per 100 possessions. |
| `d_rating` | `number` | Defensive part of rating, in points per 100 possessions; positive is good defense. |
| `rating_se` | `number` | Standard error of rating, in points per 100 possessions. |
| `off_poss` | `number \| bigint` | Offensive possessions the player was on the floor for in the window (regular season). |
| `def_poss` | `number \| bigint` | Defensive possessions the player was on the floor for in the window (regular season). |
| `min_season_poss` | `number \| bigint` | Offensive possessions in the window's lightest season; at least 1,000 in every row. |
| `rating_rank` | `number \| bigint` | Rank of rating among every window of the same length, 1 the best. |
| `window_rank` | `number \| bigint` | Rank of rating among the players of the same window (same length and first season), 1 the best. |
| `player_best` | `boolean` | True for the player's best window of that length. |

## `loadNbaPlayersFromCollege`

Release: [nba_college_to_pro](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_college_to_pro) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_college_to_pro/nba_players_from_college.parquet`

:::caution[Coverage]
One season-less file: one row per NBA person, every draft pick from 2003 on plus every undrafted player first seen in the NBA from 2003-04 on, with the ESPN college id where one was found and NBA regular-season totals. ESPN hardly covers college basketball in 2002-03 and 2003-04, so those drafts are mostly unlinked. load_nba_college_seasons has the linked college seasons. The ids are text: cast nba_id to Int64 to join player_id in the nba_stats loaders.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayersFromCollege();
// snake_case alias (py/R parity): sdv.nba.load_nba_players_from_college(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayersFromCollegeRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `nba_id` | `string` | stats.nba.com player identifier as text; cast it before joining to the nba_stats loaders. |
| `player_name` | `string` | Player's full name. |
| `draft_year` | `number \| bigint` | Year of the NBA draft the player was picked in; null if undrafted. |
| `draft_round` | `number \| bigint` | Draft round; null if undrafted. |
| `overall_pick` | `number \| bigint` | Overall draft pick; null if undrafted. |
| `draft_team` | `string` | Abbreviation of the team that made the pick; null if undrafted. |
| `organization` | `string` | College, club or school the player was drafted from, as the NBA lists it. |
| `organization_type` | `string` | Kind of organization, e.g. 'College/University', 'Other Team/Club' or 'High School'. |
| `country` | `string` | Player's country as stats.nba.com lists it. |
| `drafted` | `boolean` | True if the player was picked in an NBA draft. |
| `school` | `string` | College stats.nba.com lists for the player; null for a player who didn't go to one. |
| `class_year` | `number \| bigint` | Draft year, or for an undrafted player the year before the first NBA season. |
| `college_espn_id` | `string` | ESPN college player id as text (espn_id of load_nba_college_seasons); null when not linked. |
| `college_match` | `string` | How the college and NBA player were linked: 'espn_id', 'draft_slot', 'name_school', 'name_variant' or 'name_only'; null when not linked. |
| `first_college_season` | `number \| bigint` | First college season found (END year); null when not linked. |
| `last_college_season` | `number \| bigint` | Last college season found (END year); null when not linked. |
| `college_history_complete` | `boolean` | True when the first college season found is 2005-06 or later, so earlier ones can't be missing; null when not linked. |
| `first_nba_season` | `number \| bigint` | First NBA regular season played (END year); null if none. |
| `last_nba_season` | `number \| bigint` | Last NBA regular season played (END year); null if none. |
| `nba_seasons` | `number \| bigint` | NBA regular seasons played, through the last finished one. |
| `nba_games` | `number \| bigint` | NBA regular-season games played. |
| `nba_minutes` | `number` | NBA regular-season minutes played. |
| `nba_war` | `number` | Wins above replacement summed over the NBA regular seasons, from load_nba_player_impact. |
| `first4_minutes` | `number` | NBA regular-season minutes in the four seasons after the class year. |
| `first4_war` | `number` | Wins above replacement in the four seasons after the class year. |
| `best_adj_rapm` | `number` | Best single-season adjusted plus-minus (adj_rapm of load_nba_player_impact) with at least 1,000 offensive possessions; null without such a season. |
| `first4_complete` | `boolean` | True when all of the four seasons after the class year have been played. Don't train on career totals where it is False. |

## `loadNbaCollegeSeasons`

Release: [nba_college_to_pro](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_college_to_pro) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_college_to_pro/mens_college_seasons_to_nba.parquet`

:::caution[Coverage]
One season-less file: one row per men's college player and season on ESPN from 2002-03 on, with box plus-minus from 2005-06 and, where the player is linked to an NBA person, the later draft slot and NBA regular-season totals. The NBA columns are null for a player who was never linked, which is not proof of never having played in the NBA. load_nba_players_from_college has one row per NBA person.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaCollegeSeasons();
// snake_case alias (py/R parity): sdv.nba.load_nba_college_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaCollegeSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `espn_id` | `string` | ESPN college player id as text. |
| `college_name` | `string` | Player's name on ESPN's college pages. |
| `season` | `number \| bigint` | College season END year (2025 for 2024-25). |
| `team_id` | `string` | ESPN college team id as text. |
| `min` | `number` | Minutes the box plus-minus covers; null before 2005-06. |
| `box_obpm` | `number` | Offensive box plus-minus per 100 possessions, from load_mbb_player_value; null before 2005-06. |
| `box_dbpm` | `number` | Defensive box plus-minus per 100 possessions, from load_mbb_player_value; null before 2005-06. |
| `box_bpm` | `number` | Box plus-minus per 100 possessions, from load_mbb_player_value; null before 2005-06. |
| `gp` | `number` | Games played in the season. |
| `mpg` | `number` | Minutes per game. |
| `college_team` | `string` | College team's full name on ESPN. |
| `class_year` | `number \| bigint` | Draft year, or for an undrafted player the year before the first NBA season; null when not linked. |
| `nba_id` | `string` | stats.nba.com player identifier as text; null when the player isn't linked to an NBA person. |
| `drafted` | `boolean` | True if the player was later picked in an NBA draft; null when not linked. |
| `draft_year` | `number \| bigint` | Year of the NBA draft the player was picked in; null if undrafted. |
| `draft_round` | `number \| bigint` | Draft round; null if undrafted. |
| `overall_pick` | `number \| bigint` | Overall draft pick; null if undrafted. |
| `college_match` | `string` | How the college and NBA player were linked: 'espn_id', 'draft_slot', 'name_school', 'name_variant' or 'name_only'; null when not linked. |
| `nba_seasons` | `number \| bigint` | NBA regular seasons played, through the last finished one. |
| `nba_games` | `number \| bigint` | NBA regular-season games played. |
| `nba_minutes` | `number` | NBA regular-season minutes played. |
| `nba_war` | `number` | Wins above replacement summed over the NBA regular seasons, from load_nba_player_impact. |
| `first4_minutes` | `number` | NBA regular-season minutes in the four seasons after the class year. |
| `first4_war` | `number` | Wins above replacement in the four seasons after the class year. |
| `first4_complete` | `boolean` | True when all of the four seasons after the class year have been played. Don't train on career totals where it is False. |
| `best_adj_rapm` | `number` | Best single-season adjusted plus-minus (adj_rapm of load_nba_player_impact) with at least 1,000 offensive possessions; null without such a season. |
| `years_before_class` | `number \| bigint` | class_year minus season: 0 for the last season before the draft; null when not linked. |

## `loadNbaCurrentImpact`

Release: [nba_current_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_current_impact) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_current_impact/nba_current_impact_{season}.parquet`

:::caution[Coverage]
One row per player per weekly as_of date: the player's current impact entering that date, from the box prior and the games played before it. Filter to one as_of for a point-in-time table; never use a row whose as_of is after the decision date. Lists players whose last game is within 365 days of as_of; only regular-season games count. The last rating date can fall several days before the regular season ends, so those final games are not rated. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2007) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaCurrentImpact({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_current_impact(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaCurrentImpactRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | NBA stats person id. |
| `as_of` | `Date` | The rating date: only games dated strictly before it are used. |
| `season` | `number \| bigint` | Season of the as_of dates, the ending year (2026 = 2025-26). |
| `o_current_impact` | `number` | Expected offensive impact per 100 on as_of: o_prior plus the Kalman-filtered offensive deviation from it. |
| `d_current_impact` | `number` | Expected defensive impact per 100 on as_of (positive = good defense): d_prior plus the filtered defensive deviation. |
| `current_impact` | `number` | o_current_impact + d_current_impact. |
| `o_prior` | `number` | The offensive box prior in force on as_of (the latest prior_date on or before it), per 100. |
| `d_prior` | `number` | The defensive box prior in force on as_of, per 100 (positive = good defense). |
| `off_poss` | `number \| bigint` | Offensive possessions this season before as_of (0 for a player carried from an earlier season who has not played in this one). |
| `def_poss` | `number \| bigint` | Defensive possessions this season before as_of. |
| `last_game_date` | `Date` | Date of the player's last game before as_of in the input. |
| `o_prior_weight` | `number` | Prior weight of o_current_impact (0-1): the offensive deviation's posterior variance over its variance with no game updates. Equals the box prior's weight in the estimate while the prior is fixed and no shock falls between the player's games, and sits above it with shocks. Near 1 for a player with few games; falls as the player's games (this season's and carried earlier ones) accumulate, and a season, team-change or drift shock raises it. |
| `d_prior_weight` | `number` | Prior weight of d_current_impact (0-1): the same variance ratio for the defensive deviation. |
| `prior_weight` | `number` | Prior weight of current_impact (0-1): the net (offense + defense) deviation's posterior variance over its no-update variance. |

## `loadNbaShotValue`

Release: [nba_shot_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_shot_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_shot_value/nba_shot_value_{season}.parquet`

:::caution[Coverage]
One row per shooter per season: makes and points above the shot-make model's expectation, regressed shooting talent and shot-selection quality. The shot-make booster was trained on the 2022-23 to 2024-25 regular seasons and its walk-forward check starts in 2018-19, so xfg before then is not validated (recentering still matches each season's make rate); it reads the play-by-play shot label, so it credits part of the shooter's skill to the shot. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaShotValue({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_shot_value(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaShotValueRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | NBA season, ending year (2026 = 2025-26). |
| `player_id` | `string` | NBA stats person id of the shooter. |
| `player_name` | `string` | Shooter's surname as the shots table writes it (e.g. Jokić), from their last attempt for team_id. |
| `team_id` | `string` | Team with the player's most regular-season attempts (lowest team id on a tie). |
| `n_att` | `number \| bigint` | Regular-season located field-goal attempts (two and three; only players with 50 or more are listed). |
| `actual_makes` | `number \| bigint` | Field goals made on those attempts. |
| `exp_makes` | `number` | Expected makes: the sum of each attempt's xfg (the shot-make model, recentered to the season's regular-season make rate). |
| `points_above_expected` | `number` | Field-goal points scored minus xpoints over the attempts (free throws excluded). Positive = scored more than the shots' make chances imply. |
| `raw_above_pct` | `number` | Makes above expected per attempt, (actual_makes - exp_makes) / n_att, as a fraction (0.05 = 5 points of FG%). |
| `talent_pct` | `number` | raw_above_pct shrunk toward 0 by n_att / (n_att + 58.1): the regressed shooting-talent estimate, a fraction. Positive = better shooter than their shots' make chances. |
| `xev_per_shot` | `number` | Mean expected points per attempt (xfg x shot value): the value of the looks they take, independent of makes. |
| `league_xev_per_shot` | `number` | League mean expected points per regular-season attempt that season (every shooter, not only the listed ones); the same on every row. |
| `selection_quality` | `number` | xev_per_shot minus league_xev_per_shot, points per shot. Positive = higher-value looks than the league average (rim and three heavy). The model reads the shot type, so this also credits shot type. |

## `loadNbaShotXfg`

Release: [nba_shot_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_shot_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_shot_value/nba_shot_xfg_{season}.parquet`

:::caution[Coverage]
One row per field-goal attempt, scored by the shot-make model (xfg, xpoints). The shot-make booster was trained on the 2022-23 to 2024-25 regular seasons and its walk-forward check starts in 2018-19, so xfg before then is not validated (recentering still matches each season's make rate); it reads the play-by-play shot label, so it credits part of the shooter's skill to the shot. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaShotXfg({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_shot_xfg(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaShotXfgRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | NBA stats game id (10-character string, e.g. 0022500001). |
| `season` | `number \| bigint` | NBA season, ending year (2026 = 2025-26). |
| `season_type_id` | `string` | Third digit of the game id: '2' regular season, '4' playoffs, '5' play-in, '6' NBA Cup final. |
| `period` | `number \| bigint` | Period of the shot (5 and up are overtimes). |
| `clock` | `string` | Game clock remaining in the period at the shot, ISO 8601 duration (e.g. PT11M36.00S). |
| `team_id` | `string` | NBA stats id of the shooting team. |
| `person_id` | `string` | NBA stats person id of the shooter (load_nba_shot_value calls it player_id). |
| `shot_value` | `number \| bigint` | Points the shot is worth if made (2 or 3). |
| `shot_distance` | `number \| bigint` | Shot distance in feet as the play-by-play records it (whole feet). The model does not read it; it uses the distance from x_legacy / y_legacy. |
| `x_legacy` | `number \| bigint` | Shot location, tenths of a foot left or right of the hoop. |
| `y_legacy` | `number \| bigint` | Shot location, tenths of a foot from the hoop toward half court. |
| `action_type` | `string` | Play-by-play action (Made Shot or Missed Shot). |
| `sub_type` | `string` | Play-by-play shot type (e.g. Jump Shot, Driving Layup Shot), written by the scorer after the play. |
| `shot_result` | `string` | Made or Missed. |
| `xfg_booster` | `number` | Raw make chance (0-1) from the bundled shot-make booster (location, value and shot type; trained on the 2022-23 to 2024-25 regular seasons), before recentering. |
| `xfg` | `number` | Make chance (0-1): xfg_booster after one logit shift per season so the regular-season mean equals that season's observed regular-season make rate. Every season type gets the same shift. |
| `xpoints` | `number` | Expected points of the attempt: xfg x shot_value. |

## `loadNbaTeamPowerIndex`

Release: [espn_nba_team_power_index](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_team_power_index) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_team_power_index/team_power_index_{season}.parquet`

:::caution[Coverage]
ESPN's Basketball Power Index table, one row per team and read date (as_of_date): the rating, its offense and defense parts, projected record, playoff odds and draft slot. Season is the ending year, so 2025 is 2024-25. ESPN has no usable 2021 table, so that season is not published. Don't read 2017 to 2020 (all computed in October 2020) and later seasons as one series: 2018 to 2020 follow opponent-adjusted regular-season results almost exactly (correlation 0.99), 2022 on less closely (0.84 to 0.97). Seasons to 2026 were read once; from 2027 a row per team is added every day, so keep the last as_of_date for the newest table. last_updated says when ESPN computed it.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2017) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTeamPowerIndex({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_team_power_index(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTeamPowerIndexRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | UTC date the table was read from ESPN. The current season has one read a day; a season finished before daily reads began has one. Use `last_updated` for the age of the ratings. |
| `league` | `string` | League of the table, always `nba` here. |
| `season` | `number \| bigint` | Season, named by the year it ends (2024 is 2023-24). |
| `last_updated` | `Date` | UTC time ESPN stamps on the table. It can predate the rest of the row: NFL 2022 and NBA 2022 say December 2022 beside a full-season record. |
| `team_id` | `string` | ESPN team identifier, the same id as the league's ESPN schedule and roster loaders. |
| `team_uid` | `string` | ESPN composite unique identifier for the team, combining the sport, league and team ids. |
| `team_abbreviation` | `string` | ESPN's team abbreviation. |
| `team_display_name` | `string` | Full team name including location. |
| `team_short_display_name` | `string` | Shortened team name ESPN uses where space is tight. |
| `team_nickname` | `string` | Always null: ESPN sends no nickname for NBA teams in this table. |
| `bpi` | `number` | Basketball Power Index: expected point margin against an average opponent on a neutral court. |
| `bpirank` | `number` | Rank by `bpi` among the 30 teams, 1 the strongest. Null for 2017 to 2020, when ESPN's number is not a rank. |
| `bpioffense` | `number` | Offensive part of `bpi`, in points; the two parts add up to `bpi`. |
| `bpidefense` | `number` | Defensive part of `bpi`, in points, where a higher value is a better defense. |
| `playoffbpi` | `number` | Average BPI over the playoffs, counting past, scheduled and possible later playoff games. Null before 2022. |
| `offtalent` | `number` | Player-based part of offensive BPI, from ESPN's RPM. Filled for 2022 only. |
| `deftalent` | `number` | Player-based part of defensive BPI, from ESPN's RPM. Filled for 2022 only. |
| `numwins` | `number` | Wins in the team's record, playoffs included from 2022 on. |
| `numlosses` | `number` | Losses in the team's record, playoffs included from 2022 on. |
| `projectedw` | `number` | Projected overall wins: results to date plus BPI projections of the games left. |
| `projectedl` | `number` | Projected overall losses: results to date plus BPI projections of the games left. |
| `probwindiv` | `number` | Chance to win the division, as a percentage. |
| `probmakeplayoffs` | `number` | Chance to make the playoffs, as a percentage. |
| `top6seed` | `number` | Chance of a top 6 playoff seed, as a percentage. Null before 2022. |
| `playinchance` | `number` | Chance of being in a Play-In game, as a percentage. Null before 2022. |
| `playoffseed` | `number` | Projected playoff seed. Null before 2022. |
| `projdraftslot` | `number` | Projected draft slot of the team's own pick. |
| `probno1draftpick` | `number` | Chance of the first overall draft pick after all pick trades and swaps, as a percentage. |
| `playoffbpi_playoffs` | `number` | `playoffbpi` as ESPN repeats it in its playoffs block. |
| `playoffoff` | `number` | Offensive part of the playoff BPI, in points. Null before 2022. |
| `playoffdef` | `number` | Defensive part of the playoff BPI, in points, where a higher value is a better defense. Null before 2022. |
| `probmakeplayoffs_playoffs` | `number` | `probmakeplayoffs` as ESPN repeats it in its playoffs block. |
| `probmakeconfsemi` | `number` | Chance to reach the conference semifinals, as a percentage. |
| `probmakeconfchamp` | `number` | Chance to reach the conference finals, as a percentage. |
| `probmaketitlegame` | `number` | Chance to reach the NBA Finals, as a percentage. |
| `probwintitle` | `number` | Chance to win the NBA Finals, as a percentage. |

## `loadNbaTrackingValue`

Release: [nba_tracking_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_tracking_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_tracking_value/nba_tracking_value_{season}.parquet`

:::caution[Coverage]
One row per player per season from stats.nba's player-tracking tables: rebounding, passing, drive, shot-diet, touch and rim-protection value over a role-bucket expectation. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2014) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTrackingValue({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_tracking_value(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTrackingValueRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | NBA season, ending year (2026 = 2025-26). Regular season totals. |
| `player_id` | `string` | NBA stats person id. |
| `team_id` | `string` | NBA stats team id on the player's leaguedashptstats row. |
| `player_name` | `string` | Player name as stats.nba's tracking tables give it. |
| `position_bucket` | `string` | Role bucket (guard, wing or big) from the season's stats.nba player positions; every baseline below is computed within it. |
| `gp` | `number \| bigint` | Regular-season games played (stats.nba tracking tables). |
| `min` | `number` | Minutes played (season total); the per-36 columns divide by it. |
| `reb` | `number` | Rebounds (null when the Rebounding tracking table does not list the player, as for every reb_* and *reb_oe column). |
| `reb_chances` | `number` | Rebound chances, stats.nba tracking. |
| `reb_baseline_rate` | `number` | Rebounds per chance in the player's bucket this season (bucket rebounds / bucket chances). |
| `reb_expected` | `number` | reb_chances x reb_baseline_rate. |
| `reb_oe` | `number` | Rebounds over expected: reb - reb_expected. Positive = converts more chances than their bucket; sums to 0 within a bucket. |
| `reb_oe_per_36` | `number` | reb_oe per 36 minutes played. |
| `oreb_oe` | `number` | Offensive rebounds over expected, the same construction on offensive chances. |
| `dreb_oe` | `number` | Defensive rebounds over expected, the same construction on defensive chances. |
| `ast` | `number` | Regular-season assists, season total (stats.nba Passing tracking measure). |
| `passes` | `number` | Passes made, stats.nba tracking. |
| `ast_baseline_rate` | `number` | Assists per pass in the player's bucket this season. |
| `ast_expected` | `number` | passes x ast_baseline_rate. |
| `ast_oe` | `number` | Assists over expected: ast - ast_expected. Positive = more assists per pass than their bucket. |
| `ast_oe_per_36` | `number` | ast_oe per 36 minutes played. |
| `ast_pts_created` | `number` | Points created by the player's assists, as stats.nba's Passing table reports it. |
| `drives` | `number` | Drives, stats.nba tracking. |
| `drive_pts` | `number` | Points the player scored on their drives. |
| `drive_baseline_rate` | `number` | Points per drive in the player's bucket this season. |
| `drive_expected` | `number` | drives x drive_baseline_rate. |
| `drive_pts_oe` | `number` | Drive points over expected: drive_pts - drive_expected. Positive = more points per drive than their bucket. |
| `drive_pts_oe_per_36` | `number` | drive_pts_oe per 36 minutes played. |
| `drive_fta` | `number` | Free-throw attempts drawn on drives. |
| `rim_pressure` | `number` | Z-score of drive_fta / drives within the bucket (foul drawing on drives). Null when drives is 0. |
| `drive_ast` | `number` | Assists on drives. |
| `drive_tov` | `number` | Turnovers on drives. |
| `cs_fga` | `number` | Catch-and-shoot field-goal attempts. |
| `cs_pts` | `number` | Points on catch-and-shoot attempts. |
| `cs_pts_oe` | `number` | Catch-and-shoot points over expected: cs_pts - cs_fga x the bucket's points per catch-and-shoot attempt. |
| `pu_fga` | `number` | Pull-up field-goal attempts. |
| `pu_pts` | `number` | Points on pull-up attempts. |
| `pu_pts_oe` | `number` | Pull-up points over expected: pu_pts - pu_fga x the bucket's points per pull-up attempt. |
| `shot_diet_delta` | `number` | cs_pts_oe / cs_fga minus pu_pts_oe / pu_fga, points per attempt. Positive = their edge comes from catch-and-shoot, negative = off the dribble. Null when either attempt count is 0. |
| `touches` | `number` | Touches, stats.nba tracking. |
| `touch_pts` | `number` | Points scored (stats.nba Possessions table). |
| `touch_baseline_rate` | `number` | Points per touch in the player's bucket this season. |
| `touch_expected` | `number` | touches x touch_baseline_rate. |
| `pts_per_touch_oe` | `number` | Points over expected from touches: touch_pts - touch_expected, a season total in points (not a per-touch rate, despite the name). |
| `time_of_poss` | `number` | Time of possession, minutes (stats.nba Possessions table, season total). |
| `time_of_poss_eff` | `number` | Z-score of touch_pts / time_of_poss within the bucket: scoring per unit of time on the ball. |
| `d_fga` | `number` | Opponent field-goal attempts at the rim defended by the player (stats.nba Defense table). |
| `d_fgm` | `number` | Opponent field goals made at the rim on those attempts. |
| `d_fg_pct` | `number` | Opponent FG% at the rim on those attempts, a fraction (stats.nba's value). |
| `normal_fg_pct` | `number` | The bucket's rim FG% allowed this season, a fraction (bucket d_fgm / bucket d_fga): the expected rate. |
| `rim_protect_pts_saved` | `number` | Points saved at the rim: (normal_fg_pct x d_fga - d_fgm) x 2. Positive = held shooters below their bucket's rate. |
| `rim_protect_pts_saved_per_36` | `number` | rim_protect_pts_saved per 36 minutes played. |

## `loadNbaPlaytype`

Release: [nba_playtype](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_playtype) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_playtype/nba_playtype_{season}.parquet`

:::caution[Coverage]
One row per team per season: opponent-adjusted points per possession by Synergy play type and offensive play-type frequencies. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2016) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlaytype({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_playtype(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlaytypeRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | NBA season, ending year (2026 = 2025-26). Regular season only. |
| `team_id` | `string` | NBA stats team id. |
| `team_abbreviation` | `string` | Team abbreviation from the team game log (its latest game that season). |
| `adj_off` | `number` | Opponent-adjusted offense, points per 100 Synergy-tracked possessions: the sum over play types of off_freq x adj_off_ppp x 100. Higher = better offense. Never null. |
| `adj_def` | `number` | Opponent-adjusted defense, points allowed per 100 Synergy-tracked defensive possessions, weighted by the team's defensive play-type mix (the seven types with defensive data). Lower = better defense. Never null. |
| `adj_net` | `number` | adj_off minus adj_def, per 100 Synergy possessions. adj_off covers all 11 play types and adj_def only the 7 with defensive data, so the league mean is positive (+4.8 in 2026): rank teams against each other, not against 0. |
| `adj_off_ppp_Cut` | `number` | Opponent-adjusted offensive points per possession on cuts (off-ball cuts to the basket): the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_Handoff` | `number` | Opponent-adjusted offensive points per possession on hand-offs: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_Isolation` | `number` | Opponent-adjusted offensive points per possession on isolations: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_Misc` | `number` | Opponent-adjusted offensive points per possession on miscellaneous possessions (Synergy's catch-all): the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_OffRebound` | `number` | Opponent-adjusted offensive points per possession on offensive-rebound putbacks: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_OffScreen` | `number` | Opponent-adjusted offensive points per possession on plays coming off an off-ball screen: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_PRBallHandler` | `number` | Opponent-adjusted offensive points per possession on pick-and-roll ball-handler plays: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_PRRollMan` | `number` | Opponent-adjusted offensive points per possession on pick-and-roll roll-man plays: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_Postup` | `number` | Opponent-adjusted offensive points per possession on post-ups: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_Spotup` | `number` | Opponent-adjusted offensive points per possession on spot-ups: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_off_ppp_Transition` | `number` | Opponent-adjusted offensive points per possession on transition plays: the team's raw PPP shifted by the league PPP minus its opponents' adjusted defensive PPP on the same play type, recentered so the possession-weighted league mean is unchanged. Null when the team has no Synergy row for it. |
| `adj_def_ppp_Cut` | `number` | Opponent-adjusted points allowed per possession on cuts (off-ball cuts to the basket). Always null: Synergy publishes no defensive rows for this play type. |
| `adj_def_ppp_Handoff` | `number` | Opponent-adjusted points allowed per possession on hand-offs (lower = better defense), adjusted for the offenses faced. Null when the team has no defensive Synergy row for it. |
| `adj_def_ppp_Isolation` | `number` | Opponent-adjusted points allowed per possession on isolations (lower = better defense), adjusted for the offenses faced. Null when the team has no defensive Synergy row for it. |
| `adj_def_ppp_Misc` | `number` | Opponent-adjusted points allowed per possession on miscellaneous possessions (Synergy's catch-all). Always null: Synergy publishes no defensive rows for this play type. |
| `adj_def_ppp_OffRebound` | `number` | Opponent-adjusted points allowed per possession on offensive-rebound putbacks. Always null: Synergy publishes no defensive rows for this play type. |
| `adj_def_ppp_OffScreen` | `number` | Opponent-adjusted points allowed per possession on plays coming off an off-ball screen (lower = better defense), adjusted for the offenses faced. Null when the team has no defensive Synergy row for it. |
| `adj_def_ppp_PRBallHandler` | `number` | Opponent-adjusted points allowed per possession on pick-and-roll ball-handler plays (lower = better defense), adjusted for the offenses faced. Null when the team has no defensive Synergy row for it. |
| `adj_def_ppp_PRRollMan` | `number` | Opponent-adjusted points allowed per possession on pick-and-roll roll-man plays (lower = better defense), adjusted for the offenses faced. Null when the team has no defensive Synergy row for it. |
| `adj_def_ppp_Postup` | `number` | Opponent-adjusted points allowed per possession on post-ups (lower = better defense), adjusted for the offenses faced. Null when the team has no defensive Synergy row for it. |
| `adj_def_ppp_Spotup` | `number` | Opponent-adjusted points allowed per possession on spot-ups (lower = better defense), adjusted for the offenses faced. Null when the team has no defensive Synergy row for it. |
| `adj_def_ppp_Transition` | `number` | Opponent-adjusted points allowed per possession on transition plays. Always null: Synergy publishes no defensive rows for this play type. |
| `off_freq_Cut` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were cuts (off-ball cuts to the basket); the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_Handoff` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were hand-offs; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_Isolation` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were isolations; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_Misc` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were miscellaneous possessions (Synergy's catch-all); the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_OffRebound` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were offensive-rebound putbacks; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_OffScreen` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were plays coming off an off-ball screen; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_PRBallHandler` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were pick-and-roll ball-handler plays; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_PRRollMan` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were pick-and-roll roll-man plays; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_Postup` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were post-ups; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_Spotup` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were spot-ups; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |
| `off_freq_Transition` | `number` | Share (0-1) of the team's Synergy-tracked offensive possessions that were transition plays; the 11 shares sum to 1. Team totals are summed player rows, so players under Synergy's listing minimum are missing. |

## `loadNbaPlayContextTeam`

Release: [nba_play_context](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_play_context) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_play_context/nba_play_context_team_{season}.parquet`

:::caution[Coverage]
One row per offense per season: transition and halfcourt scoring splits. Regular season only. Before 2017-18 the feed writes 0-0 on non-scoring rows; the garbage-time margin rule reads that as a blank and keeps the running score. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayContextTeam({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_play_context_team(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayContextTeamRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | NBA season, ending year (2026 = 2025-26). Regular season only. |
| `offense_team_id` | `string` | NBA stats id of the offense. |
| `poss` | `number \| bigint` | Offensive possessions (garbage time, by CTG's score-margin rule only, and end-of-quarter heaves dropped). Every possession, lineup known or not. |
| `points` | `number \| bigint` | Points scored on those possessions. |
| `transition_poss` | `number \| bigint` | Transition possessions: the first shot, free-throw trip or turnover comes within 6.0 seconds of the possession start (not after a timeout, not a period's first possession). |
| `transition_points` | `number \| bigint` | Points on transition possessions. |
| `halfcourt_poss` | `number \| bigint` | Non-transition possessions (poss - transition_poss). |
| `pts_per_100` | `number` | Points per 100 possessions. |
| `transition_freq` | `number` | Share (0-1) of possessions that were transition. |
| `transition_pts_per_100` | `number` | Points per 100 transition possessions; null when there are none. |
| `non_transition_pts_per_100` | `number` | Points per 100 non-transition possessions (same value as halfcourt_pts_per_100). |
| `freq_off_steal` | `number` | Share (0-1) of all possessions that were transition starting from a steal. |
| `freq_off_live_rebound` | `number` | Share (0-1) of all possessions that were transition starting from a live defensive rebound. |
| `transition_pts_added_per_100` | `number` | CTG's Pts+/Poss: (transition_pts_per_100 - the league's non-transition points per 100) x transition_freq, points per 100 possessions. Positive = transition adds scoring. One season-wide league baseline for every table. |
| `halfcourt_pts_per_100` | `number` | Points per 100 non-transition possessions (same value as non_transition_pts_per_100). |

## `loadNbaPlayContextLineup`

Release: [nba_play_context](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_play_context) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_play_context/nba_play_context_lineup_{season}.parquet`

:::caution[Coverage]
One row per five-player offensive lineup per season: transition and halfcourt scoring splits. Regular season only. Before 2017-18 the feed writes 0-0 on non-scoring rows; the garbage-time margin rule reads that as a blank and keeps the running score. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayContextLineup({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_play_context_lineup(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayContextLineupRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | NBA season, ending year (2026 = 2025-26). Regular season only. |
| `offense_team_id` | `string` | NBA stats id of the offense. |
| `lineup_id` | `string` | The five offensive player ids sorted ascending and hyphen-joined; one key per five-man group. |
| `off_player_1` | `number \| bigint` | Player id 1 of the lineup in ascending id order (the order in lineup_id, not a position). |
| `off_player_2` | `number \| bigint` | Player id 2 of the lineup in ascending id order (the order in lineup_id, not a position). |
| `off_player_3` | `number \| bigint` | Player id 3 of the lineup in ascending id order (the order in lineup_id, not a position). |
| `off_player_4` | `number \| bigint` | Player id 4 of the lineup in ascending id order (the order in lineup_id, not a position). |
| `off_player_5` | `number \| bigint` | Player id 5 of the lineup in ascending id order (the order in lineup_id, not a position). |
| `poss` | `number \| bigint` | Offensive possessions (garbage time, by CTG's score-margin rule only, and end-of-quarter heaves dropped). Only lineups with 50 or more are listed. |
| `points` | `number \| bigint` | Points scored on those possessions. |
| `pts_per_100` | `number` | Points per 100 possessions. |
| `transition_poss` | `number \| bigint` | Transition possessions: the first shot, free-throw trip or turnover comes within 6.0 seconds of the possession start (not after a timeout, not a period's first possession). |
| `transition_points` | `number \| bigint` | Points on transition possessions. |
| `transition_freq` | `number` | Share (0-1) of possessions that were transition. |
| `transition_pts_per_100` | `number` | Points per 100 transition possessions; null when there are none. |
| `non_transition_pts_per_100` | `number` | Points per 100 non-transition possessions (same value as halfcourt_pts_per_100). |
| `transition_pts_added_per_100` | `number` | CTG's Pts+/Poss: (transition_pts_per_100 - the league's non-transition points per 100) x transition_freq, points per 100 possessions. Positive = transition adds scoring. One season-wide league baseline for every table. |
| `halfcourt_poss` | `number \| bigint` | Non-transition possessions (poss - transition_poss). |
| `halfcourt_pts_per_100` | `number` | Points per 100 non-transition possessions (same value as non_transition_pts_per_100). |
| `freq_off_steal` | `number` | Share (0-1) of all possessions that were transition starting from a steal. |
| `freq_off_live_rebound` | `number` | Share (0-1) of all possessions that were transition starting from a live defensive rebound. |

## `loadNbaPlayContextPlayer`

Release: [nba_play_context](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_play_context) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_play_context/nba_play_context_player_{season}.parquet`

:::caution[Coverage]
One row per player per offense per season: the offense's play-context splits with the player on and off the floor. Regular season only. Before 2017-18 the feed writes 0-0 on non-scoring rows; the garbage-time margin rule reads that as a blank and keeps the running score. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayContextPlayer({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_play_context_player(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayContextPlayerRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | NBA season, ending year (2026 = 2025-26). Regular season only; possessions with all five offensive players known. |
| `player_id` | `string` | NBA stats person id. |
| `offense_team_id` | `string` | NBA stats id of the team they played offense for (a traded player has a row per team). |
| `on_poss` | `number \| bigint` | Team offensive possessions with the player on the floor (CTG counting). |
| `off_poss` | `number \| bigint` | Team offensive possessions with the player off the floor (team total minus on). |
| `on_points` | `number \| bigint` | Team points with the player on the floor. |
| `off_points` | `number \| bigint` | Team points with the player off the floor (team total minus on). |
| `on_pts_per_100` | `number` | Team points per 100 possessions with the player on the floor. |
| `off_pts_per_100` | `number` | Team points per 100 possessions with the player off the floor (team total minus on). |
| `diff_pts_per_100` | `number` | on_pts_per_100 minus off_pts_per_100. Positive = the offense scores more with the player on. A raw split, no luck or opponent adjustment. |
| `on_transition_freq` | `number` | Share (0-1) of team possessions that were transition, with the player on the floor. |
| `off_transition_freq` | `number` | Share (0-1) of team possessions that were transition, with the player off the floor (team total minus on). |
| `diff_transition_freq` | `number` | on_transition_freq minus off_transition_freq. Positive = the team runs more with the player on. |
| `on_transition_pts_per_100` | `number` | Team points per 100 transition possessions with the player on the floor; null when there were none. |
| `off_transition_pts_per_100` | `number` | Team points per 100 transition possessions with the player off the floor (team total minus on). |
| `diff_transition_pts_per_100` | `number` | on_transition_pts_per_100 minus off_transition_pts_per_100; null when the on side has no transition possessions. |
| `on_halfcourt_pts_per_100` | `number` | Team points per 100 non-transition possessions with the player on the floor. |
| `off_halfcourt_pts_per_100` | `number` | Team points per 100 non-transition possessions with the player off the floor (team total minus on). |
| `diff_halfcourt_pts_per_100` | `number` | on_halfcourt_pts_per_100 minus off_halfcourt_pts_per_100. |
| `on_transition_pts_added_per_100` | `number` | CTG's Pts+/Poss with the player on the floor: (transition points per 100 - the league's non-transition points per 100) x transition frequency; null when there were no transition possessions. |
| `off_transition_pts_added_per_100` | `number` | CTG's Pts+/Poss with the player off the floor (team total minus on). |

## `loadNbaPlayContextShots`

Release: [nba_play_context](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_play_context) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_play_context/nba_play_context_shots_{season}.parquet`

:::caution[Coverage]
One row per shot with its play context (transition or halfcourt, putback, second chance, assisted). Regular season only. Before 2017-18 the feed writes 0-0 on non-scoring rows; the garbage-time margin rule reads that as a blank and keeps the running score. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayContextShots({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_play_context_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayContextShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | NBA season, ending year (2026 = 2025-26). Regular season only. |
| `game_id` | `string` | NBA stats game id (10-character string). |
| `possession_number` | `number \| bigint` | Possession number within the game. |
| `order_index` | `number \| bigint` | Order of the shot's action within the game's play-by-play. |
| `period` | `number \| bigint` | Period of the shot (5 and up are overtimes). |
| `team_id` | `string` | NBA stats id of the shooting team. |
| `person_id` | `string` | NBA stats person id of the shooter. |
| `shot_value` | `number \| bigint` | Points the shot is worth if made (2 or 3). |
| `shot_made` | `boolean` | True if the shot went in. |
| `ctg_shot_zone` | `string` | CTG zone: at_rim (under 4 ft), short_mid (4-14 ft), long_mid (14 ft to the arc), corner_3 or arc_3. |
| `is_assisted` | `boolean` | True for a made shot the play-by-play credits with an assist. |
| `is_putback` | `boolean` | Unassisted two by the player who got the offensive rebound, within 2 seconds of it. |
| `is_second_chance_shot` | `boolean` | The shooting team rebounded earlier in the same possession. About 2.6% of 2026 putbacks read false, where the rebound falls outside the possession window. |
| `shot_context` | `string` | transition, putback or halfcourt. Transition wins over putback (CTG's rule). Every shot is kept, garbage time included. |

## `loadNbaGroups`

Release: [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_groups/nba_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. nba:atlantic) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaGroups();
// snake_case alias (py/R parity): sdv.nba.load_nba_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nba"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (ENDING year: 2025 = the 2024-25 season). |
| `last_season` | `number` | Last season in which the group had at least one member (ENDING year: 2025 = the 2024-25 season). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadNbaGroupSeasons`

Release: [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_groups/nba_group_seasons.parquet`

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
const rows = await sdv.nba.loadNbaGroupSeasons();
// snake_case alias (py/R parity): sdv.nba.load_nba_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nba"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (ENDING year: 2025 = the 2024-25 season). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadNbaGroupAliases`

Release: [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_groups/nba_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (espn, nba_stats, sdv) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaGroupAliases();
// snake_case alias (py/R parity): sdv.nba.load_nba_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nba"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: espn, nba_stats, sdv); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (ENDING year: 2025 = the 2024-25 season); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (ENDING year: 2025 = the 2024-25 season); null = unbounded (still in use). |

## `loadNbaTeamGroupSeasons`

Release: [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_groups/nba_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team per season: the SDV subdivision, conference and division group ids the team belonged to that season (null where a level does not apply), the team name as of that season, where the membership came from, and whether a second source agreed (null when only one source covers the season). team_id is a string: the ESPN team id; team_id_source names the id space. season is the ENDING year (2025 = the 2024-25 season); seasons 1971-2027.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1971) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTeamGroupSeasons({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nba.load_nba_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nba"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (ENDING year: 2025 = the 2024-25 season). |
| `team_id` | `string` | Team id as a string: the ESPN team id where ESPN covers the team, otherwise the league's own id; team_id_source says which. |
| `team_id_source` | `string` | Id space of team_id (in this table: espn). |
| `team_name` | `string` | Team name as of that season, not today's. |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season (e.g. FBS / FCS, Division I); null where the league has no subdivision level. |
| `conference_id` | `string` | SDV group_id of the team's conference that season; null where the team had no conference (an independent, or a season played without conferences). |
| `division_id` | `string` | SDV group_id of the team's division that season; null where the level does not apply. |
| `source` | `string` | Source the membership was taken from -- the most reliable per-season source for that era. |
| `sources_agree` | `boolean` | Whether a second source agreed on the membership; null when only one source covers the season. |
| `notes` | `string` | Builder notes on the team-season, such as a source disagreement or which of several listed memberships was kept. |

## `loadNbaTeamAliases`

Release: [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_groups/nba_team_aliases.parquet`

:::caution[Coverage]
One season-less file: every id and name another source (cbs, fox, nba_stats, yahoo) uses for a team, keyed on the ESPN team id (team_id, a string; team_id_source = espn), with the seasons the source shows it on that team (valid_from / valid_to, inclusive; both null for an undated curated map). id_kind says whether source_id is the source's id for this sport's team or one id for every sport of a school; a name-only row has a null source_id. A source id means something only within its source (Fox 25 is not ESPN 25), so filter on source before joining on source_id. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTeamAliases();
// snake_case alias (py/R parity): sdv.nba.load_nba_team_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTeamAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nba"). |
| `team_id` | `string` | ESPN team id the alias points to, as a string (e.g. "150"); the same id as team_id in load_nba_team_group_seasons. Join on it to reach ESPN team data. |
| `team_id_source` | `string` | Id space of team_id; always "espn" in this table. |
| `source` | `string` | Provider that uses this id or name (in this table: cbs, fox, nba_stats, yahoo). |
| `source_id` | `string` | The source's own id for the team (e.g. Fox 25, Yahoo nba.t.1); null for a name-only row. It means something only within its source (Fox 25 is Ohio State, ESPN 25 is California), so filter on source first. |
| `id_kind` | `string` | "team" when source_id is the source's id for this sport's team, or "school" when it is one id for every sport of a school (the stats.ncaa.org org id, 247Sports institutionKey, On3 orgKey). |
| `name_kind` | `string` | Kind of label in value: "name" or "abbreviation"; null when the row carries only an id. An id with both a name and an abbreviation is two rows. |
| `value` | `string` | The source's own spelling of the team name or abbreviation; null when the row carries only an id. |
| `valid_from` | `number` | First season the source shows this id or name on the team, inclusive (ENDING year: 2025 = the 2024-25 season); null, with valid_to, for an undated curated map. |
| `valid_to` | `number` | Last season the source shows this id or name on the team, inclusive (ENDING year: 2025 = the 2024-25 season); null, with valid_from, for an undated curated map. A gap in the source splits the window into two rows. |
| `match_method` | `string` | How the row was tied to the ESPN team: "deterministic" (a formula or shared key, e.g. Yahoo \{league\}.t.\{espn id\}; CFBD ids are ESPN ids), "crosswalk" (carried from a published crosswalk leg), "curated" (a cited map), or for a hand-captured team directory row "alias", "exact_name" (normalized name) or "dict" (curated name dictionary). |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadNbaPlayerAliases`

Release: [nba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_groups/nba_player_aliases.parquet`

:::caution[Coverage]
One season-less file: every player id another source (fox, nba_stats, yahoo) uses for an ESPN athlete (athlete_id, a string; athlete_id_source = espn), with the ESPN team the match was made on (team_id) and the seasons it held (valid_from / valid_to, inclusive). match_method and match_confidence carry the matching leg's own method and score. Filter on source before joining on source_player_id. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaPlayerAliases();
// snake_case alias (py/R parity): sdv.nba.load_nba_player_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaPlayerAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nba"). |
| `athlete_id` | `string` | ESPN athlete id the provider id points to, as a string (e.g. "4433134"). Join on it to reach ESPN player data; the ESPN player loaders (load_nba_player_core and its siblings) carry it as Int32, so cast first with pl.col("athlete_id").cast(pl.Int32). |
| `athlete_id_source` | `string` | Id space of athlete_id; always "espn" in this table. |
| `source` | `string` | Provider whose player id this is (in this table: fox, nba_stats, yahoo). |
| `source_player_id` | `string` | The source's own player id (e.g. Yahoo nba.p.5637, Fox 76284). It means something only within its source, so filter on source first. |
| `team_id` | `string` | ESPN team id (a string) the athlete was on in these seasons: the team block the match was made in, an ESPN team-season of load_nba_team_group_seasons. |
| `source_team_id` | `string` | The source's own team id when the matching leg gives one (the season's stats.ncaa.org team id; the Fox / Yahoo / CBS team for the NFL); null otherwise. |
| `valid_from` | `number` | First season the id is on that team, inclusive (ENDING year: 2025 = the 2024-25 season). |
| `valid_to` | `number` | Last season the id is on that team, inclusive (ENDING year: 2025 = the 2024-25 season). A gap or a change of match method splits the window into two rows. |
| `match_method` | `string` | The matching leg's own method (exact_name, fuzzy_jw, name_order, the NCAA tiers name_jersey / name / last_jersey / jaro_winkler, CFB rosters name); crosswalk for a leg that names none; propagated when a pair matched in another season was carried to this provider id; override for a hand-verified override. |
| `match_confidence` | `number` | The leg's own match confidence where it gives one (the lowest in the window); the NCAA tiers score 1.0 / 0.95 / 0.9 / 0.85; null otherwise. |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadNbaStatsDunkScores`

Release: [nba_stats_dunk_scores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_dunk_scores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_dunk_scores/dunk_scores_{season + 1}.parquet`

:::caution[Coverage]
One row per dunk that stats.nba.com's dunkscoreleaders endpoint (nba.com Inside the Game) lists, every dunk rather than a leaderboard, built by hoopR-nba-stats-data stage 26 with columns renamed to snake_case. Assets exist for END years 2025-2027, so seasons 2024-2026 (2024-25 through 2026-27); nba.com serves no earlier season, and a season with no asset is skipped. event_num is not a unique key: in 2026-27, 21 (game_id, event_num) pairs carry two different dunks by the same player, and one dunk appears twice as identical rows. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2024` for the 2024-25 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2024) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsDunkScores({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_dunk_scores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsDunkScoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `season_type` | `string` | Season type of the capture as the raw store's slug: regular-season or playoffs (playin / ist if ever captured); the 2026-27 asset holds regular-season rows only so far. |
| `game_id` | `string` | stats.nba.com game id as the zero-padded 10-character String ("0022600001"); its third character is the season type (2 = regular season). |
| `game_date` | `Date` | Game date (calendar date, US Eastern), parsed from nba.com's M/D/YYYY string to a Date. |
| `matchup` | `string` | Game matchup as "AWAY @ HOME" ("ORL @ CLE"), the same string on both teams' dunks; one 2026-27 game (0022600189) reads "DEN vs. IND" instead. |
| `period` | `number \| bigint` | Period of the dunk (1-4; 5 and up are overtimes). |
| `game_clock_time` | `string` | Game clock (time left in the period) at the dunk: "M:SS", or "SS.s" inside the last minute ("30.4"). |
| `event_num` | `number \| bigint` | stats.nba.com play-by-play event number of the dunk within the game. Not unique: 21 (game_id, event_num) pairs in 2026-27 carry two different dunks by the same player. |
| `player_id` | `string` | stats.nba.com person id of the dunker (Int64); joins player_id / person_id in the other nba_stats_* loaders. |
| `player_name` | `string` | Dunker's display name ("P.J. Washington"); first_name + " " + last_name on every 2026-27 row. |
| `first_name` | `string` | Dunker's first name as nba.com ships it. |
| `last_name` | `string` | Dunker's last name as nba.com ships it. |
| `team_id` | `string` | stats.nba.com team id of the dunker's team (Int64, e.g. 1610612737 = Atlanta Hawks). |
| `team_name` | `string` | Nickname of the dunker's team ("Hawks"). |
| `team_city` | `string` | City or region of the dunker's team ("Atlanta", "LA"). |
| `team_abbreviation` | `string` | Three-letter abbreviation of the dunker's team ("ATL"). |
| `dunk_score` | `number` | nba.com's dunk score (unpublished formula), built from the jump, power, style and defensive-contest subscores; not capped at 100 (11.9-120.1 in 2026-27). |
| `jump_subscore` | `number` | Jump component of dunk_score, on nba.com's 0-100 scale (4.8-92.7 in 2026-27). |
| `power_subscore` | `number` | Power component of dunk_score, on nba.com's 0-100 scale (4.4-99.9 in 2026-27). |
| `style_subscore` | `number` | Style component of dunk_score, on nba.com's 0-100 scale (20.3-94.4 in 2026-27). |
| `defensive_contest_subscore` | `number` | Defensive-contest component of dunk_score, 0-100; 0 on 1,404 of 3,226 2026-27 dunks (no contest). |
| `max_ball_height` | `number` | nba.com's maxBallHeight, passed through: highest point the ball reached on the dunk; unit not published (10.3-11.9 in 2026-27, consistent with feet above a 10-ft rim). |
| `ball_speed_through_rim` | `number` | nba.com's ballSpeedThroughRim, passed through: speed of the ball through the rim; unit not published (2.4-39.3 in 2026-27). |
| `player_vertical` | `number` | nba.com's playerVertical, passed through: the dunker's vertical leap; unit not published (9.5-41.5 in 2026-27, consistent with inches). |
| `hang_time` | `number` | nba.com's hangTime, passed through: time the dunker was in the air (0.18-0.70 in 2026-27, consistent with seconds). |
| `takeoff_distance` | `number` | nba.com's takeoffDistance, passed through: the dunker's distance from the basket at takeoff; unit not published (0.3-10.4 in 2026-27, consistent with feet). |
| `reverse_dunk` | `boolean` | True when nba.com flags the dunk as a reverse (33 of 3,226 in 2026-27). |
| `dunk360` | `boolean` | True when nba.com flags a 360 dunk; false on every 2026-27 row. |
| `through_the_legs` | `boolean` | True when nba.com flags a through-the-legs dunk; false on every 2026-27 row. |
| `alley_oop` | `boolean` | True when the dunk finished an alley-oop pass; passer_id is set on exactly these rows. |
| `tip_in` | `boolean` | True when the dunk put back a missed shot; shooter_id is set on exactly these rows. |
| `self_oop` | `boolean` | True when the dunker threw the lob to himself; false on every 2026-27 row. |
| `player_rotation` | `number` | nba.com's playerRotation, passed through: the dunker's body rotation in the air, in degrees per sdv-py's dunkscoreleaders docs (1.1-169.2 in 2026-27). |
| `player_lateral_speed` | `number` | nba.com's playerLateralSpeed, passed through: the dunker's sideways speed; unit not published (0.09-11.4 in 2026-27). |
| `ball_distance_traveled` | `number` | nba.com's ballDistanceTraveled, passed through: distance the ball moved during the dunk motion; unit not published (0-6.7 in 2026-27). |
| `ball_reach_back` | `number` | nba.com's ballReachBack, passed through: how far the dunker drew the ball back; unit not published (0-2.8; 0 on 2,320 of 3,226 2026-27 dunks). |
| `total_ball_acceleration` | `number` | nba.com's totalBallAcceleration, passed through: the ball's acceleration through the dunk; unit not published (0-2.3 in 2026-27). |
| `dunking_hand` | `string` | Hand that dunked: left, right or both. |
| `jumping_foot` | `string` | Takeoff foot: left, right or both. |
| `pass_length` | `number` | nba.com's passLength, passed through: length of the alley-oop pass (0-55.5 in 2026-27, consistent with feet); 0 on every dunk without a passer. |
| `catching_hand` | `string` | Hand that caught the pass or tip: left, right or both on alley-oop and tip-in dunks; an empty string on every other dunk. |
| `catch_distance` | `number` | nba.com's catchDistance, passed through: the dunker's distance at the catch (0-6.2 in 2026-27, consistent with feet); 0 unless alley_oop or tip_in. |
| `lateral_catch_distance` | `number` | nba.com's lateralCatchDistance, passed through: the sideways part of catch_distance (never larger than it); 0 unless alley_oop or tip_in. |
| `passer_id` | `string` | stats.nba.com person id of the alley-oop passer (Int64); null on every other dunk (nba.com's 0 is published as null). |
| `passer_name` | `string` | Alley-oop passer's display name; null when passer_id is null. |
| `passer_first_name` | `string` | Alley-oop passer's first name; null when passer_id is null. |
| `passer_last_name` | `string` | Alley-oop passer's last name; null when passer_id is null. |
| `pass_release_point` | `string` | Where the alley-oop pass left the passer's hand, as one "x,y,z" string ("354.306,-119.176,100.444"); unit not published; an empty string (not null) when there is no passer. |
| `shooter_id` | `string` | stats.nba.com person id of the player whose missed shot the dunk tipped in (Int64); null unless tip_in (nba.com's 0 is published as null). |
| `shooter_name` | `string` | Display name of the player whose miss was tipped in; null when shooter_id is null. |
| `shooter_first_name` | `string` | First name of the player whose miss was tipped in; null when shooter_id is null. |
| `shooter_last_name` | `string` | Last name of the player whose miss was tipped in; null when shooter_id is null. |
| `shot_release_point` | `string` | Where the tipped shot left the shooter's hand, as one "x,y,z" string; unit not published; an empty string (not null) unless tip_in. |
| `shot_length` | `number` | nba.com's shotLength, passed through: distance of the missed shot that was tipped in (up to 30.8 in 2026-27, consistent with feet); 0 unless tip_in. |
| `defensive_contest_level` | `number` | nba.com's defensiveContestLevel, passed through: how hard the dunk was contested (0-91.6 in 2026-27); it tracks defensive_contest_subscore closely (correlation 0.995). |
| `possible_attempted_charge` | `boolean` | True when nba.com flags that a defender may have tried to draw a charge (2 of 3,226 in 2026-27). |
| `video_available` | `boolean` | True when nba.com has a video clip of the dunk (3,218 of 3,226 in 2026-27). |

## `loadNbaStatsGameReportMoments`

Release: [nba_stats_game_report_moments](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_report_moments) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_report_moments/game_report_moments_{season + 1}.parquet`

:::caution[Coverage]
One row per defining moment (five per game, four on a few) in nba.com's Inside the Game postgame report (www.nba.com/inside-the-game/blueprint/\{game_id\}), parsed by sdv-py's parse_nba_game_report and published by hoopR-nba-stats-data stage 29. Reports exist from 2026-27 only, so the one asset is season 2027 (seasons=2026); every finished game is covered, preseason and the NBA Cup final included. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2026` for the 2026-27 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGameReportMoments({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_game_report_moments(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameReportMomentsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | stats.nba.com game id as the zero-padded 10-character String ("0022600001"); the reports cover preseason (001...), regular-season (002...) and NBA Cup final (006...) games. |
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `rank` | `number \| bigint` | Order of the moment in the report, 1-5 (four moments on 12 of 411 2026-27 games). |
| `guid` | `string` | nba.com's video id (UUID) of the moment's clip; unique per row. |
| `title` | `string` | Headline of the moment ("Saddiq Bey Finds the Mark from Three"). |
| `summary` | `string` | nba.com's generated one-sentence write-up of the play. |
| `category` | `string` | nba.com's label for the moment: Scoring (1,878 of 2,043 in 2026-27), Highlight, Momentum, Clutch, Defense, Creation or Milestone. |
| `event_num` | `number \| bigint` | stats.nba.com play-by-play event number of the moment's play within the game. |
| `player_id` | `string` | stats.nba.com person id of the moment's player (Int64). |
| `play_list_url` | `string` | HLS (.m3u8) master playlist URL of the clip on videos.nba.com. |
| `large_url` | `string` | MP4 URL of the clip's large rendition (1280x720). |
| `large_hls` | `string` | HLS (.m3u8) URL of the clip's large rendition (3500 kbps, 1280x720). |
| `large_thumbnail` | `string` | Thumbnail image (JPG) URL of the clip's large rendition. |
| `large_duration` | `number \| bigint` | Clip length in milliseconds (4,266-31,166 in 2026-27); the same value in all three renditions. |
| `medium_url` | `string` | MP4 URL of the clip's medium rendition (960x540). |
| `medium_hls` | `string` | HLS URL of the clip's medium rendition; an empty string on every 2026-27 row. |
| `medium_thumbnail` | `string` | Thumbnail image (JPG) URL of the clip's medium rendition. |
| `medium_duration` | `number \| bigint` | Clip length in milliseconds (4,266-31,166 in 2026-27); the same value in all three renditions. |
| `small_url` | `string` | MP4 URL of the clip's small rendition (320x180). |
| `small_hls` | `string` | HLS URL of the clip's small rendition; an empty string on every 2026-27 row. |
| `small_thumbnail` | `string` | Thumbnail image (JPG) URL of the clip's small rendition. |
| `small_duration` | `number \| bigint` | Clip length in milliseconds (4,266-31,166 in 2026-27); the same value in all three renditions. |

## `loadNbaStatsGameReportShots`

Release: [nba_stats_game_report_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_report_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_report_shots/game_report_shots_{season + 1}.parquet`

:::caution[Coverage]
One row per shot in nba.com's Inside the Game postgame report (its shot_difficulty module: every field-goal attempt, no qualifier), with the closest defender, tracking attributes and nba.com's expected FG%, parsed by sdv-py's parse_nba_game_report and published by hoopR-nba-stats-data stage 27. Reports exist from 2026-27 only (one asset, season 2027, seasons=2026), preseason and the NBA Cup final included; preseason games against non-NBA clubs carry non-NBA team and person ids (team 50015 = London Lions). Ten shots appear twice as identical rows in 2026-27. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2026` for the 2026-27 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGameReportShots({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_game_report_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameReportShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | stats.nba.com game id as the zero-padded 10-character String ("0022600001"); the reports cover preseason (001...), regular-season (002...) and NBA Cup final (006...) games. |
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `period` | `number \| bigint` | Period of the shot (1-4; 5 and up are overtimes). |
| `game_clock` | `string` | Game clock (time left in the period) at the shot, "M:SS". |
| `shot_clock` | `number` | Shot clock at the shot, in seconds (0-24). |
| `shot_type` | `string` | Point value of the attempt: 2pt or 3pt. |
| `home_score` | `number \| bigint` | Home team's score after the shot (a made shot is counted). |
| `away_score` | `number \| bigint` | Away team's score after the shot (a made shot is counted). |
| `shot_made` | `boolean` | True when the shot went in; equals shot_result == MADE on every row. |
| `featured` | `boolean` | nba.com's featured flag on the shot; true on every 2026-27 row. |
| `shooter_player_id` | `string` | stats.nba.com person id of the shooter (Int64); non-NBA ids appear for non-NBA clubs' players in preseason. |
| `shooter_first_name` | `string` | Shooter's first name. |
| `shooter_last_name` | `string` | Shooter's last name. |
| `shooter_name_i` | `string` | Shooter's first initial and last name ("S. Gilgeous-Alexander"). |
| `shooter_team_id` | `string` | stats.nba.com team id of the shooter's team (Int64; 50015 = London Lions in a 2026 preseason game). |
| `shooter_team_city` | `string` | City or region of the shooter's team ("Oklahoma City", "LA"). |
| `shooter_team_name` | `string` | Nickname of the shooter's team ("Thunder"). |
| `shooter_team_abbreviation` | `string` | Three-letter abbreviation of the shooter's team ("OKC"). |
| `defender_player_id` | `string` | stats.nba.com person id of the closest defender at the release (Int64); always on the other team. |
| `defender_first_name` | `string` | Closest defender's first name. |
| `defender_last_name` | `string` | Closest defender's last name. |
| `defender_name_i` | `string` | Closest defender's first initial and last name. |
| `defender_team_id` | `string` | stats.nba.com team id of the closest defender's team (Int64). |
| `defender_team_city` | `string` | City or region of the closest defender's team. |
| `defender_team_name` | `string` | Nickname of the closest defender's team. |
| `defender_team_abbreviation` | `string` | Three-letter abbreviation of the closest defender's team. |
| `contest_distance` | `number` | nba.com's attributes.contestDistance, passed through: distance from the closest defender to the shooter at the release; unit not published (median 34.9, max 749.5 in 2026-27). |
| `contest_height` | `number` | nba.com's attributes.contestHeight, passed through: height of the closest defender's contest at the release; unit not published (median 92.1, -1.1 to 131.5 in 2026-27). |
| `shot_vertical` | `number` | nba.com's attributes.shotVertical, passed through: the shooter's vertical rise on the shot; unit not published (0-40.9 in 2026-27, 0 on 1,249 shots). |
| `shooter_speed` | `number` | nba.com's attributes.shooterSpeed, passed through: the shooter's speed going into the shot; unit not published (median 2.8, max 23.8 in 2026-27). |
| `shot_distance` | `number` | nba.com's attributes.shotDistance, passed through: tracked distance of the shot from the basket (0-89.5 in 2026-27, consistent with feet). It does not always agree with shot_type (88 threes under 22 and 182 twos over 24 in 2026-27). |
| `release_time` | `number` | nba.com's attributes.releaseTime, passed through (0-1.0 in 2026-27, consistent with seconds); 0 on 42% of 2026-27 shots. |
| `shot_result` | `string` | Outcome of the shot as nba.com ships it: MADE or MISS. |
| `exp_fg_pct` | `number` | nba.com's expected field-goal percentage for the shot (0-1), from its shot quality model; compare with shot_made. |
| `ngss_event_id` | `string` | nba.com tracking (NGSS) event id of the shot within the game; 11 (game_id, ngss_event_id) pairs repeat in 2026-27, 10 of them identical duplicate rows. |
| `x` | `number` | Court x of the shot as the report ships it, in the report's own units (-250 to 250 in 2026-27). |
| `y` | `number` | Court y of the shot as the report ships it, in the report's own units (-52 to 759 in 2026-27). |

## `loadNbaStatsGameReportSpotlights`

Release: [nba_stats_game_report_spotlights](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_report_spotlights) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_report_spotlights/game_report_spotlights_{season + 1}.parquet`

:::caution[Coverage]
One row per game x spotlight module (gravity, leverage, defensive) x side in nba.com's Inside the Game postgame report: one spotlighted player per team per module, with only that module's columns filled. Parsed by sdv-py's parse_nba_game_report and published by hoopR-nba-stats-data stage 28; reports exist from 2026-27 only (one asset, season 2027, seasons=2026), preseason and the NBA Cup final included. 38 of 416 2026-27 games (preseason and regular season, plus the NBA Cup final) have no gravity rows. leverage_overall is on two scales: most rows are a tenth of the figure the write-up quotes, but 39 rows from 20 early-preseason games already carry the quoted figure (up to 6.78), and 40 other early-preseason leverage rows have no write-up to compare. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2026` for the 2026-27 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGameReportSpotlights({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_game_report_spotlights(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameReportSpotlightsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | stats.nba.com game id as the zero-padded 10-character String ("0022600001"); the reports cover preseason (001...), regular-season (002...) and NBA Cup final (006...) games. |
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `module` | `string` | Spotlight module of the row: gravity, leverage or defensive. Only that module's columns are filled; the others are null. |
| `side` | `string` | Side of the game of the spotlighted player's team: home or away. |
| `team_id` | `string` | stats.nba.com team id of the spotlighted player's team (Int64; the defender's team on defensive rows; 50015 = London Lions in a 2026 preseason game). |
| `player_id` | `string` | stats.nba.com person id of the spotlighted player (Int64); the defender on defensive rows. |
| `player_first_name` | `string` | Spotlighted player's first name. |
| `player_last_name` | `string` | Spotlighted player's last name. |
| `player_jersey` | `string` | Spotlighted player's jersey number as text; null on every defensive row and on 40 leverage rows. |
| `player_position` | `string` | Spotlighted player's listed position ("PG", "F-C"); null on every defensive row and on some gravity and leverage rows. |
| `summary` | `string` | nba.com's generated write-up of the spotlight; null on 40 leverage rows in 2026-27. |
| `gravity_overall` | `number` | Gravity rows: the player's average Gravity in the game, the defensive attention drawn beyond what nba.com's model expects (it matches the write-up's figure to one decimal on 752 of 756 2026-27 rows). |
| `gravity_on_ball_perimeter` | `number` | Gravity rows: Gravity drawn with the ball on the perimeter (more than 20 feet out, per sdv-py's game-report docs); can be negative. |
| `gravity_off_ball_perimeter` | `number` | Gravity rows: Gravity drawn without the ball on the perimeter (more than 20 feet out). |
| `gravity_on_ball_interior` | `number` | Gravity rows: Gravity drawn with the ball in the interior (inside 20 feet); can be negative. |
| `gravity_off_ball_interior` | `number` | Gravity rows: Gravity drawn without the ball in the interior (inside 20 feet); can be negative. |
| `gravity_frames_total` | `number \| bigint` | Gravity rows: tracking frames behind the player's gravity heat maps. |
| `gravity_frames_on_ball` | `number \| bigint` | Gravity rows: of gravity_frames_total, the frames with the player holding the ball. |
| `gravity_heat_maps` | `string` | Gravity rows: the report's heat maps as a JSON string (grid, shape, extent, vmax and encoding per map) as the page ships them. |
| `leverage_overall` | `number` | Leverage rows: the player's Total Leverage in the game (nba.com's model, unpublished formula). Most rows are a tenth of the figure the write-up quotes; 39 early-preseason rows are already on the quoted scale (up to 6.78). |
| `leverage_shooting` | `number` | Leverage rows: leverage credited to shooting. The five components need not sum to leverage_overall. |
| `leverage_creation` | `number` | Leverage rows: leverage credited to creation (self-created shots, assists and potential assists). |
| `leverage_on_ball_defense` | `number` | Leverage rows: leverage credited to on-ball defense; can be negative. |
| `leverage_rebounding` | `number` | Leverage rows: leverage credited to rebounding (0 or positive in 2026-27). |
| `leverage_turnovers` | `number` | Leverage rows: leverage credited to turnovers; 0 or negative (turnovers cost value). |
| `matchup_player_id` | `string` | Defensive rows: stats.nba.com person id of the opponent the spotlighted defender guarded (Int64). |
| `matchup_player_first_name` | `string` | Defensive rows: guarded opponent's first name. |
| `matchup_player_last_name` | `string` | Defensive rows: guarded opponent's last name. |
| `matchup_team_id` | `string` | Defensive rows: stats.nba.com team id of the guarded opponent's team (Int64); always the other team. |
| `matchup_time` | `string` | Defensive rows: tracked time the defender spent on that opponent, "M:SS". |
| `total_defense_time` | `string` | Defensive rows: the defender's total tracked defensive time in the game, "M:SS". |
| `matchup_player_points` | `number \| bigint` | Defensive rows: points the guarded opponent scored on field goals in the matchup. |
| `matchup_team_points` | `number \| bigint` | Defensive rows: points the opponent's team scored on field goals while the defender guarded that player. |
| `matchup_fgm` | `number \| bigint` | Defensive rows: guarded opponent's field goals made in the matchup. |
| `matchup_fga` | `number \| bigint` | Defensive rows: guarded opponent's field-goal attempts in the matchup (3 or more on every 2026-27 row). |
| `matchup_fg_pct` | `number` | Defensive rows: matchup_fgm / matchup_fga as a decimal (0-1). |
| `matchup_fg3m` | `number \| bigint` | Defensive rows: guarded opponent's three-pointers made in the matchup. |
| `matchup_fg3a` | `number \| bigint` | Defensive rows: guarded opponent's three-point attempts in the matchup. |
| `matchup_fg3_pct` | `number` | Defensive rows: matchup_fg3m / matchup_fg3a as a decimal (0-1). |
| `matchup_assists` | `number \| bigint` | Defensive rows: guarded opponent's assists in the matchup. |

## `loadNbaStatsHandleScores`

Release: [nba_stats_handle_scores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_handle_scores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_handle_scores/handle_scores_{season + 1}.parquet`

:::caution[Coverage]
One row per handle (a ball handler's possession segment) that stats.nba.com's handlescore endpoint serves, behind nba.com's Inside the Game handle score page; only handles scoring 60 or more are served. Built by hoopR-nba-stats-data stage 25, with the clip's VIDEO_DATA flattened into video_* columns. Assets exist for END years 2026-2027, so seasons 2025-2026 (2025-26 and 2026-27); nba.com serves no earlier season, and a season with no asset is skipped. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2025` for the 2025-26 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsHandleScores({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_handle_scores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsHandleScoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `season_type` | `string` | Season type of the capture as the raw store's slug: regular-season or playoffs (playin / ist if ever captured); the 2026-27 asset holds regular-season rows only so far. |
| `game_id` | `string` | stats.nba.com game id as the zero-padded 10-character String ("0022600001"); its third character is the season type (2 = regular season). |
| `game_date` | `Date` | Game date (calendar date, US Eastern), parsed from nba.com's M/D/YYYY string to a Date. |
| `home_team_id` | `string` | stats.nba.com team id of the home team (Int64). |
| `home_team_city` | `string` | City or region of the home team. |
| `home_team_name` | `string` | Nickname of the home team. |
| `home_team_abbreviation` | `string` | Three-letter abbreviation of the home team ("SAC"). |
| `away_team_id` | `string` | stats.nba.com team id of the away team (Int64). |
| `away_team_city` | `string` | City or region of the away team. |
| `away_team_name` | `string` | Nickname of the away team. |
| `away_team_abbreviation` | `string` | Three-letter abbreviation of the away team ("DET"). |
| `period` | `number \| bigint` | Period of the handle (1-4; 5 and up are overtimes). |
| `possession` | `number \| bigint` | nba.com's possession identifier within the game (an id, not a count: 5-1,055 in 2026-27). |
| `start_game_clock` | `string` | Game clock when the handle starts: "M:SS", or "SS.s" inside the last minute. |
| `end_game_clock` | `string` | Game clock when the handle ends: "M:SS", or "SS.s" inside the last minute. |
| `player_id` | `string` | stats.nba.com person id of the ball handler (Int64); joins player_id / person_id in the other nba_stats_* loaders. |
| `player_name` | `string` | Ball handler's display name. |
| `team_id` | `string` | stats.nba.com team id of the ball handler's team (Int64); always the home or the away team. |
| `team_city` | `string` | City or region of the ball handler's team. |
| `team_name` | `string` | Nickname of the ball handler's team. |
| `team_abbreviation` | `string` | Three-letter abbreviation of the ball handler's team ("OKC"). |
| `handle_score` | `number` | nba.com's handle score for the handle (unpublished formula); 60 or more on every row (60.0-80.7 in 2026-27). |
| `dribbles` | `number \| bigint` | Dribbles in the handle. |
| `through_legs_count` | `number \| bigint` | Between-the-legs dribbles in the handle. |
| `behind_back_count` | `number \| bigint` | Behind-the-back dribbles in the handle. |
| `hand_switch_count` | `number \| bigint` | Times the ball switched hands during the handle. |
| `total_maneuvers` | `number \| bigint` | Dribble moves nba.com counts as maneuvers in the handle; its own count, equal to through-legs + behind-back + spins on 563 of 693 2026-27 rows. |
| `spin_count` | `number \| bigint` | Spin moves in the handle. |
| `total_distance` | `number` | nba.com's TOTAL_DISTANCE, passed through: distance the ball handler traveled during the handle (23.7-187.4 in 2026-27, consistent with feet). |
| `max_speed` | `number` | nba.com's MAX_SPEED, passed through: the ball handler's top speed in the handle; unit not published (8.2-31.3 in 2026-27, plus one 571.39 tracking outlier). |
| `start_distance_to_basket` | `number` | Ball handler's distance from the basket when the handle starts (1.2-91.5 in 2026-27, consistent with feet on a 94-ft court). |
| `end_distance_to_basket` | `number` | Ball handler's distance from the basket when the handle ends (0.25-59.8 in 2026-27, consistent with feet). |
| `net_distance_change` | `number` | end_distance_to_basket minus start_distance_to_basket (exact on every 2026-27 row); negative = the handler moved toward the basket. |
| `avg_primary_defender_distance` | `number` | Mean distance of the primary defender during the handle (3.0-20.0 in 2026-27, consistent with feet). |
| `defender_on_ground` | `boolean` | True when nba.com flags that a defender ended up on the floor during the handle (16 of 693 in 2026-27). |
| `video_guid` | `string` | nba.com clip id (UUID) of the handle; unique per row. |
| `video_small_url` | `string` | MP4 URL of the clip's small rendition (320x180) on videos.nba.com. |
| `video_med_url` | `string` | MP4 URL of the clip's medium rendition. |
| `video_large_url` | `string` | MP4 URL of the clip's large rendition. |
| `video_duration` | `number \| bigint` | Clip length in milliseconds (7,741-29,763 in 2026-27). |
| `video_small_thumb` | `string` | Thumbnail image (JPG) URL of the clip's small rendition. |
| `video_med_thumb` | `string` | Thumbnail image (JPG) URL of the clip's medium rendition. |
| `video_large_thumb` | `string` | Thumbnail image (JPG) URL of the clip's large rendition. |
| `video_vtt` | `string` | WebVTT caption file URL of the clip. |
| `video_scc` | `string` | SCC caption file URL of the clip; an empty string on every 2026-27 row. |
| `video_srt` | `string` | SRT caption file URL of the clip. |
| `video_small_hls_url` | `string` | HLS (.m3u8) URL of the clip's small rendition. |
| `video_med_hls_url` | `string` | HLS (.m3u8) URL of the clip's medium rendition. |
| `video_large_hls_url` | `string` | HLS (.m3u8) URL of the clip's large rendition. |
| `video_playlist` | `string` | HLS (.m3u8) master playlist URL of the clip. |

## `loadNbaStatsShotQuality`

Release: [nba_stats_shot_quality](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_shot_quality) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_shot_quality/shot_quality_{season + 1}.parquet`

:::caution[Coverage]
One row per qualified shooter per season type from stats.nba.com's shotqualityleaders endpoint (nba.com's Inside the Game shot difficulty page), built by hoopR-nba-stats-data stage 21. The endpoint filters to qualified players server-side (134 players in the 2026-27 asset), so a missing player was below the bar, not untracked. Assets exist for END years 2026-2027, so seasons 2025-2026 (2025-26 and 2026-27); nba.com serves no earlier season, and a season with no asset is skipped. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2025` for the 2025-26 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsShotQuality({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_shot_quality(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsShotQualityRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `season_type` | `string` | Season type of the capture as the raw store's slug: regular-season or playoffs (playin / ist if ever captured); the 2026-27 asset holds regular-season rows only so far. |
| `player_id` | `string` | stats.nba.com person id of the shooter (Int64); joins player_id / person_id in the other nba_stats_* loaders. |
| `first_name` | `string` | Player's first name, as the nba.com feed spells it. |
| `last_name` | `string` | Player's last name, as the nba.com feed spells it. |
| `player_name` | `string` | Player's display name; first_name + " " + last_name on every row. |
| `jersey_num` | `string` | Player's jersey number as text. |
| `position` | `string` | Player's listed position ("G", "F-C"). |
| `team_id` | `string` | stats.nba.com team id of the player's team (Int64, e.g. 1610612737 = Atlanta Hawks). |
| `team_city` | `string` | City or region of the player's team. |
| `team_name` | `string` | Nickname of the player's team. |
| `team_abbreviation` | `string` | Three-letter abbreviation of the player's team ("ATL"). |
| `avg_shot_quality` | `number` | Mean shot quality (nba.com's modeled make probability of each shot, 0-1) over the player's field-goal attempts: the expected FG%. |
| `avg_made_shot_quality` | `number` | Mean shot quality (nba.com's modeled make probability, 0-1) of the player's made field goals. |
| `avg_missed_shot_quality` | `number` | Mean shot quality (nba.com's modeled make probability, 0-1) of the player's missed field goals. |
| `min_shot_quality_on_make` | `number` | Lowest shot quality (modeled make probability, 0-1) among the player's made field goals: the hardest make. |
| `avg_shot_quality_2pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's two-point attempts. |
| `avg_made_shot_quality_2pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's made two-point field goals. |
| `avg_missed_shot_quality_2pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's missed two-point field goals. |
| `avg_shot_quality_3pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's three-point attempts. 0 for a player with no three-point attempts. |
| `avg_made_shot_quality_3pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's made three-point field goals. |
| `avg_missed_shot_quality_3pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's missed three-point field goals. |
| `fg2m` | `number \| bigint` | Two-point field goals made in the season type. |
| `fg2m_rank` | `number \| bigint` | Rank of fg2m among the season type's rows (1 = the most). Correct on the 2026-27 rows, but the producer docs report nba.com filled the 2025-26 playoff rows with the fg2a rank (equal to fg2a_rank); rank fg2m yourself there. |
| `fg2a` | `number \| bigint` | Two-point field goals attempted in the season type. |
| `fg2a_rank` | `number \| bigint` | Rank of fg2a among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg3m` | `number \| bigint` | Three-point field goals made in the season type. |
| `fg3m_rank` | `number \| bigint` | Rank of fg3m among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg3a` | `number \| bigint` | Three-point field goals attempted in the season type (0 for a few players). |
| `fg3a_rank` | `number \| bigint` | Rank of fg3a among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fgm` | `number \| bigint` | Field goals made in the season type (fg2m + fg3m). |
| `fgm_rank` | `number \| bigint` | Rank of fgm among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fga` | `number \| bigint` | Field goals attempted in the season type (fg2a + fg3a); the endpoint lists only players above a server-side volume bar. |
| `fga_rank` | `number \| bigint` | Rank of fga among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg_pct` | `number` | Field-goal percentage, fgm / fga, as a decimal (0-1). |
| `fg_pct_above_expected` | `number` | fg_pct minus avg_shot_quality (to within 0.001): positive = the player made more than the shots' difficulty predicts. |
| `fg3_pct` | `number` | Three-point percentage, fg3m / fg3a, as a decimal (0-1); 0 when fg3a is 0. |
| `fg3_pct_above_expected` | `number` | fg3_pct minus avg_shot_quality_3pt (to within 0.001): three-point shooting above the threes' expected rate. |
| `avg_defensive_hand_height` | `number` | nba.com's AVGDEFENSIVEHANDHEIGHT, passed through: mean height of the closest defender's hand at the player's shots; unit not published (75.6-93.1 in 2026-27, consistent with inches). |
| `avg_defender_ball_distance` | `number` | nba.com's AVGDEFENDERBALLDISTANCE, passed through: mean distance from the closest defender to the ball at the player's shots; unit not published (32.5-67.5 in 2026-27). |
| `avg_shooter_speed` | `number` | nba.com's AVGSHOOTERSPEED, passed through: the shooter's mean speed at the shot; unit not published (2.8-8.6 in 2026-27). |
| `avg_rotation_degrees` | `number` | Mean shooter body rotation at the shot, in degrees. 0.0 on every 2025-26 and 2026-27 row: nba.com does not fill it, so avg_rotation_degrees_rank is 1 for everyone. |
| `avg_defender_pressure_score` | `number` | Mean defender pressure score on the player's attempts, nba.com's own composite (unpublished formula; 0.78-0.87 in 2026-27). |
| `avg_shot_quality_rank` | `number \| bigint` | Rank of avg_shot_quality among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_made_shot_quality_rank` | `number \| bigint` | Rank of avg_made_shot_quality among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_missed_shot_quality_rank` | `number \| bigint` | Rank of avg_missed_shot_quality among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `min_shot_quality_on_make_rank` | `number \| bigint` | Rank of min_shot_quality_on_make among the season type's rows (1 = the lowest value; tied values share a rank), as nba.com ranks it. |
| `avg_shot_quality_2pt_rank` | `number \| bigint` | Rank of avg_shot_quality_2pt among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_made_shot_quality_2pt_rank` | `number \| bigint` | Rank of avg_made_shot_quality_2pt among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_missed_shot_quality_2pt_rank` | `number \| bigint` | Rank of avg_missed_shot_quality_2pt among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_shot_quality_3pt_rank` | `number \| bigint` | Rank of avg_shot_quality_3pt among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_made_shot_quality_3pt_rank` | `number \| bigint` | Rank of avg_made_shot_quality_3pt among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_missed_shot_quality_3pt_rank` | `number \| bigint` | Rank of avg_missed_shot_quality_3pt among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg_pct_rank` | `number \| bigint` | Rank of fg_pct among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg_pct_above_expected_rank` | `number \| bigint` | Rank of fg_pct_above_expected among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg3_pct_rank` | `number \| bigint` | Rank of fg3_pct among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg3_pct_above_expected_rank` | `number \| bigint` | Rank of fg3_pct_above_expected among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_defensive_hand_height_rank` | `number \| bigint` | Rank of avg_defensive_hand_height among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_defender_ball_distance_rank` | `number \| bigint` | Rank of avg_defender_ball_distance among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_shooter_speed_rank` | `number \| bigint` | Rank of avg_shooter_speed among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `avg_rotation_degrees_rank` | `number \| bigint` | Rank of avg_rotation_degrees among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. 1 on every row while avg_rotation_degrees is all 0.0. |
| `avg_defender_pressure_score_rank` | `number \| bigint` | Rank of avg_defender_pressure_score among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |

## `loadNbaStatsTeamStrength`

Release: [nba_stats_team_strength](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_team_strength) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_team_strength/team_strength_{season + 1}.parquet`

:::caution[Coverage]
One row per (season, team), regular season only: possession-adjusted offensive, defensive and net ratings (a ridge regression with a home-court term), strength of schedule and of victory, pace and the four factors for and against, built by sportsdataverse.nba.nba_team_strength from the NBA Stats possessions and schedules. Every metric carries _rank (1 = best), _pct (percentile) and _n (its sample). season is the END year, so load_nba_stats_team_strength(2025) returns season 2026. The current season is as of the last nightly refresh.
:::

Pass the season's START year (e.g. `1996` for the 1996-97 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1996) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsTeamStrength({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_team_strength(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsTeamStrengthRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its ENDING year (2026 = 2025-26). |
| `team_id` | `string` | stats.nba.com team id (e.g. 1610612737 = Atlanta Hawks). |
| `games` | `number \| bigint` | Games with at least one possession in the season. |
| `wins` | `number \| bigint` | Games won. From the schedule's final scores, regular season only. |
| `losses` | `number \| bigint` | Games lost. From the schedule's final scores, regular season only; a game never played counts for neither side. |
| `poss` | `number \| bigint` | Possessions. The team's offensive possessions counted from the possession rows. |
| `opp_poss` | `number \| bigint` | Defensive possessions in the season (the opponents' offensive possessions). |
| `pts` | `number \| bigint` | Points scored by the team. Over its offensive possessions. |
| `opp_pts` | `number \| bigint` | Points scored by the opponent. Over the team's defensive possessions. |
| `adj_off_rtg` | `number` | Adjusted offensive rating: points per 100 possessions against an average defense on a neutral court. The ridge intercept plus the team's offense coefficient (points per 100 on each possession on offense, defense and home terms). |
| `adj_def_rtg` | `number` | Adjusted defensive rating: points allowed per 100 possessions against an average offense on a neutral court. The ridge intercept plus the team's defense coefficient; lower is better. |
| `adj_net_rtg` | `number` | Adjusted net rating: adj_off_rtg minus adj_def_rtg. |
| `sos` | `number` | Strength of schedule: the mean adj_net_rtg of the opponents of the team's completed games, one weight per game (an opponent met four times counts four times). |
| `sov` | `number` | Strength of victory: the mean adj_net_rtg of the opponents the team beat, one weight per win; null with no win. |
| `off_rtg` | `number` | Offensive rating: points scored per 100 offensive possessions. |
| `def_rtg` | `number` | Defensive rating: points allowed per 100 defensive possessions. |
| `net_rtg` | `number` | Net rating: off_rtg minus def_rtg. |
| `pace` | `number` | Possessions per 48 minutes, computed from the possessions and their game clock. |
| `efg_pct` | `number` | Effective field-goal percentage, (FGM + 0.5 * 3PM) / FGA, as a fraction. |
| `tov_pct` | `number` | Turnovers per offensive possession, as a fraction. |
| `orb_pct` | `number` | Offensive rebound rate: offensive rebounds over offensive-rebound chances (own OREB plus the defense's DREB), as a fraction. |
| `ft_rate` | `number` | Free-throw rate, FTA / FGA. |
| `opp_efg_pct` | `number` | Opponents' effective field-goal percentage, (FGM + 0.5 * 3PM) / FGA, as a fraction. |
| `opp_tov_pct` | `number` | Opponents' turnovers per possession (turnovers forced), as a fraction. |
| `opp_orb_pct` | `number` | Opponents' offensive rebound rate, as a fraction (one minus the team's defensive rebound rate). |
| `opp_ft_rate` | `number` | Opponents' free-throw rate, FTA / FGA. |
| `adj_off_rtg_rank` | `number` | Rank of adj_off_rtg within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season; null for a non-qualifier, a null value, or fewer than five qualifiers. |
| `adj_def_rtg_rank` | `number` | Rank of adj_def_rtg within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season; null for a non-qualifier, a null value, or fewer than five qualifiers. |
| `adj_net_rtg_rank` | `number` | Rank of adj_net_rtg within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season; null for a non-qualifier, a null value, or fewer than five qualifiers. |
| `sos_rank` | `number` | Rank of sos within the season (the highest value ranks 1; the hardest schedule ranks 1; ties average), among teams that played at least half the most games any team played in the season; null for a non-qualifier, a null value, or fewer than five qualifiers. |
| `sov_rank` | `number` | Rank of sov within the season (the highest value ranks 1; the strongest wins rank 1; ties average), among teams that played at least half the most games any team played in the season; null for a non-qualifier, a null value, or fewer than five qualifiers. |
| `off_rtg_rank` | `number` | Rank of off_rtg within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose off_rtg_n is at least 1,300 offensive possessions (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `def_rtg_rank` | `number` | Rank of def_rtg within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose def_rtg_n is at least 2,000 defensive possessions (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `net_rtg_rank` | `number` | Rank of net_rtg within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose net_rtg_n is at least 2,000 possessions (offense plus defense) (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `pace_rank` | `number` | Rank of pace within the season, 1 = fastest. Among teams with at least half the most games played and pace_n of at least 5. |
| `efg_pct_rank` | `number` | Rank of efg_pct within the season, 1 = best. Among teams with at least half the most games played and efg_pct_n of at least 1,200. |
| `tov_pct_rank` | `number` | Rank of tov_pct within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose tov_pct_n is at least 1,400 offensive possessions (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `orb_pct_rank` | `number` | Rank of orb_pct within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose orb_pct_n is at least 410 offensive-rebound chances (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `ft_rate_rank` | `number` | Rank of ft_rate within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose ft_rate_n is at least 1,300 field-goal attempts (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `opp_efg_pct_rank` | `number` | Rank of opp_efg_pct within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose opp_efg_pct_n is at least 1,900 opponent field-goal attempts (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `opp_tov_pct_rank` | `number` | Rank of opp_tov_pct within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose opp_tov_pct_n is at least 960 defensive possessions (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `opp_orb_pct_rank` | `number` | Rank of opp_orb_pct within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose opp_orb_pct_n is at least 1,200 opponent offensive-rebound chances (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `opp_ft_rate_rank` | `number` | Rank of opp_ft_rate within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose opp_ft_rate_n is at least 1,500 opponent field-goal attempts (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `adj_off_rtg_pct` | `number` | Percentile of adj_off_rtg within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `adj_def_rtg_pct` | `number` | Percentile of adj_def_rtg within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `adj_net_rtg_pct` | `number` | Percentile of adj_net_rtg within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `sos_pct` | `number` | Percentile of sos within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `sov_pct` | `number` | Percentile of sov within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `off_rtg_pct` | `number` | Percentile of off_rtg within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `def_rtg_pct` | `number` | Percentile of def_rtg within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `net_rtg_pct` | `number` | Percentile of net_rtg within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `pace_pct` | `number` | Percentile of pace within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `efg_pct_pct` | `number` | Percentile of efg_pct within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `tov_pct_pct` | `number` | Percentile of tov_pct within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `orb_pct_pct` | `number` | Percentile of orb_pct within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `ft_rate_pct` | `number` | Percentile of ft_rate within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `opp_efg_pct_pct` | `number` | Percentile of opp_efg_pct within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `opp_tov_pct_pct` | `number` | Percentile of opp_tov_pct within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `opp_orb_pct_pct` | `number` | Percentile of opp_orb_pct within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `opp_ft_rate_pct` | `number` | Percentile of opp_ft_rate within the season among the same qualified teams: 100 * (n + 1 - rank) / (n + 1), n the number ranked, so the best team is under 100 and nobody is 0; null when the rank is null. |
| `adj_off_rtg_n` | `number \| bigint` | Sample size of adj_off_rtg: the team's offensive possessions in the season. |
| `adj_def_rtg_n` | `number \| bigint` | Sample size of adj_def_rtg: the team's defensive possessions in the season. |
| `adj_net_rtg_n` | `number \| bigint` | Sample size of adj_net_rtg: the team's offensive plus defensive possessions in the season. |
| `sos_n` | `number \| bigint` | Sample size of sos: the completed games against a rated opponent. |
| `sov_n` | `number \| bigint` | Sample size of sov: the wins against a rated opponent. |
| `off_rtg_n` | `number \| bigint` | Sample size of off_rtg: the team's offensive possessions in the season. |
| `def_rtg_n` | `number \| bigint` | Sample size of def_rtg: the team's defensive possessions in the season. |
| `net_rtg_n` | `number \| bigint` | Sample size of net_rtg: the team's offensive plus defensive possessions in the season. |
| `pace_n` | `number \| bigint` | Sample size of pace: the game clock the season's possessions used, in regulation games (48 minutes, 40 in the WNBA and college), rounded: about the games played, overtime adding a little. |
| `efg_pct_n` | `number \| bigint` | Sample size of efg_pct: the team's field-goal attempts in the season. |
| `tov_pct_n` | `number \| bigint` | Sample size of tov_pct: the team's offensive possessions in the season. |
| `orb_pct_n` | `number \| bigint` | Sample size of orb_pct: the team's offensive-rebound chances in the season. |
| `ft_rate_n` | `number \| bigint` | Sample size of ft_rate: the team's field-goal attempts in the season. |
| `opp_efg_pct_n` | `number \| bigint` | Sample size of opp_efg_pct: the opponents' field-goal attempts in the season. |
| `opp_tov_pct_n` | `number \| bigint` | Sample size of opp_tov_pct: the team's defensive possessions in the season. |
| `opp_orb_pct_n` | `number \| bigint` | Sample size of opp_orb_pct: the opponents' offensive-rebound chances in the season. |
| `opp_ft_rate_n` | `number \| bigint` | Sample size of opp_ft_rate: the opponents' field-goal attempts in the season. |

## `loadNbaStatsZoneDefense`

Release: [nba_stats_zone_defense](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_zone_defense) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_zone_defense/zone_defense_{season + 1}.parquet`

:::caution[Coverage]
One row per team per season type per type (defense = the team playing zone, offense = the team facing one) from stats.nba.com's zonedefenseteamleaders endpoint (nba.com's Inside the Game team zone defense page), built by hoopR-nba-stats-data stage 24; every participating team is listed (30 per type in the regular season). Ranks are within season type and type, 1 = the highest value even for turnover rates and points per possession. Assets exist for END years 2026-2027, so seasons 2025-2026; nba.com serves no earlier season, and a season with no asset is skipped. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2025` for the 2025-26 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsZoneDefense({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_zone_defense(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsZoneDefenseRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `season_type` | `string` | Season type of the capture as the raw store's slug: regular-season or playoffs (playin / ist if ever captured); the 2026-27 asset holds regular-season rows only so far. |
| `type` | `string` | Which side the row measures: defense = the team playing zone on its defensive possessions; offense = the team on offense against opponents' zones. Each team has one row per type per season type. |
| `team_id` | `string` | stats.nba.com team id (Int64, e.g. 1610612737 = Atlanta Hawks). |
| `team_city` | `string` | Team city or region ("Atlanta", "LA"). |
| `team_name` | `string` | Team nickname ("Hawks"). |
| `team_abbreviation` | `string` | Three-letter team abbreviation ("ATL"). |
| `gp` | `number \| bigint` | Games the team played in the season type. |
| `poss` | `number \| bigint` | Total possessions in the sample: the team's defensive possessions when type is defense, its offensive possessions when offense. |
| `poss_zone` | `number \| bigint` | Possessions with a zone defense on the floor: the team's own zone when type is defense, opponents' zones when offense. |
| `pct_poss_zone` | `number` | poss_zone / poss as a decimal (0.003-0.082 in 2026-27). |
| `poss_zone_pts` | `number \| bigint` | Points scored on the zone possessions. |
| `pts_per_poss_zone` | `number` | Points per zone possession, poss_zone_pts / poss_zone. |
| `pct_fga_2pt_zone` | `number` | Two-point field-goal attempts as a share of zone possessions, as a decimal; with the three-point share and the turnover share it sums to less than 1. |
| `pct_fga_3pt_zone` | `number` | Three-point field-goal attempts as a share of zone possessions, as a decimal. |
| `pct_tov_zone` | `number` | Turnovers per zone possession, as a decimal. |
| `dreb_pct_zone` | `number` | Defensive rebound percentage on zone possessions, as a decimal (1 - oreb_pct_zone on every 2026-27 row). |
| `oreb_pct_zone` | `number` | Offensive rebound percentage on zone possessions, as a decimal. |
| `fg_pct_zone` | `number` | Field-goal percentage on zone possessions, as a decimal. |
| `fg3_pct_zone` | `number` | Three-point percentage on zone possessions, as a decimal. |
| `pct_poss_no_zone` | `number` | Share of possessions with no zone on the floor, as a decimal (1 - pct_poss_zone). |
| `pts_per_poss_no_zone` | `number` | Points per no-zone (man-to-man or other) possession. |
| `pct_fga_2pt_no_zone` | `number` | Two-point field-goal attempts as a share of no-zone (man-to-man or other) possessions, as a decimal; with the three-point share and the turnover share it sums to less than 1. |
| `pct_fga_3pt_no_zone` | `number` | Three-point field-goal attempts as a share of no-zone (man-to-man or other) possessions, as a decimal. |
| `pct_tov_no_zone` | `number` | Turnovers per no-zone (man-to-man or other) possession, as a decimal. |
| `dreb_pct_no_zone` | `number` | Defensive rebound percentage on no-zone (man-to-man or other) possessions, as a decimal (1 - oreb_pct_no_zone on every 2026-27 row). |
| `oreb_pct_no_zone` | `number` | Offensive rebound percentage on no-zone (man-to-man or other) possessions, as a decimal. |
| `fg_pct_no_zone` | `number` | Field-goal percentage on no-zone (man-to-man or other) possessions, as a decimal. |
| `fg3_pct_no_zone` | `number` | Three-point percentage on no-zone (man-to-man or other) possessions, as a decimal. |
| `gp_rank` | `number \| bigint` | Rank of gp among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pct_poss_zone_rank` | `number \| bigint` | Rank of pct_poss_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pts_per_poss_zone_rank` | `number \| bigint` | Rank of pts_per_poss_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pct_fga_2pt_zone_rank` | `number \| bigint` | Rank of pct_fga_2pt_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pct_fga_3pt_zone_rank` | `number \| bigint` | Rank of pct_fga_3pt_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pct_tov_zone_rank` | `number \| bigint` | Rank of pct_tov_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `dreb_pct_zone_rank` | `number \| bigint` | Rank of dreb_pct_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `oreb_pct_zone_rank` | `number \| bigint` | Rank of oreb_pct_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg_pct_zone_rank` | `number \| bigint` | Rank of fg_pct_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg3_pct_zone_rank` | `number \| bigint` | Rank of fg3_pct_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pct_poss_no_zone_rank` | `number \| bigint` | Rank of pct_poss_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pts_per_poss_no_zone_rank` | `number \| bigint` | Rank of pts_per_poss_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pct_fga_2pt_no_zone_rank` | `number \| bigint` | Rank of pct_fga_2pt_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pct_fga_3pt_no_zone_rank` | `number \| bigint` | Rank of pct_fga_3pt_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `pct_tov_no_zone_rank` | `number \| bigint` | Rank of pct_tov_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `dreb_pct_no_zone_rank` | `number \| bigint` | Rank of dreb_pct_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `oreb_pct_no_zone_rank` | `number \| bigint` | Rank of oreb_pct_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg_pct_no_zone_rank` | `number \| bigint` | Rank of fg_pct_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg3_pct_no_zone_rank` | `number \| bigint` | Rank of fg3_pct_no_zone among the rows of the same season type and type (1 = the highest value; tied values share a rank), as nba.com ranks it. |

## `loadNbaOdds`

Release: [yahoo_nba_odds](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/yahoo_nba_odds) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/yahoo_nba_odds/odds_{season + 1}.parquet`

:::caution[Coverage]
Yahoo's NBA betting lines as captured daily: one row per (snapshot day, game, bet, option), covering money lines, spreads and totals with the share of wagers on each side where Yahoo gives it. An open bet repeats on every as_of_date. Files are named by the season's END year while the season column keeps Yahoo's START year, so seasons=2026 reads odds_2027.parquet and returns season 2026 (the 2026-27 season). Snapshots start on December 16, 2026 and are only added to, so 2026 is the first season.
:::

Pass the season's START year (e.g. `2026` for the 2026-27 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaOdds({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_odds(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaOddsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). An open bet repeats on every snapshot, so filter to one as_of_date before counting. |
| `league` | `string` | League code ("nba" on every row). |
| `yahoo_game_id` | `string` | Yahoo game id, "nba.g." and a number ("nba.g.2026121602"). |
| `game_status` | `string` | Yahoo's status of the game at the snapshot: PREGAME or FINAL. |
| `start_time` | `Date` | Scheduled start of the game, in UTC (Datetime). |
| `season` | `number \| bigint` | Season of the game as Yahoo keys it (Int64): its START year, 2026 for the 2026-27 season, equal to the loader's seasons argument. The file name and most other NBA tables use the END year. |
| `yahoo_home_team_id` | `string` | Yahoo team id of the home team ("nba.t.2"). |
| `yahoo_away_team_id` | `string` | Yahoo team id of the away team ("nba.t.13"). |
| `espn_home_team_id` | `string` | ESPN team id of the home team (Int64), from the number in Yahoo's id: the two sources number the teams alike. |
| `espn_away_team_id` | `string` | ESPN team id of the away team (Int64), from the number in Yahoo's id: the two sources number the teams alike. |
| `bet_id` | `string` | Yahoo id of the bet (Int64); a bet holds two options. |
| `bet_type` | `string` | MONEY_LINE, SPREAD or OVER_UNDER. |
| `bet_status` | `string` | AVAILABLE while the bet is offered, CLOSED after. |
| `bet_event_state` | `string` | Whether the bet is on the game before it starts (PREGAME) or while it is played (LIVE). |
| `provider` | `string` | Source of the price as Yahoo names it ("ACTION_NETWORK"). |
| `option_id` | `string` | Yahoo id of the option within the bet (Int64); with as_of_date, yahoo_game_id and bet_id it keys the row. |
| `option_name` | `string` | The option as Yahoo writes it: the team, with its points in a spread, or the over or under and its total. |
| `yahoo_option_team_id` | `string` | Yahoo team id the option is on; null in an OVER_UNDER bet. |
| `espn_option_team_id` | `string` | ESPN team id the option is on (Int64); null in an OVER_UNDER bet. |
| `option_key` | `string` | "over" or "under" in an OVER_UNDER bet, "points" in a SPREAD; null in a MONEY_LINE. |
| `option_value` | `number` | Points of a SPREAD option (negative for the favorite) or the total of an OVER_UNDER; null in a MONEY_LINE. |
| `odds_american` | `number \| bigint` | American price of the option (Int64). |
| `odds_decimal` | `number` | Decimal price of the option: what a stake of 1 returns, stake included. |
| `wager_percentage` | `number` | Share of the wagers on this option, 0 to 100, the two options of a bet adding to 100; null on many bets. |

## `loadNbaStatsGravity`

Release: [nba_stats_gravity](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_gravity) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_gravity/gravity_{season + 1}.parquet`

:::caution[Coverage]
One row per qualified player per season type from stats.nba.com's gravityleaders endpoint: how much defensive attention the player draws on and off the ball, on the perimeter and inside. Built by hoopR-nba-stats-data. The endpoint filters to qualified players server-side (55 games and 8.4 minutes a game for the full 2025-26 season, 234 players), so a missing player was below the bar. Files carry the season's END year, so seasons=2025 returns season 2026 (2025-26); nba.com serves no earlier season, and a season with no asset is skipped. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2025` for the 2025-26 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGravity({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_gravity(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGravityRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `season_type` | `string` | Season type of the capture as the raw store's slug: regular-season or playoffs. |
| `player_id` | `string` | stats.nba.com person id of the player (Int64); joins player_id / person_id in the other nba_stats_* loaders. |
| `first_name` | `string` | Player's first name, as the nba.com feed spells it. |
| `last_name` | `string` | Player's last name, as the nba.com feed spells it. |
| `jersey_num` | `string` | Player's jersey number. |
| `team_id` | `string` | stats.nba.com team id of the player's team (Int64, e.g. 1610612737 = Atlanta Hawks). |
| `team_abbreviation` | `string` | Three-letter abbreviation of the player's team ("ATL"). |
| `team_name` | `string` | Nickname of the player's team. |
| `team_city` | `string` | City or region of the player's team. |
| `frames` | `number \| bigint` | Tracking frames counted for the player; the four ``*frames`` columns below sum to it. |
| `gravity_score` | `number` | Gravity score: nba.com's model of how much defensive attention the player draws (higher = pulls defenders toward them; can be negative). Unpublished formula. |
| `avg_gravity_score` | `number` | nba.com's averaged gravity score, a second aggregation of the same measure; its weighting is not published. |
| `on_ball_perimeter_frames` | `number \| bigint` | Tracking frames with the player with the ball on the perimeter. |
| `on_ball_perimeter_gravity_score` | `number` | Gravity score on the frames with the player with the ball on the perimeter. |
| `avg_on_ball_perimeter_gravity_score` | `number` | Averaged gravity score on the frames with the player with the ball on the perimeter (as ``avg_gravity_score``). |
| `off_ball_perimeter_frames` | `number \| bigint` | Tracking frames with the player off the ball on the perimeter. |
| `off_ball_perimeter_gravity_score` | `number` | Gravity score on the frames with the player off the ball on the perimeter. |
| `avg_off_ball_perimeter_gravity_score` | `number` | Averaged gravity score on the frames with the player off the ball on the perimeter (as ``avg_gravity_score``). |
| `on_ball_interior_frames` | `number \| bigint` | Tracking frames with the player with the ball in the interior. |
| `on_ball_interior_gravity_score` | `number` | Gravity score on the frames with the player with the ball in the interior. |
| `avg_on_ball_interior_gravity_score` | `number` | Averaged gravity score on the frames with the player with the ball in the interior (as ``avg_gravity_score``). |
| `off_ball_interior_frames` | `number \| bigint` | Tracking frames with the player off the ball in the interior. |
| `off_ball_interior_gravity_score` | `number` | Gravity score on the frames with the player off the ball in the interior. |
| `avg_off_ball_interior_gravity_score` | `number` | Averaged gravity score on the frames with the player off the ball in the interior (as ``avg_gravity_score``). |
| `games_played` | `number \| bigint` | Games played in the season type (Int64). |
| `minutes` | `number` | Minutes per game, as decimal minutes (e.g. ``33.3``), not MM:SS. |
| `pts` | `number` | Points per game. |
| `reb` | `number` | Rebounds per game. |
| `ast` | `number` | Assists per game. |

## `loadNbaStatsLeverage`

Release: [nba_stats_leverage](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_leverage) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_leverage/leverage_{season + 1}.parquet`

:::caution[Coverage]
One row per qualified player per season type from stats.nba.com's leverageleaders endpoint: modeled offensive and defensive impact with its shooting, turnover, rebounding, creation and on-ball defense parts. Built by hoopR-nba-stats-data. The endpoint filters to qualified players server-side (57 games and 8.5 minutes a game for the full 2025-26 season), so a missing player was below the bar. Files carry the season's END year, so seasons=2025 returns season 2026 (2025-26); nba.com serves no earlier season, and a season with no asset is skipped. The WNBA has no such table. Ids are returned as published (no casts).
:::

Pass the season's START year (e.g. `2025` for the 2025-26 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsLeverage({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_leverage(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsLeverageRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its END year (2027 = the 2026-27 season), matching the asset filename; the loader's seasons argument is the START year, so seasons=2026 returns season 2027 (Int64). |
| `season_type` | `string` | Season type of the capture as the raw store's slug: regular-season or playoffs. |
| `player_id` | `string` | stats.nba.com person id of the player (Int64); joins player_id / person_id in the other nba_stats_* loaders. |
| `first_name` | `string` | Player's first name, as the nba.com feed spells it. |
| `last_name` | `string` | Player's last name, as the nba.com feed spells it. |
| `team_id` | `string` | stats.nba.com team id of the player's team (Int64, e.g. 1610612737 = Atlanta Hawks). |
| `team_abbreviation` | `string` | Three-letter abbreviation of the player's team ("ATL"). |
| `team_name` | `string` | Nickname of the player's team. |
| `team_city` | `string` | City or region of the player's team. |
| `offense` | `number` | Offensive leverage: nba.com's modeled offensive impact (unpublished formula). Not the sum of the four offensive components. |
| `defense` | `number` | Defensive leverage: nba.com's modeled defensive impact (unpublished formula). |
| `full` | `number` | Full leverage: offense + defense (to rounding, within 0.0004). |
| `shooting` | `number` | Shooting component of offensive leverage. |
| `turnovers` | `number` | Turnover component of offensive leverage; zero or negative, because turnovers cost value. |
| `rebounds` | `number` | Rebounding component of leverage; positive. |
| `creation` | `number` | Shot-creation component of offensive leverage. |
| `on_ball_def` | `number` | On-ball defense component of defensive leverage. |
| `games_played` | `number \| bigint` | Games played in the season type (Int64). |
| `minutes` | `number` | Minutes per game, as decimal minutes (e.g. ``33.3``), not MM:SS. |
| `pts` | `number` | Points per game. |
| `reb` | `number` | Rebounds per game. |
| `ast` | `number` | Assists per game. |

## `loadNbaOfficialSeasons`

Release: [espn_nba_official_seasons](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_official_seasons) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_official_seasons/official_seasons_{season}.parquet`

:::caution[Coverage]
One row per official and NBA season: how the regular-season games they worked were played (fouls, free throws, pace, home results), built by sportsdataverse.nba.nba_official_seasons. It describes the games, not the official's calls, and the officials of a game share its numbers. ESPN names the officials without an id, so official_id is null: match seasons on official_name. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2000) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaOfficialSeasons({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_official_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaOfficialSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season, named by the year it ends (the WNBA season is its calendar year). |
| `official_id` | `string` | ESPN official id where the officials release carries one (WNBA, WBB); null where it has names only (NBA, MBB). |
| `official_name` | `string` | Official's name, whitespace-normalized; the key when official_id is null. |
| `games` | `number \| bigint` | Completed games of the season type the officials table lists the official on. |
| `fouls_per_game` | `number` | Both teams' fouls per game (ESPN team box fouls), over fouls_per_game_n games. |
| `fouls_per_game_n` | `number \| bigint` | Games with a two-team box behind fouls_per_game. |
| `fta_per_game` | `number` | Both teams' free-throw attempts per game, over fta_per_game_n games. |
| `fta_per_game_n` | `number \| bigint` | Games with a two-team box behind fta_per_game. |
| `pace` | `number` | Possessions (FGA - ORB + TOV + 0.44 FTA, averaged over the two teams) per regulation length (48 minutes NBA, 40 otherwise), over the games' minutes including overtime. |
| `pace_n` | `number \| bigint` | Games with a box possession estimate and a known last period behind pace. |
| `home_win_pct` | `number` | Share of the official's non-neutral-site games with a recorded winner that the home team won. |
| `home_win_pct_n` | `number \| bigint` | Non-neutral-site games with a recorded home winner behind home_win_pct. |
| `home_minus_away_fouls` | `number` | Home team's fouls minus the away team's, per non-neutral-site game. |
| `home_minus_away_fouls_n` | `number \| bigint` | Non-neutral-site games with a two-team box behind home_minus_away_fouls. |

## `loadNbaGameTeamSplits`

Release: [espn_nba_game_team_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_game_team_splits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_game_team_splits/game_team_splits_{season}.parquet`

:::caution[Coverage]
One row per team and NBA game, built from ESPN's play-by-play by sportsdataverse.nba.team_game_splits: transition and half court, second chances, points off turnovers, shot zones and scoring runs. A game ESPN has no plays for has no row, and seasons before 2007 are not published because their plays miss too much of the scoring. 2016 is left out too: ESPN's plays lack about one basket per team-game that season. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2007) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaGameTeamSplits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_game_team_splits(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGameTeamSplitsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | ESPN game id, the join key to the play-by-play and box-score frames. |
| `season` | `number` | Season, named by the year it ends (the WNBA season is its calendar year). |
| `team_id` | `string` | ESPN team id, the join key to the team box score. |
| `points` | `number \| bigint` | Every point the team scored, from the play-by-play's running score (the score so far in a live game). |
| `possessions` | `number \| bigint` | Counted possessions: runs of one offense in the play-by-play (a field-goal attempt, a non-technical free throw, a turnover or a rebound names the offense); about 3% below the box estimate in the pros. |
| `ppp` | `number` | Points per possession, points / possessions (ORtg / 100); null with no possessions. |
| `non_possession_points` | `number \| bigint` | Points scored while the opponent had the ball (technical free throws), so the split families add up to points minus this. |
| `avg_possession_seconds` | `number` | Mean game clock from the change of possession to the possession's last event. |
| `transition_poss` | `number \| bigint` | Count of transition possessions: a live start (after a made shot, a defensive rebound or a steal; not a period's first) with the first field-goal attempt within 8 seconds (pros) or 10 (college) of the change of possession and no timeout between. |
| `transition_pts` | `number \| bigint` | Points scored on the transition possessions. |
| `transition_ppp` | `number` | Points per transition possession; null with none. |
| `half_court_poss` | `number \| bigint` | Count of half-court possessions: every possession that is not transition. |
| `half_court_pts` | `number \| bigint` | Points scored on the half-court possessions. |
| `half_court_ppp` | `number` | Points per half-court possession; null with none. |
| `second_chance_poss` | `number \| bigint` | Count of second-chance possessions: those with an offensive rebound (not the dead-ball one between two free throws of a trip, after a technical free throw, or with no time left). |
| `second_chance_pts` | `number \| bigint` | Points scored on the second-chance possessions. |
| `second_chance_ppp` | `number` | Points per second-chance possession; null with none. |
| `first_chance_poss` | `number \| bigint` | Count of first-chance possessions: those with no offensive rebound. |
| `first_chance_pts` | `number \| bigint` | Points scored on the first-chance possessions. |
| `first_chance_ppp` | `number` | Points per first-chance possession; null with none. |
| `tov` | `number \| bigint` | Turnovers counted from the plays (team turnovers included). |
| `live_tov` | `number \| bigint` | Live-ball turnovers: those with a steal credited (the steal in the turnover text, or college's own Steal play next to it). |
| `dead_tov` | `number \| bigint` | Dead-ball turnovers: tov - live_tov. |
| `tov_pct` | `number` | Turnovers per counted possession; null with no possessions. |
| `pts_off_live_tov` | `number \| bigint` | Points the team scored on possessions that started from the opponent's live-ball turnovers. |
| `pts_off_dead_tov` | `number \| bigint` | Points the team scored on possessions that started from the opponent's dead-ball turnovers. |
| `fga` | `number \| bigint` | Field-goal attempts on the plays. |
| `fgm` | `number \| bigint` | Field goals made on the plays. |
| `rim_fga` | `number \| bigint` | Attempts: twos under 4 feet from the rim (play coordinates). |
| `rim_fgm` | `number \| bigint` | Makes: twos under 4 feet from the rim (play coordinates). |
| `rim_fg_pct` | `number` | Field-goal percentage: twos under 4 feet from the rim (play coordinates); null with no attempts. |
| `mid_fga` | `number \| bigint` | Attempts: located twos 4 feet or more from the rim. |
| `mid_fgm` | `number \| bigint` | Makes: located twos 4 feet or more from the rim. |
| `mid_fg_pct` | `number` | Field-goal percentage: located twos 4 feet or more from the rim; null with no attempts. |
| `fg2_unlocated_fga` | `number \| bigint` | Attempts: twos without a play location. |
| `fg2_unlocated_fgm` | `number \| bigint` | Makes: twos without a play location. |
| `fg2_unlocated_fg_pct` | `number` | Field-goal percentage: twos without a play location; null with no attempts. |
| `fg3_fga` | `number \| bigint` | Attempts: threes. |
| `fg3_fgm` | `number \| bigint` | Makes: threes (three-point field goals made). |
| `fg3_fg_pct` | `number` | Field-goal percentage: threes; null with no attempts. |
| `corner3_fga` | `number \| bigint` | Attempts: located threes at or below 8.75 feet above the rim line (y_legacy 87.5). |
| `corner3_fgm` | `number \| bigint` | Makes: located threes at or below 8.75 feet above the rim line (y_legacy 87.5). |
| `corner3_fg_pct` | `number` | Field-goal percentage: located threes at or below 8.75 feet above the rim line (y_legacy 87.5); null with no attempts. |
| `above_break3_fga` | `number \| bigint` | Attempts: located threes above the break. |
| `above_break3_fgm` | `number \| bigint` | Makes: located threes above the break. |
| `above_break3_fg_pct` | `number` | Field-goal percentage: located threes above the break; null with no attempts. |
| `fg3_unlocated_fga` | `number \| bigint` | Attempts: threes without a play location. |
| `fg3_unlocated_fgm` | `number \| bigint` | Makes: threes without a play location. |
| `fg3_unlocated_fg_pct` | `number` | Field-goal percentage: threes without a play location; null with no attempts. |
| `layup_dunk_fga` | `number \| bigint` | Attempts: shots whose play type names a layup or a dunk. |
| `layup_dunk_fgm` | `number \| bigint` | Makes: shots whose play type names a layup or a dunk. |
| `layup_dunk_fg_pct` | `number` | Field-goal percentage: shots whose play type names a layup or a dunk; null with no attempts. |
| `rim_rate` | `number` | Share of field-goal attempts at the rim, rim_fga / fga. |
| `fg3a_rate` | `number` | Share of field-goal attempts from three, fg3_fga / fga. |
| `avg_fg2_distance` | `number` | Mean distance in feet of the located two-point attempts. |
| `assisted_fgm` | `number \| bigint` | Made field goals whose play text credits an assist. |
| `assisted_share` | `number` | Share of made field goals that were assisted, assisted_fgm / fgm. |
| `fta` | `number \| bigint` | Free-throw attempts on the plays (technicals included). |
| `ftm` | `number \| bigint` | Free throws made on the plays. |
| `ft_rate` | `number` | Free-throw rate, fta / fga. |
| `bench_points` | `number \| bigint` | Points by players the box does not mark as starters; null without a starter flag. |
| `largest_lead` | `number \| bigint` | The team's biggest lead in points (0 if never ahead). |
| `max_run` | `number \| bigint` | The team's biggest unanswered scoring run in points. |
| `sc_poss` | `number \| bigint` | Possessions with an offensive rebound (equals team_game_splits' second_chance_poss). |
| `sc_fga` | `number \| bigint` | Second-chance field-goal attempts: the offense's attempts after its first offensive rebound of the possession (a missed end-of-period heave left out, as the box leaves it out). |
| `sc_fgm` | `number \| bigint` | Second-chance field goals made. |
| `sc_fg3a` | `number \| bigint` | Second-chance three-point attempts. |
| `sc_fg3m` | `number \| bigint` | Second-chance threes made. |
| `sc_fta` | `number \| bigint` | Second-chance free-throw attempts (the offense's technical free throws in the window included). |
| `sc_ftm` | `number \| bigint` | Second-chance free throws made. |
| `sc_fg_pts` | `number \| bigint` | Second-chance field-goal points: 2 * sc_fgm + sc_fg3m. |
| `sc_ft_pts` | `number \| bigint` | Second-chance free-throw points: sc_ftm. |
| `sc_pts` | `number \| bigint` | Second-chance points from the running score: the rise of the offense's highest score so far on each play after its first offensive rebound, to the end of the possession. The basketball game story's second_chance_points. |
| `sc_ast` | `number \| bigint` | Assisted second-chance field goals (the make's text credits an assist and names the passer, athlete_id_2); a player's are the passes the player made. |
| `sc_pts_unattributed` | `number \| bigint` | sc_pts - sc_fg_pts - sc_ft_pts: 0 unless the feed's running score and its plays disagree (a stale or corrected score row). |
| `sc_fg_pct` | `number` | sc_fgm / sc_fga; null without an attempt. |
| `sc_fg3_pct` | `number` | sc_fg3m / sc_fg3a; null without an attempt. |
| `sc_ft_pct` | `number` | sc_ftm / sc_fta; null without an attempt. |
| `sc_ppp` | `number` | Second-chance points per second-chance possession, sc_pts / sc_poss; null without one. |
| `opp_sc_poss` | `number \| bigint` | The opponent's sc_poss. |
| `opp_sc_fga` | `number \| bigint` | The opponent's sc_fga. |
| `opp_sc_fgm` | `number \| bigint` | The opponent's sc_fgm. |
| `opp_sc_fg3a` | `number \| bigint` | The opponent's sc_fg3a. |
| `opp_sc_fg3m` | `number \| bigint` | The opponent's sc_fg3m. |
| `opp_sc_fta` | `number \| bigint` | The opponent's sc_fta. |
| `opp_sc_ftm` | `number \| bigint` | The opponent's sc_ftm. |
| `opp_sc_fg_pts` | `number \| bigint` | The opponent's sc_fg_pts. |
| `opp_sc_ft_pts` | `number \| bigint` | The opponent's sc_ft_pts. |
| `opp_sc_pts` | `number \| bigint` | The opponent's sc_pts. |
| `opp_sc_ast` | `number \| bigint` | The opponent's sc_ast. |
| `opp_sc_fg_pct` | `number` | The opponent's sc_fg_pct. |
| `opp_sc_ppp` | `number` | The opponent's sc_ppp. |

## `loadNbaGamePlayerSplits`

Release: [espn_nba_game_player_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_game_player_splits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_game_player_splits/game_player_splits_{season}.parquet`

:::caution[Coverage]
One row per player and NBA game, built from ESPN's play-by-play by sportsdataverse.nba.player_game_splits: shots by zone, how many were assisted, second-chance and transition scoring, and rates per 100 possessions. A game without plays or without a box score has no row, and seasons before 2007 are not published because their plays miss too much of the scoring. 2016 is left out too: ESPN's plays lack about one basket per team-game that season. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2007) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaGamePlayerSplits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_game_player_splits(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGamePlayerSplitsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | ESPN game id, the join key to the play-by-play and box-score frames. |
| `season` | `number` | Season, named by the year it ends (the WNBA season is its calendar year). |
| `athlete_id` | `string` | ESPN athlete id, the join key to the player box score. |
| `team_id` | `string` | ESPN team id, the join key to the team box score. |
| `minutes` | `number` | Minutes from the player box (null without a box). |
| `est_possessions` | `number` | Estimated possessions on the floor: the team's counted possessions times the player's share of the team's minutes (minutes / (team minutes / 5)); not an on-court count. |
| `points` | `number \| bigint` | Points from the player's made shots and free throws on the plays. |
| `fga` | `number \| bigint` | Field-goal attempts. |
| `fgm` | `number \| bigint` | Field goals made. |
| `assisted_fgm` | `number \| bigint` | Made field goals whose play text credits an assist. |
| `assisted_share` | `number` | Share of the player's makes that were assisted. |
| `rim_fga` | `number \| bigint` | Attempts at the rim (twos under 4 feet). |
| `rim_fgm` | `number \| bigint` | Makes at the rim. |
| `rim_assisted_fgm` | `number \| bigint` | Assisted makes at the rim. |
| `rim_assisted_share` | `number` | Share of makes at the rim that were assisted; null with none. |
| `fg3a` | `number \| bigint` | Three-point attempts. |
| `fg3m` | `number \| bigint` | Threes made (three-point field goals). |
| `fg3_assisted_fgm` | `number \| bigint` | Assisted threes. |
| `fg3_assisted_share` | `number` | Share of made threes that were assisted; null with none. |
| `assists` | `number \| bigint` | Made field goals crediting the player as the passer. |
| `rebounds` | `number \| bigint` | Rebounds credited to the player on the plays (team rebounds excluded). |
| `tov` | `number \| bigint` | Turnovers credited to the player. |
| `live_tov` | `number \| bigint` | The player's turnovers with a steal credited. |
| `pts_per100` | `number` | Points per 100 estimated possessions; null without minutes or with no counted team possessions yet. |
| `ast_per100` | `number` | Assists per 100 estimated possessions; null without minutes or with no counted team possessions yet. |
| `reb_per100` | `number` | Rebounds per 100 estimated possessions; null without minutes or with no counted team possessions yet. |
| `tov_per100` | `number` | Turnovers per 100 estimated possessions; null without minutes or with no counted team possessions yet. |
| `sc_fga` | `number \| bigint` | Second-chance field-goal attempts: the offense's attempts after its first offensive rebound of the possession (a missed end-of-period heave left out, as the box leaves it out). |
| `sc_fgm` | `number \| bigint` | Second-chance field goals made. |
| `sc_fg3a` | `number \| bigint` | Second-chance three-point attempts. |
| `sc_fg3m` | `number \| bigint` | Second-chance threes made. |
| `sc_fta` | `number \| bigint` | Second-chance free-throw attempts (the offense's technical free throws in the window included). |
| `sc_ftm` | `number \| bigint` | Second-chance free throws made. |
| `sc_fg_pts` | `number \| bigint` | Second-chance field-goal points: 2 * sc_fgm + sc_fg3m. |
| `sc_ft_pts` | `number \| bigint` | Second-chance free-throw points: sc_ftm. |
| `sc_pts` | `number \| bigint` | The player's second-chance points: sc_fg_pts + sc_ft_pts. |
| `sc_ast` | `number \| bigint` | Assisted second-chance field goals (the make's text credits an assist and names the passer, athlete_id_2); a player's are the passes the player made. |
| `sc_fg_pct` | `number` | sc_fgm / sc_fga; null without an attempt. |

## `loadNbaShotLineups`

Release: [nba_shot_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_shot_lineups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_shot_lineups/shot_lineups_{season}.parquet`

:::caution[Coverage]
One row per NBA field-goal attempt with the five players of each side on the court, built from the league's shot chart and possessions. matched is False where no possession of the shooting team holds the shot's clock, and the players are null there. game_id and the player and team ids are the league's own, not ESPN's. Season is the ending year, so 2026 is 2025-26. load_nba_stats_shots and load_nba_stats_possessions name the same season by its first year, so 2026 here is 2025 there.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaShotLineups({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_shot_lineups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaShotLineupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season, named by the year it ends (the WNBA season is its calendar year). |
| `game_id` | `string` | The league's own game id (ten digits, as text), the join key to the stats shots and possessions. |
| `period` | `number \| bigint` | Period of the game; 5 and up are overtimes. |
| `clock_seconds` | `number` | Seconds left in the period when the shot was taken. |
| `team_id` | `string` | League id of the shooting team. |
| `opp_team_id` | `string` | League id of the defending team. |
| `shooter_id` | `string` | League person id of the shooter. |
| `shot_value` | `number \| bigint` | 2 or 3, the points the shot is worth. |
| `made` | `boolean` | True when the shot went in. |
| `x_legacy` | `number \| bigint` | Shot location, tenths of a foot left or right of the hoop. |
| `y_legacy` | `number \| bigint` | Shot location, tenths of a foot from the hoop toward midcourt. |
| `off_player_1` | `number \| bigint` | League person id of the shooting team's player 1 of 5 on the court, in no order of position. |
| `off_player_2` | `number \| bigint` | League person id of the shooting team's player 2 of 5 on the court, in no order of position. |
| `off_player_3` | `number \| bigint` | League person id of the shooting team's player 3 of 5 on the court, in no order of position. |
| `off_player_4` | `number \| bigint` | League person id of the shooting team's player 4 of 5 on the court, in no order of position. |
| `off_player_5` | `number \| bigint` | League person id of the shooting team's player 5 of 5 on the court, in no order of position. |
| `def_player_1` | `number \| bigint` | League person id of the defending team's player 1 of 5 on the court, in no order of position. |
| `def_player_2` | `number \| bigint` | League person id of the defending team's player 2 of 5 on the court, in no order of position. |
| `def_player_3` | `number \| bigint` | League person id of the defending team's player 3 of 5 on the court, in no order of position. |
| `def_player_4` | `number \| bigint` | League person id of the defending team's player 4 of 5 on the court, in no order of position. |
| `def_player_5` | `number \| bigint` | League person id of the defending team's player 5 of 5 on the court, in no order of position. |
| `matched` | `boolean` | True when a possession of the shooting team holds the shot's clock. |
| `full_lineup` | `boolean` | True when all ten players are known. |

## `loadNbaCoaches`

Release: [espn_nba_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_coaches/coaches_{season}.parquet`

:::caution[Coverage]
ESPN's NBA head coaches as captured daily: one row per (snapshot day, team), 30 a day. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. season is the END year like the other NBA loaders, so 2027 is the 2026-27 season and the first one published.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaCoaches({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nba.load_nba_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). Every coach repeats on every snapshot, so filter to one as_of_date for the current list. |
| `league` | `string` | League code ("nba" on every row). |
| `season` | `number \| bigint` | Season of the snapshot (Int64), keyed by its END year (2027 for the 2026-27 season). |
| `coach_id` | `string` | ESPN coach id (Int64). |
| `first_name` | `string` | Coach's first name. |
| `last_name` | `string` | Coach's last name. |
| `team_id` | `string` | ESPN team id of the team they coach (Int64); joins to the ESPN NBA teams and schedule datasets. |
| `experience` | `number \| bigint` | Years of head-coaching experience as ESPN lists it (Int64). |

## `loadNbaFutures`

Release: [espn_nba_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_futures) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_futures/futures_{season}.parquet`

:::caution[Coverage]
ESPN's NBA futures board as captured daily: one row per (snapshot day, market, sportsbook, player or team). Team markets, awards and season leaders. A market still open repeats on every as_of_date, so filter to one snapshot before counting. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. season is the END year like the other NBA loaders, so 2027 is the 2026-27 season and the first one published.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaFutures({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nba.load_nba_futures(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaFuturesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). A market still open repeats on every snapshot, so filter to one as_of_date before counting rows. |
| `league` | `string` | League code ("nba" on every row). |
| `season` | `number \| bigint` | Season the market belongs to (Int64), keyed by its END year (2027 for the 2026-27 season). |
| `future_id` | `string` | ESPN id of the futures market (Int64); with as_of_date, provider_id and the athlete or team id it keys the row. |
| `future_name` | `string` | Name of the futures market as ESPN writes it. |
| `provider_id` | `string` | ESPN id of the sportsbook that set the price (Int64; 100 = DraftKings). |
| `provider_name` | `string` | Name of the sportsbook that set the price. |
| `athlete_id` | `string` | ESPN athlete id of the player the price is for (Int64); null in a team market. |
| `team_id` | `string` | ESPN team id the price is for (Int64); null in a player market. |
| `value` | `string` | American price as ESPN writes it, a signed string ("+50000", "-150"). |
| `odds_american` | `number \| bigint` | value as a number (Int64): the profit on a 100 stake when positive, the stake that wins 100 when negative. |

## `loadNbaEventOdds`

Release: [espn_nba_event_odds](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_event_odds) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_event_odds/event_odds_{season}.parquet`

:::caution[Coverage]
ESPN's NBA pregame betting lines as captured daily: one row per (snapshot day, game, sportsbook) with the moneyline, spread and total, each as opened and as it stood at the snapshot. Every line so far is DraftKings'. A game still to be played repeats on every as_of_date. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. seasons is the END year, so 2027 is the 2026-27 season and the first one published; the file has no season column.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaEventOdds({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nba.load_nba_event_odds(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaEventOddsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). A game still to be played repeats on every snapshot, so filter to one as_of_date, or keep the last one per event_id, before counting games. |
| `league` | `string` | League code ("nba" on every row). |
| `event_id` | `string` | ESPN event (game) id (Int64). |
| `event_date` | `Date` | Scheduled start of the game (UTC). |
| `status_state` | `string` | State of the game at the snapshot; "pre" (not started) on every row so far. |
| `provider_id` | `string` | ESPN id of the sportsbook (Int64; 100 = DraftKings). |
| `provider_name` | `string` | Name of the sportsbook; ESPN writes the same book as both "DraftKings" and "Draft Kings", so group on provider_id. |
| `details` | `string` | ESPN's short text of the line, naming the favorite (e.g. "POR -5.5"). |
| `spread` | `number` | Current spread from the home team's side, in points: negative when the home team is favored. |
| `over_under` | `number` | Current over/under line for the total points. Null when the book had taken the price down. |
| `home_team_id` | `string` | ESPN team id of the home team (Int64). |
| `away_team_id` | `string` | ESPN team id of the away team (Int64). |
| `home_favorite` | `boolean` | ESPN's flag that the home team is the favorite. |
| `away_favorite` | `boolean` | ESPN's flag that the away team is the favorite. |
| `home_moneyline_open` | `number \| bigint` | American moneyline price on the home team when the book opened the game (Int64). |
| `home_moneyline_close` | `number \| bigint` | American moneyline price on the home team at the snapshot (Int64). ESPN calls the latest price the close, also before the game starts. Null when the book had taken the price down. |
| `away_moneyline_open` | `number \| bigint` | American moneyline price on the away team when the book opened the game (Int64). |
| `away_moneyline_close` | `number \| bigint` | American moneyline price on the away team at the snapshot (Int64). ESPN calls the latest price the close, also before the game starts. Null when the book had taken the price down. |
| `home_spread_open` | `number` | Opening spread from the home team's side, in points; negative when the home team was favored. |
| `home_spread_close` | `number` | Spread at the snapshot from the home team's side, in points; negative when the home team is favored. |
| `home_spread_odds_open` | `number \| bigint` | American price on the home team's side of the opening spread (Int64). |
| `home_spread_odds_close` | `number \| bigint` | American price on the home team's side of the spread at the snapshot (Int64). Null when the book had taken the price down. |
| `away_spread_odds_open` | `number \| bigint` | American price on the away team's side of the opening spread (Int64). |
| `away_spread_odds_close` | `number \| bigint` | American price on the away team's side of the spread at the snapshot (Int64). Null when the book had taken the price down. |
| `total_open` | `number` | Opening over/under line for the total points. |
| `total_close` | `number` | Over/under line for the total points at the snapshot. Null when the book had taken the price down. |
| `over_odds_open` | `number \| bigint` | American price on the over of the opening total (Int64). |
| `over_odds_close` | `number \| bigint` | American price on the over of the total at the snapshot (Int64). Null when the book had taken the price down. |
| `under_odds_open` | `number \| bigint` | American price on the under of the opening total (Int64). |
| `under_odds_close` | `number \| bigint` | American price on the under of the total at the snapshot (Int64). Null when the book had taken the price down. |

## `loadNbaInjuries`

Release: [espn_nba_injuries](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_injuries) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_injuries/injuries_{season}.parquet`

:::caution[Coverage]
ESPN's NBA injury list as captured daily: one row per (snapshot day, athlete). A player still listed repeats on every as_of_date, so filter to one snapshot for the current list. Snapshots start on September 8, 2026 and are only added to: ESPN lists the present, not the past. season is the END year like the other NBA loaders, so 2027 is the 2026-27 season and the first one published.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaInjuries({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nba.load_nba_injuries(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaInjuriesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | UTC date the snapshot was taken. ESPN reports current state only, so the file stacks one snapshot per day (a rerun replaces that day's rows). |
| `league` | `string` | League code ("nba" on every row). |
| `season` | `number \| bigint` | Season ESPN's injuries payload reports (Int64), keyed by its END year (2027 for the 2026-27 season). |
| `team_id` | `string` | ESPN team id (Int64; joins to the ESPN roster and schedule assets). |
| `team_display_name` | `string` | Team's full display name on ESPN (e.g. Memphis Grizzlies). |
| `injury_id` | `string` | ESPN identifier of the injury record. |
| `athlete_id` | `string` | ESPN athlete id (Int64), recovered from the player-card link (or the headshot URL) because ESPN omits athlete.id on this endpoint. |
| `athlete_display_name` | `string` | Athlete's full name on ESPN. |
| `athlete_short_name` | `string` | Athlete's short name on ESPN (e.g. J. Williams). |
| `athlete_position` | `string` | Position abbreviation (e.g. G, F). |
| `athlete_position_name` | `string` | Position name (e.g. Guard). |
| `status` | `string` | Injury status as displayed (e.g. Out, Day-To-Day). |
| `injury_date` | `string` | Date and time ESPN gives the injury record, ISO 8601 in UTC (e.g. 2026-09-08T20:42Z); can be long before as_of_date. |
| `type_id` | `string` | ESPN identifier of the injury status type. |
| `type_name` | `string` | ESPN constant naming the injury status (e.g. INJURY_STATUS_OUT). |
| `type_abbreviation` | `string` | Injury status abbreviation (e.g. O, DD). |
| `type_description` | `string` | Injury status in words, mostly lower case (e.g. out, day-to-day). |
| `detail_type` | `string` | Body part or kind of injury from ESPN's details object (e.g. Knee, Ankle). |
| `detail_location` | `string` | Body region of the injury (e.g. Leg, Arm). |
| `detail_detail` | `string` | Finer detail of the injury (e.g. Surgery, Sprain); null on about a third of rows. |
| `detail_side` | `string` | Side of the body injured (Left, Right or Not Specified); null when not given. |
| `detail_return_date` | `string` | Expected return date as ESPN lists it, a YYYY-MM-DD string. |
| `detail_fantasy_status` | `string` | Fantasy-game status label (e.g. GTD, OUT, OFS). |
| `short_comment` | `string` | Short news note on the injury. |
| `long_comment` | `string` | Longer news note on the injury. |
| `source_id` | `string` | ESPN identifier of the injury record's source. |
| `source_description` | `string` | Where ESPN's injury record came from (e.g. basic/manual). |

## `loadNbaTransactions`

Release: [espn_nba_transactions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nba_transactions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nba_transactions/transactions_{season}.parquet`

:::caution[Coverage]
ESPN's NBA transactions feed as captured daily since December 26, 2026: one row per team and day of moves, each kept once (unique transaction_key). ESPN's feed reached back to the start of January 2026 at the first capture, so moves of the season before are in the file too: go by transaction_date. The file is named by the season's END year (2027 is 2026-27).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTransactions({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.nba.load_nba_transactions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTransactionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day the transaction was first captured (Date, UTC), not the day it happened; see transaction_date. |
| `league` | `string` | League code ("nba" on every row). |
| `season` | `number \| bigint` | Season ESPN's transactions feed reported at capture (Int64), keyed by its END year (2027 for the 2026-27 season). It is the same on every row of the file, so moves made before that season began carry it too. |
| `transaction_date` | `Date` | Day ESPN dates the transaction, stored as midnight Pacific time in UTC (07:00 or 08:00 UTC). |
| `team_id` | `string` | ESPN team id of the team that made the move (Int64); joins to the ESPN NBA teams and schedule datasets. |
| `team_abbreviation` | `string` | ESPN abbreviation of the team that made the move. |
| `team_display_name` | `string` | Team's full display name on ESPN (e.g. Memphis Grizzlies). |
| `description` | `string` | ESPN's text of the team's moves that day; one row can describe several moves and several players. |
| `transaction_key` | `string` | SHA-1 key of the row, unique in the file: it is how a move already captured is not added twice. |

## `loadNbaStatsGameRotations`

Release: [nba_stats_game_rotations](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_rotations) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_rotations/game_rotations_{season + 1}.parquet`

:::caution[Coverage]
One row per stint of a player in a game, from stats.nba.com's gamerotation: when the player came in and went out, points and scoring margin. Times are tenths of a second of game time since the tip. The league's feed lacks stints in about one team game in 220; rotation_complete is False there. Files carry the season's END year, so seasons=2025 returns season 2026 (2025-26). Built by hoopR-nba-stats-data.
:::

Pass the season's START year (e.g. `2015` for the 2015-16 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGameRotations({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_game_rotations(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameRotationsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | NBA Stats game id (String, 10 characters, e.g. 0022500001). |
| `team_id` | `string` | NBA Stats team id (Int64). |
| `team_city` | `string` | City in the team's name. |
| `team_name` | `string` | Nickname of the team. |
| `person_id` | `string` | NBA Stats player id (Int64); joins player_id in the other NBA Stats datasets. |
| `player_first` | `string` | Player's first name. |
| `player_last` | `string` | Player's last name. |
| `in_time_real` | `number \| bigint` | Game clock when the player came in, in tenths of a second of game time since the tip: a quarter is 7,200, regulation ends at 28,800 and each overtime adds 3,000. |
| `out_time_real` | `number \| bigint` | Game clock when the player went out, on the same scale as in_time_real; the stint lasts (out_time_real - in_time_real) / 600 minutes. |
| `player_pts` | `number \| bigint` | Points the player scored in the stint. |
| `pt_diff` | `number \| bigint` | Team's scoring margin during the stint: its points less the opponent's. |
| `usg_pct` | `number` | Player's usage share in the stint, as a fraction (0.3 is 30%). |
| `season` | `number` | Season (Int32), keyed by its END year (2026 for 2025-26). |
| `season_type_id` | `string` | NBA Stats season type code (String): "2" regular season, "4" playoffs, "5" play-in, "6" NBA Cup final. |
| `side` | `string` | "home" or "away". |
| `rotation_complete` | `boolean` | Whether the team's stints cover the whole game with five players on the floor. False for about one team game in 220, where the league's feed lacks stints: filter on it before adding up minutes. |

## `loadNbaStatsGameHustle`

Release: [nba_stats_game_hustle](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_game_hustle) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_game_hustle/game_hustle_{season + 1}.parquet`

:::caution[Coverage]
One row per player and game from stats.nba.com's hustle box score: contested shots, deflections, screen assists, loose balls and box outs. 2015-16 is published for the playoffs only, when tracking began, and box outs start in 2017-18. Files carry the season's END year, so seasons=2025 returns season 2026 (2025-26). Built by hoopR-nba-stats-data.
:::

Pass the season's START year (e.g. `2015` for the 2015-16 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsGameHustle({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_game_hustle(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsGameHustleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | NBA Stats game id (String, 10 characters, e.g. 0022500001). |
| `team_id` | `string` | NBA Stats team id (Int64). |
| `team_abbreviation` | `string` | Team abbreviation. |
| `team_city` | `string` | City in the team's name. |
| `player_id` | `string` | NBA Stats player id (Int64). |
| `player_name` | `string` | Player's full name. |
| `start_position` | `string` | Starting position (G, F or C); an empty string for a player who came off the bench. |
| `comment` | `string` | NBA Stats' note on a player; an empty string on every row so far. |
| `minutes` | `string` | Minutes played as a "MM:SS" string. |
| `pts` | `number \| bigint` | Points the player scored. |
| `contested_shots` | `number \| bigint` | Opponent shots the player contested: contested_shots_2_pt + contested_shots_3_pt. |
| `contested_shots_2_pt` | `number \| bigint` | Opponent two-point shots the player contested. |
| `contested_shots_3_pt` | `number \| bigint` | Opponent three-point shots the player contested. |
| `deflections` | `number \| bigint` | Times the player got a hand on the ball on defense on a play that was not a shot attempt. |
| `charges_drawn` | `number \| bigint` | Offensive fouls drawn by taking a charge. |
| `screen_assists` | `number \| bigint` | Screens that led directly to a teammate's made basket. |
| `screen_ast_pts` | `number \| bigint` | Points teammates scored on the player's screen assists. |
| `off_loose_balls_recovered` | `number \| bigint` | Loose balls recovered on offense; null before 2017-18, when it was not tracked. |
| `def_loose_balls_recovered` | `number \| bigint` | Loose balls recovered on defense; null before 2017-18, when it was not tracked. |
| `loose_balls_recovered` | `number \| bigint` | Loose balls recovered, both ends. |
| `off_boxouts` | `number \| bigint` | Box outs on the offensive glass; null before 2017-18, when it was not tracked. |
| `def_boxouts` | `number \| bigint` | Box outs on the defensive glass; null before 2017-18, when it was not tracked. |
| `box_out_player_team_rebs` | `number \| bigint` | Box outs after which the player's team got the rebound; null before 2017-18, when it was not tracked. |
| `box_out_player_rebs` | `number \| bigint` | Box outs after which the player got the rebound; null before 2017-18, when it was not tracked. |
| `box_outs` | `number \| bigint` | Box outs, both ends; null before 2017-18, when it was not tracked. |
| `season` | `number` | Season (Int32), keyed by its END year (2026 for 2025-26). |
| `season_type_id` | `string` | NBA Stats season type code (String): "2" regular season, "4" playoffs, "5" play-in, "6" NBA Cup final. |

## `loadNbaStatsL2m`

Release: [nba_stats_l2m](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_l2m) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_l2m/l2m_{season + 1}.parquet`

:::caution[Coverage]
One row per play the NBA reviewed in a Last Two Minute report, with its grade in decision: CC (correct call), CNC (correct non-call), IC (incorrect call) or INC (incorrect non-call). Regular season, playoffs and play-in. Player ids are matched to the game's box score by name, and null for a team or a coach. Earlier reports are PDFs and are not included. Files carry the season's END year, so seasons=2025 returns season 2026 (2025-26). Built by hoopR-nba-stats-data from official.nba.com.
:::

Pass the season's START year (e.g. `2018` for the 2018-19 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2018) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsL2m({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_l2m(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsL2mRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `season_type_id` | `string` | NBA Stats season type code (String): "2" regular season, "4" playoffs, "5" play-in, "6" NBA Cup final. |
| `game_id` | `string` | NBA Stats game id (String, 10 characters, e.g. 0022500001). |
| `game_date` | `Date` | Date the game was played (Date, US Eastern). |
| `home_team_id` | `string` | NBA Stats team id of the home team (Int64). |
| `away_team_id` | `string` | NBA Stats team id of the away team (Int64). |
| `home_team_abbr` | `string` | Home team's three-letter code. |
| `away_team_abbr` | `string` | Away team's three-letter code. |
| `home_score` | `number \| bigint` | Home team's final score, as the report gives it. |
| `away_score` | `number \| bigint` | Away team's final score, as the report gives it. |
| `play_num` | `number \| bigint` | Place of the play in the game's report, from 1. |
| `period` | `number \| bigint` | Period number (1-4; 5 and up are overtimes). |
| `period_name` | `string` | Period as the report prints it ("Q4"; "Q5" is the first overtime). |
| `pc_time` | `string` | Game clock at the play, as printed ("01:58.7"). |
| `seconds_remaining` | `number` | Seconds left in the period at the play. |
| `call_type` | `string` | What was reviewed, as printed ("Foul: Loose Ball"). |
| `call` | `string` | FOUL, TURNOVER, VIOLATION, STOPPAGE or INSTANT REPLAY: the part of call_type before the colon. |
| `type` | `string` | The kind of foul, turnover or violation (SHOOTING, LOOSE BALL): the part of call_type after the colon. |
| `committing` | `string` | Who committed the foul or violation, or would have: a player, a team or a coach. |
| `committing_player_id` | `string` | NBA Stats player id of committing (Int64), matched by full name to the game's box score. Null for a team or a coach, and for a name the box score spells another way. |
| `disadvantaged` | `string` | Who was fouled or hurt by the play, or would have been: a player or a team. |
| `disadvantaged_player_id` | `string` | NBA Stats player id of disadvantaged (Int64), matched the same way. |
| `decision` | `string` | The NBA's grade: CC (correct call), CNC (correct non-call), IC (incorrect call) or INC (incorrect non-call). Null where it gave none. |
| `decision_raw` | `string` | The grade as printed; null when blank. |
| `comment` | `string` | The NBA's explanation of its grade. |
| `difficulty` | `string` | How visible the play was, as printed ("Observable", "Undetectable"). |
| `video_event_id` | `string` | The NBA's id for the clip of the play. |
| `pos_id` | `string` | Id of the possession in the report's own numbering. |
| `pos_start` | `string` | Game clock when that possession began. |
| `pos_end` | `string` | Game clock when that possession ended. |
| `pos_team_id` | `string` | NBA Stats team id of the team in possession (Int64). |
| `l2m_comments` | `string` | The NBA's note on the whole report, repeated on each of its rows; null for most games. |

## `loadNbaStatsRefereeAssignments`

Release: [nba_stats_referee_assignments](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_stats_referee_assignments) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_stats_referee_assignments/referee_assignments_{season + 1}.parquet`

:::caution[Coverage]
One row per official per game: the crew the NBA announced that morning, from December 2, 2015 on. A late change can differ from load_nba_stats_officials, which has the officials of the box score. Match the two by official_id first and then by name. The 12 games of April 3, 2019 are missing at the source. Files carry the season's END year, so seasons=2025 returns season 2026 (2025-26). Built by hoopR-nba-stats-data from official.nba.com.
:::

Pass the season's START year (e.g. `2015` for the 2015-16 season); the asset is keyed by the END year and the loader translates internally, so a `season` column in the rows carries that END year.

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaStatsRefereeAssignments({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.nba.load_nba_stats_referee_assignments(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaStatsRefereeAssignmentsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `season_type_id` | `string` | NBA Stats season type code (String): "2" regular season, "4" playoffs, "5" play-in, "6" NBA Cup final. |
| `game_id` | `string` | NBA Stats game id (String, 10 characters, e.g. 0022500001). |
| `game_date` | `Date` | Date the game was played (Date, US Eastern). |
| `home_team_id` | `string` | NBA Stats team id of the home team (Int64). |
| `away_team_id` | `string` | NBA Stats team id of the away team (Int64). |
| `home_team_abbr` | `string` | Home team's three-letter code. |
| `away_team_abbr` | `string` | Away team's three-letter code. |
| `crew_position` | `number \| bigint` | Place in the NBA's crew list, 1 to 4. The first is the crew chief by custom and the fourth the alternate; the source does not name the roles. |
| `official_id` | `string` | NBA Stats id of the official (Int64). A few officials carry another id in load_nba_stats_officials. |
| `official_name` | `string` | The official's full name. |
| `jersey_num` | `string` | The official's jersey number; null in 2015-16. |

## `loadNbaTimeoutHabitsTeam`

Release: [nba_timeout_habits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_timeout_habits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_timeout_habits/nba_timeout_habits_team.parquet`

:::caution[Coverage]
One season-less file: one row per NBA team and regular season with how it used its timeouts: how many, how early, after how large a run and how many were left late. How a team spends its timeouts depends on its games too, so these are habits, not grades. season is the END year, 1997 on. Built by hoopR-nba-stats-data from the league's play-by-play.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTimeoutHabitsTeam();
// snake_case alias (py/R parity): sdv.nba.load_nba_timeout_habits_team(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTimeoutHabitsTeamRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `team_id` | `string` | NBA Stats team id (Int64). |
| `team_abbreviation` | `string` | Team abbreviation that season. |
| `games` | `number \| bigint` | Regular-season games of the team with at least one timeout on record. |
| `timeouts` | `number \| bigint` | Charged timeouts, full and 20-second, in the first four quarters. |
| `timeouts_per_game` | `number` | timeouts per game. |
| `challenge_timeouts` | `number \| bigint` | Timeouts called for a coach's challenge: they count as used, and are left out of the habit columns. |
| `first_timeout_minutes` | `number` | Average game minutes since the tip at the team's first timeout, challenges left out. |
| `early_timeout_games` | `number \| bigint` | Games with a timeout in the first quarter before the 7:00 mark, challenges left out. No mandatory timeout comes that early, so each one is the coach's choice. |
| `early_timeout_share` | `number` | early_timeout_games per game, as a fraction. |
| `possessions_down_5` | `number \| bigint` | Possessions the team began with the ball after being outscored by five or more over the previous six possessions of the quarter, both teams' counted. The fourth quarter's last two minutes are left out. |
| `timeouts_down_5` | `number \| bigint` | Of possessions_down_5, those on which the team called a timeout before the possession ended. |
| `timeout_share_down_5` | `number` | timeouts_down_5 / possessions_down_5, as a fraction; null with no such possessions. |
| `run_against_at_timeout` | `number` | Average net points against the team over the previous six possessions, at each of its timeouts. |
| `left_at_3_min` | `number` | Average timeouts left with 3:00 to play in the fourth quarter, out of seven a game; null before 2017-18, when the rules were different. |
| `under_2_left_at_3_min_share` | `number` | Share of games with fewer than two timeouts left at that point; null before 2017-18. |

## `loadNbaTimeoutHabitsCoach`

Release: [nba_timeout_habits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_timeout_habits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_timeout_habits/nba_timeout_habits_coach.parquet`

:::caution[Coverage]
One season-less file: one row per NBA head coach, team and regular season with how they used timeouts: how many, how early, after how large a run and how many were left late. How a team spends its timeouts depends on its games too, so these are habits, not grades. season is the END year, 1997 on. Built by hoopR-nba-stats-data from the league's play-by-play. The coach of each game comes from Wikipedia's lists of coaching changes, so this table is under CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/): credit Wikipedia, and share anything you adapt from it under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaTimeoutHabitsCoach();
// snake_case alias (py/R parity): sdv.nba.load_nba_timeout_habits_coach(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaTimeoutHabitsCoachRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `team_id` | `string` | NBA Stats team id (Int64). |
| `team_abbreviation` | `string` | Team abbreviation that season. |
| `coach_id` | `string` | NBA Stats coach id as text, or the coach's name where the source gives no id (75 of 1,013 coach seasons). |
| `coach_name` | `string` | Head coach's name; the coach of each game comes from Wikipedia's lists of coaching changes. |
| `is_interim` | `boolean` | Whether the coach was an interim that season; null where the source does not say. |
| `games` | `number \| bigint` | Regular-season games of the coach's team with at least one timeout on record. A game run by a stand-in stays with the head coach. |
| `timeouts` | `number \| bigint` | Charged timeouts, full and 20-second, in the first four quarters. |
| `timeouts_per_game` | `number` | timeouts per game. |
| `challenge_timeouts` | `number \| bigint` | Timeouts called for a coach's challenge: they count as used, and are left out of the habit columns. |
| `first_timeout_minutes` | `number` | Average game minutes since the tip at the team's first timeout, challenges left out. |
| `early_timeout_games` | `number \| bigint` | Games with a timeout in the first quarter before the 7:00 mark, challenges left out. No mandatory timeout comes that early, so each one is the coach's choice. |
| `early_timeout_share` | `number` | early_timeout_games per game, as a fraction. |
| `possessions_down_5` | `number \| bigint` | Possessions the team began with the ball after being outscored by five or more over the previous six possessions of the quarter, both teams' counted. The fourth quarter's last two minutes are left out. |
| `timeouts_down_5` | `number \| bigint` | Of possessions_down_5, those on which the team called a timeout before the possession ended. |
| `timeout_share_down_5` | `number` | timeouts_down_5 / possessions_down_5, as a fraction; null with no such possessions. |
| `run_against_at_timeout` | `number` | Average net points against the team over the previous six possessions, at each of its timeouts. |
| `left_at_3_min` | `number` | Average timeouts left with 3:00 to play in the fourth quarter, out of seven a game; null before 2017-18, when the rules were different. |
| `under_2_left_at_3_min_share` | `number` | Share of games with fewer than two timeouts left at that point; null before 2017-18. |

## `loadNbaGameStints`

Release: [nba_game_stints](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_game_stints) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_game_stints/nba_game_stints_{season}.parquet`

:::caution[Coverage]
One row per player stint, a stretch of one period with the player on the floor: the clock at both ends, points and possessions of each side, and the player's own box score in it. Built from stats.nba.com's play-by-play by hoopR-nba-stats-data. season is the END year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaGameStints({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_game_stints(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGameStintsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `game_id` | `string` | stats.nba.com game id (e.g. 0022500101). |
| `team_id` | `string` | stats.nba.com team id. |
| `opp_team_id` | `string` | The opponent's team id. |
| `player_id` | `string` | stats.nba.com player (person) id. |
| `stint_number` | `number \| bigint` | The stint's place among the player's stints in the game, from 1 in game order. A stint is a run of consecutive actions of one period with them on the floor. |
| `period` | `number \| bigint` | Period of the stint (a stint never spans a period end). |
| `clock_in` | `number` | Period clock (seconds left) when the stint began: the clock at the action before their first. |
| `clock_out` | `number` | Period clock (seconds left) when the stint ended: the clock at their last action. |
| `seconds` | `number` | Game-clock seconds of the stint: the clock that ran into each of its actions. |
| `minutes` | `number` | Game-clock minutes of the stint (seconds / 60). |
| `poss` | `number \| bigint` | Offensive possessions that started during the stint (each counted on the lineup at the action that starts it). |
| `opp_poss` | `number \| bigint` | Defensive possessions that started during the stint, counted as poss is. |
| `pts` | `number \| bigint` | The team's points during the stint, each scoring action credited to the lineup at that action (a free throw to the lineup at the last foul). |
| `opp_pts` | `number \| bigint` | The opponent's points during the stint, credited as pts is. |
| `plus_minus` | `number \| bigint` | The stint's +/-: pts - opp_pts. |
| `points` | `number \| bigint` | Points the player scored: 2 or 3 per made field goal and 1 per made free throw, their own, on the stint's actions. |
| `fgm` | `number \| bigint` | Field goals made, their own, on the stint's actions. |
| `fga` | `number \| bigint` | Field goals attempted, their own, on the stint's actions. |
| `fg3m` | `number \| bigint` | Three-pointers made, their own, on the stint's actions. |
| `fg3a` | `number \| bigint` | Three-pointers attempted, their own, on the stint's actions. |
| `ftm` | `number \| bigint` | Free throws made, their own, on the stint's actions. |
| `fta` | `number \| bigint` | Free throws attempted, their own, on the stint's actions. |
| `oreb` | `number \| bigint` | Offensive rebounds (a team rebound is no player's), their own, on the stint's actions. |
| `dreb` | `number \| bigint` | Defensive rebounds (a team rebound is no player's), their own, on the stint's actions. |
| `reb` | `number \| bigint` | Total rebounds in the stint: oreb + dreb. |
| `ast` | `number \| bigint` | Assists: made field goals the play-by-play credits them as the passer on, their own, on the stint's actions. |
| `stl` | `number \| bigint` | Steals, their own, on the stint's actions. |
| `blk` | `number \| bigint` | Blocked shots, their own, on the stint's actions. |
| `tov` | `number \| bigint` | Turnovers (a team turnover is no player's), their own, on the stint's actions. |
| `pf` | `number \| bigint` | Personal fouls (technicals are not counted), their own, on the stint's actions. |

## `loadNbaGameUnits`

Release: [nba_game_units](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_game_units) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_game_units/nba_game_units_{season}.parquet`

:::caution[Coverage]
One row per game, team and unit of one to five players (n_players): its minutes, possessions and points for and against in that game, with shooting and four-factor rates. Keep n_players 5 for full lineups. Built from stats.nba.com's play-by-play by hoopR-nba-stats-data. season is the END year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaGameUnits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_game_units(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGameUnitsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `game_id` | `string` | stats.nba.com game id (e.g. 0022500101). |
| `team_id` | `string` | stats.nba.com team id. |
| `opp_team_id` | `string` | The opponent's team id. |
| `n_players` | `number \| bigint` | Unit size: 1 to 5 players. |
| `lineup_id` | `string` | The unit's player ids, sorted and joined with '-'. |
| `player_1` | `number \| bigint` | Player 1 of the unit, in lineup_id order; null past n_players. |
| `player_2` | `number \| bigint` | Player 2 of the unit, in lineup_id order; null past n_players. |
| `player_3` | `number \| bigint` | Player 3 of the unit, in lineup_id order; null past n_players. |
| `player_4` | `number \| bigint` | Player 4 of the unit, in lineup_id order; null past n_players. |
| `player_5` | `number \| bigint` | Player 5 of the unit, in lineup_id order; null past n_players. |
| `minutes` | `number` | Game-clock minutes the unit's players were all on the floor together (seconds / 60). |
| `seconds` | `number` | Game-clock seconds the unit's players were all on the floor together. |
| `poss` | `number \| bigint` | Offensive possessions with the unit on the floor (a possession counts for the five on the floor when it starts). |
| `opp_poss` | `number \| bigint` | Defensive possessions with the unit on the floor, counted as poss is. |
| `pts` | `number \| bigint` | The team's points with the unit on the floor, each scoring action credited to the lineup at that action (a free throw to the lineup at the last foul). |
| `opp_pts` | `number \| bigint` | The opponent's points with the unit on the floor, credited as pts is. |
| `plus_minus` | `number \| bigint` | The unit's +/- in the game: pts - opp_pts. |
| `off_rtg` | `number` | Offensive rating: pts per 100 poss. Null with a zero denominator. |
| `def_rtg` | `number` | Defensive rating: opp_pts per 100 opp_poss. Null with a zero denominator. |
| `net_rtg` | `number` | Net rating: off_rtg - def_rtg; null when either is null. |
| `efg_pct` | `number` | Effective field-goal percentage, (FGM + 0.5 * 3PM) / FGA, as a fraction. Null with a zero denominator. |
| `tov_pct` | `number` | Turnovers per offensive possession, as a fraction. Null with a zero denominator. |
| `orb_pct` | `number` | Offensive-rebound rate: own offensive rebounds over own offensive rebounds plus the opponent's defensive rebounds. Null with a zero denominator. |
| `ft_rate` | `number` | Free-throw rate: FTA / FGA. Null with a zero denominator. |
| `opp_efg_pct` | `number` | The opponent's effective field-goal percentage with the unit on the floor. Null with a zero denominator. |
| `opp_tov_pct` | `number` | The opponent's turnovers per defensive possession, as a fraction. Null with a zero denominator. |
| `opp_orb_pct` | `number` | The opponent's offensive-rebound rate with the unit on the floor. Null with a zero denominator. |
| `opp_ft_rate` | `number` | The opponent's free-throw rate: FTA / FGA. Null with a zero denominator. |
| `rim_rate` | `number` | Share of the unit's field-goal attempts at the rim (a two under 4 feet). Null with a zero denominator. |
| `mid_rate` | `number` | Share of the unit's field-goal attempts that are other twos (mid-range). Null with a zero denominator. |
| `fg3_rate` | `number` | Share of the unit's field-goal attempts that are threes. Null with a zero denominator. |
| `rim_pct` | `number` | Field-goal percentage at the rim, as a fraction. Null with a zero denominator. |
| `mid_pct` | `number` | Mid-range field-goal percentage, as a fraction. Null with a zero denominator. |
| `fg3_pct` | `number` | Three-point percentage, as a fraction. Null with a zero denominator. |
| `opp_rim_rate` | `number` | Share of the opponent's field-goal attempts at the rim with the unit on the floor. Null with a zero denominator. |
| `opp_mid_rate` | `number` | Share of the opponent's field-goal attempts that are mid-range twos. Null with a zero denominator. |
| `opp_fg3_rate` | `number` | Share of the opponent's field-goal attempts that are threes. Null with a zero denominator. |
| `opp_rim_pct` | `number` | The opponent's field-goal percentage at the rim. Null with a zero denominator. |
| `opp_mid_pct` | `number` | The opponent's mid-range field-goal percentage with the unit on the floor. Null with a zero denominator. |
| `opp_fg3_pct` | `number` | The opponent's three-point percentage with the unit on the floor. Null with a zero denominator. |
| `off_rtg_n` | `number \| bigint` | Sample size of off_rtg: poss. |
| `def_rtg_n` | `number \| bigint` | Sample size of def_rtg: opp_poss. |
| `net_rtg_n` | `number \| bigint` | Sample size of net_rtg: poss + opp_poss. |
| `efg_pct_n` | `number \| bigint` | Sample size of efg_pct: the unit's field-goal attempts. |
| `tov_pct_n` | `number \| bigint` | Sample size of tov_pct: poss. |
| `orb_pct_n` | `number \| bigint` | Sample size of orb_pct: the unit's offensive-rebound chances. |
| `ft_rate_n` | `number \| bigint` | Sample size of ft_rate: the unit's field-goal attempts. |
| `opp_efg_pct_n` | `number \| bigint` | Sample size of opp_efg_pct: the opponent's field-goal attempts. |
| `opp_tov_pct_n` | `number \| bigint` | Sample size of opp_tov_pct: opp_poss. |
| `opp_orb_pct_n` | `number \| bigint` | Sample size of opp_orb_pct: the opponent's offensive-rebound chances. |
| `opp_ft_rate_n` | `number \| bigint` | Sample size of opp_ft_rate: the opponent's field-goal attempts. |
| `rim_rate_n` | `number \| bigint` | Sample size of rim_rate: the unit's field-goal attempts. |
| `mid_rate_n` | `number \| bigint` | Sample size of mid_rate: the unit's field-goal attempts. |
| `fg3_rate_n` | `number \| bigint` | Sample size of fg3_rate: the unit's field-goal attempts. |
| `rim_pct_n` | `number \| bigint` | Sample size of rim_pct: the unit's rim attempts. |
| `mid_pct_n` | `number \| bigint` | Sample size of mid_pct: the unit's mid-range attempts. |
| `fg3_pct_n` | `number \| bigint` | Sample size of fg3_pct: the unit's three-point attempts. |
| `opp_rim_rate_n` | `number \| bigint` | Sample size of opp_rim_rate: the opponent's field-goal attempts. |
| `opp_mid_rate_n` | `number \| bigint` | Sample size of opp_mid_rate: the opponent's field-goal attempts. |
| `opp_fg3_rate_n` | `number \| bigint` | Sample size of opp_fg3_rate: the opponent's field-goal attempts. |
| `opp_rim_pct_n` | `number \| bigint` | Sample size of opp_rim_pct: the opponent's rim attempts. |
| `opp_mid_pct_n` | `number \| bigint` | Sample size of opp_mid_pct: the opponent's mid-range attempts. |
| `opp_fg3_pct_n` | `number \| bigint` | Sample size of opp_fg3_pct: the opponent's three-point attempts. |

## `loadNbaGameOnOff`

Release: [nba_game_on_off](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nba_game_on_off) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nba_game_on_off/nba_game_on_off_{season}.parquet`

:::caution[Coverage]
One row per player and game: the team's points and possessions with the player on the floor and off it. Built from stats.nba.com's play-by-play by hoopR-nba-stats-data. season is the END year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nba.loadNbaGameOnOff({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nba.load_nba_game_on_off(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNbaGameOnOffRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), keyed by its END year (2026 for 2025-26). |
| `game_id` | `string` | stats.nba.com game id (e.g. 0022500101). |
| `team_id` | `string` | stats.nba.com team id. |
| `opp_team_id` | `string` | The opponent's team id. |
| `player_id` | `string` | stats.nba.com player (person) id. |
| `minutes_on` | `number` | Game-clock minutes of the team's game with the player on the floor. |
| `poss_on` | `number \| bigint` | The team's offensive possessions with the player on the floor (a possession belongs to the five on the floor when it starts). |
| `opp_poss_on` | `number \| bigint` | The team's defensive possessions with the player on the floor. |
| `pts_on` | `number \| bigint` | The team's points with the player on the floor, each scoring action credited to the lineup at that action (a free throw to the lineup at the last foul). |
| `opp_pts_on` | `number \| bigint` | The opponent's points with the player on the floor, credited as pts_on is. |
| `plus_minus_on` | `number \| bigint` | pts_on - opp_pts_on. |
| `off_rtg_on` | `number` | Offensive rating with the player on the floor: pts_on per 100 poss_on; null with no possessions. |
| `def_rtg_on` | `number` | Defensive rating with the player on the floor: opp_pts_on per 100 opp_poss_on; null with no possessions. |
| `net_rtg_on` | `number` | Net rating with the player on the floor: off_rtg_on - def_rtg_on; null when either is null. |
| `minutes_off` | `number` | Game-clock minutes of the team's game with the player off the floor (the rest of the team's game). |
| `poss_off` | `number \| bigint` | The team's offensive possessions with the player off the floor (the rest of the team's game) (a possession belongs to the five on the floor when it starts). |
| `opp_poss_off` | `number \| bigint` | The team's defensive possessions with the player off the floor (the rest of the team's game). |
| `pts_off` | `number \| bigint` | The team's points with the player off the floor (the rest of the team's game), each scoring action credited to the lineup at that action (a free throw to the lineup at the last foul). |
| `opp_pts_off` | `number \| bigint` | The opponent's points with the player off the floor (the rest of the team's game), credited as pts_off is. |
| `plus_minus_off` | `number \| bigint` | pts_off - opp_pts_off. |
| `off_rtg_off` | `number` | Offensive rating with the player off the floor (the rest of the team's game): pts_off per 100 poss_off; null with no possessions. |
| `def_rtg_off` | `number` | Defensive rating with the player off the floor (the rest of the team's game): opp_pts_off per 100 opp_poss_off; null with no possessions. |
| `net_rtg_off` | `number` | Net rating with the player off the floor (the rest of the team's game): off_rtg_off - def_rtg_off; null when either is null. |
| `off_rtg_diff` | `number` | On-off offensive rating: off_rtg_on - off_rtg_off; null when either is null. |
| `def_rtg_diff` | `number` | On-off defensive rating: def_rtg_on - def_rtg_off; null when either is null. |
| `net_rtg_diff` | `number` | On-off net rating: net_rtg_on - net_rtg_off; null when either is null. |
| `off_rtg_on_n` | `number \| bigint` | Sample size of off_rtg_on: poss_on. |
| `def_rtg_on_n` | `number \| bigint` | Sample size of def_rtg_on: opp_poss_on. |
| `net_rtg_on_n` | `number \| bigint` | Sample size of net_rtg_on: poss_on + opp_poss_on. |
| `off_rtg_off_n` | `number \| bigint` | Sample size of off_rtg_off: poss_off. |
| `def_rtg_off_n` | `number \| bigint` | Sample size of def_rtg_off: opp_poss_off. |
| `net_rtg_off_n` | `number \| bigint` | Sample size of net_rtg_off: poss_off + opp_poss_off. |
| `off_rtg_diff_n` | `number \| bigint` | Sample size of off_rtg_diff: the smaller of off_rtg_on_n and off_rtg_off_n. |
| `def_rtg_diff_n` | `number \| bigint` | Sample size of def_rtg_diff: the smaller of def_rtg_on_n and def_rtg_off_n. |
| `net_rtg_diff_n` | `number \| bigint` | Sample size of net_rtg_diff: the smaller of net_rtg_on_n and net_rtg_off_n. |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
