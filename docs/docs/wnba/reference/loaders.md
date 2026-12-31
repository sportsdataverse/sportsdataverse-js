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


# `sdv.wnba` — dataset loaders

58 loaders reading the published sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadWnbaPbp`](#loadwnbapbp) | [espn_wnba_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_pbp) | 2002+ |
| [`loadWnbaPercentiles`](#loadwnbapercentiles) | [espn_wnba_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_percentiles) | 2004+ |
| [`loadWnbaPlayerBoxscore`](#loadwnbaplayerboxscore) | [espn_wnba_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_player_boxscores) | 2002+ |
| [`loadWnbaSchedule`](#loadwnbaschedule) | [espn_wnba_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_schedules) | 1997+ |
| [`loadWnbaTeamBoxscore`](#loadwnbateamboxscore) | [espn_wnba_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_team_boxscores) | 2003+ |
| [`loadWnbaDraft`](#loadwnbadraft) | [espn_wnba_draft](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_draft) | 2018+ |
| [`loadWnbaGameRosters`](#loadwnbagamerosters) | [espn_wnba_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_game_rosters) | 2002+ |
| [`loadWnbaOfficials`](#loadwnbaofficials) | [espn_wnba_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_officials) | 2003+ |
| [`loadWnbaPlayerSeasonStats`](#loadwnbaplayerseasonstats) | [espn_wnba_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_player_season_stats) | 1997+ |
| [`loadWnbaRosters`](#loadwnbarosters) | [espn_wnba_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_rosters) | 2002+ |
| [`loadWnbaShots`](#loadwnbashots) | [espn_wnba_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_shots) | 2002+ |
| [`loadWnbaStandings`](#loadwnbastandings) | [espn_wnba_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_standings) | 2002+ |
| [`loadWnbaTeamSeasonStats`](#loadwnbateamseasonstats) | [espn_wnba_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_team_season_stats) | 1997+ |
| [`loadWnbaPlayerCrosswalk`](#loadwnbaplayercrosswalk) | [wnba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_crosswalk) | 2002+ |
| [`loadWnbaScheduleCrosswalk`](#loadwnbaschedulecrosswalk) | [wnba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_crosswalk) | 2002+ |
| [`loadWnbaTeamPowerIndex`](#loadwnbateampowerindex) | [espn_wnba_team_power_index](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_team_power_index) | 2023+ |
| [`loadWnbaTeamCrosswalk`](#loadwnbateamcrosswalk) | [wnba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_crosswalk) | 2002+ |
| [`loadWnbaPlayerCore`](#loadwnbaplayercore) | [espn_wnba_player_core](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_player_core) | 2002+ |
| [`loadWnbaPlayerImpact`](#loadwnbaplayerimpact) | [wnba_player_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_player_impact) | 1997+ |
| [`loadWnbaCurrentImpact`](#loadwnbacurrentimpact) | [wnba_current_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_current_impact) | 2007+ |
| [`loadWnbaShotValuePlayers`](#loadwnbashotvalueplayers) | [wnba_shot_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_shot_value) | 1997+ |
| [`loadWnbaShotValueTeams`](#loadwnbashotvalueteams) | [wnba_shot_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_shot_value) | 1997+ |
| [`loadWnbaPlaytypeImpact`](#loadwnbaplaytypeimpact) | [wnba_playtype_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_playtype_impact) | 2023+ |
| [`loadWnbaStatsCoaches`](#loadwnbastatscoaches) | [wnba_stats_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_coaches) | 1997+ |
| [`loadWnbaStatsDraft`](#loadwnbastatsdraft) | [wnba_stats_draft](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_draft) | 1997+ |
| [`loadWnbaStatsGameRosters`](#loadwnbastatsgamerosters) | [wnba_stats_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_game_rosters) | 1997+ |
| [`loadWnbaStatsMetricCurves`](#loadwnbastatsmetriccurves) | [wnba_stats_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_metric_curves) | 1997+ |
| [`loadWnbaStatsOfficials`](#loadwnbastatsofficials) | [wnba_stats_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_officials) | 2004+ |
| [`loadWnbaStatsPbp`](#loadwnbastatspbp) | [wnba_stats_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_pbp) | 1997+ |
| [`loadWnbaStatsPossessions`](#loadwnbastatspossessions) | [wnba_stats_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_possessions) | 1997+ |
| [`loadWnbaStatsGameLineups`](#loadwnbastatsgamelineups) | [wnba_stats_game_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_game_lineups) | 1997+ |
| [`loadWnbaStatsPlayerBoxscores`](#loadwnbastatsplayerboxscores) | [wnba_stats_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_player_boxscores) | 2026+ |
| [`loadWnbaStatsPlayerGameLogs`](#loadwnbastatsplayergamelogs) | [wnba_stats_player_game_logs](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_player_game_logs) | 1997+ |
| [`loadWnbaStatsRollingWindows`](#loadwnbastatsrollingwindows) | [wnba_stats_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_rolling_windows) | 1997+ |
| [`loadWnbaStatsRosters`](#loadwnbastatsrosters) | [wnba_stats_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_rosters) | 1997+ |
| [`loadWnbaStatsSchedules`](#loadwnbastatsschedules) | [wnba_stats_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_schedules) | 1997+ |
| [`loadWnbaStatsShots`](#loadwnbastatsshots) | [wnba_stats_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_shots) | 1997+ |
| [`loadWnbaStatsTeamBoxscores`](#loadwnbastatsteamboxscores) | [wnba_stats_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_team_boxscores) | 2026+ |
| [`loadWnbaGroups`](#loadwnbagroups) | [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) | one asset |
| [`loadWnbaGroupSeasons`](#loadwnbagroupseasons) | [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) | one asset |
| [`loadWnbaGroupAliases`](#loadwnbagroupaliases) | [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) | one asset |
| [`loadWnbaTeamGroupSeasons`](#loadwnbateamgroupseasons) | [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) | 1997+ |
| [`loadWnbaTeamAliases`](#loadwnbateamaliases) | [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) | one asset |
| [`loadWnbaPlayerAliases`](#loadwnbaplayeraliases) | [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) | one asset |
| [`loadWnbaStatsShotQuality`](#loadwnbastatsshotquality) | [wnba_stats_shot_quality](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_shot_quality) | 2025+ |
| [`loadWnbaStatsTeamStrength`](#loadwnbastatsteamstrength) | [wnba_stats_team_strength](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_team_strength) | 1997+ |
| [`loadWnbaStatsGravity`](#loadwnbastatsgravity) | [wnba_stats_gravity](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_gravity) | 2025+ |
| [`loadWnbaOfficialSeasons`](#loadwnbaofficialseasons) | [espn_wnba_official_seasons](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_official_seasons) | 2013+ |
| [`loadWnbaGameTeamSplits`](#loadwnbagameteamsplits) | [espn_wnba_game_team_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_game_team_splits) | 2007+ |
| [`loadWnbaGamePlayerSplits`](#loadwnbagameplayersplits) | [espn_wnba_game_player_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_game_player_splits) | 2007+ |
| [`loadWnbaShotLineups`](#loadwnbashotlineups) | [wnba_shot_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_shot_lineups) | 1997+ |
| [`loadWnbaCoaches`](#loadwnbacoaches) | [espn_wnba_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_coaches) | 2026+ |
| [`loadWnbaFutures`](#loadwnbafutures) | [espn_wnba_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_futures) | 2026+ |
| [`loadWnbaInjuries`](#loadwnbainjuries) | [espn_wnba_injuries](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_injuries) | 2026+ |
| [`loadWnbaTransactions`](#loadwnbatransactions) | [espn_wnba_transactions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_transactions) | 2026+ |
| [`loadWnbaGameStints`](#loadwnbagamestints) | [wnba_game_stints](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_game_stints) | 1997+ |
| [`loadWnbaGameUnits`](#loadwnbagameunits) | [wnba_game_units](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_game_units) | 1997+ |
| [`loadWnbaGameOnOff`](#loadwnbagameonoff) | [wnba_game_on_off](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_game_on_off) | 1997+ |

## `loadWnbaPbp`

Release: [espn_wnba_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_pbp/play_by_play_{season}.parquet`

