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


# `sdv.racing` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.racing` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.racing`.

## Native API — NASCAR results files

Flat (non-ESPN) wrappers for [NASCAR results files](https://www.nascar.com). Host: `https://cf.nascar.com`. Each method is exposed under BOTH its snake_case name `nascar_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.racing`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented files behind nascar.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `nascar_cautions` / `nascarCautions` | `https://cf.nascar.com/cacher/{season}/{series_id}/{race_id}/weekend-feed.json` | `season`\*, `race_id`\*, `series_id` | — | `parse_nascar_cautions` | — |
| `nascar_driver_points` / `nascarDriverPoints` | `https://cf.nascar.com/cacher/{season}/{series_id}/final/{series_id}-drivers-points.json` | `season`\*, `series_id` | — | `parse_nascar_driver_points` | — |
| `nascar_drivers` / `nascarDrivers` | `https://cf.nascar.com/cacher/drivers.json` | — | — | `parse_nascar_drivers` | — |
| `nascar_lap_averages` / `nascarLapAverages` | `https://cf.nascar.com/cacher/live/series_{series_id}/{race_id}/lap-averages.json` | `race_id`\*, `series_id` | — | `parse_nascar_lap_averages` | — |
| `nascar_lap_notes` / `nascarLapNotes` | `https://cf.nascar.com/cacher/{season}/{series_id}/{race_id}/lap-notes.json` | `season`\*, `race_id`\*, `series_id` | — | `parse_nascar_lap_notes` | — |
| `nascar_lap_times` / `nascarLapTimes` | `https://cf.nascar.com/cacher/{season}/{series_id}/{race_id}/lap-times.json` | `season`\*, `race_id`\*, `series_id` | — | `parse_nascar_lap_times` | — |
| `nascar_live_feed` / `nascarLiveFeed` | `https://cf.nascar.com/cacher/live/series_{series_id}/{race_id}/live-feed.json` | `race_id`\*, `series_id` | — | `parse_nascar_live_feed` | — |
| `nascar_loop_stats` / `nascarLoopStats` | `https://cf.nascar.com/loopstats/prod/{season}/{series_id}/{race_id}.json` | `season`\*, `race_id`\*, `series_id` | — | `parse_nascar_loop_stats` | — |
| `nascar_manufacturer_points` / `nascarManufacturerPoints` | `https://cf.nascar.com/cacher/{season}/{series_id}/final/{series_id}-manufacturer-points.json` | `season`\*, `series_id` | — | `parse_nascar_manufacturer_points` | — |
| `nascar_owner_points` / `nascarOwnerPoints` | `https://cf.nascar.com/cacher/{season}/{series_id}/final/{series_id}-owners-points.json` | `season`\*, `series_id` | — | `parse_nascar_owner_points` | — |
| `nascar_pit_stops` / `nascarPitStops` | `https://cf.nascar.com/cacher/live/series_{series_id}/{race_id}/live-pit-data.json` | `race_id`\*, `series_id` | — | `parse_nascar_pit_stops` | — |
| `nascar_race_list` / `nascarRaceList` | `https://cf.nascar.com/cacher/{season}/race_list_basic.json` | `season`\* | — | `parse_nascar_race_list` | — |
| `nascar_race_results` / `nascarRaceResults` | `https://cf.nascar.com/cacher/{season}/{series_id}/{race_id}/weekend-feed.json` | `season`\*, `race_id`\*, `series_id` | — | `parse_nascar_race_results` | — |
| `nascar_schedule` / `nascarSchedule` | `https://cf.nascar.com/cacher/{season}/{series_id}/schedule-combined-feed.json` | `season`\*, `series_id` | — | `parse_nascar_schedule` | — |
| `nascar_stage_results` / `nascarStageResults` | `https://cf.nascar.com/cacher/{season}/{series_id}/{race_id}/weekend-feed.json` | `season`\*, `race_id`\*, `series_id` | — | `parse_nascar_stage_results` | — |
| `nascar_tracks` / `nascarTracks` | `https://cf.nascar.com/cacher/tracks.json` | — | — | `parse_nascar_tracks` | — |
| `nascar_weekend_runs` / `nascarWeekendRuns` | `https://cf.nascar.com/cacher/{season}/{series_id}/{race_id}/weekend-feed.json` | `season`\*, `race_id`\*, `series_id` | — | `parse_nascar_weekend_runs` | — |

### Returns — `nascar_cautions` / `nascarCautions`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `caution_number` | integer | Order of the caution in the race, from 1. |
| `start_lap` | integer | First lap of the caution. |
| `end_lap` | integer | Last lap of the caution. |
| `reason` | character | Why the caution was called. |
| `comment` | character | Detail of the caution, usually the cars involved. |
| `beneficiary_car_number` | character | Car that got its lap back (the free pass). |
| `flag_state` | integer | Flag: 1 green, 2 caution, 8 warm-up laps, 9 checkered. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_driver_points` / `nascarDriverPoints`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `position` | integer | Position in the standings. |
| `driver_id` | integer | NASCAR driver id; joins nascar_drivers. |
| `driver_name` | character | Driver's full name. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `manufacturer` | character | Manufacturer name, or NASCAR's short code such as Chv, Frd or Tyt. |
| `points` | integer | Championship points. |
| `points_earned` | integer | Championship points earned in the latest race. |
| `delta_leader` | integer | Points behind the leader, as a negative number. |
| `delta_next` | integer | Points behind the next position up, as a negative number. |
| `starts` | integer | Races started this season. |
| `wins` | integer | Races won this season. |
| `poles` | integer | Poles won this season. |
| `top_5` | integer | Top-five finishes this season. |
| `top_10` | integer | Top-ten finishes this season. |
| `dnf` | integer | Races not finished this season. |
| `laps_led` | integer | Laps the driver led over the season. |
| `stage_points` | integer | Stage points earned over the season. |
| `stage_1_wins` | integer | First stages won this season. |
| `stage_2_wins` | integer | Second stages won this season. |
| `stage_3_wins` | integer | Third stages won this season. |
| `bonus_points` | integer | Bonus points in the total. |
| `playoff_points` | integer | Playoff points carried by the driver. |
| `playoff_rank` | integer | Rank by playoff points. |
| `playoff_race_wins` | integer | Races won in the playoffs. |
| `playoff_stage_wins` | integer | Stages won in the playoffs. |
| `is_clinch` | logical | True once the driver has clinched a playoff place. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_drivers` / `nascarDrivers`

| col_name | type | description |
|---|---|---|
| `driver_id` | integer | NASCAR driver id used by the race functions; null on pages without one. |
| `driver_page_id` | integer | Id of the driver's page on nascar.com, unique in this table. |
| `driver_name` | character | Driver's full name. |
| `first_name` | character | Driver's first name. |
| `last_name` | character | Driver's last name. |
| `series_slug` | character | Series the driver races in, as in nascar.com addresses. |
| `birth_date` | date | Driver's date of birth. |
| `hometown_city` | character | City the driver comes from. |
| `hometown_state` | character | State the driver comes from. |
| `hometown_country` | character | Country the driver comes from. |
| `residing_city` | character | City the driver lives in. |
| `residing_state` | character | State the driver lives in. |
| `residing_country` | character | Country the driver lives in. |
| `crew_chief_name` | character | Name of the crew chief. |
| `rookie_year_series_1` | integer | Rookie season in the Cup Series; null for none. |
| `rookie_year_series_2` | integer | Rookie season in the second-tier series; null for none. |
| `rookie_year_series_3` | integer | Rookie season in the Truck Series; null for none. |
| `twitter_handle` | character | Driver's handle on X (Twitter). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_lap_averages` / `nascarLapAverages`

| col_name | type | description |
|---|---|---|
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `session_name` | character | Name of the practice session. |
| `driver_id` | integer | NASCAR driver id; joins nascar_drivers. |
| `driver_name` | character | Driver's full name. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `manufacturer` | character | Manufacturer name, or NASCAR's short code such as Chv, Frd or Tyt. |
| `sponsor` | character | Primary sponsor on the car. |
| `overall_average` | number | Average of all the car's laps in the session, in seconds. |
| `overall_average_rank` | integer | Rank of the overall average in the session. |
| `best_lap_time` | number | Best lap of the car in seconds. |
| `best_lap_rank` | integer | Rank of the car's best single lap. |
| `best_5_lap_average` | number | Best average over 5 consecutive laps, in seconds. |
| `best_5_lap_rank` | integer | Rank of the 5-lap average. |
| `best_10_lap_average` | number | Best average over 10 consecutive laps, in seconds. |
| `best_10_lap_rank` | integer | Rank of the 10-lap average. |
| `best_15_lap_average` | number | Best average over 15 consecutive laps, in seconds. |
| `best_15_lap_rank` | integer | Rank of the 15-lap average. |
| `best_20_lap_average` | number | Best average over 20 consecutive laps, in seconds. |
| `best_20_lap_rank` | integer | Rank of the 20-lap average. |
| `best_25_lap_average` | number | Best average over 25 consecutive laps, in seconds. |
| `best_25_lap_rank` | integer | Rank of the 25-lap average. |
| `best_30_lap_average` | number | Best average over 30 consecutive laps, in seconds. |
| `best_30_lap_rank` | integer | Rank of the 30-lap average. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_lap_notes` / `nascarLapNotes`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `lap` | integer | Lap the note belongs to; 0 before the start. |
| `note_id` | integer | NASCAR id of the note. |
| `flag_state` | integer | Flag: 1 green, 2 caution, 8 warm-up laps, 9 checkered. |
| `note` | character | Text of the race note. |
| `driver_ids` | list | driver_id of every driver the note names. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_lap_times` / `nascarLapTimes`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `driver_id` | integer | NASCAR driver id; joins nascar_drivers. |
| `driver_name` | character | Driver's full name. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `manufacturer` | character | Manufacturer name, or NASCAR's short code such as Chv, Frd or Tyt. |
| `lap` | integer | Lap number; 0 is the starting grid. |
| `lap_time` | number | Lap time in seconds. |
| `lap_speed` | number | Lap speed in mph. |
| `running_position` | integer | Position on the track at the end of the lap. |
| `flag_state` | integer | Flag: 1 green, 2 caution, 8 warm-up laps, 9 checkered. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_live_feed` / `nascarLiveFeed`

| col_name | type | description |
|---|---|---|
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `run_id` | integer | NASCAR id of the on-track session. |
| `run_name` | character | Name of the on-track session. |
| `run_type` | integer | Session type: 1 practice, 2 qualifying, 3 race. |
| `lap_number` | integer | Leader's lap at the last update. |
| `laps_in_race` | integer | Laps the race is scheduled for at the last update. |
| `laps_to_go` | integer | Laps left at the last update. |
| `flag_state` | integer | Flag: 1 green, 2 caution, 8 warm-up laps, 9 checkered. |
| `stage_number` | integer | Stage of the race, from 1. |
| `running_position` | integer | Position at the last update of the file. |
| `driver_id` | integer | NASCAR driver id; joins nascar_drivers. |
| `driver_name` | character | Driver's full name. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `manufacturer` | character | Manufacturer name, or NASCAR's short code such as Chv, Frd or Tyt. |
| `sponsor` | character | Primary sponsor on the car. |
| `starting_position` | integer | Starting position; 0 for a car that did not make the race. |
| `laps_completed` | integer | Laps the car completed. |
| `laps_led` | integer | Laps the driver led. |
| `delta` | number | Seconds behind the leader; a negative whole number is laps down. |
| `last_lap_time` | number | Time of the car's last lap in seconds. |
| `last_lap_speed` | number | Speed of the car's last lap in mph. |
| `best_lap` | integer | Lap on which the car set its best time. |
| `best_lap_time` | number | Best lap of the car in seconds. |
| `best_lap_speed` | number | Speed of the best lap in mph. |
| `average_speed` | number | The car's average lap speed in mph. |
| `average_restart_speed` | number | Average speed on restarts in mph. |
| `average_running_position` | number | Average running position over the race so far. |
| `fastest_laps_run` | integer | Laps on which the car was the fastest on track. |
| `passes_made` | integer | Green-flag passes made. |
| `times_passed` | integer | Times the car was passed under green. |
| `passing_differential` | integer | Passes made minus times passed. |
| `quality_passes` | integer | Passes of cars running in the top 15 under green. |
| `pit_stop_count` | integer | Pit stops made. |
| `is_on_track` | logical | True when the car was on track at the last update. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_loop_stats` / `nascarLoopStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `race_name` | character | Race name, sponsor included. |
| `driver_id` | integer | NASCAR driver id; joins nascar_drivers. |
| `start_position` | integer | Starting position in the race. |
| `mid_race_position` | integer | Running position at half distance. |
| `finish_position` | integer | Finishing position in the race. |
| `closing_position` | integer | Running position with 10 percent of the race left. |
| `closing_laps_differential` | integer | Positions gained from closing_position to the finish; negative when lost. |
| `best_position` | integer | Best running position in the race. |
| `worst_position` | integer | Worst running position in the race. |
| `average_position` | number | Average running position over the race. |
| `green_flag_passes` | integer | Passes made under green. |
| `green_flag_times_passed` | integer | Times passed under green. |
| `pass_differential` | integer | Green-flag passes minus times passed. |
| `quality_passes` | integer | Passes of cars running in the top 15 under green. |
| `fastest_laps` | integer | Laps on which the driver was the fastest on track. |
| `top_15_laps` | integer | Laps run in the top 15. |
| `laps_led` | integer | Laps the driver led. |
| `laps` | integer | Laps the driver completed. |
| `driver_rating` | number | NASCAR driver rating for the race, 150 at most. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_manufacturer_points` / `nascarManufacturerPoints`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `position` | integer | Position in the standings. |
| `manufacturer` | character | Manufacturer name, or NASCAR's short code such as Chv, Frd or Tyt. |
| `points` | integer | Championship points. |
| `delta_leader` | integer | Points behind the leader, as a negative number. |
| `wins` | integer | Races won this season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_owner_points` / `nascarOwnerPoints`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `position` | integer | Position in the standings. |
| `owner_id` | integer | NASCAR id of the car owner. |
| `owner_name` | character | Name of the car's listed owner. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `points` | integer | Championship points. |
| `delta_leader` | integer | Points behind the leader, as a negative number. |
| `delta_next` | integer | Points behind the next position up, as a negative number. |
| `starts` | integer | Races started this season. |
| `wins` | integer | Races won this season. |
| `poles` | integer | Poles won this season. |
| `top_5` | integer | Top-five finishes this season. |
| `top_10` | integer | Top-ten finishes this season. |
| `dnf` | integer | Races not finished this season. |
| `bonus_points` | integer | Bonus points in the total. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_pit_stops` / `nascarPitStops`

| col_name | type | description |
|---|---|---|
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `driver_name` | character | Driver's full name. |
| `manufacturer` | character | Manufacturer name, or NASCAR's short code such as Chv, Frd or Tyt. |
| `lap` | integer | The car's lap when it came in; 0 before the start. |
| `leader_lap` | integer | The leader's lap when the car came in. |
| `pit_stop_type` | character | FOUR_WHEEL_CHANGE, TWO_WHEEL_CHANGE_LEFT, TWO_WHEEL_CHANGE_RIGHT or OTHER. |
| `pit_in_flag_status` | integer | Flag when the car entered pit road (1 green, 2 caution, 8 warm-up). |
| `pit_out_flag_status` | integer | Flag when the car left pit road (1 green, 2 caution, 8 warm-up). |
| `pit_in_race_time` | number | Race clock when the car entered pit road, in seconds. |
| `pit_out_race_time` | number | Race clock when the car left pit road, in seconds. |
| `total_duration` | number | Whole time on pit road in seconds. |
| `pit_stop_duration` | number | Time stopped in the pit box in seconds. |
| `in_travel_duration` | number | Time from pit entry to the box in seconds. |
| `out_travel_duration` | number | Time from the box to pit exit in seconds. |
| `left_front_tire_changed` | logical | True when the left front tire was changed. |
| `left_rear_tire_changed` | logical | True when the left rear tire was changed. |
| `right_front_tire_changed` | logical | True when the right front tire was changed. |
| `right_rear_tire_changed` | logical | True when the right rear tire was changed. |
| `pit_in_position` | integer | Running position entering pit road. |
| `pit_out_position` | integer | Running position leaving pit road. |
| `positions_gained` | integer | Positions gained on the stop; negative when positions were lost. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_race_list` / `nascarRaceList`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `race_name` | character | Race name, sponsor included. |
| `race_type_id` | integer | 1 for a points race, 2 for an exhibition. |
| `track_id` | integer | NASCAR track id; joins nascar_tracks. |
| `track_name` | character | Name of the track. |
| `race_date` | datetime | Scheduled date and start of the race, Eastern time, without a time zone. |
| `qualifying_date` | datetime | Scheduled date and start of qualifying, Eastern time, without a time zone. |
| `restrictor_plate` | logical | True for a race run under the superspeedway power rules. |
| `scheduled_distance` | number | Advertised race distance in miles. |
| `actual_distance` | number | Distance run in miles, overtime included. |
| `scheduled_laps` | integer | Laps the race was scheduled for. |
| `actual_laps` | integer | Laps run, overtime included. |
| `stage_1_laps` | integer | Length of stage 1 in laps; 0 when the race has no stages. |
| `stage_2_laps` | integer | Length of stage 2 in laps; 0 when the race has no stages. |
| `stage_3_laps` | integer | Length of stage 3 in laps; 0 when the race has no stages. |
| `number_of_cars_in_field` | integer | Cars that started the race. |
| `pole_winner_driver_id` | integer | driver_id of the pole winner. |
| `pole_winner_speed` | number | Pole speed in mph; 0 when there was no timed qualifying. |
| `winner_driver_id` | integer | driver_id of the race winner. |
| `number_of_lead_changes` | integer | Lead changes in the race. |
| `number_of_leaders` | integer | Different drivers who led a lap. |
| `number_of_cautions` | integer | Caution periods in the race. |
| `number_of_caution_laps` | integer | Laps run under caution. |
| `average_speed` | number | Average speed of the race in mph. |
| `total_race_time` | character | Race time as H:MM:SS. |
| `margin_of_victory` | character | Winning margin in seconds, or a phrase such as Under Caution. |
| `playoff_round` | integer | Playoff round the race belongs to; 0 outside the playoffs. |
| `television_broadcaster` | character | Television network showing the race. |
| `radio_broadcaster` | character | Radio network carrying the race. |
| `satellite_radio_broadcaster` | character | Satellite radio service carrying the race. |
| `inspection_complete` | logical | True once post-race inspection has cleared the result. |
| `race_comments` | character | NASCAR's one-paragraph note on the race. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_race_results` / `nascarRaceResults`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `result_id` | integer | NASCAR id of the car's result row. |
| `finishing_position` | integer | Finishing position; 0 for a car that did not make the race. |
| `starting_position` | integer | Starting position; 0 for a car that did not make the race. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `driver_id` | integer | NASCAR driver id; joins nascar_drivers. |
| `driver_name` | character | Driver's full name. |
| `driver_hometown` | character | Driver's hometown, city and state. |
| `team_id` | integer | NASCAR id of the racing team. |
| `team_name` | character | Name of the racing team. |
| `owner_id` | integer | NASCAR id of the car owner. |
| `owner_name` | character | Name of the car's listed owner. |
| `crew_chief_id` | integer | NASCAR id of the crew chief. |
| `crew_chief_name` | character | Name of the crew chief. |
| `car_make` | character | Make of the car: Chevrolet, Ford or Toyota. |
| `car_model` | character | Model of the car, such as Camaro or Mustang. |
| `sponsor` | character | Primary sponsor on the car. |
| `qualifying_order` | integer | Order in which the car went out to qualify. |
| `qualifying_position` | integer | Qualifying position; 0 when not set. |
| `qualifying_speed` | number | Qualifying speed in mph; 0 when not recorded. |
| `laps_completed` | integer | Laps the car completed. |
| `laps_led` | integer | Laps the driver led. |
| `times_led` | integer | Separate times the driver took the lead. |
| `finishing_status` | character | Running at the end, or why the car stopped (Accident, Engine). |
| `laps_behind` | integer | Laps behind the winner at the finish. |
| `time_behind_ms` | integer | Time behind the winner in milliseconds, for cars on the lead lap. |
| `points_earned` | integer | Championship points earned in the race. |
| `playoff_points_earned` | integer | Playoff points earned in the race. |
| `points_position` | integer | Position in the points standings after the race. |
| `disqualified` | logical | True when the result was thrown out in inspection. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_schedule` / `nascarSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `race_name` | character | Race name, sponsor included. |
| `track_id` | integer | NASCAR track id; joins nascar_tracks. |
| `track_name` | character | Name of the track. |
| `race_state` | character | State of the track, two letters. |
| `race_date` | date | Scheduled date and start of the race, Eastern time, without a time zone. |
| `race_start` | datetime | Race start, UTC. |
| `television_broadcaster` | character | Television network showing the race. |
| `radio_broadcaster` | character | Radio network carrying the race. |
| `live_stream` | character | Streaming service carrying the race. |
| `practice_1_start` | datetime | Start of the first practice, UTC. |
| `practice_2_start` | datetime | Start of the second practice, UTC. |
| `practice_3_start` | datetime | Start of the third practice, UTC. |
| `qualifying_start` | datetime | Start of qualifying, UTC. |
| `scheduled_laps` | integer | Laps the race was scheduled for. |
| `actual_laps` | integer | Laps run, overtime included. |
| `average_speed` | number | Average speed of the race in mph. |
| `winner_driver_id` | integer | driver_id of the race winner. |
| `winner_name` | character | Race winner's name; null before the race. |
| `winner_car_number` | character | Race winner's car number. |
| `previous_winner_driver_id` | integer | driver_id of the last winner of this race. |
| `previous_winner_name` | character | Name of the last winner of this race. |
| `in_season_challenge` | logical | True for a race of the In-Season Challenge bracket. |
| `in_season_challenge_round` | character | Round of the In-Season Challenge the race decides. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_stage_results` / `nascarStageResults`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `stage_number` | integer | Stage of the race, from 1. |
| `finishing_position` | integer | Position at the end of the stage. |
| `driver_id` | integer | NASCAR driver id; joins nascar_drivers. |
| `driver_name` | character | Driver's full name. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `stage_points` | integer | Points earned in the stage. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_tracks` / `nascarTracks`

| col_name | type | description |
|---|---|---|
| `track_id` | integer | NASCAR track id; joins nascar_tracks. |
| `track_name` | character | Name of the track. |
| `track_type` | character | Kind of track: Superspeedway, Intermediate, Short Track or Road Course. |
| `track_surface` | character | Racing surface, such as Asphalt or Concrete. |
| `length` | number | Track length in miles. |
| `track_num_turns` | character | Number of turns, as text. |
| `track_banking` | character | Banking of the turns and straights in degrees, as text. |
| `frontstretch_length` | number | Length of the frontstretch in feet. |
| `backstretch_length` | number | Length of the backstretch in feet. |
| `year_built` | integer | Year the track opened. |
| `capacity` | character | Seating capacity, as text. |
| `caution_car_speed` | integer | Pace car speed under caution in mph. |
| `address` | character | Street address of the track. |
| `city` | character | City the track is in. |
| `state` | character | State the track is in, two letters. |
| `zip` | character | Postal code of the track. |
| `track_owner` | character | Company that owns the track. |
| `track_description` | character | NASCAR's short description of the track. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nascar_weekend_runs` / `nascarWeekendRuns`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `series_id` | integer | 1 Cup Series, 2 second-tier series (O'Reilly Auto Parts from 2026, Xfinity before), 3 Truck Series. |
| `race_id` | integer | NASCAR race id, the key every race function takes. |
| `run_id` | integer | NASCAR id of the on-track session. |
| `run_type` | integer | Session type: 1 practice, 2 qualifying, 3 race. |
| `run_name` | character | Name of the on-track session. |
| `run_start` | datetime | Start of the session, UTC. |
| `finishing_position` | integer | Position in the practice or qualifying session. |
| `driver_id` | integer | NASCAR driver id; joins nascar_drivers. |
| `driver_name` | character | Driver's full name. |
| `car_number` | character | Car number as text (05 and 5 are different cars). |
| `manufacturer` | character | Manufacturer name, or NASCAR's short code such as Chv, Frd or Tyt. |
| `best_lap_time` | number | Best lap of the car in seconds. |
| `best_lap_speed` | number | Speed of the best lap in mph. |
| `best_lap_number` | integer | Lap on which the best lap was set. |
| `laps_completed` | integer | Laps the car completed. |
| `delta_leader` | number | Gap to the fastest car; a negative number of seconds. |
| `disqualified` | logical | True when the result was thrown out in inspection. |
| `comment` | character | NASCAR's note on the car's run, when there is one. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — IndyCar results

