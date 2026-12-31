---
title: fleaflicker
sidebar_label: fleaflicker
sidebar_position: 66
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


# `fleaflicker` — native provider reference

- **namespace:** `sdv.fleaflicker` *(standalone — not an ESPN league)*
- **families:** Fleaflicker API
- **wrappers:** 13 native

`fleaflicker` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.fleaflicker`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.fleaflicker.fleaflickerScoreboard({ league_id: 206154, period: 5, parsed: true });
```

## Native API — Fleaflicker API

Flat (non-ESPN) wrappers for [Fleaflicker API](https://www.fleaflicker.com). Host: `https://www.fleaflicker.com`. Each method is exposed under BOTH its snake_case name `fleaflicker_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.fleaflicker`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `fleaflicker_boxscore` / `fleaflickerBoxscore` | `https://www.fleaflicker.com/api/FetchLeagueBoxscore` | — | `league_id`, `game_id` → `fantasy_game_id`, `sport`, `period` → `scoring_period` | `parse_fleaflicker_boxscore` | — |
| `fleaflicker_category_standings` / `fleaflickerCategoryStandings` | `https://www.fleaflicker.com/api/FetchLeagueStandings` | — | `league_id`, `sport`, `season` | `parse_fleaflicker_category_standings` | — |
| `fleaflicker_draft_board` / `fleaflickerDraftBoard` | `https://www.fleaflicker.com/api/FetchLeagueDraftBoard` | — | `league_id`, `sport`, `season`, `draft_number` | `parse_fleaflicker_draft_board` | — |
| `fleaflicker_players` / `fleaflickerPlayers` | `https://www.fleaflicker.com/api/FetchPlayerListing` | — | `league_id`, `sport`, `sort`, `name` → `filter.query`, `free_agents_only` → `filter.free_agent_only`, `offset` → `result_offset` | `parse_fleaflicker_players` | — |
| `fleaflicker_roster` / `fleaflickerRoster` | `https://www.fleaflicker.com/api/FetchRoster` | — | `league_id`, `team_id`, `sport`, `season`, `period` → `scoring_period` | `parse_fleaflicker_roster` | — |
| `fleaflicker_roster_positions` / `fleaflickerRosterPositions` | `https://www.fleaflicker.com/api/FetchLeagueRules` | — | `league_id`, `sport` | `parse_fleaflicker_roster_positions` | — |
| `fleaflicker_rosters` / `fleaflickerRosters` | `https://www.fleaflicker.com/api/FetchLeagueRosters` | — | `league_id`, `sport`, `season`, `period` → `scoring_period` | `parse_fleaflicker_rosters` | — |
| `fleaflicker_rules` / `fleaflickerRules` | `https://www.fleaflicker.com/api/FetchLeagueRules` | — | `league_id`, `sport` | `parse_fleaflicker_rules` | — |
| `fleaflicker_scoreboard` / `fleaflickerScoreboard` | `https://www.fleaflicker.com/api/FetchLeagueScoreboard` | — | `league_id`, `sport`, `season`, `period` → `scoring_period` | `parse_fleaflicker_scoreboard` | — |
| `fleaflicker_standings` / `fleaflickerStandings` | `https://www.fleaflicker.com/api/FetchLeagueStandings` | — | `league_id`, `sport`, `season` | `parse_fleaflicker_standings` | — |
| `fleaflicker_team_picks` / `fleaflickerTeamPicks` | `https://www.fleaflicker.com/api/FetchTeamPicks` | — | `league_id`, `team_id`, `sport` | `parse_fleaflicker_team_picks` | — |
| `fleaflicker_trades` / `fleaflickerTrades` | `https://www.fleaflicker.com/api/FetchTrades` | — | `league_id`, `sport`, `status` → `filter`, `offset` → `result_offset` | `parse_fleaflicker_trades` | — |
| `fleaflicker_transactions` / `fleaflickerTransactions` | `https://www.fleaflicker.com/api/FetchLeagueTransactions` | — | `league_id`, `sport`, `team_id`, `offset` → `result_offset` | `parse_fleaflicker_transactions` | — |

### Returns — `fleaflicker_boxscore` / `fleaflickerBoxscore`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `game_id` | integer | Fleaflicker id of the fantasy game. |
| `side` | character | Side of the game the player is on, home or away. |
| `team_id` | integer | Fleaflicker id of the fantasy team. |
| `team` | character | Name of the fantasy team. |
| `group` | character | Part of the lineup: START, BENCH, INJURED or TAXI. |
| `slot` | character | Lineup slot the player is in, such as RB or BN. |
| `player_id` | integer | Fleaflicker id of the player; ids are per sport. |
| `player` | character | Full name of the player. |
| `position` | character | Position of the player. |
| `pro_team` | character | Code of the player's professional team; FA for a free agent. |
| `points` | numeric | Fantasy points of the player in the period; null before a game has a score. |
| `projected_points` | numeric | Projected fantasy points of the player in the period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_category_standings` / `fleaflickerCategoryStandings`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `season` | integer | Season year of the standings. |
| `team_id` | integer | Fleaflicker id of the fantasy team. |
| `team` | character | Name of the fantasy team. |
| `overall_rank` | integer | Place of the team in the league. |
| `total_points` | numeric | Rotisserie points of the team over all categories. |
| `category_id` | integer | Fleaflicker id of the statistic. |
| `category` | character | Name of the statistic. |
| `abbreviation` | character | Short name of the statistic. |
| `lower_is_better` | logical | True for a statistic such as earned run average, where less is better. |
| `value` | numeric | Value of the statistic for the team. |
| `category_rank` | integer | Place of the team in the category. |
| `category_points` | numeric | Rotisserie points the place in the category is worth. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_draft_board` / `fleaflickerDraftBoard`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `overall` | integer | Pick in the whole draft; null before the order is set. |
| `round` | integer | Round of the draft. |
| `slot` | integer | Pick in the round, from 1. |
| `team_id` | integer | Fleaflicker id of the fantasy team. |
| `team` | character | Name of the fantasy team. |
| `player_id` | integer | Fleaflicker id of the player; ids are per sport. |
| `player` | character | Full name of the player. |
| `position` | character | Position of the player. |
| `pro_team` | character | Code of the player's professional team; FA for a free agent. |
| `is_keeper` | logical | True for a pick spent on keeping a player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_players` / `fleaflickerPlayers`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `player_id` | integer | Fleaflicker id of the player; ids are per sport. |
| `player` | character | Full name of the player. |
| `position` | character | Position of the player. |
| `pro_team` | character | Code of the player's professional team; FA for a free agent. |
| `eligible_positions` | list | Positions the player may be used at. |
| `team_id` | integer | Fleaflicker id of the team that owns the player; null for a free agent. |
| `team` | character | Name of the team that owns the player; null for a free agent. |
| `is_keeper` | logical | True for a player marked as a keeper. |
| `listed_points` | numeric | The points the list is ordered by, which depend on sort: a projection when no sort is given. |
| `points` | numeric | Fantasy points of the player in the period; null before a game has a score. |
| `projected_points` | numeric | Projected fantasy points of the player in the period. |
| `injury_status` | character | Status on the injury report, such as Questionable; null for a healthy player. |
| `injury` | character | What is injured, such as Knee. |
| `percent_owned` | numeric | Percentage of Fleaflicker leagues in which a team owns the player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_roster` / `fleaflickerRoster`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `team_id` | integer | Fleaflicker id of the fantasy team. |
| `group` | character | Part of the lineup: START, BENCH, INJURED or TAXI. |
| `slot` | character | Lineup slot the player is in, such as RB or BN. |
| `player_id` | integer | Fleaflicker id of the player; ids are per sport. |
| `player` | character | Full name of the player. |
| `position` | character | Position of the player. |
| `pro_team` | character | Code of the player's professional team; FA for a free agent. |
| `is_keeper` | logical | True for a player marked as a keeper. |
| `on_trading_block` | logical | True for a player the team offers for trade. |
| `points` | numeric | Fantasy points of the player in the period; null before a game has a score. |
| `projected_points` | numeric | Projected fantasy points of the player in the period. |
| `injury_status` | character | Status on the injury report, such as Questionable; null for a healthy player. |
| `injury` | character | What is injured, such as Knee. |
| `percent_owned` | numeric | Percentage of Fleaflicker leagues in which a team owns the player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_roster_positions` / `fleaflickerRosterPositions`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `slot` | character | Name of the lineup slot, such as RB/WR/TE. |
| `group` | character | Part of the lineup: START, BENCH, INJURED or TAXI. |
| `starters` | integer | Places in the slot: how many players start there, or fit on injured reserve or the taxi squad; 0 for the bench. |
| `minimum` | integer | Fewest players of the kind a team must have. |
| `maximum` | integer | Most players of the kind a team may have; null for no limit. |
| `eligible_positions` | list | Positions that may fill the slot. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_rosters` / `fleaflickerRosters`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `team_id` | integer | Fleaflicker id of the fantasy team. |
| `team` | character | Name of the fantasy team. |
| `player_id` | integer | Fleaflicker id of the player; ids are per sport. |
| `player` | character | Full name of the player. |
| `position` | character | Position of the player. |
| `pro_team` | character | Code of the player's professional team; FA for a free agent. |
| `sportradar_id` | character | Sportradar id of the player, a UUID. |
| `is_keeper` | logical | True for a player marked as a keeper. |
| `on_trading_block` | logical | True for a player the team offers for trade. |
| `injury_status` | character | Status on the injury report, such as Questionable; null for a healthy player. |
| `injury` | character | What is injured, such as Knee. |
| `percent_owned` | numeric | Percentage of Fleaflicker leagues in which a team owns the player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_rules` / `fleaflickerRules`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `group` | character | Group the scoring rule is listed under, such as Passing. |
| `category_id` | integer | Fleaflicker id of the statistic. |
| `category` | character | Name of the statistic. |
| `abbreviation` | character | Short name of the statistic. |
| `description` | character | The scoring rule in words. |
| `points` | numeric | Points the rule gives. |
| `for_every` | integer | How many of the statistic the points are for. |
| `points_per` | numeric | Points for a single one of the statistic, where the league gives fractions. |
| `from_value` | numeric | Value of the statistic the rule starts at; null for no lower limit. |
| `to_value` | numeric | Value of the statistic the rule stops at; null for no upper limit. |
| `is_bonus` | logical | True for a bonus on top of other points. |
| `applies_to_all` | logical | True for a rule that counts for every position. |
| `applies_to` | list | Positions the rule counts for. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_scoreboard` / `fleaflickerScoreboard`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `season` | integer | Season year, such as 2026; null where Fleaflicker leaves out the current one. |
| `period` | integer | Scoring period: the week of an NFL season, or the matchup of another sport. |
| `period_start` | datetime | Start of the scoring period, UTC. |
| `game_id` | integer | Fleaflicker id of the fantasy game. |
| `home_team_id` | integer | Fleaflicker id of the home team. |
| `home_team` | character | Name of the home team. |
| `home_score` | numeric | Points of the home team. |
| `home_projected` | numeric | Projected points of the home team; null where Fleaflicker gives none. |
| `home_result` | character | WIN, LOSE or TIE for the home team; null before the end. |
| `away_team_id` | integer | Fleaflicker id of the away team. |
| `away_team` | character | Name of the away team. |
| `away_score` | numeric | Points of the away team. |
| `away_projected` | numeric | Projected points of the away team; null where Fleaflicker gives none. |
| `away_result` | character | WIN, LOSE or TIE for the away team; null before the end. |
| `is_final` | logical | True once the score is final. |
| `is_in_progress` | logical | True while the period is being played. |
| `is_playoffs` | logical | True for a game of the league's playoffs. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_standings` / `fleaflickerStandings`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `season` | integer | Season year of the standings. |
| `division_id` | integer | Fleaflicker id of the division. |
| `division` | character | Name of the division; null when it has none. |
| `team_id` | integer | Fleaflicker id of the fantasy team. |
| `team` | character | Name of the fantasy team. |
| `wins` | integer | Games the team won overall. |
| `losses` | integer | Games the team lost overall. |
| `ties` | integer | Games the team tied overall. |
| `rank` | integer | Rank of the team by record overall. |
| `win_percentage` | numeric | Share of games won, from 0 to 1. |
| `division_wins` | integer | Games the team won within the division. |
| `division_losses` | integer | Games the team lost within the division. |
| `division_ties` | integer | Games the team tied within the division. |
| `division_rank` | integer | Rank of the team by record within the division. |
| `postseason_wins` | integer | Games the team won in the postseason. |
| `postseason_losses` | integer | Games the team lost in the postseason. |
| `postseason_ties` | integer | Games the team tied in the postseason. |
| `postseason_rank` | integer | Rank of the team by record in the postseason. |
| `points_for` | numeric | Points the team has scored. |
| `points_against` | numeric | Points scored against the team. |
| `streak` | integer | Current streak: positive for wins, negative for losses. |
| `waiver_position` | integer | Place of the team in the waiver order; null in a league that bids. |
| `waiver_budget` | numeric | Money the team has left for waiver bids; null in a league without bids. |
| `draft_position` | integer | Place of the team in the next draft; null before it is set. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_team_picks` / `fleaflickerTeamPicks`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `season` | integer | Season of the draft the pick is in. |
| `round` | integer | Round of the draft. |
| `slot` | integer | Pick in the round; null before the order is set. |
| `overall` | integer | Pick in the whole draft; null before the order is set. |
| `team_id` | integer | Fleaflicker id of the fantasy team. |
| `team` | character | Name of the fantasy team. |
| `original_team_id` | integer | Fleaflicker id of the team the pick first belonged to; null when it was not traded. |
| `original_team` | character | Name of the team the pick first belonged to; null when it was not traded. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_trades` / `fleaflickerTrades`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `trade_id` | integer | Fleaflicker id of the trade. |
| `status` | character | State of the trade, such as EXECUTED, OPEN or VETOED. |
| `proposed_at` | datetime | When the trade was proposed, UTC. |
| `approved_at` | datetime | When the trade was approved, UTC. |
| `team_id` | integer | Fleaflicker id of the team that gets the player or pick or, on a released row, lets the player go. |
| `team` | character | Name of the team that gets the player or pick or, on a released row, lets the player go. |
| `asset` | character | player or pick for what the team gets, released for a player it lets go to make room. |
| `player_id` | integer | Fleaflicker id of the player; ids are per sport. |
| `player` | character | Full name of the player. |
| `position` | character | Position of the player. |
| `pro_team` | character | Code of the player's professional team; FA for a free agent. |
| `pick_season` | integer | Season of the draft the pick is in; null for a player. |
| `pick_round` | integer | Round of the pick; null for a player. |
| `pick_slot` | integer | Pick in the round; null for a player, and before the order is set. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fleaflicker_transactions` / `fleaflickerTransactions`

| col_name | type | description |
|---|---|---|
| `sport` | character | Sport of the league: NFL, MLB, NBA or NHL. |
| `league_id` | integer | Fleaflicker id of the league. |
| `timestamp` | datetime | When the transaction was made, UTC. |
| `type` | character | Kind of transaction: ADD, CLAIM, DROP, TRADE, DRAFT or IMPORT. |
| `team_id` | integer | Fleaflicker id of the fantasy team. |
| `team` | character | Name of the fantasy team. |
| `player_id` | integer | Fleaflicker id of the player; ids are per sport. |
| `player` | character | Full name of the player. |
| `position` | character | Position of the player. |
| `pro_team` | character | Code of the player's professional team; FA for a free agent. |
| `bid` | integer | Winning waiver bid; null where there was none. |
| `trade_id` | integer | Fleaflicker id of the trade; null for another kind of transaction. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/fleaflicker.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
