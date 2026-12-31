---
title: atrium
sidebar_label: atrium
sidebar_position: 72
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


# `atrium` — native provider reference

- **namespace:** `sdv.atrium` *(standalone — not an ESPN league)*
- **families:** Sportradar Atrium embed API, Sportradar Atrium embed API
- **wrappers:** 62 native

`atrium` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.atrium`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.atrium.lnbSchedule({ season: 2026, competition_id: '3f4064bb-51ad-11f0-aaaf-2923c944b404', parsed: true });
```

## Native API — Sportradar Atrium embed API

Flat (non-ESPN) wrappers for [Sportradar Atrium embed API](https://embed-api.eui.connect.sportradar.com). Host: `https://embed-api.eui.connect.sportradar.com/v1/embed`. Each method is exposed under BOTH its snake_case name `atrium_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.atrium`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `atrium_box_score` / `atriumBoxScore` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixture_detail` | `website_id`\* | `fixture_id` → `fixtureId`, `locale` | `parse_atrium_box_score` | — |
| `atrium_competition_player_stats` / `atriumCompetitionPlayerStats` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/statistics_competition_persons` | `website_id`\* | `competition_id` → `competitionId`, `locale` | `parse_atrium_stat_tables` | — |
| `atrium_competition_team_stats` / `atriumCompetitionTeamStats` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/statistics_competition_entities` | `website_id`\* | `competition_id` → `competitionId`, `locale` | `parse_atrium_stat_tables` | — |
| `atrium_fixture` / `atriumFixture` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixture_detail` | `website_id`\* | `fixture_id` → `fixtureId`, `locale` | `parse_atrium_fixture` | — |
| `atrium_fixture_periods` / `atriumFixturePeriods` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixture_detail` | `website_id`\* | `fixture_id` → `fixtureId`, `locale` | `parse_atrium_fixture_periods` | — |
| `atrium_fixtures` / `atriumFixtures` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixtures` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `entity_id` → `entityId`, `round_number` → `roundNumber`, `sub`, `locale` | `parse_atrium_fixtures` | — |
| `atrium_fixtures_ribbon` / `atriumFixturesRibbon` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixtures_ribbon` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `entity_id` → `entityId`, `locale` | `parse_atrium_fixtures_ribbon` | — |
| `atrium_leaders` / `atriumLeaders` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/statistics_leaders` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `entity_id` → `entityId`, `locale` | `parse_atrium_leaders` | — |
| `atrium_pbp` / `atriumPbp` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixture_detail` | `website_id`\* | `fixture_id` → `fixtureId`, `locale` | `parse_atrium_pbp` | — |
| `atrium_player` / `atriumPlayer` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/person_detail` | `website_id`\* | `person_id` → `personId`, `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `locale` | `parse_atrium_player` | — |
| `atrium_player_game_log` / `atriumPlayerGameLog` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/person_detail` | `website_id`\* | `person_id` → `personId`, `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `locale` | `parse_atrium_player_game_log` | — |
| `atrium_player_seasons` / `atriumPlayerSeasons` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/person_detail` | `website_id`\* | `person_id` → `personId`, `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `locale` | `parse_atrium_player_seasons` | — |
| `atrium_player_stats` / `atriumPlayerStats` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/statistics_persons` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `locale` | `parse_atrium_stat_tables` | — |
| `atrium_players` / `atriumPlayers` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/persons` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `entity_id` → `entityId`, `locale` | `parse_atrium_players` | — |
| `atrium_seasons` / `atriumSeasons` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixtures` | `website_id`\* | `locale` | `parse_atrium_seasons` | — |
| `atrium_shots` / `atriumShots` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixture_detail` | `website_id`\* | `fixture_id` → `fixtureId`, `locale` | `parse_atrium_shots` | — |
| `atrium_standings` / `atriumStandings` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/standings` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `round_number` → `roundNumber`, `locale` | `parse_atrium_standings` | — |
| `atrium_standings_summary` / `atriumStandingsSummary` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/standings_fragment` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `locale` | `parse_atrium_standings` | — |
| `atrium_team` / `atriumTeam` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/entity_detail` | `website_id`\* | `entity_id` → `entityId`, `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `locale` | `parse_atrium_team` | — |
| `atrium_team_box_score` / `atriumTeamBoxScore` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/fixture_detail` | `website_id`\* | `fixture_id` → `fixtureId`, `locale` | `parse_atrium_team_box_score` | — |
| `atrium_team_stats` / `atriumTeamStats` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/statistics_entities` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `locale` | `parse_atrium_stat_tables` | — |
| `atrium_teams` / `atriumTeams` | `https://embed-api.eui.connect.sportradar.com/v1/embed/{website_id}/entities` | `website_id`\* | `season`, `season_id` → `seasonId`, `competition_id` → `competitionId`, `locale` | `parse_atrium_teams` | — |

### Returns — `atrium_box_score` / `atriumBoxScore`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID the player is rostered with for this game. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `person_name` | character | Player name as the site prints it (upper case on LNBP and NBL1). |
| `bib` | character | Jersey number the player wears, as text. |
| `position` | character | Position code on the roster (LNB, e.g. PG); null on LNBP. |
| `starter` | logical | True when the player started the game. |
| `active` | logical | True when the player is on the court in a live game. |
| `participated` | logical | True when the player entered the game; false rows have null statistics. |
| `did_not_play_reason` | character | Reason the player did not play; null in every body seen. |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (player, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (player, this game). |
| `points` | integer | Points scored (player, this game). |
| `rebounds` | integer | Total rebounds (player, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (player, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (player, this game). |
| `assists` | integer | Assists (player, this game). |
| `steals` | integer | Steals (player, this game). |
| `blocks` | integer | Shots blocked (player, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (player, this game). |
| `turnovers` | integer | Turnovers (player, this game). |
| `fouls_total` | integer | Fouls committed (player, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (player, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (player, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (player, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (player, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (player, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (player, this game). |
| `points_two_made` | integer | Two-point field goals made (player, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (player, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (player, this game). |
| `points_three_made` | integer | Three-point field goals made (player, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (player, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (player, this game). |
| `free_throws_made` | integer | Free throws made (player, this game). |
| `free_throws_attempted` | integer | Free throws attempted (player, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (player, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (player, this game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_competition_player_stats` / `atriumCompetitionPlayerStats`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table; null for the competition-scoped routes (their bodies carry none). |
| `table_key` | character | Statistics table the row is from: averages, shootingstatistics, totals, ... (the set is per site). |
| `table_label` | character | The table's heading in the site's language (e.g. Moyennes). |
| `person_id` | character | Player UUID decoded from the widget link beside the name (the tables carry names only); null when the link is missing or undecodable, and always null in team and competition bodies. |
| `person_name` | character | Player name as the site prints it; null in team tables. |
| `entity_id` | character | Team UUID decoded from the widget link (team tables only; player tables name the team but carry no id). |
| `entity_name` | character | Team name as the site prints it; for player rows of a stat table it is the player's team. |
| `stat_key` | character | Statistic key as the API names it (pointsPerGame, fieldGoalsMade, ...), unchanged from header key. |
| `stat_name` | character | Short column heading the site shows for the statistic (PTS, REB), in the site's language. |
| `stat_label` | character | Longer statistic label the site shows (code in the API), in the site's language. |
| `value` | numeric | Numeric value of the statistic; null when the API sends a duration or text (see value_text). |
| `value_text` | character | Non-numeric statistic value, e.g. an ISO 8601 duration such as PT12M2S for minutes per game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_competition_team_stats` / `atriumCompetitionTeamStats`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table; null for the competition-scoped routes (their bodies carry none). |
| `table_key` | character | Statistics table the row is from: averages, shootingstatistics, totals, ... (the set is per site). |
| `table_label` | character | The table's heading in the site's language (e.g. Moyennes). |
| `person_id` | character | Player UUID decoded from the widget link beside the name (the tables carry names only); null when the link is missing or undecodable, and always null in team and competition bodies. |
| `person_name` | character | Player name as the site prints it; null in team tables. |
| `entity_id` | character | Team UUID decoded from the widget link (team tables only; player tables name the team but carry no id). |
| `entity_name` | character | Team name as the site prints it; for player rows of a stat table it is the player's team. |
| `stat_key` | character | Statistic key as the API names it (pointsPerGame, fieldGoalsMade, ...), unchanged from header key. |
| `stat_name` | character | Short column heading the site shows for the statistic (PTS, REB), in the site's language. |
| `stat_label` | character | Longer statistic label the site shows (code in the API), in the site's language. |
| `value` | numeric | Numeric value of the statistic; null when the API sends a duration or text (see value_text). |
| `value_text` | character | Non-numeric statistic value, e.g. an ISO 8601 duration such as PT12M2S for minutes per game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_fixture` / `atriumFixture`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `competition_name` | character | Name of the competition, in the site's language. |
| `name` | character | Fixture name; null on LNBP. |
| `fixture_type` | character | Kind of game as sent: REGULAR, PLAYOFF, ... (the set is open). |
| `age_group` | character | Age group of the competition, e.g. SENIOR. |
| `status` | character | Status code of the game, e.g. CONFIRMED (final), as sent. |
| `status_label` | character | Status of the game as the site words it in its own language (e.g. Termine, Final). |
| `start_time_utc` | datetime | Scheduled start, naive datetime in UTC (the API sends no offset). |
| `start_time_local` | datetime | Scheduled start, naive datetime in the venue's local time (timezone gives the zone; no offset sent). |
| `timezone` | character | IANA time zone of the venue (e.g. Europe/Paris, Mexico/General) that start_time_local is in. |
| `venue` | character | Name of the arena where the game is played. |
| `venue_id` | character | Venue UUID; joins no other route. |
| `attendance` | integer | Spectators at the game; null when not reported. |
| `external_id` | character | The league's own match number (LNB: the lnb.fr number); null elsewhere. |
| `updated` | datetime | When the record was last updated, naive datetime (no offset; zone unverified). |
| `live_data_available` | logical | True when live data feeds are enabled for the game. |
| `live_video_available` | logical | True when a live video stream is attached. |
| `discipline` | character | Discipline label of the game; null in every body seen. |
| `series` | character | Playoff series the game belongs to as sent (JSON text when an object); null outside a series. |
| `number_of_periods` | integer | Regulation periods in the game (4). |
| `period_length` | integer | Length of a regulation period, in minutes. |
| `overtime_allowed` | logical | True when the game may go to overtime. |
| `overtime_length` | integer | Length of an overtime period, in minutes. |
| `shot_clock` | integer | Shot clock length, in seconds. |
| `max_fouls_personal` | integer | Personal fouls that disqualify a player. |
| `fouls_before_bonus` | integer | Team fouls in a period before the bonus applies. |
| `maximum_players_on_court` | integer | Players a team has on court at once. |
| `maximum_roster_size` | integer | Largest roster a team may enter for the game. |
| `home_entity_id` | character | Team UUID of the home team. |
| `home_code` | character | Short code of the home team (e.g. PAB). |
| `home_name` | character | Name of the home team. |
| `home_score` | integer | Points scored by the home team (the API sends a string; Int64 here). |
| `home_result_status` | character | Result status of the home team's score, e.g. CONFIRMED. |
| `away_entity_id` | character | Team UUID of the away team. |
| `away_code` | character | Short code of the away team (e.g. PAB). |
| `away_name` | character | Name of the away team. |
| `away_score` | integer | Points scored by the away team (the API sends a string; Int64 here). |
| `away_result_status` | character | Result status of the away team's score, e.g. CONFIRMED. |
| `home_captain_person_id` | character | Person UUID of the home team's captain; null when the body names none. |
| `away_captain_person_id` | character | Person UUID of the away team's captain; null when the body names none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_fixture_periods` / `atriumFixturePeriods`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `label` | character | Short period label in the site's language (Q1, P1), as sent. |
| `is_overtime` | logical | True for an overtime period. |
| `is_shootout` | logical | True for a shootout period. |
| `started` | logical | True once the period has started. |
| `ended` | logical | True once the period has ended. |
| `duration_minutes` | integer | Length of the period in minutes. |
| `elapsed_minutes_before_period` | integer | Minutes of game time played before the period starts (40 for the first overtime). |
| `home_entity_id` | character | Team UUID of the home team, from the fixture's isHome flag. |
| `away_entity_id` | character | Team UUID of the away team, from the fixture's isHome flag. |
| `home_points` | integer | Points the home team scored in this period (not the running score). |
| `away_points` | integer | Points the away team scored in this period (not the running score). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_fixtures` / `atriumFixtures`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID the page is about (the site's default season when none was asked). |
| `competition_id` | character | Competition UUID of the season. |
| `competition_name` | character | Competition name in the site's language, e.g. Betclic ELITE or LIGA CALIENTE.MX LNBP. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `fixture_type` | character | Kind of game as sent: REGULAR, PLAYOFF, ... (the set is open). |
| `name` | character | Fixture name as the site prints it (e.g. Paris - Lyon-Villeurbanne); null on LNBP. |
| `round` | character | Round of the game as the site words it, e.g. Journee: 30. |
| `round_code` | character | Round code; null in every body seen. |
| `pool` | character | Pool the game belongs to; null when the competition has none. |
| `series` | character | Playoff series the game belongs to as sent (JSON text when an object); null outside a series. |
| `stage_code` | character | Opaque 30-hex stage code of the game; null in every body seen. |
| `status` | character | Status code of the game, e.g. CONFIRMED (final), as sent. |
| `status_label` | character | Status of the game as the site words it in its own language (e.g. Termine, Final). |
| `start_time_utc` | datetime | Scheduled start, naive datetime in UTC (the API sends no offset). |
| `start_time_local` | datetime | Scheduled start, naive datetime in the venue's local time (timezone gives the zone; no offset sent). |
| `timezone` | character | IANA time zone of the venue (e.g. Europe/Paris, Mexico/General) that start_time_local is in. |
| `times_unconfirmed` | logical | True while the start time is not final. |
| `venue` | character | Name of the arena where the game is played. |
| `venue_id` | character | Venue UUID; joins no other route. |
| `attendance` | integer | Spectators at the game; null when not reported. |
| `home_entity_id` | character | Team UUID of the home team. |
| `home_code` | character | Short code of the home team (e.g. PAB). |
| `home_name` | character | Name of the home team. |
| `home_score` | integer | Points scored by the home team (the API sends a string; Int64 here). |
| `home_result_place` | integer | Result place of the home team: 1 for the winner, 2 for the loser. |
| `home_result_status` | character | Result status of the home team's score, e.g. CONFIRMED. |
| `home_draw` | logical | True when the game ended level for the home team. |
| `home_shootout_attempts` | character | Shootout attempts of the home team as sent (an empty string becomes null). |
| `home_secondary_score` | character | Secondary score of the home team (unused in the samples; shown as text). |
| `away_entity_id` | character | Team UUID of the away team. |
| `away_code` | character | Short code of the away team (e.g. PAB). |
| `away_name` | character | Name of the away team. |
| `away_score` | integer | Points scored by the away team (the API sends a string; Int64 here). |
| `away_result_place` | integer | Result place of the away team: 1 for the winner, 2 for the loser. |
| `away_result_status` | character | Result status of the away team's score, e.g. CONFIRMED. |
| `away_draw` | logical | True when the game ended level for the away team. |
| `away_shootout_attempts` | character | Shootout attempts of the away team as sent (an empty string becomes null). |
| `away_secondary_score` | character | Secondary score of the away team (unused in the samples; shown as text). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_fixtures_ribbon` / `atriumFixturesRibbon`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the game. |
| `season_name` | character | Name of the season / competition the game belongs to. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `series` | character | Playoff series the game belongs to as sent (JSON text when an object); null outside a series. |
| `stage_name` | character | Name of the stage; null in every body seen. |
| `status` | character | Status code of the game, e.g. CONFIRMED. |
| `status_label` | character | Status of the game as the site words it in its own language (e.g. Termine, Final). |
| `is_final` | logical | True when the game is over. |
| `is_live` | logical | True while the game is being played. |
| `times_unconfirmed` | logical | True while the start time is not final. |
| `start_time_utc` | datetime | Scheduled start, naive datetime in UTC (the API sends no offset). |
| `start_time_local` | datetime | The ribbon's fixture date: a naive local datetime (no offset; the zone is not given). |
| `home_entity_id` | character | Team UUID of the home team. |
| `home_name` | character | Name of the home team. |
| `home_score` | integer | Points scored by the home team (the API sends a string; Int64 here). |
| `home_result_status` | character | Result status of the home team's score, e.g. CONFIRMED. |
| `home_is_leading` | logical | True while the home team leads (ribbon rows). |
| `away_entity_id` | character | Team UUID of the away team. |
| `away_name` | character | Name of the away team. |
| `away_score` | integer | Points scored by the away team (the API sends a string; Int64 here). |
| `away_result_status` | character | Result status of the away team's score, e.g. CONFIRMED. |
| `away_is_leading` | logical | True while the away team leads (ribbon rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_leaders` / `atriumLeaders`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the leaders. |
| `stat_key` | character | Statistic the leader is ranked in (points, pointsPerGame, efficiency, doubleDouble, ...). |
| `stat_name` | character | Short column heading the site shows for the statistic (PTS, REB), in the site's language. |
| `stat_label` | character | Longer statistic label the site shows (code in the API), in the site's language. |
| `rank` | integer | Position of the leader within the statistic, 1-based (the API lists the top 5). |
| `entity_id` | character | Team UUID of the leader's team. |
| `entity_name` | character | Name of the leader's team. |
| `person_id` | character | Player UUID of the leader. |
| `person_name` | character | Name of the leader. |
| `value` | numeric | Numeric value of the statistic; null when the API sends a duration or text (see value_text). |
| `value_text` | character | Non-numeric statistic value, e.g. an ISO 8601 duration such as PT12M2S for minutes per game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_pbp` / `atriumPbp`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the event in the game (periods in order, events chronological). |
| `event_id` | character | Event UUID, shared with the same event in atrium_shots. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID; null for team events (time-outs, team rebounds). |
| `person_name` | character | Player the event is credited to; null for team events (time-outs, team rebounds). |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when a shot or free throw was made, false when missed; null for other events. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; null for non-shots. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified; null for non-shots. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_player` / `atriumPlayer`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `name` | character | Player name as the site prints it. |
| `bib` | character | Jersey number on the card; null when none. |
| `team_id` | character | Team UUID of the player's current team on the card. |
| `team_name` | character | Name of the player's current team on the card. |
| `image_url` | character | URL of the Sportradar-hosted image (400 px). |
| `date_of_birth` | date | Player's date of birth, from the card's info items. |
| `age` | integer | Player's age in years, from the card's info items. |
| `nationality` | character | Player's nationality in the site's language, from the card's info items. |
| `points_per_game` | numeric | Points per game over the season shown on the card. |
| `rebounds_offensive_per_game` | numeric | Offensive rebounds per game over the season shown on the card. |
| `rebounds_defensive_per_game` | numeric | Defensive rebounds per game over the season shown on the card. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_player_game_log` / `atriumPlayerGameLog`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `season_id` | character | Season UUID the log is for (the season asked, else the site's default). |
| `date` | datetime | Local start of the game, naive datetime (no offset; zone not given). |
| `opponent_entity_id` | character | Team UUID of the opponent. |
| `opponent_name` | character | Name of the opponent. |
| `result` | character | Result for the player's team: W or L. |
| `result_label` | character | Result label in the site's language (V, D). |
| `score` | character | Final score as the site's text (e.g. 88 - 91); which side is listed first is unverified, so it is not split. |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (player, that game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (player, that game). |
| `points` | integer | Points scored (player, that game). |
| `rebounds` | integer | Total rebounds (player, that game). |
| `rebounds_offensive` | integer | Offensive rebounds (player, that game). |
| `rebounds_defensive` | integer | Defensive rebounds (player, that game). |
| `assists` | integer | Assists (player, that game). |
| `steals` | integer | Steals (player, that game). |
| `blocks` | integer | Shots blocked (player, that game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (player, that game). |
| `turnovers` | integer | Turnovers (player, that game). |
| `fouls_total` | integer | Fouls committed (player, that game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (player, that game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (player, that game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (player, that game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (player, that game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (player, that game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (player, that game). |
| `points_two_made` | integer | Two-point field goals made (player, that game). |
| `points_two_attempted` | integer | Two-point field goals attempted (player, that game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (player, that game). |
| `points_three_made` | integer | Three-point field goals made (player, that game). |
| `points_three_attempted` | integer | Three-point field goals attempted (player, that game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (player, that game). |
| `free_throws_made` | integer | Free throws made (player, that game). |
| `free_throws_attempted` | integer | Free throws attempted (player, that game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (player, that game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (player, that game). |
| `dunks` | integer | Dunks (player, that game). |
| `fouls_personal` | integer | Personal fouls (player, that game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_player_seasons` / `atriumPlayerSeasons`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `season_name` | character | Competition-season the line is for, in the site's language (Betclic ELITE - Playoffs 2025). |
| `season_year` | integer | The site's own year of that season (START year on LNB and Montenegro). |
| `season_end_year` | integer | Season END year of that season (sdv key); null when the site is unmapped. |
| `team_id` | character | Team UUID the player played for in that season. |
| `team_name` | character | Name of the team the player played for in that season. |
| `minutes_per_game` | character | Minutes per game as an ISO 8601 duration (player, that competition-season). |
| `points_per_game` | numeric | Points per game (player, that competition-season). |
| `rebounds_per_game` | numeric | Rebounds per game (player, that competition-season). |
| `rebounds_offensive_per_game` | numeric | Offensive rebounds per game (player, that competition-season). |
| `rebounds_defensive_per_game` | numeric | Defensive rebounds per game (player, that competition-season). |
| `assists_per_game` | numeric | Assists per game (player, that competition-season). |
| `steals_per_game` | numeric | Steals per game (player, that competition-season). |
| `blocks_per_game` | numeric | Blocks per game (player, that competition-season). |
| `turnovers_per_game` | numeric | Turnovers per game (player, that competition-season). |
| `fouls_personal_per_game` | numeric | Personal fouls per game (player, that competition-season). |
| `dunks_per_game` | numeric | Dunks per game (player, that competition-season). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (player, that competition-season). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_player_stats` / `atriumPlayerStats`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table; null for the competition-scoped routes (their bodies carry none). |
| `table_key` | character | Statistics table the row is from: averages, shootingstatistics, totals, ... (the set is per site). |
| `table_label` | character | The table's heading in the site's language (e.g. Moyennes). |
| `person_id` | character | Player UUID decoded from the widget link beside the name (the tables carry names only); null when the link is missing or undecodable, and always null in team and competition bodies. |
| `person_name` | character | Player name as the site prints it; null in team tables. |
| `entity_id` | character | Team UUID decoded from the widget link (team tables only; player tables name the team but carry no id). |
| `entity_name` | character | Team name as the site prints it; for player rows of a stat table it is the player's team. |
| `stat_key` | character | Statistic key as the API names it (pointsPerGame, fieldGoalsMade, ...), unchanged from header key. |
| `stat_name` | character | Short column heading the site shows for the statistic (PTS, REB), in the site's language. |
| `stat_label` | character | Longer statistic label the site shows (code in the API), in the site's language. |
| `value` | numeric | Numeric value of the statistic; null when the API sends a duration or text (see value_text). |
| `value_text` | character | Non-numeric statistic value, e.g. an ISO 8601 duration such as PT12M2S for minutes per game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_players` / `atriumPlayers`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the roster list. |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `name` | character | Player name as the site prints it. |
| `bib` | character | Jersey number, as text. |
| `entity_id` | character | Team UUID the player is rostered with that season. |
| `team_name` | character | Team name in the site's language. |
| `position_code` | character | Position code (C, PG, SF, ...), language-independent. |
| `position_name` | character | Position name in the site's language. |
| `nationality` | character | Player's nationality in the site's language (e.g. Belgique). |
| `date_of_birth` | date | Player's date of birth. |
| `age` | integer | Player's age in years when the body was generated. |
| `height` | integer | Height as an integer, centimeters presumed (unit unverified); null when the site gives none. |
| `status` | character | Player status in the site's language (Actif, Blesse). |
| `image_url` | character | URL of the Sportradar-hosted image (400 px). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_seasons` / `atriumSeasons`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID; pass it as season_id to any season-scoped wrapper. |
| `competition_id` | character | Competition UUID; pass it as competition_id to pick one of several seasons of an END year. |
| `competition_name` | character | Competition name in the site's language; the same name can appear for several years. |
| `season_name` | character | Season name in the site's language, e.g. Betclic ELITE 2025. |
| `abbreviation_local` | character | Local abbreviation of the season; null in every body seen. |
| `year` | integer | The site's own year of the season: the START year on LNB (site 12) and Montenegro (site 326), the calendar year elsewhere. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `is_default_season` | logical | True for the season the body is about (the site's default when none was asked). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_shots` / `atriumShots`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the shot among the shots of the game (not the pbp sequence). |
| `event_id` | character | Event UUID of the shot; the same event in atrium_pbp. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID of the shooter. |
| `person_name` | character | Name of the shooter. |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when the shot was made, false when missed. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; LNBP and NBL1 clamp rim attempts to 5 / 95. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_standings` / `atriumStandings`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `group` | character | Label of the table when the standings hold several groups; null for a single table. |
| `position` | integer | League table position (1 = first). |
| `entity_id` | character | Team UUID of the row. |
| `team_name` | character | Team name as the site prints it. |
| `is_current_team` | logical | True for the team the page was opened for (team context); false on a plain standings request. |
| `logo_url` | character | URL of the team logo image. |
| `wins` | integer | Games won; -1 for two teams in the 2025-26 LNB table (an administrative ranking, unverified), kept as sent (team, this table). |
| `losses` | integer | Games lost (team, this table). |
| `played` | integer | Games played (LNBP and the compact standings) (team, this table). |
| `standing_points` | integer | League table points (LNBP) (team, this table). |
| `win_percentage` | numeric | Share of games won as a 0-1 fraction (not 0-100) (team, this table). |
| `scored_for` | integer | Points scored over the season (team, this table). |
| `scored_against` | integer | Points conceded over the season (team, this table). |
| `point_difference` | integer | Point differential over the season (team, this table). |
| `result_string_home` | character | Home results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_home` | integer | Points scored in home games (team, this table). |
| `scored_against_home` | integer | Points conceded in home games (team, this table). |
| `point_difference_home` | integer | Point differential in home games (team, this table). |
| `result_string_away` | character | Away results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_away` | integer | Points scored in away games (team, this table). |
| `scored_against_away` | integer | Points conceded in away games (team, this table). |
| `point_difference_away` | integer | Point differential in away games (team, this table). |
| `streak` | integer | Length of the current run of results (the win / loss sign convention is unverified) (team, this table). |
| `streak_home` | integer | Length of the current run of home results (sign convention unverified) (team, this table). |
| `streak_away` | integer | Length of the current run of away results (sign convention unverified) (team, this table). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_standings_summary` / `atriumStandingsSummary`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `group` | character | Label of the table when the standings hold several groups; null for a single table. |
| `position` | integer | League table position (1 = first). |
| `entity_id` | character | Team UUID of the row. |
| `team_name` | character | Team name as the site prints it. |
| `is_current_team` | logical | True for the team the page was opened for (team context); false on a plain standings request. |
| `logo_url` | character | URL of the team logo image. |
| `wins` | integer | Games won; -1 for two teams in the 2025-26 LNB table (an administrative ranking, unverified), kept as sent (team, this table). |
| `losses` | integer | Games lost (team, this table). |
| `played` | integer | Games played (LNBP and the compact standings) (team, this table). |
| `standing_points` | integer | League table points (LNBP) (team, this table). |
| `win_percentage` | numeric | Share of games won as a 0-1 fraction (not 0-100) (team, this table). |
| `scored_for` | integer | Points scored over the season (team, this table). |
| `scored_against` | integer | Points conceded over the season (team, this table). |
| `point_difference` | integer | Point differential over the season (team, this table). |
| `result_string_home` | character | Home results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_home` | integer | Points scored in home games (team, this table). |
| `scored_against_home` | integer | Points conceded in home games (team, this table). |
| `point_difference_home` | integer | Point differential in home games (team, this table). |
| `result_string_away` | character | Away results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_away` | integer | Points scored in away games (team, this table). |
| `scored_against_away` | integer | Points conceded in away games (team, this table). |
| `point_difference_away` | integer | Point differential in away games (team, this table). |
| `streak` | integer | Length of the current run of results (the win / loss sign convention is unverified) (team, this table). |
| `streak_home` | integer | Length of the current run of home results (sign convention unverified) (team, this table). |
| `streak_away` | integer | Length of the current run of away results (sign convention unverified) (team, this table). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_team` / `atriumTeam`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `entity_id` | character | Team UUID, decoded from the page's tab links (the body does not echo it elsewhere). |
| `name` | character | Team name from the page banner. |
| `color` | character | Team color from the banner, hex string with its #. |
| `logo_url` | character | URL of the banner's team logo. |
| `previous_fixture_id` | character | Game UUID of the last played game shown on the team page. |
| `previous_round` | character | Round of the last played game as the site words it (e.g. 30). |
| `previous_status` | character | Status code of the last played game, e.g. CONFIRMED. |
| `previous_start_time_utc` | datetime | Start of the last played game, naive UTC datetime. |
| `previous_start_time_local` | datetime | Start of the last played game, naive venue-local datetime. |
| `previous_venue` | character | Arena of the last played game. |
| `previous_attendance` | integer | Spectators at the last played game; null when not reported. |
| `previous_home_entity_id` | character | Team UUID of the last played game's home team. |
| `previous_home_name` | character | Name of the last played game's home team. |
| `previous_home_score` | integer | Home team's points in the last played game. |
| `previous_away_entity_id` | character | Team UUID of the last played game's away team. |
| `previous_away_name` | character | Name of the last played game's away team. |
| `previous_away_score` | integer | Away team's points in the last played game. |
| `next_fixture_id` | character | Game UUID of the next scheduled game shown on the team page. |
| `next_round` | character | Round of the next scheduled game as the site words it (e.g. 30). |
| `next_status` | character | Status code of the next scheduled game, e.g. CONFIRMED. |
| `next_start_time_utc` | datetime | Start of the next scheduled game, naive UTC datetime. |
| `next_start_time_local` | datetime | Start of the next scheduled game, naive venue-local datetime. |
| `next_venue` | character | Arena of the next scheduled game. |
| `next_attendance` | integer | Spectators at the next scheduled game; null when not reported. |
| `next_home_entity_id` | character | Team UUID of the next scheduled game's home team. |
| `next_home_name` | character | Name of the next scheduled game's home team. |
| `next_home_score` | integer | Home team's points in the next scheduled game. |
| `next_away_entity_id` | character | Team UUID of the next scheduled game's away team. |
| `next_away_name` | character | Name of the next scheduled game's away team. |
| `next_away_score` | integer | Away team's points in the next scheduled game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_team_box_score` / `atriumTeamBoxScore`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID (from the fixture's isHome flag). |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (team, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (team, this game). |
| `points` | integer | Points scored (team, this game). |
| `rebounds` | integer | Total rebounds (team, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (team, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (team, this game). |
| `assists` | integer | Assists (team, this game). |
| `steals` | integer | Steals (team, this game). |
| `blocks` | integer | Shots blocked (team, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (team, this game). |
| `turnovers` | integer | Turnovers (team, this game). |
| `fouls_total` | integer | Fouls committed (team, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (team, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (team, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (team, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (team, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (team, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, this game). |
| `points_two_made` | integer | Two-point field goals made (team, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (team, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (team, this game). |
| `points_three_made` | integer | Three-point field goals made (team, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (team, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (team, this game). |
| `free_throws_made` | integer | Free throws made (team, this game). |
| `free_throws_attempted` | integer | Free throws attempted (team, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (team, this game). |
| `extra_fouls_total` | integer | Fouls committed (team, credited to the team rather than a player). |
| `extra_rebounds` | integer | Total rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_defensive` | integer | Defensive rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_offensive` | integer | Offensive rebounds (team, credited to the team rather than a player). |
| `extra_turnovers` | integer | Turnovers (team, credited to the team rather than a player). |
| `total_biggest_lead` | integer | Biggest lead of the game, in points (team, game total). |
| `total_biggest_scoring_run` | integer | Longest unanswered scoring run of the game, in points (team, game total). |
| `total_field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, game total). |
| `total_free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, game total). |
| `total_lead_changes` | integer | Number of lead changes in the game (team, game total). |
| `total_points_fast_break` | integer | Fast-break points (LNBP only) (team, game total). |
| `total_points_from_bench` | integer | Points scored by non-starters (LNBP only) (team, game total). |
| `total_points_from_turnover` | integer | Points scored off opponent turnovers (LNBP only) (team, game total). |
| `total_time_in_lead` | character | Time the team led, as an ISO 8601 duration (PT36M11S) (team, game total). |
| `total_time_in_lead_seconds` | integer | Time the team led, in whole seconds (team, game total). |
| `total_turnovers` | integer | Turnovers (team, game total). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_team_stats` / `atriumTeamStats`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table; null for the competition-scoped routes (their bodies carry none). |
| `table_key` | character | Statistics table the row is from: averages, shootingstatistics, totals, ... (the set is per site). |
| `table_label` | character | The table's heading in the site's language (e.g. Moyennes). |
| `person_id` | character | Player UUID decoded from the widget link beside the name (the tables carry names only); null when the link is missing or undecodable, and always null in team and competition bodies. |
| `person_name` | character | Player name as the site prints it; null in team tables. |
| `entity_id` | character | Team UUID decoded from the widget link (team tables only; player tables name the team but carry no id). |
| `entity_name` | character | Team name as the site prints it; for player rows of a stat table it is the player's team. |
| `stat_key` | character | Statistic key as the API names it (pointsPerGame, fieldGoalsMade, ...), unchanged from header key. |
| `stat_name` | character | Short column heading the site shows for the statistic (PTS, REB), in the site's language. |
| `stat_label` | character | Longer statistic label the site shows (code in the API), in the site's language. |
| `value` | numeric | Numeric value of the statistic; null when the API sends a duration or text (see value_text). |
| `value_text` | character | Non-numeric statistic value, e.g. an ISO 8601 duration such as PT12M2S for minutes per game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `atrium_teams` / `atriumTeams`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the team list. |
| `entity_id` | character | Team UUID (entity): one id per club across seasons, shared by every site that shows the team. |
| `name` | character | Team name in the site's language. |
| `image_url` | character | URL of the Sportradar-hosted image (400 px). |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — Sportradar Atrium embed API

Flat (non-ESPN) wrappers for [Sportradar Atrium embed API](https://embed-api.eui.connect.sportradar.com). Host: `https://embed-api.eui.connect.sportradar.com/v1/embed`. Each method is exposed under BOTH its snake_case name `atrium_comps_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.atrium`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `lmb_pbp` / `lmbPbp` | `https://embed-api.eui.connect.sportradar.com/v1/embed/13/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_pbp` | — |
| `lmb_player_box` / `lmbPlayerBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/13/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_box_score` | — |
| `lmb_schedule` / `lmbSchedule` | `https://embed-api.eui.connect.sportradar.com/v1/embed/13/fixtures` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_fixtures` | — |
| `lmb_seasons` / `lmbSeasons` | `https://embed-api.eui.connect.sportradar.com/v1/embed/13/fixtures` | — | `locale` | `parse_atrium_seasons` | — |
| `lmb_shots` / `lmbShots` | `https://embed-api.eui.connect.sportradar.com/v1/embed/13/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_shots` | — |
| `lmb_standings` / `lmbStandings` | `https://embed-api.eui.connect.sportradar.com/v1/embed/13/standings` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_standings` | — |
| `lmb_team_box` / `lmbTeamBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/13/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_team_box_score` | — |
| `lmb_teams` / `lmbTeams` | `https://embed-api.eui.connect.sportradar.com/v1/embed/13/entities` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_teams` | — |
| `lnb_pbp` / `lnbPbp` | `https://embed-api.eui.connect.sportradar.com/v1/embed/12/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_pbp` | — |
| `lnb_player_box` / `lnbPlayerBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/12/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_box_score` | — |
| `lnb_schedule` / `lnbSchedule` | `https://embed-api.eui.connect.sportradar.com/v1/embed/12/fixtures` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_fixtures` | — |
| `lnb_seasons` / `lnbSeasons` | `https://embed-api.eui.connect.sportradar.com/v1/embed/12/fixtures` | — | `locale` | `parse_atrium_seasons` | — |
| `lnb_shots` / `lnbShots` | `https://embed-api.eui.connect.sportradar.com/v1/embed/12/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_shots` | — |
| `lnb_standings` / `lnbStandings` | `https://embed-api.eui.connect.sportradar.com/v1/embed/12/standings` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_standings` | — |
| `lnb_team_box` / `lnbTeamBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/12/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_team_box_score` | — |
| `lnb_teams` / `lnbTeams` | `https://embed-api.eui.connect.sportradar.com/v1/embed/12/entities` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_teams` | — |
| `lnbp_pbp` / `lnbpPbp` | `https://embed-api.eui.connect.sportradar.com/v1/embed/14/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_pbp` | — |
| `lnbp_player_box` / `lnbpPlayerBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/14/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_box_score` | — |
| `lnbp_schedule` / `lnbpSchedule` | `https://embed-api.eui.connect.sportradar.com/v1/embed/14/fixtures` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_fixtures` | — |
| `lnbp_seasons` / `lnbpSeasons` | `https://embed-api.eui.connect.sportradar.com/v1/embed/14/fixtures` | — | `locale` | `parse_atrium_seasons` | — |
| `lnbp_shots` / `lnbpShots` | `https://embed-api.eui.connect.sportradar.com/v1/embed/14/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_shots` | — |
| `lnbp_standings` / `lnbpStandings` | `https://embed-api.eui.connect.sportradar.com/v1/embed/14/standings` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_standings` | — |
| `lnbp_team_box` / `lnbpTeamBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/14/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_team_box_score` | — |
| `lnbp_teams` / `lnbpTeams` | `https://embed-api.eui.connect.sportradar.com/v1/embed/14/entities` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_teams` | — |
| `lpb_pbp` / `lpbPbp` | `https://embed-api.eui.connect.sportradar.com/v1/embed/22/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_pbp` | — |
| `lpb_player_box` / `lpbPlayerBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/22/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_box_score` | — |
| `lpb_schedule` / `lpbSchedule` | `https://embed-api.eui.connect.sportradar.com/v1/embed/22/fixtures` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_fixtures` | — |
| `lpb_seasons` / `lpbSeasons` | `https://embed-api.eui.connect.sportradar.com/v1/embed/22/fixtures` | — | `locale` | `parse_atrium_seasons` | — |
| `lpb_shots` / `lpbShots` | `https://embed-api.eui.connect.sportradar.com/v1/embed/22/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_shots` | — |
| `lpb_standings` / `lpbStandings` | `https://embed-api.eui.connect.sportradar.com/v1/embed/22/standings` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_standings` | — |
| `lpb_team_box` / `lpbTeamBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/22/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_team_box_score` | — |
| `lpb_teams` / `lpbTeams` | `https://embed-api.eui.connect.sportradar.com/v1/embed/22/entities` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_teams` | — |
| `nbl1_pbp` / `nbl1Pbp` | `https://embed-api.eui.connect.sportradar.com/v1/embed/3/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_pbp` | — |
| `nbl1_player_box` / `nbl1PlayerBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/3/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_box_score` | — |
| `nbl1_schedule` / `nbl1Schedule` | `https://embed-api.eui.connect.sportradar.com/v1/embed/3/fixtures` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_fixtures` | — |
| `nbl1_seasons` / `nbl1Seasons` | `https://embed-api.eui.connect.sportradar.com/v1/embed/3/fixtures` | — | `locale` | `parse_atrium_seasons` | — |
| `nbl1_shots` / `nbl1Shots` | `https://embed-api.eui.connect.sportradar.com/v1/embed/3/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_shots` | — |
| `nbl1_standings` / `nbl1Standings` | `https://embed-api.eui.connect.sportradar.com/v1/embed/3/standings` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_standings` | — |
| `nbl1_team_box` / `nbl1TeamBox` | `https://embed-api.eui.connect.sportradar.com/v1/embed/3/fixture_detail` | — | `fixture_id`, `locale` | `parse_atrium_team_box_score` | — |
| `nbl1_teams` / `nbl1Teams` | `https://embed-api.eui.connect.sportradar.com/v1/embed/3/entities` | — | `season`, `season_id`, `competition_id`, `locale` | `parse_atrium_teams` | — |

### Returns — `lmb_pbp` / `lmbPbp`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the event in the game (periods in order, events chronological). |
| `event_id` | character | Event UUID, shared with the same event in atrium_shots. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID; null for team events (time-outs, team rebounds). |
| `person_name` | character | Player the event is credited to; null for team events (time-outs, team rebounds). |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when a shot or free throw was made, false when missed; null for other events. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; null for non-shots. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified; null for non-shots. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lmb_player_box` / `lmbPlayerBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID the player is rostered with for this game. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `person_name` | character | Player name as the site prints it (upper case on LNBP and NBL1). |
| `bib` | character | Jersey number the player wears, as text. |
| `position` | character | Position code on the roster (LNB, e.g. PG); null on LNBP. |
| `starter` | logical | True when the player started the game. |
| `active` | logical | True when the player is on the court in a live game. |
| `participated` | logical | True when the player entered the game; false rows have null statistics. |
| `did_not_play_reason` | character | Reason the player did not play; null in every body seen. |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (player, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (player, this game). |
| `points` | integer | Points scored (player, this game). |
| `rebounds` | integer | Total rebounds (player, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (player, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (player, this game). |
| `assists` | integer | Assists (player, this game). |
| `steals` | integer | Steals (player, this game). |
| `blocks` | integer | Shots blocked (player, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (player, this game). |
| `turnovers` | integer | Turnovers (player, this game). |
| `fouls_total` | integer | Fouls committed (player, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (player, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (player, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (player, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (player, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (player, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (player, this game). |
| `points_two_made` | integer | Two-point field goals made (player, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (player, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (player, this game). |
| `points_three_made` | integer | Three-point field goals made (player, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (player, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (player, this game). |
| `free_throws_made` | integer | Free throws made (player, this game). |
| `free_throws_attempted` | integer | Free throws attempted (player, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (player, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (player, this game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lmb_schedule` / `lmbSchedule`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID the page is about (the site's default season when none was asked). |
| `competition_id` | character | Competition UUID of the season. |
| `competition_name` | character | Competition name in the site's language, e.g. Betclic ELITE or LIGA CALIENTE.MX LNBP. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `fixture_type` | character | Kind of game as sent: REGULAR, PLAYOFF, ... (the set is open). |
| `name` | character | Fixture name as the site prints it (e.g. Paris - Lyon-Villeurbanne); null on LNBP. |
| `round` | character | Round of the game as the site words it, e.g. Journee: 30. |
| `round_code` | character | Round code; null in every body seen. |
| `pool` | character | Pool the game belongs to; null when the competition has none. |
| `series` | character | Playoff series the game belongs to as sent (JSON text when an object); null outside a series. |
| `stage_code` | character | Opaque 30-hex stage code of the game; null in every body seen. |
| `status` | character | Status code of the game, e.g. CONFIRMED (final), as sent. |
| `status_label` | character | Status of the game as the site words it in its own language (e.g. Termine, Final). |
| `start_time_utc` | datetime | Scheduled start, naive datetime in UTC (the API sends no offset). |
| `start_time_local` | datetime | Scheduled start, naive datetime in the venue's local time (timezone gives the zone; no offset sent). |
| `timezone` | character | IANA time zone of the venue (e.g. Europe/Paris, Mexico/General) that start_time_local is in. |
| `times_unconfirmed` | logical | True while the start time is not final. |
| `venue` | character | Name of the arena where the game is played. |
| `venue_id` | character | Venue UUID; joins no other route. |
| `attendance` | integer | Spectators at the game; null when not reported. |
| `home_entity_id` | character | Team UUID of the home team. |
| `home_code` | character | Short code of the home team (e.g. PAB). |
| `home_name` | character | Name of the home team. |
| `home_score` | integer | Points scored by the home team (the API sends a string; Int64 here). |
| `home_result_place` | integer | Result place of the home team: 1 for the winner, 2 for the loser. |
| `home_result_status` | character | Result status of the home team's score, e.g. CONFIRMED. |
| `home_draw` | logical | True when the game ended level for the home team. |
| `home_shootout_attempts` | character | Shootout attempts of the home team as sent (an empty string becomes null). |
| `home_secondary_score` | character | Secondary score of the home team (unused in the samples; shown as text). |
| `away_entity_id` | character | Team UUID of the away team. |
| `away_code` | character | Short code of the away team (e.g. PAB). |
| `away_name` | character | Name of the away team. |
| `away_score` | integer | Points scored by the away team (the API sends a string; Int64 here). |
| `away_result_place` | integer | Result place of the away team: 1 for the winner, 2 for the loser. |
| `away_result_status` | character | Result status of the away team's score, e.g. CONFIRMED. |
| `away_draw` | logical | True when the game ended level for the away team. |
| `away_shootout_attempts` | character | Shootout attempts of the away team as sent (an empty string becomes null). |
| `away_secondary_score` | character | Secondary score of the away team (unused in the samples; shown as text). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lmb_seasons` / `lmbSeasons`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID; pass it as season_id to any season-scoped wrapper. |
| `competition_id` | character | Competition UUID; pass it as competition_id to pick one of several seasons of an END year. |
| `competition_name` | character | Competition name in the site's language; the same name can appear for several years. |
| `season_name` | character | Season name in the site's language, e.g. Betclic ELITE 2025. |
| `abbreviation_local` | character | Local abbreviation of the season; null in every body seen. |
| `year` | integer | The site's own year of the season: the START year on LNB (site 12) and Montenegro (site 326), the calendar year elsewhere. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `is_default_season` | logical | True for the season the body is about (the site's default when none was asked). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lmb_shots` / `lmbShots`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the shot among the shots of the game (not the pbp sequence). |
| `event_id` | character | Event UUID of the shot; the same event in atrium_pbp. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID of the shooter. |
| `person_name` | character | Name of the shooter. |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when the shot was made, false when missed. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; LNBP and NBL1 clamp rim attempts to 5 / 95. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lmb_standings` / `lmbStandings`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `group` | character | Label of the table when the standings hold several groups; null for a single table. |
| `position` | integer | League table position (1 = first). |
| `entity_id` | character | Team UUID of the row. |
| `team_name` | character | Team name as the site prints it. |
| `is_current_team` | logical | True for the team the page was opened for (team context); false on a plain standings request. |
| `logo_url` | character | URL of the team logo image. |
| `wins` | integer | Games won; -1 for two teams in the 2025-26 LNB table (an administrative ranking, unverified), kept as sent (team, this table). |
| `losses` | integer | Games lost (team, this table). |
| `played` | integer | Games played (LNBP and the compact standings) (team, this table). |
| `standing_points` | integer | League table points (LNBP) (team, this table). |
| `win_percentage` | numeric | Share of games won as a 0-1 fraction (not 0-100) (team, this table). |
| `scored_for` | integer | Points scored over the season (team, this table). |
| `scored_against` | integer | Points conceded over the season (team, this table). |
| `point_difference` | integer | Point differential over the season (team, this table). |
| `result_string_home` | character | Home results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_home` | integer | Points scored in home games (team, this table). |
| `scored_against_home` | integer | Points conceded in home games (team, this table). |
| `point_difference_home` | integer | Point differential in home games (team, this table). |
| `result_string_away` | character | Away results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_away` | integer | Points scored in away games (team, this table). |
| `scored_against_away` | integer | Points conceded in away games (team, this table). |
| `point_difference_away` | integer | Point differential in away games (team, this table). |
| `streak` | integer | Length of the current run of results (the win / loss sign convention is unverified) (team, this table). |
| `streak_home` | integer | Length of the current run of home results (sign convention unverified) (team, this table). |
| `streak_away` | integer | Length of the current run of away results (sign convention unverified) (team, this table). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lmb_team_box` / `lmbTeamBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID (from the fixture's isHome flag). |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (team, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (team, this game). |
| `points` | integer | Points scored (team, this game). |
| `rebounds` | integer | Total rebounds (team, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (team, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (team, this game). |
| `assists` | integer | Assists (team, this game). |
| `steals` | integer | Steals (team, this game). |
| `blocks` | integer | Shots blocked (team, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (team, this game). |
| `turnovers` | integer | Turnovers (team, this game). |
| `fouls_total` | integer | Fouls committed (team, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (team, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (team, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (team, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (team, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (team, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, this game). |
| `points_two_made` | integer | Two-point field goals made (team, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (team, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (team, this game). |
| `points_three_made` | integer | Three-point field goals made (team, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (team, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (team, this game). |
| `free_throws_made` | integer | Free throws made (team, this game). |
| `free_throws_attempted` | integer | Free throws attempted (team, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (team, this game). |
| `extra_fouls_total` | integer | Fouls committed (team, credited to the team rather than a player). |
| `extra_rebounds` | integer | Total rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_defensive` | integer | Defensive rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_offensive` | integer | Offensive rebounds (team, credited to the team rather than a player). |
| `extra_turnovers` | integer | Turnovers (team, credited to the team rather than a player). |
| `total_biggest_lead` | integer | Biggest lead of the game, in points (team, game total). |
| `total_biggest_scoring_run` | integer | Longest unanswered scoring run of the game, in points (team, game total). |
| `total_field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, game total). |
| `total_free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, game total). |
| `total_lead_changes` | integer | Number of lead changes in the game (team, game total). |
| `total_points_fast_break` | integer | Fast-break points (LNBP only) (team, game total). |
| `total_points_from_bench` | integer | Points scored by non-starters (LNBP only) (team, game total). |
| `total_points_from_turnover` | integer | Points scored off opponent turnovers (LNBP only) (team, game total). |
| `total_time_in_lead` | character | Time the team led, as an ISO 8601 duration (PT36M11S) (team, game total). |
| `total_time_in_lead_seconds` | integer | Time the team led, in whole seconds (team, game total). |
| `total_turnovers` | integer | Turnovers (team, game total). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lmb_teams` / `lmbTeams`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the team list. |
| `entity_id` | character | Team UUID (entity): one id per club across seasons, shared by every site that shows the team. |
| `name` | character | Team name in the site's language. |
| `image_url` | character | URL of the Sportradar-hosted image (400 px). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnb_pbp` / `lnbPbp`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the event in the game (periods in order, events chronological). |
| `event_id` | character | Event UUID, shared with the same event in atrium_shots. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID; null for team events (time-outs, team rebounds). |
| `person_name` | character | Player the event is credited to; null for team events (time-outs, team rebounds). |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when a shot or free throw was made, false when missed; null for other events. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; null for non-shots. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified; null for non-shots. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnb_player_box` / `lnbPlayerBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID the player is rostered with for this game. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `person_name` | character | Player name as the site prints it (upper case on LNBP and NBL1). |
| `bib` | character | Jersey number the player wears, as text. |
| `position` | character | Position code on the roster (LNB, e.g. PG); null on LNBP. |
| `starter` | logical | True when the player started the game. |
| `active` | logical | True when the player is on the court in a live game. |
| `participated` | logical | True when the player entered the game; false rows have null statistics. |
| `did_not_play_reason` | character | Reason the player did not play; null in every body seen. |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (player, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (player, this game). |
| `points` | integer | Points scored (player, this game). |
| `rebounds` | integer | Total rebounds (player, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (player, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (player, this game). |
| `assists` | integer | Assists (player, this game). |
| `steals` | integer | Steals (player, this game). |
| `blocks` | integer | Shots blocked (player, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (player, this game). |
| `turnovers` | integer | Turnovers (player, this game). |
| `fouls_total` | integer | Fouls committed (player, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (player, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (player, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (player, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (player, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (player, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (player, this game). |
| `points_two_made` | integer | Two-point field goals made (player, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (player, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (player, this game). |
| `points_three_made` | integer | Three-point field goals made (player, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (player, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (player, this game). |
| `free_throws_made` | integer | Free throws made (player, this game). |
| `free_throws_attempted` | integer | Free throws attempted (player, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (player, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (player, this game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnb_schedule` / `lnbSchedule`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID the page is about (the site's default season when none was asked). |
| `competition_id` | character | Competition UUID of the season. |
| `competition_name` | character | Competition name in the site's language, e.g. Betclic ELITE or LIGA CALIENTE.MX LNBP. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `fixture_type` | character | Kind of game as sent: REGULAR, PLAYOFF, ... (the set is open). |
| `name` | character | Fixture name as the site prints it (e.g. Paris - Lyon-Villeurbanne); null on LNBP. |
| `round` | character | Round of the game as the site words it, e.g. Journee: 30. |
| `round_code` | character | Round code; null in every body seen. |
| `pool` | character | Pool the game belongs to; null when the competition has none. |
| `series` | character | Playoff series the game belongs to as sent (JSON text when an object); null outside a series. |
| `stage_code` | character | Opaque 30-hex stage code of the game; null in every body seen. |
| `status` | character | Status code of the game, e.g. CONFIRMED (final), as sent. |
| `status_label` | character | Status of the game as the site words it in its own language (e.g. Termine, Final). |
| `start_time_utc` | datetime | Scheduled start, naive datetime in UTC (the API sends no offset). |
| `start_time_local` | datetime | Scheduled start, naive datetime in the venue's local time (timezone gives the zone; no offset sent). |
| `timezone` | character | IANA time zone of the venue (e.g. Europe/Paris, Mexico/General) that start_time_local is in. |
| `times_unconfirmed` | logical | True while the start time is not final. |
| `venue` | character | Name of the arena where the game is played. |
| `venue_id` | character | Venue UUID; joins no other route. |
| `attendance` | integer | Spectators at the game; null when not reported. |
| `home_entity_id` | character | Team UUID of the home team. |
| `home_code` | character | Short code of the home team (e.g. PAB). |
| `home_name` | character | Name of the home team. |
| `home_score` | integer | Points scored by the home team (the API sends a string; Int64 here). |
| `home_result_place` | integer | Result place of the home team: 1 for the winner, 2 for the loser. |
| `home_result_status` | character | Result status of the home team's score, e.g. CONFIRMED. |
| `home_draw` | logical | True when the game ended level for the home team. |
| `home_shootout_attempts` | character | Shootout attempts of the home team as sent (an empty string becomes null). |
| `home_secondary_score` | character | Secondary score of the home team (unused in the samples; shown as text). |
| `away_entity_id` | character | Team UUID of the away team. |
| `away_code` | character | Short code of the away team (e.g. PAB). |
| `away_name` | character | Name of the away team. |
| `away_score` | integer | Points scored by the away team (the API sends a string; Int64 here). |
| `away_result_place` | integer | Result place of the away team: 1 for the winner, 2 for the loser. |
| `away_result_status` | character | Result status of the away team's score, e.g. CONFIRMED. |
| `away_draw` | logical | True when the game ended level for the away team. |
| `away_shootout_attempts` | character | Shootout attempts of the away team as sent (an empty string becomes null). |
| `away_secondary_score` | character | Secondary score of the away team (unused in the samples; shown as text). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnb_seasons` / `lnbSeasons`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID; pass it as season_id to any season-scoped wrapper. |
| `competition_id` | character | Competition UUID; pass it as competition_id to pick one of several seasons of an END year. |
| `competition_name` | character | Competition name in the site's language; the same name can appear for several years. |
| `season_name` | character | Season name in the site's language, e.g. Betclic ELITE 2025. |
| `abbreviation_local` | character | Local abbreviation of the season; null in every body seen. |
| `year` | integer | The site's own year of the season: the START year on LNB (site 12) and Montenegro (site 326), the calendar year elsewhere. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `is_default_season` | logical | True for the season the body is about (the site's default when none was asked). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnb_shots` / `lnbShots`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the shot among the shots of the game (not the pbp sequence). |
| `event_id` | character | Event UUID of the shot; the same event in atrium_pbp. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID of the shooter. |
| `person_name` | character | Name of the shooter. |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when the shot was made, false when missed. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; LNBP and NBL1 clamp rim attempts to 5 / 95. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnb_standings` / `lnbStandings`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `group` | character | Label of the table when the standings hold several groups; null for a single table. |
| `position` | integer | League table position (1 = first). |
| `entity_id` | character | Team UUID of the row. |
| `team_name` | character | Team name as the site prints it. |
| `is_current_team` | logical | True for the team the page was opened for (team context); false on a plain standings request. |
| `logo_url` | character | URL of the team logo image. |
| `wins` | integer | Games won; -1 for two teams in the 2025-26 LNB table (an administrative ranking, unverified), kept as sent (team, this table). |
| `losses` | integer | Games lost (team, this table). |
| `played` | integer | Games played (LNBP and the compact standings) (team, this table). |
| `standing_points` | integer | League table points (LNBP) (team, this table). |
| `win_percentage` | numeric | Share of games won as a 0-1 fraction (not 0-100) (team, this table). |
| `scored_for` | integer | Points scored over the season (team, this table). |
| `scored_against` | integer | Points conceded over the season (team, this table). |
| `point_difference` | integer | Point differential over the season (team, this table). |
| `result_string_home` | character | Home results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_home` | integer | Points scored in home games (team, this table). |
| `scored_against_home` | integer | Points conceded in home games (team, this table). |
| `point_difference_home` | integer | Point differential in home games (team, this table). |
| `result_string_away` | character | Away results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_away` | integer | Points scored in away games (team, this table). |
| `scored_against_away` | integer | Points conceded in away games (team, this table). |
| `point_difference_away` | integer | Point differential in away games (team, this table). |
| `streak` | integer | Length of the current run of results (the win / loss sign convention is unverified) (team, this table). |
| `streak_home` | integer | Length of the current run of home results (sign convention unverified) (team, this table). |
| `streak_away` | integer | Length of the current run of away results (sign convention unverified) (team, this table). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnb_team_box` / `lnbTeamBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID (from the fixture's isHome flag). |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (team, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (team, this game). |
| `points` | integer | Points scored (team, this game). |
| `rebounds` | integer | Total rebounds (team, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (team, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (team, this game). |
| `assists` | integer | Assists (team, this game). |
| `steals` | integer | Steals (team, this game). |
| `blocks` | integer | Shots blocked (team, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (team, this game). |
| `turnovers` | integer | Turnovers (team, this game). |
| `fouls_total` | integer | Fouls committed (team, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (team, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (team, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (team, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (team, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (team, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, this game). |
| `points_two_made` | integer | Two-point field goals made (team, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (team, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (team, this game). |
| `points_three_made` | integer | Three-point field goals made (team, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (team, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (team, this game). |
| `free_throws_made` | integer | Free throws made (team, this game). |
| `free_throws_attempted` | integer | Free throws attempted (team, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (team, this game). |
| `extra_fouls_total` | integer | Fouls committed (team, credited to the team rather than a player). |
| `extra_rebounds` | integer | Total rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_defensive` | integer | Defensive rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_offensive` | integer | Offensive rebounds (team, credited to the team rather than a player). |
| `extra_turnovers` | integer | Turnovers (team, credited to the team rather than a player). |
| `total_biggest_lead` | integer | Biggest lead of the game, in points (team, game total). |
| `total_biggest_scoring_run` | integer | Longest unanswered scoring run of the game, in points (team, game total). |
| `total_field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, game total). |
| `total_free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, game total). |
| `total_lead_changes` | integer | Number of lead changes in the game (team, game total). |
| `total_points_fast_break` | integer | Fast-break points (LNBP only) (team, game total). |
| `total_points_from_bench` | integer | Points scored by non-starters (LNBP only) (team, game total). |
| `total_points_from_turnover` | integer | Points scored off opponent turnovers (LNBP only) (team, game total). |
| `total_time_in_lead` | character | Time the team led, as an ISO 8601 duration (PT36M11S) (team, game total). |
| `total_time_in_lead_seconds` | integer | Time the team led, in whole seconds (team, game total). |
| `total_turnovers` | integer | Turnovers (team, game total). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnb_teams` / `lnbTeams`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the team list. |
| `entity_id` | character | Team UUID (entity): one id per club across seasons, shared by every site that shows the team. |
| `name` | character | Team name in the site's language. |
| `image_url` | character | URL of the Sportradar-hosted image (400 px). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbp_pbp` / `lnbpPbp`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the event in the game (periods in order, events chronological). |
| `event_id` | character | Event UUID, shared with the same event in atrium_shots. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID; null for team events (time-outs, team rebounds). |
| `person_name` | character | Player the event is credited to; null for team events (time-outs, team rebounds). |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when a shot or free throw was made, false when missed; null for other events. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; null for non-shots. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified; null for non-shots. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbp_player_box` / `lnbpPlayerBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID the player is rostered with for this game. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `person_name` | character | Player name as the site prints it (upper case on LNBP and NBL1). |
| `bib` | character | Jersey number the player wears, as text. |
| `position` | character | Position code on the roster (LNB, e.g. PG); null on LNBP. |
| `starter` | logical | True when the player started the game. |
| `active` | logical | True when the player is on the court in a live game. |
| `participated` | logical | True when the player entered the game; false rows have null statistics. |
| `did_not_play_reason` | character | Reason the player did not play; null in every body seen. |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (player, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (player, this game). |
| `points` | integer | Points scored (player, this game). |
| `rebounds` | integer | Total rebounds (player, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (player, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (player, this game). |
| `assists` | integer | Assists (player, this game). |
| `steals` | integer | Steals (player, this game). |
| `blocks` | integer | Shots blocked (player, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (player, this game). |
| `turnovers` | integer | Turnovers (player, this game). |
| `fouls_total` | integer | Fouls committed (player, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (player, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (player, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (player, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (player, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (player, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (player, this game). |
| `points_two_made` | integer | Two-point field goals made (player, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (player, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (player, this game). |
| `points_three_made` | integer | Three-point field goals made (player, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (player, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (player, this game). |
| `free_throws_made` | integer | Free throws made (player, this game). |
| `free_throws_attempted` | integer | Free throws attempted (player, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (player, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (player, this game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbp_schedule` / `lnbpSchedule`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID the page is about (the site's default season when none was asked). |
| `competition_id` | character | Competition UUID of the season. |
| `competition_name` | character | Competition name in the site's language, e.g. Betclic ELITE or LIGA CALIENTE.MX LNBP. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `fixture_type` | character | Kind of game as sent: REGULAR, PLAYOFF, ... (the set is open). |
| `name` | character | Fixture name as the site prints it (e.g. Paris - Lyon-Villeurbanne); null on LNBP. |
| `round` | character | Round of the game as the site words it, e.g. Journee: 30. |
| `round_code` | character | Round code; null in every body seen. |
| `pool` | character | Pool the game belongs to; null when the competition has none. |
| `series` | character | Playoff series the game belongs to as sent (JSON text when an object); null outside a series. |
| `stage_code` | character | Opaque 30-hex stage code of the game; null in every body seen. |
| `status` | character | Status code of the game, e.g. CONFIRMED (final), as sent. |
| `status_label` | character | Status of the game as the site words it in its own language (e.g. Termine, Final). |
| `start_time_utc` | datetime | Scheduled start, naive datetime in UTC (the API sends no offset). |
| `start_time_local` | datetime | Scheduled start, naive datetime in the venue's local time (timezone gives the zone; no offset sent). |
| `timezone` | character | IANA time zone of the venue (e.g. Europe/Paris, Mexico/General) that start_time_local is in. |
| `times_unconfirmed` | logical | True while the start time is not final. |
| `venue` | character | Name of the arena where the game is played. |
| `venue_id` | character | Venue UUID; joins no other route. |
| `attendance` | integer | Spectators at the game; null when not reported. |
| `home_entity_id` | character | Team UUID of the home team. |
| `home_code` | character | Short code of the home team (e.g. PAB). |
| `home_name` | character | Name of the home team. |
| `home_score` | integer | Points scored by the home team (the API sends a string; Int64 here). |
| `home_result_place` | integer | Result place of the home team: 1 for the winner, 2 for the loser. |
| `home_result_status` | character | Result status of the home team's score, e.g. CONFIRMED. |
| `home_draw` | logical | True when the game ended level for the home team. |
| `home_shootout_attempts` | character | Shootout attempts of the home team as sent (an empty string becomes null). |
| `home_secondary_score` | character | Secondary score of the home team (unused in the samples; shown as text). |
| `away_entity_id` | character | Team UUID of the away team. |
| `away_code` | character | Short code of the away team (e.g. PAB). |
| `away_name` | character | Name of the away team. |
| `away_score` | integer | Points scored by the away team (the API sends a string; Int64 here). |
| `away_result_place` | integer | Result place of the away team: 1 for the winner, 2 for the loser. |
| `away_result_status` | character | Result status of the away team's score, e.g. CONFIRMED. |
| `away_draw` | logical | True when the game ended level for the away team. |
| `away_shootout_attempts` | character | Shootout attempts of the away team as sent (an empty string becomes null). |
| `away_secondary_score` | character | Secondary score of the away team (unused in the samples; shown as text). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbp_seasons` / `lnbpSeasons`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID; pass it as season_id to any season-scoped wrapper. |
| `competition_id` | character | Competition UUID; pass it as competition_id to pick one of several seasons of an END year. |
| `competition_name` | character | Competition name in the site's language; the same name can appear for several years. |
| `season_name` | character | Season name in the site's language, e.g. Betclic ELITE 2025. |
| `abbreviation_local` | character | Local abbreviation of the season; null in every body seen. |
| `year` | integer | The site's own year of the season: the START year on LNB (site 12) and Montenegro (site 326), the calendar year elsewhere. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `is_default_season` | logical | True for the season the body is about (the site's default when none was asked). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbp_shots` / `lnbpShots`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the shot among the shots of the game (not the pbp sequence). |
| `event_id` | character | Event UUID of the shot; the same event in atrium_pbp. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID of the shooter. |
| `person_name` | character | Name of the shooter. |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when the shot was made, false when missed. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; LNBP and NBL1 clamp rim attempts to 5 / 95. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbp_standings` / `lnbpStandings`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `group` | character | Label of the table when the standings hold several groups; null for a single table. |
| `position` | integer | League table position (1 = first). |
| `entity_id` | character | Team UUID of the row. |
| `team_name` | character | Team name as the site prints it. |
| `is_current_team` | logical | True for the team the page was opened for (team context); false on a plain standings request. |
| `logo_url` | character | URL of the team logo image. |
| `wins` | integer | Games won; -1 for two teams in the 2025-26 LNB table (an administrative ranking, unverified), kept as sent (team, this table). |
| `losses` | integer | Games lost (team, this table). |
| `played` | integer | Games played (LNBP and the compact standings) (team, this table). |
| `standing_points` | integer | League table points (LNBP) (team, this table). |
| `win_percentage` | numeric | Share of games won as a 0-1 fraction (not 0-100) (team, this table). |
| `scored_for` | integer | Points scored over the season (team, this table). |
| `scored_against` | integer | Points conceded over the season (team, this table). |
| `point_difference` | integer | Point differential over the season (team, this table). |
| `result_string_home` | character | Home results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_home` | integer | Points scored in home games (team, this table). |
| `scored_against_home` | integer | Points conceded in home games (team, this table). |
| `point_difference_home` | integer | Point differential in home games (team, this table). |
| `result_string_away` | character | Away results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_away` | integer | Points scored in away games (team, this table). |
| `scored_against_away` | integer | Points conceded in away games (team, this table). |
| `point_difference_away` | integer | Point differential in away games (team, this table). |
| `streak` | integer | Length of the current run of results (the win / loss sign convention is unverified) (team, this table). |
| `streak_home` | integer | Length of the current run of home results (sign convention unverified) (team, this table). |
| `streak_away` | integer | Length of the current run of away results (sign convention unverified) (team, this table). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbp_team_box` / `lnbpTeamBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID (from the fixture's isHome flag). |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (team, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (team, this game). |
| `points` | integer | Points scored (team, this game). |
| `rebounds` | integer | Total rebounds (team, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (team, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (team, this game). |
| `assists` | integer | Assists (team, this game). |
| `steals` | integer | Steals (team, this game). |
| `blocks` | integer | Shots blocked (team, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (team, this game). |
| `turnovers` | integer | Turnovers (team, this game). |
| `fouls_total` | integer | Fouls committed (team, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (team, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (team, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (team, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (team, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (team, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, this game). |
| `points_two_made` | integer | Two-point field goals made (team, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (team, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (team, this game). |
| `points_three_made` | integer | Three-point field goals made (team, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (team, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (team, this game). |
| `free_throws_made` | integer | Free throws made (team, this game). |
| `free_throws_attempted` | integer | Free throws attempted (team, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (team, this game). |
| `extra_fouls_total` | integer | Fouls committed (team, credited to the team rather than a player). |
| `extra_rebounds` | integer | Total rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_defensive` | integer | Defensive rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_offensive` | integer | Offensive rebounds (team, credited to the team rather than a player). |
| `extra_turnovers` | integer | Turnovers (team, credited to the team rather than a player). |
| `total_biggest_lead` | integer | Biggest lead of the game, in points (team, game total). |
| `total_biggest_scoring_run` | integer | Longest unanswered scoring run of the game, in points (team, game total). |
| `total_field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, game total). |
| `total_free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, game total). |
| `total_lead_changes` | integer | Number of lead changes in the game (team, game total). |
| `total_points_fast_break` | integer | Fast-break points (LNBP only) (team, game total). |
| `total_points_from_bench` | integer | Points scored by non-starters (LNBP only) (team, game total). |
| `total_points_from_turnover` | integer | Points scored off opponent turnovers (LNBP only) (team, game total). |
| `total_time_in_lead` | character | Time the team led, as an ISO 8601 duration (PT36M11S) (team, game total). |
| `total_time_in_lead_seconds` | integer | Time the team led, in whole seconds (team, game total). |
| `total_turnovers` | integer | Turnovers (team, game total). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbp_teams` / `lnbpTeams`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the team list. |
| `entity_id` | character | Team UUID (entity): one id per club across seasons, shared by every site that shows the team. |
| `name` | character | Team name in the site's language. |
| `image_url` | character | URL of the Sportradar-hosted image (400 px). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpb_pbp` / `lpbPbp`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the event in the game (periods in order, events chronological). |
| `event_id` | character | Event UUID, shared with the same event in atrium_shots. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID; null for team events (time-outs, team rebounds). |
| `person_name` | character | Player the event is credited to; null for team events (time-outs, team rebounds). |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when a shot or free throw was made, false when missed; null for other events. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; null for non-shots. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified; null for non-shots. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpb_player_box` / `lpbPlayerBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID the player is rostered with for this game. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `person_name` | character | Player name as the site prints it (upper case on LNBP and NBL1). |
| `bib` | character | Jersey number the player wears, as text. |
| `position` | character | Position code on the roster (LNB, e.g. PG); null on LNBP. |
| `starter` | logical | True when the player started the game. |
| `active` | logical | True when the player is on the court in a live game. |
| `participated` | logical | True when the player entered the game; false rows have null statistics. |
| `did_not_play_reason` | character | Reason the player did not play; null in every body seen. |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (player, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (player, this game). |
| `points` | integer | Points scored (player, this game). |
| `rebounds` | integer | Total rebounds (player, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (player, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (player, this game). |
| `assists` | integer | Assists (player, this game). |
| `steals` | integer | Steals (player, this game). |
| `blocks` | integer | Shots blocked (player, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (player, this game). |
| `turnovers` | integer | Turnovers (player, this game). |
| `fouls_total` | integer | Fouls committed (player, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (player, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (player, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (player, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (player, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (player, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (player, this game). |
| `points_two_made` | integer | Two-point field goals made (player, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (player, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (player, this game). |
| `points_three_made` | integer | Three-point field goals made (player, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (player, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (player, this game). |
| `free_throws_made` | integer | Free throws made (player, this game). |
| `free_throws_attempted` | integer | Free throws attempted (player, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (player, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (player, this game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpb_schedule` / `lpbSchedule`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID the page is about (the site's default season when none was asked). |
| `competition_id` | character | Competition UUID of the season. |
| `competition_name` | character | Competition name in the site's language, e.g. Betclic ELITE or LIGA CALIENTE.MX LNBP. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `fixture_type` | character | Kind of game as sent: REGULAR, PLAYOFF, ... (the set is open). |
| `name` | character | Fixture name as the site prints it (e.g. Paris - Lyon-Villeurbanne); null on LNBP. |
| `round` | character | Round of the game as the site words it, e.g. Journee: 30. |
| `round_code` | character | Round code; null in every body seen. |
| `pool` | character | Pool the game belongs to; null when the competition has none. |
| `series` | character | Playoff series the game belongs to as sent (JSON text when an object); null outside a series. |
| `stage_code` | character | Opaque 30-hex stage code of the game; null in every body seen. |
| `status` | character | Status code of the game, e.g. CONFIRMED (final), as sent. |
| `status_label` | character | Status of the game as the site words it in its own language (e.g. Termine, Final). |
| `start_time_utc` | datetime | Scheduled start, naive datetime in UTC (the API sends no offset). |
| `start_time_local` | datetime | Scheduled start, naive datetime in the venue's local time (timezone gives the zone; no offset sent). |
| `timezone` | character | IANA time zone of the venue (e.g. Europe/Paris, Mexico/General) that start_time_local is in. |
| `times_unconfirmed` | logical | True while the start time is not final. |
| `venue` | character | Name of the arena where the game is played. |
| `venue_id` | character | Venue UUID; joins no other route. |
| `attendance` | integer | Spectators at the game; null when not reported. |
| `home_entity_id` | character | Team UUID of the home team. |
| `home_code` | character | Short code of the home team (e.g. PAB). |
| `home_name` | character | Name of the home team. |
| `home_score` | integer | Points scored by the home team (the API sends a string; Int64 here). |
| `home_result_place` | integer | Result place of the home team: 1 for the winner, 2 for the loser. |
| `home_result_status` | character | Result status of the home team's score, e.g. CONFIRMED. |
| `home_draw` | logical | True when the game ended level for the home team. |
| `home_shootout_attempts` | character | Shootout attempts of the home team as sent (an empty string becomes null). |
| `home_secondary_score` | character | Secondary score of the home team (unused in the samples; shown as text). |
| `away_entity_id` | character | Team UUID of the away team. |
| `away_code` | character | Short code of the away team (e.g. PAB). |
| `away_name` | character | Name of the away team. |
| `away_score` | integer | Points scored by the away team (the API sends a string; Int64 here). |
| `away_result_place` | integer | Result place of the away team: 1 for the winner, 2 for the loser. |
| `away_result_status` | character | Result status of the away team's score, e.g. CONFIRMED. |
| `away_draw` | logical | True when the game ended level for the away team. |
| `away_shootout_attempts` | character | Shootout attempts of the away team as sent (an empty string becomes null). |
| `away_secondary_score` | character | Secondary score of the away team (unused in the samples; shown as text). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpb_seasons` / `lpbSeasons`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID; pass it as season_id to any season-scoped wrapper. |
| `competition_id` | character | Competition UUID; pass it as competition_id to pick one of several seasons of an END year. |
| `competition_name` | character | Competition name in the site's language; the same name can appear for several years. |
| `season_name` | character | Season name in the site's language, e.g. Betclic ELITE 2025. |
| `abbreviation_local` | character | Local abbreviation of the season; null in every body seen. |
| `year` | integer | The site's own year of the season: the START year on LNB (site 12) and Montenegro (site 326), the calendar year elsewhere. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `is_default_season` | logical | True for the season the body is about (the site's default when none was asked). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpb_shots` / `lpbShots`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the shot among the shots of the game (not the pbp sequence). |
| `event_id` | character | Event UUID of the shot; the same event in atrium_pbp. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID of the shooter. |
| `person_name` | character | Name of the shooter. |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when the shot was made, false when missed. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; LNBP and NBL1 clamp rim attempts to 5 / 95. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpb_standings` / `lpbStandings`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `group` | character | Label of the table when the standings hold several groups; null for a single table. |
| `position` | integer | League table position (1 = first). |
| `entity_id` | character | Team UUID of the row. |
| `team_name` | character | Team name as the site prints it. |
| `is_current_team` | logical | True for the team the page was opened for (team context); false on a plain standings request. |
| `logo_url` | character | URL of the team logo image. |
| `wins` | integer | Games won; -1 for two teams in the 2025-26 LNB table (an administrative ranking, unverified), kept as sent (team, this table). |
| `losses` | integer | Games lost (team, this table). |
| `played` | integer | Games played (LNBP and the compact standings) (team, this table). |
| `standing_points` | integer | League table points (LNBP) (team, this table). |
| `win_percentage` | numeric | Share of games won as a 0-1 fraction (not 0-100) (team, this table). |
| `scored_for` | integer | Points scored over the season (team, this table). |
| `scored_against` | integer | Points conceded over the season (team, this table). |
| `point_difference` | integer | Point differential over the season (team, this table). |
| `result_string_home` | character | Home results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_home` | integer | Points scored in home games (team, this table). |
| `scored_against_home` | integer | Points conceded in home games (team, this table). |
| `point_difference_home` | integer | Point differential in home games (team, this table). |
| `result_string_away` | character | Away results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_away` | integer | Points scored in away games (team, this table). |
| `scored_against_away` | integer | Points conceded in away games (team, this table). |
| `point_difference_away` | integer | Point differential in away games (team, this table). |
| `streak` | integer | Length of the current run of results (the win / loss sign convention is unverified) (team, this table). |
| `streak_home` | integer | Length of the current run of home results (sign convention unverified) (team, this table). |
| `streak_away` | integer | Length of the current run of away results (sign convention unverified) (team, this table). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpb_team_box` / `lpbTeamBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID (from the fixture's isHome flag). |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (team, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (team, this game). |
| `points` | integer | Points scored (team, this game). |
| `rebounds` | integer | Total rebounds (team, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (team, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (team, this game). |
| `assists` | integer | Assists (team, this game). |
| `steals` | integer | Steals (team, this game). |
| `blocks` | integer | Shots blocked (team, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (team, this game). |
| `turnovers` | integer | Turnovers (team, this game). |
| `fouls_total` | integer | Fouls committed (team, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (team, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (team, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (team, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (team, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (team, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, this game). |
| `points_two_made` | integer | Two-point field goals made (team, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (team, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (team, this game). |
| `points_three_made` | integer | Three-point field goals made (team, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (team, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (team, this game). |
| `free_throws_made` | integer | Free throws made (team, this game). |
| `free_throws_attempted` | integer | Free throws attempted (team, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (team, this game). |
| `extra_fouls_total` | integer | Fouls committed (team, credited to the team rather than a player). |
| `extra_rebounds` | integer | Total rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_defensive` | integer | Defensive rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_offensive` | integer | Offensive rebounds (team, credited to the team rather than a player). |
| `extra_turnovers` | integer | Turnovers (team, credited to the team rather than a player). |
| `total_biggest_lead` | integer | Biggest lead of the game, in points (team, game total). |
| `total_biggest_scoring_run` | integer | Longest unanswered scoring run of the game, in points (team, game total). |
| `total_field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, game total). |
| `total_free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, game total). |
| `total_lead_changes` | integer | Number of lead changes in the game (team, game total). |
| `total_points_fast_break` | integer | Fast-break points (LNBP only) (team, game total). |
| `total_points_from_bench` | integer | Points scored by non-starters (LNBP only) (team, game total). |
| `total_points_from_turnover` | integer | Points scored off opponent turnovers (LNBP only) (team, game total). |
| `total_time_in_lead` | character | Time the team led, as an ISO 8601 duration (PT36M11S) (team, game total). |
| `total_time_in_lead_seconds` | integer | Time the team led, in whole seconds (team, game total). |
| `total_turnovers` | integer | Turnovers (team, game total). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lpb_teams` / `lpbTeams`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the team list. |
| `entity_id` | character | Team UUID (entity): one id per club across seasons, shared by every site that shows the team. |
| `name` | character | Team name in the site's language. |
| `image_url` | character | URL of the Sportradar-hosted image (400 px). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nbl1_pbp` / `nbl1Pbp`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the event in the game (periods in order, events chronological). |
| `event_id` | character | Event UUID, shared with the same event in atrium_shots. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID; null for team events (time-outs, team rebounds). |
| `person_name` | character | Player the event is credited to; null for team events (time-outs, team rebounds). |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when a shot or free throw was made, false when missed; null for other events. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; null for non-shots. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified; null for non-shots. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nbl1_player_box` / `nbl1PlayerBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID the player is rostered with for this game. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID (person), shared across seasons and sites. |
| `person_name` | character | Player name as the site prints it (upper case on LNBP and NBL1). |
| `bib` | character | Jersey number the player wears, as text. |
| `position` | character | Position code on the roster (LNB, e.g. PG); null on LNBP. |
| `starter` | logical | True when the player started the game. |
| `active` | logical | True when the player is on the court in a live game. |
| `participated` | logical | True when the player entered the game; false rows have null statistics. |
| `did_not_play_reason` | character | Reason the player did not play; null in every body seen. |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (player, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (player, this game). |
| `points` | integer | Points scored (player, this game). |
| `rebounds` | integer | Total rebounds (player, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (player, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (player, this game). |
| `assists` | integer | Assists (player, this game). |
| `steals` | integer | Steals (player, this game). |
| `blocks` | integer | Shots blocked (player, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (player, this game). |
| `turnovers` | integer | Turnovers (player, this game). |
| `fouls_total` | integer | Fouls committed (player, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (player, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (player, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (player, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (player, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (player, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (player, this game). |
| `points_two_made` | integer | Two-point field goals made (player, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (player, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (player, this game). |
| `points_three_made` | integer | Three-point field goals made (player, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (player, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (player, this game). |
| `free_throws_made` | integer | Free throws made (player, this game). |
| `free_throws_attempted` | integer | Free throws attempted (player, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (player, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (player, this game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nbl1_schedule` / `nbl1Schedule`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID the page is about (the site's default season when none was asked). |
| `competition_id` | character | Competition UUID of the season. |
| `competition_name` | character | Competition name in the site's language, e.g. Betclic ELITE or LIGA CALIENTE.MX LNBP. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `fixture_type` | character | Kind of game as sent: REGULAR, PLAYOFF, ... (the set is open). |
| `name` | character | Fixture name as the site prints it (e.g. Paris - Lyon-Villeurbanne); null on LNBP. |
| `round` | character | Round of the game as the site words it, e.g. Journee: 30. |
| `round_code` | character | Round code; null in every body seen. |
| `pool` | character | Pool the game belongs to; null when the competition has none. |
| `series` | character | Playoff series the game belongs to as sent (JSON text when an object); null outside a series. |
| `stage_code` | character | Opaque 30-hex stage code of the game; null in every body seen. |
| `status` | character | Status code of the game, e.g. CONFIRMED (final), as sent. |
| `status_label` | character | Status of the game as the site words it in its own language (e.g. Termine, Final). |
| `start_time_utc` | datetime | Scheduled start, naive datetime in UTC (the API sends no offset). |
| `start_time_local` | datetime | Scheduled start, naive datetime in the venue's local time (timezone gives the zone; no offset sent). |
| `timezone` | character | IANA time zone of the venue (e.g. Europe/Paris, Mexico/General) that start_time_local is in. |
| `times_unconfirmed` | logical | True while the start time is not final. |
| `venue` | character | Name of the arena where the game is played. |
| `venue_id` | character | Venue UUID; joins no other route. |
| `attendance` | integer | Spectators at the game; null when not reported. |
| `home_entity_id` | character | Team UUID of the home team. |
| `home_code` | character | Short code of the home team (e.g. PAB). |
| `home_name` | character | Name of the home team. |
| `home_score` | integer | Points scored by the home team (the API sends a string; Int64 here). |
| `home_result_place` | integer | Result place of the home team: 1 for the winner, 2 for the loser. |
| `home_result_status` | character | Result status of the home team's score, e.g. CONFIRMED. |
| `home_draw` | logical | True when the game ended level for the home team. |
| `home_shootout_attempts` | character | Shootout attempts of the home team as sent (an empty string becomes null). |
| `home_secondary_score` | character | Secondary score of the home team (unused in the samples; shown as text). |
| `away_entity_id` | character | Team UUID of the away team. |
| `away_code` | character | Short code of the away team (e.g. PAB). |
| `away_name` | character | Name of the away team. |
| `away_score` | integer | Points scored by the away team (the API sends a string; Int64 here). |
| `away_result_place` | integer | Result place of the away team: 1 for the winner, 2 for the loser. |
| `away_result_status` | character | Result status of the away team's score, e.g. CONFIRMED. |
| `away_draw` | logical | True when the game ended level for the away team. |
| `away_shootout_attempts` | character | Shootout attempts of the away team as sent (an empty string becomes null). |
| `away_secondary_score` | character | Secondary score of the away team (unused in the samples; shown as text). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nbl1_seasons` / `nbl1Seasons`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID; pass it as season_id to any season-scoped wrapper. |
| `competition_id` | character | Competition UUID; pass it as competition_id to pick one of several seasons of an END year. |
| `competition_name` | character | Competition name in the site's language; the same name can appear for several years. |
| `season_name` | character | Season name in the site's language, e.g. Betclic ELITE 2025. |
| `abbreviation_local` | character | Local abbreviation of the season; null in every body seen. |
| `year` | integer | The site's own year of the season: the START year on LNB (site 12) and Montenegro (site 326), the calendar year elsewhere. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `is_default_season` | logical | True for the season the body is about (the site's default when none was asked). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nbl1_shots` / `nbl1Shots`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `sequence` | integer | 1-based position of the shot among the shots of the game (not the pbp sequence). |
| `event_id` | character | Event UUID of the shot; the same event in atrium_pbp. |
| `period_id` | integer | Period number: 1-4 regulation, 11, 12, ... overtimes (not 5). |
| `clock` | character | Time REMAINING in the period as an ISO 8601 duration (PT10M0S at the start). |
| `clock_seconds` | integer | Seconds remaining in the period, parsed from clock. |
| `entity_id` | character | Team UUID the event is credited to. |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `person_id` | character | Player UUID of the shooter. |
| `person_name` | character | Name of the shooter. |
| `bib` | character | Jersey number of the player, as text; null for team events. |
| `event_type` | character | Event type: 2pt, 3pt, freeThrow, rebound, assist, steal, block, turnover, foul, substitution, timeOut, jumpBall, ... (language-independent). |
| `event_sub_type` | character | Event detail: jumpShot, layup, offensive, defensive, in, out, 1Of2, personal, ...; null when none. |
| `description` | character | The event's text in the site's language (e.g. Entre-deux remporte). |
| `success` | logical | True when the shot was made, false when missed. |
| `success_label` | character | The made / missed label in the site's language; sent on shot events only. |
| `x` | numeric | Shot location along the 28 m court length as percent of the court (0-100, origin at a corner); the home team attacks the low-x basket all game; LNBP and NBL1 clamp rim attempts to 5 / 95. |
| `y` | numeric | Shot location across the 15 m width as percent of the court (0-100); which sideline is 0 is unverified. |
| `home_score` | integer | Home team's running score after the event. |
| `away_score` | integer | Away team's running score after the event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nbl1_standings` / `nbl1Standings`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the table. |
| `season_end_year` | integer | Season END year (the sdv key): the site's year + 1 on LNB (site 12) and Montenegro (site 326), the calendar year on the other registered sites; null when the site is unregistered, lists no seasons or the body has no season list. |
| `group` | character | Label of the table when the standings hold several groups; null for a single table. |
| `position` | integer | League table position (1 = first). |
| `entity_id` | character | Team UUID of the row. |
| `team_name` | character | Team name as the site prints it. |
| `is_current_team` | logical | True for the team the page was opened for (team context); false on a plain standings request. |
| `logo_url` | character | URL of the team logo image. |
| `wins` | integer | Games won; -1 for two teams in the 2025-26 LNB table (an administrative ranking, unverified), kept as sent (team, this table). |
| `losses` | integer | Games lost (team, this table). |
| `played` | integer | Games played (LNBP and the compact standings) (team, this table). |
| `standing_points` | integer | League table points (LNBP) (team, this table). |
| `win_percentage` | numeric | Share of games won as a 0-1 fraction (not 0-100) (team, this table). |
| `scored_for` | integer | Points scored over the season (team, this table). |
| `scored_against` | integer | Points conceded over the season (team, this table). |
| `point_difference` | integer | Point differential over the season (team, this table). |
| `result_string_home` | character | Home results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_home` | integer | Points scored in home games (team, this table). |
| `scored_against_home` | integer | Points conceded in home games (team, this table). |
| `point_difference_home` | integer | Point differential in home games (team, this table). |
| `result_string_away` | character | Away results as a string of result letters in the site's language, one per game (order and letters per locale; unverified) (team, this table). |
| `scored_for_away` | integer | Points scored in away games (team, this table). |
| `scored_against_away` | integer | Points conceded in away games (team, this table). |
| `point_difference_away` | integer | Point differential in away games (team, this table). |
| `streak` | integer | Length of the current run of results (the win / loss sign convention is unverified) (team, this table). |
| `streak_home` | integer | Length of the current run of home results (sign convention unverified) (team, this table). |
| `streak_away` | integer | Length of the current run of away results (sign convention unverified) (team, this table). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nbl1_team_box` / `nbl1TeamBox`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `fixture_id` | character | Game UUID (fixture); the key of every game frame and of the fixture_detail routes. |
| `season_id` | character | Season UUID of the game. |
| `entity_id` | character | Team UUID (from the fixture's isHome flag). |
| `side` | character | Side of the game the row belongs to: home or away (from the fixture's isHome flag). |
| `minutes` | character | Time played as an ISO 8601 duration (PT7M23S); a team's is the sum over its players (PT200M) (team, this game). |
| `seconds_played` | integer | Time played in whole seconds, parsed from minutes (team, this game). |
| `points` | integer | Points scored (team, this game). |
| `rebounds` | integer | Total rebounds (team, this game). |
| `rebounds_offensive` | integer | Offensive rebounds (team, this game). |
| `rebounds_defensive` | integer | Defensive rebounds (team, this game). |
| `assists` | integer | Assists (team, this game). |
| `steals` | integer | Steals (team, this game). |
| `blocks` | integer | Shots blocked (team, this game). |
| `blocks_received` | integer | Own shots blocked by an opponent (LNB only) (team, this game). |
| `turnovers` | integer | Turnovers (team, this game). |
| `fouls_total` | integer | Fouls committed (team, this game). |
| `fouls_drawn` | integer | Fouls drawn (committed against the player or team; LNBP only) (team, this game). |
| `plus_minus` | integer | Plus/minus, the point differential while on court (LNB only; null in some team lines) (team, this game). |
| `efficiency` | integer | Efficiency rating, from the site's own formula (team, this game). |
| `field_goals_made` | integer | Field goals made, two- and three-pointers together (LNBP only) (team, this game). |
| `field_goals_attempted` | integer | Field goals attempted (LNBP only) (team, this game). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, this game). |
| `points_two_made` | integer | Two-point field goals made (team, this game). |
| `points_two_attempted` | integer | Two-point field goals attempted (team, this game). |
| `points_two_percentage` | numeric | Two-point percentage, 0-100 (team, this game). |
| `points_three_made` | integer | Three-point field goals made (team, this game). |
| `points_three_attempted` | integer | Three-point field goals attempted (team, this game). |
| `points_three_percentage` | numeric | Three-point percentage, 0-100 (team, this game). |
| `free_throws_made` | integer | Free throws made (team, this game). |
| `free_throws_attempted` | integer | Free throws attempted (team, this game). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, this game). |
| `points_fast_break` | integer | Fast-break points (LNBP only) (team, this game). |
| `extra_fouls_total` | integer | Fouls committed (team, credited to the team rather than a player). |
| `extra_rebounds` | integer | Total rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_defensive` | integer | Defensive rebounds (team, credited to the team rather than a player). |
| `extra_rebounds_offensive` | integer | Offensive rebounds (team, credited to the team rather than a player). |
| `extra_turnovers` | integer | Turnovers (team, credited to the team rather than a player). |
| `total_biggest_lead` | integer | Biggest lead of the game, in points (team, game total). |
| `total_biggest_scoring_run` | integer | Longest unanswered scoring run of the game, in points (team, game total). |
| `total_field_goals_percentage` | numeric | Field-goal percentage, 0-100 (LNBP only) (team, game total). |
| `total_free_throws_percentage` | numeric | Free-throw percentage, 0-100 (team, game total). |
| `total_lead_changes` | integer | Number of lead changes in the game (team, game total). |
| `total_points_fast_break` | integer | Fast-break points (LNBP only) (team, game total). |
| `total_points_from_bench` | integer | Points scored by non-starters (LNBP only) (team, game total). |
| `total_points_from_turnover` | integer | Points scored off opponent turnovers (LNBP only) (team, game total). |
| `total_time_in_lead` | character | Time the team led, as an ISO 8601 duration (PT36M11S) (team, game total). |
| `total_time_in_lead_seconds` | integer | Time the team led, in whole seconds (team, game total). |
| `total_turnovers` | integer | Turnovers (team, game total). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nbl1_teams` / `nbl1Teams`

| col_name | type | description |
|---|---|---|
| `website_id` | integer | Site config id the body came from (12 LNB, 14 LNBP, 3 NBL1, 13 El Salvador, 22 Panama, 236 Austria, 326 Montenegro), read from the body's links.self. |
| `season_id` | character | Season UUID of the team list. |
| `entity_id` | character | Team UUID (entity): one id per club across seasons, shared by every site that shows the team. |
| `name` | character | Team name in the site's language. |
| `image_url` | character | URL of the Sportradar-hosted image (400 px). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/atrium.yaml (vendored from sdv-py) + tools/codegen/endpoints/atrium_comps.yaml (JS-owned) — see [How this library is built](/docs/architecture/flat-vendored)._
