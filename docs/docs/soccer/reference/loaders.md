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


# `sdv.soccer` — dataset loaders

8 loaders reading the published sportsdataverse-data releases (parquet) — the JS mirror of sportsdataverse-py's `load_*` functions. Each is a camelCase export plus its snake_case alias and resolves to an array of plain row objects (or `{ [column]: values[] }` with `format: "columns"`).

- **Size:** row objects cost ~60-100 bytes per cell on the heap, so before decoding each season a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` — by default heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and heap limit / 30 for `format: "columns"` — and throws a catchable `SdvError` instead of running out of memory. Play-by-play is the usual case: pass `columns`, use `format: "columns"`, or raise the heap (`node --max-old-space-size=8192`).
- **Seasons:** `seasons` takes one season or a list. A season with no published asset (HTTP 404) is skipped with a warning (loaders marked so in their `seasons` row — sdv-py's hand-written ones — throw `NoDataError` instead); any other failure raises `AssetFetchError` (a failed download is never an empty season); a season below the loader's floor raises `SeasonNotFoundError` before anything is fetched. Multi-season results union the columns, null-filling gaps, and cast a column whose type changed between seasons to the common type (an integer id that became a string → strings, "123" not "123.0"), as sdv-py's `diagonal_relaxed` concat does.
- **Integers:** an id column (`id`, `*_id`, `*_ids`, `game_pk`, `athlete_id_1`, `id_play`, `playerId`, `homeTeamId`, `start.team.id`, …) of integers comes back as exact decimal strings in every row and every season, whatever width the release stores it with (INT32, INT64, or a DOUBLE holding integers: `"401628579101849903"`, `"39"`, never `"39.0"`), so ids join across seasons and across releases. Code-like id columns (`type_id`, `status_id`, …) are strings too. An id column that is not exact integers (a fraction, a DOUBLE past 2^53) is left as read with one warning. Any other INT64 column comes back as `number` when every value is a safe integer, otherwise as `BigInt` with one warning (code `SDV_INT64`) per column per process.
- **Runtime:** Node only. Downloads go through the `releases` transport family (see [Transport, auth & errors](../../guides/transport-and-auth.md)); each asset is downloaded whole, then decoded.

| Loader | Release | Seasons |
|---|---|---|
| [`loadSoccerWorldCupMatches`](#loadsoccerworldcupmatches) | [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) | one asset |
| [`loadSoccerWorldCupGoals`](#loadsoccerworldcupgoals) | [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) | one asset |
| [`loadSoccerWorldCupLineups`](#loadsoccerworldcuplineups) | [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) | one asset |
| [`loadSoccerWorldCupBookings`](#loadsoccerworldcupbookings) | [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) | one asset |
| [`loadSoccerWorldCupShootouts`](#loadsoccerworldcupshootouts) | [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) | one asset |
| [`loadSoccerWorldCupReferees`](#loadsoccerworldcupreferees) | [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) | one asset |
| [`loadSoccerWorldCupSquads`](#loadsoccerworldcupsquads) | [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) | one asset |
| [`loadSoccerWorldCupStadiums`](#loadsoccerworldcupstadiums) | [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) | one asset |

## `loadSoccerWorldCupMatches`

Release: [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/soccer_world_cup/matches.parquet`

:::caution[Coverage]
One season-less file: every men's World Cup match, 1930 to 2026 (1,068), one row per match with ESPN's game_id and team ids, half-time, 90-minute and final scores, shootouts, stage and stadium. From openfootball (CC0); nothing but the ids comes from ESPN.
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.soccer.loadSoccerWorldCupMatches();
// snake_case alias (py/R parity): sdv.soccer.load_soccer_world_cup_matches(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadSoccerWorldCupMatchesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | ESPN event id of the match (integer), the id espn_soccer_* functions take; joins the other World Cup tables. |
| `season` | `number \| bigint` | Year of the tournament, 1930 to 2026. |
| `date` | `Date` | Date the match was played, local to the stadium. |
| `kickoff_utc` | `Date` | Kickoff time in UTC. |
| `kickoff_local` | `string` | Kickoff time on the local clock, HH:MM. |
| `utc_offset` | `string` | The local clock's offset from UTC, such as UTC-3 or UTC+5. |
| `round` | `string` | Round name as the source gives it; the wording changes between tournaments, so filter on stage instead. |
| `stage` | `string` | One name per kind of round in every tournament: group, second_group, final_group (1950), round_of_32, round_of_16, quarterfinal, semifinal, third_place or final. |
| `group` | `string` | Group name for group matches, null in the knockout rounds. |
| `team1_id` | `string` | ESPN team id of the first-named team (integer). |
| `team1` | `string` | First-named team in the match report. It is not a home team, except for the hosts. |
| `team2_id` | `string` | ESPN team id of the second-named team (integer). |
| `team2` | `string` | Second-named team in the match report. |
| `team1_score` | `number \| bigint` | Goals by team1 after extra time if any, shootout kicks excluded. |
| `team2_score` | `number \| bigint` | Goals by team2 after extra time if any, shootout kicks excluded. |
| `team1_score_halftime` | `number \| bigint` | Goals by team1 at half-time, counted from the goals table. |
| `team2_score_halftime` | `number \| bigint` | Goals by team2 at half-time, counted from the goals table. |
| `team1_score_90` | `number \| bigint` | Goals by team1 at the end of normal time, counted from the goals table. |
| `team2_score_90` | `number \| bigint` | Goals by team2 at the end of normal time, counted from the goals table. |
| `is_extra_time` | `boolean` | True when the match went to extra time. |
| `is_shootout` | `boolean` | True when a penalty shootout decided the match. |
| `team1_shootout_score` | `number \| bigint` | Penalties scored by team1 in the shootout, null without one. |
| `team2_shootout_score` | `number \| bigint` | Penalties scored by team2 in the shootout, null without one. |
| `winner_id` | `string` | ESPN team id of the winner, shootouts included; null for a draw. |
| `winner` | `string` | Name of the winning team, shootouts included; null for a draw. |
| `stadium` | `string` | Stadium name as the match report spells it; joins the matches and stadiums tables with season and city. |
| `city` | `string` | Host city as the match report spells it. |
| `attendance` | `number \| bigint` | Attendance in the source, which has it for 2018, 2022 and 2026 only. |

