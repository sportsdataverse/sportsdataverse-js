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


# `australian_football` — Core API

29 endpoints on `sdv.australian_football`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnAustralianFootballGame`

AUSTRALIAN_FOOTBALL — game (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGame({ event_id: '1133711' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game(...)
```

## `espnAustralianFootballGameCompetition`

AUSTRALIAN_FOOTBALL — game competition (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGameCompetition({ event_id: '1133711' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_competition(...)
```

## `espnAustralianFootballGameTeam`

AUSTRALIAN_FOOTBALL — game team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGameTeam({ event_id: '1133711', team_id: '1' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_team(...)
```

## `espnAustralianFootballGameTeamLeaders`

AUSTRALIAN_FOOTBALL — game team leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/leaders`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_core_leaders`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `season_type` | integer | Season type id (1 pre, 2 regular, 3 post) |
| `event_id` | character | ESPN event id (from the payload `$ref`; null for season leaders) |
| `category_name` | character | Leader category name |
| `category_display_name` | character | Leader category display name |
| `category_short_display_name` | character | Leader category short display name |
| `category_abbreviation` | character | Leader category abbreviation |
| `sort_order` | integer | Rank within the category (1 = leader) |
| `athlete_id` | character | ESPN athlete id |
| `team_id` | character | ESPN team id |
| `value` | double | Stat value |
| `display_value` | character | Stat value as ESPN displays it |
| `short_display_value` | character | Short display value |
| `active` | logical | Whether the athlete is active, where ESPN says so (null otherwise) |
| `athlete_ref` | character | Core v2 `$ref` URL of the athlete |
| `team_ref` | character | Core v2 `$ref` URL of the team |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGameTeamLeaders({ event_id: '1133711', team_id: '1' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_team_leaders(...)
```

## `espnAustralianFootballGameTeamLinescores`

AUSTRALIAN_FOOTBALL — game team linescores (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/linescores`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_linescores`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 50 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_event_competitor_linescores`](../../reference/espn-parsed-returns#parse_event_competitor_linescores) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGameTeamLinescores({ event_id: '1133711', team_id: '1' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_team_linescores(...)
```

## `espnAustralianFootballGameTeamRoster`

AUSTRALIAN_FOOTBALL — game team roster (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/roster`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_competitor_roster`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `tennis`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_event_competitor_roster`](../../reference/espn-parsed-returns#parse_event_competitor_roster) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGameTeamRoster({ event_id: '1133711', team_id: '1' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_team_roster(...)
```

## `espnAustralianFootballGameTeams`

AUSTRALIAN_FOOTBALL — game teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/competitors`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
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
await sdv.australian_football.espnAustralianFootballGameTeams({ event_id: '1133711' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_teams(...)
```

## `espnAustralianFootballGameLeaders`

AUSTRALIAN_FOOTBALL — game leaders (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/leaders`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_core_leaders`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `season_type` | integer | Season type id (1 pre, 2 regular, 3 post) |
| `event_id` | character | ESPN event id (from the payload `$ref`; null for season leaders) |
| `category_name` | character | Leader category name |
| `category_display_name` | character | Leader category display name |
| `category_short_display_name` | character | Leader category short display name |
| `category_abbreviation` | character | Leader category abbreviation |
| `sort_order` | integer | Rank within the category (1 = leader) |
| `athlete_id` | character | ESPN athlete id |
| `team_id` | character | ESPN team id |
| `value` | double | Stat value |
| `display_value` | character | Stat value as ESPN displays it |
| `short_display_value` | character | Short display value |
| `active` | logical | Whether the athlete is active, where ESPN says so (null otherwise) |
| `athlete_ref` | character | Core v2 `$ref` URL of the athlete |
| `team_ref` | character | Core v2 `$ref` URL of the team |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGameLeaders({ event_id: '1133711' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_leaders(...)
```

## `espnAustralianFootballGamePlay`

AUSTRALIAN_FOOTBALL — game play (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/plays/{play_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{play_id}` | `play_id` | yes | `number \| string` — the `{play_id}` path segment |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGamePlay({ event_id: '1133711', play_id: '6314273' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_play(...)
```

## `espnAustralianFootballGamePlays`

AUSTRALIAN_FOOTBALL — game plays (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/plays`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_plays`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_event_plays`](../../reference/espn-parsed-returns#parse_event_plays) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGamePlays({ event_id: '1133711' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_plays(...)
```

## `espnAustralianFootballGameStatus`

AUSTRALIAN_FOOTBALL — game status (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events/{event_id}/competitions/{cid}/status`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{event_id}` | `event_id` | yes | `number \| string` — the ESPN event (game) id |
| `{cid}` | `cid` | no | `number \| string` — the `{cid}` path segment; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballGameStatus({ event_id: '1133711' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_game_status(...)
```

## `espnAustralianFootballGames`

AUSTRALIAN_FOOTBALL — games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/events`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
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
await sdv.australian_football.espnAustralianFootballGames({ league: 'afl' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_games(...)
```

## `espnAustralianFootballLeagueRoot`

AUSTRALIAN_FOOTBALL — league root (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballLeagueRoot({ league: 'afl' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_league_root(...)
```

## `espnAustralianFootballPosition`

AUSTRALIAN_FOOTBALL — position (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/positions/{position_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{position_id}` | `position_id` | yes | `number \| string` — the ESPN position id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 43 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `rugby`, `rugby_league`, `australian_football`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballPosition({ position_id: '…' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_position(...)
```

## `espnAustralianFootballPositions`

AUSTRALIAN_FOOTBALL — positions (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/positions`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballPositions({ league: 'afl' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_positions(...)
```

## `espnAustralianFootballSeasonInfo`

AUSTRALIAN_FOOTBALL — season info (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons/{season}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballSeasonInfo({ season: 2026 });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_info(...)
```

## `espnAustralianFootballSeasonPointer`

AUSTRALIAN_FOOTBALL — season pointer (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/season`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballSeasonPointer({ league: 'afl' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_pointer(...)
```

## `espnAustralianFootballSeasonTeam`

AUSTRALIAN_FOOTBALL — season team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons/{season}/teams/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballSeasonTeam({ season: 2026, team_id: '1' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_team(...)
```

## `espnAustralianFootballSeasonTeams`

AUSTRALIAN_FOOTBALL — season teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons/{season}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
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
await sdv.australian_football.espnAustralianFootballSeasonTeams({ season: 2026 });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_teams(...)
```

## `espnAustralianFootballSeasonType`

AUSTRALIAN_FOOTBALL — season type (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons/{season}/types/{season_type}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballSeasonType({ season: 2026, season_type: 3 });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_type(...)
```

## `espnAustralianFootballSeasonTypes`

AUSTRALIAN_FOOTBALL — season types (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons/{season}/types`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballSeasonTypes({ season: 2026 });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_types(...)
```

## `espnAustralianFootballSeasonWeek`

AUSTRALIAN_FOOTBALL — season week (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons/{season}/types/{season_type}/weeks/{week}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{week}` | `week` | yes | `number \| string` — the week of the season (football) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 44 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballSeasonWeek({ season: 2026, season_type: 3, week: 1 });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_week(...)
```

## `espnAustralianFootballSeasonWeekGames`

AUSTRALIAN_FOOTBALL — season week games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons/{season}/types/{season_type}/weeks/{week}/events`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{week}` | `week` | yes | `number \| string` — the week of the season (football) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballSeasonWeekGames({ season: 2026, season_type: 3, week: 1 });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_week_games(...)
```

## `espnAustralianFootballSeasonWeeks`

AUSTRALIAN_FOOTBALL — season weeks (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons/{season}/types/{season_type}/weeks`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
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
await sdv.australian_football.espnAustralianFootballSeasonWeeks({ season: 2026, season_type: 3 });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_season_weeks(...)
```

## `espnAustralianFootballSeasons`

AUSTRALIAN_FOOTBALL — seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/seasons`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballSeasons({ league: 'afl' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_seasons(...)
```

## `espnAustralianFootballTeamCore`

AUSTRALIAN_FOOTBALL — team core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/teams/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballTeamCore({ team_id: '1' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_team_core(...)
```

**See also:**

- [`espnAustralianFootballTeam`](./site.md#espnaustralianfootballteam) — the same team from Site v2.

## `espnAustralianFootballTeamsCore`

AUSTRALIAN_FOOTBALL — teams core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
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
await sdv.australian_football.espnAustralianFootballTeamsCore({ league: 'afl' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_teams_core(...)
```

**See also:**

- [`espnAustralianFootballTeamsSite`](./site.md#espnaustralianfootballteamssite) — the team list itself, with names and ids (Site v2).

## `espnAustralianFootballVenue`

AUSTRALIAN_FOOTBALL — venue (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/venues/{venue_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `{venue_id}` | `venue_id` | yes | `number \| string` — the ESPN venue id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 47 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballVenue({ venue_id: 1 });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_venue(...)
```

## `espnAustralianFootballVenues`

AUSTRALIAN_FOOTBALL — venues (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/australian-football/leagues/{league}/venues`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `afl`). `afl`, the only league https://sports.core.api.espn.com/v2/sports/australian-football/leagues lists. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.australian_football.espnAustralianFootballVenues({ league: 'afl' });
// snake_case alias (py/R parity): sdv.australian_football.espn_australian_football_venues(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
