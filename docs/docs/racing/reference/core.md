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


# `racing` — Core API

31 endpoints on `sdv.racing`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnRacingPlayerCore`

RACING — player core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/athletes/{athlete_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN driver id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `tennis`, `racing`, `mma`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingPlayerCore({ athlete_id: '4665' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_player_core(...)
```

## `espnRacingPlayerEventlog`

RACING — player eventlog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/athletes/{athlete_id}/eventlog`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN driver id |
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
await sdv.racing.espnRacingPlayerEventlog({ athlete_id: '4665' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_player_eventlog(...)
```

## `espnRacingCircuit`

RACING — circuit (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/circuits/{circuit_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{circuit_id}` | `circuit_id` | yes | `number \| string` — ESPN circuit id, from the scoreboard's `circuit_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 1 league (`racing`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingCircuit({ circuit_id: '…' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_circuit(...)
```

## `espnRacingCircuits`

RACING — circuits (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/circuits`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingCircuits({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_circuits(...)
```

## `espnRacingGame`

RACING — game (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_racing_results`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id of the race weekend; the wrappers' event_id argument. |
| `session_id` | character | ESPN competition id of the session; the wrappers' cid argument. NASCAR and IndyCar reuse the event id. |
| `session` | character | Session as ESPN codes it (e.g. "Race", "Qual", "FP1"); null when ESPN names none, as for NASCAR and IndyCar. |
| `session_date` | character | Scheduled start of the session as ESPN sends it (ISO 8601, UTC). |
| `position` | integer | Place in the session's order, 1 the best; null when ESPN gives none. |
| `start_position` | integer | Place on the starting grid; null for practice and qualifying. |
| `athlete_id` | character | ESPN athlete id of the driver. |
| `winner` | logical | True for the driver ESPN flags as the winner. Null when ESPN flags nobody, as in several 2026 NASCAR races. |
| `vehicle_number` | character | Car number, as text. |
| `manufacturer` | character | Manufacturer or constructor (e.g. "Chevrolet", "McLaren"). |
| `team` | character | Team that entered the car; null when ESPN names none. |
| `sponsor` | character | Main sponsor on the car. |
| `owner` | character | Owner of the car. |
| `crew_chief` | character | Crew chief; ESPN lists one for NASCAR. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGame({ event_id: '600057451' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game(...)
```

## `espnRacingGameBroadcasts`

RACING — game broadcasts (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions/{cid}/broadcasts`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Session (competition) id, from the scoreboard's `session_id`. The default, `event_id`, is right for NASCAR and IndyCar; Formula 1 needs it; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameBroadcasts({ event_id: '600057451', cid: '401839147' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_broadcasts(...)
```

## `espnRacingGameCompetition`

RACING — game competition (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions/{cid}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Session (competition) id, from the scoreboard's `session_id`. The default, `event_id`, is right for NASCAR and IndyCar; Formula 1 needs it; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_racing_results`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id of the race weekend; the wrappers' event_id argument. |
| `session_id` | character | ESPN competition id of the session; the wrappers' cid argument. NASCAR and IndyCar reuse the event id. |
| `session` | character | Session as ESPN codes it (e.g. "Race", "Qual", "FP1"); null when ESPN names none, as for NASCAR and IndyCar. |
| `session_date` | character | Scheduled start of the session as ESPN sends it (ISO 8601, UTC). |
| `position` | integer | Place in the session's order, 1 the best; null when ESPN gives none. |
| `start_position` | integer | Place on the starting grid; null for practice and qualifying. |
| `athlete_id` | character | ESPN athlete id of the driver. |
| `winner` | logical | True for the driver ESPN flags as the winner. Null when ESPN flags nobody, as in several 2026 NASCAR races. |
| `vehicle_number` | character | Car number, as text. |
| `manufacturer` | character | Manufacturer or constructor (e.g. "Chevrolet", "McLaren"). |
| `team` | character | Team that entered the car; null when ESPN names none. |
| `sponsor` | character | Main sponsor on the car. |
| `owner` | character | Owner of the car. |
| `crew_chief` | character | Crew chief; ESPN lists one for NASCAR. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameCompetition({ event_id: '600057451', cid: '401839147' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_competition(...)
```

## `espnRacingGameCompetitions`

RACING — game competitions (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `limit` | `limit` | no | `number \| string` — Competitions per page; default `1000` |
| `page` | `page` | no | `number \| string` — Page of the competitions, from 1; default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_racing_results`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id of the race weekend; the wrappers' event_id argument. |
| `session_id` | character | ESPN competition id of the session; the wrappers' cid argument. NASCAR and IndyCar reuse the event id. |
| `session` | character | Session as ESPN codes it (e.g. "Race", "Qual", "FP1"); null when ESPN names none, as for NASCAR and IndyCar. |
| `session_date` | character | Scheduled start of the session as ESPN sends it (ISO 8601, UTC). |
| `position` | integer | Place in the session's order, 1 the best; null when ESPN gives none. |
| `start_position` | integer | Place on the starting grid; null for practice and qualifying. |
| `athlete_id` | character | ESPN athlete id of the driver. |
| `winner` | logical | True for the driver ESPN flags as the winner. Null when ESPN flags nobody, as in several 2026 NASCAR races. |
| `vehicle_number` | character | Car number, as text. |
| `manufacturer` | character | Manufacturer or constructor (e.g. "Chevrolet", "McLaren"). |
| `team` | character | Team that entered the car; null when ESPN names none. |
| `sponsor` | character | Main sponsor on the car. |
| `owner` | character | Owner of the car. |
| `crew_chief` | character | Crew chief; ESPN lists one for NASCAR. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameCompetitions({ event_id: '600057451' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_competitions(...)
```

## `espnRacingGameTeam`

RACING — game team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `{team_id}` | `team_id` | yes | `number \| string` — Driver id, the same number as `athlete_id` |
| `{cid}` | `cid` | no | `number \| string` — Session (competition) id, from the scoreboard's `session_id`. The default, `event_id`, is right for NASCAR and IndyCar; Formula 1 needs it; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_racing_results`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id of the race weekend; the wrappers' event_id argument. |
| `session_id` | character | ESPN competition id of the session; the wrappers' cid argument. NASCAR and IndyCar reuse the event id. |
| `session` | character | Session as ESPN codes it (e.g. "Race", "Qual", "FP1"); null when ESPN names none, as for NASCAR and IndyCar. |
| `session_date` | character | Scheduled start of the session as ESPN sends it (ISO 8601, UTC). |
| `position` | integer | Place in the session's order, 1 the best; null when ESPN gives none. |
| `start_position` | integer | Place on the starting grid; null for practice and qualifying. |
| `athlete_id` | character | ESPN athlete id of the driver. |
| `winner` | logical | True for the driver ESPN flags as the winner. Null when ESPN flags nobody, as in several 2026 NASCAR races. |
| `vehicle_number` | character | Car number, as text. |
| `manufacturer` | character | Manufacturer or constructor (e.g. "Chevrolet", "McLaren"). |
| `team` | character | Team that entered the car; null when ESPN names none. |
| `sponsor` | character | Main sponsor on the car. |
| `owner` | character | Owner of the car. |
| `crew_chief` | character | Crew chief; ESPN lists one for NASCAR. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameTeam({ event_id: '600057451', team_id: '4665', cid: '401839147' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_team(...)
```

## `espnRacingGameTeamStatistics`

RACING — game team statistics (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/statistics`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `{team_id}` | `team_id` | yes | `number \| string` — Driver id, the same number as `athlete_id` |
| `{cid}` | `cid` | no | `number \| string` — Session (competition) id, from the scoreboard's `session_id`. The default, `event_id`, is right for NASCAR and IndyCar; Formula 1 needs it; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_event_competitor_statistics`):

| col_name | type | description |
|---|---|---|
| `split_name` | character | Split / season-segment name |
| `category_name` | character | Statistic category name |
| `stat_name` | character | Statistic name |
| `stat_abbreviation` | character | Statistic abbreviation |
| `stat_value` | number | Numeric statistic value |
| `stat_display_value` | character | Formatted statistic value |
| `stat_description` | character | Statistic description |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameTeamStatistics({ event_id: '600057451', team_id: '4665', cid: '401839147' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_team_statistics(...)
```

## `espnRacingGameTeamStatus`

RACING — game team status (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/status`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `{team_id}` | `team_id` | yes | `number \| string` — Driver id, the same number as `athlete_id` |
| `{cid}` | `cid` | no | `number \| string` — Session (competition) id, from the scoreboard's `session_id`. The default, `event_id`, is right for NASCAR and IndyCar; Formula 1 needs it; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 1 league (`racing`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameTeamStatus({ event_id: '…', team_id: '…' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_team_status(...)
```

## `espnRacingGameTeams`

RACING — game teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions/{cid}/competitors`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Session (competition) id, from the scoreboard's `session_id`. The default, `event_id`, is right for NASCAR and IndyCar; Formula 1 needs it; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_racing_results`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id of the race weekend; the wrappers' event_id argument. |
| `session_id` | character | ESPN competition id of the session; the wrappers' cid argument. NASCAR and IndyCar reuse the event id. |
| `session` | character | Session as ESPN codes it (e.g. "Race", "Qual", "FP1"); null when ESPN names none, as for NASCAR and IndyCar. |
| `session_date` | character | Scheduled start of the session as ESPN sends it (ISO 8601, UTC). |
| `position` | integer | Place in the session's order, 1 the best; null when ESPN gives none. |
| `start_position` | integer | Place on the starting grid; null for practice and qualifying. |
| `athlete_id` | character | ESPN athlete id of the driver. |
| `winner` | logical | True for the driver ESPN flags as the winner. Null when ESPN flags nobody, as in several 2026 NASCAR races. |
| `vehicle_number` | character | Car number, as text. |
| `manufacturer` | character | Manufacturer or constructor (e.g. "Chevrolet", "McLaren"). |
| `team` | character | Team that entered the car; null when ESPN names none. |
| `sponsor` | character | Main sponsor on the car. |
| `owner` | character | Owner of the car. |
| `crew_chief` | character | Crew chief; ESPN lists one for NASCAR. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameTeams({ event_id: '600057451', cid: '401839147' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_teams(...)
```

## `espnRacingGameStatistics`

RACING — game statistics (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions/{cid}/statistics`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Session (competition) id, from the scoreboard's `session_id`. The default, `event_id`, is right for NASCAR and IndyCar; Formula 1 needs it; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_event_competitor_statistics`):

| col_name | type | description |
|---|---|---|
| `split_name` | character | Split / season-segment name |
| `category_name` | character | Statistic category name |
| `stat_name` | character | Statistic name |
| `stat_abbreviation` | character | Statistic abbreviation |
| `stat_value` | number | Numeric statistic value |
| `stat_display_value` | character | Formatted statistic value |
| `stat_description` | character | Statistic description |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameStatistics({ event_id: '…' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_statistics(...)
```

## `espnRacingGameStatus`

RACING — game status (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events/{event_id}/competitions/{cid}/status`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one race weekend, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Session (competition) id, from the scoreboard's `session_id`. The default, `event_id`, is right for NASCAR and IndyCar; Formula 1 needs it; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingGameStatus({ event_id: '600057451', cid: '401839147' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_game_status(...)
```

## `espnRacingGames`

RACING — games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/events`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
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
await sdv.racing.espnRacingGames({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_games(...)
```

## `espnRacingLeagueRoot`

RACING — league root (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingLeagueRoot({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_league_root(...)
```

## `espnRacingSeasonPlayer`

RACING — season player (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/athletes/{athlete_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN driver id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 2 leagues (`tennis`, `racing`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonPlayer({ season: 2026, athlete_id: '4665' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_player(...)
```

## `espnRacingSeasonPlayerEventlog`

RACING — season player eventlog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/athletes/{athlete_id}/eventlog`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN driver id |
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
await sdv.racing.espnRacingSeasonPlayerEventlog({ season: 2026, athlete_id: '4665' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_player_eventlog(...)
```

## `espnRacingSeasonPlayers`

RACING — season players (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/athletes`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `100` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonPlayers({ season: 2026 });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_players(...)
```

## `espnRacingSeasonInfo`

RACING — season info (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonInfo({ season: 2026 });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_info(...)
```

## `espnRacingSeasonManufacturer`

RACING — season manufacturer (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/manufacturers/{manufacturer_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{manufacturer_id}` | `manufacturer_id` | yes | `number \| string` — ESPN manufacturer id. A constructor's is the `team_id` of the standings |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 1 league (`racing`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonManufacturer({ season: '…', manufacturer_id: '…' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_manufacturer(...)
```

## `espnRacingSeasonManufacturers`

RACING — season manufacturers (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/manufacturers`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonManufacturers({ season: '…' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_manufacturers(...)
```

## `espnRacingSeasonPointer`

RACING — season pointer (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/season`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonPointer({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_pointer(...)
```

## `espnRacingSeasonType`

RACING — season type (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/types/{season_type}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{season_type}` | `season_type` | yes | `number \| string` — Season phase; racing has one, 2 |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonType({ season: 2026, season_type: 2 });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_type(...)
```

## `espnRacingSeasonTypeStanding`

RACING — season type standing (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/types/{season_type}/standings/{standings_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{season_type}` | `season_type` | yes | `number \| string` — Season phase; racing has one, 2 |
| `{standings_id}` | `standings_id` | yes | `number \| string` — Table id: 0 is the drivers, 1 the constructors (Formula 1 only) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_racing_standings_table`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the table. |
| `season_type` | integer | ESPN season type of the table (2 is the regular season). |
| `table_id` | character | ESPN id of the standings table: 0 for drivers, 1 for constructors where the series has them. |
| `table` | character | Table name (e.g. "Driver Standings"). |
| `athlete_id` | character | ESPN athlete id of the driver; null in a constructor table. |
| `team_id` | character | ESPN id of the constructor; null in a driver table. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonTypeStanding({ season: '…', season_type: '…', standings_id: '…' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_type_standing(...)
```

## `espnRacingSeasonTypeStandings`

RACING — season type standings (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/types/{season_type}/standings`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{season_type}` | `season_type` | yes | `number \| string` — Season phase; racing has one, 2 |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonTypeStandings({ season: '…', season_type: '…' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_type_standings(...)
```

## `espnRacingSeasonTypes`

RACING — season types (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons/{season}/types`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasonTypes({ season: 2026 });
// snake_case alias (py/R parity): sdv.racing.espn_racing_season_types(...)
```

## `espnRacingSeasons`

RACING — seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/seasons`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingSeasons({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_seasons(...)
```

## `espnRacingTeamsCore`

RACING — teams core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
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
await sdv.racing.espnRacingTeamsCore({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_teams_core(...)
```

**See also:**

- [`espnRacingTeamsSite`](./site.md#espnracingteamssite) — the team list itself, with names and ids (Site v2).

## `espnRacingVenue`

RACING — venue (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/venues/{venue_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `{venue_id}` | `venue_id` | yes | `number \| string` — the ESPN venue id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 47 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingVenue({ venue_id: 1 });
// snake_case alias (py/R parity): sdv.racing.espn_racing_venue(...)
```

## `espnRacingVenues`

RACING — venues (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/racing/leagues/{league}/venues`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingVenues({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_venues(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