## `loadSoccerWorldCupGoals`

Release: [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/soccer_world_cup/goals.parquet`

:::caution[Coverage]
One season-less file: every goal in play at the men's World Cup, 1930 to 2026 (3,028), with the official minute, scorer, penalty and own-goal flags. Shootout kicks are in load_soccer_world_cup_shootouts. From openfootball (CC0).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.soccer.loadSoccerWorldCupGoals();
// snake_case alias (py/R parity): sdv.soccer.load_soccer_world_cup_goals(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadSoccerWorldCupGoalsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | ESPN event id of the match (integer), the id espn_soccer_* functions take; joins the other World Cup tables. |
| `season` | `number \| bigint` | Year of the tournament, 1930 to 2026. |
| `date` | `Date` | Date the match was played, local to the stadium. |
| `goal_number` | `number \| bigint` | Order of the goal in the match, from 1. |
| `team_id` | `string` | ESPN id of the team the goal counts for (integer). |
| `team` | `string` | Team the goal counts for. An own goal counts for the scorer's opponents. |
| `player` | `string` | Scorer as the match report spells it, surname in capitals. For an own goal, the player who put it in. |
| `player_team_id` | `string` | ESPN id of the scorer's own team (integer); differs from team_id for an own goal. |
| `player_team` | `string` | The scorer's own team; differs from team for an own goal. |
| `minute` | `number \| bigint` | Official match minute, where the first minute of play is 1. Stoppage time holds at 45, 90, 105 or 120. |
| `stoppage_minute` | `number \| bigint` | Minute of stoppage time past the end of the half (2 for 45+2), null in regular time. |
| `period` | `number \| bigint` | 1 and 2 are the halves, 3 and 4 the halves of extra time. Stoppage time belongs to the half it follows. |
| `is_penalty` | `boolean` | True for a penalty kick in play. Shootout kicks are in the shootouts table. |
| `is_own_goal` | `boolean` | True for an own goal. |
| `squad_name` | `string` | The same player's name in the squads table, or null when two squad members share it. |
| `shirt_number` | `number \| bigint` | Squad shirt number, null where the tournament had none or the player could not be linked. |
| `position` | `string` | Squad position: GK, DF, MF or FW. |
| `birth_date` | `Date` | Player's date of birth from the squad list, null where the source has none. |

## `loadSoccerWorldCupLineups`

Release: [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/soccer_world_cup/lineups.parquet`

:::caution[Coverage]
One season-less file: every player who took the field at the men's World Cup, 1930 to 2026, with the minutes they came on and went off. Known gaps in the source: 10 South Korea starters against Turkey in 1954, and no row for Pierre Littbarski against Colombia in 1990; about a third of 1994 substitution minutes run a minute or two low. From openfootball (CC0).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.soccer.loadSoccerWorldCupLineups();
// snake_case alias (py/R parity): sdv.soccer.load_soccer_world_cup_lineups(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadSoccerWorldCupLineupsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | ESPN event id of the match (integer), the id espn_soccer_* functions take; joins the other World Cup tables. |
| `season` | `number \| bigint` | Year of the tournament, 1930 to 2026. |
| `date` | `Date` | Date the match was played, local to the stadium. |
| `team_id` | `string` | ESPN team id (integer). A country keeps its id when its name changes, and West Germany and Germany differ. |
| `team` | `string` | Team name in the source, as the country was called at that tournament. |
| `player` | `string` | Player name as the match report spells it, surname in capitals. Join to the squads table on squad_name. |
| `is_starter` | `boolean` | True for the starting eleven, False for a substitute who came on. Unused substitutes have no row. |
| `is_captain` | `boolean` | True for the captain at kickoff; the source has none for 2 of the 2,136 sides. |
| `on_minute` | `number \| bigint` | Official minute the substitute came on (46 for half-time), null for a starter. |
| `on_stoppage_minute` | `number \| bigint` | Minute of stoppage time the substitute came on in, null in regular time. |
| `off_minute` | `number \| bigint` | Official minute the player was substituted off, null if they were not. A sending-off is in the bookings table. |
| `off_stoppage_minute` | `number \| bigint` | Minute of stoppage time the player went off in, null in regular time. |
| `replaced_player` | `string` | Player the substitute came on for, null for a starter. |
| `squad_name` | `string` | The same player's name in the squads table, or null when two squad members share it. |
| `shirt_number` | `number \| bigint` | Squad shirt number, null where the tournament had none or the player could not be linked. |
| `position` | `string` | Squad position: GK, DF, MF or FW. |
| `birth_date` | `Date` | Player's date of birth from the squad list, null where the source has none. |

## `loadSoccerWorldCupBookings`

Release: [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/soccer_world_cup/bookings.parquet`

:::caution[Coverage]
One season-less file: every card at the men's World Cup, 1930 to 2026, one row per card. Known gap in the source: Josip Šimunić (Croatia v Australia, 2006) has one yellow, not his three and the dismissal. From openfootball (CC0).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.soccer.loadSoccerWorldCupBookings();
// snake_case alias (py/R parity): sdv.soccer.load_soccer_world_cup_bookings(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadSoccerWorldCupBookingsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | ESPN event id of the match (integer), the id espn_soccer_* functions take; joins the other World Cup tables. |
| `season` | `number \| bigint` | Year of the tournament, 1930 to 2026. |
| `date` | `Date` | Date the match was played, local to the stadium. |
| `team_id` | `string` | ESPN team id (integer). A country keeps its id when its name changes, and West Germany and Germany differ. |
| `team` | `string` | Team name in the source, as the country was called at that tournament. |
| `player` | `string` | Player name as the match report spells it, surname in capitals. Join to the squads table on squad_name. |
| `minute` | `number \| bigint` | Official match minute, where the first minute of play is 1. Stoppage time holds at 45, 90, 105 or 120. |
| `stoppage_minute` | `number \| bigint` | Minute of stoppage time past the end of the half (2 for 45+2), null in regular time. |
| `card` | `string` | yellow, second_yellow (a dismissal; the first yellow has its own row) or red. Up to 1990 the source records some dismissals for a second yellow as red. |
| `squad_name` | `string` | The same player's name in the squads table, or null when two squad members share it. |
| `shirt_number` | `number \| bigint` | Squad shirt number, null where the tournament had none or the player could not be linked. |
| `position` | `string` | Squad position: GK, DF, MF or FW. |
| `birth_date` | `Date` | Player's date of birth from the squad list, null where the source has none. |

## `loadSoccerWorldCupShootouts`

Release: [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/soccer_world_cup/shootouts.parquet`

:::caution[Coverage]
One season-less file: every penalty shootout kick at the men's World Cup, 1982 to 2026, in order, with the running score. From openfootball (CC0).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.soccer.loadSoccerWorldCupShootouts();
// snake_case alias (py/R parity): sdv.soccer.load_soccer_world_cup_shootouts(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadSoccerWorldCupShootoutsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | ESPN event id of the match (integer), the id espn_soccer_* functions take; joins the other World Cup tables. |
| `season` | `number \| bigint` | Year of the tournament, 1930 to 2026. |
| `date` | `Date` | Date the match was played, local to the stadium. |
| `kick_number` | `number \| bigint` | Order of the kick in the shootout, from 1, both teams counted together. |
| `team_id` | `string` | ESPN id of the kicking team (integer). |
| `team` | `string` | Team of the kicking player. |
| `player` | `string` | Player name as the match report spells it, surname in capitals. Join to the squads table on squad_name. |
| `is_scored` | `boolean` | True when the kick was scored. |
| `team1_shootout_score` | `number \| bigint` | Penalties scored by team1 after this kick. |
| `team2_shootout_score` | `number \| bigint` | Penalties scored by team2 after this kick. |
| `squad_name` | `string` | The same player's name in the squads table, or null when two squad members share it. |
| `shirt_number` | `number \| bigint` | Squad shirt number, null where the tournament had none or the player could not be linked. |
| `position` | `string` | Squad position: GK, DF, MF or FW. |
| `birth_date` | `Date` | Player's date of birth from the squad list, null where the source has none. |

## `loadSoccerWorldCupReferees`

Release: [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/soccer_world_cup/referees.parquet`

:::caution[Coverage]
One season-less file: the officials of every men's World Cup match, 1930 to 2026 (one per match in 2026). From openfootball (CC0).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.soccer.loadSoccerWorldCupReferees();
// snake_case alias (py/R parity): sdv.soccer.load_soccer_world_cup_referees(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadSoccerWorldCupRefereesRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `game_id` | `string` | ESPN event id of the match (integer), the id espn_soccer_* functions take; joins the other World Cup tables. |
| `season` | `number \| bigint` | Year of the tournament, 1930 to 2026. |
| `date` | `Date` | Date the match was played, local to the stadium. |
| `official_number` | `number \| bigint` | Order in the source: 1 is the referee, 2 and 3 the assistants (linesmen). |
| `official` | `string` | Name of the match official. |
| `country_code` | `string` | Three-letter FIFA code of the official's country. |

## `loadSoccerWorldCupSquads`

Release: [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/soccer_world_cup/squads.parquet`

:::caution[Coverage]
One season-less file: every men's World Cup squad and head coach, 1930 to 2026, with shirt number, position, birth date, club and caps where the source has them. Two North Korea players of 2010 share the name PAK Nam Chol: tell them apart by shirt_number. From openfootball (CC0).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.soccer.loadSoccerWorldCupSquads();
// snake_case alias (py/R parity): sdv.soccer.load_soccer_world_cup_squads(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadSoccerWorldCupSquadsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Year of the tournament, 1930 to 2026. |
| `team_id` | `string` | ESPN team id (integer). A country keeps its id when its name changes, and West Germany and Germany differ. |
| `team` | `string` | Team name in the source, as the country was called at that tournament. |
| `player` | `string` | Player or coach name in the squad list; the other tables carry it as squad_name. |
| `role` | `string` | player, or manager for the head coach. |
| `shirt_number` | `number \| bigint` | Squad shirt number, null where the tournament had none or the player could not be linked. |
| `position` | `string` | Squad position: GK, DF, MF or FW. |
| `birth_date` | `Date` | Player's date of birth from the squad list, null where the source has none. |
| `display_name` | `string` | Name with its accents from the club list, null where the player could not be matched to it. |
| `club` | `string` | Club at the time of the tournament; the source has none for 2018 and 2022. |
| `club_country_code` | `string` | Country code of the club, null where the source gives none. |
| `caps` | `number \| bigint` | International appearances before the tournament; the source has none for 2018, 2022 and 2026. |

## `loadSoccerWorldCupStadiums`

Release: [soccer_world_cup](https://github.com/sportsdataverse/sportsdataverse-data/releases/tag/soccer_world_cup) · asset `https://github.com/sportsdataverse/sportsdataverse-data/releases/download/soccer_world_cup/stadiums.parquet`

:::caution[Coverage]
One season-less file: the stadiums of every men's World Cup, 1930 to 2026, one row per stadium and tournament, with capacity and coordinates from 2014 on. From openfootball (CC0).
:::

| option | type | required | description |
|---|---|---|---|
| `columns` | `string[]` | no | read only these columns |
| `format` | `"rows" \| "columns"` | no | row objects (default) or column arrays |
| `maxCells` | `number` | no | size guard; default scales with the heap, `Infinity` disables |
| `timeoutMs` | `number` | no | download timeout in ms (default 300000) |

```js
const rows = await sdv.soccer.loadSoccerWorldCupStadiums();
// snake_case alias (py/R parity): sdv.soccer.load_soccer_world_cup_stadiums(...)
```

**Returns** (one row per record; every column optional and nullable):

**Row type:** `LoadSoccerWorldCupStadiumsRow` (exported from the package root).

| col_name | type | description |
|---|---|---|
| `season` | `number \| bigint` | Year of the tournament, 1930 to 2026. |
| `stadium` | `string` | Stadium name as the match report spells it; joins the matches and stadiums tables with season and city. |
| `city` | `string` | Host city as the match report spells it; joins the matches table with season and stadium. |
| `country_code` | `string` | Country code in the source's stadium list, such as BR; FRG for West Germany and ENG for England. |
| `matches` | `number \| bigint` | Matches of the tournament played at the stadium. |
| `official_name` | `string` | Stadium's name in the source's stadium list, with accents. |
| `capacity` | `number \| bigint` | Stadium capacity in the source's stadium list, which has it from 2014 on. |
| `latitude` | `number` | Stadium latitude in decimal degrees, from 2014 on (null for Arena Pantanal). |
| `longitude` | `number` | Stadium longitude in decimal degrees, from 2014 on (null for Arena Pantanal). |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/releases.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/loaders)._
