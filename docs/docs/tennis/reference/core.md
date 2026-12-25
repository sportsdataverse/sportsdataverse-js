---
title: Core API
sidebar_label: Core API
sidebar_position: 2
---

:::danger Breaking in Unreleased

- **Parsed `espn_<league>_teams_core` names its team URL column `$ref`** — Not `team_$ref`: it reads the Core v2 team index with `parse_items` (sdv-py #1484). Read `row['$ref']`. Raw mode is unchanged. ([changelog](/CHANGELOG#espn_league_teams_core-parsed-the-team-url-column-is-ref-not-team_ref))
- **`espn_<league>_player_injuries` requires `season`** — It requests `/seasons/{season}/athletes/{athlete_id}/injuries` (sdv-py #1484). A call without `season` is a TypeScript type error; the old unseasoned route always answered 404. ([changelog](/CHANGELOG#espn_league_player_injuries-requires-season))
- **`espn_<league>_player_injuries` is removed for ten leagues** — MLS, Liga MX, UCL, UEL, NWSL, WC, WWC, college baseball, college softball and CFL (sdv-py #1508): the Core v2 route answered HTTP 500 for every athlete tried (CFL lists none). Every other league, `soccer` and `epl` included, keeps it. ([changelog](/CHANGELOG#espn_league_player_injuries-is-removed-for-ten-leagues))
- **`espn_mbb_scoreboard` and `espn_wbb_scoreboard` default to `groups: 50`** — Division I, as sdv-py's `league_defaults` (sdv-py's hand-written schedules already send it). Without `groups` ESPN answers a short featured list, so a call that omitted it now returns the full Division I slate. Pass `groups` to choose another set, or `groups: null` to send none (`undefined` and `''` keep the default). ([changelog](/CHANGELOG#espn_mbb_scoreboard-and-espn_wbb_scoreboard-default-to-groups-50))
- **`espn_<league>_players_index`: `active: null` sends no `active`** — In the twelve leagues that default `active` to `true` (nba, mbb, wbb, cfb, nfl, mlb, nhl, mch, wch, cricket, lacrosse, golf), an explicit `active: null` now sends nothing, so ESPN lists every athlete, active and inactive, as sdv-py does when `active` is `None`; it used to send `active` as `true`. Pass `active: true` or leave `active` out for the old result. ([changelog](/CHANGELOG#espn_league_players_index-active-null-sends-no-active))
- **`espn_<league>_game_propbets` requires `provider_id`** — It requests one sportsbook's prop bets, `.../odds/{provider_id}/propBets` (sdv-py #1676; 100 is DraftKings). A call without `provider_id` is a TypeScript type error; the old route always answered 404. ([changelog](/CHANGELOG#espn_league_game_propbets-requires-provider_id))
- **`espn_<league>_season_qbr`, `_season_qbr_week` and `_player_vs_player` parsed: one row per stat** — They gave one row per passer (or one row in all) with the stats as JSON text in `splits_categories` (sdv-py #1676). The `splits_*`, `$ref` and `*_$ref` columns are gone: read `split_name`, `athlete_id` / `team_id`. Raw QBR keeps its shape and now sends a `limit` of 500, so it returns every passer, not 25. ([changelog](/CHANGELOG#espn_league_season_qbr-_season_qbr_week-and-_player_vs_player-parsed-one-row-per-stat))
- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))

:::

:::danger Breaking in 4.0.0

- **Public names are sportsdataverse-py's** — `athlete` → `player`, `event` → `game` on every ESPN league; sdv-py's `name_pattern` on the native families (`nhlApiWeb*` → `nhl*`, `nflApi*` → `nfl*`, CBS's 16 shorts, the 3.0.0 file-stem names). Every pre-v4 name still works as a deprecated alias that warns once. ([changelog](/CHANGELOG#public-names-are-sportsdataverse-pys-every-pre-v4-and-300-name-is-a-deprecated-alias))
- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))

:::


# `tennis` — Core API

21 endpoints on `sdv.tennis`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnTennisPlayerCareerStats`

TENNIS — player career stats (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/athletes/{athlete_id}/statistics[/{stat_type}]`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN athlete id, e.g. from the rankings |
| `{stat_type}` | `stat_type` | no | `number \| string` — Not a tennis filter; every value returns the career totals; optional |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_career_stats`):

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id |
| `split_name` | character | Statistics split name (e.g. "All Splits") |
| `category_name` | character | Stat category name (e.g. offensive, defensive) |
| `stat_name` | character | Stat name |
| `stat_abbreviation` | character | Stat abbreviation |
| `stat_value` | double | Stat value |
| `stat_display_value` | character | Stat value as ESPN displays it |
| `stat_description` | character | Stat description |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisPlayerCareerStats({ athlete_id: '9250' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_player_career_stats(...)
```

## `espnTennisPlayerCore`

TENNIS — player core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/athletes/{athlete_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN athlete id, e.g. from the rankings |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `tennis`, `racing`, `mma`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisPlayerCore({ athlete_id: '9250' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_player_core(...)
```

## `espnTennisPlayerEventlog`

TENNIS — player eventlog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/athletes/{athlete_id}/eventlog`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN athlete id, e.g. from the rankings |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_athlete_eventlog`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `event_id` | character | ESPN event/game id |
| `competition_id` | character | ESPN competition id |
| `team_id` | character | ESPN team id |
| `played` | logical | Whether the athlete played in the game |
| `event_ref` | character | Core v2 `$ref` URL of the event |
| `competition_ref` | character | Core v2 `$ref` URL of the competition |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |
| `count` | integer | Total games in the event log (all pages) |
| `page_count` | integer | Number of pages in the event log (pass `page` for the rest) |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisPlayerEventlog({ athlete_id: '9250' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_player_eventlog(...)
```

## `espnTennisPlayersIndex`

TENNIS — players index (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/athletes`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `active` | `active` | no | `boolean` — True for the players ESPN marks active; None for every player. ESPN answers False with the active list too; default `true` (`null` omits it) |
| `limit` | `limit` | no | `number \| string` — Players per page; default `100` |
| `page` | `page` | no | `number \| string` — Page of the results, from 1. ESPN keeps one list for both tours, so `atp` and `wta` return the same players; default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisPlayersIndex({ league: 'atp' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_players_index(...)
```

## `espnTennisGame`

TENNIS — game (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events/{event_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id, `<tournament id>-<season>` (`189-2026` is the 2026 US Open) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGame({ event_id: '189-2026' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_game(...)
```

## `espnTennisGameBroadcasts`

TENNIS — game broadcasts (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events/{event_id}/competitions/{cid}/broadcasts`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id, `<tournament id>-<season>` (`189-2026` is the 2026 US Open) |
| `{cid}` | `cid` | no | `number \| string` — Match (competition) id: `id` in an `espn_tennis_game_competitions` row, or `events[].groupings[].competitions[].id` in the raw scoreboard. Always pass it: the default, `event_id`, is no match; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGameBroadcasts({ event_id: '189-2026', cid: '182677' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_game_broadcasts(...)
```

## `espnTennisGameCompetition`

TENNIS — game competition (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events/{event_id}/competitions/{cid}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id, `<tournament id>-<season>` (`189-2026` is the 2026 US Open) |
| `{cid}` | `cid` | no | `number \| string` — Match (competition) id: `id` in an `espn_tennis_game_competitions` row, or `events[].groupings[].competitions[].id` in the raw scoreboard. Always pass it: the default, `event_id`, is no match; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGameCompetition({ event_id: '189-2026', cid: '182677' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_game_competition(...)
```

## `espnTennisGameTeam`

TENNIS — game team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id, `<tournament id>-<season>` (`189-2026` is the 2026 US Open) |
| `{team_id}` | `team_id` | yes | `number \| string` — Competitor id: a player's id, or a doubles pair's joined ids (`1627-2695`), as in `competitors[].id` of the match in the raw scoreboard |
| `{cid}` | `cid` | no | `number \| string` — Match (competition) id: `id` in an `espn_tennis_game_competitions` row, or `events[].groupings[].competitions[].id` in the raw scoreboard. Always pass it: the default, `event_id`, is no match; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGameTeam({ event_id: '189-2026', cid: '182677', team_id: '9250' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_game_team(...)
```

## `espnTennisGameTeamLinescores`

TENNIS — game team linescores (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/linescores`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id, `<tournament id>-<season>` (`189-2026` is the 2026 US Open) |
| `{team_id}` | `team_id` | yes | `number \| string` — Competitor id: a player's id, or a doubles pair's joined ids (`1627-2695`), as in `competitors[].id` of the match in the raw scoreboard |
| `{cid}` | `cid` | no | `number \| string` — Match (competition) id: `id` in an `espn_tennis_game_competitions` row, or `events[].groupings[].competitions[].id` in the raw scoreboard. Always pass it: the default, `event_id`, is no match; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_linescores`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 50 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_event_competitor_linescores`](../../reference/espn-parsed-returns#parse_event_competitor_linescores) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGameTeamLinescores({ event_id: '189-2026', cid: '182677', team_id: '9250' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_game_team_linescores(...)
```

## `espnTennisGameTeamRoster`

TENNIS — game team roster (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/roster`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id, `<tournament id>-<season>` (`189-2026` is the 2026 US Open) |
| `{team_id}` | `team_id` | yes | `number \| string` — Competitor id: a player's id, or a doubles pair's joined ids (`1627-2695`), as in `competitors[].id` of the match in the raw scoreboard |
| `{cid}` | `cid` | no | `number \| string` — Match (competition) id: `id` in an `espn_tennis_game_competitions` row, or `events[].groupings[].competitions[].id` in the raw scoreboard. Always pass it: the default, `event_id`, is no match; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_roster`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `tennis`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_event_competitor_roster`](../../reference/espn-parsed-returns#parse_event_competitor_roster) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGameTeamRoster({ event_id: '189-2026', cid: '182906', team_id: '1627-2695' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_game_team_roster(...)
```

## `espnTennisGameTeams`

TENNIS — game teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events/{event_id}/competitions/{cid}/competitors`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id, `<tournament id>-<season>` (`189-2026` is the 2026 US Open) |
| `{cid}` | `cid` | no | `number \| string` — Match (competition) id: `id` in an `espn_tennis_game_competitions` row, or `events[].groupings[].competitions[].id` in the raw scoreboard. Always pass it: the default, `event_id`, is no match; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGameTeams({ event_id: '189-2026', cid: '182677' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_game_teams(...)
```

## `espnTennisGameStatus`

TENNIS — game status (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events/{event_id}/competitions/{cid}/status`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id, `<tournament id>-<season>` (`189-2026` is the 2026 US Open) |
| `{cid}` | `cid` | no | `number \| string` — Match (competition) id: `id` in an `espn_tennis_game_competitions` row, or `events[].groupings[].competitions[].id` in the raw scoreboard. Always pass it: the default, `event_id`, is no match; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGameStatus({ event_id: '189-2026', cid: '182677' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_game_status(...)
```

## `espnTennisGames`

TENNIS — games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/events`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `dates` | `dates` | no | `number \| string` — a date `YYYYMMDD`, a range `YYYYMMDD-YYYYMMDD` or a season year `YYYY` |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisGames({ league: 'atp' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_games(...)
```

## `espnTennisLeagueRoot`

TENNIS — league root (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisLeagueRoot({ league: 'atp' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_league_root(...)
```

## `espnTennisSeasonPlayers`

TENNIS — season players (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/seasons/{season}/athletes`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `limit` | `limit` | no | `number \| string` — Players per page; default `100` |
| `page` | `page` | no | `number \| string` — Page of the results, from 1. ESPN keeps one list for both tours, so `atp` and `wta` return the same players; default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisSeasonPlayers({ season: 2026 });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_season_players(...)
```

## `espnTennisSeasonInfo`

TENNIS — season info (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/seasons/{season}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisSeasonInfo({ season: 2026 });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_season_info(...)
```

## `espnTennisSeasonPointer`

TENNIS — season pointer (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/season`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisSeasonPointer({ league: 'atp' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_season_pointer(...)
```

## `espnTennisSeasonType`

TENNIS — season type (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/seasons/{season}/types/{season_type}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{season_type}` | `season_type` | yes | `number \| string` — Season phase; tennis has one, 2 |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisSeasonType({ season: 2026, season_type: 2 });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_season_type(...)
```

## `espnTennisSeasonTypes`

TENNIS — season types (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/seasons/{season}/types`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisSeasonTypes({ season: 2026 });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_season_types(...)
```

## `espnTennisSeasons`

TENNIS — seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/seasons`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisSeasons({ league: 'atp' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_seasons(...)
```

## `espnTennisTournaments`

TENNIS — tournaments (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/tennis/leagues/{league}/tournaments`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisTournaments({ league: 'atp' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_tournaments(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
