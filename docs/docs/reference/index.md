---
title: ESPN Reference
sidebar_label: Overview
sidebar_position: 0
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


# ESPN cross-league reference

Every league below exposes the same generated `espn<League><Endpoint>` surface (e.g. `espnNbaScoreboard`), bound from a single YAML source of truth. Each method is also available under its snake_case name (`espn_nba_scoreboard`) for parity with the Python / R packages. Pick a league for its full endpoint table, or try any call live in the [playground](/playground).

Every endpoint also accepts `{ parsed: true }` to return tidy rows instead of raw JSON — see [**ESPN parsed returns**](./espn-parsed-returns) for the column reference (148 endpoints across 43 parsers).

Some leagues additionally ship **native (non-ESPN) API** wrappers — NBA Stats API (stats.nba.com) (`nba`), WNBA Stats API (stats.wnba.com) (`wnba`), KenPom (`mbb`), NFL.com Shield API + PFF Developer API + NFL Pro (Next Gen Stats) (`nfl`), MLB Stats API + Baseball Savant / Statcast (`mlb`), NHL api-web (game feed) + NHL EDGE (player tracking) + NHL Stats REST + NHL Records (`nhl`), MLS web API (`mls`), NWSL (StatsPerform SDP) (`nwsl`). They're listed in the **Native API** sections of each league page; the `native` column below counts them. The [Sources & coverage](/docs/sources) page lists every upstream source with its auth, ownership and parity.

| League | sport | ESPN slug | scopes | wrappers | native |
|---|---|---|---|---:|---:|
| [nba](../nba/) | `basketball` | `nba` | universal | 118 | 136 |
| [wnba](../wnba/) | `basketball` | `wnba` | universal | 118 | 113 |
| [nbagl](../nbagl/) | `basketball` | `nba-development` | universal | 114 | — |
| [nbl](../nbl/) | `basketball` | `nbl` | universal | 114 | — |
| [fiba](../fiba/) | `basketball` | `fiba` | universal | 114 | — |
| [olympics_mbk](../olympics_mbk/) | `basketball` | `mens-olympics-basketball` | universal | 114 | — |
| [olympics_wbk](../olympics_wbk/) | `basketball` | `womens-olympics-basketball` | universal | 114 | — |
| [nbasl_lv](../nbasl_lv/) | `basketball` | `nba-summer-las-vegas` | universal | 114 | — |
| [nbasl_ut](../nbasl_ut/) | `basketball` | `nba-summer-utah` | universal | 114 | — |
| [nbasl_ca](../nbasl_ca/) | `basketball` | `nba-summer-california` | universal | 114 | — |
| [nbasl_sac](../nbasl_sac/) | `basketball` | `nba-summer-sacramento` | universal | 114 | — |
| [nbasl_orl](../nbasl_orl/) | `basketball` | `nba-summer-orlando` | universal | 114 | — |
| [nbasl_gs](../nbasl_gs/) | `basketball` | `nba-summer-golden-state` | universal | 114 | — |
| [mbb](../mbb/) | `basketball` | `mens-college-basketball` | universal, ncaa | 124 | 30 |
| [wbb](../wbb/) | `basketball` | `womens-college-basketball` | universal, ncaa | 124 | — |
| [cfb](../cfb/) | `football` | `college-football` | universal, ncaa, football | 127 | — |
| [nfl](../nfl/) | `football` | `nfl` | universal, football | 120 | 99 |
| [mlb](../mlb/) | `baseball` | `mlb` | universal, mlb | 119 | 117 |
| [nhl](../nhl/) | `hockey` | `nhl` | universal | 115 | 138 |
| [mch](../mch/) | `hockey` | `mens-college-hockey` | universal, ncaa | 120 | — |
| [wch](../wch/) | `hockey` | `womens-college-hockey` | universal, ncaa | 120 | — |
| [college_baseball](../college_baseball/) | `baseball` | `college-baseball` | universal, ncaa | 123 | — |
| [college_softball](../college_softball/) | `baseball` | `college-softball` | universal, ncaa | 122 | — |
| [ufl](../ufl/) | `football` | `ufl` | universal | 115 | — |
| [xfl](../xfl/) | `football` | `xfl` | universal | 114 | — |
| [cfl](../cfl/) | `football` | `cfl` | universal | 113 | — |
| [soccer](../soccer/) | `soccer` | `eng.1 *(param)*` | universal | 114 | — |
| [epl](../epl/) | `soccer` | `eng.1` | universal | 115 | — |
| [laliga](../laliga/) | `soccer` | `esp.1` | universal | 114 | — |
| [bundesliga](../bundesliga/) | `soccer` | `ger.1` | universal | 114 | — |
| [seriea](../seriea/) | `soccer` | `ita.1` | universal | 114 | — |
| [ligue1](../ligue1/) | `soccer` | `fra.1` | universal | 114 | — |
| [mls](../mls/) | `soccer` | `usa.1` | universal | 114 | 14 |
| [ligamx](../ligamx/) | `soccer` | `mex.1` | universal | 113 | — |
| [ucl](../ucl/) | `soccer` | `uefa.champions` | universal | 114 | — |
| [uel](../uel/) | `soccer` | `uefa.europa` | universal | 113 | — |
| [nwsl](../nwsl/) | `soccer` | `usa.nwsl` | universal | 113 | 9 |
| [wwc](../wwc/) | `soccer` | `fifa.wwc` | universal | 113 | — |
| [wc](../wc/) | `soccer` | `fifa.world` | universal | 113 | — |
| [cricket](../cricket/) | `cricket` | `8048 *(param)*` | universal | 114 | — |
| [lacrosse](../lacrosse/) | `lacrosse` | `pll *(param)*` | universal, ncaa | 35 | — |
| [golf](../golf/) | `golf` | `pga *(param)*` | universal, golf | 46 | — |
| [tennis](../tennis/) | `tennis` | `atp *(param)*` | universal, ncaa, individual, tennis | 34 | — |
| [racing](../racing/) | `racing` | `f1 *(param)*` | universal, individual, racing | 35 | — |
| [mma](../mma/) | `mma` | `ufc *(param)*` | universal, individual, mma | 30 | — |
| [rugby](../rugby/) | `rugby` | `180659 *(param)*` | universal | 38 | — |
| [rugby_league](../rugby_league/) | `rugby-league` | `3 *(param)*` | universal | 43 | — |
| [australian_football](../australian_football/) | `australian-football` | `afl *(param)*` | universal | 36 | — |
| [volleyball](../volleyball/) | `volleyball` | `womens-college-volleyball *(param)*` | universal, ncaa | 46 | — |
| [water_polo](../water_polo/) | `water-polo` | `mens-college-water-polo *(param)*` | universal | 22 | — |
| [field_hockey](../field_hockey/) | `field-hockey` | `womens-college-field-hockey *(param)*` | universal, ncaa | 29 | — |
| [pwhl](../pwhl/) | `hockey` | `pwhl` | universal | 4 | — |

