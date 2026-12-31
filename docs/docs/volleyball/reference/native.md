---
title: Native API
sidebar_label: Native API
sidebar_position: 5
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


# `sdv.volleyball` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.volleyball` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.volleyball`.

## Native API — FIVB VIS web service

Flat (non-ESPN) wrappers for [FIVB VIS web service](https://www.fivb.org/VisSDK/VisWebService/). Host: `https://www.fivb.org/vis2009`. Each method is exposed under BOTH its snake_case name `fivb_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.volleyball`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `fivb_beach_matches` / `fivbBeachMatches` | `https://www.fivb.org/vis2009/XmlRequest.asmx` | — | `tournament_id` → `NoTournament` | `parse_fivb_beach_matches` | — |
| `fivb_beach_tournaments` / `fivbBeachTournaments` | `https://www.fivb.org/vis2009/XmlRequest.asmx` | — | `season` → `Season` | `parse_fivb_beach_tournaments` | — |
| `fivb_volleyball_matches` / `fivbVolleyballMatches` | `https://www.fivb.org/vis2009/XmlRequest.asmx` | — | `tournament_id` → `NoTournament`, `first_date` → `FirstDate`, `last_date` → `LastDate` | `parse_fivb_volleyball_matches` | — |
| `fivb_volleyball_tournaments` / `fivbVolleyballTournaments` | `https://www.fivb.org/vis2009/XmlRequest.asmx` | — | `season` → `Seasons` | `parse_fivb_volleyball_tournaments` | — |

### Returns — `fivb_beach_matches` / `fivbBeachMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | FIVB match number across all tournaments. |
| `tournament_id` | integer | FIVB tournament number, separate for volleyball and beach. |
| `match_number` | integer | Number of the match in the tournament. |
| `round_name` | character | Round or pool of the match. |
| `local_date` | date | Date of the match at the venue. |
| `local_time` | character | Start of the match at the venue, HH:MM:SS. |
| `court` | character | Court the match is played on. |
| `team_a_name` | character | Names of the pair, team A. |
| `team_b_name` | character | Names of the pair, team B. |
| `team_a_sets` | integer | Sets won by team A. |
| `team_b_sets` | integer | Sets won by team B. |
| `team_a_set_1` | integer | Points of team A in set 1; null when not played. |
| `team_b_set_1` | integer | Points of team B in set 1; null when not played. |
| `team_a_set_2` | integer | Points of team A in set 2; null when not played. |
| `team_b_set_2` | integer | Points of team B in set 2; null when not played. |
| `team_a_set_3` | integer | Points of team A in set 3; null when not played. |
| `team_b_set_3` | integer | Points of team B in set 3; null when not played. |
| `status` | integer | FIVB status code; finished matches carry 25 in volleyball and 15 on the beach. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fivb_beach_tournaments` / `fivbBeachTournaments`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | FIVB tournament number, separate for volleyball and beach. |
| `code` | character | FIVB code of the tournament. |
| `tournament_name` | character | Name of the tournament. |
| `season` | integer | Season year, such as 2026. |
| `gender` | character | men, women or mixed tournament. |
| `main_draw_start` | date | First day of the main draw. |
| `main_draw_end` | date | Last day of the main draw. |
| `country_code` | character | Host country, two-letter code. |
| `tournament_type` | integer | FIVB code of the kind of tournament. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fivb_volleyball_matches` / `fivbVolleyballMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | FIVB match number across all tournaments. |
| `tournament_id` | integer | FIVB tournament number, separate for volleyball and beach. |
| `match_number` | integer | Number of the match in the tournament. |
| `local_date` | date | Date of the match at the venue. |
| `local_time` | character | Start of the match at the venue, HH:MM:SS. |
| `city` | character | City the match is played in. |
| `hall` | character | Name of the hall. |
| `team_a_code` | character | Three-letter code of team A. |
| `team_a_name` | character | Name of team A. |
| `team_b_code` | character | Three-letter code of team B. |
| `team_b_name` | character | Name of team B. |
| `team_a_sets` | integer | Sets won by team A. |
| `team_b_sets` | integer | Sets won by team B. |
| `team_a_set_1` | integer | Points of team A in set 1; null when not played. |
| `team_b_set_1` | integer | Points of team B in set 1; null when not played. |
| `team_a_set_2` | integer | Points of team A in set 2; null when not played. |
| `team_b_set_2` | integer | Points of team B in set 2; null when not played. |
| `team_a_set_3` | integer | Points of team A in set 3; null when not played. |
| `team_b_set_3` | integer | Points of team B in set 3; null when not played. |
| `team_a_set_4` | integer | Points of team A in set 4; null when not played. |
| `team_b_set_4` | integer | Points of team B in set 4; null when not played. |
| `team_a_set_5` | integer | Points of team A in set 5; null when not played. |
| `team_b_set_5` | integer | Points of team B in set 5; null when not played. |
| `status` | integer | FIVB status code; finished matches carry 25 in volleyball and 15 on the beach. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fivb_volleyball_tournaments` / `fivbVolleyballTournaments`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | FIVB tournament number, separate for volleyball and beach. |
| `tournament_name` | character | Name of the tournament. |
| `season` | integer | Season year, such as 2026. |
| `gender` | character | men, women or mixed tournament. |
| `start_date` | date | First day of the tournament. |
| `end_date` | date | Last day of the tournament. |
| `tournament_type` | integer | FIVB code of the kind of tournament. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — League One Volleyball site

Flat (non-ESPN) wrappers for [League One Volleyball site](https://www.lovb.com). Host: `https://www.lovb.com`. Each method is exposed under BOTH its snake_case name `lovb_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.volleyball`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** The site's terms do not allow automated collection; read them before you call these in bulk.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `lovb_player_match_stats` / `lovbPlayerMatchStats` | `https://www.lovb.com/{season}/schedule/{match}` | `season`\*, `match`\* | — | `parse_lovb_player_match_stats` | — |
| `lovb_player_stats` / `lovbPlayerStats` | `https://www.lovb.com/{season}/league-statistics` | `season`\* | — | `parse_lovb_player_stats` | — |
| `lovb_player_totals` / `lovbPlayerTotals` | `https://www.lovb.com/{season}/league-statistics` | `season`\* | — | `parse_lovb_player_totals` | — |
| `lovb_roster` / `lovbRoster` | `https://www.lovb.com/teams/{team}/roster` | `team`\* | — | `parse_lovb_roster` | — |
| `lovb_schedule` / `lovbSchedule` | `https://www.lovb.com/{season}/schedule` | `season`\* | — | `parse_lovb_schedule` | — |
| `lovb_standings` / `lovbStandings` | `https://www.lovb.com/{season}/standings` | `season`\* | — | `parse_lovb_standings` | — |
| `lovb_team_match_stats` / `lovbTeamMatchStats` | `https://www.lovb.com/{season}/schedule/{match}` | `season`\*, `match`\* | — | `parse_lovb_team_match_stats` | — |
| `lovb_team_stats` / `lovbTeamStats` | `https://www.lovb.com/{season}/league-statistics` | `season`\* | — | `parse_lovb_team_stats` | — |

### Returns — `lovb_player_match_stats` / `lovbPlayerMatchStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, by the year it ends in. |
| `match` | character | Text id of the match, as lovb_player_match_stats() takes it. |
| `match_id` | integer | LOVB id of the match. |
| `part` | character | Part of the match: match, or golden set. |
| `player_id` | integer | LOVB id of the player. |
| `player` | character | Text id of the player. |
| `team` | character | Text id of the club. |
| `opponent` | character | Text id of the other club. |
| `sets_started` | integer | Sets the player started. |
| `sets_played` | integer | Sets the player played in. |
| `points` | integer | Points scored: kills, aces and blocks. |
| `kills` | integer | Attacks that scored. |
| `attack_errors` | integer | Attacks out or in the net. |
| `attacks_blocked` | integer | Attacks the other club blocked for a point. |
| `attack_attempts` | integer | Attacks tried in all. |
| `assists` | integer | Sets that led to a kill. |
| `setting_net` | integer | What the player's sets came to, the top half of setting_efficiency; below zero when they led to more errors than kills. |
| `set_attempts` | integer | Sets to an attacker. |
| `aces` | integer | Serves that scored. |
| `service_errors` | integer | Serves that were errors. |
| `serves_in_play_returned` | integer | Serves the other club passed well enough to run its full offense. |
| `serve_attempts` | integer | Serves hit by the player. |
| `good_receptions` | integer | Receptions that let the club run its full offense. |
| `reception_errors` | integer | Receptions that were errors. |
| `reception_attempts` | integer | Serves the player received. |
| `digs` | integer | Attacks dug up. |
| `dig_attempts` | integer | Attacks the player tried to dig up. |
| `digs_to_attack` | integer | Digs the club turned into an attack. |
| `blocks` | integer | Blocks that scored. |
| `good_block_touches` | integer | Block attempts with a useful touch. |
| `block_attempts` | integer | Blocks the player tried. |
| `kill_percentage` | numeric | Kills as a share of attack attempts. |
| `attack_efficiency` | numeric | Kills less attack errors and blocked attacks, per attempt. |
| `setting_efficiency` | numeric | setting_net per set attempt. |
| `opponent_in_system_percentage` | numeric | Share of the serves in play that let the other club run its full offense; lower is better. |
| `in_system_reception_percentage` | numeric | good_receptions as a share of reception attempts. |
| `dig_percentage` | numeric | Digs as a share of dig attempts. |
| `good_block_touch_percentage` | numeric | good_block_touches as a share of block attempts. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lovb_player_stats` / `lovbPlayerStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, by the year it ends in. |
| `player_id` | integer | LOVB id of the player. |
| `player` | character | Text id of the player. |
| `player_name` | character | Name of the player. |
| `position` | character | Position of the player. |
| `team` | character | Text id of the club. |
| `team_name` | character | Short name of the club. |
| `scope` | character | What the numbers cover: season-totals or average-per-set. |
| `points` | numeric | Points scored: kills, aces and blocks. |
| `points_rank` | integer | Rank in the league by points; null where the site gives none. |
| `kills` | numeric | Attacks that scored. |
| `kills_rank` | integer | Rank in the league by kills; null where the site gives none. |
| `kill_percentage` | numeric | Kills as a share of attack attempts. |
| `kill_percentage_rank` | integer | Rank in the league by kill_percentage; null where the site gives none. |
| `assists` | numeric | Sets that led to a kill. |
| `assists_rank` | integer | Rank in the league by assists; null where the site gives none. |
| `setting_kill_percentage` | numeric | Assists as a share of set attempts. |
| `setting_kill_percentage_rank` | integer | Rank in the league by setting_kill_percentage; null where the site gives none. |
| `setting_efficiency` | numeric | setting_net per set attempt. |
| `setting_efficiency_rank` | integer | Rank in the league by setting_efficiency; null where the site gives none. |
| `aces` | numeric | Serves that scored. |
| `aces_rank` | integer | Rank in the league by aces; null where the site gives none. |
| `opponent_in_system_percentage` | numeric | Share of the serves in play that let the other club run its full offense; lower is better. |
| `opponent_in_system_percentage_rank` | integer | Rank in the league by opponent_in_system_percentage; null where the site gives none. |
| `good_pass_percentage` | numeric | Share of the receptions the site counts as good passes. |
| `good_pass_percentage_rank` | integer | Rank in the league by good_pass_percentage; null where the site gives none. |
| `pass_efficiency` | numeric | Efficiency of the reception, as the site works it out. |
| `pass_efficiency_rank` | integer | Rank in the league by pass_efficiency; null where the site gives none. |
| `blocks` | numeric | Blocks that scored. |
| `blocks_rank` | integer | Rank in the league by blocks; null where the site gives none. |
| `block_percentage` | numeric | Share of block attempts that scored. |
| `block_percentage_rank` | integer | Rank in the league by block_percentage; null where the site gives none. |
| `good_touch_percentage` | numeric | Share of block attempts with a useful touch. |
| `good_touch_percentage_rank` | integer | Rank in the league by good_touch_percentage; null where the site gives none. |
| `digs` | numeric | Attacks dug up. |
| `digs_rank` | integer | Rank in the league by digs; null where the site gives none. |
| `dig_percentage` | numeric | Digs as a share of dig attempts. |
| `dig_percentage_rank` | integer | Rank in the league by dig_percentage; null where the site gives none. |
| `dig_to_attack_percentage` | numeric | Share of dig attempts that led to an attack. |
| `dig_to_attack_percentage_rank` | integer | Rank in the league by dig_to_attack_percentage; null where the site gives none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lovb_player_totals` / `lovbPlayerTotals`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, by the year it ends in. |
| `stage` | character | Part of the season: regular or postseason. |
| `player_id` | integer | LOVB id of the player. |
| `player` | character | Text id of the player. |
| `player_name` | character | Name of the player. |
| `position` | character | Position of the player. |
| `team` | character | Text id of the club. |
| `sets_played` | integer | Sets the player played in. |
| `points` | integer | Points scored: kills, aces and blocks. |
| `kills` | integer | Attacks that scored. |
| `attack_errors` | integer | Attacks out or in the net. |
| `attacks_blocked` | integer | Attacks the other club blocked for a point. |
| `attack_attempts` | integer | Attacks tried in all. |
| `assists` | integer | Sets that led to a kill. |
| `setting_net` | integer | What the player's sets came to, the top half of setting_efficiency; below zero when they led to more errors than kills. |
| `set_attempts` | integer | Sets to an attacker. |
| `aces` | integer | Serves that scored. |
| `service_errors` | integer | Serves that were errors. |
| `serves_in_play_returned` | integer | Serves the other club passed well enough to run its full offense. |
| `serve_attempts` | integer | Serves hit by the player. |
| `good_receptions` | integer | Receptions that let the club run its full offense. |
| `reception_errors` | integer | Receptions that were errors. |
| `reception_attempts` | integer | Serves the player received. |
| `digs` | integer | Attacks dug up. |
| `dig_attempts` | integer | Attacks the player tried to dig up. |
| `digs_to_attack` | integer | Digs the club turned into an attack. |
| `blocks` | integer | Blocks that scored. |
| `good_block_touches` | integer | Block attempts with a useful touch. |
| `block_attempts` | integer | Blocks the player tried. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lovb_roster` / `lovbRoster`

| col_name | type | description |
|---|---|---|
| `team` | character | Text id of the club. |
| `person_id` | integer | LOVB id of the player or coach. |
| `person` | character | Name of the player or coach. |
| `role` | character | Whether the person is a player or a coach. |
| `position` | character | Position of the player. |
| `jersey_number` | integer | Jersey number of the player. |
| `height_inches` | integer | Height of the player in inches. |
| `college` | character | College or earlier club of the player. |
| `title` | character | Job of the coach; null for a player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lovb_schedule` / `lovbSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, by the year it ends in. |
| `match` | character | Text id of the match, as lovb_player_match_stats() takes it. |
| `match_id` | integer | LOVB id of the match. |
| `start_time` | datetime | Start of the match, UTC. |
| `week` | integer | Week of the season. |
| `match_type` | character | Part of the season: regular or postseason. |
| `label` | character | Kind of match as the site tags it, such as Head-to-head or LOVB Playoffs. |
| `event` | character | Special event at the match, or a note on it; null where there is none. |
| `is_over` | logical | Whether the match has been played. |
| `home_team` | character | Text id of the home club. |
| `home_name` | character | Short name of the home club. |
| `home_sets` | integer | Sets the home club won, a golden set included. |
| `away_team` | character | Text id of the visiting club. |
| `away_name` | character | Short name of the visiting club. |
| `away_sets` | integer | Sets the visiting club won, a golden set included. |
| `home_set_1` | integer | Points of the home club in set 1; null where it was not played. |
| `away_set_1` | integer | Points of the visiting club in set 1; null where it was not played. |
| `home_set_2` | integer | Points of the home club in set 2; null where it was not played. |
| `away_set_2` | integer | Points of the visiting club in set 2; null where it was not played. |
| `home_set_3` | integer | Points of the home club in set 3; null where it was not played. |
| `away_set_3` | integer | Points of the visiting club in set 3; null where it was not played. |
| `home_set_4` | integer | Points of the home club in set 4; null where it was not played. |
| `away_set_4` | integer | Points of the visiting club in set 4; null where it was not played. |
| `home_set_5` | integer | Points of the home club in set 5; null where it was not played. |
| `away_set_5` | integer | Points of the visiting club in set 5; null where it was not played. |
| `home_golden_set` | integer | Points of the home club in the golden set, played when a playoff pairing is level after two matches. |
| `away_golden_set` | integer | Points of the visiting club in the golden set, played when a playoff pairing is level after two matches. |
| `venue` | character | Arena of the match. |
| `city` | character | City of the match. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lovb_standings` / `lovbStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, by the year it ends in. |
| `table` | integer | Table the club is in: since 2027, 1 is the Eastern and 2 the Western Conference; before, there is one table. |
| `place` | integer | Place in the table. |
| `team_id` | integer | LOVB id of the club. |
| `team` | character | Text id of the club. |
| `team_name` | character | Short name of the club. |
| `matches_played` | integer | Matches the club has played. |
| `wins` | integer | Matches the club has won. |
| `losses` | integer | Matches the club has lost. |
| `sets_won` | integer | Sets the club has won. |
| `sets_lost` | integer | Sets the club has lost. |
| `points_won` | integer | Rally points the club has won. |
| `points_lost` | integer | Rally points the club has lost. |
| `wins_in_3` | integer | Matches won in three sets. |
| `wins_in_4` | integer | Matches won in four sets. |
| `wins_in_5` | integer | Matches won in five sets. |
| `losses_in_3` | integer | Matches lost in three sets. |
| `losses_in_4` | integer | Matches lost in four sets. |
| `losses_in_5` | integer | Matches lost in five sets. |
| `home_wins` | integer | Matches won at home. |
| `home_losses` | integer | Matches lost at home. |
| `away_wins` | integer | Matches won away. |
| `away_losses` | integer | Matches lost away. |
| `neutral_wins` | integer | Matches won at a neutral site. |
| `neutral_losses` | integer | Matches lost at a neutral site. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lovb_team_match_stats` / `lovbTeamMatchStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, by the year it ends in. |
| `match` | character | Text id of the match, as lovb_player_match_stats() takes it. |
| `match_id` | integer | LOVB id of the match. |
| `team_id` | integer | LOVB id of the club. |
| `team` | character | Text id of the club. |
| `team_name` | character | Short name of the club. |
| `scope` | character | What the numbers cover: this match (match-totals-main-match or its average per set), a golden set, or the season so far. |
| `points` | numeric | Points scored: kills, aces and blocks. |
| `points_rank` | integer | Rank in the league by points; null where the site gives none. |
| `point_scoring_percentage` | numeric | Share of the rallies on its own serve that the club won. |
| `point_scoring_percentage_rank` | integer | Rank in the league by point_scoring_percentage; null where the site gives none. |
| `side_out_percentage` | numeric | Share of the rallies on the other club's serve that the club won. |
| `side_out_percentage_rank` | integer | Rank in the league by side_out_percentage; null where the site gives none. |
| `kills` | numeric | Attacks that scored. |
| `kills_rank` | integer | Rank in the league by kills; null where the site gives none. |
| `kill_percentage` | numeric | Kills as a share of attack attempts. |
| `kill_percentage_rank` | integer | Rank in the league by kill_percentage; null where the site gives none. |
| `attack_efficiency` | numeric | Kills less attack errors and blocked attacks, per attempt. |
| `attack_efficiency_rank` | integer | Rank in the league by attack_efficiency; null where the site gives none. |
| `transition_efficiency` | numeric | Attack efficiency in transition, after a dig rather than after a reception. |
| `transition_efficiency_rank` | integer | Rank in the league by transition_efficiency; null where the site gives none. |
| `attack_errors` | numeric | Attacks out or in the net. |
| `attack_errors_rank` | integer | Rank in the league by attack_errors; null where the site gives none. |
| `assists` | numeric | Sets that led to a kill. |
| `assists_rank` | integer | Rank in the league by assists; null where the site gives none. |
| `aces` | numeric | Serves that scored. |
| `aces_rank` | integer | Rank in the league by aces; null where the site gives none. |
| `opponent_in_system_percentage` | numeric | Share of the serves in play that let the other club run its full offense; lower is better. |
| `opponent_in_system_percentage_rank` | integer | Rank in the league by opponent_in_system_percentage; null where the site gives none. |
| `good_pass_percentage` | numeric | Share of the receptions the site counts as good passes. |
| `good_pass_percentage_rank` | integer | Rank in the league by good_pass_percentage; null where the site gives none. |
| `pass_efficiency` | numeric | Efficiency of the reception, as the site works it out. |
| `pass_efficiency_rank` | integer | Rank in the league by pass_efficiency; null where the site gives none. |
| `blocks` | numeric | Blocks that scored. |
| `blocks_rank` | integer | Rank in the league by blocks; null where the site gives none. |
| `block_percentage` | numeric | Share of block attempts that scored. |
| `block_percentage_rank` | integer | Rank in the league by block_percentage; null where the site gives none. |
| `good_touch_percentage` | numeric | Share of block attempts with a useful touch. |
| `good_touch_percentage_rank` | integer | Rank in the league by good_touch_percentage; null where the site gives none. |
| `digs` | numeric | Attacks dug up. |
| `digs_rank` | integer | Rank in the league by digs; null where the site gives none. |
| `dig_percentage` | numeric | Digs as a share of dig attempts. |
| `dig_percentage_rank` | integer | Rank in the league by dig_percentage; null where the site gives none. |
| `dig_to_attack_percentage` | numeric | Share of dig attempts that led to an attack. |
| `dig_to_attack_percentage_rank` | integer | Rank in the league by dig_to_attack_percentage; null where the site gives none. |
| `dig_to_kill_percentage` | numeric | Share of dig attempts that led to a kill. |
| `dig_to_kill_percentage_rank` | integer | Rank in the league by dig_to_kill_percentage; null where the site gives none. |
| `opponent_points` | numeric | Points the other club scored. |
| `opponent_kills` | numeric | Kills of the other club. |
| `opponent_kill_percentage` | numeric | Kill percentage of the other club. |
| `opponent_attack_efficiency` | numeric | Attack efficiency of the other club. |
| `opponent_blocks` | numeric | Blocks of the other club. |
| `opponent_aces` | numeric | Aces of the other club. |
| `opponent_digs` | numeric | Digs of the other club. |
| `opponent_assists` | numeric | Assists of the other club. |
| `opponent_good_pass_percentage` | numeric | Share of the other club's receptions the site counts as good passes. |
| `opponent_pass_efficiency` | numeric | Efficiency of the other club's reception. |
| `opponent_good_touch_percentage` | numeric | Share of the other club's block attempts with a useful touch. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lovb_team_stats` / `lovbTeamStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, by the year it ends in. |
| `team_id` | integer | LOVB id of the club. |
| `team` | character | Text id of the club. |
| `team_name` | character | Short name of the club. |
| `scope` | character | What the numbers cover: season-totals, average-per-set, or season-highs, one row for the best match in each statistic. |
| `opponent` | character | Text id of the other club in a season-highs row. |
| `match_time` | datetime | Start of the match of a season-highs row, UTC. |
| `points` | numeric | Points scored: kills, aces and blocks. |
| `points_rank` | integer | Rank in the league by points; null where the site gives none. |
| `point_scoring_percentage` | numeric | Share of the rallies on its own serve that the club won. |
| `point_scoring_percentage_rank` | integer | Rank in the league by point_scoring_percentage; null where the site gives none. |
| `side_out_percentage` | numeric | Share of the rallies on the other club's serve that the club won. |
| `side_out_percentage_rank` | integer | Rank in the league by side_out_percentage; null where the site gives none. |
| `kills` | numeric | Attacks that scored. |
| `kills_rank` | integer | Rank in the league by kills; null where the site gives none. |
| `kill_percentage` | numeric | Kills as a share of attack attempts. |
| `kill_percentage_rank` | integer | Rank in the league by kill_percentage; null where the site gives none. |
| `attack_efficiency` | numeric | Kills less attack errors and blocked attacks, per attempt. |
| `attack_efficiency_rank` | integer | Rank in the league by attack_efficiency; null where the site gives none. |
| `transition_efficiency` | numeric | Attack efficiency in transition, after a dig rather than after a reception. |
| `transition_efficiency_rank` | integer | Rank in the league by transition_efficiency; null where the site gives none. |
| `attack_errors` | numeric | Attacks out or in the net. |
| `attack_errors_rank` | integer | Rank in the league by attack_errors; null where the site gives none. |
| `assists` | numeric | Sets that led to a kill. |
| `assists_rank` | integer | Rank in the league by assists; null where the site gives none. |
| `aces` | numeric | Serves that scored. |
| `aces_rank` | integer | Rank in the league by aces; null where the site gives none. |
| `opponent_in_system_percentage` | numeric | Share of the serves in play that let the other club run its full offense; lower is better. |
| `opponent_in_system_percentage_rank` | integer | Rank in the league by opponent_in_system_percentage; null where the site gives none. |
| `good_pass_percentage` | numeric | Share of the receptions the site counts as good passes. |
| `good_pass_percentage_rank` | integer | Rank in the league by good_pass_percentage; null where the site gives none. |
| `pass_efficiency` | numeric | Efficiency of the reception, as the site works it out. |
| `pass_efficiency_rank` | integer | Rank in the league by pass_efficiency; null where the site gives none. |
| `blocks` | numeric | Blocks that scored. |
| `blocks_rank` | integer | Rank in the league by blocks; null where the site gives none. |
| `block_percentage` | numeric | Share of block attempts that scored. |
| `block_percentage_rank` | integer | Rank in the league by block_percentage; null where the site gives none. |
| `good_touch_percentage` | numeric | Share of block attempts with a useful touch. |
| `good_touch_percentage_rank` | integer | Rank in the league by good_touch_percentage; null where the site gives none. |
| `digs` | numeric | Attacks dug up. |
| `digs_rank` | integer | Rank in the league by digs; null where the site gives none. |
| `dig_percentage` | numeric | Digs as a share of dig attempts. |
| `dig_percentage_rank` | integer | Rank in the league by dig_percentage; null where the site gives none. |
| `dig_to_attack_percentage` | numeric | Share of dig attempts that led to an attack. |
| `dig_to_attack_percentage_rank` | integer | Rank in the league by dig_to_attack_percentage; null where the site gives none. |
| `dig_to_kill_percentage` | numeric | Share of dig attempts that led to a kill. |
| `dig_to_kill_percentage_rank` | integer | Rank in the league by dig_to_kill_percentage; null where the site gives none. |
| `opponent_points` | numeric | Points the other club scored. |
| `opponent_kills` | numeric | Kills of the other club. |
| `opponent_kill_percentage` | numeric | Kill percentage of the other club. |
| `opponent_attack_efficiency` | numeric | Attack efficiency of the other club. |
| `opponent_blocks` | numeric | Blocks of the other club. |
| `opponent_aces` | numeric | Aces of the other club. |
| `opponent_digs` | numeric | Digs of the other club. |
| `opponent_assists` | numeric | Assists of the other club. |
| `opponent_good_pass_percentage` | numeric | Share of the other club's receptions the site counts as good passes. |
| `opponent_pass_efficiency` | numeric | Efficiency of the other club's reception. |
| `opponent_good_touch_percentage` | numeric | Share of the other club's block attempts with a useful touch. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — Major League Volleyball site API

Flat (non-ESPN) wrappers for [Major League Volleyball site API](https://mlvb.com). Host: `https://mlvb.com`. Each method is exposed under BOTH its snake_case name `mlv_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.volleyball`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** The site's terms do not allow automated collection; read them before you call these in bulk.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `mlv_player_match_stats` / `mlvPlayerMatchStats` | `https://mlvb.com/api/volley-station/match-stats-sheet` | — | `match_id` → `filter[schedule_event_id]`, `season_id` → `filter[season_id]`, `team_id` → `filter[team_id]`, `player_id` → `filter[player_id]` | `parse_mlv_player_match_stats` | — |
| `mlv_player_stats` / `mlvPlayerStats` | `https://mlvb.com/api/volley-station/player-stats` | — | `season_id` → `filter[season_id]`, `team_id` → `filter[team_id]`, `player_id` → `filter[player_id]` | `parse_mlv_player_stats` | — |
| `mlv_roster` / `mlvRoster` | `https://mlvb.com/api/rosters/{roster_id}/player-rosters` | `roster_id`\* | — | `parse_mlv_roster` | — |
| `mlv_rosters` / `mlvRosters` | `https://mlvb.com/api/rosters` | — | `season_id` → `filter[season_id]` | `parse_mlv_rosters` | — |
| `mlv_schedule` / `mlvSchedule` | `https://mlvb.com/api/schedule-events` | — | `season_id` → `filter[season_id]` | `parse_mlv_schedule` | — |
| `mlv_seasons` / `mlvSeasons` | `https://mlvb.com/api/schedules` | — | — | `parse_mlv_seasons` | — |
| `mlv_standings` / `mlvStandings` | `https://mlvb.com/api/standings` | — | `schedule_id` → `filter[schedule_id]` | `parse_mlv_standings` | — |
| `mlv_team_match_stats` / `mlvTeamMatchStats` | `https://mlvb.com/api/volley-station/team-stats/by/match` | — | `season_id` → `filter[season_id]`, `team_id` → `filter[team_id]` | `parse_mlv_team_match_stats` | — |
| `mlv_team_stats` / `mlvTeamStats` | `https://mlvb.com/api/volley-station/team-stats` | — | `season_id` → `filter[season_id]` | `parse_mlv_team_stats` | — |
| `mlv_teams` / `mlvTeams` | `https://mlvb.com/api/teams` | — | — | `parse_mlv_teams` | — |

### Returns — `mlv_player_match_stats` / `mlvPlayerMatchStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id, as in mlv_schedule(). |
| `start_time` | datetime | Start of the match, UTC. |
| `season_id` | integer | Season id, as in mlv_seasons(). |
| `team_id` | integer | Club id, as in mlv_teams(). |
| `team` | character | Name of the club. |
| `opponent_id` | integer | Club id of the other club. |
| `is_home` | logical | Whether the club played at home. |
| `player_id` | integer | Player id, the same in every season. |
| `player` | character | Name of the player. |
| `jersey_number` | integer | Jersey number of the player. |
| `is_libero` | logical | Whether the player was a libero in the match. |
| `sets_played` | integer | Sets played in all. |
| `points` | integer | Points scored: kills, aces and blocks. |
| `side_out_points` | integer | Points scored on the other club's serve. |
| `break_points` | integer | Points scored on the own serve. |
| `kills` | integer | Attacks that scored. |
| `attack_errors` | integer | Attacks that lost the point: attack_error and attack_half_point. |
| `attack_attempts` | integer | Attacks tried in all. |
| `hitting_efficiency` | numeric | Kills less attack errors, blocked attacks included, per attempt. |
| `assists` | integer | Sets that led to a kill. |
| `aces` | integer | Serves that scored. |
| `service_errors` | integer | Serves that were errors. |
| `blocks` | integer | Blocks that scored. |
| `digs` | integer | Attacks dug up. |
| `ball_handling_errors` | integer | Ball handling errors called. |
| `side_out_attempts` | integer | Rallies on the other club's serve the site counts for the row. |
| `side_out_errors` | integer | Errors on the other club's serve. |
| `break_point_attempts` | integer | Rallies on the own serve the site counts for the row. |
| `break_point_errors` | integer | Errors on the own serve. |
| `serve_error` | integer | Serves graded an error. |
| `serve_win` | integer | Serves graded a point, the aces. |
| `serve_minus` | integer | Serves the statistician graded negative (the grade "-"). |
| `serve_plus` | integer | Serves the statistician graded positive (the grade "+"). |
| `serve_half_point` | integer | Serves the statistician graded with "/". |
| `serve_exclamation` | integer | Serves the statistician graded with "!". |
| `reception_error` | integer | Receptions graded an error. |
| `reception_win` | integer | Receptions graded perfect. |
| `reception_minus` | integer | Receptions the statistician graded negative (the grade "-"). |
| `reception_plus` | integer | Receptions the statistician graded positive (the grade "+"). |
| `reception_half_point` | integer | Receptions the statistician graded with "/". |
| `reception_exclamation` | integer | Receptions the statistician graded with "!". |
| `attack_error` | integer | Attacks graded an error, out or in the net. |
| `attack_win` | integer | Attacks graded a point, the kills. |
| `attack_minus` | integer | Attacks the statistician graded negative (the grade "-"). |
| `attack_plus` | integer | Attacks the statistician graded positive (the grade "+"). |
| `attack_half_point` | integer | Attacks that were blocked for a point (the grade "/"). |
| `attack_exclamation` | integer | Attacks the statistician graded with "!". |
| `first_ball_error` | integer | First attacks after a reception graded an error. |
| `first_ball_win` | integer | First attacks after a reception graded a point. |
| `first_ball_minus` | integer | First attacks after a reception the statistician graded negative (the grade "-"). |
| `first_ball_plus` | integer | First attacks after a reception the statistician graded positive (the grade "+"). |
| `first_ball_half_point` | integer | First attacks after a reception that were blocked for a point (the grade "/"). |
| `first_ball_exclamation` | integer | First attacks after a reception the statistician graded with "!". |
| `positive_blocks` | integer | Block touches graded positive. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_player_stats` / `mlvPlayerStats`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | Season id, as in mlv_seasons(). |
| `player_id` | integer | Player id, the same in every season. |
| `player` | character | Name of the player. |
| `team_id` | integer | Club id, as in mlv_teams(). |
| `team` | character | Name of the club. |
| `roster_id` | integer | Roster id, as in mlv_rosters(). |
| `player_roster_id` | integer | Id of the player on this roster. |
| `matches_played` | integer | Matches played in the regular season. |
| `matches_won` | integer | Of those matches, the ones won. |
| `sets_played` | integer | Sets played in all. |
| `sets_won` | integer | Sets won in all. |
| `points` | integer | Points scored: kills, aces and blocks. |
| `side_out_points` | integer | Points scored on the other club's serve. |
| `break_points` | integer | Points scored on the own serve. |
| `kills` | integer | Attacks that scored. |
| `attack_attempts` | integer | Attacks tried in all. |
| `kill_percentage` | numeric | Kills as a share of attack attempts. |
| `hitting_efficiency` | numeric | Kills less attack errors, blocked attacks included, per attempt. |
| `assists` | integer | Sets that led to a kill. |
| `aces` | integer | Serves that scored. |
| `blocks` | integer | Blocks that scored. |
| `digs` | integer | Attacks dug up. |
| `side_out_attempts` | integer | Rallies on the other club's serve the site counts for the row. |
| `break_point_attempts` | integer | Rallies on the own serve the site counts for the row. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_roster` / `mlvRoster`

| col_name | type | description |
|---|---|---|
| `roster_id` | integer | Roster id, as in mlv_rosters(). |
| `player_roster_id` | integer | Id of the player on this roster. |
| `player_id` | integer | Player id, the same in every season. |
| `player` | character | Name of the player. |
| `jersey_number` | integer | Jersey number of the player. |
| `position` | character | Position of the player. |
| `position_abbreviation` | character | Short code of the position. |
| `height_inches` | integer | Height of the player in inches. |
| `college` | character | College of the player. |
| `hometown` | character | Hometown of the player. |
| `years_in_league` | integer | Seasons the player has been in the league. |
| `roster_status` | character | State of the player on the roster, such as current. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_rosters` / `mlvRosters`

| col_name | type | description |
|---|---|---|
| `roster_id` | integer | Roster id, as in mlv_rosters(). |
| `season_id` | integer | Season id, as in mlv_seasons(). |
| `team_id` | integer | Club id, as in mlv_teams(). |
| `team` | character | Name of the club. |
| `roster` | character | Name of the roster on the site. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_schedule` / `mlvSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id, as in mlv_schedule(). |
| `season_id` | integer | Season id, as in mlv_seasons(). |
| `start_time` | datetime | Start of the match, UTC. |
| `is_time_tba` | logical | Whether the start time is still to be announced. |
| `status` | character | State of the match, such as scheduled or completed. |
| `home_team_id` | integer | Club id of the home club. |
| `home_team` | character | Name of the home club, without the playoff seed the site puts before it. At a neutral site it is the club the schedule lists as host, which the statistics do not always count as at home. |
| `home_sets` | integer | Sets the home club won. |
| `away_team_id` | integer | Club id of the visiting club. |
| `away_team` | character | Name of the visiting club, without the playoff seed the site puts before it. |
| `away_sets` | integer | Sets the visiting club won. |
| `is_neutral` | logical | Whether the match is at a neutral site. |
| `arena` | character | Arena of the match. |
| `title` | character | Title of the match on the site. |
| `label` | character | Label the site puts on a match, such as Banner Night; null for most. |
| `volley_station_match_id` | integer | Id of the match at Volley Station, the league's statistics provider. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_seasons` / `mlvSeasons`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, the calendar year it is played in. |
| `season_id` | integer | Season id, as in mlv_seasons(). |
| `schedule_id` | integer | Schedule id, as in mlv_seasons(); the one mlv_standings() takes. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_standings` / `mlvStandings`

| col_name | type | description |
|---|---|---|
| `schedule_id` | integer | Schedule id, as in mlv_seasons(); the one mlv_standings() takes. |
| `place` | integer | Place in the table. |
| `team_id` | integer | Club id, as in mlv_teams(). |
| `team` | character | Name of the club. |
| `wins` | integer | Matches the club won. |
| `losses` | integer | Matches the club lost. |
| `win_percentage` | numeric | Share of its matches the club won. |
| `standings_points` | integer | Table points: 3 for a win in three or four sets, 2 for a win in five, 1 for a loss in five. |
| `home_wins` | integer | Matches won at home. |
| `home_losses` | integer | Matches lost at home. |
| `away_wins` | integer | Matches won away. |
| `away_losses` | integer | Matches lost away. |
| `neutral_wins` | integer | Matches won at a neutral site. |
| `neutral_losses` | integer | Matches lost at a neutral site. |
| `wins_3_0` | integer | Matches won three sets to none. |
| `wins_3_1` | integer | Matches won three sets to one. |
| `wins_3_2` | integer | Matches won three sets to two. |
| `losses_2_3` | integer | Matches lost two sets to three. |
| `sets_won` | integer | Sets won in all. |
| `sets_lost` | integer | Sets lost in all. |
| `points_won` | integer | Rally points won. |
| `points_lost` | integer | Rally points lost. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_team_match_stats` / `mlvTeamMatchStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id, as in mlv_schedule(). |
| `start_time` | datetime | Start of the match, UTC. |
| `team_id` | integer | Club id, as in mlv_teams(). |
| `team` | character | Name of the club. |
| `opponent_id` | integer | Club id of the other club. |
| `opponent` | character | Name of the other club. |
| `is_winner` | logical | Whether the club won the match. |
| `sets_played` | integer | Sets played in all. |
| `sets_won` | integer | Sets won in all. |
| `points` | integer | Points scored: kills, aces and blocks. |
| `side_out_points` | integer | Points scored on the other club's serve. |
| `break_points` | integer | Points scored on the own serve. |
| `kills` | integer | Attacks that scored. |
| `attack_attempts` | integer | Attacks tried in all. |
| `kill_percentage` | numeric | Kills as a share of attack attempts. |
| `hitting_efficiency` | numeric | Kills less attack errors, blocked attacks included, per attempt. |
| `assists` | integer | Sets that led to a kill. |
| `aces` | integer | Serves that scored. |
| `blocks` | integer | Blocks that scored. |
| `digs` | integer | Attacks dug up. |
| `side_out_attempts` | integer | Rallies on the other club's serve the site counts for the row. |
| `break_point_attempts` | integer | Rallies on the own serve the site counts for the row. |
| `opponent_kill_percentage` | numeric | Kills of the other side as a share of its attack attempts. |
| `opponent_hitting_efficiency` | numeric | Hitting efficiency of the other side. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_team_stats` / `mlvTeamStats`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | Season id, as in mlv_seasons(). |
| `team_id` | integer | Club id, as in mlv_teams(). |
| `team` | character | Name of the club. |
| `roster_id` | integer | Roster id, as in mlv_rosters(). |
| `matches_played` | integer | Matches played in the regular season. |
| `matches_won` | integer | Of those matches, the ones won. |
| `sets_played` | integer | Sets played in all. |
| `sets_won` | integer | Sets won in all. |
| `points` | integer | Points scored: kills, aces and blocks. |
| `side_out_points` | integer | Points scored on the other club's serve. |
| `break_points` | integer | Points scored on the own serve. |
| `kills` | integer | Attacks that scored. |
| `attack_attempts` | integer | Attacks tried in all. |
| `kill_percentage` | numeric | Kills as a share of attack attempts. |
| `hitting_efficiency` | numeric | Kills less attack errors, blocked attacks included, per attempt. |
| `assists` | integer | Sets that led to a kill. |
| `aces` | integer | Serves that scored. |
| `blocks` | integer | Blocks that scored. |
| `digs` | integer | Attacks dug up. |
| `side_out_attempts` | integer | Rallies on the other club's serve the site counts for the row. |
| `break_point_attempts` | integer | Rallies on the own serve the site counts for the row. |
| `opponent_kills` | integer | Kills of the other clubs. |
| `opponent_attack_attempts` | integer | Attacks the other clubs tried. |
| `opponent_kill_percentage` | numeric | Kills of the other side as a share of its attack attempts. |
| `opponent_hitting_efficiency` | numeric | Hitting efficiency of the other side. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mlv_teams` / `mlvTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Club id, as in mlv_teams(). |
| `team` | character | Name of the club; the site also lists all-star teams, such as Team Collier, and placeholders, such as No. 1 seed. |
| `abbreviation` | character | Short code of the club. |
| `slug` | character | Text id of the club in the site's links. |
| `color` | character | Color of the club, as a hex code. |
| `text_color` | character | Text color that goes with the club's color, as a hex code. |
| `current_roster_id` | integer | Roster id of the newest season the site has a roster for; null for a club yet to play and for a placeholder. |
| `current_season_id` | integer | Season id of the newest season the site has the club in; an older one for a past club, null for a placeholder and most all-star teams. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/fivb.yaml (vendored from sdv-py) + tools/codegen/endpoints/lovb.yaml (vendored from sdv-py) + tools/codegen/endpoints/mlv.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
