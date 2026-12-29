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


# `mma` — Site API

2 endpoints on `sdv.mma`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnMmaNews`

MMA — news (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/mma/{league}/news`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `50` |
| `team` | `team` | no | `number \| string` — Not an MMA filter; a fighter's id returns no articles |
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
await sdv.mma.espnMmaNews({ league: 'ufc' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_news(...)
```

## `espnMmaScoreboard`

MMA — scoreboard (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/mma/{league}/scoreboard`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `ufc`). `ufc` or `pfl`, or another promotion of https://sports.core.api.espn.com/v2/sports/mma/leagues (48 on 2026-12-22). |
| `dates` | `dates` | no | `number \| string` — One day (YYYYMMDD), a range (YYYYMMDD-YYYYMMDD), a month (YYYYMM) or a season (YYYY); omitted, the current or next card |
| `week` | `week` | no | `number \| string` — Not an MMA filter: any week returns no events |
| `seasontype` | `season_type` | no | `number \| string` — ESPN ignores it for MMA |
| `groups` | `groups` | no | `number \| string` — Not an MMA filter: ESPN refuses it (AssetFetchError) |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_mma_scoreboard`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id for the match. |
| `event_name` | character | Card name (e.g. "UFC 322: Della Maddalena vs. Makhachev"). |
| `event_short_name` | character | Abbreviated name of the card the bout is on. |
| `event_date` | character | Start of the card as ESPN sends it (ISO 8601, UTC). |
| `event_status` | character | Card status name (e.g. "STATUS_FINAL"). |
| `season` | integer | Season the card belongs to. |
| `season_type` | integer | ESPN season-type id of the event's season: 1 preseason, 2 regular season, 3 postseason, 4 offseason for the US leagues; soccer competitions carry their own competition-specific ids (e.g. 13481). |
| `bout_id` | character | ESPN competition id of the bout; the wrappers' cid argument. |
| `bout_date` | character | Scheduled start of the bout as ESPN sends it (ISO 8601, UTC). |
| `weight_class_id` | character | ESPN id of the weight class. |
| `weight_class` | character | Weight class (e.g. "Heavyweight"). |
| `scheduled_rounds` | integer | Rounds the bout is scheduled for. |
| `bout_status` | character | Bout status name (e.g. "STATUS_FINAL"). |
| `completed` | logical | True once the bout is over. |
| `winner` | integer | Fighter who won: 1 for the fighter_1 columns, 2 for fighter_2. Null before a result, and for a draw or a no contest. |
| `method` | character | How the bout was won: "decision", "ko_tko" or "submission". Null when ESPN's play labels name none or more than one. |
| `end_round` | integer | Round the bout ended in. |
| `end_time` | character | Clock when the bout ended, as minutes:seconds into the round. |
| `venue_id` | character | ESPN identifier of the venue where the game is played. |
| `venue` | character | Full name of the venue where the match was played. |
| `venue_city` | character | City where the venue is located (e.g., "Tempe"). |
| `venue_state` | character | State abbreviation of the venue's address (e.g., "AZ"). |
| `venue_country` | character | Country the venue is located in. |
| `broadcast` | character | Every network name of the competition in feed order, deduped and ", "-joined (an entry with no names gives its market); "" when the game lists no broadcast. |
| `fighter_1_id` | character | ESPN athlete id of the first fighter ESPN lists. |
| `fighter_1_name` | character | Name of the first fighter. |
| `fighter_1_country` | character | Country the first fighter represents, from the flag ESPN shows. |
| `fighter_1_record` | character | Record of the first fighter as wins-losses-draws. |
| `fighter_1_judge_1` | integer | Total of judge 1 for the first fighter; null when the bout did not go to the judges. |
| `fighter_1_judge_2` | integer | Total of judge 2 for the first fighter; null when the bout did not go to the judges. |
| `fighter_1_judge_3` | integer | Total of judge 3 for the first fighter; null when the bout did not go to the judges. |
| `fighter_2_id` | character | ESPN athlete id of the second fighter ESPN lists. |
| `fighter_2_name` | character | Name of the second fighter. |
| `fighter_2_country` | character | Country the second fighter represents, from the flag ESPN shows. |
| `fighter_2_record` | character | Record of the second fighter as wins-losses-draws. |
| `fighter_2_judge_1` | integer | Total of judge 1 for the second fighter; null when the bout did not go to the judges. |
| `fighter_2_judge_2` | integer | Total of judge 2 for the second fighter; null when the bout did not go to the judges. |
| `fighter_2_judge_3` | integer | Total of judge 3 for the second fighter; null when the bout did not go to the judges. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.mma.espnMmaScoreboard({ dates: '20261212' });
// snake_case alias (py/R parity): sdv.mma.espn_mma_scoreboard(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
