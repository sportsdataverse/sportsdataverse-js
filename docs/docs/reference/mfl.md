---
title: mfl
sidebar_label: mfl
sidebar_position: 65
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


# `mfl` — native provider reference

- **namespace:** `sdv.mfl` *(standalone — not an ESPN league)*
- **families:** MyFantasyLeague API
- **wrappers:** 33 native

`mfl` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.mfl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.mfl.mflSchedule({ league_id: '54040', season: 2020, week: 3, parsed: true });
```

## Native API — MyFantasyLeague API

Flat (non-ESPN) wrappers for [MyFantasyLeague API](https://www.myfantasyleague.com). Host: `https://api.myfantasyleague.com`. Each method is exposed under BOTH its snake_case name `mfl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.mfl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** None for public leagues (no harvesting of leagues or users).

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `mfl_aav` / `mflAav` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `period` → `PERIOD`, `is_ppr` → `IS_PPR`, `league_types` → `IS_KEEPER` | `parse_mfl_aav` | — |
| `mfl_adp` / `mflAdp` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `period` → `PERIOD`, `franchises` → `FCOUNT`, `is_ppr` → `IS_PPR`, `league_types` → `IS_KEEPER`, `is_mock` → `IS_MOCK`, `cutoff` → `CUTOFF` | `parse_mfl_adp` | — |
| `mfl_all_rules` / `mflAllRules` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | — | `parse_mfl_all_rules` | — |
| `mfl_draft_results` / `mflDraftResults` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_draft_results` | — |
| `mfl_franchises` / `mflFranchises` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_franchises` | — |
| `mfl_free_agents` / `mflFreeAgents` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `position` → `POSITION` | `parse_mfl_free_agents` | — |
| `mfl_future_draft_picks` / `mflFutureDraftPicks` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_future_draft_picks` | — |
| `mfl_injuries` / `mflInjuries` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `week` → `W` | `parse_mfl_injuries` | — |
| `mfl_league` / `mflLeague` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_league` | — |
| `mfl_live_scoring` / `mflLiveScoring` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `week` → `W` | `parse_mfl_live_scoring` | — |
| `mfl_nfl_bye_weeks` / `mflNflByeWeeks` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `week` → `W` | `parse_mfl_nfl_bye_weeks` | — |
| `mfl_nfl_schedule` / `mflNflSchedule` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `week` → `W` | `parse_mfl_nfl_schedule` | — |
| `mfl_player_ranks` / `mflPlayerRanks` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `position` → `POS` | `parse_mfl_player_ranks` | — |
| `mfl_player_roster_status` / `mflPlayerRosterStatus` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `player_id` → `P`, `week` → `W` | `parse_mfl_player_roster_status` | — |
| `mfl_player_scores` / `mflPlayerScores` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `week` → `W`, `player_id` → `PLAYERS`, `position` → `POSITION`, `status` → `STATUS`, `limit` → `COUNT` | `parse_mfl_player_scores` | — |
| `mfl_players` / `mflPlayers` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `details` → `DETAILS`, `player_id` → `PLAYERS` | `parse_mfl_players` | — |
| `mfl_playoff_bracket` / `mflPlayoffBracket` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `bracket_id` → `BRACKET_ID` | `parse_mfl_playoff_bracket` | — |
| `mfl_playoff_brackets` / `mflPlayoffBrackets` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_playoff_brackets` | — |
| `mfl_points_allowed` / `mflPointsAllowed` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_points_allowed` | — |
| `mfl_projected_scores` / `mflProjectedScores` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `week` → `W`, `player_id` → `PLAYERS`, `position` → `POSITION`, `status` → `STATUS`, `limit` → `COUNT` | `parse_mfl_projected_scores` | — |
| `mfl_rosters` / `mflRosters` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `week` → `W`, `franchise_id` → `FRANCHISE` | `parse_mfl_rosters` | — |
| `mfl_rules` / `mflRules` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_rules` | — |
| `mfl_schedule` / `mflSchedule` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `week` → `W`, `franchise_id` → `F` | `parse_mfl_schedule` | — |
| `mfl_standings` / `mflStandings` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_standings` | — |
| `mfl_top_adds` / `mflTopAdds` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `limit` → `COUNT` | `parse_mfl_trend` | — |
| `mfl_top_drops` / `mflTopDrops` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `limit` → `COUNT` | `parse_mfl_trend` | — |
| `mfl_top_owns` / `mflTopOwns` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `limit` → `COUNT` | `parse_mfl_trend` | — |
| `mfl_top_starters` / `mflTopStarters` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `limit` → `COUNT` | `parse_mfl_trend` | — |
| `mfl_top_trades` / `mflTopTrades` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `limit` → `COUNT` | `parse_mfl_trend` | — |
| `mfl_trade_bait` / `mflTradeBait` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L` | `parse_mfl_trade_bait` | — |
| `mfl_transactions` / `mflTransactions` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `week` → `W`, `transaction_type` → `TRANS_TYPE`, `franchise_id` → `FRANCHISE`, `days` → `DAYS`, `limit` → `COUNT` | `parse_mfl_transactions` | — |
| `mfl_weekly_players` / `mflWeeklyPlayers` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `week` → `W` | `parse_mfl_weekly_players` | — |
| `mfl_weekly_results` / `mflWeeklyResults` | `https://api.myfantasyleague.com/{season}/export` | `season`\* | `league_id` → `L`, `week` → `W` | `parse_mfl_weekly_results` | — |