:::caution[Coverage]
ESPN sends made free throws with score_value 0 in every season from 2013 to 2019 and on a fifth of them in 2012; those files keep the 0 until they are next rebuilt, so count a made free throw as 1 there. ESPN also left some baskets and free throws out of its feed, so the plays can stop short of the final score: in 16 (2003) and 9 (2013) of 40 sampled games. Files from 2006 to 2022 also carry older column names not listed here (lag_game_half, lead_game_half).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaPbp({ seasons: 2024, columns: ['game_id', 'sequence_number', 'type_text', 'text', 'score_value'] });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_play_number` | `number` | ESPN's play number within the game, starting at 1. Some plays are numbered out of step with the score. Season files carry the corrected order in order_index and in their row order: sort by order_index when the column is there, else by game_play_number. |
| `id` | `string` | Unique play identification number |
| `play_id` | `string` | ESPN play id, the same value as id as an Int64, under the name the game-story and win-probability frames use; sdv-py adds it at load when the release does not ship it. |
| `sequence_number` | `number` | ESPN's sequence number for the play. Don't sort by it: in most games some plays would move out of time order. Season files carry the corrected order in order_index; without that column, use game_play_number. |
| `type_id` | `string` | Type identifier (numeric). |
| `type_text` | `string` | Play type text, passed through verbatim from ESPN. ESPN labels the free-throw play type "MadeFreeThrow" for made AND missed free throws; filter makes vs. misses with scoring_play, not type_text. |
| `text` | `string` | Text description of the play / record. |
| `away_score` | `number` | Away team's score after the play. Rebuilt from the scoring plays in feed order when that reaches the official final (score_source 'rebuilt', or 'patched' where points the feed is missing were filled in from ESPN's scores), otherwise ESPN's per-play value (score_source 'espn'). Seasons published before the repair carry ESPN's per-play value. |
| `home_score` | `number` | Home team's score after the play. Rebuilt from the scoring plays in feed order when that reaches the official final (score_source 'rebuilt', or 'patched' where points the feed is missing were filled in from ESPN's scores), otherwise ESPN's per-play value (score_source 'espn'). Seasons published before the repair carry ESPN's per-play value. |
| `period_number` | `number` | Numeric period (1-4 for quarters; 5+ for OT). |
| `period_display_value` | `string` | Period display label (e.g. '1st Quarter', 'OT'). |
| `clock_display_value` | `string` | Game clock display string (e.g. '8:32'). |
| `scoring_play` | `boolean` | TRUE if the play resulted in points scored. |
| `score_value` | `number` | Point value of the attempt (1 / 2 / 3), carried even on misses (a missed free throw still shows 1); use scoring_play to identify points actually scored. |
| `team_id` | `string` | Unique team identifier. |
| `athlete_id_1` | `string` | Primary athlete identifier (e.g. shooter). |
| `athlete_id_2` | `string` | Secondary athlete identifier (e.g. assister / fouler). |
| `athlete_id_3` | `string` | ESPN athlete id of the third player named on the play; usually null. |
| `wallclock` | `string` | Wallclock. |
| `shooting_play` | `boolean` | TRUE if the play was a shooting attempt. |
| `coordinate_x_raw` | `number` | X coordinate as returned by the API before any adjustment. |
| `coordinate_y_raw` | `number` | Y coordinate as returned by the API before any adjustment. |
| `points_attempted` | `number` | Point value at stake on the play's shot attempt (1, 2, or 3); 0 for non-shooting plays. |
| `short_description` | `string` | Abbreviated ESPN text description of the play. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `season_type` | `number` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `home_team_id` | `string` | Unique identifier for the home team. |
| `home_team_name` | `string` | Home team name. |
| `home_team_mascot` | `string` | Nickname of the home team, for example "Blue Devils". |
| `home_team_abbrev` | `string` | Home team three-letter abbreviation. |
| `home_team_name_alt` | `string` | Alternate versions of the home team abbreviation |
| `away_team_id` | `string` | Unique identifier for the away team. |
| `away_team_name` | `string` | Away team name. |
| `away_team_mascot` | `string` | Nickname of the away team, for example "Tar Heels". |
| `away_team_abbrev` | `string` | Away team three-letter abbreviation. |
| `away_team_name_alt` | `string` | Alternate versions of the away team abbreviation |
| `game_spread` | `number` | The home team's line as ESPN gives it (negative = home favored, e.g. -5.5), the negation of home_team_spread. Null when the game has no line. |
| `home_favorite` | `boolean` | TRUE when the home team is favored by the line (game_spread \< 0, so home_team_spread \> 0; a pick'em keeps the stored flag). Null when the game has no line. |
| `game_spread_available` | `boolean` | Logical (TRUE/FALSE) indicating whether the spread was available from ESPN. Basically, I would just not recommend using any of the spread information, I think I defaulted a lot of them to -2.5 for the home team. Most games probably do not have spread information. This column should really be listed first |
| `home_team_spread` | `number` | The line as the expected home margin (positive = home favored, negative = away favored). Null when the game has no line. |
| `qtr` | `number` | Quarter of the game |
| `time` | `string` | Time left within the period |
| `clock_minutes` | `number` | Clock minutes split from seconds for developer convenience |
| `clock_seconds` | `number` | Clock seconds split from minutes for developer convenience |
| `home_timeout_called` | `boolean` | True when the play is a timeout charged to the home team. |
| `away_timeout_called` | `boolean` | True when the play is a timeout charged to the away team. |
| `half` | `number` | Half of the game |
| `game_half` | `number` | Half of the game |
| `lag_qtr` | `number` | A lag column on the quarter |
| `lead_qtr` | `number` | A lead column on the quarter |
| `lag_half` | `number` | Half of the previous play. |
| `lead_half` | `number` | Half of the next play. |
| `start_quarter_seconds_remaining` | `number` | Quarter seconds remaining at the start of the play (these are more or less code artifacts from other sports, but may eventually be used more seriously) |
| `start_half_seconds_remaining` | `number` | Game half seconds remaining at the start of the play (these are more or less code artifacts from other sports, but may eventually be used more seriously) |
| `start_game_seconds_remaining` | `number` | Game seconds remaining at the start of the play (''') |
| `end_quarter_seconds_remaining` | `number` | Quarter seconds remaining at the end of the play (''') |
| `end_half_seconds_remaining` | `number` | Game half seconds remaining at the end of the play (''') |
| `end_game_seconds_remaining` | `number` | Game seconds remaining at the end of the play (''') |
| `period` | `number` | Period of the game (1-4 quarters; 5+ for OT). |
| `coordinate_x` | `number` | X coordinate on the court (half-court layout). |
| `coordinate_y` | `number` | Y coordinate on the court (half-court layout). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `athlete_name_1` | `string` | Display name of the primary athlete on the play (e.g. the shooter, rebounder, or fouler), per ESPN participant order. |
| `athlete_name_2` | `string` | Display name of the secondary athlete on the play (e.g. the assister or fouled player), when present. |
| `athlete_name_3` | `string` | Display name of the third athlete listed on the play, when present. |
| `type_abbreviation` | `string` | Play type abbreviation |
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
| `team_fouls_period` | `number` | On a foul row, the fouling team's counted fouls in the foul period so far, this one included, Int32. A pro (NBA, WNBA) foul period is the period, and every foul counts but an offensive foul, a charge, a technical or a defensive three seconds; a college one is the half (the quarter in a quarters game, and an overtime continues the last regulation period's count), and every foul counts but a technical (ESPN names no technical's class). A technical row reads the count so far. Null off fouls, in a game whose first period has no clock, and in a 10-minute-quarters game whose league is not given (it fits both the WNBA and women's college). |
| `in_penalty` | `boolean` | On a foul row, True when team_fouls_period has reached the penalty: a pro team's fifth foul of a quarter, fourth of an overtime, or second in the period's last two minutes; a college team's seventh of a half (the one-and-one; the tenth is the double bonus) or fifth of a quarter. A pro game in halves (the WNBA through 2005) applies the pro rule per half, with no fourth-foul rule in overtime. Null off fouls, on a foul with no clock, and in a 10-minute-quarters game whose league is not given (it fits both the WNBA and women's college). |
| `is_foul_to_give` | `boolean` | True on a non-shooting defensive foul (personal, take, loose ball, blocking or inbound; never a transition take or clear-path foul, which give free throws and the ball at any count) that leaves the fouling team short of the penalty, with a shot clock (24 seconds; 30 in the halves era through 2005) or less left in the period; False otherwise. Null on a row with no clock and in a 10-minute-quarters game whose league is not given (it fits both the WNBA and women's college). |
| `is_intentional_foul` | `boolean` | True on a non-shooting defensive foul by the trailing team, down 1 to 10 points before the play, in the last 60 seconds of regulation's last period or of an overtime (the foul to stop the clock, not the officials' intentional-foul call); False otherwise. Null on a row with no clock and in a game where no made shot moves the home score (a truncated frame). |
| `two_for_one` | `string` | Pro quarters games only, on every row of the possession: the 2-for-1 choice when the change clock (the previous possession's last row in the period; a period's first possession, its own first row) falls in (33, 46] seconds: went when the first field-goal attempt leaves at least 27 seconds, held when not and the possession ends with 24 or fewer left, other otherwise. Null outside the window, on a row in no possession, and in college and halves games. |
| `is_transition` | `boolean` | On every row of the possession: True when it starts after a made field goal or free throw, a defensive rebound or a live-ball turnover, has no team timeout before its first shot (is_ato), and gets that first field-goal attempt within 8 seconds (pro) or 10 (college) of the previous possession's last play (a substitution, timeout, foul or technical free throw logged after it does not count), or of its last row when the possession opens on the defensive rebound; False otherwise; null on a row in no possession and in a 10-minute-quarters game whose league is not given (it fits both the WNBA and women's college). |
| `is_garbage_time` | `boolean` | On every row of the possession: True when some row of it, in regulation's last period, has a margin of 25 or more with 10:00 or less left, 20 with 5:00, or 15 with 2:00 (bigballR's bands), or comes in an overtime with a margin of 15 or more. ESPN names no on-floor players, so bigballR's starters clause is not applied. False otherwise; null on a row in no possession. |
| `possession_number` | `number \| bigint` | The play's possession, 1-based within the game, Int64: a field-goal attempt, a free throw that is not a technical, a turnover or a rebound names the offense, and a possession runs until such a play is the other team's or the period ends. Null on a play before its period's first play that names an offense. |
| `offense_team_id` | `string` | ESPN team id of the possession's offense, Int32; null where possession_number is. |
| `chance_number` | `number \| bigint` | 1 + the possession's offensive rebounds before this play (team rebounds included; not the dead-ball one between two free throws, one after a technical free throw or one with no time left). Null where possession_number is null. |
| `is_second_chance_possession` | `boolean` | The play's possession has an offensive rebound (true on every play of it, before the rebound too). Null where possession_number is null. |
| `is_second_chance_play` | `boolean` | The play is after the possession's first offensive rebound, to the end of the possession (chance_number \>= 2); the rebound itself is not, nor are the free throws of a technical called after the side's own basket. Defensive plays in the window are flagged but count nothing. Null where possession_number is null. |
| `sc_play_pts` | `number \| bigint` | Points the offense scored on this play as a counted second-chance make: 2, 3 or 1 (a free throw), else 0. A free throw's row whose text tells other baskets too counts each: at least 1, less what the other team's score rose on the row, at most what the offense's rose. |
| `shot_value` | `number` | 2 or 3 on a field-goal attempt, made or missed: from the text ("three point"), else ``type_text``, ``points_attempted``, a make's ``score_value``, or 2 for a layup, dunk, hook or tip. Null when none of them gives a value: a miss reading only "24-foot jumper" (older NBA and WNBA) and a few makes. In the 2005 to 2010 files; the other seasons get it when they are next rebuilt. |

## `loadWnbaPercentiles`

Release: [espn_wnba_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_percentiles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_percentiles/percentiles_{season}.parquet`

