---
title: boxing
sidebar_label: boxing
sidebar_position: 77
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


# `boxing` — native provider reference

- **namespace:** `sdv.boxing` *(standalone — not an ESPN league)*
- **families:** Boxerbook API v1, Open Boxing
- **wrappers:** 8 native

`boxing` is a Boxing provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.boxing`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.boxing.boxerbookSchedule({ parsed: true });
```

## Native API — Boxerbook API v1

Flat (non-ESPN) wrappers for [Boxerbook API v1](https://boxerbook.com). Host: `https://boxerbook.com/v1`. Each method is exposed under BOTH its snake_case name `boxerbook_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.boxing`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** 60 requests a minute, 50 a day; credit Boxerbook with a link.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `boxerbook_boxer_search` / `boxerbookBoxerSearch` | `https://boxerbook.com/v1/boxers/search` | — | `query` → `q` | `parse_boxerbook_boxer_search` | — |
| `boxerbook_rankings` / `boxerbookRankings` | `https://boxerbook.com/v1/rankings/{division}` | `division`\* | `publisher` | `parse_boxerbook_rankings` | — |
| `boxerbook_results` / `boxerbookResults` | `https://boxerbook.com/v1/results` | — | `days`, `country`, `division` | `parse_boxerbook_results` | — |
| `boxerbook_schedule` / `boxerbookSchedule` | `https://boxerbook.com/v1/schedule` | — | `when`, `country`, `division` | `parse_boxerbook_schedule` | — |

### Returns — `boxerbook_boxer_search` / `boxerbookBoxerSearch`

| col_name | type | description |
|---|---|---|
| `boxer_id` | integer | Boxerbook id of the boxer. |
| `slug` | character | Boxer's part of the boxerbook.com address. |
| `name` | character | Boxer's full name. |
| `country` | character | Country the boxer represents, two-letter code. |
| `division` | character | Division code, such as hea or w_atom. |
| `record` | character | Record as wins-losses-draws. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `boxerbook_rankings` / `boxerbookRankings`

| col_name | type | description |
|---|---|---|
| `publisher` | character | Whose ranking the row comes from. |
| `division` | character | Division code, such as hea or w_atom. |
| `division_name` | character | Name of the division. |
| `sex` | character | male or female division. |
| `list_date` | date | Date of the ranking list. |
| `position` | integer | Position in the ranking. |
| `boxer_id` | integer | Boxerbook id of the boxer. |
| `slug` | character | Boxer's part of the boxerbook.com address. |
| `name` | character | Boxer's full name. |
| `record` | character | Record as wins-losses-draws. |
| `rating` | number | Boxerbook rating; null in other publishers' lists. |
| `rating_deviation` | number | Uncertainty of the Boxerbook rating. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `boxerbook_results` / `boxerbookResults`

| col_name | type | description |
|---|---|---|
| `bout_id` | integer | Boxerbook id of the bout. |
| `event_id` | integer | Boxerbook id of the event. |
| `date` | date | Date of the bout. |
| `division` | character | Division code, such as hea or w_atom. |
| `title_text` | character | Titles at stake, in words. |
| `a_id` | integer | Boxerbook id of boxer A. |
| `a_slug` | character | Boxer A's part of the boxerbook.com address. |
| `a_name` | character | Name of boxer A. |
| `a_country` | character | Country of boxer A, two-letter code. |
| `a_record` | character | Record of boxer A as wins-losses-draws. |
| `b_id` | integer | Boxerbook id of boxer B. |
| `b_slug` | character | Boxer B's part of the boxerbook.com address. |
| `b_name` | character | Name of boxer B. |
| `b_country` | character | Country of boxer B, two-letter code. |
| `b_record` | character | Record of boxer B as wins-losses-draws. |
| `winner` | character | Winner: a, b or draw. |
| `method` | character | How the bout ended, such as TKO, UD or MD. |
| `round` | integer | Round the bout ended in. |
| `time` | character | Time in the round when the bout ended, M:SS. |
| `confirmation` | character | How the result was confirmed: official or single_source. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `boxerbook_schedule` / `boxerbookSchedule`

| col_name | type | description |
|---|---|---|
| `bout_id` | integer | Boxerbook id of the bout. |
| `event_id` | integer | Boxerbook id of the event. |
| `date` | date | Date of the bout. |
| `start_time` | datetime | Start of the event, UTC; null until announced. |
| `status` | character | State of the bout, such as scheduled. |
| `venue` | character | Venue of the bout. |
| `city` | character | City of the bout. |
| `country` | character | Country of the bout, two-letter code. |
| `promoter` | character | Promoter of the event, as published. |
| `broadcasters` | list | Broadcasters showing the event. |
| `division` | character | Division code, such as hea or w_atom. |
| `scheduled_rounds` | integer | Rounds the bout is scheduled for. |
| `title_text` | character | Titles at stake, in words. |
| `a_id` | integer | Boxerbook id of boxer A. |
| `a_slug` | character | Boxer A's part of the boxerbook.com address. |
| `a_name` | character | Name of boxer A. |
| `a_country` | character | Country of boxer A, two-letter code. |
| `a_record` | character | Record of boxer A as wins-losses-draws. |
| `b_id` | integer | Boxerbook id of boxer B. |
| `b_slug` | character | Boxer B's part of the boxerbook.com address. |
| `b_name` | character | Name of boxer B. |
| `b_country` | character | Country of boxer B, two-letter code. |
| `b_record` | character | Record of boxer B as wins-losses-draws. |
| `forecast_a_win_probability` | number | Boxerbook's probability that boxer A wins, 0 to 1. |
| `forecast_date` | date | Date Boxerbook made its forecast. |
| `market_a_win_probability` | number | Bookmakers' average probability that boxer A wins, 0 to 1. |
| `market_favorite` | character | Bookmakers' favorite: a or b. |
| `market_books` | integer | Number of bookmakers in the average. |
| `market_time` | datetime | Time the odds were read, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — Open Boxing

Flat (non-ESPN) wrappers for [Open Boxing](https://openboxing.org). Host: `https://openboxing.org/api`. Each method is exposed under BOTH its snake_case name `open_boxing_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.boxing`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** MIT License.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `open_boxing_bouts` / `openBoxingBouts` | `https://openboxing.org/api/bouts/all/index.json` | — | — | `parse_open_boxing_bouts` | — |
| `open_boxing_champions` / `openBoxingChampions` | `https://openboxing.org/api/champions/all/index.json` | — | — | `parse_open_boxing_champions` | — |
| `open_boxing_reigns` / `openBoxingReigns` | `https://openboxing.org/api/reigns/all/index.json` | — | — | `parse_open_boxing_reigns` | — |
| `open_boxing_scheduled_bouts` / `openBoxingScheduledBouts` | `https://openboxing.org/api/bouts/scheduled/index.json` | — | — | `parse_open_boxing_bouts` | — |

### Returns — `open_boxing_bouts` / `openBoxingBouts`

| col_name | type | description |
|---|---|---|
| `bout_id` | integer | Open Boxing bout id. |
| `date` | date | Date of the bout. |
| `status` | character | FINISHED or SCHEDULED. |
| `weight_class` | character | Name of the weight class. |
| `weight_limit_lb` | character | Class limit in pounds, as text (175+ for heavyweight). |
| `boxer_a_id` | integer | Open Boxing id of boxer A. |
| `boxer_a_name` | character | Name of boxer A. |
| `boxer_a_birth_date` | date | Date of birth of boxer A. |
| `boxer_b_id` | integer | Open Boxing id of boxer B. |
| `boxer_b_name` | character | Name of boxer B. |
| `boxer_b_birth_date` | date | Date of birth of boxer B. |
| `winner` | character | BOXER A, BOXER B, DRAW or NO CONTEST; null before the bout. |
| `method` | character | How the bout ended, such as KO, TKO, UD or DQ. |
| `total_rounds` | integer | Rounds boxed; null for a scheduled bout. |
| `scheduled_rounds` | integer | Rounds the bout was scheduled for. |
| `titles` | list | Organizations whose title was at stake. |
| `location_id` | integer | Open Boxing id of the place. |
| `venue` | character | Venue of the bout. |
| `locality` | character | City and region of the bout. |
| `country` | character | Country of the bout. |
| `latitude` | number | Latitude of the venue in degrees. |
| `longitude` | number | Longitude of the venue in degrees. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `open_boxing_champions` / `openBoxingChampions`

| col_name | type | description |
|---|---|---|
| `champion_id` | integer | Open Boxing boxer id of the champion. |
| `champion_name` | character | Champion's full name. |
| `first_name` | character | Champion's first name. |
| `last_name` | character | Champion's last name. |
| `short_name` | character | Name used in tables, usually the last name. |
| `birth_date` | date | Champion's date of birth. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `open_boxing_reigns` / `openBoxingReigns`

| col_name | type | description |
|---|---|---|
| `reign_id` | integer | Open Boxing id of the reign. |
| `champion_id` | integer | Open Boxing boxer id of the champion. |
| `champion_name` | character | Champion's full name. |
| `weight_class` | character | Name of the weight class. |
| `organization` | character | Code of the sanctioning organization, such as WBA. |
| `organization_name` | character | Full name of the sanctioning organization. |
| `title_active` | logical | True when the title still exists. |
| `begins` | date | First day of the reign. |
| `ends` | date | Last day of the reign; null for a current champion. |
| `end_reason` | character | How the reign ended, such as lost, stripped or vacated. |
| `current` | logical | True for a reign that has not ended. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `open_boxing_scheduled_bouts` / `openBoxingScheduledBouts`

| col_name | type | description |
|---|---|---|
| `bout_id` | integer | Open Boxing bout id. |
| `date` | date | Date of the bout. |
| `status` | character | FINISHED or SCHEDULED. |
| `weight_class` | character | Name of the weight class. |
| `weight_limit_lb` | character | Class limit in pounds, as text (175+ for heavyweight). |
| `boxer_a_id` | integer | Open Boxing id of boxer A. |
| `boxer_a_name` | character | Name of boxer A. |
| `boxer_a_birth_date` | date | Date of birth of boxer A. |
| `boxer_b_id` | integer | Open Boxing id of boxer B. |
| `boxer_b_name` | character | Name of boxer B. |
| `boxer_b_birth_date` | date | Date of birth of boxer B. |
| `winner` | character | BOXER A, BOXER B, DRAW or NO CONTEST; null before the bout. |
| `method` | character | How the bout ended, such as KO, TKO, UD or DQ. |
| `total_rounds` | integer | Rounds boxed; null for a scheduled bout. |
| `scheduled_rounds` | integer | Rounds the bout was scheduled for. |
| `titles` | list | Organizations whose title was at stake. |
| `location_id` | integer | Open Boxing id of the place. |
| `venue` | character | Venue of the bout. |
| `locality` | character | City and region of the bout. |
| `country` | character | Country of the bout. |
| `latitude` | number | Latitude of the venue in degrees. |
| `longitude` | number | Longitude of the venue in degrees. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/boxerbook.yaml (vendored from sdv-py) + tools/codegen/endpoints/open_boxing.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
