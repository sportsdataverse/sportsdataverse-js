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


# `sdv.mma` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.mma` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.mma`.

## Native API — UFC event statistics files

Flat (non-ESPN) wrappers for [UFC event statistics files](https://www.ufc.com/events). Host: `https://d29dxerjsp82wz.cloudfront.net/api/v3`. Each method is exposed under BOTH its snake_case name `ufc_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.mma`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented files behind ufc.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `ufc_event` / `ufcEvent` | `https://d29dxerjsp82wz.cloudfront.net/api/v3/event/live/{event_id}.json` | `event_id`\* | — | `parse_ufc_event` | — |
| `ufc_fight_stats` / `ufcFightStats` | `https://d29dxerjsp82wz.cloudfront.net/api/v3/fight/live/{fight_id}.json` | `fight_id`\* | — | `parse_ufc_fight_stats` | — |
| `ufc_fighters` / `ufcFighters` | `https://d29dxerjsp82wz.cloudfront.net/api/v3/event/live/{event_id}.json` | `event_id`\* | — | `parse_ufc_fighters` | — |
| `ufc_scorecards` / `ufcScorecards` | `https://d29dxerjsp82wz.cloudfront.net/api/v3/event/live/{event_id}.json` | `event_id`\* | — | `parse_ufc_scorecards` | — |

### Returns — `ufc_event` / `ufcEvent`

| col_name | type | description |
|---|---|---|
| `event_id` | integer | UFC id of the event, the key of the event functions. |
| `event_name` | character | Name of the card. |
| `event_start` | datetime | Start of the event, UTC. |
| `venue` | character | Arena the card is held in. |
| `city` | character | City the card is held in. |
| `country` | character | Country the card is held in. |
| `fight_id` | integer | UFC bout id, the key of ufc_fight_stats. |
| `bout_order` | integer | Place on the card; 1 is the main event. |
| `card_segment` | character | Part of the card: Main, Prelims1 or Prelims2. |
| `segment_start` | datetime | Start of that part of the card, UTC. |
| `broadcaster` | character | Broadcaster of that part of the card. |
| `status` | character | State of the bout, such as Final or Upcoming. |
| `weight_class` | character | Weight class of the bout. |
| `weight_limits` | character | Weight range of the class in pounds. |
| `possible_rounds` | integer | Rounds the bout is scheduled for. |
| `red_fighter_id` | integer | UFC fighter id of the red corner. |
| `red_mma_id` | integer | Second id of the red corner in the feed. |
| `red_name` | character | Fighter in the red corner. |
| `red_outcome` | character | Result for the red corner. |
| `blue_fighter_id` | integer | UFC fighter id of the blue corner. |
| `blue_mma_id` | integer | Second id of the blue corner in the feed. |
| `blue_name` | character | Fighter in the blue corner. |
| `blue_outcome` | character | Result for the blue corner. |
| `method` | character | How the bout ended, such as KO/TKO, Submission or Decision - Split. |
| `ending_round` | integer | Round the bout ended in. |
| `ending_time` | character | Time in the round when the bout ended, M:SS. |
| `ending_strike` | character | Strike that ended the bout. |
| `ending_target` | character | Where the ending strike landed. |
| `ending_position` | character | Position the ending came from. |
| `ending_submission` | character | Submission that ended the bout. |
| `ending_notes` | character | Extra note on the ending, such as Corner Stoppage. |
| `fight_of_the_night` | logical | True when the bout won the Fight of the Night bonus. |
| `referee_id` | integer | UFC id of the referee. |
| `referee_name` | character | Referee's full name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ufc_fight_stats` / `ufcFightStats`

| col_name | type | description |
|---|---|---|
| `event_id` | integer | UFC id of the event, the key of the event functions. |
| `fight_id` | integer | UFC bout id, the key of ufc_fight_stats. |
| `fighter_id` | integer | UFC id of the fighter. |
| `fighter_name` | character | Fighter's full name. |
| `corner` | character | Red or Blue corner. |
| `round` | integer | Round number; null on the row with the whole bout. |
| `knockdowns` | integer | Knockdowns scored by the fighter. |
| `total_strikes_attempted` | integer | All strikes attempted, significant or not. |
| `total_strikes_landed` | integer | All strikes landed, significant or not. |
| `total_head_strikes_attempted` | integer | All strikes to the head attempted. |
| `total_head_strikes_landed` | integer | All strikes to the head landed. |
| `total_body_strikes_attempted` | integer | All strikes to the body attempted. |
| `total_body_strikes_landed` | integer | All strikes to the body landed. |
| `total_leg_strikes_attempted` | integer | All strikes to the leg attempted. |
| `total_leg_strikes_landed` | integer | All strikes to the leg landed. |
| `total_clinch_strikes_attempted` | integer | All strikes attempted in the clinch. |
| `total_clinch_strikes_landed` | integer | All strikes landed in the clinch. |
| `total_ground_strikes_attempted` | integer | All strikes attempted on the ground. |
| `total_ground_strikes_landed` | integer | All strikes landed on the ground. |
| `sig_strikes_attempted` | integer | Significant strikes attempted. |
| `sig_strikes_landed` | integer | Significant strikes landed. |
| `sig_head_strikes_attempted` | integer | Significant strikes to the head attempted. |
| `sig_head_strikes_landed` | integer | Significant strikes to the head landed. |
| `sig_body_strikes_attempted` | integer | Significant strikes to the body attempted. |
| `sig_body_strikes_landed` | integer | Significant strikes to the body landed. |
| `sig_leg_strikes_attempted` | integer | Significant strikes to the leg attempted. |
| `sig_leg_strikes_landed` | integer | Significant strikes to the leg landed. |
| `sig_distance_strikes_attempted` | integer | Significant strikes attempted at distance. |
| `sig_distance_strikes_landed` | integer | Significant strikes landed at distance. |
| `sig_clinch_strikes_attempted` | integer | Significant strikes attempted in the clinch. |
| `sig_clinch_strikes_landed` | integer | Significant strikes landed in the clinch. |
| `sig_ground_strikes_attempted` | integer | Significant strikes attempted on the ground. |
| `sig_ground_strikes_landed` | integer | Significant strikes landed on the ground. |
| `sig_distance_head_strikes_attempted` | integer | Significant strikes to the head attempted at distance. |
| `sig_distance_head_strikes_landed` | integer | Significant strikes to the head landed at distance. |
| `sig_distance_body_strikes_attempted` | integer | Significant strikes to the body attempted at distance. |
| `sig_distance_body_strikes_landed` | integer | Significant strikes to the body landed at distance. |
| `sig_distance_leg_strikes_attempted` | integer | Significant strikes to the leg attempted at distance. |
| `sig_distance_leg_strikes_landed` | integer | Significant strikes to the leg landed at distance. |
| `sig_clinch_head_strikes_attempted` | integer | Significant strikes to the head attempted in the clinch. |
| `sig_clinch_head_strikes_landed` | integer | Significant strikes to the head landed in the clinch. |
| `sig_clinch_body_strikes_attempted` | integer | Significant strikes to the body attempted in the clinch. |
| `sig_clinch_body_strikes_landed` | integer | Significant strikes to the body landed in the clinch. |
| `sig_clinch_leg_strikes_attempted` | integer | Significant strikes to the leg attempted in the clinch. |
| `sig_clinch_leg_strikes_landed` | integer | Significant strikes to the leg landed in the clinch. |
| `sig_ground_head_strikes_attempted` | integer | Significant strikes to the head attempted on the ground. |
| `sig_ground_head_strikes_landed` | integer | Significant strikes to the head landed on the ground. |
| `sig_ground_body_strikes_attempted` | integer | Significant strikes to the body attempted on the ground. |
| `sig_ground_body_strikes_landed` | integer | Significant strikes to the body landed on the ground. |
| `sig_ground_leg_strikes_attempted` | integer | Significant strikes to the leg attempted on the ground. |
| `sig_ground_leg_strikes_landed` | integer | Significant strikes to the leg landed on the ground. |
| `takedowns_attempted` | integer | Takedowns the fighter tried. |
| `takedowns_landed` | integer | Takedowns the fighter completed. |
| `reversals` | integer | Reversals by the fighter. |
| `submissions_attempted` | integer | Submissions the fighter tried. |
| `neutral_seconds` | integer | Seconds in which neither fighter had control. |
| `standing_seconds` | integer | Seconds the bout was standing. |
| `distance_seconds` | integer | Seconds the bout was at distance. |
| `clinch_seconds` | integer | Seconds the bout was in the clinch. |
| `ground_seconds` | integer | Seconds the bout was on the ground. |
| `control_seconds` | integer | Seconds the fighter had control. |
| `clinch_control_seconds` | integer | Seconds of control in the clinch. |
| `ground_control_seconds` | integer | Seconds of control on the ground. |
| `misc_ground_control_seconds` | integer | Seconds of ground control in no named position. |
| `guard_control_seconds` | integer | Seconds of control from inside the guard. |
| `half_guard_control_seconds` | integer | Seconds of control from half guard. |
| `side_control_seconds` | integer | Seconds of control from side control. |
| `mount_control_seconds` | integer | Seconds of control from mount. |
| `back_control_seconds` | integer | Seconds of control from the back. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ufc_fighters` / `ufcFighters`

| col_name | type | description |
|---|---|---|
| `event_id` | integer | UFC id of the event, the key of the event functions. |
| `fight_id` | integer | UFC bout id, the key of ufc_fight_stats. |
| `fighter_id` | integer | UFC id of the fighter. |
| `mma_id` | integer | Second fighter id the UFC's feed carries. |
| `fighter_name` | character | Fighter's full name. |
| `nickname` | character | Fighter's nickname. |
| `corner` | character | Red or Blue corner. |
| `outcome` | character | Win, Loss, Draw or No Contest. |
| `wins` | integer | Career wins listed for the fighter. |
| `losses` | integer | Career losses listed for the fighter. |
| `draws` | integer | Career draws listed for the fighter. |
| `no_contests` | integer | Career no contests listed for the fighter. |
| `birth_date` | date | Fighter's date of birth. |
| `age` | integer | Fighter's age when the file was read, not on fight night. |
| `stance` | character | Orthodox, Southpaw or Switch. |
| `height` | number | Height in inches. |
| `reach` | number | Reach in inches. |
| `weight` | number | Weight listed for the fighter in pounds. |
| `weigh_in` | number | Weight at the official weigh-in in pounds. |
| `born_city` | character | City the fighter was born in. |
| `born_country` | character | Country the fighter was born in. |
| `fighting_out_of_city` | character | City the fighter represents. |
| `fighting_out_of_country` | character | Country the fighter represents. |
| `knockout_of_the_night` | logical | True when the fighter won a Knockout of the Night bonus. |
| `submission_of_the_night` | logical | True when the fighter won a Submission of the Night bonus. |
| `performance_of_the_night` | logical | True when the fighter won a Performance of the Night bonus. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ufc_scorecards` / `ufcScorecards`

| col_name | type | description |
|---|---|---|
| `event_id` | integer | UFC id of the event, the key of the event functions. |
| `fight_id` | integer | UFC bout id, the key of ufc_fight_stats. |
| `judge_id` | integer | UFC id of the judge. |
| `judge_name` | character | Judge's full name. |
| `fighter_id` | integer | UFC id of the fighter. |
| `score` | integer | Judge's total for the fighter over the bout. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/ufc.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
