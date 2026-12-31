---
title: ultimate
sidebar_label: ultimate
sidebar_position: 84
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


# `ultimate` — native provider reference

- **namespace:** `sdv.ultimate` *(standalone — not an ESPN league)*
- **families:** UFA stats API
- **wrappers:** 6 native

`ultimate` is a Ultimate provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.ultimate`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.ultimate.ufaGames({ date: '2026-08', parsed: true });
```

## Native API — UFA stats API

Flat (non-ESPN) wrappers for [UFA stats API](https://docs.ufastats.com/). Host: `https://www.backend.ufastats.com`. Each method is exposed under BOTH its snake_case name `ufa_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.ultimate`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `ufa_game_events` / `ufaGameEvents` | `https://www.backend.ufastats.com/api/v1/gameEvents` | — | `game_id` → `gameID` | `parse_ufa_game_events` | — |
| `ufa_games` / `ufaGames` | `https://www.backend.ufastats.com/api/v1/games` | — | `date`, `game_id` → `gameIDs`, `team_id` → `teamIDs`, `status` → `statuses`, `week` → `weeks` | `parse_ufa_games` | — |
| `ufa_player_game_stats` / `ufaPlayerGameStats` | `https://www.backend.ufastats.com/api/v1/playerGameStats` | — | `game_id` → `gameID` | `parse_ufa_player_game_stats` | — |
| `ufa_player_stats` / `ufaPlayerStats` | `https://www.backend.ufastats.com/api/v1/playerStats` | — | `player_id` → `playerIDs`, `season` → `years` | `parse_ufa_player_stats` | — |
| `ufa_players` / `ufaPlayers` | `https://www.backend.ufastats.com/api/v1/players` | — | `season` → `years`, `team_id` → `teamIDs`, `player_id` → `playerIDs` | `parse_ufa_players` | — |
| `ufa_teams` / `ufaTeams` | `https://www.backend.ufastats.com/api/v1/teams` | — | `season` → `years`, `team_id` → `teamIDs`, `division_id` → `divisionIDs` | `parse_ufa_teams` | — |

### Returns — `ufa_game_events` / `ufaGameEvents`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Id of the game: date, away team and home team. |
| `recorded_by` | character | Team whose statistician recorded the event, home or away. Both record the whole game. |
| `sequence` | integer | Order of the event in that team's record, from 1. |
| `event_type_id` | integer | Number of the event type, 1 to 35. |
| `event_type` | character | What the event is, seen from the recording team. |
| `timestamp` | datetime | When the event was recorded, UTC. |
| `period_seconds` | integer | Seconds into the period, on the events that start a point. |
| `line` | list | Player ids on the field, on the events that start a point or change the line. |
| `thrower_id` | character | Id of the player who threw. |
| `thrower_x` | numeric | Where the throw left, across the field; 0 is the middle. |
| `thrower_y` | numeric | Where the throw left, up the field; the end zone attacked is from 100 to 120. |
| `receiver_id` | character | Id of the player who caught or dropped the throw. |
| `receiver_x` | numeric | Where the catch or drop was, across the field; 0 is the middle. |
| `receiver_y` | numeric | Where the catch or drop was, up the field; the end zone attacked is from 100 to 120. |
| `turnover_x` | numeric | Where a turned over throw came down, across the field. |
| `turnover_y` | numeric | Where a turned over throw came down, up the field. |
| `defender_id` | character | Id of the player with the block or the callahan. |
| `puller_id` | character | Id of the player who pulled. |
| `pull_x` | numeric | Where the pull was brought into play, across the field. |
| `pull_y` | numeric | Where the pull was brought into play, up the field. |
| `pull_milliseconds` | integer | Time from the pull to when it was brought into play, in milliseconds. |
| `penalized_player_id` | character | Id of the player with a misconduct foul or an ejection. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ufa_games` / `ufaGames`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Id of the game: date, away team and home team. |
| `week` | character | Week of the season, such as week-16. |
| `status` | character | State of the game, such as Upcoming, Halftime or Final. |
| `start_time` | datetime | Scheduled start of the game, UTC. |
| `timezone` | character | Time zone the game is played in, such as CDT. |
| `home_team_id` | character | Id of the home team. |
| `home_score` | integer | Goals scored by the home team. |
| `away_team_id` | character | Id of the away team. |
| `away_score` | integer | Goals scored by the away team. |
| `location` | character | Name of the venue; null where the league gives none. |
| `streaming_url` | character | Address of the game's stream or replay. |
| `updated_at` | datetime | When any statistic of the game last changed, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ufa_player_game_stats` / `ufaPlayerGameStats`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Id of the game: date, away team and home team. |
| `team_id` | character | Id of the team, a short name such as spiders that a team keeps when it moves. |
| `player_id` | character | Id of the player, a short text such as bjagt. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `jersey_number` | character | Jersey number as text, so 0 and 00 stay apart. |
| `assists` | integer | Assists: throws caught for a goal. |
| `goals` | integer | Goals caught by the player. |
| `hockey_assists` | integer | Hockey assists: the pass before the assist. |
| `completions` | integer | Completed throws by the player. |
| `throw_attempts` | integer | Throws the player attempted. |
| `throwaways` | integer | Throws by the player that were turned over. |
| `stalls` | integer | Times the player was stalled holding the disc. |
| `callahans_thrown` | integer | Throws the other team caught in the end zone for a goal; each is a throwaway too. |
| `yards_received` | integer | Yards gained by catches, up the field only. |
| `yards_thrown` | integer | Yards gained by throws, up the field only. |
| `hucks_attempted` | integer | Throws of more than 40 yards up the field attempted. |
| `hucks_completed` | integer | Throws of more than 40 yards up the field completed. |
| `catches` | integer | Catches made by the player. |
| `drops` | integer | Throws the player dropped. |
| `blocks` | integer | Throws of the other team the player blocked. |
| `callahans` | integer | Callahans caught: interceptions in the end zone, each a goal and a block too. |
| `pulls` | integer | Pulls (throws that start a point) by the player. |
| `out_of_bounds_pulls` | integer | Pulls by the player that landed out of bounds. |
| `recorded_pulls` | integer | Pulls by the player with a recorded hang time. |
| `recorded_pulls_hangtime` | integer | Hang time of the recorded pulls added up, in milliseconds. |
| `o_points_played` | integer | Points the player started on offense. |
| `o_points_scored` | integer | Of those points, the ones the team scored. |
| `d_points_played` | integer | Points the player started on defense. |
| `d_points_scored` | integer | Of those points, the ones the team scored. |
| `seconds_played` | integer | Seconds the player was on the field. |
| `o_opportunities` | integer | Possessions the player was on the field for on offense. |
| `o_opportunity_scores` | integer | Of those possessions, the ones the team scored on. |
| `d_opportunities` | integer | Possessions the player was on the field for on defense. |
| `d_opportunity_stops` | integer | Of those possessions, the ones the other team did not score on. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ufa_player_stats` / `ufaPlayerStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `player_id` | character | Id of the player, a short text such as bjagt. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `assists` | integer | Assists: throws caught for a goal. |
| `goals` | integer | Goals caught by the player. |
| `hockey_assists` | integer | Hockey assists: the pass before the assist. |
| `completions` | integer | Completed throws by the player. |
| `throw_attempts` | integer | Throws the player attempted. |
| `throwaways` | integer | Throws by the player that were turned over. |
| `stalls` | integer | Times the player was stalled holding the disc. |
| `callahans_thrown` | integer | Throws the other team caught in the end zone for a goal; each is a throwaway too. |
| `yards_received` | integer | Yards gained by catches, up the field only. |
| `yards_thrown` | integer | Yards gained by throws, up the field only. |
| `hucks_attempted` | integer | Throws of more than 40 yards up the field attempted. |
| `hucks_completed` | integer | Throws of more than 40 yards up the field completed. |
| `catches` | integer | Catches made by the player. |
| `drops` | integer | Throws the player dropped. |
| `blocks` | integer | Throws of the other team the player blocked. |
| `callahans` | integer | Callahans caught: interceptions in the end zone, each a goal and a block too. |
| `pulls` | integer | Pulls (throws that start a point) by the player. |
| `out_of_bounds_pulls` | integer | Pulls by the player that landed out of bounds. |
| `recorded_pulls` | integer | Pulls by the player with a recorded hang time. |
| `recorded_pulls_hangtime` | integer | Hang time of the recorded pulls added up, in milliseconds. |
| `o_points_played` | integer | Points the player started on offense. |
| `o_points_scored` | integer | Of those points, the ones the team scored. |
| `d_points_played` | integer | Points the player started on defense. |
| `d_points_scored` | integer | Of those points, the ones the team scored. |
| `seconds_played` | integer | Seconds the player was on the field. |
| `o_opportunities` | integer | Possessions the player was on the field for on offense. |
| `o_opportunity_scores` | integer | Of those possessions, the ones the team scored on. |
| `d_opportunities` | integer | Possessions the player was on the field for on defense. |
| `d_opportunity_stops` | integer | Of those possessions, the ones the other team did not score on. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ufa_players` / `ufaPlayers`

| col_name | type | description |
|---|---|---|
| `player_id` | character | Id of the player, a short text such as bjagt. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `season` | integer | Season year, such as 2026. |
| `team_id` | character | Id of the team, a short name such as spiders that a team keeps when it moves. |
| `jersey_number` | character | Jersey number as text, so 0 and 00 stay apart. |
| `active` | logical | False for a player who changed teams or is a practice player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ufa_teams` / `ufaTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | character | Id of the team, a short name such as spiders that a team keeps when it moves. |
| `season` | integer | Season year, such as 2026. |
| `city` | character | City the team plays in. |
| `name` | character | Nickname of the team. |
| `full_name` | character | City and nickname of the team. |
| `abbreviation` | character | Two or three letter code of the team. |
| `division_id` | character | Id of the team's division. |
| `division` | character | Name of the team's division. |
| `wins` | integer | Games the team won in the season. |
| `losses` | integer | Games the team lost in the season. |
| `ties` | integer | Games the team tied in the season. |
| `standing` | integer | Place of the team in its division. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/ufa.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
