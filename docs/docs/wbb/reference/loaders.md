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


# `sdv.wbb` — dataset loaders

40 loaders reading the published sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadWbbPbp`](#loadwbbpbp) | [espn_womens_college_basketball_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_pbp) | 2004+ |
| [`loadWbbPercentiles`](#loadwbbpercentiles) | [espn_womens_college_basketball_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_percentiles) | 2004+ |
| [`loadWbbPlayerBoxscore`](#loadwbbplayerboxscore) | [espn_womens_college_basketball_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_player_boxscores) | 2004+ |
| [`loadWbbSchedule`](#loadwbbschedule) | [espn_womens_college_basketball_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_schedules) | 2001+ |
| [`loadWbbTeamBoxscore`](#loadwbbteamboxscore) | [espn_womens_college_basketball_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_team_boxscores) | 2004+ |
| [`loadWbbRatings`](#loadwbbratings) | [wbb_ratings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_ratings) | 2009+ |
| [`loadWbbTeamAdjustmentLedger`](#loadwbbteamadjustmentledger) | [wbb_team_adjustment_ledger](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_team_adjustment_ledger) | 2017+ |
| [`loadWbbPlayerValue`](#loadwbbplayervalue) | [wbb_player_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_player_value) | 2014+ |
| [`loadWbbRollingWindows`](#loadwbbrollingwindows) | [espn_womens_college_basketball_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_rolling_windows) | 2004+ |
| [`loadWbbGameRosters`](#loadwbbgamerosters) | [espn_womens_college_basketball_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_game_rosters) | 2004+ |
| [`loadWbbOfficials`](#loadwbbofficials) | [espn_womens_college_basketball_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_officials) | 2014+ |
| [`loadWbbPlayerSeasonStats`](#loadwbbplayerseasonstats) | [espn_womens_college_basketball_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_player_season_stats) | 2010+ |
| [`loadWbbRosters`](#loadwbbrosters) | [espn_womens_college_basketball_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_rosters) | 2026+ |
| [`loadWbbShots`](#loadwbbshots) | [espn_womens_college_basketball_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_shots) | 2004+ |
| [`loadWbbStandings`](#loadwbbstandings) | [espn_womens_college_basketball_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_standings) | 2001+ |
| [`loadWbbTeamSeasonStats`](#loadwbbteamseasonstats) | [espn_womens_college_basketball_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_team_season_stats) | 2010+ |
| [`loadWbbPlayerCrosswalk`](#loadwbbplayercrosswalk) | [wbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_crosswalk) | 2007+ |
| [`loadWbbScheduleCrosswalk`](#loadwbbschedulecrosswalk) | [wbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_crosswalk) | 2021+ |
| [`loadWbbTeamCrosswalk`](#loadwbbteamcrosswalk) | [wbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_crosswalk) | 2002+ |
| [`loadWbbPlayerCore`](#loadwbbplayercore) | [espn_womens_college_basketball_player_core](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_player_core) | 2004+ |
| [`loadNcaaWbbRapm`](#loadncaawbbrapm) | [ncaa_wbb_rapm](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_rapm) | 2011+ |
| [`loadNcaaWbbPbp`](#loadncaawbbpbp) | [ncaa_wbb_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_pbp) | 2010+ |
| [`loadNcaaWbbSchedule`](#loadncaawbbschedule) | [ncaa_wbb_schedule](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_schedule) | 2010+ |
| [`loadNcaaWbbPlayerBox`](#loadncaawbbplayerbox) | [ncaa_wbb_player_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_player_box) | 2010+ |
| [`loadNcaaWbbTeamBox`](#loadncaawbbteambox) | [ncaa_wbb_team_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_team_box) | 2010+ |
| [`loadNcaaWbbRosters`](#loadncaawbbrosters) | [ncaa_wbb_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_rosters) | 2010+ |
| [`loadNcaaWbbTeamRosters`](#loadncaawbbteamrosters) | [ncaa_wbb_team_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_team_rosters) | 2010+ |
| [`loadNcaaWbbTeamIds`](#loadncaawbbteamids) | [ncaa_wbb_team_ids](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_team_ids) | 2010+ |
| [`loadNcaaWbbPossessions`](#loadncaawbbpossessions) | [ncaa_wbb_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_possessions) | 2010+ |
| [`loadNcaaWbbLineups`](#loadncaawbblineups) | [ncaa_wbb_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_lineups) | 2010+ |
| [`loadNcaaWbbMatchupStints`](#loadncaawbbmatchupstints) | [ncaa_wbb_matchup_stints](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_matchup_stints) | 2010+ |
| [`loadNcaaWbbMetricCurves`](#loadncaawbbmetriccurves) | [ncaa_wbb_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_metric_curves) | 2019+ |
| [`loadNcaaWbbShots`](#loadncaawbbshots) | [ncaa_wbb_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_shots) | 2019+ |
| [`loadNcaaWbbRapmWithinTeam`](#loadncaawbbrapmwithinteam) | [ncaa_wbb_rapm_within_team](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_rapm_within_team) | 2010+ |
| [`loadWbbGroups`](#loadwbbgroups) | [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) | one asset |
| [`loadWbbGroupSeasons`](#loadwbbgroupseasons) | [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) | one asset |
| [`loadWbbGroupAliases`](#loadwbbgroupaliases) | [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) | one asset |
| [`loadWbbTeamGroupSeasons`](#loadwbbteamgroupseasons) | [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) | 2002+ |
| [`loadWbbTeamAliases`](#loadwbbteamaliases) | [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) | one asset |
| [`loadWbbPlayerAliases`](#loadwbbplayeraliases) | [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) | one asset |

## `loadWbbPbp`

Release: [espn_womens_college_basketball_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_pbp/play_by_play_{season}.parquet`

