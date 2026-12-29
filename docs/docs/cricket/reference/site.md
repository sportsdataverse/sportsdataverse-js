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


# `cricket` — Site API

23 endpoints on `sdv.cricket`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnCricketPlayerInfo`

CRICKET — player info (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/athletes/{athlete_id}`

:::warning Deprecated

`espnCricketPlayerInfo` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Its replacement espn_cricket_player_core() is deprecated for this league too, so there is none here. ESPN answered HTTP 404 in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl for active athletes (2026-12-15). The Core v2 athlete document carries the same profile (name, team, position, status, draft, headshot).

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_info` / `espnCricketAthleteInfo`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 40 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketPlayerInfo({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_info(...)
```

## `espnCricketPlayerNews`

CRICKET — player news (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/athletes/{athlete_id}/news`

:::warning Deprecated

`espnCricketPlayerNews` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnCricketPlayerOverview`](./web.md#espncricketplayeroverview) instead. Probed 2026-12-05 for 12 athletes in nba, wnba, nfl, mlb, nhl, college-football, mens-college-basketball and pga, ESPN answered HTTP 200 with no articles and the unfilled header "\{0\} News". Every soccer athlete tried (eng.1, esp.1, usa.1, usa.nwsl) got the same 10 articles, with only the header naming the athlete. The Web v3 athlete overview's raw payload (`{ parsed: false }`) carried a `news` list of the athlete's articles where checked (nba, wnba, nfl, mlb, nhl, college-football, mens-college-basketball, eng.1 and usa.1); `espn_fantasy_player_news` has athlete news for the five fantasy games.

:::

**Deprecated aliases (pre-v4 names, still callable):** `espn_cricket_athlete_news` / `espnCricketAthleteNews`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{athlete_id}` | `athlete_id` | yes | `number \| string` — the ESPN athlete id |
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
await sdv.cricket.espnCricketPlayerNews({ athlete_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_player_news(...)
```

**See also:**

- [`espnCricketPlayerOverview`](./web.md#espncricketplayeroverview) — its replacement; this wrapper is deprecated.

## `espnCricketCalendar`

CRICKET — calendar (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/calendar`

:::warning Deprecated

`espnCricketCalendar` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Its replacement espn_cricket_league_calendar() is deprecated for this league too, so there is none here. ESPN answered HTTP 404 in nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl (2026-12-15). The Core v2 league calendar lists the season's game days, and its sections frame the season types and weeks.

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketCalendar({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_calendar(...)
```

## `espnCricketConferences`

CRICKET — conferences (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/groups`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_groups`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `volleyball`, `field_hockey`) — see [`parse_groups`](../../reference/espn-parsed-returns#parse_groups) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketConferences({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_conferences(...)
```

## `espnCricketDraft`

CRICKET — draft (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/draft`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `season` | `season` | no | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_site_draft`):

| col_name | type | description |
|---|---|---|
| `year` | integer | Year of the draft (e.g., 2024). |
| `round` | integer | Round of the pick. |
| `pick` | integer | Pick number within the round. |
| `overall` | integer | Overall pick number across every round. |
| `team_id` | character | ESPN team id of the team holding the pick. |
| `team_abbreviation` | character | Abbreviation of the team holding the pick (e.g., "ATL"), looked up from the payload's teams list. |
| `team_display_name` | character | Full name of the team holding the pick (e.g., "Atlanta Hawks"). |
| `traded` | logical | Whether the pick changed hands before it was made. |
| `trade_note` | character | ESPN's note on a traded pick (e.g., "From CAR"); null when the pick was not traded. |
| `pick_status` | character | State of the pick (e.g., "SELECTION_MADE", "ON_THE_CLOCK"). |
| `athlete_id` | character | ESPN athlete id of the drafted player (the athlete's alternativeId, else read from its uid), the id every other ESPN route takes; null before the pick is made, and on every NHL pick (ESPN lists NHL picks without the athlete). |
| `prospect_id` | character | ESPN's id for the draft-prospect record, which differs from athlete_id. |
| `athlete_display_name` | character | Full name of the drafted player. |
| `position_id` | character | ESPN position id of the drafted player. |
| `position_abbreviation` | character | Abbreviation of the drafted player's position (e.g., "PG", "QB"), looked up from the payload's positions list. |
| `athlete_height` | character | Height of the drafted player as ESPN displays it (e.g., 6'9"). |
| `athlete_weight` | character | Weight of the drafted player as ESPN displays it (e.g., "195 lbs"); null where ESPN gives none. |
| `prior_team_abbreviation` | character | Abbreviation of the player's team before the draft (a college, club or country, e.g., "USC"). |
| `prior_team_location` | character | Location name of the player's pre-draft team (e.g., "Iowa"). |
| `prior_team_name` | character | Name of the player's pre-draft team (e.g., "Hawkeyes"). |
| `league_affiliation` | character | League or country the player came from when not a US college (e.g., "France", "G League Ignite"). |
| `position_rank` | integer | ESPN's pre-draft rank of the player among prospects at the position. |
| `overall_rank` | integer | ESPN's pre-draft overall rank of the player among prospects. |
| `grade` | integer | ESPN's pre-draft scouting grade of the player (NFL; rare elsewhere). |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketDraft({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_draft(...)
```

## `espnCricketInjuries`

CRICKET — injuries (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/injuries`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_injuries`):

| col_name | type | description |
|---|---|---|
| `id` | character | ESPN numeric identifier for the team. |
| `display_name` | character | Team's full display name as shown on ESPN (e.g., "Atlanta Hawks"); each row is one team. |
| `injuries` | character | Injury entries for the team's athletes (list of dicts, stringified): each names the athlete and carries status, type, details, dates and ESPN's comments. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketInjuries({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_injuries(...)
```

## `espnCricketNews`

CRICKET — news (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/news`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `50` |
| `team` | `team` | no | `number \| string` — ESPN team id; only that team's articles. Omitted, the whole league's feed |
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
await sdv.cricket.espnCricketNews({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_news(...)
```

## `espnCricketScoreboard`

CRICKET — scoreboard (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/scoreboard`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `dates` | `dates` | no | `number \| string` — One day (YYYYMMDD) or one calendar year (YYYY). A range (YYYYMMDD-YYYYMMDD) is rejected with HTTP 400; request each day, or use the Core v2 `events` wrapper |
| `week` | `week` | no | `number \| string` — the week of the season (football) |
| `seasontype` | `season_type` | no | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `groups` | `groups` | no | `number \| string` — an ESPN group (conference / division) id, e.g. `50` for all of Division I college basketball |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_scoreboard`):

| col_name | type | description |
|---|---|---|
| `game_id` | character |  |
| `uid` | character | ESPN universal event identifier in the form s:sport~l:league~e:event (e.g., "s:20~l:23~e:401636892"). |
| `date` | character | Match start timestamp (ISO 8601, UTC). |
| `name` | character | Full event name (e.g. 'Team A at Team B'). |
| `short_name` | character | Abbreviated event name (e.g. 'TA @ TB'). |
| `season_year` | integer | Integer season year ESPN assigns the event (e.g. 2025 for the 2025-26 season). |
| `season_type` | integer | ESPN season-type id of the event's season: 1 preseason, 2 regular season, 3 postseason, 4 offseason for the US leagues; soccer competitions carry their own competition-specific ids (e.g. 13481). |
| `season_slug` | character | ESPN slug of the event's season type (e.g. 'regular-season', 'post-season'; soccer competitions use their own, such as 'final' or 'torneo-apertura'). |
| `status_type_id` | character | ESPN status-type id for the game's state, stored as an integer (e.g., 3 for final). |
| `status_type_name` | character | ESPN status-type constant name (e.g., "STATUS_FINAL"). |
| `status_type_state` | character | Coarse game state: "pre" before the game starts, "in" while it is live, "post" once it is finished. |
| `status_type_completed` | logical | Whether the game has finished (TRUE once the status is final). |
| `status_type_description` | character | Short human-readable status label (e.g., "Final"). |
| `status_type_detail` | character | Full status text shown for the game (e.g., "Final"); while live it carries the clock and period. |
| `status_type_short_detail` | character | Abbreviated status text shown on the scoreboard (e.g., "Final"). |
| `status_clock` | integer | Game clock in seconds as ESPN reports it: time remaining in the period for clock sports, elapsed seconds for soccer (e.g. 5400.0 at full time); 0.0 once a game has ended. |
| `status_display_clock` | character | Game clock as ESPN displays it: minutes and seconds in most sports (e.g., "0:00"), seconds with a decimal late in a basketball period (e.g., "0.0"), or elapsed minutes with stoppage time in soccer (e.g., "90'+12'"). |
| `status_period` | integer | Current or final period number (quarter, half, inning or period, depending on the sport). |
| `neutral_site` | logical | Whether the match is played at a neutral venue. |
| `conference_competition` | logical | Whether the game is played between teams of the same conference. |
| `attendance` | integer | Reported attendance at the game, as an integer count of people (e.g., 45310). |
| `venue_id` | character | ESPN identifier of the venue where the game is played. |
| `venue_full_name` | character | Full name of the stadium or venue (e.g., "Mountain America Stadium"). |
| `venue_city` | character | City where the venue is located (e.g., "Tempe"). |
| `venue_state` | character | State abbreviation of the venue's address (e.g., "AZ"). |
| `venue_indoor` | logical | Whether the venue is indoors (TRUE) or outdoors (FALSE). |
| `broadcast` | character | Every network name of the competition in feed order, deduped and ", "-joined (an entry with no names gives its market); "" when the game lists no broadcast. |
| `note` | character | Event note text from the competition (e.g. a series or game label such as 'World Series - Game 1', or a shootout result); an empty string when there is none. |
| `home_id` | character | ESPN team id of the home team (e.g., 9). |
| `home_name` | character | Nickname of the home team without its location (e.g., "Sun Devils"). |
| `home_abbreviation` | character | Abbreviation of the home team (e.g., "ASU"). |
| `home_display_name` | character | Full display name of the home team, location plus nickname (e.g., "Arizona State Sun Devils"). |
| `home_location` | character | Location or school name of the home team (e.g., "Arizona State"). |
| `home_color` | character | Primary team color of the home team as a hex RGB string without the leading hash (e.g., "ffc627"). |
| `home_alternate_color` | character | Alternate team color of the home team as a hex RGB string without the leading hash (e.g., "8c1d40"). |
| `home_logo` | character | URL of the home team's logo image (e.g., "https://a.espncdn.com/i/teamlogos/ncaa/500/9.png"). |
| `home_score` | character | Home team's score. For cricket, the innings string (e.g. '161/5 (18/20 ov, target 156)'). |
| `home_winner` | logical | Whether the home team won the game; TRUE for the winner. |
| `home_rank` | character | Home team's current curated ranking (e.g., AP/CFP poll position); ESPN uses 99 for unranked teams. |
| `away_id` | character | ESPN team id of the away team. |
| `away_name` | character | Nickname of the away team without its location (e.g., "Utes"). |
| `away_abbreviation` | character | Abbreviation of the away team (e.g., "UTAH"). |
| `away_display_name` | character | Full display name of the away team, location plus nickname (e.g., "Utah Utes"). |
| `away_location` | character | Location or school name of the away team (e.g., "Utah"). |
| `away_color` | character | Primary team color of the away team as a hex RGB string without the leading hash. |
| `away_alternate_color` | character | Alternate team color of the away team as a hex RGB string without the leading hash. |
| `away_logo` | character | URL of the away team's logo image. |
| `away_score` | character | Away team's score. For cricket, the innings string. |
| `away_winner` | logical | Whether the away team won the game; TRUE for the winner. |
| `away_rank` | character | Away team's current curated ranking (e.g., AP/CFP poll position); ESPN uses 99 for unranked teams. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketScoreboard({});
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_scoreboard(...)
```

## `espnCricketStandings`

CRICKET — standings (ESPN site.api.espn.com (v2)).

**Endpoint URL:** `GET https://site.api.espn.com/apis/v2/sports/cricket/{league}/standings`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `season` | `season` | no | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `group` | `group` | no | `number \| string` — an ESPN group (conference / division) id |
| `type` | `standings_type` | no | `number \| string` — the `type` ESPN query parameter |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_standings`):

| col_name | type | description |
|---|---|---|
| `group_name` | character |  |
| `group_abbreviation` | character |  |
| `team_id` | character | ESPN team id |
| `team_name` | character |  |
| `team_abbreviation` | character | Team abbreviation |
| `team_display_name` | character | Team display name |
| `team_location` | character |  |
| `team_logo` | character |  |
| `avg_points_against` | number |  |
| `avg_points_for` | number |  |
| `clincher` | integer |  |
| `differential` | integer |  |
| `division_win_percent` | number |  |
| `games_behind` | integer |  |
| `league_win_percent` | number |  |
| `losses` | integer | Number of matches the team has lost. |
| `playoff_seed` | integer |  |
| `point_differential` | integer | Goal difference (for minus against). |
| `points` | integer | Competition points. |
| `points_against` | integer | Goals conceded. |
| `points_for` | integer | Goals (or runs) scored by the team. |
| `streak` | integer |  |
| `win_percent` | number |  |
| `wins` | integer | Number of matches the team has won. |
| `games_ahead` | integer |  |
| `overall` | character | Overall record summary as published by ESPN. |
| `home` | character |  |
| `road` | character |  |
| `vs_div` | character |  |
| `vs_conf` | character |  |
| `last_ten_games` | character |  |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketStandings({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_standings(...)
```

## `espnCricketStatisticsLeague`

CRICKET — statistics league (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/statistics`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_statistics_league`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the leaderboard (payload season.year; the NBA 2026-27 season is 2027). |
| `season_type` | integer | Season type of the leaderboard (payload season.type; 2 regular season, 3 postseason, 4 off season; soccer gives its competition-season id instead, e.g., 14308 for the 2026-27 Premier League). |
| `split_name` | character | Name of the stats split the leaderboard covers (e.g., "TOTAL", "Season"); null for soccer, which sends no split. |
| `category_name` | character | ESPN stat key of the leaderboard (e.g., "passingYards", "goals"). |
| `category_display_name` | character | Full name of the leaderboard (e.g., "Passing Yards"). |
| `category_short_display_name` | character | Short name of the leaderboard (e.g., "PYDS"). |
| `category_abbreviation` | character | Abbreviation of the leaderboard's stat (e.g., "YDS"). |
| `sort_order` | integer | Place of the leader in the category's list, from 1 (up to 50 a category); a position, not a rank, so tied values still count up. |
| `athlete_id` | character | ESPN athlete id of the leader. |
| `athlete_display_name` | character | Full name of the leader (e.g., "Lamar Jackson"). |
| `athlete_short_name` | character | Short name of the leader (e.g., "L. Jackson"). |
| `athlete_jersey` | character | Jersey number of the leader as text; null where ESPN gives none. |
| `team_id` | character | ESPN team id of the leader's team; null where ESPN lists no team on the leader or the athlete (WNBA free agents in the off season). |
| `team_abbreviation` | character | Abbreviation of the leader's team (e.g., "BAL"). |
| `team_display_name` | character | Full name of the leader's team (e.g., "Baltimore Ravens"). |
| `value` | double | The leader's value of the category's stat. |
| `display_value` | character | The value as ESPN displays it (e.g., "509"; MLB batting lines read like "2-2, HR, 3 RBI, R"). |
| `short_display_value` | character | Short form of the soccer summary (e.g., "M: 15, G: 13: A: 0"); soccer only, null elsewhere. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketStatisticsLeague({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_statistics_league(...)
```

## `espnCricketSummary`

CRICKET — summary (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/summary`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `event` | `event_id` | no | `number \| string` — the ESPN event (game) id |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |
| — | `section` | no | with `parsed`, return one named sub-frame (e.g. `boxscore`, `plays`, `winprobability`) instead of all |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the `summary` dispatcher returns an object of 21 sub-frames keyed by section (`{ parsed: true, section: '<name>' }` for one); see [ESPN parsed returns](../../reference/espn-parsed-returns#summary-sub-frames).

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketSummary({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_summary(...)
```

## `espnCricketTeam`

CRICKET — team (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeam({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team(...)
```

## `espnCricketTeamDepthcharts`

CRICKET — team depthcharts (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/depthcharts`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_team_depthcharts`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season the depth chart belongs to (payload season.year). |
| `season_type` | integer | Season type of the depth chart (payload season.type; 2 regular season, 4 off season). |
| `team_id` | character | ESPN team id (Int64), read from the payload's inline team object (team.id, sent as a string such as "4"); the same on every row. |
| `team_display_name` | character | Full name of the team (e.g., "Cincinnati Bengals"). |
| `team_abbreviation` | character | Abbreviation of the team (e.g., "CIN"). |
| `group_id` | character | ESPN id of the depth-chart group (e.g., 16 for the NFL's "Base 4-3 D"). |
| `group_name` | character | Name of the depth-chart group (e.g., "3WR 1TE", "Special Teams", "Power Play"; "Depth Chart" where a league has one group). |
| `position_slot` | character | ESPN's key for the slot (e.g., "wr1", "lde", "c"); it tells apart slots that share a position, such as NFL's three wide-receiver spots. |
| `position_id` | character | ESPN position id of the slot. |
| `position_abbreviation` | character | Abbreviation of the slot's position (e.g., "WR", "LDE"). |
| `position_name` | character | Full name of the slot's position (e.g., "Wide Receiver"). |
| `depth_rank` | integer | The athlete's place in the slot's list, from 1 (1 = the starter). |
| `athlete_id` | character | ESPN athlete id (Int64), read from the athlete entry's own id in the slot's athletes list (inline, sent as a string, no $ref). |
| `athlete_display_name` | character | Full name of the athlete. |
| `athlete_short_name` | character | Short name of the athlete (e.g., "B. Cook"). |
| `espn_timestamp` | character | Time ESPN stamped on the payload (ISO-8601 UTC, e.g., "2026-12-15T16:55:43Z"). |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamDepthcharts({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_depthcharts(...)
```

## `espnCricketTeamHistory`

CRICKET — team history (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/history`

:::warning Deprecated

`espnCricketTeamHistory` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). ESPN answered HTTP 200 with an empty object for nba, nfl and college-football (2026-11-17), and for nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl with a team of a played game (2026-12-15). ESPN publishes no season-by-season team history route.

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamHistory({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_history(...)
```

## `espnCricketTeamInjuries`

CRICKET — team injuries (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/injuries`

:::warning Deprecated

`espnCricketTeamInjuries` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnCricketInjuries`](./site.md#espncricketinjuries) instead. ESPN answered HTTP 200 with an empty object for nba, nfl and college-football (2026-11-17). The league feed lists every team; filter it by team.

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_injuries`):

| col_name | type | description |
|---|---|---|
| `id` | character | ESPN numeric identifier for the team. |
| `display_name` | character | Team's full display name as shown on ESPN (e.g., "Atlanta Hawks"); each row is one team. |
| `injuries` | character | Injury entries for the team's athletes (list of dicts, stringified): each names the athlete and carries status, type, details, dates and ESPN's comments. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamInjuries({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_injuries(...)
```

**See also:**

- [`espnCricketInjuries`](./site.md#espncricketinjuries) — its replacement; this wrapper is deprecated.

## `espnCricketTeamLeaders`

CRICKET — team leaders (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/leaders`

:::warning Deprecated

`espnCricketTeamLeaders` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Its replacement espn_cricket_season_type_leaders() is deprecated for this league too, so there is none here. ESPN answered HTTP 200 with an empty object for nba, nfl and college-football (2026-11-17), and for nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl with a team of a played game (2026-12-15). That is the league list; ESPN's per-team leaders are on the Core v2 route seasons/\{season\}/types/\{type\}/teams/\{team_id\}/leaders.

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamLeaders({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_leaders(...)
```

## `espnCricketTeamNews`

CRICKET — team news (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/news`

:::warning Deprecated

`espnCricketTeamNews` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnCricketNews`](./site.md#espncricketnews) instead. ESPN answered HTTP 200 with an empty object for nba, nfl and college-football (2026-11-17). Pass `{ team: <team_id> }` to the league news feed instead.

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `50` |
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
await sdv.cricket.espnCricketTeamNews({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_news(...)
```

**See also:**

- [`espnCricketNews`](./site.md#espncricketnews) — its replacement; this wrapper is deprecated.

## `espnCricketTeamRecord`

CRICKET — team record (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/record`

:::warning Deprecated

`espnCricketTeamRecord` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnCricketTeam`](./site.md#espncricketteam) instead. ESPN answered HTTP 200 with an empty object for nba, nfl and college-football (2026-11-17), and for nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl with a team of a played game (2026-12-15). The team document carries the record (its `record.items`).

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamRecord({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_record(...)
```

**See also:**

- [`espnCricketTeam`](./site.md#espncricketteam) — its replacement; this wrapper is deprecated.

## `espnCricketTeamRoster`

CRICKET — team roster (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/roster`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_team_roster`):

| col_name | type | description |
|---|---|---|
| `id` | character |  |
| `uid` | character | ESPN universal id for the athlete. |
| `guid` | character |  |
| `alternate_ids_sdr` | character |  |
| `first_name` | character | Athlete's first (given) name. |
| `last_name` | character | Athlete's last (family) name. |
| `full_name` | character |  |
| `display_name` | character | Athlete's full display name as shown on ESPN. |
| `short_name` | character | Athlete's abbreviated display name (e.g. 'L. James'). |
| `weight` | integer | Athlete weight in pounds. |
| `display_weight` | character | Athlete weight, formatted for display. |
| `height` | integer | Athlete height in inches. |
| `display_height` | character | Athlete height, formatted for display. |
| `age` | integer | Athlete age in years. |
| `date_of_birth` | character | Athlete date of birth (ISO 8601). |
| `debut_year` | integer |  |
| `links` | character |  |
| `birth_place_city` | character |  |
| `birth_place_country` | character |  |
| `college_id` | character |  |
| `college_guid` | character |  |
| `college_mascot` | character |  |
| `college_name` | character |  |
| `college_short_name` | character |  |
| `college_abbrev` | character |  |
| `college_logos` | character |  |
| `slug` | character | URL slug for the athlete. |
| `headshot_href` | character |  |
| `headshot_alt` | character |  |
| `jersey` | character | Athlete's jersey number as a string. |
| `position_id` | character |  |
| `position_name` | character | Full position name (e.g. 'Point Guard', 'Goalkeeper'). |
| `position_display_name` | character |  |
| `position_abbreviation` | character |  |
| `position_leaf` | logical |  |
| `injuries` | character |  |
| `teams` | character |  |
| `contracts` | character |  |
| `experience_years` | integer |  |
| `contract_bird_status` | integer |  |
| `contract_base_year_compensation_active` | logical |  |
| `contract_poison_pill_provision_active` | logical |  |
| `contract_incoming_trade_value` | integer |  |
| `contract_outgoing_trade_value` | integer |  |
| `contract_minimum_salary_exception` | logical |  |
| `contract_option_type` | integer |  |
| `contract_salary` | integer |  |
| `contract_salary_remaining` | integer |  |
| `contract_years_remaining` | integer |  |
| `contract_season_year` | integer |  |
| `contract_season_start_date` | character |  |
| `contract_season_end_date` | character |  |
| `contract_trade_kicker_active` | logical |  |
| `contract_trade_kicker_percentage` | integer |  |
| `contract_trade_kicker_value` | integer |  |
| `contract_trade_kicker_trade_value` | integer |  |
| `contract_trade_restriction` | logical |  |
| `contract_unsigned_foreign_pick` | logical |  |
| `contract_active` | logical |  |
| `status_id` | character |  |
| `status_name` | character |  |
| `status_type` | character |  |
| `status_abbreviation` | character |  |
| `citizenship` | character | Athlete citizenship. |
| `birth_place_state` | character |  |
| `hand_type` | character |  |
| `hand_abbreviation` | character |  |
| `hand_display_value` | character |  |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamRoster({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_roster(...)
```

## `espnCricketTeamSchedule`

CRICKET — team schedule (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/schedule`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `season` | `season` | no | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_team_schedule`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_team_schedule`](../../reference/espn-parsed-returns#parse_team_schedule) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamSchedule({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_schedule(...)
```

## `espnCricketTeamTransactions`

CRICKET — team transactions (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams/{team_id}/transactions`

:::warning Deprecated

`espnCricketTeamTransactions` warns once per process when called (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`). Use [`espnCricketTransactions`](./site.md#espncrickettransactions) instead. ESPN answered HTTP 200 with an empty object for nba, nfl and college-football (2026-11-17), and for nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl with a team of a played game (2026-12-15). The league feed lists every team; filter it by team.

:::

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamTransactions({ team_id: '…' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_team_transactions(...)
```

**See also:**

- [`espnCricketTransactions`](./site.md#espncrickettransactions) — its replacement; this wrapper is deprecated.

## `espnCricketTeamsSite`

CRICKET — teams site (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_teams`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `racing`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `pwhl`) — see [`parse_teams`](../../reference/espn-parsed-returns#parse_teams) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTeamsSite({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_teams_site(...)
```

## `espnCricketTransactions`

CRICKET — transactions (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/cricket/{league}/transactions`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `8048`). ESPN names cricket leagues by number (`'8048'`, the IPL, is the one this family's Site v2 routes are verified on). No ESPN route lists them all; https://site.api.espn.com/apis/site/v2/sports/cricket/scorepanel lists those in play, each with its numeric `slug` (when that is empty, its `id`, which works the same). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_transactions`):

| col_name | type | description |
|---|---|---|
| `date` | character | Timestamp of the transaction in UTC ISO 8601 form (e.g., "2026-10-06T07:00Z"). |
| `description` | character | Text summary of the roster move, including the action, player position and player name (e.g., "Waived G Terrell Brown Jr."). |
| `team_abbreviation` | character | Short abbreviation of the team involved in the transaction (e.g., "UTAH"). |
| `team_alternate_color` | character | Secondary brand color of the team as a hex RGB string without the leading hash (e.g., "79a3dc"). |
| `team_color` | character | Primary brand color of the team as a hex RGB string without the leading hash (e.g., "4e008e"). |
| `team_display_name` | character | Full display name of the team involved in the transaction, including location and nickname (e.g., "Utah Jazz"). |
| `team_id` | character | ESPN numeric identifier of the team involved in the transaction (e.g., 26). |
| `team_links` | character | JSON-encoded list of ESPN web link nodes for the team, such as its clubhouse page, each with href, text, language and rel. |
| `team_location` | character | Location portion of the team's name, usually the city or state (e.g., "Utah"). |
| `team_logos` | character | JSON-encoded list of logo image nodes for the team, each with href, width, height, rel and last-updated timestamp. |
| `team_name` | character | Nickname of the team without the location (e.g., "Jazz"). |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.cricket.espnCricketTransactions({ league: '8048' });
// snake_case alias (py/R parity): sdv.cricket.espn_cricket_transactions(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
