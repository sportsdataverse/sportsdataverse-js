---
title: champion_data
sidebar_label: champion_data
sidebar_position: 79
toc_max_heading_level: 2
---

:::danger Breaking in 5.0.0

- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))

:::

:::danger Breaking in 4.0.0

- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))

:::


# `champion_data` — native provider reference

- **namespace:** `sdv.champion_data` *(standalone — not an ESPN league)*
- **families:** Champion Data match centres
- **wrappers:** 4 native

`champion_data` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.champion_data`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.champion_data.championDataCompetitions({ parsed: true });
```

## Native API — Champion Data match centres

Flat (non-ESPN) wrappers for [Champion Data match centres](https://www.championdata.com). Host: `https://mc.championdata.com/data`. Each method is exposed under BOTH its snake_case name `champion_data_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.champion_data`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented files behind the match centres.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `champion_data_competitions` / `championDataCompetitions` | `https://mc.championdata.com/data/competitions.json` | — | — | `parse_champion_data_competitions` | — |
| `champion_data_fixture` / `championDataFixture` | `https://mc.championdata.com/data/{competition_id}/fixture.json` | `competition_id`\* | — | `parse_champion_data_fixture` | — |
| `champion_data_player_stats` / `championDataPlayerStats` | `https://mc.championdata.com/data/{competition_id}/{match_id}.json` | `competition_id`\*, `match_id`\* | — | `parse_champion_data_player_stats` | — |
| `champion_data_score_flow` / `championDataScoreFlow` | `https://mc.championdata.com/data/{competition_id}/{match_id}.json` | `competition_id`\*, `match_id`\* | — | `parse_champion_data_score_flow` | — |

### Returns — `champion_data_competitions` / `championDataCompetitions`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Champion Data competition id (one league and season). |
| `competition_name` | character | Name of the competition. |
| `season` | integer | Season year, such as 2026. |
| `rounds` | integer | Rounds in the competition. |
| `regulation_periods` | integer | Periods in regulation time. |
| `regulation_period_seconds` | integer | Length of a regulation period in seconds. |
| `extra_time_period_seconds` | integer | Length of an extra-time period in seconds. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `champion_data_fixture` / `championDataFixture`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Champion Data match id. |
| `round` | integer | Round number of the match. |
| `match_number` | integer | Order of the match in the round. |
| `match_type` | character | H for a home-and-away match, F for a final. |
| `final_code` | character | Code of the final; null outside the finals. |
| `status` | character | State of the match, such as scheduled or complete. |
| `start_time` | datetime | Start of the match, UTC. |
| `periods_completed` | integer | Periods played so far. |
| `home_squad_id` | integer | Champion Data id of the home team. |
| `home_squad_name` | character | Name of the home team. |
| `home_squad_code` | character | Three-letter code of the home team. |
| `home_score` | integer | Points scored by the home team. |
| `away_squad_id` | integer | Champion Data id of the away team. |
| `away_squad_name` | character | Name of the away team. |
| `away_squad_code` | character | Three-letter code of the away team. |
| `away_score` | integer | Points scored by the away team. |
| `venue_id` | integer | Champion Data venue id. |
| `venue_name` | character | Name of the venue. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `champion_data_player_stats` / `championDataPlayerStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Champion Data match id. |
| `squad_id` | integer | Champion Data team id. |
| `squad_name` | character | Name of the team. |
| `player_id` | integer | Champion Data player id. |
| `player_name` | character | Player's name as the feed displays it. |
| `jersey` | integer | Jersey number; null in netball. |
| `position` | character | Position the player started in; null for the bench. |
| `period` | integer | Period number; null for the whole match. |
| `stat` | character | Name of the statistic. |
| `value` | number | Value of the statistic. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `champion_data_score_flow` / `championDataScoreFlow`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Champion Data match id. |
| `score_number` | integer | Order of the score in the match, from 1. |
| `period` | integer | Period the score came in. |
| `period_seconds` | integer | Seconds into the period. |
| `squad_id` | integer | Champion Data team id. |
| `player_id` | integer | Champion Data player id. |
| `score_type` | character | Kind of score, such as goal, miss or 2pt Goal. |
| `points` | integer | Points scored; 0 for a miss. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/champion_data.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
