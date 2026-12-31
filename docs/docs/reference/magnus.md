---
title: magnus
sidebar_label: magnus
sidebar_position: 96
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


# `magnus` — native provider reference

- **namespace:** `sdv.magnus` *(standalone — not an ESPN league)*
- **families:** Ligue Magnus
- **wrappers:** 11 native

`magnus` is a Hockey provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.magnus`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.magnus.magnusSchedule({ season: 2027, parsed: true });
```

## Native API — Ligue Magnus

Flat (non-ESPN) wrappers for [Ligue Magnus](https://liguemagnus.com). Host: `https://liguemagnus.com`. Each method is exposed under BOTH its snake_case name `magnus_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.magnus`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `magnus_competitions` / `magnusCompetitions` | `https://liguemagnus.com/wp-admin/admin-ajax.php` | — | `competition_type` → `id_type` | `parse_magnus_competitions` | — |
| `magnus_game` / `magnusGame` | `https://liguemagnus.com/rencontre/{game_id}/` | `game_id`\* | — | `parse_magnus_game` | — |
| `magnus_lineups` / `magnusLineups` | `https://liguemagnus.com/rencontre/{game_id}/` | `game_id`\* | — | `parse_magnus_lineups` | — |
| `magnus_pbp` / `magnusPbp` | `https://liguemagnus.com/rencontre/{game_id}/` | `game_id`\* | — | `parse_magnus_pbp` | — |
| `magnus_phases` / `magnusPhases` | `https://liguemagnus.com/wp-admin/admin-ajax.php` | — | `season` → `competition_id` | `parse_magnus_phases` | — |
| `magnus_round_games` / `magnusRoundGames` | `https://liguemagnus.com/wp-admin/admin-ajax.php` | — | `phase_id`, `round` → `journee` | `parse_magnus_schedule` | — |
| `magnus_rounds` / `magnusRounds` | `https://liguemagnus.com/wp-admin/admin-ajax.php` | — | `phase_id` | `parse_magnus_rounds` | — |
| `magnus_schedule` / `magnusSchedule` | `https://liguemagnus.com/wp-admin/admin-ajax.php` | — | `season` → `competition_id`, `phase_id`, `team_id` → `equipe_id`, `start_date` → `date_min`, `end_date` → `date_max`, `round` → `journee` | `parse_magnus_schedule` | — |
| `magnus_shootout` / `magnusShootout` | `https://liguemagnus.com/rencontre/{game_id}/` | `game_id`\* | — | `parse_magnus_shootout` | — |
| `magnus_standings` / `magnusStandings` | `https://liguemagnus.com/wp-admin/admin-ajax.php` | — | `phase_id` | `parse_magnus_standings` | — |
| `magnus_teams` / `magnusTeams` | `https://liguemagnus.com/wp-admin/admin-ajax.php` | — | `phase_id` | `parse_magnus_teams` | — |

### Returns — `magnus_competitions` / `magnusCompetitions`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Ligue Magnus competition id (Int64); one per season, the key get_phases and get_rencontres take (1 = 2020-21 ... 240 = 2026-27). |
| `season` | integer | Season by its END year (2027 = 2026-27), the federation's saison field. |
| `competition` | character | Competition name as published (sponsor name included, e.g., "Synerglace Ligue Magnus"). |
| `competition_type_id` | integer | Competition type id: 1 = Ligue Magnus, 2 = Division 1. |
| `competition_type_code` | character | Competition type code (NA for the Ligue Magnus). |
| `competition_type` | character | Competition type label (e.g., "Ligue Magnus"). |
| `external_url` | character | External site linked from the competition (streaming partner). |
| `published` | logical | Whether the competition is published on the league site. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_game` / `magnusGame`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (Int64 join key). |
| `competition` | character | Competition name as published. |
| `phase` | character | Phase name in French. |
| `round` | integer | Round (journée) number. |
| `game_datetime` | datetime | Start time, Europe/Paris. |
| `status` | character | Game state: final, in_progress or scheduled. |
| `home_team_id` | integer | Team id of the home team (Int64). |
| `home_team` | character | Display name of the home team. |
| `home_team_abbreviation` | character | Abbreviation of the home team. |
| `away_team_id` | integer | Team id of the away team (Int64). |
| `away_team` | character | Display name of the away team. |
| `away_team_abbreviation` | character | Abbreviation of the away team. |
| `home_score` | integer | Goals of the home team (the final score, shootout included). |
| `away_score` | integer | Goals of the away team (the final score, shootout included). |
| `home_team_participant_id` | integer | Team participant id of the home team in this phase (Int64; joins the standings). |
| `away_team_participant_id` | integer | Team participant id of the away team in this phase (Int64; joins the standings). |
| `has_shootout` | logical | Whether the game went to a shootout. |
| `n_periods` | integer | Number of regulation periods. |
| `period_minutes` | integer | Length of a regulation period in minutes. |
| `attendance` | integer | Number of spectators (attendance). |
| `venue` | character | Name of the rink (arena). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_lineups` / `magnusLineups`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (Int64 join key). |
| `team_id` | integer | Team id (Int64). |
| `home_away` | character | The team's side: home or away. |
| `player_id` | integer | Person id (Int64; joueurs[].id = personne.id), stable across games; the player key of every Magnus frame. |
| `player_participant_id` | integer | The player's roster entry in THIS game (Int64; changes every game), the key the sheet's on-ice lists and MVPs use; never join across games on it. |
| `player_name` | character | Player name (SURNAME First). |
| `jersey_number` | character | Jersey number worn in this game (string as published). |
| `registered_jersey_number` | character | Registered jersey number of the person; can differ from the one worn. |
| `licence_number` | character | FFHG license number (string; keeps leading zeros). |
| `position_code` | character | Position code: A (attaquant), D (défenseur), GB (gardien de but). |
| `position` | character | Position in English: forward, defence or goalie. |
| `captaincy` | character | C (captain) or A (alternate captain); null otherwise. |
| `is_mvp` | logical | Whether the player was named their team's MVP of the game. |
| `photo_url` | character | Photo thumbnail URL of the player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_pbp` / `magnusPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (Int64 join key). |
| `event_id` | character | Event id as published, the raw type plus a number (e.g., "BUT99238"); unique within a game. |
| `event_type` | character | Event type in English: goal, penalty, shot, faceoff, goalie_change or timeout. |
| `event_type_raw` | character | Event type as published: BUT, SANCTION, TIR, ENGA, REMPLACANT or TEMPS_MORT. |
| `period` | integer | Period derived from the elapsed seconds (4 = overtime). A faceoff at 1200 / 2400 / 3600 opens the next period; any other event at a boundary belongs to the period ending there. |
| `period_seconds` | integer | Elapsed seconds within the period. |
| `game_seconds` | integer | Elapsed game seconds (the sheet's temps). |
| `team_id` | integer | Team id of the event's team (Int64; for a faceoff, the winning team). |
| `team_abbreviation` | character | Abbreviation of the event's team. |
| `player_id` | integer | Person id (Int64, stable across games) of the acting player; the scorer, the shooter, the penalized player or the faceoff winner. Null on goalie changes, timeouts and bench penalties. |
| `player_name` | character | Name of the acting player (SURNAME First). |
| `assist1_player_id` | integer | Person id of the first assist on a goal (Int64). |
| `assist1_player_name` | character | Name of the first assist on a goal. |
| `assist2_player_id` | integer | Person id of the second assist on a goal (Int64). |
| `assist2_player_name` | character | Name of the second assist on a goal. |
| `goalie_player_id` | integer | Person id of the goalie the goal or shot was against (Int64). |
| `goalie_player_name` | character | Name of the goalie the goal or shot was against. |
| `faceoff_home_player_id` | integer | Person id of the home faceoff taker (Int64). |
| `faceoff_away_player_id` | integer | Person id of the away faceoff taker (Int64). |
| `strength_code` | character | Strength when a goal was scored: EG (even strength), SUP1 (power play, one man up); other codes unobserved. |
| `penalty_code` | character | Infraction code (e.g., CIN = slashing). |
| `penalty` | character | Infraction label in French (e.g., "Cinglage (coup de crosse)"). |
| `penalty_minutes` | integer | Penalty length in minutes. |
| `penalty_start_seconds` | integer | Elapsed game seconds when the penalty starts. |
| `penalty_end_seconds` | integer | Elapsed game seconds when the penalty ends. |
| `goalie_in_player_id` | integer | Person id of the goalie entering on a goalie change (Int64; never observed populated). |
| `goalie_out_player_id` | integer | Person id of the goalie leaving on a goalie change (Int64). |
| `on_ice_plus_player_ids` | list | Person ids of the scoring team's players on ice at a goal, goalie included (list of Int64). |
| `on_ice_minus_player_ids` | list | Person ids of the conceding team's players on ice at a goal (list of Int64). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_phases` / `magnusPhases`

| col_name | type | description |
|---|---|---|
| `phase_id` | integer | Phase id (Int64), the value the phase_id argument of magnus_teams, magnus_rounds, magnus_round_games, magnus_standings and magnus_schedule takes. Ids change every season. |
| `phase` | character | Phase name in French (e.g., "Saison régulière" = regular season). |
| `phase_type_code` | character | Phase type code: C (championnat, round robin) or T (tableau, playoff bracket). |
| `visible` | logical | Whether the phase is shown on the public site. |
| `competition` | character | Name of the competition (season) the phase belongs to. |
| `n_teams` | integer | Number of teams in the phase. |
| `overtime` | logical | Whether tied games go to overtime in the phase. |
| `games_per_matchup` | integer | Games each pair of teams plays in the phase. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_round_games` / `magnusRoundGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (Int64 join key), the game_id argument of magnus_game, magnus_pbp, magnus_lineups and magnus_shootout. |
| `season` | integer | Season by its END year (2027 = 2026-27). |
| `competition_id` | integer | Competition (season) id (Int64). |
| `phase_id` | integer | Phase id (Int64; regular season, playoffs, relegation). |
| `phase` | character | Phase name in French (e.g., "Saison régulière"). |
| `round` | integer | Round (journée) number within the phase. |
| `game_datetime` | datetime | Scheduled start, Europe/Paris time (get_rencontres publishes local time, a round body UTC; both are converted). |
| `status` | character | Game state: final, in_progress or scheduled. |
| `decision` | character | How a final game was decided: regulation, overtime or shootout; null until the game is final (round bodies carry no decision, so null there too). |
| `home_team_id` | integer | Team id of the home team (Int64). |
| `home_team` | character | Display name of the home team. |
| `home_team_abbreviation` | character | Abbreviation of the home team. |
| `away_team_id` | integer | Team id of the away team (Int64). |
| `away_team` | character | Display name of the away team. |
| `away_team_abbreviation` | character | Abbreviation of the away team. |
| `home_score` | integer | Goals of the home team (shootout winner included in the final score); null until the game starts (unplayed games publish a 0-0 placeholder). |
| `away_score` | integer | Goals of the away team; null until the game starts. |
| `home_team_participant_id` | integer | Team participant id of the home team in this phase (Int64; its own key space, joins team_participant_id of the standings; not a team id). |
| `away_team_participant_id` | integer | Team participant id of the away team in this phase (Int64; joins team_participant_id of the standings). |
| `venue_id` | integer | Rink id (Int64). |
| `venue` | character | Name of the rink (arena). |
| `game_label` | character | Game label as published ("HOME / AWAY"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_rounds` / `magnusRounds`

| col_name | type | description |
|---|---|---|
| `round_id` | integer | Round id (Int64). |
| `round` | integer | Round (journée) number within the phase, the round argument of magnus_round_games and magnus_schedule. |
| `round_label` | character | Round label; null in every observed body. |
| `phase_id` | integer | Phase id (Int64). |
| `phase` | character | Phase name in French. |
| `competition_id` | integer | Competition (season) id (Int64). |
| `season` | integer | Season by its END year (2027 = 2026-27). |
| `start_date` | date | First date of the round. |
| `end_date` | date | Last date of the round. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_schedule` / `magnusSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (Int64 join key), the game_id argument of magnus_game, magnus_pbp, magnus_lineups and magnus_shootout. |
| `season` | integer | Season by its END year (2027 = 2026-27). |
| `competition_id` | integer | Competition (season) id (Int64). |
| `phase_id` | integer | Phase id (Int64; regular season, playoffs, relegation). |
| `phase` | character | Phase name in French (e.g., "Saison régulière"). |
| `round` | integer | Round (journée) number within the phase. |
| `game_datetime` | datetime | Scheduled start, Europe/Paris time (get_rencontres publishes local time, a round body UTC; both are converted). |
| `status` | character | Game state: final, in_progress or scheduled. |
| `decision` | character | How a final game was decided: regulation, overtime or shootout; null until the game is final (round bodies carry no decision, so null there too). |
| `home_team_id` | integer | Team id of the home team (Int64). |
| `home_team` | character | Display name of the home team. |
| `home_team_abbreviation` | character | Abbreviation of the home team. |
| `away_team_id` | integer | Team id of the away team (Int64). |
| `away_team` | character | Display name of the away team. |
| `away_team_abbreviation` | character | Abbreviation of the away team. |
| `home_score` | integer | Goals of the home team (shootout winner included in the final score); null until the game starts (unplayed games publish a 0-0 placeholder). |
| `away_score` | integer | Goals of the away team; null until the game starts. |
| `home_team_participant_id` | integer | Team participant id of the home team in this phase (Int64; its own key space, joins team_participant_id of the standings; not a team id). |
| `away_team_participant_id` | integer | Team participant id of the away team in this phase (Int64; joins team_participant_id of the standings). |
| `venue_id` | integer | Rink id (Int64). |
| `venue` | character | Name of the rink (arena). |
| `game_label` | character | Game label as published ("HOME / AWAY"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_shootout` / `magnusShootout`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | Game id (Int64 join key). |
| `attempt_id` | integer | Shootout attempt id (Int64). |
| `shootout_round` | integer | Shootout round of the attempt (one attempt per team per round); not a jersey number. |
| `team_id` | integer | Team id of the shooting team (Int64). |
| `team_abbreviation` | character | Abbreviation of the shooting team. |
| `shooter_player_id` | integer | Person id of the shooter (Int64); null on rounds not needed. |
| `shooter_name` | character | Name of the shooter. |
| `goalie_player_id` | integer | Person id of the goalie facing the attempt (Int64). |
| `goalie_name` | character | Name of the goalie facing the attempt. |
| `scored` | logical | Whether the attempt scored; null on rounds not needed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_standings` / `magnusStandings`

| col_name | type | description |
|---|---|---|
| `rank` | integer | Rank in the standings table. |
| `team_id` | integer | Team id (Int64 join key). |
| `team` | character | Short team name as the table publishes it (e.g., "MARSEILLE"). |
| `team_abbreviation` | character | Team abbreviation. |
| `team_participant_id` | integer | Team participant id in this phase (Int64; joins home_team_participant_id / away_team_participant_id of the schedule). |
| `games_played` | integer | Games played in the table's scope. |
| `wins` | integer | Wins in regulation. |
| `ot_wins` | integer | Wins in overtime or a shootout. |
| `ot_losses` | integer | Losses in overtime or a shootout. |
| `losses` | integer | Losses in regulation. |
| `ties` | integer | Number of tied games. |
| `points` | integer | Points in the standings table. |
| `goals_for` | integer | Goals scored (total). |
| `goals_against` | integer | Goals allowed (goals against). |
| `penalty_minutes` | integer | Penalty minutes. |
| `last_results` | character | Form guide: the last results as W (win), L (loss) or T (tie) letters, in the order the table lists them. |
| `standings_id` | integer | Standings table id (Int64). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `magnus_teams` / `magnusTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Team id (Int64 join key), stable across seasons; joins home_team_id / away_team_id of the schedule and team_id of the standings. |
| `team` | character | Team display name (e.g., "Rapaces de Gap"). |
| `team_abbreviation` | character | Team abbreviation (e.g., "GAP"). |
| `team_short_name` | character | Short team label (e.g., "GAP", "ANGLET"). |
| `team_label` | character | Back-office label, "\<club code\> - \<NAME\> \<level\>"; use team for display. |
| `gender` | character | Gender of the team: M (men; the only value observed). |
| `logo_url` | character | URL of the team logo image. |
| `club_id` | integer | Id of the club (legal entity) behind the team (Int64). |
| `club` | character | Name of the club (legal entity). |
| `club_code` | character | Federation club code (e.g., "93006S"). |
| `competition_ids` | list | Competition ids the team has entered, all seasons and levels (list of Int64). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/magnus.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