## Standalone provider namespaces

Native providers that aren't a single ESPN league — each gets its own `sdv.<namespace>` surface and reference page. Cross-sport providers (odds, cbs, …) live under **Providers** in the sidebar; sport-specific ones (`torvik` → Basketball, `hockeytech` → Hockey) nest under their sport.

| Namespace | sport | provider | wrappers |
|---|---|---|---:|
| [odds](./odds) | *cross-sport* | The Odds API | 10 |
| [recruiting](./recruiting) | *cross-sport* | 247Sports | 25 |
| [sports247](./sports247) | *cross-sport* | 247Sports RDB, 247Sports site pages | 47 |
| [cbs](./cbs) | *cross-sport* | CBS Sports | 82 |
| [fox](./fox) | *cross-sport* | Fox Sports | 38 |
| [yahoo](./yahoo) | *cross-sport* | Yahoo Sports (scores), Yahoo Sports | 107 |
| [hockeytech](./hockeytech) | Hockey | HockeyTech / LeagueStat | 16 |
| [torvik](./torvik) | Basketball | BartTorvik (T-Rank), BartTorvik women's (T-Rank) | 6 |
| [on3](./on3) | *cross-sport* | On3 Recruit Database | 78 |
| [asa](./asa) | Soccer | American Soccer Analysis | 16 |

:::tip Same call, every league
```js
await sdv.nba.espnNbaScoreboard({});
await sdv.nfl.espnNflScoreboard({ week: 1, seasonType: 2 });
await sdv.soccer.espnSoccerScoreboard({ league: 'eng.1' });
```
:::

:::tip Native (non-ESPN) APIs
```js
await sdv.mlb.mlbSchedule({ sportId: 1, date: '2024-07-01' });
await sdv.nhl.nhlWebPbp({ gameId: 2023030417, parsed: true });
await sdv.nfl.nflStandings({ season: 2024, seasonType: 'REG', week: 1 });
```
:::

:::note v4 names
Since v4 every wrapper carries sdv-py's name (`athlete` → `player`, `event` → `game`, …). Pre-v4 names still work as deprecated aliases (one `DeprecationWarning` per name) — see [Deprecated names](./deprecations).
:::

## Dataset loaders

`load*` functions read the published SportsDataverse release assets (parquet) — play-by-play with EPA/WP, schedules, rosters, box scores, ratings, player value — the way sportsdataverse-py's `load_*` functions do. Node only.

| Namespace | loaders |
|---|---:|
| [cfb](../cfb/reference/loaders.md) | 105 |
| [mbb](../mbb/reference/loaders.md) | 55 |
| [mlb](../mlb/reference/loaders.md) | 80 |
| [nba](../nba/reference/loaders.md) | 92 |
| [nfl](../nfl/reference/loaders.md) | 84 |
| [nhl](../nhl/reference/loaders.md) | 57 |
| [pwhl](../pwhl/reference/loaders.md) | 24 |
| [soccer](../soccer/reference/loaders.md) | 8 |
| [venues](../venues/reference/loaders.md) | 2 |
| [wbb](../wbb/reference/loaders.md) | 53 |
| [wnba](../wnba/reference/loaders.md) | 58 |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
