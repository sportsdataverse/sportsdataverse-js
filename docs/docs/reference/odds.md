---
title: odds
sidebar_label: odds
sidebar_position: 54
toc_max_heading_level: 2
---

:::danger Breaking in Unreleased

- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))

:::

:::danger Breaking in 4.0.0

- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **An empty or non-JSON 2xx body raises `AssetFetchError`** — An empty 200 or an HTML challenge page is a failed fetch, not `""` / `[]`. Catch `AssetFetchError` (unknown — retry later) apart from `NoDataError` (nothing there). ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))

:::


# `odds` — native provider reference

- **namespace:** `sdv.odds` *(standalone — not an ESPN league)*
- **families:** The Odds API
- **wrappers:** 10 native

`odds` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.odds`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

// The Odds API uses a plain `apiKey` query param (you supply it):
await sdv.odds.oddsApiSports({ api_key: process.env.ODDS_API_KEY });
```

## Native API — The Odds API

Flat (non-ESPN) wrappers for the-odds-api.com. Host: `https://api.the-odds-api.com`. Each method is exposed under BOTH its snake_case name `odds_api_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.odds`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `odds_api_event_markets` / `oddsApiEventMarkets` | `https://api.the-odds-api.com/v4/sports/{sport_key}/events/{event_id}/markets` | `sport_key`\*, `event_id`\* | `api_key` → `apiKey`, `regions`, `bookmakers`, `date_format` → `dateFormat` | `parse_odds_api_event_markets` | — |
| `odds_api_event_odds` / `oddsApiEventOdds` | `https://api.the-odds-api.com/v4/sports/{sport_key}/events/{event_id}/odds` | `sport_key`\*, `event_id`\* | `api_key` → `apiKey`, `regions`, `markets`, `odds_format` → `oddsFormat`, `date_format` → `dateFormat`, `bookmakers` | `parse_odds_api_event_odds` | — |
| `odds_api_event_odds_history` / `oddsApiEventOddsHistory` | `https://api.the-odds-api.com/v4/historical/sports/{sport_key}/events/{event_id}/odds` | `sport_key`\*, `event_id`\* | `api_key` → `apiKey`, `date`, `regions`, `markets`, `odds_format` → `oddsFormat`, `date_format` → `dateFormat`, `bookmakers` | `parse_odds_api_event_odds_history` | — |
| `odds_api_sports` / `oddsApiSports` | `https://api.the-odds-api.com/v4/sports` | — | `api_key` → `apiKey`, `all` | `parse_odds_api_sports` | — |
| `odds_api_sports_events` / `oddsApiSportsEvents` | `https://api.the-odds-api.com/v4/sports/{sport_key}/events` | `sport_key`\* | `api_key` → `apiKey`, `date_format` → `dateFormat`, `event_ids` → `eventIds`, `commence_time_from` → `commenceTimeFrom`, `commence_time_to` → `commenceTimeTo` | `parse_odds_api_sports_events` | — |
| `odds_api_sports_events_history` / `oddsApiSportsEventsHistory` | `https://api.the-odds-api.com/v4/historical/sports/{sport_key}/events` | `sport_key`\* | `api_key` → `apiKey`, `date`, `date_format` → `dateFormat`, `event_ids` → `eventIds`, `commence_time_from` → `commenceTimeFrom`, `commence_time_to` → `commenceTimeTo` | `parse_odds_api_sports_events_history` | — |
| `odds_api_sports_odds` / `oddsApiSportsOdds` | `https://api.the-odds-api.com/v4/sports/{sport_key}/odds` | `sport_key`\* | `api_key` → `apiKey`, `regions`, `markets`, `odds_format` → `oddsFormat`, `date_format` → `dateFormat`, `event_ids` → `eventIds`, `bookmakers`, `commence_time_from` → `commenceTimeFrom`, `commence_time_to` → `commenceTimeTo` | `parse_odds_api_sports_odds` | — |
| `odds_api_sports_odds_history` / `oddsApiSportsOddsHistory` | `https://api.the-odds-api.com/v4/historical/sports/{sport_key}/odds` | `sport_key`\* | `api_key` → `apiKey`, `date`, `regions`, `markets`, `odds_format` → `oddsFormat`, `date_format` → `dateFormat`, `event_ids` → `eventIds`, `bookmakers` | `parse_odds_api_sports_odds_history` | — |
| `odds_api_sports_participants` / `oddsApiSportsParticipants` | `https://api.the-odds-api.com/v4/sports/{sport_key}/participants` | `sport_key`\* | `api_key` → `apiKey` | `parse_odds_api_sports_participants` | — |
| `odds_api_sports_scores` / `oddsApiSportsScores` | `https://api.the-odds-api.com/v4/sports/{sport_key}/scores` | `sport_key`\* | `api_key` → `apiKey`, `days_from` → `daysFrom`, `date_format` → `dateFormat`, `event_ids` → `eventIds` | `parse_odds_api_sports_scores` | — |