:::caution[Coverage]
The 1st to 99th percentile of a season's WNBA team-games (regular season and playoffs): 99 rows a season, one per percentile, one column per team-game rate, built by sportsdataverse.analytics.basketball_percentiles.basketball_percentiles. Each column is ranked on its own, so a row is not one team's game, and a high rung of tov_pct is a turnover-prone game. The rates are the game page's own. The All-Star games and the Commissioner's Cup final are left out. Season is the year of play.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaPercentiles({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_percentiles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPercentilesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pctile` | `number` | Rung of the ladder, 0.01 to 0.99. Every other cell is the value at that quantile of the season's team-games. |
| `pts` | `number` | Points scored by a team in a game. |
| `possessions` | `number` | Estimated possessions in the game. |
| `pace` | `number` | Possessions per 40 minutes. |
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
| `season` | `number \| bigint` | Season year (the year the season ends in; WNBA seasons are single-year). |
| `team_games` | `number \| bigint` | Regular-season and playoff team-games the ladder ranks. ESPN has no box score for about one game in ten of 2004. |

## `loadWnbaPlayerBoxscore`

Release: [espn_wnba_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_player_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_player_boxscores/player_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaPlayerBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_player_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPlayerBoxscoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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
| `did_not_play` | `boolean` | TRUE if the player did not appear in the game. |
| `reason` | `string` | ESPN's reason a player did not play, for example "COACH'S DECISION". |
| `active` | `boolean` | TRUE if the row represents an active record (player / team / season). |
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

## `loadWnbaSchedule`

Release: [espn_wnba_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_schedules/wnba_schedule_{season}.parquet`

:::caution[Coverage]
The JS loader returns the release as published; sdv-py also post-processes it in Python (`_retype_exhibitions`), which this sdv-py note describes: type_abbreviation and type_id differ from the release for the 2001 and 2002 All-Star games, which ESPN files as STD: the loader types them ALLSTAR (type_id 4); sportsdataverse._common.schedule_types.STD_TYPED_EXHIBITIONS lists them.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaSchedule({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaScheduleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `id` | `string` | ESPN game id, the same value as game_id. |
| `uid` | `string` | ESPN UID string. |
| `date` | `string` | Date in YYYY-MM-DD format. |
| `attendance` | `number` | Reported attendance. |
| `time_valid` | `boolean` | True when ESPN lists a confirmed start time; false when the time is still to be announced. |
| `neutral_site` | `boolean` | Neutral site. |
| `conference_competition` | `boolean` | Conference competition. |
| `play_by_play_available` | `boolean` | ESPN's flag for whether play-by-play data is available for the game, passed through from the schedule feed. |
| `recent` | `boolean` | ESPN's flag for a recently played game. |
| `start_date` | `string` | Start date (YYYY-MM-DD). |
| `broadcast` | `string` | Networks and streams showing the game, separated by slashes. |
| `highlights` | `string` | JSON-encoded list of the game's video highlight entries from the ESPN schedule feed; an empty list reads "[]". |
| `notes_type` | `string` | Type of ESPN's note on the game ("event" for a named event or round); empty when there is none. |
| `notes_headline` | `string` | ESPN's headline for the game, such as the tournament and round; empty when there is none. |
| `broadcast_market` | `string` | Market of the listed broadcast ("national", "home" or "away"); empty when none is listed. |
| `broadcast_name` | `string` | Network or stream of the listed broadcast; empty when none is listed. |
| `type_id` | `string` | ESPN code for the kind of game; type_abbreviation spells it out. |
| `type_abbreviation` | `string` | ESPN's kind of game, for example "STD" (standard), "ALLSTAR", "SEMI" or "FINAL" (a playoff round). |
| `venue_id` | `string` | Unique venue identifier. |
| `venue_full_name` | `string` | Venue full name. |
| `venue_address_city` | `string` | Venue address city. |
| `venue_address_state` | `string` | Venue address state / region. |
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
| `home_linescores` | `string` | Stringified list of the home team's period-by-period scores from the ESPN schedule feed. |
| `home_records` | `string` | Stringified list of the home team's record summaries (overall/home/away) from the ESPN schedule feed. |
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
| `away_linescores` | `string` | Stringified list of the away team's period-by-period scores from the ESPN schedule feed. |
| `away_records` | `string` | Stringified list of the away team's record summaries (overall/home/away) from the ESPN schedule feed. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `season_type` | `number` | ESPN season phase: 2 for the regular season, 3 for the postseason. |
| `home_logo_dark` | `string` | URL of the home team's ESPN logo image in its dark version. |
| `away_logo_dark` | `string` | URL of the away team's ESPN logo image in its dark version. |
| `status_type_alt_detail` | `string` | Overtime label for a game that went past regulation ("OT", "2OT"); null otherwise. |
| `game_json` | `boolean` | True when the wehoop-wnba-raw repository holds the processed (final) game JSON file for this game, the file game_json_url points to. |
| `game_json_url` | `string` | URL of the game's processed JSON file in the wehoop-wnba-raw GitHub repository (a raw.githubusercontent.com link); null for games without one. |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `PBP` | `boolean` | True when processed play-by-play data for the game is present in the sportsdataverse data release. |
| `team_box` | `boolean` | True when a team box score is available for the game. |
| `player_box` | `boolean` | True when a player box score is available for the game. |

## `loadWnbaTeamBoxscore`

Release: [espn_wnba_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_team_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_team_boxscores/team_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaTeamBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_team_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaTeamBoxscoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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
| `lead_changes` | `string` | Times the lead changed hands in the game. |
| `lead_percentage` | `string` | Share of game time the team spent in the lead, as reported by ESPN. |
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

## `loadWnbaDraft`

Release: [espn_wnba_draft](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_draft) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_draft/draft_{season}.parquet`

:::caution[Coverage]
ESPN has no WNBA drafts before 2018 (the site and core draft endpoints return no picks); load_wnba_stats_draft covers 1997 onward, keyed on WNBA Stats ids.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2018) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaDraft({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_draft(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaDraftRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `round` | `number` | Draft round the pick was made in, starting at 1. |
| `round_display_name` | `string` | Human-readable label for the draft round, read from the ESPN round object's displayName falling back to its name; null whenever ESPN ships the modern flat picks array with no round objects, which is the case for every published season. |
| `pick` | `number` | Pick number within the round. |
| `overall_pick` | `number` | Pick number counted across all rounds. |
| `pick_traded` | `string` | ESPN's pick-level traded flag stringified as TRUE or FALSE, marking selections made with a pick that had changed hands (17 of the 45 published 2026 picks are TRUE). |
| `pick_notes` | `string` | Free-text annotation ESPN attaches to a pick, taken from notes and falling back to note; empty for every pick published so far. |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `athlete_uid` | `string` | ESPN athlete UID (universal identifier). |
| `athlete_guid` | `string` | ESPN athlete GUID. |
| `athlete_first_name` | `string` | Given name of the drafted player. Null on every pick in the 2026 file. |
| `athlete_last_name` | `string` | Family name of the drafted player. Null on every pick in the 2026 file. |
| `athlete_full_name` | `string` | Full name of the drafted player as listed on the ESPN pick (e.g., "Azzi Fudd"). |
| `athlete_display_name` | `string` | Athlete display name (full). |
| `athlete_short_name` | `string` | Athlete short display name. |
| `athlete_height` | `string` | Listed height of the drafted player as a feet-and-inches string (e.g., "6'4\""). |
| `athlete_weight` | `string` | Listed weight of the drafted player as a string. Null on every pick in the 2026 file. |
| `athlete_position_abbreviation` | `string` | Athlete position abbreviation (G / F / C). |
| `athlete_position_name` | `string` | Athlete position ('Guard', 'Forward', 'Center'). |
| `athlete_headshot_href` | `string` | Athlete headshot image URL. |
| `college_id` | `string` | ESPN id of the player's college; null when ESPN lists none. |
| `college_name` | `string` | Name of the player's college; null when ESPN lists none. |
| `college_short_name` | `string` | Shortened name of the drafted player's college. Null on every pick in the 2026 file. |
| `college_abbreviation` | `string` | Short code for the drafted player's school, read from the athlete's ESPN college block; null throughout the published data because ESPN ships no college block on these picks. |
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

## `loadWnbaGameRosters`

Release: [espn_wnba_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_game_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_game_rosters/game_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGameRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_game_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGameRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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
| `athlete_first_name` | `string` | Player's first (given) name, as a separate field alongside the display and short names. It may be empty; it was null on every row in the 2024 file, so athlete_display_name is the reliable name column. |
| `athlete_last_name` | `string` | Player's last (family) name, as a separate field alongside the display and short names. It may be empty; it was null on every row in the 2024 file, so athlete_display_name is the reliable name column. |
| `athlete_jersey` | `string` | Athlete jersey number. |
| `athlete_position` | `string` | Athlete position. |
| `athlete_headshot` | `string` | Direct link to the player's ESPN headshot image, always of the form https://a.espncdn.com/i/headshots/wnba/players/full/\{athlete_id\}.png, and null for the few players ESPN has no photo for. |
| `starter` | `boolean` | TRUE if the player was in the starting lineup; FALSE otherwise. |
| `did_not_play` | `boolean` | TRUE if the player did not appear in the game. |
| `active` | `boolean` | TRUE if the row represents an active record (player / team / season). |
| `ejected` | `boolean` | TRUE if the player was ejected from the game. |
| `reason` | `string` | Reason. |

## `loadWnbaOfficials`

Release: [espn_wnba_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_officials/officials_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaOfficials({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `game_id` | `string` | Unique game identifier. |
| `official_id` | `string` | Unique official / referee identifier. |
| `official_uid` | `string` | ESPN's global uid string for the official, carried straight through from the officials payload; the Core v2 items ESPN serves omit it, so it is null in every published season. |
| `official_full_name` | `string` | The official's full name, taken from ESPN fullName and falling back to displayName; it equals first plus last name on every published row. |
| `official_display_name` | `string` | ESPN's display rendering of the official's name, which is byte-identical to official_full_name on every published row and therefore adds nothing. |
| `official_first_name` | `string` | Given name of the official as ESPN splits it out, the leading token of official_full_name. |
| `official_last_name` | `string` | Family name of the official as ESPN splits it out, the trailing token of official_full_name, with hyphenated surnames kept intact. |
| `official_order` | `number` | ESPN's 1-based position of the official within that game's crew; most games run 1 through 3 for a three-person crew and 40 of 573 games in 2024-2025 add a fourth. |
| `position_name` | `string` | Listed roster position ('Guard', 'Forward', 'Center'). |
| `position_display_name` | `string` | Position display name. |

## `loadWnbaPlayerSeasonStats`

Release: [espn_wnba_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_player_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_player_season_stats/player_season_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaPlayerSeasonStats({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_player_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPlayerSeasonStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `athlete_display_name` | `string` | Athlete display name (full). |
| `athlete_first_name` | `string` | Player's given name (e.g., "Nneka"); null on many rows where the source did not supply it. |
| `athlete_last_name` | `string` | Player's family name (e.g., "Ogwumike"); null on many rows where the source did not supply it. |
| `athlete_position_abbreviation` | `string` | Athlete position abbreviation (G / F / C). |
| `athlete_jersey` | `string` | Athlete jersey number. |
| `team_id` | `string` | Unique team identifier. |
| `team_display_name` | `string` | Full team display name. |
| `category` | `string` | Category label. |
| `stat_label` | `string` | Short abbreviated label for the statistic on this row (e.g., "GP", "MIN", "PTS"). |
| `stat_name` | `string` | Internal stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_description` | `string` | ESPN's prose definition of the statistic on this row, for example The average number of points scored per game for avgPoints; combined made-attempted stats carry both halves joined by a hyphen. |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadWnbaRosters`

Release: [espn_wnba_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_rosters/rosters_{season}.parquet`

:::caution[Coverage]
ESPN serves only current rosters, so past seasons come from its box scores: a row per team and player listed for a game, with age, experience and status null. roster_source marks those rows; the 2024 to 2026 files lack that column (2024 and 2025 are box-score rosters too). load_wnba_stats_rosters covers 1997 onward, keyed on WNBA Stats ids, and load_wnba_player_crosswalk maps them to ESPN athlete ids.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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
| `roster_source` | `string` | Where the row comes from: "derived_from_box_scores" (built from the season's box scores) or "espn_team_page" (ESPN's own roster page). Null or absent for 2024 to 2026, published before the column existed. |

## `loadWnbaShots`

Release: [espn_wnba_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_shots/shots_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaShots({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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
| `athlete_name_1` | `string` | Display name of the shooter, per ESPN participant order. |
| `athlete_name_2` | `string` | Display name of the secondary athlete on the shot (typically the assister), when present. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_mascot` | `string` | ESPN mascot (nickname) of the shooting team. |
| `team_abbrev` | `string` | Abbreviation for team. |

## `loadWnbaStandings`

Release: [espn_wnba_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_standings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_standings/standings_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStandings({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_standings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStandingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `group_id` | `string` | ESPN group id. |
| `group_name` | `string` | Full name of the standings group (conference) the team is listed under, e.g. "Eastern Conference". |
| `group_abbreviation` | `string` | Abbreviation of the standings group (conference) the team is listed under, e.g. "E" or "W". |
| `group_short_name` | `string` | Short label of the standings group node the team sits under, read from ESPN shortName; the WNBA conference nodes ship only name and abbreviation, so it is null on every published row. |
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
| `stat_name` | `string` | Internal stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_short_display_name` | `string` | Short display label for the standings stat as used in column headers, e.g. "PPG", "OPP PPG", or "DIFF". |
| `stat_description` | `string` | ESPN's long-form explanation of the standings stat, such as Clinched Best League Record for clincher or Record last 10 games for lasttengames. |
| `stat_abbreviation` | `string` | ESPN's abbreviation for the standings stat, which can differ from stat_short_display_name (playoffSeed is SEED here but POS there) and is null on the record-split rows such as Home and vs. Conf. |
| `stat_type` | `string` | Stat type code (e.g. "win", "loss"). |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadWnbaTeamSeasonStats`

Release: [espn_wnba_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_team_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_team_season_stats/team_season_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaTeamSeasonStats({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_team_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaTeamSeasonStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `team_id` | `string` | Unique team identifier. |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_display_name` | `string` | Full team display name. |
| `team_short_display_name` | `string` | Short team display name (e.g. 'Aces'). |
| `team_color` | `string` | Team primary color (hex without leading '#'). |
| `team_alternate_color` | `string` | Team alternate color (hex without leading '#'). |
| `team_logo` | `string` | Team logo image URL. |
| `category` | `string` | Category label. |
| `stat_label` | `string` | Short abbreviated label for the statistic the row reports (e.g., "RPG", "AST/TO", "GP"). |
| `stat_name` | `string` | Internal stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_description` | `string` | Human-readable description of the statistic the row reports. |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadWnbaPlayerCrosswalk`

Release: [wnba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_crosswalk/wnba_player_crosswalk_{season}.parquet`

:::caution[Coverage]
wnba_player_id is Int64, as WNBA Stats ships player_id / person_id, so the bridge joins without a cast.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaPlayerCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_player_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPlayerCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `espn_team_id` | `string` | ESPN team id (canonical key). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `player_name` | `string` | Player name. |
| `espn_athlete_id` | `string` | ESPN athlete id. |
| `espn_full_name` | `string` | ESPN full name. |
| `espn_jersey` | `string` | ESPN jersey number. |
| `espn_position` | `string` | ESPN position abbreviation. |
| `wnba_player_id` | `string` | Player identifier on stats.wnba.com matched to the ESPN player. |
| `wnba_player_name` | `string` | Player display name on the stats.wnba.com side of the crosswalk. |
| `wnba_jersey_num` | `string` | Jersey number listed on the stats.wnba.com side of the crosswalk. |
| `wnba_position` | `string` | Position listed on the stats.wnba.com side of the crosswalk. |
| `fox_athlete_id` | `string` | Fox athlete id (NA if unmatched). |
| `fox_player` | `string` | Fox player name (NA if unmatched). |
| `fox_jersey` | `string` | Fox jersey number (NA if unmatched). |
| `fox_position_group` | `string` | Fox position group label (NA if unmatched). |
| `yahoo_player_id` | `string` | Yahoo player id (NA placeholder). |
| `yahoo_player_name` | `string` | Yahoo player name (NA placeholder). |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |
| `match_keys` | `string` | NA (reserved for future use). |

## `loadWnbaScheduleCrosswalk`

Release: [wnba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_crosswalk/wnba_schedule_crosswalk_{season}.parquet`

:::caution[Coverage]
wnba_game_id stays String, the WNBA Stats game id's dtype; the wnba_*_team_id bridge ids are Int64, as WNBA Stats ships team_id.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaScheduleCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_schedule_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaScheduleCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `wnba_game_id` | `string` | Game identifier on stats.wnba.com matched to the ESPN game. |
| `wnba_game_code` | `string` | stats.wnba.com game code (date/matchup slug) for the matched game. |
| `wnba_home_team_id` | `string` | Home team identifier on stats.wnba.com for the matched game. |
| `wnba_away_team_id` | `string` | Away team identifier on stats.wnba.com for the matched game. |
| `fox_game_id` | `string` | Fox Sports game id (string), filled when the crosswalk is built with fox=True from Fox's per-date scoreboard, matched on the US-Eastern date and the two teams in either home/away order; null otherwise and where Fox lists no matching game. |
| `fox_home_team_id` | `string` | Fox Sports team id of the side Fox calls home in fox_game_id, filled with fox=True; at a neutral site it can be the reverse of home_espn_team_id. Null when fox_game_id is. |
| `fox_away_team_id` | `string` | Fox Sports team id of the side Fox calls away in fox_game_id, filled with fox=True; at a neutral site it can be the reverse of away_espn_team_id. Null when fox_game_id is. |
| `yahoo_game_id` | `string` | Yahoo Sports game id, wnba.g.\<YYYYMMDD US-Eastern date\>\<home Yahoo team id, 3 digits\>, filled when built with yahoo=True and checked against the ids Yahoo lists, so a neutral-site game carries the side Yahoo calls home; null otherwise and where Yahoo lists no such game (a non-Division-I home team). |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |

## `loadWnbaTeamPowerIndex`

Release: [espn_wnba_team_power_index](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_team_power_index) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_team_power_index/team_power_index_{season}.parquet`

:::caution[Coverage]
ESPN's WNBA Basketball Power Index table, one row per team and read date (as_of_date): the rating, its offense and defense parts, projected record, playoff odds and draft slot. Seasons to 2025 were read once and hold the last table ESPN computed; from 2026 a row per team is added every day, so keep the last as_of_date for the newest table. last_updated says when ESPN computed it.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2023) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaTeamPowerIndex({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_team_power_index(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaTeamPowerIndexRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | UTC date the table was read from ESPN. The current season has one read a day; a season finished before daily reads began has one. Use `last_updated` for the age of the ratings. |
| `league` | `string` | League of the table, always `wnba` here. |
| `season` | `number \| bigint` | Season, the calendar year it is played in. |
| `last_updated` | `Date` | UTC time ESPN stamps on the table. It can predate the rest of the row: NFL 2022 and NBA 2022 say December 2022 beside a full-season record. |
| `team_id` | `string` | ESPN team identifier, the same id as the league's ESPN schedule and roster loaders. |
| `team_uid` | `string` | ESPN composite unique identifier for the team, combining the sport, league and team ids. |
| `team_abbreviation` | `string` | ESPN's team abbreviation. |
| `team_display_name` | `string` | Full team name including location. |
| `team_short_display_name` | `string` | Shortened team name ESPN uses where space is tight. |
| `team_nickname` | `string` | Always null: ESPN sends no nickname for WNBA teams in this table. |
| `bpi` | `number` | Basketball Power Index: expected point margin against an average opponent on a neutral court. |
| `bpirank` | `number` | Rank by `bpi` in the league, 1 the strongest. |
| `bpioffense` | `number` | Offensive part of `bpi`, in points; the two parts add up to `bpi`. |
| `bpidefense` | `number` | Defensive part of `bpi`, in points, where a higher value is a better defense. |
| `numwins` | `number` | Regular-season wins. |
| `numlosses` | `number` | Regular-season losses. |
| `numwins_projections` | `number` | `numwins` as ESPN repeats it in its projections block. |
| `numlosses_projections` | `number` | `numlosses` as ESPN repeats it in its projections block. |
| `projectedw` | `number` | Projected overall wins: results to date plus BPI projections of the games left. |
| `projectedl` | `number` | Projected overall losses: results to date plus BPI projections of the games left. |
| `chancemakeplayoffs` | `number` | Chance to make the playoffs, as a percentage. |
| `projdraftslot` | `number` | Projected draft slot of the team's own pick. |
| `chancemakeplayoffs_playoffs` | `number` | `chancemakeplayoffs` as ESPN repeats it in its playoffs block. |
| `chancemakesemifinals` | `number` | Chance to reach the semifinals, as a percentage. |
| `chancemakefinals` | `number` | Chance to reach the WNBA Finals, as a percentage. |
| `chancechampion` | `number` | Chance to win the championship, as a percentage. |

## `loadWnbaTeamCrosswalk`

Release: [wnba_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_crosswalk/wnba_team_crosswalk_{season}.parquet`

:::caution[Coverage]
wnba_team_id is Int64, as WNBA Stats ships team_id, so the bridge joins without a cast.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaTeamCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_team_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaTeamCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `espn_team_id` | `string` | ESPN team id (canonical key). |
| `espn_abbreviation` | `string` | ESPN abbreviation. |
| `espn_display_name` | `string` | ESPN display name (school + mascot). |
| `espn_short_name` | `string` | ESPN short name. |
| `espn_location` | `string` | ESPN school/location only. |
| `espn_mascot` | `string` | ESPN team mascot/nickname. |
| `wnba_team_id` | `string` | WNBA Stats team id. |
| `wnba_team_tricode` | `string` | WNBA Stats tricode. |
| `wnba_team_name` | `string` | WNBA Stats team name. |
| `wnba_team_city` | `string` | WNBA Stats team city. |
| `wnba_team_slug` | `string` | WNBA Stats team slug. |
| `fox_team_id` | `string` | Fox Bifrost team id (NA if unmatched). |
| `fox_team_name` | `string` | Fox team name (NA if unmatched). |
| `yahoo_team_id` | `string` | Dotted Yahoo Sports team id (e.g. 'wnba.t.4'), filled when built with yahoo=True from Yahoo's team listing joined on full name, short name, then nickname; null otherwise and where no Yahoo team matched. |
| `yahoo_team_abbreviation` | `string` | Yahoo Sports team abbreviation for yahoo_team_id; null when yahoo_team_id is. |
| `yahoo_team_name` | `string` | Yahoo Sports full team name for yahoo_team_id; null when yahoo_team_id is. |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |

## `loadWnbaPlayerCore`

Release: [espn_wnba_player_core](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_player_core) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_player_core/player_core_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaPlayerCore({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_player_core(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPlayerCoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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
| `birth_country` | `string` | Country where the player was born, as listed on the player's ESPN profile (e.g., "USA", "England"); null when not listed. |
| `jersey` | `string` | Jersey number worn by the player. |
| `position_id` | `string` | Unique position identifier. |
| `position_name` | `string` | Listed roster position ('Guard', 'Forward', 'Center'). |
| `position_abbreviation` | `string` | Position abbreviation ('G' / 'F' / 'C'). |
| `position_display_name` | `string` | Position display name. |
| `college_id` | `string` | Unique identifier for college. |
| `current_team_id` | `string` | Unique ESPN identifier of the player's current WNBA team. |
| `headshot_href` | `string` | Headshot image URL. |
| `experience_years` | `number` | Experience years. |
| `status_id` | `string` | Status identifier. |
| `status_name` | `string` | Status label. |
| `status_type` | `string` | Status type. |
| `draft_year` | `number` | Draft year (4-digit). |
| `draft_round` | `number` | Round of the draft selection. |
| `draft_selection` | `number` | Draft selection. |
| `active` | `boolean` | TRUE if the row represents an active record (player / team / season). |

## `loadWnbaPlayerImpact`

Release: [wnba_player_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_player_impact) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_player_impact/wnba_player_impact_{season}.parquet`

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
const rows = await sdv.wnba.loadWnbaPlayerImpact({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_player_impact(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPlayerImpactRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Unique player identifier. |
| `player_name` | `string` | Player name. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `teams` | `string` | Nested list of member-team membership spans. |
| `season` | `number \| bigint` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `o_rapm` | `number` | Offensive RAPM: ridge-regularized on/off impact on team offense, in points per 100 possessions, at the fixed WNBA penalty described under rapm. |
| `d_rapm` | `number` | Defensive RAPM: ridge-regularized on/off impact on team defense, in points per 100 possessions, at the fixed WNBA penalty described under rapm. |
| `rapm` | `number` | Total RAPM: offensive plus defensive regularized on/off impact, in points per 100 possessions. The ridge penalty is one fixed WNBA value (1,931, sportsdataverse.nba.nba_rapm.RAPM_PENALTY) in every season and season type, so the scale compares across seasons (regular-season sd 1.47 to 2.13 per 100 over players with 200 possessions, 1997-2026; fewer possessions shrink harder, so part of a spread difference is sample size). Seasons published before November 2026 were fit at a per-season RidgeCV pick: 1,931 in 23 of 30 regular seasons, but 5,179 or 13,895 in 1999, 2001, 2002, 2004, 2011, 2014 and 2016 (sd 0.32 to 0.93 there) and 268 to 100,000 in the playoffs. Do not compare those seasons with others or with values fit at the fixed penalty. |
| `off_poss` | `number \| bigint` | Offensive possessions the player was on the floor for in the RAPM sample. |
| `def_poss` | `number \| bigint` | Defensive possessions the player was on the floor for in the RAPM sample. |
| `o_adj_rapm` | `number` | Offensive prior-informed RAPM per 100 possessions: the ridge fit shrunk toward the player's box-score (SPM) prior. In releases fit with sportsdataverse-py #1137 or later it is relative to an average player, up to any offset the SPM prior carries (possession-weighted league mean near 0: 2025 +0.45). A player with no prior (a rookie, or no previous-season SPM) is shrunk toward 0 instead. Releases fit before #1137, whatever their build date, fit no intercept, so the league's points per possession leaked into every coefficient: o_adj_rapm averaged about +10.97 and d_adj_rapm -9.60 (2025), a thinly-used player kept less of that offset, and only their sum, adj_rapm, read on a common scale. |
| `d_adj_rapm` | `number` | Defensive prior-informed RAPM per 100 possessions, positive for a defender who lowers opponent scoring. In releases fit with sportsdataverse-py #1137 or later it is relative to an average player, up to any offset the SPM prior carries (possession-weighted league mean near 0: 2025 +0.11). Releases fit before #1137, whatever their build date, averaged about -9.60 here (see o_adj_rapm). |
| `adj_rapm` | `number` | Total prior-informed RAPM per 100 possessions, exactly the sum of o_adj_rapm and d_adj_rapm. Releases fit with sportsdataverse-py #1137 or later fit the ridge with an unpenalized intercept; releases fit before it (whatever their build date) fit none, which leaned this total toward heavy-minute players. Releases fit with #1150 or later also use one ridge penalty per league (NBA 3,728, WNBA 2,683) and the SPM prior doubled (nba_adj_rapm.ADJ_RAPM_PENALTY / ADJ_RAPM_PRIOR_SCALE); earlier ones took a per-season RidgeCV pick, whose spread collapsed in some seasons (WNBA 2004 sd 0.64 against plain RAPM's 1.47). |
| `ospm` | `number` | Offensive statistical plus-minus: box-score features regressed onto the offensive RAPM target, per 100 possessions. |
| `dspm` | `number` | Defensive statistical plus-minus: box-score features regressed onto the defensive RAPM target, per 100 possessions. |
| `spm` | `number` | Statistical plus-minus: offensive plus defensive box-score estimate of the RAPM target, per 100 possessions. |
| `min` | `number` | Minutes played. |
| `gp` | `number \| bigint` | Games played. |
| `obpm` | `number` | Offensive box plus-minus per 100 possessions for this season and season type only, team-adjusted on its own so a team's minute-weighted obpm is its offensive rating minus the league's, divided by 5 (a traded player counted with their first team; league minute-weighted mean near 0). Releases fit before sportsdataverse-py #1148 put the whole team adjustment here (regular-season league minute-weighted mean about -2.9). |
| `dbpm` | `number` | Defensive box plus-minus per 100 possessions for this season and season type only: bpm minus obpm, so a team's minute-weighted dbpm is (the league's offensive rating minus its defensive rating) / 5, positive for a good defense (league minute-weighted mean near 0). Releases fit before sportsdataverse-py #1148 left it unadjusted (regular-season league minute-weighted mean about +2.9, mostly positive). |
| `bpm` | `number` | Box plus-minus (BPM 2.0) per 100 possessions for this season and season type only, not a career value: the box-score estimate of total impact. The team adjustment makes a team's minute-weighted bpm its net rating per 100 divided by 5 (the five %Min slots sum to the net rating; a traded player's minutes count with the first team they appear for in the logs). Releases fit before sportsdataverse-py #1148 targeted the full net rating, five times BPM 2.0's team mean. |
| `war` | `number` | Wins above replacement implied by the player's impact and playing time, calibrated from team points-per-win. |
| `boban_filtered_skill` | `number` | BOBAN Kalman-filtered estimate of the player's current skill level. |
| `boban_projected_rating` | `number` | BOBAN projected forward rating, including the empirical aging-curve drift. |
| `boban_projected_sd` | `number` | Posterior standard deviation of the BOBAN projected rating. |
| `darko_filtered_skill` | `number` | Deprecated alias of boban_filtered_skill, kept for one release; use that column. |
| `darko_projected_rating` | `number` | Deprecated alias of boban_projected_rating, kept for one release; use that column. |
| `darko_projected_sd` | `number` | Deprecated alias of boban_projected_sd, kept for one release; use that column. |
| `o_rapm_n` | `number \| bigint` | Possessions o_rapm is measured over: off_poss, their offensive possessions. o_rapm_rank and o_rapm_pct are set only when it reaches 610, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `d_rapm_n` | `number \| bigint` | Possessions d_rapm is measured over: def_poss, their defensive possessions. d_rapm_rank and d_rapm_pct are set only when it reaches 1,200, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `rapm_n` | `number \| bigint` | Possessions rapm is measured over: off_poss + def_poss, their possessions at both ends. rapm_rank and rapm_pct are set only when it reaches 1,600, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `o_adj_rapm_n` | `number \| bigint` | Possessions o_adj_rapm is measured over: off_poss, their offensive possessions. o_adj_rapm_rank and o_adj_rapm_pct are set only when it reaches 610, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `d_adj_rapm_n` | `number \| bigint` | Possessions d_adj_rapm is measured over: def_poss, their defensive possessions. d_adj_rapm_rank and d_adj_rapm_pct are set only when it reaches 1,200, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `adj_rapm_n` | `number \| bigint` | Possessions adj_rapm is measured over: off_poss + def_poss, their possessions at both ends. adj_rapm_rank and adj_rapm_pct are set only when it reaches 1,600, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `ospm_n` | `number \| bigint` | Possessions ospm is measured over: off_poss, their offensive possessions. ospm_rank and ospm_pct are set only when it reaches 610, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `dspm_n` | `number \| bigint` | Possessions dspm is measured over: def_poss, their defensive possessions. dspm_rank and dspm_pct are set only when it reaches 1,200, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `spm_n` | `number \| bigint` | Possessions spm is measured over: off_poss + def_poss, their possessions at both ends. spm_rank and spm_pct are set only when it reaches 1,600, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `obpm_n` | `number \| bigint` | Possessions obpm is measured over: off_poss, their offensive possessions. obpm_rank and obpm_pct are set only when it reaches 610, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `dbpm_n` | `number \| bigint` | Possessions dbpm is measured over: def_poss, their defensive possessions. dbpm_rank and dbpm_pct are set only when it reaches 1,200, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `bpm_n` | `number \| bigint` | Possessions bpm is measured over: off_poss + def_poss, their possessions at both ends. bpm_rank and bpm_pct are set only when it reaches 1,600, the WNBA sample at which a player's on-court rating of the same side is half signal (sportsdataverse._common.rate_gates.ON_OFF_MIN_N); a regularized or box rating is less noisy, so the gate is conservative. |
| `war_n` | `number \| bigint` | Possessions behind war: off_poss + def_poss. war is a count, not a rate, so its rank has no sample gate. |
| `boban_filtered_skill_n` | `number \| bigint` | Possessions behind boban_filtered_skill: off_poss + def_poss, this season's possessions at both ends. The boban filtered skill is a multi-season Kalman estimate with no single-side sample, so it takes the net on-court gate, the closest existing one: boban_filtered_skill_rank and boban_filtered_skill_pct are set only when this reaches 1,600. Conservative, since the filter also carries earlier seasons. |
| `boban_projected_rating_n` | `number \| bigint` | Possessions behind boban_projected_rating: off_poss + def_poss, this season's possessions at both ends. The boban next-season projection is a multi-season Kalman estimate with no single-side sample, so it takes the net on-court gate, the closest existing one: boban_projected_rating_rank and boban_projected_rating_pct are set only when this reaches 1,600. Conservative, since the filter also carries earlier seasons. |
| `boban_projected_sd_n` | `number \| bigint` | Possessions behind boban_projected_sd: off_poss + def_poss, this season's possessions at both ends. The boban projection's standard deviation is a multi-season Kalman estimate with no single-side sample, so it takes the net on-court gate, the closest existing one: boban_projected_sd_rank and boban_projected_sd_pct are set only when this reaches 1,600. Conservative, since the filter also carries earlier seasons. |
| `o_rapm_rank` | `number` | Rank of o_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when o_rapm_n is under 610, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `d_rapm_rank` | `number` | Rank of d_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when d_rapm_n is under 1,200, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `rapm_rank` | `number` | Rank of rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when rapm_n is under 1,600, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `o_adj_rapm_rank` | `number` | Rank of o_adj_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when o_adj_rapm_n is under 610, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `d_adj_rapm_rank` | `number` | Rank of d_adj_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when d_adj_rapm_n is under 1,200, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `adj_rapm_rank` | `number` | Rank of adj_rapm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when adj_rapm_n is under 1,600, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `ospm_rank` | `number` | Rank of ospm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when ospm_n is under 610, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `dspm_rank` | `number` | Rank of dspm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when dspm_n is under 1,200, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `spm_rank` | `number` | Rank of spm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when spm_n is under 1,600, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `obpm_rank` | `number` | Rank of obpm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when obpm_n is under 610, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `dbpm_rank` | `number` | Rank of dbpm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when dbpm_n is under 1,200, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `bpm_rank` | `number` | Rank of bpm among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when bpm_n is under 1,600, and null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. Regular-season gates: a playoff run rarely reaches one. |
| `war_rank` | `number` | Rank of war among the season and season type's ranked players, 1 = best (higher is better), ties averaged; ungated (every player with a finite war qualifies), null when its season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value in the group is equal. |
| `boban_filtered_skill_rank` | `number` | Rank of boban_filtered_skill among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when boban_filtered_skill_n is under 1,600, when season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value is equal. |
| `boban_projected_rating_rank` | `number` | Rank of boban_projected_rating among the season and season type's ranked players, 1 = best (higher is better), ties averaged; null when boban_projected_rating_n is under 1,600, when season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value is equal. |
| `boban_projected_sd_rank` | `number` | Rank of boban_projected_sd among the season and season type's ranked players, ASCENDING: 1 = the smallest sd, the most certain projection; ties averaged; null when boban_projected_sd_n is under 1,600, when season or season_type is null, in a group of fewer than 10 ranked players, or when every ranked value is equal. |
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

## `loadWnbaCurrentImpact`

Release: [wnba_current_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_current_impact) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_current_impact/wnba_current_impact_{season}.parquet`

:::caution[Coverage]
One row per player per as_of date (weekly, plus the day after the season's last game): the player's current impact entering that date, from the box prior and the games played before it. Filter to one as_of for a point-in-time table; never use a row whose as_of is after the decision date. Lists players whose last game is within 365 days of as_of; only regular-season games count.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2007) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaCurrentImpact({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_current_impact(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaCurrentImpactRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | WNBA stats person id. |
| `as_of` | `Date` | The rating date: only games dated strictly before it are used. |
| `season` | `number \| bigint` | Season of the as_of dates (calendar year). |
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
| `o_current_impact_sd` | `number` | Posterior SD of o_current_impact (per 100): the filter's own uncertainty, taking the box prior as known and the fitted shock SDs and points variance as true, so a floor on the error rather than a resampled interval. Falls as the player's games accumulate. |
| `d_current_impact_sd` | `number` | Posterior SD of d_current_impact (per 100), as o_current_impact_sd. |
| `current_impact_sd` | `number` | Posterior SD of current_impact (per 100): the net deviation's, with the offense-defense covariance. |

## `loadWnbaShotValuePlayers`

Release: [wnba_shot_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_shot_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_shot_value/wnba_shot_value_players_{season}.parquet`

:::caution[Coverage]
One row per shooter per season: points above the zone model's expectation and shot-selection quality.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaShotValuePlayers({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_shot_value_players(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaShotValuePlayersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | WNBA season (calendar year; 2026 = the 2026 season). |
| `player_id` | `string` | WNBA stats person id of the shooter (no name column: the shots carry surnames only). |
| `fga` | `number \| bigint` | Regular-season field-goal attempts (two and three) with a team and shooter. Every shooter with 1 or more attempts is listed (no minimum; the NBA table lists 50 or more). |
| `fgm` | `number \| bigint` | Field goals made. |
| `points` | `number` | Field-goal points scored (free throws excluded). |
| `xpoints` | `number` | Expected field-goal points: each attempt's zone make rate that season x its value. |
| `exp_makes` | `number` | Expected makes: the sum of each attempt's zone make rate (the league's make rate in that zone that season, from the same shots). |
| `points_above_expected` | `number` | points minus xpoints. Positive = scored more than the zones' league rates imply. |
| `raw_above_pct` | `number` | Makes above expected per attempt, (fgm - exp_makes) / fga, as a fraction (0.05 = 5 points of FG%). |
| `talent_pct` | `number` | raw_above_pct shrunk toward 0 by fga / (fga + 60), a fraction; k = 60 is a placeholder, not fitted on WNBA data. Positive = better shooter than their zones' league rates. |
| `xev_per_shot` | `number` | Mean expected points per attempt: the value of the zones they shoot from, independent of makes. |
| `league_xev_per_shot` | `number` | League mean expected points per regular-season attempt that season; the same on every row. |
| `selection_quality` | `number` | xev_per_shot minus league_xev_per_shot, points per shot. Positive = higher-value zones than the league average. |

## `loadWnbaShotValueTeams`

Release: [wnba_shot_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_shot_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_shot_value/wnba_shot_value_teams_{season}.parquet`

:::caution[Coverage]
One row per team per season: points above the zone model's expectation.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaShotValueTeams({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_shot_value_teams(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaShotValueTeamsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | WNBA season (calendar year; 2026 = the 2026 season). |
| `team_id` | `string` | WNBA stats team id. |
| `team_tricode` | `string` | Team three-letter code from the shots table. |
| `fga` | `number \| bigint` | Regular-season field-goal attempts (two and three) with a team and shooter. |
| `fgm` | `number \| bigint` | Field goals made. |
| `points` | `number` | Field-goal points scored (free throws excluded). |
| `xpoints` | `number` | Expected field-goal points: each attempt's zone make rate that season x its value. |
| `points_above_expected` | `number` | points minus xpoints. Positive = scored more than the zones' league rates imply. |
| `fg_pct` | `number` | fgm / fga, a fraction. |
| `xev_per_shot` | `number` | xpoints / fga: expected points per attempt from the team's shot zones. |
| `pps` | `number` | points / fga: field-goal points per attempt. |

## `loadWnbaPlaytypeImpact`

Release: [wnba_playtype_impact](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_playtype_impact) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_playtype_impact/wnba_playtype_impact_matchup_drapm_{season}.parquet`

:::caution[Coverage]
One row per defender per season: matchup defensive RAPM (matchup_drapm) from stats.wnba.com's matchup data, which starts in 2023.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2023) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaPlaytypeImpact({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_playtype_impact(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPlaytypeImpactRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | WNBA season (calendar year; 2026 = the 2026 season). Regular season; stats.wnba.com matchup data starts in 2023. |
| `player_id` | `string` | WNBA stats person id of the defender. |
| `player_name` | `string` | Defender's name as the matchups table gives it. |
| `matchup_drapm` | `number` | Matchup defensive RAPM: points allowed per 100 matchup possessions vs the average rated defender, from a ridge fit with offense and defense effects. Higher = better defense. Point estimate, no standard error. |
| `matchup_poss` | `number` | Partial matchup possessions they guarded, summed over the matchup rows the fit used (rows with 25 or more partial possessions). |

## `loadWnbaStatsCoaches`

Release: [wnba_stats_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_coaches/coaches_{season}.parquet`

:::caution[Coverage]
Published seasons: every season from the floor except 2019, which the release has no asset for; a request for one is skipped with a warning. Each file is the staff list stats.wnba.com gave when the season was captured. For a finished season that is usually after it ended, so the list can hold the next season's hires and leave out a coach replaced during the season: 2021 lists Becky Hammon at Las Vegas, who took over for 2022. Don't use it to say who coached a season's games; ``wnba_coach_seasons`` works that out.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsCoaches({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `coach_id` | `string` | Unique identifier for coach. |
| `first_name` | `string` | Player's first name. |
| `last_name` | `string` | Player's last name. |
| `coach_name` | `string` | Full name of the staff member as the feed renders it, exactly first_name plus a space plus last_name on every published row. |
| `is_assistant` | `number \| bigint` | Numeric staff-role code rather than a boolean flag: 1 head coach, 2 assistant coach, 3 trainer, 9 associate head coach, mapping one-to-one onto coach_type. |
| `coach_type` | `string` | Job title of the staff member, one of Head Coach, Associate Head Coach, Assistant Coach or Trainer in the published data. |
| `sort_sequence` | `unknown` | Ordering field passed through unchanged from the stats.wnba.com coaches result set; it arrives empty, so every published row is null. |
| `sub_sort_sequence` | `number \| bigint` | Secondary display-ordering rank that tracks coach_type exactly: 1 head coach, 2 associate head coach, 5 assistant coach, 7 trainer. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |

## `loadWnbaStatsDraft`

Release: [wnba_stats_draft](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_draft) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_draft/draft_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsDraft({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_draft(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsDraftRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `person_id` | `string` | Unique player identifier (V3 endpoints). |
| `player_name` | `string` | Player name. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `round_number` | `number \| bigint` | Numeric round. |
| `round_pick` | `number \| bigint` | Round pick. |
| `overall_pick` | `number \| bigint` | Overall pick. |
| `draft_type` | `string` | CONSTANT in the published asset: every row reads 'Draft', so it does not currently distinguish the main draft from any other selection event. |
| `team_id` | `string` | Unique team identifier. |
| `team_city` | `string` | Team city or region (e.g. 'Las Vegas'). |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `organization` | `string` | Organization. |
| `organization_type` | `string` | Organization type. |
| `player_profile_flag` | `number \| bigint` | Player profile flag. |

## `loadWnbaStatsGameRosters`

Release: [wnba_stats_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_game_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_game_rosters/game_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsGameRosters({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_game_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsGameRostersRow` (exported from the package root).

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
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `game_id` | `string` | Unique game identifier. |

## `loadWnbaStatsMetricCurves`

Release: [wnba_stats_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_metric_curves) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_metric_curves/metric_curves_{season}.parquet`

:::caution[Coverage]
One row per (entity, metric, shot-distance bucket): the fg_pct_by_shot_distance curve, at league, team and player level, that sportsdataverse.analytics.metric_curves.metric_curves builds from the WNBA Stats shots. entity_id and team_id are the WNBA Stats team / person ids, cast to Int64: a player row's entity_id joins person_id in load_wnba_stats_shots and player_id in load_wnba_stats_rosters, and team_id joins their team_id.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsMetricCurves({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_metric_curves(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsMetricCurvesRow` (exported from the package root).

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

## `loadWnbaStatsOfficials`

Release: [wnba_stats_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_officials/officials_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsOfficials({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `official_id` | `string` | Unique official / referee identifier. |
| `first_name` | `string` | Player's first name. |
| `last_name` | `string` | Player's last name. |
| `jersey_num` | `string` | Jersey number worn by the player. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `game_id` | `string` | Unique game identifier. |

## `loadWnbaStatsPbp`

Release: [wnba_stats_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_pbp/wnba_play_by_play_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsPbp({ seasons: 2025, columns: ['game_id', 'period', 'clock', 'event_type', 'description'] });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `order_index` | `number \| bigint` | Stable ordering index of the event within the game's stats.wnba.com play-by-play. |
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
| `location` | `string` | Filter results by game location. |
| `description` | `string` | Long-form description text. |
| `action_type` | `string` | Action type label (e.g. 'Made Shot', 'Substitution'). |
| `sub_type` | `string` | Action sub-type label. |
| `video_available` | `number \| bigint` | Video available. |
| `shot_value` | `number \| bigint` | Point value of the shot (2 or 3). |
| `action_id` | `string` | Unique action identifier within a game (V3 PBP). |
| `game_id` | `string` | Unique game identifier. |
| `seconds_remaining` | `number` | Seconds remaining in the period. |
| `event_type` | `string` | Event / play type code (V2 PBP). |
| `is_made_shot` | `boolean` | True when the event is a made field goal. |
| `is_missed_shot` | `boolean` | True when the event is a missed field goal. |
| `is_free_throw` | `boolean` | True when the event is a free throw attempt. |
| `is_rebound` | `boolean` | True when the event is a rebound (player or team). |
| `is_turnover` | `boolean` | True when the event is a turnover. |
| `is_foul` | `boolean` | True when the event is a foul. |
| `is_substitution` | `boolean` | True when the event is a substitution. |
| `is_jump_ball` | `boolean` | True when the event is a jump ball. |
| `is_timeout` | `boolean` | True when the event is a timeout. |
| `is_period` | `boolean` | True for period-start and period-end marker events. |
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
| `official_name` | `string` | Name of the official the description lists on the row, first initial and last name; null when none is named, which is every row of the 2026 file. |
| `assist_player_name` | `string` | On a made field goal, the assister's name from the description's (Miller 3 AST); null elsewhere and on an unassisted make. |
| `timeouts_remaining_full` | `number` | On a timeout row, the team's full timeouts left from the description's (Full 6 Short 0) / (Reg.5 Short 0) (the 6 / 5); null elsewhere and when the description carries no counter. |
| `timeouts_remaining_short` | `number` | On a timeout row, the team's short timeouts left from the description's (Full 6 Short 0) (the 0); null elsewhere and when the description carries no counter. |
| `jump_ball_recoverer_name` | `string` | On a jump-ball row, the player who gained the tip, from the description's Tip to X; null elsewhere and when none is named. |
| `possession_start_type` | `string` | How the row's possession began: period_start for a period's first possession; otherwise the last hand-over since the previous possession began: after_made_fg, after_made_ft (not a technical or flagrant free throw, after which the ball stays), after_live_ball_turnover, after_dead_ball_turnover, after_jump_ball, or after_def_rebound for a miss that a player rebounded; after_other_dead_ball when a team rebound won the miss (out of bounds, an inbound) or no hand-over came. A held ball that opens the possession on a team rebound, or with no hand-over, makes it after_jump_ball. Null on a row outside every possession (period rows and the opening jump ball). |
| `is_ato` | `boolean` | True on every row of a possession that begins after a team timeout (not an official one) called between the hand-over and the possession's first field-goal attempt, free throw or turnover; False otherwise. Null on a row outside every possession (period rows and the opening jump ball). |
| `seconds_into_possession` | `number` | Game-clock seconds since the possession began: since the hand-over, the start of the period for period_start, or the rebound or held ball when the possession's first row is one; never negative. Null on a row outside every possession (period rows and the opening jump ball). |
| `is_putback` | `boolean` | True on an unassisted field-goal attempt whose previous attempt, rebound, free throw or timeout is a live (not dead-ball) offensive rebound in the same possession at most 3 seconds earlier; False otherwise. |
| `is_and_one` | `boolean` | True on a made field goal with a foul by the other team at its clock whose team then shoots the next free throw alone and regular (1 of 1) within 5 seconds, or listed that lone free throw just before the make at the same clock; False when that free throw is a technical or flagrant one, and on other rows. |
| `ft_trip_id` | `string` | On free-throw rows, the trip, numbered 1, 2, ... in the game by its first row: one team's free throws, each within 5 seconds of the last, split by kind and length, so a technical taken inside a trip is its own trip. Null off free throws. |
| `ft_trip_kind` | `string` | The trip's kind, on its free-throw rows: technical or flagrant (the free throw says so), and_one, away_from_play, shooting (the other team's foul at that clock is a shooting foul) or bonus (a classed non-shooting foul); null off free throws and when no foul tells the kind. |
| `is_end_period_heave` | `boolean` | True on a field-goal attempt with 4 seconds or less left in the period that is typed a heave or comes from 40 feet or more; False on other attempts and off field goals; null on an attempt with no period clock. |
| `is_clutch` | `boolean` | True in the last 5:00 of the fourth quarter (the second half in a WNBA season played in halves) or of an overtime, with the score within 5 points before the play; False otherwise. |
| `is_foul_to_give` | `boolean` | True on a non-shooting defensive foul (personal, take, loose ball, blocking or inbound; never a transition take or clear-path foul) that leaves the fouling team short of the penalty, with 24 seconds or less left in the period; False otherwise. Null on a row with no clock. |
| `is_intentional_foul` | `boolean` | True on a non-shooting defensive foul by the trailing team, down 1 to 10 points before the play, in the last 60 seconds of the fourth quarter (the second half in a WNBA season played in halves) or of an overtime: the foul to stop the clock, not a call by the officials. False otherwise. Null on a row with no clock. |
| `season` | `number \| bigint` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |

## `loadWnbaStatsPossessions`

Release: [wnba_stats_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_possessions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_possessions/wnba_possessions_{season}.parquet`

:::caution[Coverage]
Read possessions from here, not from the wehoop-wnba-stats-data repository: the files committed there are older than this release.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsPossessions({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_possessions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsPossessionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `possession_number` | `number \| bigint` | Possession number. |
| `offense_team_id` | `string` | Unique identifier for offense team. |
| `defense_team_id` | `string` | stats.wnba.com identifier of the defending team for the possession. |
| `start_order_index` | `number \| bigint` | order_index of the first event in the possession; joins to the wnba_stats_pbp table. |
| `end_order_index` | `number \| bigint` | order_index of the last event in the possession; joins to the wnba_stats_pbp table. |
| `start_seconds_remaining` | `number` | Seconds remaining in the period when the possession began. |
| `end_seconds_remaining` | `number` | Seconds remaining in the period when the possession ended. |
| `points` | `number \| bigint` | Points the offense scored in the possession (its score step), plus any score it made while on defense since its previous possession (a technical free throw, say), credited here with its shots. |
| `is_second_chance` | `boolean` | True when the possession continued after an offensive rebound (contains a second-chance segment). |
| `number_in_period` | `number \| bigint` | Possession number within the period, resetting to 1 at each period start. |
| `possession_start_type` | `string` | How the possession began: OffDeadball, OffTimeout, OffMadeShot, OffMissedShot, or OffLiveBallTurnover. |
| `count_as_possession` | `boolean` | False only for a possession starting with 2 seconds or less left in the period and no made basket before the period ends. |
| `fg2a` | `number \| bigint` | Two-point field goals attempted by the offense during the possession. |
| `fg2m` | `number \| bigint` | Two-point field goals made by the offense during the possession. |
| `fg3a` | `number \| bigint` | Three-point field goal attempts. |
| `fg3m` | `number \| bigint` | Three-point field goals made. |
| `fta` | `number \| bigint` | Free throw attempts. |
| `ftm` | `number \| bigint` | Free throws made. |
| `oreb` | `number \| bigint` | Offensive rebounds. |
| `dreb` | `number \| bigint` | Defensive rebounds. |
| `tov` | `number \| bigint` | Turnovers. |
| `off_player_1` | `number \| bigint` | stats.wnba.com identifier of offensive on-court player 1 of 5 for the possession (unordered slot). |
| `off_player_2` | `number \| bigint` | stats.wnba.com identifier of offensive on-court player 2 of 5 for the possession (unordered slot). |
| `off_player_3` | `number \| bigint` | stats.wnba.com identifier of offensive on-court player 3 of 5 for the possession (unordered slot). |
| `off_player_4` | `number \| bigint` | stats.wnba.com identifier of offensive on-court player 4 of 5 for the possession (unordered slot). |
| `off_player_5` | `number \| bigint` | stats.wnba.com identifier of offensive on-court player 5 of 5 for the possession (unordered slot). |
| `def_player_1` | `number \| bigint` | stats.wnba.com identifier of defensive on-court player 1 of 5 for the possession (unordered slot). |
| `def_player_2` | `number \| bigint` | stats.wnba.com identifier of defensive on-court player 2 of 5 for the possession (unordered slot). |
| `def_player_3` | `number \| bigint` | stats.wnba.com identifier of defensive on-court player 3 of 5 for the possession (unordered slot). |
| `def_player_4` | `number \| bigint` | stats.wnba.com identifier of defensive on-court player 4 of 5 for the possession (unordered slot). |
| `def_player_5` | `number \| bigint` | stats.wnba.com identifier of defensive on-court player 5 of 5 for the possession (unordered slot). |
| `season` | `number \| bigint` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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

## `loadWnbaStatsGameLineups`

Release: [wnba_stats_game_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_game_lineups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_game_lineups/wnba_lineups_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsGameLineups({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_game_lineups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsGameLineupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `action_number` | `number \| bigint` | Sequential action number within a game (V3 PBP). |
| `order_index` | `number \| bigint` | The pbp row's own event order within the game (absent from releases built before the lineups carried it; null where the pbp had no usable row key). One row per pbp row; action_number repeats on paired events (block + miss, steal + turnover), so join the pbp on (game_id, order_index) when both releases come from the same build. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `home_player_1` | `number \| bigint` | stats.wnba.com identifier of home on-court player 1 of 5 for the lineup stint. |
| `home_player_2` | `number \| bigint` | stats.wnba.com identifier of home on-court player 2 of 5 for the lineup stint. |
| `home_player_3` | `number \| bigint` | stats.wnba.com identifier of home on-court player 3 of 5 for the lineup stint. |
| `home_player_4` | `number \| bigint` | stats.wnba.com identifier of home on-court player 4 of 5 for the lineup stint. |
| `home_player_5` | `number \| bigint` | stats.wnba.com identifier of home on-court player 5 of 5 for the lineup stint. |
| `away_player_1` | `number \| bigint` | stats.wnba.com identifier of away on-court player 1 of 5 for the lineup stint. |
| `away_player_2` | `number \| bigint` | stats.wnba.com identifier of away on-court player 2 of 5 for the lineup stint. |
| `away_player_3` | `number \| bigint` | stats.wnba.com identifier of away on-court player 3 of 5 for the lineup stint. |
| `away_player_4` | `number \| bigint` | stats.wnba.com identifier of away on-court player 4 of 5 for the lineup stint. |
| `away_player_5` | `number \| bigint` | stats.wnba.com identifier of away on-court player 5 of 5 for the lineup stint. |
| `season` | `number \| bigint` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |

## `loadWnbaStatsPlayerBoxscores`

Release: [wnba_stats_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_player_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_player_boxscores/player_boxscores_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsPlayerBoxscores({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_player_boxscores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsPlayerBoxscoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_tricode` | `string` | Three-letter team code (e.g. 'LAS' / 'NYL'). |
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
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |

## `loadWnbaStatsPlayerGameLogs`

Release: [wnba_stats_player_game_logs](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_player_game_logs) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_player_game_logs/player_game_logs_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsPlayerGameLogs({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_player_game_logs(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsPlayerGameLogsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season_id` | `string` | Unique season identifier. |
| `team_id` | `string` | Unique team identifier. |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `game_id` | `string` | Unique game identifier. |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `matchup` | `string` | Matchup. |
| `wl` | `string` | Wl. |
| `min` | `number \| bigint` | Minutes played. |
| `fgm` | `number \| bigint` | Field goals made. |
| `fga` | `number \| bigint` | Field goals attempted. |
| `fg_pct` | `number` | Field-goal percentage. |
| `fg3m` | `number \| bigint` | Three-point field goals made. |
| `fg3a` | `number \| bigint` | Three-point field goals attempted. |
| `fg3_pct` | `number` | Three-point percentage. |
| `ftm` | `number \| bigint` | Free throws made. |
| `fta` | `number \| bigint` | Free throws attempted. |
| `ft_pct` | `number` | Free-throw percentage. |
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
| `video_available` | `number \| bigint` | Video available. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `player_id` | `string` | Unique player identifier. |
| `player_name` | `string` | Player name. |
| `fantasy_pts` | `number` | Fantasy points. |
| `measure_type` | `string` | Stats API measure-type slice the row was pulled from (e.g. 'Base'). |

## `loadWnbaStatsRollingWindows`

Release: [wnba_stats_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_rolling_windows) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_rolling_windows/rolling_windows_{season}.parquet`

:::caution[Coverage]
One row per (player, metric, window unit, window size): the rolling-window shooting form (fg_pct over field-goal attempts, fg3_pct over three-point attempts) that sportsdataverse.analytics.rolling_windows.rolling_windows builds from the WNBA Stats shots through the season's last game (as_of_date). entity_id and team_id are cast to Int64, the WNBA Stats person / team id dtype: entity_id joins person_id in load_wnba_stats_shots and player_id in load_wnba_stats_rosters.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsRollingWindows({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_rolling_windows(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsRollingWindowsRow` (exported from the package root).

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

## `loadWnbaStatsRosters`

Release: [wnba_stats_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_rosters/rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsRosters({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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
| `exp` | `string` | Years of WNBA playing experience entering the season ('R' = rookie). |
| `school` | `string` | Player's school / college (when distinct from 'college'). |
| `player_id` | `string` | Unique player identifier. |
| `how_acquired` | `string` | How the team acquired the player (draft, trade, free agency). |
| `supplemental_status` | `number \| bigint` | Numeric supplemental roster-status code from the stats.wnba.com roster feed. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |

## `loadWnbaStatsSchedules`

Release: [wnba_stats_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_schedules/wnba_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsSchedules({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_schedules(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsSchedulesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number \| bigint` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
| `season_type` | `string` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `matchup` | `string` | Matchup. |
| `home_team_id` | `string` | Unique identifier for the home team. |
| `home_team_abbreviation` | `string` | Three-letter abbreviation of the home team (e.g., "WAS"). |
| `home_team_name` | `string` | Home team name. |
| `home_pts` | `number \| bigint` | Final points scored by the home team. |
| `home_wl` | `string` | Result for the home team ('W' or 'L'); null before the game is final. |
| `away_team_id` | `string` | Unique identifier for the away team. |
| `away_team_abbreviation` | `string` | Three-letter abbreviation of the away team (e.g., "ATL"). |
| `away_team_name` | `string` | Away team name. |
| `away_pts` | `number \| bigint` | Final points scored by the away team. |
| `away_wl` | `string` | Result for the away team ('W' or 'L'); null before the game is final. |

## `loadWnbaStatsShots`

Release: [wnba_stats_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_shots/shots_{season}.parquet`

:::caution[Coverage]
Through 2010 the feed files a shot whose location was not recorded at x_legacy = y_legacy = 0 with shot_distance 0 (19 to 30% of a season's shots; none in the seasons just after). By sub_type 95 to 99.8% of a season's were at the rim; the others are jumpers, hooks, threes and a few untyped shots with no known spot. add_shot_zones and the shot-zone profiles handle both; a model on distance should drop them.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsShots({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |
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

## `loadWnbaStatsTeamBoxscores`

Release: [wnba_stats_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_team_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_team_boxscores/team_boxscores_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsTeamBoxscores({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_team_boxscores(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsTeamBoxscoresRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique team identifier. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_tricode` | `string` | Three-letter team code (e.g. 'LAS' / 'NYL'). |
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
| `season` | `number` | Season as a 4-digit starting year (integer). A 'YYYY-YY' string is not accepted. |

## `loadWnbaGroups`

Release: [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_groups/wnba_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. wnba:east) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGroups();
// snake_case alias (py/R parity): sdv.wnba.load_wnba_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wnba"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (calendar year). |
| `last_season` | `number` | Last season in which the group had at least one member (calendar year). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadWnbaGroupSeasons`

Release: [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_groups/wnba_group_seasons.parquet`

:::caution[Coverage]
One season-less file: one row per group per season it existed, with its name, short name, abbreviation and parent group AS OF that season (never today's label applied to the past) and its member count. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGroupSeasons();
// snake_case alias (py/R parity): sdv.wnba.load_wnba_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wnba"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (calendar year). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadWnbaGroupAliases`

Release: [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_groups/wnba_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (espn, sdv, wnba_stats) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGroupAliases();
// snake_case alias (py/R parity): sdv.wnba.load_wnba_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wnba"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: espn, sdv, wnba_stats); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (calendar year); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (calendar year); null = unbounded (still in use). |

## `loadWnbaTeamGroupSeasons`

Release: [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_groups/wnba_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team per season: the SDV subdivision, conference and division group ids the team belonged to that season (null where a level does not apply), the team name as of that season, where the membership came from, and whether a second source agreed (null when only one source covers the season). team_id is a string: the ESPN team id; team_id_source names the id space. season is the calendar year; seasons 1997-2026.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaTeamGroupSeasons({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wnba"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (calendar year). |
| `team_id` | `string` | Team id as a string: the ESPN team id where ESPN covers the team, otherwise the league's own id; team_id_source says which. |
| `team_id_source` | `string` | Id space of team_id (in this table: espn). |
| `team_name` | `string` | Team name as of that season, not today's. |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season (e.g. FBS / FCS, Division I); null where the league has no subdivision level. |
| `conference_id` | `string` | SDV group_id of the team's conference that season; null where the team had no conference (an independent, or a season played without conferences). |
| `division_id` | `string` | SDV group_id of the team's division that season; null where the level does not apply. |
| `source` | `string` | Source the membership was taken from -- the most reliable per-season source for that era. |
| `sources_agree` | `boolean` | Whether a second source agreed on the membership; null when only one source covers the season. |
| `notes` | `string` | Builder notes on the team-season, such as a source disagreement or which of several listed memberships was kept. |

## `loadWnbaTeamAliases`

Release: [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_groups/wnba_team_aliases.parquet`

:::caution[Coverage]
One season-less file: every id and name another source (fox, wnba_stats, yahoo) uses for a team, keyed on the ESPN team id (team_id, a string; team_id_source = espn), with the seasons the source shows it on that team (valid_from / valid_to, inclusive; both null for an undated curated map). id_kind says whether source_id is the source's id for this sport's team or one id for every sport of a school; a name-only row has a null source_id. A source id means something only within its source (Fox 25 is not ESPN 25), so filter on source before joining on source_id. Seasons are the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaTeamAliases();
// snake_case alias (py/R parity): sdv.wnba.load_wnba_team_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaTeamAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wnba"). |
| `team_id` | `string` | ESPN team id the alias points to, as a string (e.g. "150"); the same id as team_id in load_wnba_team_group_seasons. Join on it to reach ESPN team data. |
| `team_id_source` | `string` | Id space of team_id; always "espn" in this table. |
| `source` | `string` | Provider that uses this id or name (in this table: fox, wnba_stats, yahoo). |
| `source_id` | `string` | The source's own id for the team (e.g. Fox 25, Yahoo nba.t.1); null for a name-only row. It means something only within its source (Fox 25 is Ohio State, ESPN 25 is California), so filter on source first. |
| `id_kind` | `string` | "team" when source_id is the source's id for this sport's team, or "school" when it is one id for every sport of a school (the stats.ncaa.org org id, 247Sports institutionKey, On3 orgKey). |
| `name_kind` | `string` | Kind of label in value: "name" or "abbreviation"; null when the row carries only an id. An id with both a name and an abbreviation is two rows. |
| `value` | `string` | The source's own spelling of the team name or abbreviation; null when the row carries only an id. |
| `valid_from` | `number` | First season the source shows this id or name on the team, inclusive (calendar year); null, with valid_to, for an undated curated map. |
| `valid_to` | `number` | Last season the source shows this id or name on the team, inclusive (calendar year); null, with valid_from, for an undated curated map. A gap in the source splits the window into two rows. |
| `match_method` | `string` | How the row was tied to the ESPN team: "deterministic" (a formula or shared key, e.g. Yahoo \{league\}.t.\{espn id\}; CFBD ids are ESPN ids), "crosswalk" (carried from a published crosswalk leg), "curated" (a cited map), or for a hand-captured team directory row "alias", "exact_name" (normalized name) or "dict" (curated name dictionary). |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadWnbaPlayerAliases`

Release: [wnba_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_groups/wnba_player_aliases.parquet`

:::caution[Coverage]
One season-less file: every player id another source (fox, wnba_stats, yahoo) uses for an ESPN athlete (athlete_id, a string; athlete_id_source = espn), with the ESPN team the match was made on (team_id) and the seasons it held (valid_from / valid_to, inclusive). match_method and match_confidence carry the matching leg's own method and score. Filter on source before joining on source_player_id. Seasons are the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaPlayerAliases();
// snake_case alias (py/R parity): sdv.wnba.load_wnba_player_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaPlayerAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wnba"). |
| `athlete_id` | `string` | ESPN athlete id the provider id points to, as a string (e.g. "4433134"). Join on it to reach ESPN player data; the ESPN player loaders (load_wnba_player_core and its siblings) carry it as Int32, so cast first with pl.col("athlete_id").cast(pl.Int32). |
| `athlete_id_source` | `string` | Id space of athlete_id; always "espn" in this table. |
| `source` | `string` | Provider whose player id this is (in this table: fox, wnba_stats, yahoo). |
| `source_player_id` | `string` | The source's own player id (e.g. Yahoo wnba.p.5010, Fox 76284). It means something only within its source, so filter on source first. |
| `team_id` | `string` | ESPN team id (a string) the athlete was on in these seasons: the team block the match was made in, an ESPN team-season of load_wnba_team_group_seasons. |
| `source_team_id` | `string` | The source's own team id when the matching leg gives one (the season's stats.ncaa.org team id; the Fox / Yahoo / CBS team for the NFL); null otherwise. |
| `valid_from` | `number` | First season the id is on that team, inclusive (calendar year). |
| `valid_to` | `number` | Last season the id is on that team, inclusive (calendar year). A gap or a change of match method splits the window into two rows. |
| `match_method` | `string` | The matching leg's own method (exact_name, fuzzy_jw, name_order, the NCAA tiers name_jersey / name / last_jersey / jaro_winkler, CFB rosters name); crosswalk for a leg that names none; propagated when a pair matched in another season was carried to this provider id; override for a hand-verified override. |
| `match_confidence` | `number` | The leg's own match confidence where it gives one (the lowest in the window); the NCAA tiers score 1.0 / 0.95 / 0.9 / 0.85; null otherwise. |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadWnbaStatsShotQuality`

Release: [wnba_stats_shot_quality](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_shot_quality) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_shot_quality/shot_quality_{season}.parquet`

:::caution[Coverage]
One row per qualified shooter per season type from stats.wnba.com's shotqualityleaders endpoint (LeagueID 10, the WNBA twin of nba.com's shot difficulty page), built by wehoop-wnba-stats-data; columns and slugs match load_nba_stats_shot_quality. Published for seasons 2025-2026 (calendar-year seasons; earlier seasons answer HTTP 500), regular season and playoffs; a season with no asset is skipped. Unlike the NBA table, avg_rotation_degrees is filled (regular season) and fg2m_rank is unreliable; the tracking averages have no published unit and may change scale between seasons. Ids are returned as published (no casts).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsShotQuality({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_shot_quality(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsShotQualityRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its calendar year (2026 = the 2026 WNBA season), equal to the loader's seasons argument and the asset filename (Int64). |
| `season_type` | `string` | Season type of the capture as the raw store's slug: regular-season or playoffs. |
| `player_id` | `string` | stats.wnba.com person id of the shooter (Int64); joins player_id / person_id in the other wnba_stats_* loaders. |
| `first_name` | `string` | Player's first name, as the wnba.com feed spells it. |
| `last_name` | `string` | Player's last name, as the wnba.com feed spells it. |
| `player_name` | `string` | Player's display name; first_name + " " + last_name on every row. |
| `jersey_num` | `string` | Player's jersey number as text. |
| `position` | `string` | Player's listed position ("G", "F-C"). |
| `team_id` | `string` | stats.wnba.com team id of the player's team (Int64, e.g. 1611661313 = New York Liberty). |
| `team_city` | `string` | City or region of the player's team. |
| `team_name` | `string` | Nickname of the player's team. |
| `team_abbreviation` | `string` | Three-letter abbreviation of the player's team ("NYL"). |
| `avg_shot_quality` | `number` | Mean shot quality (wnba.com's modeled make probability of each shot, 0-1) over the player's field-goal attempts: the expected FG%. |
| `avg_made_shot_quality` | `number` | Mean shot quality (wnba.com's modeled make probability, 0-1) of the player's made field goals. |
| `avg_missed_shot_quality` | `number` | Mean shot quality (wnba.com's modeled make probability, 0-1) of the player's missed field goals. |
| `min_shot_quality_on_make` | `number` | Lowest shot quality (modeled make probability, 0-1) among the player's made field goals: the hardest make. |
| `avg_shot_quality_2pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's two-point attempts. |
| `avg_made_shot_quality_2pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's made two-point field goals. |
| `avg_missed_shot_quality_2pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's missed two-point field goals. |
| `avg_shot_quality_3pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's three-point attempts. 0 for a player with no three-point attempts. |
| `avg_made_shot_quality_3pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's made three-point field goals. |
| `avg_missed_shot_quality_3pt` | `number` | Mean shot quality (modeled make probability, 0-1) of the player's missed three-point field goals. |
| `fg2m` | `number \| bigint` | Two-point field goals made in the season type. |
| `fg2m_rank` | `number \| bigint` | Meant as the rank of fg2m (1 = the most), but wnba.com fills it with the fg2a rank (equal to fg2a_rank) on every 2025 row (per the producer docs) and every 2026 regular-season row; only the 2026 playoff rows rank fg2m. Rank fg2m yourself. |
| `fg2a` | `number \| bigint` | Two-point field goals attempted in the season type. |
| `fg2a_rank` | `number \| bigint` | Rank of fg2a among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg3m` | `number \| bigint` | Three-point field goals made in the season type. |
| `fg3m_rank` | `number \| bigint` | Rank of fg3m among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg3a` | `number \| bigint` | Three-point field goals attempted in the season type (0 for a few players). |
| `fg3a_rank` | `number \| bigint` | Rank of fg3a among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fgm` | `number \| bigint` | Field goals made in the season type (fg2m + fg3m). |
| `fgm_rank` | `number \| bigint` | Rank of fgm among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fga` | `number \| bigint` | Field goals attempted in the season type (fg2a + fg3a); the endpoint lists only players above a server-side volume bar (the 2026 playoff rows go as low as 7). |
| `fga_rank` | `number \| bigint` | Rank of fga among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |
| `fg_pct` | `number` | Field-goal percentage, fgm / fga, as a decimal (0-1). |
| `fg_pct_above_expected` | `number` | fg_pct minus avg_shot_quality (to within 0.001): positive = the player made more than the shots' difficulty predicts. |
| `fg3_pct` | `number` | Three-point percentage, fg3m / fg3a, as a decimal (0-1); 0 when fg3a is 0. |
| `fg3_pct_above_expected` | `number` | fg3_pct minus avg_shot_quality_3pt (to within 0.001): three-point shooting above the threes' expected rate. |
| `avg_defensive_hand_height` | `number` | wnba.com's AVGDEFENSIVEHANDHEIGHT, passed through: mean height of the closest defender's hand at the player's shots; unit not published (35.6-83.0 in 2026, well below the NBA table's range; sdv-py's endpoint docs saw WNBA values near 6.5 in an earlier capture, so check the scale per season). |
| `avg_defender_ball_distance` | `number` | wnba.com's AVGDEFENDERBALLDISTANCE, passed through: mean distance from the closest defender to the ball at the player's shots; unit not published (22.6-59.1 in 2026; sdv-py's endpoint docs saw WNBA values near 3 in an earlier capture). |
| `avg_shooter_speed` | `number` | wnba.com's AVGSHOOTERSPEED, passed through: the shooter's mean speed at the shot; unit not published (2.1-9.1 in 2026). |
| `avg_rotation_degrees` | `number` | Mean shooter body rotation at the shot, in degrees (-7.5 to 57.7 on the 2026 regular-season rows); 0.0 on every 2026 playoff row, where avg_rotation_degrees_rank is 1 for everyone. |
| `avg_defender_pressure_score` | `number` | Mean defender pressure score on the player's attempts, wnba.com's own composite (unpublished formula; 0.76-0.90 in 2026). |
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
| `avg_rotation_degrees_rank` | `number \| bigint` | Rank of avg_rotation_degrees among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. 1 on every 2026 playoff row (all 0.0 there). |
| `avg_defender_pressure_score_rank` | `number \| bigint` | Rank of avg_defender_pressure_score among the season type's rows (1 = the highest value; tied values share a rank), as nba.com ranks it. |

## `loadWnbaStatsTeamStrength`

Release: [wnba_stats_team_strength](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_team_strength) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_team_strength/team_strength_{season}.parquet`

:::caution[Coverage]
One row per (season, team), regular season only: possession-adjusted offensive, defensive and net ratings (a ridge regression with a home-court term), strength of schedule and of victory, pace and the four factors for and against, built by sportsdataverse.wnba.wnba_team_strength from the WNBA Stats possessions and schedules. Every metric carries _rank (1 = best), _pct (percentile) and _n (its sample). season is the calendar year. The current season is as of the last nightly refresh.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsTeamStrength({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_team_strength(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsTeamStrengthRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (calendar year). |
| `team_id` | `string` | stats.wnba.com team id (e.g. 1611661313 = New York Liberty). |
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
| `pace` | `number` | Possessions per 40 minutes, computed from the possessions and their game clock. |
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
| `off_rtg_rank` | `number` | Rank of off_rtg within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose off_rtg_n is at least 660 offensive possessions (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `def_rtg_rank` | `number` | Rank of def_rtg within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose def_rtg_n is at least 810 defensive possessions (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `net_rtg_rank` | `number` | Rank of net_rtg within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose net_rtg_n is at least 840 possessions (offense plus defense) (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `pace_rank` | `number` | Rank of pace within the season, 1 = fastest. Among teams with at least half the most games played and pace_n of at least 7. |
| `efg_pct_rank` | `number` | Rank of efg_pct within the season, 1 = best. Among teams with at least half the most games played and efg_pct_n of at least 750. |
| `tov_pct_rank` | `number` | Rank of tov_pct within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose tov_pct_n is at least 1,100 offensive possessions (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `orb_pct_rank` | `number` | Rank of orb_pct within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose orb_pct_n is at least 220 offensive-rebound chances (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `ft_rate_rank` | `number` | Rank of ft_rate within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose ft_rate_n is at least 720 field-goal attempts (the sample at which the rate is half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `opp_efg_pct_rank` | `number` | Rank of opp_efg_pct within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose opp_efg_pct_n is at least 1,300 opponent field-goal attempts (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `opp_tov_pct_rank` | `number` | Rank of opp_tov_pct within the season (the highest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose opp_tov_pct_n is at least 350 defensive possessions (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `opp_orb_pct_rank` | `number` | Rank of opp_orb_pct within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose opp_orb_pct_n is at least 860 opponent offensive-rebound chances (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
| `opp_ft_rate_rank` | `number` | Rank of opp_ft_rate within the season (the lowest value ranks 1; ties average), among teams that played at least half the most games any team played in the season, whose opp_ft_rate_n is at least 880 opponent field-goal attempts (the sample at which the rate was, on the fit seasons, half signal); null for a non-qualifier, a sample under that gate, a null rate, or fewer than five qualifiers. |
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

## `loadWnbaStatsGravity`

Release: [wnba_stats_gravity](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_stats_gravity) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_stats_gravity/gravity_{season}.parquet`

:::caution[Coverage]
One row per qualified player per season type from stats.wnba.com's gravityleaders endpoint, built by wehoop-wnba-stats-data; columns match load_nba_stats_gravity. The endpoint filters to qualified players server-side, so a missing player was below the bar. Published for seasons 2025-2026 (calendar-year seasons; earlier seasons answer HTTP 500), regular season and playoffs; a season with no asset is skipped. Ids are returned as published (no casts).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaStatsGravity({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_stats_gravity(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaStatsGravityRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its calendar year (2026 = the 2026 WNBA season), equal to the loader's seasons argument and the asset filename (Int64). |
| `season_type` | `string` | Season type of the capture as the raw store's slug: regular-season or playoffs. |
| `player_id` | `string` | stats.wnba.com person id of the player (Int64); joins player_id / person_id in the other wnba_stats_* loaders. |
| `first_name` | `string` | Player's first name, as the wnba.com feed spells it. |
| `last_name` | `string` | Player's last name, as the wnba.com feed spells it. |
| `jersey_num` | `string` | Player's jersey number. |
| `team_id` | `string` | stats.wnba.com team id of the player's team (Int64, e.g. 1611661313 = New York Liberty). |
| `team_abbreviation` | `string` | Three-letter abbreviation of the player's team ("NYL"). |
| `team_name` | `string` | Nickname of the player's team. |
| `team_city` | `string` | City or region of the player's team. |
| `frames` | `number \| bigint` | Tracking frames counted for the player; the four ``*frames`` columns below sum to it. |
| `gravity_score` | `number` | Gravity score: wnba.com's model of how much defensive attention the player draws (higher = pulls defenders toward them; can be negative). Unpublished formula. |
| `avg_gravity_score` | `number` | wnba.com's averaged gravity score, a second aggregation of the same measure; its weighting is not published. |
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

## `loadWnbaOfficialSeasons`

Release: [espn_wnba_official_seasons](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_official_seasons) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_official_seasons/official_seasons_{season}.parquet`

:::caution[Coverage]
One row per official and WNBA season: how the regular-season games they worked were played (fouls, free throws, pace, home results), built by sportsdataverse.wnba.wnba_official_seasons. It describes the games, not the official's calls, and the officials of a game share its numbers. ESPN lists some officials under two or three ids; each is one row here, under the lowest of the ids that season, so match seasons on official_name. Seasons before 2013 are not published: ESPN names the officials of too few games. Season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2013) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaOfficialSeasons({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_official_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaOfficialSeasonsRow` (exported from the package root).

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

## `loadWnbaGameTeamSplits`

Release: [espn_wnba_game_team_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_game_team_splits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_game_team_splits/game_team_splits_{season}.parquet`

:::caution[Coverage]
One row per team and WNBA game, built from ESPN's play-by-play by sportsdataverse.nba.team_game_splits: transition and half court, second chances, points off turnovers, shot zones and scoring runs. A game ESPN has no plays for has no row, and seasons before 2007 are not published because their plays miss too much of the scoring. Season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2007) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGameTeamSplits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_game_team_splits(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGameTeamSplitsRow` (exported from the package root).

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

## `loadWnbaGamePlayerSplits`

Release: [espn_wnba_game_player_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_game_player_splits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_game_player_splits/game_player_splits_{season}.parquet`

:::caution[Coverage]
One row per player and WNBA game, built from ESPN's play-by-play by sportsdataverse.nba.player_game_splits: shots by zone, how many were assisted, second-chance and transition scoring, and rates per 100 possessions. A game without plays or without a box score has no row, and seasons before 2007 are not published because their plays miss too much of the scoring. Season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2007) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGamePlayerSplits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_game_player_splits(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGamePlayerSplitsRow` (exported from the package root).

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

## `loadWnbaShotLineups`

Release: [wnba_shot_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_shot_lineups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_shot_lineups/shot_lineups_{season}.parquet`

:::caution[Coverage]
One row per WNBA field-goal attempt with the five players of each side on the court, built from the league's shot chart and possessions. matched is False where no possession of the shooting team holds the shot's clock, and the players are null there. game_id and the player and team ids are the league's own, not ESPN's. Season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaShotLineups({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_shot_lineups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaShotLineupsRow` (exported from the package root).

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

## `loadWnbaCoaches`

Release: [espn_wnba_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_coaches/coaches_{season}.parquet`

:::caution[Coverage]
ESPN's WNBA head coaches as captured daily: one row per (snapshot day, coach), 13 a day. team_id is null on every row so far, because ESPN's coach record for this league names no team. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaCoaches({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). Every coach repeats on every snapshot, so filter to one as_of_date for the current list. |
| `league` | `string` | League code ("wnba" on every row). |
| `season` | `number \| bigint` | Season of the snapshot (Int64), the calendar year. |
| `coach_id` | `string` | ESPN coach id (Int64). |
| `first_name` | `string` | Coach's first name. |
| `last_name` | `string` | Coach's last name. |
| `team_id` | `string` | ESPN team id of the team they coach (Int64); null on every row so far, because ESPN's coach record for this league names no team. Use coach_id. |
| `experience` | `number \| bigint` | Years of head-coaching experience as ESPN lists it (Int64); null on most rows. |

## `loadWnbaFutures`

Release: [espn_wnba_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_futures) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_futures/futures_{season}.parquet`

:::caution[Coverage]
ESPN's WNBA futures board as captured daily: one row per (snapshot day, market, sportsbook, player or team). The only market so far is the league title, priced by ESPN BET. A market still open repeats on every as_of_date, so filter to one snapshot before counting. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaFutures({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_futures(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaFuturesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). A market still open repeats on every snapshot, so filter to one as_of_date before counting rows. |
| `league` | `string` | League code ("wnba" on every row). |
| `season` | `number \| bigint` | Season the market belongs to (Int64), the calendar year. |
| `future_id` | `string` | ESPN id of the futures market (Int64); with as_of_date, provider_id and the athlete or team id it keys the row. |
| `future_name` | `string` | Name of the futures market as ESPN writes it. |
| `provider_id` | `string` | ESPN id of the sportsbook that set the price (Int64; 58 = ESPN BET on every row so far). |
| `provider_name` | `string` | Name of the sportsbook that set the price. |
| `athlete_id` | `string` | ESPN athlete id of the player the price is for (Int64); null on every row so far, as all markets are team markets. |
| `team_id` | `string` | ESPN team id the price is for (Int64). |
| `value` | `string` | American price as ESPN writes it, a signed string ("+50000", "-150"). |
| `odds_american` | `number \| bigint` | value as a number (Int64): the profit on a 100 stake when positive, the stake that wins 100 when negative. |

## `loadWnbaInjuries`

Release: [espn_wnba_injuries](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_injuries) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_injuries/injuries_{season}.parquet`

:::caution[Coverage]
ESPN's WNBA injury list as captured daily: one row per (snapshot day, athlete). A player still listed repeats on every as_of_date, so filter to one snapshot for the current list. Snapshots start on September 8, 2026 and are only added to: ESPN lists the present, not the past. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaInjuries({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_injuries(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaInjuriesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | UTC date the snapshot was taken. ESPN reports current state only, so the file stacks one snapshot per day (a rerun replaces that day's rows). |
| `league` | `string` | League code ("wnba" on every row). |
| `season` | `number \| bigint` | Season ESPN's injuries payload reports (Int64), the calendar year. |
| `team_id` | `string` | ESPN team id (Int64; joins to the ESPN roster and schedule assets). |
| `team_display_name` | `string` | Team's full display name on ESPN (e.g. Dallas Wings). |
| `injury_id` | `string` | ESPN identifier of the injury record. |
| `athlete_id` | `string` | ESPN athlete id (Int64), recovered from the player-card link (or the headshot URL) because ESPN omits athlete.id on this endpoint. |
| `athlete_display_name` | `string` | Athlete's full name on ESPN. |
| `athlete_short_name` | `string` | Athlete's short name on ESPN (e.g. K. Plum). |
| `athlete_position` | `string` | Position abbreviation (e.g. G, F). |
| `athlete_position_name` | `string` | Position name (e.g. Guard). |
| `status` | `string` | Injury status as displayed (e.g. Out, Day-To-Day). |
| `injury_date` | `string` | Date and time ESPN gives the injury record, ISO 8601 in UTC (e.g. 2026-09-08T20:42Z); can be long before as_of_date. |
| `type_id` | `string` | ESPN identifier of the injury status type. |
| `type_name` | `string` | ESPN constant naming the injury status (e.g. INJURY_STATUS_OUT). |
| `type_abbreviation` | `string` | Injury status abbreviation (e.g. O, DD). |
| `type_description` | `string` | Injury status in words, mostly lower case (e.g. out, day-to-day). |
| `detail_type` | `string` | Body part or reason from ESPN's details object (e.g. Knee, Coach's Decision). |
| `detail_location` | `string` | Body region of the injury; null in every WNBA row published so far. |
| `detail_detail` | `string` | Finer detail of the injury (e.g. Surgery, Sprain); null on most rows. |
| `detail_side` | `string` | Side of the body injured (Left, Right or Not Specified); null when not given. |
| `detail_return_date` | `string` | Expected return date as ESPN lists it, a YYYY-MM-DD string. |
| `detail_fantasy_status` | `string` | Fantasy-game status label (e.g. GTD, OUT, OFS). |
| `short_comment` | `string` | Short news note on the injury. |
| `long_comment` | `string` | Longer news note on the injury. |
| `source_id` | `string` | ESPN identifier of the injury record's source. |
| `source_description` | `string` | Where ESPN's injury record came from (e.g. basic/manual). |

## `loadWnbaTransactions`

Release: [espn_wnba_transactions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_wnba_transactions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_wnba_transactions/transactions_{season}.parquet`

:::caution[Coverage]
ESPN's WNBA transactions feed as captured daily since December 26, 2026: one row per team and day of moves, each kept once (unique transaction_key). ESPN's feed reached back to early April 2026 at the first capture, so moves of the season before are in the file too: go by transaction_date.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaTransactions({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_transactions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaTransactionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day the transaction was first captured (Date, UTC), not the day it happened; see transaction_date. |
| `league` | `string` | League code ("wnba" on every row). |
| `season` | `number \| bigint` | Season ESPN's transactions feed reported at capture (Int64), the calendar year. It is the same on every row of the file, so moves made before that season began carry it too. |
| `transaction_date` | `Date` | Day ESPN dates the transaction, stored as midnight Pacific time in UTC (07:00 or 08:00 UTC). |
| `team_id` | `string` | ESPN team id of the team that made the move (Int64); joins to the ESPN WNBA teams and schedule datasets. |
| `team_abbreviation` | `string` | ESPN abbreviation of the team that made the move. |
| `team_display_name` | `string` | Team's full display name on ESPN (e.g. Dallas Wings). |
| `description` | `string` | ESPN's text of the team's moves that day; one row can describe several moves and several players. |
| `transaction_key` | `string` | SHA-1 key of the row, unique in the file: it is how a move already captured is not added twice. |

## `loadWnbaGameStints`

Release: [wnba_game_stints](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_game_stints) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_game_stints/wnba_game_stints_{season}.parquet`

:::caution[Coverage]
One row per player stint, a stretch of one period with the player on the floor: the clock at both ends, points and possessions of each side, and the player's own box score in it. Built from stats.wnba.com's play-by-play by wehoop-wnba-stats-data. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGameStints({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_game_stints(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGameStintsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), the calendar year. |
| `game_id` | `string` | stats.wnba.com game id (e.g. 1022500101). |
| `team_id` | `string` | stats.wnba.com team id. |
| `opp_team_id` | `string` | The opponent's team id. |
| `player_id` | `string` | stats.wnba.com player (person) id. |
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

## `loadWnbaGameUnits`

Release: [wnba_game_units](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_game_units) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_game_units/wnba_game_units_{season}.parquet`

:::caution[Coverage]
One row per game, team and unit of one to five players (n_players): its minutes, possessions and points for and against in that game, with shooting and four-factor rates. Keep n_players 5 for full lineups. Built from stats.wnba.com's play-by-play by wehoop-wnba-stats-data. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGameUnits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_game_units(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGameUnitsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), the calendar year. |
| `game_id` | `string` | stats.wnba.com game id (e.g. 1022500101). |
| `team_id` | `string` | stats.wnba.com team id. |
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

## `loadWnbaGameOnOff`

Release: [wnba_game_on_off](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wnba_game_on_off) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wnba_game_on_off/wnba_game_on_off_{season}.parquet`

:::caution[Coverage]
One row per player and game: the team's points and possessions with the player on the floor and off it. Built from stats.wnba.com's play-by-play by wehoop-wnba-stats-data. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1997) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wnba.loadWnbaGameOnOff({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wnba.load_wnba_game_on_off(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWnbaGameOnOffRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season (Int64), the calendar year. |
| `game_id` | `string` | stats.wnba.com game id (e.g. 1022500101). |
| `team_id` | `string` | stats.wnba.com team id. |
| `opp_team_id` | `string` | The opponent's team id. |
| `player_id` | `string` | stats.wnba.com player (person) id. |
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
