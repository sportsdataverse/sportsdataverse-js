---
title: Dataset loaders
sidebar_label: Dataset loaders
sidebar_position: 1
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


# `sdv.venues` — dataset loaders

2 loaders reading the published sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadEspnVenues`](#loadespnvenues) | [venues](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/venues) | one asset |
| [`loadGameLocations`](#loadgamelocations) | [game_locations](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/game_locations) | 2001+ |

## `loadEspnVenues`

Release: [venues](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/venues) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/venues/espn_venues.parquet`

:::caution[Coverage]
One season-less file: one row per ESPN venue that an NBA, WNBA, NFL, NHL, college football or college basketball schedule names. Hand-written loader: `venues/venues_loaders.py`.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.venues.loadEspnVenues();
// snake_case alias (py/R parity): sdv.venues.load_espn_venues(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadEspnVenuesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `venue_id` | `string` | ESPN venue id; joins to venue_id in the ESPN schedule loaders. One id space across ESPN's sports. |
| `venue_name` | `string` | Venue name as ESPN lists it. |
| `city` | `string` | City of the venue. |
| `state` | `string` | State or province code of the venue; abroad often the country's name. |
| `country` | `string` | ISO 3166-1 alpha-2 country code of the venue ("US", "BS"). |
| `latitude` | `number` | Latitude in decimal degrees at the point geo_source names. |
| `longitude` | `number` | Longitude in decimal degrees at the point geo_source names. |
| `geo_source` | `string` | How the venue was placed: "wikidata" (the building), "curated_venue" (the building, placed by hand), "census_place" or "census_cousub" (the Census point of its city or township) or "curated_place" (its city, placed by hand). |
| `wikidata_id` | `string` | Wikidata item of the building; null when geo_source is not "wikidata". |
| `elevation_m` | `number` | Ground elevation in meters at the latitude and longitude. |
| `elev_source` | `string` | "usgs_epqs" (USGS 3DEP Elevation Point Query Service), "terrain_tiles" (Terrain Tiles, outside its coverage) or "curated" (by hand). |
| `tz` | `string` | IANA time zone of the venue ("America/Denver"). |
| `indoor` | `boolean` | Whether the playing surface is under a roof; a retractable roof counts, open or closed. ESPN's flag, corrected where it is wrong. An id ESPN uses for two buildings (2068, Richmond's stadium and its arena) has one answer. |
| `leagues` | `string` | Leagues whose schedules name the venue, comma separated ("mbb,nba,wbb"). |
| `first_season` | `number` | First season with a game there, as each league's schedule numbers its seasons. |
| `last_season` | `number` | Last season with a game there, as each league's schedule numbers its seasons. |
| `n_games` | `number` | Games of those leagues there, scheduled ones included. |
| `n_neutral_games` | `number` | How many of n_games were at a neutral site. |
| `notes` | `string` | Null unless a curated placement needs an explanation. |
| `nfl_stadium_id` | `string` | nflverse's code for the stadium ("DEN00"), its stadium_id; null for a venue it has no code for. Two venues can share one, as ESPN has two ids for some stadiums. |

## `loadGameLocations`

Release: [game_locations](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/game_locations) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/game_locations/{league}_game_locations_{season}.parquet`

:::caution[Coverage]
One file per league (nba, wnba, mbb, wbb, cfb, nfl, nhl, mlb, pwhl) and season: team_game_locations over the league's whole schedule, one row per team and game, built by `tools/build_game_locations.py`; the season being played is rebuilt daily. First seasons: 2001 cfb and mlb, 2002 nba, wnba and mbb, 2006 nfl, 2011 nhl, 2012 wbb, 2024 pwhl. Hand-written loader: `venues/venues_loaders.py`.
:::

| option | type | required | description |
|---|---|---|---|
| `league` | `string` | yes | one of `"nba"` (from 2002), `"wnba"` (from 2002), `"mbb"` (from 2002), `"wbb"` (from 2012), `"cfb"` (from 2001), `"nfl"` (from 2006), `"nhl"` (from 2011), `"mlb"` (from 2001), `"pwhl"` (from 2024) |
| `seasons` | `number \| number[]` | yes | season(s) to load (>= 2001) |
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.venues.loadGameLocations({ league: 'nba', seasons: 2025 });
// snake_case alias (py/R parity): sdv.venues.load_game_locations(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadGameLocationsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | Game id, as the league's schedule gives it (ESPN's, or the NHL's, MLB's or PWHL's own). |
| `season` | `number \| bigint` | Season, as the league's schedule numbers it (ending year for the NBA, NHL, PWHL and college basketball). |
| `season_type` | `number \| bigint` | Season type (2 regular season, 3 postseason). |
| `game_date` | `Date` | Date of the game. |
| `start_utc` | `Date` | Scheduled start in UTC; null when the schedule has no date. |
| `team_id` | `string` | Id of the team the row describes (ESPN's, or the NHL's, MLB's or PWHL's own). |
| `opponent_id` | `string` | The opponent's id, from the same source as team_id. |
| `is_home` | `boolean` | Whether the team is listed as the home team. |
| `neutral_site` | `boolean` | Whether the site is neutral; includes the 2020 bubbles, which ESPN lists as home games, and the PWHL's Takeover Tour. |
| `venue_id` | `string` | Venue of the game, a row of load_espn_venues (for MLB, the Stats API's venue id; for the PWHL, HockeyTech's); null when unknown. |
| `venue_source` | `string` | "schedule", or "home_venue" when the schedule named no venue. |
| `home_venue_id` | `string` | Venue id of the team's home that season. |
| `home_venue_source` | `string` | "schedule" (the team's most-used venue), "override" (from its nearest season that names venues) or "listed" (the building ESPN lists for the team today). |
| `dist_from_home_km` | `number` | Great-circle distance from the team's home venue. |
| `elev_diff_m` | `number` | Elevation of the game's venue minus the home venue's, in meters. |
| `tz_shift_from_home` | `number` | Hours the clock moves from home to the game (east is positive). |
| `prev_game_id` | `string` | The team's previous game that season; null for its opener. |
| `rest_days` | `number \| bigint` | Days off since the previous game (0 on a back-to-back). |
| `b2b` | `boolean` | Whether the previous game was the day before (or the same day). |
| `travel_km` | `number` | Great-circle distance from the previous game's venue (an opener: from home). |
| `tz_shift` | `number` | Hours the clock moves from the previous game's venue (an opener: from home). |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
