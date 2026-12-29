---
title: Site API
sidebar_label: Site API
sidebar_position: 1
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


# `racing` — Site API

4 endpoints on `sdv.racing`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnRacingNews`

RACING — news (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/racing/{league}/news`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `50` |
| `team` | `team` | no | `number \| string` — Not a racing filter; a driver's id returns no articles |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_news`):

| col_name | type | description |
|---|---|---|
| `id` | integer | ESPN numeric identifier for the article. |
| `now_id` | character | ESPN 'now' feed id. |
| `content_key` | character | Internal content key. |
| `data_source_identifier` | character | Source-system identifier. |
| `type` | character | Article type (Story, Media, HeadlineNews, etc.). |
| `headline` | character | Article headline. |
| `description` | character | Article summary/description. |
| `last_modified` | character | Last-modified timestamp (ISO 8601). |
| `published` | character | Publish timestamp (ISO 8601). |
| `images` | character | Article images (list, stringified). |
| `categories` | character | Article categories (list, stringified). |
| `premium` | logical | Whether the article is premium/paywalled. |
| `links_web_href` | character | Web article URL. |
| `links_mobile_href` | character | Mobile article URL. |
| `links_api_self_href` | character | ESPN API canonical self-link for the article resource. |
| `links_app_sportscenter_href` | character | SportsCenter app deep link. |
| `byline` | character | Author byline string as published by ESPN. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingNews({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_news(...)
```

## `espnRacingScoreboard`

RACING — scoreboard (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/racing/{league}/scoreboard`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `dates` | `dates` | no | `number \| string` — One day (YYYYMMDD), a range (YYYYMMDD-YYYYMMDD), a month (YYYYMM) or a season (YYYY); omitted, the current or next race weekend |
| `week` | `week` | no | `number \| string` — Not a racing filter: any week returns no events |
| `seasontype` | `season_type` | no | `number \| string` — ESPN ignores it for racing |
| `groups` | `groups` | no | `number \| string` — Not a racing filter: ESPN refuses it with HTTP 400 (ValueError) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_racing_scoreboard`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id for the match. |
| `event_name` | character | Race weekend name (e.g. "Qatar Airways Australian Grand Prix"). |
| `event_short_name` | character | Race weekend short name. |
| `event_date` | character | Start of the weekend as ESPN sends it (ISO 8601, UTC). |
| `event_end_date` | character | End of the weekend as ESPN sends it (ISO 8601, UTC). |
| `event_status` | character | Weekend status name (e.g. "STATUS_FINAL", "STATUS_SCHEDULED"). |
| `season` | integer | Season the race belongs to. |
| `season_type` | integer | ESPN season-type id of the event's season: 1 preseason, 2 regular season, 3 postseason, 4 offseason for the US leagues; soccer competitions carry their own competition-specific ids (e.g. 13481). |
| `circuit_id` | character | ESPN circuit id; null when ESPN names no circuit. |
| `circuit` | character | Full name of the circuit the event is run at. |
| `circuit_city` | character | City of the circuit. |
| `circuit_country` | character | Country of the circuit. |
| `session_id` | character | ESPN competition id of the session; the wrappers' cid argument. NASCAR and IndyCar reuse the event id. |
| `session` | character | Session as ESPN codes it (e.g. "Race", "Qual", "FP1"); null when ESPN names none, as for NASCAR and IndyCar. |
| `session_date` | character | Scheduled start of the session as ESPN sends it (ISO 8601, UTC). |
| `session_status` | character | Session status name (e.g. "STATUS_FINAL"). |
| `completed` | logical | True once the session is over. |
| `laps` | integer | Laps completed in the session, from the session status. |
| `broadcast` | character | Every network name of the competition in feed order, deduped and ", "-joined (an entry with no names gives its market); "" when the game lists no broadcast. |
| `position` | integer | Place in the session's order, 1 the best; null when ESPN gives none. |
| `athlete_id` | character | ESPN athlete id of the driver. |
| `athlete_name` | character | Full name of the driver in the row. |
| `athlete_country` | character | Country the driver represents, from the flag ESPN shows. |
| `winner` | logical | True for the driver ESPN flags as the winner. Null when ESPN flags nobody, as in several 2026 NASCAR races. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingScoreboard({ dates: '20261204' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_scoreboard(...)
```

## `espnRacingStandings`

RACING — standings (ESPN site.api.espn.com (v2)).

**Endpoint URL:** `GET https://site.api.espn.com/apis/v2/sports/racing/{league}/standings`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `season` | `season` | no | `number \| string` — Season (YYYY) |
| `group` | `group` | no | `number \| string` — `1` returns the constructors for Formula 1; the other series have drivers only and refuse it (AssetFetchError) |
| `type` | `standings_type` | no | `number \| string` — ESPN ignores it for racing |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_racing_standings`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the table. |
| `table_id` | character | ESPN id of the standings table: 0 for drivers, 1 for constructors where the series has them. |
| `table` | character | Table name (e.g. "Driver Standings"). |
| `rank` | integer | Position within the group/table. |
| `athlete_id` | character | ESPN athlete id of the driver; null in a constructor table. |
| `athlete_name` | character | Driver's name; null in a constructor table. |
| `athlete_country` | character | Country the driver represents, from the flag ESPN shows. |
| `team_id` | character | ESPN numeric identifier for the team. |
| `team_name` | character | Constructor's name; null in a driver table. |
| `points` | numeric | Competition points. |
| `wins` | integer | Number of matches the team has won. |
| `poles` | integer | Pole positions. |
| `top5` | integer | Top-five finishes. |
| `top10` | integer | Top-ten finishes. |
| `race_aus` | numeric | Points scored at the Australian Grand Prix weekend (Formula 1 only); ESPN's AUS column. |
| `race_chn` | numeric | Points scored at the Chinese Grand Prix weekend (Formula 1 only); ESPN's CHN column. |
| `race_jpn` | numeric | Points scored at the Japanese Grand Prix weekend (Formula 1 only); ESPN's JPN column. |
| `race_brn` | numeric | Points scored at the Bahrain Grand Prix weekend (Formula 1 only); ESPN's BRN column. |
| `race_sau` | numeric | Points scored at the Saudi Arabian Grand Prix weekend (Formula 1 only); ESPN's SAU column. |
| `race_mia` | numeric | Points scored at the Miami Grand Prix weekend (Formula 1 only); ESPN's MIA column. |
| `race_can` | numeric | Points scored at the Canadian Grand Prix weekend (Formula 1 only); ESPN's CAN column. |
| `race_mco` | numeric | Points scored at the Monaco Grand Prix weekend (Formula 1 only); ESPN's MCO column. |
| `race_bar` | numeric | Points scored at the Barcelona Grand Prix weekend (Formula 1 only); ESPN's BAR column. |
| `race_aut` | numeric | Points scored at the Austrian Grand Prix weekend (Formula 1 only); ESPN's AUT column. |
| `race_gbr` | numeric | Points scored at the British Grand Prix weekend (Formula 1 only); ESPN's GBR column. |
| `race_bel` | numeric | Points scored at the Belgian Grand Prix weekend (Formula 1 only); ESPN's BEL column. |
| `race_hun` | numeric | Points scored at the Hungarian Grand Prix weekend (Formula 1 only); ESPN's HUN column. |
| `race_nld` | numeric | Points scored at the Dutch Grand Prix weekend (Formula 1 only); ESPN's NLD column. |
| `race_ita` | numeric | Points scored at the Italian Grand Prix weekend (Formula 1 only); ESPN's ITA column. |
| `race_esp` | numeric | Points scored at the Spanish Grand Prix weekend (Formula 1 only); ESPN's ESP column. |
| `race_aze` | numeric | Points scored at the Azerbaijan Grand Prix weekend (Formula 1 only); ESPN's AZE column. |
| `race_mys` | numeric | Points scored at the Malaysian Grand Prix weekend (Formula 1 only); ESPN's MYS column. |
| `race_sgp` | numeric | Points scored at the Singapore Grand Prix weekend (Formula 1 only); ESPN's SGP column. |
| `race_usa` | numeric | Points scored at the United States Grand Prix weekend (Formula 1 only); ESPN's USA column. |
| `race_mex` | numeric | Points scored at the Mexico City Grand Prix weekend (Formula 1 only); ESPN's MEX column. |
| `race_bra` | numeric | Points scored at the Sao Paulo Grand Prix weekend (Formula 1 only); ESPN's BRA column. |
| `race_las` | numeric | Points scored at the Las Vegas Grand Prix weekend (Formula 1 only); ESPN's LAS column. |
| `race_qat` | numeric | Points scored at the Qatar Grand Prix weekend (Formula 1 only); ESPN's QAT column. |
| `race_uae` | numeric | Points scored at the Abu Dhabi Grand Prix weekend (Formula 1 only); ESPN's UAE column. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingStandings({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_standings(...)
```

## `espnRacingTeamsSite`

RACING — teams site (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/racing/{league}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `f1`). `f1` (Formula 1), `irl` (IndyCar), `nascar-premier` (Cup Series), `nascar-secondary` (O'Reilly Series, formerly Xfinity) or `nascar-truck` (Truck Series). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_teams`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `racing`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `pwhl`) — see [`parse_teams`](../../reference/espn-parsed-returns#parse_teams) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.racing.espnRacingTeamsSite({ league: 'f1' });
// snake_case alias (py/R parity): sdv.racing.espn_racing_teams_site(...)
```

**See also:**

- [`espnRacingTeamsCore`](./core.md#espnracingteamscore) — the Core v2 index of team `$ref` pointers.

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
