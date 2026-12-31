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


# `sdv.mlb` — dataset loaders

80 loaders reading the published sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadMlbRe24Matrix`](#loadmlbre24matrix) | [mlb_game_state](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_game_state) | 2015+ |
| [`loadMlbWeTable`](#loadmlbwetable) | [mlb_game_state](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_game_state) | 2015+ |
| [`loadMlbWpa`](#loadmlbwpa) | [mlb_game_state](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_game_state) | 2015+ |
| [`loadMlbLeverageIndex`](#loadmlbleverageindex) | [mlb_game_state](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_game_state) | 2015+ |
| [`loadMlbPbp`](#loadmlbpbp) | [mlb_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pbp) | 1988+ |
| [`loadMlbPitches`](#loadmlbpitches) | [mlb_pitches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pitches) | 1988+ |
| [`loadMlbOfficials`](#loadmlbofficials) | [mlb_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_officials) | 1988+ |
| [`loadMlbRunners`](#loadmlbrunners) | [mlb_runners](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_runners) | 1988+ |
| [`loadMlbStatcast`](#loadmlbstatcast) | [mlb_statcast](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_statcast) | 2015+ |
| [`loadMlbSchedule`](#loadmlbschedule) | [mlb_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_schedules) | 1988+ |
| [`loadMlbExpectedStats`](#loadmlbexpectedstats) | [mlb_hitting_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_hitting_models) | 2015+ |
| [`loadMlbExpectedHr`](#loadmlbexpectedhr) | [mlb_hitting_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_hitting_models) | 2015+ |
| [`loadMlbBatterProjection`](#loadmlbbatterprojection) | [mlb_hitting_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_hitting_models) | 2016+ |
| [`loadMlbOaa`](#loadmlboaa) | [mlb_fielding_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_fielding_models) | 2015+ |
| [`loadMlbOaaDirection`](#loadmlboaadirection) | [mlb_fielding_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_fielding_models) | 2015+ |
| [`loadMlbCatcherFraming`](#loadmlbcatcherframing) | [mlb_fielding_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_fielding_models) | 2015+ |
| [`loadMlbXera`](#loadmlbxera) | [mlb_pitching_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pitching_models) | 2015+ |
| [`loadMlbStuffPlus`](#loadmlbstuffplus) | [mlb_pitching_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pitching_models) | 2015+ |
| [`loadMlbCommandPlus`](#loadmlbcommandplus) | [mlb_pitching_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pitching_models) | 2015+ |
| [`loadNcaaBaseballPbp`](#loadncaabaseballpbp) | [ncaa_baseball_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_pbp) | 2012+ |
| [`loadNcaaBaseballSchedule`](#loadncaabaseballschedule) | [ncaa_baseball_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_schedules) | 2011+ |
| [`loadNcaaBaseballTeams`](#loadncaabaseballteams) | [ncaa_baseball_teams](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_teams) | 2011+ |
| [`loadNcaaBaseballRosters`](#loadncaabaseballrosters) | [ncaa_baseball_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_rosters) | 2011+ |
| [`loadNcaaBaseballLinescore`](#loadncaabaseballlinescore) | [ncaa_baseball_linescore](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_linescore) | 2012+ |
| [`loadNcaaBaseballTeamStats`](#loadncaabaseballteamstats) | [ncaa_baseball_team_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_team_stats) | 2012+ |
| [`loadNcaaBaseballPlayerStats`](#loadncaabaseballplayerstats) | [ncaa_baseball_player_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_player_stats) | 2012+ |
| [`loadNcaaBaseballPlayerBattingFromPbp`](#loadncaabaseballplayerbattingfrompbp) | [ncaa_baseball_player_batting_from_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_player_batting_from_pbp) | 2013+ |
| [`loadNcaaBaseballSituationalStats`](#loadncaabaseballsituationalstats) | [ncaa_baseball_situational_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_situational_stats) | 2012+ |
| [`loadNcaaBaseballGames`](#loadncaabaseballgames) | [ncaa_baseball_games](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_games) | 2012+ |
| [`loadMlbGroups`](#loadmlbgroups) | [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) | one asset |
| [`loadMlbGroupSeasons`](#loadmlbgroupseasons) | [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) | one asset |
| [`loadMlbGroupAliases`](#loadmlbgroupaliases) | [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) | one asset |
| [`loadMlbTeamGroupSeasons`](#loadmlbteamgroupseasons) | [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) | 1901+ |
| [`loadNcaaBaseballGroups`](#loadncaabaseballgroups) | [ncaa_baseball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_groups) | one asset |
| [`loadNcaaBaseballGroupSeasons`](#loadncaabaseballgroupseasons) | [ncaa_baseball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_groups) | one asset |
| [`loadNcaaBaseballGroupAliases`](#loadncaabaseballgroupaliases) | [ncaa_baseball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_groups) | one asset |
| [`loadNcaaBaseballTeamGroupSeasons`](#loadncaabaseballteamgroupseasons) | [ncaa_baseball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_groups) | 2010+ |
| [`loadMlbTeamAliases`](#loadmlbteamaliases) | [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) | one asset |
| [`loadMlbParkDimensions`](#loadmlbparkdimensions) | [mlb_parks](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_parks) | one asset |
| [`loadMlbParkOutlines`](#loadmlbparkoutlines) | [mlb_parks](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_parks) | one asset |
| [`loadMlbDepthCharts`](#loadmlbdepthcharts) | [espn_mlb_depthcharts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_depthcharts) | 2026+ |
| [`loadNcaaSoftballEspnTeamCrosswalk`](#loadncaasoftballespnteamcrosswalk) | [ncaa_softball_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_crosswalk) | one asset |
| [`loadNcaaSoftballEspnSchools`](#loadncaasoftballespnschools) | [ncaa_softball_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_crosswalk) | one asset |
| [`loadMlbLahmanPeople`](#loadmlblahmanpeople) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanTeams`](#loadmlblahmanteams) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanTeamsFranchises`](#loadmlblahmanteamsfranchises) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanTeamsHalf`](#loadmlblahmanteamshalf) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanParks`](#loadmlblahmanparks) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanHomeGames`](#loadmlblahmanhomegames) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanBatting`](#loadmlblahmanbatting) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanPitching`](#loadmlblahmanpitching) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanFielding`](#loadmlblahmanfielding) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanFieldingOf`](#loadmlblahmanfieldingof) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanFieldingOfSplit`](#loadmlblahmanfieldingofsplit) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanAppearances`](#loadmlblahmanappearances) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanManagers`](#loadmlblahmanmanagers) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanManagersHalf`](#loadmlblahmanmanagershalf) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanBattingPost`](#loadmlblahmanbattingpost) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanPitchingPost`](#loadmlblahmanpitchingpost) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanFieldingPost`](#loadmlblahmanfieldingpost) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanSeriesPost`](#loadmlblahmanseriespost) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanAllStar`](#loadmlblahmanallstar) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanAwardsPlayers`](#loadmlblahmanawardsplayers) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanAwardsManagers`](#loadmlblahmanawardsmanagers) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanAwardsSharePlayers`](#loadmlblahmanawardsshareplayers) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanAwardsShareManagers`](#loadmlblahmanawardssharemanagers) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanHallOfFame`](#loadmlblahmanhalloffame) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanCollegePlaying`](#loadmlblahmancollegeplaying) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanSchools`](#loadmlblahmanschools) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadMlbLahmanSalaries`](#loadmlblahmansalaries) | [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) | one asset |
| [`loadNcaaSoftballGroups`](#loadncaasoftballgroups) | [ncaa_softball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_groups) | one asset |
| [`loadNcaaSoftballGroupSeasons`](#loadncaasoftballgroupseasons) | [ncaa_softball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_groups) | one asset |
| [`loadNcaaSoftballGroupAliases`](#loadncaasoftballgroupaliases) | [ncaa_softball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_groups) | one asset |
| [`loadNcaaSoftballTeamGroupSeasons`](#loadncaasoftballteamgroupseasons) | [ncaa_softball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_groups) | 1982+ |
| [`loadMlbCoaches`](#loadmlbcoaches) | [espn_mlb_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_coaches) | 2026+ |
| [`loadMlbFutures`](#loadmlbfutures) | [espn_mlb_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_futures) | 2026+ |
| [`loadMlbInjuries`](#loadmlbinjuries) | [espn_mlb_injuries](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_injuries) | 2026+ |
| [`loadMlbTransactions`](#loadmlbtransactions) | [espn_mlb_transactions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_transactions) | 2026+ |
| [`loadNcaaBaseballEspnTeamCrosswalk`](#loadncaabaseballespnteamcrosswalk) | [ncaa_baseball_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_crosswalk) | one asset |
| [`loadNcaaBaseballEspnSchools`](#loadncaabaseballespnschools) | [ncaa_baseball_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_crosswalk) | one asset |

## `loadMlbRe24Matrix`

Release: [mlb_game_state](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_game_state) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_game_state/mlb_re24_matrix_{season}.parquet`

:::caution[Coverage]
One row per base-out state with at least one eligible plate appearance (the bottom of the 9th and later are excluded); every published season has all 24. A state with none would have no row, never a 0: joining plays onto it leaves re null, and sdv-py treats an unseen state as missing (run_value returns NaN).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbRe24Matrix({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_re24_matrix(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbRe24MatrixRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `base_state` | `string` | Three-character pre-play base occupancy where each slot carries its base number when occupied and an underscore when empty, so ___ is bases empty and 123 is bases loaded. |
| `outs` | `number \| bigint` | Outs in the inning after the play. |
| `re` | `number` | Mean runs the batting team went on to score from this base-out state through the end of the half-inning, with bottom-of-the-9th-and-later halves excluded to avoid walk-off selection bias. |
| `n` | `number` | Plate appearances observed starting in this base-out state, the sample size behind re. |
| `season` | `number \| bigint` | Season year. |

## `loadMlbWeTable`

Release: [mlb_game_state](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_game_state) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_game_state/mlb_we_table_{season}.parquet`

:::caution[Coverage]
One row per observed state bucket (inning, half, base state, outs, score difference clipped to +-6, scheduled innings); a bucket no plate appearance reached has no row (2026: 5,194 of 6,240). inning_capped 10 holds every inning past the scheduled ones, and the seven-inning doubleheader games of 2020 and 2021 have rows of their own. In files from before the December 2026 rebuild inning_capped stops at 9, which mixes the 9th with extra innings, and there is no scheduled_innings: download them again. sdv-py's WE lookup (mlb_win_expectancy, leverage_index) scores a bucket missing from the table it is given with a logistic prior in the score difference, not null.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbWeTable({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_we_table(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbWeTableRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `inning_capped` | `number \| bigint` | Inning number, with every inning past the scheduled ones as 10. Until December 2026 it stopped at 9 and mixed the ninth with extra innings. |
| `half` | `string` | Half of the inning in which the plate appearance occurred, either "top" (away team batting) or "bottom" (home team batting). |
| `base_state` | `string` | Three-character pre-play base occupancy where each slot carries its base number when occupied and an underscore when empty, so ___ is bases empty and 123 is bases loaded. |
| `outs_start` | `number \| bigint` | Outs already recorded when the plate appearance began, normally 0 through 2, though a handful of published rows carry a stale 3 that the RE24 matrix filters out but this table does not. |
| `score_diff_bucket` | `number \| bigint` | Home score minus away score before the play, clipped to the range -6 through +6 so blowouts collapse into the end buckets. |
| `scheduled_innings` | `number \| bigint` | Innings the game was scheduled for: 7 for most doubleheader games of 2020 and 2021, otherwise 9. |
| `home_win_exp` | `number` | Home team win expectancy before the play. |
| `n` | `number` | Plate appearances observed in this state bucket, the sample size behind the Laplace-smoothed home_win_exp. |
| `thin` | `boolean` | Whether the win-expectancy cell was estimated from a thin sample of historical games. |
| `season` | `number \| bigint` | Season year. |

## `loadMlbWpa`

Release: [mlb_game_state](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_game_state) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_game_state/mlb_wpa_{season}.parquet`

:::caution[Coverage]
One row per plate appearance, each value on its own play, for the regular season and the postseason: join load_mlb_pbp's game_type to tell them apart. Files downloaded before December 27, 2026 hold the regular season only. Files downloaded before December 23, 2026 were wrong: each value sat one plate appearance late, with an extra closing row per game, so download them again (a cached copy too). game_id is text here and is the game_pk of the other MLB tables: cast it to Int64 before joining them.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbWpa({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_wpa(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbWpaRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Unique ESPN game/event identifier. |
| `at_bat_index` | `number \| bigint` | Zero-based index of the at-bat within the game. |
| `wpa` | `number` | Change in the home team's win expectancy (e.g., 0.0216). In files published up to December 2026 the value belongs to the plate appearance before the row it sits on; rebuilt files carry it on its own plate appearance. |
| `season` | `number \| bigint` | Season year. |

## `loadMlbLeverageIndex`

Release: [mlb_game_state](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_game_state) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_game_state/mlb_leverage_index_{season}.parquet`

:::caution[Coverage]
Published 2015-2026, one row per load_mlb_we_table state bucket; from 2020 on extra half-innings open with the automatic runner on 2nd. Each PA's swing is the WE change it causes, with WE read from one table pooled over the 2015-2026 regular seasons (extra innings over the seasons with the same rule for them) and averaged over the season's own PAs. A seven-inning game is read as the nine-inning one with as many innings left.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLeverageIndex({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_leverage_index(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLeverageIndexRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `inning_capped` | `number \| bigint` | Inning number, with every inning past the scheduled ones as 10, the same buckets as load_mlb_we_table. |
| `half` | `string` | Half-inning, top (away team batting) or bottom (home team batting). |
| `base_state` | `string` | Three-character pre-play base occupancy where each slot carries its base number when occupied and an underscore when empty, so ___ is bases empty and _2_ is a runner on second only. |
| `outs_start` | `number \| bigint` | Outs already recorded when the plate appearance began (0-2). |
| `score_diff_bucket` | `number \| bigint` | Home score minus away score before the play, clipped to the range -6 through +6. |
| `scheduled_innings` | `number \| bigint` | Innings the game was scheduled for: 7 for most doubleheader games of 2020 and 2021, otherwise 9. |
| `leverage_index` | `number` | Expected absolute change in home win expectancy that a plate appearance starting in this state causes (WE read from one table pooled over the 2015-2026 regular seasons; the game's result after its last PA), divided by the season's plate-appearance-weighted average of that quantity, so 1.0 is an average situation and 2.0 twice as pivotal. |
| `n` | `number` | Plate appearances observed in this state bucket that season, the sample behind leverage_index. |
| `thin` | `boolean` | True when n is below 50, a small-sample flag; larger buckets also vary noticeably from one season to the next. |
| `season` | `number \| bigint` | MLB season (calendar year). |

## `loadMlbPbp`

Release: [mlb_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_pbp/mlb_pbp_{season}.parquet`

:::caution[Coverage]
The JS loader returns the release as published; sdv-py also post-processes it in Python (`_attach_game_type`).
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1988) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbPbp({ seasons: 2024, columns: ['game_pk', 'inning', 'event_type', 'description'] });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_pk` | `string` | statsapi game identifier; the join key to every other MLB release. |
| `at_bat_index` | `number \| bigint` | Zero-based index of the plate appearance within the game; joins to mlb_pitches and mlb_runners. |
| `inning` | `number \| bigint` | Inning number, counting from 1; extra innings continue the sequence. |
| `half_inning` | `string` | `top` or `bottom`. |
| `batter_id` | `string` | statsapi person id of the batter. |
| `pitcher_id` | `string` | statsapi person id of the pitcher. |
| `event_type` | `string` | Machine-readable plate-appearance outcome (e.g. `single`, `strikeout`, `field_out`). |
| `event` | `string` | Human-readable outcome of the plate appearance. |
| `description` | `string` | Narrative text for the plate appearance. |
| `rbi` | `number \| bigint` | Runs batted in credited to this plate appearance. |
| `away_score` | `number \| bigint` | Away score AFTER the plate appearance. |
| `home_score` | `number \| bigint` | Home score AFTER the plate appearance. |
| `is_scoring_play` | `boolean` | Whether the plate appearance scored a run. |
| `outs` | `number \| bigint` | Outs recorded after the plate appearance. |
| `start_time` | `string` | UTC timestamp when the plate appearance began; null in older seasons. |
| `end_time` | `string` | UTC timestamp when the plate appearance ended; null in older seasons. |
| `post_on_first_id` | `string` | Person id on first base after the plate appearance; null when unoccupied. |
| `post_on_second_id` | `string` | Person id on second base after the plate appearance; null when unoccupied. |
| `post_on_third_id` | `string` | Person id on third base after the plate appearance; null when unoccupied. |
| `game_type` | `string` | JS omits this property if the Parquet file lacks the column. Reading it then returns `undefined`. statsapi game-type code (`R` regular season, `F` wild card, `D` division series, `L` league championship series, `W` World Series). |

## `loadMlbPitches`

Release: [mlb_pitches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pitches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_pitches/mlb_pitches_{season}.parquet`

:::caution[Coverage]
Some games of 1988-1999 have made-up pitches from MLB's own feed: one for a ball in play, three swinging strikes for a strikeout, four balls for a walk. In about 1,080 games nearly every plate appearance is like that, and about 270 more (mostly 1999) have a long stretch of it or extra innings like that. is_placeholder marks them: leave those rows out of pitch counts. It is a SportsDataverse rule, not an MLB field, and False means the rule did not find the pitch, not that the pitch is real. No pitch from 2000 on is marked.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1988) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbPitches({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_pitches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbPitchesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_pk` | `string` | statsapi game identifier; the join key to every other MLB release. |
| `at_bat_index` | `number \| bigint` | Zero-based index of the plate appearance within the game; joins to mlb_pbp and mlb_runners. |
| `pitch_number` | `number \| bigint` | One-based pitch number within the plate appearance. |
| `batter_id` | `string` | statsapi person id of the batter. |
| `pitcher_id` | `string` | statsapi person id of the pitcher. |
| `pitch_type` | `string` | Classified pitch-type code (FF, SL, CH, ...). statsapi `pitchData`, measured fill: ~0% before 2007, 45.7% in 2007 (mid-season PITCHf/x rollout across ballparks), 96.6% in 2008, ~100% from 2015. Null for pitches the system never tracked. |
| `pitch_name` | `string` | Human-readable pitch type. statsapi `pitchData`, measured fill: ~0% before 2007, 45.7% in 2007 (mid-season PITCHf/x rollout across ballparks), 96.6% in 2008, ~100% from 2015. Null for pitches the system never tracked. |
| `call_code` | `string` | Umpire call code (B, C, S, X, ...). |
| `call_description` | `string` | Human-readable umpire call. |
| `balls` | `number \| bigint` | Ball count BEFORE the pitch. |
| `strikes` | `number \| bigint` | Strike count BEFORE the pitch. |
| `outs` | `number \| bigint` | Outs BEFORE the pitch. |
| `start_speed` | `number` | Release speed in mph. statsapi `pitchData`, measured fill: ~0% before 2007, 45.7% in 2007 (mid-season PITCHf/x rollout across ballparks), 96.6% in 2008, ~100% from 2015. Null for pitches the system never tracked. |
| `end_speed` | `number` | Speed crossing the plate in mph. statsapi `pitchData`, measured fill: ~0% before 2007, 45.7% in 2007 (mid-season PITCHf/x rollout across ballparks), 96.6% in 2008, ~100% from 2015. Null for pitches the system never tracked. |
| `spin_rate` | `number` | Spin rate in rpm. statsapi `pitchData`, measured fill: ~0% before 2007, 45.7% in 2007 (mid-season PITCHf/x rollout across ballparks), 96.6% in 2008, ~100% from 2015. Null for pitches the system never tracked. |
| `extension` | `number` | Release extension toward the plate in feet. Later than the rest of `pitchData`: measured 0% through 2016 and ~100% from 2017, so it is null for the 2007-2016 PITCHf/x seasons that do carry speed and spin. |
| `px` | `number` | Horizontal location crossing the plate in feet from the plate's center, catcher's view. statsapi `pitchData`, measured fill: ~0% before 2007, 45.7% in 2007 (mid-season PITCHf/x rollout across ballparks), 96.6% in 2008, ~100% from 2015. Null for pitches the system never tracked. |
| `pz` | `number` | Height crossing the plate in feet above the ground. statsapi `pitchData`, measured fill: ~0% before 2007, 45.7% in 2007 (mid-season PITCHf/x rollout across ballparks), 96.6% in 2008, ~100% from 2015. Null for pitches the system never tracked. |
| `sz_top` | `number` | Top of the batter's strike zone in feet. Derived from the batter, not `pitchData`, so it is populated back to 1988. |
| `sz_bot` | `number` | Bottom of the batter's strike zone in feet. Derived from the batter, not `pitchData`, so it is populated back to 1988. |
| `launch_speed` | `number` | Exit velocity off the bat in mph. statsapi `hitData`, Statcast-era and batted balls only: null before 2015 and ~17% populated after, which is the share of pitches put in play rather than a coverage gap. |
| `launch_angle` | `number` | Vertical launch angle in degrees. statsapi `hitData`, Statcast-era and batted balls only: null before 2015 and ~17% populated after, which is the share of pitches put in play rather than a coverage gap. |
| `total_distance` | `number` | Batted-ball distance traveled in feet. statsapi `hitData`, Statcast-era and batted balls only: null before 2015 and ~17% populated after, which is the share of pitches put in play rather than a coverage gap. |
| `trajectory` | `string` | Batted-ball trajectory (`ground_ball`, `line_drive`, `fly_ball`, `popup`). Legacy scorer field, batted balls only: ~20% populated in every season back to 1988, and present long before Statcast. |
| `hardness` | `string` | Scorer's contact-quality grade (`soft`, `medium`, `hard`). Legacy scorer field, batted balls only: ~20% populated in every season back to 1988, and present long before Statcast. |
| `abs_challenge_team_id` | `string` | MLB team id of the team that challenged this pitch's ball or strike call (MLB's Automated Ball-Strike, or ABS, challenge system). Null when the feed records no challenge. Regular-season and postseason games have challenges from 2026. |
| `abs_challenge_player_id` | `string` | MLB player id of the batter, pitcher or catcher who challenged the call; null when the feed records no challenge. |
| `abs_challenge_overturned` | `boolean` | True when the challenge changed the call, False when the call stood, null when the feed records no challenge. `call_code` is the call after the challenge. |
| `is_placeholder` | `boolean` | True for each pitch of a plate appearance whose pitches look made up in MLB's own feed, 1988 to 1999 only: one for a ball in play, three swinging strikes for a strikeout, four balls for a walk, in a long run of such plate appearances or through a 1999 game's extra innings. Intentional walks and hit batters among them are marked too. A SportsDataverse rule, not an MLB field; False means the rule did not find it. Leave these rows out of pitch counts. |

## `loadMlbOfficials`

Release: [mlb_officials](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_officials) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_officials/mlb_officials_{season}.parquet`

:::caution[Coverage]
One row per umpire per game, with the position worked; regular season and postseason. From 2000 on all but 35 of 65,077 games name umpires (the 35 are in 2000). The 1988 to 1999 feeds often name only part of a crew, and some of those games name nobody and have no row, so don't count an umpire's games across those seasons.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1988) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbOfficials({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_officials(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbOfficialsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | MLB season year the game belongs to. |
| `game_date` | `string` | Official game date (YYYY-MM-DD, local to the venue). |
| `game_type` | `string` | statsapi game-type code (`R` regular season, `F` wild card, `D` division series, `L` league championship series, `W` World Series). |
| `game_pk` | `string` | statsapi game identifier; the join key to every other MLB release. |
| `official_id` | `string` | statsapi person id of the umpire. |
| `official_name` | `string` | Umpire's full name. |
| `official_position` | `string` | Position worked (`Home Plate`, `First Base`, `Second Base`, `Third Base`, and `Left Field` / `Right Field` in six-umpire crews). |

## `loadMlbRunners`

Release: [mlb_runners](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_runners) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_runners/mlb_runners_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1988) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbRunners({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_runners(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbRunnersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_pk` | `string` | statsapi game identifier; the join key to every other MLB release. |
| `at_bat_index` | `number \| bigint` | Zero-based index of the plate appearance within the game; joins to mlb_pbp and mlb_pitches. |
| `runner_id` | `string` | statsapi person id of the baserunner. |
| `origin_base` | `string` | Base the runner occupied when the plate appearance began; null for the batter. |
| `start_base` | `string` | Base the runner started this movement from; null when the movement begins at the plate. |
| `end_base` | `string` | Base the runner finished on; null when retired or when scoring is recorded by `is_scoring_event`. |
| `out_base` | `string` | Base at which the runner was retired; null when not retired. |
| `is_out` | `boolean` | Whether the runner was retired on this movement. |
| `out_number` | `number \| bigint` | Which out of the half-inning this retirement was; null when not retired. |
| `event` | `string` | Human-readable event that caused the movement. |
| `event_type` | `string` | Machine-readable event that caused the movement. |
| `movement_reason` | `string` | statsapi reason code for a movement not caused by the plate appearance itself (e.g. `r_stolen_base_2b`). |
| `is_scoring_event` | `boolean` | Whether this movement scored a run. |
| `rbi` | `boolean` | Whether the run was credited as an RBI to the batter. |
| `earned` | `boolean` | Whether the run was earned against the responsible pitcher. |
| `responsible_pitcher_id` | `string` | statsapi person id of the pitcher charged with the runner. |

## `loadMlbStatcast`

Release: [mlb_statcast](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_statcast) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_statcast/mlb_statcast_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbStatcast({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_statcast(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbStatcastRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pitch_type` | `string` | Abbreviation of the pitch type thrown (e.g. FF, SL, CH). |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `release_speed` | `number` | Pitch velocity out of the hand (mph). |
| `release_pos_x` | `number` | Horizontal release position of the ball, catcher's perspective (feet). |
| `release_pos_z` | `number` | Vertical release position of the ball, catcher's perspective (feet). |
| `player_name` | `string` | Batter name, `Last, First` (Baseball Savant's batter-side `player_name`). |
| `batter` | `string` | MLBAM player id of the batter. |
| `pitcher` | `string` | MLBAM player id of the pitcher. |
| `events` | `string` | Plate-appearance result on the pitch that ended it (e.g. `single`, `strikeout`, `walk`); null on every other pitch. |
| `description` | `string` | Pitch outcome (e.g. `ball`, `called_strike`, `swinging_strike`, `foul`, `hit_into_play`). |
| `spin_dir` | `number` | Deprecated spin direction field, no longer populated. |
| `spin_rate_deprecated` | `number` | Deprecated legacy spin-rate field, no longer populated. |
| `break_angle_deprecated` | `number` | Deprecated legacy break-angle field, no longer populated. |
| `break_length_deprecated` | `number` | Deprecated legacy break-length field, no longer populated. |
| `zone` | `number` | Strike-zone region the pitch crossed (1-14 Gameday zone). |
| `des` | `string` | Full text description of the play. |
| `game_type` | `string` | Game-type code; spring training (`S`) and exhibition (`E`) games are included alongside `R` and the postseason. |
| `stand` | `string` | Side of the plate the batter is standing (L or R). |
| `p_throws` | `string` | Hand the pitcher throws with (L or R). |
| `home_team` | `string` | Home team abbreviation (e.g. `SF`). |
| `away_team` | `string` | Away team abbreviation (e.g. `LAD`). |
| `type` | `string` | Pitch result class -- `B` ball, `S` strike (including fouls), `X` ball in play. |
| `hit_location` | `number` | Fielder position number that fielded the ball. |
| `bb_type` | `string` | Batted-ball type (ground_ball, line_drive, fly_ball, popup). |
| `balls` | `number \| bigint` | Ball count before the pitch. |
| `strikes` | `number \| bigint` | Strike count before the pitch. |
| `game_year` | `number \| bigint` | Season year of the game. |
| `pfx_x` | `number` | Horizontal pitch movement from the catcher's perspective (feet). |
| `pfx_z` | `number` | Vertical pitch movement from the catcher's perspective (feet). |
| `plate_x` | `number` | Horizontal position of the pitch crossing the plate (feet from center). |
| `plate_z` | `number` | Vertical position of the pitch crossing the plate (feet above ground). |
| `on_3b` | `string` | MLBAM ID of the runner on third base, if any; published as a float and cast to Int64 by the loader. |
| `on_2b` | `string` | MLBAM ID of the runner on second base, if any; published as a float and cast to Int64 by the loader. |
| `on_1b` | `string` | MLBAM ID of the runner on first base, if any; published as a float and cast to Int64 by the loader. |
| `outs_when_up` | `number \| bigint` | Number of outs when the batter came to the plate. |
| `inning` | `number \| bigint` | Inning number. |
| `inning_topbot` | `string` | Half of the inning (Top or Bot). |
| `hc_x` | `number` | Hit coordinate X on the field diagram. |
| `hc_y` | `number` | Hit coordinate Y on the field diagram. |
| `tfs_deprecated` | `number` | Deprecated time-from-start field, no longer populated. |
| `tfs_zulu_deprecated` | `number` | Deprecated Zulu time-from-start field, no longer populated. |
| `umpire` | `number` | Deprecated umpire field; always null. |
| `sv_id` | `string` | Deprecated Sportvision/Statcast pitch identifier, no longer populated. |
| `vx0` | `number` | Velocity of the pitch in the x-direction at y=50 ft (ft/s). |
| `vy0` | `number` | Velocity of the pitch in the y-direction at y=50 ft (ft/s). |
| `vz0` | `number` | Velocity of the pitch in the z-direction at y=50 ft (ft/s). |
| `ax` | `number` | Acceleration of the pitch in the x-direction at y=50 ft (ft/s^2). |
| `ay` | `number` | Acceleration of the pitch in the y-direction at y=50 ft (ft/s^2). |
| `az` | `number` | Acceleration of the pitch in the z-direction at y=50 ft (ft/s^2). |
| `sz_top` | `number` | Top of the batter's strike zone for the pitch (feet). |
| `sz_bot` | `number` | Bottom of the batter's strike zone for the pitch (feet). |
| `hit_distance_sc` | `number` | Statcast-measured projected distance of the batted ball (feet). |
| `launch_speed` | `number` | Exit velocity of the batted ball (mph). |
| `launch_angle` | `number` | Vertical launch angle of the batted ball (degrees). |
| `effective_speed` | `number` | Perceived velocity adjusted for release extension (mph). |
| `release_spin_rate` | `number` | Spin rate of the pitch at release (rpm). |
| `release_extension` | `number` | Distance toward the plate at release (feet). |
| `game_pk` | `string` | Unique game identifier. |
| `fielder_2` | `string` | MLBAM ID of the catcher. |
| `fielder_3` | `string` | MLBAM ID of the first baseman. |
| `fielder_4` | `string` | MLBAM ID of the second baseman. |
| `fielder_5` | `string` | MLBAM ID of the third baseman. |
| `fielder_6` | `string` | MLBAM ID of the shortstop. |
| `fielder_7` | `string` | MLBAM ID of the left fielder. |
| `fielder_8` | `string` | MLBAM ID of the center fielder. |
| `fielder_9` | `string` | MLBAM ID of the right fielder. |
| `release_pos_y` | `number` | Release position of the ball toward the plate (feet). |
| `estimated_ba_using_speedangle` | `number` | Expected batting average based on exit velocity and launch angle. |
| `estimated_woba_using_speedangle` | `number` | Expected wOBA based on exit velocity and launch angle. |
| `woba_value` | `number` | wOBA value assigned to the event. |
| `woba_denom` | `number` | wOBA denominator (plate-appearance weight) for the event. |
| `babip_value` | `number` | BABIP value assigned to the event (0 or 1). |
| `iso_value` | `number` | Isolated power value assigned to the event. |
| `launch_speed_angle` | `number` | Batted-ball classification code (1-6) from exit velocity and angle. |
| `at_bat_number` | `number \| bigint` | Sequential plate-appearance number within the game. |
| `pitch_number` | `number \| bigint` | Pitch number within the plate appearance. |
| `pitch_name` | `string` | Full name of the pitch type (e.g. 4-Seam Fastball, Slider). |
| `home_score` | `number \| bigint` | Home team score before the pitch (see post_home_score). |
| `away_score` | `number \| bigint` | Away team score before the pitch (see post_away_score). |
| `bat_score` | `number \| bigint` | Batting team score before the pitch. |
| `fld_score` | `number \| bigint` | Fielding team score before the pitch. |
| `post_away_score` | `number \| bigint` | Away team score after the pitch. |
| `post_home_score` | `number \| bigint` | Home team score after the pitch. |
| `post_bat_score` | `number \| bigint` | Batting team score after the pitch. |
| `post_fld_score` | `number \| bigint` | Fielding team score after the pitch. |
| `if_fielding_alignment` | `string` | Infield defensive alignment (Standard, Strategic, Infield shift). |
| `of_fielding_alignment` | `string` | Outfield defensive alignment (Standard, Strategic, 4th outfielder). |
| `spin_axis` | `number` | Spin axis of the pitch as a clock-face angle (degrees). |
| `delta_home_win_exp` | `number` | Change in home team win expectancy on the play. |
| `delta_run_exp` | `number` | Change in run expectancy on the play. |
| `bat_speed` | `number` | Bat speed at the point of contact (mph). |
| `swing_length` | `number` | Length of the swing path to contact (feet). |
| `miss_distance` | `number` | How far the bat missed the ball on a swing and miss (Savant bat tracking); null on every other pitch and before bat tracking. |
| `estimated_slg_using_speedangle` | `number` | Expected slugging based on exit velocity and launch angle. |
| `delta_pitcher_run_exp` | `number` | Change in run expectancy credited to the pitcher. |
| `hyper_speed` | `number` | Adjusted (90th-percentile) exit velocity (mph). |
| `home_score_diff` | `number \| bigint` | Home team score minus away team score before the pitch. |
| `bat_score_diff` | `number \| bigint` | Batting team score minus fielding team score before the pitch. |
| `home_win_exp` | `number` | Home team win expectancy before the play. |
| `bat_win_exp` | `number` | Batting team win expectancy before the play. |
| `age_pit_legacy` | `number \| bigint` | Pitcher age using the legacy calculation. |
| `age_bat_legacy` | `number \| bigint` | Batter age using the legacy calculation. |
| `age_pit` | `number \| bigint` | Pitcher age for the season. |
| `age_bat` | `number \| bigint` | Batter age for the season. |
| `n_thruorder_pitcher` | `number \| bigint` | Times through the order the pitcher is facing the lineup. |
| `n_priorpa_thisgame_player_at_bat` | `number \| bigint` | Number of prior plate appearances by the batter in the game. |
| `pitcher_days_since_prev_game` | `number` | Days since the pitcher's previous game appearance. |
| `batter_days_since_prev_game` | `number` | Days since the batter's previous game appearance. |
| `pitcher_days_until_next_game` | `number` | Days until the pitcher's next game appearance. |
| `batter_days_until_next_game` | `number` | Days until the batter's next game appearance. |
| `api_break_z_with_gravity` | `number` | Vertical pitch break including gravity (inches). |
| `api_break_x_arm` | `number` | Horizontal pitch break to the pitcher's arm side (inches). |
| `api_break_x_batter_in` | `number` | Horizontal pitch break toward/away from the batter (inches). |
| `arm_angle` | `number` | Pitcher's arm angle at release (degrees). |
| `attack_angle` | `number` | Angle of the bat's path at contact (degrees). |
| `attack_direction` | `number` | Horizontal direction of the swing at contact (degrees). |
| `swing_path_tilt` | `number` | Vertical tilt of the swing path (degrees). |
| `intercept_ball_minus_batter_pos_x_inches` | `number` | Horizontal offset of ball-bat intercept from batter position (inches). |
| `intercept_ball_minus_batter_pos_y_inches` | `number` | Depth offset of ball-bat intercept from batter position (inches). |
| `season` | `number \| bigint` | Season year. |

## `loadMlbSchedule`

Release: [mlb_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_schedules/mlb_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1988) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbSchedule({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbScheduleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_pk` | `string` | statsapi game identifier; the join key to every other MLB release. |
| `game_date` | `string` | Official game date (YYYY-MM-DD, local to the venue). |
| `game_datetime` | `string` | Scheduled first-pitch time as an ISO-8601 UTC timestamp string (e.g. `2024-02-22T20:10:00Z`). |
| `season` | `number \| bigint` | MLB season year the game belongs to (the asset's season). |
| `game_type` | `string` | statsapi game-type code (`R` regular season, `S` spring training, `E` exhibition, `A` All-Star, `F`/`D`/`L`/`W` wild card / division series / LCS / World Series). |
| `status_code` | `string` | Status code identifier (e.g. 'S', 'P', 'I', 'F'). |
| `detailed_state` | `string` | Detailed status description (e.g. 'Scheduled', 'Pre-Game', 'In Progress'). |
| `abstract_state` | `string` | Coarse game state (`Preview`, `Live` or `Final`). |
| `home_team_id` | `string` | Home team id. |
| `home_team_name` | `string` | Home team name. |
| `home_score` | `number \| bigint` | Home team's final run total (null for a game not yet played). |
| `away_team_id` | `string` | Away team id. |
| `away_team_name` | `string` | Away team name. |
| `away_score` | `number \| bigint` | Away team's final run total (null for a game not yet played). |
| `venue_id` | `string` | MLBAM venue ID. |
| `venue_name` | `string` | Venue name. |
| `double_header` | `string` | Doubleheader indicator ('N', 'S', 'Y'). |
| `game_number` | `number \| bigint` | Game number within a doubleheader. |
| `series_description` | `string` | Description of the series. |

## `loadMlbExpectedStats`

Release: [mlb_hitting_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_hitting_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_hitting_models/mlb_expected_stats_{season}.parquet`

:::caution[Coverage]
Regular-season games by default; season_type='postseason' loads the wild-card round to the World Series from its own file. Spring training, exhibition and All-Star games are in neither.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `seasonType` | `string` | no | one of `"regular"`, `"postseason"`. `"regular"` (default) reads `mlb_expected_stats_{season}.parquet`; `"postseason"` reads `mlb_expected_stats_postseason_{season}.parquet`. A season whose asset for that type is not published yet is skipped with a warning, like any other missing season. |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbExpectedStats({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_expected_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbExpectedStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `batter` | `string` | MLBAM player id of the batter. |
| `season` | `number \| bigint` | Season year. |
| `pa` | `number \| bigint` | Plate appearances for the batter in the season, counted as the Statcast rows that END a plate appearance (a non-empty events value). Pitches within a plate appearance are not counted. |
| `ab` | `number \| bigint` | At-bats, derived from the same plate-appearance-ending rows by excluding walks, hit-by-pitches, sacrifice flies, sacrifice bunts and catcher's interference. |
| `xwoba` | `number` | Expected wOBA blending the exit-velocity by launch-angle grid's predicted contact value on balls in play with realized wOBA value on walks, hit-by-pitches and strikeouts, over the wOBA denominator; low-sample batters can exceed 1. |
| `xba` | `number` | Grid-predicted hit probability summed over the at-bat balls in play that carry launch data, plus the realized hit for balls in play Statcast did not track, divided by at-bats, on the conventional batting-average scale. An untracked ball in play takes its realized outcome exactly as xwoba does, rather than counting in ab with a zero numerator, which deflated league-mean xBA by the untracked share. |
| `xslg` | `number` | The same construction on total bases -- grid-predicted total bases where launch data exists, realized total bases for untracked balls in play -- divided by at-bats, on the conventional slugging scale. |
| `woba` | `number` | Actual weighted on-base average (wOBA) for the player over the sample. |
| `ba` | `number` | Actual batting average for the player over the sample (0-1), alongside the expected-stat columns. |

## `loadMlbExpectedHr`

Release: [mlb_hitting_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_hitting_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_hitting_models/mlb_expected_hr_{season}.parquet`

:::caution[Coverage]
Regular-season games by default; season_type='postseason' loads the wild-card round to the World Series from its own file. Spring training, exhibition and All-Star games are in neither.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `seasonType` | `string` | no | one of `"regular"`, `"postseason"`. `"regular"` (default) reads `mlb_expected_hr_{season}.parquet`; `"postseason"` reads `mlb_expected_hr_postseason_{season}.parquet`. A season whose asset for that type is not published yet is skipped with a warning, like any other missing season. |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbExpectedHr({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_expected_hr(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbExpectedHrRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `batter` | `string` | MLBAM player id of the batter. |
| `season` | `number \| bigint` | Season year. |
| `hr` | `number \| bigint` | Home runs hit by the batter over the covered sample. |
| `xhr_neutral` | `number` | Park-neutral expected home runs, summing over the batter's balls in play the home-run probability read off the exit-velocity by launch-angle by spray-angle grid. |
| `xhr_park_adj` | `number` | The same expected-home-run sum after scaling each ball by its ballpark's Savant home-run park factor over 100; published values run between 0.77 and 1.26 times xhr_neutral. |
| `hr_above_expected` | `number` | Home runs actually hit minus xhr_neutral, so it grades over- and under-performance against the park-neutral expectation rather than the park-adjusted one. |

## `loadMlbBatterProjection`

Release: [mlb_hitting_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_hitting_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_hitting_models/mlb_batter_projection_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2016) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbBatterProjection({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_batter_projection(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbBatterProjectionRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `batter` | `string` | MLBAM player id of the batter. |
| `age` | `number \| bigint` | Player age (in years). |
| `proj_xwoba` | `number` | Projected expected weighted on-base average for the batter. |
| `proj_pa` | `number` | Combined prior-three-season pa behind the projection, its effective sample size; it inherits the pitch-row counting of load_mlb_expected_stats pa rather than true plate appearances. |

## `loadMlbOaa`

Release: [mlb_fielding_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_fielding_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_fielding_models/mlb_oaa_{season}.parquet`

:::caution[Coverage]
Regular-season games by default; season_type='postseason' loads the wild-card round to the World Series from its own file. Spring training, exhibition and All-Star games are in neither. fielder_id is the MLB person id as text: cast it to Int64 before joining load_mlb_pbp or the other id tables.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `seasonType` | `string` | no | one of `"regular"`, `"postseason"`. `"regular"` (default) reads `mlb_oaa_{season}.parquet`; `"postseason"` reads `mlb_oaa_postseason_{season}.parquet`. A season whose asset for that type is not published yet is skipped with a warning, like any other missing season. |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbOaa({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_oaa(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbOaaRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `fielder_id` | `string` | MLBAM identifier of the fielder charged with the ball in play, resolved from whichever fielder_N column matches the responsible position and published as a string rather than an integer. |
| `position` | `number \| bigint` | Listed roster position (G, F, C, etc.). |
| `opportunities` | `number` | Balls in play charged to this fielder at this position, the sample the oaa sum runs over. |
| `oaa` | `number` | Outs above average: outs the fielder actually recorded minus what a per-position catch-probability logistic expected from the same batted-ball trajectories, summed across their opportunities. |
| `season` | `number \| bigint` | Season year. |

## `loadMlbOaaDirection`

Release: [mlb_fielding_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_fielding_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_fielding_models/mlb_oaa_direction_{season}.parquet`

:::caution[Coverage]
Regular-season games by default; season_type='postseason' loads the wild-card round to the World Series from its own file. Spring training, exhibition and All-Star games are in neither. fielder_id is the MLB person id as text: cast it to Int64 before joining load_mlb_pbp or the other id tables.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `seasonType` | `string` | no | one of `"regular"`, `"postseason"`. `"regular"` (default) reads `mlb_oaa_direction_{season}.parquet`; `"postseason"` reads `mlb_oaa_direction_postseason_{season}.parquet`. A season whose asset for that type is not published yet is skipped with a warning, like any other missing season. |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbOaaDirection({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_oaa_direction(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbOaaDirectionRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `fielder_id` | `string` | MLBAM identifier of the fielder charged with the ball in play, resolved from whichever fielder_N column matches the responsible position and published as a string rather than an integer. |
| `position` | `number \| bigint` | Responsible fielding position (Savant hit_location, 2 catcher through 9 right field) the fielder was charged at; balls the pitcher fields are not scored. |
| `direction` | `string` | Where the ball went relative to the position's median landing spot: in (shallower), back (deeper) or lateral (the sideways arc is the larger move). An approximation of Savant's start-position split, which the public feed cannot reproduce. |
| `opportunities` | `number` | Balls in play charged to this fielder at this position in this direction. |
| `oaa` | `number` | Outs above average over this direction's balls in play; the in, back and lateral rows of a fielder-position sum to that fielder-position's load_mlb_oaa value. |
| `season` | `number \| bigint` | Season the row describes. |

## `loadMlbCatcherFraming`

Release: [mlb_fielding_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_fielding_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_fielding_models/mlb_catcher_framing_{season}.parquet`

:::caution[Coverage]
Regular-season games by default; season_type='postseason' loads the wild-card round to the World Series from its own file. Spring training, exhibition and All-Star games are in neither. catcher_id is the MLB person id as text: cast it to Int64 before joining load_mlb_pbp or the other id tables. Files built before the runs were centered (December 2026) add up to about -250 to -375 runs a season: subtract the season's framing_runs per take, times each catcher's takes, to center them.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `seasonType` | `string` | no | one of `"regular"`, `"postseason"`. `"regular"` (default) reads `mlb_catcher_framing_{season}.parquet`; `"postseason"` reads `mlb_catcher_framing_postseason_{season}.parquet`. A season whose asset for that type is not published yet is skipped with a warning, like any other missing season. |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbCatcherFraming({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_catcher_framing(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbCatcherFramingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `catcher_id` | `string` | MLBAM identifier of the receiving catcher, taken from Savant's fielder_2 and published as a string rather than an integer. |
| `abs_era` | `boolean` | True on 2026 and later rows, when players could challenge a ball or strike call and Savant places the pitch at the middle of the plate against the ABS zone. Those seasons were left out when the model was fit and get their own rows. |
| `takes` | `number` | Called strikes plus balls the catcher received across the season, a pure workload count; the framing figures themselves sum only over the shadow-zone subset of these. |
| `framing_runs` | `number` | Runs saved by receiving, summing actual called strike minus modeled strike probability times that count's strike run value over shadow-zone takes only. |
| `strikes_gained` | `number` | The same shadow-zone sum of actual called strike minus modeled strike probability left unweighted by run value, so it measures stolen strikes rather than runs. |
| `season` | `number \| bigint` | Season year. |

## `loadMlbXera`

Release: [mlb_pitching_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pitching_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_pitching_models/mlb_xera_{season}.parquet`

:::caution[Coverage]
Regular-season games by default; season_type='postseason' loads the wild-card round to the World Series from its own file. Spring training, exhibition and All-Star games are in neither.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `seasonType` | `string` | no | one of `"regular"`, `"postseason"`. `"regular"` (default) reads `mlb_xera_{season}.parquet`; `"postseason"` reads `mlb_xera_postseason_{season}.parquet`. A season whose asset for that type is not published yet is skipped with a warning, like any other missing season. |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbXera({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_xera(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbXeraRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pitcher` | `string` | MLBAM player id of the pitcher. |
| `season` | `number \| bigint` | Season year. |
| `x_woba` | `number` | Expected weighted on-base average, derived from batted-ball quality rather than outcomes. |
| `x_era` | `number` | ERA-scale conversion of x_woba as league_era plus (x_woba minus league_woba) over woba_scale times pa_per_9, an exact linear function of x_woba that can go negative for extreme pitchers. |

## `loadMlbStuffPlus`

Release: [mlb_pitching_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pitching_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_pitching_models/mlb_stuff_plus_{season}.parquet`

:::caution[Coverage]
Regular-season games by default; season_type='postseason' loads the wild-card round to the World Series from its own file. Spring training, exhibition and All-Star games are in neither.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `seasonType` | `string` | no | one of `"regular"`, `"postseason"`. `"regular"` (default) reads `mlb_stuff_plus_{season}.parquet`; `"postseason"` reads `mlb_stuff_plus_postseason_{season}.parquet`. A season whose asset for that type is not published yet is skipped with a warning, like any other missing season. |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbStuffPlus({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_stuff_plus(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbStuffPlusRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pitcher` | `string` | MLBAM player id of the pitcher. |
| `pitch_type` | `string` | Abbreviation of the pitch type thrown (e.g. FF, SL, CH). |
| `stuff_rv_hat` | `number` | Mean predicted per-pitch run value from the bundled xgboost stuff model over this pitcher's pitches of this type, on Savant's batter-perspective delta_run_exp scale so lower is better for the pitcher. |
| `stuff_plus` | `number` | Stuff+ on the 100-is-average scale, exactly 100 minus 10 times (stuff_rv_hat minus the league mean) over the league SD, so higher is better and outlier run-value predictions can push it well below zero. |
| `season` | `number \| bigint` | Season year. |

## `loadMlbCommandPlus`

Release: [mlb_pitching_models](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_pitching_models) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_pitching_models/mlb_command_plus_{season}.parquet`

:::caution[Coverage]
Regular-season games by default; season_type='postseason' loads the wild-card round to the World Series from its own file. Spring training, exhibition and All-Star games are in neither.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2015) |
| `seasonType` | `string` | no | one of `"regular"`, `"postseason"`. `"regular"` (default) reads `mlb_command_plus_{season}.parquet`; `"postseason"` reads `mlb_command_plus_postseason_{season}.parquet`. A season whose asset for that type is not published yet is skipped with a warning, like any other missing season. |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbCommandPlus({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_command_plus(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbCommandPlusRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `pitcher` | `string` | MLBAM player id of the pitcher. |
| `location_rv_hat` | `number` | Mean predicted per-pitch run value from the bundled location model, which sees plate location, count, handedness and pitch type but no raw pitch physics; lower is better for the pitcher. |
| `command_plus` | `number` | Command+/Location+ on the 100-is-average scale, exactly 100 minus 10 times (location_rv_hat minus the league mean) over the league SD; it grades where the pitch finished, not intent, since Statcast ships no catcher target. |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaBaseballPbp`

Release: [ncaa_baseball_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_pbp/ncaa_baseball_pbp_{season}.parquet`

:::caution[Coverage]
All seasons were parsed again from the play text on 2026-12-30. The 1,687 games with no play text (1,641 in 2019, 46 in 2017) have one row each and no plays. A few games still appear twice, under two contest_id values (for example 2390888 and g5413714 in 2023). To parse the plays again with the installed version, pass one game's rows at a time to decompose_college_baseball_plays: it judges the page's tense from the whole list.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2012) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballPbp({ seasons: 2023, columns: ['contest_id', 'inning', 'play_type', 'description'] });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | NCAA contest identifier for the game the play belongs to, holding the same value as `game_key`. |
| `inning` | `number \| bigint` | Inning in which the play occurred, starting at 1 and going above 9 in extra innings. |
| `inning_top_bot` | `string` | Half of the inning in which the play occurred: `top` or `bot` (bottom). |
| `batting` | `string` | Name of the team at bat on the play. |
| `fielding` | `string` | Name of the team in the field on the play. |
| `play_number` | `number \| bigint` | Sequence number of the play within the game. It can skip numbers (2019-2023, most often in 2021-2023), because rows that only gave an inning's totals are left out, so don't use it to count plays. |
| `score_away` | `number \| bigint` |  |
| `score_home` | `number \| bigint` |  |
| `batter` | `string` | MLBAM player id of the batter. |
| `play_type` | `string` | Play category the NCAA baseball parser classified from the play text: single, double, triple, home_run, strikeout, walk, hit_by_pitch, groundout, flyout, lineout, out, double_play, fielders_choice, reached_on_error, stolen_base, wild_pitch, passed_ball, runner_advance, substitution, other, or unknown when the clause could not be classified. |
| `hit_trajectory` | `string` | Batted-ball trajectory: one of ground, line, fly, pop, foul. |
| `fielded_position` | `string` | Fielder who starts the play as a short code (e.g. 'ss', 'cf'), or where the ball went when the text names no fielder (e.g. 'left field'); nearly always null when the batter reached on an error, whose fielder is in error_position. |
| `is_hit` | `boolean` | Whether the plate appearance resulted in a hit. |
| `is_out` | `boolean` | Whether the play recorded at least one out. |
| `strikeout_type` | `string` | How the strikeout ended: 'swinging' or 'looking'. |
| `is_sacrifice` | `boolean` | Whether the play was scored as a sacrifice. |
| `sac_type` | `string` | Kind of sacrifice when one was scored: 'fly' or 'bunt'. |
| `is_double_play` | `boolean` | Whether the play resulted in a double play. |
| `rbi` | `number \| bigint` | Runs batted in credited to the batter on the play. |
| `count_balls` | `number \| bigint` | Ball count when the plate appearance resolved. |
| `count_strikes` | `number \| bigint` | Strike count when the plate appearance resolved. |
| `pitch_sequence` | `string` | Per-pitch result string for the plate appearance (e.g. 'BBKKS'), one character per pitch. |
| `error_position` | `string` | Fielding position credited with the error, as the feed labels it (e.g. 'ss', 'rf', 'c'). |
| `unearned` | `boolean` | Whether the run(s) on the play were scored as unearned. |
| `runs_scored` | `number \| bigint` | Runs that scored on the play. |
| `scoring_runners` | `Array<string \| null>` | List of runner names who scored on the play. |
| `runners_advanced` | `Array<string \| null>` | List of 'runner-\>base' strings describing each runner's advance on the play. |
| `outs_on_play` | `number \| bigint` | Number of outs recorded on the play (0-3). |
| `is_scoring_play` | `boolean` | Flag indicating that the play put points on the board (1 = scoring play, 0 = not). |
| `description` | `string` | Long-form description text. |
| `source` | `string` | Source. |
| `espn_game_id` | `string` |  |
| `game_key` | `string` | NCAA contest identifier for the game the row belongs to; the join key to the other ncaa_baseball_* tables. |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `location` | `string` | Team city/region (e.g. "Los Angeles"). |
| `attendance` | `number \| bigint` | Reported attendance (NA on the redesigned page). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaBaseballSchedule`

Release: [ncaa_baseball_schedules](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_schedules) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_schedules/ncaa_baseball_schedule_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2011) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballSchedule({ seasons: 2023 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_schedule(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballScheduleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique ESPN team identifier. |
| `team_name` | `string` | Team name. |
| `date` | `string` | Date in YYYY-MM-DD format. |
| `game_number` | `number \| bigint` | Game number within a doubleheader. |
| `opponent_id` | `string` | Unique identifier for opponent. |
| `opponent` | `string` |  |
| `result` | `string` | Win/loss/tie result for `team_id`. |
| `outcome` | `string` | Result for the team the row is keyed to: 'W', 'L' or 'T'. |
| `team_score` | `number \| bigint` | Team's score / final score. |
| `opponent_score` | `number \| bigint` | Opponent score. |
| `contest_id` | `string` | Unique identifier for the game, issued by the NCAA. |
| `attendance` | `number \| bigint` | Reported attendance (NA on the redesigned page). |
| `division` | `number \| bigint` | NCAA division (1, 2, 3). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaBaseballTeams`

Release: [ncaa_baseball_teams](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_teams) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_teams/ncaa_baseball_teams_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2011) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballTeams({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_teams(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballTeamsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique ESPN team identifier. |
| `team_name` | `string` | Team name. |
| `division` | `number \| bigint` | NCAA division (1, 2, 3). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaBaseballRosters`

Release: [ncaa_baseball_rosters](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_rosters) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_rosters/ncaa_baseball_rosters_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2011) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballRosters({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_rosters(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballRostersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `team_id` | `string` | Unique ESPN team identifier. |
| `team_name` | `string` | Team name. |
| `player_id` | `string` | stats.ncaa.org player identifier. |
| `player_name` | `string` | Player name. |
| `jersey` | `string` | Jersey number worn by the player. |
| `statcrew_jersey` | `string` | StatCrew jersey number; present in the schema but entirely unpopulated in the published asset. |
| `player_class` | `string` | Class year as the feed reports it (Fr., So., Jr., Sr.); '---' when unreported. |
| `position` | `string` | Position the NCAA baseball feed reports for the player. |
| `height` | `string` | Height (feet and inches). |
| `weight` | `number \| bigint` | Weight in pounds. |
| `hometown` | `string` |  |
| `high_school` | `string` | High school the player attended, as listed on the roster (e.g., "East Ridge"); sometimes includes the city and state, and null when not reported. |
| `games_played` | `number \| bigint` | Games played. |
| `games_started` | `number \| bigint` | Games the player started in the season. |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaBaseballLinescore`

Release: [ncaa_baseball_linescore](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_linescore) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_linescore/ncaa_baseball_linescore_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2012) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballLinescore({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_linescore(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballLinescoreRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | NCAA contest identifier for the game, the same value as `game_key`. |
| `team` | `string` | Team. |
| `home_away` | `string` | Venue label for the team ('home' or 'away'). |
| `inning` | `string` | Inning that the row's `runs` value covers, stored as text. |
| `runs` | `number \| bigint` | Runs the team scored in the inning given by `inning`. |
| `runs_total` | `number \| bigint` | Total runs scored by the team across the whole game. |
| `hits` | `number \| bigint` | Total hits by the team across the whole game, not just the row's inning. |
| `errors` | `number \| bigint` | Total errors charged to the team across the whole game, not just the row's inning. |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `venue` | `string` |  |
| `attendance` | `number \| bigint` | Reported attendance (NA on the redesigned page). |
| `source` | `string` | Source. |
| `espn_game_id` | `string` |  |
| `game_key` | `string` | NCAA contest identifier for the game the row belongs to; the join key to the other ncaa_baseball_* tables. |
| `location` | `string` | Team city/region (e.g. "Los Angeles"). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaBaseballTeamStats`

Release: [ncaa_baseball_team_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_team_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_team_stats/ncaa_baseball_team_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2012) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballTeamStats({ seasons: 2025, columns: ['contest_id', 'category', 'stat', 'away_value', 'home_value'] });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_team_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballTeamStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | NCAA contest identifier for the game the row belongs to, matching `game_key`. |
| `category` | `string` | Category label. |
| `stat` | `string` |  |
| `period` | `string` | Inning number. |
| `away_team` | `string` | Away team name. |
| `away_value` | `string` | Away team's value for the stat named by the row, as a string (the table is long/tidy, one stat per row). |
| `home_team` | `string` | Home team name. |
| `home_value` | `string` | Home team's value for the stat named by the row, as a string (the table is long/tidy, one stat per row). |
| `source` | `string` | Source. |
| `espn_game_id` | `string` |  |
| `game_key` | `string` | NCAA contest identifier for the game the row belongs to; the join key to the other ncaa_baseball_* tables. |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `location` | `string` | Team city/region (e.g. "Los Angeles"). |
| `attendance` | `number \| bigint` | Reported attendance (NA on the redesigned page). |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaBaseballPlayerStats`

Release: [ncaa_baseball_player_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_player_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_player_stats/ncaa_baseball_player_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2012) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballPlayerStats({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_player_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballPlayerStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | NCAA contest identifier for the game the row belongs to, the same id as `game_key`. |
| `team_id` | `string` | stats.ncaa.org id of the team that season, as in load_ncaa_baseball_rosters() (which lacks some lower-division opponents); null for an opponent outside the NCAA. |
| `number` | `string` | Jersey number. |
| `name` | `string` | Display name. |
| `position` | `string` | Position the NCAA baseball feed reports for the player. |
| `r` | `string` | Runs scored by the batter on batting rows, or runs allowed by the pitcher on pitching rows. |
| `ab` | `string` | At-bats by the batter. |
| `h` | `string` | Hits by the batter on batting rows, or hits allowed by the pitcher on pitching rows. |
| `2b` | `string` | Doubles hit by the batter. |
| `3b` | `string` | Triples hit by the batter. |
| `tb` | `string` | Total bases accumulated by the batter. |
| `hr` | `string` | Home runs hit by the batter over the covered sample. |
| `rbi` | `string` | Runs batted in by the batter. |
| `bb` | `string` | Bases on balls (walks) drawn by the batter on batting rows, or allowed by the pitcher on pitching rows. |
| `hbp` | `string` | Times the batter was hit by a pitch. |
| `sf` | `string` | Sacrifice flies hit by the batter. |
| `sh` | `string` | Sacrifice hits (bunts) laid down by the batter. |
| `k` | `string` | Strikeouts by the batter. |
| `opp_dp` | `string` | Double plays turned by the opposing defense against this side. |
| `cs` | `string` | Times the baserunner was caught stealing. |
| `picked` | `string` | Times the baserunner was picked off. |
| `sb` | `string` | Stolen bases by the baserunner. |
| `ibb` | `string` | Intentional bases on balls drawn by the batter. |
| `kl` | `string` | Strikeouts looking -- called third strikes, as opposed to swinging strikeouts. |
| `category` | `string` | Category label. |
| `source` | `string` | Source. |
| `espn_game_id` | `string` |  |
| `game_key` | `string` | NCAA contest identifier for the game the row belongs to; the join key to the other ncaa_baseball_* tables. |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `location` | `string` | Team city/region (e.g. "Los Angeles"). |
| `attendance` | `number \| bigint` | Reported attendance (NA on the redesigned page). |
| `ip` | `string` | Innings pitched by the pitcher, where the digit after the decimal point counts outs, such as 1.1 for one and a third innings. |
| `er` | `string` | Earned runs allowed by the pitcher. |
| `so` | `string` | Strikeouts: the batter's strikeouts on the batting line, the pitcher's strikeouts recorded on the pitching line. |
| `bf` | `string` | Batters faced by the pitcher. |
| `2b_a` | `string` | Doubles allowed by the pitcher. |
| `3b_a` | `string` | Triples allowed by the pitcher. |
| `bk` | `string` | Balks charged to the pitcher. |
| `hr_a` | `string` | Home runs allowed by the pitcher. |
| `wp` | `string` | Wild pitches charged to the pitcher. |
| `hb` | `string` | Batters hit by a pitch from this pitcher. |
| `inh_run` | `string` | Inherited runners on base when this relief pitcher entered. |
| `inh_run_score` | `string` | Inherited runners who subsequently scored. |
| `sha` | `string` | Sacrifice hits allowed by the pitcher. |
| `sfa` | `string` | Sacrifice flies allowed by the pitcher. |
| `tuer` | `string` | Team unearned runs scored while this pitcher was in the game. |
| `pickoffs` | `string` | Baserunners picked off by the pitcher. |
| `po` | `string` | Putouts recorded by the fielder. |
| `a` | `string` | Fielding assists credited to the player. |
| `tc` | `string` | Total chances for the fielder (putouts + assists + errors). |
| `e` | `string` | Errors charged to the fielder. |
| `ci` | `string` | Times the batter reached base on catcher's interference. |
| `pb` | `string` | Passed balls charged to the catcher. |
| `sba` | `string` | Stolen bases allowed while this catcher was behind the plate. |
| `csb` | `string` | Runners caught stealing while this catcher was behind the plate. |
| `idp` | `string` | Times the batter grounded into a double play. |
| `tp` | `string` | Triple plays the player took part in. |
| `sbapct` | `string` | Stolen-base success rate allowed by the catcher, as a PROPORTION on 0-1 (e.g. 0.625), not a percentage. |
| `season` | `number \| bigint` | Season year. |
| `team` | `string` | School name as the box page writes it. |
| `player_id` | `string` | stats.ncaa.org id of the player that season, as in load_ncaa_baseball_rosters(); null on a team's total row, where name is the school. |

## `loadNcaaBaseballPlayerBattingFromPbp`

Release: [ncaa_baseball_player_batting_from_pbp](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_player_batting_from_pbp) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_player_batting_from_pbp/ncaa_baseball_player_batting_from_pbp_{season}.parquet`

:::caution[Coverage]
Not official statistics: batting lines added up from the plays, for the seasons whose stats.ncaa.org box pages list the players but no numbers (2013 and 2015-2023; 2014 has official lines in load_ncaa_baseball_player_stats). One row per listed player with a batting play in the game. A batter whose name in the plays fits no listed player, or fits two teammates, has no row (1.4-3.1% of plate appearances a season), and games without plays are absent: the file covers 25-42% of the games in 2013, 2015 and 2016, so do not read season totals there, 91% in 2017, 98% in 2019 and all of them in the other seasons. Stolen bases and caught stealing are undercounted (when a player had one, 84-86% and 91-93% match); pitching and fielding are not included.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2013) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballPlayerBattingFromPbp({ seasons: 2023, columns: ['contest_id', 'team', 'name', 'pa', 'h'] });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_player_batting_from_pbp(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballPlayerBattingFromPbpRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | stats.ncaa.org contest id of the game. |
| `game_date` | `string` | Date of the game as the NCAA page writes it. |
| `team` | `string` | School name as the play-by-play writes it. |
| `team_id` | `string` | stats.ncaa.org id of the team that season. |
| `number` | `string` | Uniform number the box page lists for the player. |
| `name` | `string` | Player name the box page lists. |
| `position` | `string` | Position the box page lists for the player. |
| `pa` | `number \| bigint` | Plate appearances found in the plays. |
| `ab` | `number \| bigint` | At bats found in the plays. |
| `r` | `number \| bigint` | Runs scored by the player in the plays. |
| `h` | `number \| bigint` | Hits found in the plays. |
| `2b` | `number \| bigint` | Doubles hit by the batter. |
| `3b` | `number \| bigint` | Triples hit by the batter. |
| `hr` | `number \| bigint` | Home runs hit by the batter. |
| `rbi` | `number \| bigint` | Runs batted in credited in the play text. |
| `bb` | `number \| bigint` | Walks drawn by the batter. |
| `hbp` | `number \| bigint` | Times the batter was hit by a pitch. |
| `k` | `number \| bigint` | Times the batter struck out. |
| `sf` | `number \| bigint` | Sacrifice flies hit by the batter. |
| `sh` | `number \| bigint` | Sacrifice hits (bunts) laid down by the batter. |
| `sb` | `number \| bigint` | Stolen bases on plays of their own; steals inside another play are missed. |
| `cs` | `number \| bigint` | Times the runner was caught stealing; undercounted, because one inside another play is missed. |
| `season` | `number \| bigint` | Calendar year the season was played in. |

## `loadNcaaBaseballSituationalStats`

Release: [ncaa_baseball_situational_stats](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_situational_stats) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_situational_stats/ncaa_baseball_situational_stats_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2012) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballSituationalStats({ seasons: 2025 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_situational_stats(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballSituationalStatsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `contest_id` | `string` | NCAA contest identifier for the game the row belongs to, stored as a string such as `6317419`. |
| `team_seq` | `number \| bigint` | Side indicator for the row: 0 and 1 distinguish the two teams in the contest. |
| `player` | `string` |  |
| `position` | `string` | Position the NCAA baseball feed reports for the player. |
| `with_runrs` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- plate appearances with runners on base. |
| `hits_scorepos` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- at-bats with runners in scoring position. |
| `vs_lhp` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- batting against left-handed pitching. |
| `vs_rhp` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- batting against right-handed pitching. |
| `leadoff_pct` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- leadoff batters reaching base; despite the name it is a pair string, not a percentage. |
| `rbi3rd` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- chances to drive in a runner from third. |
| `h_pinchit` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- pinch-hitting appearances. |
| `adv_ops` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- advancing-opportunity situations. |
| `with_2_outs` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- plate appearances with two outs. |
| `with_runrs2` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- secondary runners-on split emitted by the feed. |
| `with_scorepos2` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- secondary runners-in-scoring-position split emitted by the feed. |
| `bases_empty` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- plate appearances with the bases empty. |
| `bases_loaded` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- plate appearances with the bases loaded. |
| `category` | `string` | Category label. |
| `source` | `string` | Source. |
| `espn_game_id` | `string` |  |
| `game_key` | `string` | NCAA contest identifier for the game the row belongs to; the join key to the other ncaa_baseball_* tables. |
| `game_date` | `string` | Game date (YYYY-MM-DD). |
| `location` | `string` | Team city/region (e.g. "Los Angeles"). |
| `attendance` | `number \| bigint` | Reported attendance (NA on the redesigned page). |
| `runners` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- plate appearances with runners on base. |
| `vs_lhb` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- pitching against left-handed batters. |
| `with_2outs` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- two-out split under the feed's second, unpunctuated key (distinct column from with_2_outs). |
| `emtpy` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- bases-empty split under the upstream feed's misspelled key ('emtpy', sic). |
| `with_scorepos` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- plate appearances with runners in scoring position. |
| `with_runners2` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- secondary runners-on split emitted by the feed alongside with_runrs2. |
| `vs_rhb` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- pitching against right-handed batters. |
| `field_pct` | `string` | Situational split as a 'successes-opportunities' pair string (e.g. '5-13'), not a numeric rate -- fielding chances handled cleanly; despite the name it is a pair string, not a fielding percentage. |
| `season` | `number \| bigint` | Season year. |

## `loadNcaaBaseballGames`

Release: [ncaa_baseball_games](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_games) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_games/ncaa_baseball_games_{season}.parquet`

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2012) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballGames({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_games(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballGamesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_key` | `string` | NCAA contest identifier for the game the row belongs to; the join key to the other ncaa_baseball_* tables. |
| `contest_id` | `string` | NCAA contest identifier for the game, issued by the NCAA and holding the same kind of id as `game_key`. |
| `game_pbp_id` | `string` | stats.ncaa.org play-by-play (contest) identifier. |
| `season` | `number \| bigint` | Season year. |
| `source` | `string` | Source. |
| `espn_game_id` | `string` |  |
| `away_team` | `string` | Away team name. |
| `away_final` | `number \| bigint` | Final runs scored by the away team. |
| `home_team` | `string` | Home team name. |
| `home_final` | `number \| bigint` | Final runs scored by the home team. |

## `loadMlbGroups`

Release: [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_groups/mlb_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. mlb:al-east) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbGroups();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mlb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (calendar year). |
| `last_season` | `number` | Last season in which the group had at least one member (calendar year). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadMlbGroupSeasons`

Release: [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_groups/mlb_group_seasons.parquet`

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
const rows = await sdv.mlb.loadMlbGroupSeasons();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mlb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (calendar year). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadMlbGroupAliases`

Release: [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_groups/mlb_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (espn, mlb) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbGroupAliases();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mlb"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: espn, mlb); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (calendar year); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (calendar year); null = unbounded (still in use). |

## `loadMlbTeamGroupSeasons`

Release: [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_groups/mlb_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team per season: the SDV subdivision, conference and division group ids the team belonged to that season (null where a level does not apply), the team name as of that season, where the membership came from, and whether a second source agreed (null when only one source covers the season). team_id is a string: the ESPN team id where ESPN covers the team, otherwise the MLB Stats API id; team_id_source names the id space. season is the calendar year; seasons 1901-2026.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1901) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbTeamGroupSeasons({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mlb"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (calendar year). |
| `team_id` | `string` | Team id as a string: the ESPN team id where ESPN covers the team, otherwise the league's own id; team_id_source says which. |
| `team_id_source` | `string` | Id space of team_id (in this table: espn, mlb). |
| `team_name` | `string` | Team name as of that season, not today's. |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season (e.g. FBS / FCS, Division I); null where the league has no subdivision level. |
| `conference_id` | `string` | SDV group_id of the team's conference that season; null where the team had no conference (an independent, or a season played without conferences). |
| `division_id` | `string` | SDV group_id of the team's division that season; null where the level does not apply. |
| `source` | `string` | Source the membership was taken from -- the most reliable per-season source for that era. |
| `sources_agree` | `boolean` | Whether a second source agreed on the membership; null when only one source covers the season. |
| `notes` | `string` | Builder notes on the team-season, such as a source disagreement or which of several listed memberships was kept. |

## `loadNcaaBaseballGroups`

Release: [ncaa_baseball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_groups/ncaa_baseball_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. ncaa_baseball:acc) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballGroups();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_baseball"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (calendar year). |
| `last_season` | `number` | Last season in which the group had at least one member (calendar year). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadNcaaBaseballGroupSeasons`

Release: [ncaa_baseball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_groups/ncaa_baseball_group_seasons.parquet`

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
const rows = await sdv.mlb.loadNcaaBaseballGroupSeasons();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_baseball"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (calendar year). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadNcaaBaseballGroupAliases`

Release: [ncaa_baseball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_groups/ncaa_baseball_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (ncaa, sdv) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballGroupAliases();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_baseball"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: ncaa, sdv); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (calendar year); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (calendar year); null = unbounded (still in use). |

## `loadNcaaBaseballTeamGroupSeasons`

Release: [ncaa_baseball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_groups/ncaa_baseball_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team, id space and season: the SDV subdivision, conference and division group ids the team belonged to that season (null where a level does not apply), the team name as of that season, where the membership came from, and whether a second source agreed (null when only one source covers the season). team_id is a string in the id space team_id_source names: every D-I team has an ncaa_org row (the stats.ncaa.org org id) and, where the ncaa_baseball_crosswalk maps the school, a copy under its ESPN college-baseball team id (team_id_source espn, notes ncaa_org_id=N). The two id spaces overlap (an ESPN id can be another school's NCAA org id), so filter on team_id_source before joining on team_id. season is the calendar year; seasons 2010-2026.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2010) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballTeamGroupSeasons({ seasons: 2024 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_baseball"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (calendar year). |
| `team_id` | `string` | Team id as a string: the ESPN team id where ESPN covers the team, otherwise the league's own id; team_id_source says which. |
| `team_id_source` | `string` | Id space of team_id (in this table: ncaa_org). |
| `team_name` | `string` | Team name as of that season, not today's. |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season (e.g. FBS / FCS, Division I); null where the league has no subdivision level. |
| `conference_id` | `string` | SDV group_id of the team's conference that season; null where the team had no conference (an independent, or a season played without conferences). |
| `division_id` | `string` | SDV group_id of the team's division that season; null where the level does not apply. |
| `source` | `string` | Source the membership was taken from -- the most reliable per-season source for that era. |
| `sources_agree` | `boolean` | Whether a second source agreed on the membership; null when only one source covers the season. |
| `notes` | `string` | Builder notes on the team-season, such as a source disagreement or which of several listed memberships was kept. |

## `loadMlbTeamAliases`

Release: [mlb_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_groups/mlb_team_aliases.parquet`

:::caution[Coverage]
One season-less file: every id and name another source (cbs, fox, mlb, yahoo) uses for a team, keyed on the ESPN team id (team_id, a string; team_id_source = espn), with the seasons the source shows it on that team (valid_from / valid_to, inclusive; both null for an undated curated map). id_kind says whether source_id is the source's id for this sport's team or one id for every sport of a school; a name-only row has a null source_id. A source id means something only within its source (Fox 25 is not ESPN 25), so filter on source before joining on source_id. Seasons are the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbTeamAliases();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_team_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbTeamAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mlb"). |
| `team_id` | `string` | ESPN team id the alias points to, as a string (e.g. "150"); the same id as team_id in load_mlb_team_group_seasons. Join on it to reach ESPN team data. |
| `team_id_source` | `string` | Id space of team_id; always "espn" in this table. |
| `source` | `string` | Provider that uses this id or name (in this table: cbs, fox, mlb, yahoo). |
| `source_id` | `string` | The source's own id for the team (e.g. Fox 25, Yahoo nba.t.1); null for a name-only row. It means something only within its source (Fox 25 is Ohio State, ESPN 25 is California), so filter on source first. |
| `id_kind` | `string` | "team" when source_id is the source's id for this sport's team, or "school" when it is one id for every sport of a school (the stats.ncaa.org org id, 247Sports institutionKey, On3 orgKey). |
| `name_kind` | `string` | Kind of label in value: "name" or "abbreviation"; null when the row carries only an id. An id with both a name and an abbreviation is two rows. |
| `value` | `string` | The source's own spelling of the team name or abbreviation; null when the row carries only an id. |
| `valid_from` | `number` | First season the source shows this id or name on the team, inclusive (calendar year); null, with valid_to, for an undated curated map. |
| `valid_to` | `number` | Last season the source shows this id or name on the team, inclusive (calendar year); null, with valid_from, for an undated curated map. A gap in the source splits the window into two rows. |
| `match_method` | `string` | How the row was tied to the ESPN team: "deterministic" (a formula or shared key, e.g. Yahoo \{league\}.t.\{espn id\}; CFBD ids are ESPN ids), "crosswalk" (carried from a published crosswalk leg), "curated" (a cited map), or for a hand-captured team directory row "alias", "exact_name" (normalized name) or "dict" (curated name dictionary). |
| `evidence` | `string` | The release asset or sportsdataverse/sdv-reference-data file the row came from. |

## `loadMlbParkDimensions`

Release: [mlb_parks](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_parks) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_parks/mlb_park_dimensions.parquet`

:::caution[Coverage]
One season-less file, seasons 2001 on: one row per MLB venue per season (regular-season, spring-training, neutral and international sites) from the MLB Stats API venues endpoint, with fence distances in feet at MLB's seven markers, capacity, turf, roof, azimuth, elevation and coordinates as of that season. venue_id is the MLB Stats API venue id (venue.id in game feeds), a whole number as in load_mlb_schedule; venue_name is the name in use that season. The API lags or misses some fence moves: cited corrections (such as Camden Yards, Kauffman Stadium, Petco Park, T-Mobile Park, Comerica Park and Citizens Bank Park), and lidar readings of which way Target Field and Truist Park face and of where Sutter Health Park is, are applied and described in notes, which is null on uncorrected rows.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbParkDimensions();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_park_dimensions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbParkDimensionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mlb"). |
| `season` | `number` | Season the row describes (calendar year, 2001 on). |
| `venue_id` | `string` | MLB Stats API venue id (venue.id in MLB game feeds and schedules); joins load_mlb_schedule on season and venue_id. |
| `venue_name` | `string` | Venue name as of that season (e.g. PacBell Park 2001-03, SBC Park 2004-05, AT&T Park 2006-18, Oracle Park 2019-), not today's name. |
| `retro_park_id` | `string` | Retrosheet park id (e.g. "BOS07") from the MLB Stats API's cross-reference; null for most spring-training and minor-league parks. |
| `left_line_ft` | `number` | Distance in feet from home plate to the fence at the left-field foul pole. |
| `left_ft` | `number` | Distance in feet from home plate to the fence at MLB's left-field marker. |
| `left_center_ft` | `number` | Distance in feet from home plate to the fence at MLB's left-center marker; a park may re-label which point this is (Oracle Park's reads 364 through 2019, then the 399 ft deep left-center). |
| `center_ft` | `number` | Distance in feet from home plate to the fence in straightaway center field. |
| `right_center_ft` | `number` | Distance in feet from home plate to the fence at MLB's right-center marker. |
| `right_ft` | `number` | Distance in feet from home plate to the fence at MLB's right-field marker. |
| `right_line_ft` | `number` | Distance in feet from home plate to the fence at the right-field foul pole. |
| `capacity` | `number` | Seating capacity that season. |
| `turf_type` | `string` | Playing surface: "Grass" or "Artificial Turf". |
| `roof_type` | `string` | Roof: "Open", "Retractable" or "Dome". |
| `azimuth_deg` | `number` | MLB's azimuthAngle: degrees clockwise from north of the line from home plate to center field (Fenway Park 45, Progressive Field 0). Target Field and Truist Park are measured from USGS lidar instead, since MLB's values for them are wrong (see notes). |
| `elevation_ft` | `number` | Elevation of the venue in feet above sea level. |
| `latitude` | `number` | Latitude of the venue in decimal degrees. |
| `longitude` | `number` | Longitude of the venue in decimal degrees. |
| `notes` | `string` | Null unless a curated correction applies to the row; then which columns changed, from what to what, why, and the citation. |

## `loadMlbParkOutlines`

Release: [mlb_parks](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_parks) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_parks/mlb_park_outlines.parquet`

:::caution[Coverage]
One season-less file: the shape of the outfield wall in fair territory at 21 MLB parks, one row per half degree from the left-field line (-45) to the right-field line (45), measured in USGS 3DEP airborne lidar (public domain). An outline is one survey, and holds for the seasons around it in which the park's posted distances did not change, valid_from to valid_to; a park whose wall moved can have two (Camden Yards, Oracle Park), and parks or seasons with no usable survey are absent. To pick one, filter venue_id and valid_from \<= season \<= valid_to. Good to about 3 ft; no wall heights, no foul territory. x_ft and y_ft are feet from home plate, y toward second base, ready to draw under a spray chart. venue_id joins load_mlb_park_dimensions and load_mlb_schedule.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbParkOutlines();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_park_outlines(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbParkOutlinesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("mlb"). |
| `venue_id` | `string` | MLB Stats API venue id (venue.id in MLB game feeds and schedules); joins load_mlb_park_dimensions. |
| `valid_from` | `number` | First season the outline holds for, the first of the run of seasons around the survey in which the park's posted distances stayed the same. |
| `valid_to` | `number` | Last season the outline holds for; it grows each year while the park's posted distances stay the same. |
| `bearing_deg` | `number` | Degrees from the line through home plate and second base, -45 (left-field line) to 45 (right-field line), every half degree. |
| `distance_ft` | `number` | Level distance in feet from the back tip of home plate to the wall at this bearing. At -45 and 45 it is the foul pole's, where the survey shows the pole. |
| `x_ft` | `number` | Feet to the right of the line from home plate to second base (negative toward left field). |
| `y_ft` | `number` | Feet from home plate along the line to second base. |
| `returns` | `number` | Laser returns on the wall within a degree of the bearing; 0 where the wall is drawn straight across a gap. |
| `survey` | `string` | Name of the USGS lidar survey the outline was measured in. |
| `surveyed_on` | `Date` | Day the survey was flown; null for older surveys whose files carry no date. |
| `left_pole_ft` | `number` | Distance in feet from home plate to the left-field foul pole; null where the survey does not show it. |
| `right_pole_ft` | `number` | Distance in feet from home plate to the right-field foul pole; null where the survey does not show it. |
| `home_latitude` | `number` | Latitude of home plate in decimal degrees, from the same survey. |
| `home_longitude` | `number` | Longitude of home plate in decimal degrees, from the same survey. |
| `azimuth_deg` | `number` | Degrees clockwise from north of the line from home plate to second base. |

## `loadMlbDepthCharts`

Release: [espn_mlb_depthcharts](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_depthcharts) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mlb_depthcharts/depthcharts_{season}.parquet`

:::caution[Coverage]
ESPN MLB team depth charts, snapshotted daily by cfbfastR-cfb-data's espn_depthcharts_daily_snapshot (parser: sportsdataverse.espn_snapshots.parse_depthchart_snapshot): one row per (as_of_date, team, position slot, depth rank), so filter to one as_of_date (the latest is the current chart) before counting players; one player can hold several slots. Only season 2026 is published: first snapshot 2026-09-08, 94 snapshot dates through 2026-12-15 (2026-10-05, 11-23, 11-30, 12-07 and 12-09 have no snapshot), so it covers the end of the regular season, the postseason and the offseason. A season with no asset is skipped.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbDepthCharts({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_depth_charts(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbDepthChartsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Date of the daily snapshot the row belongs to; one ESPN depth chart per team per as_of_date, so filter to one date (the latest is the current chart). |
| `league` | `string` | League slug of the source ESPN depth chart, always 'mlb'. |
| `season` | `number \| bigint` | ESPN season, the calendar year of the MLB season (2026). |
| `season_type` | `number \| bigint` | ESPN season type in the team's payload at capture: 2 regular season (rows through 2026-11-11), 3 postseason (2026-09-29 to 11-12), 4 offseason (from 2026-11-13); teams can differ on the same date. |
| `team_id` | `string` | ESPN MLB team id of the depth chart (Int64, e.g. 1 for the Baltimore Orioles). |
| `team_display_name` | `string` | Full team name as ESPN displays it (e.g. 'Baltimore Orioles', 'Athletics'). |
| `team_abbreviation` | `string` | ESPN team abbreviation (e.g. 'BAL', 'ATH'). |
| `group_id` | `string` | ESPN depth-chart group id; MLB teams publish a single group, 1. |
| `group_name` | `string` | Name of the ESPN depth-chart group, 'Depth Chart' for every MLB row. |
| `position_slot` | `string` | Lower-case position key of the slot on the chart (p, rp, cl, c, 1b, 2b, 3b, ss, lf, cf, rf, dh). |
| `position_id` | `string` | ESPN position id of the slot (1 P, 0 RP, 17 CL, 2 C, 3 1B, 4 2B, 5 3B, 6 SS, 7 LF, 8 CF, 9 RF, 10 DH). |
| `position_abbreviation` | `string` | Upper-case position abbreviation of the slot (P, RP, CL, C, 1B, 2B, 3B, SS, LF, CF, RF, DH). |
| `position_name` | `string` | Full position name of the slot (e.g. 'Relief Pitcher', 'First Baseman'). On 2026-09-22 ESPN served the field spots as 'First Base', 'Center Field' and so on, so group on position_slot. |
| `depth_rank` | `number \| bigint` | Order of the athlete within the slot, 1 = first listed (up to 17, in the rp slot, in 2026); a player can hold several slots on one day. |
| `athlete_id` | `string` | ESPN athlete id of the listed player (Int64). |
| `athlete_display_name` | `string` | Player's full name as ESPN displays it. |
| `athlete_short_name` | `string` | Player's abbreviated name as ESPN displays it (e.g. 'A. Ashby'). |
| `espn_timestamp` | `string` | ESPN's payload timestamp at capture, ISO 8601 UTC text. In 2026 it falls inside that day's capture run (e.g. '2026-09-08T17:05:42Z'; the 2026-12-08 run ended past midnight UTC), so it marks when ESPN served the chart, not a last-edited time. |

## `loadNcaaSoftballEspnTeamCrosswalk`

Release: [ncaa_softball_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_softball_crosswalk/ncaa_softball_espn_team_crosswalk.parquet`

:::caution[Coverage]
One season-less file: one row per stats.ncaa.org D-I softball team-season (unique season, ncaa_team_id), 1982-2025 (the source, a Feb 2025 stats.ncaa.org scrape, ends at 2025), each mapped to ESPN's college-softball team id, a third ESPN id system (Alabama: 560 in softball, 148 in baseball, 333 in football and basketball). espn_team_id is published as a numeric string and cast to Int64; it is null for the 41 unmatched team-seasons, whose 9 schools are listed in the release's csv-only ncaa_softball_espn_unmatched table (no loader). Conference labels are sparse: '-' on nearly every row before 1997 and on 232 of 233 rows in 1998, so conference_id is null there.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaSoftballEspnTeamCrosswalk();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_softball_espn_team_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaSoftballEspnTeamCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season of the team-season (the spring year, Int64), 1982-2025. |
| `ncaa_team_id` | `string` | stats.ncaa.org org id of the school (Int64): stable across seasons (not a per-season team id), the same id space as the ncaa_org team_id in sdv-reference-data's ncaa_softball groups tables. |
| `ncaa_season_team_id` | `string` | stats.ncaa.org per-season team id; always null for softball, since the softball source has none (the column keeps the baseball crosswalk's layout). |
| `ncaa_team` | `string` | stats.ncaa.org's name for the school as given in the source scrape; one name per school across all its seasons here (e.g. 'Ball St.', 'App State'). |
| `ncaa_conference` | `string` | stats.ncaa.org's conference label for the team-season. The scrape writes today's conference names into past seasons (Arizona reads 'Pac-12' from 1997); '-' means none listed, and a few independents carry the school's own name or 'DI Independent'. |
| `conference_id` | `string` | SDV group id of the team's conference that season (e.g. 'ncaa_softball:sec'), mapped from ncaa_conference; null for an independent or a '-' label. |
| `espn_team_id` | `string` | ESPN college-softball team id (Int64, cast from the published numeric string), e.g. 560 for Alabama; one ESPN id per school across seasons. Null for the 41 unmatched team-seasons. |
| `espn_display_name` | `string` | ESPN's display name for the team (e.g. 'Alabama Crimson Tide'), from sdv-reference-data's snapshot of ESPN's college-softball team list (446 teams, 2026-11-02): today's name, not the season's; null when unmatched. |
| `espn_location` | `string` | ESPN's location name for the team (e.g. 'Alabama'), from sdv-reference-data's snapshot of ESPN's college-softball team list (446 teams, 2026-11-02): today's name, not the season's; null when unmatched. |
| `espn_mascot` | `string` | ESPN's team name field, the mascot (e.g. 'Crimson Tide'), from sdv-reference-data's snapshot of ESPN's college-softball team list (446 teams, 2026-11-02): today's name, not the season's; null when unmatched. |
| `espn_abbreviation` | `string` | ESPN's abbreviation for the team (e.g. 'ALA'), from sdv-reference-data's snapshot of ESPN's college-softball team list (446 teams, 2026-11-02): today's name, not the season's; null when unmatched. |
| `match_method` | `string` | How espn_team_id was found: 'exact' (the normalized stats.ncaa.org name matches one ESPN softball team), 'school_hint' (the school's ESPN basketball name, from the mbb/wbb crosswalks, matches one), 'alias' (curated/ncaa_softball_espn_aliases.csv, checked by hand) or 'unmatched' (espn_team_id null). The build can also emit 'org' and 'ambiguous'; neither occurs in the published asset. |

## `loadNcaaSoftballEspnSchools`

Release: [ncaa_softball_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_softball_crosswalk/ncaa_softball_espn_schools.parquet`

:::caution[Coverage]
One row per NCAA school (ncaa_team_id) that played D-I softball in 1982-2025 (343 schools): its latest stats.ncaa.org name, first and last D-I season, and its one ESPN college-softball team id, the school-level roll-up of load_ncaa_softball_espn_team_crosswalk. espn_team_id is published as a numeric string and cast to Int64; it is null for the 9 unmatched schools (the rows of the release's csv-only ncaa_softball_espn_unmatched table; none played D-I softball after 2014).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaSoftballEspnSchools();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_softball_espn_schools(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaSoftballEspnSchoolsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `ncaa_team_id` | `string` | stats.ncaa.org org id of the school (Int64), stable across seasons; one row per id. |
| `ncaa_team` | `string` | stats.ncaa.org's name for the school in its latest D-I season (e.g. 'Abilene Christian'). |
| `first_season` | `number \| bigint` | First D-I softball season of the school in the crosswalk (spring year, Int64); a school can have gaps between first_season and last_season. |
| `last_season` | `number \| bigint` | Last D-I softball season of the school in the crosswalk (spring year, Int64); 2025 for a current D-I program, as the crosswalk ends at 2025. |
| `espn_team_id` | `string` | The school's ESPN college-softball team id (Int64, cast from the published numeric string), e.g. 560 for Alabama; null for the 9 schools with no ESPN match. |
| `espn_display_name` | `string` | ESPN's display name for that team (e.g. 'Abilene Christian Wildcats'), from ESPN's college-softball team list snapshot (2026-11-02); null when unmatched. |

## `loadMlbLahmanPeople`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/people.parquet`

:::caution[Coverage]
One season-less file: every person in the database, with birth, death, size, hands and career dates, and their Retrosheet and Baseball Reference ids. For MLB player ids, join load_mlb_chadwick_register() with left_on='retro_id', right_on='key_retro'. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanPeople();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_people(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanPeopleRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `id` | `string` | Row number in the source; no other table uses it. |
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. One row each: players, managers and others with a Hall of Fame vote or award. |
| `birth_year` | `number \| bigint` | Year of birth; null when unknown. |
| `birth_month` | `number \| bigint` | Month of birth; null when unknown. |
| `birth_day` | `number \| bigint` | Day of birth; null when unknown. |
| `birth_city` | `string` | City of birth; null when unknown. |
| `birth_country` | `string` | Country of birth; null when unknown. |
| `birth_state` | `string` | State of birth; null when unknown. |
| `death_year` | `number \| bigint` | Year of death; null for the living or unknown. |
| `death_month` | `number \| bigint` | Month of death; null for the living or unknown. |
| `death_day` | `number \| bigint` | Day of death; null for the living or unknown. |
| `death_country` | `string` | Country of death; null for the living or unknown. |
| `death_state` | `string` | State of death; null for the living or unknown. |
| `death_city` | `string` | City of death; null for the living or unknown. |
| `name_first` | `string` | First name the player used. |
| `name_last` | `string` | Last name, with no suffix split off. |
| `name_given` | `string` | Given names, usually first and middle. |
| `weight` | `number \| bigint` | Playing weight in pounds. |
| `height` | `number \| bigint` | Height in inches. |
| `bats` | `string` | Batting hand: R, L or B for both. |
| `throws` | `string` | Throwing hand: R or L; B or S, on six people, for both. |
| `debut` | `Date` | Date of the first major league game; null for people who never played in one, and for nearly all who played only in the Negro Leagues. |
| `bbref_id` | `string` | Baseball Reference id (bbrefID). Joins key_bbref in load_mlb_chadwick_register(). 12 ids sit on two people each. |
| `final_game` | `Date` | Date of the last major league game (finalGame); null for players still active, for many last seen in 2023 or 2024, and for nearly everyone without a debut date. |
| `retro_id` | `string` | Retrosheet id (retroID). Joins the load_mlb_retrosheet_* player ids, and key_retro in load_mlb_chadwick_register(), whose key_mlbam is MLB's id. 21 ids sit on two people each, so check a join for repeated rows. |

## `loadMlbLahmanTeams`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/teams.parquet`

:::caution[Coverage]
One season-less file: one row per team and season, 1871 on, with standings, team batting, pitching and fielding totals, attendance and park factors. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanTeams();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_teams(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanTeamsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `year_id` | `string` | Season, as a year (yearID). |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. With year_id it is the key of the other tables' team columns. |
| `franch_id` | `string` | Franchise id (franchID), the same across a team's moves and renames. Joins teams to teams_franchises. |
| `div_id` | `string` | Division: E, C or W; null in a season without divisions. |
| `rank` | `number \| bigint` | Position in the division's or league's final standings. |
| `g` | `number \| bigint` | Games played by the team. |
| `g_home` | `number \| bigint` | Home games played (Ghome). |
| `w` | `number \| bigint` | Wins. For Negro League teams, only games within the league, while player statistics cover all major league opponents; for independent teams, all games. |
| `l` | `number \| bigint` | Losses. For Negro League teams, only games within the league; for independent teams, all games. |
| `div_win` | `boolean` | True for a division winner; null in a season without division winners, 1994 included. |
| `wc_win` | `boolean` | True for a wild card team; null in a season without wild cards. |
| `lg_win` | `boolean` | True for the league champion; null where the source has no answer. |
| `ws_win` | `boolean` | True for the World Series winner; null where the source has no answer, as in a season without one. |
| `r` | `number \| bigint` | Runs scored, not runs allowed. |
| `ab` | `number \| bigint` | Official at bats. |
| `h` | `number \| bigint` | Hits by the team's batters. |
| `doubles` | `number \| bigint` | Doubles (2B in the source). |
| `triples` | `number \| bigint` | Triples (3B in the source). |
| `hr` | `number \| bigint` | Home runs by the team's batters. |
| `bb` | `number \| bigint` | Walks drawn by the team's batters. |
| `so` | `number \| bigint` | Strikeouts by the team's batters. |
| `sb` | `number \| bigint` | Bases stolen by the batter or team. |
| `cs` | `number \| bigint` | Times the team was caught stealing. |
| `hbp` | `number \| bigint` | Times the team's batters were hit by a pitch. Null for AL and NL teams from 1876 to 1886 and 1911 to 1969; for 1911 on, sum the batting table. |
| `sf` | `number \| bigint` | Sacrifice flies by the team's batters. Null for AL and NL teams before 1970; for 1954 to 1969, sum the batting table. |
| `ra` | `number \| bigint` | Runs scored by opponents. |
| `er` | `number \| bigint` | Earned runs allowed. |
| `era` | `number` | Team earned run average. |
| `cg` | `number \| bigint` | Complete games by the team's pitchers. |
| `sho` | `number \| bigint` | Shutouts by the team's pitchers. |
| `sv` | `number \| bigint` | Saves by the team's pitchers. |
| `ip_outs` | `number \| bigint` | Outs pitched, innings times 3 (IPouts). |
| `ha` | `number \| bigint` | Hits allowed by the team. |
| `hra` | `number \| bigint` | Home runs allowed by the team. |
| `bba` | `number \| bigint` | Walks allowed by the team. |
| `soa` | `number \| bigint` | Strikeouts by the team's pitchers. |
| `e` | `number \| bigint` | Errors by the team. |
| `dp` | `number \| bigint` | Double plays turned by the team. |
| `fp` | `number` | Team fielding percentage. |
| `name` | `string` | Team's full name that season. |
| `park` | `string` | Name of the team's home ballpark. |
| `attendance` | `number \| bigint` | Home attendance for the season. |
| `bpf` | `number \| bigint` | Three-year park factor for batters; 100 is neutral. |
| `ppf` | `number \| bigint` | Three-year park factor for pitchers; 100 is neutral. |
| `team_id_br` | `string` | Team id used by Baseball Reference (teamIDBR). |
| `team_id_lahman45` | `string` | Team id used in version 4.5 of this database (teamIDlahman45). |
| `team_id_retro` | `string` | Team id used by Retrosheet (teamIDretro). Joins the load_mlb_retrosheet_* team columns. |

## `loadMlbLahmanTeamsFranchises`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/teams_franchises.parquet`

:::caution[Coverage]
One season-less file: one row per franchise, tying together the team ids it has used. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanTeamsFranchises();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_teams_franchises(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanTeamsFranchisesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `franch_id` | `string` | Franchise id (franchID), the same across a team's moves and renames. Joins teams to teams_franchises. |
| `franch_name` | `string` | Franchise name (franchName). |
| `active` | `string` | Y for a franchise still playing, N for one that is not, NA for a National Association franchise. |
| `na_assoc` | `string` | Franchise id on the other side of the National Association (NAassoc): on an Association franchise the later one it became, such as ATL for BNA, and on the later one the Association franchise. |

## `loadMlbLahmanTeamsHalf`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/teams_half.parquet`

:::caution[Coverage]
One season-less file: team records by half for the split seasons, 1892 to 1981. Negro League rows cover only the half's first-place team, without a record. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanTeamsHalf();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_teams_half(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanTeamsHalfRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `year_id` | `string` | Season, as a year (yearID). |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `half` | `number \| bigint` | Half of the split season: 1 or 2. |
| `div_id` | `string` | Division: E, C or W; null in a season without divisions. |
| `div_win` | `boolean` | The source holds only N (false) and blank here. |
| `rank` | `number \| bigint` | Position in the half's standings. |
| `g` | `number \| bigint` | Games played in the half. |
| `w` | `number \| bigint` | Wins in the half. |
| `l` | `number \| bigint` | Losses in the half. |

## `loadMlbLahmanParks`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/parks.parquet`

:::caution[Coverage]
One season-less file: one row per major league ballpark. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanParks();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_parks(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanParksRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `id` | `string` | Id in the source, from 256 up; no other table uses it. |
| `park_alias` | `string` | Other names of the ballpark, separated by semicolons. |
| `park_key` | `string` | Ballpark id (parkkey), such as NYC16. Joins home_games, and parkid in load_mlb_retrosheet_ballparks() for all but 30 parks. |
| `park_name` | `string` | Name of the ballpark. |
| `city` | `string` | City the ballpark is in. |
| `state` | `string` | State or province. |
| `country` | `string` | Country, as an abbreviation. |

## `loadMlbLahmanHomeGames`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/home_games.parquet`

:::caution[Coverage]
One season-less file: one row per team, season and ballpark: home games played there, with dates and attendance. AL, NL, FL and the 19th-century leagues, without the Negro Leagues. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanHomeGames();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_home_games(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanHomeGamesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `year_id` | `string` | Season, as a year (yearkey in the source). |
| `lg_id` | `string` | League (leaguekey in the source). NA is the National Association, not a missing value. |
| `team_id` | `string` | Lahman team id for that season (teamkey in the source). Join teams on year_id and team_id. |
| `park_key` | `string` | Ballpark id (parkkey), such as NYC16. Joins home_games to parks. |
| `span_first` | `Date` | Date of the team's first home game at the park that season. |
| `span_last` | `Date` | Date of the team's last home game at the park that season. |
| `games` | `number \| bigint` | Home games the team played at the park. |
| `openings` | `number \| bigint` | Dates with attendance; fewer than games when there were doubleheaders. 0 on 190 rows up to 1911 means unknown. |
| `attendance` | `number \| bigint` | Total attendance at the park for the team's games. 0 on 190 rows up to 1911 means unknown; the zeros of 2020 are real. |

## `loadMlbLahmanBatting`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/batting.parquet`

:::caution[Coverage]
One season-less file: one row per player, season and stint with a team, 1871 on. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanBatting();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_batting(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanBattingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `year_id` | `string` | Season, as a year (yearID). |
| `stint` | `number \| bigint` | Order of the player's stints in the season, from 1: a player traded once has stints 1 and 2. 298 player seasons, all in the Negro Leagues or with independent teams, have no stint 1. |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `g` | `number \| bigint` | Games played in the season with that team. |
| `ab` | `number \| bigint` | Official at bats. |
| `r` | `number \| bigint` | Runs scored, not runs allowed. |
| `h` | `number \| bigint` | Hits by the batter. |
| `doubles` | `number \| bigint` | Doubles (2B in the source). |
| `triples` | `number \| bigint` | Triples (3B in the source). |
| `hr` | `number \| bigint` | Home runs by the batter. |
| `rbi` | `number \| bigint` | Runs batted in (RBI). |
| `sb` | `number \| bigint` | Bases stolen by the batter or team. |
| `cs` | `number \| bigint` | Times caught stealing. |
| `bb` | `number \| bigint` | Walks, intentional ones included. |
| `so` | `number \| bigint` | Strikeouts by the batter. |
| `ibb` | `number \| bigint` | Intentional walks received. |
| `hbp` | `number \| bigint` | Times hit by a pitch. |
| `sh` | `number \| bigint` | Sacrifice hits (bunts). |
| `sf` | `number \| bigint` | Sacrifice flies; null before the statistic was kept. |
| `gidp` | `number \| bigint` | Times grounded into a double play. |

## `loadMlbLahmanPitching`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/pitching.parquet`

:::caution[Coverage]
One season-less file: one row per pitcher, season and stint with a team, 1871 on. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanPitching();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_pitching(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanPitchingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `year_id` | `string` | Season, as a year (yearID). |
| `stint` | `number \| bigint` | Order of the player's stints in the season, from 1: a player traded once has stints 1 and 2. 298 player seasons, all in the Negro Leagues or with independent teams, have no stint 1. |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `w` | `number \| bigint` | Wins credited to the pitcher. |
| `l` | `number \| bigint` | Losses charged to the pitcher. |
| `g` | `number \| bigint` | Games the pitcher appeared in. |
| `gs` | `number \| bigint` | Games started as pitcher. |
| `cg` | `number \| bigint` | Complete games pitched. |
| `sho` | `number \| bigint` | Shutouts pitched. |
| `sv` | `number \| bigint` | Saves credited to the pitcher. |
| `ip_outs` | `number \| bigint` | Outs recorded, innings pitched times 3 (IPouts). |
| `h` | `number \| bigint` | Hits allowed by the pitcher. |
| `er` | `number \| bigint` | Earned runs allowed. |
| `hr` | `number \| bigint` | Home runs allowed. |
| `bb` | `number \| bigint` | Walks issued by the pitcher. |
| `so` | `number \| bigint` | Strikeouts by the pitcher. |
| `ba_opp` | `number` | Opponents' batting average (BAOpp), as published. 9.99, on 173 Federal League rows of 1914 and 1915, stands for missing; four 1925 Negro League values above 1 are errors. |
| `era` | `number` | Earned run average, as published; null when no out was recorded. |
| `ibb` | `number \| bigint` | Intentional walks issued. |
| `wp` | `number \| bigint` | Wild pitches thrown. |
| `hbp` | `number \| bigint` | Batters hit by a pitch. |
| `bk` | `number \| bigint` | Balks committed. |
| `bfp` | `number \| bigint` | Batters faced by the pitcher (BFP). 0 on 68 Federal League rows of 1914 and 1915 whose pitcher recorded outs: unknown there. |
| `gf` | `number \| bigint` | Games finished in relief. |
| `r` | `number \| bigint` | Runs allowed, earned or not. |
| `sh` | `number \| bigint` | Sacrifice hits by opposing batters. |
| `sf` | `number \| bigint` | Sacrifice flies by opposing batters. |
| `gidp` | `number \| bigint` | Double plays grounded into by opposing batters. |

## `loadMlbLahmanFielding`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/fielding.parquet`

:::caution[Coverage]
One season-less file: one row per player, season, stint and position, 1871 on. Outfield positions are one row, OF: see load_mlb_lahman_fielding_of_split. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanFielding();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_fielding(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanFieldingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `year_id` | `string` | Season, as a year (yearID). |
| `stint` | `number \| bigint` | Order of the player's stints in the season, from 1: a player traded once has stints 1 and 2. 298 player seasons, all in the Negro Leagues or with independent teams, have no stint 1. |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `pos` | `string` | Position: P, C, 1B, 2B, 3B, SS or OF, with a few PH and PR rows in the Negro Leagues. |
| `g` | `number \| bigint` | Games at the position. |
| `gs` | `number \| bigint` | Games started at the position. |
| `inn_outs` | `number \| bigint` | Time in the field as outs, innings times 3 (InnOuts). Null when unknown; so is 0 on most 1925 rows of the NNL and ECL. |
| `po` | `number \| bigint` | Putouts in the field. |
| `a` | `number \| bigint` | Assists in the field. |
| `e` | `number \| bigint` | Errors in the field. |
| `dp` | `number \| bigint` | Double plays taken part in. |
| `pb` | `number \| bigint` | Passed balls, for catchers. |
| `wp` | `number \| bigint` | Wild pitches while catching; 0 or null at other positions. |
| `sb` | `number \| bigint` | Bases stolen against the catcher. |
| `cs` | `number \| bigint` | Runners caught stealing by the catcher. |
| `zr` | `number \| bigint` | Zone rating (ZR). The source fills it only for some catchers, 1954 to 1969. |

## `loadMlbLahmanFieldingOf`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/fielding_of.parquet`

:::caution[Coverage]
One season-less file: games by outfield position, 1871 to 1955, without the Negro Leagues. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanFieldingOf();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_fielding_of(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanFieldingOfRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `year_id` | `string` | Season, as a year (yearID). |
| `stint` | `number \| bigint` | Order of the player's stints in the season, from 1: a player traded once has stints 1 and 2. 298 player seasons, all in the Negro Leagues or with independent teams, have no stint 1. |
| `g_lf` | `number \| bigint` | Games in left field (Glf). |
| `g_cf` | `number \| bigint` | Games in center field (Gcf). |
| `g_rf` | `number \| bigint` | Games in right field (Grf). |

## `loadMlbLahmanFieldingOfSplit`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/fielding_of_split.parquet`

:::caution[Coverage]
One season-less file: fielding at LF, CF and RF, 1891 on, for the seasons in which the position is known: AL and NL from 1954, Negro Leagues and independent teams 1891 to 1948. For earlier AL and NL seasons see load_mlb_lahman_fielding_of. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanFieldingOfSplit();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_fielding_of_split(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanFieldingOfSplitRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `year_id` | `string` | Season, as a year (yearID). |
| `stint` | `number \| bigint` | Order of the player's stints in the season, from 1: a player traded once has stints 1 and 2. 298 player seasons, all in the Negro Leagues or with independent teams, have no stint 1. |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `pos` | `string` | Outfield position: LF, CF or RF. |
| `g` | `number \| bigint` | Games at the position. |
| `gs` | `number \| bigint` | Games started at the position. |
| `inn_outs` | `number \| bigint` | Time in the field as outs, innings times 3 (InnOuts). 0 means unknown on most 1925 rows of the NNL and ECL. |
| `po` | `number \| bigint` | Putouts in the field. |
| `a` | `number \| bigint` | Assists in the field. |
| `e` | `number \| bigint` | Errors in the field. |
| `dp` | `number \| bigint` | Double plays taken part in. |
| `pb` | `number \| bigint` | Always 0 or null: a catcher's column. |
| `wp` | `number \| bigint` | Always null: the source has the column but no value. |
| `sb` | `number \| bigint` | Nearly always 0 or null: a catcher's column. |
| `cs` | `number \| bigint` | Always 0 or null: a catcher's column. |
| `zr` | `number \| bigint` | Always null: the source has the column but no value. |

## `loadMlbLahmanAppearances`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/appearances.parquet`

:::caution[Coverage]
One season-less file: one row per player, season and team: games at each position. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanAppearances();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_appearances(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanAppearancesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `year_id` | `string` | Season, as a year (yearID). |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `g_all` | `number \| bigint` | Total games played. |
| `gs` | `number \| bigint` | Games started at any position. |
| `g_batting` | `number \| bigint` | Games in which the player batted. |
| `g_defense` | `number \| bigint` | Games in which the player played in the field. |
| `g_p` | `number \| bigint` | Games as pitcher. |
| `g_c` | `number \| bigint` | Games as catcher. |
| `g_1b` | `number \| bigint` | Games as first baseman. |
| `g_2b` | `number \| bigint` | Games as second baseman. |
| `g_3b` | `number \| bigint` | Games as third baseman. |
| `g_ss` | `number \| bigint` | Games as shortstop. |
| `g_lf` | `number \| bigint` | Games as left fielder. |
| `g_cf` | `number \| bigint` | Games as center fielder. |
| `g_rf` | `number \| bigint` | Games as right fielder. |
| `g_of` | `number \| bigint` | Games as an outfielder; a game at two outfield positions counts once. |
| `g_dh` | `number \| bigint` | Games as designated hitter. |
| `g_ph` | `number \| bigint` | Games as pinch hitter. |
| `g_pr` | `number \| bigint` | Games as pinch runner. |

## `loadMlbLahmanManagers`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/managers.parquet`

:::caution[Coverage]
One season-less file: one row per manager, team and season, in order of service. A few Negro League teams have no known manager. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanManagers();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_managers(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanManagersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman id (playerID) of the manager. Joins people. |
| `year_id` | `string` | Season, as a year (yearID). |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `inseason` | `number \| bigint` | Order of the managers within the team's season, from 1. |
| `g` | `number \| bigint` | Games managed with the team. |
| `w` | `number \| bigint` | Games won as manager. |
| `l` | `number \| bigint` | Games lost as manager. |
| `rank` | `number \| bigint` | Team's position in the final standings. |
| `plyr_mgr` | `boolean` | True for a player-manager (plyrMgr); null for three managers. |

## `loadMlbLahmanManagersHalf`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/managers_half.parquet`

:::caution[Coverage]
One season-less file: manager records by half for the split seasons, 1892 to 1981. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanManagersHalf();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_managers_half(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanManagersHalfRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman id (playerID) of the manager. Joins people. |
| `year_id` | `string` | Season, as a year (yearID). |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `inseason` | `number \| bigint` | Order of the managers within the team's season, from 1. |
| `half` | `number \| bigint` | Half of the split season: 1 or 2. |
| `g` | `number \| bigint` | Games managed in the half. |
| `w` | `number \| bigint` | Games won in the half. |
| `l` | `number \| bigint` | Games lost in the half. |
| `rank` | `number \| bigint` | Team's position in the half's standings. |

## `loadMlbLahmanBattingPost`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/batting_post.parquet`

:::caution[Coverage]
One season-less file: postseason batting, one row per player, team and round, 1884 on. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanBattingPost();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_batting_post(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanBattingPostRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `year_id` | `string` | Season, as a year (yearID). |
| `round` | `string` | Postseason round code: WS, ALCS, NLCS, ALDS1, NLWC and so on, with Negro League rounds such as NWS (Negro World Series). |
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `g` | `number \| bigint` | Games played in the round. |
| `ab` | `number \| bigint` | Official at bats. |
| `r` | `number \| bigint` | Runs scored, not runs allowed. |
| `h` | `number \| bigint` | Hits by the batter. |
| `doubles` | `number \| bigint` | Doubles (2B in the source). |
| `triples` | `number \| bigint` | Triples (3B in the source). |
| `hr` | `number \| bigint` | Home runs by the batter. |
| `rbi` | `number \| bigint` | Runs batted in (RBI). |
| `sb` | `number \| bigint` | Bases stolen by the batter or team. |
| `cs` | `number \| bigint` | Times caught stealing. |
| `bb` | `number \| bigint` | Walks, intentional ones included. |
| `so` | `number \| bigint` | Strikeouts by the batter. |
| `ibb` | `number \| bigint` | Intentional walks received. |
| `hbp` | `number \| bigint` | Times hit by a pitch. |
| `sh` | `number \| bigint` | Sacrifice hits (bunts). |
| `sf` | `number \| bigint` | Sacrifice flies; null before the statistic was kept. |
| `gidp` | `number \| bigint` | Times grounded into a double play. |

## `loadMlbLahmanPitchingPost`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/pitching_post.parquet`

:::caution[Coverage]
One season-less file: postseason pitching, one row per pitcher, team and round, 1884 on. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanPitchingPost();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_pitching_post(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanPitchingPostRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `year_id` | `string` | Season, as a year (yearID). |
| `round` | `string` | Postseason round code: WS, ALCS, NLCS, ALDS1, NLWC and so on, with Negro League rounds such as NWS (Negro World Series). |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `w` | `number \| bigint` | Wins credited to the pitcher. |
| `l` | `number \| bigint` | Losses charged to the pitcher. |
| `g` | `number \| bigint` | Games pitched in the round. |
| `gs` | `number \| bigint` | Games started as pitcher. |
| `cg` | `number \| bigint` | Complete games pitched. |
| `sho` | `number \| bigint` | Shutouts pitched. |
| `sv` | `number \| bigint` | Saves credited to the pitcher. |
| `ip_outs` | `number \| bigint` | Outs recorded, innings pitched times 3 (IPouts). |
| `h` | `number \| bigint` | Hits allowed by the pitcher. |
| `er` | `number \| bigint` | Earned runs allowed. |
| `hr` | `number \| bigint` | Home runs allowed. |
| `bb` | `number \| bigint` | Walks issued by the pitcher. |
| `so` | `number \| bigint` | Strikeouts by the pitcher. |
| `ba_opp` | `number` | Opponents' batting average (BAOpp), as published. |
| `era` | `number` | Earned run average, as published; null when no out was recorded. |
| `ibb` | `number \| bigint` | Intentional walks issued. |
| `wp` | `number \| bigint` | Wild pitches thrown. |
| `hbp` | `number \| bigint` | Batters hit by a pitch. |
| `bk` | `number \| bigint` | Balks committed. |
| `bfp` | `number \| bigint` | Batters faced by the pitcher (BFP). |
| `gf` | `number \| bigint` | Games finished in relief. |
| `r` | `number \| bigint` | Runs allowed, earned or not. |
| `sh` | `number \| bigint` | Sacrifice hits by opposing batters. |
| `sf` | `number \| bigint` | Sacrifice flies by opposing batters. |
| `gidp` | `number \| bigint` | Double plays grounded into by opposing batters. |

## `loadMlbLahmanFieldingPost`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/fielding_post.parquet`

:::caution[Coverage]
One season-less file: postseason fielding, one row per player, team, round and position, 1903 on. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanFieldingPost();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_fielding_post(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanFieldingPostRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `year_id` | `string` | Season, as a year (yearID). |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL, NL, earlier major leagues and Negro Leagues. NA is the National Association, not a missing value. |
| `round` | `string` | Postseason round code: WS, ALCS, NLCS, ALDS1, NLWC and so on, with Negro League rounds such as NWS (Negro World Series). |
| `pos` | `string` | Position: P, C, 1B, 2B, 3B, SS, LF, CF or RF. |
| `g` | `number \| bigint` | Games at the position. |
| `gs` | `number \| bigint` | Games started at the position. |
| `inn_outs` | `number \| bigint` | Time in the field as outs, innings times 3 (InnOuts). |
| `po` | `number \| bigint` | Putouts in the field. |
| `a` | `number \| bigint` | Assists in the field. |
| `e` | `number \| bigint` | Errors in the field. |
| `dp` | `number \| bigint` | Double plays taken part in. |
| `tp` | `number \| bigint` | Triple plays taken part in. |
| `pb` | `number \| bigint` | Passed balls, for catchers. |
| `sb` | `number \| bigint` | Bases stolen against the catcher. |
| `cs` | `number \| bigint` | Runners caught stealing by the catcher. |

## `loadMlbLahmanSeriesPost`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/series_post.parquet`

:::caution[Coverage]
One season-less file: one row per postseason series, 1884 on. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanSeriesPost();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_series_post(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanSeriesPostRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `year_id` | `string` | Season, as a year (yearID). |
| `round` | `string` | Postseason round code: WS, ALCS, NLCS, ALDS1, NLWC and so on, with Negro League rounds such as NWS (Negro World Series). |
| `team_id_winner` | `string` | Lahman team id of the series winner (teamIDwinner). |
| `lg_id_winner` | `string` | League of the series winner (lgIDwinner). |
| `team_id_loser` | `string` | Lahman team id of the series loser (teamIDloser). |
| `lg_id_loser` | `string` | League of the series loser (lgIDloser). |
| `wins` | `number \| bigint` | Games the series winner won. |
| `losses` | `number \| bigint` | Games the series winner lost. |
| `ties` | `number \| bigint` | Tied games in the series. |

## `loadMlbLahmanAllStar`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/all_star.parquet`

:::caution[Coverage]
One season-less file: All-Star rosters, 1933 on, East-West and other Negro League All-Star games included. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanAllStar();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_all_star(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanAllStarRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `year_id` | `string` | Season of the All-Star game (yearID). |
| `game_num` | `number \| bigint` | Game number; 0 when one game was played that season, null in the Negro Leagues, whose rows sum the season's games. |
| `game_id` | `string` | Retrosheet game id, such as ALS195607100; null for the Negro League games and for 1945, when no game was played. |
| `team_id` | `string` | Lahman team id (teamID). Join teams on year_id and team_id; five rows of the 1937 and 1939 North-South games are not there. |
| `lg_id` | `string` | League the player represented, East, West, North and South sides included. |
| `gp` | `number \| bigint` | 1 when the player got into the game, 0 when not; up to 2 in a Negro League row, which sums the season's games. |
| `starting_pos` | `string` | Position number of a starter (1 pitcher to 9 right field, 10 for DH). Text, since a row can list several: one per game in the Negro Leagues, such as 8;8, and 1;10 for Ohtani in 2021. |

## `loadMlbLahmanAwardsPlayers`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/awards_players.parquet`

:::caution[Coverage]
One season-less file: awards won by players: MVP, Cy Young, Gold Glove, Silver Slugger, player of the week and many more. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanAwardsPlayers();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_awards_players(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanAwardsPlayersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `award_id` | `string` | Name of the award (awardID), such as Most Valuable Player. |
| `year_id` | `string` | Season, as a year (yearID). |
| `lg_id` | `string` | League (lgID): AL or NL, ML for an award given across both, or AA for the American Association on two rows of the 1880s. |
| `tie` | `boolean` | True when the award was shared; null otherwise. The source marks only ties. |
| `notes` | `string` | Position for a fielding or batting award given by position, or the month or week of a periodic one. |

## `loadMlbLahmanAwardsManagers`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/awards_managers.parquet`

:::caution[Coverage]
One season-less file: awards won by managers. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanAwardsManagers();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_awards_managers(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanAwardsManagersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman id (playerID) of the manager. Joins people. |
| `award_id` | `string` | Name of the award (awardID), such as BBWAA Manager of the Year. |
| `year_id` | `string` | Season, as a year (yearID). |
| `lg_id` | `string` | League (lgID): AL or NL, or ML for an award given across both. |
| `tie` | `boolean` | True when the award was shared; null otherwise. The source marks only ties. |
| `notes` | `string` | Notes about the award. |

## `loadMlbLahmanAwardsSharePlayers`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/awards_share_players.parquet`

:::caution[Coverage]
One season-less file: voting results for player awards, one row per candidate. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanAwardsSharePlayers();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_awards_share_players(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanAwardsSharePlayersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `award_id` | `string` | Name of the award (awardID), such as Most Valuable Player. |
| `year_id` | `string` | Season, as a year (yearID). |
| `lg_id` | `string` | League (lgID): AL or NL, or ML for an award given across both. |
| `player_id` | `string` | Lahman player id (playerID) of the candidate. Joins people. |
| `points_won` | `number \| bigint` | Points received in the voting. |
| `points_max` | `number \| bigint` | Most points a candidate could receive. |
| `votes_first` | `number \| bigint` | First-place votes received. |

## `loadMlbLahmanAwardsShareManagers`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/awards_share_managers.parquet`

:::caution[Coverage]
One season-less file: voting results for manager awards, one row per candidate. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanAwardsShareManagers();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_awards_share_managers(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanAwardsShareManagersRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `award_id` | `string` | Name of the award (awardID), such as BBWAA Manager of the Year. |
| `year_id` | `string` | Season, as a year (yearID). |
| `lg_id` | `string` | League (lgID): AL or NL. |
| `player_id` | `string` | Lahman id (playerID) of the manager voted on. Joins people. |
| `points_won` | `number \| bigint` | Points received in the voting. |
| `points_max` | `number \| bigint` | Most points a candidate could receive. |
| `votes_first` | `number \| bigint` | First-place votes received. |

## `loadMlbLahmanHallOfFame`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/hall_of_fame.parquet`

:::caution[Coverage]
One season-less file: Hall of Fame voting, one row per candidate and ballot, 1936 on. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanHallOfFame();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_hall_of_fame(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanHallOfFameRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID) of the candidate. Joins people. |
| `year_id` | `string` | Year of the ballot (yearid in the source). |
| `voted_by` | `string` | Body that voted, such as BBWAA or Veterans (votedBy). |
| `ballots` | `number \| bigint` | Ballots cast in that vote. |
| `needed` | `number \| bigint` | Votes needed for election. |
| `votes` | `number \| bigint` | Votes received by the candidate. |
| `inducted` | `boolean` | True when that vote elected the candidate; null for the 14 candidates of the 2007 Veterans vote on contributors. |
| `category` | `string` | What the candidate was considered as, such as Player or Manager. |
| `needed_note` | `string` | Note about the threshold or the record in special votes. |

## `loadMlbLahmanCollegePlaying`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/college_playing.parquet`

:::caution[Coverage]
One season-less file: the colleges players played for. Seasons end in 2014; colleges of Negro League players have no year. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanCollegePlaying();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_college_playing(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanCollegePlayingRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `school_id` | `string` | School id (schoolID). Joins schools. |
| `year_id` | `string` | Year the player played for the school; null when unknown, as for the Negro Leagues. |

## `loadMlbLahmanSchools`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/schools.parquet`

:::caution[Coverage]
One season-less file: one row per college. load_mlb_lahman_college_playing uses all but 165 of the 1,287. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanSchools();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_schools(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanSchoolsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `school_id` | `string` | School id (schoolID). An older name of a school adds the first year it was used, such as illinoisst1857. |
| `name_full` | `string` | Full name of the school. |
| `city` | `string` | City the school is in. |
| `state` | `string` | State or province. |
| `country` | `string` | Country, as an abbreviation. |

## `loadMlbLahmanSalaries`

Release: [mlb_lahman](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/mlb_lahman) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/mlb_lahman/salaries.parquet`

:::caution[Coverage]
One season-less file: player salaries by season, 1985 to 2016, where the source stopped. From the Lahman Baseball Database (https://sabr.org/lahman-database/), copyright SABR, CC BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/): credit SABR, and share anything you adapt from the data under the same license.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbLahmanSalaries();
// snake_case alias (py/R parity): sdv.mlb.load_mlb_lahman_salaries(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbLahmanSalariesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `year_id` | `string` | Season, as a year (yearID). |
| `team_id` | `string` | Lahman team id for that season (teamID), such as NYA. Join teams on year_id and team_id. |
| `lg_id` | `string` | League (lgID): AL or NL. |
| `player_id` | `string` | Lahman player id (playerID), such as ruthba01. Joins every Lahman player table; people has the ids of other sources. |
| `salary` | `number \| bigint` | Salary for the season in US dollars, not adjusted for inflation. |

## `loadNcaaSoftballGroups`

Release: [ncaa_softball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_softball_groups/ncaa_softball_groups.parquet`

:::caution[Coverage]
One season-less file: one row per group lineage (the league, subdivisions, conferences, divisions) with the first and last season it had members. group_id is SDV's own id (e.g. ncaa_softball:acc) and names a lineage: a rename that keeps continuity keeps the id, a new body gets a new one, and notes records each call. Seasons are the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaSoftballGroups();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_softball_groups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaSoftballGroupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_softball"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `first_season` | `number` | First season in which the group had at least one member (calendar year). |
| `last_season` | `number` | Last season in which the group had at least one member (calendar year). |
| `notes` | `string` | Builder notes on the group: the lineage decisions behind its group_id and any source caveats. |

## `loadNcaaSoftballGroupSeasons`

Release: [ncaa_softball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_softball_groups/ncaa_softball_group_seasons.parquet`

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
const rows = await sdv.mlb.loadNcaaSoftballGroupSeasons();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_softball_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaSoftballGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_softball"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `season` | `number` | Season the row describes (calendar year). |
| `level` | `string` | Hierarchy level of the group: "league", "subdivision", "conference" or "division". |
| `name` | `string` | Full name of the group as of that season -- the label in use then, not today's name. |
| `short_name` | `string` | Short display name of the group as of that season. |
| `abbreviation` | `string` | Abbreviation of the group as of that season. |
| `parent_group_id` | `string` | group_id one level up as of that season (division -\> conference -\> subdivision -\> league); null at the top level or where no higher group applied that season. |
| `n_teams` | `number` | Number of member teams in the group that season. |

## `loadNcaaSoftballGroupAliases`

Release: [ncaa_softball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_softball_groups/ncaa_softball_group_aliases.parquet`

:::caution[Coverage]
One season-less file: every name, abbreviation, slug and source id that a source (ncaa, sdv) uses for a group, each with the seasons it is valid for (valid_from / valid_to, inclusive; null = unbounded). Match a source's conference or division label here to reach group_id.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaSoftballGroupAliases();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_softball_group_aliases(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaSoftballGroupAliasesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_softball"); the prefix of every group_id in it. |
| `group_id` | `string` | SDV group id, \{league\}:\{slug\}. It names a lineage: renames that keep continuity keep the id, and a new body (a new conference, or a merger the sources treat as new) gets a new one. |
| `source` | `string` | Source that uses this label or id (in this table: ncaa, sdv); "sdv" marks SDV's own labels. |
| `source_id` | `string` | The source's own id for the group (ESPN group id, NCAA conf_id, CFBD id, MLB division id) when it has one; null otherwise. |
| `name_kind` | `string` | Kind of label in value: "name", "short_name", "abbreviation", "slug" or "code". |
| `value` | `string` | The label exactly as the source writes it; match a source's conference or division label against it to reach group_id. |
| `valid_from` | `number` | First season the alias is valid for, inclusive (calendar year); null = unbounded. |
| `valid_to` | `number` | Last season the alias is valid for, inclusive (calendar year); null = unbounded (still in use). |

## `loadNcaaSoftballTeamGroupSeasons`

Release: [ncaa_softball_groups](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_softball_groups) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_softball_groups/ncaa_softball_team_group_seasons_{season}.parquet`

:::caution[Coverage]
One row per team, id space and season: the SDV subdivision, conference and division group ids the team belonged to that season (null where a level does not apply), the team name as of that season, where the membership came from, and whether a second source agreed. team_id is a string in the id space team_id_source names: every team has an ncaa_org row (the stats.ncaa.org org id) and, where the ncaa_softball_crosswalk maps the school, a copy under its ESPN college-softball team id (team_id_source espn, notes ncaa_org_id=N). The two id spaces overlap (an ESPN id can be another school's NCAA org id), so filter on team_id_source before joining on team_id. The source gives no conference for most teams in the earliest seasons, and the 2026 memberships are carried from stats.ncaa.org's 2026 baseball lists. season is the calendar year; seasons 1982-2026.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 1982) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaSoftballTeamGroupSeasons({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_softball_team_group_seasons(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaSoftballTeamGroupSeasonsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `league` | `string` | League code of the table ("ncaa_softball"); the prefix of every group_id in it. |
| `season` | `number` | Season of the membership (calendar year). |
| `team_id` | `string` | Team id as a string: the ESPN team id where ESPN covers the team, otherwise the league's own id; team_id_source says which. |
| `team_id_source` | `string` | Id space of team_id (in this table: ncaa_org, espn). The two overlap, so filter on this column before joining on team_id. |
| `team_name` | `string` | Team name as of that season, not today's. |
| `subdivision_id` | `string` | SDV group_id of the team's subdivision that season (e.g. FBS / FCS, Division I); null where the league has no subdivision level. |
| `conference_id` | `string` | SDV group_id of the team's conference that season; null where the team had no conference (an independent, or a season played without conferences). |
| `division_id` | `string` | SDV group_id of the team's division that season; null where the level does not apply. |
| `source` | `string` | Source the membership was taken from -- the most reliable per-season source for that era. |
| `sources_agree` | `boolean` | Whether ESPN's conference agreed with the membership; null when only one source covers the team and season (every season before 2026). |
| `notes` | `string` | Builder notes on the team-season, such as a source disagreement, a membership carried from another season's or sport's list, or ncaa_org_id=N on an ESPN copy. |

## `loadMlbCoaches`

Release: [espn_mlb_coaches](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_coaches) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mlb_coaches/coaches_{season}.parquet`

:::caution[Coverage]
ESPN's MLB managers as captured daily: one row per (snapshot day, manager), 30 a day. ESPN names no team for one manager a day so far, so team_id is null there. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbCoaches({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_coaches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbCoachesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). Every coach repeats on every snapshot, so filter to one as_of_date for the current list. |
| `league` | `string` | League code ("mlb" on every row). |
| `season` | `number \| bigint` | Season of the snapshot (Int64), the calendar year. |
| `coach_id` | `string` | ESPN coach id of the manager (Int64). |
| `first_name` | `string` | Manager's first name. |
| `last_name` | `string` | Manager's last name. |
| `team_id` | `string` | ESPN team id of the team they coach (Int64); null when ESPN's coach record names no team (one manager a day so far). Joins to the ESPN MLB teams and schedule datasets. |
| `experience` | `number \| bigint` | Years of experience as a manager, as ESPN lists it (Int64). |

## `loadMlbFutures`

Release: [espn_mlb_futures](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_futures) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mlb_futures/futures_{season}.parquet`

:::caution[Coverage]
ESPN's MLB futures board as captured daily: one row per (snapshot day, market, sportsbook, player or team). Every market so far is a team market, priced by ESPN BET. A market still open repeats on every as_of_date, so filter to one snapshot before counting. Snapshots start on December 16, 2026 and are only added to: ESPN serves no history. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbFutures({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_futures(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbFuturesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day of the snapshot (Date, UTC). A market still open repeats on every snapshot, so filter to one as_of_date before counting rows. |
| `league` | `string` | League code ("mlb" on every row). |
| `season` | `number \| bigint` | Season the market belongs to (Int64), the calendar year. |
| `future_id` | `string` | ESPN id of the futures market (Int64); with as_of_date, provider_id and the athlete or team id it keys the row. |
| `future_name` | `string` | Name of the futures market as ESPN writes it. |
| `provider_id` | `string` | ESPN id of the sportsbook that set the price (Int64; 58 = ESPN BET on every row so far). |
| `provider_name` | `string` | Name of the sportsbook that set the price. |
| `athlete_id` | `string` | ESPN athlete id of the player the price is for (Int64); null on every row so far, as all markets are team markets. |
| `team_id` | `string` | ESPN team id the price is for (Int64). |
| `value` | `string` | American price as ESPN writes it, a signed string ("+50000", "-150"). |
| `odds_american` | `number \| bigint` | value as a number (Int64): the profit on a 100 stake when positive, the stake that wins 100 when negative. |

## `loadMlbInjuries`

Release: [espn_mlb_injuries](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_injuries) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mlb_injuries/injuries_{season}.parquet`

:::caution[Coverage]
ESPN's MLB injury list as captured daily: one row per (snapshot day, athlete). A player still listed repeats on every as_of_date, so filter to one snapshot for the current list. Snapshots start on September 8, 2026 and are only added to: ESPN lists the present, not the past. season is the calendar year.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbInjuries({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_injuries(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbInjuriesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | UTC date the snapshot was taken. ESPN reports current state only, so the file stacks one snapshot per day (a rerun replaces that day's rows). |
| `league` | `string` | League code ("mlb" on every row). |
| `season` | `number \| bigint` | Season ESPN's injuries payload reports (Int64), the calendar year. |
| `team_id` | `string` | ESPN team id (Int64; joins to the ESPN roster and schedule assets). |
| `team_display_name` | `string` | Team's full display name on ESPN (e.g. Minnesota Twins). |
| `injury_id` | `string` | ESPN identifier of the injury record. |
| `athlete_id` | `string` | ESPN athlete id (Int64), recovered from the player-card link (or the headshot URL) because ESPN omits athlete.id on this endpoint. |
| `athlete_display_name` | `string` | Athlete's full name on ESPN. |
| `athlete_short_name` | `string` | Athlete's short name on ESPN (e.g. R. Helsley). |
| `athlete_position` | `string` | Position abbreviation (e.g. RP, CF). |
| `athlete_position_name` | `string` | Position name (e.g. Relief Pitcher). |
| `status` | `string` | Injury status as displayed (e.g. 15-Day-IL, Out). |
| `injury_date` | `string` | Date and time ESPN gives the injury record, ISO 8601 in UTC (e.g. 2026-09-08T20:42Z); can be long before as_of_date. |
| `type_id` | `string` | ESPN identifier of the injury status type. |
| `type_name` | `string` | ESPN constant naming the injury status (e.g. INJURY_STATUS_OUT). |
| `type_abbreviation` | `string` | Injury status abbreviation (e.g. IL15, O). |
| `type_description` | `string` | Injury status in words (e.g. out, 15-day IL). |
| `detail_type` | `string` | Body part or kind of injury from ESPN's details object (e.g. Knee, Ankle). |
| `detail_location` | `string` | Body region of the injury; null in every MLB row published so far. |
| `detail_detail` | `string` | Finer detail of the injury (e.g. Surgery, Strain); null when not given. |
| `detail_side` | `string` | Side of the body injured (Left, Right or Not Specified); null when not given. |
| `detail_return_date` | `string` | Expected return date as ESPN lists it, a YYYY-MM-DD string. |
| `detail_fantasy_status` | `string` | Fantasy-game status label (e.g. 15-Day IL, OUT). |
| `short_comment` | `string` | Short news note on the injury. |
| `long_comment` | `string` | Longer news note on the injury. |
| `source_id` | `string` | ESPN identifier of the injury record's source. |
| `source_description` | `string` | Where ESPN's injury record came from (e.g. basic/manual). |

## `loadMlbTransactions`

Release: [espn_mlb_transactions](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/espn_mlb_transactions) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/espn_mlb_transactions/transactions_{season}.parquet`

:::caution[Coverage]
ESPN's MLB transactions feed as captured daily since December 16, 2026: one row per team and day of moves, each kept once (unique transaction_key). ESPN's feed reached back to the start of January 2026 at the first capture, so moves of the season before are in the file too: go by transaction_date.
:::

| option | type | required | description |
|---|---|---|---|
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2026) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadMlbTransactions({ seasons: 2026 });
// snake_case alias (py/R parity): sdv.mlb.load_mlb_transactions(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadMlbTransactionsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `as_of_date` | `Date` | Day the transaction was first captured (Date, UTC), not the day it happened; see transaction_date. |
| `league` | `string` | League code ("mlb" on every row). |
| `season` | `number \| bigint` | Season ESPN's transactions feed reported at capture (Int64), the calendar year. It is the same on every row of the file, so moves made before that season began carry it too. |
| `transaction_date` | `Date` | Day ESPN dates the transaction, stored as midnight Pacific time in UTC (07:00 or 08:00 UTC). |
| `team_id` | `string` | ESPN team id of the team that made the move (Int64); joins to the ESPN MLB teams and schedule datasets. |
| `team_abbreviation` | `string` | ESPN abbreviation of the team that made the move. |
| `team_display_name` | `string` | Team's full display name on ESPN (e.g. Minnesota Twins). |
| `description` | `string` | ESPN's text of the team's moves that day; one row can describe several moves and several players. |
| `transaction_key` | `string` | SHA-1 key of the row, unique in the file: it is how a move already captured is not added twice. |

## `loadNcaaBaseballEspnTeamCrosswalk`

Release: [ncaa_baseball_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_crosswalk/ncaa_baseball_espn_team_crosswalk.parquet`

:::caution[Coverage]
One season-less file: one row per stats.ncaa.org D-I baseball team-season (unique season, ncaa_team_id), 2010-2026, each mapped to ESPN's college-baseball team id, a separate ESPN id system (Alabama: 148 in baseball, 560 in softball, 333 in football and basketball). espn_team_id is published as a numeric string and cast to Int64.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballEspnTeamCrosswalk();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_espn_team_crosswalk(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballEspnTeamCrosswalkRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Season of the team-season (the spring year, Int64), 2010-2026. |
| `ncaa_team_id` | `string` | stats.ncaa.org org id of the school (Int64), stable across seasons (not the per-season team id). |
| `ncaa_season_team_id` | `string` | stats.ncaa.org per-season team id (Int64), the one in its team page links; null on 14 rows. |
| `ncaa_team` | `string` | stats.ncaa.org's name for the school (e.g. 'A&M-Corpus Christi'). |
| `ncaa_conference` | `string` | Conference of the team that season, as stats.ncaa.org names it. |
| `conference_id` | `string` | SDV group id of the team's conference that season (e.g. 'ncaa_baseball:sec'), mapped from ncaa_conference; null on 7 rows, all independents. |
| `espn_team_id` | `string` | ESPN college-baseball team id (Int64, cast from the published numeric string), e.g. 148 for Alabama; one ESPN id per school across seasons. |
| `espn_display_name` | `string` | ESPN's display name for the team (e.g. 'Akron Zips'): today's name, not the season's. |
| `espn_location` | `string` | ESPN's location name for the team (e.g. 'Akron'): today's name, not the season's. |
| `espn_mascot` | `string` | ESPN's team name field, the mascot (e.g. 'Zips'): today's name, not the season's. |
| `espn_abbreviation` | `string` | ESPN's abbreviation for the team (e.g. 'AKR'): today's, not the season's. |
| `match_method` | `string` | How espn_team_id was found: 'exact' (the normalized stats.ncaa.org name matches one ESPN baseball team), 'school_hint' (the school's ESPN basketball name matches one) or 'alias' (checked by hand). |

## `loadNcaaBaseballEspnSchools`

Release: [ncaa_baseball_crosswalk](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/ncaa_baseball_crosswalk) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/ncaa_baseball_crosswalk/ncaa_baseball_espn_schools.parquet`

:::caution[Coverage]
One row per NCAA school (ncaa_team_id) that played D-I baseball in 2010-2026 (323 schools): its latest stats.ncaa.org name, first and last D-I season, and its one ESPN college-baseball team id, the school-level roll-up of load_ncaa_baseball_espn_team_crosswalk. espn_team_id is published as a numeric string and cast to Int64.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.mlb.loadNcaaBaseballEspnSchools();
// snake_case alias (py/R parity): sdv.mlb.load_ncaa_baseball_espn_schools(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadNcaaBaseballEspnSchoolsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `ncaa_team_id` | `string` | stats.ncaa.org org id of the school (Int64), stable across seasons; one row per id. |
| `ncaa_team` | `string` | stats.ncaa.org's name for the school in its latest D-I season (e.g. 'Abilene Christian'). |
| `first_season` | `number \| bigint` | First D-I baseball season of the school in the crosswalk (spring year, Int64), 2010 at the earliest; a school can have gaps between first_season and last_season. |
| `last_season` | `number \| bigint` | Last D-I baseball season of the school in the crosswalk (spring year, Int64); 2026 for a current D-I program. |
| `espn_team_id` | `string` | The school's ESPN college-baseball team id (Int64, cast from the published numeric string), e.g. 148 for Alabama. |
| `espn_display_name` | `string` | ESPN's display name for that team (e.g. 'Abilene Christian Wildcats'). |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