### Returns — `odds_api_event_markets` / `oddsApiEventMarkets`

| col_name | type | description |
|---|---|---|
| `id` | character | A unique 32 character identifier for the event (echoes `event_id`). |
| `sport_key` | character | A unique slug for the sport, e.g. `basketball_nba`. Use this as the `sport` param in /odds requests. |
| `sport_title` | character | A presentable title of the sport, e.g. `NBA`. Occasionally this value can change (for example, if a league undergoes a name change or change in sponsorship). |
| `commence_time` | character | The match start time (ISO 8601 formatted). Will be a unix timestamp integer if the `dateFormat` query param is set to `unix`. |
| `home_team` | character | The home team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `away_team` | character | The away team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `bookmaker_key` | character | A unique slug (key) of the bookmaker, e.g. `draftkings`. |
| `bookmaker` | character | A formatted title of the bookmaker, e.g. `DraftKings`. |
| `market_key` | character | The unique key for an available odds market offered by the bookmaker, e.g. `player_points`. |
| `market_last_update` | character | A timestamp of when the market's odds were last read. Will be an integer if `dateFormat=unix`, otherwise a string. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_event_odds` / `oddsApiEventOdds`

| col_name | type | description |
|---|---|---|
| `id` | character | A unique 32 character identifier for the event (echoes `event_id`). |
| `sport_key` | character | A unique slug for the sport, e.g. `basketball_nba`. Use this as the `sport` param in /odds requests. |
| `sport_title` | character | A presentable title of the sport, e.g. `NBA`. Occasionally this value can change (for example, if a league undergoes a name change or change in sponsorship). |
| `commence_time` | character | The match start time (ISO 8601 formatted). Will be a unix timestamp integer if the `dateFormat` query param is set to `unix`. |
| `home_team` | character | The home team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `away_team` | character | The away team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `bookmaker_key` | character | A unique slug (key) of the bookmaker, e.g. `draftkings`. |
| `bookmaker` | character | A formatted title of the bookmaker, e.g. `DraftKings`. |
| `market_key` | character | The unique key for the odds market, e.g. `player_points`. |
| `market_last_update` | character | A timestamp of when the market's odds were last read. Will be an integer if `dateFormat=unix`, otherwise a string. |
| `outcomes_name` | character | The outcome label. The value depends on the market -- for totals markets `Over`/`Under`, for team markets the team or participant name, or `Draw`. |
| `outcomes_description` | character | Additional information about the outcome, only relevant for certain markets (for example, the player's name for player prop markets). Absent for featured markets. |
| `outcomes_price` | numeric | The odds of the outcome. The format is determined by the `oddsFormat` query param (decimal by default). |
| `outcomes_point` | numeric | The handicap or points of the outcome, only applicable to spreads/totals/prop markets (missing for `h2h` and outrights markets). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_event_odds_history` / `oddsApiEventOddsHistory`

| col_name | type | description |
|---|---|---|
| `timestamp` | character | The timestamp of the snapshot. This will be the closest available timestamp equal to or earlier than the provided `date` parameter. |
| `previous_timestamp` | character | The preceding available timestamp. Use as the `date` parameter in a new request to move back in time. |
| `next_timestamp` | character | The next available timestamp. Use as the `date` parameter in a new request to move forward in time. |
| `id` | character | A unique 32 character identifier for the event (echoes `event_id`). |
| `sport_key` | character | A unique slug for the sport, e.g. `basketball_nba`. Use this as the `sport` param in /odds requests. |
| `sport_title` | character | A presentable title of the sport, e.g. `NBA`. Occasionally this value can change (for example, if a league undergoes a name change or change in sponsorship). |
| `commence_time` | character | The match start time (ISO 8601 formatted). Will be a unix timestamp integer if the `dateFormat` query param is set to `unix`. |
| `home_team` | character | The home team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `away_team` | character | The away team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `bookmaker_key` | character | A unique slug (key) of the bookmaker, e.g. `draftkings`. |
| `bookmaker` | character | A formatted title of the bookmaker, e.g. `DraftKings`. |
| `bookmaker_last_update` | character | A timestamp of when the bookmaker's odds were last read. Will be an integer if `dateFormat=unix`, otherwise a string. |
| `market_key` | character | The unique key for the odds market, e.g. `player_points`. |
| `market_last_update` | character | A timestamp of when the market's odds were last read. Will be an integer if `dateFormat=unix`, otherwise a string. Prefer this over `bookmaker_last_update` to check the recency of odds. |
| `outcomes_name` | character | The outcome label. The value depends on the market -- for totals markets `Over`/`Under`, for team markets the team or participant name, or `Draw`. |
| `outcomes_description` | character | Additional information about the outcome, only relevant for certain markets (for example, the player's name for player prop markets). Absent for featured markets. |
| `outcomes_price` | numeric | The odds of the outcome. The format is determined by the `oddsFormat` query param (decimal by default). |
| `outcomes_point` | numeric | The handicap or points of the outcome, only applicable to spreads/totals/prop markets (missing for `h2h` and outrights markets). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_sports` / `oddsApiSports`

| col_name | type | description |
|---|---|---|
| `key` | character | A unique slug (key) of the sport, e.g. `americanfootball_nfl`. Use this as the `sport_key` param in odds/events requests. |
| `group` | character | A broader grouping for the sport, e.g. `American Football`. |
| `title` | character | A presentable title of the sport, e.g. `NFL`. |
| `description` | character | A brief description of the sport. Subject to change (for example, if sponsors change). |
| `active` | logical | Indicates if the sport is in season. `TRUE` when the sport is currently in season. |
| `has_outrights` | logical | Indicates if the sport has outrights (futures) markets. `TRUE` when outright markets are offered. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_sports_events` / `oddsApiSportsEvents`

| col_name | type | description |
|---|---|---|
| `id` | character | A unique 32 character identifier for the event. Use as `event_id` elsewhere. |
| `sport_key` | character | A unique slug for the sport, e.g. `basketball_nba`. Use this as the `sport` param in /odds requests. |
| `sport_title` | character | A presentable title of the sport, e.g. `NBA`. Occasionally this value can change (for example, if a league undergoes a name change or change in sponsorship). |
| `commence_time` | character | The match start time (ISO 8601 formatted). Will be a unix timestamp integer if the `dateFormat` query param is set to `unix`. |
| `home_team` | character | The home team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `away_team` | character | The away team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `home_rotation` | integer | The rotation number of the home team. Only returned when `include_rotation_numbers = TRUE`; can be null. Available in historical data from November 2025. |
| `away_rotation` | integer | The rotation number of the away team. Only returned when `include_rotation_numbers = TRUE`; can be null. Available in historical data from November 2025. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_sports_events_history` / `oddsApiSportsEventsHistory`

| col_name | type | description |
|---|---|---|
| `timestamp` | character | The timestamp of the snapshot. This will be the closest available timestamp equal to or earlier than the provided `date` parameter. |
| `previous_timestamp` | character | The preceding available timestamp. Use as the `date` parameter in a new request to move back in time. |
| `next_timestamp` | character | The next available timestamp. Use as the `date` parameter in a new request to move forward in time. |
| `id` | character | A unique 32 character identifier for the event. Use as `event_id` elsewhere. |
| `sport_key` | character | A unique slug for the sport, e.g. `basketball_nba`. Use this as the `sport` param in /odds requests. |
| `sport_title` | character | A presentable title of the sport, e.g. `NBA`. Occasionally this value can change (for example, if a league undergoes a name change or change in sponsorship). |
| `commence_time` | character | The match start time (ISO 8601 formatted). Will be a unix timestamp integer if the `dateFormat` query param is set to `unix`. |
| `home_team` | character | The home team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `away_team` | character | The away team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `home_rotation` | integer | The rotation number of the home team. Only returned when `include_rotation_numbers = TRUE`; can be null. Available in historical data from November 2025. |
| `away_rotation` | integer | The rotation number of the away team. Only returned when `include_rotation_numbers = TRUE`; can be null. Available in historical data from November 2025. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_sports_odds` / `oddsApiSportsOdds`

| col_name | type | description |
|---|---|---|
| `id` | character | A unique 32 character identifier for the event. |
| `sport_key` | character | A unique slug for the sport, e.g. `basketball_nba`. Use this as the `sport` param in /odds requests. |
| `sport_title` | character | A presentable title of the sport, e.g. `NBA`. Occasionally this value can change (for example, if a league undergoes a name change or change in sponsorship). |
| `commence_time` | character | The match start time (ISO 8601 formatted). Will be a unix timestamp integer if the `dateFormat` query param is set to `unix`. |
| `home_team` | character | The home team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `away_team` | character | The away team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `bookmaker_key` | character | A unique slug (key) of the bookmaker, e.g. `draftkings`. |
| `bookmaker` | character | A formatted title of the bookmaker, e.g. `DraftKings`. |
| `bookmaker_last_update` | character | A timestamp of when the bookmaker's odds were last read. Will be an integer if `dateFormat=unix`, otherwise a string. |
| `market_key` | character | The unique key for the odds market, e.g. `spreads`. |
| `market_last_update` | character | A timestamp of when the market's odds were last read. Will be an integer if `dateFormat=unix`, otherwise a string. Prefer this over `bookmaker_last_update` to check the recency of odds. |
| `outcomes_name` | character | The outcome label. The value depends on the market -- for totals markets `Over`/`Under`, for team markets the team or participant name, or `Draw`. |
| `outcomes_price` | numeric | The odds of the outcome. The format is determined by the `oddsFormat` query param (decimal by default). |
| `outcomes_point` | numeric | The handicap or points of the outcome, only applicable to `spreads` and `totals` markets (missing for `h2h` and outrights markets). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_sports_odds_history` / `oddsApiSportsOddsHistory`

| col_name | type | description |
|---|---|---|
| `timestamp` | character | The timestamp of the snapshot. This will be the closest available timestamp equal to or earlier than the provided `date` parameter. |
| `previous_timestamp` | character | The preceding available timestamp. Use as the `date` parameter in a new request to move back in time. |
| `next_timestamp` | character | The next available timestamp. Use as the `date` parameter in a new request to move forward in time. |
| `id` | character | A unique 32 character identifier for the event. |
| `sport_key` | character | A unique slug for the sport, e.g. `basketball_nba`. Use this as the `sport` param in /odds requests. |
| `sport_title` | character | A presentable title of the sport, e.g. `NBA`. Occasionally this value can change (for example, if a league undergoes a name change or change in sponsorship). |
| `commence_time` | character | The match start time (ISO 8601 formatted). Will be a unix timestamp integer if the `dateFormat` query param is set to `unix`. |
| `home_team` | character | The home team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `away_team` | character | The away team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `bookmaker_key` | character | A unique slug (key) of the bookmaker, e.g. `draftkings`. |
| `bookmaker` | character | A formatted title of the bookmaker, e.g. `DraftKings`. |
| `bookmaker_last_update` | character | A timestamp of when the bookmaker's odds were last read. Will be an integer if `dateFormat=unix`, otherwise a string. |
| `market_key` | character | The unique key for the odds market, e.g. `spreads`. |
| `market_last_update` | character | A timestamp of when the market's odds were last read. Will be an integer if `dateFormat=unix`, otherwise a string. Prefer this over `bookmaker_last_update` to check the recency of odds. |
| `outcomes_name` | character | The outcome label. The value depends on the market -- for totals markets `Over`/`Under`, for team markets the team or participant name, or `Draw`. |
| `outcomes_price` | numeric | The odds of the outcome. The format is determined by the `oddsFormat` query param (decimal by default). |
| `outcomes_point` | numeric | The handicap or points of the outcome, only applicable to `spreads` and `totals` markets (missing for `h2h` and outrights markets). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_sports_participants` / `oddsApiSportsParticipants`

| col_name | type | description |
|---|---|---|
| `id` | character | A unique id of the participant, e.g. `par_01hqmkq6fdf1pvq7jgdd7hdmpf`. |
| `full_name` | character | The participant name -- either a team name or player name depending on the sport. This endpoint does not return players on a team. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `odds_api_sports_scores` / `oddsApiSportsScores`

| col_name | type | description |
|---|---|---|
| `id` | character | A unique 32 character identifier for the event. |
| `sport_key` | character | A unique slug for the sport, e.g. `basketball_nba`. Use this as the `sport` param in /odds requests. |
| `sport_title` | character | A presentable title of the sport, e.g. `NBA`. Occasionally this value can change (for example, if a league undergoes a name change or change in sponsorship). |
| `commence_time` | character | The match start time (ISO 8601 formatted). Will be a unix timestamp integer if the `dateFormat` query param is set to `unix`. |
| `completed` | logical | `TRUE` if the event has finished, otherwise `FALSE`. |
| `home_team` | character | The home team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `away_team` | character | The away team. If home/away is not applicable for the sport (such as MMA and Tennis), it will be one of the participants. Null for outrights (futures) events. |
| `scores` | list | A list of teams and their scores (per-team `name`/`score` pairs, stringified). Empty / `NULL`/`NA` if the event has not started. |
| `last_update` | character | ISO 8601 datetime of when the scores were last updated. `NA`/null until the event has started. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/odds_api.yaml (JS-owned) — see [How this library is built](/docs/architecture/flat-js-owned)._
