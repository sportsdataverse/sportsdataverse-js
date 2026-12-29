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


# `tennis` — Site API

3 endpoints on `sdv.tennis`. Each is exposed under a camelCase canonical name and a snake_case alias (py/R parity), accepts snake_case or camelCase params, and returns raw ESPN JSON by default (`{ parsed: true }` for tidy rows).

## `espnTennisNews`

TENNIS — news (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/tennis/{league}/news`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `50` |
| `team` | `team` | no | `number \| string` — Not a tennis filter; a player's id returns no articles |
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
await sdv.tennis.espnTennisNews({ league: 'atp' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_news(...)
```

## `espnTennisScoreboard`

TENNIS — scoreboard (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/tennis/{league}/scoreboard`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `dates` | `dates` | no | `number \| string` — One day (YYYYMMDD), a month (YYYYMM) or a season (YYYY): every tournament under way then, with all its matches, back to at least 2010. A range (YYYYMMDD-YYYYMMDD) returns only the tournaments that start or end inside it, so one that runs through the whole range is left out |
| `week` | `week` | no | `number \| string` — Not a tennis filter; use `dates` |
| `seasontype` | `season_type` | no | `number \| string` — Not a tennis filter; ESPN ignores it |
| `groups` | `groups` | no | `number \| string` — Not a tennis filter; ESPN answers HTTP 400 |
| `limit` | `limit` | no | `number \| string` — the maximum number of items to return; default `500` |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_tennis_scoreboard`):

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event id, the tournament in one season, as text: "\<tournament id\>-\<season\>" (e.g. "189-2026"). |
| `tournament_id` | character | ESPN tournament id, the same every season (e.g. 189, the US Open); the number event_id starts with. |
| `event_name` | character | Tournament name (e.g. "US Open"). |
| `event_date` | character | Start of the tournament, qualifying included, as ESPN sends it (ISO 8601, UTC). |
| `event_end_date` | character | End of the tournament as ESPN sends it (ISO 8601, UTC). |
| `event_status` | character | Tournament status name (e.g. "STATUS_FINAL", "STATUS_IN_PROGRESS", "STATUS_SCHEDULED"). |
| `season` | integer | Season the tournament belongs to (e.g. 2026). |
| `major` | logical | True for a Grand Slam tournament. |
| `match_id` | character | ESPN competition id of the match; the wrappers' cid argument. |
| `match_date` | character | Scheduled start of the match as ESPN sends it (ISO 8601, UTC). |
| `time_valid` | logical | False when match_date is a placeholder because the start time is not set. |
| `draw` | character | Draw the match belongs to: "mens-singles", "womens-singles", "mens-doubles", "womens-doubles" or "mixed-doubles". Majors through the 2010s also have junior and senior draws (e.g. "boys-singles"). |
| `round_id` | character | ESPN's number for the round (e.g. 11 for the first qualifying round). |
| `round` | character | Round name (e.g. "Round of 16", "Qualifying Final"). |
| `venue` | character | City and country of the tournament, as ESPN writes them (e.g. "New York, USA"). |
| `court` | character | Court the match is assigned to (e.g. "Court 5"); null when ESPN names none. |
| `match_status` | character | Match status name (e.g. "STATUS_FINAL", "STATUS_RETIRED", "STATUS_WALKOVER", "STATUS_SCHEDULED"). |
| `completed` | logical | True once the match is over, a retirement or walkover included. |
| `was_suspended` | logical | True when play was suspended and resumed later. |
| `winner` | integer | Side that won: 1 for the player_1 columns, 2 for player_2. Null before a result, and for the few walkovers ESPN completes without flagging a winner (score names one). |
| `score` | character | Result in one line, winner first (e.g. "Aneta Kucmova (CZE) bt Min Liu (CHN) 6-2 6-4"); it ends "ret" for a retirement and "w/o" for a walkover. Null before a result. A few finished matches from the 2010s keep a mid-match line ("leads 6-1 5-1"): the set columns are the result. |
| `broadcast` | character | Broadcaster ESPN lists for the match (e.g. "ESPN+"); null when it lists none. |
| `player_1_id` | character | ESPN athlete id of the first side's player (the first of a doubles pair). Null while the side is undecided, and for a bye. |
| `player_1_name` | character | Name of the first side's player (the first of a doubles pair). "TBD" while undecided, "Bye" for a bye. |
| `player_1_country` | character | Country the first side's player represents, from the flag ESPN shows. |
| `player_1_partner_id` | character | ESPN athlete id of the first side's second player in doubles; null in singles. |
| `player_1_partner_name` | character | Name of the first side's second player in doubles; null in singles. |
| `player_1_partner_country` | character | Country the first side's second player represents; null in singles. |
| `player_1_seed` | integer | Seed of the first side in this draw; null when unseeded. |
| `player_1_sets_won` | integer | Sets the first side won. Null for a match with no set played (a walkover, or one not started). |
| `player_1_set_1` | integer | Games the first side won in set 1; null when the set was not played. |
| `player_1_set_2` | integer | Games the first side won in set 2; null when the set was not played. |
| `player_1_set_3` | integer | Games the first side won in set 3; null when the set was not played. ESPN writes a doubles match tiebreak as 1-0 with its points in the tiebreak columns, or as the points themselves (10-7). |
| `player_1_set_4` | integer | Games the first side won in set 4; null when the set was not played. |
| `player_1_set_5` | integer | Games the first side won in set 5; null when the set was not played. |
| `player_1_set_1_tiebreak` | integer | Points the first side won in the set 1 tiebreak; null when the set had none. |
| `player_1_set_2_tiebreak` | integer | Points the first side won in the set 2 tiebreak; null when the set had none. |
| `player_1_set_3_tiebreak` | integer | Points the first side won in the set 3 tiebreak; null when the set had none. |
| `player_1_set_4_tiebreak` | integer | Points the first side won in the set 4 tiebreak; null when the set had none. |
| `player_1_set_5_tiebreak` | integer | Points the first side won in the set 5 tiebreak; null when the set had none. |
| `player_2_id` | character | ESPN athlete id of the second side's player (the first of a doubles pair). Null while the side is undecided, and for a bye. |
| `player_2_name` | character | Name of the second side's player (the first of a doubles pair). "TBD" while undecided, "Bye" for a bye. |
| `player_2_country` | character | Country the second side's player represents, from the flag ESPN shows. |
| `player_2_partner_id` | character | ESPN athlete id of the second side's second player in doubles; null in singles. |
| `player_2_partner_name` | character | Name of the second side's second player in doubles; null in singles. |
| `player_2_partner_country` | character | Country the second side's second player represents; null in singles. |
| `player_2_seed` | integer | Seed of the second side in this draw; null when unseeded. |
| `player_2_sets_won` | integer | Sets the second side won. Null for a match with no set played (a walkover, or one not started). |
| `player_2_set_1` | integer | Games the second side won in set 1; null when the set was not played. |
| `player_2_set_2` | integer | Games the second side won in set 2; null when the set was not played. |
| `player_2_set_3` | integer | Games the second side won in set 3; null when the set was not played. ESPN writes a doubles match tiebreak as 1-0 with its points in the tiebreak columns, or as the points themselves (10-7). |
| `player_2_set_4` | integer | Games the second side won in set 4; null when the set was not played. |
| `player_2_set_5` | integer | Games the second side won in set 5; null when the set was not played. |
| `player_2_set_1_tiebreak` | integer | Points the second side won in the set 1 tiebreak; null when the set had none. |
| `player_2_set_2_tiebreak` | integer | Points the second side won in the set 2 tiebreak; null when the set had none. |
| `player_2_set_3_tiebreak` | integer | Points the second side won in the set 3 tiebreak; null when the set had none. |
| `player_2_set_4_tiebreak` | integer | Points the second side won in the set 4 tiebreak; null when the set had none. |
| `player_2_set_5_tiebreak` | integer | Points the second side won in the set 5 tiebreak; null when the set had none. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisScoreboard({ dates: '20260913' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_scoreboard(...)
```

## `espnTennisTourschedule`

TENNIS — tourschedule (ESPN site.api.espn.com).

**Endpoint URL:** `GET https://site.api.espn.com/apis/site/v2/sports/tennis/{league}/tourschedule`

| API param | JS | required | description |
|---|---|---|---|
| `league` | `league` | no | ESPN league slug override (default `atp`). `atp` (men) or `wta` (women): the two https://sports.core.api.espn.com/v2/sports/tennis/leagues lists. For a tournament both tours play, the scoreboard returns every draw under either; the `espn_tennis_game*` functions return the asked tour's draws and mixed doubles. |
| `season` | `season` | no | `number \| string` — Season (YYYY); omitted, the latest season ESPN lists, which can be one not yet played |
| — | `parsed` | no | `boolean` — return tidy rows instead of raw JSON |

**Returns** (with `{ parsed: true }`, via `parse_tourschedule`):

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the calendar (e.g. 2026). |
| `event_id` | character | ESPN event id, the tournament in one season, as text: "\<tournament id\>-\<season\>" (e.g. "189-2026"). |
| `tournament_id` | character | ESPN tournament id, the same every season (e.g. 189, the US Open); the number event_id starts with. |
| `event_name` | character | Tournament name (e.g. "ASB Classic"). |
| `start_date` | character | First day of the tournament as ESPN sends it (ISO 8601, UTC). |
| `end_date` | character | Last day of the tournament as ESPN sends it (ISO 8601, UTC). |
| `location` | character | Host city and country; several places are joined with " / ". |
| `major` | logical | True for a Grand Slam tournament. |
| `event_status` | character | Tournament status name (e.g. "STATUS_FINAL"). |
| `mens_singles_champion` | character | Men's singles champion. Null when the draw is not held or not finished. |
| `mens_singles_champion_id` | character | ESPN athlete id of mens_singles_champion. |
| `womens_singles_champion` | character | Women's singles champion. Null when the draw is not held or not finished. |
| `womens_singles_champion_id` | character | ESPN athlete id of womens_singles_champion. |
| `mens_doubles_champion` | character | Men's doubles champion, first player of the pair. Null when the draw is not held or not finished. |
| `mens_doubles_champion_id` | character | ESPN athlete id of mens_doubles_champion. |
| `mens_doubles_champion_partner` | character | Men's doubles champion, second player of the pair. |
| `mens_doubles_champion_partner_id` | character | ESPN athlete id of mens_doubles_champion_partner. |
| `womens_doubles_champion` | character | Women's doubles champion, first player of the pair. Null when the draw is not held or not finished. |
| `womens_doubles_champion_id` | character | ESPN athlete id of womens_doubles_champion. |
| `womens_doubles_champion_partner` | character | Women's doubles champion, second player of the pair. |
| `womens_doubles_champion_partner_id` | character | ESPN athlete id of womens_doubles_champion_partner. |
| `mixed_doubles_champion` | character | Mixed doubles champion, first player of the pair. Null when the draw is not held or not finished. |
| `mixed_doubles_champion_id` | character | ESPN athlete id of mixed_doubles_champion. |
| `mixed_doubles_champion_partner` | character | Mixed doubles champion, second player of the pair. |
| `mixed_doubles_champion_partner_id` | character | ESPN athlete id of mixed_doubles_champion_partner. |
| `mens_singles_defending_champion` | character | Men's singles defending champion (the previous edition's winner). Null when ESPN names none. |
| `mens_singles_defending_champion_id` | character | ESPN athlete id of mens_singles_defending_champion. |
| `womens_singles_defending_champion` | character | Women's singles defending champion (the previous edition's winner). Null when ESPN names none. |
| `womens_singles_defending_champion_id` | character | ESPN athlete id of womens_singles_defending_champion. |
| `mens_doubles_defending_champion` | character | Men's doubles defending champion (the previous edition's winner), first player of the pair. Null when ESPN names none. |
| `mens_doubles_defending_champion_id` | character | ESPN athlete id of mens_doubles_defending_champion. |
| `mens_doubles_defending_champion_partner` | character | Men's doubles defending champion (the previous edition's winner), second player of the pair. |
| `mens_doubles_defending_champion_partner_id` | character | ESPN athlete id of mens_doubles_defending_champion_partner. |
| `womens_doubles_defending_champion` | character | Women's doubles defending champion (the previous edition's winner), first player of the pair. Null when ESPN names none. |
| `womens_doubles_defending_champion_id` | character | ESPN athlete id of womens_doubles_defending_champion. |
| `womens_doubles_defending_champion_partner` | character | Women's doubles defending champion (the previous edition's winner), second player of the pair. |
| `womens_doubles_defending_champion_partner_id` | character | ESPN athlete id of womens_doubles_defending_champion_partner. |
| `mixed_doubles_defending_champion` | character | Mixed doubles defending champion (the previous edition's winner), first player of the pair. Null when ESPN names none. |
| `mixed_doubles_defending_champion_id` | character | ESPN athlete id of mixed_doubles_defending_champion. |
| `mixed_doubles_defending_champion_partner` | character | Mixed doubles defending champion (the previous edition's winner), second player of the pair. |
| `mixed_doubles_defending_champion_partner_id` | character | ESPN athlete id of mixed_doubles_defending_champion_partner. |

_Rows are untyped `Row[]`: ESPN parsers have no generated row type._

**Example:**

```js
await sdv.tennis.espnTennisTourschedule({ league: 'atp' });
// snake_case alias (py/R parity): sdv.tennis.espn_tennis_tourschedule(...)
```

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