### Returns — `mfl_aav` / `mflAav`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `rank` | integer | Rank by average value, from 1. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `average_value` | numeric | Average price in an auction, for a league with 1,000 dollars in all. |
| `lowest_value` | numeric | Lowest price paid for the player. |
| `highest_value` | numeric | Highest price paid for the player. |
| `percent_selected` | numeric | Percentage of the drafts or auctions the player was taken in. |
| `auctions` | integer | Auctions the averages come from. |
| `updated_at` | datetime | When the figures were last worked out, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_adp` / `mflAdp`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `rank` | integer | Rank by average pick, from 1. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `average_pick` | numeric | Average pick the player is taken at. |
| `earliest_pick` | integer | Earliest pick the player was taken at. |
| `latest_pick` | integer | Latest pick the player was taken at. |
| `drafts_selected_in` | integer | Drafts the player was taken in. |
| `percent_selected` | numeric | Percentage of the drafts or auctions the player was taken in. |
| `drafts` | integer | Drafts the averages come from. |
| `updated_at` | datetime | When the figures were last worked out, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_all_rules` / `mflAllRules`

| col_name | type | description |
|---|---|---|
| `event` | character | Abbreviation of what is scored, explained by mfl_all_rules(). |
| `name` | character | Short name of the scoring rule. |
| `description` | character | What the rule counts. |
| `for_players` | logical | True when the rule can score players. |
| `for_teams` | logical | True when the rule can score team positions. |
| `for_coaches` | logical | True when the rule can score coaches. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_draft_results` / `mflDraftResults`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `unit` | character | Part of the league the draft is for, LEAGUE when there is one draft. |
| `round` | integer | Round of the draft. |
| `pick` | integer | Pick in the round, from 1. |
| `overall` | integer | Pick in the whole draft, from 1. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `picked_at` | datetime | When the pick was made, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_franchises` / `mflFranchises`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `franchise_name` | character | Name of the franchise. |
| `division_id` | character | Id of the franchise's division; null in a league without divisions. |
| `division_name` | character | Name of the franchise's division; null in a league without divisions. |
| `waiver_order` | integer | Place of the franchise in the waiver order. |
| `blind_bid_balance` | numeric | Money the franchise has left for blind bids. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_free_agents` / `mflFreeAgents`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_future_draft_picks` / `mflFutureDraftPicks`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `draft_season` | integer | Season of the draft the pick is in. |
| `round` | integer | Round of the draft. |
| `original_franchise_id` | character | Id of the franchise the pick first belonged to. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_injuries` / `mflInjuries`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `week` | integer | Week of the season. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `status` | character | Status on the injury report, such as Questionable or Out. |
| `details` | character | Injury, or another reason, such as Knee. |
| `expected_return` | date | Date the player is expected back. |
| `updated_at` | datetime | When the injury report was last updated, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_league` / `mflLeague`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `name` | character | Name of the league. |
| `franchises` | integer | Number of franchises in the league. |
| `head_to_head` | logical | True for a league with head-to-head games. |
| `start_week` | integer | First week of the league's season. |
| `last_regular_season_week` | integer | Last week before the playoffs. |
| `end_week` | integer | Last week of the league's season. |
| `roster_size` | integer | Most players on an active roster. |
| `taxi_squad` | integer | Places on the taxi squad. |
| `injured_reserve` | integer | Places on injured reserve. |
| `starters` | character | Starting lineup by position, such as QB 1, RB 1-6. |
| `best_lineup` | logical | True when the site picks the best lineup after the games. |
| `copies_per_player` | integer | How many franchises may own the same player. |
| `waiver_type` | character | Kind of waivers, such as BBID for blind bids. |
| `uses_salaries` | logical | True for a league with player salaries. |
| `score_decimals` | integer | Decimals the league scores to. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_live_scoring` / `mflLiveScoring`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `week` | integer | Week of the season. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `opponent_id` | character | Id of the franchise on the other side; null for a franchise without an opponent that week. |
| `is_home` | logical | True for the home franchise. |
| `score` | numeric | Points the franchise scored. |
| `seconds_remaining` | integer | Seconds of NFL games left for the franchise's starters. |
| `players_yet_to_play` | integer | Starters whose NFL game has not begun. |
| `players_playing` | integer | Starters whose NFL game is on. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_nfl_bye_weeks` / `mflNflByeWeeks`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `team` | character | MyFantasyLeague code of the NFL team. |
| `bye_week` | integer | Week the team does not play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_nfl_schedule` / `mflNflSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `week` | integer | Week of the season. |
| `kickoff` | datetime | Kickoff of the game, UTC. |
| `home_team` | character | MyFantasyLeague code of the home NFL team. |
| `home_score` | integer | Points of the home NFL team. |
| `home_spread` | numeric | Point spread of the home NFL team; negative for the favorite. |
| `away_team` | character | MyFantasyLeague code of the away NFL team. |
| `away_score` | integer | Points of the away NFL team. |
| `away_spread` | numeric | Point spread of the away NFL team; negative for the favorite. |
| `seconds_remaining` | integer | Seconds left in the game; 0 once it is over. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_player_ranks` / `mflPlayerRanks`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `position` | character | Position of the player. |
| `rank` | integer | Rank of the player this week. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `last_week_rank` | integer | Rank of the player last week. |
| `change` | integer | Places gained since last week; null for a player who is new to the list. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_player_roster_status` / `mflPlayerRosterStatus`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `status` | character | R rostered, S starter, NS not starting, IR injured reserve, TS taxi squad. |
| `is_free_agent` | logical | True for a player no franchise has. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_player_scores` / `mflPlayerScores`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `week` | character | Week, or YTD for the season so far. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `score` | numeric | Fantasy points of the player. |
| `available` | logical | True for a player no franchise has. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_players` / `mflPlayers`

