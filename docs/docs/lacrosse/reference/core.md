---
title: Core API
sidebar_label: Core API
sidebar_position: 2
---

:::danger Breaking in 5.0.0

- **Parsed `espn_<league>_teams_core` names its team URL column `$ref`** — Not `team_$ref`: it reads the Core v2 team index with `parse_items` (sdv-py #1484). Read `row['$ref']`. Raw mode is unchanged. ([changelog](/CHANGELOG#espn_league_teams_core-parsed-the-team-url-column-is-ref-not-team_ref))
- **`espn_<league>_player_injuries` requires `season`** — It requests `/seasons/{season}/athletes/{athlete_id}/injuries` (sdv-py #1484). A call without `season` is a TypeScript type error; the old unseasoned route always answered 404. ([changelog](/CHANGELOG#espn_league_player_injuries-requires-season))
- **`espn_<league>_player_injuries` is removed for ten leagues** — MLS, Liga MX, UCL, UEL, NWSL, WC, WWC, college baseball, college softball and CFL (sdv-py #1508): the Core v2 route answered HTTP 500 for every athlete tried (CFL lists none). Every other league, `soccer` and `epl` included, keeps it. ([changelog](/CHANGELOG#espn_league_player_injuries-is-removed-for-ten-leagues))
- **`espn_mbb_scoreboard` and `espn_wbb_scoreboard` default to `groups: 50`** — Division I, as sdv-py's `league_defaults` (sdv-py's hand-written schedules already send it). Without `groups` ESPN answers a short featured list, so a call that omitted it now returns the full Division I slate. Pass `groups` to choose another set, or `groups: null` to send none (`undefined` and `''` keep the default). ([changelog](/CHANGELOG#espn_mbb_scoreboard-and-espn_wbb_scoreboard-default-to-groups-50))
- **`espn_<league>_players_index`: `active: null` sends no `active`** — In the twelve leagues that default `active` to `true` (nba, mbb, wbb, cfb, nfl, mlb, nhl, mch, wch, cricket, lacrosse, golf), an explicit `active: null` now sends nothing, so ESPN lists every athlete, active and inactive, as sdv-py does when `active` is `None`; it used to send `active` as `true`. Pass `active: true` or leave `active` out for the old result. ([changelog](/CHANGELOG#espn_league_players_index-active-null-sends-no-active))
- **`espn_<league>_game_propbets` requires `provider_id`** — It requests one sportsbook's prop bets, `.../odds/{provider_id}/propBets` (sdv-py #1676; 100 is DraftKings). A call without `provider_id` is a TypeScript type error; the old route always answered 404. ([changelog](/CHANGELOG#espn_league_game_propbets-requires-provider_id))
- **`espn_<league>_season_qbr`, `_season_qbr_week` and `_player_vs_player` parsed: one row per stat** — They gave one row per passer (or one row in all) with the stats as JSON text in `splits_categories` (sdv-py #1676). The `splits_*`, `$ref` and `*_$ref` columns are gone: read `split_name`, `athlete_id` / `team_id`. Raw QBR keeps its shape and now sends a `limit` of 500, so it returns every passer, not 25. ([changelog](/CHANGELOG#espn_league_season_qbr-_season_qbr_week-and-_player_vs_player-parsed-one-row-per-stat))
- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))
- **CFB and NFL calls with a `week` send the regular season** — The CDN schedule and scoreboard with a `week`, and `espnCfbCdnRankings` and `sdv.cfb.getRankings` with a week or a season, send season type 2 unless you pass another (sdv-py #1760). For the bowls or the final poll pass `season_type: 3` (`getRankings`: `seasontype: 3`) with `week: 1`. ([changelog](/CHANGELOG#cfb-and-nfl-calls-with-a-week-send-the-regular-season))
- **Cricket defaults to the IPL, and `espn_<league>_player_awards` returns every award** — `sdv.cricket` wrappers send `league: '8048'` (the default was a soccer slug). `player_awards` sends a `limit` of 500 by default, so it returns every award, not the first 25. ([changelog](/CHANGELOG#cricket-defaults-to-the-ipl-and-espn_league_player_awards-returns-every-award))
- **Boolean query params read text: `"false"` is false, and other text rejects** — `{ active: "false" }` sends `false` (any non-empty text sent `true`), and text other than true, false, 1 or 0 rejects the call. ([changelog](/CHANGELOG#boolean-query-params-read-text-false-is-false-and-other-text-rejects))

:::

:::danger Breaking in 4.0.0

- **Public names are sportsdataverse-py's** — `athlete` → `player`, `event` → `game` on every ESPN league; sdv-py's `name_pattern` on the native families (`nhlApiWeb*` → `nhl*`, `nflApi*` → `nfl*`, CBS's 16 shorts, the 3.0.0 file-stem names). Every pre-v4 name still works as a deprecated alias that warns once. ([changelog](/CHANGELOG#public-names-are-sportsdataverse-pys-every-pre-v4-and-300-name-is-a-deprecated-alias))
- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))

:::


# `lacrosse` — Core API

24 endpoints on `sdv.lacrosse`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnLacrosseGame`

LACROSSE — game (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/events/{event_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseGame({ event_id: '401867221' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_game(...)
```

## `espnLacrosseGameBroadcasts`

LACROSSE — game broadcasts (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/events/{event_id}/competitions/{cid}/broadcasts`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseGameBroadcasts({ event_id: '401867221' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_game_broadcasts(...)
```

## `espnLacrosseGameCompetition`

LACROSSE — game competition (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/events/{event_id}/competitions/{cid}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseGameCompetition({ event_id: '401867221' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_game_competition(...)
```

## `espnLacrosseGameTeam`

LACROSSE — game team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseGameTeam({ event_id: '401867221', team_id: '122896' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_game_team(...)
```

## `espnLacrosseGameTeamLinescores`

LACROSSE — game team linescores (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/linescores`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_linescores`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 50 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_event_competitor_linescores`](../../reference/espn-parsed-returns#parse_event_competitor_linescores) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseGameTeamLinescores({ event_id: '401867221', team_id: '122896' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_game_team_linescores(...)
```

## `espnLacrosseGameTeams`

LACROSSE — game teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/events/{event_id}/competitions/{cid}/competitors`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseGameTeams({ event_id: '401867221' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_game_teams(...)
```

## `espnLacrosseGameStatus`

LACROSSE — game status (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/events/{event_id}/competitions/{cid}/status`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseGameStatus({ event_id: '401867221' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_game_status(...)
```

## `espnLacrosseGames`

LACROSSE — games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/events`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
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
await sdv.lacrosse.espnLacrosseGames({ league: 'pll' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_games(...)
```

## `espnLacrosseFranchise`

LACROSSE — franchise (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/franchises/{franchise_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{franchise_id}` | `franchise_id` | yes | `number \| string` — the ESPN franchise id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 44 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `rugby`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseFranchise({ franchise_id: '122896' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_franchise(...)
```

## `espnLacrosseFranchises`

LACROSSE — franchises (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/franchises`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseFranchises({ league: 'pll' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_franchises(...)
```

## `espnLacrosseLeagueRoot`

LACROSSE — league root (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseLeagueRoot({ league: 'pll' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_league_root(...)
```

## `espnLacrosseSeasonGroup`

LACROSSE — season group (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}/types/{season_type}/groups/{group_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{group_id}` | `group_id` | yes | `number \| string` — the `{group_id}` path segment |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `volleyball`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonGroup({ season: 2026, season_type: 2, group_id: 118 });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_group(...)
```

## `espnLacrosseSeasonGroupChildren`

LACROSSE — season group children (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}/types/{season_type}/groups/{group_id}/children`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{group_id}` | `group_id` | yes | `number \| string` — the `{group_id}` path segment |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonGroupChildren({ league: 'mens-college-lacrosse', season: 2026, season_type: 2, group_id: 90 });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_group_children(...)
```

## `espnLacrosseSeasonGroupTeams`

LACROSSE — season group teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}/types/{season_type}/groups/{group_id}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{group_id}` | `group_id` | yes | `number \| string` — the `{group_id}` path segment |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonGroupTeams({ season: 2026, season_type: 2, group_id: 118 });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_group_teams(...)
```

## `espnLacrosseSeasonGroups`

LACROSSE — season groups (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}/types/{season_type}/groups`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonGroups({ season: 2026, season_type: 2 });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_groups(...)
```

## `espnLacrosseSeasonInfo`

LACROSSE — season info (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonInfo({ season: 2026 });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_info(...)
```

## `espnLacrosseSeasonPointer`

LACROSSE — season pointer (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/season`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonPointer({ league: 'pll' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_pointer(...)
```

## `espnLacrosseSeasonTeam`

LACROSSE — season team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}/teams/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonTeam({ season: 2026, team_id: '122896' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_team(...)
```

## `espnLacrosseSeasonTeams`

LACROSSE — season teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonTeams({ season: 2026 });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_teams(...)
```

## `espnLacrosseSeasonType`

LACROSSE — season type (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}/types/{season_type}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonType({ season: 2026, season_type: 2 });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_type(...)
```

## `espnLacrosseSeasonTypes`

LACROSSE — season types (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons/{season}/types`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasonTypes({ season: 2026 });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_season_types(...)
```

## `espnLacrosseSeasons`

LACROSSE — seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/seasons`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseSeasons({ league: 'pll' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_seasons(...)
```

## `espnLacrosseTeamCore`

LACROSSE — team core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/teams/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseTeamCore({ team_id: '122896' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_team_core(...)
```

**See also:**

- [`espnLacrosseTeam`](./site.md#espnlacrosseteam) — the same team from Site v2.

## `espnLacrosseTeamsCore`

LACROSSE — teams core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/lacrosse/leagues/{league}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pll`). One of `pll`, `nll`, `mens-college-lacrosse` or `womens-college-lacrosse`: the four https://sports.core.api.espn.com/v2/sports/lacrosse/leagues lists. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.lacrosse.espnLacrosseTeamsCore({ league: 'pll' });
// snake_case alias (py/R parity): sdv.lacrosse.espn_lacrosse_teams_core(...)
```

**See also:**

- [`espnLacrosseTeamsSite`](./site.md#espnlacrosseteamssite) — the team list itself, with names and ids (Site v2).

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