Flat (non-ESPN) wrappers for [IndyCar results](https://www.indycar.com/results). Host: `https://www.indycar.com/api/results`. Each method is exposed under BOTH its snake_case name `indycar_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.racing`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented routes behind indycar.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `indycar_drivers` / `indycarDrivers` | `https://www.indycar.com/api/results/DriversByYear` | — | `season` → `year`, `series_id` → `id` | `parse_indycar_drivers` | — |
| `indycar_race_points` / `indycarRacePoints` | `https://www.indycar.com/api/results/YearPointSummary` | — | `season` → `year`, `series_id` → `id` | `parse_indycar_race_points` | — |
| `indycar_race_winners` / `indycarRaceWinners` | `https://www.indycar.com/api/results/AllTimeWinnersByYearSeries` | — | `season` → `year`, `series_number` → `series` | `parse_indycar_race_winners` | — |
| `indycar_session_results` / `indycarSessionResults` | `https://www.indycar.com/api/results/EventsSessionDetails` | — | `session_id` → `id` | `parse_indycar_session_results` | — |
| `indycar_sessions` / `indycarSessions` | `https://www.indycar.com/api/results/SeasonDropDown` | — | `series_id` → `id` | `parse_indycar_sessions` | — |
| `indycar_standings` / `indycarStandings` | `https://www.indycar.com/api/results/YearPointSummary` | — | `season` → `year`, `series_id` → `id` | `parse_indycar_standings` | — |

### Returns — `indycar_drivers` / `indycarDrivers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `position` | integer | Position in the points standings. |
| `driver_id` | integer | IndyCar id of the driver. |
| `first_name` | character | Driver's first name. |
| `last_name` | character | Driver's last name. |
| `wins` | integer | Races won this season. |
| `poles` | integer | Poles won this season. |
| `top_5` | integer | Top-five finishes this season. |
| `best_finish` | integer | Best finish of the season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `indycar_race_points` / `indycarRacePoints`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `position` | integer | Finishing position in the race. |
| `driver_name` | character | Driver's full name. |
| `race_number` | integer | Order of the race in the season, from 1. |
| `session_id` | integer | IndyCar session id, the key of indycar_session_results. |
| `track_abbreviation` | character | Three-letter code of the race's track. |
| `track_type` | character | S street course, R road course, O oval, I Indianapolis Motor Speedway. |
| `points` | integer | Championship points scored in the race. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `indycar_race_winners` / `indycarRaceWinners`

| col_name | type | description |
|---|---|---|
| `race_date` | date | Date of the race. |
| `track_name` | character | Name of the track. |
| `track_type` | character | S street course, R road course, O oval, I Indianapolis Motor Speedway. |
| `driver_id` | integer | IndyCar id of the driver. |
| `driver_name` | character | Driver's full name. |
| `team_name` | character | Name of the racing team. |
| `car` | character | Chassis and engine, such as Dallara/Honda. |
| `car_number` | character | Car number as text. |
| `start_position` | integer | Starting position in the race. |
| `average_speed` | number | Average speed in mph. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `indycar_session_results` / `indycarSessionResults`

| col_name | type | description |
|---|---|---|
| `session_id` | integer | IndyCar session id, the key of indycar_session_results. |
| `event_name` | character | Name of the event. |
| `session_name` | character | Name of the session, such as Race or Final Practice. |
| `session_type` | character | R race, Q qualifying, P practice. |
| `session_date` | date | Date of the session. |
| `track_type` | character | S street course, R road course, O oval, I Indianapolis Motor Speedway. |
| `position` | integer | Finishing position in the session. |
| `start_position` | integer | Starting position in the race. |
| `driver_id` | integer | IndyCar id of the driver. |
| `driver_name` | character | Driver's full name. |
| `car_number` | character | Car number as text. |
| `team_name` | character | Name of the racing team. |
| `laps_completed` | integer | Laps the car completed. |
| `laps_down` | integer | Laps behind the winner. |
| `elapsed_time` | character | Total time as HH:MM:SS.ffff. |
| `difference` | character | Gap to the leader in seconds, or in laps, as published. |
| `best_lap_time` | character | Best lap as MM:SS.ffff. |
| `best_speed` | number | Speed of the best lap in mph. |
| `best_lap_number` | integer | Lap on which the best lap was set; practice and qualifying only. |
| `average_speed` | number | Average speed in mph. |
| `qualifying_lap_1` | number | Speed of qualifying lap 1 in mph; Indianapolis-style qualifying only. |
| `qualifying_lap_2` | number | Speed of qualifying lap 2 in mph; Indianapolis-style qualifying only. |
| `qualifying_lap_3` | number | Speed of qualifying lap 3 in mph; Indianapolis-style qualifying only. |
| `qualifying_lap_4` | number | Speed of qualifying lap 4 in mph; Indianapolis-style qualifying only. |
| `times_led` | integer | Separate times the driver took the lead. |
| `laps_led` | integer | Laps the driver led. |
| `pit_stops` | integer | Pit stops made in the race. |
| `status` | character | Running at the end, or why the car stopped. |
| `points_earned` | integer | Championship points earned in the session. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `indycar_sessions` / `indycarSessions`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `event_id` | integer | IndyCar event (race weekend) id. |
| `event_name` | character | Name of the event. |
| `session_id` | integer | IndyCar session id, the key of indycar_session_results. |
| `session_name` | character | Name of the session, such as Race or Final Practice. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `indycar_standings` / `indycarStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year, such as 2026. |
| `position` | integer | Position in the points standings. |
| `driver_name` | character | Driver's full name. |
| `points` | integer | Championship points for the season. |
| `oval_points` | integer | Points scored on ovals. |
| `road_points` | integer | Points scored on road and street courses. |
| `wins` | integer | Races won this season. |
| `poles` | integer | Poles won this season. |
| `top_5` | integer | Top-five finishes this season. |
| `best_finish` | integer | Best finish of the season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — MotoGP results API

Flat (non-ESPN) wrappers for [MotoGP results API](https://www.motogp.com/en/gp-results). Host: `https://api.motogp.pulselive.com/motogp`. Each method is exposed under BOTH its snake_case name `motogp_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.racing`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented API behind motogp.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `motogp_categories` / `motogpCategories` | `https://api.motogp.pulselive.com/motogp/v1/results/categories` | — | `season_id` → `seasonUuid` | `parse_motogp_categories` | — |
| `motogp_events` / `motogpEvents` | `https://api.motogp.pulselive.com/motogp/v1/results/events` | — | `season_id` → `seasonUuid`, `is_finished` → `isFinished` | `parse_motogp_events` | — |
| `motogp_grid` / `motogpGrid` | `https://api.motogp.pulselive.com/motogp/v1/results/event/{event_id}/category/{category_id}/grid` | `event_id`\*, `category_id`\* | — | `parse_motogp_grid` | — |
| `motogp_live_timing` / `motogpLiveTiming` | `https://api.motogp.pulselive.com/motogp/v1/timing-gateway/livetiming-lite` | — | — | `parse_motogp_live_timing` | — |
| `motogp_riders` / `motogpRiders` | `https://api.motogp.pulselive.com/motogp/v1/riders` | — | — | `parse_motogp_riders` | — |
| `motogp_seasons` / `motogpSeasons` | `https://api.motogp.pulselive.com/motogp/v1/results/seasons` | — | — | `parse_motogp_seasons` | — |
| `motogp_session_results` / `motogpSessionResults` | `https://api.motogp.pulselive.com/motogp/v1/results/session/{session_id}/classification` | `session_id`\* | `test` | `parse_motogp_session_results` | — |
| `motogp_sessions` / `motogpSessions` | `https://api.motogp.pulselive.com/motogp/v1/results/sessions` | — | `event_id` → `eventUuid`, `category_id` → `categoryUuid` | `parse_motogp_sessions` | — |
| `motogp_standings` / `motogpStandings` | `https://api.motogp.pulselive.com/motogp/v2/results/world-standings` | — | `season_id` → `season`, `category_id` → `category`, `standings_type` → `type` | `parse_motogp_standings` | — |

### Returns — `motogp_categories` / `motogpCategories`

| col_name | type | description |
|---|---|---|
| `category_id` | character | Class id (UUID); it changes every season. |
| `category_name` | character | Class name, such as MotoGP, Moto2 or Moto3. |
| `legacy_id` | integer | Older numeric id of the class. |
| `season_id` | character | Season id (UUID), the key of the season functions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `motogp_events` / `motogpEvents`

| col_name | type | description |
|---|---|---|
| `event_id` | character | Event id (UUID), the key of motogp_sessions and motogp_grid. |
| `season` | integer | Season year, such as 2026. |
| `season_id` | character | Season id (UUID), the key of the season functions. |
| `event_name` | character | Name of the event. |
| `short_name` | character | Three-letter code of the event. |
| `sponsored_name` | character | Event name with its title sponsor. |
| `date_start` | date | First day of the event. |
| `date_end` | date | Last day of the event. |
| `status` | character | State of the event or session, such as FINISHED. |
| `test` | logical | True for a test rather than a Grand Prix. |
| `circuit_id` | character | Circuit id (UUID). |
| `circuit_name` | character | Name of the circuit. |
| `circuit_place` | character | Town the circuit is in. |
| `country` | character | Country, two-letter code. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `motogp_grid` / `motogpGrid`

| col_name | type | description |
|---|---|---|
| `event_id` | character | Event id (UUID), the key of motogp_sessions and motogp_grid. |
| `category_id` | character | Class id (UUID); it changes every season. |
| `position` | integer | Position on the starting grid. |
| `rider_id` | character | Rider id (UUID). |
| `rider_legacy_id` | integer | Older numeric rider id; the only one live timing carries. |
| `rider_name` | character | Rider's full name. |
| `rider_country` | character | Rider's country, two-letter code. |
| `team_name` | character | Name of the team. |
| `qualifying_time` | character | Qualifying lap that set the grid place. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `motogp_live_timing` / `motogpLiveTiming`

| col_name | type | description |
|---|---|---|
| `category` | character | Class on the timing board. |
| `event_name` | character | Name of the event. |
| `circuit_name` | character | Name of the circuit. |
| `session_name` | character | Name of the session on the timing board. |
| `session_status` | character | Session state code; F is finished. |
| `position` | integer | Position on the timing board. |
| `rider_legacy_id` | integer | Older numeric rider id; the only one live timing carries. |
| `first_name` | character | Rider's first name. |
| `last_name` | character | Rider's last name. |
| `rider_number` | integer | Number on the rider's bike. |
| `rider_nation` | character | Rider's nation, three-letter code. |
| `team_name` | character | Name of the team. |
| `constructor_name` | character | Constructor, such as Ducati or KTM. |
| `best_lap_time` | character | Rider's best lap as MM:SS.fff; practice and qualifying. |
| `best_lap_number` | integer | Lap on which the best lap was set. |
| `last_lap_time` | character | Rider's last lap as M'SS.fff. |
| `last_lap_number` | integer | Number of the rider's last lap. |
| `gap_first` | character | Gap to the leader in seconds, as text. |
| `gap_previous` | character | Gap to the rider ahead in seconds, as text. |
| `on_pit` | logical | True when the rider is in the pits. |
| `status` | character | CL for a classified rider, NC for one who is not. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `motogp_riders` / `motogpRiders`

| col_name | type | description |
|---|---|---|
| `rider_id` | character | Rider id (UUID). |
| `rider_legacy_id` | integer | Older numeric rider id; the only one live timing carries. |
| `first_name` | character | Rider's first name. |
| `last_name` | character | Rider's last name. |
| `nickname` | character | Rider's nickname or short code. |
| `birth_date` | date | Rider's date of birth. |
| `birth_city` | character | Town the rider was born in. |
| `country` | character | Country, two-letter code. |
| `rider_number` | integer | Number on the rider's bike. |
| `category_name` | character | Class name, such as MotoGP, Moto2 or Moto3. |
| `team_name` | character | Name of the team. |
| `constructor_name` | character | Constructor, such as Ducati or KTM. |
| `contract_type` | character | Official, Substitute, Wildcard or Test. |
| `in_grid` | logical | True for a rider on the permanent grid. |
| `start_year` | integer | Year of the rider's first championship start. |
| `retired` | logical | True for a retired rider. |
| `retired_year` | integer | Year the rider retired; null while active. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `motogp_seasons` / `motogpSeasons`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id (UUID), the key of the season functions. |
| `season` | integer | Season year, such as 2026. |
| `current` | logical | True for the season being raced. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `motogp_session_results` / `motogpSessionResults`

| col_name | type | description |
|---|---|---|
| `session_id` | character | Session id (UUID), the key of motogp_session_results. |
| `position` | integer | Position in the session; null for an unclassified rider. |
| `rider_id` | character | Rider id (UUID). |
| `rider_legacy_id` | integer | Older numeric rider id; the only one live timing carries. |
| `rider_name` | character | Rider's full name. |
| `rider_country` | character | Rider's country, two-letter code. |
| `rider_number` | integer | Number on the rider's bike. |
| `team_id` | character | Team id (UUID). |
| `team_name` | character | Name of the team. |
| `constructor_id` | character | Constructor id (UUID). |
| `constructor_name` | character | Constructor, such as Ducati or KTM. |
| `total_laps` | integer | Laps the rider completed. |
| `time` | character | Race time as MM:SS.fff; null outside races. |
| `gap_first` | character | Gap to the leader in seconds, as text. |
| `gap_previous` | character | Gap to the rider ahead in seconds, as text. |
| `laps_behind` | integer | Laps behind the winner. |
| `average_speed` | number | Average speed in km/h. |
| `best_lap_time` | character | Rider's best lap as MM:SS.fff; practice and qualifying. |
| `best_lap_number` | integer | Lap on which the best lap was set. |
| `top_speed` | number | Top speed in km/h; practice and qualifying. |
| `points` | integer | Championship points scored in the session. |
| `status` | character | INSTND for a classified rider, OUTSTND for one who was not. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `motogp_sessions` / `motogpSessions`

| col_name | type | description |
|---|---|---|
| `session_id` | character | Session id (UUID), the key of motogp_session_results. |
| `event_id` | character | Event id (UUID), the key of motogp_sessions and motogp_grid. |
| `category_id` | character | Class id (UUID); it changes every season. |
| `category_name` | character | Class name, such as MotoGP, Moto2 or Moto3. |
| `session_type` | character | FP free practice, PR practice, Q qualifying, SPR sprint, WUP warm-up, RAC race. |
| `session_number` | integer | Number within the session type, as in Q1 and Q2; null when there is one. |
| `session_start` | datetime | Start of the session, UTC. |
| `status` | character | State of the event or session, such as FINISHED. |
| `circuit` | character | Name of the circuit. |
| `track_condition` | character | Track condition, such as Dry or Wet. |
| `weather` | character | Weather during the session. |
| `air_temperature` | character | Air temperature in Celsius, as published with its sign. |
| `ground_temperature` | character | Track temperature in Celsius, as published with its sign. |
| `humidity` | character | Relative humidity, as published with its percent sign. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `motogp_standings` / `motogpStandings`

| col_name | type | description |
|---|---|---|
| `season_id` | character | Season id (UUID), the key of the season functions. |
| `category_id` | character | Class id (UUID); it changes every season. |
| `type` | character | Which championship the row belongs to: rider, constructor or team. |
| `position` | integer | Position in the championship. |
| `rider_id` | character | Rider id (UUID). |
| `rider_legacy_id` | integer | Older numeric rider id; the only one live timing carries. |
| `rider_name` | character | Rider's full name. |
| `rider_country` | character | Rider's country, two-letter code. |
| `constructor_id` | character | Constructor id (UUID). |
| `constructor_name` | character | Constructor, such as Ducati or KTM. |
| `team_name` | character | Name of the team. |
| `points` | integer | Championship points for the season. |
| `points_behind_first` | integer | Points behind the championship leader. |
| `points_behind_previous` | integer | Points behind the next position up. |
| `race_wins` | integer | Grands Prix won this season. |
| `podiums` | integer | Podium finishes in Grands Prix this season. |
| `sprint_wins` | integer | Sprints won this season. |
| `sprint_podiums` | integer | Podium finishes in sprints this season. |
| `position_change` | integer | Places gained since the previous round; negative when lost. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/nascar.yaml (vendored from sdv-py) + tools/codegen/endpoints/indycar.yaml (vendored from sdv-py) + tools/codegen/endpoints/motogp.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