:::caution[Coverage]
ESPN left some baskets and free throws out of its feed, so the plays can stop short of the final score: in 5 (2015), 6 (2021) and 9 (2023) of 40 sampled games. Through 2013 the published possession_number counts fouls as possessions, about 24% to 40% too many, until those files are next rebuilt. In 2025, 10,398 free throws have no shooter_player_id; athlete_id_1 names the shooter on nearly all of them. The 2025 file also has media_id, empty but for 19 plays.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbPbp({ seasons: 2024, columns: ['game_id', 'sequence_number', 'type_text', 'text', 'score_value'] });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_play_number` | `number` | Game play number |
| `id` | `string` | Unique play identification number |
| `play_id` | `string` | ESPN play id, the same value as id as an Int64, under the name the game-story and win-probability frames use; sdv-py adds it at load when the release does not ship it. |
| `sequence_number` | `number` | Sequence number representing a shot-possession (V3 PBP). |
| `type_id` | `string` | Type identifier (numeric). |
| `type_text` | `string` | Play type text, passed through verbatim from ESPN. ESPN labels the free-throw play type "MadeFreeThrow" for made AND missed free throws; filter makes vs. misses with scoring_play, not type_text. |
| `text` | `string` | Text description of the play / record. |
| `away_score` | `number` | Away team's score after the play. Rebuilt from the scoring plays in feed order when that reaches the official final (score_source 'rebuilt'), otherwise ESPN's per-play value (score_source 'espn'). Seasons published before the repair carry ESPN's per-play value. |
| `home_score` | `number` | Home team's score after the play. Rebuilt from the scoring plays in feed order when that reaches the official final (score_source 'rebuilt'), otherwise ESPN's per-play value (score_source 'espn'). Seasons published before the repair carry ESPN's per-play value. |
| `period_number` | `number` | Numeric period (1-4 for quarters; 5+ for OT). |
| `period_display_value` | `string` | Period display label (e.g. '1st Quarter', 'OT'). |
| `clock_display_value` | `string` | Game clock display string (e.g. '8:32'). |
| `scoring_play` | `boolean` | TRUE if the play resulted in points scored. |
| `score_value` | `number` | Point value of the attempt (1 / 2 / 3), carried even on misses (a missed free throw still shows 1); use scoring_play to identify points actually scored. |
| `wallclock` | `string` | Wallclock. |
| `shooting_play` | `boolean` | TRUE if the play was a shooting attempt. |
| `coordinate_x_raw` | `number` | X coordinate as returned by the API before any adjustment. |
| `coordinate_y_raw` | `number` | Y coordinate as returned by the API before any adjustment. |
| `points_attempted` | `number` | Point value at stake on the shot attempt (3 for threes, 2 for other field goals, 1 for free throws), from the ESPN play type. |
| `short_description` | `string` | Shortened version of ESPN's play description text, without score context. |
| `team_id` | `string` | Unique team identifier. |
| `athlete_id_1` | `string` | Primary athlete identifier (e.g. shooter). |
| `athlete_id_2` | `string` | Secondary athlete identifier (e.g. assister / fouler). |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `season_type` | `number` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `home_team_id` | `string` | Unique identifier for the home team. |
| `home_team_name` | `string` | Home team name. |
| `home_team_mascot` | `string` | Home team mascot. |
| `home_team_abbrev` | `string` | Home team three-letter abbreviation. |
| `home_team_name_alt` | `string` | Alternate versions of the home team abbreviation |
| `away_team_id` | `string` | Unique identifier for the away team. |
| `away_team_name` | `string` | Away team name. |
| `away_team_mascot` | `string` | Away team mascot. |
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
| `home_timeout_called` | `boolean` | Flag set on plays where a timeout was charged to the home team. |
| `away_timeout_called` | `boolean` | Flag set on plays where a timeout was charged to the away team. |
| `half` | `number` | Half of the game |
| `game_half` | `number` | Half of the game |
| `lag_qtr` | `number` | A lag column on the quarter |
| `lead_qtr` | `number` | A lead column on the quarter |
| `lag_half` | `number` | A lag column on the half |
| `lead_half` | `number` | A lead column on the half |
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
| `espn_home_wp` | `number` | ESPN's own published win probability for the home team (0-1), carried through unchanged. |
| `espn_tie_percentage` | `number` | ESPN's published tie probability; present in the feed but always 0.0 in the published asset. |
| `espn_away_wp` | `number` | ESPN's own published win probability for the away team (0-1), carried through unchanged. |
| `athlete_name_1` | `string` | Display name of the first athlete in the ESPN play participants (e.g., the shooter on a shot attempt). |
| `athlete_name_2` | `string` | Display name of the second athlete in the ESPN play participants (e.g., the assisting player), when present. |
| `athlete_name_3` | `string` | Display name of the third athlete in the ESPN play participants, when present. |
| `score_source` | `string` | Where this game's home_score/away_score come from: 'rebuilt' (summed from the scoring plays and equal to the official final on the last play) or 'espn' (ESPN's per-play values, kept when the rebuild misses the final or the game has no final). Absent from seasons published before the repair. Select it by name: it is the play-by-play builder's last column, but a release can carry columns after it. |
| `pregame_home_prob` | `number` | Model's pre-game win probability for the home team (0-1), constant within a game. Present only on assets published with the WP model (2012-13 onward); absent on earlier seasons (rules/wbb.yaml#wbb-2013-pbp-wp-columns). |
| `home_win_prob` | `number` | Estimated probability that the home team wins the game at this play, on a 0 to 1 scale where higher favors the home team. |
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
| `is_live_ball_turnover` | `boolean` | True on a turnover the other team stole: its text names the stealer (NBA / WNBA), or the next row in the game's play order is a college steal row. False otherwise. The 2004-08 seasons log no turnover rows, so their steals link to none. |
| `is_team_turnover` | `boolean` | True on a turnover charged to the team: no athlete_id_1 in a game whose plays name athletes, or text that starts ``Team``; False otherwise. |
| `violation_type` | `string` | Violation kind, from the text first, then from ``type_text``: kicked_ball, delay_of_game, defensive_goaltending, illegal_defense, jump_ball, lane, double_lane or no_violation; null on any other row, a violation scored as a turnover included. |
| `timeout_type` | `string` | Timeout kind: official (an official or TV timeout), short, or full (full or regular); null off timeouts and on a timeout that names no kind. |
| `challenge_outcome` | `string` | Ruling on a challenge or review row: overturned, stands (upheld) or supported, read from the text first (ESPN's college challenge types are swapped), then the type; null off those rows and on a review that names no ruling. |
| `is_ref_review` | `boolean` | True on a referee-initiated review (``ref-initiated`` in the type or text); False otherwise. |
| `challenge_timeout_retained` | `boolean` | On a challenge or review row, True when the text says the team retains its timeout and False when it names the timeout otherwise; null when the text names no timeout. False off those rows. |
| `is_offensive_rebound` | `boolean` | True on a rebound whose type or text says offensive; False otherwise. ESPN's ``Deadball Team Rebound`` never says offensive, so it is False there. |
| `is_deadball_rebound` | `boolean` | True on a rebound whose type or text says dead ball; False otherwise. |
| `is_team_play` | `boolean` | True on a rebound or turnover credited to the team (no athlete_id_1, in a game whose plays name athletes), or a rebound, turnover, field goal or free throw whose text says team (``team rebound``, a text starting ``Team``); False otherwise. |
| `possession_start_type` | `string` | How the row's possession began: period_start for a period's first possession; otherwise the last hand-over since the previous possession began: after_made_fg, after_made_ft (not a technical or flagrant free throw, after which the ball stays), after_live_ball_turnover, after_dead_ball_turnover, after_jump_ball, or after_def_rebound for a missed shot or free throw that a player's rebound won (ESPN keys that rebound on the new possession); after_other_dead_ball when a team rebound won the miss (out of bounds, an inbound) or no hand-over came, unless a held ball opens the possession at the team rebound's clock (a tie-up on the rebound) or after no hand-over (after_jump_ball). Null on a row in no possession. |
| `is_ato` | `boolean` | True on every row of a possession that begins after a team timeout (not an official one) called between the hand-over (or the possession's first-row rebound, or a held ball that opens it as after_jump_ball) and its first field-goal attempt, free throw or turnover; False otherwise; null on a row in no possession. |
| `seconds_into_possession` | `number` | Period-clock seconds since the possession began, Float64: since the hand-over, the period's start for period_start (12:00 for an NBA quarter, 10:00 for a WNBA or women's college quarter, 20:00 for a half, 5:00 for an overtime), the rebound when the possession's first row is a rebound that won a miss, or the held ball that opens an after_jump_ball possession; never negative. Null on a row in no possession. |
| `is_putback` | `boolean` | True on an unassisted field-goal attempt whose previous attempt, rebound, free throw or timeout is a live (not dead-ball) offensive rebound in the same possession at most 3 seconds earlier (a dead ball since means an inbound came first); False otherwise. |
| `is_and_one` | `boolean` | True on a made field goal with a foul by the other team at its clock whose team then shoots the next free throw alone and regular (1 of 1) within 5 seconds, or listed that lone free throw just before the make at the same clock; False when that free throw is a technical or flagrant one, and on other rows; null where the next free throw names no n of m (older ESPN college finals: ``missed Free Throw.``). |
| `ft_trip_id` | `string` | On free-throw rows, the trip, numbered 1, 2, ... in the game by its first row, Int32: a run of one team's free throws, each within 5 seconds of the last, in which the j-th 1 of m, 2 of m, ... of one kind and length make trip j (so rows out of order, two trips run together or a technical keyed inside a trip read right). Null off free throws. |
| `ft_trip_kind` | `string` | The trip's kind, on its free-throw rows: technical or flagrant (the free throw, or the last foul within 5 seconds, says so), and_one, away_from_play, shooting (the other team's foul at that clock, or the last one within 5 seconds, is a shooting foul) or bonus (a classed non-shooting foul); null off free throws and when no foul tells the kind. |
| `is_end_period_heave` | `boolean` | True on a field-goal attempt with 4 seconds or less left in the period that is typed a heave or comes from 40 feet or more (shot_distance); False on other attempts and off field goals; null on an attempt with no period clock. |
| `is_clutch` | `boolean` | True in the last 5:00 of regulation's last period (the fourth quarter, or the second half of a halves game) or of an overtime, with the score within 5 points before the play; False otherwise. |
| `team_fouls_period` | `number` | On a foul row, the fouling team's counted fouls in the foul period so far, this one included, Int32. A pro (NBA, WNBA) foul period is the period, and every foul counts but an offensive foul, a charge, a technical or a defensive three seconds; a college one is the half (the quarter in a quarters game, and an overtime continues the last regulation period's count), and every foul counts but a technical (ESPN names no technical's class). A technical row reads the count so far. Null off fouls, in a game whose first period has no clock, and in a 10-minute-quarters game whose league is not given (it fits both the WNBA and women's college). |
| `in_penalty` | `boolean` | On a foul row, True when team_fouls_period has reached the penalty: a pro team's fifth foul of a quarter, fourth of an overtime, or second in the period's last two minutes; a college team's seventh of a half (the one-and-one; the tenth is the double bonus) or fifth of a quarter. A pro game in halves (the WNBA through 2005) applies the pro rule per half, with no fourth-foul rule in overtime. Null off fouls, on a foul with no clock, and in a 10-minute-quarters game whose league is not given (it fits both the WNBA and women's college). |
| `is_foul_to_give` | `boolean` | True on a non-shooting defensive foul (personal, take, loose ball, blocking or inbound; never a transition take or clear-path foul, which give free throws and the ball at any count) that leaves the fouling team short of the penalty, with a shot clock (30 seconds) or less left in the period; False otherwise. Null on a row with no clock and in a 10-minute-quarters game whose league is not given (it fits both the WNBA and women's college). |
| `is_intentional_foul` | `boolean` | True on a non-shooting defensive foul by the trailing team, down 1 to 10 points before the play, in the last 60 seconds of regulation's last period or of an overtime (the foul to stop the clock, not the officials' intentional-foul call); False otherwise. Null on a row with no clock and in a game where no made shot moves the home score (a truncated frame). |
| `two_for_one` | `string` | Pro quarters games only, on every row of the possession: the 2-for-1 choice when the change clock (the previous possession's last row in the period; a period's first possession, its own first row) falls in (33, 46] seconds: went when the first field-goal attempt leaves at least 27 seconds, held when not and the possession ends with 24 or fewer left, other otherwise. Null outside the window, on a row in no possession, and in college and halves games (so always null here). |
| `is_transition` | `boolean` | On every row of the possession: True when it starts after a made field goal or free throw, a defensive rebound or a live-ball turnover, has no team timeout before its first shot (is_ato), and gets that first field-goal attempt within 8 seconds (pro) or 10 (college) of the change clock; False otherwise; null on a row in no possession and in a 10-minute-quarters game whose league is not given (it fits both the WNBA and women's college). |
| `is_garbage_time` | `boolean` | On every row of the possession: True when some row of it, in regulation's last period, has a margin of 25 or more with 10:00 or less left, 20 with 5:00, or 15 with 2:00 (bigballR's bands), or comes in an overtime with a margin of 15 or more. ESPN names no on-floor players, so bigballR's starters clause is not applied. False otherwise; null on a row in no possession. |
| `possession_number` | `number \| bigint` | The play's possession, 1-based within the game, Int64: a field-goal attempt, a free throw that is not a technical, a turnover or a rebound names the offense, and a possession runs until such a play is the other team's or the period ends. Null on a play before its period's first play that names an offense. |
| `offense_team_id` | `string` | ESPN team id of the possession's offense, Int32; null where possession_number is. |
| `chance_number` | `number \| bigint` | 1 + the possession's offensive rebounds before this play (team rebounds included; not the dead-ball one between two free throws, one after a technical free throw or one with no time left). Null where possession_number is null. |
| `is_second_chance_possession` | `boolean` | The play's possession has an offensive rebound (true on every play of it, before the rebound too). Null where possession_number is null. |
| `is_second_chance_play` | `boolean` | The play is after the possession's first offensive rebound, to the end of the possession (chance_number \>= 2); the rebound itself is not. Defensive plays in the window are flagged but count nothing. Null where possession_number is null. |
| `sc_play_pts` | `number \| bigint` | Points the offense scored on this play as a counted second-chance make: 2, 3 or 1 (a free throw), else 0. |
| `wp_pace_prior` | `boolean` | True on every play of a game whose pregame_home_prob comes from ratings built at the league's usual pace, because the season's box carries no turnovers (WBB 2004-2008); False otherwise. |

## `loadWbbPercentiles`

Release: [espn_womens_college_basketball_percentiles](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_percentiles) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_percentiles/percentiles_{season}.parquet`

