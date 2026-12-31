---
title: kzs
sidebar_label: kzs
sidebar_position: 106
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


# `kzs` — native provider reference

- **namespace:** `sdv.kzs` *(standalone — not an ESPN league)*
- **families:** KZS (Basketball Federation of Slovenia)
- **wrappers:** 23 native

`kzs` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.kzs`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.kzs.kzsMatches({ competition_id: 579, date_from: '2025-10-01T00:00:00.000Z', date_to: '2025-10-31T23:59:59.000Z', parsed: true });
```

## Native API — KZS (Basketball Federation of Slovenia)

Flat (non-ESPN) wrappers for [KZS (Basketball Federation of Slovenia)](https://api.kzs.si). Host: `https://api.kzs.si/api/v1/public`. Each method is exposed under BOTH its snake_case name `kzs_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.kzs`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `kzs_box_score` / `kzsBoxScore` | `https://api.kzs.si/api/v1/public/matches/{match_id}/stats` | `match_id`\* | — | `parse_kzs_box_score` | — |
| `kzs_competition` / `kzsCompetition` | `https://api.kzs.si/api/v1/public/competitions/{competition_id}` | `competition_id`\* | — | `parse_kzs_competition` | — |
| `kzs_competitions` / `kzsCompetitions` | `https://api.kzs.si/api/v1/public/competitions/` | — | `season` | `parse_kzs_competitions` | — |
| `kzs_match` / `kzsMatch` | `https://api.kzs.si/api/v1/public/matches/{match_id}` | `match_id`\* | — | `parse_kzs_match` | — |
| `kzs_matches` / `kzsMatches` | `https://api.kzs.si/api/v1/public/matches/` | — | `competition_id` → `competitionId`, `date_from` → `from`, `date_to` → `to` | `parse_kzs_matches` | — |
| `kzs_pbp` / `kzsPbp` | `https://api.kzs.si/api/v1/public/matches/{match_id}/playByPlay` | `match_id`\* | — | `parse_kzs_pbp` | — |
| `kzs_pbp_players` / `kzsPbpPlayers` | `https://api.kzs.si/api/v1/public/matches/{match_id}/playByPlay` | `match_id`\* | — | `parse_kzs_pbp_players` | — |
| `kzs_period_scores` / `kzsPeriodScores` | `https://api.kzs.si/api/v1/public/matches/{match_id}` | `match_id`\* | — | `parse_kzs_period_scores` | — |
| `kzs_phases` / `kzsPhases` | `https://api.kzs.si/api/v1/public/competitions/{competition_id}` | `competition_id`\* | — | `parse_kzs_phases` | — |
| `kzs_player` / `kzsPlayer` | `https://api.kzs.si/api/v1/public/players/{player_id}` | `player_id`\* | — | `parse_kzs_player` | — |
| `kzs_player_leaderboard` / `kzsPlayerLeaderboard` | `https://api.kzs.si/api/v1/public/competitions/{competition_id}/playerStats` | `competition_id`\* | `stats_category` → `statsCategory`, `order_type` → `orderType`, `sort_by` → `sortBy`, `sort` | `parse_kzs_player_leaderboard` | — |
| `kzs_player_stats` / `kzsPlayerStats` | `https://api.kzs.si/api/v1/public/players/{player_id}/stats` | `player_id`\* | `season` | `parse_kzs_player_stats` | — |
| `kzs_playing_days` / `kzsPlayingDays` | `https://api.kzs.si/api/v1/public/matches/{competition_id}/playingDays` | `competition_id`\* | — | `parse_kzs_playing_days` | — |
| `kzs_roster` / `kzsRoster` | `https://api.kzs.si/api/v1/public/teamPlayers/` | — | `team_id` → `teamId`, `competition_id` → `competitionId` | `parse_kzs_roster` | — |
| `kzs_rounds` / `kzsRounds` | `https://api.kzs.si/api/v1/public/competitions/{competition_id}/rounds` | `competition_id`\* | — | `parse_kzs_rounds` | — |
| `kzs_score_changes` / `kzsScoreChanges` | `https://api.kzs.si/api/v1/public/matches/{match_id}/stats` | `match_id`\* | — | `parse_kzs_score_changes` | — |
| `kzs_seasons` / `kzsSeasons` | `https://api.kzs.si/api/v1/public/seasons/` | — | — | `parse_kzs_seasons` | — |
| `kzs_standings` / `kzsStandings` | `https://api.kzs.si/api/v1/public/matches/standings` | — | `competition_id` → `competitionId` | `parse_kzs_standings` | — |
| `kzs_team` / `kzsTeam` | `https://api.kzs.si/api/v1/public/teams/{team_id}` | `team_id`\* | — | `parse_kzs_team` | — |
| `kzs_team_box_score` / `kzsTeamBoxScore` | `https://api.kzs.si/api/v1/public/matches/{match_id}/stats` | `match_id`\* | — | `parse_kzs_team_box_score` | — |
| `kzs_team_general` / `kzsTeamGeneral` | `https://api.kzs.si/api/v1/public/teams/{team_id}/general` | `team_id`\* | `competition_id` → `competitionId` | `parse_kzs_team_general` | — |
| `kzs_team_leaderboard` / `kzsTeamLeaderboard` | `https://api.kzs.si/api/v1/public/competitions/{competition_id}/teamStats` | `competition_id`\* | `stats_category` → `statsCategory`, `order_type` → `orderType`, `sort_by` → `sortBy`, `sort` | `parse_kzs_team_leaderboard` | — |
| `kzs_teams` / `kzsTeams` | `https://api.kzs.si/api/v1/public/teams/` | — | `competition_id` → `competitionId` | `parse_kzs_teams` | — |

### Returns — `kzs_box_score` / `kzsBoxScore`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id: the federation key of a game, global across seasons (joins kzs_matches and kzs_match). |
| `team_side` | character | Which side of the match the row belongs to: home (the organizer, firstTeam on the wire) or away. |
| `team_id` | integer | Team id: one club team in one season (joins kzs_teams); not the match-team id and not the club id. |
| `team_name` | character | Name of the team for the season, sponsor included. |
| `minutes` | numeric | The player's minutes played, decimal minutes (39.67 = 39 min 40 s); the team line sums its players (225.0 = 5 x 45 with overtime). |
| `two_pm` | integer | The player's two-point field goals made. |
| `two_pa` | integer | The player's two-point field goals attempted. |
| `two_p_perc` | numeric | The player's two-point percentage, 0-100. |
| `three_pm` | integer | The player's three-point field goals made. |
| `three_pa` | integer | The player's three-point field goals attempted. |
| `three_p_perc` | numeric | The player's three-point percentage, 0-100. |
| `f_tm` | integer | The player's free throws made. |
| `f_ta` | integer | The player's free throws attempted. |
| `f_t_perc` | numeric | The player's free-throw percentage, 0-100. |
| `fg_m` | integer | The player's field goals made. |
| `fg_a` | integer | The player's field goals attempted. |
| `fg_perc` | numeric | The player's field-goal percentage, 0-100. |
| `offensive_rebounds` | integer | The player's offensive rebounds. |
| `defensive_rebounds` | integer | The player's defensive rebounds. |
| `total_rebounds` | integer | The player's total rebounds. |
| `assists` | integer | The player's assists. |
| `steals` | integer | The player's steals. |
| `turnovers` | integer | The player's turnovers. |
| `blocks_in_favor` | integer | The player's shots blocked (blocks made). |
| `blocks_against` | integer | The player's own shots that were blocked. |
| `foul_commited` | integer | The player's fouls committed. |
| `foul_received` | integer | The player's fouls drawn. |
| `p_ir` | integer | The player's PIR, performance index rating ((points + rebounds + assists + steals + blocks + fouls drawn) - (missed field goals + missed free throws + turnovers + shots blocked + fouls committed)). |
| `plus_minus` | integer | The player's plus-minus: points scored minus allowed while on court (team line: the final margin). |
| `assists_turnover_ratio` | numeric | The player's assist-to-turnover ratio (0 in every sample: not computed). |
| `defensive_rating` | numeric | The player's defensive rating (0 in every sample: not computed). |
| `efficiency` | integer | The player's efficiency as the feed computes it (equal to `pIR` on 2025-26 team lines). |
| `points` | integer | The player's points. |
| `efficiency_custom` | numeric | The player's custom efficiency as the federation computes it (equal to `efficiency` on player rows; 0 on team lines). |
| `efficiency_game_score` | numeric | The player's game score (0 in every sample: not computed). |
| `fast_break_points_attempted` | integer | The player's fast-break attempts (0 in every sample: not computed). |
| `fast_break_points_made` | integer | The player's fast-break makes (0 in every sample: not computed). |
| `usage_percentage` | numeric | The player's usage percentage (0 in every sample: not computed). |
| `m_vp_votes` | integer | The player's MVP votes (0 in every sample). |
| `minus` | integer | The player's points allowed on court (0 in every sample: not computed). |
| `offensive_rating` | numeric | The player's offensive rating (0 in every sample: not computed). |
| `p_er` | numeric | The player's PER (0 in every sample: not computed). |
| `plus` | integer | The player's points scored on court (0 in every sample: not computed). |
| `points_fast_break` | integer | The player's fast-break points. |
| `points_in_the_paint` | integer | The player's points in the paint. |
| `points_in_the_paint_attempted` | integer | The player's paint attempts (0 in every sample: not computed). |
| `points_in_the_paint_made` | integer | The player's paint makes (0 in every sample: not computed). |
| `points_second_chance` | integer | The player's second-chance points. |
| `second_chance_points_attempted` | integer | The player's second-chance attempts (0 in every sample: not computed). |
| `second_chance_points_made` | integer | The player's second-chance makes (0 in every sample: not computed). |
| `true_shooting_attempts` | integer | The player's true-shooting attempts (0 in every sample: not computed). |
| `true_shooting_percentage` | numeric | The player's true-shooting percentage (0 in every sample: not computed). |
| `player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `match_team_player_firstname` | character | The player's given name, as entered for this match (lower-case n in this route). |
| `match_team_player_lastname` | character | The player's family name, as entered for this match (lower-case n in this route). |
| `match_team_player_year_of_birth` | character | Birth year from the match entry, sent as a string ('2002'); the profile `person.yearOfBirth` is an integer. |
| `jersey_number` | character | Shirt number worn, sent as a string ('1', '55'). |
| `starting_lineup` | logical | True when the player started. |
| `captain` | logical | Games as captain. |
| `played` | logical | True when the player got on court. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_competition` / `kzsCompetition`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's top league 2025-26 = 579, 2026-27 = 608). Joins to /competitions/\{competitionId\} and the `competitionId` query params. |
| `name` | character | Competition name, Slovenian (glossary in kzs-returns.md). |
| `season_id` | integer | Season id: OPAQUE, not a year (1 = 2000/2001 ... 27 = 2026/2027, 31 = 1991/1992). The season `name` is 'START/END'; the sdv season is the END year (the second half of `name`). |
| `season_name` | character | Season, 'START/END' (2025/2026); sdv season = the END year. |
| `season_is_active` | logical | True for the current season only (2026/2027 on 2026-10-12). |
| `season_active` | logical | Same as `isActive`. |
| `gender` | character | MALE or FEMALE. |
| `category` | character | Age category: ABSOLUTE (senior) or U8-U23 / ANY (code table in kzs-returns.md). |
| `rank` | character | Tier: FIRST-FOURTH or TOURNAMENT (code table). |
| `type` | character | Competition type (code table). |
| `season` | integer | Season of the record: opaque id and 'START/END' name. |
| `social_medias` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_competitions` / `kzsCompetitions`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's top league 2025-26 = 579, 2026-27 = 608). Joins to /competitions/\{competitionId\} and the `competitionId` query params. |
| `name` | character | Competition name, Slovenian; the sponsor name changes over the years (glossary in kzs-returns.md). |
| `gender` | character | MALE or FEMALE. |
| `category` | character | Age category: ABSOLUTE (senior) or U8-U23 / ANY (code table in kzs-returns.md). |
| `rank` | character | Tier: FIRST-FOURTH or TOURNAMENT (code table). |
| `season_id` | integer | Season id: OPAQUE, not a year (1 = 2000/2001 ... 27 = 2026/2027, 31 = 1991/1992). The season `name` is 'START/END'; the sdv season is the END year (the second half of `name`). |
| `season_name` | character | Season, 'START/END' (2025/2026); sdv season = the END year. |
| `season_is_active` | logical | True for the current season only (2026/2027 on 2026-10-12). |
| `season_active` | logical | Same as `isActive`. |
| `type` | character | Competition type (code table); absent on 2 competitions. |
| `season` | integer | The competition's season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_match` / `kzsMatch`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | KZS match id. Joins to /matches/\{matchId\} (and its /playByPlay, /stats) and stats `matchId`. |
| `competition_id` | integer | Competition id: one per competition per season (men's top league 2025-26 = 579, 2026-27 = 608). Joins to /competitions/\{competitionId\} and the `competitionId` query params. |
| `competition_name` | character | Competition name (Slovenian; the sponsor name changes: Liga Telemach 2007-15, NovaKBM 2015-24, OTP banka 2024-). |
| `competition_type` | character | Competition type (code table). |
| `competition_phase_id` | integer | Competition-phase id. Joins to `competitions[].competitionPhaseId` on matches and `/competitions/\{competitionId\}` `phases[].id`. |
| `competition_phase_name` | character | Phase name, Slovenian (see `phases[].name`). |
| `transferred` | logical | True when the match was carried over from an earlier phase (results transferred). |
| `season_id` | integer | Opaque KZS season id (27 = 2026/2027); the sdv season is the END year in season. |
| `season` | integer | Season END year (2026/2027 = 2027), from the row's own season name or id, else from the request. |
| `genius_match_id` | integer | Genius LiveStats match id parsed from fiba_live_stats_url (org KZS); null before 2015/16. |
| `organiser_team_id` | integer | Team id: one club team in one season (Ilirija 2025-26 = 17551). Joins to /teams/\{teamId\}, standings `teamId`, box-score `teamId` and the `teamId` query params. The organizing (home) team. |
| `round` | integer | Round (matchday) number within the phase. |
| `fiba_live_stats_url` | character | Genius Sports LiveStats URL 'https://fibalivestats.dcd.shared.geniussports.com/u/KZS/\{geniusMatchId\}/'; the number is the Genius match id that keys genius-livestats/ data.json. Absent before 2015-16 (no live stats). |
| `game_index` | integer | Game number within the round (fixture order). |
| `date_time` | character | Tip-off, UTC (ISO 8601 'Z'). |
| `attendance` | integer | Spectators (0 when not recorded). |
| `first_team_id` | integer | Match-team id: this team's entry in this one match (unique per match and side). Joins to play-by-play `matchTeamId`; NOT a team id. First (home) side. |
| `first_team_team_id` | integer | Team id: one club team in one season (Ilirija 2025-26 = 17551). Joins to /teams/\{teamId\}, standings `teamId`, box-score `teamId` and the `teamId` query params. |
| `first_team_name` | character | First (home) team name; absent on 2007-08 headers. |
| `first_team_home_jersey_color` | character | First team home color, hex. |
| `first_team_guest_jersey_color` | character | First team away color, hex. |
| `first_team_logo_uuid` | character | First (home) team logo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `first_team_code` | character | First team 3-letter code. |
| `first_team_forfeited` | logical | True when this team forfeited. |
| `first_team_is_placeholder` | logical | True when the slot is a bracket placeholder. |
| `first_team_best_performer_player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `first_team_best_performer_player_first_name` | character | The player's given name as registered with KZS. |
| `first_team_best_performer_player_last_name` | character | The player's family name as registered with KZS. |
| `first_team_best_performer_player_photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `first_team_best_performer_efficiency` | integer | Efficiency (PIR) in the match. |
| `first_team_best_performer_points` | integer | Points in the match. |
| `first_team_best_performer_rebounds` | integer | Rebounds in the match. |
| `first_team_best_performer_assists` | integer | Assists in the match. |
| `first_team_best_performer_steals` | integer | Steals in the match. |
| `first_team_best_performer_blocks` | integer | Blocks in the match. |
| `second_team_id` | integer | Match-team id: this team's entry in this one match (unique per match and side). Joins to play-by-play `matchTeamId`; NOT a team id. Second (away) side. |
| `second_team_team_id` | integer | Team id: one club team in one season (Ilirija 2025-26 = 17551). Joins to /teams/\{teamId\}, standings `teamId`, box-score `teamId` and the `teamId` query params. |
| `second_team_name` | character | Second (away) team name; absent on 2007-08 headers. |
| `second_team_home_jersey_color` | character | Second team home color, hex. |
| `second_team_guest_jersey_color` | character | Second team away color, hex. |
| `second_team_logo_uuid` | character | Second (away) team logo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `second_team_code` | character | Second team 3-letter code. |
| `second_team_forfeited` | logical | True when this team forfeited. |
| `second_team_is_placeholder` | logical | True when the slot is a bracket placeholder. |
| `second_team_best_performer_player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `second_team_best_performer_player_first_name` | character | The player's given name as registered with KZS. |
| `second_team_best_performer_player_last_name` | character | The player's family name as registered with KZS. |
| `second_team_best_performer_player_photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `second_team_best_performer_efficiency` | integer | Efficiency (PIR) in the match. |
| `second_team_best_performer_points` | integer | Points in the match. |
| `second_team_best_performer_rebounds` | integer | Rebounds in the match. |
| `second_team_best_performer_assists` | integer | Assists in the match. |
| `second_team_best_performer_steals` | integer | Steals in the match. |
| `second_team_best_performer_blocks` | integer | Blocks in the match. |
| `sport_hall_id` | integer | Sport hall (venue) id. /sportHalls/\{id\} is in the site bundle, not captured. |
| `sport_hall_name` | character | Name of the venue (sports hall) where the game is played or the team is based. |
| `first_team_score` | integer | First (home) team final score. |
| `second_team_score` | integer | Second (away) team final score. |
| `score_inserted_manually` | logical | True when the score was typed in by the federation rather than taken from the live-stats feed. |
| `status` | character | Match status: FINISHED in every sample (the capture banks final games only); the site also filters POSTPONED matches. |
| `referee1_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `referee1_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `referee1_person_first_name` | character | The official's given name. |
| `referee1_person_last_name` | character | The official's family name. |
| `referee1_person_gender` | character | MALE or FEMALE. |
| `referee1_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `referee2_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `referee2_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `referee2_person_first_name` | character | The official's given name. |
| `referee2_person_last_name` | character | The official's family name. |
| `referee2_person_gender` | character | MALE or FEMALE. |
| `referee2_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `referee3_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `referee3_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `referee3_person_first_name` | character | The official's given name. |
| `referee3_person_last_name` | character | The official's family name. |
| `referee3_person_gender` | character | MALE or FEMALE. |
| `referee3_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `commissioner_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `commissioner_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `commissioner_person_first_name` | character | The official's given name. |
| `commissioner_person_last_name` | character | The official's family name. |
| `commissioner_person_gender` | character | MALE or FEMALE. |
| `commissioner_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `referee_controller_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `referee_controller_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `referee_controller_person_first_name` | character | The official's given name. |
| `referee_controller_person_last_name` | character | The official's family name. |
| `referee_controller_person_gender` | character | MALE or FEMALE. |
| `referee_controller_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `gender` | character | MALE or FEMALE. |
| `live_stats` | logical | True when the match has live stats (box score and play-by-play). |
| `without_stats` | logical | True when the match keeps no statistics. |
| `delegated` | logical | True once officials are assigned to the match. |
| `home_jersey_color` | character | Home jersey color, hex '#RRGGBB'. |
| `guest_jersey_color` | character | Away jersey color, hex. |
| `bests` | character | Each team's top player per stat. |
| `match_evaluation_id` | integer | Id of the officials' evaluation record (internal; no public route). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_matches` / `kzsMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | KZS match id. Joins to /matches/\{matchId\} (and its /playByPlay, /stats) and stats `matchId`. |
| `competition_id` | integer | Competition id: one per competition per season (men's top league 2025-26 = 579, 2026-27 = 608). Joins to /competitions/\{competitionId\} and the `competitionId` query params. |
| `competition_name` | character | Competition name (Slovenian; the sponsor name changes: Liga Telemach 2007-15, NovaKBM 2015-24, OTP banka 2024-). |
| `competition_type` | character | Competition type (code table). |
| `competition_phase_id` | integer | Competition-phase id. Joins to `competitions[].competitionPhaseId` on matches and `/competitions/\{competitionId\}` `phases[].id`. |
| `competition_phase_name` | character | Phase name, Slovenian ('Redni del' = regular season, '1. del' = first stage). |
| `transferred` | logical | True when the match was carried over from an earlier phase (results transferred). |
| `season_id` | integer | Season id: OPAQUE, not a year (1 = 2000/2001 ... 27 = 2026/2027, 31 = 1991/1992). The season `name` is 'START/END'; the sdv season is the END year (the second half of `name`). |
| `season` | integer | Season END year (2026/2027 = 2027), from the row's own season name or id, else from the request. |
| `genius_match_id` | integer | Genius LiveStats match id parsed from fiba_live_stats_url (org KZS); null before 2015/16. |
| `organiser_team_id` | integer | Team id of the organizer (home) side; null in older headers, which send an empty organizer. |
| `round` | integer | Round (matchday) number within the phase. |
| `fiba_live_stats_url` | character | Genius Sports LiveStats URL 'https://fibalivestats.dcd.shared.geniussports.com/u/KZS/\{geniusMatchId\}/'; the number is the Genius match id that keys genius-livestats/ data.json. Absent before 2015-16 (no live stats). |
| `game_index` | integer | Game number within the round (fixture order). |
| `date_time` | character | Tip-off, UTC (ISO 8601 'Z'). |
| `attendance` | integer | Spectators (0 when not recorded). |
| `sport_hall_name` | character | Name of the venue (sports hall) where the game is played or the team is based. |
| `sport_hall_address` | character | Venue address, one line. |
| `sport_hall_id` | integer | Sport hall (venue) id. /sportHalls/\{id\} is in the site bundle, not captured. |
| `first_team_id` | integer | Match-team id: this team's entry in this one match (unique per match and side). Joins to play-by-play `matchTeamId`; NOT a team id. First (home) side. |
| `first_team_team_id` | integer | Team id: one club team in one season (Ilirija 2025-26 = 17551). Joins to /teams/\{teamId\}, standings `teamId`, box-score `teamId` and the `teamId` query params. First (home) team. |
| `is_first_team_placeholder` | logical | True when the first (home) slot is a bracket placeholder, not yet a team. |
| `second_team_id` | integer | Match-team id: this team's entry in this one match (unique per match and side). Joins to play-by-play `matchTeamId`; NOT a team id. Second (away) side. |
| `second_team_team_id` | integer | Team id: one club team in one season (Ilirija 2025-26 = 17551). Joins to /teams/\{teamId\}, standings `teamId`, box-score `teamId` and the `teamId` query params. Second (away) team. |
| `is_second_team_placeholder` | logical | True when the second (away) slot is a placeholder. |
| `first_team_name` | character | First (home) team name. |
| `first_team_short_name` | character | First team short name ('' when none). |
| `second_team_name` | character | Second (away) team name. |
| `second_team_short_name` | character | Second team short name ('' when none). |
| `first_team_score` | integer | First (home) team final score. |
| `second_team_score` | integer | Second (away) team final score. |
| `score_inserted_manually` | logical | True when the score was typed in by the federation rather than taken from the live-stats feed. |
| `first_team_logo_uuid` | character | First (home) team logo: image file id, served at https://api.kzs.si/public/images/\{uuid\} (PNG). |
| `second_team_logo_uuid` | character | Second (away) team logo: image file id, served at https://api.kzs.si/public/images/\{uuid\} (PNG). |
| `first_team_code` | character | First team 3-letter code (club code). |
| `second_team_code` | character | Second team 3-letter code. |
| `status` | character | Match status: FINISHED in every sample (POSTPONED filtered by the site on other lists). |
| `delegated` | logical | True once officials are assigned to the match. |
| `referee1_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `referee1_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `referee1_person_first_name` | character | The official's given name. |
| `referee1_person_last_name` | character | The official's family name. |
| `referee1_person_gender` | character | MALE or FEMALE. |
| `referee1_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `referee2_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `referee2_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `referee2_person_first_name` | character | The official's given name. |
| `referee2_person_last_name` | character | The official's family name. |
| `referee2_person_gender` | character | MALE or FEMALE. |
| `referee2_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `referee3_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `referee3_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `referee3_person_first_name` | character | The official's given name. |
| `referee3_person_last_name` | character | The official's family name. |
| `referee3_person_gender` | character | MALE or FEMALE. |
| `referee3_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `commissioner_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `commissioner_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `commissioner_person_first_name` | character | The official's given name. |
| `commissioner_person_last_name` | character | The official's family name. |
| `commissioner_person_gender` | character | MALE or FEMALE. |
| `commissioner_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `referee_controller_id` | integer | Official id (referee/commissioner registry); a different key space from `person.id`. /referees/ and /commissioners/ are in the site bundle but not captured. |
| `referee_controller_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `referee_controller_person_first_name` | character | The official's given name. |
| `referee_controller_person_last_name` | character | The official's family name. |
| `referee_controller_person_gender` | character | MALE or FEMALE. |
| `referee_controller_ranks` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `match_evaluation_id` | integer | Id of the officials' evaluation record (internal; no public route). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_pbp` / `kzsPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id: the federation key of a game, global across seasons (joins kzs_matches and kzs_match). |
| `action_number` | integer | 1-based position of the action in the feed, which is in game order. |
| `team_side` | character | Which side of the match the row belongs to: home (the organizer, firstTeam on the wire) or away. |
| `source` | character | Feed the action came from: GENIUS_SPORTS in every sample. |
| `clock` | character | Time remaining in the period, 'MM:SS:CC' (minutes, seconds, hundredths): '09:56:00' = 9:56 left. |
| `action_type` | character | Action type (code table). |
| `sub_type` | character | Action subtype ('' when none; code table). |
| `qualifiers` | character | Semicolon-separated qualifiers ('' when none; code table). |
| `x` | numeric | Location along the court length, 0-100 percent (see the coordinate section): shots, and from 2020-21 fouls and turnovers; 0.0 when the row has no location. |
| `y` | numeric | Location across the court width, 0-100 percent (see the coordinate section); 0.0 when the row has no location. |
| `area` | character | Court zone of the action (code table): set on shots, and from 2020-21 on located fouls and turnovers; '' on rows without a location and on every shot of early 2015-16 games. |
| `side` | character | Basket end: LEFT (x≈0) or RIGHT (x≈100). Absent on non-shot rows before 2020-21 and on some 2020-21 rows (read absent on a shot as LEFT). |
| `success` | logical | True when the shot / free throw was made (true on non-shot rows). |
| `score1` | integer | First (home) team score after the action, a numeric STRING. |
| `score2` | integer | Second (away) team score after the action, a numeric STRING. |
| `period` | integer | Period number; overtime restarts at 1 with periodType OVERTIME. |
| `period_type` | character | REGULAR or OVERTIME. |
| `part` | character | Period label: QUARTER1-QUARTER4, then OT1 (OT2 and on by the same pattern, unobserved). |
| `match_team_player_id` | integer | Match-player id: the player's entry in this one match; NOT the player id. No captured route is keyed by it: join on `playerId` on the same row. |
| `player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `match_team_player_first_name` | character | The acting player's given name, as entered for this match. |
| `match_team_player_last_name` | character | The acting player's family name, as entered for this match. |
| `team_application_id` | integer | Team-application id: the team's registration (entry) for the season; play-by-play `teamApplicationId` is the same key space. |
| `team_name` | character | Team name for the season, sponsor included (e.g. 'Perspektiva Ilirija'). |
| `match_team_id` | integer | Match-team id: this team's entry in this one match (unique per match and side). Joins to play-by-play `matchTeamId`; NOT a team id. |
| `player_photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `shirt_number` | character | Shirt number worn by the acting player, sent as a string. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_pbp_players` / `kzsPbpPlayers`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id: the federation key of a game, global across seasons (joins kzs_matches and kzs_match). |
| `team_side` | character | Which side of the match the row belongs to: home (the organizer, firstTeam on the wire) or away. |
| `player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. Players listed here are the first (home) team. |
| `first_name` | character | The home player's (as in the feed) given name. |
| `last_name` | character | The home player's (as in the feed) family name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_period_scores` / `kzsPeriodScores`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id: the federation key of a game, global across seasons (joins kzs_matches and kzs_match). |
| `score_id` | integer | Period-score row id. |
| `match_part` | character | Period: QUARTER1-QUARTER4, then OT1 for the first overtime (OT2 and on by the same pattern, unobserved). |
| `first_team_score` | integer | First (home) team points in the period. |
| `second_team_score` | integer | Second (away) team points in the period. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_phases` / `kzsPhases`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `season` | integer | Season END year (2026/2027 = 2027), from the row's own season name or id, else from the request. |
| `phase_id` | integer | Competition-phase id. Joins to `competitions[].competitionPhaseId` on matches and `/competitions/\{competitionId\}` `phases[].id`. |
| `name` | character | Phase name, Slovenian: 'Redni del' = regular season, 'Četrtfinale' = quarterfinal, 'Polfinale' = semifinal, 'Finale' = final, '1. del' / '2. del' = first / second stage. |
| `start_date` | character | Phase start date (UTC midnight). |
| `end_date` | character | Phase end date (UTC midnight). |
| `type` | character | Phase format (code table). |
| `groups` | character | Groups of the phase (empty when the phase has one table). |
| `wins_needed` | integer | Wins needed to take a best-of series. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_player` / `kzsPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `identification_number` | integer | Player's KZS registration (license) number; a different key space from the player id, used by no captured route. |
| `person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `first_name` | character | The player's given name. |
| `last_name` | character | The player's family name. |
| `year_of_birth` | integer | Year of birth (players: public bio). |
| `nationality_id` | integer | Country id (FMS internal; use the ISO codes). |
| `nationality_alpha2_code` | character | ISO 3166-1 alpha-2 country code. |
| `nationality_alpha3_code` | character | ISO 3166-1 alpha-3 country code. |
| `nationality_name` | character | Country name in Slovenian (e.g. 'Združene države' = United States); use `engName` or the ISO codes. |
| `nationality_eng_name` | character | Country name in English. |
| `homegrown` | logical | True when the player counts as homegrown (domači igralec) for roster limits. |
| `photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `positions` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_player_leaderboard` / `kzsPlayerLeaderboard`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `stats_category` | character | Stat category of the board (PTS points, R rebounds, ASS assists ...): the request's, the rows do not echo it. |
| `club_id` | integer | Club id: the club across seasons and categories (Ilirija = 16). No captured route is keyed by it. |
| `club_fullname` | character | Club's full legal name. |
| `club_logo_uuid` | character | Club logo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `club_code` | character | Club 3-letter code. |
| `team_id` | integer | Team id: one club team in one season (Ilirija 2025-26 = 17551). Joins to /teams/\{teamId\}, standings `teamId`, box-score `teamId` and the `teamId` query params. |
| `team_name` | character | Team name for the season, sponsor included. |
| `games_played` | integer | Games the player played in the competition. |
| `sum` | numeric | Season total of the requested statsCategory. |
| `average` | numeric | Per-game average of the statsCategory. |
| `max` | numeric | Single-game best of the statsCategory. |
| `player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `player_firstname` | character | The player's given name as registered with KZS (lower-case n in this route). |
| `player_lastname` | character | The player's family name as registered with KZS (lower-case n in this route). |
| `photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_player_stats` / `kzsPlayerStats`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | Player registry id of the request (the body does not echo it). |
| `season_id` | integer | Opaque KZS season id (27 = 2026/2027); the sdv season is the END year in season. |
| `season` | integer | Season END year (2026/2027 = 2027), from the row's own season name or id, else from the request. |
| `competition_id` | integer | Competition id: one per competition per season (men's top league 2025-26 = 579, 2026-27 = 608). Joins to /competitions/\{competitionId\} and the `competitionId` query params. |
| `a1` | integer | Season total: free throws attempted. |
| `a2` | integer | Season total: two-pointers attempted. |
| `a3` | integer | Season total: three-pointers attempted. |
| `pts` | integer | Season total: points. |
| `ass` | integer | Season total: assists. |
| `blag` | integer | Season total: own shots blocked (blocks against). |
| `blfv` | integer | Season total: blocks made (blocks in favor). |
| `captain` | integer | Games as captain. |
| `m1` | integer | Season total: free throws made. |
| `m2` | integer | Season total: two-pointers made. |
| `m3` | integer | Season total: three-pointers made. |
| `mins` | numeric | Season total: minutes played (decimal minutes). |
| `pfcm` | integer | Season total: fouls committed. |
| `pfrv` | integer | Season total: fouls received. |
| `rd` | integer | Season total: defensive rebounds. |
| `ro` | integer | Season total: offensive rebounds. |
| `st` | integer | Season total: steals. |
| `startinglineup` | integer | Games the player started in the competition. |
| `tov` | integer | Season total: turnovers. |
| `played` | integer | Games the player played in the competition. |
| `plus_minus` | integer | Season total: the team's point difference while the player was on court. |
| `efficiency` | integer | Season total: efficiency (PIR). |
| `avgpts` | numeric | Per game: points. |
| `avga1` | numeric | Per game: free throws attempted. |
| `avga2` | numeric | Per game: two-pointers attempted. |
| `avga3` | numeric | Per game: three-pointers attempted. |
| `avgass` | numeric | Per game: assists. |
| `avgblag` | numeric | Per game: own shots blocked (blocks against). |
| `avgblfv` | numeric | Per game: blocks made (blocks in favor). |
| `avgm1` | numeric | Per game: free throws made. |
| `avgm2` | numeric | Per game: two-pointers made. |
| `avgm3` | numeric | Per game: three-pointers made. |
| `avgmins` | numeric | Per game: minutes played (decimal minutes). |
| `avgpfcm` | numeric | Per game: fouls committed. |
| `avgpfrv` | numeric | Per game: fouls received. |
| `avgrd` | numeric | Per game: defensive rebounds. |
| `avgro` | numeric | Per game: offensive rebounds. |
| `avgsecs` | integer | Per game: seconds (0 in every sample: unused). |
| `avgst` | numeric | Per game: steals. |
| `avgtov` | numeric | Per game: turnovers. |
| `avgplus_minus` | numeric | Per game: the team's point difference while the player was on court. |
| `avgefficiency` | numeric | Per game: efficiency (PIR). |
| `live_stats` | logical | True when the competition has live stats. |
| `competition_name` | character | Competition name, Slovenian (e.g. 'Liga OTP banka', 'Pokal Spar'). |
| `competition_rank` | character | Tier of the competition (code table). |
| `competition_category` | character | Category of the competition (code table). |
| `competition_gender` | character | MALE or FEMALE competition. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_playing_days` / `kzsPlayingDays`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `date` | character | Calendar date of the match day, 'YYYY-MM-DD'. |
| `no_of_games` | integer | Matches on that day. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_roster` / `kzsRoster`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Team id: one club team in one season (joins kzs_teams); not the match-team id and not the club id. |
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `roster_entry_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `identification_number` | integer | Player's KZS registration (license) number; a different key space from the player id, used by no captured route. |
| `person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `first_name` | character | The player's given name. |
| `last_name` | character | The player's family name. |
| `year_of_birth` | integer | Year of birth (players: public bio). |
| `nationality_id` | integer | Country id (FMS internal; use the ISO codes). |
| `nationality_alpha2_code` | character | ISO 3166-1 alpha-2 country code. |
| `nationality_alpha3_code` | character | ISO 3166-1 alpha-3 country code. |
| `nationality_name` | character | Country name in Slovenian (e.g. 'Združene države' = United States); use `engName` or the ISO codes. |
| `nationality_eng_name` | character | Country name in English. |
| `homegrown` | logical | True when the player counts as homegrown (domači igralec) for roster limits. |
| `photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `positions` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `jersey_number` | character | Shirt number worn, sent as a string ('1', '55'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_rounds` / `kzsRounds`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `phase_id` | integer | Competition-phase id. Joins to `competitions[].competitionPhaseId` on matches and `/competitions/\{competitionId\}` `phases[].id`. |
| `rounds` | integer | Number of rounds in the phase. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_score_changes` / `kzsScoreChanges`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | KZS match id. Joins to /matches/\{matchId\} (and its /playByPlay, /stats) and stats `matchId`. |
| `minute` | integer | Game minute (1-40, then overtime minutes). |
| `score1` | integer | First (home) team score at the end of the minute, an integer. |
| `score2` | integer | Second (away) team score at the end of the minute, an integer. |
| `total_minutes` | integer | Game length in minutes (40, 45 with one overtime). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_seasons` / `kzsSeasons`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | Season id: OPAQUE, not a year (1 = 2000/2001 ... 27 = 2026/2027, 31 = 1991/1992). The season `name` is 'START/END'; the sdv season is the END year (the second half of `name`). |
| `name` | character | Season, 'START/END' (2025/2026); the sdv season is the END year. |
| `is_active` | logical | True for the current season only (2026/2027 on 2026-10-12). |
| `active` | logical | Same as `isActive`. |
| `season` | integer | Season END year (2026/2027 = 2027), from the row's own season name or id, else from the request. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_standings` / `kzsStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `phase_id` | integer | Competition-phase id. Joins to `competitions[].competitionPhaseId` on matches and `/competitions/\{competitionId\}` `phases[].id`. |
| `phase_name` | character | Phase name, Slovenian (see `phases[].name`). |
| `phase_type` | character | Phase format (code table). |
| `group_id` | integer | Group id inside the phase (null when the table is the phase's own). |
| `group_name` | character | Group name inside the phase (null when the table is the phase's own). |
| `position` | integer | 1-based position of the row in its table, in the order the API lists it (the wire has no rank column). |
| `team_id` | integer | Team id: one club team in one season (Ilirija 2025-26 = 17551). Joins to /teams/\{teamId\}, standings `teamId`, box-score `teamId` and the `teamId` query params. |
| `team_name` | character | Team name for the season, sponsor included. |
| `club_code` | character | Club 3-letter code. |
| `logo_uuid` | character | Team logo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `games_played` | integer | Games played in the phase. |
| `won` | integer | Wins in the phase. |
| `lost` | integer | Losses in the phase. |
| `pts_plus` | integer | Points scored by the team through its games played. |
| `pts_minus` | integer | Points allowed. |
| `home_won` | integer | Home games the team has won. |
| `home_lost` | integer | Home games the team has lost. |
| `away_won` | integer | Away games the team has won. |
| `away_lost` | integer | Away games the team has lost. |
| `points` | integer | Table points: 2 per win, 1 per loss (Krka 26-1 = 53). |
| `draws` | integer | Draws (0: basketball has none). |
| `lost_points` | integer | Table points deducted (0 in every sample). |
| `tie_break_position` | integer | Final position after tie-breaks (absent on playoff-phase rows). |
| `pts_difference` | integer | Point differential (scored - allowed). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_team` / `kzsTeam`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Team-application id: the team's registration (entry) for the season; play-by-play `teamApplicationId` is the same key space. |
| `team_application_id` | integer | Team-application id: the team's registration (entry) for the season; play-by-play `teamApplicationId` is the same key space. |
| `club_id` | integer | Club id: the club across seasons and categories (Ilirija = 16). No captured route is keyed by it. |
| `club_member` | logical | True when the club is a KZS member (false on nested copies that omit it). |
| `category` | character | Age category: ABSOLUTE (senior) or U8-U23 / ANY (code table in kzs-returns.md). |
| `rank` | character | Tier: FIRST-FOURTH or TOURNAMENT (code table). |
| `gender` | character | MALE or FEMALE. |
| `sport_hall_id` | integer | Sport hall (venue) id. /sportHalls/\{id\} is in the site bundle, not captured. |
| `sport_hall_name` | character | Name of the venue (sports hall) where the game is played or the team is based. |
| `sport_hall_address_id` | integer | Id of the venue's address record. |
| `sport_hall_address_post_office_id` | integer | Post-office id (FMS internal). |
| `sport_hall_address_post_office_zip_code` | character | Postal code (REDACTED under a club `addresses[]` row; kept for venues). |
| `sport_hall_address_post_office_name` | character | Post-office town. |
| `sport_hall_address_post_office_municipality` | character | Municipality, upper case. |
| `sport_hall_address_post_office_country` | character | Country, ISO 3166-1 alpha-2 (SI). |
| `sport_hall_address_street` | character | Venue street (a public sports hall). |
| `sport_hall_address_house_number` | character | Venue house number, a string ('6 A'). |
| `name` | character | Team name for the season (sponsor name included). |
| `code` | character | Team 3-letter code. |
| `season_id` | integer | Season id: OPAQUE, not a year (1 = 2000/2001 ... 27 = 2026/2027, 31 = 1991/1992). The season `name` is 'START/END'; the sdv season is the END year (the second half of `name`). |
| `season_name` | character | Season, 'START/END' (2025/2026); sdv season = the END year. |
| `season_is_active` | logical | True for the current season only (2026/2027 on 2026-10-12). |
| `season_active` | logical | Same as `isActive`. |
| `short_name` | character | Team short name ('' when none). |
| `home_jersey_color` | character | Home jersey color, hex '#RRGGBB'. |
| `guest_jersey_color` | character | Away jersey color, hex. |
| `logo_uuid` | character | Logo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `season` | integer | Season of the registration. |
| `competitions` | character | Competitions of the team this season (id, name, rule, phases). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_team_box_score` / `kzsTeamBoxScore`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id: the federation key of a game, global across seasons (joins kzs_matches and kzs_match). |
| `team_side` | character | Which side of the match the row belongs to: home (the organizer, firstTeam on the wire) or away. |
| `team_id` | integer | Team id: one club team in one season (joins kzs_teams); not the match-team id and not the club id. |
| `team_name` | character | Name of the team for the season, sponsor included. |
| `minutes` | numeric | Team minutes: the sum of its players (200.0 = 5 x 40; 0.0 on 2015-16 team lines). |
| `two_pm` | integer | The team's two-point field goals made. |
| `two_pa` | integer | The team's two-point field goals attempted. |
| `two_p_perc` | numeric | The team's two-point percentage, 0-100. |
| `three_pm` | integer | The team's three-point field goals made. |
| `three_pa` | integer | The team's three-point field goals attempted. |
| `three_p_perc` | numeric | The team's three-point percentage, 0-100. |
| `f_tm` | integer | The team's free throws made. |
| `f_ta` | integer | The team's free throws attempted. |
| `f_t_perc` | numeric | The team's free-throw percentage, 0-100. |
| `fg_m` | integer | The team's field goals made. |
| `fg_a` | integer | The team's field goals attempted. |
| `fg_perc` | numeric | The team's field-goal percentage, 0-100. |
| `offensive_rebounds` | integer | The team's offensive rebounds. |
| `defensive_rebounds` | integer | The team's defensive rebounds. |
| `total_rebounds` | integer | The team's total rebounds. |
| `assists` | integer | The team's assists. |
| `steals` | integer | The team's steals. |
| `turnovers` | integer | The team's turnovers. |
| `blocks_in_favor` | integer | The team's shots blocked (blocks made). |
| `blocks_against` | integer | The team's own shots that were blocked. |
| `foul_commited` | integer | The team's fouls committed. |
| `foul_received` | integer | The team's fouls drawn. |
| `p_ir` | integer | The team's PIR, performance index rating ((points + rebounds + assists + steals + blocks + fouls drawn) - (missed field goals + missed free throws + turnovers + shots blocked + fouls committed)). |
| `plus_minus` | numeric | The team's plus-minus: points scored minus allowed while on court (team line: the players' sum divided by five, close to the final margin). |
| `assists_turnover_ratio` | numeric | The team's assist-to-turnover ratio (0 in every sample: not computed). |
| `defensive_rating` | numeric | The team's defensive rating (0 in every sample: not computed). |
| `efficiency` | integer | Team efficiency (PIR); -1 on 2015-16 team lines (not computed). |
| `points` | integer | The team's points. |
| `efficiency_custom` | numeric | The team's custom efficiency as the federation computes it (equal to `efficiency` on player rows; 0 on team lines). |
| `efficiency_game_score` | numeric | The team's game score (0 in every sample: not computed). |
| `fast_break_points_attempted` | integer | The team's fast-break attempts (0 in every sample: not computed). |
| `fast_break_points_made` | integer | The team's fast-break makes (0 in every sample: not computed). |
| `usage_percentage` | numeric | The team's usage percentage (0 in every sample: not computed). |
| `m_vp_votes` | integer | The team's MVP votes (0 in every sample). |
| `minus` | integer | The team's points allowed on court (0 in every sample: not computed). |
| `offensive_rating` | numeric | The team's offensive rating (0 in every sample: not computed). |
| `p_er` | numeric | The team's PER (0 in every sample: not computed). |
| `plus` | integer | The team's points scored on court (0 in every sample: not computed). |
| `points_fast_break` | integer | The team's fast-break points. |
| `points_in_the_paint` | integer | The team's points in the paint. |
| `points_in_the_paint_attempted` | integer | The team's paint attempts (0 in every sample: not computed). |
| `points_in_the_paint_made` | integer | The team's paint makes (0 in every sample: not computed). |
| `points_second_chance` | integer | The team's second-chance points. |
| `second_chance_points_attempted` | integer | The team's second-chance attempts (0 in every sample: not computed). |
| `second_chance_points_made` | integer | The team's second-chance makes (0 in every sample: not computed). |
| `true_shooting_attempts` | integer | The team's true-shooting attempts (0 in every sample: not computed). |
| `true_shooting_percentage` | numeric | The team's true-shooting percentage (0 in every sample: not computed). |
| `bench_points` | integer | Points by players who did not start. |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_scoring_run` | integer | Biggest unanswered scoring run, points. |
| `fouls_bench_technical` | integer | Technical fouls charged to the bench (not the coach). |
| `fouls_coach_disqualifying` | integer | Disqualifying fouls charged to the head coach. |
| `fouls_coach_technical` | integer | Technical fouls charged to the head coach. |
| `fouls_disqualifying` | integer | Disqualifying fouls by players (ejections). |
| `fouls_offensive` | integer | Offensive (charging) fouls by players. |
| `fouls_on` | integer | Fouls drawn by the team. |
| `fouls_personal` | integer | Personal fouls by players, all kinds that count toward fouling out. |
| `fouls_team` | integer | Team fouls (0 in every sample). |
| `fouls_technical` | integer | Technical fouls by players. |
| `fouls_technical_other` | integer | Other technical fouls (0 in every sample). |
| `fouls_throw_in` | integer | Throw-in fouls (0 in every sample). |
| `fouls_total` | integer | All fouls committed. |
| `fouls_unsportsmanlike` | integer | Unsportsmanlike (flagrant) fouls by players. |
| `fouled_out` | integer | Players fouled out (0 in every sample). |
| `lead_changes` | integer | Lead changes in the game. |
| `points_from_turnovers` | integer | Points off opponent turnovers. |
| `time_leading` | numeric | Time the team led, decimal minutes. |
| `times_scores_level` | integer | Times the score was tied. |
| `rebounds_team` | integer | Team rebounds (not credited to a player). |
| `rebounds_team_defensive` | integer | Defensive rebounds credited to the team, not a player. |
| `rebounds_team_offensive` | integer | Offensive rebounds credited to the team, not a player. |
| `turnovers_team` | integer | Team turnovers (not credited to a player). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_team_general` / `kzsTeamGeneral`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Team id: one club team in one season (joins kzs_teams); not the match-team id and not the club id. |
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `won` | integer | Wins in the competition (all phases). |
| `lost` | integer | Losses in the competition. |
| `last_games` | character | Recent results, 'W' or 'L' per game (order unverified). |
| `best_points_player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `best_points_player_identification_number` | integer | Player's KZS registration (license) number; a different key space from the player id, used by no captured route. |
| `best_points_player_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `best_points_player_person_first_name` | character | The player's given name. |
| `best_points_player_person_last_name` | character | The player's family name. |
| `best_points_player_person_year_of_birth` | integer | Year of birth (players: public bio). |
| `best_points_player_nationality_id` | integer | Country id (FMS internal; use the ISO codes). |
| `best_points_player_nationality_alpha2_code` | character | ISO 3166-1 alpha-2 country code. |
| `best_points_player_nationality_alpha3_code` | character | ISO 3166-1 alpha-3 country code. |
| `best_points_player_nationality_name` | character | Country name in Slovenian (e.g. 'Združene države' = United States); use `engName` or the ISO codes. |
| `best_points_player_nationality_eng_name` | character | Country name in English. |
| `best_points_player_homegrown` | logical | True when the player counts as homegrown (domači igralec) for roster limits. |
| `best_points_player_photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `best_points_player_positions` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `best_average_points` | numeric | That player's points per game. |
| `best_rebounds_player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `best_rebounds_player_identification_number` | integer | Player's KZS registration (license) number; a different key space from the player id, used by no captured route. |
| `best_rebounds_player_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `best_rebounds_player_person_first_name` | character | The player's given name. |
| `best_rebounds_player_person_last_name` | character | The player's family name. |
| `best_rebounds_player_person_year_of_birth` | integer | Year of birth (players: public bio). |
| `best_rebounds_player_nationality_id` | integer | Country id (FMS internal; use the ISO codes). |
| `best_rebounds_player_nationality_alpha2_code` | character | ISO 3166-1 alpha-2 country code. |
| `best_rebounds_player_nationality_alpha3_code` | character | ISO 3166-1 alpha-3 country code. |
| `best_rebounds_player_nationality_name` | character | Country name in Slovenian (e.g. 'Združene države' = United States); use `engName` or the ISO codes. |
| `best_rebounds_player_nationality_eng_name` | character | Country name in English. |
| `best_rebounds_player_homegrown` | logical | True when the player counts as homegrown (domači igralec) for roster limits. |
| `best_rebounds_player_photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `best_rebounds_player_positions` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `best_average_rebounds` | numeric | That player's rebounds per game. |
| `best_assists_player_id` | integer | Player id (KZS player registry). Joins to /players/\{playerId\}, box-score and play-by-play `playerId`. |
| `best_assists_player_identification_number` | integer | Player's KZS registration (license) number; a different key space from the player id, used by no captured route. |
| `best_assists_player_person_id` | integer | Person id: the federation's person record behind a player, coach or official; a different key space from player, coach and official ids. |
| `best_assists_player_person_first_name` | character | The player's given name. |
| `best_assists_player_person_last_name` | character | The player's family name. |
| `best_assists_player_person_year_of_birth` | integer | Year of birth (players: public bio). |
| `best_assists_player_nationality_id` | integer | Country id (FMS internal; use the ISO codes). |
| `best_assists_player_nationality_alpha2_code` | character | ISO 3166-1 alpha-2 country code. |
| `best_assists_player_nationality_alpha3_code` | character | ISO 3166-1 alpha-3 country code. |
| `best_assists_player_nationality_name` | character | Country name in Slovenian (e.g. 'Združene države' = United States); use `engName` or the ISO codes. |
| `best_assists_player_nationality_eng_name` | character | Country name in English. |
| `best_assists_player_homegrown` | logical | True when the player counts as homegrown (domači igralec) for roster limits. |
| `best_assists_player_photo_uuid` | character | Player photo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `best_assists_player_positions` | character | Unobserved: null, or an empty array, in every sample, so its type and meaning are unconfirmed. |
| `best_average_assists` | numeric | That player's assists per game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_team_leaderboard` / `kzsTeamLeaderboard`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `stats_category` | character | Stat category of the board (PTS points, R rebounds, ASS assists ...): the request's, the rows do not echo it. |
| `club_id` | integer | Club id: the club across seasons and categories (Ilirija = 16). No captured route is keyed by it. |
| `club_fullname` | character | Club's full legal name. |
| `club_logo_uuid` | character | Club logo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `club_code` | character | Club 3-letter code. |
| `team_id` | integer | Team id: one club team in one season (Ilirija 2025-26 = 17551). Joins to /teams/\{teamId\}, standings `teamId`, box-score `teamId` and the `teamId` query params. |
| `team_name` | character | Team name for the season, sponsor included. |
| `games_played` | integer | Games the team played in the competition. |
| `sum` | numeric | Season total of the requested statsCategory. |
| `average` | numeric | Per-game average of the statsCategory. |
| `max` | numeric | Single-game best of the statsCategory. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `kzs_teams` / `kzsTeams`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: one per competition per season (men's first league 2025/26 = 579, 2026/27 = 608). |
| `team_id` | integer | Team-application id: the team's registration (entry) for the season; play-by-play `teamApplicationId` is the same key space. |
| `team_application_id` | integer | Team-application id: the team's registration (entry) for the season; play-by-play `teamApplicationId` is the same key space. |
| `club_id` | integer | Club id: the club across seasons and categories (Ilirija = 16). No captured route is keyed by it. |
| `club_member` | logical | True when the club is a KZS member (false on nested copies that omit it). |
| `team_internal_ranking` | character | The club's internal team letter for the category (A = first team, B = second team). |
| `category` | character | Age category: ABSOLUTE (senior) or U8-U23 / ANY (code table in kzs-returns.md). |
| `rank` | character | Tier: FIRST-FOURTH or TOURNAMENT (code table). |
| `gender` | character | MALE or FEMALE. |
| `sport_hall_id` | integer | Sport hall (venue) id. /sportHalls/\{id\} is in the site bundle, not captured. |
| `sport_hall_name` | character | Name of the venue (sports hall) where the game is played or the team is based. |
| `name` | character | Team name for the season (sponsor name included). |
| `code` | character | Team 3-letter code. |
| `home_jersey_color` | character | Home jersey color, hex '#RRGGBB'. |
| `guest_jersey_color` | character | Away jersey color, hex. |
| `logo_uuid` | character | Team logo: image file id, served at https://api.kzs.si/public/images/\{uuid\}. |
| `home_team_color` | character | Home color, hex. |
| `guest_team_color` | character | Away color, hex. |
| `short_name` | character | Team short name ('' when none). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/kzs.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
