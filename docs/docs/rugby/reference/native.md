---
title: Native API
sidebar_label: Native API
sidebar_position: 3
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


# `sdv.rugby` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.rugby` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.rugby`.

## Native API — World Rugby API v3

Flat (non-ESPN) wrappers for [World Rugby API v3](https://www.world.rugby). Host: `https://api.wr-rims-prod.pulselive.com/rugby/v3`. Each method is exposed under BOTH its snake_case name `world_rugby_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.rugby`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented API behind world.rugby.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `world_rugby_event_schedule` / `worldRugbyEventSchedule` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/event/{event_id}/schedule` | `event_id`\* | — | `parse_world_rugby_matches` | — |
| `world_rugby_event_squad` / `worldRugbyEventSquad` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/event/{event_id}/squad/{team_id}` | `event_id`\*, `team_id`\* | — | `parse_world_rugby_event_squad` | — |
| `world_rugby_event_standings` / `worldRugbyEventStandings` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/event/{event_id}/standings` | `event_id`\* | — | `parse_world_rugby_event_standings` | — |
| `world_rugby_events` / `worldRugbyEvents` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/event` | — | `page` | `parse_world_rugby_events` | — |
| `world_rugby_match_lineups` / `worldRugbyMatchLineups` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/match/{match_id}/summary` | `match_id`\* | — | `parse_world_rugby_match_lineups` | — |
| `world_rugby_match_stats` / `worldRugbyMatchStats` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/match/{match_id}/stats` | `match_id`\* | — | `parse_world_rugby_match_stats` | — |
| `world_rugby_match_timeline` / `worldRugbyMatchTimeline` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/match/{match_id}/timeline` | `match_id`\* | — | `parse_world_rugby_match_timeline` | — |
| `world_rugby_matches` / `worldRugbyMatches` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/match` | — | `start_date` → `startDate`, `end_date` → `endDate`, `sport`, `page` | `parse_world_rugby_matches` | — |
| `world_rugby_player` / `worldRugbyPlayer` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/player/{player_id}` | `player_id`\* | — | `parse_world_rugby_player` | — |
| `world_rugby_rankings` / `worldRugbyRankings` | `https://api.wr-rims-prod.pulselive.com/rugby/v3/rankings/{sport}` | `sport` | — | `parse_world_rugby_rankings` | — |

### Returns — `world_rugby_event_schedule` / `worldRugbyEventSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | character | World Rugby match id. |
| `event_id` | character | World Rugby event id. |
| `event_name` | character | Name of the tournament or tour. |
| `sport` | character | mru or wru for fifteens, mrs or wrs for sevens (men's, women's). |
| `competition` | character | Competition the match counts for. |
| `description` | character | World Rugby's label for the match, such as Match 32. |
| `event_phase` | character | Phase of the event, such as Pool A or Final. |
| `match_date` | date | Date of the match at the venue. |
| `kickoff` | datetime | Kick-off time, UTC. |
| `status` | character | State code: U upcoming, L codes live, C complete, CC canceled. |
| `home_team_id` | character | World Rugby id of the home team. |
| `home_team_name` | character | Name of the home team. |
| `home_team_abbreviation` | character | Short code of the home team. |
| `home_score` | integer | Points scored by the home team. |
| `away_team_id` | character | World Rugby id of the away team. |
| `away_team_name` | character | Name of the away team. |
| `away_team_abbreviation` | character | Short code of the away team. |
| `away_score` | integer | Points scored by the away team. |
| `outcome` | character | A home win, B away win, D draw, N no result yet. |
| `venue_id` | character | World Rugby venue id. |
| `venue_name` | character | Name of the stadium. |
| `venue_city` | character | City of the stadium. |
| `venue_country` | character | Country of the stadium. |
| `attendance` | integer | Attendance; often not reported. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_event_squad` / `worldRugbyEventSquad`

| col_name | type | description |
|---|---|---|
| `event_id` | character | World Rugby event id. |
| `team_id` | character | World Rugby team id. |
| `team_name` | character | Name of the team. |
| `player_id` | character | World Rugby player id. |
| `player_name` | character | Player's full name. |
| `jersey` | integer | Shirt number of the player. |
| `position` | character | Position code of the player. |
| `position_label` | character | Shirt number or position in words, as published. |
| `birth_date` | date | Player's date of birth. |
| `height` | integer | Height in centimetres; null when not given. |
| `weight` | integer | Weight in kilograms; null when not given. |
| `debut_date` | date | Date of the player's Test debut. |
| `matches` | integer | Tests played by the player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_event_standings` / `worldRugbyEventStandings`

| col_name | type | description |
|---|---|---|
| `event_id` | character | World Rugby event id. |
| `table` | character | Name of the pool. |
| `position` | character | Position in the pool. |
| `team_id` | character | World Rugby team id. |
| `team_name` | character | Name of the team. |
| `team_abbreviation` | character | Short code of the team. |
| `played` | integer | Matches played in the pool. |
| `won` | integer | Matches won in the pool. |
| `drawn` | integer | Matches drawn in the pool. |
| `lost` | integer | Matches lost in the pool. |
| `points_for` | integer | Points scored in the pool. |
| `points_against` | integer | Points conceded in the pool. |
| `tries_for` | integer | Tries scored in the pool. |
| `tries_against` | integer | Tries conceded in the pool. |
| `bonus_points` | integer | Bonus points earned in the pool. |
| `points` | integer | Table points in the pool. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_events` / `worldRugbyEvents`

| col_name | type | description |
|---|---|---|
| `event_id` | character | World Rugby event id. |
| `event_name` | character | Name of the tournament or tour. |
| `sport` | character | mru or wru for fifteens, mrs or wrs for sevens (men's, women's). |
| `abbreviation` | character | Short name of the event. |
| `start_date` | date | First day of the event. |
| `end_date` | date | Last day of the event. |
| `status` | character | State code: U upcoming, L codes live, C complete, CC canceled. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_match_lineups` / `worldRugbyMatchLineups`

| col_name | type | description |
|---|---|---|
| `match_id` | character | World Rugby match id. |
| `home_away` | character | home or away side of the match. |
| `team_id` | character | World Rugby team id. |
| `team_name` | character | Name of the team. |
| `player_id` | character | World Rugby player id. |
| `player_name` | character | Player's full name. |
| `jersey` | integer | Shirt number of the player. |
| `position` | character | Position code or shirt number the player lined up in. |
| `position_label` | character | Position in words, such as Scrum Half. |
| `lineup_order` | integer | Order on the team sheet. |
| `captain` | logical | True for the captain. |
| `replacement` | logical | True for a player who started on the bench. |
| `caps` | integer | Caps won before the match. |
| `birth_date` | date | Player's date of birth. |
| `country` | character | Country the feed lists for the player; not always the team they play for. |
| `height` | integer | Height in centimetres; null when not given. |
| `weight` | integer | Weight in kilograms; null when not given. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_match_stats` / `worldRugbyMatchStats`

| col_name | type | description |
|---|---|---|
| `match_id` | character | World Rugby match id. |
| `home_away` | character | home or away side of the match. |
| `team_id` | character | World Rugby team id. |
| `team_name` | character | Name of the team. |
| `player_id` | character | World Rugby player id. |
| `player_name` | character | Player's full name. |
| `jersey` | integer | Shirt number of the player. |
| `position_label` | character | Position in words, such as Scrum Half. |
| `stat` | character | Name of the statistic. |
| `value` | number | Value of the statistic. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_match_timeline` / `worldRugbyMatchTimeline`

| col_name | type | description |
|---|---|---|
| `match_id` | character | World Rugby match id. |
| `event_number` | integer | Order of the event in the match, from 1. |
| `phase` | character | Phase of play: L1 and L2 halves, C complete. |
| `clock_seconds` | integer | Match clock in seconds. |
| `clock` | character | Match clock as MM:SS. |
| `type` | character | World Rugby's code of the event. |
| `type_label` | character | Event in words, such as Try, Conversion or Sub On. |
| `group` | character | Event group code, such as Try, Con or Pen. |
| `points` | integer | Points the event was worth. |
| `home_away` | character | home or away side of the match. |
| `team_id` | character | World Rugby team id. |
| `team_name` | character | Name of the team. |
| `player_id` | character | World Rugby player id. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_matches` / `worldRugbyMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | character | World Rugby match id. |
| `event_id` | character | World Rugby event id. |
| `event_name` | character | Name of the tournament or tour. |
| `sport` | character | mru or wru for fifteens, mrs or wrs for sevens (men's, women's). |
| `competition` | character | Competition the match counts for. |
| `description` | character | World Rugby's label for the match, such as Match 32. |
| `event_phase` | character | Phase of the event, such as Pool A or Final. |
| `match_date` | date | Date of the match at the venue. |
| `kickoff` | datetime | Kick-off time, UTC. |
| `status` | character | State code: U upcoming, L codes live, C complete, CC canceled. |
| `home_team_id` | character | World Rugby id of the home team. |
| `home_team_name` | character | Name of the home team. |
| `home_team_abbreviation` | character | Short code of the home team. |
| `home_score` | integer | Points scored by the home team. |
| `away_team_id` | character | World Rugby id of the away team. |
| `away_team_name` | character | Name of the away team. |
| `away_team_abbreviation` | character | Short code of the away team. |
| `away_score` | integer | Points scored by the away team. |
| `outcome` | character | A home win, B away win, D draw, N no result yet. |
| `venue_id` | character | World Rugby venue id. |
| `venue_name` | character | Name of the stadium. |
| `venue_city` | character | City of the stadium. |
| `venue_country` | character | Country of the stadium. |
| `attendance` | integer | Attendance; often not reported. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_player` / `worldRugbyPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | character | World Rugby player id. |
| `player_name` | character | Player's full name. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `country` | character | Country the feed lists for the player; not always the team they play for. |
| `gender` | character | Player's gender: M or F. |
| `birth_date` | date | Player's date of birth. |
| `height` | integer | Height in centimetres; null when not given. |
| `weight` | integer | Weight in kilograms; null when not given. |
| `first_match_date` | date | Date of the first match on record. |
| `last_match_date` | date | Date of the latest match on record. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_rugby_rankings` / `worldRugbyRankings`

| col_name | type | description |
|---|---|---|
| `ranking` | character | Name of the ranking list. |
| `effective_date` | date | Date the list took effect. |
| `position` | integer | Position in the rankings. |
| `previous_position` | integer | Position on the previous list. |
| `team_id` | character | World Rugby team id. |
| `team_name` | character | Name of the team. |
| `team_abbreviation` | character | Short code of the team. |
| `points` | number | Ranking points. |
| `previous_points` | number | Ranking points on the previous list. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/world_rugby.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
