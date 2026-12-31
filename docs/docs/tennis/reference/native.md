---
title: Native API
sidebar_label: Native API
sidebar_position: 4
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


# `sdv.tennis` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.tennis` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.tennis`.

## Native API — WTA API

Flat (non-ESPN) wrappers for [WTA API](https://www.wtatennis.com). Host: `https://api.wtatennis.com/tennis`. Each method is exposed under BOTH its snake_case name `wta_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.tennis`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented API behind wtatennis.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `wta_head_to_head` / `wtaHeadToHead` | `https://api.wtatennis.com/tennis/players/{player_id}/headtohead/{opponent_id}` | `player_id`\*, `opponent_id`\* | — | `parse_wta_head_to_head` | — |
| `wta_live_matches` / `wtaLiveMatches` | `https://api.wtatennis.com/tennis/matches/global` | — | — | `parse_wta_live_matches` | — |
| `wta_match_score` / `wtaMatchScore` | `https://api.wtatennis.com/tennis/tournaments/{tournament_id}/{year}/matches/{match_id}/score` | `tournament_id`\*, `year`\*, `match_id`\* | — | `parse_wta_match_score` | — |
| `wta_match_stats` / `wtaMatchStats` | `https://api.wtatennis.com/tennis/tournaments/{tournament_id}/{year}/matches/{match_id}/stats` | `tournament_id`\*, `year`\*, `match_id`\* | — | `parse_wta_match_stats` | — |
| `wta_player` / `wtaPlayer` | `https://api.wtatennis.com/tennis/players/{player_id}` | `player_id`\* | — | `parse_wta_player` | — |
| `wta_player_matches` / `wtaPlayerMatches` | `https://api.wtatennis.com/tennis/players/{player_id}/matches` | `player_id`\* | `year`, `discipline`, `page` | `parse_wta_player_matches` | — |
| `wta_player_ranking_history` / `wtaPlayerRankingHistory` | `https://api.wtatennis.com/tennis/players/{player_id}/ranking` | `player_id`\* | — | `parse_wta_player_ranking_history` | — |
| `wta_player_season` / `wtaPlayerSeason` | `https://api.wtatennis.com/tennis/players/{player_id}/year/{year}` | `player_id`\*, `year`\* | — | `parse_wta_player_season` | — |
| `wta_players` / `wtaPlayers` | `https://api.wtatennis.com/tennis/players` | — | `name`, `page` | `parse_wta_players` | — |
| `wta_rankings` / `wtaRankings` | `https://api.wtatennis.com/tennis/players/ranked` | — | `discipline`, `date` → `at`, `page` | `parse_wta_rankings` | — |
| `wta_tournament` / `wtaTournament` | `https://api.wtatennis.com/tennis/tournaments/{tournament_id}/{year}` | `tournament_id`\*, `year`\* | — | `parse_wta_tournament` | — |
| `wta_tournament_draw` / `wtaTournamentDraw` | `https://api.wtatennis.com/tennis/tournaments/{tournament_id}/{year}/draw` | `tournament_id`\*, `year`\* | — | `parse_wta_tournament_draw` | — |
| `wta_tournament_matches` / `wtaTournamentMatches` | `https://api.wtatennis.com/tennis/tournaments/{tournament_id}/{year}/matches` | `tournament_id`\*, `year`\* | — | `parse_wta_tournament_matches` | — |
| `wta_tournament_players` / `wtaTournamentPlayers` | `https://api.wtatennis.com/tennis/tournaments/{tournament_id}/{year}/players` | `tournament_id`\*, `year`\* | — | `parse_wta_tournament_players` | — |
| `wta_tournaments` / `wtaTournaments` | `https://api.wtatennis.com/tennis/tournaments/` | — | `from_date` → `from`, `to_date` → `to`, `page` | `parse_wta_tournaments` | — |

### Returns — `wta_head_to_head` / `wtaHeadToHead`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `tournament` | character | Tournament name as the WTA registers it, often the city. |
| `level` | character | Tournament level as the WTA codes it, such as GS for a Grand Slam. |
| `start_date` | date | First day of the tournament, not of the match. |
| `city` | character | City the tournament is played in. |
| `country` | character | Country the tournament is played in. |
| `surface` | character | Playing surface in capitals, such as HARD. |
| `discipline` | character | singles or doubles. |
| `draw` | character | main or qualifying. |
| `round` | character | Round as the WTA writes it, such as R32, Q or F. |
| `round_number` | integer | Order of the round within the draw, from 1. |
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `player` | character | Full name of the player. |
| `player_country` | character | Player's country as a three-letter code. |
| `partner_id` | integer | WTA player id of the player's partner; missing in singles. |
| `partner` | character | Full name of the player's partner; missing in singles. |
| `partner_country` | character | Partner's country as a three-letter code. |
| `opponent_id` | integer | WTA player id of the opponent; missing for a bye. |
| `opponent` | character | Full name of the opponent; missing for a bye. |
| `opponent_country` | character | Opponent's country as a three-letter code. |
| `opponent_partner_id` | integer | WTA player id of the opponent's partner; missing in singles. |
| `opponent_partner` | character | Full name of the opponent's partner; missing in singles. |
| `opponent_partner_country` | character | Country of the opponent's partner as a three-letter code. |
| `player_rank` | integer | Player's ranking at the time; missing when the WTA has none. |
| `opponent_rank` | integer | Opponent's ranking at the time; missing when the WTA has none. |
| `player_seed` | integer | Player's seed; missing when unseeded. |
| `opponent_seed` | integer | Opponent's seed; missing when unseeded. |
| `player_entry` | character | How the player entered, as the WTA codes it (Q qualifier, W wild card, L lucky loser); missing for a direct entry. |
| `opponent_entry` | character | How the opponent entered, as the WTA codes it (Q qualifier, W wild card, L lucky loser); missing for a direct entry. |
| `won` | logical | True when the player won the match. |
| `outcome` | character | How the match ended: completed, retired, walkover or bye. |
| `score` | character | Score by set, winner first. |
| `ranking_points` | number | Ranking points the player earned at the tournament. |
| `prize_money` | number | Prize money the player earned at the tournament, in US dollars. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_live_matches` / `wtaLiveMatches`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `tournament` | character | Tournament name as the WTA registers it, often the city. |
| `level` | character | Tournament level, such as Grand Slam or WTA 1000. |
| `surface` | character | Playing surface, such as Hard, Clay or Grass. |
| `match_id` | character | Match id within the edition, such as LS122. |
| `discipline` | character | singles or doubles. |
| `draw` | character | main or qualifying. |
| `round` | character | Round: a number from 1, then Q quarterfinal, S semifinal, F final; missing where the WTA has none. |
| `state` | character | State of the match as the WTA codes it; F is finished. |
| `start_time` | datetime | Start time of the match (UTC). |
| `duration` | character | Playing time as HH:MM:SS. |
| `court` | character | Court the match is played on. |
| `player_a_id` | integer | WTA player id of the player on side a. |
| `player_a` | character | Name of the player on side a. |
| `player_a_country` | character | Country of the player on side a as a three-letter code. |
| `partner_a_id` | integer | WTA player id of the second player on side a; missing in singles. |
| `partner_a` | character | Name of the second player on side a; missing in singles. |
| `partner_a_country` | character | Country of the second player on side a as a three-letter code. |
| `seed_a` | integer | Seed of side a; missing when unseeded. |
| `entry_a` | character | How side a entered, as the WTA codes it, such as Q, Wc or Ll; missing for a direct entry. |
| `player_b_id` | integer | WTA player id of the player on side b. |
| `player_b` | character | Name of the player on side b. |
| `player_b_country` | character | Country of the player on side b as a three-letter code. |
| `partner_b_id` | integer | WTA player id of the second player on side b; missing in singles. |
| `partner_b` | character | Name of the second player on side b; missing in singles. |
| `partner_b_country` | character | Country of the second player on side b as a three-letter code. |
| `seed_b` | integer | Seed of side b; missing when unseeded. |
| `entry_b` | character | How side b entered, as the WTA codes it, such as Q, Wc or Ll; missing for a direct entry. |
| `winner` | character | Side that won, a or b; missing until the match ends. |
| `outcome` | character | How the match ended: completed, retired or walkover. |
| `score` | character | Score by set, winner first. |
| `sets_played` | integer | Sets played in the match. |
| `set1_a` | integer | Games side a won in set 1; missing when the set was not played. |
| `set1_b` | integer | Games side b won in set 1; missing when the set was not played. |
| `set1_tiebreak` | integer | Tiebreak points of the side that lost set 1; missing without a tiebreak. |
| `set2_a` | integer | Games side a won in set 2; missing when the set was not played. |
| `set2_b` | integer | Games side b won in set 2; missing when the set was not played. |
| `set2_tiebreak` | integer | Tiebreak points of the side that lost set 2; missing without a tiebreak. |
| `set3_a` | integer | Games side a won in set 3; missing when the set was not played. |
| `set3_b` | integer | Games side b won in set 3; missing when the set was not played. |
| `set3_tiebreak` | integer | Tiebreak points of the side that lost set 3; missing without a tiebreak. |
| `point_a` | character | Points of side a in the current game; missing after the match. |
| `point_b` | character | Points of side b in the current game; missing after the match. |
| `serving` | character | Side that is serving, as the WTA codes it; missing after the match. |
| `last_updated` | datetime | Time of the last update of the score (UTC). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_match_score` / `wtaMatchScore`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `tournament` | character | Tournament name as the WTA registers it, often the city. |
| `level` | character | Tournament level, such as Grand Slam or WTA 1000. |
| `surface` | character | Playing surface, such as Hard, Clay or Grass. |
| `match_id` | character | Match id within the edition, such as LS122. |
| `discipline` | character | singles or doubles. |
| `draw` | character | main or qualifying. |
| `round` | character | Round: a number from 1, then Q quarterfinal, S semifinal, F final; missing where the WTA has none. |
| `state` | character | State of the match as the WTA codes it; F is finished. |
| `start_time` | datetime | Start time of the match (UTC). |
| `duration` | character | Playing time as HH:MM:SS. |
| `court` | character | Court the match is played on. |
| `player_a_id` | integer | WTA player id of the player on side a. |
| `player_a` | character | Name of the player on side a. |
| `player_a_country` | character | Country of the player on side a as a three-letter code. |
| `partner_a_id` | integer | WTA player id of the second player on side a; missing in singles. |
| `partner_a` | character | Name of the second player on side a; missing in singles. |
| `partner_a_country` | character | Country of the second player on side a as a three-letter code. |
| `seed_a` | integer | Seed of side a; missing when unseeded. |
| `entry_a` | character | How side a entered, as the WTA codes it, such as Q, Wc or Ll; missing for a direct entry. |
| `player_b_id` | integer | WTA player id of the player on side b. |
| `player_b` | character | Name of the player on side b. |
| `player_b_country` | character | Country of the player on side b as a three-letter code. |
| `partner_b_id` | integer | WTA player id of the second player on side b; missing in singles. |
| `partner_b` | character | Name of the second player on side b; missing in singles. |
| `partner_b_country` | character | Country of the second player on side b as a three-letter code. |
| `seed_b` | integer | Seed of side b; missing when unseeded. |
| `entry_b` | character | How side b entered, as the WTA codes it, such as Q, Wc or Ll; missing for a direct entry. |
| `winner` | character | Side that won, a or b; missing until the match ends. |
| `outcome` | character | How the match ended: completed, retired or walkover. |
| `score` | character | Score by set, winner first. |
| `sets_played` | integer | Sets played in the match. |
| `set1_a` | integer | Games side a won in set 1; missing when the set was not played. |
| `set1_b` | integer | Games side b won in set 1; missing when the set was not played. |
| `set1_tiebreak` | integer | Tiebreak points of the side that lost set 1; missing without a tiebreak. |
| `set2_a` | integer | Games side a won in set 2; missing when the set was not played. |
| `set2_b` | integer | Games side b won in set 2; missing when the set was not played. |
| `set2_tiebreak` | integer | Tiebreak points of the side that lost set 2; missing without a tiebreak. |
| `set3_a` | integer | Games side a won in set 3; missing when the set was not played. |
| `set3_b` | integer | Games side b won in set 3; missing when the set was not played. |
| `set3_tiebreak` | integer | Tiebreak points of the side that lost set 3; missing without a tiebreak. |
| `point_a` | character | Points of side a in the current game; missing after the match. |
| `point_b` | character | Points of side b in the current game; missing after the match. |
| `serving` | character | Side that is serving, as the WTA codes it; missing after the match. |
| `last_updated` | datetime | Time of the last update of the score (UTC). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_match_stats` / `wtaMatchStats`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `match_id` | character | Match id within the edition, such as LS122. |
| `set_number` | integer | Set the row covers; 0 is the whole match. |
| `side` | character | Side of the match, a or b, as in wta_tournament_matches. |
| `aces` | integer | Aces served by the side. |
| `second_serve_aces` | integer | Aces on a second serve. |
| `double_faults` | integer | Double faults by the side. |
| `first_serve_points_won` | integer | Points won on first serve. |
| `first_serve_points_played` | integer | Points played on first serve. |
| `service_points_won` | integer | Points won on serve. |
| `service_points_played` | integer | Points played on serve. |
| `service_games_played` | integer | Service games played. |
| `break_points_converted` | integer | Break points won on the opponent's serve. |
| `break_point_chances` | integer | Break points played on the opponent's serve. |
| `total_points_won` | integer | Points won, serving and returning. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_player` / `wtaPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Player's country as a three-letter code. |
| `birth_date` | date | Player's date of birth. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_player_matches` / `wtaPlayerMatches`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `tournament` | character | Tournament name as the WTA registers it, often the city. |
| `level` | character | Tournament level as the WTA codes it, such as GS for a Grand Slam. |
| `start_date` | date | First day of the tournament, not of the match. |
| `city` | character | City the tournament is played in. |
| `country` | character | Country the tournament is played in. |
| `surface` | character | Playing surface in capitals, such as HARD. |
| `discipline` | character | singles or doubles. |
| `draw` | character | main or qualifying. |
| `round` | character | Round as the WTA writes it, such as R32, Q or F. |
| `round_number` | integer | Order of the round within the draw, from 1. |
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `player` | character | Full name of the player. |
| `player_country` | character | Player's country as a three-letter code. |
| `partner_id` | integer | WTA player id of the player's partner; missing in singles. |
| `partner` | character | Full name of the player's partner; missing in singles. |
| `partner_country` | character | Partner's country as a three-letter code. |
| `opponent_id` | integer | WTA player id of the opponent; missing for a bye. |
| `opponent` | character | Full name of the opponent; missing for a bye. |
| `opponent_country` | character | Opponent's country as a three-letter code. |
| `opponent_partner_id` | integer | WTA player id of the opponent's partner; missing in singles. |
| `opponent_partner` | character | Full name of the opponent's partner; missing in singles. |
| `opponent_partner_country` | character | Country of the opponent's partner as a three-letter code. |
| `player_rank` | integer | Player's ranking at the time; missing when the WTA has none. |
| `opponent_rank` | integer | Opponent's ranking at the time; missing when the WTA has none. |
| `player_seed` | integer | Player's seed; missing when unseeded. |
| `opponent_seed` | integer | Opponent's seed; missing when unseeded. |
| `player_entry` | character | How the player entered, as the WTA codes it (Q qualifier, W wild card, L lucky loser); missing for a direct entry. |
| `opponent_entry` | character | How the opponent entered, as the WTA codes it (Q qualifier, W wild card, L lucky loser); missing for a direct entry. |
| `won` | logical | True when the player won the match. |
| `outcome` | character | How the match ended: completed, retired, walkover or bye. |
| `score` | character | Score by set, winner first. |
| `ranking_points` | number | Ranking points the player earned at the tournament. |
| `prize_money` | number | Prize money the player earned at the tournament, in US dollars. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_player_ranking_history` / `wtaPlayerRankingHistory`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `player` | character | Full name of the player. |
| `ranked_at` | date | Date of the ranking list. |
| `singles_rank` | integer | Singles ranking; missing when unranked. |
| `doubles_rank` | integer | Doubles ranking; missing when unranked. |
| `race_singles_rank` | integer | Position in the singles race to the WTA Finals; missing when unranked. |
| `race_doubles_rank` | integer | Position in the doubles race to the WTA Finals; missing when unranked. |
| `year_end` | logical | True for the last list of a year. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_player_season` / `wtaPlayerSeason`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `year` | integer | Season (YYYY) the row covers. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Player's country as a three-letter code. |
| `level` | character | Tournament level the row covers, as coded by the WTA (TOUR for tour matches). |
| `surface` | character | Surface the row covers; All for every surface. |
| `matches` | integer | Matches with statistics behind the row. |
| `current_rank` | integer | Singles ranking now; missing when unranked. |
| `year_end_rank` | integer | Singles ranking at the end of the season; missing when unranked. |
| `aces` | integer | Aces served in the season. |
| `double_faults` | integer | Double faults in the season. |
| `first_serve_pct` | number | First serves in, percent. |
| `first_serve_points_won` | integer | Points won on first serve. |
| `first_serve_points_played` | integer | Points played on first serve. |
| `first_serve_points_won_pct` | number | First-serve points won, percent. |
| `second_serve_points_won` | integer | Points won on second serve. |
| `second_serve_points_played` | integer | Points played on second serve. |
| `second_serve_points_won_pct` | number | Second-serve points won, percent. |
| `service_points_won_pct` | number | Service points won, percent. |
| `service_games_played` | integer | Service games played. |
| `service_games_won_pct` | number | Service games won, percent. |
| `break_points_faced` | integer | Break points faced on serve. |
| `break_points_lost` | integer | Break points lost on serve. |
| `break_points_saved_pct` | number | Break points saved, percent. |
| `first_return_points_won` | integer | Points won against the opponent's first serve. |
| `first_return_points_played` | integer | Points played against the opponent's first serve. |
| `first_return_points_won_pct` | number | Points won against the opponent's first serve, percent. |
| `second_return_points_won` | integer | Points won against the opponent's second serve. |
| `second_return_points_played` | integer | Points played against the opponent's second serve. |
| `second_return_points_won_pct` | number | Points won against the opponent's second serve, percent. |
| `return_points_won_pct` | number | Return points won, percent. |
| `return_games_played` | integer | Return games the player played. |
| `return_games_won_pct` | number | Return games won, percent. |
| `break_point_chances` | integer | Break points played on the opponent's serve. |
| `break_points_converted` | integer | Break points won on the opponent's serve. |
| `break_points_converted_pct` | number | Break points won on the opponent's serve, percent. |
| `total_points_won_pct` | number | All points won, percent. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_players` / `wtaPlayers`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Player's country as a three-letter code. |
| `birth_date` | date | Player's date of birth. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_rankings` / `wtaRankings`

| col_name | type | description |
|---|---|---|
| `rank` | integer | Position in the ranking. |
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `player` | character | Full name of the player. |
| `player_country` | character | Player's country as a three-letter code. |
| `birth_date` | date | Player's date of birth. |
| `points` | integer | Ranking points behind the position. |
| `tournaments_played` | integer | Tournaments counted in the ranking. |
| `movement` | integer | Places gained since the previous list; negative is places lost. |
| `ranked_at` | date | Date of the ranking list. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_tournament` / `wtaTournament`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `tournament` | character | Tournament name as the WTA registers it, often the city. |
| `title` | character | Full title of the edition with its sponsor. |
| `level` | character | Tournament level, such as Grand Slam, WTA 1000 or ITF. |
| `start_date` | date | First day of the tournament. |
| `end_date` | date | Last day of the tournament. |
| `city` | character | City the tournament is played in. |
| `country` | character | Country the tournament is played in. |
| `surface` | character | Playing surface, such as Hard, Clay or Grass. |
| `indoor` | logical | True when played indoors. |
| `singles_draw_size` | integer | Players in the singles main draw. |
| `doubles_draw_size` | integer | Teams in the doubles main draw. |
| `prize_money` | integer | Total prize money in prize_money_currency. |
| `prize_money_currency` | character | Currency of the prize money as a three-letter code. |
| `status` | character | Where the edition stands, such as past or future. |
| `singles_champion_id` | integer | WTA player id of the singles champion; missing until the final is played. |
| `singles_champion` | character | Name of the singles champion; missing until the final is played. |
| `doubles_champions` | character | Names of the doubles champions, joined by a slash. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_tournament_draw` / `wtaTournamentDraw`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `event` | character | Event code: LS singles, RS singles qualifying, LD doubles, RD doubles qualifying. A joint event adds the men's: MS, QS, MD. |
| `event_name` | character | Name of the event, such as Women's Singles. |
| `position` | integer | Line of the draw, from the top; lines 1 and 2 meet in the first round. |
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `player` | character | Full name of the player. |
| `player_country` | character | Player's country as a three-letter code. |
| `player_code` | character | Letter-and-number id of a player with no WTA id, such as the ATP id in the men's draws of a joint event. |
| `partner_id` | integer | WTA player id of the player's partner; missing in singles. |
| `partner` | character | Full name of the player's partner; missing in singles. |
| `partner_country` | character | Partner's country as a three-letter code. |
| `partner_code` | character | Letter-and-number id of a partner with no WTA id, such as the ATP id in the men's draws of a joint event. |
| `seed` | integer | Seed in the event; missing when unseeded. |
| `rank` | integer | Ranking the entry was made with; missing when unranked. |
| `entry` | character | How the entry was made: WC wild card, Q qualifier, LL lucky loser, ALT alternate; missing for a direct entry. |
| `bye` | logical | True for a line that is a bye. |
| `group` | character | Group of a round-robin event; missing in a knockout draw. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_tournament_matches` / `wtaTournamentMatches`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `tournament` | character | Tournament name as the WTA registers it, often the city. |
| `level` | character | Tournament level, such as Grand Slam or WTA 1000. |
| `surface` | character | Playing surface, such as Hard, Clay or Grass. |
| `match_id` | character | Match id within the edition, such as LS122. |
| `discipline` | character | singles or doubles. |
| `draw` | character | main or qualifying. |
| `round` | character | Round: a number from 1, then Q quarterfinal, S semifinal, F final; missing where the WTA has none. |
| `state` | character | State of the match as the WTA codes it; F is finished. |
| `start_time` | datetime | Start time of the match (UTC). |
| `duration` | character | Playing time as HH:MM:SS. |
| `court` | character | Court the match is played on. |
| `player_a_id` | integer | WTA player id of the player on side a. |
| `player_a` | character | Name of the player on side a. |
| `player_a_country` | character | Country of the player on side a as a three-letter code. |
| `partner_a_id` | integer | WTA player id of the second player on side a; missing in singles. |
| `partner_a` | character | Name of the second player on side a; missing in singles. |
| `partner_a_country` | character | Country of the second player on side a as a three-letter code. |
| `seed_a` | integer | Seed of side a; missing when unseeded. |
| `entry_a` | character | How side a entered, as the WTA codes it, such as Q, Wc or Ll; missing for a direct entry. |
| `player_b_id` | integer | WTA player id of the player on side b. |
| `player_b` | character | Name of the player on side b. |
| `player_b_country` | character | Country of the player on side b as a three-letter code. |
| `partner_b_id` | integer | WTA player id of the second player on side b; missing in singles. |
| `partner_b` | character | Name of the second player on side b; missing in singles. |
| `partner_b_country` | character | Country of the second player on side b as a three-letter code. |
| `seed_b` | integer | Seed of side b; missing when unseeded. |
| `entry_b` | character | How side b entered, as the WTA codes it, such as Q, Wc or Ll; missing for a direct entry. |
| `winner` | character | Side that won, a or b; missing until the match ends. |
| `outcome` | character | How the match ended: completed, retired or walkover. |
| `score` | character | Score by set, winner first. |
| `sets_played` | integer | Sets played in the match. |
| `set1_a` | integer | Games side a won in set 1; missing when the set was not played. |
| `set1_b` | integer | Games side b won in set 1; missing when the set was not played. |
| `set1_tiebreak` | integer | Tiebreak points of the side that lost set 1; missing without a tiebreak. |
| `set2_a` | integer | Games side a won in set 2; missing when the set was not played. |
| `set2_b` | integer | Games side b won in set 2; missing when the set was not played. |
| `set2_tiebreak` | integer | Tiebreak points of the side that lost set 2; missing without a tiebreak. |
| `set3_a` | integer | Games side a won in set 3; missing when the set was not played. |
| `set3_b` | integer | Games side b won in set 3; missing when the set was not played. |
| `set3_tiebreak` | integer | Tiebreak points of the side that lost set 3; missing without a tiebreak. |
| `point_a` | character | Points of side a in the current game; missing after the match. |
| `point_b` | character | Points of side b in the current game; missing after the match. |
| `serving` | character | Side that is serving, as the WTA codes it; missing after the match. |
| `last_updated` | datetime | Time of the last update of the score (UTC). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_tournament_players` / `wtaTournamentPlayers`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `event` | character | Event code: LS singles, RS singles qualifying, LD doubles, RD doubles qualifying. |
| `player_id` | integer | The player's WTA id, the same in every wta function. |
| `player` | character | Full name of the player. |
| `player_country` | character | Player's country as a three-letter code. |
| `partner_id` | integer | WTA player id of the player's partner; missing in singles. |
| `partner` | character | Full name of the player's partner; missing in singles. |
| `partner_country` | character | Partner's country as a three-letter code. |
| `seed` | integer | Seed in the event; missing when unseeded. |
| `entry` | character | How the entry was made: WC wild card, Q qualifier, LL lucky loser, ALT alternate; missing for a direct entry. |
| `eliminated` | logical | True once the entry has lost. |
| `champion` | logical | True for the winner of the event. |
| `runner_up` | logical | True for the losing finalist. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wta_tournaments` / `wtaTournaments`

| col_name | type | description |
|---|---|---|
| `tournament_id` | integer | WTA tournament id, the same in every year. |
| `year` | integer | Year of the edition. |
| `tournament` | character | Tournament name as the WTA registers it, often the city. |
| `title` | character | Full title of the edition with its sponsor. |
| `level` | character | Tournament level, such as Grand Slam, WTA 1000 or ITF. |
| `start_date` | date | First day of the tournament. |
| `end_date` | date | Last day of the tournament. |
| `city` | character | City the tournament is played in. |
| `country` | character | Country the tournament is played in. |
| `surface` | character | Playing surface, such as Hard, Clay or Grass. |
| `indoor` | logical | True when played indoors. |
| `singles_draw_size` | integer | Players in the singles main draw. |
| `doubles_draw_size` | integer | Teams in the doubles main draw. |
| `prize_money` | integer | Total prize money in prize_money_currency. |
| `prize_money_currency` | character | Currency of the prize money as a three-letter code. |
| `status` | character | Where the edition stands, such as past or future. |
| `singles_champion_id` | integer | WTA player id of the singles champion; missing until the final is played. |
| `singles_champion` | character | Name of the singles champion; missing until the final is played. |
| `doubles_champions` | character | Names of the doubles champions, joined by a slash. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/wta.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
