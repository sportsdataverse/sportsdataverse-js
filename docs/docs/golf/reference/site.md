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


# `golf` — Site API

9 endpoints on `sdv.golf`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnGolfConferences`

GOLF — conferences (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/golf/{league}/groups`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_groups`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `volleyball`, `field_hockey`) — see [`parse_groups`](../../reference/espn-parsed-returns#parse_groups) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.golf.espnGolfConferences({ league: 'tgl' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_conferences(...)
```

## `espnGolfLeaderboard`

GOLF — leaderboard (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/golf/leaderboard`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
| `event` | `event_id` | no | `number \| string` — ESPN event (tournament) id; omitted, the tour's current or most recent event |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_leaderboard`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event (tournament) id. |
| `event_name` | character | Tournament name (e.g. "Masters Tournament"). |
| `event_date` | character | Tournament start date, ISO 8601 UTC as ESPN sends it. |
| `event_status` | character | Tournament status name (e.g. "STATUS_FINAL", "STATUS_IN_PROGRESS", "STATUS_SCHEDULED"). |
| `player_id` | character | ESPN golfer (athlete) id. |
| `player_name` | character | Golfer's display name. |
| `player_short_name` | character | Golfer's short name (e.g. "R. McIlroy"). |
| `country` | character | Country the golfer represents, from the flag ESPN shows beside the name. |
| `amateur` | logical | True for an amateur in the field. Null on the scoreboard, which does not carry it. |
| `sort_order` | integer | Leaderboard order (1 = leader). Players tied on score keep distinct values here. |
| `position` | character | Displayed position, with a "T" prefix for a tie (e.g. "1", "T3"). Null for a player off the board (missed cut, withdrawn) and on the scoreboard. |
| `position_is_tie` | logical | True when the position is shared. Null for a player off the board and on the scoreboard. |
| `player_status` | character | Player status name (e.g. "STATUS_FINISH", "STATUS_CUT", "STATUS_IN_PROGRESS"). ESPN files a withdrawal and a disqualification under "STATUS_CUT" too; player_status_abbr separates them. Null on the scoreboard. |
| `player_status_abbr` | character | Player status as ESPN abbreviates it ("F" finished, "CUT" missed cut, "WD" withdrawn, "DQ" disqualified). Null on the scoreboard. |
| `playoff` | logical | True for a player who was in the event's playoff, False otherwise. Null on the scoreboard. |
| `thru` | integer | Holes completed in the current round (18 when the round is done), whatever hole the round started on. 18 for a playoff player (playoff holes are not a round). Null on the scoreboard. |
| `to_par` | integer | Total score relative to par as an integer ("E" is 0, "-12" is -12); null when no score is posted. |
| `to_par_display` | character | Total score relative to par as ESPN displays it (e.g. "-12", "E", "+3"). |
| `total_strokes` | integer | Total strokes over the rounds played. On the scoreboard it is summed from round_1 to round_4. |
| `round_1` | integer | Strokes in round 1; null when the round was not played. A round in progress holds the strokes so far (see thru); a playoff is never a round. |
| `round_2` | integer | Strokes in round 2; null when the round was not played. |
| `round_3` | integer | Strokes in round 3; null when the round was not played (a missed cut, or not started). |
| `round_4` | integer | Strokes in round 4; null when the round was not played (a missed cut, a 54-hole event, or not started). |
| `round_1_to_par` | character | Round 1 score relative to par as ESPN displays it (e.g. "-5"); null when the round was not played. |
| `round_2_to_par` | character | Round 2 score relative to par as ESPN displays it; null when the round was not played. |
| `round_3_to_par` | character | Round 3 score relative to par as ESPN displays it; null when the round was not played. |
| `round_4_to_par` | character | Round 4 score relative to par as ESPN displays it; null when the round was not played. |
| `earnings` | numeric | Prize money won, in the tour's currency (0.0 for a missed cut). Null on the scoreboard. |
| `cup_points` | numeric | Season-long points earned at the event (FedExCup on the PGA Tour, the Race to the CME Globe on the LPGA). Null on the scoreboard. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.golf.espnGolfLeaderboard({ league: 'pga' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_leaderboard(...)
```

## `espnGolfNews`

GOLF — news (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/golf/{league}/news`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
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
await sdv.golf.espnGolfNews({ league: 'pga' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_news(...)
```

## `espnGolfScoreboard`

GOLF — scoreboard (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/golf/{league}/scoreboard`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
| `dates` | `dates` | no | `number \| string` — One day (YYYYMMDD) or one calendar year (YYYY). A range (YYYYMMDD-YYYYMMDD) is rejected with HTTP 400; request each day, or use the Core v2 `events` wrapper |
| `week` | `week` | no | `number \| string` — the week of the season (football) |
| `seasontype` | `season_type` | no | `number \| string` — the season type: `1` preseason, `2` regular season, `3` postseason |
| `groups` | `groups` | no | `number \| string` — an ESPN group (conference / division) id, e.g. `50` for all of Division I college basketball |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_leaderboard`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event (tournament) id. |
| `event_name` | character | Tournament name (e.g. "Masters Tournament"). |
| `event_date` | character | Tournament start date, ISO 8601 UTC as ESPN sends it. |
| `event_status` | character | Tournament status name (e.g. "STATUS_FINAL", "STATUS_IN_PROGRESS", "STATUS_SCHEDULED"). |
| `player_id` | character | ESPN golfer (athlete) id. |
| `player_name` | character | Golfer's display name. |
| `player_short_name` | character | Golfer's short name (e.g. "R. McIlroy"). |
| `country` | character | Country the golfer represents, from the flag ESPN shows beside the name. |
| `amateur` | logical | True for an amateur in the field. Null on the scoreboard, which does not carry it. |
| `sort_order` | integer | Leaderboard order (1 = leader). Players tied on score keep distinct values here. |
| `position` | character | Displayed position, with a "T" prefix for a tie (e.g. "1", "T3"). Null for a player off the board (missed cut, withdrawn) and on the scoreboard. |
| `position_is_tie` | logical | True when the position is shared. Null for a player off the board and on the scoreboard. |
| `player_status` | character | Player status name (e.g. "STATUS_FINISH", "STATUS_CUT", "STATUS_IN_PROGRESS"). ESPN files a withdrawal and a disqualification under "STATUS_CUT" too; player_status_abbr separates them. Null on the scoreboard. |
| `player_status_abbr` | character | Player status as ESPN abbreviates it ("F" finished, "CUT" missed cut, "WD" withdrawn, "DQ" disqualified). Null on the scoreboard. |
| `playoff` | logical | True for a player who was in the event's playoff, False otherwise. Null on the scoreboard. |
| `thru` | integer | Holes completed in the current round (18 when the round is done), whatever hole the round started on. 18 for a playoff player (playoff holes are not a round). Null on the scoreboard. |
| `to_par` | integer | Total score relative to par as an integer ("E" is 0, "-12" is -12); null when no score is posted. |
| `to_par_display` | character | Total score relative to par as ESPN displays it (e.g. "-12", "E", "+3"). |
| `total_strokes` | integer | Total strokes over the rounds played. On the scoreboard it is summed from round_1 to round_4. |
| `round_1` | integer | Strokes in round 1; null when the round was not played. A round in progress holds the strokes so far (see thru); a playoff is never a round. |
| `round_2` | integer | Strokes in round 2; null when the round was not played. |
| `round_3` | integer | Strokes in round 3; null when the round was not played (a missed cut, or not started). |
| `round_4` | integer | Strokes in round 4; null when the round was not played (a missed cut, a 54-hole event, or not started). |
| `round_1_to_par` | character | Round 1 score relative to par as ESPN displays it (e.g. "-5"); null when the round was not played. |
| `round_2_to_par` | character | Round 2 score relative to par as ESPN displays it; null when the round was not played. |
| `round_3_to_par` | character | Round 3 score relative to par as ESPN displays it; null when the round was not played. |
| `round_4_to_par` | character | Round 4 score relative to par as ESPN displays it; null when the round was not played. |
| `earnings` | numeric | Prize money won, in the tour's currency (0.0 for a missed cut). Null on the scoreboard. |
| `cup_points` | numeric | Season-long points earned at the event (FedExCup on the PGA Tour, the Race to the CME Globe on the LPGA). Null on the scoreboard. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.golf.espnGolfScoreboard({ league: 'pga' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_scoreboard(...)
```

## `espnGolfStandings`

GOLF — standings (ESPN site.api.espn.com (v2)).

**Endpoint URL:** `GET https://site.api.espn.com/apis/v2/sports/golf/{league}/standings`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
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
await sdv.golf.espnGolfStandings({ league: 'tgl' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_standings(...)
```

## `espnGolfStatisticsLeague`

GOLF — statistics league (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/golf/{league}/statistics`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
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
await sdv.golf.espnGolfStatisticsLeague({ league: 'pga' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_statistics_league(...)
```

## `espnGolfTeam`

GOLF — team (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/golf/{league}/teams/{team_id}`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_single_entity`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_single_entity`](../../reference/espn-parsed-returns#parse_single_entity) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.golf.espnGolfTeam({ team_id: '…' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_team(...)
```

**See also:**

- [`espnGolfTeamCore`](./core.md#espngolfteamcore) — the same team from Core v2.

## `espnGolfTeamSchedule`

GOLF — team schedule (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/golf/{league}/teams/{team_id}/schedule`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
| `{team_id}` | `team_id` | yes | `number \| string` — the ESPN team id (see `espn_<league>_teams`) |
| `season` | `season` | no | `number \| string` — the season year (the year the season ends for winter sports, e.g. `2025` for 2024-25) |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_team_schedule`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 46 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `australian_football`, `volleyball`, `water_polo`, `field_hockey`) — see [`parse_team_schedule`](../../reference/espn-parsed-returns#parse_team_schedule) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.golf.espnGolfTeamSchedule({ league: 'tgl', team_id: '130349' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_team_schedule(...)
```

## `espnGolfTeamsSite`

GOLF — teams site (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/golf/{league}/teams`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `pga`). One of `pga`, `lpga`, `liv`, `eur`, `champions-tour`, `ntw` (Korn Ferry), `tgl`, `wtgl`, `mens-olympics-golf` or `womens-olympics-golf`: the ten https://sports.core.api.espn.com/v2/sports/golf/leagues lists. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `1000` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns:** raw ESPN `Dict` by default. With `{ parsed: true }` the payload is routed through its parser (`parse_teams`); the column set varies by league and payload, so no fixed table is published. This endpoint is exposed on 48 leagues (`nba`, `wnba`, `nbagl`, `nbl`, `fiba`, `olympics_mbk`, `olympics_wbk`, `nbasl_lv`, `nbasl_ut`, `nbasl_ca`, `nbasl_sac`, `nbasl_orl`, `nbasl_gs`, `mbb`, `wbb`, `cfb`, `nfl`, `mlb`, `nhl`, `mch`, `wch`, `college_baseball`, `college_softball`, `ufl`, `xfl`, `cfl`, `soccer`, `epl`, `laliga`, `bundesliga`, `seriea`, `ligue1`, `mls`, `ligamx`, `ucl`, `uel`, `nwsl`, `wwc`, `wc`, `cricket`, `lacrosse`, `golf`, `racing`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `pwhl`) — see [`parse_teams`](../../reference/espn-parsed-returns#parse_teams) for the shared parser note.

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.golf.espnGolfTeamsSite({ league: 'tgl' });
// snake_case alias (py/R parity): sdv.golf.espn_golf_teams_site(...)
```

**See also:**

- [`espnGolfTeamsCore`](./core.md#espngolfteamscore) — the Core v2 index of team `$ref` pointers.

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
