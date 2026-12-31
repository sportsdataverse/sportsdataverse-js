---
title: odds
sidebar_label: odds
sidebar_position: 54
toc_max_heading_level: 2
---

:::danger Breaking in 5.0.0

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
- **families:** The Odds API, Polymarket, Kalshi
- **wrappers:** 33 native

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

## Native API — Polymarket

Flat (non-ESPN) wrappers for [Polymarket](https://polymarket.com). Host: `https://gamma-api.polymarket.com`. Each method is exposed under BOTH its snake_case name `polymarket_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.odds`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Read-only Gamma metadata, CLOB order-book and Polymarket US gateway routes.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `polymarket_clob_book` / `polymarketClobBook` | `https://clob.polymarket.com/book` | — | `token_id` | `parse_polymarket` | — |
| `polymarket_clob_markets` / `polymarketClobMarkets` | `https://clob.polymarket.com/markets` | — | `next_cursor` | `parse_polymarket` | — |
| `polymarket_clob_midpoint` / `polymarketClobMidpoint` | `https://clob.polymarket.com/midpoint` | — | `token_id` | `parse_polymarket` | — |
| `polymarket_clob_price` / `polymarketClobPrice` | `https://clob.polymarket.com/price` | — | `token_id`, `side` | `parse_polymarket` | — |
| `polymarket_gamma_events` / `polymarketGammaEvents` | `https://gamma-api.polymarket.com/events` | — | `limit`, `closed`, `tag_slug`, `offset` | `parse_polymarket` | — |
| `polymarket_gamma_market` / `polymarketGammaMarket` | `https://gamma-api.polymarket.com/markets/{id}` | `id`\* | — | `parse_polymarket` | — |
| `polymarket_gamma_markets` / `polymarketGammaMarkets` | `https://gamma-api.polymarket.com/markets` | — | `limit`, `closed`, `order`, `ascending`, `offset` | `parse_polymarket` | — |
| `polymarket_gamma_tags` / `polymarketGammaTags` | `https://gamma-api.polymarket.com/tags` | — | `limit`, `offset` | `parse_polymarket` | — |
| `polymarket_us_market_bbo` / `polymarketUsMarketBbo` | `https://gateway.polymarket.us/v1/markets/{slug}/bbo` | `slug`\* | — | `parse_polymarket` | — |
| `polymarket_us_market_book` / `polymarketUsMarketBook` | `https://gateway.polymarket.us/v1/markets/{slug}/book` | `slug`\* | — | `parse_polymarket` | — |
| `polymarket_us_market_by_id` / `polymarketUsMarketById` | `https://gateway.polymarket.us/v1/market/id/{id}` | `id`\* | — | `parse_polymarket` | — |
| `polymarket_us_market_by_slug` / `polymarketUsMarketBySlug` | `https://gateway.polymarket.us/v1/market/slug/{slug}` | `slug`\* | — | `parse_polymarket` | — |
| `polymarket_us_market_settlement` / `polymarketUsMarketSettlement` | `https://gateway.polymarket.us/v1/markets/{slug}/settlement` | `slug`\* | — | `parse_polymarket` | — |
| `polymarket_us_markets` / `polymarketUsMarkets` | `https://gateway.polymarket.us/v1/markets` | — | `limit`, `closed`, `active`, `offset` | `parse_polymarket` | — |

### Returns — `polymarket_clob_book` / `polymarketClobBook`

| col_name | type | description |
|---|---|---|
| `market` | character | Condition ID of the market the order book belongs to, as a 0x-prefixed hex string. |
| `asset_id` | character | Token ID of the outcome token whose order book this is, as a long decimal string. |
| `timestamp` | character | Time the order book snapshot was taken, as Unix epoch milliseconds stored as a string (e.g., "1791268820194"). |
| `hash` | character | Hex hash identifying this order book snapshot, as a string. |
| `min_order_size` | character | Minimum order size accepted for the token, stored as a string (e.g., "5"). |
| `tick_size` | character | Minimum price increment for orders on the token, stored as a string (e.g., "0.001"). |
| `neg_risk` | logical | Whether the market is a negative-risk market, as a boolean. |
| `last_trade_price` | character | Price of the most recent trade in the token, as a probability between 0 and 1 stored as a string (e.g., "0.022"). |
| `side` | character | Side of the order book the price level sits on, either `bid` for buy orders or `ask` for sell orders. |
| `price` | character | Price of this order book level, as a probability between 0 and 1 stored as a string (e.g., "0.001"). |
| `size` | character | Order quantity resting at this price level, stored as a string (e.g., "1187335.29"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_clob_markets` / `polymarketClobMarkets`

| col_name | type | description |
|---|---|---|
| `enable_order_book` | logical | Whether order book trading is enabled for the market. |
| `active` | logical | Whether the market is flagged as active on the exchange. |
| `closed` | logical | Whether the market has closed to trading. |
| `archived` | logical | Whether the market has been archived. |
| `accepting_orders` | logical | Whether the order book is currently accepting new orders for the market. |
| `accepting_order_timestamp` | character |  |
| `minimum_order_size` | integer |  |
| `minimum_tick_size` | numeric | Smallest price increment allowed for orders, as a fraction of the $1 payout (e.g., 0.01). |
| `condition_id` | character | Hex-encoded on-chain condition identifier of the market, the primary key used to query its order book and trades. |
| `question_id` | character | Question identifier for the market; can be an empty string. |
| `question` | character | Full text of the question the market asks and resolves on. |
| `description` | character | Long-form market description, typically explaining how the market resolves. |
| `market_slug` | character | URL slug identifying the market on the Polymarket site. |
| `end_date_iso` | character | Scheduled end or resolution date of the market as an ISO 8601 UTC timestamp. |
| `game_start_time` | character | Scheduled start time of the underlying game for sports markets; null for markets not tied to a game. |
| `seconds_delay` | integer |  |
| `fpmm` | character |  |
| `maker_base_fee` | integer |  |
| `taker_base_fee` | integer |  |
| `notifications_enabled` | logical | Whether notifications are enabled for the market. |
| `neg_risk` | logical | Whether the market belongs to a negative-risk group, a multi-outcome event whose mutually exclusive markets are linked. |
| `neg_risk_market_id` | character | Identifier of the negative-risk market group this market belongs to; empty string when the market is not part of a negative-risk group. |
| `neg_risk_request_id` | character |  |
| `icon` | character | URL of the market's icon image. |
| `image` | character | URL of the market's main image. |
| `is_50_50_outcome` | logical |  |
| `tokens` | character | JSON-encoded list of the market's outcome tokens, each with its token_id, outcome label (e.g., "Yes"), price and winner flag. |
| `tags` | character | JSON-encoded list of the category tag labels attached to the market (e.g., "All"). |
| `version` | character | Version label carried on the market record (e.g., "v1"). |
| `rewards_rates` | character |  |
| `rewards_min_size` | integer |  |
| `rewards_max_spread` | integer |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_clob_midpoint` / `polymarketClobMidpoint`

| col_name | type | description |
|---|---|---|
| `mid` | character | Midpoint price for the outcome token, returned as a decimal string (e.g., "0.0215"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_clob_price` / `polymarketClobPrice`

| col_name | type | description |
|---|---|---|
| `price` | character | Quoted CLOB price for the requested outcome token, returned as a decimal string (e.g., "0.021"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_gamma_events` / `polymarketGammaEvents`

| col_name | type | description |
|---|---|---|
| `id` | character | Polymarket Gamma event identifier, as a numeric string (e.g., "48361"). |
| `ticker` | character | Event ticker string, typically identical to the slug (e.g., "ballon-dor-winner-2026"). |
| `slug` | character | URL slug identifying the event on Polymarket (e.g., "ballon-dor-winner-2026"). |
| `title` | character | Headline title of the event (e.g., "Ballon d'Or Winner 2026"). |
| `description` | character | Free-text description of the event, including the rules by which its markets resolve. |
| `resolution_source` | character | Source named for resolving the event; an empty string when none is given. |
| `start_date` | character | Start timestamp of the event, as an ISO 8601 UTC string. |
| `creation_date` | character | Creation date of the event, as an ISO 8601 UTC timestamp string. |
| `end_date` | character | Scheduled end timestamp of the event, as an ISO 8601 UTC string. |
| `image` | character | URL of the event's main image. |
| `icon` | character | URL of the event's icon image. |
| `active` | logical | Whether the event is currently active. |
| `closed` | logical | Whether the event is closed. |
| `archived` | logical | Whether the event has been archived. |
| `new` | logical | Whether the event is flagged as new. |
| `featured` | logical | Whether the event is featured on Polymarket. |
| `restricted` | logical | Whether the event is flagged as restricted. |
| `liquidity` | numeric | Total liquidity available across the event's markets. |
| `volume` | numeric | Total trading volume across the event's markets since they opened. |
| `open_interest` | numeric | Open interest in the event, the total value of outstanding positions across its markets. |
| `sort_by` | character | Key used to order the event's markets for display (e.g., "price"). |
| `created_at` | character | Timestamp when the event record was created, as an ISO 8601 UTC string. |
| `updated_at` | character | Timestamp when the event record was last updated, as an ISO 8601 UTC string. |
| `competitive` | numeric | Polymarket competitiveness score of the event (e.g., 0.82). |
| `volume24hr` | numeric | Trading volume across the event's markets over the last 24 hours. |
| `volume1wk` | numeric | Trading volume across the event's markets over the last week. |
| `volume1mo` | numeric | Trading volume across the event's markets over the last month. |
| `volume1yr` | numeric | Trading volume across the event's markets over the last year. |
| `enable_order_book` | logical | Whether the event's markets trade on the central limit order book (CLOB). |
| `liquidity_clob` | numeric | Liquidity available on the central limit order book (CLOB) across the event's markets. |
| `neg_risk` | logical | Whether the event uses Polymarket's negative-risk structure for mutually exclusive outcome markets. |
| `neg_risk_market_id` | character | Hex identifier of the event's negative-risk market, a 0x-prefixed string. |
| `comment_count` | integer | Number of user comments posted on the event. |
| `markets` | character | JSON-encoded list of the event's markets, each with its question, outcomes, outcome prices, volume, liquidity and order-book fields. |
| `tags` | character | JSON-encoded list of tag objects attached to the event, each with id, label and slug (e.g., label "Soccer"). |
| `cyom` | logical |  |
| `show_all_outcomes` | logical | Display flag for whether all of the event's outcomes are shown. |
| `show_market_images` | logical | Display flag for whether per-market images are shown for the event. |
| `enable_neg_risk` | logical | Whether negative-risk handling is enabled for the event. |
| `automatically_active` | logical | Whether the event becomes active automatically. |
| `gmp_chart_mode` | character | Chart display mode setting for the event (e.g., "default"). |
| `neg_risk_augmented` | logical | Whether the event is flagged as an augmented negative-risk event. |
| `featured_order` | integer | Ordering position of the event among featured events. |
| `estimate_value` | logical |  |
| `cumulative_markets` | logical |  |
| `pending_deployment` | logical | Whether the event is still pending deployment. |
| `deploying` | logical | Whether the event is currently being deployed. |
| `deploying_timestamp` | character | Deployment timestamp of the event, as an ISO 8601 UTC string. |
| `version` | character | Version string of the event record (e.g., "v1"). |
| `event_metadata_context_requires_regen` | logical | Event-metadata flag for whether the event's context needs to be regenerated. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_gamma_market` / `polymarketGammaMarket`

| col_name | type | description |
|---|---|---|
| `id` | character | Polymarket Gamma API market identifier, as a numeric string (e.g., "5239514"). |
| `question` | character | Question the market asks traders to price (e.g., "Bitcoin Up or Down on October 5?"). |
| `condition_id` | character | On-chain condition identifier of the market, as a 0x-prefixed hex string. |
| `slug` | character | URL slug identifying the market on Polymarket. |
| `resolution_source` | character | URL of the source used to resolve the market's outcome. |
| `end_date` | character | Scheduled end timestamp of the market, as an ISO 8601 UTC string. |
| `liquidity` | character | Current market liquidity, as a decimal string. |
| `start_date` | character | Start timestamp of the market, as an ISO 8601 UTC string. |
| `image` | character | URL of the market's full-size image. |
| `icon` | character | URL of the market's icon image. |
| `description` | character | Long-form market description, including the rules that determine how the market resolves. |
| `outcomes` | character | JSON-encoded list of the market's outcome labels (e.g., ["Up", "Down"]). |
| `outcome_prices` | character | JSON-encoded list of current outcome prices as decimal strings between 0 and 1, in the same order as the outcomes list. |
| `volume` | character | Lifetime traded volume of the market, as a decimal string. |
| `active` | logical | Whether the market is currently active. |
| `closed` | logical | Whether the market is closed to trading. |
| `market_maker_address` | character | Address of the market's market-maker contract; an empty string when none is set. |
| `created_at` | character | Timestamp when the market record was created, as an ISO 8601 UTC string with fractional seconds. |
| `updated_at` | character | Timestamp when the market record was last updated, as an ISO 8601 UTC string with fractional seconds. |
| `new` | logical | Whether the provider flags the market as new. |
| `featured` | logical | Whether the market is featured by the provider. |
| `submitted_by` | character | Wallet address of the account that submitted the market, as a 0x-prefixed hex string. |
| `archived` | logical | Whether the market is archived. |
| `resolved_by` | character | Address of the account or contract responsible for resolving the market, as a 0x-prefixed hex string. |
| `restricted` | logical | Whether the provider marks the market as restricted. |
| `group_item_title` | character | Label of this market within its multi-market group, such as a candidate name. |
| `group_item_threshold` | character | Threshold or position value of this market within its group, as a string (e.g., "1"). |
| `question_id` | character | On-chain identifier of the market's question, as a 0x-prefixed hex string. |
| `enable_order_book` | logical | Whether the market trades on the central limit order book. |
| `order_price_min_tick_size` | numeric | Minimum price increment allowed for orders (e.g., 0.001). |
| `order_min_size` | integer | Minimum allowed order size (e.g., 5). |
| `volume_num` | numeric | Lifetime traded volume of the market, as a number. |
| `liquidity_num` | numeric | Current market liquidity, as a number. |
| `end_date_iso` | character | Scheduled end date of the market, as a YYYY-MM-DD string. |
| `start_date_iso` | character | Start date of the market, as a YYYY-MM-DD string. |
| `has_reviewed_dates` | logical | Whether the market's start and end dates have been reviewed. |
| `volume24hr` | numeric | Traded volume over the trailing 24 hours. |
| `volume1wk` | numeric | Traded volume over the trailing week. |
| `volume1mo` | numeric | Traded volume over the trailing month. |
| `volume1yr` | numeric | Traded volume over the trailing year. |
| `clob_token_ids` | character | JSON-encoded list of order-book token ids, one per outcome, in the same order as the outcomes list. |
| `combo_status` | character | Status of combination trading for the market (e.g., "disabled"). |
| `uma_bond` | character | Bond amount required to propose a resolution through the UMA oracle, as a string (e.g., "250"). |
| `uma_reward` | character | Reward paid for proposing a resolution through the UMA oracle, as a string (e.g., "0.6"). |
| `volume24hr_clob` | numeric | Order-book traded volume over the trailing 24 hours. |
| `volume1wk_clob` | numeric | Order-book traded volume over the trailing week. |
| `volume1mo_clob` | numeric | Order-book traded volume over the trailing month. |
| `volume1yr_clob` | numeric | Order-book traded volume over the trailing year. |
| `volume_clob` | numeric | Lifetime order-book traded volume of the market. |
| `liquidity_clob` | numeric | Current liquidity resting on the market's order book. |
| `maker_base_fee` | integer | Base fee applied to maker orders, as an integer in the provider's units (e.g., 1000). |
| `taker_base_fee` | integer | Base fee applied to taker orders, as an integer in the provider's units (e.g., 1000). |
| `custom_liveness` | integer |  |
| `accepting_orders` | logical | Whether the market is currently accepting orders. |
| `neg_risk` | logical | Whether the market uses the negative-risk framework for mutually exclusive multi-market groups. |
| `neg_risk_market_id` | character | Identifier of the negative-risk market group this market belongs to, as a 0x-prefixed hex string. |
| `neg_risk_request_id` | character | Negative-risk request identifier for this market, as a 0x-prefixed hex string. |
| `ready` | logical | Whether the provider marks the market as ready. |
| `funded` | logical | Whether the provider marks the market as funded. |
| `accepting_orders_timestamp` | character | Timestamp when the market began accepting orders, as an ISO 8601 UTC string. |
| `cyom` | logical |  |
| `competitive` | numeric | Provider competitiveness score of the market (e.g., 0.80). |
| `approved` | logical | Whether the market has been approved. |
| `rewards_min_size` | integer | Minimum order size that qualifies for liquidity rewards (e.g., 50). |
| `rewards_max_spread` | numeric | Maximum spread from the midpoint at which orders still qualify for liquidity rewards (e.g., 4.5). |
| `spread` | numeric | Current gap between the best ask and best bid prices. |
| `one_day_price_change` | numeric | Change in price over the trailing day. |
| `one_hour_price_change` | numeric | Change in price over the trailing hour. |
| `one_week_price_change` | numeric | Change in price over the trailing week. |
| `one_month_price_change` | numeric | Change in price over the trailing month. |
| `last_trade_price` | numeric | Price of the most recent trade, between 0 and 1. |
| `best_bid` | numeric | Highest current bid price on the order book, between 0 and 1. |
| `best_ask` | numeric | Lowest current ask price on the order book, between 0 and 1. |
| `automatically_active` | logical | Whether the market activates automatically. |
| `clear_book_on_start` | logical | Whether the order book is cleared when the market starts. |
| `series_color` | character |  |
| `show_gmp_series` | logical |  |
| `show_gmp_outcome` | logical |  |
| `manual_activation` | logical | Whether the market requires manual activation. |
| `neg_risk_other` | logical | Whether this market is the catch-all "other" entry of a negative-risk group. |
| `uma_resolution_statuses` | character | JSON-encoded list of the market's UMA oracle resolution statuses over time (e.g., "proposed", "disputed"). |
| `pending_deployment` | logical | Whether the market is awaiting deployment. |
| `deploying` | logical | Whether the market is currently being deployed. |
| `deploying_timestamp` | character | Timestamp of the market's deployment, as an ISO 8601 UTC string with fractional seconds. |
| `rfq_enabled` | logical | Whether request-for-quote trading is enabled for the market. |
| `holding_rewards_enabled` | logical | Whether holding rewards are enabled for the market. |
| `fees_enabled` | logical | Whether trading fees are enabled for the market. |
| `fee_type` | character | Fee model applied to the market (e.g., "crypto_fees_v2"). |
| `version` | character | Version tag of the market record (e.g., "v1"). |
| `fee_schedule_exponent` | integer | Exponent parameter of the market's fee schedule (e.g., 1). |
| `fee_schedule_rate` | numeric | Rate parameter of the market's fee schedule (e.g., 0.07). |
| `fee_schedule_taker_only` | logical | Whether the fee schedule charges only takers. |
| `fee_schedule_rebate_rate` | numeric | Rebate rate in the market's fee schedule (e.g., 0.2). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_gamma_markets` / `polymarketGammaMarkets`

| col_name | type | description |
|---|---|---|
| `id` | character | Market identifier as a numeric string (e.g., "5239514"). |
| `question` | character | Question the market asks traders to price (e.g., "Bitcoin Up or Down on October 5?"). |
| `condition_id` | character | Hex-encoded on-chain condition identifier of the market's conditional tokens. |
| `slug` | character | URL slug of the market (e.g., "bitcoin-up-or-down-on-october-5-2026"). |
| `resolution_source` | character | Source cited for resolving the market, usually a URL; may be empty. |
| `end_date` | character | Scheduled end timestamp of the market in ISO 8601 UTC (e.g., "2026-10-05T16:00:00Z"). |
| `liquidity` | character | Current liquidity in the market, as a decimal string; `liquidity_num` holds the same amount as a number. |
| `start_date` | character | Start timestamp of the market in ISO 8601 UTC. |
| `image` | character | URL of the market's full-size image. |
| `icon` | character | URL of the market's icon image. |
| `description` | character | Full text of the market's rules, including how it resolves. |
| `outcomes` | character | JSON-encoded list of outcome labels (e.g., ["Up", "Down"]). |
| `outcome_prices` | character | JSON-encoded list of outcome prices as decimal strings between 0 and 1, aligned with outcomes. Each price reads as an implied probability. |
| `volume` | character | Total trading volume of the market to date, as a decimal string; `volume_num` holds the same amount as a number. |
| `active` | logical | Whether the market is active. |
| `closed` | logical | Whether the market is closed to trading. |
| `market_maker_address` | character |  |
| `created_at` | character | Timestamp when the market record was created, in ISO 8601 UTC. |
| `updated_at` | character | Timestamp when the market record was last updated, in ISO 8601 UTC. |
| `new` | logical | Whether the market is flagged as new. |
| `featured` | logical | Whether the market is flagged as featured. |
| `submitted_by` | character | Wallet address of the account that submitted the market. |
| `archived` | logical | Whether the market is archived. |
| `resolved_by` | character | Wallet address of the resolver contract or account assigned to settle the market. |
| `restricted` | logical | Whether the market is flagged as restricted. |
| `question_id` | character | Hex-encoded identifier of the market's question in the resolution oracle. |
| `enable_order_book` | logical | Whether the market trades on the central limit order book. |
| `order_price_min_tick_size` | numeric | Minimum price increment for orders, in probability units (e.g., 0.001). |
| `order_min_size` | integer | Minimum order size in shares (e.g., 5). |
| `uma_resolution_status` | character | Current status of the market's UMA oracle resolution (e.g., "proposed", "disputed"). |
| `volume_num` | numeric | Total trading volume of the market to date, as a number; `volume` holds the same amount as a string. |
| `liquidity_num` | numeric | Current liquidity in the market, as a number; `liquidity` holds the same amount as a string. |
| `end_date_iso` | character | Scheduled end date of the market as YYYY-MM-DD. |
| `start_date_iso` | character | Start date of the market as YYYY-MM-DD. |
| `has_reviewed_dates` | logical | Whether the market's start and end dates have been reviewed. |
| `volume24hr` | numeric | Trading volume of the market over the past 24 hours. |
| `volume1wk` | numeric | Trading volume of the market over the past week. |
| `volume1mo` | numeric | Trading volume of the market over the past month. |
| `volume1yr` | numeric | Trading volume of the market over the past year. |
| `clob_token_ids` | character | JSON-encoded list of order-book token IDs, one per outcome and in the same order as outcomes. |
| `combo_status` | character | Status of combo or parlay availability for the market (e.g., "disabled"). |
| `uma_bond` | character | Bond required to propose a resolution on the UMA oracle, as a decimal string (e.g., "250"). |
| `uma_reward` | character | Reward paid to the UMA resolution proposer, as a decimal string (e.g., "0.6"). |
| `volume24hr_clob` | numeric | Trading volume of the market on the central limit order book over the past 24 hours. |
| `volume1wk_clob` | numeric | Trading volume of the market on the central limit order book over the past week. |
| `volume1mo_clob` | numeric | Trading volume of the market on the central limit order book over the past month. |
| `volume1yr_clob` | numeric | Trading volume of the market on the central limit order book over the past year. |
| `volume_clob` | numeric | Total trading volume of the market to date on the central limit order book. |
| `liquidity_clob` | numeric | Current liquidity in the market on the central limit order book. |
| `maker_base_fee` | integer | Base fee for maker orders as the integer the API reports (e.g., 1000). |
| `taker_base_fee` | integer | Base fee for taker orders as the integer the API reports (e.g., 1000). |
| `custom_liveness` | integer | Custom liveness value for the market's oracle resolution, as an integer (e.g., 600). |
| `accepting_orders` | logical | Whether the order book is currently accepting orders. |
| `neg_risk` | logical | Whether the market belongs to a negative-risk multi-outcome event, where outcomes are mutually exclusive. |
| `events` | character | JSON-encoded list of the parent event objects of the market, including their series and metadata. |
| `ready` | logical |  |
| `funded` | logical |  |
| `accepting_orders_timestamp` | character | Timestamp when the market began accepting orders, in ISO 8601 UTC. |
| `cyom` | logical | Create-your-own-market flag carried on the market. |
| `competitive` | numeric | Score for how close the market's outcome prices are to even, peaking at 1 when each side is priced at 0.5 and falling to about 0.8 as one side nears certainty. |
| `approved` | logical | Whether the market is flagged as approved. |
| `rewards_min_size` | integer | Minimum order size in shares for an order to qualify for liquidity rewards (e.g., 50). |
| `rewards_max_spread` | numeric | Maximum distance from the midpoint, in cents, for an order to qualify for liquidity rewards (e.g., 4.5). |
| `spread` | numeric | Current bid-ask spread on the order book, in probability units. |
| `one_day_price_change` | numeric | Change in the market price over the last day, in probability units. |
| `last_trade_price` | numeric | Price of the most recent trade, between 0 and 1. |
| `best_bid` | numeric | Highest current bid on the order book, between 0 and 1. |
| `best_ask` | numeric | Lowest current ask on the order book, between 0 and 1. |
| `automatically_active` | logical |  |
| `clear_book_on_start` | logical |  |
| `manual_activation` | logical |  |
| `neg_risk_other` | logical | Whether this market is the catch-all "other" outcome of a negative-risk event. |
| `uma_resolution_statuses` | character | JSON-encoded list of the market's successive UMA resolution statuses (e.g., "proposed", "disputed"). |
| `pending_deployment` | logical | Whether the market is awaiting on-chain deployment. |
| `deploying` | logical | Whether the market is currently being deployed on-chain. |
| `deploying_timestamp` | character | Timestamp of the market's on-chain deployment, in ISO 8601 UTC. |
| `rfq_enabled` | logical | Whether request-for-quote trading is enabled for the market. |
| `event_start_time` | character | Start time of the underlying event, in ISO 8601 UTC. |
| `holding_rewards_enabled` | logical | Whether rewards for holding positions are enabled on the market. |
| `fees_enabled` | logical | Whether trading fees apply to the market. |
| `fee_type` | character | Name of the fee model applied to the market (e.g., "crypto_fees_v2"). |
| `version` | character | Version tag of the market record (e.g., "v1"). |
| `fee_schedule_exponent` | integer | Exponent parameter of the market's fee schedule formula. |
| `fee_schedule_rate` | numeric | Rate parameter of the market's fee schedule, as a decimal fraction (e.g., 0.07). |
| `fee_schedule_taker_only` | logical | Whether the fee schedule charges only taker orders. |
| `fee_schedule_rebate_rate` | numeric | Rebate rate in the market's fee schedule, as a decimal fraction such as 0.25. |
| `group_item_title` | character | Label of this market within a grouped multi-market event, such as a candidate name. |
| `group_item_threshold` | character |  |
| `neg_risk_market_id` | character | Hex-encoded identifier of the negative-risk market group this market belongs to. |
| `neg_risk_request_id` | character | Hex-encoded identifier of the negative-risk request for this market. |
| `clob_rewards` | character | JSON-encoded list of order-book liquidity reward programs for the market. Each entry carries the reward asset address, daily rate and start and end dates. |
| `one_week_price_change` | numeric | Change in the market price over the last week, in probability units. |
| `one_month_price_change` | numeric | Change in the market price over the last month, in probability units. |
| `one_year_price_change` | numeric | Change in the market price over the last year, in probability units. |
| `series_color` | character | Display color assigned to the market within its series; often empty. |
| `show_gmp_series` | logical |  |
| `show_gmp_outcome` | logical |  |
| `one_hour_price_change` | numeric | Change in the market price over the last hour, in probability units. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_gamma_tags` / `polymarketGammaTags`

| col_name | type | description |
|---|---|---|
| `id` | character | Polymarket Gamma API identifier of the tag, as a numeric string (e.g., "101867"). |
| `label` | character | Human-readable display name of the tag as entered on Polymarket, which may contain typos (e.g., "product marekt fit"). |
| `slug` | character | URL-friendly hyphenated form of the tag label (e.g., "product-marekt-fit"). |
| `created_at` | character | Timestamp when the tag record was created, as an ISO 8601 UTC string with fractional seconds (e.g., "2025-02-18T16:58:25.464578Z"). |
| `updated_at` | character | Timestamp when the tag record was last modified, as an ISO 8601 UTC string with fractional seconds (e.g., "2026-04-17T17:23:11.67487Z"). |
| `published_at` | character | Timestamp when the tag was published, as a space-separated date-time string with a UTC offset (e.g., "2024-02-28 22:13:06.246+00"); its format differs from the other timestamp columns. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_us_market_bbo` / `polymarketUsMarketBbo`

| col_name | type | description |
|---|---|---|
| `market_slug` | character | Market slug the quote is for (the `slug` argument). |
| `shares_traded` | character | Contracts traded over the market's life, as a decimal string. |
| `open_interest` | character | Contracts currently held open, as a decimal string; "0.0000" once the market has settled. |
| `ask_depth` | integer | Number of price levels on the ask side of the book. |
| `bid_depth` | integer | Number of price levels on the bid side of the book. |
| `state` | character | Market state code (e.g. "MARKET_STATE_OPEN", "MARKET_STATE_EXPIRED"). |
| `bid_shares` | character | Contracts resting on the bid side of the book, as a decimal string. |
| `ask_shares` | character | Contracts resting on the ask side of the book, as a decimal string. |
| `current_px_value` | character | Current price, in dollars per contract (0 to 1), as a decimal string. |
| `current_px_currency` | character | Currency of `current_px_value` (e.g. "USD"). |
| `last_trade_px_value` | character | Price of the last trade, in dollars per contract, as a decimal string. |
| `last_trade_px_currency` | character | Currency of `last_trade_px_value` (e.g. "USD"). |
| `settlement_px_value` | character | Settlement price, in dollars per contract, as a decimal string; "1.0000" or "0.0000" once the market has resolved. |
| `settlement_px_currency` | character | Currency of `settlement_px_value` (e.g. "USD"). |
| `best_ask_value` | character | Lowest ask, in dollars per contract, as a decimal string. Absent from an expired market, whose bestAsk is null. |
| `best_ask_currency` | character | Currency of `best_ask_value` (e.g. "USD"). |
| `best_bid_value` | character | Highest bid, in dollars per contract, as a decimal string. Absent from an expired market, whose bestBid is null. |
| `best_bid_currency` | character | Currency of `best_bid_value` (e.g. "USD"). |
| `last_price_sample_long_px_value` | character | Long-side (Yes) price in the latest price sample, as a decimal string. |
| `last_price_sample_long_px_currency` | character | Currency of `last_price_sample_long_px_value` (e.g. "USD"). |
| `last_price_sample_short_px_value` | character | Short-side (No) price in the latest price sample, as a decimal string. |
| `last_price_sample_short_px_currency` | character | Currency of `last_price_sample_short_px_value` (e.g. "USD"). |
| `last_price_sample_ts` | character | ISO-8601 UTC time of the latest price sample, to the nanosecond. |
| `long_quote_value` | character | Price to buy the long (Yes) side now, as a decimal string; only on an open market. |
| `long_quote_currency` | character | Currency of `long_quote_value` (e.g. "USD"). |
| `short_quote_value` | character | Price to buy the short (No) side now, as a decimal string; only on an open market. |
| `short_quote_currency` | character | Currency of `short_quote_value` (e.g. "USD"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_us_market_book` / `polymarketUsMarketBook`

| col_name | type | description |
|---|---|---|
| `market_slug` | character | Market slug the book is for (the `slug` argument), repeated on every level. |
| `state` | character | Market state code (e.g. "MARKET_STATE_OPEN"), repeated on every level; an expired market's book has no levels, so it is zero rows. |
| `transact_time` | character | ISO-8601 UTC time of the book snapshot, to the nanosecond. |
| `side` | character | "bid" or "ask" (Polymarket US names its asks offers; "ask" matches `polymarket_clob_book`). |
| `qty` | character | Contracts resting at this price level, as a decimal string. |
| `px_value` | character | Price of the level, in dollars per contract (0 to 1), as a decimal string. |
| `px_currency` | character | Currency of `px_value` (e.g. "USD"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_us_market_by_id` / `polymarketUsMarketById`

| col_name | type | description |
|---|---|---|
| `id` | character | Polymarket US market id, a numeric string (the `id` argument); its own namespace, not a Gamma market id. |
| `question` | character |  |
| `slug` | character |  |
| `end_date` | character |  |
| `category` | character |  |
| `start_date` | character |  |
| `image` | character |  |
| `description` | character |  |
| `active` | logical |  |
| `market_type` | character |  |
| `closed` | logical |  |
| `created_at` | character |  |
| `updated_at` | character |  |
| `archived` | logical |  |
| `order_price_min_tick_size` | numeric |  |
| `game_start_time` | character |  |
| `manual_activation` | logical |  |
| `sports_market_type` | character |  |
| `market_sides` | character |  |
| `outcomes` | character |  |
| `outcome_prices` | character |  |
| `ep3_status` | character |  |
| `status` | character |  |
| `asset_price_terms` | character |  |
| `sports_market_type_v2` | character |  |
| `hidden` | logical |  |
| `tags` | character |  |
| `title` | character |  |
| `subtitle` | character |  |
| `color` | character |  |
| `fee_coefficient` | numeric |  |
| `title_short` | character |  |
| `ep3_synced_at` | character |  |
| `minimum_trade_qty` | numeric |  |
| `combo_enabled` | logical |  |
| `politics` | character |  |
| `event_subcategory` | character |  |
| `best_bid_quote_value` | character |  |
| `best_bid_quote_currency` | character |  |
| `best_ask_quote_value` | character |  |
| `best_ask_quote_currency` | character |  |
| `singles_rfq_config_enabled` | logical |  |
| `singles_rfq_config_midpoint_deviation` | numeric |  |
| `singles_rfq_config_min_order_value_usd` | integer |  |
| `singles_rfq_config_max_quote_age_seconds` | integer |  |
| `singles_rfq_config_quote_windows` | character |  |
| `singles_rfq_config_rule_name` | character |  |
| `singles_rfq_config_version` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_us_market_by_slug` / `polymarketUsMarketBySlug`

| col_name | type | description |
|---|---|---|
| `id` | character | Polymarket US market id, a numeric string and the key for `polymarket_us_market_by_id`; not a Gamma market id. |
| `question` | character |  |
| `slug` | character |  |
| `end_date` | character |  |
| `category` | character |  |
| `start_date` | character |  |
| `image` | character |  |
| `description` | character |  |
| `active` | logical |  |
| `market_type` | character |  |
| `closed` | logical |  |
| `created_at` | character |  |
| `updated_at` | character |  |
| `archived` | logical |  |
| `order_price_min_tick_size` | numeric |  |
| `game_start_time` | character |  |
| `manual_activation` | logical |  |
| `sports_market_type` | character |  |
| `market_sides` | character |  |
| `outcomes` | character |  |
| `outcome_prices` | character |  |
| `ep3_status` | character |  |
| `status` | character |  |
| `asset_price_terms` | character |  |
| `sports_market_type_v2` | character |  |
| `hidden` | logical |  |
| `tags` | character |  |
| `title` | character |  |
| `subtitle` | character |  |
| `color` | character |  |
| `fee_coefficient` | numeric |  |
| `title_short` | character |  |
| `ep3_synced_at` | character |  |
| `minimum_trade_qty` | numeric |  |
| `combo_enabled` | logical |  |
| `politics` | character |  |
| `event_subcategory` | character |  |
| `best_bid_quote_value` | character |  |
| `best_bid_quote_currency` | character |  |
| `best_ask_quote_value` | character |  |
| `best_ask_quote_currency` | character |  |
| `singles_rfq_config_enabled` | logical |  |
| `singles_rfq_config_midpoint_deviation` | numeric |  |
| `singles_rfq_config_min_order_value_usd` | integer |  |
| `singles_rfq_config_max_quote_age_seconds` | integer |  |
| `singles_rfq_config_quote_windows` | character |  |
| `singles_rfq_config_rule_name` | character |  |
| `singles_rfq_config_version` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_us_market_settlement` / `polymarketUsMarketSettlement`

| col_name | type | description |
|---|---|---|
| `slug` | character | Market slug the settlement is for (the `slug` argument). |
| `settlement` | numeric | Price per contract the market settled at, in dollars, as Float64 (the captured expired game settled at 1, its book's settlementPx). Polymarket's own schema declares a 404 for this route, answered for a market that has not settled (probed 2026-11-18) and raised as NoDataError. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `polymarket_us_markets` / `polymarketUsMarkets`

| col_name | type | description |
|---|---|---|
| `id` | character | Polymarket US market id, a numeric string and the key for `polymarket_us_market_by_id` (the captured unfiltered page started at "1"); not a Gamma market id. |
| `question` | character | Market title as Polymarket US displays it (e.g. "Los Angeles vs. Tennessee"). |
| `slug` | character | Market slug, the key for `polymarket_us_market_bbo`, `_book`, `_settlement` and `_by_slug`. A game-winner (moneyline) market's is "aec-" plus the Gamma event's usId (e.g. "aec-nfl-lac-ten-2025-11-02"); futures have their own ("tec-"), so pass the listing's slug rather than building one. |
| `end_date` | character | ISO-8601 UTC time the market is scheduled to close. |
| `category` | character | Top-level market category (e.g. "sports"). |
| `start_date` | character | ISO-8601 UTC time the market opened for trading. |
| `image` | character | URL of the market's subject image (a team logo) on an open market. |
| `description` | character | Resolution rules in prose, including what happens if the game is postponed or canceled. |
| `active` | logical | Whether the market is active; the `active` filter matches on it. |
| `market_type` | character | Market type (e.g. "moneyline", "futures"). |
| `closed` | logical | Whether the market is closed to trading; the `closed` filter matches on it. |
| `created_at` | character | ISO-8601 UTC time the market record was created. |
| `updated_at` | character | ISO-8601 UTC time the market record was last updated. |
| `archived` | logical | Whether the market is archived. |
| `order_price_min_tick_size` | numeric | Smallest price increment an order may use, in dollars per contract (e.g. 0.001). |
| `game_start_time` | character | ISO-8601 UTC scheduled start of the game the market is on; null for markets not tied to one game. |
| `manual_activation` | logical | Whether the market is opened for trading by hand rather than on a schedule. |
| `sports_market_type` | character | Sports market type (e.g. "moneyline", "futures"). |
| `market_sides` | character | JSON-encoded list of the market's two sides, each with its id, description, price, long flag and team (name, abbreviation, league, record, logos, colors and provider ids). |
| `outcomes` | character | JSON array serialized inside a string naming the outcomes (e.g. "[\"Chargers\",\"Titans\"]"). |
| `outcome_prices` | character | JSON array serialized inside a string of each outcome's price, in the order of `outcomes`; a resolved market reads "1" for the winner and "0" for the loser. |
| `ep3_status` | character | Status code from Polymarket US's EP3 system (e.g. "EXPIRED"); the API does not document EP3. |
| `status` | character | Market status code (e.g. "MARKET_STATUS_RESOLVED"). |
| `asset_price_terms` | character | JSON-encoded price terms for markets on an asset price; null for sports markets. |
| `sports_market_type_v2` | character | Sports market type as an enum code (e.g. "SPORTS_MARKET_TYPE_MONEYLINE"). |
| `hidden` | logical | Whether the market is hidden from the Polymarket US front end. |
| `tags` | character | JSON-encoded list of the market's tags; empty on the captured sports markets. |
| `title` | character | Display title of the market's subject on an open market (e.g. "Vancouver Whitecaps FC" on an MLS Cup future); closed game markets omit it, like the other open-market display fields. |
| `subtitle` | character | Secondary display line on an open market, such as the team's record ("10-2-2"). |
| `color` | character | Hex display color of the market's subject on an open market (e.g. "#00245E"). |
| `fee_coefficient` | numeric | Coefficient of the exchange's trading-fee formula for this market (e.g. 0.095). |
| `title_short` | character | Short display title of the market's subject on an open market. |
| `ep3_synced_at` | character | ISO-8601 UTC time the market last synced with Polymarket US's EP3 system. |
| `minimum_trade_qty` | numeric | Smallest number of contracts a single trade may be for, as Float64 (1 on most markets; 0.01 = 1% of a contract). |
| `combo_enabled` | logical | Whether the market can be used as a leg of a combination (parlay) order. |
| `politics` | character | JSON-encoded politics metadata; null for sports markets. |
| `event_subcategory` | character | Sport subcategory of the market's event on an open market (e.g. "SOCCER"). |
| `best_bid_quote_value` | character | Highest bid in dollars per contract, as a decimal string. Present on an open market only. |
| `best_bid_quote_currency` | character | Currency of `best_bid_quote_value` (e.g. "USD"). |
| `best_ask_quote_value` | character | Lowest ask in dollars per contract, as a decimal string. Present on an open market only. |
| `best_ask_quote_currency` | character | Currency of `best_ask_quote_value` (e.g. "USD"). |
| `singles_rfq_config_enabled` | logical | Whether single-market request-for-quote trading is enabled. |
| `singles_rfq_config_midpoint_deviation` | numeric | Largest deviation from the midpoint a request-for-quote reply may have. |
| `singles_rfq_config_min_order_value_usd` | integer | Smallest order value, in US dollars, accepted by request for quote. |
| `singles_rfq_config_max_quote_age_seconds` | integer | Longest a request-for-quote reply stays valid, in seconds. |
| `singles_rfq_config_quote_windows` | character | JSON-encoded list of the time windows in which request for quote is open. |
| `singles_rfq_config_rule_name` | character | Name of the request-for-quote rule set applied (e.g. "default"). |
| `singles_rfq_config_version` | character | Version label of the request-for-quote configuration (e.g. "singles-half-markets-v2"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — Kalshi

Flat (non-ESPN) wrappers for [Kalshi](https://kalshi.com). Host: `https://api.elections.kalshi.com/trade-api/v2`. Each method is exposed under BOTH its snake_case name `kalshi_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.odds`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Keyless Trade API v2 market-data routes.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `kalshi_event` / `kalshiEvent` | `https://api.elections.kalshi.com/trade-api/v2/events/{event_ticker}` | `event_ticker`\* | `with_nested_markets` | `parse_kalshi` | — |
| `kalshi_events` / `kalshiEvents` | `https://api.elections.kalshi.com/trade-api/v2/events` | — | `limit`, `status`, `series_ticker`, `cursor` | `parse_kalshi` | — |
| `kalshi_exchange_status` / `kalshiExchangeStatus` | `https://api.elections.kalshi.com/trade-api/v2/exchange/status` | — | — | `parse_kalshi` | — |
| `kalshi_market` / `kalshiMarket` | `https://api.elections.kalshi.com/trade-api/v2/markets/{ticker}` | `ticker`\* | — | `parse_kalshi` | — |
| `kalshi_markets` / `kalshiMarkets` | `https://api.elections.kalshi.com/trade-api/v2/markets` | — | `limit`, `event_ticker`, `cursor` | `parse_kalshi` | — |
| `kalshi_orderbook` / `kalshiOrderbook` | `https://api.elections.kalshi.com/trade-api/v2/markets/{ticker}/orderbook` | `ticker`\* | `depth` | `parse_kalshi` | — |
| `kalshi_series` / `kalshiSeries` | `https://api.elections.kalshi.com/trade-api/v2/series/{series_ticker}` | `series_ticker`\* | — | `parse_kalshi` | — |
| `kalshi_series_list` / `kalshiSeriesList` | `https://api.elections.kalshi.com/trade-api/v2/series` | — | `category` | `parse_kalshi` | — |
| `kalshi_trades` / `kalshiTrades` | `https://api.elections.kalshi.com/trade-api/v2/markets/trades` | — | `limit`, `ticker`, `cursor` | `parse_kalshi` | — |

### Returns — `kalshi_event` / `kalshiEvent`

| col_name | type | description |
|---|---|---|
| `category` | character | Top-level category the exchange files the event under (e.g., "Sports"). |
| `collateral_return_type` | character |  |
| `event_ticker` | character | Exchange ticker that uniquely identifies the event. |
| `exchange_index` | integer |  |
| `last_updated_ts` | character | UTC timestamp of the event's last update in ISO 8601 format, with `0001-01-01T00:00:00Z` as a placeholder rather than a real date. |
| `markets` | character | JSON-encoded list of the markets listed under the event. |
| `mutually_exclusive` | logical | Flag for whether the event's markets are mutually exclusive, so that at most one of them can resolve Yes. |
| `series_ticker` | character | Ticker of the series the event belongs to. |
| `settlement_sources` | character | JSON-encoded list of the sources used to settle the event's markets, each with a `name` and a `url`. |
| `strike_period` | character |  |
| `sub_title` | character | Secondary headline shown under the event title. |
| `title` | character | Headline title of the event as shown on the exchange. |
| `product_metadata_competition` | character | Name of the competition the event belongs to, such as Pro Football. |
| `product_metadata_competition_scope` | character | Part of the competition the event covers, such as Game for an event on a single game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kalshi_events` / `kalshiEvents`

| col_name | type | description |
|---|---|---|
| `category` | character | Top-level Kalshi category the event is listed under (e.g., "Sports"). |
| `collateral_return_type` | character |  |
| `event_ticker` | character | Kalshi ticker that uniquely identifies the event (e.g., "KXNFLGAME-26OCT08TBDAL"). |
| `exchange_index` | integer |  |
| `last_updated_ts` | character | Timestamp of the event record's most recent update, as an ISO 8601 UTC string with fractional seconds. |
| `mutually_exclusive` | logical | Whether the event's markets are mutually exclusive, so at most one of them can resolve Yes. |
| `series_ticker` | character | Ticker of the Kalshi series the event belongs to (e.g., "KXNFLGAME"). |
| `settlement_sources` | character | JSON-style list of the sources used to settle the event's markets, each with a `name` and a `url`. |
| `strike_period` | character |  |
| `sub_title` | character | Short secondary label for the event, such as abbreviated matchup and date (e.g., "TB vs DAL (Oct 8)"). |
| `title` | character | Full display title of the event (e.g., "TB Buccaneers vs DAL Cowboys"). |
| `product_metadata_competition` | character | Competition label from the event's product metadata (e.g., "Pro Football"). |
| `product_metadata_competition_scope` | character | Scope of the event within its competition, from the product metadata (e.g., "Game"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kalshi_exchange_status` / `kalshiExchangeStatus`

| col_name | type | description |
|---|---|---|
| `exchange_active` | logical | Whether the exchange as a whole is currently active (true/false), as reported by the provider's exchange status endpoint (e.g., Kalshi). |
| `exchange_index_statuses` | character | JSON-encoded list of per-index status entries. Each entry carries an exchange_index number, a description (e.g., "Default"), and its own exchange_active, trading_active and intra_exchange_transfers_active flags. |
| `intra_exchange_transfers_active` | logical | Whether intra-exchange transfers are currently enabled across the exchange (true/false); each exchange index carries its own flag in exchange_index_statuses. |
| `trading_active` | logical | Whether trading is currently active on the exchange (true/false). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kalshi_market` / `kalshiMarket`

| col_name | type | description |
|---|---|---|
| `can_close_early` | logical | Whether the market may close before its scheduled close time, e.g. once a winner is declared. |
| `close_time` | character | Scheduled time trading in the market closes, as an ISO-8601 UTC timestamp string (e.g., "2026-10-11T00:15:00Z"). |
| `created_time` | character | Time the market was created on the exchange, as an ISO-8601 UTC timestamp string with fractional seconds. |
| `early_close_condition` | character | Plain-text statement of when the market closes early (e.g., "This market will close and expire after a winner is declared."). |
| `event_ticker` | character | Ticker of the parent event the market belongs to (e.g., "KXNFLGAME-26OCT08TBDAL"). |
| `exchange_index` | integer |  |
| `expected_expiration_time` | character | Time the market is expected to expire, as an ISO-8601 UTC timestamp string. |
| `expiration_time` | character | Expiration time of the market, as an ISO-8601 UTC timestamp string. |
| `expiration_value` | character |  |
| `last_price_dollars` | character | Price of the most recent trade on the Yes side, in dollars per contract as a decimal string (e.g., "0.8100"). |
| `latest_expiration_time` | character | Latest time the market can expire, as an ISO-8601 UTC timestamp string. |
| `market_type` | character | Kind of market contract (e.g., "binary"). |
| `no_ask_dollars` | character | Best (lowest) ask price for the No side, in dollars per contract as a decimal string (e.g., "0.2000"). |
| `no_bid_dollars` | character | Best (highest) bid price for the No side, in dollars per contract as a decimal string (e.g., "0.1900"). |
| `no_sub_title` | character | Short label Kalshi gives the No side of the market; it can repeat the yes_sub_title value (e.g., the team name on a team-winner market). |
| `notional_value_dollars` | character | Payout value of one contract at settlement, in dollars as a decimal string (e.g., "1.0000"). |
| `occurrence_datetime` | character | Time of the underlying occurrence the market refers to, as an ISO-8601 UTC timestamp string. |
| `open_interest_fp` | character | Number of contracts outstanding in the market, as a fixed-point decimal string (e.g., "242310.93"). |
| `open_time` | character | Time the market opened for trading, as an ISO-8601 UTC timestamp string. |
| `previous_price_dollars` | character |  |
| `previous_yes_ask_dollars` | character |  |
| `previous_yes_bid_dollars` | character |  |
| `price_level_structure` | character | Tick structure of the market's price levels (e.g., "linear_cent"). |
| `price_ranges` | character | JSON-encoded list of price ranges, each with start, end and step prices in dollars as decimal strings (e.g., 0.0000 to 1.0000 in 0.0100 steps). |
| `result` | character | Settlement result of the market; an empty string until the market is resolved. |
| `rules_primary` | character | Primary rules text stating what makes the market resolve Yes. |
| `rules_secondary` | character | Secondary rules text with additional settlement details for the market. |
| `settlement_bounds_type` | character |  |
| `settlement_timer_seconds` | integer |  |
| `status` | character | Current trading status of the market (e.g., "active"). |
| `strike_type` | character | How the market's strike is defined (e.g., "structured"). |
| `ticker` | character | Unique ticker of the market, extending the event ticker with an outcome suffix (e.g., "KXNFLGAME-26OCT08TBDAL-DAL"). |
| `title` | character | Human-readable title of the market outcome (e.g., "Dallas wins"). |
| `updated_time` | character | Time the market record was last updated, as an ISO-8601 UTC timestamp string with fractional seconds. |
| `volume_24h_fp` | character | Contracts traded in the market over the past 24 hours, as a fixed-point decimal string. |
| `volume_fp` | character | Total contracts traded in the market over its lifetime, as a fixed-point decimal string. |
| `yes_ask_dollars` | character | Best (lowest) ask price for the Yes side, in dollars per contract as a decimal string (e.g., "0.8100"). |
| `yes_ask_size_fp` | character | Contract quantity available at the best Yes ask, as a fixed-point decimal string. |
| `yes_bid_dollars` | character | Best (highest) bid price for the Yes side, in dollars per contract as a decimal string (e.g., "0.8000"). |
| `yes_bid_size_fp` | character | Contract quantity resting at the best Yes bid, as a fixed-point decimal string. |
| `yes_sub_title` | character | Short label for the Yes side of the market, e.g. a team name. |
| `custom_strike_football_team` | character | Identifier (UUID) of the football team that the market's custom strike refers to, present on team-outcome markets. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kalshi_markets` / `kalshiMarkets`

| col_name | type | description |
|---|---|---|
| `can_close_early` | logical | Whether the market may close before its scheduled close time, for example once the outcome is decided. |
| `close_time` | character | Scheduled time the market stops trading, as an ISO 8601 UTC timestamp string (e.g., "2026-10-11T00:15:00Z"). |
| `created_time` | character | Time the market was created on the exchange, as an ISO 8601 UTC timestamp string with fractional seconds. |
| `early_close_condition` | character | Plain-text statement of when the market closes early (e.g., "This market will close and expire after a winner is declared."). |
| `event_ticker` | character | Ticker of the parent event that groups this market with its sibling outcomes (e.g., "KXNFLGAME-26OCT08TBDAL"). |
| `exchange_index` | integer |  |
| `expected_expiration_time` | character | Time the market is expected to expire once the underlying event resolves, as an ISO 8601 UTC timestamp string. |
| `expiration_time` | character | Scheduled expiration time of the market, as an ISO 8601 UTC timestamp string. |
| `expiration_value` | character |  |
| `last_price_dollars` | character | Price of the most recent trade on the Yes side, in dollars per contract, as a decimal string (e.g., "0.8100"). |
| `latest_expiration_time` | character | Latest time the market can expire, as an ISO 8601 UTC timestamp string. |
| `market_type` | character | Contract structure of the market (e.g., "binary"). |
| `no_ask_dollars` | character | Best (lowest) ask price for a No contract, in dollars, as a decimal string. |
| `no_bid_dollars` | character | Best (highest) bid price for a No contract, in dollars, as a decimal string. |
| `no_sub_title` | character | Short label for the No side of the market (e.g., "Dallas"). |
| `notional_value_dollars` | character | Payout value of one contract at settlement, in dollars, as a decimal string (e.g., "1.0000"). |
| `occurrence_datetime` | character | Time Kalshi assigns to the market's underlying occurrence, as an ISO 8601 UTC timestamp string; on game markets it can equal expected_expiration_time rather than the scheduled start. |
| `open_interest_fp` | character | Number of contracts currently outstanding, as a decimal string with fractional contracts allowed. |
| `open_time` | character | Time the market opened for trading, as an ISO 8601 UTC timestamp string. |
| `previous_price_dollars` | character | Yes last-trade price at an earlier reference point, in dollars, as a decimal string. |
| `previous_yes_ask_dollars` | character | Best Yes ask price as of the previous reference point, in dollars, as a decimal string. |
| `previous_yes_bid_dollars` | character | Best Yes bid price as of the previous reference point, in dollars, as a decimal string. |
| `price_level_structure` | character | Tick-size scheme used for quoting prices in the market (e.g., "linear_cent"). |
| `price_ranges` | character | JSON-encoded list of price bands, each with start, end and step values in dollars, defining the allowed price increments. |
| `result` | character |  |
| `rules_primary` | character | Primary settlement rule text describing what makes the market resolve Yes. |
| `rules_secondary` | character | Supplementary settlement rule text clarifying edge cases such as postponements or which outcome the market refers to. |
| `settlement_bounds_type` | character | Settlement bounds scheme applied to the market (e.g., "default"). |
| `settlement_timer_seconds` | integer | Settlement timer in seconds, as reported by the API (e.g., 60). |
| `status` | character | Current lifecycle status of the market (e.g., "active"). |
| `strike_type` | character | How the market's strike is defined (e.g., "structured" for a strike tied to a specific entity such as a team). |
| `ticker` | character | Unique ticker of the individual market, formed from the event ticker plus an outcome suffix (e.g., "KXNFLGAME-26OCT08TBDAL-DAL"). |
| `title` | character | Human-readable title of the market's Yes outcome (e.g., "Dallas wins"). |
| `updated_time` | character | Time the market record was last updated, as an ISO 8601 UTC timestamp string with fractional seconds. |
| `volume_24h_fp` | character | Contracts traded over the last 24 hours, as a decimal string with fractional contracts allowed. |
| `volume_fp` | character | Total contracts traded over the market's lifetime, as a decimal string with fractional contracts allowed. |
| `yes_ask_dollars` | character | Best (lowest) ask price for a Yes contract, in dollars, as a decimal string (e.g., "0.8100"). |
| `yes_ask_size_fp` | character | Number of contracts available at the best Yes ask price, as a decimal string. |
| `yes_bid_dollars` | character | Best (highest) bid price for a Yes contract, in dollars, as a decimal string (e.g., "0.8000"). |
| `yes_bid_size_fp` | character | Number of contracts wanted at the best Yes bid price, as a decimal string. |
| `yes_sub_title` | character | Short label for the Yes side of the market (e.g., "Dallas"). |
| `custom_strike_football_team` | character | UUID of the football team the structured strike refers to, as reported by the API. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kalshi_orderbook` / `kalshiOrderbook`

| col_name | type | description |
|---|---|---|
| `side` | character | Side of the market the price level belongs to, either `yes` or `no`. |
| `price` | character | Price of the order book level in dollars, as a fixed-point string with four decimals such as 0.7800. |
| `size` | character | Quantity resting at the price level on that side of the book, as a decimal string such as 45938.68. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kalshi_series` / `kalshiSeries`

| col_name | type | description |
|---|---|---|
| `additional_prohibitions` | character | JSON-encoded list of extra trading restrictions attached to the series, written as text statements (e.g., barring current players, coaches and staff of the league from trading). |
| `categories` | character | JSON-encoded list of the Kalshi category labels the series is filed under (e.g., ["Sports"]). |
| `category` | character | Primary Kalshi category label for the series (e.g., "Sports"). |
| `contract_terms_url` | character | URL of the PDF holding the series' contract terms on Kalshi's asset host. |
| `contract_url` | character | URL of the regulatory product-certification PDF for the series' contract. |
| `exchange_index` | integer |  |
| `fee_multiplier` | integer | Multiplier Kalshi applies to the series' trading fee calculation (e.g., 1). |
| `fee_type` | character | Fee schedule model applied to trades in the series (e.g., "quadratic_with_maker_fees"). |
| `frequency` | character | Cadence label for the series (e.g., "custom"). |
| `last_updated_ts` | character | ISO 8601 UTC timestamp of the last update to the series record (e.g., "2026-09-30T21:38:16.589836Z"). |
| `settlement_sources` | character | JSON-encoded list of settlement sources for the series, each with a name and url (e.g., "the Governing League"). |
| `tags` | character | JSON-encoded list of topic tags attached to the series (e.g., ["Football"]). |
| `ticker` | character | Kalshi series ticker that identifies the series and prefixes its event tickers (e.g., "KXNFLGAME"). |
| `title` | character | Human-readable title of the series (e.g., "NFL Game"). |
| `product_metadata_scope` | character | Scope of the series' markets from the product metadata (e.g., "Game"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kalshi_series_list` / `kalshiSeriesList`

| col_name | type | description |
|---|---|---|
| `additional_prohibitions` | character | JSON-encoded list of extra trading prohibitions attached to the series, each a text statement naming who may not trade (e.g., current players, coaches and staff of the organization). |
| `categories` | character | JSON-encoded list of category labels assigned to the series (e.g., ["Sports"]). |
| `category` | character | Primary category label under which the series is listed on the exchange (e.g., "Sports"). |
| `contract_terms_url` | character | URL of the PDF holding the series' contract terms. |
| `contract_url` | character | URL of the PDF holding the series' regulatory product certification. |
| `exchange_index` | integer |  |
| `fee_multiplier` | integer | Multiplier applied to the series' trading fee calculation (e.g., 1). |
| `fee_type` | character | Name of the fee schedule applied to trades in the series (e.g., "quadratic"). |
| `frequency` | character | How often markets in the series recur (e.g., "one_off" for a single non-recurring event). |
| `last_updated_ts` | character | UTC timestamp of the series record's last update, as an ISO 8601 string with fractional seconds. |
| `settlement_sources` | character | JSON-encoded list of the sources used to settle the series' markets, each with a name and url (e.g., Fox Sports). |
| `tags` | character | JSON-encoded list of topic tags attached to the series (e.g., ["Basketball"]). |
| `ticker` | character | Exchange ticker that uniquely identifies the series (e.g., "KXWNBADRAFTTOP5"). |
| `title` | character | Human-readable title of the series (e.g., "WNBA Draft Top 5"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kalshi_trades` / `kalshiTrades`

| col_name | type | description |
|---|---|---|
| `count_fp` | character | Number of contracts exchanged in the trade, as a fixed-point decimal string (e.g., "1.00"). |
| `created_time` | character | Timestamp when the trade executed, as an ISO 8601 UTC string with fractional seconds (e.g., "2026-10-06T06:38:16.55614Z"). |
| `is_block_trade` | logical | True when the trade was a block trade. |
| `no_price_dollars` | character | Price paid per No contract in the trade, in dollars as a fixed-point decimal string (e.g., "0.1900"); it complements the Yes price to $1. |
| `taker_book_side` | character | Order book side of the taker in the trade, `bid` or `ask`; `bid` goes with a `yes` taker and `ask` with a `no` taker. |
| `taker_outcome_side` | character | Outcome side the taker took in the trade, `yes` or `no`. |
| `taker_side` | character | Side the taker took in the trade, "yes" or "no". |
| `ticker` | character | Ticker of the market the trade occurred in, e.g. "KXNFLGAME-26OCT08TBDAL-DAL". |
| `trade_id` | character | Unique identifier of the trade, as a UUID string. |
| `yes_price_dollars` | character | Price paid per Yes contract in the trade, in dollars as a fixed-point decimal string (e.g., "0.8100"); it complements the No price to $1. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/odds_api.yaml (JS-owned) + tools/codegen/endpoints/polymarket.yaml (vendored from sdv-py) + tools/codegen/endpoints/kalshi.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
