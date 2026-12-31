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


# `sdv.mbb` — dataset loaders

55 loaders reading the published sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadMbbPbp`](#loadmbbpbp) | [espn_mens_college_basketball_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_pbp) | 2003+ |
| [`loadMbbPercentiles`](#loadmbbpercentiles) | [espn_mens_college_basketball_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_percentiles) | 2005+ |
| [`loadMbbPlayerBoxscore`](#loadmbbplayerboxscore) | [espn_mens_college_basketball_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_player_boxscores) | 2003+ |
| [`loadMbbSchedule`](#loadmbbschedule) | [espn_mens_college_basketball_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_schedules) | 2002+ |
| [`loadMbbTeamBoxscore`](#loadmbbteamboxscore) | [espn_mens_college_basketball_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_team_boxscores) | 2003+ |
| [`loadMbbRatings`](#loadmbbratings) | [mbb_ratings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_ratings) | 2006+ |
| [`loadMbbTeamAdjustmentLedger`](#loadmbbteamadjustmentledger) | [mbb_team_adjustment_ledger](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_team_adjustment_ledger) | 2005+ |
| [`loadMbbAdjustedBreakdowns`](#loadmbbadjustedbreakdowns) | [mbb_adjusted_breakdowns](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_adjusted_breakdowns) | 2005+ |
| [`loadMbbHeadCoaches`](#loadmbbheadcoaches) | [mbb_head_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_head_coaches) | one asset |
| [`loadMbbAssistantCoaches`](#loadmbbassistantcoaches) | [mbb_assistant_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_assistant_coaches) | one asset |
| [`loadMbbPlayerValue`](#loadmbbplayervalue) | [mbb_player_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_player_value) | 2006+ |
| [`loadMbbRollingWindows`](#loadmbbrollingwindows) | [espn_mens_college_basketball_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_rolling_windows) | 2006+ |
| [`loadMbbShots`](#loadmbbshots) | [espn_mens_college_basketball_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_shots) | 2003+ |
| [`loadMbbStandings`](#loadmbbstandings) | [espn_mens_college_basketball_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_standings) | 2003+ |
| [`loadMbbPlayerSeasonStats`](#loadmbbplayerseasonstats) | [espn_mens_college_basketball_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_player_season_stats) | 2003+ |
| [`loadMbbRosters`](#loadmbbrosters) | [espn_mens_college_basketball_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_rosters) | 2025+ |
| [`loadMbbOfficials`](#loadmbbofficials) | [espn_mens_college_basketball_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_officials) | 2003+ |
| [`loadMbbGameRosters`](#loadmbbgamerosters) | [espn_mens_college_basketball_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_game_rosters) | 2002+ |
| [`loadMbbTeamSeasonStats`](#loadmbbteamseasonstats) | [espn_mens_college_basketball_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_team_season_stats) | 2003+ |
| [`loadMbbPlayerCrosswalk`](#loadmbbplayercrosswalk) | [mbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_crosswalk) | 2004+ |
| [`loadMbbScheduleCrosswalk`](#loadmbbschedulecrosswalk) | [mbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_crosswalk) | 2008+ |
| [`loadMbbTeamPowerIndex`](#loadmbbteampowerindex) | [espn_mbb_team_power_index](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mbb_team_power_index) | 2008+ |
| [`loadMbbTeamCrosswalk`](#loadmbbteamcrosswalk) | [mbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_crosswalk) | 2002+ |
| [`loadMbbPlayerCore`](#loadmbbplayercore) | [espn_mens_college_basketball_player_core](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_player_core) | 2003+ |
| [`loadNcaaMbbPbp`](#loadncaambbpbp) | [ncaa_mbb_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_pbp) | 2010+ |
| [`loadNcaaMbbSchedule`](#loadncaambbschedule) | [ncaa_mbb_schedule](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_schedule) | 2010+ |
| [`loadNcaaMbbPlayerBox`](#loadncaambbplayerbox) | [ncaa_mbb_player_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_player_box) | 2010+ |
| [`loadNcaaMbbTeamBox`](#loadncaambbteambox) | [ncaa_mbb_team_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_team_box) | 2010+ |
| [`loadNcaaMbbRosters`](#loadncaambbrosters) | [ncaa_mbb_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_rosters) | 2010+ |
| [`loadNcaaMbbTeamRosters`](#loadncaambbteamrosters) | [ncaa_mbb_team_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_team_rosters) | 2010+ |
| [`loadNcaaMbbTeamIds`](#loadncaambbteamids) | [ncaa_mbb_team_ids](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_team_ids) | 2010+ |
| [`loadNcaaMbbPossessions`](#loadncaambbpossessions) | [ncaa_mbb_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_possessions) | 2010+ |
| [`loadNcaaMbbBlendedRating`](#loadncaambbblendedrating) | [ncaa_mbb_blended_rating](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_blended_rating) | 2013+ |
| [`loadNcaaMbbLinescore`](#loadncaambblinescore) | [ncaa_mbb_linescore](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_linescore) | 2027+ |
| [`loadNcaaMbbOfficials`](#loadncaambbofficials) | [ncaa_mbb_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_officials) | 2027+ |
| [`loadNcaaMbbTeamStats`](#loadncaambbteamstats) | [ncaa_mbb_team_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_team_stats) | 2027+ |
| [`loadNcaaMbbLineups`](#loadncaambblineups) | [ncaa_mbb_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_lineups) | 2010+ |
| [`loadNcaaMbbMatchupStints`](#loadncaambbmatchupstints) | [ncaa_mbb_matchup_stints](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_matchup_stints) | 2010+ |
| [`loadNcaaMbbMetricCurves`](#loadncaambbmetriccurves) | [ncaa_mbb_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_metric_curves) | 2019+ |
| [`loadNcaaMbbShots`](#loadncaambbshots) | [ncaa_mbb_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_shots) | 2019+ |
| [`loadNcaaMbbRapmWithinTeam`](#loadncaambbrapmwithinteam) | [ncaa_mbb_rapm_within_team](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_rapm_within_team) | 2010+ |
| [`loadNcaaMbbRapm`](#loadncaambbrapm) | [ncaa_mbb_rapm](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_rapm) | 2011+ |
| [`loadMbbGroups`](#loadmbbgroups) | [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) | one asset |
| [`loadMbbGroupSeasons`](#loadmbbgroupseasons) | [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) | one asset |
| [`loadMbbGroupAliases`](#loadmbbgroupaliases) | [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) | one asset |
| [`loadMbbTeamGroupSeasons`](#loadmbbteamgroupseasons) | [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) | 2002+ |
| [`loadMbbTeamAliases`](#loadmbbteamaliases) | [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) | one asset |
| [`loadMbbPlayerAliases`](#loadmbbplayeraliases) | [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) | one asset |
| [`loadMbbNcaaTournamentGames`](#loadmbbncaatournamentgames) | [ncaa_tournament_games](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_tournament_games) | one asset |
| [`loadMbbOfficialSeasons`](#loadmbbofficialseasons) | [espn_mens_college_basketball_official_seasons](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_official_seasons) | 2005+ |
| [`loadMbbGameTeamSplits`](#loadmbbgameteamsplits) | [espn_mens_college_basketball_game_team_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_game_team_splits) | 2011+ |
| [`loadMbbGamePlayerSplits`](#loadmbbgameplayersplits) | [espn_mens_college_basketball_game_player_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_game_player_splits) | 2011+ |
| [`loadMbbCoaches`](#loadmbbcoaches) | [espn_mbb_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mbb_coaches) | 2027+ |
| [`loadMbbFutures`](#loadmbbfutures) | [espn_mbb_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mbb_futures) | 2027+ |
| [`loadMbbEventOdds`](#loadmbbeventodds) | [espn_mbb_event_odds](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mbb_event_odds) | 2027+ |

## `loadMbbPbp`

Release: [espn_mens_college_basketball_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_pbp/play_by_play_{season}.parquet`

:::caution[Coverage]
Published seasons: every season from the floor except 2004 and 2005, which the release has no asset for; a request for one is skipped with a warning. ESPN left some baskets and free throws out of its feed, so the plays can stop short of the final score: in 7 (2015), 12 (2021), 13 (2022) and 11 (2023) of 40 sampled games. Through 2013 the published possession_number counts fouls as possessions, about 24% to 40% too many, until those files are next rebuilt. In 2025, 12,317 free throws have no shooter_player_id; athlete_id_1 names the shooter on nearly all of them.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbPbp({ seasons: 2024, columns: ['game_id', 'sequence_number', 'type_text', 'text', 'score_value'] });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbPbpRow` (exported from the package root).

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
| `wallclock` | `string` | Wallclock. |
| `shooting_play` | `boolean` | TRUE if the play was a shooting attempt. |
| `points_attempted` | `number` | Point value at stake on the shot attempt (3 for threes, 2 for other field goals, 1 for free throws), from the ESPN play type. |
| `short_description` | `string` | Shortened version of ESPN's play description text, without score context. |
| `athlete_id_2` | `string` | Secondary athlete identifier (e.g. assister / fouler). |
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
| `half` | `number` | Half of the game (1 or 2). |
| `time` | `string` | Time / clock value. |
| `clock_minutes` | `number` | Clock minutes split out for convenience. |
| `clock_seconds` | `number` | Clock seconds split out for convenience. |
| `home_timeout_called` | `boolean` | True when the home team called a timeout on the play. |
| `away_timeout_called` | `boolean` | True when the away team called a timeout on the play. |
| `lag_period` | `number` | Period number of the previous play in the same game (period_number shifted forward one row within game_id), and null on each game's first play. |
| `lead_period` | `number` | Period number of the next play in the same game (period_number shifted back one row within game_id), and null on each game's final play. |
| `lag_half` | `number` | Half of the previous play. |
| `lead_half` | `number` | Half of the next play. |
| `start_period_seconds_remaining` | `number` | Seconds left in the current period when the play started, computed as 60 times the game clock minutes plus the seconds, so 1200 at the tip of each 20-minute half and 300 at the start of an overtime. |
| `start_game_seconds_remaining` | `number` | Seconds remaining in the game at the start of the play. Season files for 2022 and earlier downloaded before December 22, 2026 ran 1,200 too high in the second half and 600 in the first; download them again. |
| `end_period_seconds_remaining` | `number` | Seconds left in the period when the play ended. |
| `end_game_seconds_remaining` | `number` | Seconds remaining in the game at the end of the play. Season files for 2022 and earlier downloaded before December 22, 2026 ran 1,200 too high in the second half and 600 in the first; download them again. |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `coordinate_x` | `number` | X coordinate on the court (half-court layout). |
| `coordinate_y` | `number` | Y coordinate on the court (half-court layout). |
| `coordinate_x_raw` | `number` | X coordinate as returned by the API before any adjustment. |
| `coordinate_y_raw` | `number` | Y coordinate as returned by the API before any adjustment. |
| `athlete_name_1` | `string` | Display name of the first athlete in the ESPN play participants (e.g., the shooter on a shot attempt). |
| `athlete_name_2` | `string` | Display name of the second athlete in the ESPN play participants (e.g., the assisting player), when present. |
| `athlete_name_3` | `string` | Display name of the third athlete in the ESPN play participants, when present. |
| `media_id` | `string` | ESPN id of the video clip attached to the play; null when there is none. |
| `score_source` | `string` | Where this game's home_score/away_score come from: 'rebuilt' (summed from the scoring plays and equal to the official final on the last play), 'patched' (the feed is missing scoring plays and ESPN's scores fall somewhere: the same sum plus the missing points, placed where ESPN's scores show them, so it never falls) or 'espn' (ESPN's per-play values, kept for every other game). Absent from seasons published before the repair. Select it by name: it is the play-by-play builder's last column, but a release can carry columns after it. |
| `pregame_home_prob` | `number` | Pregame probability (0-1) that the home team wins, constant within a game: teams are rated on the season's games before that day, with last season's rating blended in. A game with an unrated team, usually from outside Division I, carries a fixed home-court number, as do all 18 games of 2003. Season files for 2006 on downloaded before December 29, 2026 carry an older number without that blend, less accurate early in a season; download them again. |
| `home_win_prob` | `number` | Estimated probability that the home team wins the game, given at each play, on a 0 to 1 scale where higher favors the home team. |
| `order_index` | `number \| bigint` | 0-based position of the play in the repaired order within its game (Int64); game_play_number keeps ESPN's array position. |
| `order_repair` | `string` | The repair that moved this row: "andone_ft_after_basket" (R1, a made basket moved ahead of the foul and free throw of its own trip) or "putback_rebound_before_basket" (R2, a rebound moved ahead of its putback); null for a row that did not move. |
| `order_source` | `string` | Per game: "espn_array+R1/R2" when the repairs moved any row, else "espn_array" (ESPN's array order kept). The helper_\<lg\>_play_by_play builders give "espn_array+scores_kept" to a game they leave in array order because it keeps ESPN's posted scores although a repair applies. |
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
| `is_live_ball_turnover` | `boolean` | True on a turnover the other team stole: its text names the stealer (NBA / WNBA), or the next row in the game's play order is a college steal row. False otherwise. The 2003-08 seasons log no turnover rows, so their steals link to none. |
| `is_team_turnover` | `boolean` | True on a turnover charged to the team: no athlete_id_1, nor a player in rebound_player_name or turnover_player_name, in a game whose plays name athletes, o, or a player id ESPN uses for the team, or text that starts ``Team``; False otherwise. |
| `violation_type` | `string` | Violation kind, from the text first, then from ``type_text``: kicked_ball, delay_of_game, defensive_goaltending, illegal_defense, jump_ball, lane, double_lane or no_violation; null on any other row, a violation scored as a turnover included. |
| `timeout_type` | `string` | Timeout kind: official (an official or TV timeout), short, or full (full or regular); null off timeouts and on a timeout that names no kind. |
| `challenge_outcome` | `string` | Ruling on a challenge or review row: overturned, stands (upheld) or supported, read from the text first (ESPN's college challenge types are swapped), then the type; null off those rows and on a review that names no ruling. |
| `is_ref_review` | `boolean` | True on a referee-initiated review (``ref-initiated`` in the type or text); False otherwise. |
| `challenge_timeout_retained` | `boolean` | On a challenge or review row, True when the text says the team retains its timeout and False when it names the timeout otherwise; null when the text names no timeout. False off those rows. |
| `is_offensive_rebound` | `boolean` | True on a rebound whose type or text says offensive; False otherwise. ESPN's ``Deadball Team Rebound`` never says offensive, so it is False there. |
| `is_deadball_rebound` | `boolean` | True on a rebound whose type or text says dead ball; False otherwise. |
| `is_team_play` | `boolean` | True on a rebound or turnover credited to the team (no athlete_id_1, nor a player in rebound_player_name or turnover_player_name, in a game whose plays name athletes, or a player id ESPN uses for the team), or a rebound, turnover, field goal or free throw whose text says team (``team rebound``, a text starting ``Team``); False otherwise. |
| `shot_value` | `number` | Point value of the field-goal attempt, 2 or 3; null on other plays. In files from 2027 on. |
| `possession_start_type` | `string` | How the row's possession began: period_start for a period's first possession; otherwise the last hand-over since the previous possession began: after_made_fg, after_made_ft (not a technical or flagrant free throw, after which the ball stays), after_live_ball_turnover (or a steal by this side, listed with no turnover within two rows), after_dead_ball_turnover, after_jump_ball, or after_def_rebound for a missed shot or free throw that a player's rebound won (ESPN keys that rebound on the new possession); after_other_dead_ball when a team rebound won the miss (out of bounds, an inbound) or no hand-over came, unless a held ball opens the possession at the team rebound's clock (a tie-up on the rebound) or after no hand-over (after_jump_ball). Null on a row in no possession. |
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
| `is_foul_to_give` | `boolean` | True on a non-shooting defensive foul (personal, take, loose ball, blocking or inbound; never a transition take or clear-path foul, which give free throws and the ball at any count) that leaves the fouling team short of the penalty, with a shot clock (30 seconds; 35 from 1993-94 through 2014-15, the 2015 NIT, CBI and CIT included though they tried 30) or less left in the period; False otherwise. Null on a row with no clock. |
| `is_intentional_foul` | `boolean` | True on a non-shooting defensive foul by the trailing team, down 1 to 10 points before the play, in the last 60 seconds of regulation's last period or of an overtime (the foul to stop the clock, not the officials' intentional-foul call); False otherwise. Null on a row with no clock and in a game where no made shot moves the home score (a truncated frame). |
| `two_for_one` | `string` | Pro quarters games only, on every row of the possession: the 2-for-1 choice when the change clock (the previous possession's last row in the period; a period's first possession, its own first row) falls in (33, 46] seconds: went when the first field-goal attempt leaves at least 27 seconds, held when not and the possession ends with 24 or fewer left, other otherwise. Null outside the window, on a row in no possession, and in college and halves games (so always null here). |
| `is_transition` | `boolean` | On every row of the possession: True when it starts after a made field goal or free throw, a defensive rebound or a live-ball turnover, has no team timeout before its first shot (is_ato), and gets that first field-goal attempt within 8 seconds (pro) or 10 (college) of the previous possession's last play (a substitution, timeout, foul or technical free throw logged after it does not count), or of its last row when the possession opens on the defensive rebound; False otherwise; null on a row in no possession. |
| `is_garbage_time` | `boolean` | On every row of the possession: True when some row of it, in regulation's last period, has a margin of 25 or more with 10:00 or less left, 20 with 5:00, or 15 with 2:00 (bigballR's bands), or comes in an overtime with a margin of 15 or more. ESPN names no on-floor players, so bigballR's starters clause is not applied. False otherwise; null on a row in no possession. |
| `possession_number` | `number \| bigint` | The play's possession, 1-based within the game, Int64: a field-goal attempt, a free throw that is not a technical, a turnover or a rebound names the offense, and a possession runs until such a play is the other team's or the period ends. Null on a play before its period's first play that names an offense. |
| `offense_team_id` | `string` | ESPN team id of the possession's offense, Int32; null where possession_number is. |
| `chance_number` | `number \| bigint` | 1 + the possession's offensive rebounds before this play (team rebounds included; not the dead-ball one between two free throws, one after a technical free throw or one with no time left). Null where possession_number is null. |
| `is_second_chance_possession` | `boolean` | The play's possession has an offensive rebound (true on every play of it, before the rebound too). Null where possession_number is null. |
| `is_second_chance_play` | `boolean` | The play is after the possession's first offensive rebound, to the end of the possession (chance_number \>= 2); the rebound itself is not, nor are the free throws of a technical called after the side's own basket. Defensive plays in the window are flagged but count nothing. Null where possession_number is null. |
| `sc_play_pts` | `number \| bigint` | Points the offense scored on this play as a counted second-chance make: 2, 3 or 1 (a free throw), else 0. A free throw's row whose text tells other baskets too counts each: at least 1, less what the other team's score rose on the row, at most what the offense's rose. |
| `wp_pace_prior` | `boolean` | True on every play of a game whose pregame_home_prob comes from ratings built at the league's usual pace, because the season's box carries no turnovers (WBB 2004-2008); False otherwise. |

## `loadMbbPercentiles`

Release: [espn_mens_college_basketball_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_percentiles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_percentiles/percentiles_{season}.parquet`

