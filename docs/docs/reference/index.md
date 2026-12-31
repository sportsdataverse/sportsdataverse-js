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

Some leagues additionally ship **native (non-ESPN) API** wrappers — NBA Stats API (stats.nba.com) (`nba`), WNBA Stats API (stats.wnba.com) (`wnba`), NBA G League Stats API (stats.nba.com) (`nbagl`), NBL Rosetta proxy (NBL, WNBL, NBL1) (`nbl`), FIBA digital API and game pages + FIBA digital API and game pages + FIBA digital API and game pages (`fiba`), KenPom (`mbb`), NFL.com Shield API + PFF Developer API + NFL Pro (Next Gen Stats) + Sleeper fantasy API + NFL.com team trends (`nfl`), MLB Stats API + Baseball Savant / Statcast (`mlb`), NHL api-web (game feed) + NHL EDGE (player tracking) + NHL Stats REST + NHL Records (`nhl`), UEFA + FIFA + OpenLigaDB + Football-Data.co.uk (`soccer`), MLS web API (`mls`), NWSL (StatsPerform SDP) (`nwsl`), Cricsheet (`cricket`), Premier Lacrosse League stats API + National Lacrosse League stats feed (`lacrosse`), PGA TOUR GraphQL API + LPGA and Epson Tour site data + DP World Tour page data + World Amateur Golf Ranking + Ladies European Tour (`golf`), WTA API (`tennis`), NASCAR results files + IndyCar results + MotoGP results API (`racing`), UFC event statistics files (`mma`), World Rugby API v3 (`rugby`), NRL.com page data (`rugby_league`), AFL API v2 + Squiggle API (`australian_football`), FIVB VIS web service + League One Volleyball site + Major League Volleyball site API (`volleyball`). They're listed in the **Native API** sections of each league page; the `native` column below counts them. The [Sources & coverage](/docs/sources) page lists every upstream source with its auth, ownership and parity.

| League | sport | ESPN slug | scopes | wrappers | native |
|---|---|---|---|---:|---:|
| [nba](../nba/) | `basketball` | `nba` | universal | 118 | 136 |
| [wnba](../wnba/) | `basketball` | `wnba` | universal | 118 | 113 |
| [nbagl](../nbagl/) | `basketball` | `nba-development` | universal | 114 | 94 |
| [nbl](../nbl/) | `basketball` | `nbl` | universal | 114 | 22 |
| [fiba](../fiba/) | `basketball` | `fiba` | universal | 114 | 173 |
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
| [nfl](../nfl/) | `football` | `nfl` | universal, football | 120 | 127 |
| [mlb](../mlb/) | `baseball` | `mlb` | universal, mlb | 119 | 117 |
| [nhl](../nhl/) | `hockey` | `nhl` | universal | 115 | 138 |
| [mch](../mch/) | `hockey` | `mens-college-hockey` | universal, ncaa | 120 | — |
| [wch](../wch/) | `hockey` | `womens-college-hockey` | universal, ncaa | 120 | — |
| [college_baseball](../college_baseball/) | `baseball` | `college-baseball` | universal, ncaa | 123 | — |
| [college_softball](../college_softball/) | `baseball` | `college-softball` | universal, ncaa | 122 | — |
| [ufl](../ufl/) | `football` | `ufl` | universal | 115 | — |
| [xfl](../xfl/) | `football` | `xfl` | universal | 114 | — |
| [cfl](../cfl/) | `football` | `cfl` | universal | 113 | — |
| [soccer](../soccer/) | `soccer` | `eng.1 *(param)*` | universal | 114 | 30 |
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
| [cricket](../cricket/) | `cricket` | `8048 *(param)*` | universal | 114 | 10 |
| [lacrosse](../lacrosse/) | `lacrosse` | `pll *(param)*` | universal, ncaa | 35 | 28 |
| [golf](../golf/) | `golf` | `pga *(param)*` | universal, golf | 46 | 66 |
| [tennis](../tennis/) | `tennis` | `atp *(param)*` | universal, ncaa, individual, tennis | 34 | 15 |
| [racing](../racing/) | `racing` | `f1 *(param)*` | universal, individual, racing | 35 | 32 |
| [mma](../mma/) | `mma` | `ufc *(param)*` | universal, individual, mma | 30 | 4 |
| [rugby](../rugby/) | `rugby` | `180659 *(param)*` | universal | 38 | 10 |
| [rugby_league](../rugby_league/) | `rugby-league` | `3 *(param)*` | universal | 43 | 8 |
| [australian_football](../australian_football/) | `australian-football` | `afl *(param)*` | universal | 36 | 15 |
| [volleyball](../volleyball/) | `volleyball` | `womens-college-volleyball *(param)*` | universal, ncaa | 46 | 22 |
| [water_polo](../water_polo/) | `water-polo` | `mens-college-water-polo *(param)*` | universal | 22 | — |
| [field_hockey](../field_hockey/) | `field-hockey` | `womens-college-field-hockey *(param)*` | universal, ncaa | 29 | — |
| [pwhl](../pwhl/) | `hockey` | `pwhl` | universal | 4 | — |

