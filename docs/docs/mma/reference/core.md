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


# `mma` — Core API

27 endpoints on `sdv.mma`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnMmaPlayerCore`

MMA — player core (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/athletes/{athlete_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN fighter id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `tennis`, `racing`, `mma`, `rugby_league`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaPlayerCore({ athlete_id: '4049391' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_player_core(...)
```

## `espnMmaPlayerEventlog`

MMA — player eventlog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/athletes/{athlete_id}/eventlog`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN fighter id |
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
await sdv.mma.espnMmaPlayerEventlog({ athlete_id: '4049391' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_player_eventlog(...)
```

## `espnMmaPlayerRecord`

MMA — player record (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/athletes/{athlete_id}/records`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN fighter id, as `fighter_1_id` gives it |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_mma_record`):

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id of the fighter asked for. |
| `record_type` | character | ESPN record type (e.g. "total"). |
| `record_name` | character | Name of the record (e.g. "Overall"). |
| `record` | character | Wins, losses and draws as ESPN writes them (e.g. "10-1-0"). |
| `win_percentage` | numeric | Share of bouts won, from 0 to 1. |
| `wins` | integer | Bouts the fighter has won, in the record named by the row. |
| `losses` | integer | Bouts the fighter has lost, in the record named by the row. |
| `draws` | integer | Bouts the fighter has drawn, in the record named by the row. |
| `no_contests` | integer | Bouts ruled a no contest. |
| `ko_tko_wins` | integer | Wins by knockout or technical knockout; part of wins. |
| `ko_tko_losses` | integer | Losses by knockout or technical knockout; part of losses. |
| `submission_wins` | integer | Wins by submission; part of wins. |
| `submission_losses` | integer | Losses by submission; part of losses. |
| `title_wins` | integer | Title bouts won. |
| `title_losses` | integer | Title bouts lost. |
| `title_draws` | integer | Title bouts drawn. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaPlayerRecord({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_player_record(...)
```

## `espnMmaGame`

MMA — game (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_mma_bouts`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id of the card. |
| `bout_id` | character | ESPN competition id of the bout; the wrappers' cid argument. |
| `bout_date` | character | Scheduled start of the bout as ESPN sends it (ISO 8601, UTC). |
| `match_number` | integer | Place on the card counted from the top: 1 is the main event. |
| `card_segment` | character | Part of the card (e.g. "Main Card", "Prelims"). |
| `description` | character | Scheduled format (e.g. "5 Rnd (5-5-5-5-5)"). |
| `weight_class_id` | character | ESPN id of the weight class. |
| `weight_class` | character | Weight class (e.g. "Heavyweight"). |
| `scheduled_rounds` | integer | Rounds the bout is scheduled for. |
| `round_seconds` | integer | Length of a round in seconds. |
| `fighter_1_id` | character | ESPN athlete id of the first fighter ESPN lists. |
| `fighter_2_id` | character | ESPN athlete id of the second fighter ESPN lists. |
| `winner` | integer | Fighter who won: 1 for the fighter_1 columns, 2 for fighter_2. Null before a result, and for a draw or a no contest. |
| `venue_id` | character |  |
| `venue` | character | Full name of the arena the bout is held in. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGame({ event_id: '600061400' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game(...)
```

## `espnMmaGameBroadcasts`

MMA — game broadcasts (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/broadcasts`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameBroadcasts({ event_id: '600061400', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_broadcasts(...)
```

## `espnMmaGameCompetition`

MMA — game competition (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_mma_bouts`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id of the card. |
| `bout_id` | character | ESPN competition id of the bout; the wrappers' cid argument. |
| `bout_date` | character | Scheduled start of the bout as ESPN sends it (ISO 8601, UTC). |
| `match_number` | integer | Place on the card counted from the top: 1 is the main event. |
| `card_segment` | character | Part of the card (e.g. "Main Card", "Prelims"). |
| `description` | character | Scheduled format (e.g. "5 Rnd (5-5-5-5-5)"). |
| `weight_class_id` | character | ESPN id of the weight class. |
| `weight_class` | character | Weight class (e.g. "Heavyweight"). |
| `scheduled_rounds` | integer | Rounds the bout is scheduled for. |
| `round_seconds` | integer | Length of a round in seconds. |
| `fighter_1_id` | character | ESPN athlete id of the first fighter ESPN lists. |
| `fighter_2_id` | character | ESPN athlete id of the second fighter ESPN lists. |
| `winner` | integer | Fighter who won: 1 for the fighter_1 columns, 2 for fighter_2. Null before a result, and for a draw or a no contest. |
| `venue_id` | character | ESPN numeric identifier of the venue (e.g., 5777). |
| `venue` | character | Full name of the arena the bout is held in. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameCompetition({ event_id: '600061400', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_competition(...)
```

## `espnMmaGameCompetitions`

MMA — game competitions (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `limit` | `limit` | no | `number \| string` — Competitions per page; default `1000` |
| `page` | `page` | no | `number \| string` — Page of the competitions, from 1; default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_mma_bouts`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id of the card. |
| `bout_id` | character | ESPN competition id of the bout; the wrappers' cid argument. |
| `bout_date` | character | Scheduled start of the bout as ESPN sends it (ISO 8601, UTC). |
| `match_number` | integer | Place on the card counted from the top: 1 is the main event. |
| `card_segment` | character | Part of the card (e.g. "Main Card", "Prelims"). |
| `description` | character | Scheduled format (e.g. "5 Rnd (5-5-5-5-5)"). |
| `weight_class_id` | character | ESPN id of the weight class. |
| `weight_class` | character | Weight class (e.g. "Heavyweight"). |
| `scheduled_rounds` | integer | Rounds the bout is scheduled for. |
| `round_seconds` | integer | Length of a round in seconds. |
| `fighter_1_id` | character | ESPN athlete id of the first fighter ESPN lists. |
| `fighter_2_id` | character | ESPN athlete id of the second fighter ESPN lists. |
| `winner` | integer | Fighter who won: 1 for the fighter_1 columns, 2 for fighter_2. Null before a result, and for a draw or a no contest. |
| `venue_id` | character |  |
| `venue` | character | Full name of the arena the bout is held in. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameCompetitions({ event_id: '600061400' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_competitions(...)
```

## `espnMmaGameTeam`

MMA — game team (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{team_id}` | `team_id` | yes | `number \| string` — Fighter id, the same number as `athlete_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameTeam({ event_id: '600061400', team_id: '4049391', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_team(...)
```

## `espnMmaGameTeamLinescores`

MMA — game team linescores (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/linescores`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{team_id}` | `team_id` | yes | `number \| string` — Fighter id, the same number as `athlete_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_mma_scorecard`):

| col_name | type | description |
|---|---|---|
| `judge` | integer | Judge's number, 1 to 3. |
| `official_id` | character | ESPN id of the judge. |
| `score` | integer | The judge's total for the fighter. |
| `total` | integer | The three judges' totals for the fighter added up. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameTeamLinescores({ event_id: '600061400', team_id: '4049391', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_team_linescores(...)
```

## `espnMmaGameTeamStatistics`

MMA — game team statistics (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/competitors/{team_id}/statistics`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{team_id}` | `team_id` | yes | `number \| string` — Fighter id, the same number as `athlete_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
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
await sdv.mma.espnMmaGameTeamStatistics({ event_id: '600061400', team_id: '4049391', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_team_statistics(...)
```

## `espnMmaGameTeams`

MMA — game teams (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/competitors`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameTeams({ event_id: '600061400', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_teams(...)
```

## `espnMmaGameOdds`

MMA — game odds (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/odds`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameOdds({ event_id: '600061400', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_odds(...)
```

## `espnMmaGameOfficialDetail`

MMA — game official detail (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/officials/{official_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{official_id}` | `official_id` | yes | `number \| string` — Official id, from the bout's officials |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 41 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameOfficialDetail({ event_id: '600061400', official_id: '2593952', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_official_detail(...)
```

## `espnMmaGameOfficials`

MMA — game officials (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/officials`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameOfficials({ event_id: '600061400', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_officials(...)
```

## `espnMmaGamePlay`

MMA — game play (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/plays/{play_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{play_id}` | `play_id` | yes | `number \| string` — Play id, from the bout's plays |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGamePlay({ event_id: '600061400', play_id: '26827', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_play(...)
```

## `espnMmaGamePlays`

MMA — game plays (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/plays`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| `page` | `page` | no | `number \| string` — the page of a paginated Core v2 list (1-based); default `1` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_event_plays`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 45 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_event_plays`](../../reference/espn-parsed-returns#parse_event_plays) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGamePlays({ event_id: '600061400', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_plays(...)
```

## `espnMmaGameStatus`

MMA — game status (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events/{event_id}/competitions/{cid}/status`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{event_id}` | `event_id` | yes | `number \| string` — ESPN event id: one fight card, from the scoreboard's `event_id` |
| `{cid}` | `cid` | no | `number \| string` — Bout (competition) id, from the scoreboard's `bout_id`. Always pass it: the default, `event_id`, is the card and not a bout; optional; default from `event_id` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaGameStatus({ event_id: '600061400', cid: '401913646' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_game_status(...)
```

## `espnMmaGames`

MMA — games (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/events`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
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
await sdv.mma.espnMmaGames({ league: 'ufc' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_games(...)
```

## `espnMmaLeagueRoot`

MMA — league root (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaLeagueRoot({ league: 'ufc' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_league_root(...)
```

## `espnMmaSeasonPlayerEventlog`

MMA — season player eventlog (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/seasons/{season}/athletes/{athlete_id}/eventlog`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — ESPN fighter id |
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
await sdv.mma.espnMmaSeasonPlayerEventlog({ season: 2026, athlete_id: '4049391' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_season_player_eventlog(...)
```

## `espnMmaSeasonPlayers`

MMA — season players (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/seasons/{season}/athletes`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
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
await sdv.mma.espnMmaSeasonPlayers({ season: 2026 });
// snake_case alias (py/R parity): sdv.mma.espn_mma_season_players(...)
```

## `espnMmaSeasonInfo`

MMA — season info (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/seasons/{season}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaSeasonInfo({ season: 2026 });
// snake_case alias (py/R parity): sdv.mma.espn_mma_season_info(...)
```

## `espnMmaSeasonPointer`

MMA — season pointer (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/season`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaSeasonPointer({ league: 'ufc' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_season_pointer(...)
```

## `espnMmaSeasonType`

MMA — season type (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/seasons/{season}/types/{season_type}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| `{season_type}` | `season_type` | yes | `number \| string` — Season phase; MMA has one, 2 |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 51 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `tennis`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaSeasonType({ season: 2026, season_type: 2 });
// snake_case alias (py/R parity): sdv.mma.espn_mma_season_type(...)
```

## `espnMmaSeasonTypes`

MMA — season types (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/seasons/{season}/types`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{season}` | `season` | yes | `number \| string` — Season (YYYY) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaSeasonTypes({ season: 2026 });
// snake_case alias (py/R parity): sdv.mma.espn_mma_season_types(...)
```

## `espnMmaSeasons`

MMA — seasons (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/seasons`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `200` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaSeasons({ league: 'ufc' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_seasons(...)
```

## `espnMmaVenue`

MMA — venue (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/mma/leagues/{league}/venues/{venue_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `{venue_id}` | `venue_id` | yes | `number \| string` — the ESPN venue id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 47 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `golf`, `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaVenue({ venue_id: 20 });
// snake_case alias (py/R parity): sdv.mma.espn_mma_venue(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