| col_name | type | description |
|---|---|---|
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `name` | character | Name of the player, family name first. |
| `position` | character | Position of the player. |
| `team` | character | MyFantasyLeague code of the player's NFL team; FA for a free agent. |
| `is_rookie` | logical | True for a player in the first season. |
| `jersey` | character | Jersey number of the player. |
| `birth_date` | date | Date of birth of the player. |
| `height` | integer | Height of the player in inches. |
| `weight` | integer | Weight of the player in pounds. |
| `college` | character | College the player went to. |
| `draft_year` | integer | Year the player was drafted. |
| `draft_round` | integer | NFL draft round the player was taken in. |
| `draft_pick` | integer | Pick in that round of the NFL draft. |
| `draft_team` | character | Code of the NFL team that drafted the player. |
| `espn_id` | integer | ESPN id of the player. |
| `cbs_id` | integer | CBS Sports id of the player. |
| `stats_id` | integer | STATS id of the player. |
| `stats_global_id` | integer | STATS global id of the player; null where the site has none. |
| `rotowire_id` | integer | RotoWire id of the player. |
| `rotoworld_id` | integer | Rotoworld id of the player. |
| `fleaflicker_id` | integer | Fleaflicker id of the player. |
| `sportradar_id` | character | Sportradar id of the player, a UUID. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_playoff_bracket` / `mflPlayoffBracket`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `bracket_id` | integer | Id of the bracket in the league. |
| `week` | integer | Week of the season. |
| `game_id` | integer | Number of the game in the bracket. |
| `home_seed` | integer | Seed of the home franchise in the bracket. |
| `home_franchise_id` | character | Id of the home franchise; null before it is known. |
| `home_points` | numeric | Points of the home franchise in the game. |
| `home_winner_of_game` | integer | Game of the bracket whose winner is the home franchise. |
| `home_loser_of_game` | integer | Game of the bracket whose loser is the home franchise. |
| `away_seed` | integer | Seed of the away franchise in the bracket. |
| `away_franchise_id` | character | Id of the away franchise; null before it is known. |
| `away_points` | numeric | Points of the away franchise in the game. |
| `away_winner_of_game` | integer | Game of the bracket whose winner is the away franchise. |
| `away_loser_of_game` | integer | Game of the bracket whose loser is the away franchise. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_playoff_brackets` / `mflPlayoffBrackets`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `bracket_id` | integer | Id of the bracket in the league. |
| `name` | character | Name the league gave the bracket. |
| `winner_title` | character | Title the league gives the bracket's winner. |
| `teams` | integer | Franchises in the bracket. |
| `start_week` | integer | Week the bracket starts in. |
| `start_week_games` | integer | Games of the bracket in its first week. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_points_allowed` / `mflPointsAllowed`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `nfl_team` | character | MyFantasyLeague code of the NFL team. |
| `position` | character | Position the points were allowed to. |
| `points` | numeric | Fantasy points the team has allowed to the position. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_projected_scores` / `mflProjectedScores`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `week` | integer | Week of the season. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `score` | numeric | Projected fantasy points of the player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_rosters` / `mflRosters`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `week` | integer | Week of the season. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `status` | character | Where the player is: ROSTER, INJURED_RESERVE or TAXI_SQUAD. |
| `acquired` | character | How the franchise got the player, a draft pick such as 3.04 where drafted. |
| `salary` | numeric | Salary of the player; null in a league without salaries. |
| `contract_year` | character | Year of the contract, as the league counts it; null in a league without contracts. |
| `contract_status` | character | Status of the contract, in the league's own terms. |
| `contract_info` | character | Note on the contract, in the league's own terms. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_rules` / `mflRules`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `positions` | character | Positions the rule is for, separated by a bar. |
| `event` | character | Abbreviation of what is scored, explained by mfl_all_rules(). |
| `points` | character | Points for the event as the site writes them: *6 is six for each one. |
| `range` | character | Range of values the rule applies to, such as 0-10. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_schedule` / `mflSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `week` | integer | Week of the season. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `opponent_id` | character | Id of the franchise on the other side; null for a franchise without an opponent that week. |
| `is_home` | logical | True for the home franchise. |
| `score` | numeric | Points the franchise scored. |
| `result` | character | W, L or T; null before the game is over and for a franchise without an opponent. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_standings` / `mflStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `place` | integer | Place in the order of the standings, from 1. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `franchise_name` | character | Name of the franchise. |
| `wins` | integer | Head-to-head wins of the franchise. |
| `losses` | integer | Head-to-head losses of the franchise. |
| `ties` | integer | Head-to-head ties of the franchise. |
| `win_percentage` | numeric | Share of games won, from 0 to 1. |
| `streak` | character | Current streak, such as W3. |
| `points_for` | numeric | Points the franchise has scored. |
| `average_points_for` | numeric | Points the franchise has scored per week. |
| `points_against` | numeric | Points scored against the franchise. |
| `average_points_against` | numeric | Points scored against the franchise per week. |
| `all_play_percentage` | numeric | Share won, from 0 to 1, had the franchise played every other one each week. |
| `power_rank` | numeric | The site's power rank number; higher is better. |
| `victory_points` | numeric | Victory points of the franchise, in a league that uses them. |
| `blind_bid_balance` | numeric | Money the franchise has left for blind bids. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_top_adds` / `mflTopAdds`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `percent` | numeric | Percentage of leagues. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_top_drops` / `mflTopDrops`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `percent` | numeric | Percentage of leagues. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_top_owns` / `mflTopOwns`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `percent` | numeric | Percentage of leagues. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_top_starters` / `mflTopStarters`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `percent` | numeric | Percentage of leagues. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_top_trades` / `mflTopTrades`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `percent` | numeric | Percentage of leagues. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_trade_bait` / `mflTradeBait`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `offered` | list | Ids of the players and picks on offer; a pick starts with DP or FP. |
| `wanted` | character | What the franchise wants for them, in its own words. |
| `updated_at` | datetime | When the franchise last changed its offer, UTC. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_transactions` / `mflTransactions`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `timestamp` | datetime | When the transaction was made, UTC. |
| `type` | character | Kind of transaction, such as FREE_AGENT, BBID_WAIVER, TRADE, IR or TAXI. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `added` | list | Player ids added; null for a kind that adds none, auction bids included. |
| `dropped` | list | Player ids dropped; null for a kind that drops none. |
| `bid` | numeric | Amount bid: the winning blind bid of a waiver, or an auction's opening, later or winning bid; null for another kind. |
| `bid_player_id` | character | Player an auction bid is for; null for another kind. |
| `trade_partner_id` | character | Id of the other franchise in a trade. |
| `gave_up` | list | Ids of the players and picks franchise_id gave in a trade; a pick starts with DP or FP. |
| `received` | list | Ids of the players and picks franchise_id got in a trade; a pick starts with DP or FP. |
| `activated` | list | Player ids taken off injured reserve. |
| `deactivated` | list | Player ids put on injured reserve. |
| `promoted` | list | Player ids moved up from the taxi squad. |
| `demoted` | list | Player ids moved down to the taxi squad. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_weekly_players` / `mflWeeklyPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `week` | integer | Week of the season. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `player_id` | character | MyFantasyLeague id of the player, text with leading zeros. |
| `status` | character | starter or nonstarter. |
| `score` | numeric | Fantasy points of the player in the week. |
| `in_best_lineup` | logical | True when the player belongs to the lineup that would have scored most. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mfl_weekly_results` / `mflWeeklyResults`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `league_id` | character | MyFantasyLeague id of the league, as text. |
| `week` | integer | Week of the season. |
| `regular_season` | logical | True for a regular season game. |
| `franchise_id` | character | Id of the franchise in the league, text with leading zeros. |
| `opponent_id` | character | Id of the franchise on the other side; null for a franchise without an opponent that week. |
| `is_home` | logical | True for the home franchise. |
| `score` | numeric | Points the franchise scored. |
| `best_score` | numeric | Points the best lineup would have scored. |
| `result` | character | W, L or T; null before the game is over and for a franchise without an opponent. |
| `starters` | list | Player ids of the starters. |
| `bench` | list | Player ids of the players who did not start. |
| `best_lineup` | list | Player ids of the lineup that would have scored most. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/mfl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