:::caution[Coverage]
The 1st to 99th percentile of a season's Division I women's team-games: 99 rows a season, one per percentile, one column per team-game rate, built by sportsdataverse.analytics.basketball_percentiles.basketball_percentiles. Each column is ranked on its own, so a row is not one team's game, and a high rung of tov_pct is a turnover-prone game. The rates are the game page's own. Columns that ESPN's early box scores did not record, such as turnovers, are null in those seasons. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbPercentiles({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_percentiles(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbPercentilesRow` (exported from the package root).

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
| `ast_pct` | `number` | Assists per made field goal; null before the season most box scores record assists. |
| `stl_pct` | `number` | Steals per opponent possession. |
| `blk_pct` | `number` | Blocks per opponent two-point attempt. |
| `reb` | `number` | Total rebounds by a team in a game. |
| `ast` | `number` | Assists by a team in a game. |
| `stl` | `number` | Steals by a team in a game. |
| `blk` | `number` | Blocks by a team in a game. |
| `tov` | `number` | Turnovers by a team in a game. |
| `season` | `number \| bigint` | Season end-year (2026 = the 2025-26 season). |
| `team_games` | `number \| bigint` | Team-games between Division I teams the ladder ranks. ESPN's box scores cover only part of the schedule before 2016-17. |

## `loadWbbPlayerBoxscore`

