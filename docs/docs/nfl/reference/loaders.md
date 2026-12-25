---
title: Dataset loaders
sidebar_label: Dataset loaders
sidebar_position: 50
---

:::danger Breaking in 5.0.0

- **Four cfb usage loaders start later** — `load_cfb_usage_position_groups`, `load_cfb_usage_tackles` and `load_cfb_usage_position_group_tackles` accept seasons from 2014, `load_cfb_usage_st_blocks` from 2008 (all took 2004; nothing earlier was published). A range that starts earlier now throws. ([changelog](/CHANGELOG#four-cfb-usage-loaders-start-later))
- **`load_cfb_pbp`: `yds_penalty` is a number, not text** — The republished release holds it as an integer in every season (sdv-py #1544), so the row type is `number | bigint | null`, not `string | null`. ([changelog](/CHANGELOG#load_cfb_pbp-yds_penalty-is-a-number-not-text))
- **Six columns of three loader row types are retyped** — TypeScript only. `LoadNflModelPbpRow`: `drive_start_yard_line` and `drive_end_yard_line` are text, and `series` and `series_success` may be `bigint`. `LoadCfbModelPbpRow`: `sequenceNumber` is a number or `bigint`, not text. `LoadPwhlRostersRow`: `jersey_number` may be `bigint`. ([changelog](/CHANGELOG#six-columns-of-three-loader-row-types-are-retyped))

:::

:::danger Breaking in 4.0.0

- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))

:::


# `sdv.nfl` — dataset loaders

65 loaders reading the published nflverse data releases / sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadNflPbp`](#loadnflpbp) | [pbp](https://github.com/nflverse/nflverse-data/releases/tag/pbp) | 1999+ |
| [`loadNflModelPbp`](#loadnflmodelpbp) | [nfl_model_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_model_pbp) | 1999+ |
| [`loadNflRatingsWeekly`](#loadnflratingsweekly) | [nfl_ratings_weekly](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_ratings_weekly) | 1999+ |
| [`loadNflPercentiles`](#loadnflpercentiles) | [nfl_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_percentiles) | 1999+ |
| [`loadNflNgs`](#loadnflngs) | [nfl_ngs_passing](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_ngs_passing) | 2009+ |
| [`loadNflRosters`](#loadnflrosters) | [rosters](https://github.com/nflverse/nflverse-data/releases/tag/rosters) | 1920+ |
| [`loadNflWeeklyRosters`](#loadnflweeklyrosters) | [weekly_rosters](https://github.com/nflverse/nflverse-data/releases/tag/weekly_rosters) | 2002+ |
| [`loadNflDepthCharts`](#loadnfldepthcharts) | [depth_charts](https://github.com/nflverse/nflverse-data/releases/tag/depth_charts) | 2001+ |
| [`loadNflInjuries`](#loadnflinjuries) | [injuries](https://github.com/nflverse/nflverse-data/releases/tag/injuries) | 2009+ |
| [`loadNflSnapCounts`](#loadnflsnapcounts) | [snap_counts](https://github.com/nflverse/nflverse-data/releases/tag/snap_counts) | 2012+ |
| [`loadNflPbpParticipation`](#loadnflpbpparticipation) | [pbp_participation](https://github.com/nflverse/nflverse-data/releases/tag/pbp_participation) | 2016+ |
| [`loadNflFtnCharting`](#loadnflftncharting) | [ftn_charting](https://github.com/nflverse/nflverse-data/releases/tag/ftn_charting) | 2022+ |
| [`loadNflUsagePlayers`](#loadnflusageplayers) | [espn_nfl_usage_players](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_players) | 2002+ |
| [`loadNflUsagePositionGroups`](#loadnflusagepositiongroups) | [espn_nfl_usage_position_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_position_groups) | 2002+ |
| [`loadNflUsageTackles`](#loadnflusagetackles) | [espn_nfl_usage_tackles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_tackles) | 2002+ |
| [`loadNflUsagePositionGroupTackles`](#loadnflusagepositiongrouptackles) | [espn_nfl_usage_position_group_tackles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_position_group_tackles) | 2002+ |
| [`loadNflUsageTeams`](#loadnflusageteams) | [espn_nfl_usage_teams](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_teams) | 2002+ |
| [`loadNflUsageDriveScripting`](#loadnflusagedrivescripting) | [espn_nfl_usage_drive_scripting](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_drive_scripting) | 2002+ |
| [`loadNflUsageStKickers`](#loadnflusagestkickers) | [espn_nfl_usage_st_kickers](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_kickers) | 2002+ |
| [`loadNflUsageStPunters`](#loadnflusagestpunters) | [espn_nfl_usage_st_punters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_punters) | 2002+ |
| [`loadNflUsageStReturners`](#loadnflusagestreturners) | [espn_nfl_usage_st_returners](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_returners) | 2002+ |
| [`loadNflUsageStBlocks`](#loadnflusagestblocks) | [espn_nfl_usage_st_blocks](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_blocks) | 2002+ |
| [`loadNflUsageStTeam`](#loadnflusagestteam) | [espn_nfl_usage_st_team](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_team) | 2002+ |
| [`loadNflTeamPowerIndex`](#loadnflteampowerindex) | [espn_nfl_team_power_index](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_team_power_index) | 2015+ |
| [`loadNflTeamTendencies`](#loadnflteamtendencies) | [espn_nfl_team_tendencies](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_team_tendencies) | 2002+ |
| [`loadNflCoachTendencies`](#loadnflcoachtendencies) | [espn_nfl_coach_tendencies](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_coach_tendencies) | 2002+ |
| [`loadNflCoachCareers`](#loadnflcoachcareers) | [espn_nfl_coach_careers](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_coach_careers) | one asset |
| [`loadNflGroups`](#loadnflgroups) | [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) | one asset |
| [`loadNflGroupSeasons`](#loadnflgroupseasons) | [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) | one asset |
| [`loadNflGroupAliases`](#loadnflgroupaliases) | [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) | one asset |
| [`loadNflTeamGroupSeasons`](#loadnflteamgroupseasons) | [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) | 1970+ |
| [`loadNflTeamAliases`](#loadnflteamaliases) | [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) | one asset |
| [`loadNflPlayerAliases`](#loadnflplayeraliases) | [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) | one asset |
| [`loadNflAdvDefensive`](#loadnfladvdefensive) | [espn_nfl_adv_defensive](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_defensive) | 2002+ |
| [`loadNflAdvDefensivePlayers`](#loadnfladvdefensiveplayers) | [espn_nfl_adv_defensive_players](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_defensive_players) | 2002+ |
| [`loadNflAdvDriveScripting`](#loadnfladvdrivescripting) | [espn_nfl_adv_drive_scripting](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_drive_scripting) | 2002+ |
| [`loadNflAdvDrives`](#loadnfladvdrives) | [espn_nfl_adv_drives](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_drives) | 2002+ |
| [`loadNflAdvPassing`](#loadnfladvpassing) | [espn_nfl_adv_passing](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_passing) | 2002+ |
| [`loadNflAdvPlayerUsage`](#loadnfladvplayerusage) | [espn_nfl_adv_player_usage](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_player_usage) | 2002+ |
| [`loadNflAdvPositionGroupTackles`](#loadnfladvpositiongrouptackles) | [espn_nfl_adv_position_group_tackles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_position_group_tackles) | 2014+ |
| [`loadNflAdvPositionGroupUsage`](#loadnfladvpositiongroupusage) | [espn_nfl_adv_position_group_usage](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_position_group_usage) | 2014+ |
| [`loadNflAdvReceiving`](#loadnfladvreceiving) | [espn_nfl_adv_receiving](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_receiving) | 2002+ |
| [`loadNflAdvRushing`](#loadnfladvrushing) | [espn_nfl_adv_rushing](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_rushing) | 2002+ |
| [`loadNflAdvSituational`](#loadnfladvsituational) | [espn_nfl_adv_situational](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_situational) | 2002+ |
| [`loadNflAdvSpecialists`](#loadnfladvspecialists) | [espn_nfl_adv_specialists](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_specialists) | 2002+ |
| [`loadNflAdvStBlocks`](#loadnfladvstblocks) | [espn_nfl_adv_st_blocks](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_blocks) | 2005+ |
| [`loadNflAdvStKickers`](#loadnfladvstkickers) | [espn_nfl_adv_st_kickers](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_kickers) | 2002+ |
| [`loadNflAdvStPunters`](#loadnfladvstpunters) | [espn_nfl_adv_st_punters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_punters) | 2002+ |
| [`loadNflAdvStReturners`](#loadnfladvstreturners) | [espn_nfl_adv_st_returners](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_returners) | 2002+ |
| [`loadNflAdvStTeam`](#loadnfladvstteam) | [espn_nfl_adv_st_team](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_team) | 2002+ |
| [`loadNflAdvTackles`](#loadnfladvtackles) | [espn_nfl_adv_tackles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_tackles) | 2014+ |
| [`loadNflAdvTeamUsage`](#loadnfladvteamusage) | [espn_nfl_adv_team_usage](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_team_usage) | 2002+ |
| [`loadNflAdvTurnover`](#loadnfladvturnover) | [espn_nfl_adv_turnover](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_turnover) | 2002+ |
| [`loadNflDrives`](#loadnfldrives) | [espn_nfl_drives](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_drives) | 2002+ |
| [`loadNflPlayerBox`](#loadnflplayerbox) | [espn_nfl_player_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_player_box) | 2002+ |
| [`loadNflEspnDepthCharts`](#loadnflespndepthcharts) | [espn_nfl_depthcharts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_depthcharts) | 2026+ |
| [`loadNflDefenseVsPosition`](#loadnfldefensevsposition) | [nfl_defense_vs_position](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_defense_vs_position) | 1999+ |
| [`loadNflLeagueAverages`](#loadnflleagueaverages) | [nfl_league_averages](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_league_averages) | 1999+ |
| [`loadNflMetricCurves`](#loadnflmetriccurves) | [nfl_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_metric_curves) | 1999+ |
| [`loadNflPlayerPercentiles`](#loadnflplayerpercentiles) | [nfl_player_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_player_percentiles) | 1999+ |
| [`loadNflReceiving`](#loadnflreceiving) | [nfl_receiving](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_receiving) | 1999+ |
| [`loadNflRollingWindows`](#loadnflrollingwindows) | [nfl_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_rolling_windows) | 2002+ |
| [`loadNflRushing`](#loadnflrushing) | [nfl_rushing](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_rushing) | 1999+ |
| [`loadNflTeamAdjustmentLedger`](#loadnflteamadjustmentledger) | [nfl_team_adjustment_ledger](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_team_adjustment_ledger) | 1999+ |
| [`loadNflTeamOpponentSplits`](#loadnflteamopponentsplits) | [nfl_team_opponent_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_team_opponent_splits) | 1999+ |

## `loadNflPbp`

Release: [pbp](https://github.com/nflverse/nflverse-data/releases/tag/pbp) · asset `https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflPbp({ seasons: 2024, columns: ['game_id', 'play_id', 'desc', 'epa', 'wp'] });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `play_id` | `string \| number` | Numeric play id that when used with game_id and drive provides the unique identifier for a single play. |
| `game_id` | `string` | Ten digit identifier for NFL game. |
| `old_game_id` | `string` | Legacy NFL game ID. |
| `home_team` | `string` | The home team. Note that this contains the designated home team for games which no team is playing at home such as Super Bowls or NFL International games. |
| `away_team` | `string` | String abbreviation for the away team. |
| `season_type` | `string` | REG or POST indicating if the timeframe belongs to regular or post season. |
| `week` | `number` | Season week. |
| `posteam` | `string` | String abbreviation for the team with possession. |
| `posteam_type` | `string` | String indicating whether the posteam team is home or away. |
| `defteam` | `string` | String abbreviation for the team on defense. |
| `side_of_field` | `string` | String abbreviation for which team's side of the field the team with possession is currently on. |
| `yardline_100` | `number` | Numeric distance in the number of yards from the opponent's endzone for the posteam. |
| `game_date` | `string` | Date of the game. |
| `quarter_seconds_remaining` | `number` | Numeric seconds remaining in the quarter. |
| `half_seconds_remaining` | `number` | Numeric seconds remaining in the half. |
| `game_seconds_remaining` | `number` | Numeric seconds remaining in the game. |
| `game_half` | `string` | String indicating which half the play is in, either Half1, Half2, or Overtime. |
| `quarter_end` | `number` | Binary indicator for whether or not the row of the data is marking the end of a quarter. |
| `drive` | `number` | Numeric drive number in the game. |
| `sp` | `number` | Binary indicator for whether or not a score occurred on the play. |
| `qtr` | `number` | Quarter of the game (5 is overtime). |
| `down` | `number` | The down for the given play. |
| `goal_to_go` | `number` | Binary indicator for whether or not the posteam is in a goal down situation. |
| `time` | `string` | Time at start of play provided in string format as minutes:seconds remaining in the quarter. |
| `yrdln` | `string` | String indicating the current field position for a given play. |
| `ydstogo` | `number` | Numeric yards in distance from either the first down marker or the endzone in goal down situations. |
| `ydsnet` | `number` | Numeric value for total yards gained on the given drive. |
| `desc` | `string` | Detailed string description for the given play. |
| `play_type` | `string` | String indicating the type of play: pass (includes sacks), run (includes scrambles), punt, field_goal, kickoff, extra_point, qb_kneel, qb_spike, no_play (timeouts and penalties), and missing for rows indicating end of play. |
| `yards_gained` | `number` | Numeric yards gained (or lost) by the possessing team, excluding yards gained via fumble recoveries and laterals. |
| `shotgun` | `number` | Binary indicator for whether or not the play was in shotgun formation. |
| `no_huddle` | `number` | Binary indicator for whether or not the play was in no_huddle formation. |
| `qb_dropback` | `number` | Binary indicator for whether or not the QB dropped back on the play (pass attempt, sack, or scrambled). |
| `qb_kneel` | `number` | Binary indicator for whether or not the QB took a knee. |
| `qb_spike` | `number` | Binary indicator for whether or not the QB spiked the ball. |
| `qb_scramble` | `number` | Binary indicator for whether or not the QB scrambled. |
| `pass_length` | `string` | String indicator for pass length: short or deep. |
| `pass_location` | `string` | String indicator for pass location: left, middle, or right. |
| `air_yards` | `number` | Numeric value for distance in yards perpendicular to the line of scrimmage at where the targeted receiver either caught or didn't catch the ball. |
| `yards_after_catch` | `number` | Numeric value for distance in yards perpendicular to the yard line where the receiver made the reception to where the play ended. |
| `run_location` | `string` | String indicator for location of run: left, middle, or right. |
| `run_gap` | `string` | String indicator for line gap of run: end, guard, or tackle |
| `field_goal_result` | `string` | String indicator for result of field goal attempt: made, missed, or blocked. |
| `kick_distance` | `number` | Numeric distance in yards for kickoffs, field goals, and punts. |
| `extra_point_result` | `string` | String indicator for the result of the extra point attempt: good, failed, blocked, safety (touchback in defensive endzone is 1 point apparently), or aborted. |
| `two_point_conv_result` | `string` | String indicator for result of two point conversion attempt: success, failure, safety (touchback in defensive endzone is 1 point apparently), or return. |
| `home_timeouts_remaining` | `number` | Numeric timeouts remaining in the half for the home team. |
| `away_timeouts_remaining` | `number` | Numeric timeouts remaining in the half for the away team. |
| `timeout` | `number` | Binary indicator for whether or not a timeout was called by either team. |
| `timeout_team` | `string` | String abbreviation for which team called the timeout. |
| `td_team` | `string` | String abbreviation for which team scored the touchdown. |
| `td_player_name` | `string` | String name of the player who scored a touchdown. |
| `td_player_id` | `string` | Unique identifier of the player who scored a touchdown. |
| `posteam_timeouts_remaining` | `number` | Number of timeouts remaining for the possession team. |
| `defteam_timeouts_remaining` | `number` | Number of timeouts remaining for the team on defense. |
| `total_home_score` | `number` | Score for the home team at the start of the play. |
| `total_away_score` | `number` | Score for the away team at the start of the play. |
| `posteam_score` | `number` | Score the posteam at the start of the play. |
| `defteam_score` | `number` | Score the defteam at the start of the play. |
| `score_differential` | `number` | Score differential between the posteam and defteam at the start of the play. |
| `posteam_score_post` | `number` | Score for the posteam at the end of the play. |
| `defteam_score_post` | `number` | Score for the defteam at the end of the play. |
| `score_differential_post` | `number` | Score differential between the posteam and defteam at the end of the play. |
| `no_score_prob` | `number` | Predicted probability of no score occurring for the rest of the half based on the expected points model. |
| `opp_fg_prob` | `number` | Predicted probability of the defteam scoring a FG next. 'Next' in this context means the next score in the same game half. |
| `opp_safety_prob` | `number` | Predicted probability of the defteam scoring a safety next. 'Next' in this context means the next score in the same game half. |
| `opp_td_prob` | `number` | Predicted probability of the defteam scoring a TD next. 'Next' in this context means the next score in the same game half. |
| `fg_prob` | `number` | Predicted probability of the posteam scoring a FG next. 'Next' in this context means the next score in the same game half. |
| `safety_prob` | `number` | Predicted probability of the posteam scoring a safety next. 'Next' in this context means the next score in the same game half. |
| `td_prob` | `number` | Predicted probability of the posteam scoring a TD next. 'Next' in this context means the next score in the same game half. |
| `extra_point_prob` | `number` | Predicted probability of the posteam scoring an extra point. |
| `two_point_conversion_prob` | `number` | Predicted probability of the posteam scoring the two point conversion. |
| `ep` | `number` | Using the scoring event probabilities, the estimated expected points with respect to the possession team for the given play. |
| `epa` | `number` | Expected points added (EPA) by the posteam for the given play. |
| `total_home_epa` | `number` | Cumulative total EPA for the home team in the game so far. |
| `total_away_epa` | `number` | Cumulative total EPA for the away team in the game so far. |
| `total_home_rush_epa` | `number` | Cumulative total rushing EPA for the home team in the game so far. |
| `total_away_rush_epa` | `number` | Cumulative total rushing EPA for the away team in the game so far. |
| `total_home_pass_epa` | `number` | Cumulative total passing EPA for the home team in the game so far. |
| `total_away_pass_epa` | `number` | Cumulative total passing EPA for the away team in the game so far. |
| `air_epa` | `number` | EPA from the air yards alone. For completions this represents the actual value provided through the air. For incompletions this represents the hypothetical value that could've been added through the air if the pass was completed. |
| `yac_epa` | `number` | EPA from the yards after catch alone. For completions this represents the actual value provided after the catch. For incompletions this represents the difference between the hypothetical air_epa and the play's raw observed EPA (how much the incomplete pass cost the posteam). |
| `comp_air_epa` | `number` | EPA from the air yards alone only for completions. |
| `comp_yac_epa` | `number` | EPA from the yards after catch alone only for completions. |
| `total_home_comp_air_epa` | `number` | Cumulative total completions air EPA for the home team in the game so far. |
| `total_away_comp_air_epa` | `number` | Cumulative total completions air EPA for the away team in the game so far. |
| `total_home_comp_yac_epa` | `number` | Cumulative total completions yac EPA for the home team in the game so far. |
| `total_away_comp_yac_epa` | `number` | Cumulative total completions yac EPA for the away team in the game so far. |
| `total_home_raw_air_epa` | `number` | Cumulative total raw air EPA for the home team in the game so far. |
| `total_away_raw_air_epa` | `number` | Cumulative total raw air EPA for the away team in the game so far. |
| `total_home_raw_yac_epa` | `number` | Cumulative total raw yac EPA for the home team in the game so far. |
| `total_away_raw_yac_epa` | `number` | Cumulative total raw yac EPA for the away team in the game so far. |
| `wp` | `number` | Estimated win probability for the posteam given the current situation at the start of the given play. |
| `def_wp` | `number` | Estimated win probability for the defteam. |
| `home_wp` | `number` | Estimated win probability for the home team. |
| `away_wp` | `number` | Estimated win probability for the away team. |
| `wpa` | `number` | Win probability added (WPA) for the posteam. |
| `vegas_wpa` | `number` | Win probability added (WPA) for the posteam: spread_adjusted model. |
| `vegas_home_wpa` | `number` | Win probability added (WPA) for the home team: spread_adjusted model. |
| `home_wp_post` | `number` | Estimated win probability for the home team at the end of the play. |
| `away_wp_post` | `number` | Estimated win probability for the away team at the end of the play. |
| `vegas_wp` | `number` | Estimated win probability for the posteam given the current situation at the start of the given play, incorporating pre-game Vegas line. |
| `vegas_home_wp` | `number` | Estimated win probability for the home team incorporating pre-game Vegas line. |
| `total_home_rush_wpa` | `number` | Cumulative total rushing WPA for the home team in the game so far. |
| `total_away_rush_wpa` | `number` | Cumulative total rushing WPA for the away team in the game so far. |
| `total_home_pass_wpa` | `number` | Cumulative total passing WPA for the home team in the game so far. |
| `total_away_pass_wpa` | `number` | Cumulative total passing WPA for the away team in the game so far. |
| `air_wpa` | `number` | WPA through the air (same logic as air_epa). |
| `yac_wpa` | `number` | WPA from yards after the catch (same logic as yac_epa). |
| `comp_air_wpa` | `number` | The air_wpa for completions only. |
| `comp_yac_wpa` | `number` | The yac_wpa for completions only. |
| `total_home_comp_air_wpa` | `number` | Cumulative total completions air WPA for the home team in the game so far. |
| `total_away_comp_air_wpa` | `number` | Cumulative total completions air WPA for the away team in the game so far. |
| `total_home_comp_yac_wpa` | `number` | Cumulative total completions yac WPA for the home team in the game so far. |
| `total_away_comp_yac_wpa` | `number` | Cumulative total completions yac WPA for the away team in the game so far. |
| `total_home_raw_air_wpa` | `number` | Cumulative total raw air WPA for the home team in the game so far. |
| `total_away_raw_air_wpa` | `number` | Cumulative total raw air WPA for the away team in the game so far. |
| `total_home_raw_yac_wpa` | `number` | Cumulative total raw yac WPA for the home team in the game so far. |
| `total_away_raw_yac_wpa` | `number` | Cumulative total raw yac WPA for the away team in the game so far. |
| `punt_blocked` | `number` | Binary indicator for if the punt was blocked. |
| `first_down_rush` | `number` | Binary indicator for if a running play converted the first down. |
| `first_down_pass` | `number` | Binary indicator for if a passing play converted the first down. |
| `first_down_penalty` | `number` | Binary indicator for if a penalty converted the first down. |
| `third_down_converted` | `number` | Binary indicator for if the first down was converted on third down. |
| `third_down_failed` | `number` | Binary indicator for if the posteam failed to convert first down on third down. |
| `fourth_down_converted` | `number` | Binary indicator for if the first down was converted on fourth down. |
| `fourth_down_failed` | `number` | Binary indicator for if the posteam failed to convert first down on fourth down. |
| `incomplete_pass` | `number` | Binary indicator for if the pass was incomplete. |
| `touchback` | `number` | Binary indicator for if a touchback occurred on the play. |
| `interception` | `number` | Binary indicator for if the pass was intercepted. |
| `punt_inside_twenty` | `number` | Binary indicator for if the punt ended inside the twenty yard line. |
| `punt_in_endzone` | `number` | Binary indicator for if the punt was in the endzone. |
| `punt_out_of_bounds` | `number` | Binary indicator for if the punt went out of bounds. |
| `punt_downed` | `number` | Binary indicator for if the punt was downed. |
| `punt_fair_catch` | `number` | Binary indicator for if the punt was caught with a fair catch. |
| `kickoff_inside_twenty` | `number` | Binary indicator for if the kickoff ended inside the twenty yard line. |
| `kickoff_in_endzone` | `number` | Binary indicator for if the kickoff was in the endzone. |
| `kickoff_out_of_bounds` | `number` | Binary indicator for if the kickoff went out of bounds. |
| `kickoff_downed` | `number` | Binary indicator for if the kickoff was downed. |
| `kickoff_fair_catch` | `number` | Binary indicator for if the kickoff was caught with a fair catch. |
| `fumble_forced` | `number` | Binary indicator for if the fumble was forced. |
| `fumble_not_forced` | `number` | Binary indicator for if the fumble was not forced. |
| `fumble_out_of_bounds` | `number` | Binary indicator for if the fumble went out of bounds. |
| `solo_tackle` | `number` | Binary indicator if the play had a solo tackle (could be multiple due to fumbles). |
| `safety` | `number` | Binary indicator for whether or not a safety occurred. |
| `penalty` | `number` | Binary indicator for whether or not a penalty occurred. |
| `tackled_for_loss` | `number` | Binary indicator for whether or not a tackle for loss on a run play occurred. |
| `fumble_lost` | `number` | Binary indicator for if the fumble was lost. |
| `own_kickoff_recovery` | `number` | Binary indicator for if the kicking team recovered the kickoff. |
| `own_kickoff_recovery_td` | `number` | Binary indicator for if the kicking team recovered the kickoff and scored a TD. |
| `qb_hit` | `number` | Binary indicator if the QB was hit on the play. |
| `rush_attempt` | `number` | Binary indicator for if the play was a run. |
| `pass_attempt` | `number` | Binary indicator for if the play was a pass attempt (includes sacks). |
| `sack` | `number` | Binary indicator for if the play ended in a sack. |
| `touchdown` | `number` | Binary indicator for if the play resulted in a TD. |
| `pass_touchdown` | `number` | Binary indicator for if the play resulted in a passing TD. |
| `rush_touchdown` | `number` | Binary indicator for if the play resulted in a rushing TD. |
| `return_touchdown` | `number` | Binary indicator for if the play resulted in a return TD. Returns may occur on any of: interception, fumble, kickoff, punt, or blocked kicks. |
| `extra_point_attempt` | `number` | Binary indicator for extra point attempt. |
| `two_point_attempt` | `number` | Binary indicator for two point conversion attempt. |
| `field_goal_attempt` | `number` | Binary indicator for field goal attempt. |
| `kickoff_attempt` | `number` | Binary indicator for kickoff. |
| `punt_attempt` | `number` | Binary indicator for punts. |
| `fumble` | `number` | Binary indicator for if a fumble occurred. |
| `complete_pass` | `number` | Binary indicator for if the pass was completed. |
| `assist_tackle` | `number` | Binary indicator for if an assist tackle occurred. |
| `lateral_reception` | `number` | Binary indicator for if a lateral occurred on the reception. |
| `lateral_rush` | `number` | Binary indicator for if a lateral occurred on a run. |
| `lateral_return` | `number` | Binary indicator for if a lateral occurred on a return. Returns may occur on any of: interception, fumble, kickoff, punt, or blocked kicks. |
| `lateral_recovery` | `number` | Binary indicator for if a lateral occurred on a fumble recovery. |
| `passer_player_id` | `string` | Unique identifier for the player that attempted the pass. |
| `passer_player_name` | `string` | String name for the player that attempted the pass. |
| `passing_yards` | `number` | Numeric yards by the passer_player_name, including yards gained in pass plays with laterals. This should equal official passing statistics. |
| `receiver_player_id` | `string` | Unique identifier for the receiver that was targeted on the pass. |
| `receiver_player_name` | `string` | String name for the targeted receiver. |
| `receiving_yards` | `number` | Numeric yards by the receiver_player_name, excluding yards gained in pass plays with laterals. This should equal official receiving statistics but could miss yards gained in pass plays with laterals. Please see the description of `lateral_receiver_player_name` for further information. |
| `rusher_player_id` | `string` | Unique identifier for the player that attempted the run. |
| `rusher_player_name` | `string` | String name for the player that attempted the run. |
| `rushing_yards` | `number` | Numeric yards by the rusher_player_name, excluding yards gained in rush plays with laterals. This should equal official rushing statistics but could miss yards gained in rush plays with laterals. Please see the description of `lateral_rusher_player_name` for further information. |
| `lateral_receiver_player_id` | `string` | Unique identifier for the player that received the last(!) lateral on a pass play. |
| `lateral_receiver_player_name` | `string` | String name for the player that received the last(!) lateral on a pass play. If there were multiple laterals in the same play, this will only be the last player who received a lateral. Please see \<https://github.com/mrcaseb/nfl-data/tree/master/data/lateral_yards\> for a list of plays where multiple players recorded lateral receiving yards. |
| `lateral_receiving_yards` | `number` | Numeric yards by the `lateral_receiver_player_name` in pass plays with laterals. Please see the description of `lateral_receiver_player_name` for further information. |
| `lateral_rusher_player_id` | `string` | Unique identifier for the player that received the last(!) lateral on a run play. |
| `lateral_rusher_player_name` | `string` | String name for the player that received the last(!) lateral on a run play. If there were multiple laterals in the same play, this will only be the last player who received a lateral. Please see \<https://github.com/mrcaseb/nfl-data/tree/master/data/lateral_yards\> for a list of plays where multiple players recorded lateral rushing yards. |
| `lateral_rushing_yards` | `number` | Numeric yards by the `lateral_rusher_player_name` in run plays with laterals. Please see the description of `lateral_rusher_player_name` for further information. |
| `lateral_sack_player_id` | `string` | Unique identifier for the player that received the lateral on a sack. |
| `lateral_sack_player_name` | `string` | String name for the player that received the lateral on a sack. |
| `interception_player_id` | `string` | Unique identifier for the player that intercepted the pass. |
| `interception_player_name` | `string` | String name for the player that intercepted the pass. |
| `lateral_interception_player_id` | `string` | Unique identifier for the player that received the lateral on an interception. |
| `lateral_interception_player_name` | `string` | String name for the player that received the lateral on an interception. |
| `punt_returner_player_id` | `string` | Unique identifier for the punt returner. |
| `punt_returner_player_name` | `string` | String name for the punt returner. |
| `lateral_punt_returner_player_id` | `string` | Unique identifier for the player that received the lateral on a punt return. |
| `lateral_punt_returner_player_name` | `string` | String name for the player that received the lateral on a punt return. |
| `kickoff_returner_player_name` | `string` | String name for the kickoff returner. |
| `kickoff_returner_player_id` | `string` | Unique identifier for the kickoff returner. |
| `lateral_kickoff_returner_player_id` | `string` | Unique identifier for the player that received the lateral on a kickoff return. |
| `lateral_kickoff_returner_player_name` | `string` | String name for the player that received the lateral on a kickoff return. |
| `punter_player_id` | `string` | Unique identifier for the punter. |
| `punter_player_name` | `string` | String name for the punter. |
| `kicker_player_name` | `string` | String name for the kicker on FG or kickoff. |
| `kicker_player_id` | `string` | Unique identifier for the kicker on FG or kickoff. |
| `own_kickoff_recovery_player_id` | `string` | Unique identifier for the player that recovered their own kickoff. |
| `own_kickoff_recovery_player_name` | `string` | String name for the player that recovered their own kickoff. |
| `blocked_player_id` | `string` | Unique identifier for the player that blocked the punt or FG. |
| `blocked_player_name` | `string` | String name for the player that blocked the punt or FG. |
| `tackle_for_loss_1_player_id` | `string` | Unique identifier for one of the potential players with the tackle for loss. |
| `tackle_for_loss_1_player_name` | `string` | String name for one of the potential players with the tackle for loss. |
| `tackle_for_loss_2_player_id` | `string` | Unique identifier for one of the potential players with the tackle for loss. |
| `tackle_for_loss_2_player_name` | `string` | String name for one of the potential players with the tackle for loss. |
| `qb_hit_1_player_id` | `string` | Unique identifier for one of the potential players that hit the QB. No sack as the QB was not the ball carrier. For sacks please see `sack_player` or `half_sack_*_player`. |
| `qb_hit_1_player_name` | `string` | String name for one of the potential players that hit the QB. No sack as the QB was not the ball carrier. For sacks please see `sack_player` or `half_sack_*_player`. |
| `qb_hit_2_player_id` | `string` | Unique identifier for one of the potential players that hit the QB. No sack as the QB was not the ball carrier. For sacks please see `sack_player` or `half_sack_*_player`. |
| `qb_hit_2_player_name` | `string` | String name for one of the potential players that hit the QB. No sack as the QB was not the ball carrier. For sacks please see `sack_player` or `half_sack_*_player`. |
| `forced_fumble_player_1_team` | `string` | Team of one of the players with a forced fumble. |
| `forced_fumble_player_1_player_id` | `string` | Unique identifier of one of the players with a forced fumble. |
| `forced_fumble_player_1_player_name` | `string` | String name of one of the players with a forced fumble. |
| `forced_fumble_player_2_team` | `string` | Team of one of the players with a forced fumble. |
| `forced_fumble_player_2_player_id` | `string` | Unique identifier of one of the players with a forced fumble. |
| `forced_fumble_player_2_player_name` | `string` | String name of one of the players with a forced fumble. |
| `solo_tackle_1_team` | `string` | Team of one of the players with a solo tackle. |
| `solo_tackle_2_team` | `string` | Team of one of the players with a solo tackle. |
| `solo_tackle_1_player_id` | `string` | Unique identifier of one of the players with a solo tackle. |
| `solo_tackle_2_player_id` | `string` | Unique identifier of one of the players with a solo tackle. |
| `solo_tackle_1_player_name` | `string` | String name of one of the players with a solo tackle. |
| `solo_tackle_2_player_name` | `string` | String name of one of the players with a solo tackle. |
| `assist_tackle_1_player_id` | `string` | Unique identifier of one of the players with a tackle assist. |
| `assist_tackle_1_player_name` | `string` | String name of one of the players with a tackle assist. |
| `assist_tackle_1_team` | `string` | Team of one of the players with a tackle assist. |
| `assist_tackle_2_player_id` | `string` | Unique identifier of one of the players with a tackle assist. |
| `assist_tackle_2_player_name` | `string` | String name of one of the players with a tackle assist. |
| `assist_tackle_2_team` | `string` | Team of one of the players with a tackle assist. |
| `assist_tackle_3_player_id` | `string` | Unique identifier of one of the players with a tackle assist. |
| `assist_tackle_3_player_name` | `string` | String name of one of the players with a tackle assist. |
| `assist_tackle_3_team` | `string` | Team of one of the players with a tackle assist. |
| `assist_tackle_4_player_id` | `string` | Unique identifier of one of the players with a tackle assist. |
| `assist_tackle_4_player_name` | `string` | String name of one of the players with a tackle assist. |
| `assist_tackle_4_team` | `string` | Team of one of the players with a tackle assist. |
| `tackle_with_assist` | `number` | Binary indicator for if there has been a tackle with assist. |
| `tackle_with_assist_1_player_id` | `string` | Unique identifier of one of the players with a tackle with assist. |
| `tackle_with_assist_1_player_name` | `string` | String name of one of the players with a tackle with assist. |
| `tackle_with_assist_1_team` | `string` | Team of one of the players with a tackle with assist. |
| `tackle_with_assist_2_player_id` | `string` | Unique identifier of one of the players with a tackle with assist. |
| `tackle_with_assist_2_player_name` | `string` | String name of one of the players with a tackle with assist. |
| `tackle_with_assist_2_team` | `string` | Team of one of the players with a tackle with assist. |
| `pass_defense_1_player_id` | `string` | Unique identifier of one of the players with a pass defense. |
| `pass_defense_1_player_name` | `string` | String name of one of the players with a pass defense. |
| `pass_defense_2_player_id` | `string` | Unique identifier of one of the players with a pass defense. |
| `pass_defense_2_player_name` | `string` | String name of one of the players with a pass defense. |
| `fumbled_1_team` | `string` | Team of one of the first player with a fumble. |
| `fumbled_1_player_id` | `string` | Unique identifier of the first player who fumbled on the play. |
| `fumbled_1_player_name` | `string` | String name of one of the first player who fumbled on the play. |
| `fumbled_2_player_id` | `string` | Unique identifier of the second player who fumbled on the play. |
| `fumbled_2_player_name` | `string` | String name of one of the second player who fumbled on the play. |
| `fumbled_2_team` | `string` | Team of one of the second player with a fumble. |
| `fumble_recovery_1_team` | `string` | Team of one of the players with a fumble recovery. |
| `fumble_recovery_1_yards` | `number` | Yards gained by one of the players with a fumble recovery. |
| `fumble_recovery_1_player_id` | `string` | Unique identifier of one of the players with a fumble recovery. |
| `fumble_recovery_1_player_name` | `string` | String name of one of the players with a fumble recovery. |
| `fumble_recovery_2_team` | `string` | Team of one of the players with a fumble recovery. |
| `fumble_recovery_2_yards` | `number` | Yards gained by one of the players with a fumble recovery. |
| `fumble_recovery_2_player_id` | `string` | Unique identifier of one of the players with a fumble recovery. |
| `fumble_recovery_2_player_name` | `string` | String name of one of the players with a fumble recovery. |
| `sack_player_id` | `string` | Unique identifier of the player who recorded a solo sack. |
| `sack_player_name` | `string` | String name of the player who recorded a solo sack. |
| `half_sack_1_player_id` | `string` | Unique identifier of the first player who recorded half a sack. |
| `half_sack_1_player_name` | `string` | String name of the first player who recorded half a sack. |
| `half_sack_2_player_id` | `string` | Unique identifier of the second player who recorded half a sack. |
| `half_sack_2_player_name` | `string` | String name of the second player who recorded half a sack. |
| `return_team` | `string` | String abbreviation of the return team. Returns may occur on any of: interception, fumble, kickoff, punt, or blocked kicks. |
| `return_yards` | `number` | Yards gained by the return team. Returns may occur on any of: interception, fumble, kickoff, punt, or blocked kicks. |
| `penalty_team` | `string` | String abbreviation of the team with the penalty. |
| `penalty_player_id` | `string` | Unique identifier for the player with the penalty. |
| `penalty_player_name` | `string` | String name for the player with the penalty. |
| `penalty_yards` | `number` | Yards gained (or lost) by the posteam from the penalty. |
| `replay_or_challenge` | `number` | Binary indicator for whether or not a replay or challenge. |
| `replay_or_challenge_result` | `string` | String indicating the result of the replay or challenge. |
| `penalty_type` | `string` | String indicating the penalty type of the first penalty in the given play. Will be `NA` if `desc` is missing the type. |
| `defensive_two_point_attempt` | `number` | Binary indicator whether or not the defense was able to have an attempt on a two point conversion, this results following a turnover. |
| `defensive_two_point_conv` | `number` | Binary indicator whether or not the defense successfully scored on the two point conversion. |
| `defensive_extra_point_attempt` | `number` | Binary indicator whether or not the defense was able to have an attempt on an extra point attempt, this results following a blocked attempt that the defense recovers the ball. |
| `defensive_extra_point_conv` | `number` | Binary indicator whether or not the defense successfully scored on an extra point attempt. |
| `safety_player_name` | `string` | String name for the player who scored a safety. |
| `safety_player_id` | `string` | Unique identifier for the player who scored a safety. |
| `season` | `number` | 4 digit number indicating to which season(s) the specified timeframe belongs to. |
| `cp` | `number` | Numeric value indicating the probability for a complete pass based on comparable game situations. |
| `cpoe` | `number` | Completion percentage over expected in PERCENTAGE POINTS, not a 0-1 rate -- 100 * (complete_pass - cp) per pass play, so a completed pass with cp 0.368 scores +63.2 and the same pass falling incomplete scores -36.8. Averaged over a passer's attempts it is the familiar CPOE of a few points either way; divide by 100 before combining it with 0-1 probabilities such as cp. Null on non-pass rows. |
| `series` | `number` | Starts at 1, each new first down increments, numbers shared across both teams NA: kickoffs, extra point/two point conversion attempts, non-plays, no posteam |
| `series_success` | `number` | 1: scored touchdown, gained enough yards for first down. |
| `series_result` | `string` | Possible values: First down, Touchdown, Opp touchdown, Field goal, Missed field goal, Safety, Turnover, Punt, Turnover on downs, QB kneel, End of half |
| `order_sequence` | `number` | Column provided by NFL to fix out-of-order plays. Available 2011 and beyond with source "nfl". |
| `start_time` | `string` | Kickoff time in eastern time zone. |
| `time_of_day` | `string` | Time of day of play in UTC "HH:MM:SS" format. Available 2011 and beyond with source "nfl". |
| `stadium` | `string` | Name of the stadium |
| `weather` | `string` | String describing the weather including temperature, humidity and wind (direction and speed). Doesn't change during the game! |
| `nfl_api_id` | `string` | UUID of the game in the new NFL API. |
| `play_clock` | `string` | Time on the playclock when the ball was snapped. |
| `play_deleted` | `number` | Binary indicator for deleted plays. |
| `play_type_nfl` | `string` | Play type as listed in the NFL source. Slightly different to the regular play_type variable. |
| `special_teams_play` | `number` | Binary indicator for whether play is special teams play from NFL source. Available 2011 and beyond with source "nfl". |
| `st_play_type` | `string` | Type of special teams play from NFL source. Available 2011 and beyond with source "nfl". |
| `end_clock_time` | `string` | Game time at the end of a given play. |
| `end_yard_line` | `string` | String indicating the yardline at the end of the given play consisting of team half and yard line number. |
| `fixed_drive` | `number` | Manually created drive number in a game. |
| `fixed_drive_result` | `string` | Manually created drive result. |
| `drive_real_start_time` | `string` | Local day time when the drive started (currently not used by the NFL and therefore mostly 'NA'). |
| `drive_play_count` | `number` | Numeric value of how many regular plays happened in a given drive. |
| `drive_time_of_possession` | `string` | Time of possession in a given drive. |
| `drive_first_downs` | `number` | Number of first downs in a given drive. |
| `drive_inside20` | `number` | Binary indicator if the offense was able to get inside the opponents 20 yard line. |
| `drive_ended_with_score` | `number` | Binary indicator the drive ended with a score. |
| `drive_quarter_start` | `number` | Numeric value indicating in which quarter the given drive has started. |
| `drive_quarter_end` | `number` | Numeric value indicating in which quarter the given drive has ended. |
| `drive_yards_penalized` | `number` | Numeric value of how many yards the offense gained or lost through penalties in the given drive. |
| `drive_start_transition` | `string` | String indicating how the offense got the ball. |
| `drive_end_transition` | `string` | String indicating how the offense lost the ball. |
| `drive_game_clock_start` | `string` | Game time at the beginning of a given drive. |
| `drive_game_clock_end` | `string` | Game time at the end of a given drive. |
| `drive_start_yard_line` | `string` | String indicating where a given drive started consisting of team half and yard line number. |
| `drive_end_yard_line` | `string` | String indicating where a given drive ended consisting of team half and yard line number. |
| `drive_play_id_started` | `string \| number` | Play_id of the first play in the given drive. |
| `drive_play_id_ended` | `string \| number` | Play_id of the last play in the given drive. |
| `away_score` | `number` | The number of points the away team scored. Is NA for games which haven't yet been played. |
| `home_score` | `number` | The number of points the home team scored. Is NA for games which haven't yet been played. |
| `location` | `string` | Either Home if the home team is playing in their home stadium, or Neutral if the game is being played at a neutral location. This still shows as Home for games between the Giants and Jets even though they share the same home stadium. |
| `result` | `number` | The number of points the home team scored minus the number of points the visiting team scored. Equals h_score - v_score. Is NA for games which haven't yet been played. Convenient for evaluating against the spread bets. |
| `total` | `number` | The sum of each team's score in the game. Equals h_score + v_score. Is NA for games which haven't yet been played. Convenient for evaluating over/under total bets. |
| `spread_line` | `number` | The closing spread line for the game. A positive number means the home team was favored by that many points, a negative number means the away team was favored by that many points. (Source: Pro-Football-Reference) |
| `total_line` | `number` | The closing total line for the game. (Source: Pro-Football-Reference) |
| `div_game` | `number` | Binary indicator of whether or not game was played by 2 teams in the same division. |
| `roof` | `string` | One of 'dome', 'outdoors', 'closed', 'open' indicating indicating the roof status of the stadium the game was played in. (Source: Pro-Football-Reference) |
| `surface` | `string` | What type of ground the game was played on. (Source: Pro-Football-Reference) |
| `temp` | `number` | The temperature at the stadium only for 'roof' = 'outdoors' or 'open'.(Source: Pro-Football-Reference) |
| `wind` | `number` | The speed of the wind in miles/hour only for 'roof' = 'outdoors' or 'open'. (Source: Pro-Football-Reference) |
| `home_coach` | `string` | First and last name of the home team coach. (Source: Pro-Football-Reference) |
| `away_coach` | `string` | First and last name of the away team coach. (Source: Pro-Football-Reference) |
| `stadium_id` | `string` | ID of the stadium the game was played in. (Source: Pro-Football-Reference) |
| `game_stadium` | `string` | Name of the stadium the game was played in. (Source: Pro-Football-Reference) |
| `aborted_play` | `number` | Binary indicator if the play description indicates "Aborted". |
| `success` | `number` | Binary indicator whether epa \> 0 in the given play. |
| `passer` | `string` | Name of the dropback player (scrambles included) including plays with penalties. |
| `passer_jersey_number` | `number` | Jersey number of the passer. |
| `rusher` | `string` | Name of the rusher (no scrambles) including plays with penalties. |
| `rusher_jersey_number` | `number` | Jersey number of the rusher. |
| `receiver` | `string` | Name of the receiver including plays with penalties. |
| `receiver_jersey_number` | `number` | Jersey number of the receiver. |
| `pass` | `number` | Binary indicator if the play was a pass play (sacks and scrambles included). |
| `rush` | `number` | Binary indicator if the play was a rushing play. |
| `first_down` | `number` | Binary indicator if the play ended in a first down. |
| `special` | `number` | Binary indicator if "play_type" is one of "extra_point", "field_goal", "kickoff", or "punt". |
| `play` | `number` | Binary indicator: 1 if the play was a 'normal' play (including penalties), 0 otherwise. |
| `passer_id` | `string` | ID of the player in the 'passer' column. |
| `rusher_id` | `string` | ID of the player in the 'rusher' column. |
| `receiver_id` | `string` | ID of the player in the 'receiver' column. |
| `name` | `string` | Name, as reported by MFL but reordered into FirstName LastName instead of Last, First |
| `jersey_number` | `number` | Jersey number. Often useful for joins by name/team/jersey. |
| `id` | `string` | ID of the player in the 'name' column. |
| `fantasy_player_name` | `string` | Name of the rusher on rush plays or receiver on pass plays (from official stats). |
| `fantasy_player_id` | `string` | ID of the rusher on rush plays or receiver on pass plays (from official stats). |
| `fantasy` | `string` | Name of the rusher on rush plays or receiver on pass plays. |
| `fantasy_id` | `string` | ID of the rusher on rush plays or receiver on pass plays. |
| `out_of_bounds` | `number` | 1 if play description contains ran ob, pushed ob, or sacked ob; 0 otherwise. |
| `home_opening_kickoff` | `number` | 1 if the home team received the opening kickoff, 0 otherwise. |
| `qb_epa` | `number` | Gives QB credit for EPA for up to the point where a receiver lost a fumble after a completed catch and makes EPA work more like passing yards on plays with fumbles. |
| `xyac_epa` | `number` | Expected value of EPA gained after the catch, starting from where the catch was made. Zero yards after the catch would be listed as zero EPA. |
| `xyac_mean_yardage` | `number` | Average expected yards after the catch based on where the ball was caught. |
| `xyac_median_yardage` | `number` | Median expected yards after the catch based on where the ball was caught. |
| `xyac_success` | `number` | Probability play earns positive EPA (relative to where play started) based on where ball was caught. |
| `xyac_fd` | `number` | Probability play earns a first down based on where the ball was caught. |
| `xpass` | `number` | Probability of dropback scaled from 0 to 1. |
| `pass_oe` | `number` | Dropback percent over expected on a given play scaled from 0 to 100. |

## `loadNflModelPbp`

Release: [nfl_model_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_model_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_model_pbp/model_pbp_{season}.parquet`

:::caution[Coverage]
The returns table lists the 2026 asset's 463 columns. 1999-2025 have 433 until they are republished: a load that includes 2026 fills the 30 newest columns with null in the older seasons, while a load of 1999-2025 seasons only returns the 433. Seasons 2000-2002 are near-empty (median 3 plays per game): use load_nfl_pbp(seasons, source='nflverse') for them.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflModelPbp({ seasons: 2024, columns: ['game_id', 'play_id', 'desc', 'epa', 'wp'] });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_model_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflModelPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Ten digit identifier for NFL game. |
| `season` | `number \| bigint` | 4 digit number indicating to which season(s) the specified timeframe belongs to. |
| `week` | `number \| bigint` | Season week. |
| `season_type` | `string` | REG or POST indicating if the timeframe belongs to regular or post season. |
| `play_id` | `string` | Numeric play id that when used with game_id and drive provides the unique identifier for a single play. |
| `play_seq` | `number` | Game-global sequential play order from the NFL.com Shield feed; ordering key within a game (game_id + play_seq is unique). |
| `posteam` | `string` | String abbreviation for the team with possession. |
| `defteam` | `string` | String abbreviation for the team on defense. |
| `home_team` | `string` | The home team. Note that this contains the designated home team for games which no team is playing at home such as Super Bowls or NFL International games. |
| `away_team` | `string` | String abbreviation for the away team. |
| `home` | `number \| bigint` | 1 when the possession team is the home team, else 0 (model feature). |
| `qtr` | `number \| bigint` | Quarter of the game (5 is overtime). |
| `game_half` | `string` | String indicating which half the play is in, either Half1, Half2, or Overtime. |
| `down` | `number \| bigint` | The down for the given play. |
| `ydstogo` | `number \| bigint` | Numeric yards in distance from either the first down marker or the endzone in goal down situations. |
| `yardline_100` | `number \| bigint` | Numeric distance in the number of yards from the opponent's endzone for the posteam. |
| `goal_to_go` | `number \| bigint` | Binary indicator for whether or not the posteam is in a goal down situation. |
| `quarter_seconds_remaining` | `number \| bigint` | Numeric seconds remaining in the quarter. |
| `half_seconds_remaining` | `number \| bigint` | Numeric seconds remaining in the half. |
| `game_seconds_remaining` | `number \| bigint` | Numeric seconds remaining in the game. |
| `play_type` | `string` | String indicating the type of play: pass (includes sacks), run (includes scrambles), punt, field_goal, kickoff, extra_point, qb_kneel, qb_spike, no_play (timeouts and penalties), and missing for rows indicating end of play. |
| `yards_gained` | `number \| bigint` | Numeric yards gained (or lost) by the possessing team, excluding yards gained via fumble recoveries and laterals. |
| `desc` | `string` | Detailed string description for the given play. |
| `desc_with_jersey_numbers` | `string` |  |
| `shield_play_type` | `string` | Raw NFL.com Shield play-type enum for the play (e.g. RUSH, PASS, FIELD_GOAL, KICK_OFF, PENALTY, END_QUARTER, GAME_START, COMMENT) -- the unmapped upstream value behind the nflfastR-style play_type. |
| `play_type_nfl` | `string` | Play type as listed in the NFL source. Slightly different to the regular play_type variable. |
| `special_teams_play_type` | `string` | Shield special-teams sub-type qualifier; UNSPECIFIED on ordinary plays and PENALTY when the special-teams play resolved to a penalty. |
| `sp` | `number \| bigint` | Binary indicator for whether or not a score occurred on the play. |
| `pass_attempt` | `number \| bigint` | Binary indicator for if the play was a pass attempt (includes sacks). |
| `complete_pass` | `number \| bigint` | Binary indicator for if the pass was completed. |
| `incomplete_pass` | `number \| bigint` | Binary indicator for if the pass was incomplete. |
| `interception` | `number \| bigint` | Binary indicator for if the pass was intercepted. |
| `rush_attempt` | `number \| bigint` | Binary indicator for if the play was a run. |
| `sack` | `number \| bigint` | Binary indicator for if the play ended in a sack. |
| `touchdown` | `number \| bigint` | Binary indicator for if the play resulted in a TD. |
| `pass_touchdown` | `number \| bigint` | Binary indicator for if the play resulted in a passing TD. |
| `rush_touchdown` | `number \| bigint` | Binary indicator for if the play resulted in a rushing TD. |
| `return_touchdown` | `number \| bigint` | Binary indicator for if the play resulted in a return TD. Returns may occur on any of: interception, fumble, kickoff, punt, or blocked kicks. |
| `field_goal_attempt` | `number \| bigint` | Binary indicator for field goal attempt. |
| `field_goal_made` | `number \| bigint` | Binary indicator (1/0) that the field-goal attempt on this play was good. |
| `field_goal_missed` | `number \| bigint` | Binary indicator (1/0) that the field-goal attempt on this play was missed (not blocked). |
| `field_goal_blocked` | `number \| bigint` | Binary indicator (1/0) that the field-goal attempt on this play was blocked. |
| `extra_point_attempt` | `number \| bigint` | Binary indicator for extra point attempt. |
| `two_point_attempt` | `number \| bigint` | Binary indicator for two point conversion attempt. |
| `punt_attempt` | `number \| bigint` | Binary indicator for punts. |
| `kickoff_attempt` | `number \| bigint` | Binary indicator for kickoff. |
| `penalty` | `number \| bigint` | Binary indicator for whether or not a penalty occurred. |
| `fumble` | `number \| bigint` | Binary indicator for if a fumble occurred. |
| `fumble_lost` | `number \| bigint` | Binary indicator for if the fumble was lost. |
| `qb_hit` | `number \| bigint` | Binary indicator if the QB was hit on the play. |
| `safety` | `number \| bigint` | Binary indicator for whether or not a safety occurred. |
| `timeout` | `number \| bigint` | Binary indicator for whether or not a timeout was called by either team. |
| `first_down_rush` | `number \| bigint` | Binary indicator for if a running play converted the first down. |
| `first_down_pass` | `number \| bigint` | Binary indicator for if a passing play converted the first down. |
| `first_down_penalty` | `number \| bigint` | Binary indicator for if a penalty converted the first down. |
| `solo_tackle` | `number \| bigint` | Binary indicator if the play had a solo tackle (could be multiple due to fumbles). |
| `assist_tackle` | `number \| bigint` | Binary indicator for if an assist tackle occurred. |
| `tackle_with_assist` | `number \| bigint` | Binary indicator for if there has been a tackle with assist. |
| `tackled_for_loss` | `number \| bigint` | Binary indicator for whether or not a tackle for loss on a run play occurred. |
| `fumble_forced` | `number \| bigint` | Binary indicator for if the fumble was forced. |
| `fumble_not_forced` | `number \| bigint` | Binary indicator for if the fumble was not forced. |
| `fumble_out_of_bounds` | `number \| bigint` | Binary indicator for if the fumble went out of bounds. |
| `punt_fair_catch` | `number \| bigint` | Binary indicator for if the punt was caught with a fair catch. |
| `punt_downed` | `number \| bigint` | Binary indicator for if the punt was downed. |
| `punt_out_of_bounds` | `number \| bigint` | Binary indicator for if the punt went out of bounds. |
| `kickoff_fair_catch` | `number \| bigint` | Binary indicator for if the kickoff was caught with a fair catch. |
| `kickoff_out_of_bounds` | `number \| bigint` | Binary indicator for if the kickoff went out of bounds. |
| `extra_point_good` | `number \| bigint` | Binary indicator (1/0) that the extra-point kick on this play was good. |
| `extra_point_failed` | `number \| bigint` | Binary indicator (1/0) that the extra-point kick on this play was missed (not blocked or aborted). |
| `extra_point_blocked` | `number \| bigint` | Binary indicator (1/0) that the extra-point kick on this play was blocked. |
| `extra_point_safety` | `number \| bigint` | Binary indicator (1/0) that the extra-point attempt on this play resulted in a defensive safety (one point for the defense). |
| `extra_point_aborted` | `number \| bigint` | Binary indicator (1/0) that the extra-point attempt on this play was aborted (botched snap or hold, no kick attempted). |
| `two_point_rush_good` | `number \| bigint` | Binary indicator (1/0) that the two-point conversion attempt was a rush that converted. |
| `two_point_rush_failed` | `number \| bigint` | Binary indicator (1/0) that the two-point conversion attempt was a rush that failed. |
| `two_point_rush_safety` | `number \| bigint` | Binary indicator (1/0) that a rushing two-point conversion attempt ended in a safety for the defense. |
| `two_point_pass_good` | `number \| bigint` | Binary indicator (1/0) that the two-point conversion attempt was a pass that converted. |
| `two_point_pass_failed` | `number \| bigint` | Binary indicator (1/0) that the two-point conversion attempt was a pass that failed. |
| `two_point_pass_safety` | `number \| bigint` | Binary indicator (1/0) that a passing two-point conversion attempt ended in a safety for the defense. |
| `two_point_pass_reception_good` | `number \| bigint` | Binary indicator (1/0) that the two-point conversion was completed and credited as a reception. |
| `two_point_pass_reception_failed` | `number \| bigint` | Binary indicator (1/0) that the two-point conversion pass was thrown but not completed for the conversion. |
| `two_point_return` | `number \| bigint` | Binary indicator (1/0) that the defense returned a failed conversion attempt for two points. |
| `third_down_converted` | `number \| bigint` | Binary indicator for if the first down was converted on third down. |
| `third_down_failed` | `number \| bigint` | Binary indicator for if the posteam failed to convert first down on third down. |
| `fourth_down_converted` | `number \| bigint` | Binary indicator for if the first down was converted on fourth down. |
| `fourth_down_failed` | `number \| bigint` | Binary indicator for if the posteam failed to convert first down on fourth down. |
| `punt_blocked` | `number \| bigint` | Binary indicator for if the punt was blocked. |
| `punt_inside_twenty` | `number \| bigint` | Binary indicator for if the punt ended inside the twenty yard line. |
| `punt_in_endzone` | `number \| bigint` | Binary indicator for if the punt was in the endzone. |
| `kickoff_inside_twenty` | `number \| bigint` | Binary indicator for if the kickoff ended inside the twenty yard line. |
| `kickoff_in_endzone` | `number \| bigint` | Binary indicator for if the kickoff was in the endzone. |
| `kickoff_downed` | `number \| bigint` | Binary indicator for if the kickoff was downed. |
| `own_kickoff_recovery` | `number \| bigint` | Binary indicator for if the kicking team recovered the kickoff. |
| `own_kickoff_recovery_td` | `number \| bigint` | Binary indicator for if the kicking team recovered the kickoff and scored a TD. |
| `lateral_reception` | `number \| bigint` | Binary indicator for if a lateral occurred on the reception. |
| `lateral_rush` | `number \| bigint` | Binary indicator for if a lateral occurred on a run. |
| `lateral_return` | `number \| bigint` | Binary indicator for if a lateral occurred on a return. Returns may occur on any of: interception, fumble, kickoff, punt, or blocked kicks. |
| `lateral_recovery` | `number \| bigint` | Binary indicator for if a lateral occurred on a fumble recovery. |
| `defensive_two_point_attempt` | `number \| bigint` | Binary indicator whether or not the defense was able to have an attempt on a two point conversion, this results following a turnover. |
| `defensive_two_point_conv` | `number \| bigint` | Binary indicator whether or not the defense successfully scored on the two point conversion. |
| `defensive_extra_point_attempt` | `number \| bigint` | Binary indicator whether or not the defense was able to have an attempt on an extra point attempt, this results following a blocked attempt that the defense recovers the ball. |
| `defensive_extra_point_conv` | `number \| bigint` | Binary indicator whether or not the defense successfully scored on an extra point attempt. |
| `kickoff_short_of_landing_zone` | `number \| bigint` |  |
| `kickoff_landing_zone_touchback` | `number \| bigint` |  |
| `kickoff_end_zone_touchback` | `number \| bigint` |  |
| `def_tackles_for_loss` | `number \| bigint` | Number of tackles for loss (TFL) for this player |
| `def_tackles_for_loss_yards` | `number \| bigint` | Yards lost from TFLs involving this player |
| `td_ids_touchdown` | `number \| bigint` | Count of touchdowns credited on the play from the Shield scoring-participant ids (2 on the rare multi-score bookkeeping rows). |
| `misc_yards` | `number \| bigint` | Yards gained or lost on the play that are not attributed to a rush, pass, or return (miscellaneous Shield yardage bucket). |
| `fumble_recovery_own_lateral_yards` | `number \| bigint` | Yards gained or lost after an own-team fumble recovery that came via a lateral. |
| `fumble_recovery_opp_lateral_yards` | `number \| bigint` | Yards gained or lost after an opponent fumble recovery that came via a lateral. |
| `air_yards` | `number \| bigint` | Numeric value for distance in yards perpendicular to the line of scrimmage at where the targeted receiver either caught or didn't catch the ball. |
| `yards_after_catch` | `number \| bigint` | Numeric value for distance in yards perpendicular to the yard line where the receiver made the reception to where the play ended. |
| `passing_yards` | `number \| bigint` | Numeric yards by the passer_player_name, including yards gained in pass plays with laterals. This should equal official passing statistics. |
| `rushing_yards` | `number \| bigint` | Numeric yards by the rusher_player_name, excluding yards gained in rush plays with laterals. This should equal official rushing statistics but could miss yards gained in rush plays with laterals. Please see the description of `lateral_rusher_player_name` for further information. |
| `receiving_yards` | `number \| bigint` | Numeric yards by the receiver_player_name, excluding yards gained in pass plays with laterals. This should equal official receiving statistics but could miss yards gained in pass plays with laterals. Please see the description of `lateral_receiver_player_name` for further information. |
| `penalty_yards` | `number \| bigint` | Yards gained (or lost) by the posteam from the penalty. |
| `kick_distance` | `number \| bigint` | Numeric distance in yards for kickoffs, field goals, and punts. |
| `return_yards` | `number \| bigint` | Yards gained by the return team. Returns may occur on any of: interception, fumble, kickoff, punt, or blocked kicks. |
| `lateral_rushing_yards` | `number \| bigint` | Numeric yards by the `lateral_rusher_player_name` in run plays with laterals. Please see the description of `lateral_rusher_player_name` for further information. |
| `lateral_receiving_yards` | `number \| bigint` | Numeric yards by the `lateral_receiver_player_name` in pass plays with laterals. Please see the description of `lateral_receiver_player_name` for further information. |
| `passer_player_id` | `string` | Unique identifier for the player that attempted the pass. |
| `passer_player_name` | `string` | String name for the player that attempted the pass. |
| `rusher_player_id` | `string` | Unique identifier for the player that attempted the run. |
| `rusher_player_name` | `string` | String name for the player that attempted the run. |
| `receiver_player_id` | `string` | Unique identifier for the receiver that was targeted on the pass. |
| `receiver_player_name` | `string` | String name for the targeted receiver. |
| `td_player_id` | `string` | Unique identifier of the player who scored a touchdown. |
| `td_player_name` | `string` | String name of the player who scored a touchdown. |
| `td_team` | `string` | String abbreviation for which team scored the touchdown. |
| `penalty_team` | `string` | String abbreviation of the team with the penalty. |
| `timeout_team` | `string` | String abbreviation for which team called the timeout. |
| `kicker_player_id` | `string` | Unique identifier for the kicker on FG or kickoff. |
| `kicker_player_name` | `string` | String name for the kicker on FG or kickoff. |
| `punter_player_id` | `string` | Unique identifier for the punter. |
| `punter_player_name` | `string` | String name for the punter. |
| `punt_returner_player_id` | `string` | Unique identifier for the punt returner. |
| `punt_returner_player_name` | `string` | String name for the punt returner. |
| `kickoff_returner_player_id` | `string` | Unique identifier for the kickoff returner. |
| `kickoff_returner_player_name` | `string` | String name for the kickoff returner. |
| `return_team` | `string` | String abbreviation of the return team. Returns may occur on any of: interception, fumble, kickoff, punt, or blocked kicks. |
| `interception_player_id` | `string` | Unique identifier for the player that intercepted the pass. |
| `interception_player_name` | `string` | String name for the player that intercepted the pass. |
| `sack_player_id` | `string` | Unique identifier of the player who recorded a solo sack. |
| `sack_player_name` | `string` | String name of the player who recorded a solo sack. |
| `safety_player_id` | `string` | Unique identifier for the player who scored a safety. |
| `safety_player_name` | `string` | String name for the player who scored a safety. |
| `blocked_player_id` | `string` | Unique identifier for the player that blocked the punt or FG. |
| `blocked_player_name` | `string` | String name for the player that blocked the punt or FG. |
| `penalty_player_id` | `string` | Unique identifier for the player with the penalty. |
| `penalty_player_name` | `string` | String name for the player with the penalty. |
| `solo_tackle_1_player_id` | `string` | Unique identifier of one of the players with a solo tackle. |
| `solo_tackle_1_player_name` | `string` | String name of one of the players with a solo tackle. |
| `solo_tackle_1_team` | `string` | Team of one of the players with a solo tackle. |
| `solo_tackle_2_player_id` | `string` | Unique identifier of one of the players with a solo tackle. |
| `solo_tackle_2_player_name` | `string` | String name of one of the players with a solo tackle. |
| `solo_tackle_2_team` | `string` | Team of one of the players with a solo tackle. |
| `assist_tackle_1_player_id` | `string` | Unique identifier of one of the players with a tackle assist. |
| `assist_tackle_1_player_name` | `string` | String name of one of the players with a tackle assist. |
| `assist_tackle_1_team` | `string` | Team of one of the players with a tackle assist. |
| `assist_tackle_2_player_id` | `string` | Unique identifier of one of the players with a tackle assist. |
| `assist_tackle_2_player_name` | `string` | String name of one of the players with a tackle assist. |
| `assist_tackle_2_team` | `string` | Team of one of the players with a tackle assist. |
| `assist_tackle_3_player_id` | `string` | Unique identifier of one of the players with a tackle assist. |
| `assist_tackle_3_player_name` | `string` | String name of one of the players with a tackle assist. |
| `assist_tackle_3_team` | `string` | Team of one of the players with a tackle assist. |
| `assist_tackle_4_player_id` | `string` | Unique identifier of one of the players with a tackle assist. |
| `assist_tackle_4_player_name` | `string` | String name of one of the players with a tackle assist. |
| `assist_tackle_4_team` | `string` | Team of one of the players with a tackle assist. |
| `tackle_with_assist_1_player_id` | `string` | Unique identifier of one of the players with a tackle with assist. |
| `tackle_with_assist_1_player_name` | `string` | String name of one of the players with a tackle with assist. |
| `tackle_with_assist_1_team` | `string` | Team of one of the players with a tackle with assist. |
| `tackle_with_assist_2_player_id` | `string` | Unique identifier of one of the players with a tackle with assist. |
| `tackle_with_assist_2_player_name` | `string` | String name of one of the players with a tackle with assist. |
| `tackle_with_assist_2_team` | `string` | Team of one of the players with a tackle with assist. |
| `tackle_for_loss_1_player_id` | `string` | Unique identifier for one of the potential players with the tackle for loss. |
| `tackle_for_loss_1_player_name` | `string` | String name for one of the potential players with the tackle for loss. |
| `tackle_for_loss_2_player_id` | `string` | Unique identifier for one of the potential players with the tackle for loss. |
| `tackle_for_loss_2_player_name` | `string` | String name for one of the potential players with the tackle for loss. |
| `half_sack_1_player_id` | `string` | Unique identifier of the first player who recorded half a sack. |
| `half_sack_1_player_name` | `string` | String name of the first player who recorded half a sack. |
| `half_sack_2_player_id` | `string` | Unique identifier of the second player who recorded half a sack. |
| `half_sack_2_player_name` | `string` | String name of the second player who recorded half a sack. |
| `qb_hit_1_player_id` | `string` | Unique identifier for one of the potential players that hit the QB. No sack as the QB was not the ball carrier. For sacks please see `sack_player` or `half_sack_*_player`. |
| `qb_hit_1_player_name` | `string` | String name for one of the potential players that hit the QB. No sack as the QB was not the ball carrier. For sacks please see `sack_player` or `half_sack_*_player`. |
| `qb_hit_2_player_id` | `string` | Unique identifier for one of the potential players that hit the QB. No sack as the QB was not the ball carrier. For sacks please see `sack_player` or `half_sack_*_player`. |
| `qb_hit_2_player_name` | `string` | String name for one of the potential players that hit the QB. No sack as the QB was not the ball carrier. For sacks please see `sack_player` or `half_sack_*_player`. |
| `pass_defense_1_player_id` | `string` | Unique identifier of one of the players with a pass defense. |
| `pass_defense_1_player_name` | `string` | String name of one of the players with a pass defense. |
| `pass_defense_2_player_id` | `string` | Unique identifier of one of the players with a pass defense. |
| `pass_defense_2_player_name` | `string` | String name of one of the players with a pass defense. |
| `forced_fumble_player_1_player_id` | `string` | Unique identifier of one of the players with a forced fumble. |
| `forced_fumble_player_1_player_name` | `string` | String name of one of the players with a forced fumble. |
| `forced_fumble_player_1_team` | `string` | Team of one of the players with a forced fumble. |
| `forced_fumble_player_2_player_id` | `string` | Unique identifier of one of the players with a forced fumble. |
| `forced_fumble_player_2_player_name` | `string` | String name of one of the players with a forced fumble. |
| `forced_fumble_player_2_team` | `string` | Team of one of the players with a forced fumble. |
| `fumbled_1_player_id` | `string` | Unique identifier of the first player who fumbled on the play. |
| `fumbled_1_player_name` | `string` | String name of one of the first player who fumbled on the play. |
| `fumbled_1_team` | `string` | Team of one of the first player with a fumble. |
| `fumbled_2_player_id` | `string` | Unique identifier of the second player who fumbled on the play. |
| `fumbled_2_player_name` | `string` | String name of one of the second player who fumbled on the play. |
| `fumbled_2_team` | `string` | Team of one of the second player with a fumble. |
| `fumble_recovery_1_player_id` | `string` | Unique identifier of one of the players with a fumble recovery. |
| `fumble_recovery_1_player_name` | `string` | String name of one of the players with a fumble recovery. |
| `fumble_recovery_1_team` | `string` | Team of one of the players with a fumble recovery. |
| `fumble_recovery_1_yards` | `number \| bigint` | Yards gained by one of the players with a fumble recovery. |
| `fumble_recovery_2_player_id` | `string` | Unique identifier of one of the players with a fumble recovery. |
| `fumble_recovery_2_player_name` | `string` | String name of one of the players with a fumble recovery. |
| `fumble_recovery_2_team` | `string` | Team of one of the players with a fumble recovery. |
| `fumble_recovery_2_yards` | `number \| bigint` | Yards gained by one of the players with a fumble recovery. |
| `own_kickoff_recovery_player_id` | `string` | Unique identifier for the player that recovered their own kickoff. |
| `own_kickoff_recovery_player_name` | `string` | String name for the player that recovered their own kickoff. |
| `lateral_receiver_player_id` | `string` | Unique identifier for the player that received the last(!) lateral on a pass play. |
| `lateral_receiver_player_name` | `string` | String name for the player that received the last(!) lateral on a pass play. If there were multiple laterals in the same play, this will only be the last player who received a lateral. Please see \<https://github.com/mrcaseb/nfl-data/tree/master/data/lateral_yards\> for a list of plays where multiple players recorded lateral receiving yards. |
| `lateral_rusher_player_id` | `string` | Unique identifier for the player that received the last(!) lateral on a run play. |
| `lateral_rusher_player_name` | `string` | String name for the player that received the last(!) lateral on a run play. If there were multiple laterals in the same play, this will only be the last player who received a lateral. Please see \<https://github.com/mrcaseb/nfl-data/tree/master/data/lateral_yards\> for a list of plays where multiple players recorded lateral rushing yards. |
| `lateral_sack_player_id` | `string` | Unique identifier for the player that received the lateral on a sack. |
| `lateral_sack_player_name` | `string` | String name for the player that received the lateral on a sack. |
| `lateral_interception_player_id` | `string` | Unique identifier for the player that received the lateral on an interception. |
| `lateral_interception_player_name` | `string` | String name for the player that received the lateral on an interception. |
| `lateral_punt_returner_player_id` | `string` | Unique identifier for the player that received the lateral on a punt return. |
| `lateral_punt_returner_player_name` | `string` | String name for the player that received the lateral on a punt return. |
| `lateral_kickoff_returner_player_id` | `string` | Unique identifier for the player that received the lateral on a kickoff return. |
| `lateral_kickoff_returner_player_name` | `string` | String name for the player that received the lateral on a kickoff return. |
| `drive` | `number \| bigint` | Numeric drive number in the game. |
| `ydsnet` | `number \| bigint` | Numeric value for total yards gained on the given drive. |
| `drive_real_start_time` | `string` | Local day time when the drive started (currently not used by the NFL and therefore mostly 'NA'). |
| `time` | `string` | Time at start of play provided in string format as minutes:seconds remaining in the quarter. |
| `quarter_end` | `number \| bigint` | Binary indicator for whether or not the row of the data is marking the end of a quarter. |
| `order_sequence` | `number` | Column provided by NFL to fix out-of-order plays. Available 2011 and beyond with source "nfl". |
| `time_of_day` | `string` | Time of day of play in UTC "HH:MM:SS" format. Available 2011 and beyond with source "nfl". |
| `end_clock_time` | `string` | Game time at the end of a given play. |
| `play_deleted` | `number \| bigint` | Binary indicator for deleted plays. |
| `special_teams_play` | `number \| bigint` | Binary indicator for whether play is special teams play from NFL source. Available 2011 and beyond with source "nfl". |
| `two_point_conv_result` | `string` | String indicator for result of two point conversion attempt: success, failure, safety (touchback in defensive endzone is 1 point apparently), or return. |
| `extra_point_result` | `string` | String indicator for the result of the extra point attempt: good, failed, blocked, safety (touchback in defensive endzone is 1 point apparently), or aborted. |
| `special` | `number \| bigint` | Binary indicator if "play_type" is one of "extra_point", "field_goal", "kickoff", or "punt". |
| `side_of_field` | `string` | String abbreviation for which team's side of the field the team with possession is currently on. |
| `yrdln` | `string` | String indicating the current field position for a given play. |
| `play_clock` | `string` | Time on the playclock when the ball was snapped. |
| `st_play_type` | `string` | Type of special teams play from NFL source. Available 2011 and beyond with source "nfl". |
| `end_yard_line` | `string` | String indicating the yardline at the end of the given play consisting of team half and yard line number. |
| `pass_length` | `string` | String indicator for pass length: short or deep. |
| `pass_location` | `string` | String indicator for pass location: left, middle, or right. |
| `qb_kneel` | `number \| bigint` | Binary indicator for whether or not the QB took a knee. |
| `qb_spike` | `number \| bigint` | Binary indicator for whether or not the QB spiked the ball. |
| `qb_scramble` | `number \| bigint` | Binary indicator for whether or not the QB scrambled. |
| `shotgun` | `number \| bigint` | Binary indicator for whether or not the play was in shotgun formation. |
| `no_huddle` | `number \| bigint` | Binary indicator for whether or not the play was in no_huddle formation. |
| `aborted_play` | `number \| bigint` | Binary indicator if the play description indicates "Aborted". |
| `run_location` | `string` | String indicator for location of run: left, middle, or right. |
| `run_gap` | `string` | String indicator for line gap of run: end, guard, or tackle |
| `touchback` | `number \| bigint` | Binary indicator for if a touchback occurred on the play. |
| `out_of_bounds` | `number \| bigint` | 1 if play description contains ran ob, pushed ob, or sacked ob; 0 otherwise. |
| `replay_or_challenge` | `number \| bigint` | Binary indicator for whether or not a replay or challenge. |
| `replay_or_challenge_result` | `string` | String indicating the result of the replay or challenge. |
| `penalty_type` | `string` | String indicating the penalty type of the first penalty in the given play. Will be `NA` if `desc` is missing the type. |
| `qb_dropback` | `number` | Binary indicator for whether or not the QB dropped back on the play (pass attempt, sack, or scrambled). |
| `pass` | `number \| bigint` | Binary indicator if the play was a pass play (sacks and scrambles included). |
| `rush` | `number \| bigint` | Binary indicator if the play was a rushing play. |
| `posteam_score` | `number \| bigint` | Score the posteam at the start of the play. |
| `defteam_score` | `number \| bigint` | Score the defteam at the start of the play. |
| `score_differential` | `number \| bigint` | Score differential between the posteam and defteam at the start of the play. |
| `home_timeouts_remaining` | `number \| bigint` | Numeric timeouts remaining in the half for the home team. |
| `away_timeouts_remaining` | `number \| bigint` | Numeric timeouts remaining in the half for the away team. |
| `posteam_timeouts_remaining` | `number \| bigint` | Number of timeouts remaining for the possession team. |
| `defteam_timeouts_remaining` | `number \| bigint` | Number of timeouts remaining for the team on defense. |
| `total_home_score` | `number \| bigint` | Score for the home team at the start of the play. |
| `total_away_score` | `number \| bigint` | Score for the away team at the start of the play. |
| `posteam_type` | `string` | String indicating whether the posteam team is home or away. |
| `posteam_score_post` | `number \| bigint` | Score for the posteam at the end of the play. |
| `defteam_score_post` | `number \| bigint` | Score for the defteam at the end of the play. |
| `score_differential_post` | `number \| bigint` | Score differential between the posteam and defteam at the end of the play. |
| `roof` | `string` | One of 'dome', 'outdoors', 'closed', 'open' indicating indicating the roof status of the stadium the game was played in. (Source: Pro-Football-Reference) |
| `spread_line` | `number` | The closing spread line for the game. A positive number means the home team was favored by that many points, a negative number means the away team was favored by that many points. (Source: Pro-Football-Reference) |
| `total_line` | `number` | The closing total line for the game. (Source: Pro-Football-Reference) |
| `field_goal_result` | `string` | String indicator for result of field goal attempt: made, missed, or blocked. |
| `home_score` | `number \| bigint` | The number of points the home team scored. Is NA for games which haven't yet been played. |
| `away_score` | `number \| bigint` | The number of points the away team scored. Is NA for games which haven't yet been played. |
| `result` | `number \| bigint` | The number of points the home team scored minus the number of points the visiting team scored. Equals h_score - v_score. Is NA for games which haven't yet been played. Convenient for evaluating against the spread bets. |
| `fixed_drive` | `number \| bigint` | Manually created drive number in a game. |
| `fixed_drive_result` | `string` | Manually created drive result. |
| `drive_play_count` | `number \| bigint` | Numeric value of how many regular plays happened in a given drive. |
| `drive_first_downs` | `number \| bigint` | Number of first downs in a given drive. |
| `drive_inside20` | `number \| bigint` | Binary indicator if the offense was able to get inside the opponents 20 yard line. |
| `drive_ended_with_score` | `number \| bigint` | Binary indicator the drive ended with a score. |
| `drive_quarter_start` | `number \| bigint` | Numeric value indicating in which quarter the given drive has started. |
| `drive_quarter_end` | `number \| bigint` | Numeric value indicating in which quarter the given drive has ended. |
| `drive_yards_penalized` | `number \| bigint` | Numeric value of how many yards the offense gained or lost through penalties in the given drive. |
| `drive_start_transition` | `string` | String indicating how the offense got the ball. |
| `drive_end_transition` | `string` | String indicating how the offense lost the ball. |
| `drive_game_clock_start` | `string` | Game time at the beginning of a given drive. |
| `drive_game_clock_end` | `string` | Game time at the end of a given drive. |
| `drive_start_yard_line` | `string` | Field position of the drive's first play as nflverse text: the side's team abbreviation and yard line ('ARI 10'), or '50' at midfield. |
| `drive_end_yard_line` | `string` | Field position of the drive's last play as nflverse text: the side's team abbreviation and yard line ('ARI 35'), or '50' at midfield. |
| `drive_play_id_started` | `string` | Play_id of the first play in the given drive. |
| `drive_play_id_ended` | `string` | Play_id of the last play in the given drive. |
| `drive_time_of_possession` | `string` | Time of possession in a given drive. |
| `series` | `number \| bigint` | Starts at 1, each new first down increments, numbers shared across both teams NA: kickoffs, extra point/two point conversion attempts, non-plays, no posteam |
| `series_result` | `string` | Possible values: First down, Touchdown, Opp touchdown, Field goal, Missed field goal, Safety, Turnover, Punt, Turnover on downs, QB kneel, End of half |
| `series_success` | `number \| bigint` | 1: scored touchdown, gained enough yards for first down. |
| `short_field` | `number` |  |
| `after_timeout` | `number` |  |
| `secs_since_prev_snap` | `number` |  |
| `two_minute_drill` | `number` |  |
| `hurry_up` | `number` |  |
| `garbage_time` | `number` |  |
| `success_yards` | `number` |  |
| `explosive_yards` | `number` |  |
| `fake_punt` | `number` |  |
| `fake_fg` | `number` |  |
| `penalty_declined` | `number` |  |
| `penalty_declined_type` | `string` |  |
| `penalty_declined_team` | `string` |  |
| `penalty_declined_player` | `string` |  |
| `holder_player_name` | `string` |  |
| `holder_player_id` | `string` |  |
| `long_snapper_player_name` | `string` |  |
| `long_snapper_player_id` | `string` |  |
| `replay_assist` | `number` |  |
| `replay_assist_kind` | `string` |  |
| `injury_mention` | `number` |  |
| `eligible_report` | `number` |  |
| `fg_miss_direction` | `string` |  |
| `direct_snap` | `number` |  |
| `st_formation` | `string` |  |
| `rz_play` | `number` |  |
| `scoring_opp` | `number` |  |
| `under_2` | `number` |  |
| `middle_8` | `number` |  |
| `passer` | `string` | Name of the passer as nflfastR clean_pbp derives it (scrambles included) -- parsed from desc, then the name its id carries most often; on a 1999-2005 charted scramble the scrambling QB (nflfastR PR 536). |
| `passer_id` | `string` | GSIS id of the passer as nflfastR clean_pbp derives it -- the most frequent passer_player_id of that name within the possession team and season. |
| `rusher` | `string` | Name of the rusher as nflfastR clean_pbp derives it (no scrambles) -- parsed from desc, null when the play has a passer. |
| `rusher_id` | `string` | GSIS id of the rusher as nflfastR clean_pbp derives it -- the most frequent rusher_player_id of that name within the possession team and season; on an aborted snap, the player charged with the fumble. |
| `receiver` | `string` | Name of the targeted receiver as nflfastR clean_pbp derives it -- parsed from desc, then the name the id carries most often; also set on 2003-2008 incompletions, whose NFL.com stats name no target. Null when no pass names one, or when no play of that name in the possession team's season carries a receiver_player_id. |
| `receiver_id` | `string` | GSIS id of the targeted receiver as nflfastR clean_pbp derives it -- the most frequent receiver_player_id of that name within the possession team and season, so it is filled where receiver_player_id is null as long as another play of that name carries one (otherwise null, and receiver with it). |
| `ep` | `number` | Using the scoring event probabilities, the estimated expected points with respect to the possession team for the given play. |
| `td_prob` | `number` | Predicted probability of the posteam scoring a TD next. 'Next' in this context means the next score in the same game half. |
| `opp_td_prob` | `number` | Predicted probability of the defteam scoring a TD next. 'Next' in this context means the next score in the same game half. |
| `fg_prob` | `number` | Predicted probability of the posteam scoring a FG next. 'Next' in this context means the next score in the same game half. |
| `opp_fg_prob` | `number` | Predicted probability of the defteam scoring a FG next. 'Next' in this context means the next score in the same game half. |
| `safety_prob` | `number` | Predicted probability of the posteam scoring a safety next. 'Next' in this context means the next score in the same game half. |
| `opp_safety_prob` | `number` | Predicted probability of the defteam scoring a safety next. 'Next' in this context means the next score in the same game half. |
| `no_score_prob` | `number` | Predicted probability of no score occurring for the rest of the half based on the expected points model. |
| `extra_point_prob` | `number` | Probability the kick try is good (the field-goal model's make probability at the snap spot) on an extra-point try; 0 on every other play. |
| `two_point_conversion_prob` | `number` | 0.49 (nflfastR's fixed two-point success rate) on a two-point try; 0 on every other play. |
| `epa` | `number` | Expected points added (EPA) by the posteam for the given play. |
| `total_home_epa` | `number` | Cumulative total EPA for the home team in the game so far. |
| `total_away_epa` | `number` | Cumulative total EPA for the away team in the game so far. |
| `total_home_rush_epa` | `number` | Cumulative total rushing EPA for the home team in the game so far. |
| `total_away_rush_epa` | `number` | Cumulative total rushing EPA for the away team in the game so far. |
| `total_home_pass_epa` | `number` | Cumulative total passing EPA for the home team in the game so far. |
| `total_away_pass_epa` | `number` | Cumulative total passing EPA for the away team in the game so far. |
| `qb_epa` | `number` | Gives QB credit for EPA for up to the point where a receiver lost a fumble after a completed catch and makes EPA work more like passing yards on plays with fumbles. |
| `air_epa` | `number` | EPA from the air yards alone. For completions this represents the actual value provided through the air. For incompletions this represents the hypothetical value that could've been added through the air if the pass was completed. |
| `yac_epa` | `number` | EPA from the yards after catch alone. For completions this represents the actual value provided after the catch. For incompletions this represents the difference between the hypothetical air_epa and the play's raw observed EPA (how much the incomplete pass cost the posteam). |
| `comp_air_epa` | `number` | EPA from the air yards alone only for completions. |
| `comp_yac_epa` | `number` | EPA from the yards after catch alone only for completions. |
| `total_home_comp_air_epa` | `number` | Cumulative total completions air EPA for the home team in the game so far. |
| `total_away_comp_air_epa` | `number` | Cumulative total completions air EPA for the away team in the game so far. |
| `total_home_comp_yac_epa` | `number` | Cumulative total completions yac EPA for the home team in the game so far. |
| `total_away_comp_yac_epa` | `number` | Cumulative total completions yac EPA for the away team in the game so far. |
| `total_home_raw_air_epa` | `number` | Cumulative total raw air EPA for the home team in the game so far. |
| `total_away_raw_air_epa` | `number` | Cumulative total raw air EPA for the away team in the game so far. |
| `total_home_raw_yac_epa` | `number` | Cumulative total raw yac EPA for the home team in the game so far. |
| `total_away_raw_yac_epa` | `number` | Cumulative total raw yac EPA for the away team in the game so far. |
| `receive_2h_ko` | `number` | Binary indicator (1/0) that the play is in the first half and the possession team is the team receiving the second-half kickoff (the game's opening defense); mirrors nflfastR helper_add_ep_wp.R. |
| `posteam_spread` | `number` | Vegas point spread from the possession team's perspective (spread_line when the posteam is home, negated when it is away). |
| `elapsed_share` | `number` | Share of regulation elapsed at the start of the play, (3600 - game_seconds_remaining) / 3600, clipped to [0, 1]. |
| `spread_time` | `number` | WP-model feature: posteam_spread decayed by elapsed time, posteam_spread * exp(SPREAD_TIME_DECAY_EXPONENT * elapsed_share); set to 0 when no spread is available (use the naive WP model instead). |
| `Diff_Time_Ratio` | `number` | WP-model feature: score_differential inflated by elapsed time, score_differential / exp(SPREAD_TIME_DECAY_EXPONENT * elapsed_share). |
| `wp` | `number` | Estimated win probability for the posteam given the current situation at the start of the given play. |
| `vegas_wp` | `number` | Estimated win probability for the posteam given the current situation at the start of the given play, incorporating pre-game Vegas line. |
| `home_wp` | `number` | Estimated win probability for the home team. |
| `vegas_home_wp` | `number` | Estimated win probability for the home team incorporating pre-game Vegas line. |
| `away_wp` | `number` | Estimated win probability for the away team. |
| `def_wp` | `number` | Estimated win probability for the defteam. |
| `vegas_home_wpa` | `number` | Win probability added (WPA) for the home team: spread_adjusted model. |
| `vegas_wpa` | `number` | Win probability added (WPA) for the posteam: spread_adjusted model. |
| `wpa` | `number` | Win probability added (WPA) for the posteam. |
| `total_home_rush_wpa` | `number` | Cumulative total rushing WPA for the home team in the game so far. |
| `total_away_rush_wpa` | `number` | Cumulative total rushing WPA for the away team in the game so far. |
| `total_home_pass_wpa` | `number` | Cumulative total passing WPA for the home team in the game so far. |
| `total_away_pass_wpa` | `number` | Cumulative total passing WPA for the away team in the game so far. |
| `home_wp_post` | `number` | Estimated win probability for the home team at the end of the play. |
| `away_wp_post` | `number` | Estimated win probability for the away team at the end of the play. |
| `air_wpa` | `number` | WPA through the air (same logic as air_epa). |
| `yac_wpa` | `number` | WPA from yards after the catch (same logic as yac_epa). |
| `comp_air_wpa` | `number` | The air_wpa for completions only. |
| `comp_yac_wpa` | `number` | The yac_wpa for completions only. |
| `total_home_comp_air_wpa` | `number` | Cumulative total completions air WPA for the home team in the game so far. |
| `total_away_comp_air_wpa` | `number` | Cumulative total completions air WPA for the away team in the game so far. |
| `total_home_comp_yac_wpa` | `number` | Cumulative total completions yac WPA for the home team in the game so far. |
| `total_away_comp_yac_wpa` | `number` | Cumulative total completions yac WPA for the away team in the game so far. |
| `total_home_raw_air_wpa` | `number` | Cumulative total raw air WPA for the home team in the game so far. |
| `total_away_raw_air_wpa` | `number` | Cumulative total raw air WPA for the away team in the game so far. |
| `total_home_raw_yac_wpa` | `number` | Cumulative total raw yac WPA for the home team in the game so far. |
| `total_away_raw_yac_wpa` | `number` | Cumulative total raw yac WPA for the away team in the game so far. |
| `cp` | `number` | Numeric value indicating the probability for a complete pass based on comparable game situations. |
| `cpoe` | `number` | For a single pass play this is 1 - cp when the pass was completed or 0 - cp when the pass was incomplete. Analyzed for a whole game or season an indicator for the passer how much over or under expectation his completion percentage was. |
| `xpass` | `number` | Probability of dropback scaled from 0 to 1. |
| `pass_oe` | `number` | Dropback percent over expected on a given play scaled from 0 to 100. |
| `xyac_epa` | `number` | Expected value of EPA gained after the catch, starting from where the catch was made. Zero yards after the catch would be listed as zero EPA. |
| `xyac_mean_yardage` | `number` | Average expected yards after the catch based on where the ball was caught. |
| `xyac_median_yardage` | `number` | Median expected yards after the catch based on where the ball was caught. |
| `xyac_success` | `number` | Probability play earns positive EPA (relative to where play started) based on where ball was caught. |
| `xyac_fd` | `number` | Probability play earns a first down based on where the ball was caught. |
| `qbr_epa` | `number` | qb_epa floored at -5; a fumble play not below -5 reads -3.5 (QBR model input). |
| `weight` | `number` | Official weight, in pounds |
| `non_fumble_sack` | `boolean` | Whether the play was a sack that did not involve a fumble. |
| `sack_epa` | `number` | qbr_epa on sacks without a fumble, null on other plays (QBR model input). |
| `pass_epa` | `number` | qbr_epa on pass plays, null on other plays (QBR model input). |
| `rush_epa` | `number` | qbr_epa on rush plays, null on other plays (QBR model input). |
| `pen_epa` | `number` | qbr_epa on penalty plays, null on other plays (QBR model input). |
| `sack_weight` | `number` | Weight applied to the paired EPA term when aggregating (observed 0.6, 0.9, 1.0). |
| `pass_weight` | `number` | Weight applied to the paired EPA term when aggregating (observed 0.6, 0.9, 1.0). |
| `rush_weight` | `number` | Weight applied to the paired EPA term when aggregating (observed 0.6, 0.9, 1.0). |
| `pen_weight` | `number` | Weight applied to the paired EPA term when aggregating (observed 0.6, 0.9, 1.0). |
| `action_play` | `boolean` | True when qb_epa is non-zero (the play moved the QBR model's EPA), null when qb_epa is null (QBR model input). |
| `success` | `number` | Binary indicator whether epa \> 0 in the given play. |
| `first_down` | `number` | Binary indicator if the play ended in a first down. |
| `play` | `number` | Binary indicator: 1 if the play was a 'normal' play (including penalties), 0 otherwise. |
| `name` | `string` | Name, as reported by MFL but reordered into FirstName LastName instead of Last, First |
| `id` | `string` | ID of the player in the 'name' column. |
| `fantasy_player_name` | `string` | Name of the rusher on rush plays or receiver on pass plays (from official stats). |
| `fantasy_player_id` | `string` | ID of the rusher on rush plays or receiver on pass plays (from official stats). |
| `fantasy` | `string` | Name of the rusher on rush plays or receiver on pass plays. |
| `fantasy_id` | `string` | ID of the rusher on rush plays or receiver on pass plays. |
| `home_opening_kickoff` | `number` | 1 if the home team received the opening kickoff, 0 otherwise. |
| `go_wp` | `number` | Probability-weighted win probability of going for it on fourth down, first_down_prob * wp_succeed + (1 - first_down_prob) * wp_fail. |
| `first_down_prob` | `number` | Modeled probability of converting the fourth down if the offense goes for it. |
| `wp_succeed` | `number` | Mean win probability across the conversion outcomes, i.e. the WP conditional on converting the fourth down. |
| `wp_fail` | `number` | Mean win probability across the failure outcomes, i.e. the WP conditional on failing to convert. |
| `fg_make_prob` | `number` | Fourth downs only. Probability a field-goal attempt from this spot is good, from the bundled fg_model. |
| `make_fg_wp` | `number` | Win probability conditional on the field-goal attempt being good. |
| `miss_fg_wp` | `number` | Win probability conditional on the field-goal attempt being missed (opponent takes over at the spot). |
| `fg_wp` | `number` | Probability-weighted win probability of attempting the field goal, from the kicking team's perspective. |
| `punt_wp` | `number` | Probability-weighted win probability of punting, integrated over the modeled punt-landing distribution. |
| `go_boost` | `number` | nfl4th's headline number: 100 * (go_wp - max(fg_wp, punt_wp)), in win-probability percentage points. Positive means going for it is the higher-WP choice. |
| `go_wp_diff` | `number` | go_wp minus the best available option's WP, in win-probability units. 0 when going for it is the recommendation and \<= 0 otherwise. |
| `punt_wp_diff` | `number` | punt_wp minus the best available option's WP, in win-probability units. 0 when punting is the recommendation and \<= 0 otherwise. |
| `fg_wp_diff` | `number` | fg_wp minus the best available option's WP, in win-probability units. 0 when kicking is the recommendation and \<= 0 otherwise. |
| `fourth_down_recommendation` | `string` | The max-WP choice among go / punt / field_goal for the fourth-down state; null when the fourth-down or WP models are unavailable. |
| `old_game_id` | `string` | Legacy NFL game ID. |
| `game_date` | `string` | Date of the game. |
| `start_time` | `string` | Kickoff time in eastern time zone. |
| `stadium` | `string` | Name of the stadium |
| `stadium_id` | `string` | ID of the stadium the game was played in. (Source: Pro-Football-Reference) |
| `game_stadium` | `string` | Name of the stadium the game was played in. (Source: Pro-Football-Reference) |
| `weather` | `string` | String describing the weather including temperature, humidity and wind (direction and speed). Doesn't change during the game! |
| `location` | `string` | Either Home if the home team is playing in their home stadium, or Neutral if the game is being played at a neutral location. This still shows as Home for games between the Giants and Jets even though they share the same home stadium. |
| `total` | `number \| bigint` | The sum of each team's score in the game. Equals h_score + v_score. Is NA for games which haven't yet been played. Convenient for evaluating over/under total bets. |
| `div_game` | `number \| bigint` | Binary indicator of whether or not game was played by 2 teams in the same division. |
| `surface` | `string` | What type of ground the game was played on. (Source: Pro-Football-Reference) |
| `temp` | `number \| bigint` | The temperature at the stadium only for 'roof' = 'outdoors' or 'open'.(Source: Pro-Football-Reference) |
| `wind` | `number \| bigint` | The speed of the wind in miles/hour only for 'roof' = 'outdoors' or 'open'. (Source: Pro-Football-Reference) |
| `home_coach` | `string` | First and last name of the home team coach. (Source: Pro-Football-Reference) |
| `away_coach` | `string` | First and last name of the away team coach. (Source: Pro-Football-Reference) |
| `nfl_api_id` | `string` | UUID of the game in the new NFL API. |
| `passer_jersey_number` | `number \| bigint` | Jersey number of the passer. |
| `rusher_jersey_number` | `number \| bigint` | Jersey number of the rusher. |
| `receiver_jersey_number` | `number \| bigint` | Jersey number of the receiver. |
| `jersey_number` | `number \| bigint` | Jersey number. Often useful for joins by name/team/jersey. |

## `loadNflRatingsWeekly`

Release: [nfl_ratings_weekly](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_ratings_weekly) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_ratings_weekly/nfl_ratings_weekly_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflRatingsWeekly({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_ratings_weekly(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflRatingsWeeklyRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | 4 digit number indicating to which season(s) the specified timeframe belongs to. |
| `team_id` | `string` | Team identifier for the club the rating row describes, shown as an abbreviation such as "ARI" or "BUF". Together with season and as_of_week it forms the row key. |
| `adj_off_epa` | `number` | Opponent-adjusted offensive EPA per play for the team as of this week. |
| `adj_def_epa` | `number` | Opponent-adjusted defensive EPA per play for the team as of this week (negative is better for the defense). |
| `adj_st_epa` | `number` | Opponent-adjusted special-teams EPA per play for the team as of this week. |
| `adj_net` | `number` | Opponent-adjusted net EPA per play -- the team's offensive rating less its defensive rating. |
| `games` | `number \| bigint` | Games the team played in the fitted window: those with a gameday strictly before as_of_week's first kickoff, the only games the rating for that week saw. |
| `off_rank` | `number \| bigint` | Team's rank (1-32) on adjusted offensive EPA as of this week. |
| `def_rank` | `number \| bigint` | Team's rank (1-32) on adjusted defensive EPA as of this week. |
| `net_rank` | `number \| bigint` | Team's rank (1-32) on adjusted net EPA as of this week. |
| `net_z` | `number` | Adjusted net rating expressed as a z-score across the league that week. |
| `as_of_week` | `number` | Week through which the rating was computed; the row is the team's standing at that point in the season. |

## `loadNflPercentiles`

Release: [nfl_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_percentiles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_percentiles/percentiles_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflPercentiles({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_percentiles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflPercentilesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pctile` | `number` | Percentile level of the row, 0.01 to 0.99 (the 1st to 99th percentile). |
| `GEI` | `number` | Value of game excitement index at the percentile this row reports. |
| `EPAplay` | `number` | Value of EPA generated per play at the percentile this row reports. |
| `pass_success` | `number` | Value of success rate on pass plays at the percentile this row reports. |
| `rush_success` | `number` | Value of success rate on rush plays at the percentile this row reports. |
| `early_down_success` | `number` | Value of success rate on early downs at the percentile this row reports. |
| `early_down_EPA` | `number` | Value of EPA per early-down play at the percentile this row reports. |
| `late_down_success` | `number` | Value of success rate on late downs at the percentile this row reports. |
| `success` | `number` | Value of success rate across the team plays at the percentile this row reports. |
| `yardsplay` | `number` | Value of yards per play (an interception counts as 0 yards) at the percentile this row reports. |
| `dropbacks` | `number` | Value of dropbacks taken by the passer at the percentile this row reports. |
| `rushes` | `number` | Value of rushing attempts at the percentile this row reports. |
| `EPAdropback` | `number` | Value of EPA generated per dropback at the percentile this row reports. |
| `EPArush` | `number` | Value of EPA generated per rushing attempt at the percentile this row reports. |
| `yardsdropback` | `number` | Value of yards per dropback at the percentile this row reports. |
| `pass_explosive` | `number` | Value of explosive-play rate on pass plays at the percentile this row reports. |
| `rush_explosive` | `number` | Value of explosive-play rate on rush plays at the percentile this row reports. |
| `explosive` | `number` | Value of explosive-play rate at the percentile this row reports. |
| `third_down_success` | `number` | Value of success rate on third down at the percentile this row reports. |
| `red_zone_success` | `number` | Value of success rate in the red zone at the percentile this row reports. |
| `play_stuffed` | `number` | Value of run-stuff rate (the share of rushes stopped for 0 or fewer yards) at the percentile this row reports. |
| `nonExplosiveEpaPerPlay` | `number` | Value of EPA per play excluding explosive plays at the percentile this row reports. |
| `havoc` | `number` | Value of havoc rate at the percentile this row reports. |
| `yardsrush` | `number` | Value of yards per rush at the percentile this row reports. |
| `lineyards` | `number` | Value of line yards per rush at the percentile this row reports. |
| `opportunity_run` | `number` | Value of opportunity-run rate (the share of rushes gaining 4 or more yards) at the percentile this row reports. |
| `third_down_distance` | `number` | Value of average yards to go on third down at the percentile this row reports. |
| `run_stopped` | `number` | Value of the run-stop rate at the percentile this row reports. A team-game's rate is its share of carries (a QB scramble counts as a carry, as in sdv-py's box score) that gain 2 yards or fewer, the box score's rushing_stopped_rate. |
| `power_success` | `number` | Value of the power success rate at the percentile this row reports. A team-game's rate is its 3rd- and 4th-down carries with under 2 yards to go that gain the distance, over those carries (the box score's rushing_power_success_rate); team-games with fewer than 2 such attempts are left out. |
| `season` | `number \| bigint` | Season of the ladder (the regular season the team-games come from). |

## `loadNflNgs`

Release: [nfl_ngs_passing](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_ngs_passing) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_ngs_passing/ngs_passing_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2009); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflNgs({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_ngs(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflNgsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | 4 digit number indicating to which season(s) the specified timeframe belongs to. |
| `season_type` | `string` | REG or POST indicating if the timeframe belongs to regular or post season. |
| `week` | `number \| bigint` | Season week. |
| `scope` | `string` | Aggregation scope of the row -- "season" for the season-to-date aggregate (always week 0) or "week" for a single week's statboard (week 0 is preseason week 0). |
| `threshold` | `number \| bigint` | Minimum-attempts qualifying threshold NGS applied to the statboard the row came from (differs between weekly and season scopes). |
| `games_played` | `number \| bigint` | Number of games the player appeared in over the row's scope (e.g., 3). |
| `player_name` | `string` | Full name of player |
| `position` | `string` | Primary position as reported by NFL.com |
| `team_id` | `string` | NFL internal four-digit team id, as a string, of the team on this row (e.g., "0325"). |
| `player_gsis_id` | `string` | Unique identifier of the player |
| `player_display_name` | `string` | Full name of the player |
| `player_short_name` | `string` | Short version of player's name |
| `player_esb_id` | `string` | NFL Elias Sports Bureau (ESB) player id, a letter-digit key such as "MAH047439" shared across NFL data products. |
| `player_position_group` | `string` | Roster position group the player is listed under (e.g. "QB", "WR", "RB"). |
| `player_position` | `string` | Position of the player accordinng to NGS |
| `player_jersey_number` | `number \| bigint` | Player's jersey number |
| `player_current_team_id` | `string` | NFL internal four-digit team id, as a zero-padded string, of the player's current team (e.g., "1400"). |
| `player_season` | `number \| bigint` | Season the embedded player record was resolved against; mirrors season. |
| `player_gsis_it_id` | `string` | Integer NFL GSIS "IT" player id used by the league's internal tracking systems; a second id alongside the string player_gsis_id. |
| `player_smart_id` | `string` | NFL "smart id", a UUID-style player identifier shared across NFL data products. |
| `player_first_name` | `string` | Player's first name |
| `player_last_name` | `string` | Player's last name |
| `player_football_name` | `string` | Name the player goes by on the field and in broadcasts (e.g. "Patrick"), which can differ from the legal first name. |
| `player_ngs_position` | `string` | Position as classified by the Next Gen Stats tracking model, which can differ from the roster position. |
| `player_ngs_position_group` | `string` | Position group the Next Gen Stats tracking model assigns the player to (e.g. "QB", "WR"). |
| `player_uniform_number` | `string` | Jersey number as the zero-padded string NGS lists it (e.g. "07"). |
| `player_status` | `string` | Roster status code of the player at capture time (e.g. "ACT" active, "RES" reserve, "CUT", "DEV" practice squad). |
| `player_headshot` | `string` | URL template for the player's headshot image on the NFL static image host, with a literal "\{formatInstructions\}" placeholder to fill in with image transformation parameters before use. |
| `attempts` | `number \| bigint` | The number of pass attempts as defined by the NFL. |
| `completions` | `number \| bigint` | The number of completed passes. |
| `interceptions` | `number \| bigint` | The number of interceptions thrown. |
| `completion_percentage` | `number` | Percentage of completed passes |
| `expected_completion_percentage` | `number` | Using a passer's Completion Probability on every play, determine what a passer's completion percentage is expected to be. |
| `completion_percentage_above_expectation` | `number` | A passer's actual completion percentage compared to their Expected Completion Percentage. |
| `pass_yards` | `number \| bigint` | Number of yards gained on pass plays |
| `pass_touchdowns` | `number \| bigint` | Number of touchdowns scored on pass plays |
| `passer_rating` | `number` | Overall NFL passer rating |
| `avg_time_to_throw` | `number` | Average time elapsed from the time of snap to throw on every pass attempt for a passer (sacks excluded). |
| `avg_intended_air_yards` | `number` | Average air yards on all attempted passes |
| `avg_completed_air_yards` | `number` | Average air yards on completed passes |
| `avg_air_yards_differential` | `number` | Air Yards Differential is calculated by subtracting the passer's average Intended Air Yards from his average Completed Air Yards. This stat indicates if he is on average attempting deep passes than he on average completes. |
| `avg_air_distance` | `number` | A receiver's average depth of target |
| `max_air_distance` | `number` | A receiver's maximum depth of target |
| `max_completed_air_distance` | `number` | Air Distance is the amount of yards the ball has traveled on a pass, from the point of release to the point of reception (as the crow flies). Unlike Air Yards, Air Distance measures the actual distance the passer throws the ball. |
| `avg_air_yards_to_sticks` | `number` | Air Yards to the Sticks shows the amount of Air Yards ahead or behind the first down marker on all attempts for a passer. The metric indicates if the passer is attempting his passes past the 1st down marker, or if he is relying on his skill position players to make yards after catch. |
| `aggressiveness` | `number` | Aggressiveness tracks the amount of passing attempts a quarterback makes that are into tight coverage, where there is a defender within 1 yard or less of the receiver at the time of completion or incompletion. AGG is shown as a % of attempts into tight windows over all passing attempts. |
| `player_season_type` | `string` | Season type (PRE, REG, POST) of the embedded player record; mirrors season_type. |
| `player_week` | `number \| bigint` | Week of the embedded player record; mirrors week. |

## `loadNflRosters`

Release: [rosters](https://github.com/nflverse/nflverse-data/releases/tag/rosters) · asset `https://github.com/nflverse/nflverse-data/releases/download/rosters/roster_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1920); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | NFL season (year) the roster entry applies to. |
| `team` | `string` | Team abbreviation in the nflverse standard (relocations folded, e.g. 'OAK' -\> 'LV', 'SD' -\> 'LAC', 'STL' -\> 'LA'). |
| `position` | `string` | Position the player is listed at on the roster (e.g. 'QB', 'WR', 'CB'). |
| `depth_chart_position` | `string` | Fine-grained depth-chart position label, which may differ from the broader position group. |
| `jersey_number` | `number` | Uniform (jersey) number the player wears. |
| `status` | `string` | Roster status code for the player (e.g. 'ACT' active, 'INA' inactive, 'RES' reserve/injured). |
| `full_name` | `string` | Player's full display name. |
| `first_name` | `string` | Player's first (given) name. |
| `last_name` | `string` | Player's last (family) name. |
| `birth_date` | `Date` | Player's date of birth (YYYY-MM-DD). |
| `height` | `number` | Player's height in inches. |
| `weight` | `number` | Player's listed weight in pounds. |
| `college` | `string` | College or university the player attended. |
| `gsis_id` | `string` | NFL GSIS player identifier — the canonical nflverse player key used to join across datasets. |
| `espn_id` | `string` | ESPN player identifier for cross-system joins. |
| `sportradar_id` | `string` | Sportradar player identifier for cross-system joins. |
| `yahoo_id` | `string` | Yahoo Sports player identifier for cross-system joins. |
| `rotowire_id` | `string` | RotoWire player identifier for cross-system joins. |
| `pff_id` | `string` | Pro Football Focus (PFF) player identifier for cross-system joins. |
| `pfr_id` | `string` | Pro Football Reference (PFR) player identifier for cross-system joins. |
| `fantasy_data_id` | `string` | FantasyData player identifier for cross-system joins. |
| `sleeper_id` | `string` | Sleeper player identifier for cross-system joins. |
| `years_exp` | `number` | Number of accrued NFL seasons of experience for the player. |
| `headshot_url` | `string` | URL of the player's headshot image. |
| `ngs_position` | `string` | Player's position as classified by NFL Next Gen Stats. |
| `week` | `number` | Week of the season the roster snapshot applies to (weekly rosters only). |
| `game_type` | `string` | Type of game the roster snapshot applies to (e.g. 'REG', 'POST'). |
| `status_description_abbr` | `string` | Abbreviated roster status description code from the source feed. |
| `football_name` | `string` | Player's preferred football (commonly used) first name. |
| `esb_id` | `string` | Elias Sports Bureau (ESB) player identifier used for official NFL record-keeping. |
| `gsis_it_id` | `string` | NFL GSIS internal tracking identifier for the player. |
| `smart_id` | `string` | NFL SMART player identifier (GUID) used across modern NFL data feeds. |
| `entry_year` | `number` | Calendar year the player first entered the NFL. |
| `rookie_year` | `number` | Calendar year of the player's rookie season. |
| `draft_club` | `string` | Team abbreviation of the club that drafted the player. |
| `draft_number` | `number` | Overall pick number at which the player was selected in the NFL draft. |

## `loadNflWeeklyRosters`

Release: [weekly_rosters](https://github.com/nflverse/nflverse-data/releases/tag/weekly_rosters) · asset `https://github.com/nflverse/nflverse-data/releases/download/weekly_rosters/roster_weekly_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflWeeklyRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_weekly_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflWeeklyRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | NFL season (year) the weekly roster snapshot applies to. |
| `team` | `string` | Team abbreviation in the nflverse standard (relocations folded, e.g. 'OAK' -\> 'LV', 'SD' -\> 'LAC', 'STL' -\> 'LA'). |
| `position` | `string` | Position the player is listed at on the roster (e.g. 'QB', 'WR', 'CB'). |
| `depth_chart_position` | `string` | Fine-grained depth-chart position label, which may differ from the broader position group. |
| `jersey_number` | `number` | Uniform (jersey) number the player wears. |
| `status` | `string` | Roster status code for the player (e.g. 'ACT' active, 'INA' inactive, 'RES' reserve/injured). |
| `full_name` | `string` | Player's full display name. |
| `first_name` | `string` | Player's first (given) name. |
| `last_name` | `string` | Player's last (family) name. |
| `birth_date` | `Date` | Player's date of birth (YYYY-MM-DD). |
| `height` | `number` | Player's height in inches. |
| `weight` | `number` | Player's listed weight in pounds. |
| `college` | `string` | College or university the player attended. |
| `gsis_id` | `string` | NFL GSIS player identifier — the canonical nflverse player key used to join across datasets. |
| `espn_id` | `string` | ESPN player identifier for cross-system joins. |
| `sportradar_id` | `string` | Sportradar player identifier for cross-system joins. |
| `yahoo_id` | `string` | Yahoo Sports player identifier for cross-system joins. |
| `rotowire_id` | `string` | RotoWire player identifier for cross-system joins. |
| `pff_id` | `string` | Pro Football Focus (PFF) player identifier for cross-system joins. |
| `pfr_id` | `string` | Pro Football Reference (PFR) player identifier for cross-system joins. |
| `fantasy_data_id` | `string` | FantasyData player identifier for cross-system joins. |
| `sleeper_id` | `string` | Sleeper player identifier for cross-system joins. |
| `years_exp` | `number` | Number of accrued NFL seasons of experience for the player. |
| `headshot_url` | `string` | URL of the player's headshot image. |
| `ngs_position` | `string` | Player's position as classified by NFL Next Gen Stats. |
| `week` | `number` | Week of the season the weekly roster snapshot applies to. |
| `game_type` | `string` | Type of game the weekly roster snapshot applies to (e.g. 'REG', 'POST'). |
| `status_description_abbr` | `string` | Abbreviated roster status description code from the source feed. |
| `football_name` | `string` | Player's preferred football (commonly used) first name. |
| `esb_id` | `string` | Elias Sports Bureau (ESB) player identifier used for official NFL record-keeping. |
| `gsis_it_id` | `string` | NFL GSIS internal tracking identifier for the player. |
| `smart_id` | `string` | NFL SMART player identifier (GUID) used across modern NFL data feeds. |
| `entry_year` | `number` | Calendar year the player first entered the NFL. |
| `rookie_year` | `number` | Calendar year of the player's rookie season. |
| `draft_club` | `string` | Team abbreviation of the club that drafted the player. |
| `draft_number` | `number` | Overall pick number at which the player was selected in the NFL draft. |

## `loadNflDepthCharts`

Release: [depth_charts](https://github.com/nflverse/nflverse-data/releases/tag/depth_charts) · asset `https://github.com/nflverse/nflverse-data/releases/download/depth_charts/depth_charts_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2001); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflDepthCharts({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_depth_charts(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflDepthChartsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `dt` | `string` | The timestamp (ISO8601-formatted text) indicating when the data record was loaded. Can be used to assign the data set to a specific point in time during the season. |
| `team` | `string` | NFL team. Uses official abbreviations as per NFL.com |
| `player_name` | `string` | Full name of player |
| `espn_id` | `string` | ESPN ID - usual format is an integer with ~5 digits |
| `gsis_id` | `string` | Game Stats and Info Service ID: the primary ID for play-by-play data. |
| `pos_grp_id` | `string` | Player position group identifier |
| `pos_grp` | `string` | Player position group: formation of offense, defense, or special teams |
| `pos_id` | `string` | Player position identifier |
| `pos_name` | `string` | Player position name |
| `pos_abb` | `string` | Player position abbreviation |
| `pos_slot` | `number` | A number assigned to each position in a formation |
| `pos_rank` | `number` | Player's rank on depth chart grouped by pos_slot |

## `loadNflInjuries`

Release: [injuries](https://github.com/nflverse/nflverse-data/releases/tag/injuries) · asset `https://github.com/nflverse/nflverse-data/releases/download/injuries/injuries_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2009); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflInjuries({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_injuries(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflInjuriesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | 4 digit number indicating to which season(s) the specified timeframe belongs to. |
| `season_type` | `string` | REG or POST indicating if the timeframe belongs to regular or post season. |
| `game_type` | `string` | The most recent game type of that season that a player appeared on the roster. |
| `team` | `string` | NFL team. Uses official abbreviations as per NFL.com |
| `week` | `number` | Season week. |
| `gsis_id` | `string` | Game Stats and Info Service ID: the primary ID for play-by-play data. |
| `position` | `string` | Primary position as reported by NFL.com |
| `full_name` | `string` | Full name as per NFL.com |
| `first_name` | `string` | First name of player |
| `last_name` | `string` | Last name of player |
| `report_primary_injury` | `string` | Primary injury listed on official injury report |
| `report_secondary_injury` | `string` | Secondary injury listed on official injury report |
| `report_status` | `string` | Player's status for game on official injury report |
| `practice_primary_injury` | `string` | Primary injury listed on practice injury report |
| `practice_secondary_injury` | `string` | Secondary injury listed on practice injury report |
| `practice_status` | `string` | Player's participation in practice |

## `loadNflSnapCounts`

Release: [snap_counts](https://github.com/nflverse/nflverse-data/releases/tag/snap_counts) · asset `https://github.com/nflverse/nflverse-data/releases/download/snap_counts/snap_counts_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2012); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflSnapCounts({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_snap_counts(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflSnapCountsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Ten digit identifier for NFL game. |
| `pfr_game_id` | `string` | PFR game ID |
| `season` | `number` | 4 digit number indicating to which season(s) the specified timeframe belongs to. |
| `game_type` | `string` | The most recent game type of that season that a player appeared on the roster. |
| `week` | `number` | Season week. |
| `player` | `string` | Player name |
| `pfr_player_id` | `string` | ID from Pro Football Reference |
| `position` | `string` | Primary position as reported by NFL.com |
| `team` | `string` | NFL team. Uses official abbreviations as per NFL.com |
| `opponent` | `string` | Opposing team of player |
| `offense_snaps` | `number` | Number of snaps on offense |
| `offense_pct` | `number` | Percent of offensive snaps taken |
| `defense_snaps` | `number` | Number of snaps on defense |
| `defense_pct` | `number` | Percent of defensive snaps taken |
| `st_snaps` | `number` | Number of snaps on special teams |
| `st_pct` | `number` | Percent of special teams snaps taken |

## `loadNflPbpParticipation`

Release: [pbp_participation](https://github.com/nflverse/nflverse-data/releases/tag/pbp_participation) · asset `https://github.com/nflverse/nflverse-data/releases/download/pbp_participation/pbp_participation_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2016); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflPbpParticipation({ seasons: 2024, columns: ['nflverse_game_id', 'play_id', 'offense_formation', 'defenders_in_box'] });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_pbp_participation(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflPbpParticipationRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `nflverse_game_id` | `string` | nflverse identifier for games. Format is season, week, away_team, home_team |
| `old_game_id` | `string` | Legacy NFL game ID. |
| `play_id` | `string \| number` | Numeric play id that when used with game_id and drive provides the unique identifier for a single play. |
| `possession_team` | `string` | String abbreviation for the team with possession. |
| `offense_formation` | `string` | Formation the offense lines up in to snap the ball. |
| `offense_personnel` | `string` | The positions of the offensive personnel lined up on the field for a play. |
| `defenders_in_box` | `number` | Number of defensive players lined up in the box at the snap. |
| `defense_personnel` | `string` | The positions of the defensive personnel lined up on the field for a play. |
| `number_of_pass_rushers` | `number` | Number of defensive player who rushed the passer. |
| `players_on_play` | `string` | A list of every player on the field for the play, by gsis_id |
| `offense_players` | `string` | A list of every offensive player on the field for the play, by gsis_id |
| `defense_players` | `string` | A list of every defensive player on the field for the play, by gsis_id |
| `n_offense` | `number` | Number of offensive players on the field for the play |
| `n_defense` | `number` | Number of defensive players on the field for the play |
| `ngs_air_yards` | `number` | Legacy column. For 2023 and prior years, reflects the distance (in yards) that the ball traveled in the air on a given passing play as tracked by NGS. Is NA for 2024 on--we advise instead using the air_yards column from nflreadr::load_pbp() moving forward. |
| `time_to_throw` | `number` | Duration (in seconds) between the time of the ball being snapped and the time of release of a pass attempt |
| `was_pressure` | `boolean` | A boolean indicating whether or not the QB was pressured on a play |
| `route` | `string` | A string indicating the route the primary receiver on a play took. Has the following possible values: "CORNER", "DEEP OUT", "GO", "HITCH/CURL", "IN/DIG", "POST", "QUICK OUT", "SCREEN", "SHALLOW CROSS/DRAG", "SLANT", "SWING", "TEXAS/ANGLE", "WHEEL". |
| `defense_man_zone_type` | `string` | A string indicating whether the defense was in man or zone coverage on a play |
| `defense_coverage_type` | `string` | A string indicating what type of cover the defense was in on a play. Has one of the following values: "COVER_0", "COVER_1", "COVER_2", "2_MAN", "COVER_3", "COVER_4", "COVER_6", "COVER_9", "COMBO", "BLOWN". |
| `offense_names` | `string` | A string listing all of the names of offensive players in the order of their gsis_ids in offense_players. |
| `defense_names` | `string` | A string listing all of the names of defensive players in the order of their gsis_ids in defense_players. |
| `offense_positions` | `string` | A string listing all of the positions of offensive players in the order of their gsis_ids in offense_players. |
| `defense_positions` | `string` | A string listing all of the positions of defensive players in the order of their gsis_ids in defense_players. |
| `offense_numbers` | `string` | A string listing all of the numbers of offensive players in the order of their gsis_ids in offense_players. |
| `defense_numbers` | `string` | A string listing all of the numbers of defensive players in the order of their gsis_ids in defense_players. |

## `loadNflFtnCharting`

Release: [ftn_charting](https://github.com/nflverse/nflverse-data/releases/tag/ftn_charting) · asset `https://github.com/nflverse/nflverse-data/releases/download/ftn_charting/ftn_charting_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2022); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflFtnCharting({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_ftn_charting(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflFtnChartingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `ftn_game_id` | `string` | FTN game ID |
| `nflverse_game_id` | `string` | nflverse identifier for games. Format is season, week, away_team, home_team |
| `season` | `number` | 4 digit number indicating to which season(s) the specified timeframe belongs to. |
| `week` | `number` | Season week. |
| `ftn_play_id` | `string` | FTN play ID |
| `nflverse_play_id` | `string` | Play ID used by nflverse, corresponds to GSIS play ID |
| `starting_hash` | `string` | hash the ball was place(L = left, M = middle, R = right) |
| `qb_location` | `string` | pre-snap position of quarterback(U = under center, S = shotgun, P = pistol) |
| `n_offense_backfield` | `number` | number of players in the backfield at the snap |
| `n_defense_box` | `number` | Number of defenders aligned in the box at the time of the snap, as charted by FTN Data. |
| `is_no_huddle` | `boolean` | no huddle |
| `is_motion` | `boolean` | motion occurred on the play before or at the time of the snap |
| `is_play_action` | `boolean` | play-action pass |
| `is_screen_pass` | `boolean` | screen pass |
| `is_rpo` | `boolean` | play is considered run-pass option |
| `is_trick_play` | `boolean` | trick play |
| `is_qb_out_of_pocket` | `boolean` | quarterback moved out of pocket |
| `is_interception_worthy` | `boolean` | interception worthy pass |
| `is_throw_away` | `boolean` | quarterback thrown away |
| `read_thrown` | `string` | read the ball was thrown |
| `is_catchable_ball` | `boolean` | catchable ball(defined by throws that are generally on target that are not defended away) |
| `is_contested_ball` | `boolean` | contested ball(defined by whether or not the receiver is facing physical contact at the time of the catch) |
| `is_created_reception` | `boolean` | created reception(defined by a reception that only occurs due to an exceptional play by the receiver) |
| `is_drop` | `boolean` | receiver drop |
| `is_qb_sneak` | `boolean` | quarterback sneak |
| `n_blitzers` | `number` | number of blitzers |
| `n_pass_rushers` | `number` | number of pass rushers |
| `is_qb_fault_sack` | `boolean` | sack that is the fault of the quarterback |
| `date_pulled` | `Date` | Date the data was retrieved from the FTN Data API by nflverse jobs |

## `loadNflUsagePlayers`

Release: [espn_nfl_usage_players](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_players) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_players/usage_players_{season}.parquet`

:::caution[Coverage]
Published 2002-2026. position_group is null before 2014, when the feed starts carrying participant positions. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsagePlayers({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_players(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsagePlayersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the possession team (offense); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the possession team (offense), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `player_id` | `string` | ESPN athlete id of the player, as a string; null when the play-by-play named the player without an id (the row is then keyed on the name). |
| `player_name` | `string` | Player display name, as carried on the play-by-play participants; the season row carries the most frequent non-null name over their games, so a renamed player with a player_id keeps one row per team (a row with no player_id is keyed on its name, so a rename there splits it). |
| `position_group` | `string` | Position group of the player (QB, RB, WR, TE, OL, DL, LB, DB, K, P, ...) resolved from the play participants' ESPN position ids; null when no participant row carried a position for the player; the season row carries their most frequent non-null group, so a game with no group does not split their season. |
| `rushes` | `number \| bigint` | Rushing attempts on which the player was the rusher, on standing scrimmage plays (plays nullified by penalty are excluded). |
| `targets` | `number \| bigint` | Pass targets on which the player was the receiver, complete or not, on standing scrimmage plays. |
| `receptions` | `number \| bigint` | Targets the player caught (completed passes). |
| `touches` | `number \| bigint` | Rushes plus receptions. |
| `opportunities` | `number \| bigint` | Rushes plus targets -- the denominator of the per-opportunity rates. |
| `rush_yards` | `number` | Yards gained on the player's rushes (yds_rushed, falling back to the play's statYardage). |
| `receiving_yards` | `number` | Yards gained on the player's receptions (yds_receiving, falling back to statYardage); an incomplete target adds 0. |
| `first_downs` | `number \| bigint` | Rushes and targets of the player that created a first down (first_down_created); every touchdown run or catch is one. |
| `touchdowns` | `number \| bigint` | Rushes and targets of the player that scored an offensive touchdown. |
| `fd_or_td` | `number \| bigint` | Rushes and targets of the player that produced a first down or an offensive touchdown (a play counts once even when both flags are set). |
| `explosive_plays` | `number \| bigint` | Rushes and targets of the player flagged EPA_explosive on the play-by-play. |
| `successful_plays` | `number \| bigint` | Rushes and targets of the player flagged EPA_success (positive EPA) on the play-by-play. |
| `epa` | `number` | Play EPA summed over the player's rushes and targets. |
| `rush_epa` | `number` | Play EPA summed over the player's rushes, the rush part of epa (a rush with no EPA adds 0). |
| `target_epa` | `number` | Play EPA summed over the player's targets, the target part of epa (a target with no EPA adds 0). |
| `rz_rushes` | `number \| bigint` | Rushes by the player snapped in the red zone (rz_play: 20 or fewer yards to the end zone at the snap). |
| `rz_targets` | `number \| bigint` | Targets of the player snapped in the red zone. |
| `rz_touches` | `number \| bigint` | Touches (rushes plus receptions) by the player snapped in the red zone. |
| `rz_touchdowns` | `number \| bigint` | Red-zone rushes and targets of the player that scored an offensive touchdown. |
| `so_rushes` | `number \| bigint` | Rushes by the player snapped in scoring-opportunity territory (scoring_opp: 40 or fewer yards to the end zone at the snap). |
| `so_targets` | `number \| bigint` | Targets of the player snapped in scoring-opportunity territory. |
| `so_touches` | `number \| bigint` | Touches (rushes plus receptions) by the player snapped in scoring-opportunity territory. |
| `so_touchdowns` | `number \| bigint` | Scoring-opportunity rushes and targets of the player that scored an offensive touchdown. |
| `third_down_opportunities` | `number \| bigint` | Rushes and targets of the player that came on third down. |
| `third_down_conversions` | `number \| bigint` | Third-down rushes and targets of the player that converted (a first down or an offensive touchdown). |
| `third_down_expected` | `number` | Expected third-down conversions for the player: the league's bundled third-down yards-to-go conversion curve summed over the third-down opportunities; null when no curve was available. One curve for seasons up to 2014, another from 2015. |
| `team_targets` | `number \| bigint` | The team's targets over the same games, counting every standing scrimmage target whether or not a receiver was attributed -- the denominator of target_share. |
| `team_first_downs` | `number \| bigint` | The team's first downs created on standing scrimmage plays over the same games -- the denominator of first_down_share. |
| `team_touches` | `number \| bigint` | The team's rushes plus completions over the same games -- the denominator of touch_share. |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `fd_td_rate` | `number` | fd_or_td / opportunities: the share of opportunities that produced a first down or an offensive touchdown; null with no opportunities. |
| `explosive_rate` | `number` | explosive_plays / opportunities; null with no opportunities. |
| `success_rate` | `number` | successful_plays / opportunities; null with no opportunities. |
| `epa_per_opportunity` | `number` | epa / opportunities; null with no opportunities. |
| `rz_touchdown_rate` | `number` | rz_touchdowns / rz_touches; null with no red-zone touches. |
| `so_touchdown_rate` | `number` | so_touchdowns / so_touches; null with no scoring-opportunity touches. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities; null with no third downs. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected: conversions above the distance-adjusted expectation; null when no curve was available. |
| `epa_per_rush` | `number` | rush_epa / rushes; null with no rushes. |
| `epa_per_target` | `number` | target_epa / targets; null with no targets. |
| `target_share` | `number` | targets / team_targets: the player's share of the team's targets over the same games. |
| `first_down_share` | `number` | first_downs / team_first_downs: the player's share of the team's first downs. |
| `touch_share` | `number` | touches / team_touches: the player's share of the team's touches. |

## `loadNflUsagePositionGroups`

Release: [espn_nfl_usage_position_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_position_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_position_groups/usage_position_groups_{season}.parquet`

:::caution[Coverage]
Built from ESPN play participants, which the NFL feed carries from 2014; earlier seasons have no asset (NoDataError).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsagePositionGroups({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_position_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsagePositionGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the possession team (offense); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the possession team (offense), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `position_group` | `string` | Position group of the player (QB, RB, WR, TE, OL, DL, LB, DB, K, P, ...) resolved from the play participants' ESPN position ids; null when no participant row carried a position for the player. |
| `rushes` | `number \| bigint` | Rushing attempts on which the position group was the rusher, on standing scrimmage plays (plays nullified by penalty are excluded). |
| `targets` | `number \| bigint` | Pass targets on which the position group was the receiver, complete or not, on standing scrimmage plays. |
| `receptions` | `number \| bigint` | Targets the position group caught (completed passes). |
| `touches` | `number \| bigint` | Rushes plus receptions. |
| `opportunities` | `number \| bigint` | Rushes plus targets -- the denominator of the per-opportunity rates. |
| `rush_yards` | `number` | Yards gained on the position group's rushes (yds_rushed, falling back to the play's statYardage). |
| `receiving_yards` | `number` | Yards gained on the position group's receptions (yds_receiving, falling back to statYardage); an incomplete target adds 0. |
| `first_downs` | `number \| bigint` | Rushes and targets of the position group that created a first down (first_down_created); every touchdown run or catch is one. |
| `touchdowns` | `number \| bigint` | Rushes and targets of the position group that scored an offensive touchdown. |
| `fd_or_td` | `number \| bigint` | Rushes and targets of the position group that produced a first down or an offensive touchdown (a play counts once even when both flags are set). |
| `explosive_plays` | `number \| bigint` | Rushes and targets of the position group flagged EPA_explosive on the play-by-play. |
| `successful_plays` | `number \| bigint` | Rushes and targets of the position group flagged EPA_success (positive EPA) on the play-by-play. |
| `epa` | `number` | Play EPA summed over the position group's rushes and targets. |
| `rush_epa` | `number` | Play EPA summed over the position group's rushes, the rush part of epa (a rush with no EPA adds 0). |
| `target_epa` | `number` | Play EPA summed over the position group's targets, the target part of epa (a target with no EPA adds 0). |
| `rz_rushes` | `number \| bigint` | Rushes by the position group snapped in the red zone (rz_play: 20 or fewer yards to the end zone at the snap). |
| `rz_targets` | `number \| bigint` | Targets of the position group snapped in the red zone. |
| `rz_touches` | `number \| bigint` | Touches (rushes plus receptions) by the position group snapped in the red zone. |
| `rz_touchdowns` | `number \| bigint` | Red-zone rushes and targets of the position group that scored an offensive touchdown. |
| `so_rushes` | `number \| bigint` | Rushes by the position group snapped in scoring-opportunity territory (scoring_opp: 40 or fewer yards to the end zone at the snap). |
| `so_targets` | `number \| bigint` | Targets of the position group snapped in scoring-opportunity territory. |
| `so_touches` | `number \| bigint` | Touches (rushes plus receptions) by the position group snapped in scoring-opportunity territory. |
| `so_touchdowns` | `number \| bigint` | Scoring-opportunity rushes and targets of the position group that scored an offensive touchdown. |
| `third_down_opportunities` | `number \| bigint` | Rushes and targets of the position group that came on third down. |
| `third_down_conversions` | `number \| bigint` | Third-down rushes and targets of the position group that converted (a first down or an offensive touchdown). |
| `third_down_expected` | `number` | Expected third-down conversions for the position group: the league's bundled third-down yards-to-go conversion curve summed over the third-down opportunities; null when no curve was available. One curve for seasons up to 2014, another from 2015. |
| `team_targets` | `number \| bigint` | The team's targets over the same games, counting every standing scrimmage target whether or not a receiver was attributed -- the denominator of target_share. |
| `team_first_downs` | `number \| bigint` | The team's first downs created on standing scrimmage plays over the same games -- the denominator of first_down_share. |
| `team_touches` | `number \| bigint` | The team's rushes plus completions over the same games -- the denominator of touch_share. |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `fd_td_rate` | `number` | fd_or_td / opportunities: the share of opportunities that produced a first down or an offensive touchdown; null with no opportunities. |
| `explosive_rate` | `number` | explosive_plays / opportunities; null with no opportunities. |
| `success_rate` | `number` | successful_plays / opportunities; null with no opportunities. |
| `epa_per_opportunity` | `number` | epa / opportunities; null with no opportunities. |
| `rz_touchdown_rate` | `number` | rz_touchdowns / rz_touches; null with no red-zone touches. |
| `so_touchdown_rate` | `number` | so_touchdowns / so_touches; null with no scoring-opportunity touches. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities; null with no third downs. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected: conversions above the distance-adjusted expectation; null when no curve was available. |
| `epa_per_rush` | `number` | rush_epa / rushes; null with no rushes. |
| `epa_per_target` | `number` | target_epa / targets; null with no targets. |
| `target_share` | `number` | targets / team_targets: the position group's share of the team's targets over the same games. |
| `first_down_share` | `number` | first_downs / team_first_downs: the position group's share of the team's first downs. |
| `touch_share` | `number` | touches / team_touches: the position group's share of the team's touches. |

## `loadNflUsageTackles`

Release: [espn_nfl_usage_tackles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_tackles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_tackles/usage_tackles_{season}.parquet`

:::caution[Coverage]
Built from ESPN play participants (tackler / assist ids), which the NFL feed carries from 2014; earlier seasons have no asset (NoDataError).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsageTackles({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_tackles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsageTacklesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `def_pos_team_id` | `string` | ESPN team id of the play's defense (the NFL build passes no game roster, so a tackle is not moved to the tackler's own team); joins to the ESPN teams dataset on team_id. |
| `def_pos_team` | `string` | Display name of the play's defense. The NFL build passes no game roster, so every tackle stays with the play's defense, including kickoff / punt coverage tackles and tackles after a turnover. |
| `player_id` | `string` | ESPN athlete id of the player, as a string; null when the play-by-play named the player without an id (the row is then keyed on the name). |
| `player_name` | `string` | Player display name, as carried on the play-by-play participants; the season row carries the most frequent non-null name over their games, so a renamed player with a player_id keeps one row per team (a row with no player_id is keyed on its name, so a rename there splits it). |
| `position_group` | `string` | Position group of the player (QB, RB, WR, TE, OL, DL, LB, DB, K, P, ...) resolved from the play participants' ESPN position ids; null when no participant row carried a position for the player; the season row carries their most frequent non-null group, so a game with no group does not split their season. |
| `tackles` | `number \| bigint` | Solo tackles credited to the player in the play participants (tackler_player_ids). |
| `assists` | `number \| bigint` | Assisted tackles credited to the player in the play participants (assisted_by_player_ids). |
| `scrimmage_tackle_points` | `number` | tackle_points (tackles plus 0.5 times assists) earned on the defense's own standing scrimmage snaps only -- kickoff, punt and field-goal coverage, plays a penalty wiped out and tackles after a turnover are excluded; tackle_share's numerator. |
| `tackle_points` | `number` | tackles plus 0.5 times assists. |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `team_tackle_points` | `number` | tackle_points summed over every player credited to the defense for the season, special-teams tackles included; tackle_share's denominator is the scrimmage-only total. |
| `team_scrimmage_tackle_points` | `number` | scrimmage_tackle_points summed over every player credited to the defense for the season; tackle_share's denominator. |
| `tackle_share` | `number` | scrimmage_tackle_points / team_scrimmage_tackle_points: the player's share of the defense's tackle points on its own standing scrimmage snaps -- kickoff, punt and field-goal coverage and plays a penalty wiped out are left out (the NFL build passes no game roster, so a tackle after a turnover stays with the play's defense and is shared); null when the defense has none. |

## `loadNflUsagePositionGroupTackles`

Release: [espn_nfl_usage_position_group_tackles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_position_group_tackles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_position_group_tackles/usage_position_group_tackles_{season}.parquet`

:::caution[Coverage]
Built from ESPN play participants, which the NFL feed carries from 2014; earlier seasons have no asset (NoDataError).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsagePositionGroupTackles({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_position_group_tackles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsagePositionGroupTacklesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `def_pos_team_id` | `string` | ESPN team id of the play's defense (the NFL build passes no game roster, so a tackle is not moved to the tackler's own team); joins to the ESPN teams dataset on team_id. |
| `def_pos_team` | `string` | Display name of the play's defense. The NFL build passes no game roster, so every tackle stays with the play's defense, including kickoff / punt coverage tackles and tackles after a turnover. |
| `position_group` | `string` | Position group of the player (QB, RB, WR, TE, OL, DL, LB, DB, K, P, ...) resolved from the play participants' ESPN position ids; null when no participant row carried a position for the player. |
| `tackles` | `number \| bigint` | Solo tackles credited to the position group in the play participants (tackler_player_ids). |
| `assists` | `number \| bigint` | Assisted tackles credited to the position group in the play participants (assisted_by_player_ids). |
| `scrimmage_tackle_points` | `number` | tackle_points (tackles plus 0.5 times assists) earned by the position group on the defense's own standing scrimmage snaps only -- kickoff, punt and field-goal coverage, plays a penalty wiped out and tackles after a turnover are excluded; tackle_share's numerator. |
| `tackle_points` | `number` | tackles plus 0.5 times assists. |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `team_tackle_points` | `number` | tackle_points summed over every player credited to the defense for the season, special-teams tackles included; tackle_share's denominator is the scrimmage-only total. |
| `team_scrimmage_tackle_points` | `number` | scrimmage_tackle_points summed over every position group credited to the defense for the season; tackle_share's denominator. |
| `tackle_share` | `number` | scrimmage_tackle_points / team_scrimmage_tackle_points: the position group's share of the defense's tackle points on its own standing scrimmage snaps -- kickoff, punt and field-goal coverage and plays a penalty wiped out are left out (the NFL build passes no game roster, so a tackle after a turnover stays with the play's defense and is shared); null when the defense has none. |

## `loadNflUsageTeams`

Release: [espn_nfl_usage_teams](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_teams) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_teams/usage_teams_{season}.parquet`

:::caution[Coverage]
Published 2002-2026. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsageTeams({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_teams(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsageTeamsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the possession team (offense); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the possession team (offense), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `plays` | `number \| bigint` | Standing scrimmage plays the offense ran (plays nullified by penalty are excluded). |
| `rushes` | `number \| bigint` | Rushing plays among the standing scrimmage plays. |
| `targets` | `number \| bigint` | Pass plays with a targeted receiver (the target flag). |
| `completions` | `number \| bigint` | Completed passes among the standing scrimmage plays. |
| `first_downs` | `number \| bigint` | Scrimmage plays that created a first down (first_down_created); every touchdown run or catch is one. |
| `touchdowns` | `number \| bigint` | Scrimmage plays that scored an offensive touchdown. |
| `explosive_plays` | `number \| bigint` | Scrimmage plays flagged EPA_explosive on the play-by-play. |
| `successful_plays` | `number \| bigint` | Scrimmage plays flagged EPA_success (positive EPA) on the play-by-play. |
| `epa` | `number` | Play EPA summed over the standing scrimmage plays. |
| `third_down_opportunities` | `number \| bigint` | Standing third-down scrimmage plays with a known distance plus third-down kneels. Kneels count only as attempts and are excluded from expected conversions. |
| `third_down_conversions` | `number \| bigint` | Third-down plays that produced a first down or an offensive touchdown. |
| `third_down_expected` | `number` | Expected third-down conversions: the league's bundled third-down yards-to-go conversion curve summed over the third-down plays; null when no curve was available. One curve for seasons up to 2014, another from 2015. |
| `rz_plays` | `number \| bigint` | Scrimmage plays snapped in the red zone (rz_play: 20 or fewer yards to the end zone at the snap). |
| `rz_successes` | `number \| bigint` | Red-zone plays flagged EPA_success. |
| `rz_epa` | `number` | Play EPA summed over the red-zone plays. |
| `rz_touchdowns` | `number \| bigint` | Red-zone plays that scored an offensive touchdown. |
| `rz_targets` | `number \| bigint` | Red-zone pass plays with a targeted receiver. |
| `rz_rushes` | `number \| bigint` | Red-zone rushing plays. |
| `rz_trips` | `number \| bigint` | Drives with at least one red-zone play. |
| `rz_points` | `number` | Drive points (touchdown 7, field goal 3, the offense''s own, scored from the drive''s plays as football.drive_points does) summed over the drives that reached the red zone. |
| `so_plays` | `number \| bigint` | Scrimmage plays snapped in scoring-opportunity territory (scoring_opp: 40 or fewer yards to the end zone at the snap). |
| `so_successes` | `number \| bigint` | Scoring-opportunity plays flagged EPA_success. |
| `so_epa` | `number` | Play EPA summed over the scoring-opportunity plays. |
| `so_touchdowns` | `number \| bigint` | Scoring-opportunity plays that scored an offensive touchdown. |
| `so_targets` | `number \| bigint` | Scoring-opportunity pass plays with a targeted receiver. |
| `so_rushes` | `number \| bigint` | Scoring-opportunity rushing plays. |
| `so_trips` | `number \| bigint` | Drives with at least one play snapped in scoring-opportunity territory (the opponent's 40). |
| `so_points` | `number` | Drive points (touchdown 7, field goal 3, the offense''s own, scored from the drive''s plays as football.drive_points does) summed over the drives that reached the opponent's 40. |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `success_rate` | `number` | successful_plays / plays; null with no plays. |
| `explosive_rate` | `number` | explosive_plays / plays; null with no plays. |
| `epa_per_play` | `number` | epa / plays; null with no plays. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities; null with no third downs. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected: conversions above the distance-adjusted expectation; null when no curve was available. |
| `rz_touchdown_rate` | `number` | rz_touchdowns / rz_trips: touchdowns per red-zone trip; null with no trips. |
| `rz_points_per_trip` | `number` | rz_points / rz_trips; null with no trips. |
| `rz_success_rate` | `number` | rz_successes / rz_plays; null with no red-zone plays. |
| `rz_epa_per_play` | `number` | rz_epa / rz_plays; null with no red-zone plays. |
| `so_touchdown_rate` | `number` | so_touchdowns / so_trips: touchdowns per scoring-opportunity trip; null with no trips. |
| `so_points_per_trip` | `number` | so_points / so_trips; null with no trips. |
| `so_success_rate` | `number` | so_successes / so_plays; null with no scoring-opportunity plays. |
| `so_epa_per_play` | `number` | so_epa / so_plays; null with no scoring-opportunity plays. |

## `loadNflUsageDriveScripting`

Release: [espn_nfl_usage_drive_scripting](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_drive_scripting) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_drive_scripting/usage_drive_scripting_{season}.parquet`

:::caution[Coverage]
Published 2002-2026. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsageDriveScripting({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_drive_scripting(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsageDriveScriptingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the possession team (offense); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the possession team (offense), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `script` | `string` | "scripted" for the offense's first two drives of each half, "non_scripted" for every other drive. |
| `drives` | `number \| bigint` | Drives of this script type (distinct drive.id values with at least one standing scrimmage play). |
| `plays` | `number \| bigint` | Standing scrimmage plays on those drives. |
| `epa` | `number` | Play EPA summed over those drives. |
| `successes` | `number \| bigint` | Plays flagged EPA_success on those drives. |
| `yards` | `number` | statYardage summed over the plays on those drives. |
| `points` | `number` | Drive points (touchdown 7, field goal 3, the offense''s own, scored from the drive''s plays as football.drive_points does) summed over those drives. |
| `touchdowns` | `number \| bigint` | Drives that included an offensive touchdown play. |
| `scoring_opps` | `number \| bigint` | Drives that reached scoring-opportunity territory (a play snapped 40 or fewer yards from the end zone). |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `epa_per_play` | `number` | epa / plays; null with no plays. |
| `success_rate` | `number` | successes / plays; null with no plays. |
| `yards_per_play` | `number` | yards / plays; null with no plays. |
| `points_per_drive` | `number` | points / drives; null with no drives. |
| `touchdown_rate` | `number` | touchdowns / drives: the share of drives that scored a touchdown; null with no drives. |
| `scoring_opp_rate` | `number` | scoring_opps / drives: the share of drives that reached the opponent's 40; null with no drives. |

## `loadNflUsageStKickers`

Release: [espn_nfl_usage_st_kickers](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_kickers) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_st_kickers/usage_st_kickers_{season}.parquet`

:::caution[Coverage]
Published 2002-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsageStKickers({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_st_kickers(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsageStKickersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the kicking team (the kicker's own team); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the kicking team (the kicker's own team), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `player_id` | `string` | ESPN athlete id of the player, as a string; null when the play-by-play named the player without an id (the row is then keyed on the name). |
| `player_name` | `string` | Player display name, as carried on the play-by-play participants; the season row carries the most frequent non-null name over their games, so a renamed player with a player_id keeps one row per team (a row with no player_id is keyed on its name, so a rename there splits it). |
| `kickoffs` | `number \| bigint` | Kickoffs by the kicker that stood (kicks nullified by penalty are excluded). |
| `kickoff_yards` | `number` | Kickoff distance summed over the kickoffs (yds_kickoff). |
| `kickoff_touchbacks` | `number \| bigint` | Kickoffs that resulted in a touchback. |
| `kickoff_onside` | `number \| bigint` | Onside kicks attempted by the kicker. |
| `kickoff_out_of_bounds` | `number \| bigint` | Kickoffs that went out of bounds. |
| `kickoff_returns_allowed` | `number \| bigint` | Kickoffs that were returned: not a touchback, onside, out of bounds or fair catch, and with a named returner. |
| `kickoff_return_yards_allowed` | `number` | Return yards allowed on the returned kickoffs. |
| `kickoff_return_tds_allowed` | `number \| bigint` | Returned kickoffs that were taken back for a touchdown. |
| `kickoff_epa` | `number` | Play EPA summed over the kickoffs from the kicking side (the play EPA negated, because the receiving team is the possession team on a kickoff). |
| `fg_attempts` | `number \| bigint` | Field-goal attempts by the kicker that stood (attempts nullified by penalty are excluded). |
| `fg_made` | `number \| bigint` | Field goals made by the kicker. |
| `fg_blocked` | `number \| bigint` | Field-goal attempts that were blocked (the play's type or text says so, whether or not a blocker is named). |
| `fg_0_39_attempts` | `number \| bigint` | Field-goal attempts from under 40 yards. |
| `fg_0_39_made` | `number \| bigint` | Field goals made from under 40 yards. |
| `fg_40_49_attempts` | `number \| bigint` | Field-goal attempts from 40 to 49 yards. |
| `fg_40_49_made` | `number \| bigint` | Field goals made from 40 to 49 yards. |
| `fg_50_plus_attempts` | `number \| bigint` | Field-goal attempts from 50 yards or more. |
| `fg_50_plus_made` | `number \| bigint` | Field goals made from 50 yards or more. |
| `fg_epa` | `number` | Play EPA summed over the field-goal attempts. |
| `xp_attempts` | `number \| bigint` | Extra-point kick attempts by the kicker that stood. |
| `xp_made` | `number \| bigint` | Extra-point kicks made by the kicker. |
| `fg_long` | `number` | Longest field goal made, in yards (a season maximum, not a sum). |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `kickoff_avg` | `number` | kickoff_yards / kickoffs; null with no kickoffs. |
| `kickoff_touchback_rate` | `number` | kickoff_touchbacks / kickoffs; null with no kickoffs. |
| `kickoff_return_avg_allowed` | `number` | kickoff_return_yards_allowed / kickoff_returns_allowed; null with no returns allowed. |
| `fg_pct` | `number` | fg_made / fg_attempts; null with no attempts. |
| `xp_pct` | `number` | xp_made / xp_attempts; null with no attempts. |

## `loadNflUsageStPunters`

Release: [espn_nfl_usage_st_punters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_punters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_st_punters/usage_st_punters_{season}.parquet`

:::caution[Coverage]
Published 2002-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsageStPunters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_st_punters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsageStPuntersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the punting team (the punter's own team); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the punting team (the punter's own team), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `player_id` | `string` | ESPN athlete id of the player, as a string; null when the play-by-play named the player without an id (the row is then keyed on the name). |
| `player_name` | `string` | Player display name, as carried on the play-by-play participants; the season row carries the most frequent non-null name over their games, so a renamed player with a player_id keeps one row per team (a row with no player_id is keyed on its name, so a rename there splits it). |
| `punts` | `number \| bigint` | Punts by the punter that stood (punts nullified by penalty are excluded). |
| `punt_yards` | `number` | Gross punt distance summed over the punts (yds_punted). |
| `punt_touchbacks` | `number \| bigint` | Punts that resulted in a touchback. |
| `punt_inside_20` | `number \| bigint` | Punts that landed inside the receiving team's 20: yards to the end zone at the snap minus punt distance between 0 and 20, touchbacks excluded. |
| `punt_fair_catches` | `number \| bigint` | Punts that were fair caught. |
| `punt_downed` | `number \| bigint` | Punts downed by the coverage team. |
| `punt_out_of_bounds` | `number \| bigint` | Punts that went out of bounds. |
| `punt_blocked` | `number \| bigint` | Punts by the punter that were blocked. |
| `punt_returns_allowed` | `number \| bigint` | Punts that were returned: not a touchback, fair catch, downed, out of bounds or blocked, and with a named returner. |
| `punt_return_yards_allowed` | `number` | Return yards allowed on the returned punts. |
| `punt_return_tds_allowed` | `number \| bigint` | Returned punts that were taken back for a touchdown. |
| `punt_epa` | `number` | Play EPA summed over the punts (the punting team is the possession team on a punt, so this already reads from the punter's side). |
| `punt_long` | `number` | Longest punt, in yards (a season maximum, not a sum). |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `punt_net_yards` | `number` | punt_yards minus punt_return_yards_allowed minus 20 yards per touchback. |
| `punt_avg` | `number` | punt_yards / punts: gross punting average; null with no punts. |
| `punt_net_avg` | `number` | punt_net_yards / punts: net punting average; null with no punts. |
| `punt_inside_20_rate` | `number` | punt_inside_20 / punts; null with no punts. |
| `punt_return_avg_allowed` | `number` | punt_return_yards_allowed / punt_returns_allowed; null with no returns allowed. |

## `loadNflUsageStReturners`

Release: [espn_nfl_usage_st_returners](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_returners) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_st_returners/usage_st_returners_{season}.parquet`

:::caution[Coverage]
Published 2002-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsageStReturners({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_st_returners(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsageStReturnersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the returning team (the returner's own team); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the returning team (the returner's own team), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `player_id` | `string` | ESPN athlete id of the player, as a string; null when the play-by-play named the player without an id (the row is then keyed on the name). |
| `player_name` | `string` | Player display name, as carried on the play-by-play participants; the season row carries the most frequent non-null name over their games, so a renamed player with a player_id keeps one row per team (a row with no player_id is keyed on its name, so a rename there splits it). |
| `kick_returns` | `number \| bigint` | Kickoff returns by the returner (kickoffs that were neither a touchback, onside, out of bounds nor fair caught). |
| `kick_return_yards` | `number` | Kickoff return yards summed over the returns (yds_kickoff_return). |
| `kick_return_tds` | `number \| bigint` | Kickoff returns that scored a touchdown. |
| `kick_return_epa` | `number` | Play EPA summed over the kickoff returns (the returning team is the possession team on a kickoff, so this reads from the returner's side). |
| `punt_returns` | `number \| bigint` | Punt returns by the returner (punts that were neither a touchback, fair catch, downed, out of bounds nor blocked). |
| `punt_return_yards` | `number` | Punt return yards summed over the returns (yds_punt_return). |
| `punt_return_tds` | `number \| bigint` | Punt returns that scored a touchdown. |
| `punt_return_epa` | `number` | Play EPA summed over the punt returns, negated so it reads from the return team's side (the punting team is the possession team on a punt). |
| `kick_return_long` | `number` | Longest kickoff return, in yards (a season maximum, not a sum). |
| `punt_return_long` | `number` | Longest punt return, in yards (a season maximum, not a sum). |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `kick_return_avg` | `number` | kick_return_yards / kick_returns; null with no kickoff returns. |
| `punt_return_avg` | `number` | punt_return_yards / punt_returns; null with no punt returns. |

## `loadNflUsageStBlocks`

Release: [espn_nfl_usage_st_blocks](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_blocks) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_st_blocks/usage_st_blocks_{season}.parquet`

:::caution[Coverage]
Published from 2005 (no block participants earlier); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsageStBlocks({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_st_blocks(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsageStBlocksRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `def_pos_team_id` | `string` | ESPN team id of the team that made the block (the defense on the kick). |
| `def_pos_team` | `string` | Display name of the team that made the block (the defense on the kick). |
| `player_id` | `string` | ESPN athlete id of the player, as a string; null when the play-by-play named the player without an id (the row is then keyed on the name). |
| `player_name` | `string` | Player display name, as carried on the play-by-play participants; the season row carries the most frequent non-null name over their games, so a renamed player with a player_id keeps one row per team (a row with no player_id is keyed on its name, so a rename there splits it). |
| `punt_blocks` | `number \| bigint` | Punts the player blocked (credited as the punt_block_player on the play). |
| `fg_blocks` | `number \| bigint` | Field-goal attempts the player blocked (credited as the fg_block_player on the play). |
| `blocks` | `number \| bigint` | punt_blocks plus fg_blocks. |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |

## `loadNflUsageStTeam`

Release: [espn_nfl_usage_st_team](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_usage_st_team) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_usage_st_team/usage_st_team_{season}.parquet`

:::caution[Coverage]
Published 2002-2026. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflUsageStTeam({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_usage_st_team(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflUsageStTeamRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the team (its own kicking, punting and returns, plus what it allowed); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team (its own kicking, punting and returns, plus what it allowed), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `kickoffs` | `number \| bigint` | Kickoffs by the team that stood (kicks nullified by penalty are excluded). |
| `kickoff_touchbacks` | `number \| bigint` | The team's kickoffs that resulted in a touchback. |
| `kickoff_returns_allowed` | `number \| bigint` | Kickoffs that were returned: not a touchback, onside, out of bounds or fair catch, and with a named returner. |
| `kickoff_return_yards_allowed` | `number` | Return yards allowed on the team's returned kickoffs. |
| `kickoff_return_tds_allowed` | `number \| bigint` | The team's kickoffs that were returned for a touchdown. |
| `kickoff_epa` | `number` | Play EPA summed over the kickoffs from the kicking side (the play EPA negated, because the receiving team is the possession team on a kickoff). |
| `kick_returns` | `number \| bigint` | Kickoff returns by the team (kickoffs received that were neither a touchback, onside, out of bounds nor fair caught). |
| `kick_return_yards` | `number` | Kickoff return yards summed over the team's returns (yds_kickoff_return). |
| `kick_return_tds` | `number \| bigint` | The team's kickoff returns that scored a touchdown. |
| `kick_return_epa` | `number` | Play EPA summed over the team's kickoff returns (the returning team is the possession team on a kickoff). |
| `punts` | `number \| bigint` | Punts by the team that stood (punts nullified by penalty are excluded). |
| `punt_yards` | `number` | Gross punt distance summed over the team's punts (yds_punted). |
| `punt_touchbacks` | `number \| bigint` | The team's punts that resulted in a touchback. |
| `punts_blocked` | `number \| bigint` | The team's punts that were blocked. |
| `punt_returns_allowed` | `number \| bigint` | Punts that were returned: not a touchback, fair catch, downed, out of bounds or blocked, and with a named returner. |
| `punt_return_yards_allowed` | `number` | Return yards allowed on the team's returned punts. |
| `punt_return_tds_allowed` | `number \| bigint` | The team's punts that were returned for a touchdown. |
| `punt_epa` | `number` | Play EPA summed over the team's punts (the punting team is the possession team on a punt). |
| `punt_returns` | `number \| bigint` | Punt returns by the team (punts received that were neither a touchback, fair catch, downed, out of bounds nor blocked). |
| `punt_return_yards` | `number` | Punt return yards summed over the team's returns (yds_punt_return). |
| `punt_return_tds` | `number \| bigint` | The team's punt returns that scored a touchdown. |
| `punt_return_epa` | `number` | Play EPA summed over the team's punt returns, negated so it reads from the return team's side. |
| `fg_attempts` | `number \| bigint` | The team's field-goal attempts that stood. |
| `fg_made` | `number \| bigint` | The team's field goals made. |
| `fgs_blocked` | `number \| bigint` | The team's field-goal attempts that were blocked. |
| `fg_epa` | `number` | Play EPA summed over the team's field-goal attempts. |
| `punt_blocks_by` | `number \| bigint` | Opponent punts the team blocked. |
| `fg_blocks_by` | `number \| bigint` | Opponent field-goal attempts the team blocked. |
| `games` | `number` | Per-game rows summed into this season row -- the games in which this key appeared in the section -- so it counts games with activity, not games played. |
| `punt_net_yards` | `number` | punt_yards minus punt_return_yards_allowed minus 20 yards per touchback. |
| `kickoff_touchback_rate` | `number` | kickoff_touchbacks / kickoffs; null with no kickoffs. |
| `kickoff_return_avg_allowed` | `number` | kickoff_return_yards_allowed / kickoff_returns_allowed; null with no returns allowed. |
| `fg_pct` | `number` | fg_made / fg_attempts; null with no attempts. |
| `punt_avg` | `number` | punt_yards / punts: gross punting average; null with no punts. |
| `punt_net_avg` | `number` | punt_net_yards / punts: net punting average; null with no punts. |
| `punt_return_avg_allowed` | `number` | punt_return_yards_allowed / punt_returns_allowed; null with no returns allowed. |
| `kick_return_avg` | `number` | kick_return_yards / kick_returns; null with no kickoff returns. |
| `punt_return_avg` | `number` | punt_return_yards / punt_returns; null with no punt returns. |

## `loadNflTeamPowerIndex`

Release: [espn_nfl_team_power_index](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_team_power_index) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_team_power_index/team_power_index_{season}.parquet`

:::caution[Coverage]
ESPN's Football Power Index table, one row per team and read date (as_of_date): the rating, its offense, defense and special teams parts, efficiencies, schedule ranks and season odds. Seasons to 2025 were read once and hold the last table ESPN computed; from 2026 a row per team is added every day, so keep the last as_of_date for the newest table. last_updated says when ESPN computed it, and that is not always the end of a season: 2015 to 2019 were all computed in October 2020 and 2022 says December 2022. For college football use load_cfb_fpi_weekly.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflTeamPowerIndex({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_team_power_index(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflTeamPowerIndexRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | UTC date the table was read from ESPN. The current season has one read a day; a season finished before daily reads began has one. Use `last_updated` for the age of the ratings. |
| `league` | `string` | League of the table, always `nfl` here. |
| `season` | `number \| bigint` | Season, named by the year it starts. |
| `last_updated` | `Date` | UTC time ESPN stamps on the table. It can predate the rest of the row: NFL 2022 and NBA 2022 say December 2022 beside a full-season record. |
| `team_id` | `string` | ESPN team identifier, the same id as the league's ESPN schedule and roster loaders. |
| `team_uid` | `string` | ESPN composite unique identifier for the team, combining the sport, league and team ids. |
| `team_abbreviation` | `string` | ESPN's team abbreviation. |
| `team_display_name` | `string` | Full team name including location. |
| `team_short_display_name` | `string` | Shortened team name ESPN uses where space is tight. |
| `team_nickname` | `string` | Nickname label ESPN carries for the team. |
| `fpi` | `number` | Football Power Index: expected point margin against an average opponent on a neutral field. |
| `epaoffense` | `number` | Offensive part of `fpi`, in points. |
| `epadefense` | `number` | Defensive part of `fpi`, in points, where a higher value is a better defense. |
| `epaspecialteams` | `number` | Special teams part of `fpi`, in points. |
| `fpirank` | `number` | Rank by `fpi` among the 32 teams, 1 the strongest. |
| `accomplishmentrank` | `number` | Strength of record rank: how hard the team's record would be for a strong team to match against the same schedule. |
| `avgsosrank` | `number` | Rank of the schedule played so far by difficulty, 1 the hardest. |
| `sosremainingrank` | `number` | Rank of the schedule still to play by difficulty, 1 the hardest. Null in every finished season but 2022. |
| `gamecontrolrank` | `number` | Game control rank: how hard it would be for a strong team to control games from start to end the way this one did. |
| `avgingamewprank` | `number` | Rank by average in-game win probability. |
| `rankchange7days` | `number` | Change in FPI rank from the previous week. |
| `numwins` | `number` | Wins in the team's record, playoffs included. |
| `numlosses` | `number` | Losses in the team's record, playoffs included. |
| `numties` | `number` | Ties in the team's record. |
| `projectedw` | `number` | Projected overall wins: results to date plus FPI projections of the games left. |
| `projectedl` | `number` | Projected overall losses: results to date plus FPI projections of the games left. |
| `probwinout` | `number` | Chance to win every remaining game, as a percentage. |
| `probwinconf` | `number` | Chance to win the conference, as a percentage. Null from 2021 on and 0 before; use `probmaketitlegame`. |
| `probwindiv` | `number` | Chance to win the division, as a percentage. |
| `probmakeplayoffs` | `number` | Chance to make the playoffs, as a percentage. |
| `probmakedivplayoffs` | `number` | Chance to reach the divisional round, as a percentage. |
| `probmaketitlegame` | `number` | Chance to reach the Super Bowl, as a percentage. |
| `probwintitle` | `number` | Chance to win the Super Bowl, as a percentage. |
| `probmakeconfchamp` | `number` | Chance to reach the conference championship game, as a percentage. |
| `totefficiency` | `number` | Overall efficiency, 0 to 100: offense, defense and special teams per play, adjusted for opponents. |
| `totefficiencyrank` | `number` | Rank by `totefficiency` among the 32 teams. |
| `offefficiency` | `number` | Offensive efficiency per play, 0 to 100, adjusted for the defenses faced. |
| `offefficiencyrank` | `number` | Rank by `offefficiency` among the 32 teams. |
| `defefficiency` | `number` | Defensive efficiency per play, 0 to 100, adjusted for the offenses faced; higher is better. |
| `defefficiencyrank` | `number` | Rank by `defefficiency` among the 32 teams. |
| `stefficiency` | `number` | Special teams efficiency per play, 0 to 100, adjusted for the units faced. |
| `stefficiencyrank` | `number` | Rank by `stefficiency` among the 32 teams. |

## `loadNflTeamTendencies`

Release: [espn_nfl_team_tendencies](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_team_tendencies) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_team_tendencies/team_tendencies_{season}.parquet`

:::caution[Coverage]
Published 2002-2026. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflTeamTendencies({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_team_tendencies(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflTeamTendenciesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the team whose offense the row describes (the def_ columns are its defense); joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team whose offense the row describes (the def_ columns are its defense), as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `games` | `number` | Distinct games in which the offense ran at least one standing scrimmage play. |
| `plays` | `number` | Standing scrimmage plays run by the offense (scrimmage_play rows not nullified by penalty). |
| `rushes` | `number` | Rushing plays among the standing scrimmage plays. |
| `passes` | `number` | Pass plays among the standing scrimmage plays. |
| `epa` | `number` | Play EPA summed over the standing scrimmage plays. |
| `epa_rush` | `number` | Play EPA summed over the rushing plays. |
| `epa_pass` | `number` | Play EPA summed over the pass plays. |
| `successes` | `number` | Plays flagged EPA_success (positive EPA) on the play-by-play. |
| `successes_rush` | `number` | Rushing plays flagged EPA_success. |
| `successes_pass` | `number` | Pass plays flagged EPA_success. |
| `yards` | `number` | statYardage summed over the standing scrimmage plays. |
| `yards_rush` | `number` | statYardage summed over the rushing plays. |
| `yards_pass` | `number` | statYardage summed over the pass plays. |
| `explosives` | `number` | Plays flagged EPA_explosive on the play-by-play. |
| `explosives_rush` | `number` | Rushing plays flagged EPA_explosive. |
| `explosives_pass` | `number` | Pass plays flagged EPA_explosive. |
| `third_down_opportunities` | `number` | Third-down scrimmage plays. |
| `third_down_conversions` | `number` | Third-down plays that produced a first down or an offensive touchdown. |
| `third_down_expected` | `number` | Expected third-down conversions: the league's bundled third-down yards-to-go conversion curve summed over the third-down plays; null when no curve was available. One curve for seasons up to 2014, another from 2015. |
| `plays_neutral` | `number` | Plays in situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `passes_neutral` | `number` | Pass plays in situation-neutral situations (see plays_neutral). |
| `epa_neutral` | `number` | Play EPA summed over situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `successes_neutral` | `number` | Plays flagged EPA_success (positive EPA) in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). |
| `plays_d1` | `number` | Plays on first down. |
| `passes_d1` | `number` | Pass plays on first down. |
| `epa_d1` | `number` | Play EPA summed over the plays on first down. |
| `successes_d1` | `number` | Plays flagged EPA_success (positive EPA) on first down. |
| `plays_d2` | `number` | Plays on second down. |
| `passes_d2` | `number` | Pass plays on second down. |
| `epa_d2` | `number` | Play EPA summed over the plays on second down. |
| `successes_d2` | `number` | Plays flagged EPA_success (positive EPA) on second down. |
| `plays_d3` | `number` | Plays on third down. |
| `passes_d3` | `number` | Pass plays on third down. |
| `epa_d3` | `number` | Play EPA summed over the plays on third down. |
| `successes_d3` | `number` | Plays flagged EPA_success (positive EPA) on third down. |
| `plays_d4` | `number` | Plays on fourth down. |
| `passes_d4` | `number` | Pass plays on fourth down. |
| `epa_d4` | `number` | Play EPA summed over the plays on fourth down. |
| `successes_d4` | `number` | Plays flagged EPA_success (positive EPA) on fourth down. |
| `plays_early_down` | `number` | Plays on first or second down. |
| `passes_early_down` | `number` | Pass plays on first or second down. |
| `epa_early_down` | `number` | Play EPA summed over the first- and second-down plays. |
| `successes_early_down` | `number` | Plays flagged EPA_success (positive EPA) on first or second down. |
| `plays_standard_down` | `number` | Plays flagged standard_down on the play-by-play: first down, second down with fewer than 8 to go, or third / fourth down with fewer than 5 to go. |
| `passes_standard_down` | `number` | Pass plays on standard downs (see plays_standard_down). |
| `epa_standard_down` | `number` | Play EPA summed over the plays on standard downs (the play-by-play standard_down flag). |
| `successes_standard_down` | `number` | Plays flagged EPA_success (positive EPA) on standard downs (the play-by-play standard_down flag). |
| `plays_passing_down` | `number` | Plays flagged passing_down on the play-by-play: second down with 8 or more to go, or third / fourth down with 5 or more to go. |
| `passes_passing_down` | `number` | Pass plays on passing downs (see plays_passing_down). |
| `epa_passing_down` | `number` | Play EPA summed over the plays on passing downs (the play-by-play passing_down flag). |
| `successes_passing_down` | `number` | Plays flagged EPA_success (positive EPA) on passing downs (the play-by-play passing_down flag). |
| `plays_leading` | `number` | Plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_leading` | `number` | Pass plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_leading` | `number` | Play EPA summed over the plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_leading` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_tied` | `number` | Plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_tied` | `number` | Pass plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_tied` | `number` | Play EPA summed over the plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_tied` | `number` | Plays flagged EPA_success (positive EPA) snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_trailing` | `number` | Plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_trailing` | `number` | Pass plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_trailing` | `number` | Play EPA summed over the plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_trailing` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_first_half` | `number` | Plays in the first two quarters. |
| `passes_first_half` | `number` | Pass plays in the first two quarters. |
| `epa_first_half` | `number` | Play EPA summed over the plays in the first two quarters. |
| `successes_first_half` | `number` | Plays flagged EPA_success (positive EPA) in the first two quarters. |
| `plays_second_half` | `number` | Plays in the third and fourth quarters (overtime belongs to neither half). |
| `passes_second_half` | `number` | Pass plays in the third and fourth quarters. |
| `epa_second_half` | `number` | Play EPA summed over the plays in the third and fourth quarters (overtime belongs to neither half). |
| `successes_second_half` | `number` | Plays flagged EPA_success (positive EPA) in the third and fourth quarters (overtime belongs to neither half). |
| `plays_d3_short` | `number` | Plays on third down with 3 or fewer yards to go. |
| `passes_d3_short` | `number` | Pass plays on third down with 3 or fewer yards to go. |
| `epa_d3_short` | `number` | Play EPA summed over the plays on third down with 3 or fewer yards to go. |
| `successes_d3_short` | `number` | Plays flagged EPA_success (positive EPA) on third down with 3 or fewer yards to go. |
| `plays_d3_medium` | `number` | Plays on third down with 4 to 6 yards to go. |
| `passes_d3_medium` | `number` | Pass plays on third down with 4 to 6 yards to go. |
| `epa_d3_medium` | `number` | Play EPA summed over the plays on third down with 4 to 6 yards to go. |
| `successes_d3_medium` | `number` | Plays flagged EPA_success (positive EPA) on third down with 4 to 6 yards to go. |
| `plays_d3_long` | `number` | Plays on third down with 7 or more yards to go. |
| `passes_d3_long` | `number` | Pass plays on third down with 7 or more yards to go. |
| `epa_d3_long` | `number` | Play EPA summed over the plays on third down with 7 or more yards to go. |
| `successes_d3_long` | `number` | Plays flagged EPA_success (positive EPA) on third down with 7 or more yards to go. |
| `plays_red_zone` | `number` | Plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `passes_red_zone` | `number` | Pass plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `epa_red_zone` | `number` | Play EPA summed over the plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `successes_red_zone` | `number` | Plays flagged EPA_success (positive EPA) in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `plays_own_half` | `number` | Plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `passes_own_half` | `number` | Pass plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `epa_own_half` | `number` | Play EPA summed over the plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `successes_own_half` | `number` | Plays flagged EPA_success (positive EPA) snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `plays_opp_half` | `number` | Plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `passes_opp_half` | `number` | Pass plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `epa_opp_half` | `number` | Play EPA summed over the plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `successes_opp_half` | `number` | Plays flagged EPA_success (positive EPA) snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `plays_one_score` | `number` | Plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_one_score` | `number` | Pass plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_one_score` | `number` | Play EPA summed over the plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_one_score` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_home` | `number` | Plays in the team's home games. |
| `passes_home` | `number` | Pass plays in the team's home games. |
| `epa_home` | `number` | Play EPA summed over the plays in the team's home games. |
| `successes_home` | `number` | Plays flagged EPA_success (positive EPA) in the team's home games. |
| `games_home` | `number` | Distinct home games in which the offense ran at least one standing scrimmage play. |
| `wins_home` | `number` | Of games_home, the home games the team won (points for above points against, so a tie is not a win). |
| `plays_away` | `number` | Plays in the team's away games. |
| `passes_away` | `number` | Pass plays in the team's away games. |
| `epa_away` | `number` | Play EPA summed over the plays in the team's away games. |
| `successes_away` | `number` | Plays flagged EPA_success (positive EPA) in the team's away games. |
| `games_away` | `number` | Distinct away games in which the offense ran at least one standing scrimmage play. |
| `wins_away` | `number` | Of games_away, the away games the team won (points for above points against, so a tie is not a win). |
| `plays_neutral_site` | `number` | Plays in the team's neutral-site games. |
| `passes_neutral_site` | `number` | Pass plays in the team's neutral-site games. |
| `epa_neutral_site` | `number` | Play EPA summed over the plays in the team's neutral-site games. |
| `successes_neutral_site` | `number` | Plays flagged EPA_success (positive EPA) in the team's neutral-site games. |
| `games_neutral_site` | `number` | Distinct neutral-site games in which the offense ran at least one standing scrimmage play. |
| `wins_neutral_site` | `number` | Of games_neutral_site, the neutral-site games the team won (points for above points against, so a tie is not a win). |
| `plays_after_bye` | `number` | Plays in the team's games played 13 or more days after the team's previous game. |
| `passes_after_bye` | `number` | Pass plays in the team's games played 13 or more days after the team's previous game. |
| `epa_after_bye` | `number` | Play EPA summed over the plays in the team's games played 13 or more days after the team's previous game. |
| `successes_after_bye` | `number` | Plays flagged EPA_success (positive EPA) in the team's games played 13 or more days after the team's previous game. |
| `games_after_bye` | `number` | Distinct games played 13 or more days after the team's previous game in which the offense ran at least one standing scrimmage play. |
| `wins_after_bye` | `number` | Of games_after_bye, the games played 13 or more days after the team's previous game the team won (points for above points against, so a tie is not a win). |
| `plays_opener` | `number` | Plays in the team's regular-season openers. |
| `passes_opener` | `number` | Pass plays in the team's regular-season openers. |
| `epa_opener` | `number` | Play EPA summed over the plays in the team's regular-season openers. |
| `successes_opener` | `number` | Plays flagged EPA_success (positive EPA) in the team's regular-season openers. |
| `games_opener` | `number` | Distinct regular-season openers in which the offense ran at least one standing scrimmage play. |
| `wins_opener` | `number` | Of games_opener, the regular-season openers the team won (points for above points against, so a tie is not a win). |
| `plays_one_score_game` | `number` | Plays in the team's games decided by 8 points or fewer. |
| `passes_one_score_game` | `number` | Pass plays in the team's games decided by 8 points or fewer. |
| `epa_one_score_game` | `number` | Play EPA summed over the plays in the team's games decided by 8 points or fewer. |
| `successes_one_score_game` | `number` | Plays flagged EPA_success (positive EPA) in the team's games decided by 8 points or fewer. |
| `games_one_score_game` | `number` | Distinct games decided by 8 points or fewer in which the offense ran at least one standing scrimmage play. |
| `wins_one_score_game` | `number` | Of games_one_score_game, the games decided by 8 points or fewer the team won (points for above points against, so a tie is not a win). |
| `fourth_decisions` | `number` | Fourth-down plays on which the offense ran, passed, punted or attempted a field goal and the play stood (a flag on the return does not void a kick), plus non-kick snaps (pre-snap fouls included) the defense's foul made a first down. Kneels, timeouts and snaps a penalty wiped out, kicks included, are not decisions; the per-play rule is Game on Paper's fourthDownDecision. Published seasons before 2025 keep the earlier rule (no foul-made gos; agreement counted a punt and a field goal as one kick), and so do the career totals built from them. |
| `fourth_went` | `number` | Fourth-down decisions that were a go (a rush, pass or sack, or a non-kick snap, pre-snap fouls included, the defense's foul made a first down). |
| `fourth_converted` | `number` | Fourth-down go attempts that produced a first down (a defensive foul's included) or an offensive touchdown. |
| `fourth_model_go` | `number` | Decisions on which the fourth-down model recommended going for it (fourth_down_recommendation == "go"). |
| `fourth_model_kick` | `number` | Decisions on which the fourth-down model recommended a punt or a field goal. |
| `fourth_went_when_go` | `number` | Decisions on which the offense went for it when the model also said go. |
| `fourth_went_when_kick` | `number` | Decisions on which the offense went for it when the model said kick. |
| `fourth_agreed` | `number` | Decisions that matched the model's exact call (go, punt or field goal): a field goal where the model said punt does not agree. |
| `fourth_wp_left` | `number` | Win probability left on the table, in points, summed over the decisions that went against the model: the recommended option's WP minus the chosen option's, floored at zero and 0 when the play lacks either. A release without go_wp / punt_wp / fg_wp falls back to go_boost on the go-vs-kick disagreements. |
| `drives` | `number` | Offensive drives: distinct drive.id values with at least one standing scrimmage play. |
| `drives_with_clock` | `number` | Drives with a usable ESPN drive clock (a parseable drive.timeElapsed and a positive drive.offensivePlays), in regulation (overtime has no game clock) and owned by this offense (an ESPN drive id that holds snaps by both offenses counts once, for ESPN's drive team when it matches an offense in the drive, else the offense with the most standing snaps, the first snap breaking a tie). |
| `drive_seconds` | `number` | ESPN elapsed drive time in seconds, summed over the drives with a usable clock. |
| `drive_plays` | `number` | ESPN drive.offensivePlays summed over the drives with a usable clock -- the pace denominator. |
| `drive_seconds_neutral` | `number` | ESPN elapsed drive seconds summed over the clocked drives whose first play was situation-neutral. |
| `drive_plays_neutral` | `number` | ESPN drive.offensivePlays summed over the clocked drives whose first play was situation-neutral. |
| `drive_points` | `number` | Drive points (touchdown 7, field goal 3, the offense''s own, scored from the drive''s plays as football.drive_points does) summed over the drives. |
| `rz_trips` | `number` | Drives with at least one play snapped in the red zone (20 or fewer yards to the end zone). |
| `rz_tds` | `number` | Red-zone drives that included an offensive touchdown play. |
| `rz_scores` | `number` | Red-zone drives that scored (a touchdown or a field goal). |
| `rz_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the red-zone drives. |
| `so_trips` | `number` | Drives with at least one play snapped in scoring-opportunity territory (40 or fewer yards to the end zone). |
| `so_tds` | `number` | Scoring-opportunity drives that included an offensive touchdown play. |
| `so_scores` | `number` | Scoring-opportunity drives that scored (a touchdown or a field goal). |
| `so_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the scoring-opportunity drives. |
| `scripted_drives` | `number` | The offense's first two drives of each half. |
| `scripted_plays` | `number` | Standing scrimmage plays on the scripted drives. |
| `scripted_epa` | `number` | Play EPA summed over the scripted drives. |
| `scripted_successes` | `number` | Plays flagged EPA_success on the scripted drives. |
| `scripted_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the scripted drives. |
| `non_scripted_drives` | `number` | Every drive after the offense's first two of each half. |
| `non_scripted_plays` | `number` | Standing scrimmage plays on the non-scripted drives. |
| `non_scripted_epa` | `number` | Play EPA summed over the non-scripted drives. |
| `non_scripted_successes` | `number` | Plays flagged EPA_success on the non-scripted drives. |
| `non_scripted_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the non-scripted drives. |
| `plays_per_game` | `number` | plays / games. Null when the denominator is 0. |
| `plays_per_drive` | `number` | plays / drives. Null when the denominator is 0. |
| `drives_per_game` | `number` | drives / games. Null when the denominator is 0. |
| `sec_per_play` | `number` | drive_seconds / drive_plays: seconds of game clock per offensive play from ESPN's own drive clock (pace; lower is faster). Null when the denominator is 0. |
| `sec_per_play_neutral` | `number` | drive_seconds_neutral / drive_plays_neutral: the same pace measure on drives that started situation-neutral. Null when the denominator is 0. |
| `pace_coverage` | `number` | drives_with_clock / drives: the share of drives with a usable clock; treat sec_per_play with caution when this is low. Null when the denominator is 0. |
| `pass_rate` | `number` | passes / plays. Null when the denominator is 0. |
| `epa_per_play` | `number` | epa / plays. Null when the denominator is 0. |
| `epa_per_rush` | `number` | epa_rush / rushes. Null when the denominator is 0. |
| `epa_per_pass` | `number` | epa_pass / passes. Null when the denominator is 0. |
| `success_rate` | `number` | successes / plays. Null when the denominator is 0. |
| `success_rate_rush` | `number` | successes_rush / rushes. Null when the denominator is 0. |
| `success_rate_pass` | `number` | successes_pass / passes. Null when the denominator is 0. |
| `pass_rate_neutral` | `number` | passes_neutral / plays_neutral: pass rate in situation-neutral situations. Null when the denominator is 0. |
| `epa_per_play_neutral` | `number` | epa_neutral / plays_neutral. Null when the denominator is 0. |
| `success_rate_neutral` | `number` | successes_neutral / plays_neutral: success rate in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). Null when the denominator is 0. |
| `pass_rate_d1` | `number` | passes_d1 / plays_d1: pass rate on first down. Null when the denominator is 0. |
| `epa_per_play_d1` | `number` | epa_d1 / plays_d1: EPA per play on first down. Null when the denominator is 0. |
| `success_rate_d1` | `number` | successes_d1 / plays_d1: success rate on first down. Null when the denominator is 0. |
| `pass_rate_d2` | `number` | passes_d2 / plays_d2: pass rate on second down. Null when the denominator is 0. |
| `epa_per_play_d2` | `number` | epa_d2 / plays_d2: EPA per play on second down. Null when the denominator is 0. |
| `success_rate_d2` | `number` | successes_d2 / plays_d2: success rate on second down. Null when the denominator is 0. |
| `pass_rate_d3` | `number` | passes_d3 / plays_d3: pass rate on third down. Null when the denominator is 0. |
| `epa_per_play_d3` | `number` | epa_d3 / plays_d3: EPA per play on third down. Null when the denominator is 0. |
| `success_rate_d3` | `number` | successes_d3 / plays_d3: success rate on third down. Null when the denominator is 0. |
| `pass_rate_d4` | `number` | passes_d4 / plays_d4: pass rate on fourth down. Null when the denominator is 0. |
| `epa_per_play_d4` | `number` | epa_d4 / plays_d4: EPA per play on fourth down. Null when the denominator is 0. |
| `success_rate_d4` | `number` | successes_d4 / plays_d4: success rate on fourth down. Null when the denominator is 0. |
| `pass_rate_early_down` | `number` | passes_early_down / plays_early_down. Null when the denominator is 0. |
| `epa_per_play_early_down` | `number` | epa_early_down / plays_early_down. Null when the denominator is 0. |
| `success_rate_early_down` | `number` | successes_early_down / plays_early_down: success rate on first or second down. Null when the denominator is 0. |
| `pass_rate_standard_down` | `number` | passes_standard_down / plays_standard_down. Null when the denominator is 0. |
| `epa_per_play_standard_down` | `number` | epa_standard_down / plays_standard_down: EPA per play on standard downs (the play-by-play standard_down flag). Null when the denominator is 0. |
| `success_rate_standard_down` | `number` | successes_standard_down / plays_standard_down: success rate on standard downs (the play-by-play standard_down flag). Null when the denominator is 0. |
| `pass_rate_passing_down` | `number` | passes_passing_down / plays_passing_down. Null when the denominator is 0. |
| `epa_per_play_passing_down` | `number` | epa_passing_down / plays_passing_down: EPA per play on passing downs (the play-by-play passing_down flag). Null when the denominator is 0. |
| `success_rate_passing_down` | `number` | successes_passing_down / plays_passing_down: success rate on passing downs (the play-by-play passing_down flag). Null when the denominator is 0. |
| `pass_rate_leading` | `number` | passes_leading / plays_leading: pass rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_leading` | `number` | epa_leading / plays_leading: EPA per play snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_leading` | `number` | successes_leading / plays_leading: success rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_tied` | `number` | passes_tied / plays_tied: pass rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_tied` | `number` | epa_tied / plays_tied: EPA per play snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_tied` | `number` | successes_tied / plays_tied: success rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_trailing` | `number` | passes_trailing / plays_trailing: pass rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_trailing` | `number` | epa_trailing / plays_trailing: EPA per play snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_trailing` | `number` | successes_trailing / plays_trailing: success rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_first_half` | `number` | passes_first_half / plays_first_half. Null when the denominator is 0. |
| `epa_per_play_first_half` | `number` | epa_first_half / plays_first_half: EPA per play in the first two quarters. Null when the denominator is 0. |
| `success_rate_first_half` | `number` | successes_first_half / plays_first_half: success rate in the first two quarters. Null when the denominator is 0. |
| `pass_rate_second_half` | `number` | passes_second_half / plays_second_half. Null when the denominator is 0. |
| `epa_per_play_second_half` | `number` | epa_second_half / plays_second_half: EPA per play in the third and fourth quarters (overtime belongs to neither half). Null when the denominator is 0. |
| `success_rate_second_half` | `number` | successes_second_half / plays_second_half: success rate in the third and fourth quarters (overtime belongs to neither half). Null when the denominator is 0. |
| `pass_rate_d3_short` | `number` | passes_d3_short / plays_d3_short: pass rate on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_short` | `number` | epa_d3_short / plays_d3_short: EPA per play on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `success_rate_d3_short` | `number` | successes_d3_short / plays_d3_short: success rate on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `pass_rate_d3_medium` | `number` | passes_d3_medium / plays_d3_medium: pass rate on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_medium` | `number` | epa_d3_medium / plays_d3_medium: EPA per play on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `success_rate_d3_medium` | `number` | successes_d3_medium / plays_d3_medium: success rate on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `pass_rate_d3_long` | `number` | passes_d3_long / plays_d3_long: pass rate on third down with 7 or more yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_long` | `number` | epa_d3_long / plays_d3_long: EPA per play on third down with 7 or more yards to go. Null when the denominator is 0. |
| `success_rate_d3_long` | `number` | successes_d3_long / plays_d3_long: success rate on third down with 7 or more yards to go. Null when the denominator is 0. |
| `pass_rate_red_zone` | `number` | passes_red_zone / plays_red_zone: pass rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `epa_per_play_red_zone` | `number` | epa_red_zone / plays_red_zone: EPA per play in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `success_rate_red_zone` | `number` | successes_red_zone / plays_red_zone: success rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `pass_rate_own_half` | `number` | passes_own_half / plays_own_half: pass rate snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `epa_per_play_own_half` | `number` | epa_own_half / plays_own_half: EPA per play snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `success_rate_own_half` | `number` | successes_own_half / plays_own_half: success rate snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `pass_rate_opp_half` | `number` | passes_opp_half / plays_opp_half: pass rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `epa_per_play_opp_half` | `number` | epa_opp_half / plays_opp_half: EPA per play snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `success_rate_opp_half` | `number` | successes_opp_half / plays_opp_half: success rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `pass_rate_one_score` | `number` | passes_one_score / plays_one_score: pass rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_one_score` | `number` | epa_one_score / plays_one_score: EPA per play snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_one_score` | `number` | successes_one_score / plays_one_score: success rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_home` | `number` | passes_home / plays_home: pass rate in the team's home games. Null when the denominator is 0. |
| `epa_per_play_home` | `number` | epa_home / plays_home: EPA per play in the team's home games. Null when the denominator is 0. |
| `success_rate_home` | `number` | successes_home / plays_home: success rate in the team's home games. Null when the denominator is 0. |
| `win_rate_home` | `number` | wins_home / games_home: win rate in the team's home games. Null when the denominator is 0. |
| `pass_rate_away` | `number` | passes_away / plays_away: pass rate in the team's away games. Null when the denominator is 0. |
| `epa_per_play_away` | `number` | epa_away / plays_away: EPA per play in the team's away games. Null when the denominator is 0. |
| `success_rate_away` | `number` | successes_away / plays_away: success rate in the team's away games. Null when the denominator is 0. |
| `win_rate_away` | `number` | wins_away / games_away: win rate in the team's away games. Null when the denominator is 0. |
| `pass_rate_neutral_site` | `number` | passes_neutral_site / plays_neutral_site: pass rate in the team's neutral-site games. Null when the denominator is 0. |
| `epa_per_play_neutral_site` | `number` | epa_neutral_site / plays_neutral_site: EPA per play in the team's neutral-site games. Null when the denominator is 0. |
| `success_rate_neutral_site` | `number` | successes_neutral_site / plays_neutral_site: success rate in the team's neutral-site games. Null when the denominator is 0. |
| `win_rate_neutral_site` | `number` | wins_neutral_site / games_neutral_site: win rate in the team's neutral-site games. Null when the denominator is 0. |
| `pass_rate_after_bye` | `number` | passes_after_bye / plays_after_bye: pass rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `epa_per_play_after_bye` | `number` | epa_after_bye / plays_after_bye: EPA per play in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `success_rate_after_bye` | `number` | successes_after_bye / plays_after_bye: success rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `win_rate_after_bye` | `number` | wins_after_bye / games_after_bye: win rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `pass_rate_opener` | `number` | passes_opener / plays_opener: pass rate in the team's regular-season openers. Null when the denominator is 0. |
| `epa_per_play_opener` | `number` | epa_opener / plays_opener: EPA per play in the team's regular-season openers. Null when the denominator is 0. |
| `success_rate_opener` | `number` | successes_opener / plays_opener: success rate in the team's regular-season openers. Null when the denominator is 0. |
| `win_rate_opener` | `number` | wins_opener / games_opener: win rate in the team's regular-season openers. Null when the denominator is 0. |
| `pass_rate_one_score_game` | `number` | passes_one_score_game / plays_one_score_game: pass rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `epa_per_play_one_score_game` | `number` | epa_one_score_game / plays_one_score_game: EPA per play in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `success_rate_one_score_game` | `number` | successes_one_score_game / plays_one_score_game: success rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `win_rate_one_score_game` | `number` | wins_one_score_game / games_one_score_game: win rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `ypp` | `number` | yards / plays: yards per play. Null when the denominator is 0. |
| `ypp_rush` | `number` | yards_rush / rushes: yards per rush. Null when the denominator is 0. |
| `ypp_pass` | `number` | yards_pass / passes: yards per pass play. Null when the denominator is 0. |
| `explosive_rate` | `number` | explosives / plays. Null when the denominator is 0. |
| `explosive_rate_rush` | `number` | explosives_rush / rushes. Null when the denominator is 0. |
| `explosive_rate_pass` | `number` | explosives_pass / passes. Null when the denominator is 0. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities. Null when the denominator is 0. |
| `rz_trip_rate` | `number` | rz_trips / drives: the share of drives that reached the red zone. Null when the denominator is 0. |
| `rz_td_rate` | `number` | rz_tds / rz_trips: touchdowns per red-zone trip. Null when the denominator is 0. |
| `rz_conversion_rate` | `number` | rz_scores / rz_trips: the share of red-zone trips that scored (touchdown or field goal). Null when the denominator is 0. |
| `rz_pts_per_trip` | `number` | rz_points / rz_trips: points per red-zone trip. Null when the denominator is 0. |
| `so_trip_rate` | `number` | so_trips / drives: the share of drives that reached the opponent's 40. Null when the denominator is 0. |
| `so_td_rate` | `number` | so_tds / so_trips: touchdowns per scoring-opportunity trip. Null when the denominator is 0. |
| `so_conversion_rate` | `number` | so_scores / so_trips: the share of scoring-opportunity trips that scored. Null when the denominator is 0. |
| `so_pts_per_trip` | `number` | so_points / so_trips: points per scoring-opportunity trip. Null when the denominator is 0. |
| `pts_per_drive` | `number` | drive_points / drives: points per drive. Null when the denominator is 0. |
| `scripted_epa_per_play` | `number` | scripted_epa / scripted_plays. Null when the denominator is 0. |
| `scripted_success_rate` | `number` | scripted_successes / scripted_plays. Null when the denominator is 0. |
| `scripted_pts_per_drive` | `number` | scripted_points / scripted_drives. Null when the denominator is 0. |
| `non_scripted_epa_per_play` | `number` | non_scripted_epa / non_scripted_plays. Null when the denominator is 0. |
| `non_scripted_success_rate` | `number` | non_scripted_successes / non_scripted_plays. Null when the denominator is 0. |
| `non_scripted_pts_per_drive` | `number` | non_scripted_points / non_scripted_drives. Null when the denominator is 0. |
| `go_rate` | `number` | fourth_went / fourth_decisions: the share of fourth-down decisions on which the offense went for it. Null when the denominator is 0. |
| `go_rate_when_model_says_go` | `number` | fourth_went_when_go / fourth_model_go: go rate on the decisions where the fourth-down model said go. Null when the denominator is 0. |
| `go_rate_when_model_says_kick` | `number` | fourth_went_when_kick / fourth_model_kick: go rate on the decisions where the model said punt or kick. Null when the denominator is 0. |
| `fourth_agreement_rate` | `number` | fourth_agreed / fourth_decisions: the share of decisions that matched the model. Null when the denominator is 0. |
| `fourth_wp_left_per_decision` | `number` | fourth_wp_left / fourth_decisions: win probability left on the table per fourth-down decision. Null when the denominator is 0. |
| `fourth_conversion_rate` | `number` | fourth_converted / fourth_went: conversion rate when going for it. Null when the denominator is 0. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected: conversions above the distance-adjusted expectation; null when no curve was available. |
| `def_games` | `number` | Defense-allowed twin of games -- the same measure over the opposing offenses' plays while this team's defense was on the field: distinct games in which the offense ran at least one standing scrimmage play. |
| `def_plays` | `number` | Defense-allowed twin of plays -- the same measure over the opposing offenses' plays while this team's defense was on the field: standing scrimmage plays run by the offense (scrimmage_play rows not nullified by penalty). |
| `def_rushes` | `number` | Defense-allowed twin of rushes -- the same measure over the opposing offenses' plays while this team's defense was on the field: rushing plays among the standing scrimmage plays. |
| `def_passes` | `number` | Defense-allowed twin of passes -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays among the standing scrimmage plays. |
| `def_epa` | `number` | Defense-allowed twin of epa -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the standing scrimmage plays. |
| `def_epa_rush` | `number` | Defense-allowed twin of epa_rush -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the rushing plays. |
| `def_epa_pass` | `number` | Defense-allowed twin of epa_pass -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the pass plays. |
| `def_successes` | `number` | Defense-allowed twin of successes -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on the play-by-play. |
| `def_successes_rush` | `number` | Defense-allowed twin of successes_rush -- the same measure over the opposing offenses' plays while this team's defense was on the field: rushing plays flagged EPA_success. |
| `def_successes_pass` | `number` | Defense-allowed twin of successes_pass -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays flagged EPA_success. |
| `def_yards` | `number` | Defense-allowed twin of yards -- the same measure over the opposing offenses' plays while this team's defense was on the field: statYardage summed over the standing scrimmage plays. |
| `def_yards_rush` | `number` | Defense-allowed twin of yards_rush -- the same measure over the opposing offenses' plays while this team's defense was on the field: statYardage summed over the rushing plays. |
| `def_yards_pass` | `number` | Defense-allowed twin of yards_pass -- the same measure over the opposing offenses' plays while this team's defense was on the field: statYardage summed over the pass plays. |
| `def_explosives` | `number` | Defense-allowed twin of explosives -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_explosive on the play-by-play. |
| `def_explosives_rush` | `number` | Defense-allowed twin of explosives_rush -- the same measure over the opposing offenses' plays while this team's defense was on the field: rushing plays flagged EPA_explosive. |
| `def_explosives_pass` | `number` | Defense-allowed twin of explosives_pass -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays flagged EPA_explosive. |
| `def_third_down_opportunities` | `number` | Defense-allowed twin of third_down_opportunities -- the same measure over the opposing offenses' plays while this team's defense was on the field: third-down scrimmage plays. |
| `def_third_down_conversions` | `number` | Defense-allowed twin of third_down_conversions -- the same measure over the opposing offenses' plays while this team's defense was on the field: third-down plays that produced a first down or an offensive touchdown. |
| `def_third_down_expected` | `number` | Defense-allowed twin of third_down_expected -- the same measure over the opposing offenses' plays while this team's defense was on the field: expected third-down conversions: the league's bundled third-down yards-to-go conversion curve summed over the third-down plays; null when no curve was available. |
| `def_plays_neutral` | `number` | Defense-allowed twin of plays_neutral -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays in situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `def_passes_neutral` | `number` | Defense-allowed twin of passes_neutral -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays in situation-neutral situations (see plays_neutral). |
| `def_epa_neutral` | `number` | Defense-allowed twin of epa_neutral -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `def_successes_neutral` | `number` | Defense-allowed twin of successes_neutral -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). |
| `def_plays_d1` | `number` | Defense-allowed twin of plays_d1 -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays on first down. |
| `def_passes_d1` | `number` | Defense-allowed twin of passes_d1 -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on first down. |
| `def_epa_d1` | `number` | Defense-allowed twin of epa_d1 -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on first down. |
| `def_successes_d1` | `number` | Defense-allowed twin of successes_d1 -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on first down. |
| `def_plays_d2` | `number` | Defense-allowed twin of plays_d2 -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays on second down. |
| `def_passes_d2` | `number` | Defense-allowed twin of passes_d2 -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on second down. |
| `def_epa_d2` | `number` | Defense-allowed twin of epa_d2 -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on second down. |
| `def_successes_d2` | `number` | Defense-allowed twin of successes_d2 -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on second down. |
| `def_plays_d3` | `number` | Defense-allowed twin of plays_d3 -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays on third down. |
| `def_passes_d3` | `number` | Defense-allowed twin of passes_d3 -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on third down. |
| `def_epa_d3` | `number` | Defense-allowed twin of epa_d3 -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on third down. |
| `def_successes_d3` | `number` | Defense-allowed twin of successes_d3 -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on third down. |
| `def_plays_d4` | `number` | Defense-allowed twin of plays_d4 -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays on fourth down. |
| `def_passes_d4` | `number` | Defense-allowed twin of passes_d4 -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on fourth down. |
| `def_epa_d4` | `number` | Defense-allowed twin of epa_d4 -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on fourth down. |
| `def_successes_d4` | `number` | Defense-allowed twin of successes_d4 -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on fourth down. |
| `def_plays_early_down` | `number` | Defense-allowed twin of plays_early_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays on first or second down. |
| `def_passes_early_down` | `number` | Defense-allowed twin of passes_early_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on first or second down. |
| `def_epa_early_down` | `number` | Defense-allowed twin of epa_early_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the first- and second-down plays. |
| `def_successes_early_down` | `number` | Defense-allowed twin of successes_early_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on first or second down. |
| `def_plays_standard_down` | `number` | Defense-allowed twin of plays_standard_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged standard_down on the play-by-play: first down, second down with fewer than 8 to go, or third / fourth down with fewer than 5 to go. |
| `def_passes_standard_down` | `number` | Defense-allowed twin of passes_standard_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on standard downs (see plays_standard_down). |
| `def_epa_standard_down` | `number` | Defense-allowed twin of epa_standard_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on standard downs (the play-by-play standard_down flag). |
| `def_successes_standard_down` | `number` | Defense-allowed twin of successes_standard_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on standard downs (the play-by-play standard_down flag). |
| `def_plays_passing_down` | `number` | Defense-allowed twin of plays_passing_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged passing_down on the play-by-play: second down with 8 or more to go, or third / fourth down with 5 or more to go. |
| `def_passes_passing_down` | `number` | Defense-allowed twin of passes_passing_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on passing downs (see plays_passing_down). |
| `def_epa_passing_down` | `number` | Defense-allowed twin of epa_passing_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on passing downs (the play-by-play passing_down flag). |
| `def_successes_passing_down` | `number` | Defense-allowed twin of successes_passing_down -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on passing downs (the play-by-play passing_down flag). |
| `def_plays_leading` | `number` | Defense-allowed twin of plays_leading -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_leading` | `number` | Defense-allowed twin of passes_leading -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_leading` | `number` | Defense-allowed twin of epa_leading -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_leading` | `number` | Defense-allowed twin of successes_leading -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_tied` | `number` | Defense-allowed twin of plays_tied -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_tied` | `number` | Defense-allowed twin of passes_tied -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_tied` | `number` | Defense-allowed twin of epa_tied -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_tied` | `number` | Defense-allowed twin of successes_tied -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_trailing` | `number` | Defense-allowed twin of plays_trailing -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_trailing` | `number` | Defense-allowed twin of passes_trailing -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_trailing` | `number` | Defense-allowed twin of epa_trailing -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_trailing` | `number` | Defense-allowed twin of successes_trailing -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_first_half` | `number` | Defense-allowed twin of plays_first_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays in the first two quarters. |
| `def_passes_first_half` | `number` | Defense-allowed twin of passes_first_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays in the first two quarters. |
| `def_epa_first_half` | `number` | Defense-allowed twin of epa_first_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays in the first two quarters. |
| `def_successes_first_half` | `number` | Defense-allowed twin of successes_first_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) in the first two quarters. |
| `def_plays_second_half` | `number` | Defense-allowed twin of plays_second_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays in the third and fourth quarters (overtime belongs to neither half). |
| `def_passes_second_half` | `number` | Defense-allowed twin of passes_second_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays in the third and fourth quarters. |
| `def_epa_second_half` | `number` | Defense-allowed twin of epa_second_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays in the third and fourth quarters (overtime belongs to neither half). |
| `def_successes_second_half` | `number` | Defense-allowed twin of successes_second_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) in the third and fourth quarters (overtime belongs to neither half). |
| `def_plays_d3_short` | `number` | Defense-allowed twin of plays_d3_short -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays on third down with 3 or fewer yards to go. |
| `def_passes_d3_short` | `number` | Defense-allowed twin of passes_d3_short -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on third down with 3 or fewer yards to go. |
| `def_epa_d3_short` | `number` | Defense-allowed twin of epa_d3_short -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on third down with 3 or fewer yards to go. |
| `def_successes_d3_short` | `number` | Defense-allowed twin of successes_d3_short -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 3 or fewer yards to go. |
| `def_plays_d3_medium` | `number` | Defense-allowed twin of plays_d3_medium -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays on third down with 4 to 6 yards to go. |
| `def_passes_d3_medium` | `number` | Defense-allowed twin of passes_d3_medium -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on third down with 4 to 6 yards to go. |
| `def_epa_d3_medium` | `number` | Defense-allowed twin of epa_d3_medium -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on third down with 4 to 6 yards to go. |
| `def_successes_d3_medium` | `number` | Defense-allowed twin of successes_d3_medium -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 4 to 6 yards to go. |
| `def_plays_d3_long` | `number` | Defense-allowed twin of plays_d3_long -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays on third down with 7 or more yards to go. |
| `def_passes_d3_long` | `number` | Defense-allowed twin of passes_d3_long -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays on third down with 7 or more yards to go. |
| `def_epa_d3_long` | `number` | Defense-allowed twin of epa_d3_long -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays on third down with 7 or more yards to go. |
| `def_successes_d3_long` | `number` | Defense-allowed twin of successes_d3_long -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 7 or more yards to go. |
| `def_plays_red_zone` | `number` | Defense-allowed twin of plays_red_zone -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_passes_red_zone` | `number` | Defense-allowed twin of passes_red_zone -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_epa_red_zone` | `number` | Defense-allowed twin of epa_red_zone -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_successes_red_zone` | `number` | Defense-allowed twin of successes_red_zone -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_plays_own_half` | `number` | Defense-allowed twin of plays_own_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_passes_own_half` | `number` | Defense-allowed twin of passes_own_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_epa_own_half` | `number` | Defense-allowed twin of epa_own_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_successes_own_half` | `number` | Defense-allowed twin of successes_own_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_plays_opp_half` | `number` | Defense-allowed twin of plays_opp_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_passes_opp_half` | `number` | Defense-allowed twin of passes_opp_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_epa_opp_half` | `number` | Defense-allowed twin of epa_opp_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_successes_opp_half` | `number` | Defense-allowed twin of successes_opp_half -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_plays_one_score` | `number` | Defense-allowed twin of plays_one_score -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_one_score` | `number` | Defense-allowed twin of passes_one_score -- the same measure over the opposing offenses' plays while this team's defense was on the field: pass plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_one_score` | `number` | Defense-allowed twin of epa_one_score -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_one_score` | `number` | Defense-allowed twin of successes_one_score -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_home` | `number` | Defense-allowed twin of plays_home -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's home games. |
| `def_passes_home` | `number` | Defense-allowed twin of passes_home -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's home games. |
| `def_epa_home` | `number` | Defense-allowed twin of epa_home -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's home games. |
| `def_successes_home` | `number` | Defense-allowed twin of successes_home -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's home games. |
| `def_games_home` | `number` | Defense-allowed twin of games_home -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct home games in which the offense ran at least one standing scrimmage play. |
| `def_wins_home` | `number` | Defense-allowed twin of wins_home -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_home, the home games the team won (points for above points against, so a tie is not a win). |
| `def_plays_away` | `number` | Defense-allowed twin of plays_away -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's away games. |
| `def_passes_away` | `number` | Defense-allowed twin of passes_away -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's away games. |
| `def_epa_away` | `number` | Defense-allowed twin of epa_away -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's away games. |
| `def_successes_away` | `number` | Defense-allowed twin of successes_away -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's away games. |
| `def_games_away` | `number` | Defense-allowed twin of games_away -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct away games in which the offense ran at least one standing scrimmage play. |
| `def_wins_away` | `number` | Defense-allowed twin of wins_away -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_away, the away games the team won (points for above points against, so a tie is not a win). |
| `def_plays_neutral_site` | `number` | Defense-allowed twin of plays_neutral_site -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's neutral-site games. |
| `def_passes_neutral_site` | `number` | Defense-allowed twin of passes_neutral_site -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's neutral-site games. |
| `def_epa_neutral_site` | `number` | Defense-allowed twin of epa_neutral_site -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's neutral-site games. |
| `def_successes_neutral_site` | `number` | Defense-allowed twin of successes_neutral_site -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's neutral-site games. |
| `def_games_neutral_site` | `number` | Defense-allowed twin of games_neutral_site -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct neutral-site games in which the offense ran at least one standing scrimmage play. |
| `def_wins_neutral_site` | `number` | Defense-allowed twin of wins_neutral_site -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_neutral_site, the neutral-site games the team won (points for above points against, so a tie is not a win). |
| `def_plays_after_bye` | `number` | Defense-allowed twin of plays_after_bye -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's games played 13 or more days after the team's previous game. |
| `def_passes_after_bye` | `number` | Defense-allowed twin of passes_after_bye -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's games played 13 or more days after the team's previous game. |
| `def_epa_after_bye` | `number` | Defense-allowed twin of epa_after_bye -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's games played 13 or more days after the team's previous game. |
| `def_successes_after_bye` | `number` | Defense-allowed twin of successes_after_bye -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's games played 13 or more days after the team's previous game. |
| `def_games_after_bye` | `number` | Defense-allowed twin of games_after_bye -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct games played 13 or more days after the team's previous game in which the offense ran at least one standing scrimmage play. |
| `def_wins_after_bye` | `number` | Defense-allowed twin of wins_after_bye -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_after_bye, the games played 13 or more days after the team's previous game the team won (points for above points against, so a tie is not a win). |
| `def_plays_opener` | `number` | Defense-allowed twin of plays_opener -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's regular-season openers. |
| `def_passes_opener` | `number` | Defense-allowed twin of passes_opener -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's regular-season openers. |
| `def_epa_opener` | `number` | Defense-allowed twin of epa_opener -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's regular-season openers. |
| `def_successes_opener` | `number` | Defense-allowed twin of successes_opener -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's regular-season openers. |
| `def_games_opener` | `number` | Defense-allowed twin of games_opener -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct regular-season openers in which the offense ran at least one standing scrimmage play. |
| `def_wins_opener` | `number` | Defense-allowed twin of wins_opener -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_opener, the regular-season openers the team won (points for above points against, so a tie is not a win). |
| `def_plays_one_score_game` | `number` | Defense-allowed twin of plays_one_score_game -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's games decided by 8 points or fewer. |
| `def_passes_one_score_game` | `number` | Defense-allowed twin of passes_one_score_game -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's games decided by 8 points or fewer. |
| `def_epa_one_score_game` | `number` | Defense-allowed twin of epa_one_score_game -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's games decided by 8 points or fewer. |
| `def_successes_one_score_game` | `number` | Defense-allowed twin of successes_one_score_game -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's games decided by 8 points or fewer. |
| `def_games_one_score_game` | `number` | Defense-allowed twin of games_one_score_game -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct games decided by 8 points or fewer in which the offense ran at least one standing scrimmage play. |
| `def_wins_one_score_game` | `number` | Defense-allowed twin of wins_one_score_game -- the same measure over the opposing offenses' plays while this team's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_one_score_game, the games decided by 8 points or fewer the team won (points for above points against, so a tie is not a win). |
| `def_drives` | `number` | Defense-allowed twin of drives -- the same measure over the opposing offenses' plays while this team's defense was on the field: offensive drives: distinct drive.id values with at least one standing scrimmage play. |
| `def_drives_with_clock` | `number` | Defense-allowed twin of drives_with_clock -- the same measure over the opposing offenses' plays while this team's defense was on the field: drives with a usable ESPN drive clock (a parseable drive.timeElapsed and a positive drive.offensivePlays). |
| `def_drive_seconds` | `number` | Defense-allowed twin of drive_seconds -- the same measure over the opposing offenses' plays while this team's defense was on the field: eSPN elapsed drive time in seconds, summed over the drives with a usable clock. |
| `def_drive_plays` | `number` | Defense-allowed twin of drive_plays -- the same measure over the opposing offenses' plays while this team's defense was on the field: eSPN drive.offensivePlays summed over the drives with a usable clock -- the pace denominator. |
| `def_drive_seconds_neutral` | `number` | Defense-allowed twin of drive_seconds_neutral -- the same measure over the opposing offenses' plays while this team's defense was on the field: eSPN elapsed drive seconds summed over the clocked drives whose first play was situation-neutral. |
| `def_drive_plays_neutral` | `number` | Defense-allowed twin of drive_plays_neutral -- the same measure over the opposing offenses' plays while this team's defense was on the field: eSPN drive.offensivePlays summed over the clocked drives whose first play was situation-neutral. |
| `def_drive_points` | `number` | Defense-allowed twin of drive_points -- the same measure over the opposing offenses' plays while this team's defense was on the field: drive points (touchdown 7, field goal 3, the offense's own, scored from the drive's plays as football.drive_points does) summed over the drives. |
| `def_rz_trips` | `number` | Defense-allowed twin of rz_trips -- the same measure over the opposing offenses' plays while this team's defense was on the field: drives with at least one play snapped in the red zone (20 or fewer yards to the end zone). |
| `def_rz_tds` | `number` | Defense-allowed twin of rz_tds -- the same measure over the opposing offenses' plays while this team's defense was on the field: red-zone drives that included an offensive touchdown play. |
| `def_rz_scores` | `number` | Defense-allowed twin of rz_scores -- the same measure over the opposing offenses' plays while this team's defense was on the field: red-zone drives that scored (a touchdown or a field goal). |
| `def_rz_points` | `number` | Defense-allowed twin of rz_points -- the same measure over the opposing offenses' plays while this team's defense was on the field: drive points (touchdown 7, field goal 3) summed over the red-zone drives. |
| `def_so_trips` | `number` | Defense-allowed twin of so_trips -- the same measure over the opposing offenses' plays while this team's defense was on the field: drives with at least one play snapped in scoring-opportunity territory (40 or fewer yards to the end zone). |
| `def_so_tds` | `number` | Defense-allowed twin of so_tds -- the same measure over the opposing offenses' plays while this team's defense was on the field: scoring-opportunity drives that included an offensive touchdown play. |
| `def_so_scores` | `number` | Defense-allowed twin of so_scores -- the same measure over the opposing offenses' plays while this team's defense was on the field: scoring-opportunity drives that scored (a touchdown or a field goal). |
| `def_so_points` | `number` | Defense-allowed twin of so_points -- the same measure over the opposing offenses' plays while this team's defense was on the field: drive points (touchdown 7, field goal 3) summed over the scoring-opportunity drives. |
| `def_scripted_drives` | `number` | Defense-allowed twin of scripted_drives -- the same measure over the opposing offenses' plays while this team's defense was on the field: the offense's first two drives of each half. |
| `def_scripted_plays` | `number` | Defense-allowed twin of scripted_plays -- the same measure over the opposing offenses' plays while this team's defense was on the field: standing scrimmage plays on the scripted drives. |
| `def_scripted_epa` | `number` | Defense-allowed twin of scripted_epa -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the scripted drives. |
| `def_scripted_successes` | `number` | Defense-allowed twin of scripted_successes -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success on the scripted drives. |
| `def_scripted_points` | `number` | Defense-allowed twin of scripted_points -- the same measure over the opposing offenses' plays while this team's defense was on the field: drive points (touchdown 7, field goal 3) summed over the scripted drives. |
| `def_non_scripted_drives` | `number` | Defense-allowed twin of non_scripted_drives -- the same measure over the opposing offenses' plays while this team's defense was on the field: every drive after the offense's first two of each half. |
| `def_non_scripted_plays` | `number` | Defense-allowed twin of non_scripted_plays -- the same measure over the opposing offenses' plays while this team's defense was on the field: standing scrimmage plays on the non-scripted drives. |
| `def_non_scripted_epa` | `number` | Defense-allowed twin of non_scripted_epa -- the same measure over the opposing offenses' plays while this team's defense was on the field: play EPA summed over the non-scripted drives. |
| `def_non_scripted_successes` | `number` | Defense-allowed twin of non_scripted_successes -- the same measure over the opposing offenses' plays while this team's defense was on the field: plays flagged EPA_success on the non-scripted drives. |
| `def_non_scripted_points` | `number` | Defense-allowed twin of non_scripted_points -- the same measure over the opposing offenses' plays while this team's defense was on the field: drive points (touchdown 7, field goal 3) summed over the non-scripted drives. |
| `def_plays_per_game` | `number` | Defense-allowed twin of plays_per_game: plays / games. Computed from the def_ counts; null when the denominator is 0. |
| `def_plays_per_drive` | `number` | Defense-allowed twin of plays_per_drive: plays / drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_drives_per_game` | `number` | Defense-allowed twin of drives_per_game: drives / games. Computed from the def_ counts; null when the denominator is 0. |
| `def_sec_per_play` | `number` | Defense-allowed twin of sec_per_play: drive_seconds / drive_plays: seconds of game clock per offensive play from ESPN's own drive clock (pace; lower is faster). Computed from the def_ counts; null when the denominator is 0. |
| `def_sec_per_play_neutral` | `number` | Defense-allowed twin of sec_per_play_neutral: drive_seconds_neutral / drive_plays_neutral: the same pace measure on drives that started situation-neutral. Computed from the def_ counts; null when the denominator is 0. |
| `def_pace_coverage` | `number` | Defense-allowed twin of pace_coverage: drives_with_clock / drives: the share of drives with a usable clock; treat sec_per_play with caution when this is low. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate` | `number` | Defense-allowed twin of pass_rate: passes / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play` | `number` | Defense-allowed twin of epa_per_play: epa / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_rush` | `number` | Defense-allowed twin of epa_per_rush: epa_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_pass` | `number` | Defense-allowed twin of epa_per_pass: epa_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate` | `number` | Defense-allowed twin of success_rate: successes / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_rush` | `number` | Defense-allowed twin of success_rate_rush: successes_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_pass` | `number` | Defense-allowed twin of success_rate_pass: successes_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_neutral` | `number` | Defense-allowed twin of pass_rate_neutral: passes_neutral / plays_neutral: pass rate in situation-neutral situations. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_neutral` | `number` | Defense-allowed twin of epa_per_play_neutral: epa_neutral / plays_neutral. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_neutral` | `number` | Defense-allowed twin of success_rate_neutral: successes_neutral / plays_neutral: success rate in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d1` | `number` | Defense-allowed twin of pass_rate_d1: passes_d1 / plays_d1: pass rate on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d1` | `number` | Defense-allowed twin of epa_per_play_d1: epa_d1 / plays_d1: EPA per play on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d1` | `number` | Defense-allowed twin of success_rate_d1: successes_d1 / plays_d1: success rate on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d2` | `number` | Defense-allowed twin of pass_rate_d2: passes_d2 / plays_d2: pass rate on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d2` | `number` | Defense-allowed twin of epa_per_play_d2: epa_d2 / plays_d2: EPA per play on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d2` | `number` | Defense-allowed twin of success_rate_d2: successes_d2 / plays_d2: success rate on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3` | `number` | Defense-allowed twin of pass_rate_d3: passes_d3 / plays_d3: pass rate on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3` | `number` | Defense-allowed twin of epa_per_play_d3: epa_d3 / plays_d3: EPA per play on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3` | `number` | Defense-allowed twin of success_rate_d3: successes_d3 / plays_d3: success rate on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d4` | `number` | Defense-allowed twin of pass_rate_d4: passes_d4 / plays_d4: pass rate on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d4` | `number` | Defense-allowed twin of epa_per_play_d4: epa_d4 / plays_d4: EPA per play on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d4` | `number` | Defense-allowed twin of success_rate_d4: successes_d4 / plays_d4: success rate on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_early_down` | `number` | Defense-allowed twin of pass_rate_early_down: passes_early_down / plays_early_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_early_down` | `number` | Defense-allowed twin of epa_per_play_early_down: epa_early_down / plays_early_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_early_down` | `number` | Defense-allowed twin of success_rate_early_down: successes_early_down / plays_early_down: success rate on first or second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_standard_down` | `number` | Defense-allowed twin of pass_rate_standard_down: passes_standard_down / plays_standard_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_standard_down` | `number` | Defense-allowed twin of epa_per_play_standard_down: epa_standard_down / plays_standard_down: EPA per play on standard downs (the play-by-play standard_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_standard_down` | `number` | Defense-allowed twin of success_rate_standard_down: successes_standard_down / plays_standard_down: success rate on standard downs (the play-by-play standard_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_passing_down` | `number` | Defense-allowed twin of pass_rate_passing_down: passes_passing_down / plays_passing_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_passing_down` | `number` | Defense-allowed twin of epa_per_play_passing_down: epa_passing_down / plays_passing_down: EPA per play on passing downs (the play-by-play passing_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_passing_down` | `number` | Defense-allowed twin of success_rate_passing_down: successes_passing_down / plays_passing_down: success rate on passing downs (the play-by-play passing_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_leading` | `number` | Defense-allowed twin of pass_rate_leading: passes_leading / plays_leading: pass rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_leading` | `number` | Defense-allowed twin of epa_per_play_leading: epa_leading / plays_leading: EPA per play snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_leading` | `number` | Defense-allowed twin of success_rate_leading: successes_leading / plays_leading: success rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_tied` | `number` | Defense-allowed twin of pass_rate_tied: passes_tied / plays_tied: pass rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_tied` | `number` | Defense-allowed twin of epa_per_play_tied: epa_tied / plays_tied: EPA per play snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_tied` | `number` | Defense-allowed twin of success_rate_tied: successes_tied / plays_tied: success rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_trailing` | `number` | Defense-allowed twin of pass_rate_trailing: passes_trailing / plays_trailing: pass rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_trailing` | `number` | Defense-allowed twin of epa_per_play_trailing: epa_trailing / plays_trailing: EPA per play snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_trailing` | `number` | Defense-allowed twin of success_rate_trailing: successes_trailing / plays_trailing: success rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_first_half` | `number` | Defense-allowed twin of pass_rate_first_half: passes_first_half / plays_first_half. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_first_half` | `number` | Defense-allowed twin of epa_per_play_first_half: epa_first_half / plays_first_half: EPA per play in the first two quarters. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_first_half` | `number` | Defense-allowed twin of success_rate_first_half: successes_first_half / plays_first_half: success rate in the first two quarters. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_second_half` | `number` | Defense-allowed twin of pass_rate_second_half: passes_second_half / plays_second_half. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_second_half` | `number` | Defense-allowed twin of epa_per_play_second_half: epa_second_half / plays_second_half: EPA per play in the third and fourth quarters (overtime belongs to neither half). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_second_half` | `number` | Defense-allowed twin of success_rate_second_half: successes_second_half / plays_second_half: success rate in the third and fourth quarters (overtime belongs to neither half). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_short` | `number` | Defense-allowed twin of pass_rate_d3_short: passes_d3_short / plays_d3_short: pass rate on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_short` | `number` | Defense-allowed twin of epa_per_play_d3_short: epa_d3_short / plays_d3_short: EPA per play on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_short` | `number` | Defense-allowed twin of success_rate_d3_short: successes_d3_short / plays_d3_short: success rate on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_medium` | `number` | Defense-allowed twin of pass_rate_d3_medium: passes_d3_medium / plays_d3_medium: pass rate on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_medium` | `number` | Defense-allowed twin of epa_per_play_d3_medium: epa_d3_medium / plays_d3_medium: EPA per play on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_medium` | `number` | Defense-allowed twin of success_rate_d3_medium: successes_d3_medium / plays_d3_medium: success rate on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_long` | `number` | Defense-allowed twin of pass_rate_d3_long: passes_d3_long / plays_d3_long: pass rate on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_long` | `number` | Defense-allowed twin of epa_per_play_d3_long: epa_d3_long / plays_d3_long: EPA per play on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_long` | `number` | Defense-allowed twin of success_rate_d3_long: successes_d3_long / plays_d3_long: success rate on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_red_zone` | `number` | Defense-allowed twin of pass_rate_red_zone: passes_red_zone / plays_red_zone: pass rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_red_zone` | `number` | Defense-allowed twin of epa_per_play_red_zone: epa_red_zone / plays_red_zone: EPA per play in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_red_zone` | `number` | Defense-allowed twin of success_rate_red_zone: successes_red_zone / plays_red_zone: success rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_own_half` | `number` | Defense-allowed twin of pass_rate_own_half: passes_own_half / plays_own_half: pass rate snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_own_half` | `number` | Defense-allowed twin of epa_per_play_own_half: epa_own_half / plays_own_half: EPA per play snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_own_half` | `number` | Defense-allowed twin of success_rate_own_half: successes_own_half / plays_own_half: success rate snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_opp_half` | `number` | Defense-allowed twin of pass_rate_opp_half: passes_opp_half / plays_opp_half: pass rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_opp_half` | `number` | Defense-allowed twin of epa_per_play_opp_half: epa_opp_half / plays_opp_half: EPA per play snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_opp_half` | `number` | Defense-allowed twin of success_rate_opp_half: successes_opp_half / plays_opp_half: success rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_one_score` | `number` | Defense-allowed twin of pass_rate_one_score: passes_one_score / plays_one_score: pass rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_one_score` | `number` | Defense-allowed twin of epa_per_play_one_score: epa_one_score / plays_one_score: EPA per play snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_one_score` | `number` | Defense-allowed twin of success_rate_one_score: successes_one_score / plays_one_score: success rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_home` | `number` | Defense-allowed twin of pass_rate_home: passes_home / plays_home: pass rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_home` | `number` | Defense-allowed twin of epa_per_play_home: epa_home / plays_home: EPA per play in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_home` | `number` | Defense-allowed twin of success_rate_home: successes_home / plays_home: success rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_home` | `number` | Defense-allowed twin of win_rate_home: wins_home / games_home: win rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_away` | `number` | Defense-allowed twin of pass_rate_away: passes_away / plays_away: pass rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_away` | `number` | Defense-allowed twin of epa_per_play_away: epa_away / plays_away: EPA per play in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_away` | `number` | Defense-allowed twin of success_rate_away: successes_away / plays_away: success rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_away` | `number` | Defense-allowed twin of win_rate_away: wins_away / games_away: win rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_neutral_site` | `number` | Defense-allowed twin of pass_rate_neutral_site: passes_neutral_site / plays_neutral_site: pass rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_neutral_site` | `number` | Defense-allowed twin of epa_per_play_neutral_site: epa_neutral_site / plays_neutral_site: EPA per play in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_neutral_site` | `number` | Defense-allowed twin of success_rate_neutral_site: successes_neutral_site / plays_neutral_site: success rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_neutral_site` | `number` | Defense-allowed twin of win_rate_neutral_site: wins_neutral_site / games_neutral_site: win rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_after_bye` | `number` | Defense-allowed twin of pass_rate_after_bye: passes_after_bye / plays_after_bye: pass rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_after_bye` | `number` | Defense-allowed twin of epa_per_play_after_bye: epa_after_bye / plays_after_bye: EPA per play in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_after_bye` | `number` | Defense-allowed twin of success_rate_after_bye: successes_after_bye / plays_after_bye: success rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_after_bye` | `number` | Defense-allowed twin of win_rate_after_bye: wins_after_bye / games_after_bye: win rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_opener` | `number` | Defense-allowed twin of pass_rate_opener: passes_opener / plays_opener: pass rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_opener` | `number` | Defense-allowed twin of epa_per_play_opener: epa_opener / plays_opener: EPA per play in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_opener` | `number` | Defense-allowed twin of success_rate_opener: successes_opener / plays_opener: success rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_opener` | `number` | Defense-allowed twin of win_rate_opener: wins_opener / games_opener: win rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_one_score_game` | `number` | Defense-allowed twin of pass_rate_one_score_game: passes_one_score_game / plays_one_score_game: pass rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_one_score_game` | `number` | Defense-allowed twin of epa_per_play_one_score_game: epa_one_score_game / plays_one_score_game: EPA per play in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_one_score_game` | `number` | Defense-allowed twin of success_rate_one_score_game: successes_one_score_game / plays_one_score_game: success rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_one_score_game` | `number` | Defense-allowed twin of win_rate_one_score_game: wins_one_score_game / games_one_score_game: win rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp` | `number` | Defense-allowed twin of ypp: yards / plays: yards per play. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp_rush` | `number` | Defense-allowed twin of ypp_rush: yards_rush / rushes: yards per rush. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp_pass` | `number` | Defense-allowed twin of ypp_pass: yards_pass / passes: yards per pass play. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate` | `number` | Defense-allowed twin of explosive_rate: explosives / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate_rush` | `number` | Defense-allowed twin of explosive_rate_rush: explosives_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate_pass` | `number` | Defense-allowed twin of explosive_rate_pass: explosives_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_third_down_rate` | `number` | Defense-allowed twin of third_down_rate: third_down_conversions / third_down_opportunities. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_trip_rate` | `number` | Defense-allowed twin of rz_trip_rate: rz_trips / drives: the share of drives that reached the red zone. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_td_rate` | `number` | Defense-allowed twin of rz_td_rate: rz_tds / rz_trips: touchdowns per red-zone trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_conversion_rate` | `number` | Defense-allowed twin of rz_conversion_rate: rz_scores / rz_trips: the share of red-zone trips that scored (touchdown or field goal). Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_pts_per_trip` | `number` | Defense-allowed twin of rz_pts_per_trip: rz_points / rz_trips: points per red-zone trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_trip_rate` | `number` | Defense-allowed twin of so_trip_rate: so_trips / drives: the share of drives that reached the opponent's 40. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_td_rate` | `number` | Defense-allowed twin of so_td_rate: so_tds / so_trips: touchdowns per scoring-opportunity trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_conversion_rate` | `number` | Defense-allowed twin of so_conversion_rate: so_scores / so_trips: the share of scoring-opportunity trips that scored. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_pts_per_trip` | `number` | Defense-allowed twin of so_pts_per_trip: so_points / so_trips: points per scoring-opportunity trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_pts_per_drive` | `number` | Defense-allowed twin of pts_per_drive: drive_points / drives: points per drive. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_epa_per_play` | `number` | Defense-allowed twin of scripted_epa_per_play: scripted_epa / scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_success_rate` | `number` | Defense-allowed twin of scripted_success_rate: scripted_successes / scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_pts_per_drive` | `number` | Defense-allowed twin of scripted_pts_per_drive: scripted_points / scripted_drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_epa_per_play` | `number` | Defense-allowed twin of non_scripted_epa_per_play: non_scripted_epa / non_scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_success_rate` | `number` | Defense-allowed twin of non_scripted_success_rate: non_scripted_successes / non_scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_pts_per_drive` | `number` | Defense-allowed twin of non_scripted_pts_per_drive: non_scripted_points / non_scripted_drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_third_down_over_expected` | `number` | Defense-allowed twin of third_down_over_expected: def_third_down_conversions minus def_third_down_expected; null when no curve was available. |

## `loadNflCoachTendencies`

Release: [espn_nfl_coach_tendencies](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_coach_tendencies) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_coach_tendencies/coach_tendencies_{season}.parquet`

:::caution[Coverage]
One row per (season, team, head coach). The coach comes from the nflverse schedule (home_coach / away_coach) per game, so a midseason change splits the season between both coaches; role is always "HC". Published 2002-2026. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflCoachTendencies({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_coach_tendencies(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflCoachTendenciesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the rows were summed over, keyed by the season's starting calendar year -- the same season stamp the released play-by-play carries. |
| `pos_team_id` | `string` | ESPN team id of the team the coach's plays were attributed to; joins to the ESPN teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team the coach's plays were attributed to, as carried on the released play-by-play (e.g. "Kansas City Chiefs", "Georgia Bulldogs"). |
| `coach` | `string` | Head coach the plays were attributed to -- per game from the nflverse schedule (home_coach / away_coach) for the NFL, per team-season from the producer's CFBD coach roster for CFB. |
| `role` | `string` | Coaching role the row is keyed on; always "HC" (head coach) in the published assets, reserved for later coordinator rows. |
| `games` | `number` | Distinct games in which the offense ran at least one standing scrimmage play. |
| `plays` | `number` | Standing scrimmage plays run by the offense (scrimmage_play rows not nullified by penalty). |
| `rushes` | `number` | Rushing plays among the standing scrimmage plays. |
| `passes` | `number` | Pass plays among the standing scrimmage plays. |
| `epa` | `number` | Play EPA summed over the standing scrimmage plays. |
| `epa_rush` | `number` | Play EPA summed over the rushing plays. |
| `epa_pass` | `number` | Play EPA summed over the pass plays. |
| `successes` | `number` | Plays flagged EPA_success (positive EPA) on the play-by-play. |
| `successes_rush` | `number` | Rushing plays flagged EPA_success. |
| `successes_pass` | `number` | Pass plays flagged EPA_success. |
| `yards` | `number` | statYardage summed over the standing scrimmage plays. |
| `yards_rush` | `number` | statYardage summed over the rushing plays. |
| `yards_pass` | `number` | statYardage summed over the pass plays. |
| `explosives` | `number` | Plays flagged EPA_explosive on the play-by-play. |
| `explosives_rush` | `number` | Rushing plays flagged EPA_explosive. |
| `explosives_pass` | `number` | Pass plays flagged EPA_explosive. |
| `third_down_opportunities` | `number` | Third-down scrimmage plays. |
| `third_down_conversions` | `number` | Third-down plays that produced a first down or an offensive touchdown. |
| `third_down_expected` | `number` | Expected third-down conversions: the league's bundled third-down yards-to-go conversion curve summed over the third-down plays; null when no curve was available. One curve for seasons up to 2014, another from 2015. |
| `plays_neutral` | `number` | Plays in situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `passes_neutral` | `number` | Pass plays in situation-neutral situations (see plays_neutral). |
| `epa_neutral` | `number` | Play EPA summed over situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `successes_neutral` | `number` | Plays flagged EPA_success (positive EPA) in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). |
| `plays_d1` | `number` | Plays on first down. |
| `passes_d1` | `number` | Pass plays on first down. |
| `epa_d1` | `number` | Play EPA summed over the plays on first down. |
| `successes_d1` | `number` | Plays flagged EPA_success (positive EPA) on first down. |
| `plays_d2` | `number` | Plays on second down. |
| `passes_d2` | `number` | Pass plays on second down. |
| `epa_d2` | `number` | Play EPA summed over the plays on second down. |
| `successes_d2` | `number` | Plays flagged EPA_success (positive EPA) on second down. |
| `plays_d3` | `number` | Plays on third down. |
| `passes_d3` | `number` | Pass plays on third down. |
| `epa_d3` | `number` | Play EPA summed over the plays on third down. |
| `successes_d3` | `number` | Plays flagged EPA_success (positive EPA) on third down. |
| `plays_d4` | `number` | Plays on fourth down. |
| `passes_d4` | `number` | Pass plays on fourth down. |
| `epa_d4` | `number` | Play EPA summed over the plays on fourth down. |
| `successes_d4` | `number` | Plays flagged EPA_success (positive EPA) on fourth down. |
| `plays_early_down` | `number` | Plays on first or second down. |
| `passes_early_down` | `number` | Pass plays on first or second down. |
| `epa_early_down` | `number` | Play EPA summed over the first- and second-down plays. |
| `successes_early_down` | `number` | Plays flagged EPA_success (positive EPA) on first or second down. |
| `plays_standard_down` | `number` | Plays flagged standard_down on the play-by-play: first down, second down with fewer than 8 to go, or third / fourth down with fewer than 5 to go. |
| `passes_standard_down` | `number` | Pass plays on standard downs (see plays_standard_down). |
| `epa_standard_down` | `number` | Play EPA summed over the plays on standard downs (the play-by-play standard_down flag). |
| `successes_standard_down` | `number` | Plays flagged EPA_success (positive EPA) on standard downs (the play-by-play standard_down flag). |
| `plays_passing_down` | `number` | Plays flagged passing_down on the play-by-play: second down with 8 or more to go, or third / fourth down with 5 or more to go. |
| `passes_passing_down` | `number` | Pass plays on passing downs (see plays_passing_down). |
| `epa_passing_down` | `number` | Play EPA summed over the plays on passing downs (the play-by-play passing_down flag). |
| `successes_passing_down` | `number` | Plays flagged EPA_success (positive EPA) on passing downs (the play-by-play passing_down flag). |
| `plays_leading` | `number` | Plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_leading` | `number` | Pass plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_leading` | `number` | Play EPA summed over the plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_leading` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_tied` | `number` | Plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_tied` | `number` | Pass plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_tied` | `number` | Play EPA summed over the plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_tied` | `number` | Plays flagged EPA_success (positive EPA) snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_trailing` | `number` | Plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_trailing` | `number` | Pass plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_trailing` | `number` | Play EPA summed over the plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_trailing` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_first_half` | `number` | Plays in the first two quarters. |
| `passes_first_half` | `number` | Pass plays in the first two quarters. |
| `epa_first_half` | `number` | Play EPA summed over the plays in the first two quarters. |
| `successes_first_half` | `number` | Plays flagged EPA_success (positive EPA) in the first two quarters. |
| `plays_second_half` | `number` | Plays in the third and fourth quarters (overtime belongs to neither half). |
| `passes_second_half` | `number` | Pass plays in the third and fourth quarters. |
| `epa_second_half` | `number` | Play EPA summed over the plays in the third and fourth quarters (overtime belongs to neither half). |
| `successes_second_half` | `number` | Plays flagged EPA_success (positive EPA) in the third and fourth quarters (overtime belongs to neither half). |
| `plays_d3_short` | `number` | Plays on third down with 3 or fewer yards to go. |
| `passes_d3_short` | `number` | Pass plays on third down with 3 or fewer yards to go. |
| `epa_d3_short` | `number` | Play EPA summed over the plays on third down with 3 or fewer yards to go. |
| `successes_d3_short` | `number` | Plays flagged EPA_success (positive EPA) on third down with 3 or fewer yards to go. |
| `plays_d3_medium` | `number` | Plays on third down with 4 to 6 yards to go. |
| `passes_d3_medium` | `number` | Pass plays on third down with 4 to 6 yards to go. |
| `epa_d3_medium` | `number` | Play EPA summed over the plays on third down with 4 to 6 yards to go. |
| `successes_d3_medium` | `number` | Plays flagged EPA_success (positive EPA) on third down with 4 to 6 yards to go. |
| `plays_d3_long` | `number` | Plays on third down with 7 or more yards to go. |
| `passes_d3_long` | `number` | Pass plays on third down with 7 or more yards to go. |
| `epa_d3_long` | `number` | Play EPA summed over the plays on third down with 7 or more yards to go. |
| `successes_d3_long` | `number` | Plays flagged EPA_success (positive EPA) on third down with 7 or more yards to go. |
| `plays_red_zone` | `number` | Plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `passes_red_zone` | `number` | Pass plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `epa_red_zone` | `number` | Play EPA summed over the plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `successes_red_zone` | `number` | Plays flagged EPA_success (positive EPA) in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `plays_own_half` | `number` | Plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `passes_own_half` | `number` | Pass plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `epa_own_half` | `number` | Play EPA summed over the plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `successes_own_half` | `number` | Plays flagged EPA_success (positive EPA) snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `plays_opp_half` | `number` | Plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `passes_opp_half` | `number` | Pass plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `epa_opp_half` | `number` | Play EPA summed over the plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `successes_opp_half` | `number` | Plays flagged EPA_success (positive EPA) snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `plays_one_score` | `number` | Plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_one_score` | `number` | Pass plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_one_score` | `number` | Play EPA summed over the plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_one_score` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_home` | `number` | Plays in the team's home games. |
| `passes_home` | `number` | Pass plays in the team's home games. |
| `epa_home` | `number` | Play EPA summed over the plays in the team's home games. |
| `successes_home` | `number` | Plays flagged EPA_success (positive EPA) in the team's home games. |
| `games_home` | `number` | Distinct home games in which the offense ran at least one standing scrimmage play. |
| `wins_home` | `number` | Of games_home, the home games the team won (points for above points against, so a tie is not a win). |
| `plays_away` | `number` | Plays in the team's away games. |
| `passes_away` | `number` | Pass plays in the team's away games. |
| `epa_away` | `number` | Play EPA summed over the plays in the team's away games. |
| `successes_away` | `number` | Plays flagged EPA_success (positive EPA) in the team's away games. |
| `games_away` | `number` | Distinct away games in which the offense ran at least one standing scrimmage play. |
| `wins_away` | `number` | Of games_away, the away games the team won (points for above points against, so a tie is not a win). |
| `plays_neutral_site` | `number` | Plays in the team's neutral-site games. |
| `passes_neutral_site` | `number` | Pass plays in the team's neutral-site games. |
| `epa_neutral_site` | `number` | Play EPA summed over the plays in the team's neutral-site games. |
| `successes_neutral_site` | `number` | Plays flagged EPA_success (positive EPA) in the team's neutral-site games. |
| `games_neutral_site` | `number` | Distinct neutral-site games in which the offense ran at least one standing scrimmage play. |
| `wins_neutral_site` | `number` | Of games_neutral_site, the neutral-site games the team won (points for above points against, so a tie is not a win). |
| `plays_after_bye` | `number` | Plays in the team's games played 13 or more days after the team's previous game. |
| `passes_after_bye` | `number` | Pass plays in the team's games played 13 or more days after the team's previous game. |
| `epa_after_bye` | `number` | Play EPA summed over the plays in the team's games played 13 or more days after the team's previous game. |
| `successes_after_bye` | `number` | Plays flagged EPA_success (positive EPA) in the team's games played 13 or more days after the team's previous game. |
| `games_after_bye` | `number` | Distinct games played 13 or more days after the team's previous game in which the offense ran at least one standing scrimmage play. |
| `wins_after_bye` | `number` | Of games_after_bye, the games played 13 or more days after the team's previous game the team won (points for above points against, so a tie is not a win). |
| `plays_opener` | `number` | Plays in the team's regular-season openers. |
| `passes_opener` | `number` | Pass plays in the team's regular-season openers. |
| `epa_opener` | `number` | Play EPA summed over the plays in the team's regular-season openers. |
| `successes_opener` | `number` | Plays flagged EPA_success (positive EPA) in the team's regular-season openers. |
| `games_opener` | `number` | Distinct regular-season openers in which the offense ran at least one standing scrimmage play. |
| `wins_opener` | `number` | Of games_opener, the regular-season openers the team won (points for above points against, so a tie is not a win). |
| `plays_one_score_game` | `number` | Plays in the team's games decided by 8 points or fewer. |
| `passes_one_score_game` | `number` | Pass plays in the team's games decided by 8 points or fewer. |
| `epa_one_score_game` | `number` | Play EPA summed over the plays in the team's games decided by 8 points or fewer. |
| `successes_one_score_game` | `number` | Plays flagged EPA_success (positive EPA) in the team's games decided by 8 points or fewer. |
| `games_one_score_game` | `number` | Distinct games decided by 8 points or fewer in which the offense ran at least one standing scrimmage play. |
| `wins_one_score_game` | `number` | Of games_one_score_game, the games decided by 8 points or fewer the team won (points for above points against, so a tie is not a win). |
| `fourth_decisions` | `number` | Fourth-down plays on which the offense ran, passed, punted or attempted a field goal and the play stood (a flag on the return does not void a kick), plus non-kick snaps (pre-snap fouls included) the defense's foul made a first down. Kneels, timeouts and snaps a penalty wiped out, kicks included, are not decisions; the per-play rule is Game on Paper's fourthDownDecision. Published seasons before 2025 keep the earlier rule (no foul-made gos; agreement counted a punt and a field goal as one kick), and so do the career totals built from them. |
| `fourth_went` | `number` | Fourth-down decisions that were a go (a rush, pass or sack, or a non-kick snap, pre-snap fouls included, the defense's foul made a first down). |
| `fourth_converted` | `number` | Fourth-down go attempts that produced a first down (a defensive foul's included) or an offensive touchdown. |
| `fourth_model_go` | `number` | Decisions on which the fourth-down model recommended going for it (fourth_down_recommendation == "go"). |
| `fourth_model_kick` | `number` | Decisions on which the fourth-down model recommended a punt or a field goal. |
| `fourth_went_when_go` | `number` | Decisions on which the offense went for it when the model also said go. |
| `fourth_went_when_kick` | `number` | Decisions on which the offense went for it when the model said kick. |
| `fourth_agreed` | `number` | Decisions that matched the model's exact call (go, punt or field goal): a field goal where the model said punt does not agree. |
| `fourth_wp_left` | `number` | Win probability left on the table, in points, summed over the decisions that went against the model: the recommended option's WP minus the chosen option's, floored at zero and 0 when the play lacks either. A release without go_wp / punt_wp / fg_wp falls back to go_boost on the go-vs-kick disagreements. |
| `drives` | `number` | Offensive drives: distinct drive.id values with at least one standing scrimmage play. |
| `drives_with_clock` | `number` | Drives with a usable ESPN drive clock (a parseable drive.timeElapsed and a positive drive.offensivePlays), in regulation (overtime has no game clock) and owned by this offense (an ESPN drive id that holds snaps by both offenses counts once, for ESPN's drive team when it matches an offense in the drive, else the offense with the most standing snaps, the first snap breaking a tie). |
| `drive_seconds` | `number` | ESPN elapsed drive time in seconds, summed over the drives with a usable clock. |
| `drive_plays` | `number` | ESPN drive.offensivePlays summed over the drives with a usable clock -- the pace denominator. |
| `drive_seconds_neutral` | `number` | ESPN elapsed drive seconds summed over the clocked drives whose first play was situation-neutral. |
| `drive_plays_neutral` | `number` | ESPN drive.offensivePlays summed over the clocked drives whose first play was situation-neutral. |
| `drive_points` | `number` | Drive points (touchdown 7, field goal 3, the offense''s own, scored from the drive''s plays as football.drive_points does) summed over the drives. |
| `rz_trips` | `number` | Drives with at least one play snapped in the red zone (20 or fewer yards to the end zone). |
| `rz_tds` | `number` | Red-zone drives that included an offensive touchdown play. |
| `rz_scores` | `number` | Red-zone drives that scored (a touchdown or a field goal). |
| `rz_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the red-zone drives. |
| `so_trips` | `number` | Drives with at least one play snapped in scoring-opportunity territory (40 or fewer yards to the end zone). |
| `so_tds` | `number` | Scoring-opportunity drives that included an offensive touchdown play. |
| `so_scores` | `number` | Scoring-opportunity drives that scored (a touchdown or a field goal). |
| `so_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the scoring-opportunity drives. |
| `scripted_drives` | `number` | The offense's first two drives of each half. |
| `scripted_plays` | `number` | Standing scrimmage plays on the scripted drives. |
| `scripted_epa` | `number` | Play EPA summed over the scripted drives. |
| `scripted_successes` | `number` | Plays flagged EPA_success on the scripted drives. |
| `scripted_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the scripted drives. |
| `non_scripted_drives` | `number` | Every drive after the offense's first two of each half. |
| `non_scripted_plays` | `number` | Standing scrimmage plays on the non-scripted drives. |
| `non_scripted_epa` | `number` | Play EPA summed over the non-scripted drives. |
| `non_scripted_successes` | `number` | Plays flagged EPA_success on the non-scripted drives. |
| `non_scripted_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the non-scripted drives. |
| `plays_per_game` | `number` | plays / games. Null when the denominator is 0. |
| `plays_per_drive` | `number` | plays / drives. Null when the denominator is 0. |
| `drives_per_game` | `number` | drives / games. Null when the denominator is 0. |
| `sec_per_play` | `number` | drive_seconds / drive_plays: seconds of game clock per offensive play from ESPN's own drive clock (pace; lower is faster). Null when the denominator is 0. |
| `sec_per_play_neutral` | `number` | drive_seconds_neutral / drive_plays_neutral: the same pace measure on drives that started situation-neutral. Null when the denominator is 0. |
| `pace_coverage` | `number` | drives_with_clock / drives: the share of drives with a usable clock; treat sec_per_play with caution when this is low. Null when the denominator is 0. |
| `pass_rate` | `number` | passes / plays. Null when the denominator is 0. |
| `epa_per_play` | `number` | epa / plays. Null when the denominator is 0. |
| `epa_per_rush` | `number` | epa_rush / rushes. Null when the denominator is 0. |
| `epa_per_pass` | `number` | epa_pass / passes. Null when the denominator is 0. |
| `success_rate` | `number` | successes / plays. Null when the denominator is 0. |
| `success_rate_rush` | `number` | successes_rush / rushes. Null when the denominator is 0. |
| `success_rate_pass` | `number` | successes_pass / passes. Null when the denominator is 0. |
| `pass_rate_neutral` | `number` | passes_neutral / plays_neutral: pass rate in situation-neutral situations. Null when the denominator is 0. |
| `epa_per_play_neutral` | `number` | epa_neutral / plays_neutral. Null when the denominator is 0. |
| `success_rate_neutral` | `number` | successes_neutral / plays_neutral: success rate in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). Null when the denominator is 0. |
| `pass_rate_d1` | `number` | passes_d1 / plays_d1: pass rate on first down. Null when the denominator is 0. |
| `epa_per_play_d1` | `number` | epa_d1 / plays_d1: EPA per play on first down. Null when the denominator is 0. |
| `success_rate_d1` | `number` | successes_d1 / plays_d1: success rate on first down. Null when the denominator is 0. |
| `pass_rate_d2` | `number` | passes_d2 / plays_d2: pass rate on second down. Null when the denominator is 0. |
| `epa_per_play_d2` | `number` | epa_d2 / plays_d2: EPA per play on second down. Null when the denominator is 0. |
| `success_rate_d2` | `number` | successes_d2 / plays_d2: success rate on second down. Null when the denominator is 0. |
| `pass_rate_d3` | `number` | passes_d3 / plays_d3: pass rate on third down. Null when the denominator is 0. |
| `epa_per_play_d3` | `number` | epa_d3 / plays_d3: EPA per play on third down. Null when the denominator is 0. |
| `success_rate_d3` | `number` | successes_d3 / plays_d3: success rate on third down. Null when the denominator is 0. |
| `pass_rate_d4` | `number` | passes_d4 / plays_d4: pass rate on fourth down. Null when the denominator is 0. |
| `epa_per_play_d4` | `number` | epa_d4 / plays_d4: EPA per play on fourth down. Null when the denominator is 0. |
| `success_rate_d4` | `number` | successes_d4 / plays_d4: success rate on fourth down. Null when the denominator is 0. |
| `pass_rate_early_down` | `number` | passes_early_down / plays_early_down. Null when the denominator is 0. |
| `epa_per_play_early_down` | `number` | epa_early_down / plays_early_down. Null when the denominator is 0. |
| `success_rate_early_down` | `number` | successes_early_down / plays_early_down: success rate on first or second down. Null when the denominator is 0. |
| `pass_rate_standard_down` | `number` | passes_standard_down / plays_standard_down. Null when the denominator is 0. |
| `epa_per_play_standard_down` | `number` | epa_standard_down / plays_standard_down: EPA per play on standard downs (the play-by-play standard_down flag). Null when the denominator is 0. |
| `success_rate_standard_down` | `number` | successes_standard_down / plays_standard_down: success rate on standard downs (the play-by-play standard_down flag). Null when the denominator is 0. |
| `pass_rate_passing_down` | `number` | passes_passing_down / plays_passing_down. Null when the denominator is 0. |
| `epa_per_play_passing_down` | `number` | epa_passing_down / plays_passing_down: EPA per play on passing downs (the play-by-play passing_down flag). Null when the denominator is 0. |
| `success_rate_passing_down` | `number` | successes_passing_down / plays_passing_down: success rate on passing downs (the play-by-play passing_down flag). Null when the denominator is 0. |
| `pass_rate_leading` | `number` | passes_leading / plays_leading: pass rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_leading` | `number` | epa_leading / plays_leading: EPA per play snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_leading` | `number` | successes_leading / plays_leading: success rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_tied` | `number` | passes_tied / plays_tied: pass rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_tied` | `number` | epa_tied / plays_tied: EPA per play snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_tied` | `number` | successes_tied / plays_tied: success rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_trailing` | `number` | passes_trailing / plays_trailing: pass rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_trailing` | `number` | epa_trailing / plays_trailing: EPA per play snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_trailing` | `number` | successes_trailing / plays_trailing: success rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_first_half` | `number` | passes_first_half / plays_first_half. Null when the denominator is 0. |
| `epa_per_play_first_half` | `number` | epa_first_half / plays_first_half: EPA per play in the first two quarters. Null when the denominator is 0. |
| `success_rate_first_half` | `number` | successes_first_half / plays_first_half: success rate in the first two quarters. Null when the denominator is 0. |
| `pass_rate_second_half` | `number` | passes_second_half / plays_second_half. Null when the denominator is 0. |
| `epa_per_play_second_half` | `number` | epa_second_half / plays_second_half: EPA per play in the third and fourth quarters (overtime belongs to neither half). Null when the denominator is 0. |
| `success_rate_second_half` | `number` | successes_second_half / plays_second_half: success rate in the third and fourth quarters (overtime belongs to neither half). Null when the denominator is 0. |
| `pass_rate_d3_short` | `number` | passes_d3_short / plays_d3_short: pass rate on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_short` | `number` | epa_d3_short / plays_d3_short: EPA per play on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `success_rate_d3_short` | `number` | successes_d3_short / plays_d3_short: success rate on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `pass_rate_d3_medium` | `number` | passes_d3_medium / plays_d3_medium: pass rate on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_medium` | `number` | epa_d3_medium / plays_d3_medium: EPA per play on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `success_rate_d3_medium` | `number` | successes_d3_medium / plays_d3_medium: success rate on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `pass_rate_d3_long` | `number` | passes_d3_long / plays_d3_long: pass rate on third down with 7 or more yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_long` | `number` | epa_d3_long / plays_d3_long: EPA per play on third down with 7 or more yards to go. Null when the denominator is 0. |
| `success_rate_d3_long` | `number` | successes_d3_long / plays_d3_long: success rate on third down with 7 or more yards to go. Null when the denominator is 0. |
| `pass_rate_red_zone` | `number` | passes_red_zone / plays_red_zone: pass rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `epa_per_play_red_zone` | `number` | epa_red_zone / plays_red_zone: EPA per play in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `success_rate_red_zone` | `number` | successes_red_zone / plays_red_zone: success rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `pass_rate_own_half` | `number` | passes_own_half / plays_own_half: pass rate snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `epa_per_play_own_half` | `number` | epa_own_half / plays_own_half: EPA per play snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `success_rate_own_half` | `number` | successes_own_half / plays_own_half: success rate snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `pass_rate_opp_half` | `number` | passes_opp_half / plays_opp_half: pass rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `epa_per_play_opp_half` | `number` | epa_opp_half / plays_opp_half: EPA per play snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `success_rate_opp_half` | `number` | successes_opp_half / plays_opp_half: success rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `pass_rate_one_score` | `number` | passes_one_score / plays_one_score: pass rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_one_score` | `number` | epa_one_score / plays_one_score: EPA per play snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_one_score` | `number` | successes_one_score / plays_one_score: success rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_home` | `number` | passes_home / plays_home: pass rate in the team's home games. Null when the denominator is 0. |
| `epa_per_play_home` | `number` | epa_home / plays_home: EPA per play in the team's home games. Null when the denominator is 0. |
| `success_rate_home` | `number` | successes_home / plays_home: success rate in the team's home games. Null when the denominator is 0. |
| `win_rate_home` | `number` | wins_home / games_home: win rate in the team's home games. Null when the denominator is 0. |
| `pass_rate_away` | `number` | passes_away / plays_away: pass rate in the team's away games. Null when the denominator is 0. |
| `epa_per_play_away` | `number` | epa_away / plays_away: EPA per play in the team's away games. Null when the denominator is 0. |
| `success_rate_away` | `number` | successes_away / plays_away: success rate in the team's away games. Null when the denominator is 0. |
| `win_rate_away` | `number` | wins_away / games_away: win rate in the team's away games. Null when the denominator is 0. |
| `pass_rate_neutral_site` | `number` | passes_neutral_site / plays_neutral_site: pass rate in the team's neutral-site games. Null when the denominator is 0. |
| `epa_per_play_neutral_site` | `number` | epa_neutral_site / plays_neutral_site: EPA per play in the team's neutral-site games. Null when the denominator is 0. |
| `success_rate_neutral_site` | `number` | successes_neutral_site / plays_neutral_site: success rate in the team's neutral-site games. Null when the denominator is 0. |
| `win_rate_neutral_site` | `number` | wins_neutral_site / games_neutral_site: win rate in the team's neutral-site games. Null when the denominator is 0. |
| `pass_rate_after_bye` | `number` | passes_after_bye / plays_after_bye: pass rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `epa_per_play_after_bye` | `number` | epa_after_bye / plays_after_bye: EPA per play in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `success_rate_after_bye` | `number` | successes_after_bye / plays_after_bye: success rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `win_rate_after_bye` | `number` | wins_after_bye / games_after_bye: win rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `pass_rate_opener` | `number` | passes_opener / plays_opener: pass rate in the team's regular-season openers. Null when the denominator is 0. |
| `epa_per_play_opener` | `number` | epa_opener / plays_opener: EPA per play in the team's regular-season openers. Null when the denominator is 0. |
| `success_rate_opener` | `number` | successes_opener / plays_opener: success rate in the team's regular-season openers. Null when the denominator is 0. |
| `win_rate_opener` | `number` | wins_opener / games_opener: win rate in the team's regular-season openers. Null when the denominator is 0. |
| `pass_rate_one_score_game` | `number` | passes_one_score_game / plays_one_score_game: pass rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `epa_per_play_one_score_game` | `number` | epa_one_score_game / plays_one_score_game: EPA per play in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `success_rate_one_score_game` | `number` | successes_one_score_game / plays_one_score_game: success rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `win_rate_one_score_game` | `number` | wins_one_score_game / games_one_score_game: win rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `ypp` | `number` | yards / plays: yards per play. Null when the denominator is 0. |
| `ypp_rush` | `number` | yards_rush / rushes: yards per rush. Null when the denominator is 0. |
| `ypp_pass` | `number` | yards_pass / passes: yards per pass play. Null when the denominator is 0. |
| `explosive_rate` | `number` | explosives / plays. Null when the denominator is 0. |
| `explosive_rate_rush` | `number` | explosives_rush / rushes. Null when the denominator is 0. |
| `explosive_rate_pass` | `number` | explosives_pass / passes. Null when the denominator is 0. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities. Null when the denominator is 0. |
| `rz_trip_rate` | `number` | rz_trips / drives: the share of drives that reached the red zone. Null when the denominator is 0. |
| `rz_td_rate` | `number` | rz_tds / rz_trips: touchdowns per red-zone trip. Null when the denominator is 0. |
| `rz_conversion_rate` | `number` | rz_scores / rz_trips: the share of red-zone trips that scored (touchdown or field goal). Null when the denominator is 0. |
| `rz_pts_per_trip` | `number` | rz_points / rz_trips: points per red-zone trip. Null when the denominator is 0. |
| `so_trip_rate` | `number` | so_trips / drives: the share of drives that reached the opponent's 40. Null when the denominator is 0. |
| `so_td_rate` | `number` | so_tds / so_trips: touchdowns per scoring-opportunity trip. Null when the denominator is 0. |
| `so_conversion_rate` | `number` | so_scores / so_trips: the share of scoring-opportunity trips that scored. Null when the denominator is 0. |
| `so_pts_per_trip` | `number` | so_points / so_trips: points per scoring-opportunity trip. Null when the denominator is 0. |
| `pts_per_drive` | `number` | drive_points / drives: points per drive. Null when the denominator is 0. |
| `scripted_epa_per_play` | `number` | scripted_epa / scripted_plays. Null when the denominator is 0. |
| `scripted_success_rate` | `number` | scripted_successes / scripted_plays. Null when the denominator is 0. |
| `scripted_pts_per_drive` | `number` | scripted_points / scripted_drives. Null when the denominator is 0. |
| `non_scripted_epa_per_play` | `number` | non_scripted_epa / non_scripted_plays. Null when the denominator is 0. |
| `non_scripted_success_rate` | `number` | non_scripted_successes / non_scripted_plays. Null when the denominator is 0. |
| `non_scripted_pts_per_drive` | `number` | non_scripted_points / non_scripted_drives. Null when the denominator is 0. |
| `go_rate` | `number` | fourth_went / fourth_decisions: the share of fourth-down decisions on which the offense went for it. Null when the denominator is 0. |
| `go_rate_when_model_says_go` | `number` | fourth_went_when_go / fourth_model_go: go rate on the decisions where the fourth-down model said go. Null when the denominator is 0. |
| `go_rate_when_model_says_kick` | `number` | fourth_went_when_kick / fourth_model_kick: go rate on the decisions where the model said punt or kick. Null when the denominator is 0. |
| `fourth_agreement_rate` | `number` | fourth_agreed / fourth_decisions: the share of decisions that matched the model. Null when the denominator is 0. |
| `fourth_wp_left_per_decision` | `number` | fourth_wp_left / fourth_decisions: win probability left on the table per fourth-down decision. Null when the denominator is 0. |
| `fourth_conversion_rate` | `number` | fourth_converted / fourth_went: conversion rate when going for it. Null when the denominator is 0. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected: conversions above the distance-adjusted expectation; null when no curve was available. |
| `def_games` | `number` | Defense-allowed twin of games -- the same measure over the opposing offenses' plays while this coach's defense was on the field: distinct games in which the offense ran at least one standing scrimmage play. |
| `def_plays` | `number` | Defense-allowed twin of plays -- the same measure over the opposing offenses' plays while this coach's defense was on the field: standing scrimmage plays run by the offense (scrimmage_play rows not nullified by penalty). |
| `def_rushes` | `number` | Defense-allowed twin of rushes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: rushing plays among the standing scrimmage plays. |
| `def_passes` | `number` | Defense-allowed twin of passes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays among the standing scrimmage plays. |
| `def_epa` | `number` | Defense-allowed twin of epa -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the standing scrimmage plays. |
| `def_epa_rush` | `number` | Defense-allowed twin of epa_rush -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the rushing plays. |
| `def_epa_pass` | `number` | Defense-allowed twin of epa_pass -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the pass plays. |
| `def_successes` | `number` | Defense-allowed twin of successes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on the play-by-play. |
| `def_successes_rush` | `number` | Defense-allowed twin of successes_rush -- the same measure over the opposing offenses' plays while this coach's defense was on the field: rushing plays flagged EPA_success. |
| `def_successes_pass` | `number` | Defense-allowed twin of successes_pass -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays flagged EPA_success. |
| `def_yards` | `number` | Defense-allowed twin of yards -- the same measure over the opposing offenses' plays while this coach's defense was on the field: statYardage summed over the standing scrimmage plays. |
| `def_yards_rush` | `number` | Defense-allowed twin of yards_rush -- the same measure over the opposing offenses' plays while this coach's defense was on the field: statYardage summed over the rushing plays. |
| `def_yards_pass` | `number` | Defense-allowed twin of yards_pass -- the same measure over the opposing offenses' plays while this coach's defense was on the field: statYardage summed over the pass plays. |
| `def_explosives` | `number` | Defense-allowed twin of explosives -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_explosive on the play-by-play. |
| `def_explosives_rush` | `number` | Defense-allowed twin of explosives_rush -- the same measure over the opposing offenses' plays while this coach's defense was on the field: rushing plays flagged EPA_explosive. |
| `def_explosives_pass` | `number` | Defense-allowed twin of explosives_pass -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays flagged EPA_explosive. |
| `def_third_down_opportunities` | `number` | Defense-allowed twin of third_down_opportunities -- the same measure over the opposing offenses' plays while this coach's defense was on the field: third-down scrimmage plays. |
| `def_third_down_conversions` | `number` | Defense-allowed twin of third_down_conversions -- the same measure over the opposing offenses' plays while this coach's defense was on the field: third-down plays that produced a first down or an offensive touchdown. |
| `def_third_down_expected` | `number` | Defense-allowed twin of third_down_expected -- the same measure over the opposing offenses' plays while this coach's defense was on the field: expected third-down conversions: the league's bundled third-down yards-to-go conversion curve summed over the third-down plays; null when no curve was available. |
| `def_plays_neutral` | `number` | Defense-allowed twin of plays_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays in situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `def_passes_neutral` | `number` | Defense-allowed twin of passes_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays in situation-neutral situations (see plays_neutral). |
| `def_epa_neutral` | `number` | Defense-allowed twin of epa_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `def_successes_neutral` | `number` | Defense-allowed twin of successes_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). |
| `def_plays_d1` | `number` | Defense-allowed twin of plays_d1 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on first down. |
| `def_passes_d1` | `number` | Defense-allowed twin of passes_d1 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on first down. |
| `def_epa_d1` | `number` | Defense-allowed twin of epa_d1 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on first down. |
| `def_successes_d1` | `number` | Defense-allowed twin of successes_d1 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on first down. |
| `def_plays_d2` | `number` | Defense-allowed twin of plays_d2 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on second down. |
| `def_passes_d2` | `number` | Defense-allowed twin of passes_d2 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on second down. |
| `def_epa_d2` | `number` | Defense-allowed twin of epa_d2 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on second down. |
| `def_successes_d2` | `number` | Defense-allowed twin of successes_d2 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on second down. |
| `def_plays_d3` | `number` | Defense-allowed twin of plays_d3 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on third down. |
| `def_passes_d3` | `number` | Defense-allowed twin of passes_d3 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on third down. |
| `def_epa_d3` | `number` | Defense-allowed twin of epa_d3 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on third down. |
| `def_successes_d3` | `number` | Defense-allowed twin of successes_d3 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on third down. |
| `def_plays_d4` | `number` | Defense-allowed twin of plays_d4 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on fourth down. |
| `def_passes_d4` | `number` | Defense-allowed twin of passes_d4 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on fourth down. |
| `def_epa_d4` | `number` | Defense-allowed twin of epa_d4 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on fourth down. |
| `def_successes_d4` | `number` | Defense-allowed twin of successes_d4 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on fourth down. |
| `def_plays_early_down` | `number` | Defense-allowed twin of plays_early_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on first or second down. |
| `def_passes_early_down` | `number` | Defense-allowed twin of passes_early_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on first or second down. |
| `def_epa_early_down` | `number` | Defense-allowed twin of epa_early_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the first- and second-down plays. |
| `def_successes_early_down` | `number` | Defense-allowed twin of successes_early_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on first or second down. |
| `def_plays_standard_down` | `number` | Defense-allowed twin of plays_standard_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged standard_down on the play-by-play: first down, second down with fewer than 8 to go, or third / fourth down with fewer than 5 to go. |
| `def_passes_standard_down` | `number` | Defense-allowed twin of passes_standard_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on standard downs (see plays_standard_down). |
| `def_epa_standard_down` | `number` | Defense-allowed twin of epa_standard_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on standard downs (the play-by-play standard_down flag). |
| `def_successes_standard_down` | `number` | Defense-allowed twin of successes_standard_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on standard downs (the play-by-play standard_down flag). |
| `def_plays_passing_down` | `number` | Defense-allowed twin of plays_passing_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged passing_down on the play-by-play: second down with 8 or more to go, or third / fourth down with 5 or more to go. |
| `def_passes_passing_down` | `number` | Defense-allowed twin of passes_passing_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on passing downs (see plays_passing_down). |
| `def_epa_passing_down` | `number` | Defense-allowed twin of epa_passing_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on passing downs (the play-by-play passing_down flag). |
| `def_successes_passing_down` | `number` | Defense-allowed twin of successes_passing_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on passing downs (the play-by-play passing_down flag). |
| `def_plays_leading` | `number` | Defense-allowed twin of plays_leading -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_leading` | `number` | Defense-allowed twin of passes_leading -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_leading` | `number` | Defense-allowed twin of epa_leading -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_leading` | `number` | Defense-allowed twin of successes_leading -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_tied` | `number` | Defense-allowed twin of plays_tied -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_tied` | `number` | Defense-allowed twin of passes_tied -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_tied` | `number` | Defense-allowed twin of epa_tied -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_tied` | `number` | Defense-allowed twin of successes_tied -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_trailing` | `number` | Defense-allowed twin of plays_trailing -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_trailing` | `number` | Defense-allowed twin of passes_trailing -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_trailing` | `number` | Defense-allowed twin of epa_trailing -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_trailing` | `number` | Defense-allowed twin of successes_trailing -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_first_half` | `number` | Defense-allowed twin of plays_first_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays in the first two quarters. |
| `def_passes_first_half` | `number` | Defense-allowed twin of passes_first_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays in the first two quarters. |
| `def_epa_first_half` | `number` | Defense-allowed twin of epa_first_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays in the first two quarters. |
| `def_successes_first_half` | `number` | Defense-allowed twin of successes_first_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) in the first two quarters. |
| `def_plays_second_half` | `number` | Defense-allowed twin of plays_second_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays in the third and fourth quarters (overtime belongs to neither half). |
| `def_passes_second_half` | `number` | Defense-allowed twin of passes_second_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays in the third and fourth quarters. |
| `def_epa_second_half` | `number` | Defense-allowed twin of epa_second_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays in the third and fourth quarters (overtime belongs to neither half). |
| `def_successes_second_half` | `number` | Defense-allowed twin of successes_second_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) in the third and fourth quarters (overtime belongs to neither half). |
| `def_plays_d3_short` | `number` | Defense-allowed twin of plays_d3_short -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on third down with 3 or fewer yards to go. |
| `def_passes_d3_short` | `number` | Defense-allowed twin of passes_d3_short -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on third down with 3 or fewer yards to go. |
| `def_epa_d3_short` | `number` | Defense-allowed twin of epa_d3_short -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on third down with 3 or fewer yards to go. |
| `def_successes_d3_short` | `number` | Defense-allowed twin of successes_d3_short -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 3 or fewer yards to go. |
| `def_plays_d3_medium` | `number` | Defense-allowed twin of plays_d3_medium -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on third down with 4 to 6 yards to go. |
| `def_passes_d3_medium` | `number` | Defense-allowed twin of passes_d3_medium -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on third down with 4 to 6 yards to go. |
| `def_epa_d3_medium` | `number` | Defense-allowed twin of epa_d3_medium -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on third down with 4 to 6 yards to go. |
| `def_successes_d3_medium` | `number` | Defense-allowed twin of successes_d3_medium -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 4 to 6 yards to go. |
| `def_plays_d3_long` | `number` | Defense-allowed twin of plays_d3_long -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on third down with 7 or more yards to go. |
| `def_passes_d3_long` | `number` | Defense-allowed twin of passes_d3_long -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on third down with 7 or more yards to go. |
| `def_epa_d3_long` | `number` | Defense-allowed twin of epa_d3_long -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on third down with 7 or more yards to go. |
| `def_successes_d3_long` | `number` | Defense-allowed twin of successes_d3_long -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 7 or more yards to go. |
| `def_plays_red_zone` | `number` | Defense-allowed twin of plays_red_zone -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_passes_red_zone` | `number` | Defense-allowed twin of passes_red_zone -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_epa_red_zone` | `number` | Defense-allowed twin of epa_red_zone -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_successes_red_zone` | `number` | Defense-allowed twin of successes_red_zone -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_plays_own_half` | `number` | Defense-allowed twin of plays_own_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_passes_own_half` | `number` | Defense-allowed twin of passes_own_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_epa_own_half` | `number` | Defense-allowed twin of epa_own_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_successes_own_half` | `number` | Defense-allowed twin of successes_own_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_plays_opp_half` | `number` | Defense-allowed twin of plays_opp_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_passes_opp_half` | `number` | Defense-allowed twin of passes_opp_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_epa_opp_half` | `number` | Defense-allowed twin of epa_opp_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_successes_opp_half` | `number` | Defense-allowed twin of successes_opp_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_plays_one_score` | `number` | Defense-allowed twin of plays_one_score -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_one_score` | `number` | Defense-allowed twin of passes_one_score -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_one_score` | `number` | Defense-allowed twin of epa_one_score -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_one_score` | `number` | Defense-allowed twin of successes_one_score -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_home` | `number` | Defense-allowed twin of plays_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's home games. |
| `def_passes_home` | `number` | Defense-allowed twin of passes_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's home games. |
| `def_epa_home` | `number` | Defense-allowed twin of epa_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's home games. |
| `def_successes_home` | `number` | Defense-allowed twin of successes_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's home games. |
| `def_games_home` | `number` | Defense-allowed twin of games_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct home games in which the offense ran at least one standing scrimmage play. |
| `def_wins_home` | `number` | Defense-allowed twin of wins_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_home, the home games the team won (points for above points against, so a tie is not a win). |
| `def_plays_away` | `number` | Defense-allowed twin of plays_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's away games. |
| `def_passes_away` | `number` | Defense-allowed twin of passes_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's away games. |
| `def_epa_away` | `number` | Defense-allowed twin of epa_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's away games. |
| `def_successes_away` | `number` | Defense-allowed twin of successes_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's away games. |
| `def_games_away` | `number` | Defense-allowed twin of games_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct away games in which the offense ran at least one standing scrimmage play. |
| `def_wins_away` | `number` | Defense-allowed twin of wins_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_away, the away games the team won (points for above points against, so a tie is not a win). |
| `def_plays_neutral_site` | `number` | Defense-allowed twin of plays_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's neutral-site games. |
| `def_passes_neutral_site` | `number` | Defense-allowed twin of passes_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's neutral-site games. |
| `def_epa_neutral_site` | `number` | Defense-allowed twin of epa_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's neutral-site games. |
| `def_successes_neutral_site` | `number` | Defense-allowed twin of successes_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's neutral-site games. |
| `def_games_neutral_site` | `number` | Defense-allowed twin of games_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct neutral-site games in which the offense ran at least one standing scrimmage play. |
| `def_wins_neutral_site` | `number` | Defense-allowed twin of wins_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_neutral_site, the neutral-site games the team won (points for above points against, so a tie is not a win). |
| `def_plays_after_bye` | `number` | Defense-allowed twin of plays_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's games played 13 or more days after the team's previous game. |
| `def_passes_after_bye` | `number` | Defense-allowed twin of passes_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's games played 13 or more days after the team's previous game. |
| `def_epa_after_bye` | `number` | Defense-allowed twin of epa_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's games played 13 or more days after the team's previous game. |
| `def_successes_after_bye` | `number` | Defense-allowed twin of successes_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's games played 13 or more days after the team's previous game. |
| `def_games_after_bye` | `number` | Defense-allowed twin of games_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct games played 13 or more days after the team's previous game in which the offense ran at least one standing scrimmage play. |
| `def_wins_after_bye` | `number` | Defense-allowed twin of wins_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_after_bye, the games played 13 or more days after the team's previous game the team won (points for above points against, so a tie is not a win). |
| `def_plays_opener` | `number` | Defense-allowed twin of plays_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's regular-season openers. |
| `def_passes_opener` | `number` | Defense-allowed twin of passes_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's regular-season openers. |
| `def_epa_opener` | `number` | Defense-allowed twin of epa_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's regular-season openers. |
| `def_successes_opener` | `number` | Defense-allowed twin of successes_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's regular-season openers. |
| `def_games_opener` | `number` | Defense-allowed twin of games_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct regular-season openers in which the offense ran at least one standing scrimmage play. |
| `def_wins_opener` | `number` | Defense-allowed twin of wins_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_opener, the regular-season openers the team won (points for above points against, so a tie is not a win). |
| `def_plays_one_score_game` | `number` | Defense-allowed twin of plays_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's games decided by 8 points or fewer. |
| `def_passes_one_score_game` | `number` | Defense-allowed twin of passes_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's games decided by 8 points or fewer. |
| `def_epa_one_score_game` | `number` | Defense-allowed twin of epa_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's games decided by 8 points or fewer. |
| `def_successes_one_score_game` | `number` | Defense-allowed twin of successes_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's games decided by 8 points or fewer. |
| `def_games_one_score_game` | `number` | Defense-allowed twin of games_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct games decided by 8 points or fewer in which the offense ran at least one standing scrimmage play. |
| `def_wins_one_score_game` | `number` | Defense-allowed twin of wins_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_one_score_game, the games decided by 8 points or fewer the team won (points for above points against, so a tie is not a win). |
| `def_drives` | `number` | Defense-allowed twin of drives -- the same measure over the opposing offenses' plays while this coach's defense was on the field: offensive drives: distinct drive.id values with at least one standing scrimmage play. |
| `def_drives_with_clock` | `number` | Defense-allowed twin of drives_with_clock -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drives with a usable ESPN drive clock (a parseable drive.timeElapsed and a positive drive.offensivePlays). |
| `def_drive_seconds` | `number` | Defense-allowed twin of drive_seconds -- the same measure over the opposing offenses' plays while this coach's defense was on the field: eSPN elapsed drive time in seconds, summed over the drives with a usable clock. |
| `def_drive_plays` | `number` | Defense-allowed twin of drive_plays -- the same measure over the opposing offenses' plays while this coach's defense was on the field: eSPN drive.offensivePlays summed over the drives with a usable clock -- the pace denominator. |
| `def_drive_seconds_neutral` | `number` | Defense-allowed twin of drive_seconds_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: eSPN elapsed drive seconds summed over the clocked drives whose first play was situation-neutral. |
| `def_drive_plays_neutral` | `number` | Defense-allowed twin of drive_plays_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: eSPN drive.offensivePlays summed over the clocked drives whose first play was situation-neutral. |
| `def_drive_points` | `number` | Defense-allowed twin of drive_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3, the offense's own, scored from the drive's plays as football.drive_points does) summed over the drives. |
| `def_rz_trips` | `number` | Defense-allowed twin of rz_trips -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drives with at least one play snapped in the red zone (20 or fewer yards to the end zone). |
| `def_rz_tds` | `number` | Defense-allowed twin of rz_tds -- the same measure over the opposing offenses' plays while this coach's defense was on the field: red-zone drives that included an offensive touchdown play. |
| `def_rz_scores` | `number` | Defense-allowed twin of rz_scores -- the same measure over the opposing offenses' plays while this coach's defense was on the field: red-zone drives that scored (a touchdown or a field goal). |
| `def_rz_points` | `number` | Defense-allowed twin of rz_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3) summed over the red-zone drives. |
| `def_so_trips` | `number` | Defense-allowed twin of so_trips -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drives with at least one play snapped in scoring-opportunity territory (40 or fewer yards to the end zone). |
| `def_so_tds` | `number` | Defense-allowed twin of so_tds -- the same measure over the opposing offenses' plays while this coach's defense was on the field: scoring-opportunity drives that included an offensive touchdown play. |
| `def_so_scores` | `number` | Defense-allowed twin of so_scores -- the same measure over the opposing offenses' plays while this coach's defense was on the field: scoring-opportunity drives that scored (a touchdown or a field goal). |
| `def_so_points` | `number` | Defense-allowed twin of so_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3) summed over the scoring-opportunity drives. |
| `def_scripted_drives` | `number` | Defense-allowed twin of scripted_drives -- the same measure over the opposing offenses' plays while this coach's defense was on the field: the offense's first two drives of each half. |
| `def_scripted_plays` | `number` | Defense-allowed twin of scripted_plays -- the same measure over the opposing offenses' plays while this coach's defense was on the field: standing scrimmage plays on the scripted drives. |
| `def_scripted_epa` | `number` | Defense-allowed twin of scripted_epa -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the scripted drives. |
| `def_scripted_successes` | `number` | Defense-allowed twin of scripted_successes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success on the scripted drives. |
| `def_scripted_points` | `number` | Defense-allowed twin of scripted_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3) summed over the scripted drives. |
| `def_non_scripted_drives` | `number` | Defense-allowed twin of non_scripted_drives -- the same measure over the opposing offenses' plays while this coach's defense was on the field: every drive after the offense's first two of each half. |
| `def_non_scripted_plays` | `number` | Defense-allowed twin of non_scripted_plays -- the same measure over the opposing offenses' plays while this coach's defense was on the field: standing scrimmage plays on the non-scripted drives. |
| `def_non_scripted_epa` | `number` | Defense-allowed twin of non_scripted_epa -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the non-scripted drives. |
| `def_non_scripted_successes` | `number` | Defense-allowed twin of non_scripted_successes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success on the non-scripted drives. |
| `def_non_scripted_points` | `number` | Defense-allowed twin of non_scripted_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3) summed over the non-scripted drives. |
| `def_plays_per_game` | `number` | Defense-allowed twin of plays_per_game: plays / games. Computed from the def_ counts; null when the denominator is 0. |
| `def_plays_per_drive` | `number` | Defense-allowed twin of plays_per_drive: plays / drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_drives_per_game` | `number` | Defense-allowed twin of drives_per_game: drives / games. Computed from the def_ counts; null when the denominator is 0. |
| `def_sec_per_play` | `number` | Defense-allowed twin of sec_per_play: drive_seconds / drive_plays: seconds of game clock per offensive play from ESPN's own drive clock (pace; lower is faster). Computed from the def_ counts; null when the denominator is 0. |
| `def_sec_per_play_neutral` | `number` | Defense-allowed twin of sec_per_play_neutral: drive_seconds_neutral / drive_plays_neutral: the same pace measure on drives that started situation-neutral. Computed from the def_ counts; null when the denominator is 0. |
| `def_pace_coverage` | `number` | Defense-allowed twin of pace_coverage: drives_with_clock / drives: the share of drives with a usable clock; treat sec_per_play with caution when this is low. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate` | `number` | Defense-allowed twin of pass_rate: passes / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play` | `number` | Defense-allowed twin of epa_per_play: epa / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_rush` | `number` | Defense-allowed twin of epa_per_rush: epa_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_pass` | `number` | Defense-allowed twin of epa_per_pass: epa_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate` | `number` | Defense-allowed twin of success_rate: successes / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_rush` | `number` | Defense-allowed twin of success_rate_rush: successes_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_pass` | `number` | Defense-allowed twin of success_rate_pass: successes_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_neutral` | `number` | Defense-allowed twin of pass_rate_neutral: passes_neutral / plays_neutral: pass rate in situation-neutral situations. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_neutral` | `number` | Defense-allowed twin of epa_per_play_neutral: epa_neutral / plays_neutral. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_neutral` | `number` | Defense-allowed twin of success_rate_neutral: successes_neutral / plays_neutral: success rate in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d1` | `number` | Defense-allowed twin of pass_rate_d1: passes_d1 / plays_d1: pass rate on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d1` | `number` | Defense-allowed twin of epa_per_play_d1: epa_d1 / plays_d1: EPA per play on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d1` | `number` | Defense-allowed twin of success_rate_d1: successes_d1 / plays_d1: success rate on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d2` | `number` | Defense-allowed twin of pass_rate_d2: passes_d2 / plays_d2: pass rate on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d2` | `number` | Defense-allowed twin of epa_per_play_d2: epa_d2 / plays_d2: EPA per play on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d2` | `number` | Defense-allowed twin of success_rate_d2: successes_d2 / plays_d2: success rate on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3` | `number` | Defense-allowed twin of pass_rate_d3: passes_d3 / plays_d3: pass rate on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3` | `number` | Defense-allowed twin of epa_per_play_d3: epa_d3 / plays_d3: EPA per play on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3` | `number` | Defense-allowed twin of success_rate_d3: successes_d3 / plays_d3: success rate on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d4` | `number` | Defense-allowed twin of pass_rate_d4: passes_d4 / plays_d4: pass rate on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d4` | `number` | Defense-allowed twin of epa_per_play_d4: epa_d4 / plays_d4: EPA per play on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d4` | `number` | Defense-allowed twin of success_rate_d4: successes_d4 / plays_d4: success rate on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_early_down` | `number` | Defense-allowed twin of pass_rate_early_down: passes_early_down / plays_early_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_early_down` | `number` | Defense-allowed twin of epa_per_play_early_down: epa_early_down / plays_early_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_early_down` | `number` | Defense-allowed twin of success_rate_early_down: successes_early_down / plays_early_down: success rate on first or second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_standard_down` | `number` | Defense-allowed twin of pass_rate_standard_down: passes_standard_down / plays_standard_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_standard_down` | `number` | Defense-allowed twin of epa_per_play_standard_down: epa_standard_down / plays_standard_down: EPA per play on standard downs (the play-by-play standard_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_standard_down` | `number` | Defense-allowed twin of success_rate_standard_down: successes_standard_down / plays_standard_down: success rate on standard downs (the play-by-play standard_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_passing_down` | `number` | Defense-allowed twin of pass_rate_passing_down: passes_passing_down / plays_passing_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_passing_down` | `number` | Defense-allowed twin of epa_per_play_passing_down: epa_passing_down / plays_passing_down: EPA per play on passing downs (the play-by-play passing_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_passing_down` | `number` | Defense-allowed twin of success_rate_passing_down: successes_passing_down / plays_passing_down: success rate on passing downs (the play-by-play passing_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_leading` | `number` | Defense-allowed twin of pass_rate_leading: passes_leading / plays_leading: pass rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_leading` | `number` | Defense-allowed twin of epa_per_play_leading: epa_leading / plays_leading: EPA per play snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_leading` | `number` | Defense-allowed twin of success_rate_leading: successes_leading / plays_leading: success rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_tied` | `number` | Defense-allowed twin of pass_rate_tied: passes_tied / plays_tied: pass rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_tied` | `number` | Defense-allowed twin of epa_per_play_tied: epa_tied / plays_tied: EPA per play snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_tied` | `number` | Defense-allowed twin of success_rate_tied: successes_tied / plays_tied: success rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_trailing` | `number` | Defense-allowed twin of pass_rate_trailing: passes_trailing / plays_trailing: pass rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_trailing` | `number` | Defense-allowed twin of epa_per_play_trailing: epa_trailing / plays_trailing: EPA per play snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_trailing` | `number` | Defense-allowed twin of success_rate_trailing: successes_trailing / plays_trailing: success rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_first_half` | `number` | Defense-allowed twin of pass_rate_first_half: passes_first_half / plays_first_half. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_first_half` | `number` | Defense-allowed twin of epa_per_play_first_half: epa_first_half / plays_first_half: EPA per play in the first two quarters. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_first_half` | `number` | Defense-allowed twin of success_rate_first_half: successes_first_half / plays_first_half: success rate in the first two quarters. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_second_half` | `number` | Defense-allowed twin of pass_rate_second_half: passes_second_half / plays_second_half. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_second_half` | `number` | Defense-allowed twin of epa_per_play_second_half: epa_second_half / plays_second_half: EPA per play in the third and fourth quarters (overtime belongs to neither half). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_second_half` | `number` | Defense-allowed twin of success_rate_second_half: successes_second_half / plays_second_half: success rate in the third and fourth quarters (overtime belongs to neither half). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_short` | `number` | Defense-allowed twin of pass_rate_d3_short: passes_d3_short / plays_d3_short: pass rate on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_short` | `number` | Defense-allowed twin of epa_per_play_d3_short: epa_d3_short / plays_d3_short: EPA per play on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_short` | `number` | Defense-allowed twin of success_rate_d3_short: successes_d3_short / plays_d3_short: success rate on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_medium` | `number` | Defense-allowed twin of pass_rate_d3_medium: passes_d3_medium / plays_d3_medium: pass rate on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_medium` | `number` | Defense-allowed twin of epa_per_play_d3_medium: epa_d3_medium / plays_d3_medium: EPA per play on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_medium` | `number` | Defense-allowed twin of success_rate_d3_medium: successes_d3_medium / plays_d3_medium: success rate on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_long` | `number` | Defense-allowed twin of pass_rate_d3_long: passes_d3_long / plays_d3_long: pass rate on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_long` | `number` | Defense-allowed twin of epa_per_play_d3_long: epa_d3_long / plays_d3_long: EPA per play on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_long` | `number` | Defense-allowed twin of success_rate_d3_long: successes_d3_long / plays_d3_long: success rate on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_red_zone` | `number` | Defense-allowed twin of pass_rate_red_zone: passes_red_zone / plays_red_zone: pass rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_red_zone` | `number` | Defense-allowed twin of epa_per_play_red_zone: epa_red_zone / plays_red_zone: EPA per play in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_red_zone` | `number` | Defense-allowed twin of success_rate_red_zone: successes_red_zone / plays_red_zone: success rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_own_half` | `number` | Defense-allowed twin of pass_rate_own_half: passes_own_half / plays_own_half: pass rate snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_own_half` | `number` | Defense-allowed twin of epa_per_play_own_half: epa_own_half / plays_own_half: EPA per play snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_own_half` | `number` | Defense-allowed twin of success_rate_own_half: successes_own_half / plays_own_half: success rate snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_opp_half` | `number` | Defense-allowed twin of pass_rate_opp_half: passes_opp_half / plays_opp_half: pass rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_opp_half` | `number` | Defense-allowed twin of epa_per_play_opp_half: epa_opp_half / plays_opp_half: EPA per play snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_opp_half` | `number` | Defense-allowed twin of success_rate_opp_half: successes_opp_half / plays_opp_half: success rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_one_score` | `number` | Defense-allowed twin of pass_rate_one_score: passes_one_score / plays_one_score: pass rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_one_score` | `number` | Defense-allowed twin of epa_per_play_one_score: epa_one_score / plays_one_score: EPA per play snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_one_score` | `number` | Defense-allowed twin of success_rate_one_score: successes_one_score / plays_one_score: success rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_home` | `number` | Defense-allowed twin of pass_rate_home: passes_home / plays_home: pass rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_home` | `number` | Defense-allowed twin of epa_per_play_home: epa_home / plays_home: EPA per play in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_home` | `number` | Defense-allowed twin of success_rate_home: successes_home / plays_home: success rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_home` | `number` | Defense-allowed twin of win_rate_home: wins_home / games_home: win rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_away` | `number` | Defense-allowed twin of pass_rate_away: passes_away / plays_away: pass rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_away` | `number` | Defense-allowed twin of epa_per_play_away: epa_away / plays_away: EPA per play in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_away` | `number` | Defense-allowed twin of success_rate_away: successes_away / plays_away: success rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_away` | `number` | Defense-allowed twin of win_rate_away: wins_away / games_away: win rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_neutral_site` | `number` | Defense-allowed twin of pass_rate_neutral_site: passes_neutral_site / plays_neutral_site: pass rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_neutral_site` | `number` | Defense-allowed twin of epa_per_play_neutral_site: epa_neutral_site / plays_neutral_site: EPA per play in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_neutral_site` | `number` | Defense-allowed twin of success_rate_neutral_site: successes_neutral_site / plays_neutral_site: success rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_neutral_site` | `number` | Defense-allowed twin of win_rate_neutral_site: wins_neutral_site / games_neutral_site: win rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_after_bye` | `number` | Defense-allowed twin of pass_rate_after_bye: passes_after_bye / plays_after_bye: pass rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_after_bye` | `number` | Defense-allowed twin of epa_per_play_after_bye: epa_after_bye / plays_after_bye: EPA per play in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_after_bye` | `number` | Defense-allowed twin of success_rate_after_bye: successes_after_bye / plays_after_bye: success rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_after_bye` | `number` | Defense-allowed twin of win_rate_after_bye: wins_after_bye / games_after_bye: win rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_opener` | `number` | Defense-allowed twin of pass_rate_opener: passes_opener / plays_opener: pass rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_opener` | `number` | Defense-allowed twin of epa_per_play_opener: epa_opener / plays_opener: EPA per play in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_opener` | `number` | Defense-allowed twin of success_rate_opener: successes_opener / plays_opener: success rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_opener` | `number` | Defense-allowed twin of win_rate_opener: wins_opener / games_opener: win rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_one_score_game` | `number` | Defense-allowed twin of pass_rate_one_score_game: passes_one_score_game / plays_one_score_game: pass rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_one_score_game` | `number` | Defense-allowed twin of epa_per_play_one_score_game: epa_one_score_game / plays_one_score_game: EPA per play in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_one_score_game` | `number` | Defense-allowed twin of success_rate_one_score_game: successes_one_score_game / plays_one_score_game: success rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_one_score_game` | `number` | Defense-allowed twin of win_rate_one_score_game: wins_one_score_game / games_one_score_game: win rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp` | `number` | Defense-allowed twin of ypp: yards / plays: yards per play. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp_rush` | `number` | Defense-allowed twin of ypp_rush: yards_rush / rushes: yards per rush. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp_pass` | `number` | Defense-allowed twin of ypp_pass: yards_pass / passes: yards per pass play. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate` | `number` | Defense-allowed twin of explosive_rate: explosives / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate_rush` | `number` | Defense-allowed twin of explosive_rate_rush: explosives_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate_pass` | `number` | Defense-allowed twin of explosive_rate_pass: explosives_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_third_down_rate` | `number` | Defense-allowed twin of third_down_rate: third_down_conversions / third_down_opportunities. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_trip_rate` | `number` | Defense-allowed twin of rz_trip_rate: rz_trips / drives: the share of drives that reached the red zone. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_td_rate` | `number` | Defense-allowed twin of rz_td_rate: rz_tds / rz_trips: touchdowns per red-zone trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_conversion_rate` | `number` | Defense-allowed twin of rz_conversion_rate: rz_scores / rz_trips: the share of red-zone trips that scored (touchdown or field goal). Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_pts_per_trip` | `number` | Defense-allowed twin of rz_pts_per_trip: rz_points / rz_trips: points per red-zone trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_trip_rate` | `number` | Defense-allowed twin of so_trip_rate: so_trips / drives: the share of drives that reached the opponent's 40. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_td_rate` | `number` | Defense-allowed twin of so_td_rate: so_tds / so_trips: touchdowns per scoring-opportunity trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_conversion_rate` | `number` | Defense-allowed twin of so_conversion_rate: so_scores / so_trips: the share of scoring-opportunity trips that scored. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_pts_per_trip` | `number` | Defense-allowed twin of so_pts_per_trip: so_points / so_trips: points per scoring-opportunity trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_pts_per_drive` | `number` | Defense-allowed twin of pts_per_drive: drive_points / drives: points per drive. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_epa_per_play` | `number` | Defense-allowed twin of scripted_epa_per_play: scripted_epa / scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_success_rate` | `number` | Defense-allowed twin of scripted_success_rate: scripted_successes / scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_pts_per_drive` | `number` | Defense-allowed twin of scripted_pts_per_drive: scripted_points / scripted_drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_epa_per_play` | `number` | Defense-allowed twin of non_scripted_epa_per_play: non_scripted_epa / non_scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_success_rate` | `number` | Defense-allowed twin of non_scripted_success_rate: non_scripted_successes / non_scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_pts_per_drive` | `number` | Defense-allowed twin of non_scripted_pts_per_drive: non_scripted_points / non_scripted_drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_third_down_over_expected` | `number` | Defense-allowed twin of third_down_over_expected: def_third_down_conversions minus def_third_down_expected; null when no curve was available. |

## `loadNflCoachCareers`

Release: [espn_nfl_coach_careers](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_coach_careers) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_coach_careers/coach_careers.parquet`

:::caution[Coverage]
One season-less file: every published coach_tendencies season summed per head coach with the rates recomputed (play-weighted, never averaged averages). Careers therefore cover exactly the seasons published under the coach_tendencies tag.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflCoachCareers();
// snake_case alias (py/R parity): sdv.nfl.load_nfl_coach_careers(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflCoachCareersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `coach` | `string` | Head coach the plays were attributed to -- per game from the nflverse schedule (home_coach / away_coach) for the NFL, per team-season from the producer's CFBD coach roster for CFB. |
| `role` | `string` | Coaching role the row is keyed on; always "HC" (head coach) in the published assets, reserved for later coordinator rows. |
| `teams` | `string` | Comma-separated teams the coach's attributed seasons were with, in first-to-last season order. |
| `seasons` | `number` | Number of distinct seasons summed into the career row. |
| `first_season` | `number \| bigint` | Earliest season summed into the career row. |
| `last_season` | `number \| bigint` | Latest season summed into the career row. |
| `games` | `number` | Distinct games in which the offense ran at least one standing scrimmage play. Summed over the coach's published seasons, like every count here. |
| `plays` | `number` | Standing scrimmage plays run by the offense (scrimmage_play rows not nullified by penalty). |
| `rushes` | `number` | Rushing plays among the standing scrimmage plays. |
| `passes` | `number` | Pass plays among the standing scrimmage plays. |
| `epa` | `number` | Play EPA summed over the standing scrimmage plays. |
| `epa_rush` | `number` | Play EPA summed over the rushing plays. |
| `epa_pass` | `number` | Play EPA summed over the pass plays. |
| `successes` | `number` | Plays flagged EPA_success (positive EPA) on the play-by-play. |
| `successes_rush` | `number` | Rushing plays flagged EPA_success. |
| `successes_pass` | `number` | Pass plays flagged EPA_success. |
| `yards` | `number` | statYardage summed over the standing scrimmage plays. |
| `yards_rush` | `number` | statYardage summed over the rushing plays. |
| `yards_pass` | `number` | statYardage summed over the pass plays. |
| `explosives` | `number` | Plays flagged EPA_explosive on the play-by-play. |
| `explosives_rush` | `number` | Rushing plays flagged EPA_explosive. |
| `explosives_pass` | `number` | Pass plays flagged EPA_explosive. |
| `third_down_opportunities` | `number` | Third-down scrimmage plays. |
| `third_down_conversions` | `number` | Third-down plays that produced a first down or an offensive touchdown. |
| `third_down_expected` | `number` | Expected third-down conversions: the league's bundled third-down yards-to-go conversion curve summed over the third-down plays; null when no curve was available. One curve for seasons up to 2014, another from 2015. |
| `plays_neutral` | `number` | Plays in situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `passes_neutral` | `number` | Pass plays in situation-neutral situations (see plays_neutral). |
| `epa_neutral` | `number` | Play EPA summed over situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `successes_neutral` | `number` | Plays flagged EPA_success (positive EPA) in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). |
| `plays_d1` | `number` | Plays on first down. |
| `passes_d1` | `number` | Pass plays on first down. |
| `epa_d1` | `number` | Play EPA summed over the plays on first down. |
| `successes_d1` | `number` | Plays flagged EPA_success (positive EPA) on first down. |
| `plays_d2` | `number` | Plays on second down. |
| `passes_d2` | `number` | Pass plays on second down. |
| `epa_d2` | `number` | Play EPA summed over the plays on second down. |
| `successes_d2` | `number` | Plays flagged EPA_success (positive EPA) on second down. |
| `plays_d3` | `number` | Plays on third down. |
| `passes_d3` | `number` | Pass plays on third down. |
| `epa_d3` | `number` | Play EPA summed over the plays on third down. |
| `successes_d3` | `number` | Plays flagged EPA_success (positive EPA) on third down. |
| `plays_d4` | `number` | Plays on fourth down. |
| `passes_d4` | `number` | Pass plays on fourth down. |
| `epa_d4` | `number` | Play EPA summed over the plays on fourth down. |
| `successes_d4` | `number` | Plays flagged EPA_success (positive EPA) on fourth down. |
| `plays_early_down` | `number` | Plays on first or second down. |
| `passes_early_down` | `number` | Pass plays on first or second down. |
| `epa_early_down` | `number` | Play EPA summed over the first- and second-down plays. |
| `successes_early_down` | `number` | Plays flagged EPA_success (positive EPA) on first or second down. |
| `plays_standard_down` | `number` | Plays flagged standard_down on the play-by-play: first down, second down with fewer than 8 to go, or third / fourth down with fewer than 5 to go. |
| `passes_standard_down` | `number` | Pass plays on standard downs (see plays_standard_down). |
| `epa_standard_down` | `number` | Play EPA summed over the plays on standard downs (the play-by-play standard_down flag). |
| `successes_standard_down` | `number` | Plays flagged EPA_success (positive EPA) on standard downs (the play-by-play standard_down flag). |
| `plays_passing_down` | `number` | Plays flagged passing_down on the play-by-play: second down with 8 or more to go, or third / fourth down with 5 or more to go. |
| `passes_passing_down` | `number` | Pass plays on passing downs (see plays_passing_down). |
| `epa_passing_down` | `number` | Play EPA summed over the plays on passing downs (the play-by-play passing_down flag). |
| `successes_passing_down` | `number` | Plays flagged EPA_success (positive EPA) on passing downs (the play-by-play passing_down flag). |
| `plays_leading` | `number` | Plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_leading` | `number` | Pass plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_leading` | `number` | Play EPA summed over the plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_leading` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_tied` | `number` | Plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_tied` | `number` | Pass plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_tied` | `number` | Play EPA summed over the plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_tied` | `number` | Plays flagged EPA_success (positive EPA) snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_trailing` | `number` | Plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_trailing` | `number` | Pass plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_trailing` | `number` | Play EPA summed over the plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_trailing` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_first_half` | `number` | Plays in the first two quarters. |
| `passes_first_half` | `number` | Pass plays in the first two quarters. |
| `epa_first_half` | `number` | Play EPA summed over the plays in the first two quarters. |
| `successes_first_half` | `number` | Plays flagged EPA_success (positive EPA) in the first two quarters. |
| `plays_second_half` | `number` | Plays in the third and fourth quarters (overtime belongs to neither half). |
| `passes_second_half` | `number` | Pass plays in the third and fourth quarters. |
| `epa_second_half` | `number` | Play EPA summed over the plays in the third and fourth quarters (overtime belongs to neither half). |
| `successes_second_half` | `number` | Plays flagged EPA_success (positive EPA) in the third and fourth quarters (overtime belongs to neither half). |
| `plays_d3_short` | `number` | Plays on third down with 3 or fewer yards to go. |
| `passes_d3_short` | `number` | Pass plays on third down with 3 or fewer yards to go. |
| `epa_d3_short` | `number` | Play EPA summed over the plays on third down with 3 or fewer yards to go. |
| `successes_d3_short` | `number` | Plays flagged EPA_success (positive EPA) on third down with 3 or fewer yards to go. |
| `plays_d3_medium` | `number` | Plays on third down with 4 to 6 yards to go. |
| `passes_d3_medium` | `number` | Pass plays on third down with 4 to 6 yards to go. |
| `epa_d3_medium` | `number` | Play EPA summed over the plays on third down with 4 to 6 yards to go. |
| `successes_d3_medium` | `number` | Plays flagged EPA_success (positive EPA) on third down with 4 to 6 yards to go. |
| `plays_d3_long` | `number` | Plays on third down with 7 or more yards to go. |
| `passes_d3_long` | `number` | Pass plays on third down with 7 or more yards to go. |
| `epa_d3_long` | `number` | Play EPA summed over the plays on third down with 7 or more yards to go. |
| `successes_d3_long` | `number` | Plays flagged EPA_success (positive EPA) on third down with 7 or more yards to go. |
| `plays_red_zone` | `number` | Plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `passes_red_zone` | `number` | Pass plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `epa_red_zone` | `number` | Play EPA summed over the plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `successes_red_zone` | `number` | Plays flagged EPA_success (positive EPA) in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `plays_own_half` | `number` | Plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `passes_own_half` | `number` | Pass plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `epa_own_half` | `number` | Play EPA summed over the plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `successes_own_half` | `number` | Plays flagged EPA_success (positive EPA) snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `plays_opp_half` | `number` | Plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `passes_opp_half` | `number` | Pass plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `epa_opp_half` | `number` | Play EPA summed over the plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `successes_opp_half` | `number` | Plays flagged EPA_success (positive EPA) snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `plays_one_score` | `number` | Plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `passes_one_score` | `number` | Pass plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `epa_one_score` | `number` | Play EPA summed over the plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `successes_one_score` | `number` | Plays flagged EPA_success (positive EPA) snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `plays_home` | `number` | Plays in the team's home games. |
| `passes_home` | `number` | Pass plays in the team's home games. |
| `epa_home` | `number` | Play EPA summed over the plays in the team's home games. |
| `successes_home` | `number` | Plays flagged EPA_success (positive EPA) in the team's home games. |
| `games_home` | `number` | Distinct home games in which the offense ran at least one standing scrimmage play. |
| `wins_home` | `number` | Of games_home, the home games the team won (points for above points against, so a tie is not a win). |
| `plays_away` | `number` | Plays in the team's away games. |
| `passes_away` | `number` | Pass plays in the team's away games. |
| `epa_away` | `number` | Play EPA summed over the plays in the team's away games. |
| `successes_away` | `number` | Plays flagged EPA_success (positive EPA) in the team's away games. |
| `games_away` | `number` | Distinct away games in which the offense ran at least one standing scrimmage play. |
| `wins_away` | `number` | Of games_away, the away games the team won (points for above points against, so a tie is not a win). |
| `plays_neutral_site` | `number` | Plays in the team's neutral-site games. |
| `passes_neutral_site` | `number` | Pass plays in the team's neutral-site games. |
| `epa_neutral_site` | `number` | Play EPA summed over the plays in the team's neutral-site games. |
| `successes_neutral_site` | `number` | Plays flagged EPA_success (positive EPA) in the team's neutral-site games. |
| `games_neutral_site` | `number` | Distinct neutral-site games in which the offense ran at least one standing scrimmage play. |
| `wins_neutral_site` | `number` | Of games_neutral_site, the neutral-site games the team won (points for above points against, so a tie is not a win). |
| `plays_after_bye` | `number` | Plays in the team's games played 13 or more days after the team's previous game. |
| `passes_after_bye` | `number` | Pass plays in the team's games played 13 or more days after the team's previous game. |
| `epa_after_bye` | `number` | Play EPA summed over the plays in the team's games played 13 or more days after the team's previous game. |
| `successes_after_bye` | `number` | Plays flagged EPA_success (positive EPA) in the team's games played 13 or more days after the team's previous game. |
| `games_after_bye` | `number` | Distinct games played 13 or more days after the team's previous game in which the offense ran at least one standing scrimmage play. |
| `wins_after_bye` | `number` | Of games_after_bye, the games played 13 or more days after the team's previous game the team won (points for above points against, so a tie is not a win). |
| `plays_opener` | `number` | Plays in the team's regular-season openers. |
| `passes_opener` | `number` | Pass plays in the team's regular-season openers. |
| `epa_opener` | `number` | Play EPA summed over the plays in the team's regular-season openers. |
| `successes_opener` | `number` | Plays flagged EPA_success (positive EPA) in the team's regular-season openers. |
| `games_opener` | `number` | Distinct regular-season openers in which the offense ran at least one standing scrimmage play. |
| `wins_opener` | `number` | Of games_opener, the regular-season openers the team won (points for above points against, so a tie is not a win). |
| `plays_one_score_game` | `number` | Plays in the team's games decided by 8 points or fewer. |
| `passes_one_score_game` | `number` | Pass plays in the team's games decided by 8 points or fewer. |
| `epa_one_score_game` | `number` | Play EPA summed over the plays in the team's games decided by 8 points or fewer. |
| `successes_one_score_game` | `number` | Plays flagged EPA_success (positive EPA) in the team's games decided by 8 points or fewer. |
| `games_one_score_game` | `number` | Distinct games decided by 8 points or fewer in which the offense ran at least one standing scrimmage play. |
| `wins_one_score_game` | `number` | Of games_one_score_game, the games decided by 8 points or fewer the team won (points for above points against, so a tie is not a win). |
| `fourth_decisions` | `number` | Fourth-down plays on which the offense ran, passed, punted or attempted a field goal and the play stood (a flag on the return does not void a kick), plus non-kick snaps (pre-snap fouls included) the defense's foul made a first down. Kneels, timeouts and snaps a penalty wiped out, kicks included, are not decisions; the per-play rule is Game on Paper's fourthDownDecision. Published seasons before 2025 keep the earlier rule (no foul-made gos; agreement counted a punt and a field goal as one kick), and so do the career totals built from them. |
| `fourth_went` | `number` | Fourth-down decisions that were a go (a rush, pass or sack, or a non-kick snap, pre-snap fouls included, the defense's foul made a first down). |
| `fourth_converted` | `number` | Fourth-down go attempts that produced a first down (a defensive foul's included) or an offensive touchdown. |
| `fourth_model_go` | `number` | Decisions on which the fourth-down model recommended going for it (fourth_down_recommendation == "go"). |
| `fourth_model_kick` | `number` | Decisions on which the fourth-down model recommended a punt or a field goal. |
| `fourth_went_when_go` | `number` | Decisions on which the offense went for it when the model also said go. |
| `fourth_went_when_kick` | `number` | Decisions on which the offense went for it when the model said kick. |
| `fourth_agreed` | `number` | Decisions that matched the model's exact call (go, punt or field goal): a field goal where the model said punt does not agree. |
| `fourth_wp_left` | `number` | Win probability left on the table, in points, summed over the decisions that went against the model: the recommended option's WP minus the chosen option's, floored at zero and 0 when the play lacks either. A release without go_wp / punt_wp / fg_wp falls back to go_boost on the go-vs-kick disagreements. |
| `drives` | `number` | Offensive drives: distinct drive.id values with at least one standing scrimmage play. |
| `drives_with_clock` | `number` | Drives with a usable ESPN drive clock (a parseable drive.timeElapsed and a positive drive.offensivePlays), in regulation (overtime has no game clock) and owned by this offense (an ESPN drive id that holds snaps by both offenses counts once, for ESPN's drive team when it matches an offense in the drive, else the offense with the most standing snaps, the first snap breaking a tie). |
| `drive_seconds` | `number` | ESPN elapsed drive time in seconds, summed over the drives with a usable clock. |
| `drive_plays` | `number` | ESPN drive.offensivePlays summed over the drives with a usable clock -- the pace denominator. |
| `drive_seconds_neutral` | `number` | ESPN elapsed drive seconds summed over the clocked drives whose first play was situation-neutral. |
| `drive_plays_neutral` | `number` | ESPN drive.offensivePlays summed over the clocked drives whose first play was situation-neutral. |
| `drive_points` | `number` | Drive points (touchdown 7, field goal 3, the offense''s own, scored from the drive''s plays as football.drive_points does) summed over the drives. |
| `rz_trips` | `number` | Drives with at least one play snapped in the red zone (20 or fewer yards to the end zone). |
| `rz_tds` | `number` | Red-zone drives that included an offensive touchdown play. |
| `rz_scores` | `number` | Red-zone drives that scored (a touchdown or a field goal). |
| `rz_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the red-zone drives. |
| `so_trips` | `number` | Drives with at least one play snapped in scoring-opportunity territory (40 or fewer yards to the end zone). |
| `so_tds` | `number` | Scoring-opportunity drives that included an offensive touchdown play. |
| `so_scores` | `number` | Scoring-opportunity drives that scored (a touchdown or a field goal). |
| `so_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the scoring-opportunity drives. |
| `scripted_drives` | `number` | The offense's first two drives of each half. |
| `scripted_plays` | `number` | Standing scrimmage plays on the scripted drives. |
| `scripted_epa` | `number` | Play EPA summed over the scripted drives. |
| `scripted_successes` | `number` | Plays flagged EPA_success on the scripted drives. |
| `scripted_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the scripted drives. |
| `non_scripted_drives` | `number` | Every drive after the offense's first two of each half. |
| `non_scripted_plays` | `number` | Standing scrimmage plays on the non-scripted drives. |
| `non_scripted_epa` | `number` | Play EPA summed over the non-scripted drives. |
| `non_scripted_successes` | `number` | Plays flagged EPA_success on the non-scripted drives. |
| `non_scripted_points` | `number` | Drive points (touchdown 7, field goal 3) summed over the non-scripted drives. |
| `def_games` | `number` | Defense-allowed twin of games -- the same measure over the opposing offenses' plays while this coach's defense was on the field: distinct games in which the offense ran at least one standing scrimmage play. |
| `def_plays` | `number` | Defense-allowed twin of plays -- the same measure over the opposing offenses' plays while this coach's defense was on the field: standing scrimmage plays run by the offense (scrimmage_play rows not nullified by penalty). |
| `def_rushes` | `number` | Defense-allowed twin of rushes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: rushing plays among the standing scrimmage plays. |
| `def_passes` | `number` | Defense-allowed twin of passes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays among the standing scrimmage plays. |
| `def_epa` | `number` | Defense-allowed twin of epa -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the standing scrimmage plays. |
| `def_epa_rush` | `number` | Defense-allowed twin of epa_rush -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the rushing plays. |
| `def_epa_pass` | `number` | Defense-allowed twin of epa_pass -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the pass plays. |
| `def_successes` | `number` | Defense-allowed twin of successes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on the play-by-play. |
| `def_successes_rush` | `number` | Defense-allowed twin of successes_rush -- the same measure over the opposing offenses' plays while this coach's defense was on the field: rushing plays flagged EPA_success. |
| `def_successes_pass` | `number` | Defense-allowed twin of successes_pass -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays flagged EPA_success. |
| `def_yards` | `number` | Defense-allowed twin of yards -- the same measure over the opposing offenses' plays while this coach's defense was on the field: statYardage summed over the standing scrimmage plays. |
| `def_yards_rush` | `number` | Defense-allowed twin of yards_rush -- the same measure over the opposing offenses' plays while this coach's defense was on the field: statYardage summed over the rushing plays. |
| `def_yards_pass` | `number` | Defense-allowed twin of yards_pass -- the same measure over the opposing offenses' plays while this coach's defense was on the field: statYardage summed over the pass plays. |
| `def_explosives` | `number` | Defense-allowed twin of explosives -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_explosive on the play-by-play. |
| `def_explosives_rush` | `number` | Defense-allowed twin of explosives_rush -- the same measure over the opposing offenses' plays while this coach's defense was on the field: rushing plays flagged EPA_explosive. |
| `def_explosives_pass` | `number` | Defense-allowed twin of explosives_pass -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays flagged EPA_explosive. |
| `def_third_down_opportunities` | `number` | Defense-allowed twin of third_down_opportunities -- the same measure over the opposing offenses' plays while this coach's defense was on the field: third-down scrimmage plays. |
| `def_third_down_conversions` | `number` | Defense-allowed twin of third_down_conversions -- the same measure over the opposing offenses' plays while this coach's defense was on the field: third-down plays that produced a first down or an offensive touchdown. |
| `def_third_down_expected` | `number` | Defense-allowed twin of third_down_expected -- the same measure over the opposing offenses' plays while this coach's defense was on the field: expected third-down conversions: the league's bundled third-down yards-to-go conversion curve summed over the third-down plays; null when no curve was available. |
| `def_plays_neutral` | `number` | Defense-allowed twin of plays_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays in situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `def_passes_neutral` | `number` | Defense-allowed twin of passes_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays in situation-neutral situations (see plays_neutral). |
| `def_epa_neutral` | `number` | Defense-allowed twin of epa_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over situation-neutral plays: score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half. |
| `def_successes_neutral` | `number` | Defense-allowed twin of successes_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). |
| `def_plays_d1` | `number` | Defense-allowed twin of plays_d1 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on first down. |
| `def_passes_d1` | `number` | Defense-allowed twin of passes_d1 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on first down. |
| `def_epa_d1` | `number` | Defense-allowed twin of epa_d1 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on first down. |
| `def_successes_d1` | `number` | Defense-allowed twin of successes_d1 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on first down. |
| `def_plays_d2` | `number` | Defense-allowed twin of plays_d2 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on second down. |
| `def_passes_d2` | `number` | Defense-allowed twin of passes_d2 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on second down. |
| `def_epa_d2` | `number` | Defense-allowed twin of epa_d2 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on second down. |
| `def_successes_d2` | `number` | Defense-allowed twin of successes_d2 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on second down. |
| `def_plays_d3` | `number` | Defense-allowed twin of plays_d3 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on third down. |
| `def_passes_d3` | `number` | Defense-allowed twin of passes_d3 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on third down. |
| `def_epa_d3` | `number` | Defense-allowed twin of epa_d3 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on third down. |
| `def_successes_d3` | `number` | Defense-allowed twin of successes_d3 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on third down. |
| `def_plays_d4` | `number` | Defense-allowed twin of plays_d4 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on fourth down. |
| `def_passes_d4` | `number` | Defense-allowed twin of passes_d4 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on fourth down. |
| `def_epa_d4` | `number` | Defense-allowed twin of epa_d4 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on fourth down. |
| `def_successes_d4` | `number` | Defense-allowed twin of successes_d4 -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on fourth down. |
| `def_plays_early_down` | `number` | Defense-allowed twin of plays_early_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on first or second down. |
| `def_passes_early_down` | `number` | Defense-allowed twin of passes_early_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on first or second down. |
| `def_epa_early_down` | `number` | Defense-allowed twin of epa_early_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the first- and second-down plays. |
| `def_successes_early_down` | `number` | Defense-allowed twin of successes_early_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on first or second down. |
| `def_plays_standard_down` | `number` | Defense-allowed twin of plays_standard_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged standard_down on the play-by-play: first down, second down with fewer than 8 to go, or third / fourth down with fewer than 5 to go. |
| `def_passes_standard_down` | `number` | Defense-allowed twin of passes_standard_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on standard downs (see plays_standard_down). |
| `def_epa_standard_down` | `number` | Defense-allowed twin of epa_standard_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on standard downs (the play-by-play standard_down flag). |
| `def_successes_standard_down` | `number` | Defense-allowed twin of successes_standard_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on standard downs (the play-by-play standard_down flag). |
| `def_plays_passing_down` | `number` | Defense-allowed twin of plays_passing_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged passing_down on the play-by-play: second down with 8 or more to go, or third / fourth down with 5 or more to go. |
| `def_passes_passing_down` | `number` | Defense-allowed twin of passes_passing_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on passing downs (see plays_passing_down). |
| `def_epa_passing_down` | `number` | Defense-allowed twin of epa_passing_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on passing downs (the play-by-play passing_down flag). |
| `def_successes_passing_down` | `number` | Defense-allowed twin of successes_passing_down -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on passing downs (the play-by-play passing_down flag). |
| `def_plays_leading` | `number` | Defense-allowed twin of plays_leading -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_leading` | `number` | Defense-allowed twin of passes_leading -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_leading` | `number` | Defense-allowed twin of epa_leading -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_leading` | `number` | Defense-allowed twin of successes_leading -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_tied` | `number` | Defense-allowed twin of plays_tied -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_tied` | `number` | Defense-allowed twin of passes_tied -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_tied` | `number` | Defense-allowed twin of epa_tied -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_tied` | `number` | Defense-allowed twin of successes_tied -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_trailing` | `number` | Defense-allowed twin of plays_trailing -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_trailing` | `number` | Defense-allowed twin of passes_trailing -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_trailing` | `number` | Defense-allowed twin of epa_trailing -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_trailing` | `number` | Defense-allowed twin of successes_trailing -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_first_half` | `number` | Defense-allowed twin of plays_first_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays in the first two quarters. |
| `def_passes_first_half` | `number` | Defense-allowed twin of passes_first_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays in the first two quarters. |
| `def_epa_first_half` | `number` | Defense-allowed twin of epa_first_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays in the first two quarters. |
| `def_successes_first_half` | `number` | Defense-allowed twin of successes_first_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) in the first two quarters. |
| `def_plays_second_half` | `number` | Defense-allowed twin of plays_second_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays in the third and fourth quarters (overtime belongs to neither half). |
| `def_passes_second_half` | `number` | Defense-allowed twin of passes_second_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays in the third and fourth quarters. |
| `def_epa_second_half` | `number` | Defense-allowed twin of epa_second_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays in the third and fourth quarters (overtime belongs to neither half). |
| `def_successes_second_half` | `number` | Defense-allowed twin of successes_second_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) in the third and fourth quarters (overtime belongs to neither half). |
| `def_plays_d3_short` | `number` | Defense-allowed twin of plays_d3_short -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on third down with 3 or fewer yards to go. |
| `def_passes_d3_short` | `number` | Defense-allowed twin of passes_d3_short -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on third down with 3 or fewer yards to go. |
| `def_epa_d3_short` | `number` | Defense-allowed twin of epa_d3_short -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on third down with 3 or fewer yards to go. |
| `def_successes_d3_short` | `number` | Defense-allowed twin of successes_d3_short -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 3 or fewer yards to go. |
| `def_plays_d3_medium` | `number` | Defense-allowed twin of plays_d3_medium -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on third down with 4 to 6 yards to go. |
| `def_passes_d3_medium` | `number` | Defense-allowed twin of passes_d3_medium -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on third down with 4 to 6 yards to go. |
| `def_epa_d3_medium` | `number` | Defense-allowed twin of epa_d3_medium -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on third down with 4 to 6 yards to go. |
| `def_successes_d3_medium` | `number` | Defense-allowed twin of successes_d3_medium -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 4 to 6 yards to go. |
| `def_plays_d3_long` | `number` | Defense-allowed twin of plays_d3_long -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays on third down with 7 or more yards to go. |
| `def_passes_d3_long` | `number` | Defense-allowed twin of passes_d3_long -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays on third down with 7 or more yards to go. |
| `def_epa_d3_long` | `number` | Defense-allowed twin of epa_d3_long -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays on third down with 7 or more yards to go. |
| `def_successes_d3_long` | `number` | Defense-allowed twin of successes_d3_long -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) on third down with 7 or more yards to go. |
| `def_plays_red_zone` | `number` | Defense-allowed twin of plays_red_zone -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_passes_red_zone` | `number` | Defense-allowed twin of passes_red_zone -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_epa_red_zone` | `number` | Defense-allowed twin of epa_red_zone -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_successes_red_zone` | `number` | Defense-allowed twin of successes_red_zone -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). |
| `def_plays_own_half` | `number` | Defense-allowed twin of plays_own_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_passes_own_half` | `number` | Defense-allowed twin of passes_own_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_epa_own_half` | `number` | Defense-allowed twin of epa_own_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_successes_own_half` | `number` | Defense-allowed twin of successes_own_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped in the offense's own half (50 or more yards from the opponent end zone). |
| `def_plays_opp_half` | `number` | Defense-allowed twin of plays_opp_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_passes_opp_half` | `number` | Defense-allowed twin of passes_opp_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_epa_opp_half` | `number` | Defense-allowed twin of epa_opp_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_successes_opp_half` | `number` | Defense-allowed twin of successes_opp_half -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped in the opponent's half (fewer than 50 yards from the opponent end zone). |
| `def_plays_one_score` | `number` | Defense-allowed twin of plays_one_score -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_passes_one_score` | `number` | Defense-allowed twin of passes_one_score -- the same measure over the opposing offenses' plays while this coach's defense was on the field: pass plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_epa_one_score` | `number` | Defense-allowed twin of epa_one_score -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the plays snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_successes_one_score` | `number` | Defense-allowed twin of successes_one_score -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success (positive EPA) snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). |
| `def_plays_home` | `number` | Defense-allowed twin of plays_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's home games. |
| `def_passes_home` | `number` | Defense-allowed twin of passes_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's home games. |
| `def_epa_home` | `number` | Defense-allowed twin of epa_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's home games. |
| `def_successes_home` | `number` | Defense-allowed twin of successes_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's home games. |
| `def_games_home` | `number` | Defense-allowed twin of games_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct home games in which the offense ran at least one standing scrimmage play. |
| `def_wins_home` | `number` | Defense-allowed twin of wins_home -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_home, the home games the team won (points for above points against, so a tie is not a win). |
| `def_plays_away` | `number` | Defense-allowed twin of plays_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's away games. |
| `def_passes_away` | `number` | Defense-allowed twin of passes_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's away games. |
| `def_epa_away` | `number` | Defense-allowed twin of epa_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's away games. |
| `def_successes_away` | `number` | Defense-allowed twin of successes_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's away games. |
| `def_games_away` | `number` | Defense-allowed twin of games_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct away games in which the offense ran at least one standing scrimmage play. |
| `def_wins_away` | `number` | Defense-allowed twin of wins_away -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_away, the away games the team won (points for above points against, so a tie is not a win). |
| `def_plays_neutral_site` | `number` | Defense-allowed twin of plays_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's neutral-site games. |
| `def_passes_neutral_site` | `number` | Defense-allowed twin of passes_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's neutral-site games. |
| `def_epa_neutral_site` | `number` | Defense-allowed twin of epa_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's neutral-site games. |
| `def_successes_neutral_site` | `number` | Defense-allowed twin of successes_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's neutral-site games. |
| `def_games_neutral_site` | `number` | Defense-allowed twin of games_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct neutral-site games in which the offense ran at least one standing scrimmage play. |
| `def_wins_neutral_site` | `number` | Defense-allowed twin of wins_neutral_site -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_neutral_site, the neutral-site games the team won (points for above points against, so a tie is not a win). |
| `def_plays_after_bye` | `number` | Defense-allowed twin of plays_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's games played 13 or more days after the team's previous game. |
| `def_passes_after_bye` | `number` | Defense-allowed twin of passes_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's games played 13 or more days after the team's previous game. |
| `def_epa_after_bye` | `number` | Defense-allowed twin of epa_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's games played 13 or more days after the team's previous game. |
| `def_successes_after_bye` | `number` | Defense-allowed twin of successes_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's games played 13 or more days after the team's previous game. |
| `def_games_after_bye` | `number` | Defense-allowed twin of games_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct games played 13 or more days after the team's previous game in which the offense ran at least one standing scrimmage play. |
| `def_wins_after_bye` | `number` | Defense-allowed twin of wins_after_bye -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_after_bye, the games played 13 or more days after the team's previous game the team won (points for above points against, so a tie is not a win). |
| `def_plays_opener` | `number` | Defense-allowed twin of plays_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's regular-season openers. |
| `def_passes_opener` | `number` | Defense-allowed twin of passes_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's regular-season openers. |
| `def_epa_opener` | `number` | Defense-allowed twin of epa_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's regular-season openers. |
| `def_successes_opener` | `number` | Defense-allowed twin of successes_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's regular-season openers. |
| `def_games_opener` | `number` | Defense-allowed twin of games_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct regular-season openers in which the offense ran at least one standing scrimmage play. |
| `def_wins_opener` | `number` | Defense-allowed twin of wins_opener -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_opener, the regular-season openers the team won (points for above points against, so a tie is not a win). |
| `def_plays_one_score_game` | `number` | Defense-allowed twin of plays_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays in the team's games decided by 8 points or fewer. |
| `def_passes_one_score_game` | `number` | Defense-allowed twin of passes_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): pass plays in the team's games decided by 8 points or fewer. |
| `def_epa_one_score_game` | `number` | Defense-allowed twin of epa_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): play EPA summed over the plays in the team's games decided by 8 points or fewer. |
| `def_successes_one_score_game` | `number` | Defense-allowed twin of successes_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): plays flagged EPA_success (positive EPA) in the team's games decided by 8 points or fewer. |
| `def_games_one_score_game` | `number` | Defense-allowed twin of games_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): distinct games decided by 8 points or fewer in which the offense ran at least one standing scrimmage play. |
| `def_wins_one_score_game` | `number` | Defense-allowed twin of wins_one_score_game -- the same measure over the opposing offenses' plays while this coach's defense was on the field, with the game context read from the defending team's side (def_ctx_*): of games_one_score_game, the games decided by 8 points or fewer the team won (points for above points against, so a tie is not a win). |
| `def_drives` | `number` | Defense-allowed twin of drives -- the same measure over the opposing offenses' plays while this coach's defense was on the field: offensive drives: distinct drive.id values with at least one standing scrimmage play. |
| `def_drives_with_clock` | `number` | Defense-allowed twin of drives_with_clock -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drives with a usable ESPN drive clock (a parseable drive.timeElapsed and a positive drive.offensivePlays). |
| `def_drive_seconds` | `number` | Defense-allowed twin of drive_seconds -- the same measure over the opposing offenses' plays while this coach's defense was on the field: eSPN elapsed drive time in seconds, summed over the drives with a usable clock. |
| `def_drive_plays` | `number` | Defense-allowed twin of drive_plays -- the same measure over the opposing offenses' plays while this coach's defense was on the field: eSPN drive.offensivePlays summed over the drives with a usable clock -- the pace denominator. |
| `def_drive_seconds_neutral` | `number` | Defense-allowed twin of drive_seconds_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: eSPN elapsed drive seconds summed over the clocked drives whose first play was situation-neutral. |
| `def_drive_plays_neutral` | `number` | Defense-allowed twin of drive_plays_neutral -- the same measure over the opposing offenses' plays while this coach's defense was on the field: eSPN drive.offensivePlays summed over the clocked drives whose first play was situation-neutral. |
| `def_drive_points` | `number` | Defense-allowed twin of drive_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3, the offense's own, scored from the drive's plays as football.drive_points does) summed over the drives. |
| `def_rz_trips` | `number` | Defense-allowed twin of rz_trips -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drives with at least one play snapped in the red zone (20 or fewer yards to the end zone). |
| `def_rz_tds` | `number` | Defense-allowed twin of rz_tds -- the same measure over the opposing offenses' plays while this coach's defense was on the field: red-zone drives that included an offensive touchdown play. |
| `def_rz_scores` | `number` | Defense-allowed twin of rz_scores -- the same measure over the opposing offenses' plays while this coach's defense was on the field: red-zone drives that scored (a touchdown or a field goal). |
| `def_rz_points` | `number` | Defense-allowed twin of rz_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3) summed over the red-zone drives. |
| `def_so_trips` | `number` | Defense-allowed twin of so_trips -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drives with at least one play snapped in scoring-opportunity territory (40 or fewer yards to the end zone). |
| `def_so_tds` | `number` | Defense-allowed twin of so_tds -- the same measure over the opposing offenses' plays while this coach's defense was on the field: scoring-opportunity drives that included an offensive touchdown play. |
| `def_so_scores` | `number` | Defense-allowed twin of so_scores -- the same measure over the opposing offenses' plays while this coach's defense was on the field: scoring-opportunity drives that scored (a touchdown or a field goal). |
| `def_so_points` | `number` | Defense-allowed twin of so_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3) summed over the scoring-opportunity drives. |
| `def_scripted_drives` | `number` | Defense-allowed twin of scripted_drives -- the same measure over the opposing offenses' plays while this coach's defense was on the field: the offense's first two drives of each half. |
| `def_scripted_plays` | `number` | Defense-allowed twin of scripted_plays -- the same measure over the opposing offenses' plays while this coach's defense was on the field: standing scrimmage plays on the scripted drives. |
| `def_scripted_epa` | `number` | Defense-allowed twin of scripted_epa -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the scripted drives. |
| `def_scripted_successes` | `number` | Defense-allowed twin of scripted_successes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success on the scripted drives. |
| `def_scripted_points` | `number` | Defense-allowed twin of scripted_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3) summed over the scripted drives. |
| `def_non_scripted_drives` | `number` | Defense-allowed twin of non_scripted_drives -- the same measure over the opposing offenses' plays while this coach's defense was on the field: every drive after the offense's first two of each half. |
| `def_non_scripted_plays` | `number` | Defense-allowed twin of non_scripted_plays -- the same measure over the opposing offenses' plays while this coach's defense was on the field: standing scrimmage plays on the non-scripted drives. |
| `def_non_scripted_epa` | `number` | Defense-allowed twin of non_scripted_epa -- the same measure over the opposing offenses' plays while this coach's defense was on the field: play EPA summed over the non-scripted drives. |
| `def_non_scripted_successes` | `number` | Defense-allowed twin of non_scripted_successes -- the same measure over the opposing offenses' plays while this coach's defense was on the field: plays flagged EPA_success on the non-scripted drives. |
| `def_non_scripted_points` | `number` | Defense-allowed twin of non_scripted_points -- the same measure over the opposing offenses' plays while this coach's defense was on the field: drive points (touchdown 7, field goal 3) summed over the non-scripted drives. |
| `plays_per_game` | `number` | plays / games. Null when the denominator is 0. |
| `plays_per_drive` | `number` | plays / drives. Null when the denominator is 0. |
| `drives_per_game` | `number` | drives / games. Null when the denominator is 0. |
| `sec_per_play` | `number` | drive_seconds / drive_plays: seconds of game clock per offensive play from ESPN's own drive clock (pace; lower is faster). Null when the denominator is 0. |
| `sec_per_play_neutral` | `number` | drive_seconds_neutral / drive_plays_neutral: the same pace measure on drives that started situation-neutral. Null when the denominator is 0. |
| `pace_coverage` | `number` | drives_with_clock / drives: the share of drives with a usable clock; treat sec_per_play with caution when this is low. Null when the denominator is 0. |
| `pass_rate` | `number` | passes / plays. Null when the denominator is 0. |
| `epa_per_play` | `number` | epa / plays. Null when the denominator is 0. |
| `epa_per_rush` | `number` | epa_rush / rushes. Null when the denominator is 0. |
| `epa_per_pass` | `number` | epa_pass / passes. Null when the denominator is 0. |
| `success_rate` | `number` | successes / plays. Null when the denominator is 0. |
| `success_rate_rush` | `number` | successes_rush / rushes. Null when the denominator is 0. |
| `success_rate_pass` | `number` | successes_pass / passes. Null when the denominator is 0. |
| `pass_rate_neutral` | `number` | passes_neutral / plays_neutral: pass rate in situation-neutral situations. Null when the denominator is 0. |
| `epa_per_play_neutral` | `number` | epa_neutral / plays_neutral. Null when the denominator is 0. |
| `success_rate_neutral` | `number` | successes_neutral / plays_neutral: success rate in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). Null when the denominator is 0. |
| `pass_rate_d1` | `number` | passes_d1 / plays_d1: pass rate on first down. Null when the denominator is 0. |
| `epa_per_play_d1` | `number` | epa_d1 / plays_d1: EPA per play on first down. Null when the denominator is 0. |
| `success_rate_d1` | `number` | successes_d1 / plays_d1: success rate on first down. Null when the denominator is 0. |
| `pass_rate_d2` | `number` | passes_d2 / plays_d2: pass rate on second down. Null when the denominator is 0. |
| `epa_per_play_d2` | `number` | epa_d2 / plays_d2: EPA per play on second down. Null when the denominator is 0. |
| `success_rate_d2` | `number` | successes_d2 / plays_d2: success rate on second down. Null when the denominator is 0. |
| `pass_rate_d3` | `number` | passes_d3 / plays_d3: pass rate on third down. Null when the denominator is 0. |
| `epa_per_play_d3` | `number` | epa_d3 / plays_d3: EPA per play on third down. Null when the denominator is 0. |
| `success_rate_d3` | `number` | successes_d3 / plays_d3: success rate on third down. Null when the denominator is 0. |
| `pass_rate_d4` | `number` | passes_d4 / plays_d4: pass rate on fourth down. Null when the denominator is 0. |
| `epa_per_play_d4` | `number` | epa_d4 / plays_d4: EPA per play on fourth down. Null when the denominator is 0. |
| `success_rate_d4` | `number` | successes_d4 / plays_d4: success rate on fourth down. Null when the denominator is 0. |
| `pass_rate_early_down` | `number` | passes_early_down / plays_early_down. Null when the denominator is 0. |
| `epa_per_play_early_down` | `number` | epa_early_down / plays_early_down. Null when the denominator is 0. |
| `success_rate_early_down` | `number` | successes_early_down / plays_early_down: success rate on first or second down. Null when the denominator is 0. |
| `pass_rate_standard_down` | `number` | passes_standard_down / plays_standard_down. Null when the denominator is 0. |
| `epa_per_play_standard_down` | `number` | epa_standard_down / plays_standard_down: EPA per play on standard downs (the play-by-play standard_down flag). Null when the denominator is 0. |
| `success_rate_standard_down` | `number` | successes_standard_down / plays_standard_down: success rate on standard downs (the play-by-play standard_down flag). Null when the denominator is 0. |
| `pass_rate_passing_down` | `number` | passes_passing_down / plays_passing_down. Null when the denominator is 0. |
| `epa_per_play_passing_down` | `number` | epa_passing_down / plays_passing_down: EPA per play on passing downs (the play-by-play passing_down flag). Null when the denominator is 0. |
| `success_rate_passing_down` | `number` | successes_passing_down / plays_passing_down: success rate on passing downs (the play-by-play passing_down flag). Null when the denominator is 0. |
| `pass_rate_leading` | `number` | passes_leading / plays_leading: pass rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_leading` | `number` | epa_leading / plays_leading: EPA per play snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_leading` | `number` | successes_leading / plays_leading: success rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_tied` | `number` | passes_tied / plays_tied: pass rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_tied` | `number` | epa_tied / plays_tied: EPA per play snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_tied` | `number` | successes_tied / plays_tied: success rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_trailing` | `number` | passes_trailing / plays_trailing: pass rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_trailing` | `number` | epa_trailing / plays_trailing: EPA per play snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_trailing` | `number` | successes_trailing / plays_trailing: success rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_first_half` | `number` | passes_first_half / plays_first_half. Null when the denominator is 0. |
| `epa_per_play_first_half` | `number` | epa_first_half / plays_first_half: EPA per play in the first two quarters. Null when the denominator is 0. |
| `success_rate_first_half` | `number` | successes_first_half / plays_first_half: success rate in the first two quarters. Null when the denominator is 0. |
| `pass_rate_second_half` | `number` | passes_second_half / plays_second_half. Null when the denominator is 0. |
| `epa_per_play_second_half` | `number` | epa_second_half / plays_second_half: EPA per play in the third and fourth quarters (overtime belongs to neither half). Null when the denominator is 0. |
| `success_rate_second_half` | `number` | successes_second_half / plays_second_half: success rate in the third and fourth quarters (overtime belongs to neither half). Null when the denominator is 0. |
| `pass_rate_d3_short` | `number` | passes_d3_short / plays_d3_short: pass rate on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_short` | `number` | epa_d3_short / plays_d3_short: EPA per play on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `success_rate_d3_short` | `number` | successes_d3_short / plays_d3_short: success rate on third down with 3 or fewer yards to go. Null when the denominator is 0. |
| `pass_rate_d3_medium` | `number` | passes_d3_medium / plays_d3_medium: pass rate on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_medium` | `number` | epa_d3_medium / plays_d3_medium: EPA per play on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `success_rate_d3_medium` | `number` | successes_d3_medium / plays_d3_medium: success rate on third down with 4 to 6 yards to go. Null when the denominator is 0. |
| `pass_rate_d3_long` | `number` | passes_d3_long / plays_d3_long: pass rate on third down with 7 or more yards to go. Null when the denominator is 0. |
| `epa_per_play_d3_long` | `number` | epa_d3_long / plays_d3_long: EPA per play on third down with 7 or more yards to go. Null when the denominator is 0. |
| `success_rate_d3_long` | `number` | successes_d3_long / plays_d3_long: success rate on third down with 7 or more yards to go. Null when the denominator is 0. |
| `pass_rate_red_zone` | `number` | passes_red_zone / plays_red_zone: pass rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `epa_per_play_red_zone` | `number` | epa_red_zone / plays_red_zone: EPA per play in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `success_rate_red_zone` | `number` | successes_red_zone / plays_red_zone: success rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Null when the denominator is 0. |
| `pass_rate_own_half` | `number` | passes_own_half / plays_own_half: pass rate snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `epa_per_play_own_half` | `number` | epa_own_half / plays_own_half: EPA per play snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `success_rate_own_half` | `number` | successes_own_half / plays_own_half: success rate snapped in the offense's own half (50 or more yards from the opponent end zone). Null when the denominator is 0. |
| `pass_rate_opp_half` | `number` | passes_opp_half / plays_opp_half: pass rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `epa_per_play_opp_half` | `number` | epa_opp_half / plays_opp_half: EPA per play snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `success_rate_opp_half` | `number` | successes_opp_half / plays_opp_half: success rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Null when the denominator is 0. |
| `pass_rate_one_score` | `number` | passes_one_score / plays_one_score: pass rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `epa_per_play_one_score` | `number` | epa_one_score / plays_one_score: EPA per play snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `success_rate_one_score` | `number` | successes_one_score / plays_one_score: success rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Null when the denominator is 0. |
| `pass_rate_home` | `number` | passes_home / plays_home: pass rate in the team's home games. Null when the denominator is 0. |
| `epa_per_play_home` | `number` | epa_home / plays_home: EPA per play in the team's home games. Null when the denominator is 0. |
| `success_rate_home` | `number` | successes_home / plays_home: success rate in the team's home games. Null when the denominator is 0. |
| `win_rate_home` | `number` | wins_home / games_home: win rate in the team's home games. Null when the denominator is 0. |
| `pass_rate_away` | `number` | passes_away / plays_away: pass rate in the team's away games. Null when the denominator is 0. |
| `epa_per_play_away` | `number` | epa_away / plays_away: EPA per play in the team's away games. Null when the denominator is 0. |
| `success_rate_away` | `number` | successes_away / plays_away: success rate in the team's away games. Null when the denominator is 0. |
| `win_rate_away` | `number` | wins_away / games_away: win rate in the team's away games. Null when the denominator is 0. |
| `pass_rate_neutral_site` | `number` | passes_neutral_site / plays_neutral_site: pass rate in the team's neutral-site games. Null when the denominator is 0. |
| `epa_per_play_neutral_site` | `number` | epa_neutral_site / plays_neutral_site: EPA per play in the team's neutral-site games. Null when the denominator is 0. |
| `success_rate_neutral_site` | `number` | successes_neutral_site / plays_neutral_site: success rate in the team's neutral-site games. Null when the denominator is 0. |
| `win_rate_neutral_site` | `number` | wins_neutral_site / games_neutral_site: win rate in the team's neutral-site games. Null when the denominator is 0. |
| `pass_rate_after_bye` | `number` | passes_after_bye / plays_after_bye: pass rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `epa_per_play_after_bye` | `number` | epa_after_bye / plays_after_bye: EPA per play in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `success_rate_after_bye` | `number` | successes_after_bye / plays_after_bye: success rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `win_rate_after_bye` | `number` | wins_after_bye / games_after_bye: win rate in the team's games played 13 or more days after the team's previous game. Null when the denominator is 0. |
| `pass_rate_opener` | `number` | passes_opener / plays_opener: pass rate in the team's regular-season openers. Null when the denominator is 0. |
| `epa_per_play_opener` | `number` | epa_opener / plays_opener: EPA per play in the team's regular-season openers. Null when the denominator is 0. |
| `success_rate_opener` | `number` | successes_opener / plays_opener: success rate in the team's regular-season openers. Null when the denominator is 0. |
| `win_rate_opener` | `number` | wins_opener / games_opener: win rate in the team's regular-season openers. Null when the denominator is 0. |
| `pass_rate_one_score_game` | `number` | passes_one_score_game / plays_one_score_game: pass rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `epa_per_play_one_score_game` | `number` | epa_one_score_game / plays_one_score_game: EPA per play in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `success_rate_one_score_game` | `number` | successes_one_score_game / plays_one_score_game: success rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `win_rate_one_score_game` | `number` | wins_one_score_game / games_one_score_game: win rate in the team's games decided by 8 points or fewer. Null when the denominator is 0. |
| `ypp` | `number` | yards / plays: yards per play. Null when the denominator is 0. |
| `ypp_rush` | `number` | yards_rush / rushes: yards per rush. Null when the denominator is 0. |
| `ypp_pass` | `number` | yards_pass / passes: yards per pass play. Null when the denominator is 0. |
| `explosive_rate` | `number` | explosives / plays. Null when the denominator is 0. |
| `explosive_rate_rush` | `number` | explosives_rush / rushes. Null when the denominator is 0. |
| `explosive_rate_pass` | `number` | explosives_pass / passes. Null when the denominator is 0. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities. Null when the denominator is 0. |
| `rz_trip_rate` | `number` | rz_trips / drives: the share of drives that reached the red zone. Null when the denominator is 0. |
| `rz_td_rate` | `number` | rz_tds / rz_trips: touchdowns per red-zone trip. Null when the denominator is 0. |
| `rz_conversion_rate` | `number` | rz_scores / rz_trips: the share of red-zone trips that scored (touchdown or field goal). Null when the denominator is 0. |
| `rz_pts_per_trip` | `number` | rz_points / rz_trips: points per red-zone trip. Null when the denominator is 0. |
| `so_trip_rate` | `number` | so_trips / drives: the share of drives that reached the opponent's 40. Null when the denominator is 0. |
| `so_td_rate` | `number` | so_tds / so_trips: touchdowns per scoring-opportunity trip. Null when the denominator is 0. |
| `so_conversion_rate` | `number` | so_scores / so_trips: the share of scoring-opportunity trips that scored. Null when the denominator is 0. |
| `so_pts_per_trip` | `number` | so_points / so_trips: points per scoring-opportunity trip. Null when the denominator is 0. |
| `pts_per_drive` | `number` | drive_points / drives: points per drive. Null when the denominator is 0. |
| `scripted_epa_per_play` | `number` | scripted_epa / scripted_plays. Null when the denominator is 0. |
| `scripted_success_rate` | `number` | scripted_successes / scripted_plays. Null when the denominator is 0. |
| `scripted_pts_per_drive` | `number` | scripted_points / scripted_drives. Null when the denominator is 0. |
| `non_scripted_epa_per_play` | `number` | non_scripted_epa / non_scripted_plays. Null when the denominator is 0. |
| `non_scripted_success_rate` | `number` | non_scripted_successes / non_scripted_plays. Null when the denominator is 0. |
| `non_scripted_pts_per_drive` | `number` | non_scripted_points / non_scripted_drives. Null when the denominator is 0. |
| `go_rate` | `number` | fourth_went / fourth_decisions: the share of fourth-down decisions on which the offense went for it. Null when the denominator is 0. |
| `go_rate_when_model_says_go` | `number` | fourth_went_when_go / fourth_model_go: go rate on the decisions where the fourth-down model said go. Null when the denominator is 0. |
| `go_rate_when_model_says_kick` | `number` | fourth_went_when_kick / fourth_model_kick: go rate on the decisions where the model said punt or kick. Null when the denominator is 0. |
| `fourth_agreement_rate` | `number` | fourth_agreed / fourth_decisions: the share of decisions that matched the model. Null when the denominator is 0. |
| `fourth_wp_left_per_decision` | `number` | fourth_wp_left / fourth_decisions: win probability left on the table per fourth-down decision. Null when the denominator is 0. |
| `fourth_conversion_rate` | `number` | fourth_converted / fourth_went: conversion rate when going for it. Null when the denominator is 0. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected: conversions above the distance-adjusted expectation; null when no curve was available. |
| `def_plays_per_game` | `number` | Defense-allowed twin of plays_per_game: plays / games. Computed from the def_ counts; null when the denominator is 0. |
| `def_plays_per_drive` | `number` | Defense-allowed twin of plays_per_drive: plays / drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_drives_per_game` | `number` | Defense-allowed twin of drives_per_game: drives / games. Computed from the def_ counts; null when the denominator is 0. |
| `def_sec_per_play` | `number` | Defense-allowed twin of sec_per_play: drive_seconds / drive_plays: seconds of game clock per offensive play from ESPN's own drive clock (pace; lower is faster). Computed from the def_ counts; null when the denominator is 0. |
| `def_sec_per_play_neutral` | `number` | Defense-allowed twin of sec_per_play_neutral: drive_seconds_neutral / drive_plays_neutral: the same pace measure on drives that started situation-neutral. Computed from the def_ counts; null when the denominator is 0. |
| `def_pace_coverage` | `number` | Defense-allowed twin of pace_coverage: drives_with_clock / drives: the share of drives with a usable clock; treat sec_per_play with caution when this is low. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate` | `number` | Defense-allowed twin of pass_rate: passes / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play` | `number` | Defense-allowed twin of epa_per_play: epa / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_rush` | `number` | Defense-allowed twin of epa_per_rush: epa_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_pass` | `number` | Defense-allowed twin of epa_per_pass: epa_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate` | `number` | Defense-allowed twin of success_rate: successes / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_rush` | `number` | Defense-allowed twin of success_rate_rush: successes_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_pass` | `number` | Defense-allowed twin of success_rate_pass: successes_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_neutral` | `number` | Defense-allowed twin of pass_rate_neutral: passes_neutral / plays_neutral: pass rate in situation-neutral situations. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_neutral` | `number` | Defense-allowed twin of epa_per_play_neutral: epa_neutral / plays_neutral. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_neutral` | `number` | Defense-allowed twin of success_rate_neutral: successes_neutral / plays_neutral: success rate in situation-neutral situations (score-and-clock win probability (wp_before_naive, no pregame line) between 20% and 80%, in the first four quarters, outside the final two minutes of a half). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d1` | `number` | Defense-allowed twin of pass_rate_d1: passes_d1 / plays_d1: pass rate on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d1` | `number` | Defense-allowed twin of epa_per_play_d1: epa_d1 / plays_d1: EPA per play on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d1` | `number` | Defense-allowed twin of success_rate_d1: successes_d1 / plays_d1: success rate on first down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d2` | `number` | Defense-allowed twin of pass_rate_d2: passes_d2 / plays_d2: pass rate on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d2` | `number` | Defense-allowed twin of epa_per_play_d2: epa_d2 / plays_d2: EPA per play on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d2` | `number` | Defense-allowed twin of success_rate_d2: successes_d2 / plays_d2: success rate on second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3` | `number` | Defense-allowed twin of pass_rate_d3: passes_d3 / plays_d3: pass rate on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3` | `number` | Defense-allowed twin of epa_per_play_d3: epa_d3 / plays_d3: EPA per play on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3` | `number` | Defense-allowed twin of success_rate_d3: successes_d3 / plays_d3: success rate on third down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d4` | `number` | Defense-allowed twin of pass_rate_d4: passes_d4 / plays_d4: pass rate on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d4` | `number` | Defense-allowed twin of epa_per_play_d4: epa_d4 / plays_d4: EPA per play on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d4` | `number` | Defense-allowed twin of success_rate_d4: successes_d4 / plays_d4: success rate on fourth down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_early_down` | `number` | Defense-allowed twin of pass_rate_early_down: passes_early_down / plays_early_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_early_down` | `number` | Defense-allowed twin of epa_per_play_early_down: epa_early_down / plays_early_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_early_down` | `number` | Defense-allowed twin of success_rate_early_down: successes_early_down / plays_early_down: success rate on first or second down. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_standard_down` | `number` | Defense-allowed twin of pass_rate_standard_down: passes_standard_down / plays_standard_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_standard_down` | `number` | Defense-allowed twin of epa_per_play_standard_down: epa_standard_down / plays_standard_down: EPA per play on standard downs (the play-by-play standard_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_standard_down` | `number` | Defense-allowed twin of success_rate_standard_down: successes_standard_down / plays_standard_down: success rate on standard downs (the play-by-play standard_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_passing_down` | `number` | Defense-allowed twin of pass_rate_passing_down: passes_passing_down / plays_passing_down. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_passing_down` | `number` | Defense-allowed twin of epa_per_play_passing_down: epa_passing_down / plays_passing_down: EPA per play on passing downs (the play-by-play passing_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_passing_down` | `number` | Defense-allowed twin of success_rate_passing_down: successes_passing_down / plays_passing_down: success rate on passing downs (the play-by-play passing_down flag). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_leading` | `number` | Defense-allowed twin of pass_rate_leading: passes_leading / plays_leading: pass rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_leading` | `number` | Defense-allowed twin of epa_per_play_leading: epa_leading / plays_leading: EPA per play snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_leading` | `number` | Defense-allowed twin of success_rate_leading: successes_leading / plays_leading: success rate snapped with the offense ahead on the scoreboard (pos_score_diff_start \> 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_tied` | `number` | Defense-allowed twin of pass_rate_tied: passes_tied / plays_tied: pass rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_tied` | `number` | Defense-allowed twin of epa_per_play_tied: epa_tied / plays_tied: EPA per play snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_tied` | `number` | Defense-allowed twin of success_rate_tied: successes_tied / plays_tied: success rate snapped with the score tied (pos_score_diff_start == 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_trailing` | `number` | Defense-allowed twin of pass_rate_trailing: passes_trailing / plays_trailing: pass rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_trailing` | `number` | Defense-allowed twin of epa_per_play_trailing: epa_trailing / plays_trailing: EPA per play snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_trailing` | `number` | Defense-allowed twin of success_rate_trailing: successes_trailing / plays_trailing: success rate snapped with the offense behind on the scoreboard (pos_score_diff_start \< 0, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_first_half` | `number` | Defense-allowed twin of pass_rate_first_half: passes_first_half / plays_first_half. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_first_half` | `number` | Defense-allowed twin of epa_per_play_first_half: epa_first_half / plays_first_half: EPA per play in the first two quarters. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_first_half` | `number` | Defense-allowed twin of success_rate_first_half: successes_first_half / plays_first_half: success rate in the first two quarters. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_second_half` | `number` | Defense-allowed twin of pass_rate_second_half: passes_second_half / plays_second_half. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_second_half` | `number` | Defense-allowed twin of epa_per_play_second_half: epa_second_half / plays_second_half: EPA per play in the third and fourth quarters (overtime belongs to neither half). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_second_half` | `number` | Defense-allowed twin of success_rate_second_half: successes_second_half / plays_second_half: success rate in the third and fourth quarters (overtime belongs to neither half). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_short` | `number` | Defense-allowed twin of pass_rate_d3_short: passes_d3_short / plays_d3_short: pass rate on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_short` | `number` | Defense-allowed twin of epa_per_play_d3_short: epa_d3_short / plays_d3_short: EPA per play on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_short` | `number` | Defense-allowed twin of success_rate_d3_short: successes_d3_short / plays_d3_short: success rate on third down with 3 or fewer yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_medium` | `number` | Defense-allowed twin of pass_rate_d3_medium: passes_d3_medium / plays_d3_medium: pass rate on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_medium` | `number` | Defense-allowed twin of epa_per_play_d3_medium: epa_d3_medium / plays_d3_medium: EPA per play on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_medium` | `number` | Defense-allowed twin of success_rate_d3_medium: successes_d3_medium / plays_d3_medium: success rate on third down with 4 to 6 yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_d3_long` | `number` | Defense-allowed twin of pass_rate_d3_long: passes_d3_long / plays_d3_long: pass rate on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_d3_long` | `number` | Defense-allowed twin of epa_per_play_d3_long: epa_d3_long / plays_d3_long: EPA per play on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_d3_long` | `number` | Defense-allowed twin of success_rate_d3_long: successes_d3_long / plays_d3_long: success rate on third down with 7 or more yards to go. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_red_zone` | `number` | Defense-allowed twin of pass_rate_red_zone: passes_red_zone / plays_red_zone: pass rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_red_zone` | `number` | Defense-allowed twin of epa_per_play_red_zone: epa_red_zone / plays_red_zone: EPA per play in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_red_zone` | `number` | Defense-allowed twin of success_rate_red_zone: successes_red_zone / plays_red_zone: success rate in the red zone (20 or fewer yards from the opponent end zone, read from yards to goal rather than the absolute yard line; the play-by-play rz_play flag only when that distance is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_own_half` | `number` | Defense-allowed twin of pass_rate_own_half: passes_own_half / plays_own_half: pass rate snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_own_half` | `number` | Defense-allowed twin of epa_per_play_own_half: epa_own_half / plays_own_half: EPA per play snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_own_half` | `number` | Defense-allowed twin of success_rate_own_half: successes_own_half / plays_own_half: success rate snapped in the offense's own half (50 or more yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_opp_half` | `number` | Defense-allowed twin of pass_rate_opp_half: passes_opp_half / plays_opp_half: pass rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_opp_half` | `number` | Defense-allowed twin of epa_per_play_opp_half: epa_opp_half / plays_opp_half: EPA per play snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_opp_half` | `number` | Defense-allowed twin of success_rate_opp_half: successes_opp_half / plays_opp_half: success rate snapped in the opponent's half (fewer than 50 yards from the opponent end zone). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_one_score` | `number` | Defense-allowed twin of pass_rate_one_score: passes_one_score / plays_one_score: pass rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_one_score` | `number` | Defense-allowed twin of epa_per_play_one_score: epa_one_score / plays_one_score: EPA per play snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_one_score` | `number` | Defense-allowed twin of success_rate_one_score: successes_one_score / plays_one_score: success rate snapped with the offense within 8 points either way (\|pos_score_diff_start\| \<= 8, the score at the snap, before the play; pos_score_diff where the start score is missing). Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_home` | `number` | Defense-allowed twin of pass_rate_home: passes_home / plays_home: pass rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_home` | `number` | Defense-allowed twin of epa_per_play_home: epa_home / plays_home: EPA per play in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_home` | `number` | Defense-allowed twin of success_rate_home: successes_home / plays_home: success rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_home` | `number` | Defense-allowed twin of win_rate_home: wins_home / games_home: win rate in the team's home games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_away` | `number` | Defense-allowed twin of pass_rate_away: passes_away / plays_away: pass rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_away` | `number` | Defense-allowed twin of epa_per_play_away: epa_away / plays_away: EPA per play in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_away` | `number` | Defense-allowed twin of success_rate_away: successes_away / plays_away: success rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_away` | `number` | Defense-allowed twin of win_rate_away: wins_away / games_away: win rate in the team's away games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_neutral_site` | `number` | Defense-allowed twin of pass_rate_neutral_site: passes_neutral_site / plays_neutral_site: pass rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_neutral_site` | `number` | Defense-allowed twin of epa_per_play_neutral_site: epa_neutral_site / plays_neutral_site: EPA per play in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_neutral_site` | `number` | Defense-allowed twin of success_rate_neutral_site: successes_neutral_site / plays_neutral_site: success rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_neutral_site` | `number` | Defense-allowed twin of win_rate_neutral_site: wins_neutral_site / games_neutral_site: win rate in the team's neutral-site games. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_after_bye` | `number` | Defense-allowed twin of pass_rate_after_bye: passes_after_bye / plays_after_bye: pass rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_after_bye` | `number` | Defense-allowed twin of epa_per_play_after_bye: epa_after_bye / plays_after_bye: EPA per play in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_after_bye` | `number` | Defense-allowed twin of success_rate_after_bye: successes_after_bye / plays_after_bye: success rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_after_bye` | `number` | Defense-allowed twin of win_rate_after_bye: wins_after_bye / games_after_bye: win rate in the team's games played 13 or more days after the team's previous game. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_opener` | `number` | Defense-allowed twin of pass_rate_opener: passes_opener / plays_opener: pass rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_opener` | `number` | Defense-allowed twin of epa_per_play_opener: epa_opener / plays_opener: EPA per play in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_opener` | `number` | Defense-allowed twin of success_rate_opener: successes_opener / plays_opener: success rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_opener` | `number` | Defense-allowed twin of win_rate_opener: wins_opener / games_opener: win rate in the team's regular-season openers. Computed from the def_ counts; null when the denominator is 0. |
| `def_pass_rate_one_score_game` | `number` | Defense-allowed twin of pass_rate_one_score_game: passes_one_score_game / plays_one_score_game: pass rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_epa_per_play_one_score_game` | `number` | Defense-allowed twin of epa_per_play_one_score_game: epa_one_score_game / plays_one_score_game: EPA per play in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_success_rate_one_score_game` | `number` | Defense-allowed twin of success_rate_one_score_game: successes_one_score_game / plays_one_score_game: success rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_win_rate_one_score_game` | `number` | Defense-allowed twin of win_rate_one_score_game: wins_one_score_game / games_one_score_game: win rate in the team's games decided by 8 points or fewer. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp` | `number` | Defense-allowed twin of ypp: yards / plays: yards per play. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp_rush` | `number` | Defense-allowed twin of ypp_rush: yards_rush / rushes: yards per rush. Computed from the def_ counts; null when the denominator is 0. |
| `def_ypp_pass` | `number` | Defense-allowed twin of ypp_pass: yards_pass / passes: yards per pass play. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate` | `number` | Defense-allowed twin of explosive_rate: explosives / plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate_rush` | `number` | Defense-allowed twin of explosive_rate_rush: explosives_rush / rushes. Computed from the def_ counts; null when the denominator is 0. |
| `def_explosive_rate_pass` | `number` | Defense-allowed twin of explosive_rate_pass: explosives_pass / passes. Computed from the def_ counts; null when the denominator is 0. |
| `def_third_down_rate` | `number` | Defense-allowed twin of third_down_rate: third_down_conversions / third_down_opportunities. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_trip_rate` | `number` | Defense-allowed twin of rz_trip_rate: rz_trips / drives: the share of drives that reached the red zone. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_td_rate` | `number` | Defense-allowed twin of rz_td_rate: rz_tds / rz_trips: touchdowns per red-zone trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_conversion_rate` | `number` | Defense-allowed twin of rz_conversion_rate: rz_scores / rz_trips: the share of red-zone trips that scored (touchdown or field goal). Computed from the def_ counts; null when the denominator is 0. |
| `def_rz_pts_per_trip` | `number` | Defense-allowed twin of rz_pts_per_trip: rz_points / rz_trips: points per red-zone trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_trip_rate` | `number` | Defense-allowed twin of so_trip_rate: so_trips / drives: the share of drives that reached the opponent's 40. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_td_rate` | `number` | Defense-allowed twin of so_td_rate: so_tds / so_trips: touchdowns per scoring-opportunity trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_conversion_rate` | `number` | Defense-allowed twin of so_conversion_rate: so_scores / so_trips: the share of scoring-opportunity trips that scored. Computed from the def_ counts; null when the denominator is 0. |
| `def_so_pts_per_trip` | `number` | Defense-allowed twin of so_pts_per_trip: so_points / so_trips: points per scoring-opportunity trip. Computed from the def_ counts; null when the denominator is 0. |
| `def_pts_per_drive` | `number` | Defense-allowed twin of pts_per_drive: drive_points / drives: points per drive. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_epa_per_play` | `number` | Defense-allowed twin of scripted_epa_per_play: scripted_epa / scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_success_rate` | `number` | Defense-allowed twin of scripted_success_rate: scripted_successes / scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_scripted_pts_per_drive` | `number` | Defense-allowed twin of scripted_pts_per_drive: scripted_points / scripted_drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_epa_per_play` | `number` | Defense-allowed twin of non_scripted_epa_per_play: non_scripted_epa / non_scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_success_rate` | `number` | Defense-allowed twin of non_scripted_success_rate: non_scripted_successes / non_scripted_plays. Computed from the def_ counts; null when the denominator is 0. |
| `def_non_scripted_pts_per_drive` | `number` | Defense-allowed twin of non_scripted_pts_per_drive: non_scripted_points / non_scripted_drives. Computed from the def_ counts; null when the denominator is 0. |
| `def_third_down_over_expected` | `number` | Defense-allowed twin of third_down_over_expected: def_third_down_conversions minus def_third_down_expected; null when no curve was available. |

## `loadNflGroups`

Release: [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_groups/nfl_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. nfl:afc-east) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the STARTING year (2025 = the 2025-26 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflGroups();
// snake_case alias (py/R parity): sdv.nfl.load_nfl_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nfl"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (STARTING year: 2025 = the 2025-26 season). |
| `last_season` | `number` | Last season in which the group had at least one member (STARTING year: 2025 = the 2025-26 season). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadNflGroupSeasons`

Release: [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_groups/nfl_group_seasons.parquet`

:::caution[Coverage]
One season-less file: one row per group per season it existed, with its name, short name, abbreviation and parent group AS OF that season (never today's label applied to the past) and its member count. season is the STARTING year (2025 = the 2025-26 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflGroupSeasons();
// snake_case alias (py/R parity): sdv.nfl.load_nfl_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nfl"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (STARTING year: 2025 = the 2025-26 season). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadNflGroupAliases`

Release: [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_groups/nfl_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (espn, nflverse, sdv) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflGroupAliases();
// snake_case alias (py/R parity): sdv.nfl.load_nfl_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nfl"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: espn, nflverse, sdv); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (STARTING year: 2025 = the 2025-26 season); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (STARTING year: 2025 = the 2025-26 season); null = unbounded (still in use). |

## `loadNflTeamGroupSeasons`

Release: [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_groups/nfl_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team per season: the SDV subdivision, conference and division group ids the team belonged to that season (null where a level does not apply), the team name as of that season, where the membership came from, and whether a second source agreed (null when only one source covers the season). team_id is a string: the ESPN team id; team_id_source names the id space. season is the STARTING year (2025 = the 2025-26 season); seasons 1970-2026.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1970); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflTeamGroupSeasons({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nfl"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (STARTING year: 2025 = the 2025-26 season). |
| `team_id` | `string` | Team id as a string: the ESPN team id where ESPN covers the team, otherwise the league's own id; team_id_source says which. |
| `team_id_source` | `string` | Id space of team_id (in this table: espn). |
| `team_name` | `string` | Team name as of that season, not today's. |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season (e.g. FBS / FCS, Division I); null where the league has no subdivision level. |
| `conference_id` | `string` | SDV group_id of the team's conference that season; null where the team had no conference (an independent, or a season played without conferences). |
| `division_id` | `string` | SDV group_id of the team's division that season; null where the level does not apply. |
| `source` | `string` | Source the membership was taken from -- the most reliable per-season source for that era. |
| `sources_agree` | `boolean` | Whether a second source agreed on the membership; null when only one source covers the season. |
| `notes` | `string` | Builder notes on the team-season, such as a source disagreement or which of several listed memberships was kept. |

## `loadNflTeamAliases`

Release: [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_groups/nfl_team_aliases.parquet`

:::caution[Coverage]
One season-less file: every id and name another source (cbs, fox, yahoo) uses for a team, keyed on the ESPN team id (team_id, a string; team_id_source = espn), with the seasons the source shows it on that team (valid_from / valid_to, inclusive; both null for an undated curated map). id_kind says whether source_id is the source's id for this sport's team or one id for every sport of a school; a name-only row has a null source_id. A source id means something only within its source (Fox 25 is not ESPN 25), so filter on source before joining on source_id. Seasons are the STARTING year (2025 = the 2025-26 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflTeamAliases();
// snake_case alias (py/R parity): sdv.nfl.load_nfl_team_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflTeamAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nfl"). |
| `team_id` | `string` | ESPN team id the alias points to, as a string (e.g. "150"); the same id as team_id in load_nfl_team_group_seasons. Join on it to reach ESPN team data. |
| `team_id_source` | `string` | Id space of team_id; always "espn" in this table. |
| `source` | `string` | Provider that uses this id or name (in this table: cbs, fox, yahoo). |
| `source_id` | `string` | The source's own id for the team (e.g. Fox 25, Yahoo nba.t.1); null for a name-only row. It means something only within its source (Fox 25 is Ohio State, ESPN 25 is California), so filter on source first. |
| `id_kind` | `string` | "team" when source_id is the source's id for this sport's team, or "school" when it is one id for every sport of a school (the stats.ncaa.org org id, 247Sports institutionKey, On3 orgKey). |
| `name_kind` | `string` | Kind of label in value: "name" or "abbreviation"; null when the row carries only an id. An id with both a name and an abbreviation is two rows. |
| `value` | `string` | The source's own spelling of the team name or abbreviation; null when the row carries only an id. |
| `valid_from` | `number` | First season the source shows this id or name on the team, inclusive (STARTING year: 2025 = the 2025-26 season); null, with valid_to, for an undated curated map. |
| `valid_to` | `number` | Last season the source shows this id or name on the team, inclusive (STARTING year: 2025 = the 2025-26 season); null, with valid_from, for an undated curated map. A gap in the source splits the window into two rows. |
| `match_method` | `string` | How the row was tied to the ESPN team: "deterministic" (a formula or shared key, e.g. Yahoo \{league\}.t.\{espn id\}; CFBD ids are ESPN ids), "crosswalk" (carried from a published crosswalk leg), "curated" (a cited map), or for a hand-captured team directory row "alias", "exact_name" (normalized name) or "dict" (curated name dictionary). |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadNflPlayerAliases`

Release: [nfl_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_groups/nfl_player_aliases.parquet`

:::caution[Coverage]
One season-less file: every player id another source (cbs, fox, yahoo) uses for an ESPN athlete (athlete_id, a string; athlete_id_source = espn), with the ESPN team the match was made on (team_id) and the seasons it held (valid_from / valid_to, inclusive). match_method and match_confidence carry the matching leg's own method and score. Filter on source before joining on source_player_id. Seasons are the STARTING year (2025 = the 2025-26 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflPlayerAliases();
// snake_case alias (py/R parity): sdv.nfl.load_nfl_player_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflPlayerAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("nfl"). |
| `athlete_id` | `string` | ESPN athlete id the provider id points to, as a string (e.g. "4433134"). Join on it to reach ESPN player data. |
| `athlete_id_source` | `string` | Id space of athlete_id; always "espn" in this table. |
| `source` | `string` | Provider whose player id this is (in this table: cbs, fox, yahoo). |
| `source_player_id` | `string` | The source's own player id (e.g. Yahoo nfl.p.8040, Fox 76284). It means something only within its source, so filter on source first. |
| `team_id` | `string` | ESPN team id (a string) the athlete was on in these seasons: the team block the match was made in, an ESPN team-season of load_nfl_team_group_seasons. |
| `source_team_id` | `string` | The source's own team id when the matching leg gives one (the season's stats.ncaa.org team id; the Fox / Yahoo / CBS team for the NFL); null otherwise. |
| `valid_from` | `number` | First season the id is on that team, inclusive (STARTING year: 2025 = the 2025-26 season). |
| `valid_to` | `number` | Last season the id is on that team, inclusive (STARTING year: 2025 = the 2025-26 season). A gap or a change of match method splits the window into two rows. |
| `match_method` | `string` | The matching leg's own method (exact_name, fuzzy_jw, the NCAA tiers name_jersey / name / last_jersey / jaro_winkler, CFB rosters name); crosswalk for a leg that names none; propagated when a pair matched in another season was carried to this provider id; override for a hand-verified override. |
| `match_confidence` | `number` | The leg's own match confidence where it gives one (the lowest in the window); the NCAA tiers score 1.0 / 0.95 / 0.9 / 0.85; null otherwise. |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadNflAdvDefensive`

Release: [espn_nfl_adv_defensive](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_defensive) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_defensive/adv_defensive_{season}.parquet`

:::caution[Coverage]
One row per (game, defense): the defensive section of sdv-py's NFLPlayProcess.create_box_score, which nfl-data runs per game over the processed plays; counts cover scrimmage plays only (no special teams, kneel-downs or plays typed Penalty). Published 2002-2026; 2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005), while 2002-2004 come from ESPN's terse early feed and carry no pass breakups. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvDefensive({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_defensive(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvDefensiveRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `def_pos_team_id` | `string` | ESPN team id of the defense the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `def_pos_team` | `string` | Display name of the team in def_pos_team_id (e.g. "Pittsburgh Steelers"), resolved by the producer from the game header's competitors. |
| `scrimmage_plays` | `number \| bigint` | Scrimmage plays the defense faced in the game: special-teams plays, kneel-downs and plays ESPN types as Penalty are left out. |
| `TFL` | `number \| bigint` | Tackles for loss: scrimmage plays the defense held to negative yardage (statYardage below 0 on a non-special-teams play not typed Penalty), plus every sack. |
| `TFL_pass` | `number \| bigint` | TFL restricted to pass plays, so it counts sacks and passes stopped behind the line of scrimmage. |
| `TFL_rush` | `number \| bigint` | TFL restricted to rush plays: rushes the defense stopped for negative yardage. |
| `havoc_total` | `number \| bigint` | Scrimmage plays with a havoc event by this defense: a tackle for loss (sacks included), an interception, a forced fumble or a pass breakup. |
| `havoc_total_rate` | `number` | havoc_total divided by scrimmage_plays, a 0-to-1 share of the snaps faced. |
| `fumbles` | `number \| bigint` | Scrimmage plays whose text says a fumble was "forced by" a defender. The NFL play text rarely uses that phrase (31 nonzero rows of 13,490 across 2002-2026), so this undercounts forced fumbles; see load_nfl_adv_defensive_players.forced_fumbles. |
| `def_int` | `number \| bigint` | Interceptions the defense made on scrimmage plays (ESPN play types Interception Return and Interception Return Touchdown). |
| `drive_stopped_rate` | `number` | Percentage (0 to 100) of the opponent's drives, one vote per drive, whose ESPN drive result names a punt, fumble, interception (INT / INT TD) or turnover on downs. |
| `num_pass_plays` | `number \| bigint` | Scrimmage pass plays the defense faced, sacks included (a sack is a pass play); the denominator of havoc_total_pass_rate and sacks_rate. |
| `havoc_total_pass` | `number \| bigint` | Havoc events (tackle for loss, sack, interception, forced fumble or pass breakup) on the pass plays the defense faced. |
| `havoc_total_pass_rate` | `number` | havoc_total_pass divided by num_pass_plays, a 0-to-1 share. |
| `sacks` | `number \| bigint` | Sacks the defense recorded on scrimmage pass plays. |
| `sacks_rate` | `number` | sacks divided by num_pass_plays, a 0-to-1 share of the pass plays faced. |
| `pass_breakups` | `number \| bigint` | Pass plays the defense broke up: the text says "broken up by", or an incompletion names a defender (nflfastR's pass_defense_1 rule). 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `havoc_total_rush` | `number \| bigint` | Havoc events on the rush plays the defense faced; in practice the rushes stopped for loss, so it matches TFL_rush. |
| `havoc_total_rush_rate` | `number` | havoc_total_rush divided by the scrimmage rush plays the defense faced (that count is not published), a 0-to-1 share. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvDefensivePlayers`

Release: [espn_nfl_adv_defensive_players](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_defensive_players) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_defensive_players/adv_defensive_players_{season}.parquet`

:::caution[Coverage]
One row per (game, defending team, player name): per-player defensive events from sdv-py's football.box.build_defensive_players_box. Players are keyed by the name the play text or participants carry (no player id), so one player can appear under two spellings across games, and a stat column is null on every row of a game in which nobody recorded that stat. Published 2002-2026; 2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005), while the 2002-2004 assets lack the sacks, sacks_yards, pass_breakups and forced_fumbles columns. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvDefensivePlayers({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_defensive_players(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvDefensivePlayersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `def_pos_team_id` | `string` | ESPN team id of the defender's team (Int64): the play's defense for sacks, breakups and interceptions, the team that forced or recovered the fumble for the fumble columns. |
| `def_pos_team` | `string` | Display name of the team in def_pos_team_id (e.g. "Pittsburgh Steelers"), resolved by the producer from the game header's competitors. |
| `player_name` | `string` | Defender's name as the play text or participants carry it (e.g. "B.Cisse" or "Trevis Gipson"); the row key, since the table has no player id. |
| `sacks` | `number` | Sacks credited to the defender (Float64); a split sack with a second named sacker credits 0.5 to each. Null on every row of a game in which no defender recorded it, 0 when another defender in the game did. Absent from the 2002-2004 assets. |
| `sacks_yards` | `number` | Yards lost by the offense on the defender's sacks (negative), halved on a split sack. Null on every row of a game in which no defender recorded it, 0 when another defender in the game did. Absent from the 2002-2004 assets. |
| `pass_breakups` | `number \| bigint` | Passes the defender defensed: plays whose text says "broken up by" him, or incompletions that name him as the defender. Null on every row of a game in which no defender recorded it, 0 when another defender in the game did. Absent from the 2002-2004 assets. |
| `interceptions` | `number \| bigint` | Passes the defender intercepted. Null on every row of a game in which no defender recorded it, 0 when another defender in the game did. |
| `interceptions_yards` | `number \| bigint` | Return yards on the defender's interceptions (yds_int_return). Null on every row of a game in which no defender recorded it, 0 when another defender in the game did. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |
| `forced_fumbles` | `number \| bigint` | Fumbles the defender forced, credited to the team opposite the fumbling side (so a coverage player forcing a return fumble counts for the kicking team). Null on every row of a game in which no defender recorded it, 0 when another defender in the game did. Absent from the 2002-2004 assets. |
| `fumble_recoveries` | `number \| bigint` | Takeaway fumble recoveries: fumbles the defender recovered from the other team (own-team recoveries are left out). Null on every row of a game in which no defender recorded it, 0 when another defender in the game did. |
| `fumble_recoveries_yards` | `number \| bigint` | Return yards on the defender's fumble recoveries (yds_fumble_return). It is 0 on every non-null row of every season but 2008, so the NFL text effectively never yields this yardage. Null on every row of a game in which no defender recorded it, 0 when another defender in the game did. |

## `loadNflAdvDriveScripting`

Release: [espn_nfl_adv_drive_scripting](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_drive_scripting) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_drive_scripting/adv_drive_scripting_{season}.parquet`

:::caution[Coverage]
One row per (game, offense, script): the drive_scripting section of sdv-py's football.usage_box.create_usage_box, splitting each offense's drives into its first two of each half ("scripted") and the rest, over standing scrimmage plays (penalty-nullified snaps dropped). Published 2002-2026; 2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005), while points and points_per_drive are 0 on every 2002-2004 row. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvDriveScripting({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_drive_scripting(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvDriveScriptingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `script` | `string` | "scripted" for the offense's first two drives of each half (ordered by first play), "non_scripted" for every later drive. |
| `drives` | `number \| bigint` | Drives of this script type in the game: distinct ESPN drive ids on which the offense ran at least one standing scrimmage play. |
| `plays` | `number \| bigint` | Standing scrimmage plays the offense ran on those drives. |
| `epa` | `number` | Play EPA summed over those plays. |
| `successes` | `number \| bigint` | Plays on those drives with positive EPA (the EPA_success flag). |
| `yards` | `number` | ESPN statYardage summed over those plays. |
| `points` | `number` | Drive points summed over those drives, from ESPN's drive result (touchdown 7, field goal 3, anything else 0). 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `touchdowns` | `number \| bigint` | Drives that included an offensive touchdown play (defensive return scores excluded). |
| `scoring_opps` | `number \| bigint` | Drives with a play snapped 40 or fewer yards from the end zone (scoring_opp). |
| `epa_per_play` | `number` | epa / plays; null with no plays. |
| `success_rate` | `number` | successes / plays, a 0-to-1 share; null with no plays. |
| `yards_per_play` | `number` | yards / plays; null with no plays. |
| `points_per_drive` | `number` | points / drives; null with no drives. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `touchdown_rate` | `number` | touchdowns / drives, the share of drives with an offensive touchdown; null with no drives. |
| `scoring_opp_rate` | `number` | scoring_opps / drives, the share of drives that reached the opponent's 40; null with no drives. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvDrives`

Release: [espn_nfl_adv_drives](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_drives) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_drives/adv_drives_{season}.parquet`

:::caution[Coverage]
One row per (game, offense): the drives section of sdv-py's NFLPlayProcess.create_box_score, one vote per ESPN drive; a drive counts under ESPN's drive team using that team's scrimmage snaps, and a drive start of 0 counts as missing. avg_start_ep is an NFL column the CFB twin lacks. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005)); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvDrives({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_drives(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvDrivesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `drive_total_available_yards` | `number` | Sum over the offense's drives of the distance to the opponent's end zone at the drive start (drive_start, from ESPN's drive start yard line). |
| `drive_total_gained_yards` | `number \| bigint` | Sum of ESPN's per-drive yards over the offense's drives. |
| `avg_field_position` | `number` | Mean distance to the opponent's end zone at drive start over the drives with a known start; larger is worse field position (54-84 yards in 2026). |
| `plays_per_drive` | `number` | Mean of ESPN's per-drive offensivePlays over the offense's drives. |
| `yards_per_drive` | `number` | Mean of ESPN's per-drive yards over the offense's drives (drive_total_gained_yards / drives). |
| `drives` | `number \| bigint` | Distinct ESPN drive ids credited to the offense: drives ESPN labels with the team on which it ran at least one scrimmage snap. |
| `drive_total_gained_yards_rate` | `number` | Available-yards conversion as a percentage (0 to 100): each drive's yards clipped to 0..its available yards, summed and divided by drive_total_available_yards. Null when no drive start is known. |
| `avg_start_ep` | `number` | Mean expected points of the offense's drive starts on sdv-py's NFL field-position curve (load_nfl_fp_curve), each drive valued at its first scrimmage snap; a drive with no scrimmage snap is left out. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvPassing`

Release: [espn_nfl_adv_passing](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_passing) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_passing/adv_passing_{season}.parquet`

:::caution[Coverage]
Each row covers one passer for one offense in one game. Sacks count as plays. A passer with only sacks has zero attempts. ESPN provides air yards only on completions from 2025. Check the columns of each season file before combining seasons. Files without CPOE_att have incomplete completion probabilities. Ignore their CPOE values. In files with CPOE_att, nfl-data matches attempts to nfl_model_pbp at build time and counts those with a usable probability. Estimates require at least one scored attempt and 70% coverage. These model fields are null before 2006, in preseason games and in Pro Bowls. Published for 2002-2026. The producer fills missing 2005-2008 descriptions from GSIS. The pen_epa field is zero in 2002-2004. A missing season raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvPassing({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_passing(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvPassingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `passer_player_name` | `string` | Passer's name; each passer id gets one spelling per game (his most common across his passer, rusher and receiver roles). |
| `Comp` | `number \| bigint` | Completed passes on the passer's scrimmage pass plays. |
| `Att` | `number \| bigint` | Pass attempts (the pass_attempt flag): sacks and plays a penalty nullified are not attempts. |
| `Yds` | `number` | Passing yards: yds_receiving summed over the passer's scrimmage pass plays, so incompletions and sacks add 0 (sack yardage is not subtracted). |
| `Pass_TD` | `number \| bigint` | Passing touchdowns thrown. |
| `Int` | `number \| bigint` | Interceptions thrown (ESPN play types Interception Return and Interception Return Touchdown). |
| `YPA` | `number` | Mean yds_receiving over every scrimmage pass play of the passer, sacks included at 0, so it is not Yds / Att. |
| `EPA` | `number` | Play EPA summed over the passer's scrimmage pass plays, sacks included. |
| `EPA_per_Play` | `number` | Mean play EPA over the passer's scrimmage pass plays, sacks included. |
| `WPA` | `number` | Win probability added (0-to-1 scale) summed over the passer's scrimmage pass plays, rounded to 2 decimals. |
| `SR` | `number` | Success rate: share of the passer's scrimmage pass plays with positive EPA. |
| `Sck` | `number \| bigint` | Times the passer was sacked. |
| `xComp` | `number` | Expected completions. In files with CPOE_att, nfl-data sums native probabilities over scored attempts. Null below 70% coverage. Older ESPN-only estimates lack reliable coverage of incompletions. |
| `CompPct` | `number` | Completions divided by all attempts as a fraction. Zero for a passer with no attempts. |
| `xCompPct` | `number` | In files with CPOE_att, xComp divided by that count. Older files used all attempts as the denominator. |
| `CPOE` | `number` | In files with CPOE_att, the completion fraction on scored attempts minus xCompPct. A value of 0.05 means five percentage points above expected. Ignore values in files without CPOE_att. |
| `AirYds` | `number \| bigint` | Air yards summed over the passer's passes that carry them; null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). Equal to CompAirYds wherever both are present. |
| `aDOT` | `number` | Mean air yards over the passer's passes that carry air yards, rounded to 2 decimals: air yards per charted completion, not per attempt; null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). |
| `CompAirYds` | `number \| bigint` | Air yards on completed passes only; identical to AirYds, since only completions carry air yards; null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). |
| `YAC` | `number \| bigint` | Yards after catch summed over the passer's charted completions; null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). |
| `AirYdsPct` | `number` | CompAirYds divided by the summed yds_receiving of the passer's pass plays, rounded to 2 decimals: a share, not a 0-100 percentage, that can be negative or above 1 on small yardage (-3 to 1.33 in 2026); null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). |
| `qbr_epa` | `number` | Weighted mean of capped EPA over the QB's scrimmage plays as passer or rusher: EPA floored at -5, a fumble set to -3.5, plays weighted 0.6 or 0.9 when the home win probability is lopsided. An input to exp_qbr. |
| `sack_epa` | `number` | The qbr_epa weighted mean over the QB's non-fumble sacks; 0 when he took none. |
| `pass_epa` | `number` | The qbr_epa weighted mean over the QB's pass plays; 0 when he had none. |
| `rush_epa` | `number` | The qbr_epa weighted mean over the QB's rush plays; 0 when he had none. |
| `pen_epa` | `number` | The qbr_epa weighted mean over the QB's plays carrying a penalty flag; 0 when he had none. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `spread` | `number` | Pregame point spread from the passer's team's side, positive when it was favored (the game's line, from the nflverse schedule's closing line where the producer found one, else ESPN's). |
| `exp_qbr` | `number` | Expected QBR: the score of sdv-py's bundled QBR XGBoost model (nfl/models/qbr_model.ubj) on qbr_epa, pass_epa, rush_epa, sack_epa, pen_epa and spread (about 5 to 95 in 2026). |
| `CPOE_att` | `number \| bigint` | Pass attempts with a usable native completion probability. Null before 2006, in preseason games and in Pro Bowls, which have no native probabilities. The count remains available when coverage falls below 70% and the estimates are withheld. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvPlayerUsage`

Release: [espn_nfl_adv_player_usage](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_player_usage) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_player_usage/adv_player_usage_{season}.parquet`

:::caution[Coverage]
One row per (game, offense, player): the player_usage section of sdv-py's football.usage_box.create_usage_box over standing scrimmage rushes and targets; the load_nfl_usage_players season table sums these rows, and the team_* denominators are the offense's totals in the same game. player_id is cast to Int64; position_group is null before 2014. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005)); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvPlayerUsage({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_player_usage(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvPlayerUsageRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `rushes` | `number \| bigint` | Rushing attempts on which the player was the rusher in the game, on standing scrimmage plays (plays a penalty nullified are excluded). |
| `targets` | `number \| bigint` | Pass targets on which the player was the receiver, complete or not, on standing scrimmage plays. |
| `receptions` | `number \| bigint` | Targets the player caught (completed passes). |
| `touches` | `number \| bigint` | Rushes plus receptions. |
| `opportunities` | `number \| bigint` | Rushes plus targets; the denominator of the per-opportunity rates. |
| `rush_yards` | `number` | Yards gained on the player's rushes (yds_rushed, falling back to the play's statYardage). |
| `receiving_yards` | `number` | Yards gained on the player's receptions (yds_receiving, falling back to statYardage); an incomplete target adds 0. |
| `first_downs` | `number \| bigint` | Rushes and targets of the player that created a first down (first_down_created); every touchdown run or catch is one. |
| `touchdowns` | `number \| bigint` | Rushes and targets of the player that scored an offensive touchdown (defensive return scores excluded). |
| `fd_or_td` | `number \| bigint` | Rushes and targets of the player that produced a first down or an offensive touchdown, a play counting once when both apply. |
| `explosive_plays` | `number \| bigint` | Rushes and targets of the player flagged EPA_explosive (a pass with EPA of 2.4 or more, a rush with 1.8 or more). |
| `successful_plays` | `number \| bigint` | Rushes and targets of the player with positive EPA (EPA_success). |
| `epa` | `number` | Play EPA summed over the player's rushes and targets (a play with no EPA adds 0). |
| `rush_epa` | `number` | Play EPA summed over the player's rushes, the rush part of epa. |
| `target_epa` | `number` | Play EPA summed over the player's targets, the target part of epa. |
| `rz_rushes` | `number \| bigint` | Rushes by the player snapped in the red zone (20 or fewer yards to the end zone). |
| `rz_targets` | `number \| bigint` | Targets of the player snapped in the red zone. |
| `rz_touches` | `number \| bigint` | Touches (rushes plus receptions) by the player snapped in the red zone. |
| `rz_touchdowns` | `number \| bigint` | Red-zone rushes and targets of the player that scored an offensive touchdown. |
| `air_yards` | `unknown` | Air yards summed over the player's targets, the numerator of adot. Null on every row: the NFL play-by-play charts air yards on completions only, so a per-target depth would really be air yards per reception and the producer leaves it empty. |
| `air_yards_targets` | `unknown` | The player's targets that carry air yards, the denominator of adot. Null on every row: the NFL play-by-play charts air yards on completions only, so a per-target depth would really be air yards per reception and the producer leaves it empty. |
| `so_rushes` | `number \| bigint` | Rushes by the player snapped in scoring-opportunity territory (40 or fewer yards to the end zone). |
| `so_targets` | `number \| bigint` | Targets of the player snapped in scoring-opportunity territory. |
| `so_touches` | `number \| bigint` | Touches by the player snapped in scoring-opportunity territory. |
| `so_touchdowns` | `number \| bigint` | Scoring-opportunity rushes and targets of the player that scored an offensive touchdown. |
| `third_down_opportunities` | `number \| bigint` | Rushes and targets of the player on third down. |
| `third_down_conversions` | `number \| bigint` | Third-down rushes and targets of the player that converted (a first down or an offensive touchdown). |
| `third_down_expected` | `number` | Expected third-down conversions: sdv-py's bundled NFL third-down conversion curve (rate by yards to go, 1 to 25+) summed over the third-down opportunities; null with no third-down opportunity. One curve for seasons up to 2014, another from 2015. |
| `fd_td_rate` | `number` | fd_or_td / opportunities, the share of opportunities producing a first down or offensive touchdown; null with no opportunities. |
| `explosive_rate` | `number` | explosive_plays / opportunities; null with no opportunities. |
| `success_rate` | `number` | successful_plays / opportunities; null with no opportunities. |
| `epa_per_opportunity` | `number` | epa / opportunities; null with no opportunities. |
| `epa_per_rush` | `number` | rush_epa / rushes; null with no rushes. |
| `epa_per_target` | `number` | target_epa / targets; null with no targets. It counts only targets with a named receiver, so it can run above a rate over all of the team's targets. |
| `adot` | `unknown` | Average depth of target: air_yards / air_yards_targets. Null on every row: the NFL play-by-play charts air yards on completions only, so a per-target depth would really be air yards per reception and the producer leaves it empty. |
| `rz_touchdown_rate` | `number` | rz_touchdowns / rz_touches; null with no red-zone touches. |
| `so_touchdown_rate` | `number` | so_touchdowns / so_touches; null with no scoring-opportunity touches. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities; null with no third-down opportunity. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected, conversions above the distance-adjusted expectation; null with no third-down opportunity. |
| `team_targets` | `number \| bigint` | The offense's targets in the game, every standing scrimmage target whether or not a receiver was named; the denominator of target_share. |
| `team_first_downs` | `number \| bigint` | The offense's first downs created on standing scrimmage plays in the game; the denominator of first_down_share. |
| `team_touches` | `number \| bigint` | The offense's rushes plus completions in the game; the denominator of touch_share. |
| `team_rz_touches` | `number \| bigint` | The offense's red-zone rushes plus completions in the game (standing scrimmage plays snapped 20 or fewer yards from the end zone), whether or not a player was named; the denominator of rz_touch_share. |
| `team_rz_targets` | `number \| bigint` | The offense's red-zone targets in the game (standing scrimmage plays snapped 20 or fewer yards from the end zone), whether or not a receiver was named; the denominator of rz_target_share. |
| `target_share` | `number` | targets / team_targets, the player's share of the team's targets in the game. |
| `first_down_share` | `number` | first_downs / team_first_downs, the player's share of the team's first downs in the game. |
| `touch_share` | `number` | touches / team_touches, the player's share of the team's touches in the game. |
| `rz_touch_share` | `number` | rz_touches / team_rz_touches, the player's share of the team's red-zone touches in the game; null when the team had none. |
| `rz_target_share` | `number` | rz_targets / team_rz_targets, the player's share of the team's red-zone targets in the game; null when the team had none. |
| `player_id` | `string` | ESPN athlete id of the rusher or receiver, cast to Int64 by the loader (published as a numeric String); null when the play-by-play named the player without an id (most often in 2005-2013, up to 9% of rows), the row then keyed on the name. |
| `player_name` | `string` | Player's name as the play-by-play carries it (the first non-null name seen for him in the game). |
| `position_group` | `string` | Position group (QB, RB, WR, TE, OL, DL, LB, DB, ST) from the play participants' ESPN position ids; null for every row before 2014, when the feed starts carrying participant positions, and when no participant row carried one. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvPositionGroupTackles`

Release: [espn_nfl_adv_position_group_tackles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_position_group_tackles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_position_group_tackles/adv_position_group_tackles_{season}.parquet`

:::caution[Coverage]
One row per (game, defense, position group): the tackles section summed by position group (position_group_tackles in sdv-py's football.usage_box.create_usage_box), from ESPN play participants, which the NFL feed carries from 2014. Tacklers without a position group are left out, team totals included. Published 2014-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2014); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvPositionGroupTackles({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_position_group_tackles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvPositionGroupTacklesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `def_pos_team_id` | `string` | ESPN team id of the play's defense (Int64). The NFL build passes no game roster, so every tackle stays with the play's defense: a punt-coverage tackle, or an offensive player's tackle after a turnover, is listed under the opponent's id. |
| `def_pos_team` | `string` | Display name of the team in def_pos_team_id, resolved by the producer from the game header's competitors. |
| `position_group` | `string` | Position group (QB, RB, WR, TE, OL, DL, LB, DB, ST) of the tacklers, from the participants' ESPN position ids; tacklers with no position are left out. |
| `tackles` | `number \| bigint` | Solo tackles credited to the position group's players in the play participants, special-teams and penalty plays included. |
| `assists` | `number \| bigint` | Assisted tackles credited to the position group's players in the play participants. |
| `scrimmage_tackle_points` | `number` | The group's tackle points (1 per solo tackle, 0.5 per assist) on standing scrimmage snaps only (kickoff, punt and field-goal coverage and plays a penalty wiped out are left out); with no roster, a tackle after a turnover still counts here under the play's defense. tackle_share's numerator. |
| `tackle_points` | `number` | tackles plus 0.5 times assists, every credit. |
| `team_tackle_points` | `number` | tackle_points summed over every position group credited to the same defense in the game (tacklers without a group are not in it), special-teams tackles included. |
| `team_scrimmage_tackle_points` | `number` | scrimmage_tackle_points summed over every position group credited to the same defense in the game; tackle_share's denominator. |
| `tackle_share` | `number` | scrimmage_tackle_points / team_scrimmage_tackle_points, the group's share of its defense's scrimmage tackle points in the game; null when that total is 0. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvPositionGroupUsage`

Release: [espn_nfl_adv_position_group_usage](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_position_group_usage) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_position_group_usage/adv_position_group_usage_{season}.parquet`

:::caution[Coverage]
One row per (game, offense, position group): the player_usage counts summed by position group, the position_group_usage section of sdv-py's football.usage_box.create_usage_box. Groups come from ESPN play participants' position ids, which the NFL feed carries from 2014, so the asset starts in 2014. Team denominators (team_*) count every standing scrimmage play of the offense. Published 2014-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2014); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvPositionGroupUsage({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_position_group_usage(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvPositionGroupUsageRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `position_group` | `string` | Position group (QB, RB, WR, TE, OL, DL, LB, DB, ST) resolved from the play participants' ESPN position ids; plays whose player has no position are left out of every row. |
| `rushes` | `number \| bigint` | Rushing attempts on which the position group was the rusher in the game, on standing scrimmage plays (plays a penalty nullified are excluded). |
| `targets` | `number \| bigint` | Pass targets on which the position group was the receiver, complete or not, on standing scrimmage plays. |
| `receptions` | `number \| bigint` | Targets the position group caught (completed passes). |
| `touches` | `number \| bigint` | Rushes plus receptions. |
| `opportunities` | `number \| bigint` | Rushes plus targets; the denominator of the per-opportunity rates. |
| `rush_yards` | `number` | Yards gained on the position group's rushes (yds_rushed, falling back to the play's statYardage). |
| `receiving_yards` | `number` | Yards gained on the position group's receptions (yds_receiving, falling back to statYardage); an incomplete target adds 0. |
| `first_downs` | `number \| bigint` | Rushes and targets of the position group that created a first down (first_down_created); every touchdown run or catch is one. |
| `touchdowns` | `number \| bigint` | Rushes and targets of the position group that scored an offensive touchdown (defensive return scores excluded). |
| `fd_or_td` | `number \| bigint` | Rushes and targets of the position group that produced a first down or an offensive touchdown, a play counting once when both apply. |
| `explosive_plays` | `number \| bigint` | Rushes and targets of the position group flagged EPA_explosive (a pass with EPA of 2.4 or more, a rush with 1.8 or more). |
| `successful_plays` | `number \| bigint` | Rushes and targets of the position group with positive EPA (EPA_success). |
| `epa` | `number` | Play EPA summed over the position group's rushes and targets (a play with no EPA adds 0). |
| `rush_epa` | `number` | Play EPA summed over the position group's rushes, the rush part of epa. |
| `target_epa` | `number` | Play EPA summed over the position group's targets, the target part of epa. |
| `rz_rushes` | `number \| bigint` | Rushes by the position group snapped in the red zone (20 or fewer yards to the end zone). |
| `rz_targets` | `number \| bigint` | Targets of the position group snapped in the red zone. |
| `rz_touches` | `number \| bigint` | Touches (rushes plus receptions) by the position group snapped in the red zone. |
| `rz_touchdowns` | `number \| bigint` | Red-zone rushes and targets of the position group that scored an offensive touchdown. |
| `air_yards` | `unknown` | Air yards summed over the position group's targets, the numerator of adot. Null on every row: the NFL play-by-play charts air yards on completions only, so a per-target depth would really be air yards per reception and the producer leaves it empty. |
| `air_yards_targets` | `unknown` | The position group's targets that carry air yards, the denominator of adot. Null on every row: the NFL play-by-play charts air yards on completions only, so a per-target depth would really be air yards per reception and the producer leaves it empty. |
| `so_rushes` | `number \| bigint` | Rushes by the position group snapped in scoring-opportunity territory (40 or fewer yards to the end zone). |
| `so_targets` | `number \| bigint` | Targets of the position group snapped in scoring-opportunity territory. |
| `so_touches` | `number \| bigint` | Touches by the position group snapped in scoring-opportunity territory. |
| `so_touchdowns` | `number \| bigint` | Scoring-opportunity rushes and targets of the position group that scored an offensive touchdown. |
| `third_down_opportunities` | `number \| bigint` | Rushes and targets of the position group on third down. |
| `third_down_conversions` | `number \| bigint` | Third-down rushes and targets of the position group that converted (a first down or an offensive touchdown). |
| `third_down_expected` | `number` | Expected third-down conversions: sdv-py's bundled NFL third-down conversion curve (rate by yards to go, 1 to 25+) summed over the third-down opportunities; null with no third-down opportunity. One curve for seasons up to 2014, another from 2015. |
| `fd_td_rate` | `number` | fd_or_td / opportunities, the share of opportunities producing a first down or offensive touchdown; null with no opportunities. |
| `explosive_rate` | `number` | explosive_plays / opportunities; null with no opportunities. |
| `success_rate` | `number` | successful_plays / opportunities; null with no opportunities. |
| `epa_per_opportunity` | `number` | epa / opportunities; null with no opportunities. |
| `epa_per_rush` | `number` | rush_epa / rushes; null with no rushes. |
| `epa_per_target` | `number` | target_epa / targets; null with no targets. It counts only targets with a named receiver whose player has a position group, so it can run above a rate over all of the team's targets. |
| `adot` | `unknown` | Average depth of target: air_yards / air_yards_targets. Null on every row: the NFL play-by-play charts air yards on completions only, so a per-target depth would really be air yards per reception and the producer leaves it empty. |
| `rz_touchdown_rate` | `number` | rz_touchdowns / rz_touches; null with no red-zone touches. |
| `so_touchdown_rate` | `number` | so_touchdowns / so_touches; null with no scoring-opportunity touches. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities; null with no third-down opportunity. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected, conversions above the distance-adjusted expectation; null with no third-down opportunity. |
| `team_targets` | `number \| bigint` | The offense's targets in the game, every standing scrimmage target whether or not a receiver was named; the denominator of target_share. |
| `team_first_downs` | `number \| bigint` | The offense's first downs created on standing scrimmage plays in the game; the denominator of first_down_share. |
| `team_touches` | `number \| bigint` | The offense's rushes plus completions in the game; the denominator of touch_share. |
| `team_rz_touches` | `number \| bigint` | The offense's red-zone rushes plus completions in the game (standing scrimmage plays snapped 20 or fewer yards from the end zone), whether or not a player was named; the denominator of rz_touch_share. |
| `team_rz_targets` | `number \| bigint` | The offense's red-zone targets in the game (standing scrimmage plays snapped 20 or fewer yards from the end zone), whether or not a receiver was named; the denominator of rz_target_share. |
| `target_share` | `number` | targets / team_targets, the position group's share of the team's targets in the game. |
| `first_down_share` | `number` | first_downs / team_first_downs, the position group's share of the team's first downs in the game. |
| `touch_share` | `number` | touches / team_touches, the position group's share of the team's touches in the game. |
| `rz_touch_share` | `number` | rz_touches / team_rz_touches, the position group's share of the team's red-zone touches in the game; null when the team had none. |
| `rz_target_share` | `number` | rz_targets / team_rz_targets, the position group's share of the team's red-zone targets in the game; null when the team had none. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvReceiving`

Release: [espn_nfl_adv_receiving](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_receiving) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_receiving/adv_receiving_{season}.parquet`

:::caution[Coverage]
One row per (game, offense, receiver name): the receiver section of sdv-py's NFLPlayProcess.create_box_score over scrimmage pass plays, plus, when the team had such plays, one row per team with a null receiver_player_name that collects its pass plays naming no receiver (sacks, throwaways, unattributed targets). The air-yards columns are null before 2025. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005); Fum and Fum_Lost are 0 in 2002-2004); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvReceiving({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_receiving(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvReceivingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `receiver_player_name` | `string` | Name of the targeted receiver (an intercepted pass credits its intended receiver); null on the team's row of pass plays that name no receiver. |
| `Rec` | `number \| bigint` | Receptions: completions on plays where this player was the receiver. |
| `Tar` | `number \| bigint` | Targets: pass plays flagged as a target with this player as the receiver. |
| `Yds` | `number` | Receiving yards (yds_receiving on his plays, less yardage he lateraled away, plus yards he gained after receiving a lateral). |
| `Rec_TD` | `number \| bigint` | Passing touchdowns on plays where this player was the receiver. Null on a row created only by lateral yardage (Rec and Tar 0). |
| `YPT` | `number` | Mean receiving yardage over the scrimmage pass plays on which he was the receiver (incompletions count 0); close to, but not exactly, Yds / Tar. |
| `EPA` | `number` | Play EPA summed over the pass plays on which he was the receiver. |
| `EPA_per_Play` | `number` | Mean play EPA over the pass plays on which he was the receiver. |
| `WPA` | `number` | Win probability added (0-to-1 scale) summed over his pass plays, rounded to 2 decimals. |
| `SR` | `number` | Success rate: share of his pass plays with positive EPA. |
| `Fum` | `number \| bigint` | His pass plays whose standing text mentions a fumble, interceptions excluded; a play-level flag, not a fumble charged to him. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `Fum_Lost` | `number \| bigint` | His pass plays with a fumble and a change of possession, interceptions excluded. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `AirYds` | `number \| bigint` | Air yards summed over his targets that carry them; null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). Equal to CompAirYds wherever both are present. |
| `aDOT` | `number` | Mean air yards over his targets that carry air yards, rounded to 2 decimals: per charted reception, not per target; null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). |
| `CompAirYds` | `number \| bigint` | Air yards on his completed targets only; identical to AirYds, since only completions carry air yards; null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). |
| `YAC` | `number \| bigint` | Yards after catch summed over his charted receptions; null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). |
| `AirYdsPct` | `number` | CompAirYds divided by his summed yds_receiving, rounded to 2 decimals: a share, not a 0-100 percentage, that can be negative or far above 1 on small yardage (-24 to 19 in 2026); null on every row before 2025 (from ESPN's yardsAfterCatch field, published from 2025 and used here only on completions). |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvRushing`

Release: [espn_nfl_adv_rushing](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_rushing) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_rushing/adv_rushing_{season}.parquet`

:::caution[Coverage]
One row per (game, offense, ball carrier name): the rusher section of sdv-py's NFLPlayProcess.create_box_score. Car, Yds, Rush_TD and YPC follow ESPN's box and nflverse, so a kneel-down is the kneeler's carry; the EPA, WPA, SR and fumble columns use designed scrimmage rushes only, and a sack stays a pass play. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005); Fum and Fum_Lost are 0 in 2002-2004); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvRushing({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_rushing(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvRushingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `rusher_player_name` | `string` | Ball carrier's name; each rusher id gets one spelling per game (his most common across his passer, rusher and receiver roles). |
| `Car` | `number \| bigint` | Carries: scrimmage rushes plus kneel-downs credited to this ball carrier. |
| `Yds` | `number` | Rushing yards (yds_rushed) on his Car carries, kneel-downs included. |
| `Rush_TD` | `number \| bigint` | Rushing touchdowns scored by this ball carrier. |
| `YPC` | `number` | Yards per carry, Yds / Car. |
| `EPA` | `number` | Play EPA summed over his designed scrimmage rushes (kneel-downs excluded). |
| `EPA_per_Play` | `number` | Mean play EPA over his designed scrimmage rushes; null for a kneel-only line. |
| `WPA` | `number` | Win probability added (0-to-1 scale) summed over his designed rushes, rounded to 2 decimals. |
| `SR` | `number` | Success rate: share of his designed rushes with positive EPA; null for a kneel-only line. |
| `Fum` | `number \| bigint` | His designed rushes whose standing text mentions a fumble; a play-level flag, not a fumble charged to him. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `Fum_Lost` | `number \| bigint` | His designed rushes with a fumble and a change of possession. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvSituational`

Release: [espn_nfl_adv_situational](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_situational) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_situational/adv_situational_{season}.parquet`

:::caution[Coverage]
One row per (game, offense): the situational section of sdv-py's NFLPlayProcess.create_box_score, splitting the offense's scrimmage plays (no special teams, kneel-downs or plays typed Penalty) by down, red zone, pass / rush and the middle eight. Success means EPA above 0, the EPA_success* columns are play counts, and a split column is null when the offense ran no play in that split. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005)); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvSituational({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_situational(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvSituationalRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `EPA_success` | `number \| bigint` | Successful scrimmage plays (EPA above 0) the offense ran. Despite the EPA_ prefix this is a play count, not an EPA total. |
| `EPA_success_rate` | `number` | Success rate: share of the offense's scrimmage plays with positive EPA. |
| `EPA_success_pass` | `number \| bigint` | Successful scrimmage pass plays (sacks included as pass plays); a play count. |
| `EPA_success_pass_rate` | `number` | Success rate on scrimmage pass plays. |
| `EPA_success_rush` | `number \| bigint` | Successful scrimmage rush plays; a play count. |
| `EPA_success_rush_rate` | `number` | Success rate on scrimmage rush plays. |
| `EPA_success_rz` | `number \| bigint` | Successful scrimmage plays snapped in the red zone (20 or fewer yards to the end zone); a play count. Null when the offense ran no red-zone play in the game. |
| `EPA_success_rate_rz` | `number` | Success rate on red-zone scrimmage plays; null when the offense ran none. |
| `EPA_success_third` | `number \| bigint` | Successful third-down scrimmage plays; a play count. |
| `EPA_success_rate_third` | `number` | Success rate on third-down scrimmage plays. |
| `EPA_success_early_down` | `number \| bigint` | Successful scrimmage plays on first and second down (early downs); a play count. |
| `EPA_success_early_down_rate` | `number` | Success rate on early-down scrimmage plays. |
| `early_downs` | `number \| bigint` | Scrimmage plays the offense ran on first and second down. |
| `early_down_pass_rate` | `number` | Share of early-down scrimmage plays that were pass plays. |
| `early_down_rush_rate` | `number` | Share of early-down scrimmage plays that were rush plays. |
| `EPA_early_down` | `number` | Play EPA summed over early-down scrimmage plays. |
| `EPA_early_down_per_play` | `number` | Mean play EPA on early-down scrimmage plays. |
| `early_down_first_down` | `number \| bigint` | Early-down scrimmage plays that created a first down. |
| `early_down_first_down_rate` | `number` | Share of early-down scrimmage plays that created a first down. |
| `early_down_pass` | `number \| bigint` | Early-down scrimmage pass plays. Null when the offense threw none on early downs. |
| `EPA_early_down_pass` | `number` | Play EPA summed over early-down pass plays. |
| `EPA_early_down_pass_per_play` | `number` | Mean play EPA on early-down pass plays. |
| `EPA_success_early_down_pass` | `number \| bigint` | Successful early-down pass plays; a play count. |
| `EPA_success_early_down_pass_rate` | `number` | Success rate on early-down pass plays. |
| `early_down_rush` | `number \| bigint` | Early-down scrimmage rush plays. Null when the offense ran none on early downs. |
| `EPA_early_down_rush` | `number` | Play EPA summed over early-down rush plays. |
| `EPA_early_down_rush_per_play` | `number` | Mean play EPA on early-down rush plays. |
| `EPA_success_early_down_rush` | `number \| bigint` | Successful early-down rush plays; a play count. |
| `EPA_success_early_down_rush_rate` | `number` | Success rate on early-down rush plays. |
| `middle_8` | `number \| bigint` | Scrimmage plays the offense ran in the middle eight: the last four minutes of the first half and the first four of the second (2040 to 1560 game seconds remaining). Null when it ran none. |
| `middle_8_pass_rate` | `number` | Share of middle-eight scrimmage plays that were pass plays. |
| `middle_8_rush_rate` | `number` | Share of middle-eight scrimmage plays that were rush plays. |
| `EPA_middle_8` | `number` | Play EPA summed over middle-eight scrimmage plays. |
| `EPA_middle_8_per_play` | `number` | Mean play EPA on middle-eight scrimmage plays. |
| `EPA_middle_8_success` | `number \| bigint` | Successful middle-eight scrimmage plays; a play count. |
| `EPA_middle_8_success_rate` | `number` | Success rate on middle-eight scrimmage plays. |
| `middle_8_pass` | `number \| bigint` | Middle-eight scrimmage pass plays. Null when the offense threw none in the middle eight. |
| `EPA_middle_8_pass` | `number` | Play EPA summed over middle-eight pass plays. |
| `EPA_middle_8_pass_per_play` | `number` | Mean play EPA on middle-eight pass plays. |
| `EPA_middle_8_success_pass` | `number \| bigint` | Successful middle-eight pass plays; a play count. |
| `EPA_middle_8_success_pass_rate` | `number` | Success rate on middle-eight pass plays. |
| `middle_8_rush` | `number \| bigint` | Middle-eight scrimmage rush plays. Null when the offense ran none in the middle eight. |
| `EPA_middle_8_rush` | `number` | Play EPA summed over middle-eight rush plays. |
| `EPA_middle_8_rush_per_play` | `number` | Mean play EPA on middle-eight rush plays. |
| `EPA_middle_8_success_rush` | `number \| bigint` | Successful middle-eight rush plays; a play count. |
| `EPA_middle_8_success_rush_rate` | `number` | Success rate on middle-eight rush plays. |
| `EPA_success_late_down` | `number \| bigint` | Successful scrimmage plays on third and fourth down (late downs); a play count. |
| `EPA_success_late_down_pass` | `number \| bigint` | Successful late-down pass plays; a play count. |
| `EPA_success_late_down_rush` | `number \| bigint` | Successful late-down rush plays; a play count. |
| `late_downs` | `number \| bigint` | Scrimmage plays the offense ran on third and fourth down. |
| `late_down_pass` | `number \| bigint` | Late-down scrimmage pass plays. |
| `late_down_rush` | `number \| bigint` | Late-down scrimmage rush plays. |
| `EPA_late_down` | `number` | Play EPA summed over late-down scrimmage plays. |
| `EPA_late_down_per_play` | `number` | Mean play EPA on late-down scrimmage plays. |
| `EPA_success_late_down_rate` | `number` | Success rate on late-down scrimmage plays. |
| `EPA_success_late_down_pass_rate` | `number` | EPA_success_late_down_pass / late_down_pass, the success rate on late-down passes; null when the offense threw none. |
| `EPA_success_late_down_rush_rate` | `number` | EPA_success_late_down_rush / late_down_rush, the success rate on late-down rushes; null when the offense ran none. |
| `late_down_pass_rate` | `number` | Share of late-down scrimmage plays that were pass plays. |
| `late_down_rush_rate` | `number` | Share of late-down scrimmage plays that were rush plays. |
| `EPA_success_standard_down` | `number \| bigint` | Successful scrimmage plays on standard downs (first down; second and under 8; third or fourth and under 5); a play count. |
| `EPA_success_standard_down_rate` | `number` | Success rate on standard-down scrimmage plays. |
| `EPA_standard_down` | `number` | Play EPA summed over standard-down scrimmage plays. |
| `EPA_standard_down_per_play` | `number` | Mean play EPA on standard-down scrimmage plays. |
| `standard_downs` | `number \| bigint` | Standard-down scrimmage plays (first down; second and under 8; third or fourth and under 5). |
| `EPA_success_passing_down` | `number \| bigint` | Successful scrimmage plays on passing downs (second and 8 or more; third or fourth and 5 or more); a play count. |
| `EPA_success_passing_down_rate` | `number` | Success rate on passing-down scrimmage plays. |
| `EPA_passing_down` | `number` | Play EPA summed over passing-down scrimmage plays. |
| `EPA_passing_down_per_play` | `number` | Mean play EPA on passing-down scrimmage plays. |
| `passing_downs` | `number \| bigint` | Passing-down scrimmage plays (second and 8 or more; third or fourth and 5 or more). |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvSpecialists`

Release: [espn_nfl_adv_specialists](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_specialists) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_specialists/adv_specialists_{season}.parquet`

:::caution[Coverage]
One row per (game, team, player name): per-player kicking, punting and return counts from sdv-py's football.box.build_specialists_box, field goals and punts credited to the kicking team and returns to the returning team. Players are keyed by name (no player id); the load_nfl_adv_st_* tables carry id-keyed special-teams detail. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005); punts_yards is 0 in 2002-2004); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvSpecialists({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_specialists(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvSpecialistsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the team credited (Int64): the kicking team for field goals and punts, the returning team for kickoff and punt returns. |
| `pos_team` | `string` | Display name of the team in pos_team_id, resolved by the producer from the game header's competitors. |
| `player_name` | `string` | Kicker's, punter's or returner's name as the play text carries it; the row key, since the table has no player id. |
| `field_goals` | `number \| bigint` | Plays naming the player as the field-goal kicker. Null on every row of a game in which no player had one; 0 for a player without one when someone else in that game did. |
| `field_goals_yards` | `number \| bigint` | Field-goal distances (yds_fg) summed over those plays. Null on every row of a game in which no player had one; 0 for a player without one when someone else in that game did. |
| `punts` | `number \| bigint` | Plays naming the player as the punter. |
| `punts_yards` | `number \| bigint` | Gross punt distance (yds_punted) summed over those punts. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `kick_returns` | `number \| bigint` | Plays naming the player as the kickoff returner. |
| `kick_returns_yards` | `number \| bigint` | Kickoff return yards (yds_kickoff_return) summed over those plays. |
| `punt_returns` | `number \| bigint` | Plays naming the player as the punt returner. Null on every row of a game in which no player had one; 0 for a player without one when someone else in that game did. |
| `punt_returns_yards` | `number \| bigint` | Punt return yards (yds_punt_return) summed over those plays. Null on every row of a game in which no player had one; 0 for a player without one when someone else in that game did. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvStBlocks`

Release: [espn_nfl_adv_st_blocks](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_blocks) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_st_blocks/adv_st_blocks_{season}.parquet`

:::caution[Coverage]
One row per (game, blocking team, player) for every named punt or field-goal block: the st_blocks section of sdv-py's football.usage_box.create_usage_box. A game with no named block has no row, so a season holds a few dozen rows. player_id is cast to Int64. Published 2005-2026 (no 2002-2004 asset); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2005); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvStBlocks({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_st_blocks(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvStBlocksRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `def_pos_team_id` | `string` | ESPN team id of the team that made the block (Int64): the punt's return team for a punt block, the play's defense for a field-goal block. |
| `def_pos_team` | `string` | Display name of the team in def_pos_team_id, resolved by the producer from the game header's competitors. |
| `player_id` | `string` | ESPN athlete id of the blocker, cast to Int64 by the loader (published as a numeric String); null when the play named him without an id, the row then keyed on the name. |
| `player_name` | `string` | Blocker's name as the play carries it (abbreviated text names such as "G.Rousseau" are common). |
| `punt_blocks` | `number \| bigint` | Punts the player blocked in the game (credited as the punt-block player). |
| `fg_blocks` | `number \| bigint` | Field-goal attempts the player blocked in the game (credited as the field-goal-block player). |
| `blocks` | `number \| bigint` | punt_blocks plus fg_blocks. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvStKickers`

Release: [espn_nfl_adv_st_kickers](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_kickers) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_st_kickers/adv_st_kickers_{season}.parquet`

:::caution[Coverage]
One row per (game, kicking team, kicker): the st_kickers section of sdv-py's football.usage_box.create_usage_box over the kickoffs, field goals and extra points that stood; a kicker's plays merge into one row when his id or name matches across them. player_id is cast to Int64. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005)); 2002-2004 lack kickoff yardage, blocked kicks and extra points (kickoff touchbacks and returns allowed are filled), and about a quarter of their rows have no player_id; those carry a team abbreviation or city in player_name (e.g. "SF", "Chicago"). A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvStKickers({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_st_kickers(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvStKickersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the kicking team, the kicker's own team (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id, resolved by the producer from the game header's competitors. |
| `player_id` | `string` | ESPN athlete id of the kicker, cast to Int64 by the loader (published as a numeric String); null when every play named him without an id (abbreviated text names such as "C.Boswell"; about a quarter of 2002-2004 rows, 7-15% from 2014), the row then keyed on the name. |
| `player_name` | `string` | Kicker's name as the plays carry it, full or abbreviated (e.g. "J.Karty"). |
| `kickoffs` | `number \| bigint` | Kickoffs by the kicker that stood. |
| `kickoff_yards` | `number` | Kickoff distance (yds_kickoff) summed over those kickoffs. 0 or null on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `kickoff_touchbacks` | `number \| bigint` | Kickoffs that resulted in a touchback. |
| `kickoff_onside` | `number \| bigint` | Onside kicks attempted by the kicker. 0 or null on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `kickoff_out_of_bounds` | `number \| bigint` | Kickoffs that went out of bounds. 0 or null on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `kickoff_returns_allowed` | `number \| bigint` | Kickoffs that were returned: not a touchback, onside kick, out of bounds or fair catch, and with a named returner. |
| `kickoff_return_yards_allowed` | `number` | Return yards on the returned kickoffs. 0 or null on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `kickoff_return_tds_allowed` | `number \| bigint` | Returned kickoffs taken back for a touchdown; 0 or null on every 2002-2004 row, and 0 on every row of 2016 and 2019-2022 although the NFL had kickoff-return touchdowns then, so those seasons undercount them. |
| `kickoff_epa` | `number` | Play EPA summed over the kickoffs from the kicking side (the play EPA negated, since the receiving team is the possession team on a kickoff). |
| `fg_attempts` | `number \| bigint` | Field-goal attempts by the kicker that stood. |
| `fg_made` | `number \| bigint` | Field goals made by the kicker. |
| `fg_long` | `number` | Longest field goal made in the game, in yards (yds_fg); null when he made none. |
| `fg_blocked` | `number \| bigint` | Field-goal attempts that were blocked (a blocker is named or the result says blocked). Null on every kicker row of a game with no field-goal attempt. 0 or null on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `fg_0_39_attempts` | `number \| bigint` | Field-goal attempts from under 40 yards. Null on every kicker row of a game with no field-goal attempt. |
| `fg_0_39_made` | `number \| bigint` | Field goals made from under 40 yards. Null on every kicker row of a game with no field-goal attempt. |
| `fg_40_49_attempts` | `number \| bigint` | Field-goal attempts from 40 to 49 yards. Null on every kicker row of a game with no field-goal attempt. |
| `fg_40_49_made` | `number \| bigint` | Field goals made from 40 to 49 yards. Null on every kicker row of a game with no field-goal attempt. |
| `fg_50_plus_attempts` | `number \| bigint` | Field-goal attempts from 50 yards or more. Null on every kicker row of a game with no field-goal attempt. |
| `fg_50_plus_made` | `number \| bigint` | Field goals made from 50 yards or more. Null on every kicker row of a game with no field-goal attempt. |
| `fg_epa` | `number` | Play EPA summed over the kicker's field-goal attempts (the kicking team has possession). Null on every kicker row of a game with no field-goal attempt. |
| `xp_attempts` | `number \| bigint` | Extra-point kick attempts by the kicker that stood. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `xp_made` | `number \| bigint` | Extra-point kicks made by the kicker. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `kickoff_avg` | `number` | kickoff_yards / kickoffs; null with no kickoffs, and 0 in 2002-2004 where kickoff yardage is missing. |
| `kickoff_touchback_rate` | `number` | kickoff_touchbacks / kickoffs; null with no kickoffs. |
| `kickoff_return_avg_allowed` | `number` | kickoff_return_yards_allowed / kickoff_returns_allowed; null with no returns allowed, and 0 in 2002-2004 where return yardage is missing. |
| `fg_pct` | `number` | fg_made / fg_attempts as a 0-to-1 fraction; null with no attempts. |
| `xp_pct` | `number` | xp_made / xp_attempts as a 0-to-1 fraction; null with no attempts, so null on every 2002-2004 row. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvStPunters`

Release: [espn_nfl_adv_st_punters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_punters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_st_punters/adv_st_punters_{season}.parquet`

:::caution[Coverage]
One row per (game, punting team, punter): the st_punters section of sdv-py's football.usage_box.create_usage_box over the punts that stood; net punting is gross yards minus return yards minus 20 per touchback. player_id is cast to Int64. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005)); 2002-2004 carry punt counts, returns and EPA but no punt yardage or outcomes, so their gross and net columns read 0 or below. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvStPunters({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_st_punters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvStPuntersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the punting team, the punter's own team (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id, resolved by the producer from the game header's competitors. |
| `player_id` | `string` | ESPN athlete id of the punter, cast to Int64 by the loader (published as a numeric String); null when the plays named him without an id, the row then keyed on the name. |
| `player_name` | `string` | Punter's name as the plays carry it. |
| `punts` | `number \| bigint` | Punts by the punter that stood. |
| `punt_yards` | `number` | Gross punt distance (yds_punted) summed over the punts. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_long` | `number` | Longest punt in the game, in yards; 0 or null on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_touchbacks` | `number \| bigint` | Punts that resulted in a touchback. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_inside_20` | `number \| bigint` | Punts that landed inside the receiving team's 20: yards to the end zone at the snap minus punt distance between 0 and 20, touchbacks excluded. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_fair_catches` | `number \| bigint` | Punts that were fair caught. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_downed` | `number \| bigint` | Punts downed by the coverage team. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_out_of_bounds` | `number \| bigint` | Punts that went out of bounds. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_blocked` | `number \| bigint` | Punts by the punter that were blocked. |
| `punt_returns_allowed` | `number \| bigint` | Punts that were returned: not a touchback, fair catch, downed, out of bounds or blocked, and with a named returner. |
| `punt_return_yards_allowed` | `number` | Return yards on the returned punts. |
| `punt_return_tds_allowed` | `number \| bigint` | Returned punts taken back for a touchdown; 0 on every row of 2015-2017 and 2020-2021 although the NFL had punt-return touchdowns then, so those seasons undercount them. |
| `punt_epa` | `number` | Play EPA summed over the punts (the punting team is the possession team on a punt, so this reads from the punter's side). |
| `punt_avg` | `number` | punt_yards / punts, the gross punting average; null with no punts. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_net_yards` | `number` | punt_yards minus punt_return_yards_allowed minus 20 yards per touchback; 0 or negative in 2002-2004, where gross yardage is missing. |
| `punt_net_avg` | `number` | punt_net_yards / punts, the net punting average; null with no punts, and 0 or negative in 2002-2004. |
| `punt_inside_20_rate` | `number` | punt_inside_20 / punts; null with no punts. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_return_avg_allowed` | `number` | punt_return_yards_allowed / punt_returns_allowed; null with no returns allowed. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvStReturners`

Release: [espn_nfl_adv_st_returners](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_returners) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_st_returners/adv_st_returners_{season}.parquet`

:::caution[Coverage]
One row per (game, returning team, returner): the st_returners section of sdv-py's football.usage_box.create_usage_box; a return counts when the kick stood, was not a touchback, fair catch, out of bounds, onside, downed or blocked, and names a returner. player_id is cast to Int64. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005)); kick_return_tds is 0 on every row of 2016 and 2019-2022 and punt_return_tds on every row of 2015-2017 and 2020-2021, so those seasons undercount return touchdowns. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvStReturners({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_st_returners(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvStReturnersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the returning team, the returner's own team (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id, resolved by the producer from the game header's competitors. |
| `player_id` | `string` | ESPN athlete id of the returner, cast to Int64 by the loader (published as a numeric String); null when the plays named him without an id, the row then keyed on the name. |
| `player_name` | `string` | Returner's name as the plays carry it. |
| `kick_returns` | `number \| bigint` | Kickoff returns by the returner (kickoffs that were not a touchback, onside kick, out of bounds or fair catch). |
| `kick_return_yards` | `number` | Kickoff return yards (yds_kickoff_return) summed over the returns. |
| `kick_return_long` | `number` | Longest kickoff return in the game, in yards; null when he had no kickoff return. |
| `kick_return_tds` | `number \| bigint` | Kickoff returns that scored a touchdown; 0 on every row of 2016 and 2019-2022 although the NFL had kickoff-return touchdowns then, so those seasons undercount them. |
| `kick_return_epa` | `number` | Play EPA summed over the kickoff returns (the returning team is the possession team on a kickoff, so this reads from the returner's side). |
| `punt_returns` | `number \| bigint` | Punt returns by the returner (punts that were not a touchback, fair catch, downed, out of bounds or blocked). |
| `punt_return_yards` | `number` | Punt return yards (yds_punt_return) summed over the returns. |
| `punt_return_long` | `number` | Longest punt return in the game, in yards; null when he had no punt return. |
| `punt_return_tds` | `number \| bigint` | Punt returns that scored a touchdown. Null on every returner row of a game with no returned punt; 0 on every row of 2015-2017 and 2020-2021 although the NFL had punt-return touchdowns then, so those seasons undercount them. |
| `punt_return_epa` | `number` | Play EPA summed over the punt returns, negated so it reads from the return team's side (the punting team is the possession team on a punt). Null on every returner row of a game with no returned punt. |
| `kick_return_avg` | `number` | kick_return_yards / kick_returns; null with no kickoff returns. |
| `punt_return_avg` | `number` | punt_return_yards / punt_returns; null with no punt returns. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvStTeam`

Release: [espn_nfl_adv_st_team](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_st_team) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_st_team/adv_st_team_{season}.parquet`

:::caution[Coverage]
One row per (game, team): the st_team section of sdv-py's football.usage_box.create_usage_box, the team's own kicking, punting and returns plus the coverage and blocks against it, over special-teams plays that stood. The *_blocks_by pair is null on both rows of a game with no blocked punt or field goal. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005); punt yardage, punt touchbacks and field-goal blocks are 0 in 2002-2004); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvStTeam({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_st_team(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvStTeamRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the team the row describes (its own kicking, punting and returns, plus what it allowed) (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id, resolved by the producer from the game header's competitors. |
| `kickoffs` | `number \| bigint` | Kickoffs by the team that stood. |
| `kickoff_touchbacks` | `number \| bigint` | The team's kickoffs that resulted in a touchback. |
| `kickoff_returns_allowed` | `number \| bigint` | The team's kickoffs that were returned: not a touchback, onside kick, out of bounds or fair catch, and with a named returner. |
| `kickoff_return_yards_allowed` | `number` | Return yards allowed on the team's returned kickoffs. |
| `kickoff_return_tds_allowed` | `number \| bigint` | The team's kickoffs returned for a touchdown; 0 on every row of 2016 and 2019-2022 although the NFL had kickoff-return touchdowns then, so those seasons undercount them. |
| `kickoff_epa` | `number` | Play EPA summed over the team's kickoffs from the kicking side (the play EPA negated, since the receiving team is the possession team on a kickoff). |
| `kick_returns` | `number \| bigint` | Kickoffs the team returned (the opponent's kickoff_returns_allowed). |
| `kick_return_yards` | `number` | Kickoff return yards (yds_kickoff_return) summed over the team's returns. |
| `kick_return_tds` | `number \| bigint` | The team's kickoff returns that scored a touchdown; 0 on every row of 2016 and 2019-2022 although the NFL had kickoff-return touchdowns then, so those seasons undercount them. |
| `kick_return_epa` | `number` | Play EPA summed over the team's kickoff returns (the returning team is the possession team on a kickoff). |
| `punts` | `number \| bigint` | Punts by the team that stood. |
| `punt_yards` | `number` | Gross punt distance (yds_punted) summed over the team's punts. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punt_touchbacks` | `number \| bigint` | The team's punts that resulted in a touchback. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `punts_blocked` | `number \| bigint` | The team's punts that were blocked. |
| `punt_returns_allowed` | `number \| bigint` | The team's punts that were returned: not a touchback, fair catch, downed, out of bounds or blocked, and with a named returner. |
| `punt_return_yards_allowed` | `number` | Return yards allowed on the team's returned punts. |
| `punt_return_tds_allowed` | `number \| bigint` | The team's punts returned for a touchdown; 0 on every row of 2015-2017 and 2020-2021 although the NFL had punt-return touchdowns then, so those seasons undercount them. |
| `punt_epa` | `number` | Play EPA summed over the team's punts (the punting team is the possession team on a punt). |
| `punt_returns` | `number \| bigint` | Punts the team returned. |
| `punt_return_yards` | `number` | Punt return yards (yds_punt_return) summed over the team's returns. |
| `punt_return_tds` | `number \| bigint` | The team's punt returns that scored a touchdown. Null on both rows of a game with no returned punt; 0 on every row of 2015-2017 and 2020-2021 although the NFL had punt-return touchdowns then, so those seasons undercount them. |
| `punt_return_epa` | `number` | Play EPA summed over the team's punt returns, negated so it reads from the return team's side. Null on both rows of a game with no returned punt. |
| `fg_attempts` | `number \| bigint` | The team's field-goal attempts that stood. |
| `fg_made` | `number \| bigint` | The team's field goals made. |
| `fgs_blocked` | `number \| bigint` | The team's field-goal attempts that were blocked. Null on both rows of a game with no field-goal attempt; 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `fg_epa` | `number` | Play EPA summed over the team's field-goal attempts. Null on both rows of a game with no field-goal attempt. |
| `punt_net_yards` | `number` | punt_yards minus punt_return_yards_allowed minus 20 yards per touchback; 0 or negative in 2002-2004, where gross yardage is missing. |
| `kickoff_touchback_rate` | `number` | kickoff_touchbacks / kickoffs; null with no kickoffs. |
| `kickoff_return_avg_allowed` | `number` | kickoff_return_yards_allowed / kickoff_returns_allowed; null with no returns allowed. |
| `punt_net_avg` | `number` | punt_net_yards / punts, the net punting average; null with no punts. |
| `punt_return_avg_allowed` | `number` | punt_return_yards_allowed / punt_returns_allowed; null with no returns allowed. |
| `kick_return_avg` | `number` | kick_return_yards / kick_returns; null with no kickoff returns. |
| `punt_return_avg` | `number` | punt_return_yards / punt_returns; null with no punt returns. |
| `fg_pct` | `number` | fg_made / fg_attempts as a 0-to-1 fraction; null with no attempts. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |
| `punt_blocks_by` | `number \| bigint` | Opponent punts the team blocked. Null on both rows of a game with no blocked punt or field goal. |
| `fg_blocks_by` | `number \| bigint` | Opponent field-goal attempts the team blocked. Null on both rows of a game with no blocked punt or field goal; 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |

## `loadNflAdvTackles`

Release: [espn_nfl_adv_tackles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_tackles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_tackles/adv_tackles_{season}.parquet`

:::caution[Coverage]
One row per (game, defense, tackler): the tackles section of sdv-py's football.usage_box.create_usage_box, from ESPN play participants (tackler / assist ids), which the NFL feed carries from 2014. The build passes no game roster, so a tackle is credited to the play's defense even when the tackler played for the other side. player_id is cast to Int64. Published 2014-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2014); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvTackles({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_tackles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvTacklesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `def_pos_team_id` | `string` | ESPN team id of the play's defense (Int64). The NFL build passes no game roster, so every tackle stays with the play's defense: a punt-coverage tackle, or an offensive player's tackle after a turnover, is listed under the opponent's id. |
| `def_pos_team` | `string` | Display name of the team in def_pos_team_id, resolved by the producer from the game header's competitors. |
| `player_id` | `string` | ESPN athlete id of the tackler from the play participants' tackler / assist lists, cast to Int64 by the loader (published as a numeric String). |
| `tackles` | `number \| bigint` | Solo tackles credited to the player in the play participants (tackler_player_ids), special-teams and penalty plays included. |
| `assists` | `number \| bigint` | Assisted tackles credited to the player in the play participants (assisted_by_player_ids). |
| `scrimmage_tackle_points` | `number` | Tackle points (1 per solo tackle, 0.5 per assist) on standing scrimmage snaps only (kickoff, punt and field-goal coverage and plays a penalty wiped out are left out); with no roster, a tackle after a turnover still counts here under the play's defense. tackle_share's numerator. |
| `tackle_points` | `number` | tackles plus 0.5 times assists, every credit. |
| `team_tackle_points` | `number` | tackle_points summed over every player credited to the same defense in the game, special-teams tackles included. |
| `team_scrimmage_tackle_points` | `number` | scrimmage_tackle_points summed over every player credited to the same defense in the game; tackle_share's denominator. |
| `tackle_share` | `number` | scrimmage_tackle_points / team_scrimmage_tackle_points, the player's share of his defense's scrimmage tackle points in the game; null when that total is 0. |
| `player_name` | `string` | Tackler's name from the participant rows of the game; null when the participants carried no name for him. |
| `position_group` | `string` | Position group (QB, RB, WR, TE, OL, DL, LB, DB, ST) from the participants' ESPN position ids; null when no participant row in the game carried one. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvTeamUsage`

Release: [espn_nfl_adv_team_usage](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_team_usage) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_team_usage/adv_team_usage_{season}.parquet`

:::caution[Coverage]
One row per (game, offense): the team_usage section of sdv-py's football.usage_box.create_usage_box over the offense's standing scrimmage plays, with red-zone (20 or fewer yards to go) and scoring-opportunity (40 or fewer) efficiency; the load_nfl_usage_teams season table sums these rows. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005); the rz / so points columns are 0 in 2002-2004); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvTeamUsage({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_team_usage(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvTeamUsageRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the offense (possession team) the row describes (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id (e.g. "Kansas City Chiefs"), resolved by the producer from the game header's competitors. |
| `plays` | `number \| bigint` | Standing scrimmage plays the offense ran in the game (plays a penalty nullified are excluded). |
| `rushes` | `number \| bigint` | Rush plays among the standing scrimmage plays. |
| `targets` | `number \| bigint` | Pass plays with a targeted receiver (the target flag), named or not. |
| `completions` | `number \| bigint` | Completed passes among the standing scrimmage plays. |
| `touches` | `number \| bigint` | Standing scrimmage plays that were a rush or a completed pass, a play flagged as both counting once; the team_touches of the game's player rows. |
| `first_downs` | `number \| bigint` | Standing scrimmage plays that created a first down (first_down_created); every touchdown run or catch is one. |
| `touchdowns` | `number \| bigint` | Standing scrimmage plays that scored an offensive touchdown (defensive return scores excluded). |
| `explosive_plays` | `number \| bigint` | Plays flagged EPA_explosive: a pass with EPA of 2.4 or more, a rush with 1.8 or more. |
| `successful_plays` | `number \| bigint` | Plays with positive EPA (EPA_success). |
| `epa` | `number` | Play EPA summed over the standing scrimmage plays. |
| `third_down_opportunities` | `number \| bigint` | Standing third-down scrimmage plays with a known distance plus third-down kneels. Kneels count only as attempts and are excluded from expected conversions. |
| `third_down_conversions` | `number \| bigint` | Third-down plays that produced a first down or an offensive touchdown. |
| `third_down_expected` | `number` | Expected third-down conversions: sdv-py's bundled NFL third-down conversion curve (rate by yards to go, 1 to 25+) summed over the third-down plays. One curve for seasons up to 2014, another from 2015. |
| `rz_plays` | `number \| bigint` | Standing scrimmage plays snapped in the red zone (20 or fewer yards to the end zone). Null when the offense ran no red-zone play in the game. |
| `rz_successes` | `number \| bigint` | Red-zone plays with positive EPA. Null when the offense ran no red-zone play in the game. |
| `rz_epa` | `number` | Play EPA summed over the red-zone plays. Null when the offense ran no red-zone play in the game. |
| `rz_touchdowns` | `number \| bigint` | Red-zone plays that scored an offensive touchdown. Null when the offense ran no red-zone play in the game. |
| `rz_targets` | `number \| bigint` | Red-zone pass plays with a targeted receiver. Null when the offense ran no red-zone play in the game. |
| `rz_rushes` | `number \| bigint` | Red-zone rush plays. Null when the offense ran no red-zone play in the game. |
| `rz_touches` | `number \| bigint` | Red-zone rushes plus completions; the team_rz_touches of the game's player rows. 0, not null, when the offense ran no red-zone play in the game. |
| `rz_trips` | `number \| bigint` | Drives with at least one standing red-zone scrimmage play. Null when the offense ran no red-zone play in the game. |
| `rz_points` | `number` | Drive points (touchdown 7, field goal 3, from ESPN's drive result) summed over the drives that reached the red zone. Null when the offense ran no red-zone play in the game. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `rz_touchdown_rate` | `number` | rz_touchdowns / rz_trips, touchdowns per red-zone trip. Null when the offense ran no red-zone play in the game. |
| `rz_points_per_trip` | `number` | rz_points / rz_trips. Null when the offense ran no red-zone play in the game. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `rz_success_rate` | `number` | rz_successes / rz_plays. Null when the offense ran no red-zone play in the game. |
| `rz_epa_per_play` | `number` | rz_epa / rz_plays. Null when the offense ran no red-zone play in the game. |
| `so_plays` | `number \| bigint` | Standing scrimmage plays snapped in scoring-opportunity territory (40 or fewer yards to the end zone). Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_successes` | `number \| bigint` | Scoring-opportunity plays with positive EPA. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_epa` | `number` | Play EPA summed over the scoring-opportunity plays. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_touchdowns` | `number \| bigint` | Scoring-opportunity plays that scored an offensive touchdown. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_targets` | `number \| bigint` | Scoring-opportunity pass plays with a targeted receiver. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_rushes` | `number \| bigint` | Scoring-opportunity rush plays. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_touches` | `number \| bigint` | Scoring-opportunity rushes plus completions. 0, not null, when the offense ran no play in scoring-opportunity territory in the game. |
| `so_trips` | `number \| bigint` | Drives with at least one standing scrimmage play snapped at the opponent's 40 or closer. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_points` | `number` | Drive points (touchdown 7, field goal 3, from ESPN's drive result) summed over the drives that reached the opponent's 40. Null when the offense ran no play in scoring-opportunity territory in the game. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `so_touchdown_rate` | `number` | so_touchdowns / so_trips, touchdowns per scoring-opportunity trip. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_points_per_trip` | `number` | so_points / so_trips. Null when the offense ran no play in scoring-opportunity territory in the game. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `so_success_rate` | `number` | so_successes / so_plays. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `so_epa_per_play` | `number` | so_epa / so_plays. Null when the offense ran no play in scoring-opportunity territory in the game. |
| `success_rate` | `number` | successful_plays / plays, a 0-to-1 share; null with no plays. |
| `explosive_rate` | `number` | explosive_plays / plays; null with no plays. |
| `epa_per_play` | `number` | epa / plays; null with no plays. |
| `third_down_rate` | `number` | third_down_conversions / third_down_opportunities; null with no third downs. |
| `third_down_over_expected` | `number` | third_down_conversions minus third_down_expected, conversions above the distance-adjusted expectation. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflAdvTurnover`

Release: [espn_nfl_adv_turnover](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_adv_turnover) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_adv_turnover/adv_turnover_{season}.parquet`

:::caution[Coverage]
One row per (game, team), both teams of every game: the turnover section of sdv-py's NFLPlayProcess.create_box_score. turnovers, Int and fumbles_lost take ESPN's official team box (present on every published row) over the play-by-play counts kept in the *_pbp columns, and the gained-side columns are the opponent's lost-side values. Published 2002-2026 (2005 included: the producer fills ESPN's text-less 2005-2008 plays from the NFL's GSIS feed (266 games in 2005); special-teams turnovers and pass breakups are 0 in 2002-2004); a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflAdvTurnover({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_adv_turnover(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflAdvTurnoverRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pos_team_id` | `string` | ESPN team id of the team the row describes, its giveaways and takeaways (Int64); joins to the ESPN NFL teams and schedule datasets on team_id. |
| `pos_team` | `string` | Display name of the team in pos_team_id, resolved by the producer from the game header's competitors. |
| `turnovers` | `number \| bigint` | Turnovers the team lost: ESPN's team box turnovers where the box has it, else turnovers_pbp. |
| `st_turnovers_lost` | `number \| bigint` | Fumbles the team lost on special-teams plays, from the play-by-play. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `Int` | `number \| bigint` | Interceptions the team threw: ESPN's team box interceptions where present, else Int_pbp. |
| `fumbles_lost` | `number \| bigint` | Fumbles the team lost, special teams included: ESPN's team box fumblesLost where present, else fumbles_lost_pbp. |
| `pass_breakups` | `number \| bigint` | The team's scrimmage passes that the opposing defense broke up (the pass_breakup flag on its offensive plays). 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `total_fumbles` | `number \| bigint` | Fumbles and muffs by the team on every play, special teams included, charged to the team that put the ball on the ground. |
| `fumbles_recovered` | `number \| bigint` | Of total_fumbles, the ones the team kept (not lost to the opponent). |
| `team_id` | `string` | ESPN team id of the team (Int64), the same value as pos_team_id; the producer's name resolution does not touch it. |
| `turnovers_pbp` | `number \| bigint` | Turnovers the team lost, counted from the play-by-play (interceptions plus lost fumbles), kept to reconcile with the ESPN-sourced turnovers. |
| `Int_pbp` | `number \| bigint` | Interceptions thrown, counted from the play-by-play, kept alongside the ESPN-sourced Int. |
| `fumbles_lost_pbp` | `number \| bigint` | Lost fumbles, counted from the play-by-play, kept alongside the ESPN-sourced fumbles_lost. |
| `espn_sourced` | `boolean` | True when ESPN's official team box for the game had a row for this team, so its turnover totals replaced the play-by-play counts; True on every row of every published season. |
| `passes_defended` | `number \| bigint` | Passes defended against this team's throws: the opponent's passesDefended from ESPN's player box, which in the NFL already counts interceptions. Null where the box has none (the 2007-2012 Pro Bowl rows). |
| `expected_turnovers` | `number` | 0.5 times total_fumbles plus 0.22 times passes_defended (pass_breakups plus Int when passes_defended is null). |
| `expected_turnover_margin` | `number` | The opponent's expected_turnovers minus this team's; positive means the team was expected to win the turnover battle. |
| `turnover_margin` | `number \| bigint` | The opponent's turnovers minus this team's. |
| `turnover_luck` | `number` | 5 times (turnover_margin minus expected_turnover_margin): points of scoring luck credited to turnovers. |
| `takeaways` | `number \| bigint` | Turnovers the team gained, the opponent's turnovers. |
| `st_turnovers_gained` | `number \| bigint` | Special-teams turnovers the team gained, the opponent's st_turnovers_lost. 0 on every 2002-2004 row (ESPN's terse early feed lacks it). |
| `fumble_recoveries_gained` | `number \| bigint` | Opponent fumbles the team gained, the opponent's fumbles_lost. |
| `game_id` | `string` | ESPN event id of the game (Int64); with the team (and player or split) columns it keys the row, and it joins to the ESPN NFL schedule and play-by-play. |
| `season` | `number \| bigint` | Season of the game (Int64), keyed by its starting calendar year (2026 for the 2026-27 season), from ESPN's game header. |
| `week` | `number \| bigint` | ESPN week number of the game within its season type (Int64): 1-17 in the regular season (1-18 from 2021). ESPN restarts the count at 1 for the preseason and the postseason, so order by season_type before week. |
| `season_type` | `number \| bigint` | ESPN season-type code of the game (Int64): 1 preseason (only the 2026 asset carries preseason games), 2 regular season, 3 postseason, which in 2007-2019 and 2021 includes the Pro Bowl. |
| `nflverse_game_id` | `string` | nflverse game id of the game (String), season_week_away_home such as "2026_06_NO_NYG" (preseason games read like "2026_PRE2_NO_LA"), from the producer's ESPN-to-nflverse crosswalk; null on Pro Bowl rows. |

## `loadNflDrives`

Release: [espn_nfl_drives](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_drives) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_drives/drives_{season}.parquet`

:::caution[Coverage]
One row per ESPN drive, unrolled from each game summary's drives block by sportsdataverse/nfl-data and stamped with game_id, season, week, season_type and nflverse_game_id. Published 2002-2026 (season = START year); the 2026 asset also carries preseason games (season_type 1). start_yard_line and end_yard_line are measured from the home team's goal line, not the offense's; start_text has the offense-readable spot. A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflDrives({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_drives(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflDrivesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `drive_id` | `string` | ESPN drive id as text: the ESPN game id followed by the drive's sequence number in the game (e.g. '4018726561' is drive 1 of game 401872656). |
| `team_id` | `string` | ESPN NFL team id of the offense on the drive (Int64, e.g. 1 for the Atlanta Falcons). |
| `result` | `string` | ESPN's upper-case drive result code, e.g. 'TD', 'FG', 'PUNT', 'INT', 'DOWNS', 'MISSED FG', 'END OF HALF', 'END OF GAME' (20 distinct values in 2026). |
| `display_result` | `string` | ESPN's title-case display label for the drive result (e.g. 'Blocked Punt Touchdown', 'End of Half'). |
| `short_display_result` | `string` | ESPN's short display label for the drive result; identical to result on every 2026 row. |
| `description` | `string` | ESPN's one-line drive summary of plays, yards and time of possession, e.g. '6 plays, 19 yards, 0:50'. |
| `yards` | `number \| bigint` | Net yards the offense gained on the drive, per ESPN; negative when it lost ground (-29 to 99 in 2026). |
| `offensive_plays` | `number \| bigint` | ESPN's count of offensive plays on the drive (its offensivePlays field; 0-19 in 2026). |
| `is_score` | `boolean` | True when ESPN flags the drive as a scoring drive (isScore): in 2026 the TD, FG and safety results, including scores by the other team such as 'INT TD', 'PUNT TD' and 'FUMBLE, SF'. |
| `start_period` | `number \| bigint` | Quarter in which the drive began, 1-4, with 5 for overtime. |
| `start_yard_line` | `number \| bigint` | ESPN's 0-100 field position where the drive began, measured from the HOME team's goal line, not the offense's: a home offense at its own 24 reads 24, an away offense at its own 8 reads 92. start_text gives the offense-readable spot. |
| `start_clock` | `string` | Game clock when the drive began, ESPN display text in M:SS remaining in the quarter. |
| `start_text` | `string` | ESPN's text spot where the drive began, team abbreviation plus yard line on that team's side (e.g. 'SEA 24'), or '50' at midfield. |
| `end_period` | `number \| bigint` | Quarter in which the drive ended, 1-4, with 5 for overtime. |
| `end_yard_line` | `number \| bigint` | ESPN's 0-100 field position where the drive ended, in the same home-goal-line frame as start_yard_line (home touchdown drives end at 100, away ones at 0). |
| `end_clock` | `string` | Game clock when the drive ended, ESPN display text in M:SS remaining; null on 528 of 5,570 drives in 2026, 381 of them drives that ended the half or the game. |
| `time_elapsed` | `string` | Time of possession of the drive as M:SS display text (e.g. '0:50'; up to '11:48' in 2026). |
| `n_plays` | `number \| bigint` | Number of entries in ESPN's raw plays array for the drive (1-27 in 2026); always at least offensive_plays because the array also holds entries ESPN does not count as offensive plays. |
| `game_id` | `string` | ESPN event id of the game (Int64, e.g. 401872656). |
| `season` | `number \| bigint` | NFL season, the STARTING year (2026 = the 2026-27 season, playoffs included). |
| `week` | `number \| bigint` | ESPN week number of the game; it restarts at 1 within each season_type (2026: preseason weeks 1-4, regular season 1-14 so far), so pair it with season_type. |
| `season_type` | `number \| bigint` | ESPN season type of the game as an integer: 1 preseason, 2 regular season, 3 postseason (the 2026 asset holds 1 and 2 so far). |
| `nflverse_game_id` | `string` | nflverse game id 'season_week_away_home' from the nfl-raw crosswalk (String, e.g. '2026_01_ARI_LAC'); preseason games use the PRE form, e.g. '2026_PRE1_TEN_SF' for ESPN preseason week 2. |

## `loadNflPlayerBox`

Release: [espn_nfl_player_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_player_box) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_player_box/player_box_{season}.parquet`

:::caution[Coverage]
One row per (game, team, athlete, ESPN stat category): sportsdataverse/nfl-data turns each boxscore.players category's keys into columns, so only that category's columns are filled and every stat is ESPN's display string (cast before arithmetic). A passing row ESPN served without a QBR value (all 249 2026 preseason passing rows, plus 4 regular-season ones) lands in stat_1-stat_7 with the named passing columns null; the 2020 and 2022-2025 assets have no stat_* columns, so a multi-season read null-fills them, while in 2002-2005 every passing row lands in stat_1-stat_7 and the named passing columns are absent. Published 2002-2026 (season = START year; 2026 includes preseason games). A season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflPlayerBox({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_player_box(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflPlayerBoxRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `completions/passingAttempts` | `string` | Passing category: completions and pass attempts as ESPN's combined 'C/ATT' text (e.g. '21/34'). Null on other categories and on passing rows that fell to stat_1-stat_7. |
| `passingYards` | `string` | Passing category: passing yards for the passer, as text. |
| `yardsPerPassAttempt` | `string` | Passing category: yards per pass attempt, one decimal, as text. |
| `passingTouchdowns` | `string` | Passing category: touchdown passes thrown, as text. |
| `interceptions` | `string` | Interceptions as text, filled in two categories: on passing rows the interceptions the passer threw, on interceptions-category rows the interceptions the defender made. |
| `sacks-sackYardsLost` | `string` | Passing category: times sacked and yards lost to sacks as ESPN's combined 'sacks-yards' text (e.g. '1-10'). |
| `adjQBR` | `string` | Passing category: ESPN's adjusted Total QBR for the passer (0-100), as text; '--' where ESPN shows no value. Null on passing rows ESPN served without a QBR value, which land in stat_1-stat_7. |
| `QBRating` | `string` | Passing category: NFL passer rating for the passer (0-158.3 scale), as text. |
| `category` | `string` | ESPN box-score stat category of the row: passing, rushing, receiving, fumbles, defensive, interceptions, kickReturns, puntReturns, kicking or punting. It decides which stat columns are filled; the rest are null. |
| `athlete_id` | `string` | ESPN athlete id of the player (Int64). |
| `athlete_name` | `string` | Player's full name as ESPN displays it in the box score. |
| `jersey` | `string` | Player's jersey number as ESPN lists it, as text; 822 rows from 2026 preseason games carry a letter suffix ESPN appends (O, D or S, e.g. '12O'). |
| `team_id` | `string` | ESPN NFL team id of the player's team (Int64, e.g. 1 for the Atlanta Falcons). |
| `rushingAttempts` | `string` | Rushing category: rushing attempts, as text. |
| `rushingYards` | `string` | Rushing category: rushing yards, as text; can be negative. |
| `yardsPerRushAttempt` | `string` | Rushing category: yards per rushing attempt, one decimal, as text. |
| `rushingTouchdowns` | `string` | Rushing category: rushing touchdowns, as text. |
| `longRushing` | `string` | Rushing category: longest rush of the game in yards, as text. |
| `receptions` | `string` | Receiving category: receptions, as text. |
| `receivingYards` | `string` | Receiving category: receiving yards, as text; can be negative. |
| `yardsPerReception` | `string` | Receiving category: yards per reception, one decimal, as text. |
| `receivingTouchdowns` | `string` | Receiving category: receiving touchdowns, as text. |
| `longReception` | `string` | Receiving category: longest reception of the game in yards, as text. |
| `receivingTargets` | `string` | Receiving category: times the player was targeted, as text. |
| `totalTackles` | `string` | Defensive category: total tackles, solo plus assisted, as text (never below soloTackles in 2026). |
| `soloTackles` | `string` | Defensive category: solo (unassisted) tackles, as text. |
| `sacks` | `string` | Defensive category: sacks credited to the player, as text; half sacks read '0.5'. |
| `tacklesForLoss` | `string` | Defensive category: tackles for loss, as text. |
| `passesDefended` | `string` | Defensive category: passes defended, as text. |
| `QBHits` | `string` | Defensive category: quarterback hits, as text. |
| `defensiveTouchdowns` | `string` | Defensive category: touchdowns the player scored on defense, as text. |
| `kickReturns` | `string` | Kick-return category: kickoff returns, as text. |
| `kickReturnYards` | `string` | Kick-return category: kickoff-return yards, as text. |
| `yardsPerKickReturn` | `string` | Kick-return category: yards per kickoff return, one decimal, as text. |
| `longKickReturn` | `string` | Kick-return category: longest kickoff return of the game in yards, as text. |
| `kickReturnTouchdowns` | `string` | Kick-return category: kickoff returns taken for touchdowns, as text. |
| `fieldGoalsMade/fieldGoalAttempts` | `string` | Kicking category: field goals made and attempted as ESPN's combined 'made/att' text (e.g. '2/3'). |
| `fieldGoalPct` | `string` | Kicking category: field-goal percentage on a 0-100 scale, one decimal, as text. |
| `longFieldGoalMade` | `string` | Kicking category: longest field goal made in yards, as text ('0' when none was made). |
| `extraPointsMade/extraPointAttempts` | `string` | Kicking category: extra points made and attempted as ESPN's combined 'made/att' text. |
| `totalKickingPoints` | `string` | Kicking category: points the kicker scored on field goals and extra points, as text. |
| `punts` | `string` | Punting category: punts, as text. |
| `puntYards` | `string` | Punting category: total punt yards, as text. |
| `grossAvgPuntYards` | `string` | Punting category: gross average yards per punt (before returns), one decimal, as text. |
| `touchbacks` | `string` | Punting category: punts that went for touchbacks, as text; filled only on punting rows. |
| `puntsInside20` | `string` | Punting category: punts downed inside the opponent's 20-yard line, as text. |
| `longPunt` | `string` | Punting category: longest punt of the game in yards, as text. |
| `interceptionYards` | `string` | Interceptions category: interception return yards, as text; can be negative. |
| `interceptionTouchdowns` | `string` | Interceptions category: interceptions returned for touchdowns, as text. |
| `puntReturns` | `string` | Punt-return category: punt returns, as text. |
| `puntReturnYards` | `string` | Punt-return category: punt-return yards, as text; can be negative. |
| `yardsPerPuntReturn` | `string` | Punt-return category: yards per punt return, one decimal, as text. |
| `longPuntReturn` | `string` | Punt-return category: longest punt return of the game in yards, as text. |
| `puntReturnTouchdowns` | `string` | Punt-return category: punt returns taken for touchdowns, as text. |
| `game_id` | `string` | ESPN event id of the game (Int64, e.g. 401872656). |
| `season` | `number \| bigint` | NFL season, the STARTING year (2026 = the 2026-27 season, playoffs included). |
| `week` | `number \| bigint` | ESPN week number of the game; it restarts at 1 within each season_type (2026: preseason weeks 1-4, regular season 1-14 so far), so pair it with season_type. |
| `season_type` | `number \| bigint` | ESPN season type of the game as an integer: 1 preseason, 2 regular season, 3 postseason (the 2026 asset holds 1 and 2 so far). |
| `nflverse_game_id` | `string` | nflverse game id 'season_week_away_home' from the nfl-raw crosswalk (String, e.g. '2026_01_ARI_LAC'); preseason games use the PRE form, e.g. '2026_PRE1_TEN_SF' for ESPN preseason week 2. |
| `fumbles` | `string` | Fumbles category: fumbles by the player, as text. |
| `fumblesLost` | `string` | Fumbles category: the player's fumbles lost to the opponent, as text. |
| `fumblesRecovered` | `string` | Fumbles category: fumbles the player recovered, as text. |
| `stat_1` | `string` | Value 1 of a passing row ESPN served one value short of its keys (no QBR value), kept by position: completions/attempts as 'C/ATT' text. Filled only on those rows, where the named passing columns are null; absent from the 2020 and 2022-2025 assets (a multi-season read null-fills it); in 2002-2005 every passing row lands here. |
| `stat_2` | `string` | Value 2 of a passing row ESPN served one value short of its keys (no QBR value), kept by position: passing yards. Filled only on those rows, where the named passing columns are null; absent from the 2020 and 2022-2025 assets (a multi-season read null-fills it); in 2002-2005 every passing row lands here. |
| `stat_3` | `string` | Value 3 of a passing row ESPN served one value short of its keys (no QBR value), kept by position: yards per pass attempt. Filled only on those rows, where the named passing columns are null; absent from the 2020 and 2022-2025 assets (a multi-season read null-fills it); in 2002-2005 every passing row lands here. |
| `stat_4` | `string` | Value 4 of a passing row ESPN served one value short of its keys (no QBR value), kept by position: touchdown passes. Filled only on those rows, where the named passing columns are null; absent from the 2020 and 2022-2025 assets (a multi-season read null-fills it); in 2002-2005 every passing row lands here. |
| `stat_5` | `string` | Value 5 of a passing row ESPN served one value short of its keys (no QBR value), kept by position: interceptions thrown. Filled only on those rows, where the named passing columns are null; absent from the 2020 and 2022-2025 assets (a multi-season read null-fills it); in 2002-2005 every passing row lands here. |
| `stat_6` | `string` | Value 6 of a passing row ESPN served one value short of its keys (no QBR value), kept by position: times sacked and yards lost as 'sacks-yards' text. Filled only on those rows, where the named passing columns are null; absent from the 2020 and 2022-2025 assets (a multi-season read null-fills it); in 2002-2005 every passing row lands here. |
| `stat_7` | `string` | Value 7 of a passing row ESPN served one value short of its keys (no QBR value), kept by position: passer rating, the QBRating value. Filled only on those rows, where the named passing columns are null; absent from the 2020 and 2022-2025 assets (a multi-season read null-fills it); in 2002-2005 every passing row lands here. |

## `loadNflEspnDepthCharts`

Release: [espn_nfl_depthcharts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_nfl_depthcharts) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_nfl_depthcharts/depthcharts_{season}.parquet`

:::caution[Coverage]
ESPN NFL team depth charts, snapshotted daily by cfbfastR-cfb-data's espn_depthcharts_daily_snapshot (parser: sportsdataverse.espn_snapshots.parse_depthchart_snapshot): one row per (as_of_date, team, position slot, depth rank), so filter to one as_of_date (the latest is the current chart) before counting players. Each team lists three groups (offense, a defensive front, special teams), so one player can hold several slots. Only season 2026 is published: first snapshot 2026-09-08, 94 snapshot dates through 2026-12-15 (2026-10-05, 11-23, 11-30, 12-07 and 12-09 have no snapshot). Named load_nfl_espn_depth_charts because load_nfl_depth_charts reads nflverse's depth charts.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflEspnDepthCharts({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_espn_depth_charts(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflEspnDepthChartsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Date of the daily snapshot the row belongs to; one ESPN depth chart per team per as_of_date, so filter to one date (the latest is the current chart). |
| `league` | `string` | League slug of the source ESPN depth chart, always 'nfl'. |
| `season` | `number \| bigint` | ESPN season, the STARTING year (2026 = the 2026-27 season). |
| `season_type` | `number \| bigint` | ESPN season type in the team's payload at capture (1 preseason, 2 regular season, 3 postseason); every 2026 row so far reads 2. |
| `team_id` | `string` | ESPN NFL team id of the depth chart (Int64, e.g. 1 for the Atlanta Falcons), the same id space as the ESPN NFL box and drives releases. |
| `team_display_name` | `string` | Full team name as ESPN displays it (e.g. 'Atlanta Falcons'). |
| `team_abbreviation` | `string` | ESPN team abbreviation (e.g. 'ATL'). |
| `group_id` | `string` | ESPN depth-chart group id: 21 offense ('3WR 1TE'), 15 or 16 defense ('Base 3-4 D' / 'Base 4-3 D'), 18 special teams. |
| `group_name` | `string` | Name of the ESPN depth-chart group: '3WR 1TE', 'Base 3-4 D', 'Base 4-3 D' or 'Special Teams'. Each team lists one offense, one defensive front and special teams per day. |
| `position_slot` | `string` | Lower-case ESPN key of the slot on the chart (33 in 2026, e.g. qb, lt, wr1, lde, mlb, pk, kr); it tells apart slots that share a position, such as wr1, wr2 and wr3. |
| `position_id` | `string` | ESPN position id of the slot (e.g. 8 QB, 2 LT, 22 PK); all three receiver slots carry 1 (WR). |
| `position_abbreviation` | `string` | Upper-case position abbreviation of the slot (e.g. QB, WR, LDE, PK). |
| `position_name` | `string` | Full position name of the slot (e.g. 'Quarterback', 'Left Defensive End'). |
| `depth_rank` | `number \| bigint` | Order of the athlete within the slot, 1 = starter (up to 7 in 2026). |
| `athlete_id` | `string` | ESPN athlete id of the listed player (Int64). |
| `athlete_display_name` | `string` | Player's full name as ESPN displays it. |
| `athlete_short_name` | `string` | Player's abbreviated name as ESPN displays it (e.g. 'A. Al-Shaair'). |
| `espn_timestamp` | `string` | ESPN's payload timestamp at capture, ISO 8601 UTC text. In 2026 it always falls inside that day's capture run (e.g. '2026-09-08T17:07:49Z'), so it marks when ESPN served the chart rather than when the team last edited it. |

## `loadNflDefenseVsPosition`

Release: [nfl_defense_vs_position](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_defense_vs_position) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_defense_vs_position/defense_vs_position_{season}.parquet`

:::caution[Coverage]
One row per (season, defense team_id, position_group QB / RB / WR / TE): what each NFL defense allowed to that offensive group, sdv-py's defense_vs_position over one season of nfl_model_pbp, regular season + postseason, with groups from the nflverse season roster (nfl-data stage 08). Published 1999-2026 (31 teams before 2002); a season with no asset raises NoDataError. Every _pct reads higher = better defense. unattributed_target_share on the WR / TE rows is the share of passes naming no receiver (at most 0.11 in 1999, 0.044 in 2003, 0.057 in 2026).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflDefenseVsPosition({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_defense_vs_position(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflDefenseVsPositionRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (START year, Int64) of the plays, regular season plus postseason. |
| `team_id` | `string` | ESPN team id (Int64) of the DEFENSE, via nfl-data's vendored crosswalk (the key nfl-data stage 06's tables carry). |
| `pos_team` | `string` | nflverse abbreviation of the defense from the vendored crosswalk (the current franchise, e.g. 'LV' in 1999). |
| `team_name` | `string` | The defense's team name from the vendored crosswalk (captured 2026-09-09), today's name (e.g. 'Atlanta Falcons'). |
| `division` | `string` | The defense's division (e.g. 'NFC South') from the vendored crosswalk: today's alignment, not re-dated for 1999-2001. |
| `conference` | `string` | 'AFC' or 'NFC' from the vendored crosswalk (today's alignment). |
| `position_group` | `string` | Offensive group the row's plays belong to: 'QB' (every dropback), 'RB' (RB and FB), 'WR' or 'TE'; carriers and receivers are grouped by nflverse roster position, matched on the gsis id. |
| `plays` | `number \| bigint` | Plays counted for the group (play_type pass or run on downs 1-4 with an EPA): for QB every dropback plus QB carries; for RB, WR and TE the carries and named targets of the group's players. A completion to a TE counts for QB and TE. |
| `games` | `number \| bigint` | Games in which the defense faced at least one of the group's plays. |
| `epa_per_play_allowed` | `number` | Mean EPA of the group's plays against this defense; lower is the better defense. WR / TE rows are on targets naming a receiver. |
| `success_rate_allowed` | `number` | Share (0-1) of the group's plays with EPA \> 0; lower is the better defense. |
| `explosive_rate_allowed` | `number` | Share (0-1) of the group's plays that are explosive: a dropback with EPA \>= 2.4 or a carry with EPA \>= 1.8; lower is the better defense. |
| `dropbacks` | `number \| bigint` | QB rows only (null otherwise): dropbacks faced, pass attempts plus sacks plus scrambles (nflfastR's pass flag). |
| `sack_rate_allowed` | `number` | QB rows only: sacks per dropback, the rate at which the defense got sacks (0-1). Here HIGHER is the better defense. |
| `carries` | `number \| bigint` | RB rows only (null otherwise): designed carries by the season's rostered RBs and FBs (nflfastR's rush flag; a scramble is a dropback). |
| `rush_yards_per_carry_allowed` | `number` | RB rows only: rushing yards per RB / FB carry (rushing_yards, yards_gained where that is null); lower is the better defense. |
| `targets` | `number \| bigint` | WR / TE rows only (null otherwise): non-sack dropbacks naming a receiver of the group. |
| `yards_per_target_allowed` | `number` | WR / TE rows only: receiving yards per target naming a receiver, an incompletion or interception counting 0; lower is the better defense. |
| `qualified` | `boolean` | True when games \>= 3; only qualifiers get a _pct. |
| `unattributed_target_share` | `number` | WR / TE rows only, the same value on both: of the passes thrown against the defense (dropbacks that are neither sacks nor scrambles), the share naming no receiver; null on QB and RB rows. |
| `epa_per_play_allowed_pct` | `number` | Percentile (0-100) of epa_per_play_allowed among defenses with qualified true in the season's position group, league-wide, Weibull 100 * (n + 1 - rank) / (n + 1); higher = allowed less EPA per play. Null for a non-qualifier, a null metric or a group with under 5 qualifiers. |
| `success_rate_allowed_pct` | `number` | Percentile (0-100) of success_rate_allowed among defenses with qualified true in the season's position group, league-wide, Weibull 100 * (n + 1 - rank) / (n + 1); higher = allowed fewer successes. Null for a non-qualifier, a null metric or a group with under 5 qualifiers. |
| `explosive_rate_allowed_pct` | `number` | Percentile (0-100) of explosive_rate_allowed among defenses with qualified true in the season's position group, league-wide, Weibull 100 * (n + 1 - rank) / (n + 1); higher = allowed fewer explosives. Null for a non-qualifier, a null metric or a group with under 5 qualifiers. |
| `sack_rate_allowed_pct` | `number` | QB rows only. Percentile (0-100) of sack_rate_allowed among defenses with qualified true in the season's position group, league-wide, Weibull 100 * (n + 1 - rank) / (n + 1); higher = sacked the quarterback MORE often (the one reversed column). Null for a non-qualifier, a null metric or a group with under 5 qualifiers. |
| `rush_yards_per_carry_allowed_pct` | `number` | RB rows only. Percentile (0-100) of rush_yards_per_carry_allowed among defenses with qualified true in the season's position group, league-wide, Weibull 100 * (n + 1 - rank) / (n + 1); higher = allowed fewer yards per carry. Null for a non-qualifier, a null metric or a group with under 5 qualifiers. |
| `yards_per_target_allowed_pct` | `number` | WR / TE rows only. Percentile (0-100) of yards_per_target_allowed among defenses with qualified true in the season's position group, league-wide, Weibull 100 * (n + 1 - rank) / (n + 1); higher = allowed fewer yards per named target. Null for a non-qualifier, a null metric or a group with under 5 qualifiers. |

## `loadNflLeagueAverages`

Release: [nfl_league_averages](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_league_averages) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_league_averages/league_averages_{season}.parquet`

:::caution[Coverage]
One row per (season, level, entity, category, metric): the mean / median / sd / n baseline of every published metric column of nfl-data's team_summaries, passing, rushing and receiving tables plus the team-game frame behind load_nfl_percentiles (nfl-data stage 06, a port of cfbfastR-cfb-data's league_averages.py). The statistics describe the distribution of team, qualified-player or team-game rows over the population the _rank / _pct columns use, not a pooled per-play rate; regular season only, and level is always 'nfl'. Published 1999-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflLeagueAverages({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_league_averages(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflLeagueAveragesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (START year, Int64) the baseline describes (regular season). |
| `level` | `string` | Tier the row is scoped to; always 'nfl' (the college twin's fbs / p4 / g5 split has no NFL counterpart). |
| `entity` | `string` | Population the statistics are taken over: 'team' (team_summaries, team_game) or 'player' (passing, rushing, receiving). |
| `category` | `string` | Source table of the metric: 'team_summaries', 'passing', 'rushing', 'receiving', or 'team_game' (the per-game frame behind load_nfl_percentiles). |
| `metric` | `string` | Name of the summarized column in that table (e.g. 'EPAplay', 'TEPA'). Ids, ranks, percentiles and sample-size (_n) columns are never metrics. |
| `mean` | `number` | Unweighted mean of the metric across the qualifying rows with a finite value; averaging 32 teams' EPA/play is not EPA/play over every play league-wide. |
| `median` | `number` | Median of the metric across the same qualifying, finite rows. |
| `sd` | `number` | Sample standard deviation (ddof = 1) of the metric across the same rows; null when n == 1. |
| `n` | `number \| bigint` | Count of qualifying rows with a finite value the statistics are computed over, the same denominator as the matching _pct column. |
| `qualifier_min` | `number` | Per-team-game leaderboard gate applied before summarizing a player category: 14.0 dropbacks (passing), 6.25 carries (rushing), 1.875 targets (receiving); null on the team categories. |

## `loadNflMetricCurves`

Release: [nfl_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_metric_curves) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_metric_curves/metric_curves_{season}.parquet`

:::caution[Coverage]
One row per (season, entity, metric, down, x bucket): league, team and player rate curves from sdv-py's metric_curves over one season of nfl_model_pbp, regular season + postseason (nfl-data stage 07): FG% by kick distance, completion% and EPA success by air yards, fourth-down conversion by yards to go, success by down x distance. Published 1999-2026; a season with no asset raises NoDataError, and a bucket with no attempt has no row. team_id (an ESPN team id, published as String) is cast to Int64. entity_id stays String: player rows carry the ESPN athlete id re-keyed from the gsis id (kept in gsis_id), but a player with no ESPN match keeps his gsis id there (id_source 'gsis'; no such row in 2026).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflMetricCurves({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_metric_curves(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflMetricCurvesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the curve covers (START year, Int64), regular season plus postseason. |
| `entity_type` | `string` | 'league' (every attempt), 'team' (the offense, or the kicking team) or 'player' (the passer on the air-yards curves, the kicker on fg_pct_by_distance; the other two curves have no player rows). |
| `entity_id` | `string` | ESPN team id on team rows; on player rows the ESPN athlete id the producer re-keyed from the gsis id through sdv-py's players master; null on league rows. String; an unmatched player carries his gsis id here instead. |
| `entity_name` | `string` | nflverse team abbreviation as the pbp carries it on team rows (e.g. 'ATL'; a relocated club's old seasons keep the old abbreviation, such as 'OAK'), the nflfastR player name on player rows (e.g. 'J.Flacco'); null on league rows. |
| `team_id` | `string` | On player rows, the ESPN team id of the team of most of the player's attempts in that bucket (published as String, cast to Int64); null on league and team rows. |
| `id_source` | `string` | Id system of entity_id: 'espn', or 'gsis' on a player row whose gsis id has no ESPN match in the players master (none in 2026). |
| `metric` | `string` | Curve name: 'fg_pct_by_distance', 'cmp_pct_by_air_yards', 'epa_by_air_yards', 'fourth_conv_by_ytg' or 'success_by_down_distance'. |
| `down` | `number \| bigint` | Down (1-4) on success_by_down_distance rows, that curve's second axis; null on every other metric. |
| `x_lo` | `number` | Inclusive lower edge of the bucket, in yards: kick_distance for fg_pct_by_distance, air_yards for the air-yards curves, ydstogo for the fourth-down and down-distance curves. Edges are fixed in metric_curves.BUCKET_EDGES. |
| `x_hi` | `number` | Exclusive upper edge of the bucket, in the same yards (100 is an open top); an attempt at exactly x_hi falls in the next bucket, and one outside every bucket (e.g. a field goal under 15 yards) is dropped. |
| `attempts` | `number \| bigint` | Attempts in the bucket, always at least 1: field-goal attempts, thrown passes (not sacks) with air yards, fourth-down pass / run plays (a penalty-nullified play is excluded), or pass / run plays on downs 1-4. |
| `successes` | `number \| bigint` | Attempts in the bucket that succeeded: a made field goal, a completion (cmp_pct_by_air_yards), EPA \> 0 (epa_by_air_yards, success_by_down_distance), or a fourth-down rushing / passing first down or offensive touchdown. |
| `rate` | `number` | successes / attempts (0-1), computed exactly with no smoothing. |
| `epa_per_att` | `number` | Mean nflfastR EPA of the bucket's attempts that have one; null when none does. |
| `gsis_id` | `string` | On player rows, the nflfastR gsis id (e.g. '00-0026158') the row was re-keyed from; null on league and team rows. |

## `loadNflPlayerPercentiles`

Release: [nfl_player_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_player_percentiles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_player_percentiles/player_percentiles_{season}.parquet`

:::caution[Coverage]
One row per (position_group, pctile): the value of every ranked player metric at the 1st-99th percentile of the season's qualifiers of nfl-data's passing, rushing or receiving table, the thresholds behind those tables' _pct columns (nfl-data stage 06, regular season). Not the same table as load_nfl_percentiles (the team-game ladder): position_group names the player table, not a roster position, and a metric that table does not rank is null on its rows. Qualifiers: 14 dropbacks, 6.25 carries or 1.875 targets per team game. Published 1999-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflPlayerPercentiles({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_player_percentiles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflPlayerPercentilesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `position_group` | `string` | Player table the row's thresholds come from: 'passing', 'rushing' or 'receiving' (the table, not a roster position); 99 rows each. |
| `pctile` | `number` | Percentile level of the row, 0.01 to 0.99 (1st to 99th). |
| `TEPA` | `number` | Value of total EPA over the player's dropbacks, carries or targets at this pctile among the season's qualifiers of the table (linear interpolation); set on passing, rushing and receiving rows. |
| `EPAgame` | `number` | Value of EPA per game played at this pctile among the season's qualifiers of the table (linear interpolation); set on passing, rushing and receiving rows. |
| `EPAplay` | `number` | Value of EPA per play (per dropback, carry or target) at this pctile among the season's qualifiers of the table (linear interpolation); set on passing, rushing and receiving rows. |
| `success` | `number` | Value of success rate (share of the player's plays with EPA \> 0) at this pctile among the season's qualifiers of the table (linear interpolation); set on passing, rushing and receiving rows. |
| `comppct` | `number` | Value of completion rate (completions / pass attempts, 0-1) at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. |
| `yards` | `number` | Value of total yards (passing, rushing or receiving) at this pctile among the season's qualifiers of the table (linear interpolation); set on passing, rushing and receiving rows. |
| `yardsplay` | `number` | Value of yards per play (per pass attempt, carry or target) at this pctile among the season's qualifiers of the table (linear interpolation); set on passing, rushing and receiving rows. |
| `yardsgame` | `number` | Value of yards per game played at this pctile among the season's qualifiers of the table (linear interpolation); set on passing, rushing and receiving rows. |
| `sack_adj_yards` | `number` | Value of passing yards minus yards lost on sacks at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. |
| `yardsdropback` | `number` | Value of sack-adjusted passing yards per dropback at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. |
| `detmer` | `number` | Value of the Detmer score, (yards / (400 * games)) * (TD + INT) / (1 + \|TD - INT\|) at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. |
| `detmergame` | `number` | Value of the per-game Detmer score (the same formula on per-game yards, TDs and interceptions) at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. |
| `passing_td` | `number` | Value of touchdowns (TD passes on passing rows, receiving TDs on receiving rows) at this pctile among the season's qualifiers of the table (linear interpolation); null on rushing rows. |
| `pass_int` | `number` | Value of interceptions thrown at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. Low is good, so the row at pctile p holds the (1 - p) quantile, the value a player with _pct = 100p has. |
| `sacked` | `number` | Value of sacks taken at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. Low is good, so the row at pctile p holds the (1 - p) quantile, the value a player with _pct = 100p has. |
| `cpoe` | `number` | Value of mean nflfastR CPOE (completion percentage over expected, in percentage points) at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. |
| `qb_epa_play` | `number` | Value of mean nflfastR qb_epa per dropback at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. |
| `epa_cpoe_composite` | `number` | Value of the EPA + CPOE composite (mean of the EPAplay and cpoe z-scores among qualifying passers) at this pctile among the season's qualifiers of the table (linear interpolation); passing rows only, null on the others. |
| `boom_rate` | `number` | Value of boom rate (share of games more than one sd above the player's own per-game EPA/play mean) at this pctile among the season's qualifiers of the table (linear interpolation); set on passing, rushing and receiving rows. |
| `plays` | `number` | Value of carries (the plays column) at this pctile among the season's qualifiers of the table (linear interpolation); rushing rows only, null on the others. |
| `rushing_td` | `number` | Value of rushing touchdowns at this pctile among the season's qualifiers of the table (linear interpolation); rushing rows only, null on the others. |
| `fumbles` | `number` | Value of fumbles (carries or targets on which a fumble occurred) at this pctile among the season's qualifiers of the table (linear interpolation); rushing and receiving rows, null on passing. Low is good, so the row at pctile p holds the (1 - p) quantile, the value a player with _pct = 100p has. |
| `stuff_rate` | `number` | Value of stuff rate (share of carries for 0 or fewer yards) at this pctile among the season's qualifiers of the table (linear interpolation); rushing rows only, null on the others. Low is good, so the row at pctile p holds the (1 - p) quantile, the value a player with _pct = 100p has. |
| `comp` | `number` | Value of receptions at this pctile among the season's qualifiers of the table (linear interpolation); receiving rows only, null on the others. |
| `targets` | `number` | Value of targets at this pctile among the season's qualifiers of the table (linear interpolation); receiving rows only, null on the others. |
| `catchpct` | `number` | Value of catch rate (receptions / targets, 0-1) at this pctile among the season's qualifiers of the table (linear interpolation); receiving rows only, null on the others. |
| `season` | `number \| bigint` | Season (START year, Int64) of the ladder, regular season. |

## `loadNflReceiving`

Release: [nfl_receiving](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_receiving) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_receiving/receiving_{season}.parquet`

:::caution[Coverage]
One row per receiver per team per regular season (a player traded mid-season has a row for each team): targets, EPA, yards, catch rate and the spread of his per-game EPA, with a rank, percentile and position-group percentile for each leaderboard metric (nfl-data stage 06 over nfl_model_pbp). Targets are thrown passes naming the receiver on pass / run scrimmage plays that stood; in 2003-2008, whose feed names no receiver on incompletions, the producer fills him from the play description as nflfastR does. Ranks and percentiles are among qualifiers, 1.875 targets per team game. Published 1999-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflReceiving({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_receiving(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflReceivingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | ESPN team id (Int64) of the team the player's plays were for, via nfl-data's vendored crosswalk; a player traded mid-season has one row per team. |
| `pos_team` | `string` | nflverse abbreviation of that team from the vendored 32-team crosswalk (the current franchise: a relocated club's old seasons read LV, LAC, LA). |
| `team_name` | `string` | Team name from the vendored crosswalk (captured 2026-09-09), today's name rather than the season's (e.g. 'Houston Texans'). |
| `division` | `string` | Division of the team (e.g. 'AFC South') from the vendored crosswalk: today's alignment, not re-dated for 1999-2001. |
| `conference` | `string` | 'AFC' or 'NFC' from the vendored crosswalk (today's alignment). |
| `season` | `number \| bigint` | Season (START year, Int64), regular season only. |
| `player_id` | `string` | nflverse gsis id of the receiver (String, e.g. '00-0039849'). |
| `receiver_player_name` | `string` | nflfastR's short name of the receiver (e.g. 'T.Johnson'), the first non-null on his targets for this team. |
| `plays` | `number` | Targets: thrown passes (not sacks) naming this receiver on scrimmage plays that stood, for this team; same value as targets. |
| `games` | `number` | Games in which the receiver was targeted for this team. |
| `team_games` | `number` | Games in which the team had a target in this table, i.e. its regular-season games played; the qualifier gate's denominator. |
| `TEPA` | `number` | Total EPA summed over the receiver's targets. |
| `EPAplay` | `number` | EPA per target (TEPA / targets). |
| `yards` | `number` | Receiving yards on the receiver's catches (nflfastR receiving_yards, yards_gained where that is null); incompletions add nothing. |
| `success` | `number` | Share (0-1) of the receiver's targets with EPA \> 0. |
| `comp` | `number` | Receptions: targets that were completed passes (Float64 count). |
| `targets` | `number` | Targets: thrown passes (not sacks) naming this receiver for this team; 2003-2008 receivers on unnamed incompletions are filled from the play description as nflfastR's clean_pbp does. |
| `passing_td` | `number` | Receiving touchdowns: targets that were passing touchdowns (nflfastR pass_touchdown; the column keeps the source flag's name). |
| `fumbles` | `number` | Targets on which nflfastR's fumble flag is set (a fumble occurred on the play; the flag does not say who fumbled). |
| `catchpct` | `number` | Catch rate, comp / targets (0-1). |
| `playsgame` | `number` | Targets per game (plays / games). |
| `EPAgame` | `number` | EPA per game (TEPA / games, the games he was targeted in). |
| `yardsplay` | `number` | Receiving yards per target (yards / plays). |
| `yardsgame` | `number` | Receiving yards per game (yards / games). |
| `dispersion_games` | `number \| bigint` | Games with at least one target by the player for this team: the sample behind the five dispersion columns (equal to games in this league). |
| `EPAplay_sd` | `number` | Population sd (ddof = 0) of the player's per-game EPA per target (a game's EPA sum over his targets that game, divided by them) across dispersion_games; null under 3 games. |
| `EPAplay_p10` | `number` | Floor: 10th percentile of the player's per-game EPA per target across dispersion_games, linear interpolation (R type 7); null under 3 games. |
| `EPAplay_p90` | `number` | Ceiling: 90th percentile of the player's per-game EPA per target across dispersion_games, linear interpolation (R type 7); null under 3 games. |
| `boom_rate` | `number` | Share of dispersion_games in which his EPA per target was more than one EPAplay_sd ABOVE his own unweighted per-game mean (not EPAplay); strict, so equal games are neither. Null under 3 games. |
| `bust_rate` | `number` | Share of dispersion_games in which his EPA per target was more than one EPAplay_sd BELOW his own unweighted per-game mean (not EPAplay); strict. Null under 3 games. |
| `TEPA_rank` | `number` | Rank of total EPA among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `EPAgame_rank` | `number` | Rank of EPA per game among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `EPAplay_rank` | `number` | Rank of EPA per target among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `success_rank` | `number` | Rank of success rate among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `comp_rank` | `number` | Rank of receptions among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `targets_rank` | `number` | Rank of targets among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `catchpct_rank` | `number` | Rank of catch rate among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `yards_rank` | `number` | Rank of receiving yards among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `passing_td_rank` | `number` | Rank of receiving touchdowns among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `fumbles_rank` | `number` | Rank of fumbles (targets with a fumble) among this season's qualifiers (targets \>= 1.875 x team_games), 1 = lowest (low is good), ties averaged; null for a non-qualifier or a null metric. |
| `yardsplay_rank` | `number` | Rank of yards per target among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `yardsgame_rank` | `number` | Rank of yards per game among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `boom_rate_rank` | `number` | Rank of boom rate among this season's qualifiers (targets \>= 1.875 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `TEPA_pct` | `number` | Percentile (0-100) of total EPA among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `EPAgame_pct` | `number` | Percentile (0-100) of EPA per game among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `EPAplay_pct` | `number` | Percentile (0-100) of EPA per target among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `success_pct` | `number` | Percentile (0-100) of success rate among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `comp_pct` | `number` | Percentile (0-100) of receptions among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `targets_pct` | `number` | Percentile (0-100) of targets among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `catchpct_pct` | `number` | Percentile (0-100) of catch rate among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `yards_pct` | `number` | Percentile (0-100) of receiving yards among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `passing_td_pct` | `number` | Percentile (0-100) of receiving touchdowns among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `fumbles_pct` | `number` | Percentile (0-100) of fumbles (targets with a fumble) among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = a lower value (low is good). Null for a non-qualifier. |
| `yardsplay_pct` | `number` | Percentile (0-100) of yards per target among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `yardsgame_pct` | `number` | Percentile (0-100) of yards per game among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `boom_rate_pct` | `number` | Percentile (0-100) of boom rate among the qualifiers (targets \>= 1.875 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `EPAplay_n` | `number \| bigint` | Sample size behind EPAplay: the receiver's targets (0 where EPAplay is null). |
| `success_n` | `number \| bigint` | Sample size behind success: the receiver's targets (0 where success is null). |
| `yardsplay_n` | `number \| bigint` | Sample size behind yardsplay: the receiver's targets (0 where yardsplay is null). |
| `catchpct_n` | `number \| bigint` | Sample size behind catchpct: the receiver's targets (0 where catchpct is null). |
| `EPAgame_n` | `number \| bigint` | Sample size behind EPAgame: the games he was targeted in (0 where EPAgame is null). |
| `yardsgame_n` | `number \| bigint` | Sample size behind yardsgame: the games he was targeted in (0 where yardsgame is null). |
| `playsgame_n` | `number \| bigint` | Sample size behind playsgame: the games he was targeted in (0 where playsgame is null). |
| `fbs_class` | `string` | Always 'NFL': the college tables' Power / Group classification column, kept so a filter shared with the college tables works. |
| `position_group` | `string` | Position group from the season's nflverse roster (load_nfl_rosters position, joined on the gsis id): 'QB', 'RB' (RB and FB), 'WR', 'TE' or 'other'; null when the player has no roster row or is listed under two groups. |
| `TEPA_pos_pct` | `number` | Percentile (0-100) of total EPA among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `EPAgame_pos_pct` | `number` | Percentile (0-100) of EPA per game among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `EPAplay_pos_pct` | `number` | Percentile (0-100) of EPA per target among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `success_pos_pct` | `number` | Percentile (0-100) of success rate among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `comp_pos_pct` | `number` | Percentile (0-100) of receptions among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `targets_pos_pct` | `number` | Percentile (0-100) of targets among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `catchpct_pos_pct` | `number` | Percentile (0-100) of catch rate among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `yards_pos_pct` | `number` | Percentile (0-100) of receiving yards among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `passing_td_pos_pct` | `number` | Percentile (0-100) of receiving touchdowns among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `fumbles_pos_pct` | `number` | Percentile (0-100) of fumbles (targets with a fumble) among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = a lower value (low is good). Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `yardsplay_pos_pct` | `number` | Percentile (0-100) of yards per target among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `yardsgame_pos_pct` | `number` | Percentile (0-100) of yards per game among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `boom_rate_pos_pct` | `number` | Percentile (0-100) of boom rate among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |

## `loadNflRollingWindows`

Release: [nfl_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_rolling_windows) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_rolling_windows/rolling_windows_{season}.parquet`

:::caution[Coverage]
One row per (entity, window_unit, metric, window_n): a player's last-N dropbacks / targets / carries or a team's last-N plays, EPA per play and success rate against the previous N, the season start and the career baseline, from sdv-py's rolling_windows over every espn_nfl_pbp season 2002..season (nfl-data espn stage 64), scrimmage plays on downs 1-4 with an EPA, regular season + postseason, Pro Bowl excluded. Published 2002-2026, each computed through the season's last game in the pbp (as_of_date); a season with no asset raises NoDataError. team_id (an ESPN team id, published as String) is cast to Int64; entity_id (ESPN athlete or team id) stays String, as rolling_windows emits it.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflRollingWindows({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_rolling_windows(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflRollingWindowsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (START year, Int64) the rows run through; only entities with an event in this season appear. |
| `entity_type` | `string` | 'player' (dropback, target and carry windows) or 'team' (play windows). |
| `entity_id` | `string` | ESPN athlete id on player rows, ESPN team id on team rows; String, as published and as rolling_windows emits it. |
| `entity_name` | `string` | Name on the entity's latest event: the player's name as the ESPN pbp carries it (e.g. 'Josh Allen') or the team's display name (e.g. 'Atlanta Falcons'). |
| `team_id` | `string` | ESPN team id of the offense on the entity's latest event, so a traded player carries his current team (published as String, cast to Int64); equals entity_id on team rows. |
| `metric` | `string` | Value the window averages: 'epa' (EPA per event) or 'success_rate' (share of events that are an EPA success, the pbp's EPA_success flag). |
| `window_unit` | `string` | Event the window counts: 'dropback' (the pbp's pass flag, sacks included), 'target', 'carry' (the pbp's rush flag) or 'play' (every counted offensive play of a team). |
| `window_n` | `number \| bigint` | Window size in window_unit events: dropback 50 / 100 / 300, target 30 / 60, carry 50 / 100, play 150 / 300 (sdv-py rolling_windows.WINDOWS). |
| `cur` | `number` | Mean of the entity's last window_n events through the season (over fewer when the history is shorter; see n). |
| `prev` | `number` | Mean of the window_n events immediately before cur's window; null unless a full window of earlier history (back to 2002) exists. |
| `season_start` | `number` | Mean of the window_n events immediately before the season began, the entity's form entering it (no event of this season); null unless that full window exists. |
| `career_baseline` | `number` | Mean of every event before cur's window back to 2002, this season's earlier events included; null unless at least window_n such events exist. |
| `delta_prev` | `number` | cur minus prev, rounded to 12 decimals; null when prev is. |
| `delta_season` | `number` | cur minus season_start, rounded to 12 decimals; null when season_start is. |
| `delta_career` | `number` | cur minus career_baseline, rounded to 12 decimals; null when career_baseline is. |
| `delta_prev_rank` | `number \| bigint` | Rank of delta_prev among qualified rows with a prev that share entity_type, window_unit, window_n and metric (1 = biggest riser, ties share the lowest rank); null otherwise. |
| `n` | `number \| bigint` | Events in cur's window: window_n, or fewer when the entity's history is shorter. |
| `qualified` | `boolean` | True when n equals window_n (the window is full); filter on it before building a hottest list. |
| `last_event_date` | `Date` | Date of the entity's latest event: its game's kickoff day in US/Eastern (from nfl-raw's ESPN crosswalk). |
| `as_of_date` | `Date` | Date of the season's latest event (US/Eastern kickoff day), the cutoff every row is computed through; one value per asset. |

## `loadNflRushing`

Release: [nfl_rushing](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_rushing) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_rushing/rushing_{season}.parquet`

:::caution[Coverage]
One row per rusher per team per regular season (a player traded mid-season has a row for each team): carries, EPA, yards, yardage tiers, stuff rate, a one-score split and the spread of his per-game EPA, with a rank, percentile and position-group percentile for each leaderboard metric (nfl-data stage 06 over nfl_model_pbp). Carries are designed rushes on pass / run scrimmage plays that stood; a QB scramble is a dropback and is not here. Ranks and percentiles are among qualifiers, 6.25 carries per team game. Published 1999-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflRushing({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_rushing(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflRushingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | ESPN team id (Int64) of the team the player's plays were for, via nfl-data's vendored crosswalk; a player traded mid-season has one row per team. |
| `pos_team` | `string` | nflverse abbreviation of that team from the vendored 32-team crosswalk (the current franchise: a relocated club's old seasons read LV, LAC, LA). |
| `team_name` | `string` | Team name from the vendored crosswalk (captured 2026-09-09), today's name rather than the season's (e.g. 'Houston Texans'). |
| `division` | `string` | Division of the team (e.g. 'AFC South') from the vendored crosswalk: today's alignment, not re-dated for 1999-2001. |
| `conference` | `string` | 'AFC' or 'NFC' from the vendored crosswalk (today's alignment). |
| `season` | `number \| bigint` | Season (START year, Int64), regular season only. |
| `player_id` | `string` | nflverse gsis id of the rusher (String, e.g. '00-0039373'). |
| `rusher_player_name` | `string` | nflfastR's short name of the rusher (e.g. 'A.Estime'), the first non-null on his carries for this team. |
| `plays` | `number` | Carries: designed rushes (nflfastR rush_attempt, QB scrambles excluded since they count as dropbacks) on scrimmage plays that stood, for this team. |
| `games` | `number` | Games in which the player had a carry for this team. |
| `team_games` | `number` | Games in which the team had a carry in this table, i.e. its regular-season games played; the qualifier gate's denominator. |
| `TEPA` | `number` | Total EPA summed over the player's carries. |
| `EPAplay` | `number` | EPA per carry (TEPA / carries). |
| `yards` | `number` | Rushing yards on the player's carries (nflfastR rushing_yards, yards_gained where that is null). |
| `success` | `number` | Share (0-1) of the player's carries with EPA \> 0. |
| `rushing_td` | `number` | Rushing touchdowns: carries that were rushing touchdowns (nflfastR rush_touchdown). |
| `fumbles` | `number` | Carries on which nflfastR's fumble flag is set (a fumble occurred on the play; the flag does not say who fumbled). |
| `playsgame` | `number` | Carries per game (plays / games). |
| `EPAgame` | `number` | EPA per game (TEPA / games, the games he had a carry in). |
| `yardsplay` | `number` | Rushing yards per carry (yards / plays). |
| `yardsgame` | `number` | Rushing yards per game (yards / games). |
| `dispersion_games` | `number \| bigint` | Games with at least one carry by the player for this team: the sample behind the five dispersion columns (equal to games in this league). |
| `EPAplay_sd` | `number` | Population sd (ddof = 0) of the player's per-game EPA per carry (a game's EPA sum over his carries that game, divided by them) across dispersion_games; null under 3 games. |
| `EPAplay_p10` | `number` | Floor: 10th percentile of the player's per-game EPA per carry across dispersion_games, linear interpolation (R type 7); null under 3 games. |
| `EPAplay_p90` | `number` | Ceiling: 90th percentile of the player's per-game EPA per carry across dispersion_games, linear interpolation (R type 7); null under 3 games. |
| `boom_rate` | `number` | Share of dispersion_games in which his EPA per carry was more than one EPAplay_sd ABOVE his own unweighted per-game mean (not EPAplay); strict, so equal games are neither. Null under 3 games. |
| `bust_rate` | `number` | Share of dispersion_games in which his EPA per carry was more than one EPAplay_sd BELOW his own unweighted per-game mean (not EPAplay); strict. Null under 3 games. |
| `line_yards_share` | `number` | Share (0-1) of his carries that gained 4 or fewer yards, losses included (Football Outsiders' line cut-point); the three tier shares sum to 1. |
| `second_level_share` | `number` | Share (0-1) of his carries that gained 5-10 yards (Football Outsiders' second level). |
| `open_field_share` | `number` | Share (0-1) of his carries that gained 11 or more yards (Football Outsiders' open field). |
| `stuff_rate` | `number` | Share (0-1) of his carries for 0 or fewer yards; low is good. |
| `EPAplay_one_score` | `number` | EPA per carry with the score within 8 points at the snap (nflfastR score_differential, the offense's margin before the play); null with no such carry. |
| `EPAplay_one_score_n` | `number \| bigint` | Carries behind EPAplay_one_score (score within 8 at the snap). |
| `EPAplay_not_one_score` | `number` | EPA per carry with the score margin over 8 points at the snap; null with no such carry. |
| `EPAplay_not_one_score_n` | `number \| bigint` | Carries behind EPAplay_not_one_score; the two _n columns sum to plays. |
| `TEPA_rank` | `number` | Rank of total EPA among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `EPAgame_rank` | `number` | Rank of EPA per game among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `EPAplay_rank` | `number` | Rank of EPA per carry among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `success_rank` | `number` | Rank of success rate among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `plays_rank` | `number` | Rank of carries among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `yards_rank` | `number` | Rank of rushing yards among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `rushing_td_rank` | `number` | Rank of rushing touchdowns among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `fumbles_rank` | `number` | Rank of fumbles (carries with a fumble) among this season's qualifiers (carries \>= 6.25 x team_games), 1 = lowest (low is good), ties averaged; null for a non-qualifier or a null metric. |
| `yardsplay_rank` | `number` | Rank of yards per carry among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `yardsgame_rank` | `number` | Rank of yards per game among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `boom_rate_rank` | `number` | Rank of boom rate among this season's qualifiers (carries \>= 6.25 x team_games), 1 = highest, ties averaged; null for a non-qualifier or a null metric. |
| `stuff_rate_rank` | `number` | Rank of stuff rate among this season's qualifiers (carries \>= 6.25 x team_games), 1 = lowest (low is good), ties averaged; null for a non-qualifier or a null metric. |
| `TEPA_pct` | `number` | Percentile (0-100) of total EPA among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `EPAgame_pct` | `number` | Percentile (0-100) of EPA per game among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `EPAplay_pct` | `number` | Percentile (0-100) of EPA per carry among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `success_pct` | `number` | Percentile (0-100) of success rate among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `plays_pct` | `number` | Percentile (0-100) of carries among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `yards_pct` | `number` | Percentile (0-100) of rushing yards among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `rushing_td_pct` | `number` | Percentile (0-100) of rushing touchdowns among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `fumbles_pct` | `number` | Percentile (0-100) of fumbles (carries with a fumble) among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = a lower value (low is good). Null for a non-qualifier. |
| `yardsplay_pct` | `number` | Percentile (0-100) of yards per carry among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `yardsgame_pct` | `number` | Percentile (0-100) of yards per game among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `boom_rate_pct` | `number` | Percentile (0-100) of boom rate among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = better. Null for a non-qualifier. |
| `stuff_rate_pct` | `number` | Percentile (0-100) of stuff rate among the qualifiers (carries \>= 6.25 x team_games) that have it, Weibull 100 * (n + 1 - rank) / (n + 1); higher = a lower value (low is good). Null for a non-qualifier. |
| `EPAplay_n` | `number \| bigint` | Sample size behind EPAplay: the player's carries (0 where EPAplay is null). |
| `success_n` | `number \| bigint` | Sample size behind success: the player's carries (0 where success is null). |
| `yardsplay_n` | `number \| bigint` | Sample size behind yardsplay: the player's carries (0 where yardsplay is null). |
| `EPAgame_n` | `number \| bigint` | Sample size behind EPAgame: the games he had a carry in (0 where EPAgame is null). |
| `yardsgame_n` | `number \| bigint` | Sample size behind yardsgame: the games he had a carry in (0 where yardsgame is null). |
| `playsgame_n` | `number \| bigint` | Sample size behind playsgame: the games he had a carry in (0 where playsgame is null). |
| `fbs_class` | `string` | Always 'NFL': the college tables' Power / Group classification column, kept so a filter shared with the college tables works. |
| `position_group` | `string` | Position group from the season's nflverse roster (load_nfl_rosters position, joined on the gsis id): 'QB', 'RB' (RB and FB), 'WR', 'TE' or 'other'; null when the player has no roster row or is listed under two groups. |
| `TEPA_pos_pct` | `number` | Percentile (0-100) of total EPA among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `EPAgame_pos_pct` | `number` | Percentile (0-100) of EPA per game among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `EPAplay_pos_pct` | `number` | Percentile (0-100) of EPA per carry among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `success_pos_pct` | `number` | Percentile (0-100) of success rate among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `plays_pos_pct` | `number` | Percentile (0-100) of carries among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `yards_pos_pct` | `number` | Percentile (0-100) of rushing yards among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `rushing_td_pos_pct` | `number` | Percentile (0-100) of rushing touchdowns among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `fumbles_pos_pct` | `number` | Percentile (0-100) of fumbles (carries with a fumble) among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = a lower value (low is good). Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `yardsplay_pos_pct` | `number` | Percentile (0-100) of yards per carry among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `yardsgame_pos_pct` | `number` | Percentile (0-100) of yards per game among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `boom_rate_pos_pct` | `number` | Percentile (0-100) of boom rate among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = better. Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |
| `stuff_rate_pos_pct` | `number` | Percentile (0-100) of stuff rate among the qualifiers in the same position_group, from their _rank on the same Weibull formula; higher = a lower value (low is good). Null for a non-qualifier, a null position_group or a group with under 10 qualifiers. |

## `loadNflTeamAdjustmentLedger`

Release: [nfl_team_adjustment_ledger](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_team_adjustment_ledger) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_team_adjustment_ledger/team_adjustment_ledger_{season}.parquet`

:::caution[Coverage]
One row per team per regular-season game: nfl-data team_summaries' opponent-adjusted net EPA per play (net_adj_epa) laid out game by game, sdv-py's cfb_adjusted_epa_ledger on stage 06's own play frame (nfl-data stage 10). Each team's contribution sums to its net_adj_epa (gated within 1e-9 before publishing) and raw_contribution + schedule_contribution = contribution on every row; the fit uses the whole season, so the table is in-sample and descriptive. Published 1999-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflTeamAdjustmentLedger({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_team_adjustment_ledger(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflTeamAdjustmentLedgerRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (START year, Int64) of the game. |
| `season_type` | `number \| bigint` | ESPN season-type code; always 2 (regular season), the summaries' span. |
| `week` | `number \| bigint` | Week of the regular season. |
| `game_id` | `string` | ESPN event id (Int64) from nfl-raw's crosswalk; null where the crosswalk has none (some 1999 games). From 2002 every game must have one or the season fails. |
| `nflverse_game_id` | `string` | nflverse game id, e.g. '2026_01_ATL_PIT'. |
| `team_id` | `string` | ESPN team id (Int64) of the team the row describes (stage 06's key). |
| `pos_team` | `string` | The team's nflverse abbreviation (current franchise). |
| `opponent_id` | `string` | ESPN team id (Int64) of the opponent. |
| `site` | `string` | 'home', 'away' or 'neutral' for the team in this game (the fit has no home term, so the row records it). |
| `off_plays` | `number \| bigint` | The team's offensive plays in the fit in this game (garbage time excluded). |
| `def_plays` | `number \| bigint` | The team's defensive plays in the fit in this game, i.e. the opponent's off_plays. |
| `raw_off_epa` | `number` | Offensive EPA per play on those plays, unadjusted; null when the team has no offensive fit play in the game. |
| `raw_def_epa` | `number` | EPA per play allowed on those plays, unadjusted; null when the team has no defensive fit play in the game. |
| `raw_net_epa` | `number` | raw_off_epa - raw_def_epa. |
| `off_strength_faced` | `number` | The opponent's fitted offensive strength, EPA per play (what the defense is credited for facing). |
| `def_strength_faced` | `number` | The opponent's fitted defensive strength, EPA per play allowed. |
| `schedule_adj` | `number` | off_strength_faced - def_strength_faced: what the schedule term adds to this game's raw net; positive = a strong opponent. |
| `adj_off_epa` | `number` | Adjusted offensive EPA per play for the game: raw_off_epa - def_strength_faced. |
| `adj_def_epa` | `number` | Adjusted EPA per play allowed for the game: raw_def_epa - off_strength_faced. |
| `adj_net_epa` | `number` | adj_off_epa - adj_def_epa (= raw_net_epa + schedule_adj). |
| `off_weight` | `number` | The game's weight in the team's season offensive mean: 1 / games with offensive fit plays. |
| `def_weight` | `number` | The game's weight in the season defensive mean; differs from off_weight when a game has fit plays on one side only. |
| `raw_contribution` | `number` | The game's raw part of the season value: off_weight * raw_off_epa - def_weight * raw_def_epa. |
| `schedule_contribution` | `number` | The game's schedule part of the season value: def_weight * off_strength_faced - off_weight * def_strength_faced. |
| `contribution` | `number` | raw_contribution + schedule_contribution; sums to net_adj_epa over the team's games. |
| `net_adj_epa` | `number` | The team's season value repeated on each of its rows: nfl_team_summaries' net_adj_epa (Adj EPA/Play). |
| `loo_net_adj_epa` | `number` | The team's season value refit without this game (every team moves; this is the row's team); null when the team would keep fewer than two games. Not reconciled by the gate. |
| `game_influence` | `number` | net_adj_epa - loo_net_adj_epa: how far this game moved the team's season value. |

## `loadNflTeamOpponentSplits`

Release: [nfl_team_opponent_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/nfl_team_opponent_splits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/nfl_team_opponent_splits/team_opponent_splits_{season}.parquet`

:::caution[Coverage]
One row per team per regular-season game (two per game): the team's offensive EPA per play, success rate, pass / rush splits and the final score, from the same scrimmage frame as nfl-data team_summaries' EPAplay_off (nfl-data stage 06), so weighting a team's rows by plays gives back its season value. A side with no scrimmage snap has no row (the 2022 BUF-CIN no-contest is absent); 1999's week-1 games have no ESPN event id. Published 1999-2026; a season with no asset raises NoDataError.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1999); a season with no published asset throws `NoDataError` |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.nfl.loadNflTeamOpponentSplits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.nfl.load_nfl_team_opponent_splits(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNflTeamOpponentSplitsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (START year, Int64) of the game. |
| `team_id` | `string` | ESPN team id (Int64) of the team the row describes, via nfl-data's vendored crosswalk. |
| `opponent_id` | `string` | ESPN team id (Int64) of its opponent. |
| `game_id` | `string` | ESPN event id (Int64) from nfl-raw's crosswalk/games.json; null where the crosswalk has no event (the 14 week-1 games of 1999). |
| `epa_per_play` | `number` | Mean EPA over the team's scrimmage plays in the game (pass / run plays that stood, with an EPA). |
| `success_rate` | `number` | Share (0-1) of those plays with EPA \> 0. |
| `points_for` | `number \| bigint` | The team's final score. |
| `points_against` | `number \| bigint` | The opponent's final score. |
| `plays` | `number \| bigint` | Scrimmage plays behind epa_per_play. |
| `is_home` | `boolean` | True when the team is the designated home team (true at a neutral site too). |
| `week` | `number \| bigint` | Week of the regular season. |
| `season_type` | `number \| bigint` | ESPN season-type code; 2 (regular season) on every row. |
| `nflverse_game_id` | `string` | nflverse game id, e.g. '2026_01_KC_LAC'. |
| `pass_plays` | `number \| bigint` | Dropbacks (throws, sacks, scrambles) behind epa_per_pass: the season grid's pass flag. |
| `rush_plays` | `number \| bigint` | Designed rushes behind epa_per_rush: the season grid's rush flag. |
| `epa_per_pass` | `number` | Mean EPA per dropback in the game; null when the team had none. |
| `epa_per_rush` | `number` | Mean EPA per designed rush in the game; null when the team had none. |
| `success_rate_pass` | `number` | Share (0-1) of the team's dropbacks with EPA \> 0; null when it had none. |
| `success_rate_rush` | `number` | Share (0-1) of the team's designed rushes with EPA \> 0; null when it had none. |
| `is_conference_game` | `boolean` | True when both teams are in the same conference (AFC or NFC) per the vendored crosswalk, with Seattle in the AFC through 2001; ESPN's conferenceCompetition is false on every NFL game, so it is not used. |
| `neutral_site` | `boolean` | ESPN's neutral-site flag (e.g. international games) from nfl-raw's crosswalk; null where the crosswalk has no event. |
| `game_date` | `Date` | Kickoff's calendar day in US/Eastern, from the same crosswalk row; null where it has none. |
| `win` | `boolean` | points_for \> points_against; null for a tie. |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
