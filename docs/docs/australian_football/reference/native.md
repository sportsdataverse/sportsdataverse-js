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


# `sdv.australian_football` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.australian_football` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.australian_football`.

## Native API — AFL API v2

Flat (non-ESPN) wrappers for [AFL API v2](https://www.afl.com.au). Host: `https://aflapi.afl.com.au/afl/v2`. Each method is exposed under BOTH its snake_case name `afl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.australian_football`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented API behind afl.com.au.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `afl_competitions` / `aflCompetitions` | `https://aflapi.afl.com.au/afl/v2/competitions` | — | — | `parse_afl_competitions` | — |
| `afl_ladder` / `aflLadder` | `https://aflapi.afl.com.au/afl/v2/compseasons/{comp_season_id}/ladders` | `comp_season_id`\* | — | `parse_afl_ladder` | — |
| `afl_matches` / `aflMatches` | `https://aflapi.afl.com.au/afl/v2/matches` | — | `comp_season_id` → `compSeasonId`, `round` → `roundNumber` | `parse_afl_matches` | — |
| `afl_rounds` / `aflRounds` | `https://aflapi.afl.com.au/afl/v2/compseasons/{comp_season_id}/rounds` | `comp_season_id`\* | — | `parse_afl_rounds` | — |
| `afl_seasons` / `aflSeasons` | `https://aflapi.afl.com.au/afl/v2/competitions/{competition_id}/compseasons` | `competition_id` | — | `parse_afl_seasons` | — |
| `afl_squad` / `aflSquad` | `https://aflapi.afl.com.au/afl/v2/squads` | — | `team_id` → `teamId`, `comp_season_id` → `compSeasonId` | `parse_afl_squad` | — |
| `afl_teams` / `aflTeams` | `https://aflapi.afl.com.au/afl/v2/teams` | — | `comp_season_id` → `compSeasonId` | `parse_afl_teams` | — |
| `afl_venues` / `aflVenues` | `https://aflapi.afl.com.au/afl/v2/venues` | — | — | `parse_afl_venues` | — |

### Returns — `afl_competitions` / `aflCompetitions`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | AFL API competition id (1 AFL, 3 AFLW). |
| `code` | character | Short code of the competition, such as AFL. |
| `competition_name` | character | Name of the competition. |
| `provider_id` | character | Champion Data's id for the row, such as CD_C014. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `afl_ladder` / `aflLadder`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | AFL API season id, the comp_season_id argument. |
| `round` | integer | Round the ladder stands after. |
| `conference` | character | Conference; null unless the season has them. |
| `position` | integer | Position on the ladder. |
| `team_id` | integer | AFL API team id; it differs by competition. |
| `team_name` | character | Name of the team. |
| `team_abbreviation` | character | Short code of the team. |
| `played` | integer | Matches played this season. |
| `wins` | integer | Matches won this season. |
| `losses` | integer | Matches lost this season. |
| `draws` | integer | Matches drawn this season. |
| `points` | integer | Premiership points. |
| `percentage` | number | Points for divided by points against, times 100. |
| `points_for` | integer | Points scored this season. |
| `points_against` | integer | Points conceded this season. |
| `highest_score` | integer | Highest score of the season. |
| `lowest_score` | integer | Lowest score of the season. |
| `average_winning_margin` | number | Average margin of the team's wins, in points. |
| `average_losing_margin` | number | Average margin of the team's losses, in points. |
| `players_used` | integer | Players used this season. |
| `quarters_won` | integer | Quarters won this season. |
| `home_wins` | integer | Wins in home matches. |
| `home_losses` | integer | Losses in home matches. |
| `home_draws` | integer | Draws in home matches. |
| `interstate_wins` | integer | Wins in interstate matches. |
| `interstate_losses` | integer | Losses in interstate matches. |
| `interstate_draws` | integer | Draws in interstate matches. |
| `day_wins` | integer | Wins in day matches. |
| `day_losses` | integer | Losses in day matches. |
| `day_draws` | integer | Draws in day matches. |
| `night_wins` | integer | Wins in night matches. |
| `night_losses` | integer | Losses in night matches. |
| `night_draws` | integer | Draws in night matches. |
| `form` | character | Results by round, first round first: W, L, D, and B for a bye. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `afl_matches` / `aflMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | AFL API match id. |
| `provider_id` | character | Champion Data's id for the row, such as CD_C014. |
| `season_id` | integer | AFL API season id, the comp_season_id argument. |
| `round` | integer | Round number; 0 is Opening Round. |
| `round_name` | character | Name of the round. |
| `start_time` | datetime | Start time, UTC. |
| `status` | character | State of the match, such as CONCLUDED or SCHEDULED. |
| `home_team_id` | integer | AFL API id of the home team. |
| `home_team_name` | character | Name of the home team. |
| `home_team_abbreviation` | character | Short code of the home team. |
| `home_goals` | integer | Goals (six points) by the home team. |
| `home_behinds` | integer | Behinds (one point) by the home team. |
| `home_score` | integer | Points scored by the home team. |
| `away_team_id` | integer | AFL API id of the away team. |
| `away_team_name` | character | Name of the away team. |
| `away_team_abbreviation` | character | Short code of the away team. |
| `away_goals` | integer | Goals (six points) by the away team. |
| `away_behinds` | integer | Behinds (one point) by the away team. |
| `away_score` | integer | Points scored by the away team. |
| `venue_id` | integer | AFL API venue id. |
| `venue_name` | character | Name of the ground. |
| `venue_state` | character | State or territory of the ground. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `afl_rounds` / `aflRounds`

| col_name | type | description |
|---|---|---|
| `round_id` | integer | AFL API round id. |
| `round` | integer | Round number; 0 is Opening Round. |
| `round_name` | character | Name of the round. |
| `abbreviation` | character | Short name of the round. |
| `start_time` | datetime | Start time, UTC. |
| `end_time` | datetime | End of the round, UTC. |
| `provider_id` | character | Champion Data's id for the row, such as CD_C014. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `afl_seasons` / `aflSeasons`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | AFL API season id, the comp_season_id argument. |
| `season_name` | character | Name of the season. |
| `short_name` | character | Short name of the season. |
| `current_round` | integer | Number of the season's current round. |
| `provider_id` | character | Champion Data's id for the row, such as CD_C014. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `afl_squad` / `aflSquad`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | AFL API season id, the comp_season_id argument. |
| `team_id` | integer | AFL API team id; it differs by competition. |
| `team_name` | character | Name of the team. |
| `player_id` | integer | AFL API player id. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `jersey` | integer | Jumper number of the player. |
| `position` | character | Playing position of the player. |
| `birth_date` | date | Player's date of birth. |
| `height_cm` | integer | Height in centimetres. |
| `weight_kg` | integer | Weight in kilograms; null when not given. |
| `recruited_from` | character | Clubs the player came through before the AFL. |
| `debut_year` | integer | Year of the player's AFL debut. |
| `draft_year` | integer | Year the player was drafted. |
| `draft_type` | character | Draft the player came through, such as National Draft. |
| `draft_position` | integer | Pick number in that draft. |
| `provider_id` | character | Champion Data's id for the row, such as CD_C014. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `afl_teams` / `aflTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | AFL API team id; it differs by competition. |
| `team_name` | character | Name of the team. |
| `team_abbreviation` | character | Short code of the team. |
| `nickname` | character | Nickname of the team. |
| `team_type` | character | MEN or WOMEN team. |
| `club_id` | integer | AFL API club id, shared by the club's teams. |
| `club_name` | character | Name of the club. |
| `home_venue` | character | Home ground of the team. |
| `provider_id` | character | Champion Data's id for the row, such as CD_C014. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `afl_venues` / `aflVenues`

| col_name | type | description |
|---|---|---|
| `venue_id` | integer | AFL API venue id. |
| `venue_name` | character | Name of the ground. |
| `abbreviation` | character | Short name of the ground. |
| `location` | character | City or town of the ground. |
| `state` | character | State or territory of the ground. |
| `timezone` | character | Time zone of the ground, such as Australia/Melbourne. |
| `land_owner` | character | Traditional owners of the land the ground is on. |
| `provider_id` | character | Champion Data's id for the row, such as CD_C014. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — Squiggle API

Flat (non-ESPN) wrappers for [Squiggle API](https://api.squiggle.com.au/). Host: `https://api.squiggle.com.au`. Each method is exposed under BOTH its snake_case name `squiggle_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.australian_football`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Identify yourself in the User-Agent when you call often.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `squiggle_games` / `squiggleGames` | `https://api.squiggle.com.au/` | — | `season` → `year`, `round` | `parse_squiggle_games` | — |
| `squiggle_power_rankings` / `squigglePowerRankings` | `https://api.squiggle.com.au/` | — | `season` → `year`, `round` | `parse_squiggle_power_rankings` | — |
| `squiggle_projected_ladder` / `squiggleProjectedLadder` | `https://api.squiggle.com.au/` | — | `season` → `year`, `round` | `parse_squiggle_projected_ladder` | — |
| `squiggle_sources` / `squiggleSources` | `https://api.squiggle.com.au/` | — | — | `parse_squiggle_sources` | — |
| `squiggle_standings` / `squiggleStandings` | `https://api.squiggle.com.au/` | — | `season` → `year`, `round` | `parse_squiggle_standings` | — |
| `squiggle_teams` / `squiggleTeams` | `https://api.squiggle.com.au/` | — | — | `parse_squiggle_teams` | — |
| `squiggle_tips` / `squiggleTips` | `https://api.squiggle.com.au/` | — | `season` → `year`, `round` | `parse_squiggle_tips` | — |

### Returns — `squiggle_games` / `squiggleGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Squiggle id of the game. |
| `season` | integer | Season year, such as 2026. |
| `round` | integer | Round number of the game. |
| `round_name` | character | Name of the round. |
| `start_time` | datetime | Start of the game, UTC. |
| `local_start_time` | datetime | Start of the game at the ground, without a time zone. |
| `venue` | character | Name of the ground. |
| `home_team_id` | integer | Squiggle id of the home team. |
| `home_team` | character | Name of the home team. |
| `home_goals` | integer | Goals (six points) by the home team. |
| `home_behinds` | integer | Behinds (one point) by the home team. |
| `home_score` | integer | Points scored by the home team. |
| `away_team_id` | integer | Squiggle id of the away team. |
| `away_team` | character | Name of the away team. |
| `away_goals` | integer | Goals (six points) by the away team. |
| `away_behinds` | integer | Behinds (one point) by the away team. |
| `away_score` | integer | Points scored by the away team. |
| `winner` | character | Name of the winner; null before the end and for a draw. |
| `winner_team_id` | integer | Squiggle team id of the winner. |
| `percent_complete` | integer | How much of the game is played, 0 to 100. |
| `clock` | character | State of the game in words, such as Full Time. |
| `is_final` | integer | Code of the final, 0 for a home-and-away game. In 2026, 7 is a wildcard final, 3 a qualifying final, 2 an elimination final, 4 a semi-final, 5 a preliminary final and 6 the Grand Final. |
| `is_grand_final` | logical | True for the Grand Final. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `squiggle_power_rankings` / `squigglePowerRankings`

| col_name | type | description |
|---|---|---|
| `source_id` | integer | Squiggle id of the model. |
| `source` | character | Name of the forecasting model. |
| `season` | integer | Season year, such as 2026. |
| `round` | integer | Round the ranking was made in. |
| `rank` | integer | Position in the model's ranking. |
| `team_id` | integer | Squiggle id of the team. |
| `team` | character | Name of the team. |
| `power` | number | Model's rating of the team, on the model's own scale. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `squiggle_projected_ladder` / `squiggleProjectedLadder`

| col_name | type | description |
|---|---|---|
| `source_id` | integer | Squiggle id of the model. |
| `source` | character | Name of the forecasting model. |
| `season` | integer | Season year, such as 2026. |
| `round` | integer | Round the projection was made in. |
| `rank` | integer | Position on the model's projected ladder. |
| `team_id` | integer | Squiggle id of the team. |
| `team` | character | Name of the team. |
| `mean_rank` | number | Average final position over the model's simulations. |
| `wins` | number | Wins the model projects for the season. |
| `percentage` | number | Percentage the model projects; null when it gives none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `squiggle_sources` / `squiggleSources`

| col_name | type | description |
|---|---|---|
| `source_id` | integer | Squiggle id of the model. |
| `source` | character | Name of the forecasting model. |
| `url` | character | Address of the model's website. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `squiggle_standings` / `squiggleStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `round` | integer | Round the ladder stands after. |
| `rank` | integer | Position on the ladder. |
| `team_id` | integer | Squiggle id of the team. |
| `team` | character | Name of the team. |
| `played` | integer | Games played this season. |
| `wins` | integer | Games won this season. |
| `losses` | integer | Games lost this season. |
| `draws` | integer | Games drawn this season. |
| `points` | integer | Premiership points. |
| `percentage` | number | Points for divided by points against, times 100. |
| `points_for` | integer | Points scored this season. |
| `points_against` | integer | Points conceded this season. |
| `goals_for` | integer | Goals kicked this season. |
| `behinds_for` | integer | Behinds kicked this season. |
| `goals_against` | integer | Goals conceded this season. |
| `behinds_against` | integer | Behinds conceded this season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `squiggle_teams` / `squiggleTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Squiggle id of the team. |
| `team_name` | character | Name of the team. |
| `abbreviation` | character | Three-letter code of the team. |
| `debut_year` | integer | First season of the team. |
| `retirement_year` | integer | Last season of the team; null for a current one. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `squiggle_tips` / `squiggleTips`

| col_name | type | description |
|---|---|---|
| `source_id` | integer | Squiggle id of the model. |
| `source` | character | Name of the forecasting model. |
| `season` | integer | Season year, such as 2026. |
| `round` | integer | Round number of the game. |
| `game_id` | integer | Squiggle id of the game. |
| `date` | datetime | Start of the game in Melbourne, without a time zone. |
| `home_team_id` | integer | Squiggle id of the home team. |
| `home_team` | character | Name of the home team. |
| `away_team_id` | integer | Squiggle id of the away team. |
| `away_team` | character | Name of the away team. |
| `tip_team_id` | integer | Squiggle team id of the tipped winner. |
| `tip` | character | Name of the tipped winner. |
| `confidence` | number | Model's probability for its tip, 50 to 100. |
| `margin` | number | Predicted margin for the tipped team, in points. |
| `home_confidence` | number | Model's probability of a home win, 0 to 100. |
| `home_margin` | number | Predicted home margin in points; negative for an away win. |
| `correct` | logical | True when the tip was right; null before the end. |
| `margin_error` | number | Points between the predicted and the actual margin. |
| `bits` | number | Information score of the tip: higher is better, negative is worse than a coin flip. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/afl.yaml (vendored from sdv-py) + tools/codegen/endpoints/squiggle.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
