---
title: aquatics
sidebar_label: aquatics
sidebar_position: 85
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


# `aquatics` — native provider reference

- **namespace:** `sdv.aquatics` *(standalone — not an ESPN league)*
- **families:** World Aquatics site API
- **wrappers:** 16 native

`aquatics` is a Aquatics provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.aquatics`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.aquatics.worldAquaticsSchedule({ competition_id: 4725, parsed: true });
```

## Native API — World Aquatics site API

Flat (non-ESPN) wrappers for [World Aquatics site API](https://www.worldaquatics.com). Host: `https://api.worldaquatics.com`. Each method is exposed under BOTH its snake_case name `world_aquatics_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.aquatics`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** The site's terms do not allow automated collection; read them before you call these in bulk.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `world_aquatics_athlete_medals` / `worldAquaticsAthleteMedals` | `https://api.worldaquatics.com/fina/athletes/{athlete_id}/medals` | `athlete_id`\* | — | `parse_world_aquatics_athlete_medals` | — |
| `world_aquatics_athlete_results` / `worldAquaticsAthleteResults` | `https://api.worldaquatics.com/fina/athletes/{athlete_id}/results` | `athlete_id`\* | — | `parse_world_aquatics_athlete_results` | — |
| `world_aquatics_athletes` / `worldAquaticsAthletes` | `https://api.worldaquatics.com/fina/athletes` | — | `name`, `country_code` → `nationality`, `discipline`, `gender`, `page` | `parse_world_aquatics_athletes` | — |
| `world_aquatics_competitions` / `worldAquaticsCompetitions` | `https://api.worldaquatics.com/fina/competitions` | — | `discipline` → `disciplines`, `start` → `venueDateFrom`, `end` → `venueDateTo`, `page` | `parse_world_aquatics_competitions` | — |
| `world_aquatics_dives` / `worldAquaticsDives` | `https://api.worldaquatics.com/fina/events/{event_id}` | `event_id`\* | — | `parse_world_aquatics_dives` | — |
| `world_aquatics_events` / `worldAquaticsEvents` | `https://api.worldaquatics.com/fina/competitions/{competition_id}/events` | `competition_id`\* | — | `parse_world_aquatics_events` | — |
| `world_aquatics_medalists` / `worldAquaticsMedalists` | `https://api.worldaquatics.com/fina/competitions/{competition_id}/medals` | `competition_id`\* | — | `parse_world_aquatics_medalists` | — |
| `world_aquatics_medals` / `worldAquaticsMedals` | `https://api.worldaquatics.com/fina/competitions/{competition_id}/medals` | `competition_id`\* | — | `parse_world_aquatics_medals` | — |
| `world_aquatics_open_water_rankings` / `worldAquaticsOpenWaterRankings` | `https://api.worldaquatics.com/fina/rankings/openWaterSwimming` | — | `gender` | `parse_world_aquatics_open_water_rankings` | — |
| `world_aquatics_results` / `worldAquaticsResults` | `https://api.worldaquatics.com/fina/events/{event_id}` | `event_id`\* | — | `parse_world_aquatics_results` | — |
| `world_aquatics_schedule` / `worldAquaticsSchedule` | `https://api.worldaquatics.com/fina/competitions/{competition_id}/schedule` | `competition_id`\* | — | `parse_world_aquatics_schedule` | — |
| `world_aquatics_splits` / `worldAquaticsSplits` | `https://api.worldaquatics.com/fina/events/{event_id}` | `event_id`\* | — | `parse_world_aquatics_splits` | — |
| `world_aquatics_swimming_rankings` / `worldAquaticsSwimmingRankings` | `https://api.worldaquatics.com/fina/rankings/swimming` | — | `gender`, `distance`, `stroke`, `pool` → `poolConfiguration`, `year`, `times` → `timesMode` | `parse_world_aquatics_swimming_rankings` | — |
| `world_aquatics_swimming_records` / `worldAquaticsSwimmingRecords` | `https://api.worldaquatics.com/fina/records/SW` | — | `gender`, `pool`, `record` → `recordCode` | `parse_world_aquatics_swimming_records` | — |
| `world_aquatics_water_polo_matches` / `worldAquaticsWaterPoloMatches` | `https://api.worldaquatics.com/fina/events/{event_id}` | `event_id`\* | — | `parse_world_aquatics_water_polo_matches` | — |
| `world_aquatics_water_polo_rankings` / `worldAquaticsWaterPoloRankings` | `https://api.worldaquatics.com/fina/rankings/waterPolo` | — | `gender` | `parse_world_aquatics_water_polo_rankings` | — |

### Returns — `world_aquatics_athlete_medals` / `worldAquaticsAthleteMedals`

| col_name | type | description |
|---|---|---|
| `athlete_id` | integer | Athlete id, as world_aquatics_athlete_results() takes it. |
| `competition_type` | character | Kind of competition, such as World Championships. |
| `gold` | integer | Gold medals won. |
| `silver` | integer | Silver medals won. |
| `bronze` | integer | Bronze medals won. |
| `total` | integer | Medals won in all. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_athlete_results` / `worldAquaticsAthleteResults`

| col_name | type | description |
|---|---|---|
| `athlete_id` | integer | Athlete id, as world_aquatics_athlete_results() takes it. |
| `result_date` | date | Date of the result. |
| `sport_code` | character | Code of the sport, such as SW for swimming. |
| `competition` | character | Name of the competition. |
| `competition_type` | character | Kind of competition, such as World Championships. |
| `city` | character | City of the competition. |
| `host_country_code` | character | Three-letter code of the host country. |
| `event` | character | Name of the event. |
| `phase` | character | Phase of the event, such as Finals. |
| `rank` | integer | Rank in the event, the table or the ranking. |
| `medal` | character | Medal won: G gold, S silver or B bronze; null for none. |
| `time` | character | Time as World Aquatics writes it. |
| `seconds` | numeric | The time in seconds. |
| `points` | numeric | World Aquatics points of the swim, or the points scored in a judged sport. |
| `record` | character | Record set, such as WR for a world record; null for none. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `club` | character | Club the athlete swam for; null in a national team. |
| `age` | integer | Age of the athlete at the result. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_athletes` / `worldAquaticsAthletes`

| col_name | type | description |
|---|---|---|
| `athlete_id` | integer | Athlete id, as world_aquatics_athlete_results() takes it. |
| `person_id` | character | Person id, the same in results, rankings and records; null for a relay, a team and artistic swimming. |
| `name` | character | Name of the athlete, or of the country for a relay or team; null for a routine of several. |
| `first_name` | character | First name of the athlete. |
| `last_name` | character | Last name of the athlete. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `gender` | character | Gender of the athletes: F or M. |
| `disciplines` | list | Codes of the athlete's disciplines, such as SW for swimming. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_competitions` / `worldAquaticsCompetitions`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id, as in world_aquatics_competitions(). |
| `competition` | character | Name of the competition. |
| `competition_type` | character | Kind of competition, such as World Championships. |
| `start_date` | date | First day of the competition. |
| `end_date` | date | Last day of the competition. |
| `city` | character | City of the competition. |
| `country_code` | character | Three-letter code of the host country. |
| `country` | character | Name of the host country. |
| `disciplines` | list | Codes of the disciplines: SW swimming, OW open water, DV diving, HD high diving, SY artistic swimming, WP water polo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_dives` / `worldAquaticsDives`

| col_name | type | description |
|---|---|---|
| `event_id` | character | Event id, as in world_aquatics_events(). |
| `competition` | character | Name of the competition. |
| `event` | character | Name of the event. |
| `phase` | character | Phase of the event, such as Finals. |
| `heat` | character | Name of the heat, session or match group. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `name` | character | Name of the athlete, or of the country for a relay or team; null for a routine of several. |
| `person_id` | character | Person id, the same in results, rankings and records; null for a relay, a team and artistic swimming. |
| `dive` | integer | Number of the dive, from 1. |
| `dive_code` | character | Code of the dive, such as 305C. |
| `difficulty` | numeric | Degree of difficulty of the dive. |
| `points` | numeric | Points of the dive. |
| `rank` | integer | Rank of the dive among those of the round; a tie gives both the same rank. |
| `total_points` | numeric | Points after this dive. |
| `total_rank` | integer | Rank after this dive. |
| `points_behind` | numeric | Points behind the leader. |
| `judges_scores` | list | Scores of the judges in order, as text. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_events` / `worldAquaticsEvents`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id, as in world_aquatics_competitions(). |
| `competition` | character | Name of the competition. |
| `sport_code` | character | Code of the sport, such as SW for swimming. |
| `sport` | character | Name of the sport. |
| `event_id` | character | Event id, as in world_aquatics_events(). |
| `event` | character | Name of the event. |
| `gender` | character | Gender of the event: Women, Men or Mixed. |
| `heats` | integer | Number of heats, sessions or matches of the event, its summaries counted too. |
| `phases` | list | Phases of the event, such as Heats and Finals. |
| `is_official` | logical | Whether every heat's result is official. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_medalists` / `worldAquaticsMedalists`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id, as in world_aquatics_competitions(). |
| `sport_code` | character | Code of the sport, such as SW for swimming. |
| `event_id` | character | Event id, as in world_aquatics_events(). |
| `event` | character | Name of the event. |
| `medal` | character | Medal won: G gold, S silver or B bronze; null for none. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `name` | character | Name of the athlete, or of the country for a relay or team; null for a routine of several. |
| `members` | list | Members of a relay, a team or a routine of several; null for a single athlete and where the site lists none. |
| `person_id` | character | Person id, the same in results, rankings and records; null for a relay, a team and artistic swimming. |
| `age` | integer | Age of the athlete at the result. |
| `time` | character | Time as World Aquatics writes it. |
| `points` | numeric | World Aquatics points of the swim, or the points scored in a judged sport. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_medals` / `worldAquaticsMedals`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id, as in world_aquatics_competitions(). |
| `sport_code` | character | Code of the sport; the rows with is_total have the code of a sum. |
| `is_total` | logical | Whether the row counts several sports together: all of them, or SW+DV for swimming and diving. |
| `rank` | integer | Rank in the event, the table or the ranking. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `country` | character | Country the athlete or team competes for. |
| `gold` | integer | Gold medals won. |
| `silver` | integer | Silver medals won. |
| `bronze` | integer | Bronze medals won. |
| `total` | integer | Medals won in all. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_open_water_rankings` / `worldAquaticsOpenWaterRankings`

| col_name | type | description |
|---|---|---|
| `rank` | integer | Rank in the event, the table or the ranking. |
| `person_id` | character | Person id, the same in results, rankings and records; null for a relay, a team and artistic swimming. |
| `name` | character | Name of the athlete, or of the country for a relay or team; null for a routine of several. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `age` | integer | Age of the swimmer as the ranking gives it. |
| `total_points` | numeric | Points in all, the sum the ranking goes by. |
| `event` | character | Name of the event. |
| `competition` | character | Name of the competition. |
| `city` | character | City of the competition. |
| `host_country_code` | character | Three-letter code of the host country. |
| `race_date` | date | Date of the race. |
| `race_rank` | integer | Rank of the swimmer in the race. |
| `race_points` | numeric | Ranking points from the race. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_results` / `worldAquaticsResults`

| col_name | type | description |
|---|---|---|
| `event_id` | character | Event id, as in world_aquatics_events(). |
| `competition` | character | Name of the competition. |
| `event` | character | Name of the event. |
| `phase` | character | Phase of the event, such as Finals. |
| `heat` | character | Name of the heat, session or match group. |
| `is_summary` | logical | Whether the row is the total of several routines in artistic swimming, not a result of its own. |
| `sport_code` | character | Code of the sport, such as SW for swimming. |
| `start_time` | datetime | Start of the session, heat or match, UTC. |
| `result_status` | character | State of the results, such as OFFICIAL. |
| `rank` | integer | Rank in the phase; a tie gives both the same rank, and a swim-off has none. |
| `heat_rank` | integer | Rank in the heat. |
| `medal` | character | Medal won: G gold, S silver or B bronze; null for none. In artistic swimming of more than one routine it is on the summary. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `name` | character | Name of the athlete, or of the country for a relay or team; null for a routine of several. |
| `members` | list | Members of a relay, a team or a routine of several; null for a single athlete and where the site lists none. |
| `person_id` | character | Person id, the same in results, rankings and records; null for a relay, a team and artistic swimming. |
| `age` | integer | Age of the athlete at the result. |
| `lane` | integer | Lane of the swimmer or relay. |
| `bib` | integer | Bib number in open water. |
| `time` | character | Time as World Aquatics writes it. |
| `seconds` | numeric | The time in seconds. |
| `time_behind` | character | Time behind the winner, as World Aquatics writes it. |
| `reaction_time` | numeric | Reaction time at the start, in seconds. |
| `points` | numeric | World Aquatics points of the swim, or the points scored in a judged sport; on a summary, the total of the routines. |
| `points_behind` | numeric | Points behind the leader. |
| `record` | character | Record set, such as WR for a world record; null for none. |
| `qualified` | character | Mark of a place in the next phase; null for none. |
| `status` | character | Why there is no result, such as DNS or DSQ; null for the others. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_schedule` / `worldAquaticsSchedule`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id, as in world_aquatics_competitions(). |
| `start_time` | datetime | Start of the session, heat or match, UTC. |
| `local_date` | date | Date at the venue. |
| `local_time` | character | Start time at the venue. |
| `day` | integer | Day of the competition, from 1. |
| `sport_code` | character | Code of the sport, such as SW for swimming. |
| `event_id` | character | Event id, as in world_aquatics_events(). |
| `event` | character | Name of the event. |
| `phase` | character | Phase of the event, such as Finals. |
| `session` | character | Name of the session or match. |
| `result_status` | character | State of the results, such as OFFICIAL. |
| `venue` | character | Venue of the session. |
| `match_number` | integer | Number of the water polo match. |
| `home_country_code` | character | Code of the team listed first; null outside water polo. |
| `home_country` | character | Name of the team listed first; null outside water polo. |
| `away_country_code` | character | Code of the team listed second; null outside water polo. |
| `away_country` | character | Name of the team listed second; null outside water polo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_splits` / `worldAquaticsSplits`

| col_name | type | description |
|---|---|---|
| `event_id` | character | Event id, as in world_aquatics_events(). |
| `competition` | character | Name of the competition. |
| `event` | character | Name of the event. |
| `phase` | character | Phase of the event, such as Finals. |
| `heat` | character | Name of the heat, session or match group. |
| `country_code` | character | Three-letter code of the country the athlete competes for; on a relay, the code of the relay. |
| `name` | character | Name of the athlete, or of the country for a relay or team; null for a routine of several. |
| `person_id` | character | Person id, the same in results, rankings and records; null for a relay, a team and artistic swimming. |
| `leg` | integer | Leg of the relay the swimmer swam; null outside relays. |
| `split` | integer | Number of the split, from 1; a relay counts on through its legs. |
| `distance` | integer | Distance at the split, in meters; in a relay, of the whole team. |
| `time` | character | Time at the split since the start of the race, as World Aquatics writes it. |
| `seconds` | numeric | Time at the split since the start of the race, in seconds. |
| `split_seconds` | numeric | Time since the split before, in seconds; add them up for a relay leg. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_swimming_rankings` / `worldAquaticsSwimmingRankings`

| col_name | type | description |
|---|---|---|
| `rank` | integer | Rank in the event, the table or the ranking. |
| `event` | character | Name of the event. |
| `pool` | character | Pool: LCM is 50 meters, SCM 25 meters. |
| `person_id` | character | Person id, the same in results, rankings and records; null for a relay, a team and artistic swimming. |
| `name` | character | Name of the athlete, or of the country for a relay or team; null for a routine of several. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `country` | character | Country the athlete or team competes for. |
| `age` | integer | Age of the athlete at the result. |
| `time` | character | Time as World Aquatics writes it. |
| `seconds` | numeric | The time in seconds. |
| `points` | numeric | World Aquatics points of the swim, or the points scored in a judged sport. |
| `medal` | character | Medal won: G gold, S silver or B bronze; null for none. |
| `result_date` | date | Date of the result. |
| `competition` | character | Name of the competition. |
| `city` | character | City of the competition. |
| `host_country_code` | character | Three-letter code of the host country. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_swimming_records` / `worldAquaticsSwimmingRecords`

| col_name | type | description |
|---|---|---|
| `record` | character | Code of the record, such as WR for the world record. |
| `record_status` | integer | State of the record as World Aquatics codes it: 1 for a new one listed beside the record it beats, 2 for the others. |
| `event` | character | Name of the event. |
| `pool` | character | Pool: LCM is 50 meters, SCM 25 meters. |
| `time` | character | Time as World Aquatics writes it. |
| `seconds` | numeric | The time in seconds. |
| `person_id` | character | Person id, the same in results, rankings and records; null for a relay, a team and artistic swimming. |
| `name` | character | Name of the athlete, or of the country for a relay or team; null for a routine of several. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `country` | character | Country the athlete or team competes for. |
| `record_date` | date | Date the record was set. |
| `days_held` | integer | Days the record has stood. |
| `competition` | character | Name of the competition. |
| `city` | character | City of the competition. |
| `host_country_code` | character | Three-letter code of the host country. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_water_polo_matches` / `worldAquaticsWaterPoloMatches`

| col_name | type | description |
|---|---|---|
| `event_id` | character | Event id, as in world_aquatics_events(). |
| `competition` | character | Name of the competition. |
| `event` | character | Name of the event. |
| `phase` | character | Phase of the event, such as Finals. |
| `heat` | character | Name of the heat, session or match group. |
| `match_number` | integer | Number of the water polo match. |
| `start_time` | datetime | Start of the session, heat or match, UTC. |
| `result_status` | character | State of the results, such as OFFICIAL. |
| `home_country_code` | character | Code of the team listed first; null outside water polo. |
| `home_country` | character | Name of the team listed first; null outside water polo. |
| `away_country_code` | character | Code of the team listed second; null outside water polo. |
| `away_country` | character | Name of the team listed second; null outside water polo. |
| `home_score` | integer | Goals of the team listed first, a shootout included. |
| `away_score` | integer | Goals of the team listed second, a shootout included. |
| `home_quarter_1` | integer | Goals of the team listed first in quarter 1. |
| `away_quarter_1` | integer | Goals of the team listed second in quarter 1. |
| `home_quarter_2` | integer | Goals of the team listed first in quarter 2. |
| `away_quarter_2` | integer | Goals of the team listed second in quarter 2. |
| `home_quarter_3` | integer | Goals of the team listed first in quarter 3. |
| `away_quarter_3` | integer | Goals of the team listed second in quarter 3. |
| `home_quarter_4` | integer | Goals of the team listed first in quarter 4. |
| `away_quarter_4` | integer | Goals of the team listed second in quarter 4. |
| `home_shootout` | integer | Shootout goals of the team listed first; null where there was none. |
| `away_shootout` | integer | Shootout goals of the team listed second; null where there was none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `world_aquatics_water_polo_rankings` / `worldAquaticsWaterPoloRankings`

| col_name | type | description |
|---|---|---|
| `rank` | integer | Rank in the event, the table or the ranking. |
| `country_code` | character | Three-letter code of the country the athlete or team competes for. |
| `total_points` | numeric | Points in all, the sum the ranking goes by. |
| `competition` | character | Name of the competition. |
| `city` | character | City of the competition. |
| `host_country_code` | character | Three-letter code of the host country. |
| `phase` | character | Phase of the event, such as Finals. |
| `match_date` | date | Date of the match. |
| `team_a` | character | Country code of the first team. |
| `team_b` | character | Country code of the second team. |
| `result` | character | Score of the match, the first team's goals first. |
| `winner` | character | Country code of the winner. |
| `match_points` | numeric | Ranking points from the match. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/world_aquatics.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