Release: [espn_womens_college_basketball_player_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_player_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_player_boxscores/player_box_{season}.parquet`

:::caution[Coverage]
From 2004 through 2013 ESPN's own feed lists starters only: five rows for almost every team-game, so bench players are missing and a team's players do not add up to its team box. minutes is null or 0 on every one of those rows. Full rosters start in 2014. Leave those seasons out of a player model, or treat them as starters only.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbPlayerBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_player_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbPlayerBoxscoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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
| `did_not_play` | `boolean` | TRUE if the player did not appear in the game. |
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

## `loadWbbSchedule`

Release: [espn_womens_college_basketball_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_schedules/wbb_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2001) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbSchedule({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbScheduleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `id` | `string` | Unique play identification number |
| `uid` | `string` | ESPN UID string. |
| `date` | `string` | Date in YYYY-MM-DD format. |
| `attendance` | `number` | Reported attendance. |
| `time_valid` | `boolean` | Time valid. |
| `neutral_site` | `boolean` | Neutral site. |
| `conference_competition` | `boolean` | Conference competition. |
| `play_by_play_available` | `boolean` | ESPN's flag indicating whether play-by-play data is available for the game, passed through from the schedule feed. |
| `recent` | `boolean` | Recent. |
| `start_date` | `string` | Start date (YYYY-MM-DD). |
| `broadcast` | `string` | Broadcast information string. |
| `highlights` | `string` | ESPN highlight clips for the game, stored as a stringified list of dictionaries with fields such as `id` and `source`; `[]` when the list is empty. |
| `notes_type` | `string` | Notes type. |
| `notes_headline` | `string` | Notes headline. |
| `broadcast_market` | `string` | Broadcast market label (e.g. 'national', 'home'). |
| `broadcast_name` | `string` | Broadcast name. |
| `type_id` | `string` | Type identifier (numeric). |
| `type_abbreviation` | `string` | Play type abbreviation |
| `venue_id` | `string` | Unique venue identifier. |
| `venue_full_name` | `string` | Venue full name. |
| `venue_address_city` | `string` | Venue address city. |
| `venue_address_state` | `string` | Venue address state / region. |
| `venue_indoor` | `boolean` | TRUE if the venue is indoors. |
| `status_clock` | `number` | Status clock. |
| `status_display_clock` | `string` | Status display clock. |
| `status_period` | `number` | Status period. |
| `status_type_id` | `string` | ESPN's numeric game-status code, passed through unchanged. ESPN publishes no reference for these codes, so read status_type_name rather than hard-coding numbers. |
| `status_type_name` | `string` | ESPN's game-status enum (STATUS_FINAL, STATUS_SCHEDULED, STATUS_POSTPONED, STATUS_CANCELED, ...), passed through unchanged. ESPN does not document the full set, and no value certifies an ordinary final as distinct from a forfeit or an awarded result. |
| `status_type_state` | `string` | ESPN's coarse game state, passed through unchanged: pre, in or post. post covers every game that is over, whatever the reason. |
| `status_type_completed` | `boolean` | ESPN's completed flag, passed through unchanged: true once ESPN considers the game over. It does not separate an ordinary final from a forfeited, protested, replayed or awarded result; ESPN documents no such distinction. |
| `status_type_description` | `string` | ESPN's display text for the game status (for example "Final" or "Postponed"), passed through unchanged. |
| `status_type_detail` | `string` | ESPN's longer status text, passed through unchanged; an overtime final reads like "Final/OT". |
| `status_type_short_detail` | `string` | ESPN's short status text for scoreboards, passed through unchanged. |
| `format_regulation_periods` | `number` | Format regulation periods. |
| `home_id` | `string` | Unique identifier for home. |
| `home_uid` | `string` | Home team's uid. |
| `home_location` | `string` | Home team's location. |
| `home_name` | `string` | Home name. |
| `home_abbreviation` | `string` | Home team's abbreviation. |
| `home_display_name` | `string` | Home display name. |
| `home_short_display_name` | `string` | Home short display name. |
| `home_color` | `string` | Color code (hex) for home. |
| `home_alternate_color` | `string` | Color code (hex) for home alternate. |
| `home_is_active` | `boolean` | Home team's is active. |
| `home_venue_id` | `string` | Unique identifier for home venue. |
| `home_logo` | `string` | Home team logo URL. |
| `home_conference_id` | `string` | Unique identifier for home conference. |
| `home_score` | `number` | Home team's points as ESPN reports them: once the game is final, the full-game total including every overtime period. ESPN corrects a score in place, so this is the value ESPN showed when the release was last built. Not a final score until status_type_completed is true. |
| `home_winner` | `boolean` | Home team's winner. |
| `home_current_rank` | `number` | Poll ranking ESPN listed for the home team at game time (unranked teams carry a sentinel value). |
| `home_linescores` | `string` | Period-by-period scores for the home team as a delimited string from ESPN's schedule feed. |
| `home_records` | `string` | Record strings (overall and split records) for the home team from ESPN's schedule feed. |
| `away_id` | `string` | Unique identifier for away. |
| `away_uid` | `string` | Away team's uid. |
| `away_location` | `string` | Away team's location. |
| `away_name` | `string` | Away name. |
| `away_abbreviation` | `string` | Away team's abbreviation. |
| `away_display_name` | `string` | Away display name. |
| `away_short_display_name` | `string` | Away short display name. |
| `away_color` | `string` | Color code (hex) for away. |
| `away_alternate_color` | `string` | Color code (hex) for away alternate. |
| `away_is_active` | `boolean` | Away team's is active. |
| `away_venue_id` | `string` | Unique identifier for away venue. |
| `away_logo` | `string` | Away team logo URL. |
| `away_conference_id` | `string` | Unique identifier for away conference. |
| `away_score` | `number` | Away team's points as ESPN reports them: once the game is final, the full-game total including every overtime period. ESPN corrects a score in place, so this is the value ESPN showed when the release was last built. Not a final score until status_type_completed is true. |
| `away_winner` | `boolean` | Away team's winner. |
| `away_current_rank` | `number` | Poll ranking ESPN listed for the away team at game time (unranked teams carry a sentinel value). |
| `away_linescores` | `string` | Period-by-period scores for the away team as a delimited string from ESPN's schedule feed. |
| `away_records` | `string` | Record strings (overall and split records) for the away team from ESPN's schedule feed. |
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `season_type` | `number` | Season type (1=pre-season, 2=regular season, 3=postseason, 4=off-season for ESPN; or string label for WNBA Stats). |
| `status_type_alt_detail` | `string` | Status type alt detail. |
| `tournament_id` | `string` | ESPN tournament identifier. |
| `groups_id` | `string` | Unique identifier for groups. |
| `groups_name` | `string` | Groups name. |
| `groups_short_name` | `string` | Groups short name. |
| `groups_is_conference` | `boolean` | Groups is conference. |
| `game_json` | `boolean` |  |
| `game_json_url` | `string` | raw.githubusercontent.com URL of the game's JSON payload in the wehoop-wbb raw repository; null for games without one. |
| `has_game_json` | `boolean` | Whether the raw game JSON payload exists in the raw store for this game. |
| `game_json_raw_url` | `string` | raw.githubusercontent.com URL of the game's raw JSON payload in wehoop-wbb-raw. |
| `game_rosters_json_url` | `string` | raw.githubusercontent.com URL of the game's rosters JSON payload in wehoop-wbb-raw. |
| `has_game_rosters_json` | `boolean` | Whether the rosters JSON payload exists in the raw store for this game. |
| `officials_json_url` | `string` | raw.githubusercontent.com URL of the game's officials JSON payload in wehoop-wbb-raw. |
| `has_officials_json` | `boolean` | Whether the officials JSON payload exists in the raw store for this game. |
| `game_date_time` | `Date` | Game start date/time (ISO 8601). |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `PBP` | `boolean` |  |
| `team_box` | `boolean` | Team box. |
| `player_box` | `boolean` | Player box. |
| `in_shots` | `boolean` | Whether the game is represented in the built shots dataset. |
| `in_game_rosters` | `boolean` | Whether the game is represented in the built game-rosters dataset. |
| `in_officials` | `boolean` | Whether the game is represented in the built officials dataset. |

## `loadWbbTeamBoxscore`

Release: [espn_womens_college_basketball_team_boxscores](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_team_boxscores) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_team_boxscores/team_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbTeamBoxscore({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_team_boxscore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbTeamBoxscoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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
| `team_home_away` | `string` | Team home away. |
| `team_score` | `number` | Team's score / final score. |
| `team_winner` | `boolean` | TRUE if the team won this game. |
| `assists` | `number` | Total assists. |
| `blocks` | `number` | Total blocks. |
| `defensive_rebounds` | `number` | Defensive rebounds. |
| `fast_break_points` | `string` | Fast-break points scored. |
| `field_goal_pct` | `number` | Field goal percentage (0-1). |
| `field_goals_made` | `number` | Field goals made (2-pt + 3-pt). |
| `field_goals_attempted` | `number` | Field goal attempts (2-pt + 3-pt). |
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
| `total_rebounds` | `number` | Total rebounds. |
| `total_technical_fouls` | `number` | Total technical fouls (player + team). |
| `total_turnovers` | `number` | Total turnovers (player + team). |
| `turnover_points` | `string` | Turnover points. |
| `turnovers` | `number` | Total turnovers. |
| `opponent_team_id` | `string` | Unique identifier for the opponent team. |
| `opponent_team_uid` | `string` | Opponent team uid. |
| `opponent_team_slug` | `string` | Opponent team slug. |
| `opponent_team_location` | `string` | Opponent team city / location. |
| `opponent_team_name` | `string` | Opponent team display name. |
| `opponent_team_abbreviation` | `string` | Opponent team abbreviation. |
| `opponent_team_display_name` | `string` | Opponent team full display name. |
| `opponent_team_short_display_name` | `string` | Opponent team short display name. |
| `opponent_team_color` | `string` | Opponent team primary color (hex). |
| `opponent_team_alternate_color` | `string` | Opponent team alternate color (hex). |
| `opponent_team_logo` | `string` | Opponent team logo URL. |
| `opponent_team_score` | `number` | Opponent team's score. |
| `lead_changes` | `string` | Lead changes. |
| `lead_percentage` | `string` | Share of game time the team held the lead, as reported in ESPN's team boxscore. |

## `loadWbbRatings`

Release: [wbb_ratings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_ratings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_ratings/wbb_ratings_{season}.parquet`

:::caution[Coverage]
Opponent-adjusted team ratings for women's college basketball, one row per (season, team_id), built by wbb_team_ratings. ESPN has a team box for only 13% to 33% of the 2009-2016 games. Seasons 2011-2016 also rate the Division I games in load_ncaa_wbb_team_box. Seasons 2009 and 2010 are rated from final scores alone: adj_em, adj_em_z, rank, adj_em_blend and rank_blend are filled, and adj_o, adj_d, adj_tempo, raw_o, raw_d, adj_o_blend and adj_d_blend are null. Season is the ending year, so 2025 is 2024-25.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2009) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbRatings({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_ratings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbRatingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `team_id` | `string` | Unique team identifier. |
| `adj_o` | `number` | Adj o. |
| `adj_d` | `number` | Adj d. |
| `adj_em` | `number` | Adj em. |
| `adj_tempo` | `number` | Opponent-adjusted tempo in possessions per 40 minutes, produced by the same fixed-point adjustment as the efficiencies applied to game possessions under the additive model poss = tempo_i + tempo_j minus the season's mean. A season asset built before December 2026 counts overtime in full and reads about 0.5 possessions high. |
| `raw_o` | `number` | Raw o. |
| `raw_d` | `number` | Raw d. |
| `games` | `number \| bigint` | Games played. |
| `rank` | `number \| bigint` | Rank. |
| `adj_em_z` | `number` | Within-season z-score of adj_em, computed as adj_em minus the season mean divided by the season standard deviation over every team in the frame, so it is mean 0 and standard deviation 1 per season. |
| `adj_o_blend` | `number` | Adjusted offensive efficiency with the season sim's preseason prior blended in: the same fixed point as adj_o, each Division I team shrunk toward last season's regressed rating as if it had played prior_games extra games at it. |
| `adj_d_blend` | `number` | Adjusted defensive efficiency with the preseason prior blended in, on the same basis as adj_o_blend (lower is better). |
| `adj_em_blend` | `number` | adj_o_blend - adj_d_blend: the adjusted efficiency margin with the preseason prior, the rating the pregame projection uses. A team with g games is rated about g / (g + prior_games) on this season. |
| `rank_blend` | `number \| bigint` | Dense rank of adj_em_blend within the season (1 = best). |
| `prior_games` | `number` | The preseason prior's weight in games (4 men, 3 women, fit by tools/fit_preseason_prior.py); 0 when the previous season is not released, and the blend then equals the raw rating. The five blend columns are in season assets built after 2026-11-13 (#1193); an asset published before then lacks them until the producer rebuilds it. |

## `loadWbbTeamAdjustmentLedger`

Release: [wbb_team_adjustment_ledger](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_team_adjustment_ledger) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_team_adjustment_ledger/wbb_team_adjustment_ledger_{season}.parquet`

:::caution[Coverage]
How each game adds up to a women's college team's season rating: one row per (season, game_id, team_id) with the game's opponent-adjusted offense, defense and margin, built by wbb_adjustment_ledger. contribution_em is the game's share of adj_em (the shares add up to it), not how far the game moved it: loo_influence is that. Seasons start in 2017: before it ESPN has a team box for at most a third of the women's games, too few to rate most teams. A team with no schedule link to the rest is left out of its season. adj_em is the season rating without the preseason prior, as in load_wbb_ratings; the two can differ by a few points for a team with a game that had no ESPN team box, until that season's ratings are rebuilt. Season is the ending year, so 2025 is 2024-25.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2017) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbTeamAdjustmentLedger({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_team_adjustment_ledger(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbTeamAdjustmentLedgerRow` (exported from the package root).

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
| `adj_o` | `number` | The team's season adjusted offensive efficiency (no preseason prior), solved to 1e-12; wbb_team_ratings stops at 1e-4, so it can differ by about 4e-4. |
| `adj_d` | `number` | The team's season adjusted defensive efficiency (no preseason prior), on the same basis as adj_o (lower is better). |
| `adj_em` | `number` | adj_o - adj_d: the team's season adjusted efficiency margin. |
| `loo_influence` | `number` | How far the team's adj_em would move without this game: adj_em minus the adj_em of a rerun without it (exact, from the graph-Laplacian form). Null for a team whose only game it is. |
| `team` | `string` | The rated team's display name, from the schedule. |
| `opponent` | `string` | The opponent's display name, from the schedule. |

## `loadWbbPlayerValue`

Release: [wbb_player_value](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_player_value) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_player_value/wbb_player_value_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2014) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbPlayerValue({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_player_value(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbPlayerValueRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Unique player identifier. |
| `player` | `string` | Player name. |
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `team_id` | `string` | Unique team identifier. |
| `min` | `number` | Minutes played. |
| `box_obpm` | `number` | Box-score offensive plus/minus for the player, the offensive half of box BPM. |
| `box_dbpm` | `number` | Box-score defensive plus/minus for the player, the defensive half of box BPM. |
| `box_bpm` | `number` | Total box plus/minus in points per 100 possessions above average, exactly box_obpm plus box_dbpm in every published row. |
| `qualified` | `boolean` |  |

## `loadWbbRollingWindows`

Release: [espn_womens_college_basketball_rolling_windows](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_rolling_windows) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_rolling_windows/rolling_windows_{season}.parquet`

:::caution[Coverage]
Shooting form in women's college basketball: one row per (player, metric, window size) with the make rate over the player's last 50 and 200 field-goal attempts (fg_pct) and three-point attempts (fg3_pct), next to the attempts just before them, the form entering the season and the career. Built by sportsdataverse.analytics.rolling_windows.rolling_windows from the ESPN shots, counting attempts from earlier seasons. Division I shooters only. entity_id is the ESPN athlete id and team_id the ESPN team id, both cast to Int64: they join athlete_id and team_id in load_wbb_player_boxscore. Filter on qualified before ranking players. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbRollingWindows({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_rolling_windows(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbRollingWindowsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season the windows run through, as the year it ends in (2026 = 2025-26). |
| `entity_type` | `string` | Always "player". |
| `entity_id` | `string` | ESPN athlete id of the shooter (Int64). It follows the player across seasons and schools. |
| `entity_name` | `string` | Shooter's name from the play-by-play; ESPN left it out of about a quarter of the shots from 2004 to 2013, so it can be null there. |
| `team_id` | `string` | ESPN team id (Int64) of the shooter's latest counted attempt through the season. |
| `metric` | `string` | What the row measures: "fg_pct" or "fg3_pct". |
| `window_unit` | `string` | What the window counts: "fga" (every field-goal attempt) or "fg3a" (three-point attempts), regular season and postseason. |
| `window_n` | `number \| bigint` | Window size in attempts (50 or 200), not games. |
| `cur` | `number` | Make rate over the player's last n attempts through the season (the current window). |
| `prev` | `number` | Make rate over the window_n attempts just before the current window; null unless that whole window exists. |
| `season_start` | `number` | Make rate over the last window_n attempts before the season began; null unless the player had taken that many by then. |
| `career_baseline` | `number` | Make rate over every recorded attempt (2003-04 on) before the current window; null unless there are at least window_n of them. |
| `delta_prev` | `number` | cur - prev; null when either side is null. |
| `delta_season` | `number` | cur - season_start; null when either side is null. |
| `delta_career` | `number` | cur - career_baseline; null when either side is null. |
| `delta_prev_rank` | `number \| bigint` | Rank of delta_prev among the season's qualified rows of the same window, 1 = biggest riser; ties share the lowest rank. |
| `n` | `number \| bigint` | Attempts the current window holds -- window_n, or fewer for a player who has not taken that many. |
| `qualified` | `boolean` | True when n equals window_n. Filter on it before ranking players. |
| `last_event_date` | `Date` | Date of the player's latest counted attempt through the season. |
| `as_of_date` | `Date` | Date of the latest counted attempt in the league that season, the date the windows are current through. |
| `id_source` | `string` | Whose player ids entity_id holds: always "espn". |

## `loadWbbGameRosters`

Release: [espn_womens_college_basketball_game_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_game_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_game_rosters/game_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbGameRosters({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_game_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbGameRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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
| `athlete_first_name` | `string` | Player's given name as listed on the game roster entry. It is null in every row of the 2026 release, so use athlete_display_name instead. |
| `athlete_last_name` | `string` | Player's family name as listed on the game roster entry. It is null in every row of the 2026 release, so use athlete_display_name instead. |
| `athlete_jersey` | `string` | Athlete jersey number. |
| `athlete_position` | `string` | Athlete position. |
| `athlete_headshot` | `string` | URL of the player's ESPN headshot image on a.espncdn.com, whose filename is the athlete_id; null when ESPN publishes no headshot for that player. |
| `starter` | `boolean` | TRUE if the player was in the starting lineup; FALSE otherwise. |
| `did_not_play` | `boolean` | TRUE if the player did not appear in the game. |
| `active` | `boolean` | TRUE if the row represents an active record (player / team / season). |
| `ejected` | `boolean` | TRUE if the player was ejected from the game. |
| `reason` | `string` | Reason. |

## `loadWbbOfficials`

Release: [espn_womens_college_basketball_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_officials/officials_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2014) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbOfficials({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `game_id` | `string` | Unique game identifier. |
| `official_id` | `string` | Unique official / referee identifier. |
| `official_uid` | `string` | ESPN's globally unique resource identifier for the official, read from the core-api items[] uid key; that payload never ships it, so the column is null for every published row. |
| `official_full_name` | `string` | ESPN's fullName for the official, falling back to displayName when fullName is absent; ESPN sometimes ships it with a middle initial or a doubled internal space, so it is not simply first plus last name. |
| `official_display_name` | `string` | ESPN's displayName for the official, which is identical to official_full_name in every published row of the released data. |
| `official_first_name` | `string` | The official's given name as ESPN splits it out separately from the full name, excluding any middle initial that appears in official_full_name. |
| `official_last_name` | `string` | The official's surname as ESPN splits it out; joined to official_first_name it reconstructs roughly 98 percent of official_full_name values, the rest differing by middle initials or spacing. |
| `official_order` | `number` | ESPN's 1-based sequence of the official within that game's crew listing, unique within a game and running 1 to 3 for the standard three-person crew. |
| `position_name` | `string` | Listed roster position ('Guard', 'Forward', 'Center'). |
| `position_display_name` | `string` | Position display name. |

## `loadWbbPlayerSeasonStats`

Release: [espn_womens_college_basketball_player_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_player_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_player_season_stats/player_season_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbPlayerSeasonStats({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_player_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbPlayerSeasonStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `athlete_id` | `string` | Unique athlete identifier (ESPN). |
| `athlete_display_name` | `string` | Athlete display name (full). |
| `athlete_first_name` | `string` | Player's given name as ESPN lists it (e.g., "Morgan"); null for a small share of rows. |
| `athlete_last_name` | `string` | Player's family name as ESPN lists it, including hyphenated forms (e.g., "Robinson-Nwagwu"); null for a small share of rows. |
| `athlete_position_abbreviation` | `string` | Athlete position abbreviation (G / F / C). |
| `athlete_jersey` | `string` | Athlete jersey number. |
| `team_id` | `string` | Unique team identifier. |
| `team_display_name` | `string` | Full team display name. |
| `category` | `string` | Category label. |
| `stat_label` | `string` | Short abbreviation ESPN uses for the statistic in table headers (e.g., "GP", "MIN", "PTS"). |
| `stat_name` | `string` | Internal stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_description` | `string` | ESPN's prose definition of the statistic named in stat_name, for example The average assists per game for avgAssists; combined made-attempted stats carry both definitions joined by a hyphen. |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadWbbRosters`

Release: [espn_womens_college_basketball_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_rosters/rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbRosters({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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

## `loadWbbShots`

Release: [espn_womens_college_basketball_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_shots/shots_{season}.parquet`

:::caution[Coverage]
Through 2013 ESPN records a missed shot with score_value 0, so filtering on score_value 2 or 3 keeps makes only (every season reads 100% shooting); take a miss's value from type_text there. From 2014 a miss carries 2 or 3, except some JumpShot rows of 2023 to 2025 that still read 0 or 1 and a few dozen Not Available rows a season from 2019.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbShots({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique game identifier. |
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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

## `loadWbbStandings`

Release: [espn_womens_college_basketball_standings](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_standings) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_standings/standings_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2001) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbStandings({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_standings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbStandingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `group_id` | `string` | ESPN group id. |
| `group_name` | `string` | Full name of the conference or division grouping the row belongs to (e.g., "Atlantic 10 Conference"). |
| `group_abbreviation` | `string` | Abbreviation of the conference grouping the team belongs to, as supplied by the provider (e.g., "aeast", "American", "a-sun"). Casing and punctuation are not consistent across groups. |
| `group_short_name` | `string` | Short display name of the conference or division grouping the row belongs to. |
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
| `stat_short_display_name` | `string` | Short display label for the standings stat (e.g., "OPP PPG", "GB"); null for some stats. |
| `stat_description` | `string` | ESPN's longer wording for the standings stat, for example Overall Record for the Team Season Record entry and Current Streak for Streak; null for stats ESPN ships without one, such as vs AP Top 25. |
| `stat_abbreviation` | `string` | ESPN's abbreviation for the standings stat, such as GB, OPP PPG or VS CONF; always populated and matching stat_short_display_name for about 90 percent of rows. |
| `stat_type` | `string` | Stat type code (e.g. "win", "loss"). |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadWbbTeamSeasonStats`

Release: [espn_womens_college_basketball_team_season_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_team_season_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_team_season_stats/team_season_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbTeamSeasonStats({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_team_season_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbTeamSeasonStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `team_id` | `string` | Unique team identifier. |
| `team_slug` | `string` | URL-safe team identifier (e.g. 'lasvegas-aces' / 'aces'). |
| `team_abbreviation` | `string` | Short team abbreviation (e.g. 'LAS'). |
| `team_display_name` | `string` | Full team display name. |
| `team_short_display_name` | `string` | Short team display name (e.g. 'Aces'). |
| `team_color` | `string` | Team primary color (hex without leading '#'). |
| `team_alternate_color` | `string` | Team alternate color (hex without leading '#'). |
| `team_logo` | `string` | Team logo image URL. |
| `category` | `string` | Category label. |
| `stat_label` | `string` | Short abbreviated label for the team statistic in each row, such as "RPG", "AST/TO", "PFPG" or "GP". |
| `stat_name` | `string` | Internal stat key. |
| `stat_display_name` | `string` | Stat display name. |
| `stat_description` | `string` | ESPN's prose definition of the team statistic named in stat_name, for example The average blocks per game for avgBlocks or the full sentence defining a blocked shot for blocks. |
| `display_value` | `string` | Display-formatted value. |
| `value` | `number` | Numeric or string value field. |

## `loadWbbPlayerCrosswalk`

Release: [wbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_crosswalk/wbb_player_crosswalk_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2007) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbPlayerCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_player_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbPlayerCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26), the year in the asset name. |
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
| `ncaa_player_id` | `string` | stats.ncaa.org player id for that season (string, the player_id of the load_ncaa_wbb_* releases), from the ncaa rows of load_wbb_player_aliases valid that season, preferring an id made on the row's ESPN team; null when no NCAA id matches or the match is ambiguous, and on every row of a season before 2010 (2009-10; season is the ending year). |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |
| `match_keys` | `string` | NA (reserved for future use). |

## `loadWbbScheduleCrosswalk`

Release: [wbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_crosswalk/wbb_schedule_crosswalk_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2021) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbScheduleCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_schedule_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbScheduleCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26), the year in the asset name. |
| `game_date` | `Date` | Game date (YYYY-MM-DD). |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `bart_muid` | `string` | Torvik muid (NA for espn-only rows). |
| `bart_team1` | `string` | Torvik team1 name (NA for espn-only rows). |
| `bart_team2` | `string` | Torvik team2 name (NA for espn-only rows). |
| `bart_winner` | `string` | Torvik winner name (NA for espn-only rows). |
| `fox_game_id` | `string` | Fox Sports game id (string), filled when the crosswalk is built with fox=True from Fox's per-date scoreboard, matched on the US-Eastern date and the two teams in either home/away order; null otherwise and where Fox lists no matching game. |
| `yahoo_game_id` | `string` | Yahoo Sports game id, ncaaw.g.\<YYYYMMDD US-Eastern date\>\<home Yahoo team id, 4 digits\>, filled when built with yahoo=True and checked against the ids Yahoo lists, so a neutral-site game carries the side Yahoo calls home; null otherwise and where Yahoo lists no such game (a non-Division-I home team). |
| `ncaa_contest_id` | `string` | stats.ncaa.org contest id (string, the contest_id of the load_ncaa_wbb_* releases), matched on the game date and the two teams' ESPN ids through the NCAA team crosswalk, then on one team's only game that day; null when no stats.ncaa.org game matches uniquely (a non-Division-I opponent), and on every row of a season before 2010 (2009-10, the first stats.ncaa.org season; season is the ending year). |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |
| `match_confidence` | `number` | Jaro-Winkler score or 1 for exact (NA if none). |

## `loadWbbTeamCrosswalk`

Release: [wbb_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_crosswalk/wbb_team_crosswalk_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2002) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbTeamCrosswalk({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_team_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbTeamCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `espn_team_id` | `string` | ESPN team id (canonical key). |
| `espn_abbreviation` | `string` | ESPN abbreviation. |
| `espn_display_name` | `string` | ESPN display name (school + mascot). |
| `espn_short_name` | `string` | ESPN short name. |
| `espn_location` | `string` | ESPN school/location only. |
| `espn_mascot` | `string` | ESPN team mascot/nickname. |
| `espn_conference` | `string` | ESPN conference name. |
| `fox_team_id` | `string` | Fox Bifrost team id (NA if unmatched). |
| `fox_team_name` | `string` | Fox team name (NA if unmatched). |
| `fox_section` | `string` | Fox conference/section label (NA if unmatched). |
| `bart_team` | `string` | Torvik team name (NA if unmatched). |
| `bart_conf` | `string` | Torvik conference abbreviation (NA if unmatched). |
| `yahoo_team_id` | `string` | Dotted Yahoo Sports team id (e.g. 'ncaab.t.173'), filled when built with yahoo=True from Yahoo's team listing joined on full name, short name, then nickname; null otherwise and where no Yahoo team matched. |
| `yahoo_team_name` | `string` | Yahoo Sports full team name for yahoo_team_id; null when yahoo_team_id is. |
| `fox_match_confidence` | `number` | 1 for matched, NA for unmatched. |
| `bart_match_confidence` | `number` | 1 for matched, NA for unmatched. |
| `match_method` | `string` | Combination of matched sources, e.g. "fox+bart" / "fox_only" / "bart_only" / "espn_only". |

## `loadWbbPlayerCore`

Release: [espn_womens_college_basketball_player_core](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_womens_college_basketball_player_core) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_womens_college_basketball_player_core/player_core_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2004) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbPlayerCore({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_player_core(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbPlayerCoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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
| `birth_country` | `string` | Country of the player's birthplace as listed on the athlete profile (e.g., "USA", "Puerto Rico", "Brazil"); null when not recorded. |
| `jersey` | `string` | Jersey number worn by the player. |
| `position_id` | `string` | Unique position identifier. |
| `position_name` | `string` | Listed roster position ('Guard', 'Forward', 'Center'). |
| `position_abbreviation` | `string` | Position abbreviation ('G' / 'F' / 'C'). |
| `position_display_name` | `string` | Position display name. |
| `college_id` | `string` | Unique identifier for college. |
| `current_team_id` | `string` | ESPN team identifier of the team the player is currently associated with (e.g., 2069). |
| `headshot_href` | `string` | Headshot image URL. |
| `experience_years` | `number` | Experience years. |
| `status_id` | `string` | Status identifier. |
| `status_name` | `string` | Status label. |
| `status_type` | `string` | Status type. |
| `draft_year` | `number` | Draft year (4-digit). |
| `draft_round` | `number` | Round of the draft selection. |
| `draft_selection` | `number` | Draft selection. |
| `active` | `boolean` | TRUE if the row represents an active record (player / team / season). |

## `loadNcaaWbbRapm`

Release: [ncaa_wbb_rapm](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_rapm) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_rapm/ncaa_wbb_rapm_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2011) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbRapm({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_rapm(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbRapmRow` (exported from the package root).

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

## `loadNcaaWbbPbp`

Release: [ncaa_wbb_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_pbp/ncaa_wbb_pbp_{season}.parquet`

:::caution[Coverage]
stats.ncaa.org did not number free throws ("1 of 2") before 2018-19: none are numbered through 2018, about 29% in 2019 and 57% to 65% since. In the 2010 file event_type holds the whole sentence on most rows and poss_num is wrong, because it was built by an older parser; leave that season out until it is rebuilt.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbPbp({ seasons: 2024, columns: ['game_date', 'home', 'away', 'period', 'event_type', 'shot_value'] });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `home` | `string` | Home. |
| `away` | `string` | Away record. |
| `period` | `number \| bigint` | Period of the game (1-4 quarters; 5+ for OT). |
| `clock` | `string` | Game clock value. |
| `game_time` | `string` | Game start time. |
| `game_seconds` | `number \| bigint` | Seconds of game time elapsed since the opening tip when the event occurred, counting up across periods. |
| `home_score` | `number \| bigint` | Home team score at the time of the play. |
| `away_score` | `number \| bigint` | Away team score at the time of the play. |
| `event_team` | `string` | Name of the team credited with the event, such as South Carolina. |
| `event_description` | `string` | Play-by-play text of the event, giving the player or team, the action and any details, such as Jennifer Aadland, 3pt jumpshot missed. |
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
| `is_fastbreak` | `boolean` | Flag marking the shot as a fast-break attempt, from the stats.ncaa.org play text. |
| `is_from_turnover` | `boolean` | Flag marking an attempt generated off an opponent turnover. |
| `is_paint` | `boolean` | Flag marking the shot as attempted in the paint. |
| `is_second_chance` | `boolean` | Flag marking a second-chance attempt following an offensive rebound. |
| `assist_player` | `string` | Name of the player credited with the assist on a made shot, when present. |
| `ft_number` | `number \| bigint` | Which free throw of the trip this attempt is (1 of 2, 2 of 2, etc.). |
| `ft_attempts` | `number \| bigint` | Total free throws in the trip this attempt belongs to. |
| `foul_class` | `string` | Parsed category of the foul event (e.g. personal, offensive). |
| `is_shooting_foul` | `boolean` | Flag marking the foul as a shooting foul. |
| `is_looseball_foul` | `boolean` | Flag marking the foul as a loose-ball foul. |
| `is_one_and_one` | `boolean` | Flag marking a bonus one-and-one free-throw trip. |
| `is_flagrant` | `boolean` | Flag marking the foul as flagrant. |
| `foul_tech_class` | `string` | Parsed technical-foul class for technical foul events, when present. |
| `ft_awarded` | `number \| bigint` | Number of free throws awarded by the foul. |
| `turnover_type` | `string` | Parsed turnover subtype (e.g. lost ball, bad pass, travel). |
| `is_team_turnover` | `boolean` | Flag marking a turnover charged to the team rather than an individual player. |
| `timeout_type` | `string` | Type of timeout called (e.g. full, 30-second, media). |
| `challenge_outcome` | `string` | Outcome of a coach's challenge or video-review event, when present. |
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |

## `loadNcaaWbbSchedule`

Release: [ncaa_wbb_schedule](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_schedule) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_schedule/ncaa_wbb_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbSchedule({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbScheduleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | NCAA contest identifier for the game, stored as a numeric string (e.g., "3728200"). |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `home` | `string` | Home. |
| `away` | `string` | Away record. |
| `home_score` | `number \| bigint` | Home team score at the time of the play. |
| `away_score` | `number \| bigint` | Away team score at the time of the play. |
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |

## `loadNcaaWbbPlayerBox`

Release: [ncaa_wbb_player_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_player_box) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_player_box/ncaa_wbb_player_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbPlayerBox({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_player_box(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbPlayerBoxRow` (exported from the package root).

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
| `contest_id` | `string` | stats.ncaa.org contest (game) identifier for the game the box-score row belongs to, stored as a numeric string (e.g., "3728200"). |
| `home_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the home team. |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the away team. |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `team_ncaa_team_id` | `string` | stats.ncaa.org team identifier of the player's team. |
| `team_espn_team_id` | `string` | ESPN team identifier of the player's team, via the NCAA-to-ESPN crosswalk. |
| `player_id` | `string` | Unique player identifier. |
| `clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) player name used to join across the NCAA datasets. |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |

## `loadNcaaWbbTeamBox`

Release: [ncaa_wbb_team_box](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_team_box) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_team_box/ncaa_wbb_team_box_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbTeamBox({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_team_box(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbTeamBoxRow` (exported from the package root).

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
| `contest_id` | `string` | stats.ncaa.org contest (game) identifier for the game, stored as a numeric string (e.g., "3728200"). |
| `home_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the home team. |
| `home_espn_team_id` | `string` | ESPN home team id (NA for bart-only rows). |
| `away_ncaa_team_id` | `string` | stats.ncaa.org team identifier for the away team. |
| `away_espn_team_id` | `string` | ESPN away team id (NA for bart-only rows). |
| `team_ncaa_team_id` | `string` | stats.ncaa.org team identifier of the team the row belongs to. |
| `team_espn_team_id` | `string` | ESPN team identifier of the team, via the NCAA-to-ESPN crosswalk. |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |

## `loadNcaaWbbRosters`

Release: [ncaa_wbb_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_rosters/ncaa_wbb_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `team` | `string` | Team-side label or team identifier. |
| `player` | `string` | Player name. |
| `games` | `number \| bigint` | Games played. |

## `loadNcaaWbbTeamRosters`

Release: [ncaa_wbb_team_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_team_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_team_rosters/ncaa_wbb_team_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbTeamRosters({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_team_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbTeamRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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
| `high_school` | `string` | Name of the high school or secondary school the player attended, as listed on the roster. For international players this can be a foreign school. |
| `gp` | `string` | Games played. |
| `gs` | `string` | Games started. |

## `loadNcaaWbbTeamIds`

Release: [ncaa_wbb_team_ids](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_team_ids) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_team_ids/ncaa_wbb_team_ids_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbTeamIds({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_team_ids(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbTeamIdsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team` | `string` | Team-side label or team identifier. |
| `conference` | `string` | Filter players or teams by conference. |
| `id` | `string` | Unique play identification number |
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |

## `loadNcaaWbbPossessions`

Release: [ncaa_wbb_possessions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_possessions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_possessions/ncaa_wbb_possessions_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbPossessions({ seasons: 2024, columns: ['game_date', 'home', 'away', 'poss_num', 'poss_team'] });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_possessions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbPossessionsRow` (exported from the package root).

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
| `contest_id` | `string` | stats.ncaa.org contest (game) identifier for the game the possession belongs to, stored as a numeric string (e.g., "3728200"). |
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
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |

## `loadNcaaWbbLineups`

Release: [ncaa_wbb_lineups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_lineups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_lineups/ncaa_wbb_lineups_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbLineups({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_lineups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbLineupsRow` (exported from the package root).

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
| `contest_id` | `string` | Identifier of the game (contest) the lineup stint belongs to, stored as a numeric string (e.g., "3728200"). |
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |

## `loadNcaaWbbMatchupStints`

Release: [ncaa_wbb_matchup_stints](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_matchup_stints) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_matchup_stints/ncaa_wbb_matchup_stints_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbMatchupStints({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_matchup_stints(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbMatchupStintsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | NCAA contest identifier for the game the stint belongs to, stored as a numeric string (e.g., "3728200"). |
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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

## `loadNcaaWbbMetricCurves`

Release: [ncaa_wbb_metric_curves](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_metric_curves) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_metric_curves/metric_curves_{season}.parquet`

:::caution[Coverage]
Field-goal percentage by shot distance in women's college basketball: one row per (league, team or player; distance bucket), built by sportsdataverse.analytics.metric_curves.metric_curves from the stats.ncaa.org shot charts (load_ncaa_wbb_shots). A team row's entity_id and a player row's team_id are ESPN team ids. A player row's entity_id is the stats.ncaa.org player id, which is new every season: ncaa_player_id in load_wbb_player_crosswalk maps it to ESPN. All ids are cast to Int64. Season is the ending year, so 2026 is 2025-26.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2019) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbMetricCurves({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_metric_curves(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbMetricCurvesRow` (exported from the package root).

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

## `loadNcaaWbbShots`

Release: [ncaa_wbb_shots](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_shots) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_shots/ncaa_wbb_shots_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2019) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbShots({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_shots(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbShotsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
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
| `source` | `string` | Provider tag naming where the shot record came from (e.g., "ncaa" for stats.ncaa.org shot charts). |
| `contest_id` | `string` | stats.ncaa.org contest (game) identifier the shot belongs to, stored as a numeric string (e.g., "3728200"). |
| `ncaa_team_id` | `string` | stats.ncaa.org team identifier of the shooting team. |
| `espn_team_id` | `string` | ESPN team id (canonical key). |
| `shooter_player_id` | `string` | stats.ncaa.org player identifier of the shooter. |
| `shooter_clean_name` | `string` | Normalized (diacritics- and punctuation-cleaned) name of the shooter. |
| `espn_game_id` | `string` | ESPN game id (NA for bart-only rows). |

## `loadNcaaWbbRapmWithinTeam`

Release: [ncaa_wbb_rapm_within_team](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_wbb_rapm_within_team) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_wbb_rapm_within_team/ncaa_wbb_rapm_within_team_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadNcaaWbbRapmWithinTeam({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_ncaa_wbb_rapm_within_team(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaWbbRapmWithinTeamRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team` | `string` | Team-side label or team identifier. |
| `player_code` | `string` | Short unique-within-team player code generated from the player's name (hoop-explorer convention). |
| `rapm_off` | `number` | Ridge-regressed offensive RAPM per 100 possessions, estimated relative to the player's own teammates. |
| `rapm_def` | `number` | Ridge-regressed defensive RAPM per 100 possessions relative to teammates; positive means good defense. |
| `team_off_poss` | `number` | Team offensive possessions underlying the within-team fit. |
| `num_players` | `number \| bigint` | Number of players in the team's RAPM design matrix. |
| `rapm_net` | `number` | Net RAPM — the sum of the offensive and defensive components, per 100 possessions. |
| `season` | `number` | Season as its 4-digit ending year (integer; 2026 = 2025-26). A 'YYYY-YY' string is not accepted. |
| `player_id` | `string` | Unique player identifier. |
| `team_id` | `string` | Unique team identifier. |
| `person_id` | `string` | Unique player identifier (V3 endpoints). |

## `loadWbbGroups`

Release: [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_groups/wbb_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. wbb:big-east) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbGroups();
// snake_case alias (py/R parity): sdv.wbb.load_wbb_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wbb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (ENDING year: 2025 = the 2024-25 season). |
| `last_season` | `number` | Last season in which the group had at least one member (ENDING year: 2025 = the 2024-25 season). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadWbbGroupSeasons`

Release: [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_groups/wbb_group_seasons.parquet`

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
const rows = await sdv.wbb.loadWbbGroupSeasons();
// snake_case alias (py/R parity): sdv.wbb.load_wbb_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wbb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (ENDING year: 2025 = the 2024-25 season). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadWbbGroupAliases`

Release: [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_groups/wbb_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (espn, ncaa, sdv) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbGroupAliases();
// snake_case alias (py/R parity): sdv.wbb.load_wbb_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wbb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: espn, ncaa, sdv); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (ENDING year: 2025 = the 2024-25 season); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (ENDING year: 2025 = the 2024-25 season); null = unbounded (still in use). |

## `loadWbbTeamGroupSeasons`

Release: [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_groups/wbb_team_group_seasons_{season}.parquet`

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
const rows = await sdv.wbb.loadWbbTeamGroupSeasons({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.wbb.load_wbb_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wbb"); the prefix of every group_id in it. |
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

## `loadWbbTeamAliases`

Release: [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_groups/wbb_team_aliases.parquet`

:::caution[Coverage]
One season-less file: every id and name another source (fox, ncaa, on3, sports247, torvik, yahoo) uses for a team, keyed on the ESPN team id (team_id, a string; team_id_source = espn), with the seasons the source shows it on that team (valid_from / valid_to, inclusive; both null for an undated curated map). id_kind says whether source_id is the source's id for this sport's team or one id for every sport of a school; a name-only row has a null source_id. A source id means something only within its source (Fox 25 is not ESPN 25), so filter on source before joining on source_id. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbTeamAliases();
// snake_case alias (py/R parity): sdv.wbb.load_wbb_team_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbTeamAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wbb"). |
| `team_id` | `string` | ESPN team id the alias points to, as a string (e.g. "150"); the same id as team_id in load_wbb_team_group_seasons. Join on it to reach ESPN team data. |
| `team_id_source` | `string` | Id space of team_id; always "espn" in this table. |
| `source` | `string` | Provider that uses this id or name (in this table: fox, ncaa, on3, sports247, torvik, yahoo). "sports247" is 247Sports. |
| `source_id` | `string` | The source's own id for the team (e.g. Fox 25, Yahoo nba.t.1); null for a name-only row. It means something only within its source (Fox 25 is Ohio State, ESPN 25 is California), so filter on source first. |
| `id_kind` | `string` | "team" when source_id is the source's id for this sport's team, or "school" when it is one id for every sport of a school (the stats.ncaa.org org id, 247Sports institutionKey, On3 orgKey). |
| `name_kind` | `string` | Kind of label in value: "name" or "abbreviation"; null when the row carries only an id. An id with both a name and an abbreviation is two rows. |
| `value` | `string` | The source's own spelling of the team name or abbreviation; null when the row carries only an id. |
| `valid_from` | `number` | First season the source shows this id or name on the team, inclusive (ENDING year: 2025 = the 2024-25 season); null, with valid_to, for an undated curated map. |
| `valid_to` | `number` | Last season the source shows this id or name on the team, inclusive (ENDING year: 2025 = the 2024-25 season); null, with valid_from, for an undated curated map. A gap in the source splits the window into two rows. |
| `match_method` | `string` | How the row was tied to the ESPN team: "deterministic" (a formula or shared key, e.g. Yahoo \{league\}.t.\{espn id\}; CFBD ids are ESPN ids), "crosswalk" (carried from a published crosswalk leg), "curated" (a cited map), or for a hand-captured team directory row "alias", "exact_name" (normalized name) or "dict" (curated name dictionary). |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadWbbPlayerAliases`

Release: [wbb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/wbb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/wbb_groups/wbb_player_aliases.parquet`

:::caution[Coverage]
One season-less file: every player id another source (fox, ncaa) uses for an ESPN athlete (athlete_id, a string; athlete_id_source = espn), with the ESPN team the match was made on (team_id) and the seasons it held (valid_from / valid_to, inclusive). match_method and match_confidence carry the matching leg's own method and score. Filter on source before joining on source_player_id. stats.ncaa.org roster ids (source ncaa) are new every season. Seasons are the ENDING year (2025 = the 2024-25 season).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.wbb.loadWbbPlayerAliases();
// snake_case alias (py/R parity): sdv.wbb.load_wbb_player_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadWbbPlayerAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("wbb"). |
| `athlete_id` | `string` | ESPN athlete id the provider id points to, as a string (e.g. "4433134"). Join on it to reach ESPN player data; the ESPN player loaders (load_wbb_player_core and its siblings) carry it as Int32, so cast first with pl.col("athlete_id").cast(pl.Int32). |
| `athlete_id_source` | `string` | Id space of athlete_id; always "espn" in this table. |
| `source` | `string` | Provider whose player id this is (in this table: fox, ncaa). |
| `source_player_id` | `string` | The source's own player id (e.g. Fox 76284). It means something only within its source, so filter on source first. stats.ncaa.org roster ids (source ncaa) are new every season. |
| `team_id` | `string` | ESPN team id (a string) the athlete was on in these seasons: the team block the match was made in, an ESPN team-season of load_wbb_team_group_seasons. |
| `source_team_id` | `string` | The source's own team id when the matching leg gives one (the season's stats.ncaa.org team id; the Fox / Yahoo / CBS team for the NFL); null otherwise. |
| `valid_from` | `number` | First season the id is on that team, inclusive (ENDING year: 2025 = the 2024-25 season). |
| `valid_to` | `number` | Last season the id is on that team, inclusive (ENDING year: 2025 = the 2024-25 season). A gap or a change of match method splits the window into two rows. |
| `match_method` | `string` | The matching leg's own method (exact_name, fuzzy_jw, the NCAA tiers name_jersey / name / last_jersey / jaro_winkler, CFB rosters name); crosswalk for a leg that names none; propagated when a pair matched in another season was carried to this provider id; override for a hand-verified override. |
| `match_confidence` | `number` | The leg's own match confidence where it gives one (the lowest in the window); the NCAA tiers score 1.0 / 0.95 / 0.9 / 0.85; null otherwise. |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