:::caution[Coverage]
The 1st to 99th percentile of a season's Division I men's team-games: 99 rows a season, one per percentile, one column per team-game rate, built by sportsdataverse.analytics.basketball_percentiles.basketball_percentiles. Each column is ranked on its own, so a row is not one team's game, and a high rung of tov_pct is a turnover-prone game. The rates are the game page's own. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2005) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbPercentiles({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_percentiles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbPercentilesRow` (exported from the package root).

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
| `reb` | `number` | Total rebounds by a team in a game. |
| `ast` | `number` | Assists by a team in a game. |
| `stl` | `number` | Steals by a team in a game. |
| `blk` | `number` | Blocks by a team in a game. |
| `tov` | `number` | Turnovers by a team in a game. |
| `season` | `number \| bigint` | Season end-year (2026 = the 2025-26 season). |
| `team_games` | `number \| bigint` | Team-games between Division I teams the ladder ranks. ESPN's box scores cover 88% of them in 2004-05, 96% in the next two seasons and 99% or more from 2007-08. |

## `loadMbbPlayerBoxscore`

Release: [espn_mens_college_basketball_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_player_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_player_boxscores/player_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbPlayerBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_player_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbPlayerBoxscoreRow` (exported from the package root).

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
| `points` | `number` | Points scored. |
| `starter` | `boolean` | TRUE if the player was in the starting lineup; FALSE otherwise. |
| `ejected` | `boolean` | TRUE if the player was ejected from the game. |
| `did_not_play` | `boolean` | True when ESPN lists the player and they did not play; such a row has no minutes. To find who played, check minutes too: 700 to 1,400 rows in most seasons are false with no minutes. |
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
| `active` | `boolean` | From 2026, true for the players ESPN has on the floor when the game ended, normally five a team; a player who finished on the bench is false. It does not mean active for the game. Not usable before 2026: only part of the games are marked before 2014, 2014 to 2024 are false on every row and 2025 is almost all null. |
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

## `loadMbbSchedule`

Release: [espn_mens_college_basketball_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_schedules/mbb_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbSchedule({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbScheduleRow` (exported from the package root).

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
| `highlights` | `string` | ESPN highlight clips for the game, stored as a stringified list of dictionaries with fields such as `cerebroId` and `ad`; `[]` when the list is empty. |
| `notes_type` | `string` | Type of ESPN's note on the game ("event" for a named event or round); empty when there is none. |
| `notes_headline` | `string` | ESPN's headline for the game, such as the tournament and round; empty when there is none. |
| `broadcast_market` | `string` | Market of the listed broadcast ("national", "home" or "away"); empty when none is listed. |
| `broadcast_name` | `string` | Network or stream of the listed broadcast; empty when none is listed. |
| `type_id` | `string` | ESPN code for the kind of game; type_abbreviation spells it out. |
| `type_abbreviation` | `string` | ESPN's kind of game, for example "STD" (standard), "TRNMNT" (tournament) or "EXH" (exhibition). Often missing or "N/A" in older seasons, and a conference tournament game can also be marked "STD". |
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
| `home_conference_id` | `string` | ESPN conference id of the home team. |
| `home_score` | `number` | Home team's points as ESPN reports them: once the game is final, the full-game total including every overtime period. ESPN corrects a score in place, so this is the value ESPN showed when the release was last built. Not a final score until status_type_completed is true. |
| `home_winner` | `boolean` | True when the home team won. |
| `home_current_rank` | `number` | Poll ranking ESPN listed for the home team at game time (unranked teams carry a sentinel value). |
| `home_linescores` | `string` | Period-by-period scores for the home team as a delimited string from ESPN's schedule feed. |
| `home_records` | `string` | Record strings (overall and split records) for the home team from ESPN's schedule feed. |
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
| `away_conference_id` | `string` | ESPN conference id of the away team. |
| `away_score` | `number` | Away team's points as ESPN reports them: once the game is final, the full-game total including every overtime period. ESPN corrects a score in place, so this is the value ESPN showed when the release was last built. Not a final score until status_type_completed is true. |
| `away_winner` | `boolean` | True when the away team won. |
| `away_current_rank` | `number` | Poll ranking ESPN listed for the away team at game time (unranked teams carry a sentinel value). |
| `away_linescores` | `string` | Period-by-period scores for the away team as a delimited string from ESPN's schedule feed. |
| `away_records` | `string` | Record strings (overall and split records) for the away team from ESPN's schedule feed. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season year. |
| `season_type` | `number` | ESPN season phase: 2 for the regular season, 3 for the postseason. |
| `home_logo_dark` | `string` | URL of the home team's logo image variant for dark backgrounds, hosted on ESPN's CDN. |
| `away_logo_dark` | `string` | URL of the away team's logo image variant for dark backgrounds, hosted on ESPN's CDN. |
| `away_non_div1_team` | `boolean` | ESPN's non-Division I flag for the away team: True when the away team is not a Division I program (a lower-division or exhibition opponent, which also carries no away_conference_id); null, not False, for every Division I team. Sparse -- a handful of games per season. |
| `status_type_alt_detail` | `string` | Overtime label for a game that went past regulation ("OT", "2OT"); null otherwise. |
| `tournament_id` | `string` | ESPN tournament identifier. |
| `groups_id` | `string` | ESPN conference id for a conference game; null for other games. |
| `groups_name` | `string` | Conference name for a conference game; null for other games. |
| `groups_short_name` | `string` | Conference abbreviation or short name for a conference game; null for other games. |
| `groups_is_conference` | `boolean` | True when the group is a conference; null for non-conference games. |
| `game_json` | `boolean` | True when the hoopR-mbb-raw repository holds the processed (final) game JSON file for this game, the file game_json_url points to. |
| `game_json_url` | `string` | URL of the game's processed JSON file in the hoopR-mbb-raw GitHub repository (a raw.githubusercontent.com link); null for games without one. |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `PBP` | `boolean` | True when play-by-play data for the game was published in the hoopR-mbb-data release. |
| `team_box` | `boolean` | True when a team box score is available for the game. |
| `player_box` | `boolean` | True when a player box score is available for the game. |

## `loadMbbTeamBoxscore`

Release: [espn_mens_college_basketball_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_team_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_team_boxscores/team_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbTeamBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_team_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbTeamBoxscoreRow` (exported from the package root).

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
| `lead_percentage` | `string` | Share of game time the team held the lead, as reported in ESPN's team boxscore. |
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

## `loadMbbRatings`

Release: [mbb_ratings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_ratings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_ratings/mbb_ratings_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2006) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbRatings({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_ratings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbRatingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season year. |
| `team_id` | `string` | Unique team identifier. |
| `adj_o` | `number` | Points scored per 100 possessions, adjusted for opponent. |
| `adj_d` | `number` | Points allowed per 100 possessions, adjusted for opponent. Lower is better. |
| `adj_em` | `number` | Adjusted efficiency margin: adj_o - adj_d. |
| `adj_tempo` | `number` | Opponent-adjusted possessions per 40 minutes, solved by the same fixed point as the efficiency ratings under the additive model that a game's pace is the two teams' tempos less the season's mean. A season asset built before December 2026 counts overtime in full and reads about 0.5 possessions high. |
| `raw_o` | `number` | Points scored per 100 possessions before any opponent adjustment. |
| `raw_d` | `number` | Points allowed per 100 possessions before any opponent adjustment. |
| `games` | `number \| bigint` | Games played. |
| `rank` | `number \| bigint` | Rank by adjusted efficiency margin; 1 is best. |
| `adj_em_z` | `number` | Within-season z-score of adj_em, computed as adj_em minus the season mean divided by the season standard deviation, so each season is centered at zero with unit spread. |
| `adj_o_blend` | `number` | Adjusted offensive efficiency with the season sim's preseason prior blended in: the same fixed point as adj_o, each Division I team shrunk toward last season's regressed rating as if it had played prior_games extra games at it. |
| `adj_d_blend` | `number` | Adjusted defensive efficiency with the preseason prior blended in, on the same basis as adj_o_blend (lower is better). |
| `adj_em_blend` | `number` | adj_o_blend - adj_d_blend: the adjusted efficiency margin with the preseason prior, the rating the pregame projection uses. A team with g games is rated about g / (g + prior_games) on this season. |
| `rank_blend` | `number \| bigint` | Dense rank of adj_em_blend within the season (1 = best). |
| `prior_games` | `number` | The preseason prior's weight in games (4 men, 3 women, fit by tools/fit_preseason_prior.py); 0 when the previous season is not released, and the blend then equals the raw rating. The five blend columns are in season assets built after 2026-11-13 (#1193); an asset published before then lacks them until the producer rebuilds it. |

## `loadMbbTeamAdjustmentLedger`

Release: [mbb_team_adjustment_ledger](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_team_adjustment_ledger) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_team_adjustment_ledger/mbb_team_adjustment_ledger_{season}.parquet`

:::caution[Coverage]
How each game adds up to a men's college team's season rating: one row per (season, game_id, team_id) with the game's opponent-adjusted offense, defense and margin, built by mbb_adjustment_ledger. contribution_em is the game's share of adj_em (the shares add up to it), not how far the game moved it: loo_influence is that. Seasons start in 2005, the first with team boxes for most games. A team with no schedule link to the rest is left out of its season. adj_em is the season rating without the preseason prior, as in load_mbb_ratings; the two can differ by a few points for a team with a game that had no ESPN team box, until that season's ratings are rebuilt. Season is the ending year, so 2025 is 2024-25.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2005) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbTeamAdjustmentLedger({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_team_adjustment_ledger(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbTeamAdjustmentLedgerRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season, named by the year it ends (2025 = 2024-25). |
| `game_id` | `string` | ESPN game id (text). |
| `date` | `Date` | Calendar day the game was played (ESPN's game_date), the key an as-of cutoff compares against. |
| `team_id` | `string` | ESPN team id (text) of the team this row describes. |
| `opp_team_id` | `string` | ESPN team id (text) of its opponent. |
| `is_home` | `boolean` | True when the team is the home side. |
| `neutral_site` | `boolean` | True for a neutral-site game (no home edge). |
| `poss` | `number` | Possessions in the game (box estimate averaged over both teams). |
| `off_eff` | `number` | Points scored per 100 possessions in the game. |
| `def_eff` | `number` | Points allowed per 100 possessions in the game. |
| `league_avg` | `number` | The season's mean off_eff over every game row: the solver's baseline. |
| `home_term` | `number` | Home edge on the net rating for this row: +hfa at home, -hfa away, 0 neutral (split +-hfa/2 between the offense and defense terms). |
| `opp_adj_o` | `number` | The opponent's season adjusted offensive efficiency (adj_o) at the fixed point. |
| `opp_adj_d` | `number` | The opponent's season adjusted defensive efficiency (adj_d) at the fixed point. |
| `opp_adj_em` | `number` | The opponent's season adjusted efficiency margin (adj_em). |
| `game_adj_o` | `number` | The game's offensive term: off_eff - (opp_adj_d - league_avg) - home_term / 2. The team's adj_o is the mean of these over its games. |
| `game_adj_d` | `number` | The game's defensive term: def_eff - (opp_adj_o - league_avg) + home_term / 2. The team's adj_d is the mean over its games. |
| `game_adj_em` | `number` | game_adj_o - game_adj_d = (off_eff - def_eff) + opp_adj_em - home_term: the game's term in the season adj_em. |
| `games` | `number \| bigint` | The team's games in the season (the solver's count). |
| `weight` | `number` | The game's weight in the team's season rating: 1 / games. |
| `contribution_o` | `number` | game_adj_o * weight: per team these sum to adj_o (to 1e-6). |
| `contribution_d` | `number` | game_adj_d * weight: per team these sum to adj_d (to 1e-6). |
| `contribution_em` | `number` | game_adj_em * weight: per team these sum to adj_em (to 1e-6). |
| `adj_o` | `number` | The team's season adjusted offensive efficiency (no preseason prior), solved to 1e-12; mbb_team_ratings stops at 1e-4, so it can differ by about 4e-4. |
| `adj_d` | `number` | The team's season adjusted defensive efficiency (no preseason prior), on the same basis as adj_o (lower is better). |
| `adj_em` | `number` | adj_o - adj_d: the team's season adjusted efficiency margin. |
| `loo_influence` | `number` | How far the team's adj_em would move without this game: adj_em minus the adj_em of a rerun without it (exact, from the graph-Laplacian form). Null for a team whose only game it is. |
| `team` | `string` | The rated team's display name, from the schedule. |
| `opponent` | `string` | The opponent's display name, from the schedule. |

## `loadMbbAdjustedBreakdowns`

Release: [mbb_adjusted_breakdowns](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_adjusted_breakdowns) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_adjusted_breakdowns/mbb_adjusted_breakdowns_{season}.parquet`

:::caution[Coverage]
Effective field-goal percentage on both sides, offensive rebounds allowed and the share of opponents' shots that were threes, adjusted for the opponents each men's Division I team played: one row per team and season, the table mbb_adjusted_breakdowns builds. Compare teams on the _shrunk columns. A team needs 10 rated games, so finished seasons only. The rates describe a season; they are not a forecast. Season is the ending year, so 2025 is 2024-25.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2005) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbAdjustedBreakdowns({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_adjusted_breakdowns(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbAdjustedBreakdownsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season, named by the year it ends (2025 = 2024-25). |
| `team_id` | `string` | The team's ESPN id, a whole number (150 is Duke). |
| `team` | `string` | ESPN display name (null where the schedule has none). |
| `efg_off_raw` | `number` | Mean effective field-goal percentage per game, in percent, before any adjustment. |
| `efg_off_adj` | `number` | Opponent-adjusted effective field-goal percentage, in percent: the mean of its games, each less how far the opponent's level is from the season average and less the effect of playing at home or away. |
| `efg_off_shrunk` | `number` | The display value: efg_off_adj pulled toward the season's mean team by games / (games + k), k frozen. |
| `efg_off_n` | `number \| bigint` | Rated games behind the efg_off columns. |
| `efg_off_rank` | `number \| bigint` | Rank on efg_off_shrunk within the season, highest first. |
| `efg_def_raw` | `number` | Mean effective field-goal percentage allowed per game, in percent, before any adjustment. |
| `efg_def_adj` | `number` | Opponent-adjusted effective field-goal percentage allowed, in percent: the mean of its games, each less how far the opponent's level is from the season average and less the effect of playing at home or away. |
| `efg_def_shrunk` | `number` | The display value: efg_def_adj pulled toward the season's mean team by games / (games + k), k frozen. |
| `efg_def_n` | `number \| bigint` | Rated games behind the efg_def columns. |
| `efg_def_rank` | `number \| bigint` | Rank on efg_def_shrunk within the season, lowest first. |
| `orb_def_raw` | `number` | Mean offensive rebound percentage allowed per game, in percent, before any adjustment. |
| `orb_def_adj` | `number` | Opponent-adjusted offensive rebound percentage allowed, in percent: the mean of its games, each less how far the opponent's level is from the season average and less the effect of playing at home or away. |
| `orb_def_shrunk` | `number` | The display value: orb_def_adj pulled toward the season's mean team by games / (games + k), k frozen. |
| `orb_def_n` | `number \| bigint` | Rated games behind the orb_def columns. |
| `orb_def_rank` | `number \| bigint` | Rank on orb_def_shrunk within the season, lowest first. |
| `three_share_def_raw` | `number` | Mean three-point share of the field-goal attempts allowed per game, in percent, before any adjustment. |
| `three_share_def_adj` | `number` | Opponent-adjusted three-point share of the field-goal attempts allowed, in percent: the mean of its games, each less how far the opponent's level is from the season average and less the effect of playing at home or away. |
| `three_share_def_shrunk` | `number` | The display value: three_share_def_adj pulled toward the season's mean team by games / (games + k), k frozen. |
| `three_share_def_n` | `number \| bigint` | Rated games behind the three_share_def columns. |
| `three_share_def_rank` | `number \| bigint` | Rank on three_share_def_shrunk within the season, lowest first. |

## `loadMbbHeadCoaches`

Release: [mbb_head_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_head_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_head_coaches/mbb_head_coaches.parquet`

:::caution[Coverage]
One season-less file: the head coach or coaches of every men's Division I team, 2010 to 2026, one row per coach and spell. A team that changed coaches has a row for each. For the few team seasons two people shared or no source divides (basis co_head or unresolved), the rows are official season records and can add up to more games than the team played. Some change dates, interims and names come from Wikipedia. The table is shared under CC BY-SA 4.0: credit Wikipedia and SportsDataverse, and share anything built from it under the same license. load_mbb_coaches reads ESPN's daily list instead. Season is the ending year, so 2025 is 2024-25.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbHeadCoaches();
// snake_case alias (py/R parity): sdv.mbb.load_mbb_head_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbHeadCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season, named by the year it ends (2025 = 2024-25). |
| `team_id` | `string` | The team's ESPN id, a whole number (150 is Duke). |
| `team` | `string` | The team's name as ESPN displays it ("Duke Blue Devils"). |
| `coach_id` | `string` | The coach's stats.ncaa.org person id, as text, or the coach's name when stats.ncaa.org has no page for them. |
| `coach_name` | `string` | The coach's name. |
| `stint_order` | `number \| bigint` | 1 for the season's first coach, 2 for the next, and so on. |
| `is_interim` | `boolean` | True where a source calls the coach an interim, false for a coach who also had the job the season before or after, null when not known. |
| `basis` | `string` | How the games were assigned: season_only (one coach all season), dated_change (a source dates the change), record_split (the coaches' own records fit the results), or co_head / unresolved (the row is the coach's official season record). |
| `start_date` | `Date` | Date of the coach's first game of the spell; null for co_head and unresolved rows. |
| `end_date` | `Date` | Date of the coach's last game of the spell; null for co_head and unresolved rows. |
| `games` | `number \| bigint` | Games the coach is credited with in the spell. |
| `wins` | `number \| bigint` | Wins in those games. |
| `losses` | `number \| bigint` | Losses in those games. |
| `first_game_id` | `string` | ESPN id of the spell's first game; null for co_head and unresolved rows. |
| `last_game_id` | `string` | ESPN id of the spell's last game; null for co_head and unresolved rows. |

## `loadMbbAssistantCoaches`

Release: [mbb_assistant_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_assistant_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_assistant_coaches/mbb_assistant_coaches.parquet`

:::caution[Coverage]
One season-less file: assistant coaches of men's Division I teams, 2013 to 2026, as Wikipedia's team season articles list them, one row per coach, team and season. Names are as the article prints them, there is no person id, and a coach who left during the season may or may not be listed. Every row links to the exact revision it was read from. The table is shared under CC BY-SA 4.0: credit Wikipedia and SportsDataverse, and share anything built from it under the same license. Season is the ending year, so 2025 is 2024-25.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbAssistantCoaches();
// snake_case alias (py/R parity): sdv.mbb.load_mbb_assistant_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbAssistantCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season, named by the year it ends (2025 = 2024-25). |
| `team_id` | `string` | The team's ESPN id, a whole number (150 is Duke). |
| `team` | `string` | The team's name as ESPN displays it ("Duke Blue Devils"). |
| `coach_order` | `number \| bigint` | Position in the article's list, from 1. |
| `coach_name` | `string` | The coach's name, as the article prints it. |
| `title` | `string` | `associate head coach` where the article marks one, otherwise `assistant coach`. |
| `note` | `string` | What the article says in brackets after the name, such as `5th season`; null when nothing. |
| `coach_article` | `string` | Title of the coach's own Wikipedia article, when the name links to one; null otherwise. |
| `source_article` | `string` | Title of the Wikipedia season article the row was read from. |
| `source_url` | `string` | Link to the exact revision of that article. |
| `license` | `string` | License of the row: CC BY-SA 4.0. |

## `loadMbbPlayerValue`

Release: [mbb_player_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_player_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_player_value/mbb_player_value_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2006) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbPlayerValue({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_player_value(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbPlayerValueRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Unique player identifier. |
| `player` | `string` | Player name. |
| `season` | `number \| bigint` | Season year. |
| `team_id` | `string` | Unique team identifier. |
| `min` | `number` | Minutes played. |
| `box_obpm` | `number` | Box-score offensive plus/minus for the player, the offensive half of box BPM. |
| `box_dbpm` | `number` | Box-score defensive plus/minus for the player, the defensive half of box BPM. |
| `box_bpm` | `number` | Total box plus/minus in points per 100 possessions above an average player, exactly box_obpm plus box_dbpm (verified to zero residual across all 9,805 rows of 2025). |
| `qualified` | `boolean` |  |

## `loadMbbRollingWindows`

Release: [espn_mens_college_basketball_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_rolling_windows) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_rolling_windows/rolling_windows_{season}.parquet`

:::caution[Coverage]
Shooting form in men's college basketball: one row per (player, metric, window size) with the make rate over the player's last 50 and 200 field-goal attempts (fg_pct) and three-point attempts (fg3_pct), next to the attempts just before them, the form entering the season and the career. Built by sportsdataverse.analytics.rolling_windows.rolling_windows from the ESPN shots, counting attempts from earlier seasons. Division I shooters only. entity_id is the ESPN athlete id and team_id the ESPN team id, both cast to Int64: they join athlete_id and team_id in load_mbb_player_boxscore. Filter on qualified before ranking players. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2006) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbRollingWindows({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_rolling_windows(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbRollingWindowsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the windows run through, as the year it ends in (2026 = 2025-26). |
| `entity_type` | `string` | Always "player". |
| `entity_id` | `string` | ESPN athlete id of the shooter (Int64). It follows the player across seasons and schools. |
| `entity_name` | `string` | Shooter's name from the play-by-play; null on the few rows where ESPN left it out (under 2% of shots a season). |
| `team_id` | `string` | ESPN team id (Int64) of the shooter's latest counted attempt through the season. |
| `metric` | `string` | What the row measures: "fg_pct" or "fg3_pct". |
| `window_unit` | `string` | What the window counts: "fga" (every field-goal attempt) or "fg3a" (three-point attempts), regular season and postseason. |
| `window_n` | `number \| bigint` | Window size in attempts (50 or 200), not games. |
| `cur` | `number` | Make rate over the player's last n attempts through the season (the current window). |
| `prev` | `number` | Make rate over the window_n attempts just before the current window; null unless that whole window exists. |
| `season_start` | `number` | Make rate over the last window_n attempts before the season began; null unless the player had taken that many by then. |
| `career_baseline` | `number` | Make rate over every recorded attempt (2005-06 on) before the current window; null unless there are at least window_n of them. |
| `delta_prev` | `number` | cur - prev; null when either side is null. |
| `delta_season` | `number` | cur - season_start; null when either side is null. |
| `delta_career` | `number` | cur - career_baseline; null when either side is null. |
| `delta_prev_rank` | `number \| bigint` | Rank of delta_prev among the season's qualified rows of the same window, 1 = biggest riser; ties share the lowest rank. |
| `n` | `number \| bigint` | Attempts the current window holds -- window_n, or fewer for a player who has not taken that many. |
| `qualified` | `boolean` | True when n equals window_n. Filter on it before ranking players. |
| `last_event_date` | `Date` | Date of the player's latest counted attempt through the season. |
| `as_of_date` | `Date` | Date of the latest counted attempt in the league that season, the date the windows are current through. |
| `id_source` | `string` | Whose player ids entity_id holds: always "espn". |

## `loadMbbShots`

Release: [espn_mens_college_basketball_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_shots/shots_{season}.parquet`

:::caution[Coverage]
Published seasons: 2003 and 2006 onward; the release has no 2004 or 2005 asset (the MBB pbp release has the same gap). A request for either is skipped with a warning, and a request for only those returns the documented columns with zero rows. Through 2013 ESPN records a missed shot with score_value 0, so filtering on score_value 2 or 3 keeps makes only (every season reads 100% shooting); take a miss's value from type_text there. From 2014 a miss carries 2 or 3, except some JumpShot rows of 2023 to 2025 that still read 0 or 1 and a few dozen Not Available rows a season from 2019.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbShots({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbShotsRow` (exported from the package root).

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
| `athlete_name_1` | `string` | Display name of the shooter credited on the attempt in ESPN's play participants. |
| `athlete_name_2` | `string` | Display name of the second athlete tied to the attempt (typically the assister), when present. |
| `team_name` | `string` | Full team display name (e.g. 'Las Vegas Aces'). |
| `team_mascot` | `string` | Mascot/nickname of the shooting team from ESPN's team record. |
| `team_abbrev` | `string` | Abbreviation for team. |

## `loadMbbStandings`

Release: [espn_mens_college_basketball_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_standings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_standings/standings_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbStandings({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_standings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbStandingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `group_id` | `string` | ESPN group id. |
| `group_name` | `string` | Full name of the conference the team's standings row belongs to (e.g., "Atlantic Coast Conference"). |
| `group_abbreviation` | `string` | ESPN's abbreviation code for the conference, inconsistently cased and formatted across conferences (e.g., "acc", "aeast", "American"). |
| `group_short_name` | `string` | Abbreviated conference label ESPN prints in standings tables, such as ACC, Big Ten or Am. East, one value per group_id. |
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
| `stat_short_display_name` | `string` | Compact label ESPN uses for the standings statistic in narrow displays (e.g., "PPG", "OPP PPG", "GB"); null for some statistics. |
| `stat_description` | `string` | ESPN's longer-form label for the standings statistic, which can differ from stat_display_name (streak is described as Current Streak and playoffSeed as Playoff Seed). |
| `stat_abbreviation` | `string` | Short code ESPN prints for the standings statistic in a table header, such as W, L, PCT, GB or STRK; it diverges from stat_short_display_name for playoff seed and the home and conference record rows. |
| `stat_type` | `string` | Stat type code (e.g. "win", "loss"). |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadMbbPlayerSeasonStats`

Release: [espn_mens_college_basketball_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_player_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_player_season_stats/player_season_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbPlayerSeasonStats({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_player_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbPlayerSeasonStatsRow` (exported from the package root).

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
| `stat_label` | `string` | Short abbreviated label ESPN shows for the statistic in stat-table headers (e.g., "GP", "MIN", "FG"). |
| `stat_name` | `string` | Stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_description` | `string` | ESPN's prose glossary definition of the statistic named in stat_name, for example defining assists as a pass to a teammate that leads directly to a field goal. |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |
| `stat_source` | `string` | Where the value came from: "espn" (ESPN's season statistics) or "player_box" (computed from the player box scores, for a statistic ESPN's feed leaves out). |

## `loadMbbRosters`

Release: [espn_mens_college_basketball_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_rosters/rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2025) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbRosters({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbRostersRow` (exported from the package root).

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

## `loadMbbOfficials`

Release: [espn_mens_college_basketball_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_officials/officials_{season}.parquet`

:::caution[Coverage]
Published seasons: every season from the floor except 2010, which the release has no asset for; a request for one is skipped with a warning.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbOfficials({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `game_id` | `string` | Unique game identifier. |
| `official_full_name` | `string` | Full name of the game official as published in ESPN's gameInfo officials list; in this release it is byte-identical to official_display_name on every row. |
| `official_display_name` | `string` | Display form of the official's name used by ESPN's game feed, which duplicates official_full_name for all 18,284 rows of the 2025 release. |
| `official_position` | `string` | ESPN's role label for the crew member, which is the constant Referee for every men's college basketball official in this release rather than a distinct crew chief or umpire designation. |
| `official_position_id` | `string` | ESPN's numeric code for the official's role, constant at 40 (Referee) across the entire men's college basketball officials release. |
| `official_order` | `number` | Position of the official within the game's listed officiating crew. |

## `loadMbbGameRosters`

Release: [espn_mens_college_basketball_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_game_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_game_rosters/game_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbGameRosters({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_game_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbGameRostersRow` (exported from the package root).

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
| `athlete_first_name` | `string` | Player's first (given) name. It is null on every row of the 2025 file; use athlete_display_name instead. |
| `athlete_last_name` | `string` | Player's last (family) name. It is null on every row of the 2025 file; use athlete_display_name instead. |
| `athlete_jersey` | `string` | Athlete jersey number. |
| `athlete_position` | `string` | Listed position of the player. |
| `athlete_headshot` | `string` | URL of the player's ESPN headshot image, whose filename is the athlete_id (verified equal for all 190,365 non-null rows in 2025); null when ESPN publishes no photo for that player. |
| `starter` | `boolean` | TRUE if the player was in the starting lineup; FALSE otherwise. |
| `did_not_play` | `boolean` | True when ESPN lists the player and they did not play. Some rows are false for a player with no minutes; the player box score has the minutes. Not usable in 2002 to 2004, when it is true on nearly every row; in later seasons it is also true for many players in games ESPN has no box score for. |
| `active` | `boolean` | From 2026, true for the players ESPN has on the floor when the game ended, normally five a team; a player who finished on the bench is false. It does not mean active for the game. Not usable before 2026: only part of the games are marked before 2014, 2014 to 2024 are false on every row and 2025 is almost all null. |
| `ejected` | `boolean` | TRUE if the player was ejected from the game. |
| `reason` | `string` | Empty in every season: ESPN gives no reason in men's college games. |

## `loadMbbTeamSeasonStats`

Release: [espn_mens_college_basketball_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_team_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_team_season_stats/team_season_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbTeamSeasonStats({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_team_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbTeamSeasonStatsRow` (exported from the package root).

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
| `stat_label` | `string` | Short abbreviated label ESPN uses as the column header for the statistic in stat_name (e.g., "RPG", "AST/TO", "GP"). |
| `stat_name` | `string` | Stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_description` | `string` | ESPN's prose glossary definition of the statistic named in stat_name, for example defining field goal percentage as the ratio of field goals made to field goals attempted. |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadMbbPlayerCrosswalk`

Release: [mbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_crosswalk/mbb_player_crosswalk_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbPlayerCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_player_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbPlayerCrosswalkRow` (exported from the package root).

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
| `fox_athlete_id` | `string` | Fox athlete id (NA if unmatched). |
| `fox_player` | `string` | Fox player name (NA if unmatched). |
| `fox_jersey` | `string` | Fox jersey number (NA if unmatched). |
| `fox_position_group` | `string` | Fox position group label (NA if unmatched). |
| `yahoo_player_id` | `string` | Yahoo player id (NA placeholder). |
| `yahoo_player_name` | `string` | Yahoo player name (NA placeholder). |
| `kp_player_id` | `string` | KenPom player id (string), matched by hoopR-mbb-data on the normalized name within the ESPN team (a repeated name broken by jersey), then on last name plus jersey. Null for players KenPom does not list, which includes every ESPN roster row without minutes, and for every row when the build ran without the private KenPom capture. Added by the data repo, so the live player-crosswalk builder does not emit it. |
| `ncaa_player_id` | `string` | stats.ncaa.org player id for that season (string, the player_id of the load_ncaa_mbb_* releases), from the ncaa rows of load_mbb_player_aliases valid that season, preferring an id made on the row's ESPN team; null when no NCAA id matches or the match is ambiguous, and on every row of a season before 2010 (2009-10; season is the ending year). |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |
| `match_keys` | `string` | NA (reserved for future use). |

## `loadMbbScheduleCrosswalk`

Release: [mbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_crosswalk/mbb_schedule_crosswalk_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2008) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbScheduleCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_schedule_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbScheduleCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `bart_muid` | `string` | Torvik muid (NA for espn-only rows). |
| `bart_team1` | `string` | Torvik team1 name (NA for espn-only rows). |
| `bart_team2` | `string` | Torvik team2 name (NA for espn-only rows). |
| `bart_winner` | `string` | Torvik winner name (NA for espn-only rows). |
| `kp_game_id` | `string` | KenPom game id (string), matched by hoopR-mbb-data on the game date and the unordered pair of ESPN team ids. Null where KenPom lists no matching game, and for every row when the build ran without the private KenPom capture. |
| `fox_game_id` | `string` | Fox Sports game id (string), filled when the crosswalk is built with fox=True from Fox's per-date scoreboard, matched on the US-Eastern date and the two teams in either home/away order; null otherwise and where Fox lists no matching game. |
| `yahoo_game_id` | `string` | Yahoo Sports game id, ncaab.g.\<YYYYMMDD US-Eastern date\>\<home Yahoo team id, 4 digits\>, filled when built with yahoo=True and checked against the ids Yahoo lists, so a neutral-site game carries the side Yahoo calls home; null otherwise and where Yahoo lists no such game (a non-Division-I home team). |
| `ncaa_contest_id` | `string` | stats.ncaa.org contest id (string, the contest_id of the load_ncaa_mbb_* releases), matched on the game date and the two teams' ESPN ids through the NCAA team crosswalk, then on one team's only game that day; null when no stats.ncaa.org game matches uniquely (a non-Division-I opponent), and on every row of a season before 2010 (2009-10, the first stats.ncaa.org season; season is the ending year). |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |

## `loadMbbTeamPowerIndex`

Release: [espn_mbb_team_power_index](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mbb_team_power_index) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mbb_team_power_index/team_power_index_{season}.parquet`

:::caution[Coverage]
ESPN's men's college Basketball Power Index table, one row per Division I team and read date (as_of_date): the rating, its offense and defense parts, record, strength of record, schedule ranks and NCAA tournament projections. Season is the ending year, so 2025 is 2024-25. Seasons to 2026 were read once and hold the last table ESPN computed: after the title game in most years, that morning in 2014 to 2016, and 12 March in 2020. From 2027 a row per team is added every day, so keep the last as_of_date for the newest table. last_updated says when ESPN computed it.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2008) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbTeamPowerIndex({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_team_power_index(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbTeamPowerIndexRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | UTC date the table was read from ESPN. The current season has one read a day; a season finished before daily reads began has one. Use `last_updated` for the age of the ratings. |
| `league` | `string` | League of the table, always `mbb` here. |
| `season` | `number \| bigint` | Season, named by the year it ends (2024 is 2023-24). |
| `last_updated` | `Date` | UTC time ESPN stamps on the table. The 2014 to 2016 tables are stamped the morning of the title game, so they leave that game out. |
| `team_id` | `string` | ESPN team identifier, the same id as the league's ESPN schedule and roster loaders. |
| `team_uid` | `string` | ESPN composite unique identifier for the team, combining the sport, league and team ids. |
| `team_abbreviation` | `string` | ESPN's team abbreviation. |
| `team_display_name` | `string` | Full team name including location. |
| `team_short_display_name` | `string` | Shortened team name ESPN uses where space is tight. |
| `team_nickname` | `string` | Short school name, without the mascot. |
| `bpi` | `number` | Basketball Power Index: expected point margin against an average opponent on a neutral court. |
| `bpirank` | `number` | Rank by `bpi` in Division I, 1 the strongest. |
| `bpisevendaychangerank` | `number` | Change in BPI rank over the past seven days. Null before 2017. |
| `bpioffense` | `number` | Offensive part of `bpi`, in points; the two parts add up to `bpi`. |
| `bpidefense` | `number` | Defensive part of `bpi`, in points, where a higher value is a better defense. |
| `chancewinconfortie` | `number` | Chance to win or share the conference regular-season title, as a percentage; 0 or 100 once a season is over. Null for the few teams with no conference play, such as independents. |
| `sosremrank` | `number` | Rank of the schedule still to play by difficulty, 1 the hardest. Null for a team with no games left, so almost empty in a finished season. |
| `wins` | `number` | Wins in the team's record, conference and NCAA tournaments included. |
| `losses` | `number` | Losses in the team's record, conference and NCAA tournaments included. |
| `projtotalwins` | `number` | Projected overall wins: results to date plus BPI projections of the games left. |
| `projtotallosses` | `number` | Projected overall losses: results to date plus BPI projections of the games left. |
| `confwins` | `number` | Conference wins. Null for the few teams with no conference play, such as independents. |
| `conflosses` | `number` | Conference losses. Null for the few teams with no conference play, such as independents. |
| `projconfwins` | `number` | Projected conference wins: results to date plus BPI projections of the games left. |
| `projconflosses` | `number` | Projected conference losses: results to date plus BPI projections of the games left. |
| `sorrank` | `number` | Strength of record rank: how hard the team's record would be for a strong team to match against the same schedule. Many teams share a rank. |
| `projectedtournamentseed` | `number` | Projected NCAA tournament seed, 1 to 16. Null for teams outside the projected field. |
| `projectedtournamentorder` | `number` | Place of the team in ESPN's projected tournament order, 1 the first team in. |
| `top50bpiwins` | `number` | Wins over teams in the BPI top 50. |
| `top50bpilosses` | `number` | Losses to teams in the BPI top 50. |
| `sospastrank` | `number` | Rank of the schedule played so far by difficulty, 1 the hardest. |
| `sosoutofconfpastrank` | `number` | Rank of the non-conference schedule played so far by difficulty, 1 the hardest. Null in 2021. |
| `projectedtournamentseed_tournament` | `number` | `projectedtournamentseed` as ESPN repeats it in its tournament block. |
| `projectedtournamentseedactual` | `number` | Seed the team was given in the NCAA tournament. Null before 2018. In 2020, when no tournament was played, it is an average projected seed with decimals. |
| `tournamentregion` | `number` | Always null: ESPN sends no region. |
| `chancencaachampion` | `number` | Chance to win the NCAA tournament, as a percentage; 100 marks the champion of a finished season. Null before 2017. |
| `chancechampgame` | `number` | Chance to reach the title game, as a percentage. Null before 2017. |
| `chancefinal4` | `number` | Chance to reach the Final Four, as a percentage. Null before 2017. |
| `chanceelite8` | `number` | Chance to reach the Elite Eight, as a percentage. Null before 2017. |
| `chancesweet16` | `number` | Chance to reach the Sweet 16, as a percentage. Null before 2017. |
| `chanceroundof32` | `number` | Chance to reach the round of 32, as a percentage. Null before 2017. |

## `loadMbbTeamCrosswalk`

Release: [mbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_crosswalk/mbb_team_crosswalk_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbTeamCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_team_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbTeamCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season year. |
| `espn_team_id` | `string` | ESPN team id (canonical key). |
| `espn_abbreviation` | `string` | ESPN abbreviation. |
| `espn_display_name` | `string` | ESPN display name (school + mascot). |
| `espn_short_name` | `string` | ESPN short name. |
| `espn_location` | `string` | ESPN school/location only. |
| `espn_mascot` | `string` | ESPN mascot/nickname. |
| `espn_conference` | `string` | ESPN conference name. |
| `fox_team_id` | `string` | Fox Bifrost team id (NA if unmatched). |
| `fox_team_name` | `string` | Fox team name (NA if unmatched). |
| `fox_section` | `string` | Fox conference/section label (NA if unmatched). |
| `bart_team` | `string` | Torvik team name (NA if unmatched). |
| `bart_conf` | `string` | Torvik conference abbreviation (NA if unmatched). |
| `kp_team` | `string` | KenPom team name (NA if unmatched). |
| `kp_conf` | `string` | KenPom conference abbreviation (NA if unmatched). |
| `ncaa_team` | `string` | NCAA (stats.ncaa.org) team name, from the bundled mbb_team_names table (hoopR's data-raw/dict_hoopR.csv, as that 2023 source recorded them, so some predate a rename); the same for every season, null where unknown. |
| `espn_pbp_name` | `string` | Team name as ESPN play-by-play prints it, from the bundled mbb_team_names table; the same for every season, null where unknown. |
| `warren_nolan_team` | `string` | Warren Nolan team name, from the bundled mbb_team_names table; the same for every season, null where unknown. |
| `team_247` | `string` | 247Sports team name, from the bundled mbb_team_names table; the same for every season, null where unknown. |
| `sref_slug` | `string` | Sports-Reference school URL slug (the last part of the /cbb/schools/ address), from the bundled mbb_team_names table; the same for every season, null where unknown. |
| `sref_team` | `string` | Sports-Reference school name, from the bundled mbb_team_names table; the same for every season, null where unknown. |
| `yahoo_team_id` | `string` | Dotted Yahoo Sports team id (e.g. 'ncaab.t.173'), filled when built with yahoo=True from Yahoo's team listing joined on full name, short name, then nickname; null otherwise and where no Yahoo team matched. |
| `yahoo_team_name` | `string` | Yahoo Sports full team name for yahoo_team_id; null when yahoo_team_id is. |
| `fox_match_confidence` | `number` | 1 for matched, NA for unmatched. |
| `bart_match_confidence` | `number` | 1 for matched, NA for unmatched. |
| `kp_match_confidence` | `number` | 1 for matched, NA for unmatched. |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |

## `loadMbbPlayerCore`

Release: [espn_mens_college_basketball_player_core](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_player_core) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_player_core/player_core_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2003) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbPlayerCore({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_player_core(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbPlayerCoreRow` (exported from the package root).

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
| `birth_country` | `string` | Country where the player was born, as listed on the player's ESPN profile (e.g., "USA", "Ireland"); null when not provided. |
| `jersey` | `string` | Jersey number worn by the player. |
| `position_id` | `string` | Unique position identifier. |
| `position_name` | `string` | Listed roster position ('Guard', 'Forward', 'Center'). |
| `position_abbreviation` | `string` | Position abbreviation ('G' / 'F' / 'C'). |
| `position_display_name` | `string` | Position display name. |
| `college_id` | `string` | Unique identifier for college. |
| `current_team_id` | `string` | ESPN team identifier of the player's current team (e.g., 2047); null for a small number of players with no team listed. |
| `headshot_href` | `string` | Headshot image URL. |
| `experience_years` | `number` | Experience years. |
| `status_id` | `string` | Status identifier. |
| `status_name` | `string` | Status label. |
| `status_type` | `string` | Status type. |
| `draft_year` | `number` | Draft year (4-digit). |
| `draft_round` | `number` | Round of the draft selection. |
| `draft_selection` | `number` | Draft selection. |
| `active` | `boolean` | TRUE if the row represents an active record (player / team / season). |

## `loadNcaaMbbPbp`

Release: [ncaa_mbb_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_pbp/ncaa_mbb_pbp_{season}.parquet`

:::caution[Coverage]
stats.ncaa.org did not number free throws ("1 of 2") before 2018-19: none are numbered through 2018, about 31% in 2019 and 61% to 68% since. In the 2010 file event_type holds the whole sentence on most rows and poss_num is wrong, because it was built by an older parser; leave that season out until it is rebuilt. Older files being rebuilt one season at a time still lack the newer columns and name five of them is_fastbreak, is_from_turnover, is_paint, is_second_chance and ft_awarded instead of fast_break, from_turnover, points_in_paint, second_chance and free_throws_awarded.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbPbp({ seasons: 2024, columns: ['game_date', 'home', 'away', 'period', 'event_type', 'shot_value'] });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `home` | `string` | Home. |
| `away` | `string` | Away record. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `clock` | `string` | Game clock value. |
| `game_time` | `string` | Game start time. |
| `game_seconds` | `number \| bigint` | Seconds of game time elapsed since the opening tip when the event occurred, counting up through halves and any overtime. |
| `home_score` | `number \| bigint` | Home team score at the time of the play. |
| `away_score` | `number \| bigint` | Away team score at the time of the play. |
| `event_team` | `string` | Name of the team credited with the event. |
| `event_description` | `string` | Play-by-play text for the event, giving the player or team and the action, such as `Gabriel Pozzato, rebound defensive`. |
| `player_1` | `string` | Name of the primary player credited on the event (shooter, fouler, rebounder, etc.), as scraped from stats.ncaa.org. |
| `player_2` | `string` | Name of the secondary player on the event (e.g., the assister or the player subbed for), when present. |
| `event_type` | `string` | Event / play type code (V2 PBP). |
| `event_result` | `string` | Outcome of the event, e.g. made or missed for shot attempts. |
| `shot_value` | `number \| bigint` | Point value of the shot (2 or 3). |
| `event_length` | `number \| bigint` | Seconds elapsed between this event and the previous event in the game. |
| `poss_num` | `number \| bigint` | Sequential possession number within the game that the event belongs to. |
| `poss_team` | `string` | Name of the team in possession when the event occurred. |
| `poss_length` | `number \| bigint` | Duration of the enclosing possession in seconds. |
| `is_transition` | `boolean` | Flag marking events that occurred in transition, within the opening seconds of the possession. |
| `home_1` | `string` | Name of the home team's on-floor player in lineup slot 1 for the event, from the substitution walk-forward. |
| `home_2` | `string` | Name of the home team's on-floor player in lineup slot 2 for the event, from the substitution walk-forward. |
| `home_3` | `string` | Name of the home team's on-floor player in lineup slot 3 for the event, from the substitution walk-forward. |
| `home_4` | `string` | Name of the home team's on-floor player in lineup slot 4 for the event, from the substitution walk-forward. |
| `home_5` | `string` | Name of the home team's on-floor player in lineup slot 5 for the event, from the substitution walk-forward. |
| `away_1` | `string` | Name of the away team's on-floor player in lineup slot 1 for the event, from the substitution walk-forward. |
| `away_2` | `string` | Name of the away team's on-floor player in lineup slot 2 for the event, from the substitution walk-forward. |
| `away_3` | `string` | Name of the away team's on-floor player in lineup slot 3 for the event, from the substitution walk-forward. |
| `away_4` | `string` | Name of the away team's on-floor player in lineup slot 4 for the event, from the substitution walk-forward. |
| `away_5` | `string` | Name of the away team's on-floor player in lineup slot 5 for the event, from the substitution walk-forward. |
| `status` | `string` | Status label. |
| `is_garbage_time` | `boolean` | Flag marking events in garbage time under the score-margin and clock rule of the pbp builder. |
| `sub_deviate` | `number \| bigint` | Per-game count of substitution-tracking deviations found while walking lineups forward; nonzero flags imperfect substitution data. |
| `points_in_paint` | `number \| bigint` | 1 when the event's stats.ncaa.org (LiveStats) description carries the pointsinthepaint qualifier, else 0; null on a pre-LiveStats (V1) page, which has no qualifiers. Same flag as the NBA / WNBA CDN qualifier of that name. |
| `from_turnover` | `number \| bigint` | 1 when the description carries the fromturnover qualifier (the shot or free throw came off a turnover), else 0; null on a V1 page. |
| `second_chance` | `number \| bigint` | 1 when the description carries the 2ndchance qualifier (the shot or free throw came after an offensive rebound), else 0; null on a V1 page. |
| `fast_break` | `number \| bigint` | 1 when the description carries the fastbreak qualifier, else 0; null on a V1 page. The vendor's own tag, independent of is_transition, which bigballR derives from the possession's timing. |
| `in_penalty` | `number` | On a foul row, 1 when the fouling team's team_fouls_period has reached the bonus (the 7th team foul of a half, the one-and-one; the 5th of a quarter), else 0; null on other rows and on every row of an unsplit 2009-10 page. stats.ncaa.org prints no penalty token, so this is counted, not read. |
| `foul_subtype` | `string` | The LiveStats foul type on a foul row, the lower-case token after "foul" (e.g., "personal", "offensive", "technical", "flagrant1"); null on every other row and on V1 pages. |
| `foul_descriptor` | `string` | The LiveStats qualifiers after the foul type, lower-case and ';'-joined in vendor order (e.g., "shooting", "oneandone", "looseball", "flagrant1", "classa", "looseball;oneandone"), without the free-throw count (free_throws_awarded) and the "Technical" repeated on coach / bench / admin fouls; null when the foul carries none, on other rows and on V1 pages. |
| `turnover_subtype` | `string` | The LiveStats turnover type on a turnover row, the lower-case token after "turnover" (e.g., "badpass", "lostball", "travel", "offensive", "shotclock"); null on every other row and on V1 pages. |
| `free_throws_awarded` | `number \| bigint` | Free throws a foul awards, read from its 1freethrow / 2freethrow / 3freethrow token; null when the foul row carries none (a one-and-one, or a foul with no free throws) and on non-foul rows. |
| `game_play_number` | `number \| bigint` | Number of the row within its game, 1 for the first, in the published order. |
| `order_repair` | `string` | Name of the order repair that moved the row: "oreb_after_missed_last_ft", an offensive rebound posted ahead of the missed last free throw it followed. Null on every other row. |
| `home_running_score` | `number \| bigint` | Home score after the row: home_score_rebuilt when score_source is "rebuilt", otherwise the score stats.ncaa.org posts. |
| `away_running_score` | `number \| bigint` | Away score after the row: away_score_rebuilt when score_source is "rebuilt", otherwise the score stats.ncaa.org posts. |
| `score_source` | `string` | Which score the game's running score uses: "rebuilt" when the score summed from the made shots ends on the line score, otherwise "ncaa", the posted score. One value per game. |
| `home_score_rebuilt` | `number \| bigint` | Home score after the row, summed from the made shots in the published order, so it never drops. It is not adjusted to the line score; score_source says whether it reaches it. Null in a game whose page parses no shot. |
| `away_score_rebuilt` | `number \| bigint` | Away score after the row, summed from the made shots in the published order, so it never drops. It is not adjusted to the line score; score_source says whether it reaches it. Null in a game whose page parses no shot. |
| `score_rebuilt_flag` | `boolean` | True where the rebuilt home and away score differs from the posted one; null in a game whose page parses no shot. |
| `contest_id` | `string` | Game identifier issued by stats.ncaa.org. |
| `home_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the home team. |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the away team. |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `event_team_ncaa_team_id` | `string` | stats.ncaa.org team identifier of the team credited with the event. |
| `event_team_espn_team_id` | `string` | ESPN team identifier of the team credited with the event, via the NCAA-to-ESPN crosswalk. |
| `poss_team_ncaa_team_id` | `string` | stats.ncaa.org team identifier of the team in possession. |
| `poss_team_espn_team_id` | `string` | ESPN team identifier of the team in possession, via the NCAA-to-ESPN crosswalk. |
| `player_1_id` | `string` | stats.ncaa.org player identifier for player_1, resolved through the roster name matcher. |
| `player_1_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name for player_1. |
| `player_2_id` | `string` | stats.ncaa.org player identifier for player_2, resolved through the roster name matcher. |
| `player_2_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name for player_2. |
| `home_1_player_id` | `string` | stats.ncaa.org player identifier for the home slot-1 on-floor player. |
| `home_1_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-1 on-floor player. |
| `home_2_player_id` | `string` | stats.ncaa.org player identifier for the home slot-2 on-floor player. |
| `home_2_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-2 on-floor player. |
| `home_3_player_id` | `string` | stats.ncaa.org player identifier for the home slot-3 on-floor player. |
| `home_3_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-3 on-floor player. |
| `home_4_player_id` | `string` | stats.ncaa.org player identifier for the home slot-4 on-floor player. |
| `home_4_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-4 on-floor player. |
| `home_5_player_id` | `string` | stats.ncaa.org player identifier for the home slot-5 on-floor player. |
| `home_5_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-5 on-floor player. |
| `away_1_player_id` | `string` | stats.ncaa.org player identifier for the away slot-1 on-floor player. |
| `away_1_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-1 on-floor player. |
| `away_2_player_id` | `string` | stats.ncaa.org player identifier for the away slot-2 on-floor player. |
| `away_2_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-2 on-floor player. |
| `away_3_player_id` | `string` | stats.ncaa.org player identifier for the away slot-3 on-floor player. |
| `away_3_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-3 on-floor player. |
| `away_4_player_id` | `string` | stats.ncaa.org player identifier for the away slot-4 on-floor player. |
| `away_4_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-4 on-floor player. |
| `away_5_player_id` | `string` | stats.ncaa.org player identifier for the away slot-5 on-floor player. |
| `away_5_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-5 on-floor player. |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `is_field_goal` | `boolean` | True on a field-goal attempt, made or missed; False otherwise. |
| `is_made_shot` | `boolean` | True on a made field goal (event_result 'made'). |
| `is_missed_shot` | `boolean` | True on a missed field goal (event_result 'missed'). |
| `is_free_throw` | `boolean` | True on a free-throw attempt. |
| `is_rebound` | `boolean` | True on a rebound row (offensive, defensive or deadball). |
| `is_turnover` | `boolean` | True on a turnover row. |
| `is_foul` | `boolean` | True on a committed foul; False on the 'Draw Foul' row of the player fouled and on a head coach's challenge of a foul call, which bigballR also types 'Commits Foul'. |
| `is_substitution` | `boolean` | True on an 'Enters Game' or 'Leaves Game' row. |
| `is_jump_ball` | `boolean` | True on a jump-ball row, including a block that ends in a held ball ('Team, jumpball blocktieup', typed 'Blocked Shot'). |
| `is_timeout` | `boolean` | True on a timeout row (V1 pages: '30 Second', 'Media', 'Team' timeouts). |
| `is_steal` | `boolean` | True on a steal row; the turnover it ends, when the page logs one, is flagged is_live_ball_turnover. |
| `is_block` | `boolean` | True on a block row, but not the held ball after a block; the shot it stops is flagged is_blocked. |
| `shot_family` | `string` | Family of the field goal: jump_shot, layup, dunk, hook or tip (a tip-in layup; a tip-in dunk stays a dunk with is_tip); null off field goals. The same values as the ESPN play-by-play. |
| `is_driving` | `boolean` | True when the field goal is a driving layup (LiveStats shot token drivinglayup); False off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_pullup` | `boolean` | True when the field goal is a pull-up jumper (LiveStats shot token pullupjumpshot); False off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_step_back` | `boolean` | True when the field goal is a step-back jumper (LiveStats shot token stepbackjumpshot); False off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_floater` | `boolean` | True when the field goal is a floater (LiveStats shot token floatingjumpshot); False off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_turnaround` | `boolean` | True when the field goal is a turnaround jumper (LiveStats shot token turnaroundjumpshot); False off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_fadeaway` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org has no fadeaway token, so False on a field goal of a LiveStats page and off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_running` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org has no running-shot token, so False on a field goal of a LiveStats page and off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_cutting` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org has no cutting-shot token, so False on a field goal of a LiveStats page and off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_alley_oop` | `boolean` | True when the field goal is an alley-oop (LiveStats shot token alleyoop); False off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_putback_type` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org has no putback token, so False on a field goal of a LiveStats page and off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_tip` | `boolean` | True when the field goal is a tip-in (LiveStats shot token tipinlayup / tipindunk); False off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_bank` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org has no bank-shot token, so False on a field goal of a LiveStats page and off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_reverse` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org has no reverse-layup token, so False on a field goal of a LiveStats page and off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_finger_roll` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org has no finger-roll token, so False on a field goal of a LiveStats page and off field goals; null on a pre-LiveStats (V1) page, which carries no tokens. |
| `is_assisted` | `boolean` | True on a made field goal with an assister (player_2); False otherwise. |
| `is_blocked` | `boolean` | True on a missed field goal that was blocked: a LiveStats shot carries the blocked token; on a V1 page the block is the next shot-or-block row, the other team's, in the same period and within 24 seconds. |
| `ft_number` | `number \| bigint` | Which free throw of the trip this attempt is (1 of 2, 2 of 2, etc.). |
| `ft_attempts` | `number \| bigint` | Total free throws in the trip this attempt belongs to. |
| `ft_kind` | `string` | Kind of free throw: 'technical' or 'flagrant' when a technical or flagrant foul shares its clock reading, else 'regular'; null off free throws and on a V1 page's regular free throws. |
| `foul_class` | `string` | Parsed category of the foul event (e.g. personal, offensive). |
| `is_shooting_foul` | `boolean` | Flag marking the foul as a shooting foul. |
| `is_offensive_foul` | `boolean` | True on an offensive foul; False on other fouls and off fouls; null on a V1 page's fouls. |
| `is_looseball_foul` | `boolean` | Flag marking the foul as a loose-ball foul. |
| `turnover_type_std` | `string` | Canonical turnover type (the ESPN values): bad_pass, lost_ball, offensive_foul, traveling, out_of_bounds, shot_clock, ten_seconds, five_seconds, three_seconds, offensive_goaltending, lane_violation, dribbling (NCAA only: the vendor does not split double dribble, discontinued dribble and palming) or unspecified (the vendor's other, or no token); null off turnovers and on a V1 page's turnovers, which name no type. |
| `is_live_ball_turnover` | `boolean` | True on a turnover the other team's steal ends: the next steal-or-turnover row is that steal (same period, within 24 seconds), or the previous one is that steal at most 3 seconds earlier (a V1 page sometimes logs the steal first) and no earlier turnover took it. A steal pairs with at most one turnover. |
| `is_one_and_one` | `boolean` | Flag marking a bonus one-and-one free-throw trip. |
| `is_flagrant` | `boolean` | Flag marking the foul as flagrant. |
| `is_technical` | `boolean` | True on a technical foul (player, coach, bench or administrative); False otherwise; null on a V1 page's fouls. |
| `is_take_foul` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org has no take foul, so False on a LiveStats foul and off fouls; null on a V1 page's fouls. |
| `foul_tech_class` | `string` | Parsed technical-foul class for technical foul events, when present. |
| `possession_start_type` | `string` | How the row's possession began: period_start, or the last hand-over before its first row (after_made_fg, after_made_ft, after_live_ball_turnover, after_dead_ball_turnover, after_jump_ball, or after_def_rebound for a miss a player's rebound won, after_other_dead_ball when only a team rebound won it (out of bounds, an inbound); a technical or flagrant free throw hands nothing over, unless the other team's shooting or bonus foul shares its clock, since stats.ncaa.org labels by clock); after_other_dead_ball when none came since the previous possession began. A held ball opening the possession at a team rebound's clock (a tie-up on the rebound), or after no hand-over, is after_jump_ball. Null on a row in no possession, and on every row of an unsplit 2009-10 page. |
| `is_ato` | `boolean` | True on every row of a possession that begins after a team timeout (not an official one) called between the hand-over and the possession's first field-goal attempt, free throw or turnover. Null on every row of an unsplit 2009-10 page. |
| `seconds_into_possession` | `number` | Period-clock seconds since the possession began: since the hand-over (the period's start for period_start, from 20:00 for a half, 10:00 for a quarter, 5:00 for an overtime; the rebound when the possession's first row is a rebound that won a miss; the held ball that opened it). stats.ncaa.org keeps the winning rebound on the old possession, so after a miss this counts from the miss. Null on every row of an unsplit 2009-10 page. |
| `is_putback` | `boolean` | True on an unassisted field-goal attempt whose previous attempt, rebound, free throw or timeout is a live offensive rebound in the same possession at most 3 seconds earlier (a dead ball since means an inbound came first). Null on every row of an unsplit 2009-10 page. |
| `is_and_one` | `boolean` | True on a made field goal with a foul by the other team at its clock whose team shoots the next free throw alone (1 of 1, regular) within 5 seconds; False when that free throw is a technical or flagrant; null where it names no n of m (a V1 text page). Null on every row of an unsplit 2009-10 page. |
| `ft_trip_id` | `string` | The free-throw trip, numbered 1, 2, ... in the game by its first row, on free-throw rows: one team's free throws each within 5 seconds of the last (the clock can run between them), the j-th 1 of m, 2 of m, ... of one kind and length making that trip j. Null off free throws. Null on every row of an unsplit 2009-10 page. |
| `ft_trip_kind` | `string` | The trip's kind: technical or flagrant (the free throw, or the last foul within 5 seconds, says so), and_one, away_from_play, shooting (the other team's foul at that clock is a shooting foul) or bonus (a classed non-shooting foul); null when the foul's class is unknown. Null on every row of an unsplit 2009-10 page. |
| `is_end_period_heave` | `boolean` | Never True on stats.ncaa.org rows: the flag needs a shot typed a heave or a shot distance (ESPN), and stats.ncaa.org names no heave shot type and carries no distance. False on other attempts and off field goals; null on an attempt in the last 4 seconds with no shot type (a V1 text page). Null on every row of an unsplit 2009-10 page. |
| `is_clutch` | `boolean` | True in the last 5:00 of regulation's last period (the second half, or the fourth quarter for women's quarters) or of an overtime, with the score within 5 points before the play. Null on every row of an unsplit 2009-10 page. |
| `team_fouls_period` | `number` | On a foul row, the fouling team's team fouls in the half so far, this one included (the quarter in a women's quarters game; an overtime continues the second half's or fourth quarter's count). Every foul counts but a technical that is not a player's (Class A and contact dead-ball technicals count). Null on other rows and on every row of an unsplit 2009-10 page. |
| `is_foul_to_give` | `boolean` | True on a non-shooting defensive foul (personal, take, loose ball, blocking, inbound; not a transition take or a clear path, which give free throws and the ball at any count) that leaves the fouling team short of the bonus, with a shot clock (30 seconds; 35 in a men's game from 1993-94 through 2014-15 when the page was parsed as men's, mens=True as the men's scrapers set it, and has a game_date; the 2015 NIT, CBI and CIT read 35 though they tried 30) or less left in the period. Null on every row of an unsplit 2009-10 page. |
| `is_intentional_foul` | `boolean` | True on a non-shooting defensive foul by the trailing team, down 1 to 10 points before the play, in the last 60 seconds of regulation's last period or of an overtime (the foul to stop the clock; the officials' intentional foul is foul_class 'intentional'). Null on every row of an unsplit 2009-10 page. |
| `is_team_turnover` | `boolean` | Flag marking a turnover charged to the team rather than an individual player. |
| `violation_type` | `string` | ESPN descriptor kept for a shared column set: always null, stats.ncaa.org logs violations as turnovers (turnover_type_std). |
| `timeout_type` | `string` | Type of timeout called (e.g. full, 30-second, media). |
| `challenge_outcome` | `string` | Outcome of a coach's challenge or video-review event, when present. |
| `is_ref_review` | `boolean` | ESPN descriptor kept for a shared column set: stats.ncaa.org logs no referee-initiated review, so always False. |
| `challenge_timeout_retained` | `boolean` | False off challenges; null on a challenge, since stats.ncaa.org does not say whether the challenger kept its timeout. |
| `is_offensive_rebound` | `boolean` | True on an offensive rebound, including a deadball rebound whose LiveStats token says offensivedeadball; False on defensive rebounds and off rebounds; null on a V1 page's deadball rebounds, whose side is unrecorded. |
| `is_deadball_rebound` | `boolean` | True on a deadball rebound row. |
| `is_team_play` | `boolean` | True on a rebound, turnover, field goal or free throw credited to the team (player_1 TEAM, or the LiveStats team token). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaMbbSchedule`

Release: [ncaa_mbb_schedule](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_schedule) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_schedule/ncaa_mbb_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbSchedule({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbScheduleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | NCAA contest identifier for the men's basketball game, stored as a numeric string (e.g., "3727922"). |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `home` | `string` | Home. |
| `away` | `string` | Away record. |
| `home_score` | `number \| bigint` | Home team score at the time of the play. |
| `away_score` | `number \| bigint` | Away team score at the time of the play. |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaMbbPlayerBox`

Release: [ncaa_mbb_player_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_player_box) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_player_box/ncaa_mbb_player_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbPlayerBox({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_player_box(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbPlayerBoxRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `home` | `string` | Home. |
| `away` | `string` | Away record. |
| `team` | `string` | Team-side label or team identifier. |
| `player` | `string` | Player name. |
| `mins` | `number` | Minutes played, derived from the lineup walk-forward through the play-by-play. |
| `o_poss` | `number` | Offensive possessions the player was on the floor for. |
| `pts` | `number` | Points scored. |
| `orb` | `number` | Offensive rebounds. |
| `drb` | `number` | Defensive rebounds. |
| `ast` | `number` | Assists. |
| `stl` | `number` | Steals. |
| `blk` | `number` | Blocks. |
| `tov` | `number` | Turnovers. |
| `pf` | `number` | Personal fouls, added up from the plays. Through 2017-18, in most 2018-19 games and in a few later ones the NCAA writes a technical as a plain foul, so technicals are counted too. |
| `ts_pct` | `number` | True shooting percentage (0-1). |
| `efg_pct` | `number` | Effective field-goal percentage, weighting made threes at 1.5. |
| `fgm` | `number` | Field goals made. |
| `fga` | `number` | Field goal attempts. |
| `fg_pct` | `number` | Field goal percentage (0-1). |
| `tpm` | `number` | Three-point field goals made. |
| `tpa` | `number` | Three-point field goals attempted. |
| `tp_pct` | `number` | Three-point field-goal percentage. |
| `ftm` | `number` | Free throws made. |
| `fta` | `number` | Free throw attempts. |
| `ft_pct` | `number` | Free throw percentage (0-1). |
| `rimm` | `number` | Rim shots (dunks, layups, hooks, tip-ins) made. |
| `rima` | `number` | Rim shots (dunks, layups, hooks, tip-ins) attempted. |
| `rim_pct` | `number` | Field-goal percentage on rim attempts. |
| `midm` | `number` | Mid-range (non-rim two-point) shots made. |
| `mida` | `number` | Mid-range (non-rim two-point) shots attempted. |
| `mid_pct` | `number` | Field-goal percentage on mid-range attempts. |
| `pbackm` | `number` | Putbacks made — rim shots immediately following an offensive rebound. |
| `pbacka` | `number` | Putbacks attempted — rim shots immediately following an offensive rebound. |
| `pback_pct` | `number` | Field-goal percentage on putback attempts. |
| `blk_rim` | `number` | Blocks recorded against opponent rim attempts. |
| `blk_mid` | `number` | Blocks recorded against opponent mid-range attempts. |
| `blk_three` | `number` | Blocks recorded against opponent three-point attempts. |
| `pct_fga_trans` | `number` | Share of the player's field-goal attempts taken in transition. |
| `pct_tpa_trans` | `number` | Share of all the player's field-goal attempts that were transition three-point attempts, as a 0-1 ratio (tpa_trans / fga). |
| `pct_rima_trans` | `number` | Share of all the player's field-goal attempts that were transition rim attempts, as a 0-1 ratio (rima_trans / fga). |
| `pct_fgm_trans` | `number` | Share of the player's field-goal makes that came in transition. |
| `pct_tpm_trans` | `number` | Share of all the player's made field goals that were transition three-pointers, as a 0-1 ratio (tpm_trans / fgm). |
| `pct_rimm_trans` | `number` | Share of all the player's made field goals that were transition rim makes, as a 0-1 ratio (rimm_trans / fgm). |
| `pct_fgm_ast` | `number` | Share of the player's made field goals that were assisted. |
| `pct_tpm_ast` | `number` | Share of the player's made threes that were assisted. |
| `pct_rimm_ast` | `number` | Share of the player's made rim shots that were assisted. |
| `pts_trans` | `number` | Points scored in transition possessions. |
| `orb_trans` | `number` | Offensive rebounds in transition possessions. |
| `drb_trans` | `number` | Defensive rebounds in transition possessions. |
| `ast_trans` | `number` | Assists in transition possessions. |
| `stl_trans` | `number` | Steals in transition possessions. |
| `blk_trans` | `number` | Blocks in transition possessions. |
| `tov_trans` | `number` | Turnovers in transition possessions. |
| `ts_pct_trans` | `number` | True-shooting percentage in transition possessions. |
| `efg_pct_trans` | `number` | Effective field-goal percentage in transition possessions. |
| `fgm_trans` | `number` | Field goals made in transition possessions. |
| `fga_trans` | `number` | Field goals attempted in transition possessions. |
| `fg_pct_trans` | `number` | Field-goal percentage in transition possessions. |
| `tpm_trans` | `number` | Three-pointers made in transition possessions. |
| `tpa_trans` | `number` | Three-pointers attempted in transition possessions. |
| `tp_pct_trans` | `number` | Three-point percentage in transition possessions. |
| `ftm_trans` | `number` | Free throws made in transition possessions. |
| `fta_trans` | `number` | Free throws attempted in transition possessions. |
| `ft_pct_trans` | `number` | Free-throw percentage in transition possessions. |
| `rimm_trans` | `number` | Rim shots made in transition possessions. |
| `rima_trans` | `number` | Rim shots attempted in transition possessions. |
| `rim_pct_trans` | `number` | Rim field-goal percentage in transition possessions. |
| `midm_trans` | `number` | Mid-range shots made in transition possessions. |
| `mida_trans` | `number` | Mid-range shots attempted in transition possessions. |
| `mid_pct_trans` | `number` | Mid-range field-goal percentage in transition possessions. |
| `pts_half` | `number` | Points scored in halfcourt possessions. |
| `orb_half` | `number` | Offensive rebounds in halfcourt possessions. |
| `drb_half` | `number` | Defensive rebounds in halfcourt possessions. |
| `ast_half` | `number` | Assists in halfcourt possessions. |
| `stl_half` | `number` | Steals in halfcourt possessions. |
| `blk_half` | `number` | Blocks in halfcourt possessions. |
| `tov_half` | `number` | Turnovers in halfcourt possessions. |
| `ts_pct_half` | `number` | True-shooting percentage in halfcourt possessions. |
| `efg_pct_half` | `number` | Effective field-goal percentage in halfcourt possessions. |
| `fgm_half` | `number` | Field goals made in halfcourt possessions. |
| `fga_half` | `number` | Field goals attempted in halfcourt possessions. |
| `fg_pct_half` | `number` | Field-goal percentage in halfcourt possessions. |
| `tpm_half` | `number` | Three-pointers made in halfcourt possessions. |
| `tpa_half` | `number` | Three-pointers attempted in halfcourt possessions. |
| `tp_pct_half` | `number` | Three-point percentage in halfcourt possessions. |
| `ftm_half` | `number` | Free throws made in halfcourt possessions. |
| `fta_half` | `number` | Free throws attempted in halfcourt possessions. |
| `ft_pct_half` | `number` | Free-throw percentage in halfcourt possessions. |
| `rimm_half` | `number` | Rim shots made in halfcourt possessions. |
| `rima_half` | `number` | Rim shots attempted in halfcourt possessions. |
| `rim_pct_half` | `number` | Rim field-goal percentage in halfcourt possessions. |
| `midm_half` | `number` | Mid-range shots made in halfcourt possessions. |
| `mida_half` | `number` | Mid-range shots attempted in halfcourt possessions. |
| `mid_pct_half` | `number` | Mid-range field-goal percentage in halfcourt possessions. |
| `pts_ast` | `number` | Points from the player's assisted field-goal makes. |
| `fgm_ast` | `number` | Assisted field-goal makes. |
| `tpm_ast` | `number` | Assisted three-point makes. |
| `rimm_ast` | `number` | Assisted rim makes. |
| `midm_ast` | `number` | Assisted mid-range makes. |
| `pts_unast` | `number` | Points from the player's unassisted field-goal makes. |
| `efg_pct_unast` | `number` | Effective field-goal percentage in the unassisted split (makes for which no assist was credited). |
| `fgm_unast` | `number` | Field goals made in the unassisted split (makes for which no assist was credited). |
| `fga_unast` | `number` | Field goals attempted in the unassisted split (makes for which no assist was credited). |
| `fg_pct_unast` | `number` | Field-goal percentage in the unassisted split (makes for which no assist was credited). |
| `tpm_unast` | `number` | Three-pointers made in the unassisted split (makes for which no assist was credited). |
| `tpa_unast` | `number` | Three-pointers attempted in the unassisted split (makes for which no assist was credited). |
| `tp_pct_unast` | `number` | Three-point percentage in the unassisted split (makes for which no assist was credited). |
| `rimm_unast` | `number` | Rim shots made in the unassisted split (makes for which no assist was credited). |
| `rima_unast` | `number` | Rim shots attempted in the unassisted split (makes for which no assist was credited). |
| `rim_pct_unast` | `number` | Rim field-goal percentage in the unassisted split (makes for which no assist was credited). |
| `midm_unast` | `number` | Mid-range shots made in the unassisted split (makes for which no assist was credited). |
| `mida_unast` | `number` | Mid-range shots attempted in the unassisted split (makes for which no assist was credited). |
| `mid_pct_unast` | `number` | Mid-range field-goal percentage in the unassisted split (makes for which no assist was credited). |
| `contest_id` | `string` | Identifier of the game (contest) in the NCAA data source, stored as a string of digits. |
| `home_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the home team. |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the away team. |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `team_ncaa_team_id` | `string` | stats.ncaa.org team identifier of the player's team. |
| `team_espn_team_id` | `string` | ESPN team identifier of the player's team, via the NCAA-to-ESPN crosswalk. |
| `player_id` | `string` | Unique player identifier. |
| `clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) player name used to join across the NCAA datasets. |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaMbbTeamBox`

Release: [ncaa_mbb_team_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_team_box) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_team_box/ncaa_mbb_team_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbTeamBox({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_team_box(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbTeamBoxRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `home` | `string` | Home. |
| `away` | `string` | Away record. |
| `team` | `string` | Team-side label or team identifier. |
| `mins` | `number` | Minutes covered by the team's tracked lineups in the game. |
| `o_mins` | `number` | Minutes spent on tracked offensive possessions. |
| `d_mins` | `number` | Minutes spent on tracked defensive possessions. |
| `o_poss` | `number` | Offensive possessions. |
| `d_poss` | `number` | Defensive possessions. |
| `ortg` | `number` | Offensive rating — points scored per 100 possessions. |
| `drtg` | `number` | Defensive rating — points allowed per 100 possessions. |
| `netrtg` | `number` | Net rating — offensive rating minus defensive rating. |
| `pts` | `number` | Points scored. |
| `d_pts` | `number` | Points allowed. |
| `fga` | `number` | Field goal attempts. |
| `d_fga` | `number` | Opponent field-goal attempts. |
| `fgm` | `number` | Field goals made. |
| `d_fgm` | `number` | Opponent field goals made. |
| `tpa` | `number` | Three-point attempts. |
| `d_tpa` | `number` | Opponent three-point attempts. |
| `tpm` | `number` | Three-pointers made. |
| `d_tpm` | `number` | Opponent three-pointers made. |
| `fta` | `number` | Free throw attempts. |
| `d_fta` | `number` | Opponent free-throw attempts. |
| `ftm` | `number` | Free throws made. |
| `d_ftm` | `number` | Opponent free throws made. |
| `rima` | `number` | Rim shots (dunks, layups, hooks, tip-ins) attempted. |
| `d_rima` | `number` | Opponent rim shots attempted. |
| `rimm` | `number` | Rim shots made. |
| `d_rimm` | `number` | Opponent rim shots made. |
| `orb` | `number` | Offensive rebounds. |
| `d_orb` | `number` | Opponent offensive rebounds. |
| `drb` | `number` | Defensive rebounds. |
| `d_drb` | `number` | Opponent defensive rebounds. |
| `blk` | `number` | Blocks. |
| `d_blk` | `number` | Opponent blocks (own shots blocked). |
| `to` | `number` | To. |
| `d_to` | `number` | Opponent turnovers forced. |
| `ast` | `number` | Assists. |
| `d_ast` | `number` | Opponent assists allowed. |
| `e_poss` | `number` | Estimated possessions — the average of the team's and the opponent's raw possession counts. |
| `fg_pct` | `number` | Field goal percentage (0-1). |
| `d_fg_pct` | `number` | Opponent field-goal percentage. |
| `tpp` | `number` | Three-point percentage. |
| `d_tpp` | `number` | Opponent three-point percentage. |
| `ftp` | `number` | Free-throw percentage. |
| `d_ftp` | `number` | Opponent free-throw percentage. |
| `efg_pct` | `number` | Effective field-goal percentage, weighting made threes at 1.5. |
| `d_efg_pct` | `number` | Opponent effective field-goal percentage. |
| `ts_pct` | `number` | True shooting percentage (0-1). |
| `d_ts_pct` | `number` | Opponent true-shooting percentage. |
| `rim_pct` | `number` | Field-goal percentage on rim attempts. |
| `d_rim_pct` | `number` | Opponent field-goal percentage on rim attempts. |
| `mid_pct` | `number` | Field-goal percentage on mid-range attempts. |
| `d_mid_pct` | `number` | Opponent field-goal percentage on mid-range attempts. |
| `tp_rate` | `number` | Three-point attempts as a share of field-goal attempts. |
| `d_tp_rate` | `number` | Opponent three-point attempts as a share of their field-goal attempts. |
| `rim_rate` | `number` | Rim attempts as a share of field-goal attempts. |
| `d_rim_rate` | `number` | Opponent rim attempts as a share of their field-goal attempts. |
| `mid_rate` | `number` | Mid-range attempts as a share of field-goal attempts. |
| `d_mid_rate` | `number` | Opponent mid-range attempts as a share of their field-goal attempts. |
| `ft_rate` | `number` | Ft rate. |
| `d_ft_rate` | `number` | Opponent free-throw attempts relative to their field-goal attempts. |
| `ast_rate` | `number` | Share of the team's made field goals that were assisted. |
| `d_ast_rate` | `number` | Share of opponent made field goals that were assisted. |
| `to_rate` | `number` | To rate. |
| `d_to_rate` | `number` | Opponent turnovers as a share of their possessions (forced-turnover rate). |
| `blk_rate` | `number` | Share of opponent two-point attempts the team blocked. |
| `o_blk_rate` | `number` | Share of the team's own two-point attempts blocked by the opponent. |
| `orb_pct` | `number` | Offensive rebound percentage. |
| `drb_pct` | `number` | Defensive rebound percentage. |
| `time_per_poss` | `number` | Average seconds per offensive possession. |
| `d_time_per_poss` | `number` | Average seconds per defensive possession. |
| `contest_id` | `string` | stats.ncaa.org contest (game) identifier for the game the row belongs to, stored as a numeric string (e.g., "3727922"). |
| `home_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the home team. |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the away team. |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `team_ncaa_team_id` | `string` | stats.ncaa.org team identifier of the team the row belongs to. |
| `team_espn_team_id` | `string` | ESPN team identifier of the team, via the NCAA-to-ESPN crosswalk. |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaMbbRosters`

Release: [ncaa_mbb_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_rosters/ncaa_mbb_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season year. |
| `team` | `string` | Team-side label or team identifier. |
| `player` | `string` | Player name. |
| `games` | `number \| bigint` | Games played. |

## `loadNcaaMbbTeamRosters`

Release: [ncaa_mbb_team_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_team_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_team_rosters/ncaa_mbb_team_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbTeamRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_team_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbTeamRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season year. |
| `team_id` | `string` | Unique team identifier. |
| `team` | `string` | Team-side label or team identifier. |
| `player_id` | `string` | Unique player identifier. |
| `player` | `string` | Player name. |
| `clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) player name used to join across the NCAA datasets. |
| `name` | `string` | Display name. |
| `jersey` | `string` | Jersey number worn by the player. |
| `class` | `string` | College class / draft eligibility note. |
| `position` | `string` | Listed roster position (G, F, C, etc.). |
| `height` | `string` | Player height (string e.g. '6-2' or inches). |
| `ht_inches` | `number \| bigint` | Player height converted to total inches from the stats.ncaa.org roster listing. |
| `hometown` | `string` | Player hometown. |
| `high_school` | `string` | High school (or prep school) the player attended, as given on the team roster listing (e.g., "Sam Houston HS", "Dream City Prep"). |
| `gp` | `string` | Games played. |
| `gs` | `string` | Games started. |

## `loadNcaaMbbTeamIds`

Release: [ncaa_mbb_team_ids](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_team_ids) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_team_ids/ncaa_mbb_team_ids_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbTeamIds({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_team_ids(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbTeamIdsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team` | `string` | Team-side label or team identifier. |
| `conference` | `string` | Conference name. |
| `id` | `string` | Id. |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaMbbPossessions`

Release: [ncaa_mbb_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_possessions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_possessions/ncaa_mbb_possessions_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbPossessions({ seasons: 2024, columns: ['game_date', 'home', 'away', 'poss_num', 'poss_team'] });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_possessions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbPossessionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `home` | `string` | Home. |
| `away` | `string` | Away record. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `poss_num` | `number \| bigint` | Sequential possession number within the game. |
| `poss_team` | `string` | Name of the team in possession. |
| `home_1` | `string` | Name of the home team's on-floor player in lineup slot 1 for the possession, from the substitution walk-forward. |
| `home_2` | `string` | Name of the home team's on-floor player in lineup slot 2 for the possession, from the substitution walk-forward. |
| `home_3` | `string` | Name of the home team's on-floor player in lineup slot 3 for the possession, from the substitution walk-forward. |
| `home_4` | `string` | Name of the home team's on-floor player in lineup slot 4 for the possession, from the substitution walk-forward. |
| `home_5` | `string` | Name of the home team's on-floor player in lineup slot 5 for the possession, from the substitution walk-forward. |
| `away_1` | `string` | Name of the away team's on-floor player in lineup slot 1 for the possession, from the substitution walk-forward. |
| `away_2` | `string` | Name of the away team's on-floor player in lineup slot 2 for the possession, from the substitution walk-forward. |
| `away_3` | `string` | Name of the away team's on-floor player in lineup slot 3 for the possession, from the substitution walk-forward. |
| `away_4` | `string` | Name of the away team's on-floor player in lineup slot 4 for the possession, from the substitution walk-forward. |
| `away_5` | `string` | Name of the away team's on-floor player in lineup slot 5 for the possession, from the substitution walk-forward. |
| `home_score` | `number \| bigint` | Home team score at the time of the play. |
| `away_score` | `number \| bigint` | Away team score at the time of the play. |
| `pts` | `number \| bigint` | Points scored. |
| `is_assisted` | `number \| bigint` | Count of the possession's events that carry an assisting second player (0, 1, rarely 2) -- a count, not a flag, kept from the R source for parity. |
| `is_transition` | `number \| bigint` | 1 for transition possessions, else 0. |
| `is_garbage_time` | `number \| bigint` | 1 for possessions in garbage time under the score-margin and clock rule, else 0. |
| `start_event_type` | `string` | Event type of the play immediately before the possession's first event (what started it, e.g. a defensive rebound or a made basket), not the possession's own first event. |
| `first_shot_time` | `number \| bigint` | Seconds into the possession (poss_length) at its first field-goal attempt; null when the possession had no shot. |
| `first_shot_type` | `string` | stats.ncaa.org event name of the possession's first field-goal attempt ("Layup", "Three Point Jumper", "Two Point Jumper", "Hook", "Dunk", "Tip In"); null when the possession had no shot. |
| `last_event_time` | `number \| bigint` | Seconds into the possession (poss_length) at its final event. |
| `last_event_type` | `string` | Event type that ended the possession (e.g., a made shot, turnover, or defensive rebound). |
| `contest_id` | `string` | NCAA contest (game) identifier for the game the possession belongs to, stored as a string. |
| `home_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the home team. |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the away team. |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `poss_team_ncaa_team_id` | `string` | stats.ncaa.org team identifier of the team in possession. |
| `poss_team_espn_team_id` | `string` | ESPN team identifier of the team in possession, via the NCAA-to-ESPN crosswalk. |
| `home_1_player_id` | `string` | stats.ncaa.org player identifier for the home slot-1 on-floor player. |
| `home_1_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-1 on-floor player. |
| `home_2_player_id` | `string` | stats.ncaa.org player identifier for the home slot-2 on-floor player. |
| `home_2_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-2 on-floor player. |
| `home_3_player_id` | `string` | stats.ncaa.org player identifier for the home slot-3 on-floor player. |
| `home_3_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-3 on-floor player. |
| `home_4_player_id` | `string` | stats.ncaa.org player identifier for the home slot-4 on-floor player. |
| `home_4_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-4 on-floor player. |
| `home_5_player_id` | `string` | stats.ncaa.org player identifier for the home slot-5 on-floor player. |
| `home_5_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the home slot-5 on-floor player. |
| `away_1_player_id` | `string` | stats.ncaa.org player identifier for the away slot-1 on-floor player. |
| `away_1_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-1 on-floor player. |
| `away_2_player_id` | `string` | stats.ncaa.org player identifier for the away slot-2 on-floor player. |
| `away_2_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-2 on-floor player. |
| `away_3_player_id` | `string` | stats.ncaa.org player identifier for the away slot-3 on-floor player. |
| `away_3_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-3 on-floor player. |
| `away_4_player_id` | `string` | stats.ncaa.org player identifier for the away slot-4 on-floor player. |
| `away_4_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-4 on-floor player. |
| `away_5_player_id` | `string` | stats.ncaa.org player identifier for the away slot-5 on-floor player. |
| `away_5_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the away slot-5 on-floor player. |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaMbbBlendedRating`

Release: [ncaa_mbb_blended_rating](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_blended_rating) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_blended_rating/ncaa_mbb_blended_rating_{season}.parquet`

:::caution[Coverage]
One blended rating for every men's college basketball player by season: points per 100 possessions against an average Division I player, from the box score and on-court results together, for offense, defense and both (higher is better in all three). One row per person per season, with or without a rating: has_rating is true from 1,000 possessions. person_id follows a player from season to season, with about 2 in 100 links missed; player_id and team_id are stats.ncaa.org ids, kept as text, and new every season. load_ncaa_mbb_rapm is a different rating that reads on-court results only, so don't rank the two together. Season is the ending year, so 2026 is 2025-26. The 2027 file is a snapshot of games through December 23, 2026 and is not updated daily.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2013) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbBlendedRating({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_blended_rating(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbBlendedRatingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (2026 = 2025-26). |
| `person_id` | `string` | Id that follows a player from season to season and team to team, linked by name, height and class on the rosters of consecutive seasons. A few links are missed (a skipped season, a namesake, a changed name), so about 2 in 100 returning players have a new id. A player no roster lists has an id made from the season, team and name instead ('name:2013:Brown:...'), good for that season only. |
| `player_id` | `string` | stats.ncaa.org player id. The site gives a player a new one every season; null when there is no roster entry for the player. |
| `player` | `string` | Player name, from the season's roster where it lists the player. |
| `team_id` | `string` | stats.ncaa.org team id, which is new every season. It is not an ESPN team id. |
| `team` | `string` | Team name on stats.ncaa.org. |
| `class` | `string` | Class that season as the roster lists it, for example 'Fr.' or 'Sr.'; '---' where the roster leaves it out, null when there is no roster entry. |
| `position` | `string` | Position that season as the roster lists it, for example 'G' or 'F'; empty text where the roster leaves it out, null when there is no roster entry. |
| `minutes` | `number` | Minutes played in the season. |
| `off_poss` | `number \| bigint` | Offensive possessions the player was on the court for. |
| `def_poss` | `number \| bigint` | Defensive possessions the player was on the court for. |
| `has_rating` | `boolean` | True when the player has a rating: at least 1,000 possessions, offense and defense together. |
| `offense` | `number` | Points per 100 possessions the player adds on offense, against an average Division I player; higher is better. Null when has_rating is false. |
| `defense` | `number` | Points per 100 possessions the player prevents on defense, against an average Division I player; higher is better here too. Null when has_rating is false. |
| `rating` | `number` | offense plus defense: points per 100 possessions against an average Division I player, from the box score and on-court results together. A different rating from rapm_net in load_ncaa_mbb_rapm, which reads on-court results only. Null when has_rating is false. |
| `low_80` | `number` | Low end of the 80 percent range for where the rating will stand at the end of the season in progress. Filled only in files built from February 1 to the end of March of that season; null in every file published in December 2026. |
| `high_80` | `number` | High end of the same 80 percent range as low_80, null whenever low_80 is. |
| `team_rating` | `number` | The team's own rating that season, in points per 100 possessions on the same scale; the same for every player on the team. |

## `loadNcaaMbbLinescore`

Release: [ncaa_mbb_linescore](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_linescore) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_linescore/ncaa_mbb_linescore_{season}.parquet`

:::caution[Coverage]
Points by period from the stats.ncaa.org box score of each men's college basketball game: one row per game, team and period. final repeats on every period of a team's game, and game_date, venue and attendance on every row of the game: take one row per game and team before adding up final, and one row per game for attendance. Only games whose page tab has been captured are in the file. Season is the ending year, so 2027 is 2026-27, the first season published. The ESPN ids are cast to Int32, as in load_ncaa_mbb_team_box.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbLinescore({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_linescore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbLinescoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | stats.ncaa.org contest (game) id, stored as text (e.g., "6607169"). |
| `team` | `string` | Team name, as stats.ncaa.org writes it. |
| `home_away` | `string` | "home" or "away"; at a neutral site, the side the stats.ncaa.org page lists. |
| `period` | `string` | Period of play, as text: 1 and 2 are the halves, then `1OT`, `2OT` and so on. |
| `points` | `number \| bigint` | Points the team scored in the period; null when the page leaves it blank. |
| `final` | `number \| bigint` | Team's final score, repeated on each of its rows. |
| `game_date` | `string` | Date and start time as the page prints them, as text ("MM/DD/YYYY HH:MM AM"). |
| `venue` | `string` | Arena and city, as the page prints them. |
| `attendance` | `number \| bigint` | Attendance as the page prints it; 0 where the page prints 0. |
| `team_ncaa_team_id` | `string` | stats.ncaa.org team id, new every season; null for a team outside Division I. |
| `team_espn_team_id` | `string` | ESPN team id, cast to Int32; null when the team has no match. |
| `espn_game_id` | `string` | ESPN game id matched to the contest, cast to Int32; null when no ESPN game was matched. |
| `season` | `number \| bigint` | Season, as the year it ends in (2027 is 2026-27). |

## `loadNcaaMbbOfficials`

Release: [ncaa_mbb_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_officials/ncaa_mbb_officials_{season}.parquet`

:::caution[Coverage]
The officials who worked each men's college basketball game, from the stats.ncaa.org officials page: one row per game and official. load_mbb_officials reads ESPN's list, which goes back further and has ESPN's own official ids. Only games whose page tab has been captured are in the file. Season is the ending year, so 2027 is 2026-27, the first season published. The ESPN ids are cast to Int32, as in load_ncaa_mbb_team_box.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbOfficials({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | stats.ncaa.org contest (game) id, stored as text (e.g., "6607169"). |
| `role` | `string` | The official's role in the crew; null on every row of the first season, because the page gives none. |
| `official` | `string` | Official's name, as the page prints it. |
| `espn_game_id` | `string` | ESPN game id matched to the contest, cast to Int32; null when no ESPN game was matched. |
| `season` | `number \| bigint` | Season, as the year it ends in (2027 is 2026-27). |

## `loadNcaaMbbTeamStats`

Release: [ncaa_mbb_team_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_team_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_team_stats/ncaa_mbb_team_stats_{season}.parquet`

:::caution[Coverage]
Team statistics from the stats.ncaa.org team stats page of each men's college basketball game: one row per game, statistic and period, with both teams' values as text. The period "total" is the whole game, so filter period before adding up. Games parsed before December 26, 2026 carry their overtime rows with the overtime label ("1stOT") in stat and "total" in period, so the stat name is missing there: drop rows whose stat ends in OT until the file is rebuilt. Only games whose page tab has been captured are in the file. Season is the ending year, so 2027 is 2026-27, the first season published. The ESPN ids are cast to Int32, as in load_ncaa_mbb_team_box.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbTeamStats({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_team_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbTeamStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | stats.ncaa.org contest (game) id, stored as text (e.g., "6607169"). |
| `stat` | `string` | Name of the statistic as the page prints it; two pages can name the same one differently ("Fouls" and "PF", "FB pts" and "Fastbreak Pts"). |
| `period` | `string` | Period the values cover: "total" for the whole game, "1st Half" and "2nd Half", then "1stOT", "2ndOT" and so on. |
| `away_team` | `string` | Away team's name. |
| `away_value` | `string` | Away team's value as printed, as text: a count, a percentage ("52.83") or minutes ("200:00"). |
| `home_team` | `string` | Home team's name. |
| `home_value` | `string` | Home team's value as printed, as text; see away_value. |
| `away_team_ncaa_team_id` | `string` | stats.ncaa.org team id of the away team, new every season; null for a team outside Division I. |
| `away_team_espn_team_id` | `string` | ESPN team id of the away team, cast to Int32; null when the team has no match. |
| `home_team_ncaa_team_id` | `string` | stats.ncaa.org team id of the home team, new every season; null for a team outside Division I. |
| `home_team_espn_team_id` | `string` | ESPN team id of the home team, cast to Int32; null when the team has no match. |
| `espn_game_id` | `string` | ESPN game id matched to the contest, cast to Int32; null when no ESPN game was matched. |
| `season` | `number \| bigint` | Season, as the year it ends in (2027 is 2026-27). |

## `loadNcaaMbbLineups`

Release: [ncaa_mbb_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_lineups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_lineups/ncaa_mbb_lineups_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbLineups({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_lineups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbLineupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `lineup_key` | `string` | Sorted player-code key identifying the five-player unit on the floor (hoop-explorer convention). |
| `date` | `string` | Date in YYYY-MM-DD format. |
| `location_type` | `string` | Whether the lineup's team was the Home or Away side in the game. |
| `team` | `string` | Team-side label or team identifier. |
| `team_year` | `number \| bigint` | Season year of the team-season the lineup row belongs to. |
| `opponent` | `string` | Opponent. |
| `lineup_id` | `string` | Sorted-name identifier of the five-player lineup, joined from the on-floor player names. |
| `start_min` | `number` | Game minute at which the stint began. |
| `end_min` | `number` | Game minute at which the stint ended. |
| `duration_mins` | `number` | Length of the stint in minutes. |
| `player_1` | `string` | Name of the first player (in sorted order) of the five-player lineup. |
| `player_2` | `string` | Name of the second player (in sorted order) of the five-player lineup. |
| `player_3` | `string` | Name of the third player (in sorted order) of the five-player lineup. |
| `player_4` | `string` | Name of the fourth player (in sorted order) of the five-player lineup. |
| `player_5` | `string` | Name of the fifth player (in sorted order) of the five-player lineup. |
| `players_in` | `string` | Delimited names of the players substituted in at the start of the stint. |
| `players_out` | `string` | Delimited names of the players substituted out at the end of the stint. |
| `start_scored` | `number \| bigint` | Team points scored at the moment the stint began. |
| `start_allowed` | `number \| bigint` | Points allowed at the moment the stint began. |
| `end_scored` | `number \| bigint` | Team points scored at the moment the stint ended. |
| `end_allowed` | `number \| bigint` | Points allowed at the moment the stint ended. |
| `start_diff` | `number \| bigint` | Score margin (scored minus allowed) when the stint began. |
| `end_diff` | `number \| bigint` | Score margin (scored minus allowed) when the stint ended. |
| `player_count_error` | `unknown` | Flag marking stints where the reconciled on-floor count was not exactly five players (all-null when clean). |
| `poss` | `number \| bigint` | Poss. |
| `pts` | `number \| bigint` | Points scored. |
| `plus_minus` | `number \| bigint` | Plus/minus point differential while on court. |
| `fga` | `number \| bigint` | Field goal attempts. |
| `fgm` | `number \| bigint` | Field goals made. |
| `rima` | `number \| bigint` | Rim shots (dunks, layups, hooks, tip-ins) attempted by the lineup during the stint. |
| `rimm` | `number \| bigint` | Rim shots made by the lineup during the stint. |
| `rim_ast` | `number \| bigint` | Assisted rim makes by the lineup during the stint. |
| `mida` | `number \| bigint` | Mid-range shots attempted by the lineup during the stint. |
| `midm` | `number \| bigint` | Mid-range shots made by the lineup during the stint. |
| `mid_ast` | `number \| bigint` | Assisted mid-range makes by the lineup during the stint. |
| `fg2a` | `number \| bigint` | Two-point field goals attempted by the lineup during the stint. |
| `fg2m` | `number \| bigint` | Two-point field goals made by the lineup during the stint. |
| `tpa` | `number \| bigint` | Three-pointers attempted by the lineup during the stint. |
| `tpm` | `number \| bigint` | Three-pointers made by the lineup during the stint. |
| `tp_ast` | `number \| bigint` | Assisted three-point makes by the lineup during the stint. |
| `fta` | `number \| bigint` | Free throw attempts. |
| `ftm` | `number \| bigint` | Free throws made. |
| `orb` | `number \| bigint` | Offensive rebounds by the lineup during the stint. |
| `drb` | `number \| bigint` | Defensive rebounds by the lineup during the stint. |
| `to` | `number \| bigint` | To. |
| `stl` | `number \| bigint` | Steals. |
| `blk` | `number \| bigint` | Blocks. |
| `ast` | `number \| bigint` | Assists. |
| `foul` | `number \| bigint` | Fouls committed by the lineup during the stint. |
| `opp_poss` | `number \| bigint` | Opponent possessions while the lineup was on the floor during the stint. |
| `opp_pts` | `number \| bigint` | Opponent points. |
| `opp_plus_minus` | `number \| bigint` | Opponent scoring margin while the lineup was on the floor during the stint. |
| `opp_fga` | `number \| bigint` | Opponent field-goal attempts while the lineup was on the floor during the stint. |
| `opp_fgm` | `number \| bigint` | Opponent field goals made while the lineup was on the floor during the stint. |
| `opp_rima` | `number \| bigint` | Opponent rim shots attempted while the lineup was on the floor during the stint. |
| `opp_rimm` | `number \| bigint` | Opponent rim shots made while the lineup was on the floor during the stint. |
| `opp_rim_ast` | `number \| bigint` | Opponent assisted rim makes while the lineup was on the floor during the stint. |
| `opp_mida` | `number \| bigint` | Opponent mid-range shots attempted while the lineup was on the floor during the stint. |
| `opp_midm` | `number \| bigint` | Opponent mid-range shots made while the lineup was on the floor during the stint. |
| `opp_mid_ast` | `number \| bigint` | Opponent assisted mid-range makes while the lineup was on the floor during the stint. |
| `opp_fg2a` | `number \| bigint` | Opponent two-point attempts while the lineup was on the floor during the stint. |
| `opp_fg2m` | `number \| bigint` | Opponent two-point makes while the lineup was on the floor during the stint. |
| `opp_tpa` | `number \| bigint` | Opponent three-point attempts while the lineup was on the floor during the stint. |
| `opp_tpm` | `number \| bigint` | Opponent three-point makes while the lineup was on the floor during the stint. |
| `opp_tp_ast` | `number \| bigint` | Opponent assisted three-point makes while the lineup was on the floor during the stint. |
| `opp_fta` | `number \| bigint` | Opponent free-throw attempts while the lineup was on the floor during the stint. |
| `opp_ftm` | `number \| bigint` | Opponent free throws made while the lineup was on the floor during the stint. |
| `opp_orb` | `number \| bigint` | Opponent offensive rebounds while the lineup was on the floor during the stint. |
| `opp_drb` | `number \| bigint` | Opponent defensive rebounds while the lineup was on the floor during the stint. |
| `opp_to` | `number \| bigint` | Opponent turnovers while the lineup was on the floor during the stint. |
| `opp_stl` | `number \| bigint` | Opponent steals while the lineup was on the floor during the stint. |
| `opp_blk` | `number \| bigint` | Opponent blocks while the lineup was on the floor during the stint. |
| `opp_ast` | `number \| bigint` | Opponent assists while the lineup was on the floor during the stint. |
| `opp_foul` | `number \| bigint` | Opponent fouls committed while the lineup was on the floor during the stint. |
| `stint_num` | `number \| bigint` | Sequential on-floor stint number for the lineup within the game. |
| `contest_id` | `string` | Identifier of the game (contest) the lineup stint belongs to, stored as a numeric string (e.g., "3727922"). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaMbbMatchupStints`

Release: [ncaa_mbb_matchup_stints](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_matchup_stints) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_matchup_stints/ncaa_mbb_matchup_stints_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbMatchupStints({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_matchup_stints(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbMatchupStintsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | Identifier of the game (contest) the stint belongs to, stored as a numeric string (e.g., "3727922"). |
| `season` | `number \| bigint` | Season year. |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `home` | `string` | Home. |
| `away` | `string` | Away record. |
| `game_stint_num` | `number \| bigint` | Sequential stint number within the game, incremented at every substitution by either team. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `start_seconds` | `number \| bigint` | Elapsed game seconds at which the stint began. |
| `end_seconds` | `number \| bigint` | Elapsed game seconds at which the stint ended. |
| `duration_seconds` | `number \| bigint` | Duration of the lineup stint in seconds. |
| `matchup_key` | `string` | Combined home-plus-away lineup key identifying the ten-player matchup on the floor. |
| `home_lineup_key` | `string` | Sorted player-code key for the home five on the floor. |
| `away_lineup_key` | `string` | Sorted player-code key for the away five on the floor. |
| `home_lineup` | `string` | Delimited names of the home five on the floor during the stint. |
| `away_lineup` | `string` | Delimited names of the away five on the floor during the stint. |
| `end_home_score` | `number \| bigint` | Home team score when the stint ended. |
| `end_away_score` | `number \| bigint` | Away team score when the stint ended. |
| `n_events` | `number \| bigint` | Number of play-by-play events falling within the stint. |
| `n_possessions` | `number \| bigint` | Number of possessions falling within the stint. |
| `start_home_score` | `number \| bigint` | Home team score when the stint began. |
| `start_away_score` | `number \| bigint` | Away team score when the stint began. |
| `home_pts` | `number \| bigint` | Points scored by the home team during the stint. |
| `away_pts` | `number \| bigint` | Points scored by the away team during the stint. |
| `home_1` | `string` | Name of the home team's on-floor player in lineup slot 1 for the stint. |
| `home_2` | `string` | Name of the home team's on-floor player in lineup slot 2 for the stint. |
| `home_3` | `string` | Name of the home team's on-floor player in lineup slot 3 for the stint. |
| `home_4` | `string` | Name of the home team's on-floor player in lineup slot 4 for the stint. |
| `home_5` | `string` | Name of the home team's on-floor player in lineup slot 5 for the stint. |
| `away_1` | `string` | Name of the away team's on-floor player in lineup slot 1 for the stint. |
| `away_2` | `string` | Name of the away team's on-floor player in lineup slot 2 for the stint. |
| `away_3` | `string` | Name of the away team's on-floor player in lineup slot 3 for the stint. |
| `away_4` | `string` | Name of the away team's on-floor player in lineup slot 4 for the stint. |
| `away_5` | `string` | Name of the away team's on-floor player in lineup slot 5 for the stint. |

## `loadNcaaMbbMetricCurves`

Release: [ncaa_mbb_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_metric_curves) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_metric_curves/metric_curves_{season}.parquet`

:::caution[Coverage]
Field-goal percentage by shot distance in men's college basketball: one row per (league, team or player; distance bucket), built by sportsdataverse.analytics.metric_curves.metric_curves from the stats.ncaa.org shot charts (load_ncaa_mbb_shots). A team row's entity_id and a player row's team_id are ESPN team ids. A player row's entity_id is the stats.ncaa.org player id, which is new every season: ncaa_player_id in load_mbb_player_crosswalk maps it to ESPN. All ids are cast to Int64. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2019) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbMetricCurves({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_metric_curves(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbMetricCurvesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season of the shot charts, as the year it ends in (2026 = 2025-26). |
| `entity_type` | `string` | Which aggregate the row is: "league", "team" or "player". |
| `entity_id` | `string` | ESPN team id on a team row, the stats.ncaa.org player id on a player row (a new one every season), both Int64; null on the league row. |
| `entity_name` | `string` | NCAA team name on a team row, the shooter's name on a player row, null on the league row. |
| `team_id` | `string` | ESPN team id (Int64) of the player's team; null on league and team rows (a team row's id is entity_id). |
| `id_source` | `string` | Whose player ids entity_id holds: always "ncaa" (stats.ncaa.org). |
| `metric` | `string` | Always "fg_pct_by_shot_distance". |
| `down` | `number \| bigint` | Null on every row; only the football curves of the shared contract use it. |
| `x_lo` | `number` | Lower edge of the shot-distance bucket in feet, inclusive. |
| `x_hi` | `number` | Upper edge of the shot-distance bucket in feet, exclusive. |
| `attempts` | `number \| bigint` | Field-goal attempts in the bucket. An empty bucket has no row. |
| `successes` | `number \| bigint` | Made field goals in the bucket. |
| `rate` | `number` | Field-goal percentage in the bucket as a fraction, successes / attempts, with no smoothing. |
| `epa_per_att` | `number` | Null on every row; only the football curves of the shared contract use it. |

## `loadNcaaMbbShots`

Release: [ncaa_mbb_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_shots/ncaa_mbb_shots_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2019) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbShots({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season year. |
| `team_id` | `string` | Unique team identifier. |
| `shooter_id` | `string` | Unique identifier for shooter. |
| `shot_x` | `number` | Court x-coordinate of the attempt in feet, decoded from the stats.ncaa.org shot-chart map. |
| `shot_y` | `number` | Court y-coordinate of the attempt in feet, decoded from the stats.ncaa.org shot-chart map. |
| `dist_ft` | `number` | Shot distance from the basket in feet. |
| `shot_zone` | `string` | Labeled zone of the attempt (rim, mid-range, or three-point). |
| `shot_type` | `string` | Shot type label (e.g. 'Jump Shot', 'Layup'). |
| `made` | `boolean` | Whether the shot was made. |
| `point_value` | `number \| bigint` | Point value of the attempt (2 or 3). |
| `period` | `unknown` | Period of the game (1-4 quarters; 5+ for OT). |
| `sec_left` | `unknown` | Seconds remaining in the period when the shot was taken (all-null in current captures). |
| `source` | `string` | Provider tag naming where the shot record came from (e.g., "ncaa"). |
| `contest_id` | `string` | Identifier of the contest (game) the shot was taken in, stored as a numeric string (e.g., "3727922"). |
| `ncaa_team_id` | `string` | stats.ncaa.org team identifier of the shooting team. |
| `espn_team_id` | `string` | ESPN team id (canonical key). |
| `shooter_player_id` | `string` | stats.ncaa.org player identifier of the shooter. |
| `shooter_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the shooter. |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |

## `loadNcaaMbbRapmWithinTeam`

Release: [ncaa_mbb_rapm_within_team](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_rapm_within_team) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_rapm_within_team/ncaa_mbb_rapm_within_team_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbRapmWithinTeam({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_rapm_within_team(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbRapmWithinTeamRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team` | `string` | Team-side label or team identifier. |
| `player_code` | `string` | Short unique-within-team player code generated from the player's name (hoop-explorer convention). |
| `rapm_off` | `number` | Ridge-regressed offensive RAPM per 100 possessions, estimated relative to the player's own teammates. |
| `rapm_def` | `number` | Ridge-regressed defensive RAPM per 100 possessions relative to teammates; positive means good defense. |
| `team_off_poss` | `number` | Team offensive possessions underlying the within-team fit. |
| `num_players` | `number \| bigint` | Number of players in the team's RAPM design matrix. |
| `rapm_net` | `number` | Net RAPM — the sum of the offensive and defensive components, per 100 possessions. |
| `season` | `number` | Season year. |
| `player_id` | `string` | Unique player identifier. |
| `team_id` | `string` | Unique team identifier. |
| `person_id` | `string` | Unique player identifier (V3 endpoints). |

## `loadNcaaMbbRapm`

Release: [ncaa_mbb_rapm](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_mbb_rapm) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_mbb_rapm/ncaa_mbb_rapm_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2011) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadNcaaMbbRapm({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_ncaa_mbb_rapm(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaMbbRapmRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `player_id` | `string` | Unique player identifier. |
| `person_id` | `string` | Unique player identifier (V3 endpoints). |
| `player` | `string` | Player name. |
| `team` | `string` | Team-side label or team identifier. |
| `orapm` | `number` | Offensive regularized adjusted plus-minus: points contributed per 100 possessions on offense, adjusted for the other 9 players on the floor. |
| `drapm` | `number` | Defensive regularized adjusted plus-minus: points prevented per 100 possessions on defense (higher is better defense), adjusted for the other 9 players on the floor. |
| `rapm_net` | `number` | Net RAPM (orapm plus drapm): overall point contribution per 100 possessions. Verified against live data: rapm_net == orapm + drapm exactly. |
| `off_poss` | `number \| bigint` | Offensive possessions the player was on court for; the regression weight behind orapm. |
| `def_poss` | `number \| bigint` | Defensive possessions the player was on court for; the regression weight behind drapm. |
| `estimand` | `string` | Fit-scope tag for the RAPM model that produced this row (observed value: 'league', a Division I-wide fit) -- one row per player-season, not per estimand. |
| `orapm_se` | `number` | Posterior standard error of orapm (per 100 possessions) from the ridge fit. |
| `drapm_se` | `number` | Posterior standard error of drapm (per 100 possessions) from the ridge fit. |
| `rapm_net_se` | `number` | Posterior standard error of rapm_net (per 100 possessions) from the ridge fit. |

## `loadMbbGroups`

Release: [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_groups/mbb_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. mbb:big-east) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbGroups();
// snake_case alias (py/R parity): sdv.mbb.load_mbb_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mbb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (ENDING year: 2025 = the 2024-25 season). |
| `last_season` | `number` | Last season in which the group had at least one member (ENDING year: 2025 = the 2024-25 season). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadMbbGroupSeasons`

Release: [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_groups/mbb_group_seasons.parquet`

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
const rows = await sdv.mbb.loadMbbGroupSeasons();
// snake_case alias (py/R parity): sdv.mbb.load_mbb_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mbb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (ENDING year: 2025 = the 2024-25 season). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadMbbGroupAliases`

Release: [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_groups/mbb_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (espn, kenpom, ncaa, sdv) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbGroupAliases();
// snake_case alias (py/R parity): sdv.mbb.load_mbb_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mbb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: espn, kenpom, ncaa, sdv); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (ENDING year: 2025 = the 2024-25 season); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (ENDING year: 2025 = the 2024-25 season); null = unbounded (still in use). |

## `loadMbbTeamGroupSeasons`

Release: [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_groups/mbb_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team per season: the SDV subdivision, conference and division group ids the team belonged to that season (null where a level does not apply), the team name as of that season, where the membership came from, and whether a second source agreed (null when only one source covers the season). team_id is a string: the ESPN team id; team_id_source names the id space. season is the ENDING year (2025 = the 2024-25 season); seasons 2002-2027.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbTeamGroupSeasons({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mbb"); the prefix of every group_id in it. |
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

## `loadMbbTeamAliases`

Release: [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_groups/mbb_team_aliases.parquet`

:::caution[Coverage]
One season-less file: every id and name another source (fox, kenpom, ncaa, on3, sports247, torvik, yahoo) uses for a team, keyed on the ESPN team id (team_id, a string; team_id_source = espn), with the seasons the source shows it on that team (valid_from / valid_to, inclusive; both null for an undated curated map). id_kind says whether source_id is the source's id for this sport's team or one id for every sport of a school; a name-only row has a null source_id. A source id means something only within its source (Fox 25 is not ESPN 25), so filter on source before joining on source_id. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbTeamAliases();
// snake_case alias (py/R parity): sdv.mbb.load_mbb_team_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbTeamAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mbb"). |
| `team_id` | `string` | ESPN team id the alias points to, as a string (e.g. "150"); the same id as team_id in load_mbb_team_group_seasons. Join on it to reach ESPN team data. |
| `team_id_source` | `string` | Id space of team_id; always "espn" in this table. |
| `source` | `string` | Provider that uses this id or name (in this table: fox, kenpom, ncaa, on3, sports247, torvik, yahoo). "sports247" is 247Sports. |
| `source_id` | `string` | The source's own id for the team (e.g. Fox 25, Yahoo nba.t.1); null for a name-only row. It means something only within its source (Fox 25 is Ohio State, ESPN 25 is California), so filter on source first. |
| `id_kind` | `string` | "team" when source_id is the source's id for this sport's team, or "school" when it is one id for every sport of a school (the stats.ncaa.org org id, 247Sports institutionKey, On3 orgKey). |
| `name_kind` | `string` | Kind of label in value: "name" or "abbreviation"; null when the row carries only an id. An id with both a name and an abbreviation is two rows. |
| `value` | `string` | The source's own spelling of the team name or abbreviation; null when the row carries only an id. |
| `valid_from` | `number` | First season the source shows this id or name on the team, inclusive (ENDING year: 2025 = the 2024-25 season); null, with valid_to, for an undated curated map. |
| `valid_to` | `number` | Last season the source shows this id or name on the team, inclusive (ENDING year: 2025 = the 2024-25 season); null, with valid_from, for an undated curated map. A gap in the source splits the window into two rows. |
| `match_method` | `string` | How the row was tied to the ESPN team: "deterministic" (a formula or shared key, e.g. Yahoo \{league\}.t.\{espn id\}; CFBD ids are ESPN ids), "crosswalk" (carried from a published crosswalk leg), "curated" (a cited map), or for a hand-captured team directory row "alias", "exact_name" (normalized name) or "dict" (curated name dictionary). |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadMbbPlayerAliases`

Release: [mbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mbb_groups/mbb_player_aliases.parquet`

:::caution[Coverage]
One season-less file: every player id another source (fox, kenpom, ncaa) uses for an ESPN athlete (athlete_id, a string; athlete_id_source = espn), with the ESPN team the match was made on (team_id) and the seasons it held (valid_from / valid_to, inclusive). match_method and match_confidence carry the matching leg's own method and score. Filter on source before joining on source_player_id. stats.ncaa.org roster ids (source ncaa) are new every season. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbPlayerAliases();
// snake_case alias (py/R parity): sdv.mbb.load_mbb_player_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbPlayerAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mbb"). |
| `athlete_id` | `string` | ESPN athlete id the provider id points to, as a string (e.g. "4433134"). Join on it to reach ESPN player data; the ESPN player loaders (load_mbb_player_core and its siblings) carry it as Int32, so cast first with pl.col("athlete_id").cast(pl.Int32). |
| `athlete_id_source` | `string` | Id space of athlete_id; always "espn" in this table. |
| `source` | `string` | Provider whose player id this is (in this table: fox, kenpom, ncaa). |
| `source_player_id` | `string` | The source's own player id (e.g. Fox 76284). It means something only within its source, so filter on source first. stats.ncaa.org roster ids (source ncaa) are new every season. |
| `team_id` | `string` | ESPN team id (a string) the athlete was on in these seasons: the team block the match was made in, an ESPN team-season of load_mbb_team_group_seasons. |
| `source_team_id` | `string` | The source's own team id when the matching leg gives one (the season's stats.ncaa.org team id; the Fox / Yahoo / CBS team for the NFL); null otherwise. |
| `valid_from` | `number` | First season the id is on that team, inclusive (ENDING year: 2025 = the 2024-25 season). |
| `valid_to` | `number` | Last season the id is on that team, inclusive (ENDING year: 2025 = the 2024-25 season). A gap or a change of match method splits the window into two rows. |
| `match_method` | `string` | The matching leg's own method (exact_name, fuzzy_jw, the NCAA tiers name_jersey / name / last_jersey / jaro_winkler, CFB rosters name); crosswalk for a leg that names none; propagated when a pair matched in another season was carried to this provider id; override for a hand-verified override. |
| `match_confidence` | `number` | The leg's own match confidence where it gives one (the lowest in the window); the NCAA tiers score 1.0 / 0.95 / 0.9 / 0.85; null otherwise. |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadMbbNcaaTournamentGames`

Release: [ncaa_tournament_games](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_tournament_games) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_tournament_games/mbb_ncaa_tournament_games.parquet`

:::caution[Coverage]
One season-less file: one row per NCAA tournament game from the round of 64 on, with teams, seeds, scores and the place in the bracket. The First Four and earlier play-in games are left out. 1985 to 2026, 63 games a season; 2020 was not played.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbNcaaTournamentGames();
// snake_case alias (py/R parity): sdv.mbb.load_mbb_ncaa_tournament_games(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbNcaaTournamentGamesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season of the tournament (Int64), keyed by its END year (2026 for the 2025-26 season). |
| `teams_left` | `number \| bigint` | Teams left when the game was played, which names the round (Int64): 64 first round, 32 second round, 16 regional semifinal, 8 regional final, 4 national semifinal, 2 championship. |
| `winner_id` | `string` | ESPN team id of the winner (Int64). |
| `winner` | `string` | School name of the team that won the game, such as St. John's. |
| `winner_seed` | `number \| bigint` | Winner's seed in its region, 1 to 16 (Int64). |
| `loser_id` | `string` | ESPN team id of the loser (Int64). |
| `loser` | `string` | School name of the team that lost the game, such as Penn State. |
| `loser_seed` | `number \| bigint` | Loser's seed in its region, 1 to 16 (Int64). |
| `winner_score` | `number \| bigint` | Points the winner scored (Int64). Null for the one no-contest. |
| `loser_score` | `number \| bigint` | Points the loser scored (Int64). Null for the one no-contest. |
| `source` | `string` | Where the game came from: "ncaa" (1985-2022) or "espn" (2023 on). |
| `region` | `string` | Name of the region that year; in some years regions carried the name of their host city. Null in the national semifinals and the championship. |
| `region_order` | `number \| bigint` | Order of the region on the bracket, 1 to 4 (Int64): the winners of 1 and 2 meet in a national semifinal, as do those of 3 and 4. Null in the national semifinals and the championship. |
| `bracket_slot` | `number \| bigint` | Place of the game within its round, counted down the bracket from 1 (Int64). The winner of slot n plays next in slot ceil(n / 2), so the column rebuilds the bracket. |
| `overtimes` | `number \| bigint` | Overtime periods played (Int64); 0 for a game that ended in regulation. |
| `no_contest` | `boolean` | True for a game that was not played and advanced the winner: only VCU against Oregon in 2021 (Boolean). |
| `game_id` | `string` | ESPN game id (Int64), from 2003 on; null in earlier seasons and for the one no-contest. |

## `loadMbbOfficialSeasons`

Release: [espn_mens_college_basketball_official_seasons](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_official_seasons) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_official_seasons/official_seasons_{season}.parquet`

:::caution[Coverage]
One row per official and men's college season: how the regular-season games they worked were played (fouls, free throws, pace, home results), built by sportsdataverse.mbb.mbb_official_seasons. It describes the games, not the official's calls, and the officials of a game share its numbers. ESPN names the officials without an id, so official_id is null: match seasons on official_name. 2009, 2010 and the seasons before 2005 are not published: ESPN has the officials or the fouls of too few games. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2005) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbOfficialSeasons({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_official_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbOfficialSeasonsRow` (exported from the package root).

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

## `loadMbbGameTeamSplits`

Release: [espn_mens_college_basketball_game_team_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_game_team_splits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_game_team_splits/game_team_splits_{season}.parquet`

:::caution[Coverage]
One row per team and men's college game, built from ESPN's play-by-play by sportsdataverse.nba.team_game_splits: transition and half court, second chances, points off turnovers, shot zones and scoring runs. A game ESPN has no plays for has no row, and seasons before 2011 are not published because their plays miss too much of the scoring. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2011) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbGameTeamSplits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_game_team_splits(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbGameTeamSplitsRow` (exported from the package root).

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

## `loadMbbGamePlayerSplits`

Release: [espn_mens_college_basketball_game_player_splits](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mens_college_basketball_game_player_splits) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mens_college_basketball_game_player_splits/game_player_splits_{season}.parquet`

:::caution[Coverage]
One row per player and men's college game, built from ESPN's play-by-play by sportsdataverse.nba.player_game_splits: shots by zone, how many were assisted, second-chance and transition scoring, and rates per 100 possessions. A game without plays or without a box score has no row, and seasons before 2011 are not published because their plays miss too much of the scoring. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2011) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbGamePlayerSplits({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_game_player_splits(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbGamePlayerSplitsRow` (exported from the package root).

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

## `loadMbbCoaches`

Release: [espn_mbb_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mbb_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mbb_coaches/coaches_{season}.parquet`

:::caution[Coverage]
ESPN's men's college basketball head coaches as captured daily: one row per (snapshot day, coach), about 380 a day. A school can have more than one row on a day, and ESPN repeats a coach now and then, so count teams on team_id. Published from the December 21, 2026 snapshot on. Snapshots are only added to; ESPN serves no history. season is the END year like the other MBB loaders, so 2027 is the 2026-27 season and the first one published.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbCoaches({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). Every coach repeats on every snapshot, so filter to one as_of_date for the current list. |
| `league` | `string` | League code ("mbb" on every row). |
| `season` | `number \| bigint` | Season of the snapshot (Int64), keyed by its END year (2027 for the 2026-27 season). |
| `coach_id` | `string` | ESPN coach id (Int64). |
| `first_name` | `string` | Coach's first name. |
| `last_name` | `string` | Coach's last name. |
| `team_id` | `string` | ESPN team id of the team they coach (Int64); joins to the ESPN men's college basketball teams and schedule datasets. |
| `experience` | `number \| bigint` | Years of head-coaching experience as ESPN lists it (Int64); null on most rows. |

## `loadMbbFutures`

Release: [espn_mbb_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mbb_futures) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mbb_futures/futures_{season}.parquet`

:::caution[Coverage]
ESPN's men's college basketball futures board as captured daily: one row per (snapshot day, market, sportsbook, player or team). Team markets and player awards, priced by DraftKings. A market still open repeats on every as_of_date, so filter to one snapshot before counting. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. season is the END year like the other MBB loaders, so 2027 is the 2026-27 season and the first one published.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbFutures({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_futures(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbFuturesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). A market still open repeats on every snapshot, so filter to one as_of_date before counting rows. |
| `league` | `string` | League code ("mbb" on every row). |
| `season` | `number \| bigint` | Season the market belongs to (Int64), keyed by its END year (2027 for the 2026-27 season). |
| `future_id` | `string` | ESPN id of the futures market (Int64); with as_of_date, provider_id and the athlete or team id it keys the row. |
| `future_name` | `string` | Name of the futures market as ESPN writes it. |
| `provider_id` | `string` | ESPN id of the sportsbook that set the price (Int64; 100 = DraftKings). |
| `provider_name` | `string` | Name of the sportsbook that set the price. |
| `athlete_id` | `string` | ESPN athlete id of the player the price is for (Int64); null in a team market. |
| `team_id` | `string` | ESPN team id the price is for (Int64); null in a player market. |
| `value` | `string` | American price as ESPN writes it, a signed string ("+50000", "-150"). |
| `odds_american` | `number \| bigint` | value as a number (Int64): the profit on a 100 stake when positive, the stake that wins 100 when negative. |

## `loadMbbEventOdds`

Release: [espn_mbb_event_odds](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mbb_event_odds) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mbb_event_odds/event_odds_{season}.parquet`

:::caution[Coverage]
ESPN's men's college basketball pregame betting lines as captured daily: one row per (snapshot day, game, sportsbook) with the moneyline, spread and total, each as opened and as it stood at the snapshot. Every line so far is DraftKings'. A game still to be played repeats on every as_of_date. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. seasons is the END year, so 2027 is the 2026-27 season and the first one published; the file has no season column.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2027) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mbb.loadMbbEventOdds({ seasons: 2027 });
// snake_case alias (py/R parity): sdv.mbb.load_mbb_event_odds(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMbbEventOddsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). A game still to be played repeats on every snapshot, so filter to one as_of_date, or keep the last one per event_id, before counting games. |
| `league` | `string` | League code ("mbb" on every row). |
| `event_id` | `string` | ESPN event (game) id (Int64). |
| `event_date` | `Date` | Scheduled start of the game (UTC). |
| `status_state` | `string` | State of the game at the snapshot; "pre" (not started) on every row so far. |
| `provider_id` | `string` | ESPN id of the sportsbook (Int64; 100 = DraftKings). |
| `provider_name` | `string` | Name of the sportsbook; ESPN writes the same book as both "DraftKings" and "Draft Kings", so group on provider_id. |
| `details` | `string` | ESPN's short text of the line, naming the favorite (e.g. "UVA -10.5"). |
| `spread` | `number` | Current spread from the home team's side, in points: negative when the home team is favored. |
| `over_under` | `number` | Current over/under line for the total points. |
| `home_team_id` | `string` | ESPN team id of the home team (Int64). |
| `away_team_id` | `string` | ESPN team id of the away team (Int64). |
| `home_favorite` | `boolean` | ESPN's flag that the home team is the favorite. |
| `away_favorite` | `boolean` | ESPN's flag that the away team is the favorite. |
| `home_moneyline_open` | `number \| bigint` | American moneyline price on the home team when the book opened the game (Int64). Null when the book posted no moneyline. |
| `home_moneyline_close` | `number \| bigint` | American moneyline price on the home team at the snapshot (Int64). ESPN calls the latest price the close, also before the game starts. Null when the book posted no moneyline. |
| `away_moneyline_open` | `number \| bigint` | American moneyline price on the away team when the book opened the game (Int64). Null when the book posted no moneyline. |
| `away_moneyline_close` | `number \| bigint` | American moneyline price on the away team at the snapshot (Int64). ESPN calls the latest price the close, also before the game starts. Null when the book posted no moneyline. |
| `home_spread_open` | `number` | Opening spread from the home team's side, in points; negative when the home team was favored. |
| `home_spread_close` | `number` | Spread at the snapshot from the home team's side, in points; negative when the home team is favored. |
| `home_spread_odds_open` | `number \| bigint` | American price on the home team's side of the opening spread (Int64). |
| `home_spread_odds_close` | `number \| bigint` | American price on the home team's side of the spread at the snapshot (Int64). |
| `away_spread_odds_open` | `number \| bigint` | American price on the away team's side of the opening spread (Int64). |
| `away_spread_odds_close` | `number \| bigint` | American price on the away team's side of the spread at the snapshot (Int64). |
| `total_open` | `number` | Opening over/under line for the total points. |
| `total_close` | `number` | Over/under line for the total points at the snapshot. |
| `over_odds_open` | `number \| bigint` | American price on the over of the opening total (Int64). |
| `over_odds_close` | `number \| bigint` | American price on the over of the total at the snapshot (Int64). |
| `under_odds_open` | `number \| bigint` | American price on the under of the opening total (Int64). |
| `under_odds_close` | `number \| bigint` | American price on the under of the total at the snapshot (Int64). |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
