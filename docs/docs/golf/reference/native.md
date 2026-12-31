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


# `sdv.golf` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.golf` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.golf`.

## Native API — PGA TOUR GraphQL API

Flat (non-ESPN) wrappers for [PGA TOUR GraphQL API](https://www.pgatour.com). Host: `https://orchestrator.pgatour.com`. Each method is exposed under BOTH its snake_case name `pgatour_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.golf`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Public frontend key (read from pgatour.com on first use; $PGA_API_KEY to supply one).

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `pgatour_course_stats` / `pgatourCourseStats` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `tournamentId` | `parse_pgatour_course_stats` | — |
| `pgatour_field` / `pgatourField` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `id`, `include_withdrawn` → `includeWithdrawn` | `parse_pgatour_field` | — |
| `pgatour_hole_by_hole` / `pgatourHoleByHole` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `tournamentId`, `round` | `parse_pgatour_hole_by_hole` | — |
| `pgatour_hole_details` / `pgatourHoleDetails` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `tournamentId`, `course_id` → `courseId`, `hole` | `parse_pgatour_hole_details` | — |
| `pgatour_leaderboard` / `pgatourLeaderboard` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `id` | `parse_pgatour_leaderboard` | — |
| `pgatour_leaderboard_stats` / `pgatourLeaderboardStats` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `id`, `stats_type` → `statsType` | `parse_pgatour_leaderboard_stats` | — |
| `pgatour_past_champions` / `pgatourPastChampions` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `tournamentId` | `parse_pgatour_past_champions` | — |
| `pgatour_past_results` / `pgatourPastResults` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `id`, `year` | `parse_pgatour_past_results` | — |
| `pgatour_player` / `pgatourPlayer` | `https://orchestrator.pgatour.com/graphql` | — | `player_id` → `id` | `parse_pgatour_player` | — |
| `pgatour_player_directory` / `pgatourPlayerDirectory` | `https://orchestrator.pgatour.com/graphql` | — | `tour_code` → `tourCode`, `active` | `parse_pgatour_player_directory` | — |
| `pgatour_player_results` / `pgatourPlayerResults` | `https://orchestrator.pgatour.com/graphql` | — | `player_id` → `playerId`, `tour_code` → `tourCode` | `parse_pgatour_player_results` | — |
| `pgatour_priority_ranking` / `pgatourPriorityRanking` | `https://orchestrator.pgatour.com/graphql` | — | `tour_code` → `tourCode`, `year` | `parse_pgatour_priority_ranking` | — |
| `pgatour_schedule` / `pgatourSchedule` | `https://orchestrator.pgatour.com/graphql` | — | `tour_code` → `tourCode`, `year` | `parse_pgatour_schedule` | — |
| `pgatour_schedule_years` / `pgatourScheduleYears` | `https://orchestrator.pgatour.com/graphql` | — | `tour_code` → `tourCode` | `parse_pgatour_schedule_years` | — |
| `pgatour_scorecard` / `pgatourScorecard` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `tournamentId`, `player_id` → `playerId` | `parse_pgatour_scorecard` | — |
| `pgatour_scorecard_stats` / `pgatourScorecardStats` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `id`, `player_id` → `playerId` | `parse_pgatour_scorecard_stats` | — |
| `pgatour_shot_details` / `pgatourShotDetails` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `tournamentId`, `player_id` → `playerId`, `round` | `parse_pgatour_shot_details` | — |
| `pgatour_stat_catalog` / `pgatourStatCatalog` | `https://orchestrator.pgatour.com/graphql` | — | `tour_code` → `tourCode`, `year` | `parse_pgatour_stat_catalog` | — |
| `pgatour_stat_details` / `pgatourStatDetails` | `https://orchestrator.pgatour.com/graphql` | — | `stat_id` → `statId`, `tour_code` → `tourCode`, `year` | `parse_pgatour_stat_details` | — |
| `pgatour_tee_times` / `pgatourTeeTimes` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_id` → `id` | `parse_pgatour_tee_times` | — |
| `pgatour_tour_cup` / `pgatourTourCup` | `https://orchestrator.pgatour.com/graphql` | — | `tour_code` → `tourCode`, `cup_id` → `id`, `year` | `parse_pgatour_tour_cup` | — |
| `pgatour_tour_cups` / `pgatourTourCups` | `https://orchestrator.pgatour.com/graphql` | — | `tour_code` → `tour` | `parse_pgatour_tour_cups` | — |
| `pgatour_tournaments` / `pgatourTournaments` | `https://orchestrator.pgatour.com/graphql` | — | `tournament_ids` → `ids` | `parse_pgatour_tournaments` | — |
| `pgatour_university_points` / `pgatourUniversityPoints` | `https://orchestrator.pgatour.com/graphql` | — | `season`, `week` | `parse_pgatour_university_points` | — |
| `pgatour_university_ranking` / `pgatourUniversityRanking` | `https://orchestrator.pgatour.com/graphql` | — | `year`, `week` | `parse_pgatour_university_ranking` | — |
| `pgatour_university_results` / `pgatourUniversityResults` | `https://orchestrator.pgatour.com/graphql` | — | `year`, `week` | `parse_pgatour_university_results` | — |

### Returns — `pgatour_course_stats` / `pgatourCourseStats`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `course_id` | character | Course id (the course_id pgatour_hole_details takes; leading zeros matter, e.g. "014"). |
| `course_name` | character | Course name as listed. |
| `course_code` | character | Course code (e.g. "AN"). |
| `course_par` | integer | Par of the whole course. |
| `course_yardage` | integer | Course yardage. |
| `host_course` | logical | True for the host course of a multi-course event. |
| `round_number` | integer | Round number; null on the all-rounds rows. |
| `round_header` | character | Round label ("All Rounds", "Round 1", ...). |
| `hole_number` | integer | Hole number (1-18). |
| `par` | integer | Par of the hole. |
| `yards` | integer | Hole yardage for the tournament. |
| `scoring_average` | double | Field's scoring average on the hole. |
| `scoring_average_diff` | double | Scoring average minus par (positive plays over par). |
| `difficulty_rank` | integer | Hole's difficulty rank on the course (1 = hardest). |
| `eagles` | integer | Eagles (or better) made on the hole. |
| `birdies` | integer | Birdies made on the hole. |
| `pars` | integer | Pars made on the hole. |
| `bogeys` | integer | Bogeys made on the hole. |
| `double_bogeys` | integer | Double bogeys (or worse) made on the hole. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_field` / `pgatourField`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `player_id` | character | PGA TOUR player id. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `display_name` | character | Name as the field list shows it (e.g. "McIlroy, Rory"). |
| `short_name` | character | Short name (e.g. "R. McIlroy"). |
| `country` | character | Country the player represents. |
| `country_code` | character | Country code (e.g. "NIR"). |
| `amateur` | logical | True for an amateur. |
| `alternate` | logical | True for an alternate (not yet in the field). |
| `withdrawn` | logical | True for a player who withdrew. |
| `status` | character | Field status (e.g. "IN"). |
| `owgr` | character | Official World Golf Ranking position as displayed. |
| `qualifier` | character | Exemption category the player got in under. |
| `ranking_points` | character | Ranking points as displayed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_hole_by_hole` / `pgatourHoleByHole`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `player_id` | character | PGA TOUR player id. |
| `course_id` | character | Course id the player played the round on. |
| `course_code` | character | Course code (e.g. "AN"). |
| `hole_number` | integer | Hole number (1-18). |
| `sequence_number` | integer | Order the player played the hole in (0-based; differs from hole_number on a two-tee start). |
| `par` | integer | Par of the hole. |
| `yardage` | integer | Hole yardage for the round. |
| `score` | integer | Strokes on the hole; null on a hole not yet played. |
| `score_status` | character | Score relative to par ("EAGLE", "BIRDIE", "PAR", "BOGEY", "DOUBLE_BOGEY", ...). |
| `round_to_par` | character | Player's running score to par for the round after the hole, as displayed (e.g. "-1", "E"). |
| `front_nine` | integer | Player's strokes on holes 1-9 for the round. |
| `back_nine` | integer | Player's strokes on holes 10-18 for the round. |
| `round_total` | integer | Player's strokes for the round. |
| `round_total_to_par` | character | Player's round score to par as displayed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_hole_details` / `pgatourHoleDetails`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `course_id` | character | Course id (leading zeros matter, e.g. "014"). |
| `hole_number` | integer | Hole number (1-18). |
| `par` | integer | Par of the hole. |
| `yards` | integer | Hole yardage for the tournament. |
| `difficulty_rank` | integer | Hole's difficulty rank on the course (1 = hardest). |
| `rounds_played` | integer | Rounds played on the hole over the tournament. |
| `scoring_average_diff` | double | Scoring average minus par (positive plays over par). |
| `eagles` | integer | Eagles (or better) made on the hole. |
| `eagles_pct` | character | Share of rounds with an eagle, as displayed (e.g. "1%"). |
| `birdies` | integer | Birdies made on the hole. |
| `birdies_pct` | character | Share of rounds with a birdie, as displayed. |
| `pars` | integer | Pars made on the hole. |
| `pars_pct` | character | Share of rounds with a par, as displayed. |
| `bogeys` | integer | Bogeys made on the hole. |
| `bogeys_pct` | character | Share of rounds with a bogey, as displayed. |
| `double_bogeys` | integer | Double bogeys (or worse) made on the hole. |
| `double_bogeys_pct` | character | Share of rounds with a double bogey or worse, as displayed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_leaderboard` / `pgatourLeaderboard`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `tournament_status` | character | Tournament status (e.g. "COMPLETED", "IN_PROGRESS"). |
| `sort_order` | integer | Leaderboard order (0 = leader). |
| `player_id` | character | PGA TOUR player id. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `display_name` | character | Player's full name. |
| `short_name` | character | Player's short name (e.g. "R. McIlroy"). |
| `country` | character | Player's country code (e.g. "NIR"). |
| `amateur` | logical | True for an amateur. |
| `position` | character | Position as displayed ("1", "T3", "CUT", "WD"). |
| `total` | character | Total score to par as displayed ("-12", "E", "+6"). |
| `to_par` | integer | Total score to par as an integer (E is 0); null before a score is posted. |
| `total_strokes` | integer | Total strokes over the rounds played. |
| `thru` | character | Holes completed in the current round as displayed ("F" when finished, "-" when not started). |
| `today` | character | Score to par in the current round as displayed. |
| `current_round` | integer | Round in play (or last played). |
| `player_state` | character | Player's state in the event (e.g. "COMPLETE", "ACTIVE", "CUT"). |
| `round_1` | integer | Strokes in round 1; null when not played. |
| `round_2` | integer | Strokes in round 2; null when not played. |
| `round_3` | integer | Strokes in round 3; null when not played (a missed cut, or not started). |
| `round_4` | integer | Strokes in round 4; null when not played. |
| `fedexcup_official` | character | Player's official FedExCup rank going into the event, as displayed. |
| `fedexcup_projected` | character | Player's FedExCup rank projected from this leaderboard, as displayed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_leaderboard_stats` / `pgatourLeaderboardStats`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `stats_type` | character | Stat table (PROBABILITY, STROKES_GAINED or ODDS). |
| `player_id` | character | PGA TOUR player id. |
| `stat_id` | character | Stat column id (e.g. "win", "top10", "makeCut"). |
| `stat_title` | character | Stat column heading the site shows (e.g. "Win %"). |
| `stat_value` | character | Stat value as displayed (e.g. "12.3%"). |
| `rank` | character | Player's rank on the stat as displayed ("1", "T5"). |
| `sort_value` | double | Stat value as a number (a probability is a fraction, 0-1). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_past_champions` / `pgatourPastChampions`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id the champions were asked for (the answer does not repeat it). |
| `format_type` | character | Tournament scoring format (e.g. "STROKE_PLAY"). |
| `season` | integer | Season of the edition the champion won. |
| `display_season` | character | Season as displayed. |
| `player_id` | character | Champion's PGA TOUR player id. |
| `display_name` | character | Champion's full name. |
| `country_code` | character | Champion's country code (e.g. "NIR"). |
| `total` | integer | Champion's total strokes. |
| `to_par` | character | Champion's score to par as displayed (e.g. "-12"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_past_results` / `pgatourPastResults`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | Tournament id of the edition the API answered with (e.g. "R2025014" for the 2025 Masters). |
| `season` | integer | Season of that edition (read from tournament_id). |
| `position` | character | Finishing position as displayed ("1", "T5", "CUT", "WD"). |
| `player_id` | character | PGA TOUR player id. |
| `first_name` | character | First name (the API can send it empty). |
| `last_name` | character | Last name (the API can send it empty). |
| `display_name` | character | Player's full name. |
| `short_name` | character | Short name (e.g. "R. McIlroy"). |
| `country` | character | Country the player represents. |
| `country_code` | character | Country code (e.g. "NIR"). |
| `amateur` | logical | True for an amateur. |
| `total` | integer | Total strokes over the event. |
| `to_par` | character | Score to par as displayed (e.g. "-11"). |
| `round_1` | integer | Strokes in round 1. |
| `round_2` | integer | Strokes in round 2. |
| `round_3` | integer | Strokes in round 3; null when the player missed the cut. |
| `round_4` | integer | Strokes in round 4; null when the player missed the cut. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_player` / `pgatourPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | character | PGA TOUR player id. |
| `first_name` | character | Player's first (given) name. |
| `last_name` | character | Player's last (family) name. |
| `display_name` | character | Player's full name as the site displays it (e.g. "Rory McIlroy"). |
| `country` | character | Country the player represents. |
| `country_code` | character | Country code (e.g. "NIR"). |
| `owgr` | character | Official World Golf Ranking position as displayed. |
| `height` | character | Height in feet and inches as displayed. |
| `height_meters` | character | Height in meters. |
| `weight` | character | Weight in pounds. |
| `weight_kilograms` | character | Weight in kilograms. |
| `age` | character | Player's age in years, as text (e.g. "37"). |
| `born` | character | Birth date as displayed (e.g. "May 4, 1989"). |
| `birthplace_city` | character | Birthplace city. |
| `birthplace_state` | character | Birthplace state or province. |
| `birthplace_country` | character | Birthplace country. |
| `turned_pro` | character | Year the player turned professional. |
| `school` | character | College or university. |
| `residence_city` | character | City of residence. |
| `residence_state` | character | State or province of residence. |
| `residence_country` | character | Country of residence. |
| `family` | character | Family as listed on the profile. |
| `bio_link` | character | The player's pgatour.com profile URL. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_player_directory` / `pgatourPlayerDirectory`

| col_name | type | description |
|---|---|---|
| `tour_code` | character | Tour code (R PGA TOUR, S PGA TOUR Champions, H Korn Ferry Tour). |
| `player_id` | character | PGA TOUR player id. |
| `is_active` | logical | True for a player active on the tour. |
| `first_name` | character | Player's first (given) name. |
| `last_name` | character | Player's last (family) name. |
| `short_name` | character | Player's first initial and last name (e.g. "L Åberg"). |
| `display_name` | character | Player's full name as the site displays it (e.g. "Ludvig Åberg"). |
| `country` | character | Country the player represents. |
| `country_code` | character | Three-letter code of the country the player represents (e.g. "SWE"). |
| `age` | character | Player's age in years, as text (e.g. "27"); null when the profile gives none. |
| `education` | character | College or university. |
| `turned_pro` | character | Year the player turned professional. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_player_results` / `pgatourPlayerResults`

| col_name | type | description |
|---|---|---|
| `player_id` | character | PGA TOUR player id. |
| `tournament_num` | character | Tournament's permanent number (usually the last three digits of its tournament ids, e.g. "014"). |
| `tournament_id` | character | Tournament id of the edition (e.g. "R2015009"). |
| `tournament_name` | character | Tournament name in that edition's season. |
| `season` | integer | Season of the edition. |
| `start_date` | character | Edition start date as displayed (e.g. "3.19.2015"). |
| `course_name` | character | Course the edition was played on. |
| `position` | character | Finishing position as displayed ("1", "T11", "CUT", "DNS"). |
| `to_par` | character | Score to par as displayed (e.g. "-11"). |
| `total` | integer | Total strokes; null for a match-play event. |
| `points` | character | Season points race (FedExCup) points earned, as displayed. |
| `points_rank` | character | Points race rank after the event, as displayed. |
| `winnings` | character | Prize money as displayed (e.g. "$151,200.00"). |
| `round_1` | integer | Strokes in round 1. |
| `round_2` | integer | Strokes in round 2. |
| `round_3` | integer | Strokes in round 3; null for a round not played. |
| `round_4` | integer | Strokes in round 4; null for a round not played. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_priority_ranking` / `pgatourPriorityRanking`

| col_name | type | description |
|---|---|---|
| `tour_code` | character | Tour the ranking is for. |
| `season` | integer | Season the ranking is for. |
| `through` | character | Date or event the ranking is updated through. |
| `category_number` | integer | Position of the category in the ranking, from 1. |
| `category` | character | Name of the eligibility category. |
| `category_detail` | character | Terms of the category, such as how many seasons it lasts; missing when the tour gives none. |
| `category_order` | integer | Position of the player within the category, from 1. |
| `player_id` | character | PGA TOUR player id. |
| `display_name` | character | Player's name as the site shows it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_schedule` / `pgatourSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year the schedule belongs to (e.g. 2026). |
| `schedule_status` | character | "completed" for an event already played, "upcoming" for one still to come. |
| `tournament_id` | character | PGA TOUR tournament id (tour code + season + event number, e.g. "R2026014"); the id the leaderboard, scorecard, tee-times and shot-details wrappers take. |
| `tournament_name` | character | Tournament's full name, sponsor included (e.g. "Travelers Championship"). |
| `date` | character | Tournament dates as the site displays them (e.g. "Apr 9 - 12"). |
| `start_date` | datetime | Tournament start (UTC). |
| `sequence_number` | integer | Event's order in the season. |
| `tournament_status` | character | Tournament status (e.g. "COMPLETED", "IN_PROGRESS", "NOT_STARTED"). |
| `course_name` | character | Course hosting the event (e.g. "TPC River Highlands"). |
| `city` | character | City the host course is in (e.g. "Cromwell"). |
| `state` | character | Host state or province. |
| `state_code` | character | Host state or province abbreviation. |
| `country` | character | Country the host course is in, spelled out (e.g. "United States of America"). |
| `country_code` | character | Host country code (e.g. "USA"). |
| `purse` | character | Total purse as displayed (e.g. "$9,100,000"). |
| `champion` | character | Winner's name; null before the event finishes. |
| `champion_id` | character | Winner's PGA TOUR player id. |
| `champion_earnings` | character | Winner's share of the purse as displayed. |
| `standing_heading` | character | Season points race the event counts toward (e.g. "FEDEXCUP"). |
| `standing_value` | character | Points on offer to the winner as displayed (e.g. "500 pts"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_schedule_years` / `pgatourScheduleYears`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year with a published schedule, as pgatour_schedule(year=) takes it (e.g. 2023 for the 2022-2023 season). |
| `display_season` | character | Season as the site labels it (e.g. "2026", "2022-2023"). |
| `is_default` | logical | True for the season the site shows by default (the current one). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_scorecard` / `pgatourScorecard`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id (the answer's own id carries the player id too; it is stripped). |
| `player_id` | character | PGA TOUR player id. |
| `round_number` | integer | Tournament round the hole was played in (1-4). |
| `course_id` | character | Course id (an event played on more than one course carries one per round). |
| `course_name` | character | Course the round was played on (e.g. "Augusta National Golf Club"). |
| `hole_number` | integer | Hole number (1-18). |
| `par` | integer | Par of the hole (3, 4 or 5). |
| `yardage` | integer | Hole length in yards that round. |
| `score` | integer | Strokes on the hole; null when the hole is not yet played. |
| `score_status` | character | Result on the hole (e.g. "BIRDIE", "PAR", "BOGEY", "EAGLE", "DOUBLE_BOGEY"). |
| `round_to_par` | character | Running score to par for the round after this hole, as displayed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_scorecard_stats` / `pgatourScorecardStats`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `round` | character | Round number as a string ("1" .. "4"; "-1" is the whole tournament). |
| `round_name` | character | Round label ("Round 1", ..., "All"). |
| `round_status` | character | Round status (e.g. "OFFICIAL"). |
| `stat_group` | character | Stat group ("performance", "scoring" or "strokes_gained"). |
| `stat_id` | character | PGA TOUR stat id of the line, where it has one. |
| `stat_name` | character | Stat label (e.g. "Birdies", "SG: Total"). |
| `stat_value` | character | Player's value for the round as displayed. |
| `rank` | character | Player's rank in the field on the stat for the round, as displayed ("1", "T7"). |
| `year_to_date` | character | Player's season-to-date value of the stat as displayed ("-" when none). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_shot_details` / `pgatourShotDetails`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `player_id` | character | PGA TOUR player id. |
| `round_number` | integer | Tournament round the shots were played in (1-4). |
| `hole_number` | integer | Hole the shots were played on (1-18). |
| `par` | integer | Par of the hole (3, 4 or 5). |
| `yardage` | integer | Hole length in yards. |
| `hole_score` | integer | Strokes on the hole. |
| `hole_status` | character | Result on the hole (e.g. "BIRDIE", "PAR"). |
| `stroke_number` | integer | Stroke number on the hole. |
| `stroke_type` | character | Stroke kind (e.g. "STROKE", "PENALTY", "DROP"). |
| `play_by_play` | character | ShotLink description of the shot (e.g. "356 yds to left fairway, 134 yds to hole"). |
| `distance` | character | Shot distance as displayed (e.g. "356 yds"). |
| `distance_remaining` | character | Distance to the hole after the shot, as displayed. |
| `from_location_code` | character | ShotLink lie code the shot was played from (e.g. "OTB" tee box). |
| `from_location` | character | Lie the shot was played from (e.g. "Tee Box"). |
| `to_location_code` | character | ShotLink lie code the shot finished in (e.g. "ELF" left fairway). |
| `to_location` | character | Lie the shot finished in (e.g. "Left Fairway"). |
| `final_stroke` | logical | True for the stroke that holed out. |
| `from_x` | double | ShotLink tourcast x coordinate of the shot's start. |
| `from_y` | double | ShotLink tourcast y coordinate of the shot's start. |
| `from_z` | double | ShotLink tourcast z (elevation) coordinate of the shot's start. |
| `to_x` | double | ShotLink tourcast x coordinate where the shot finished. |
| `to_y` | double | ShotLink tourcast y coordinate where the shot finished. |
| `to_z` | double | ShotLink tourcast z (elevation) coordinate where the shot finished. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_stat_catalog` / `pgatourStatCatalog`

| col_name | type | description |
|---|---|---|
| `tour_code` | character | Tour the catalog lists stats for (R PGA TOUR, S PGA TOUR Champions, H Korn Ferry Tour). |
| `year` | integer | Season the catalog lists stats for (e.g. 2026). |
| `category` | character | Stat category key (e.g. "STROKES_GAINED", "SCORING"). |
| `category_name` | character | Stat category name (e.g. "Strokes Gained"). |
| `sub_category` | character | Sub-category the stat is listed under. |
| `stat_id` | character | PGA TOUR stat id (e.g. "02675" for SG Total); the id pgatour_stat_details takes. |
| `stat_title` | character | Stat's display name (e.g. "Approaches from 50-125 yards"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_stat_details` / `pgatourStatDetails`

| col_name | type | description |
|---|---|---|
| `tour_code` | character | Tour the stat table is for (R PGA TOUR, S PGA TOUR Champions, H Korn Ferry Tour). |
| `year` | integer | Season the stat table covers (e.g. 2026). |
| `stat_id` | character | PGA TOUR stat id. |
| `stat_title` | character | Stat name (e.g. "Scoring Average"). |
| `stat_type` | character | Stat window (e.g. "YTD"). |
| `tour_average` | character | Tour average for the stat, as displayed. |
| `player_id` | character | PGA TOUR player id. |
| `player_name` | character | Player's full name. |
| `country` | character | Player's country. |
| `country_code` | character | Player's country code. |
| `rank` | integer | Player's rank in the stat. |
| `rank_change` | character | Change in rank since the last update, as displayed. |
| `stat_name` | character | The stat table's column (e.g. "Avg", "Total Strokes", "Total Rounds"). |
| `stat_value` | character | That column's value as displayed (e.g. "68.619", "5,293"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_tee_times` / `pgatourTeeTimes`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id. |
| `round_number` | integer | Tournament round the tee times are for (1-4). |
| `round_status` | character | Round status (e.g. "COMPLETE", "IN_PROGRESS", "UPCOMING"). |
| `group_number` | integer | Tee-time group number within the round. |
| `tee_time` | datetime | Group's tee time (UTC). |
| `start_tee` | integer | Starting hole (1, or 10 for a two-tee start). |
| `back_nine` | logical | True when the group starts on the back nine. |
| `course_id` | character | PGA TOUR course id of the course the group tees off on (e.g. "014"). |
| `course_name` | character | Course the group tees off on (e.g. "Augusta National Golf Club"). |
| `player_id` | character | PGA TOUR player id. |
| `display_name` | character | Player's full name. |
| `country` | character | Player's country code. |
| `amateur` | logical | True for an amateur. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_tour_cup` / `pgatourTourCup`

| col_name | type | description |
|---|---|---|
| `cup_id` | character | Points race id with season (e.g. "R-02671-2025" for the 2025 FedExCup). |
| `title` | character | Points race name (e.g. "FedExCup Standings"). |
| `season` | integer | Season year (read from the race's title, e.g. "2025 Standings"). |
| `player_id` | character | PGA TOUR player id. |
| `first_name` | character | Player's first (given) name. |
| `last_name` | character | Player's last (family) name. |
| `display_name` | character | Player's full name as the site displays it (e.g. "Wyndham Clark"). |
| `country` | character | Country the player represents. |
| `country_code` | character | Three-letter code of the country the player represents (e.g. "IRL"). |
| `rank_official` | character | Official rank as displayed ("-" for none). |
| `rank_projected` | character | Rank projected from live results, as displayed. |
| `rank_movement` | character | Direction of the projected rank change (e.g. "UP", "DOWN", "CONSTANT"). |
| `points_official` | character | Official points as displayed. |
| `points_projected` | character | Points projected from live results, as displayed. |
| `points_event` | character | Points earned at the current event, as displayed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_tour_cups` / `pgatourTourCups`

| col_name | type | description |
|---|---|---|
| `tour_code` | character | Tour the race belongs to. |
| `cup_id` | character | Id of the race, the cup_id argument of pgatour_tour_cup (whose own column adds the tour and season, R-02671-2026). |
| `title` | character | Name of the race. |
| `season` | integer | Season of the race. |
| `through` | character | What the standings are updated through, as the site words it. |
| `segment` | character | Part of the race the row belongs to; missing for a race in one piece, as all were in December 2026. |
| `rank` | character | Position in the race; ties are written with a T. |
| `player_id` | character | PGA TOUR player id. |
| `display_name` | character | Player's name as the site shows it. |
| `country_code` | character | Player's country as a three-letter code. |
| `rank_movement` | character | Direction of the move since the previous list: UP, DOWN or CONSTANT. |
| `rank_change` | integer | Places gained since the previous list; negative is places lost. |
| `total_name` | character | What the total counts, such as Points or Money. |
| `total` | character | The player's total, formatted as the site shows it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_tournaments` / `pgatourTournaments`

| col_name | type | description |
|---|---|---|
| `tournament_id` | character | PGA TOUR tournament id (tour code + season + event number, e.g. "R2026014"). |
| `tournament_name` | character | Tournament name (sponsor title as listed). |
| `season` | integer | Season year the tournament belongs to. |
| `display_date` | character | Tournament dates as the site displays them (e.g. "Apr 9 - 12, 2026"). |
| `tournament_status` | character | Tournament status (e.g. "COMPLETED", "IN_PROGRESS", "NOT_STARTED"). |
| `round_status` | character | Status of the current round (e.g. "OFFICIAL", "IN_PROGRESS"). |
| `round_display` | character | Current round as displayed (e.g. "R4"). |
| `current_round` | integer | Current (or last) round number. |
| `format_type` | character | Scoring format (e.g. "STROKE_PLAY"). |
| `scored_level` | character | Depth of scoring the site publishes (e.g. "BASIC", "TOURCAST" for ShotLink events). |
| `city` | character | City of the host course. |
| `state` | character | Host state or province. |
| `country` | character | Country of the host course. |
| `timezone` | character | Host time zone (IANA name, e.g. "America/New_York"). |
| `location` | character | Location as displayed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_university_points` / `pgatourUniversityPoints`

| col_name | type | description |
|---|---|---|
| `class_year` | integer | Graduating class the list is for. |
| `week` | integer | Week of the list. |
| `rank` | character | Position in the list; ties are written with a T. |
| `player_id` | character | PGA TOUR player id. |
| `display_name` | character | Player's name as the site shows it. |
| `rank_movement` | character | Direction of the move since the previous list: UP, DOWN or CONSTANT. |
| `rank_change` | integer | Places gained since the previous list; negative is places lost. |
| `fedexcup_points` | number | FedExCup points the graduate has in the list. |
| `korn_ferry_points` | number | Korn Ferry Tour points the graduate has in the list. |
| `combined_points` | number | FedExCup and Korn Ferry Tour points together, which order the list. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_university_ranking` / `pgatourUniversityRanking`

| col_name | type | description |
|---|---|---|
| `class_year` | integer | Graduating class the list is for. |
| `week` | integer | Week of the list. |
| `rank` | integer | Position in the ranking. |
| `player_id` | character | PGA TOUR player id. |
| `display_name` | character | Player's name as the site shows it. |
| `country` | character | Player's country. |
| `school` | character | College the player plays for. |
| `points_average` | number | Average points an event, which orders the ranking. |
| `events` | integer | Events counted in the average. |
| `wins` | integer | College events won. |
| `top_10` | integer | Top-ten finishes. |
| `rank_movement` | character | Direction of the move since the previous list: UP, DOWN or CONSTANT. |
| `rank_change` | integer | Places gained since the previous list; negative is places lost. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pgatour_university_results` / `pgatourUniversityResults`

| col_name | type | description |
|---|---|---|
| `class_year` | integer | Graduating class the list is for. |
| `player_id` | character | PGA TOUR player id. |
| `display_name` | character | Player's name as the site shows it. |
| `school` | character | College the player plays for. |
| `tournament_name` | character | Name of the event. |
| `season` | integer | Year the event was played. |
| `week` | integer | Week of the year the event was played. |
| `position` | character | Finishing position; ties are written with a T. |
| `points` | number | Ranking points the finish earned. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — LPGA and Epson Tour site data

Flat (non-ESPN) wrappers for [LPGA and Epson Tour site data](https://www.lpga.com). Host: `https://www.lpga.com/-`. Each method is exposed under BOTH its snake_case name `lpga_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.golf`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented routes behind lpga.com and epsontour.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `lpga_past_winners` / `lpgaPastWinners` | `https://www.lpga.com/-/statistics/tournamentpastwinnerscarousel` | — | `tournament_code` → `tournamentCode`, `count`, `tour` | `parse_lpga_past_winners` | — |
| `lpga_player` / `lpgaPlayer` | `https://www.lpga.com/-/page/json` | — | `profile` → `url`, `tour` | `parse_lpga_player` | — |
| `lpga_player_results` / `lpgaPlayerResults` | `https://www.lpga.com/-/statistics/playertournamentresults` | — | `player_id` → `playerId`, `season` → `year`, `tour` | `parse_lpga_player_results` | — |
| `lpga_player_seasons` / `lpgaPlayerSeasons` | `https://www.lpga.com/-/statistics/playertournamentyears` | — | `player_id` → `playerId`, `tour` | `parse_lpga_player_seasons` | — |
| `lpga_results` / `lpgaResults` | `https://www.lpga.com/-/tournaments/results` | — | `tournament_code` → `code`, `season` → `year`, `tour` | `parse_lpga_results` | — |
| `lpga_round_stats` / `lpgaRoundStats` | `https://www.lpga.com/-/tournaments/scorecard` | — | `tournament_id` → `tournamentId`, `entry_id` → `entryId`, `round` → `roundNum`, `tour` | `parse_lpga_round_stats` | — |
| `lpga_schedule` / `lpgaSchedule` | `https://www.lpga.com/-/tournaments/list` | — | `season` → `year`, `state`, `tour` | `parse_lpga_schedule` | — |
| `lpga_scorecard` / `lpgaScorecard` | `https://www.lpga.com/-/tournaments/scorecard` | — | `tournament_id` → `tournamentId`, `entry_id` → `entryId`, `round` → `roundNum`, `tour` | `parse_lpga_scorecard` | — |
| `lpga_stat_tables` / `lpgaStatTables` | `https://www.lpga.com/-/page/json` | — | `section`, `tour` | `parse_lpga_stat_tables` | — |
| `lpga_stat_tournaments` / `lpgaStatTournaments` | `https://www.lpga.com/-/statistics/tournamentSelect` | — | `season` → `year`, `tour` | `parse_lpga_stat_tournaments` | — |
| `lpga_stats` / `lpgaStats` | `https://www.lpga.com/-/statistics/statstable` | — | `season` → `year`, `table_id` → `tableId`, `tournament_id` → `tournamentId`, `tour` | `parse_lpga_stats` | — |
| `lpga_tournament_info` / `lpgaTournamentInfo` | `https://www.lpga.com/-/tournaments/infoline` | — | `tournament_code` → `code`, `season` → `year`, `tour` | `parse_lpga_tournament_info` | — |

### Returns — `lpga_past_winners` / `lpgaPastWinners`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `tournament_code` | character | Tournament letter code, the same every year; the key of lpga_results and lpga_tournament_info. |
| `season` | integer | Season (YYYY) the row belongs to. |
| `player_id` | integer | LPGA player id, used by both tours. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Player's country as a three-letter code. |
| `total` | integer | Winning total in strokes; missing where the site has none. |
| `to_par` | integer | Winning score against par; negative is under par. |
| `prize_money` | integer | Winner's prize money in US dollars. |
| `profile` | character | Address of the player's profile page; the profile argument of lpga_player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_player` / `lpgaPlayer`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `player_id` | integer | LPGA player id, used by both tours. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `pronunciation` | character | How to say the player's name, in the tour's spelling. |
| `age` | integer | Player's age in years on the day of the call. |
| `country` | character | Player's country as a three-letter code. |
| `country_name` | character | Player's country, spelled out. |
| `rookie_season` | integer | Player's rookie season on the tour. |
| `season_joined` | integer | Season the player joined the tour. |
| `rookie` | logical | True in the player's rookie season. |
| `amateur` | logical | True when the player is an amateur. |
| `inactive` | logical | True when the player no longer competes on the tour. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_player_results` / `lpgaPlayerResults`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `season` | integer | Season (YYYY) the row belongs to. |
| `player_id` | integer | LPGA player id, used by both tours. |
| `tournament_id` | integer | Tournament id: the season and an event number in one integer. |
| `tournament` | character | Tournament name with its sponsor. |
| `start_date` | date | First day of the tournament. |
| `position` | character | Finishing position as shown, such as 1, T5 or CUT. |
| `round_scores` | list | Strokes in each round played, in order. |
| `total` | integer | Total strokes over the rounds played. |
| `to_par` | integer | Score against par; negative is under par. |
| `prize_money` | integer | Prize money in US dollars. |
| `points` | number | Points earned in the tour's season race. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_player_seasons` / `lpgaPlayerSeasons`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `player_id` | integer | LPGA player id, used by both tours. |
| `season` | integer | Season (YYYY) the player has tournament results for. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_results` / `lpgaResults`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `season` | integer | Season (YYYY) the row belongs to. |
| `tournament_id` | integer | Tournament id: the season and an event number in one integer. |
| `tournament_code` | character | Tournament letter code, the same every year; the key of lpga_results and lpga_tournament_info. |
| `entry_id` | integer | Entry id within the tournament; partners in a team event share it. |
| `position` | character | Finishing position as shown, such as 1, T5 or CUT. |
| `player_id` | integer | LPGA player id, used by both tours. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Player's country as a three-letter code. |
| `amateur` | logical | True when the player entered as an amateur. |
| `team_size` | integer | Players sharing the entry: 1, or 2 in a team event. |
| `round_scores` | list | Strokes in each round played, in order. |
| `total` | integer | Total strokes over the rounds played. |
| `to_par` | integer | Score against par; negative is under par. |
| `prize_money` | integer | Prize money in US dollars. |
| `points` | number | Points earned in the tour's season race. |
| `has_scorecards` | logical | True when lpga_scorecard has hole scores for the tournament. |
| `profile` | character | Address of the player's profile page; the profile argument of lpga_player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_round_stats` / `lpgaRoundStats`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `tournament_id` | integer | Tournament id: the season and an event number in one integer. |
| `entry_id` | integer | Entry id within the tournament; partners in a team event share it. |
| `player_id` | integer | LPGA player id, used by both tours. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `round` | integer | Round number within the tournament. |
| `score` | integer | Strokes in the round. |
| `front_nine` | integer | Strokes on holes 1 to 9. |
| `back_nine` | integer | Strokes on holes 10 to 18. |
| `par` | integer | Par of the course for the round. |
| `tournament_to_par` | integer | Tournament score against par after the round; negative is under par. |
| `fairways_hit` | integer | Fairways hit from the tee in the round. |
| `fairways` | integer | Fairways there were to hit in the round. |
| `greens_hit` | integer | Greens reached in regulation in the round. |
| `greens` | integer | Greens there were to reach in the round. |
| `sand_saves` | integer | Times the player got up and down from a greenside bunker. |
| `sand_save_chances` | integer | Holes on which the player was in a greenside bunker. |
| `putts` | integer | Putts taken in the round. |
| `driving_distance` | number | Average driving distance of the round in yards. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_schedule` / `lpgaSchedule`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `season` | integer | Season (YYYY) the row belongs to. |
| `tournament_code` | character | Tournament letter code, the same every year; the key of lpga_results and lpga_tournament_info. |
| `tournament` | character | Tournament name with its sponsor. |
| `start_date` | date | First day of the tournament. |
| `end_date` | date | Last day of the tournament. |
| `course` | character | Course the tournament is played on. |
| `location` | character | City and state, or city and country. |
| `purse` | integer | Total prize money in US dollars. |
| `points` | number | Points the winner earns in the tour's season race. |
| `complete` | logical | True once the tournament is finished. |
| `winners` | list | Names of the champions listed: this edition's when it is finished, otherwise the defending champions. |
| `winners_season` | integer | Season the listed champions won in. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_scorecard` / `lpgaScorecard`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `tournament_id` | integer | Tournament id: the season and an event number in one integer. |
| `entry_id` | integer | Entry id within the tournament; partners in a team event share it. |
| `player_id` | integer | LPGA player id, used by both tours. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `round` | integer | Round number within the tournament. |
| `hole` | integer | Hole number, 1 to 18. |
| `par` | integer | Par of the hole. |
| `yardage` | integer | Length of the hole in yards; missing where the site has none. |
| `score` | integer | Strokes taken on the hole. |
| `to_par` | integer | Strokes against the hole's par; negative is under par. |
| `result` | character | Name of the score, such as birdie, par or bogey. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_stat_tables` / `lpgaStatTables`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `table_id` | character | Table id, the table_id argument of lpga_stats. |
| `table` | character | Name of the statistic table. |
| `description` | character | What the table measures, in the tour's words. |
| `by_tournament` | logical | True when the table can be asked for a single tournament. |
| `first_season` | integer | First season the table covers. |
| `last_season` | integer | Last season the table covers. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_stat_tournaments` / `lpgaStatTournaments`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `season` | integer | Season (YYYY) the row belongs to. |
| `tournament_id` | integer | Tournament id: the season and an event number in one integer. |
| `tournament` | character | Tournament name with its sponsor. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_stats` / `lpgaStats`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `season` | integer | Season (YYYY) the row belongs to. |
| `tournament_id` | integer | Tournament the statistics cover; missing for a whole season. |
| `table` | character | Name of the statistic table. |
| `table_rank` | integer | Player's rank in the table. |
| `player_id` | integer | LPGA player id, used by both tours. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Player's country as a three-letter code. |
| `statistic` | character | Machine name of the statistic, stable across seasons. |
| `statistic_name` | character | Statistic as headed on the site. |
| `value` | number | Value of the statistic as a number; distances, percentages and money without their unit. |
| `display_value` | character | Value as the site shows it, with its unit. |
| `rank` | integer | Player's rank for this statistic. |
| `previous_rank` | integer | Rank before the latest update of the table; missing when unranked. |
| `profile` | character | Address of the player's profile page; the profile argument of lpga_player. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpga_tournament_info` / `lpgaTournamentInfo`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour of the row: lpga or epson. |
| `season` | integer | Season (YYYY) the row belongs to. |
| `tournament_code` | character | Tournament letter code, the same every year; the key of lpga_results and lpga_tournament_info. |
| `par` | integer | Par of the course. |
| `yardage` | integer | Length of the course in yards. |
| `points` | number | Points the winner earns in the tour's season race. |
| `purse` | integer | Total prize money in US dollars. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — DP World Tour page data

Flat (non-ESPN) wrappers for [DP World Tour page data](https://www.europeantour.com/dpworld-tour/). Host: `https://www.europeantour.com`. Each method is exposed under BOTH its snake_case name `dpworld_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.golf`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** The data its own pages carry.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `dpworld_players` / `dpworldPlayers` | `https://www.europeantour.com/{tour}/players` | `tour` | — | `parse_dpworld_players` | — |
| `dpworld_rankings` / `dpworldRankings` | `https://www.europeantour.com/{tour}/rankings` | `tour` | — | `parse_dpworld_rankings` | — |
| `dpworld_recent_winners` / `dpworldRecentWinners` | `https://www.europeantour.com/{tour}/players` | `tour` | — | `parse_dpworld_recent_winners` | — |
| `dpworld_schedule` / `dpworldSchedule` | `https://www.europeantour.com/{tour}/schedule` | `tour` | — | `parse_dpworld_schedule` | — |

### Returns — `dpworld_players` / `dpworldPlayers`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour as in the site's addresses: dpworld-tour, hotelplanner-tour or legends-tour. |
| `player_id` | integer | European Tour group player id. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player, as the tour prints it. |
| `country` | character | Country as a three-letter code. |
| `rank` | integer | Position in the season-long ranking; missing when unranked. |
| `points` | number | Points in the tour's season-long ranking. |
| `events_played` | integer | Events played this season. |
| `wins` | integer | Events won this season. |
| `career_wins` | integer | Events the player has won on the tour in all seasons. |
| `world_rank` | integer | Official World Golf Ranking position; missing when unranked. |
| `seasons` | list | Seasons the player has played on the tour. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `dpworld_rankings` / `dpworldRankings`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour as in the site's addresses: dpworld-tour, hotelplanner-tour or legends-tour. |
| `season` | integer | Season, named by the year it ends in. |
| `ranking_id` | integer | Id of the ranking list. |
| `ranking` | character | Name of the ranking list, such as Race to Dubai or a swing of it. |
| `season_long` | logical | True for the season-long ranking, False for a part of the season. |
| `rank` | integer | Position in the ranking; missing when unranked. |
| `display_rank` | character | Position as shown, with T for a tie. |
| `rank_change` | integer | Places gained since the previous event; negative is places lost. |
| `player_id` | integer | European Tour group player id. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player, as the tour prints it. |
| `country` | character | Country as a three-letter code. |
| `birth_date` | date | Player's date of birth. |
| `points` | number | Points in this ranking. |
| `events_played` | integer | Events played this season. |
| `wins` | integer | Events won this season. |
| `seconds` | integer | Second-place finishes this season. |
| `thirds` | integer | Third-place finishes this season. |
| `fourth_to_tenth` | integer | Finishes from fourth to tenth this season. |
| `note` | character | Remark the tour attaches to the player, such as Qualifying School graduate. |
| `through_event_id` | integer | event_id of the last event the ranking includes. |
| `through_event` | character | Name of the last event the ranking includes. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `dpworld_recent_winners` / `dpworldRecentWinners`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour as in the site's addresses: dpworld-tour, hotelplanner-tour or legends-tour. |
| `order` | integer | Order of the list; 1 is the latest winner. |
| `player_id` | integer | European Tour group player id. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player, as the tour prints it. |
| `country` | character | Country as a three-letter code. |
| `rank` | integer | Position in the season-long ranking; missing when unranked. |
| `world_rank` | integer | Official World Golf Ranking position; missing when unranked. |
| `career_wins` | integer | Events the player has won on the tour in all seasons. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `dpworld_schedule` / `dpworldSchedule`

| col_name | type | description |
|---|---|---|
| `tour` | character | Tour as in the site's addresses: dpworld-tour, hotelplanner-tour or legends-tour. |
| `season` | integer | Season, named by the year it ends in. |
| `event_id` | integer | Event id: the season and an event number in one integer. |
| `event` | character | Event name with its sponsor. |
| `swing` | character | Part of the season the event belongs to, such as Opening Swing. |
| `start_date` | date | First day of the event. |
| `end_date` | date | Last day of the event. |
| `first_tee_time` | datetime | First tee time of the event (UTC). |
| `country` | character | Country the event is played in, as a three-letter code. |
| `courses` | list | Courses the event is played on. |
| `location` | character | First course with its city and country. |
| `purse` | integer | Total prize money in purse_currency. |
| `purse_currency` | character | Currency of the purse as a three-letter code. |
| `counts_for_ranking` | logical | True when the event counts toward the season-long ranking. |
| `points` | number | Ranking points the event offers. |
| `ryder_cup_points` | number | Ryder Cup points the event offers. |
| `completed` | logical | True once the event is finished. |
| `winner_id` | integer | player_id of the champion; missing until the event is finished. |
| `winner_first_name` | character | First name of the champion. |
| `winner_last_name` | character | Last name of the champion, as the tour prints it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — World Amateur Golf Ranking

Flat (non-ESPN) wrappers for [World Amateur Golf Ranking](https://www.wagr.com). Host: `https://worldgolfranking2021api.wagr.com/api/wagr`. Each method is exposed under BOTH its snake_case name `wagr_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.golf`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented API and event pages behind wagr.com; credit The R&A and the USGA.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `wagr_countries` / `wagrCountries` | `https://worldgolfranking2021api.wagr.com/api/wagr/getCountries` | — | — | `parse_wagr_countries` | — |
| `wagr_event` / `wagrEvent` | `https://www.wagr.com/events/{event_id}` | `event_id`\* | — | `parse_wagr_event` | — |
| `wagr_event_results` / `wagrEventResults` | `https://www.wagr.com/events/{event_id}` | `event_id`\* | — | `parse_wagr_event_results` | — |
| `wagr_event_types` / `wagrEventTypes` | `https://worldgolfranking2021api.wagr.com/api/wagr/getEventTypes` | — | — | `parse_wagr_event_types` | — |
| `wagr_events` / `wagrEvents` | `https://worldgolfranking2021api.wagr.com/api/wagr/events/getEvents` | — | `gender`, `year`, `event_type` → `eventType`, `week`, `search` → `searchText`, `page` → `pageNumber`, `page_size` → `pageSize` | `parse_wagr_events` | — |
| `wagr_number_ones` / `wagrNumberOnes` | `https://worldgolfranking2021api.wagr.com/api/wagr/playernumberones/getPlayerNumberOnes` | — | `gender`, `page` → `pageNumber`, `page_size` → `pageSize` | `parse_wagr_number_ones` | — |
| `wagr_player` / `wagrPlayer` | `https://worldgolfranking2021api.wagr.com/api/wagr/playerprofile/getPlayerById` | — | `player_id` → `profileId` | `parse_wagr_player` | — |
| `wagr_player_events` / `wagrPlayerEvents` | `https://worldgolfranking2021api.wagr.com/api/wagr/playerprofile/getPlayerEvents` | — | `player_id` → `profileId`, `events` → `tab`, `page` → `pageNumber`, `page_size` → `pageSize` | `parse_wagr_player_events` | — |
| `wagr_player_ranking_history` / `wagrPlayerRankingHistory` | `https://worldgolfranking2021api.wagr.com/api/wagr/playerprofile/getPlayerRankingGraphData` | — | `player_id` → `playerId`, `first_year` → `minYear`, `last_year` → `maxYear` | `parse_wagr_player_ranking_history` | — |
| `wagr_rankings` / `wagrRankings` | `https://worldgolfranking2021api.wagr.com/api/wagr/rankings/getRankings` | — | `gender`, `year`, `week`, `player_name` → `playerName`, `page` → `pageNumber`, `page_size` → `pageSize` | `parse_wagr_rankings` | — |
| `wagr_turned_pro` / `wagrTurnedPro` | `https://worldgolfranking2021api.wagr.com/api/wagr/playersturnedpro/getPlayersTurnedPro` | — | `gender`, `page` → `pageNumber`, `page_size` → `pageSize` | `parse_wagr_turned_pro` | — |

### Returns — `wagr_countries` / `wagrCountries`

| col_name | type | description |
|---|---|---|
| `country_id` | integer | The ranking's id for the country. |
| `country` | character | Name of the country. |
| `region_id` | integer | The ranking's id for the region. |
| `region` | character | Region of the world the country is in. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_event` / `wagrEvent`

| col_name | type | description |
|---|---|---|
| `event_id` | integer | The ranking's id for the event. |
| `event` | character | Name of the event. |
| `event_type` | character | Type of event, such as Collegiate or Junior. |
| `gender` | character | Whose ranking or event it is: ``men`` or ``women``. |
| `format` | character | How the event was played, such as Strokeplay. |
| `start_date` | date | First day of the event. |
| `end_date` | date | Last day of the event. |
| `ranking_year` | integer | Year of the ranking week the row belongs to. |
| `ranking_week` | integer | Number of the ranking week in its year, 1 to 53. |
| `country` | character | Country the event was played in. |
| `region` | character | Region of the world the country is in. |
| `city` | character | City the event was played in; often missing. |
| `organizer` | character | Body that ran the event, such as US Collegiate Golf. |
| `power` | number | Strength of the field: the higher, the more ranking points on offer. |
| `stroke_play_rounds` | integer | Rounds of stroke play in the event. |
| `match_play_rounds` | integer | Rounds of match play in the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_event_results` / `wagrEventResults`

| col_name | type | description |
|---|---|---|
| `event_id` | integer | The ranking's id for the event. |
| `event` | character | Name of the event. |
| `start_date` | date | First day of the event. |
| `finish_position` | character | Finish in the event, as the ranking writes it (match play has words, such as Participant). |
| `player_id` | integer | The ranking's id for the player. |
| `player` | character | Full name of the player. |
| `country` | character | Country the player represents. |
| `total_score` | integer | Strokes over all rounds; null in match play. |
| `round_scores` | list | Strokes in each round played, in order. |
| `ranking_points` | number | Ranking points the player earned in the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_event_types` / `wagrEventTypes`

| col_name | type | description |
|---|---|---|
| `event_type_id` | integer | Id of the type of event, as ``wagr_events`` takes it. |
| `event_type` | character | Type of event, such as Collegiate or Junior. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_events` / `wagrEvents`

| col_name | type | description |
|---|---|---|
| `gender` | character | Whose ranking or event it is: ``men`` or ``women``. |
| `event_id` | integer | The ranking's id for the event. |
| `event` | character | Name of the event. |
| `event_type` | character | Type of event, such as Collegiate or Junior. |
| `start_date` | date | First day of the event. |
| `end_date` | date | Last day of the event. |
| `country` | character | Country the event was played in. |
| `courses` | list | Names of the courses played. |
| `power` | number | Strength of the field: the higher, the more ranking points on offer. |
| `winner_ids` | list | Player ids of the winners, several when a title is shared. |
| `winners` | list | Names of the winners, in the order of ``winner_ids``. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_number_ones` / `wagrNumberOnes`

| col_name | type | description |
|---|---|---|
| `gender` | character | Whose ranking or event it is: ``men`` or ``women``. |
| `player_id` | integer | The ranking's id for the player. |
| `player` | character | Full name of the player. |
| `country` | character | Country the player represents. |
| `weeks_at_number_one` | integer | Weeks the player has been ranked first. |
| `current_number_one` | logical | Whether the player is ranked first now. |
| `first_ranked_year` | integer | Year of the first ranking the player was in. |
| `first_ranked_week` | integer | Week of the first ranking the player was in. |
| `turned_pro_year` | integer | Year of the ranking week the player turned professional; null for an amateur. |
| `turned_pro_week` | integer | Week of the year the player turned professional; null for an amateur. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_player` / `wagrPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | The ranking's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `gender` | character | Whose ranking the player is in: ``men`` or ``women``. |
| `country` | character | Country the player represents. |
| `hometown` | character | Where the player is from; often missing. |
| `school` | character | College or school of the player; often missing. |
| `graduation_year` | integer | Year the player is due to graduate; often missing. |
| `professional` | logical | Whether the player has turned professional. |
| `rank` | integer | Place in the ranking; null for a player who is not ranked. |
| `best_rank` | integer | Best place the player has held in the ranking. |
| `points_average` | number | Ranking points divided by the divisor: what the ranking orders players by. |
| `divisor` | number | Number the player's points are divided by, counting older events for less. |
| `counting_events` | integer | Counting events the player has played. |
| `wins` | integer | Counting events the player has won. |
| `top_tens` | integer | Counting events the player has finished in the top ten. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_player_events` / `wagrPlayerEvents`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | The ranking's id for the player. |
| `event_id` | integer | The ranking's id for the event. |
| `event` | character | Name of the event. |
| `event_type` | character | Type of event, such as Collegiate or Junior. |
| `format` | character | How the event was played, in short, such as S/P for stroke play. |
| `country` | character | Country the event was played in. |
| `ranking_year` | integer | Year of the ranking week the row belongs to. |
| `ranking_week` | integer | Number of the ranking week in its year, 1 to 53. |
| `finish_position` | character | Finish in the event, as the ranking writes it (match play has words, such as Participant). |
| `power` | number | Strength of the field: the higher, the more ranking points on offer. |
| `ranking_points` | number | Ranking points the player earned in the event. |
| `divisor` | number | How much the event counts in the divisor; it falls as the event ages. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_player_ranking_history` / `wagrPlayerRankingHistory`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | The ranking's id for the player. |
| `player` | character | Full name of the player. |
| `ranking_year` | integer | Year of the ranking week the row belongs to. |
| `ranking_week` | integer | Number of the ranking week in its year, 1 to 53. |
| `rank` | integer | Place in the ranking that week. |
| `event_id` | integer | The ranking's id for the event played that week; null in a week without one. |
| `event` | character | Name of the event played that week; null in a week without one. |
| `finish_position` | character | Finish in the event, as the ranking writes it (match play has words, such as Participant). |
| `ranking_points` | number | Ranking points the player earned in the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_rankings` / `wagrRankings`

| col_name | type | description |
|---|---|---|
| `gender` | character | Whose ranking or event it is: ``men`` or ``women``. |
| `rank` | integer | Place in the ranking; null for a player who is not ranked. |
| `previous_rank` | integer | Place in the ranking a week earlier; null for a new entry. |
| `player_id` | integer | The ranking's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Country the player represents. |
| `points_average` | number | Ranking points divided by the divisor: what the ranking orders players by. |
| `divisor` | number | Number the player's points are divided by, counting older events for less. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wagr_turned_pro` / `wagrTurnedPro`

| col_name | type | description |
|---|---|---|
| `gender` | character | Whose ranking or event it is: ``men`` or ``women``. |
| `player_id` | integer | The ranking's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Country the player represents. |
| `best_rank` | integer | Best place the player has held in the ranking. |
| `turned_pro_date` | date | Date the player turned professional. |
| `first_ranked_year` | integer | Year of the first ranking the player was in. |
| `first_ranked_week` | integer | Week of the first ranking the player was in. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — Ladies European Tour

Flat (non-ESPN) wrappers for [Ladies European Tour](https://ladieseuropeantour.com). Host: `https://api.euro.ocs-software.com/let/cache/let`. Each method is exposed under BOTH its snake_case name `let_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.golf`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented data files behind ladieseuropeantour.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `let_hole_scores` / `letHoleScores` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-{event_id}-scores-latest.json` | `season`\*, `event_id`\* | — | `parse_let_hole_scores` | — |
| `let_leaderboard` / `letLeaderboard` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-{event_id}-scores-latest.json` | `season`\*, `event_id`\* | — | `parse_let_leaderboard` | — |
| `let_player_events` / `letPlayerEvents` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-players-{player_id}` | `season`\*, `player_id`\* | — | `parse_let_player_events` | — |
| `let_player_standings` / `letPlayerStandings` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-players-{player_id}` | `season`\*, `player_id`\* | — | `parse_let_player_standings` | — |
| `let_player_statistics` / `letPlayerStatistics` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-players-{player_id}` | `season`\*, `player_id`\* | — | `parse_let_player_statistics` | — |
| `let_players` / `letPlayers` | `https://api.euro.ocs-software.com/let/cache/let/{season}/tmticx` | `season`\* | — | `parse_let_players` | — |
| `let_prize_money` / `letPrizeMoney` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-{event_id}-tmticx.json` | `season`\*, `event_id`\* | — | `parse_let_prize_money` | — |
| `let_results` / `letResults` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-{event_id}-result-result-PF.json` | `season`\*, `event_id`\* | — | `parse_let_results` | — |
| `let_schedule` / `letSchedule` | `https://api.euro.ocs-software.com/let/cache/let/{season}/tmticx` | `season`\* | — | `parse_let_schedule` | — |
| `let_standings` / `letStandings` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-ooms-oom-{table_id}.json` | `season`\*, `table_id` | — | `parse_let_standings` | — |
| `let_statistics` / `letStatistics` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-stats-stats-{statistic_id}.json` | `season`\*, `statistic_id` | — | `parse_let_statistics` | — |
| `let_tables` / `letTables` | `https://api.euro.ocs-software.com/let/cache/let/{season}/tmticx` | `season`\* | — | `parse_let_tables` | — |
| `let_tee_times` / `letTeeTimes` | `https://api.euro.ocs-software.com/let/cache/let/{season}/{season}-{event_id}-draw-R{round}-draw.json` | `season`\*, `event_id`\*, `round` | — | `parse_let_tee_times` | — |

### Returns — `let_hole_scores` / `letHoleScores`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `event_id` | character | The tour's code for the tournament, as the other ``let_*`` functions take it. |
| `event` | character | Name of the tournament. |
| `player_id` | integer | The tour's id for the player. |
| `player` | character | Full name of the player. |
| `country` | character | Country of the player, as a three-letter code. |
| `round` | integer | Round of the tournament, from 1. |
| `hole` | integer | Hole of the course, 1 to 18. |
| `par` | integer | Par of the hole on the course the player was on. |
| `score` | integer | Strokes on the hole. |
| `to_par` | integer | Strokes over or under par on the hole. |
| `putts` | integer | Putts on the hole; null where not recorded. |
| `fairway_hit` | logical | Whether the drive found the fairway; null where not recorded or on a par 3. |
| `green_hit` | logical | Whether the green was hit in regulation; null where not recorded. |
| `driving_distance` | integer | Length of the drive in yards; null where not measured. |
| `sand_save` | logical | Whether the player got down in two from a bunker; null where not in one or not recorded. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_leaderboard` / `letLeaderboard`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `event_id` | character | The tour's code for the tournament, as the other ``let_*`` functions take it. |
| `event` | character | Name of the tournament. |
| `position` | integer | Place on the leaderboard; null for a player without one. |
| `player_id` | integer | The tour's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Country of the player, as a three-letter code. |
| `amateur` | logical | Whether the player is an amateur; null where the file does not say. |
| `world_rank` | integer | Place in the women's world ranking; null for a player who is not ranked. |
| `score` | integer | Total strokes over the rounds played. |
| `to_par` | integer | Total strokes over or under par. |
| `status` | character | Why the player has no finish, such as ``WDN`` (withdrew) or ``RTD`` (retired); null otherwise. |
| `round_scores` | list | Strokes in each round, in order. |
| `rounds_to_par` | list | Strokes over or under par in each round, in order. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_player_events` / `letPlayerEvents`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `player_id` | integer | The tour's id for the player. |
| `event_id` | character | The tour's code for the tournament, as the other ``let_*`` functions take it. |
| `event` | character | Name of the tournament. |
| `start_date` | date | First day of the tournament. |
| `entry_status` | character | Status of the entry, such as entered or withdrawn. |
| `position` | integer | Place as the tour lists it, for a missed cut too (see ``missed_cut``); null where the player has none. |
| `tied` | logical | Whether the place is shared with another player. |
| `score` | integer | Total strokes over the rounds played. |
| `to_par` | integer | Total strokes over or under par. |
| `round_scores` | list | Strokes in each round, in order. |
| `missed_cut` | logical | Whether the player missed the cut. |
| `prize_money` | number | Prize money won, in euros. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_player_standings` / `letPlayerStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `player_id` | integer | The tour's id for the player. |
| `table_id` | character | Code of the table, as ``let_standings`` takes it. |
| `table` | character | Name of the table, such as Order of Merit. |
| `tour` | character | Tour the table belongs to, such as LET. |
| `position` | integer | Place in the table. |
| `tied` | logical | Whether the place is shared with another player. |
| `points` | number | Points in the table. |
| `prize_money` | number | Prize money counted in the table, in euros. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_player_statistics` / `letPlayerStatistics`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `player_id` | integer | The tour's id for the player. |
| `statistic_id` | character | Code of the statistic, as ``let_statistics`` takes it. |
| `statistic` | character | Name of the statistic. |
| `tour` | character | Tour the table belongs to, such as LET. |
| `position` | integer | Place in the statistic. |
| `tied` | logical | Whether the place is shared with another player. |
| `value` | number | The player's value in the statistic, in its own unit (strokes, yards, percent). |
| `sample` | integer | Number of rounds or holes the value is taken over. |
| `sample_unit` | character | What ``sample`` counts, such as rounds. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_players` / `letPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `player_id` | integer | The tour's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Country of the player, as a three-letter code. |
| `turned_pro_year` | integer | Year the player turned professional; null where unknown. |
| `joined_tour_year` | integer | Year the player joined the tour; null where unknown. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_prize_money` / `letPrizeMoney`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `event_id` | character | The tour's code for the tournament, as the other ``let_*`` functions take it. |
| `event` | character | Name of the tournament. |
| `fund` | character | Name of the prize fund. |
| `fund_total` | number | Total of the prize fund, in euros. |
| `place` | integer | Finishing place the prize goes to. |
| `prize_money` | number | Prize for the place, in euros. |
| `prize_percent` | number | Share of the prize fund, in percent. |
| `purse` | integer | Prize fund as announced, in ``purse_currency``; null where none is published. |
| `purse_currency` | character | Currency of the announced prize fund, as a three-letter code; ``$`` where the file does not say whose dollar. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_results` / `letResults`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `event_id` | character | The tour's code for the tournament, as the other ``let_*`` functions take it. |
| `event` | character | Name of the tournament. |
| `position` | integer | Place as the tour lists it, for players who missed the cut or retired too (see ``made_cut`` and ``status``). |
| `player_id` | integer | The tour's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Country of the player, as a three-letter code. |
| `amateur` | logical | Whether the player is an amateur; null where the file does not say. |
| `score` | integer | Total strokes over the rounds played. |
| `to_par` | integer | Total strokes over or under par. |
| `status` | character | Why the player has no finish, such as ``WDN`` (withdrew) or ``RTD`` (retired); null otherwise. |
| `round_scores` | list | Strokes in each round, in order. |
| `made_cut` | logical | Whether the player made the cut; null where there was none or the player withdrew. |
| `qualified` | logical | Whether the player qualified, in a qualifying event; null in any other. |
| `prize_money` | number | Prize money won, in ``currency``; null for an amateur. |
| `currency` | character | Currency of ``prize_money``: euros, whatever the purse was announced in. |
| `points` | number | Order of Merit points earned. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_schedule` / `letSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) of the tournament. |
| `event_id` | character | The tour's code for the tournament, as the other ``let_*`` functions take it. |
| `event` | character | Name of the tournament. |
| `event_type` | character | Kind of tournament, such as LET Tournament or Pre-Qualifying. |
| `start_date` | date | First day of the tournament; null while it is to be confirmed. |
| `end_date` | date | Last day of the tournament; null while it is to be confirmed. |
| `rounds` | integer | Rounds the tournament is played over. |
| `rounds_played` | integer | Rounds completed so far. |
| `field_size` | integer | Number of players in the field. |
| `major` | logical | Whether the tournament is a major. |
| `match_play` | logical | Whether the tournament is match play. |
| `canceled` | logical | Whether the tournament was canceled. |
| `final` | logical | Whether the result is final. |
| `course` | character | Name of the course. |
| `city` | character | City of the course. |
| `country` | character | Country of the course. |
| `latitude` | number | Latitude of the course in degrees; null where the file has none. |
| `longitude` | number | Longitude of the course in degrees; null where the file has none. |
| `par` | integer | Par of the course. |
| `hole_pars` | list | Par of each hole, in order. |
| `hole_yards` | list | Length of each hole in yards, in order. |
| `purse` | integer | Prize fund as announced, in ``purse_currency``; null where none is published. |
| `purse_currency` | character | Currency of the announced prize fund, as a three-letter code; ``$`` where the file does not say whose dollar. |
| `winner_id` | integer | The tour's id for the winner; null before the end. |
| `winner` | character | Name of the winner, with their country. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_standings` / `letStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `table_id` | character | Code of the table, as ``let_standings`` takes it. |
| `table` | character | Name of the table, such as Order of Merit. |
| `position` | integer | Place in the table. |
| `player_id` | integer | The tour's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Country of the player, as a three-letter code. |
| `value` | number | What the table ranks by: points, or euros in the Money List. |
| `events_played` | integer | Tournaments played in the season. |
| `rounds_played` | integer | Rounds played in the season. |
| `wins` | integer | Tournaments won in the season. |
| `top_tens` | integer | Top-ten finishes in the season. |
| `low_round` | integer | Lowest round of the season, in strokes. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_statistics` / `letStatistics`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `statistic_id` | character | Code of the statistic, as ``let_statistics`` takes it. |
| `statistic` | character | Name of the statistic. |
| `position` | integer | Place in the statistic. |
| `player_id` | integer | The tour's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Country of the player, as a three-letter code. |
| `value` | number | The player's value in the statistic, in its own unit (strokes, yards, percent). |
| `events_played` | integer | Tournaments played in the season. |
| `rounds_played` | integer | Rounds played in the season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_tables` / `letTables`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `kind` | character | Which function reads the table: ``standings`` or ``statistics``. |
| `table_id` | character | Code to pass to ``let_standings`` or ``let_statistics``. |
| `table` | character | Name of the standings table or statistic. |
| `short_name` | character | Short name of the table or statistic. |
| `tour` | character | Tour the table belongs to, such as LET. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `let_tee_times` / `letTeeTimes`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (year) the row belongs to. |
| `event_id` | character | The tour's code for the tournament, as the other ``let_*`` functions take it. |
| `event` | character | Name of the tournament. |
| `round` | integer | Round of the tournament, from 1. |
| `group` | integer | Number of the group. |
| `tee_time` | datetime | Tee time, in the course's local time. |
| `start_hole` | integer | Hole the group starts on. |
| `place_in_group` | integer | Order of the player in the group. |
| `player_id` | integer | The tour's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `country` | character | Country of the player, as a three-letter code. |
| `amateur` | logical | Whether the player is an amateur; null where the file does not say. |
| `world_rank` | integer | Place in the women's world ranking; null for a player who is not ranked. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/pgatour.yaml (vendored from sdv-py) + tools/codegen/endpoints/lpga.yaml (vendored from sdv-py) + tools/codegen/endpoints/dpworld.yaml (vendored from sdv-py) + tools/codegen/endpoints/wagr.yaml (vendored from sdv-py) + tools/codegen/endpoints/let.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
