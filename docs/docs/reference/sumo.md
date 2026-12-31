---
title: sumo
sidebar_label: sumo
sidebar_position: 78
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


# `sumo` — native provider reference

- **namespace:** `sdv.sumo` *(standalone — not an ESPN league)*
- **families:** Sumo-API
- **wrappers:** 13 native

`sumo` is a Sumo provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.sumo`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.sumo.sumoRikishiMatches({ basho_id: 202511, rikishi_id: 19, parsed: true });
```

## Native API — Sumo-API

Flat (non-ESPN) wrappers for [Sumo-API](https://www.sumo-api.com). Host: `https://www.sumo-api.com`. Each method is exposed under BOTH its snake_case name `sumo_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.sumo`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Show a credit with the link.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `sumo_banzuke` / `sumoBanzuke` | `https://www.sumo-api.com/api/basho/{basho_id}/banzuke/{division}` | `basho_id`\*, `division`\* | — | `parse_sumo_banzuke` | — |
| `sumo_basho` / `sumoBasho` | `https://www.sumo-api.com/api/basho/{basho_id}` | `basho_id`\* | — | `parse_sumo_basho` | — |
| `sumo_head_to_head` / `sumoHeadToHead` | `https://www.sumo-api.com/api/rikishi/{rikishi_id}/matches/{opponent_id}` | `rikishi_id`\*, `opponent_id`\* | `basho_id` → `bashoId` | `parse_sumo_head_to_head` | — |
| `sumo_kimarite` / `sumoKimarite` | `https://www.sumo-api.com/api/kimarite` | — | `sort` → `sortField`, `order` → `sortOrder`, `limit`, `skip` | `parse_sumo_kimarite` | — |
| `sumo_kimarite_matches` / `sumoKimariteMatches` | `https://www.sumo-api.com/api/kimarite/{kimarite}` | `kimarite`\* | `order` → `sortOrder`, `limit`, `skip` | `parse_sumo_bouts` | — |
| `sumo_measurements` / `sumoMeasurements` | `https://www.sumo-api.com/api/measurements` | — | `rikishi_id` → `rikishiId`, `basho_id` → `bashoId`, `limit`, `skip` | `parse_sumo_measurements` | — |
| `sumo_ranks` / `sumoRanks` | `https://www.sumo-api.com/api/ranks` | — | `rikishi_id` → `rikishiId`, `basho_id` → `bashoId`, `limit`, `skip` | `parse_sumo_ranks` | — |
| `sumo_rikishi` / `sumoRikishi` | `https://www.sumo-api.com/api/rikishi/{rikishi_id}` | `rikishi_id`\* | — | `parse_sumo_rikishi` | — |
| `sumo_rikishi_matches` / `sumoRikishiMatches` | `https://www.sumo-api.com/api/rikishi/{rikishi_id}/matches` | `rikishi_id`\* | `basho_id` → `bashoId`, `limit`, `skip` | `parse_sumo_bouts` | — |
| `sumo_rikishi_stats` / `sumoRikishiStats` | `https://www.sumo-api.com/api/rikishi/{rikishi_id}/stats` | `rikishi_id`\* | — | `parse_sumo_rikishi_stats` | — |
| `sumo_rikishis` / `sumoRikishis` | `https://www.sumo-api.com/api/rikishis` | — | `shikona` → `shikonaEn`, `heya`, `sumodb_id` → `sumodbId`, `nsk_id` → `nskId`, `include_retired` → `intai`, `limit`, `skip` | `parse_sumo_rikishis` | — |
| `sumo_shikonas` / `sumoShikonas` | `https://www.sumo-api.com/api/shikonas` | — | `rikishi_id` → `rikishiId`, `basho_id` → `bashoId`, `limit`, `skip` | `parse_sumo_shikonas` | — |
| `sumo_torikumi` / `sumoTorikumi` | `https://www.sumo-api.com/api/basho/{basho_id}/torikumi/{division}/{day}` | `basho_id`\*, `division`\*, `day`\* | — | `parse_sumo_bouts` | — |

### Returns — `sumo_banzuke` / `sumoBanzuke`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `division` | character | Division, from Makuuchi (the highest) to Jonokuchi. |
| `side` | character | Side of the banzuke, East or West; East ranks above West. |
| `rank` | character | Rank and side, such as Yokozuna 1 East. |
| `rank_value` | integer | Sumo-API's number of the rank: 101 for a Yokozuna, higher for a lower rank. |
| `rikishi_id` | integer | Sumo-API id of the wrestler. |
| `shikona` | character | Ring name of the wrestler in English. |
| `shikona_jp` | character | Ring name of the wrestler in Japanese; null where Sumo-API has none. |
| `wins` | integer | Bouts won in the tournament so far. |
| `losses` | integer | Bouts lost in the tournament so far. |
| `absences` | integer | Bouts missed in the tournament so far. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_basho` / `sumoBasho`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `start_date` | date | First day of the tournament. |
| `end_date` | date | Last day of the tournament. |
| `award_type` | character | yusho for a division's championship, sansho for a special prize. |
| `award` | character | Division of a championship, or name of the special prize. |
| `rikishi_id` | integer | Sumo-API id of the wrestler. |
| `shikona` | character | Ring name of the wrestler in English. |
| `shikona_jp` | character | Ring name of the wrestler in Japanese; null where Sumo-API has none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_head_to_head` / `sumoHeadToHead`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `division` | character | Division, from Makuuchi (the highest) to Jonokuchi. |
| `day` | integer | Day of the tournament, 1 to 15; a playoff is day 16. |
| `match_number` | integer | Order of the bout on the day, the last being the highest ranked. |
| `east_id` | integer | Sumo-API id of the wrestler on the east side. |
| `east_shikona` | character | Ring name of the wrestler on the east side. |
| `east_rank` | character | Rank of the wrestler on the east side. |
| `west_id` | integer | Sumo-API id of the wrestler on the west side. |
| `west_shikona` | character | Ring name of the wrestler on the west side. |
| `west_rank` | character | Rank of the wrestler on the west side. |
| `kimarite` | character | Winning technique, in lower case; fusen is a win by the other wrestler's absence. |
| `winner_id` | integer | Sumo-API id of the winner; null before the bout is decided. |
| `winner_shikona` | character | Ring name of the winner; null before the bout is decided. |
| `loser_id` | integer | Sumo-API id of the loser; null before the bout is decided. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_kimarite` / `sumoKimarite`

| col_name | type | description |
|---|---|---|
| `kimarite` | character | Winning technique, in lower case; fusen is a win by the other wrestler's absence. |
| `count` | integer | Bouts won by the technique since 1958. |
| `last_basho_id` | integer | Tournament the technique was last recorded in, as year and month. |
| `last_day` | integer | Day of that tournament the technique was last recorded on. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_kimarite_matches` / `sumoKimariteMatches`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `division` | character | Division, from Makuuchi (the highest) to Jonokuchi. |
| `day` | integer | Day of the tournament, 1 to 15; a playoff is day 16. |
| `match_number` | integer | Order of the bout on the day, the last being the highest ranked. |
| `east_id` | integer | Sumo-API id of the wrestler on the east side. |
| `east_shikona` | character | Ring name of the wrestler on the east side. |
| `east_rank` | character | Rank of the wrestler on the east side. |
| `west_id` | integer | Sumo-API id of the wrestler on the west side. |
| `west_shikona` | character | Ring name of the wrestler on the west side. |
| `west_rank` | character | Rank of the wrestler on the west side. |
| `kimarite` | character | Winning technique, in lower case; fusen is a win by the other wrestler's absence. |
| `winner_id` | integer | Sumo-API id of the winner; null before the bout is decided. |
| `winner_shikona` | character | Ring name of the winner; null before the bout is decided. |
| `loser_id` | integer | Sumo-API id of the loser; null before the bout is decided. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_measurements` / `sumoMeasurements`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `rikishi_id` | integer | Sumo-API id of the wrestler. |
| `height` | numeric | Height of the wrestler in centimeters. |
| `weight` | numeric | Weight of the wrestler in kilograms. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_ranks` / `sumoRanks`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `rikishi_id` | integer | Sumo-API id of the wrestler. |
| `rank` | character | Rank and side, such as Yokozuna 1 East. |
| `rank_value` | integer | Sumo-API's number of the rank: 101 for a Yokozuna, higher for a lower rank. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_rikishi` / `sumoRikishi`

| col_name | type | description |
|---|---|---|
| `rikishi_id` | integer | Sumo-API id of the wrestler. |
| `shikona` | character | Ring name of the wrestler in English. |
| `shikona_jp` | character | Ring name of the wrestler in Japanese; null where Sumo-API has none. |
| `current_rank` | character | Rank and side on the newest banzuke, such as Yokozuna 1 East; null for a retired wrestler. |
| `heya` | character | Stable the wrestler belongs to, in English. |
| `birth_date` | date | Date of birth of the wrestler. |
| `shusshin` | character | Birthplace the wrestler is announced with. |
| `height` | numeric | Height of the wrestler in centimeters. |
| `weight` | numeric | Weight of the wrestler in kilograms. |
| `debut_basho_id` | integer | Tournament of the wrestler's debut, as year and month. |
| `retired_date` | date | Date the wrestler retired; null for an active one. |
| `sumodb_id` | integer | SumoDB id of the wrestler. |
| `nsk_id` | integer | Id of the wrestler at the Japan Sumo Association; null where Sumo-API has none. |
| `updated_at` | datetime | When Sumo-API last updated the wrestler, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_rikishi_matches` / `sumoRikishiMatches`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `division` | character | Division of the bout. |
| `day` | integer | Day of the tournament, 1 to 15; a playoff is day 16. |
| `match_number` | integer | Order of the bout on the day, the last being the highest ranked. |
| `east_id` | integer | Sumo-API id of the wrestler on the east side. |
| `east_shikona` | character | Ring name of the wrestler on the east side. |
| `east_rank` | character | Rank of the wrestler on the east side. |
| `west_id` | integer | Sumo-API id of the wrestler on the west side. |
| `west_shikona` | character | Ring name of the wrestler on the west side. |
| `west_rank` | character | Rank of the wrestler on the west side. |
| `kimarite` | character | Winning technique, in lower case; fusen is a win by the other wrestler's absence. |
| `winner_id` | integer | Sumo-API id of the winner; null before the bout is decided. |
| `winner_shikona` | character | Ring name of the winner; null before the bout is decided. |
| `loser_id` | integer | Sumo-API id of the loser; null before the bout is decided. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_rikishi_stats` / `sumoRikishiStats`

| col_name | type | description |
|---|---|---|
| `rikishi_id` | integer | Sumo-API id of the wrestler. |
| `division` | character | Division, from Makuuchi (the highest) to Jonokuchi. |
| `basho` | integer | Tournaments the wrestler competed in at this level. |
| `matches` | integer | Bouts the wrestler fought at this level, absences left out. |
| `wins` | integer | Bouts the wrestler won at this level. |
| `losses` | integer | Bouts the wrestler lost at this level. |
| `absences` | integer | Bouts the wrestler missed at this level. |
| `yusho` | integer | Tournaments the wrestler won at this level. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_rikishis` / `sumoRikishis`

| col_name | type | description |
|---|---|---|
| `rikishi_id` | integer | Sumo-API id of the wrestler. |
| `shikona` | character | Ring name of the wrestler in English. |
| `shikona_jp` | character | Ring name of the wrestler in Japanese; null where Sumo-API has none. |
| `current_rank` | character | Rank and side on the newest banzuke, such as Yokozuna 1 East; null for a retired wrestler. |
| `heya` | character | Stable the wrestler belongs to, in English. |
| `birth_date` | date | Date of birth of the wrestler. |
| `shusshin` | character | Birthplace the wrestler is announced with. |
| `height` | numeric | Height of the wrestler in centimeters. |
| `weight` | numeric | Weight of the wrestler in kilograms. |
| `debut_basho_id` | integer | Tournament of the wrestler's debut, as year and month. |
| `retired_date` | date | Date the wrestler retired; null for an active one. |
| `sumodb_id` | integer | SumoDB id of the wrestler. |
| `nsk_id` | integer | Id of the wrestler at the Japan Sumo Association; null where Sumo-API has none. |
| `updated_at` | datetime | When Sumo-API last updated the wrestler, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_shikonas` / `sumoShikonas`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `rikishi_id` | integer | Sumo-API id of the wrestler. |
| `shikona` | character | Ring name of the wrestler in English. |
| `shikona_jp` | character | Ring name of the wrestler in Japanese; null where Sumo-API has none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sumo_torikumi` / `sumoTorikumi`

| col_name | type | description |
|---|---|---|
| `basho_id` | integer | Tournament as year and month, such as 202511. |
| `division` | character | Division, from Makuuchi (the highest) to Jonokuchi. |
| `day` | integer | Day of the tournament, 1 to 15; a playoff is day 16. |
| `match_number` | integer | Order of the bout on the day, the last being the highest ranked. |
| `east_id` | integer | Sumo-API id of the wrestler on the east side. |
| `east_shikona` | character | Ring name of the wrestler on the east side. |
| `east_rank` | character | Rank of the wrestler on the east side. |
| `west_id` | integer | Sumo-API id of the wrestler on the west side. |
| `west_shikona` | character | Ring name of the wrestler on the west side. |
| `west_rank` | character | Rank of the wrestler on the west side. |
| `kimarite` | character | Winning technique, in lower case; fusen is a win by the other wrestler's absence. |
| `winner_id` | integer | Sumo-API id of the winner; null before the bout is decided. |
| `winner_shikona` | character | Ring name of the winner; null before the bout is decided. |
| `loser_id` | integer | Sumo-API id of the loser; null before the bout is decided. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/sumo.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
