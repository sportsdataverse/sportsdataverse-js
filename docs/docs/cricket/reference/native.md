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


# `sdv.cricket` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.cricket` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.cricket`.

## Native API — Cricsheet

Flat (non-ESPN) wrappers for [Cricsheet](https://cricsheet.org). Host: `https://cricsheet.org`. Each method is exposed under BOTH its snake_case name `cricsheet_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.cricket`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Open data under ODC-BY 1.0; credit Cricsheet.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `cricsheet_datasets` / `cricsheetDatasets` | `https://cricsheet.org/downloads/` | — | — | `parse_cricsheet_datasets` | — |
| `cricsheet_deliveries` / `cricsheetDeliveries` | `https://cricsheet.org/downloads/{dataset}_json.zip` | `dataset`\* | `gender`, `match_id` | `parse_cricsheet_deliveries` | — |
| `cricsheet_innings` / `cricsheetInnings` | `https://cricsheet.org/downloads/{dataset}_json.zip` | `dataset`\* | `gender`, `match_id` | `parse_cricsheet_innings` | — |
| `cricsheet_match_players` / `cricsheetMatchPlayers` | `https://cricsheet.org/downloads/{dataset}_json.zip` | `dataset`\* | `gender`, `match_id` | `parse_cricsheet_match_players` | — |
| `cricsheet_matches` / `cricsheetMatches` | `https://cricsheet.org/downloads/{dataset}_json.zip` | `dataset`\* | `gender`, `match_id` | `parse_cricsheet_matches` | — |
| `cricsheet_people` / `cricsheetPeople` | `https://cricsheet.org/register/people.csv` | — | — | `parse_cricsheet_people` | — |
| `cricsheet_people_names` / `cricsheetPeopleNames` | `https://cricsheet.org/register/names.csv` | — | — | `parse_cricsheet_people_names` | — |
| `cricsheet_venue_names` / `cricsheetVenueNames` | `https://cricsheet.org/register/venue_names.csv` | — | — | `parse_cricsheet_venue_names` | — |
| `cricsheet_venues` / `cricsheetVenues` | `https://cricsheet.org/register/venues.csv` | — | — | `parse_cricsheet_venues` | — |
| `cricsheet_wickets` / `cricsheetWickets` | `https://cricsheet.org/downloads/{dataset}_json.zip` | `dataset`\* | `gender`, `match_id` | `parse_cricsheet_wickets` | — |

### Returns — `cricsheet_datasets` / `cricsheetDatasets`

| col_name | type | description |
|---|---|---|
| `dataset` | character | Name of the set of matches, the ``dataset`` the match functions take. |
| `name` | character | Title of the set on Cricsheet's download page. |
| `group` | character | Kind of set: ``recent``, ``match type``, ``club competition``, ``event``, ``year``, ``country``, ``club team`` or ``representative xi``. |
| `matches` | integer | Matches in the set. |
| `matches_female` | integer | Women's matches in the set. |
| `matches_male` | integer | Men's matches in the set. |
| `matches_withheld` | integer | Matches Cricsheet holds back from the set, such as those of the Afghanistan men's team. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_deliveries` / `cricsheetDeliveries`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Cricinfo's id for the match, also ESPN's event id. |
| `innings` | integer | Number of the innings in the match, from 1, super overs included. |
| `batting_team` | character | Team batting in the innings. |
| `bowling_team` | character | Team bowling in the innings. |
| `super_over` | logical | Whether the innings is a super over. |
| `over` | integer | Over of the innings, counted from 0. |
| `delivery` | integer | Place of the delivery in its over, from 1, wides and no-balls included. |
| `ball` | character | Label of the ball, such as ``0.1``; a wide or no-ball and its rebowl share one. |
| `batter` | character | Name of the batter facing. |
| `batter_id` | character | Register id of the batter facing. |
| `non_striker` | character | Name of the batter at the other end. |
| `non_striker_id` | character | Register id of the batter at the other end. |
| `bowler` | character | Name of the bowler. |
| `bowler_id` | character | Register id of the bowler. |
| `runs_batter` | integer | Runs off the bat from the delivery. |
| `runs_extras` | integer | Extras from the delivery. |
| `runs_total` | integer | All runs from the delivery. |
| `non_boundary` | logical | Whether a four or six was all run, without reaching the boundary. |
| `wides` | integer | Runs from wides. |
| `noballs` | integer | Runs from no-balls. |
| `byes` | integer | Runs from byes. |
| `legbyes` | integer | Runs from leg byes. |
| `penalty` | integer | Penalty runs given on a delivery. |
| `is_legal` | logical | Whether the delivery counts towards the over: not a wide or a no-ball. |
| `powerplay` | character | Powerplay the delivery is in: ``mandatory``, ``batting`` or ``fielding``; null outside one. |
| `wickets` | integer | Wickets that fell on the delivery. |
| `review_by` | character | Team that asked for a review of the delivery. |
| `review_batter` | character | Batter the review was about. |
| `review_decision` | character | Outcome of the review: ``upheld``, ``struck down`` or, rarely, ``technical failure``. |
| `review_umpires_call` | logical | Whether the review was struck down on umpire's call; null without a review. |
| `innings_balls` | integer | Legal balls of the innings so far, this delivery included. |
| `innings_runs` | integer | Runs of the innings so far, this delivery included. |
| `innings_wickets` | integer | Wickets of the innings so far, this delivery included. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_innings` / `cricsheetInnings`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Cricinfo's id for the match, also ESPN's event id. |
| `innings` | integer | Number of the innings in the match, from 1, super overs included. |
| `batting_team` | character | Team batting in the innings. |
| `bowling_team` | character | Team bowling in the innings. |
| `super_over` | logical | Whether the innings is a super over. |
| `runs` | integer | Runs of the innings, extras and penalty runs included. |
| `wickets` | integer | Wickets that fell in the innings. |
| `balls` | integer | Legal balls bowled: every delivery but wides and no-balls. |
| `deliveries` | integer | Deliveries bowled, wides and no-balls included. |
| `runs_batter` | integer | Runs off the bat in the innings. |
| `runs_extras` | integer | Extras in the innings, without the penalty runs added before or after it. |
| `wides` | integer | Runs from wides. |
| `noballs` | integer | Runs from no-balls. |
| `byes` | integer | Runs from byes. |
| `legbyes` | integer | Runs from leg byes. |
| `penalty` | integer | Penalty runs given on a delivery. |
| `penalty_runs_before` | integer | Penalty runs the team started the innings with. |
| `penalty_runs_after` | integer | Penalty runs added once the innings was over. |
| `target_runs` | integer | Runs needed to win, for the side batting last in a limited-overs match. |
| `target_overs` | character | Overs to reach the target in, as text: ``35.1`` is 35 overs and one ball. |
| `declared` | logical | Whether the batting team declared. |
| `forfeited` | logical | Whether the innings was forfeited. |
| `absent_hurt` | list | Names of the players who did not bat because they were hurt. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_match_players` / `cricsheetMatchPlayers`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Cricinfo's id for the match, also ESPN's event id. |
| `team` | character | Team the player was named in. |
| `opponent` | character | The other team in the match. |
| `player_id` | character | Register id of the player. |
| `player` | character | Name of the player in the match file. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_matches` / `cricsheetMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Cricinfo's id for the match, also ESPN's event id. |
| `season` | character | Season the match belongs to, such as ``2026`` or ``2026/27``. |
| `match_date` | date | First day the match was played on. |
| `last_date` | date | Last day the match was played on. |
| `days_played` | integer | Number of days the match was played on. |
| `gender` | character | Whose match it is: ``female`` or ``male``. |
| `match_type` | character | Kind of match: ``Test``, ``MDM`` (multi-day), ``ODI``, ``ODM`` (one-day), ``T20`` or ``IT20`` (T20 international). |
| `match_type_number` | integer | Number of the match among all of its type, such as the 2,404th Test. |
| `team_type` | character | Kind of teams: ``international`` or ``club``. |
| `event` | character | Competition or series the match is part of. |
| `event_match_number` | integer | Number of the match within its competition or series. |
| `event_stage` | character | Stage of the competition, such as ``Final``. |
| `event_group` | character | Group of the competition the match belongs to. |
| `event_sub_name` | character | Part of the competition the match belongs to, where it has a name of its own. |
| `team_1` | character | First team listed for the match. |
| `team_2` | character | Second team listed for the match. |
| `venue_id` | character | Register id of the venue. |
| `venue` | character | Name of the ground. |
| `city` | character | City the match was played in. |
| `overs` | integer | Overs each side was due to bat; null for a match without a limit. |
| `balls_per_over` | integer | Legal balls in an over, six in nearly every match. |
| `toss_winner` | character | Team that won the toss. |
| `toss_decision` | character | What the toss winner chose: ``bat`` or ``field``. |
| `toss_uncontested` | logical | Whether the toss was awarded without being contested. |
| `winner` | character | Team that won; null for a tie, a draw or a match without a result. |
| `result` | character | Result of a match without an outright winner: ``tie``, ``draw`` or ``no result``. |
| `win_by_runs` | integer | Runs the winner won by; with ``win_by_innings``, the runs beyond the innings. |
| `win_by_wickets` | integer | Wickets the winner had left. |
| `win_by_innings` | integer | ``1`` for a win by an innings and ``win_by_runs`` runs. |
| `method` | character | How an unusual result was reached, such as ``D/L`` for Duckworth-Lewis or ``Awarded``. |
| `eliminator` | character | Team that won the super over after a tie. |
| `bowl_out_winner` | character | Team that won the bowl-out after a tie. |
| `player_of_match` | list | Names of the players of the match. |
| `player_of_match_ids` | list | Register ids of the players of the match, in the same order. |
| `umpires` | list | Names of the umpires on the field. |
| `umpire_ids` | list | Register ids of the umpires on the field, in the same order. |
| `tv_umpires` | list | Names of the television umpires. |
| `reserve_umpires` | list | Names of the reserve umpires. |
| `match_referees` | list | Names of the match referees. |
| `revision` | integer | Revision of Cricsheet's file for the match; it rises with each correction. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_people` / `cricsheetPeople`

| col_name | type | description |
|---|---|---|
| `person_id` | character | Register id of the player or official, as in the match functions. |
| `name` | character | Name of the person as it is in the match files. |
| `unique_name` | character | Name of the person, made unique where two share one. |
| `cricinfo_id` | integer | Cricinfo's id for the person, also ESPN's athlete id. |
| `cricinfo_id_2` | integer | Second Cricinfo id, for a person who has two. |
| `cricinfo_id_3` | integer | Third Cricinfo id, for a person who has three. |
| `bcci_id` | character | Id on the Indian board's site (BCCI). |
| `bcci_id_2` | character | Second id on the Indian board's site (BCCI). |
| `bigbash_id` | character | Id on the Big Bash League's site. |
| `cricbuzz_id` | character | Id of the person on Cricbuzz. |
| `cricheroes_id` | character | Id of the person on CricHeroes. |
| `crichq_id` | character | Id of the person on CricHQ. |
| `cricingif_id` | character | Id of the person on Cricingif. |
| `cricketarchive_id` | character | Id of the person on CricketArchive. |
| `cricketarchive_id_2` | character | Second id of the person on CricketArchive. |
| `cricketworld_id` | character | Id of the person on Cricket World. |
| `nvplay_id` | character | Id of the person on NV Play. |
| `nvplay_id_2` | character | Second id of the person on NV Play. |
| `opta_id` | character | Id of the person in Opta's data. |
| `opta_id_2` | character | Second id of the person in Opta's data. |
| `pulse_id` | character | Id of the person in Pulse's data. |
| `pulse_id_2` | character | Second id of the person in Pulse's data. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_people_names` / `cricsheetPeopleNames`

| col_name | type | description |
|---|---|---|
| `person_id` | character | Register id of the player or official, as in the match functions. |
| `name` | character | Another name the person has appeared under. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_venue_names` / `cricsheetVenueNames`

| col_name | type | description |
|---|---|---|
| `venue_id` | character | Register id of the venue. |
| `name` | character | Another name the venue has gone by. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_venues` / `cricsheetVenues`

| col_name | type | description |
|---|---|---|
| `venue_id` | character | Register id of the venue. |
| `name` | character | Current name of the venue. |
| `unique_name` | character | Name of the venue, made unique where two share one. |
| `cricinfo_id` | integer | Cricinfo's id for the venue. |
| `cricinfo_id_2` | integer | Second Cricinfo id, for a venue that has two. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cricsheet_wickets` / `cricsheetWickets`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Cricinfo's id for the match, also ESPN's event id. |
| `innings` | integer | Number of the innings in the match, from 1, super overs included. |
| `batting_team` | character | Team batting in the innings. |
| `bowling_team` | character | Team bowling in the innings. |
| `super_over` | logical | Whether the innings is a super over. |
| `over` | integer | Over of the innings, counted from 0. |
| `delivery` | integer | Place of the delivery in its over, from 1, wides and no-balls included. |
| `ball` | character | Label of the ball, such as ``0.1``; a wide or no-ball and its rebowl share one. |
| `player_out` | character | Name of the batter who was out or retired. |
| `player_out_id` | character | Register id of the batter who was out or retired. |
| `kind` | character | How the batter left, such as ``caught``, ``run out`` or ``retired hurt``. |
| `is_wicket` | logical | Whether it counts as a wicket: ``False`` for a batter who retired hurt or not out. |
| `bowler` | character | Name of the bowler of the delivery. |
| `bowler_id` | character | Register id of the bowler of the delivery. |
| `bowler_credited` | logical | Whether the wicket is the bowler's, unlike a run out. |
| `fielders` | list | Names of the fielders involved, where the file names them. |
| `fielder_ids` | list | Register ids of the fielders involved, in the same order. |
| `substitute_fielder` | logical | Whether one of the fielders was a substitute. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/cricsheet.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
