---
title: NCAA additional
sidebar_label: NCAA additional
sidebar_position: 6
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


# `college_baseball` — NCAA additional

6 endpoints on `sdv.college_baseball`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnCollegeBaseballRankings`

COLLEGE_BASEBALL — rankings (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/baseball/college-baseball/rankings`

| API param | JS | required | description |
|---|---|---|---|
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_rankings`):

| col_name | type | description |
|---|---|---|
| `poll_id` | integer | ESPN poll id as a decimal string, e.g. '1' = AP Top 25, '2' = Coaches Poll, '20' = FCS Coaches Poll, '10624' = USCHO Men's Poll. |
| `poll_name` | character | Full poll name, e.g. 'AP Top 25', 'AFCA Coaches Poll', "USCHO Women's Poll". |
| `poll_short_name` | character | Short poll label, e.g. 'AP Poll'. |
| `poll_type` | character | ESPN poll type code, e.g. 'ap', 'usa' (coaches), 'fcs', 'USCHOMENSPOLL'. |
| `season` | integer | Season year of the poll (ESPN's ending year for a season that spans two calendar years, e.g. 2026 for 2025-26). |
| `season_type` | integer | Season phase of the poll: 1 = preseason, 2 = regular season, 3 = postseason. |
| `week` | integer | Poll week within season_type (the week ESPN's Core v2 rankings URL uses). |
| `week_display` | character | Poll week as ESPN labels it, e.g. 'Week 6'. |
| `poll_date` | character | Date the poll was released (ISO 8601, UTC). |
| `ranked` | logical | true for the poll's ranked teams; false for teams that only received votes. |
| `team_id` | character | ESPN team id as a decimal string (the dtype of scoreboard home_id / away_id). |
| `rank` | integer | Rank in this poll (1 = top). Null on vote-receiving rows. |
| `previous_rank` | integer | Position in the previous poll; 0 when the team was unranked then. |
| `points` | double | Poll points received (0 for polls ESPN ships without points, such as USCHO). |
| `first_place_votes` | integer | First-place votes received. Null when the poll does not report them. |
| `trend` | character | Movement since the previous poll as ESPN prints it, e.g. '+3', '-2', or '-' for no change. |
| `record_summary` | character | Team's win-loss record at the poll date, e.g. '5-0'. |
| `team_uid` | character | ESPN universal team id, e.g. 's:20~l:23~t:251'. |
| `team_location` | character | Team location (school name), e.g. 'Texas'. |
| `team_name` | character | Team mascot name, e.g. 'Longhorns'. |
| `team_nickname` | character | Short team name ESPN displays, e.g. 'Texas'. |
| `team_abbreviation` | character | Short team code ESPN displays, e.g. 'TEX'. |
| `team_color` | character | Team primary color as a hex string without '#'. Null for teams ESPN ships without one. |
| `team_logo` | character | URL of the team logo on ESPN's CDN. |
| `last_updated` | character | When ESPN last updated this poll entry (ISO 8601, UTC). |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.college_baseball.espnCollegeBaseballRankings({});
// snake_case alias (py/R parity): sdv.college_baseball.espn_college_baseball_rankings(...)
```

## `espnCollegeBaseballRecruitingPlayers`

COLLEGE_BASEBALL — recruiting players (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/baseball/leagues/college-baseball/recruiting/{year}/athletes`

**Deprecated aliases (pre-v4 names, still callable):** `espn_college_baseball_recruiting_athletes` / `espnCollegeBaseballRecruitingAthletes`

| API param | JS | required | description |
|---|---|---|---|
| `{year}` | `year` | yes | `number \| string` — the season year |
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
await sdv.college_baseball.espnCollegeBaseballRecruitingPlayers({ year: '…' });
// snake_case alias (py/R parity): sdv.college_baseball.espn_college_baseball_recruiting_players(...)
```

## `espnCollegeBaseballRecruitingRankings`

COLLEGE_BASEBALL — recruiting rankings (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/baseball/leagues/college-baseball/recruiting/{year}/rankings`

| API param | JS | required | description |
|---|---|---|---|
| `{year}` | `year` | yes | `number \| string` — the season year |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.college_baseball.espnCollegeBaseballRecruitingRankings({ year: '…' });
// snake_case alias (py/R parity): sdv.college_baseball.espn_college_baseball_recruiting_rankings(...)
```

## `espnCollegeBaseballRecruitingYears`

COLLEGE_BASEBALL — recruiting years (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/baseball/leagues/college-baseball/recruiting`

| API param | JS | required | description |
|---|---|---|---|
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.college_baseball.espnCollegeBaseballRecruitingYears({});
// snake_case alias (py/R parity): sdv.college_baseball.espn_college_baseball_recruiting_years(...)
```

## `espnCollegeBaseballSeasonRecruits`

COLLEGE_BASEBALL — season recruits (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/baseball/leagues/college-baseball/seasons/{season}/recruits`

| API param | JS | required | description |
|---|---|---|---|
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
await sdv.college_baseball.espnCollegeBaseballSeasonRecruits({ season: '…' });
// snake_case alias (py/R parity): sdv.college_baseball.espn_college_baseball_season_recruits(...)
```

## `espnCollegeBaseballSeasonWeekRankings`

COLLEGE_BASEBALL — season week rankings (ESPN sports.core.api.espn.com (core v2)).

**Endpoint URL:** `GET https://sports.core.api.espn.com/v2/sports/baseball/leagues/college-baseball/seasons/{season}/types/{season_type}/weeks/{week}/rankings`

| API param | JS | required | description |
|---|---|---|---|
| `{season}` | `season` | yes | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| `{season_type}` | `season_type` | yes | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `{week}` | `week` | yes | `number \| string` — the week of the season (football) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_items`):

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.college_baseball.espnCollegeBaseballSeasonWeekRankings({ season: '…', season_type: '…', week: '…' });
// snake_case alias (py/R parity): sdv.college_baseball.espn_college_baseball_season_week_rankings(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