## Standalone provider namespaces

Native providers that aren't a single ESPN league — each gets its own `sdv.<namespace>` surface and reference page. Cross-sport providers (odds, cbs, …) live under **Providers** in the sidebar; sport-specific ones (`torvik` → Basketball, `hockeytech` → Hockey) nest under their sport.

| Namespace | sport | provider | wrappers |
|---|---|---|---:|
| [odds](./odds) | *cross-sport* | The Odds API, Polymarket, Kalshi | 33 |
| [recruiting](./recruiting) | *cross-sport* | 247Sports | 25 |
| [sports247](./sports247) | *cross-sport* | 247Sports RDB, 247Sports site pages | 47 |
| [cbs](./cbs) | *cross-sport* | CBS Sports | 82 |
| [fox](./fox) | *cross-sport* | Fox Sports | 38 |
| [yahoo](./yahoo) | *cross-sport* | Yahoo Sports (scores), Yahoo Sports | 107 |
| [hockeytech](./hockeytech) | Hockey | HockeyTech / LeagueStat | 16 |
| [torvik](./torvik) | Basketball | BartTorvik (T-Rank), BartTorvik women's (T-Rank) | 6 |
| [on3](./on3) | *cross-sport* | On3 Recruit Database | 78 |
| [asa](./asa) | Soccer | American Soccer Analysis | 16 |
| [espn_fantasy](./espn_fantasy) | *cross-sport* | ESPN Fantasy (public leagues) | 16 |
| [mfl](./mfl) | *cross-sport* | MyFantasyLeague API | 33 |
| [fleaflicker](./fleaflicker) | *cross-sport* | Fleaflicker API | 13 |
| [f1](./f1) | Racing | Jolpica F1 API (Ergast-compatible), OpenF1 API | 33 |
| [thesportsdb](./thesportsdb) | *cross-sport* | TheSportsDB | 12 |
| [espn_content](./espn_content) | *cross-sport* | ESPN content API | 3 |
| [euroleague](./euroleague) | Basketball | EuroLeague Competition Engine | 15 |
| [genius](./genius) | Basketball | Genius Sports LiveStats, Genius Sports LiveStats | 89 |
| [atrium](./atrium) | Basketball | Sportradar Atrium embed API, Sportradar Atrium embed API | 62 |
| [feb](./feb) | Basketball | Spanish FEB LiveStats + baloncestoenvivo | 11 |
| [laliganacional](./laliganacional) | Basketball | Liga Nacional and Liga Femenina (Argentina) | 11 |
| [cibacopa](./cibacopa) | Basketball | CIBACOPA (Mexico, Pacific coast) | 4 |
| [cebl](./cebl) | Basketball | CEBL stats API | 12 |
| [boxing](./boxing) | Boxing | Boxerbook API v1, Open Boxing | 8 |
| [sumo](./sumo) | Sumo | Sumo-API | 13 |
| [champion_data](./champion_data) | *cross-sport* | Champion Data match centres | 4 |
| [ncaa_gql](./ncaa_gql) | *cross-sport* | NCAA.com scoreboard GraphQL | 8 |
| [wpbl](./wpbl) | Baseball | Women's Pro Baseball League stats feed | 15 |
| [ausl](./ausl) | Baseball | AUSL site | 8 |
| [unrivaled](./unrivaled) | Basketball | Unrivaled page data | 9 |
| [ultimate](./ultimate) | Ultimate | UFA stats API | 6 |
| [aquatics](./aquatics) | Aquatics | World Aquatics site API | 16 |
| [sihf](./sihf) | Hockey | SIHF statistics API | 33 |
| [del](./del) | Hockey | eSports hokejovyzapis (DEL, ICEHL, EIHL, Metal Ligaen) | 12 |
| [icehl](./icehl) | Hockey | eSports hokejovyzapis (DEL, ICEHL, EIHL, Metal Ligaen) | 12 |
| [eihl](./eihl) | Hockey | eSports hokejovyzapis (DEL, ICEHL, EIHL, Metal Ligaen) | 9 |
| [metal](./metal) | Hockey | eSports hokejovyzapis (DEL, ICEHL, EIHL, Metal Ligaen) | 8 |
| [elh](./elh) | Hockey | hokej.cz (Czech Extraliga) | 8 |
| [liiga](./liiga) | Hockey | Liiga API | 23 |
| [shl](./shl) | Hockey | SHL site API | 27 |
| [ha](./ha) | Hockey | HockeyAllsvenskan site API | 11 |
| [nl](./nl) | Hockey | National League app API | 17 |
| [magnus](./magnus) | Hockey | Ligue Magnus | 11 |
| [khl](./khl) | Hockey | KHL (site REST + webcaster API), KHL (site REST + webcaster API) | 23 |
| [vhl](./vhl) | Hockey | VHL | 13 |
| [scb](./scb) | Basketball | SCB basketball API (BBL, DBBL) | 23 |
| [lba](./lba) | Basketball | Lega Basket Serie A | 19 |
| [lnp](./lnp) | Basketball | LNP (Italy, Serie A2) | 10 |
| [acb](./acb) | Basketball | ACB (Liga Endesa) | 45 |
| [ibba](./ibba) | Basketball | IBBA (Israeli Premier League) and Segev Stats, IBBA (Israeli Premier League) and Segev Stats | 22 |
| [vtb](./vtb) | Basketball | VTB United League, VTB United League | 38 |
| [kls](./kls) | Basketball | Košarkaška liga Srbije (Serbia) | 10 |
| [kzs](./kzs) | Basketball | KZS (Basketball Federation of Slovenia) | 23 |
| [lkl](./lkl) | Basketball | LKL (Lithuania) | 14 |
| [tbf](./tbf) | Basketball | TBF app API (BSL, TBL, KBSL) | 32 |
| [plk](./plk) | Basketball | PLK (Polish Basketball League) | 8 |
| [hunbasket](./hunbasket) | Basketball | Hunbasket | 12 |
| [proa](./proa) | Basketball | BARMER 2. Basketball Bundesliga ProA (Germany) | 12 |
| [aba](./aba) | Basketball | ABA League | 12 |
| [bnxt](./bnxt) | Basketball | BNXT League (Sportpress) | 28 |
| [dbl](./dbl) | Basketball | Basketligaen (Denmark, Sportality) | 25 |
| [wjbl](./wjbl) | Basketball | W League (Japan) | 19 |
| [kbl](./kbl) | Basketball | KBL (Korea) | 22 |
| [bleague](./bleague) | Basketball | B.LEAGUE (Japan) | 14 |
| [easl](./easl) | Basketball | EASL (third-party sync server over Sportradar DataCore) | 18 |
| [tpbl](./tpbl) | Basketball | TPBL (Taiwan) | 17 |
| [plg](./plg) | Basketball | P. LEAGUE+ (Taiwan) and Preciser, P. LEAGUE+ (Taiwan) and Preciser | 18 |
| [cba](./cba) | Basketball | CBA data API (China) | 27 |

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
