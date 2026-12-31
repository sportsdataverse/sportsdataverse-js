---
title: elh
sidebar_label: elh
sidebar_position: 91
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


# `elh` — native provider reference

- **namespace:** `sdv.elh` *(standalone — not an ESPN league)*
- **families:** hokej.cz (Czech Extraliga)
- **wrappers:** 8 native

`elh` is a Hockey provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.elh`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.elh.elhEvents({ match_id: 2928321, parsed: true });
```

## Native API — hokej.cz (Czech Extraliga)

Flat (non-ESPN) wrappers for [hokej.cz (Czech Extraliga)](https://www.hokej.cz). Host: `https://s3-eu-west-1.amazonaws.com/hokej.cz`. Each method is exposed under BOTH its snake_case name `elh_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.elh`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `elh_events` / `elhEvents` | `https://s3-eu-west-1.amazonaws.com/hokej.cz/visualization/events/{match_id}.json` | `match_id`\* | — | `parse_elh_events` | — |
| `elh_list_objects` / `elhListObjects` | `https://s3-eu-west-1.amazonaws.com/hokej.cz/` | — | `prefix`, `delimiter`, `marker`, `max_keys` → `max-keys`, `list_type` → `list-type`, `continuation_token` → `continuation-token`, `start_after` → `start-after` | `parse_elh_game_ids` | — |
| `elh_pbp` / `elhPbp` | `https://s3-eu-west-1.amazonaws.com/hokej.cz/match/{season}/full/{match_id}.json` | `season`\*, `match_id`\* | — | `parse_elh_pbp` | — |
| `elh_pbp_goals` / `elhPbpGoals` | `https://s3-eu-west-1.amazonaws.com/hokej.cz/match/{season}/full/{match_id}.json` | `season`\*, `match_id`\* | — | `parse_elh_pbp_goals` | — |
| `elh_pbp_latest` / `elhPbpLatest` | `https://s3-eu-west-1.amazonaws.com/hokej.cz/match/{season}/short/{match_id}.json` | `season`\*, `match_id`\* | — | `parse_elh_pbp` | — |
| `elh_pbp_mobile` / `elhPbpMobile` | `https://s3-eu-west-1.amazonaws.com/hokej.cz/match/{season}/mobile/{match_id}.json` | `season`\*, `match_id`\* | — | `parse_elh_pbp_mobile` | — |
| `elh_scoreboard` / `elhScoreboard` | `https://json.esports.cz/hokejcz/scoreboard/{date}.json` | `date`\* | — | `parse_elh_scoreboard` | — |
| `elh_shots` / `elhShots` | `https://s3-eu-west-1.amazonaws.com/hokej.cz/visualization/shots/{match_id}.json` | `match_id`\* | — | `parse_elh_shots` | — |

### Returns — `elh_events` / `elhEvents`

| col_name | type | description |
|---|---|---|
| `start_date` | character | Scheduled start, local YYYY-MM-DD HH:MM. |
| `team_side` | character | The team's side: home or away. |
| `team_name` | character | Team full (official) name. |
| `team_score` | integer | The team's final goals. |
| `minute` | integer | Game minute (1-60), the end of which the totals run to. |
| `shots` | integer | Cumulative shot attempts up to the end of the minute. |
| `shots_on_goal` | integer | Cumulative shots on goal up to the end of the minute. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `elh_list_objects` / `elhListObjects`

| col_name | type | description |
|---|---|---|
| `hokejcz_game_id` | integer | hokej.cz game id (the S3 file name; shots match.id, scoreboard hokejcz_id). Int64. |
| `key` | character | S3 object key, e.g. match/2026/full/2928255.json. |
| `last_modified` | character | Last write of the object, ISO-8601 UTC. |
| `size` | integer | Object size in bytes (a few hundred bytes = a file written ahead of the game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `elh_pbp` / `elhPbp`

| col_name | type | description |
|---|---|---|
| `comment_id` | integer | Onlajny commentary entry id (Int64); equals the mobile file's comment id. |
| `sort_order` | integer | Provider sort key (Int64); ascending = chronological, the order rows are returned in. |
| `event_type` | character | Entry kind: goal, penalty, time (period start/end), important, normal, expertComment. |
| `label2` | character | Secondary label; empty (null) in every sample. |
| `time_type` | character | For time entries: begin or end of a period; null otherwise. |
| `phase` | character | Phase of a clockless entry: 0 pre-game, 1INT / 2INT intermissions, 3PER third period, ERT after the game (meanings inferred from the entries, undocumented); null when the entry has a clock. |
| `clock` | character | Elapsed game clock mm:ss (00:01 = game start); null on a clockless entry. |
| `game_seconds` | integer | Seconds from the start of the game. |
| `period` | integer | Period number derived from the game clock (20-minute periods; 4 = overtime); null on a clockless entry. |
| `home_score` | integer | Home goals (after the entry on play-by-play rows; final on the scoreboard). |
| `away_score` | integer | Away goals (after the entry on play-by-play rows; final on the scoreboard). |
| `home_shootout_score` | integer | Home shootout goals after the entry (0 without a shootout). |
| `away_shootout_score` | integer | Away shootout goals after the entry (0 without a shootout). |
| `event_id` | integer | Onlajny event id of a goal or penalty (Int64); null on other entries. |
| `onlajny_team_id` | integer | Onlajny team id of the team credited with the goal or penalty (Sparta = 156); NOT the hokej.cz team id. The scoreboard maps it. |
| `onlajny_team_global_id` | integer | Onlajny global team id (equal to onlajny_team_id in every sample). |
| `team_code` | character | Team code of the credited team, e.g. SPA (same as the shots / scoreboard codes). |
| `onlajny_player1_id` | integer | Onlajny player id of slot 1 (goal scorer / penalized player); NOT the hokej.cz id of the shots; null for an unused slot. |
| `onlajny_player1_global_id` | integer | Onlajny GLOBAL player id of slot 1 (goal scorer / penalized player); can differ from onlajny_player1_id (Hradec 48287 / 76559). |
| `player1_name` | character | Display name of slot 1 (goal scorer / penalized player). |
| `player1_first_name` | character | Given name of slot 1 (goal scorer / penalized player); null in 2016-17. |
| `player1_last_name` | character | Family name of slot 1 (goal scorer / penalized player); null in 2016-17. |
| `onlajny_player2_id` | integer | Onlajny player id of slot 2 (first assist); NOT the hokej.cz id of the shots; null for an unused slot. |
| `onlajny_player2_global_id` | integer | Onlajny GLOBAL player id of slot 2 (first assist); can differ from onlajny_player2_id (Hradec 48287 / 76559). |
| `player2_name` | character | Display name of slot 2 (first assist). |
| `player2_first_name` | character | Given name of slot 2 (first assist); null in 2016-17. |
| `player2_last_name` | character | Family name of slot 2 (first assist); null in 2016-17. |
| `onlajny_player3_id` | integer | Onlajny player id of slot 3 (second assist); NOT the hokej.cz id of the shots; null for an unused slot. |
| `onlajny_player3_global_id` | integer | Onlajny GLOBAL player id of slot 3 (second assist); can differ from onlajny_player3_id (Hradec 48287 / 76559). |
| `player3_name` | character | Display name of slot 3 (second assist). |
| `player3_first_name` | character | Given name of slot 3 (second assist); null in 2016-17. |
| `player3_last_name` | character | Family name of slot 3 (second assist); null in 2016-17. |
| `no_assist` | integer | Unassisted flag on slot 1 (0 in every sample; 1 = unassisted is inferred, unobserved). Absent before 2026-27 samples. |
| `penalty_minutes` | integer | Penalty minutes of the penalized player (player1); two penalties are summed. Null in 2016-17. |
| `penalty_offense` | character | Czech offense code(s), e.g. VYSH (high sticking), PODR (tripping); comma-joined for two penalties. Null in 2016-17. |
| `strength` | character | Strength of a goal: EQ (read as even strength; inferred, the only value observed). Null where the on-ice block is absent (all of 2016-17). |
| `message` | character | Czech commentary text (may contain \<br /\>). |
| `written` | character | When the entry was written, local time YYYY-MM-DD HH:MM:SS. |
| `last_change` | character | Last edit of the entry, local time YYYY-MM-DD HH:MM:SS. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `elh_pbp_goals` / `elhPbpGoals`

| col_name | type | description |
|---|---|---|
| `comment_id` | integer | Onlajny commentary entry id (Int64); equals the mobile file's comment id. |
| `event_id` | integer | Onlajny event id of a goal or penalty (Int64); null on other entries. |
| `clock` | character | Elapsed game clock mm:ss (00:01 = game start); null on a clockless entry. |
| `game_seconds` | integer | Seconds from the start of the game. |
| `period` | integer | Period number derived from the game clock (20-minute periods; 4 = overtime); null on a clockless entry. |
| `strength` | character | Strength of a goal: EQ (read as even strength; inferred, the only value observed). Null where the on-ice block is absent (all of 2016-17). |
| `home_score` | integer | Home goals (after the entry on play-by-play rows; final on the scoreboard). |
| `away_score` | integer | Away goals (after the entry on play-by-play rows; final on the scoreboard). |
| `scoring_onlajny_team_id` | integer | Onlajny team id of the scoring team. |
| `scoring_team_code` | character | Team code of the scoring team, e.g. SPA. |
| `on_ice_onlajny_team_id` | integer | Onlajny team id of the on-ice player's team; null for a goal without the on-ice block (2016-17). |
| `on_ice_team_code` | character | Team code of the on-ice player's team. |
| `is_scoring_team` | logical | True when the on-ice player is on the scoring team. |
| `slot` | integer | Player slot within the team's on-ice block (1-6). |
| `onlajny_player_id` | integer | Onlajny player id of the on-ice player (per competition, inferred); NOT the hokej.cz player id of the shots. |
| `onlajny_player_global_id` | integer | Onlajny GLOBAL player id of the on-ice player; can differ from onlajny_player_id for the same player. |
| `player_name` | character | On-ice player's display name (surname). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `elh_pbp_latest` / `elhPbpLatest`

| col_name | type | description |
|---|---|---|
| `comment_id` | integer | Onlajny commentary entry id (Int64); equals the mobile file's comment id. |
| `sort_order` | integer | Provider sort key (Int64); ascending = chronological, the order rows are returned in. |
| `event_type` | character | Entry kind: goal, penalty, time (period start/end), important, normal, expertComment. |
| `label2` | character | Secondary label; empty (null) in every sample. |
| `time_type` | character | For time entries: begin or end of a period; null otherwise. |
| `phase` | character | Phase of a clockless entry: 0 pre-game, 1INT / 2INT intermissions, 3PER third period, ERT after the game (meanings inferred from the entries, undocumented); null when the entry has a clock. |
| `clock` | character | Elapsed game clock mm:ss (00:01 = game start); null on a clockless entry. |
| `game_seconds` | integer | Seconds from the start of the game. |
| `period` | integer | Period number derived from the game clock (20-minute periods; 4 = overtime); null on a clockless entry. |
| `home_score` | integer | Home goals (after the entry on play-by-play rows; final on the scoreboard). |
| `away_score` | integer | Away goals (after the entry on play-by-play rows; final on the scoreboard). |
| `home_shootout_score` | integer | Home shootout goals after the entry (0 without a shootout). |
| `away_shootout_score` | integer | Away shootout goals after the entry (0 without a shootout). |
| `event_id` | integer | Onlajny event id of a goal or penalty (Int64); null on other entries. |
| `onlajny_team_id` | integer | Onlajny team id of the team credited with the goal or penalty (Sparta = 156); NOT the hokej.cz team id. The scoreboard maps it. |
| `onlajny_team_global_id` | integer | Onlajny global team id (equal to onlajny_team_id in every sample). |
| `team_code` | character | Team code of the credited team, e.g. SPA (same as the shots / scoreboard codes). |
| `onlajny_player1_id` | integer | Onlajny player id of slot 1 (goal scorer / penalized player); NOT the hokej.cz id of the shots; null for an unused slot. |
| `onlajny_player1_global_id` | integer | Onlajny GLOBAL player id of slot 1 (goal scorer / penalized player); can differ from onlajny_player1_id (Hradec 48287 / 76559). |
| `player1_name` | character | Display name of slot 1 (goal scorer / penalized player). |
| `player1_first_name` | character | Given name of slot 1 (goal scorer / penalized player); null in 2016-17. |
| `player1_last_name` | character | Family name of slot 1 (goal scorer / penalized player); null in 2016-17. |
| `onlajny_player2_id` | integer | Onlajny player id of slot 2 (first assist); NOT the hokej.cz id of the shots; null for an unused slot. |
| `onlajny_player2_global_id` | integer | Onlajny GLOBAL player id of slot 2 (first assist); can differ from onlajny_player2_id (Hradec 48287 / 76559). |
| `player2_name` | character | Display name of slot 2 (first assist). |
| `player2_first_name` | character | Given name of slot 2 (first assist); null in 2016-17. |
| `player2_last_name` | character | Family name of slot 2 (first assist); null in 2016-17. |
| `onlajny_player3_id` | integer | Onlajny player id of slot 3 (second assist); NOT the hokej.cz id of the shots; null for an unused slot. |
| `onlajny_player3_global_id` | integer | Onlajny GLOBAL player id of slot 3 (second assist); can differ from onlajny_player3_id (Hradec 48287 / 76559). |
| `player3_name` | character | Display name of slot 3 (second assist). |
| `player3_first_name` | character | Given name of slot 3 (second assist); null in 2016-17. |
| `player3_last_name` | character | Family name of slot 3 (second assist); null in 2016-17. |
| `no_assist` | integer | Unassisted flag on slot 1 (0 in every sample; 1 = unassisted is inferred, unobserved). Absent before 2026-27 samples. |
| `penalty_minutes` | integer | Penalty minutes of the penalized player (player1); two penalties are summed. Null in 2016-17. |
| `penalty_offense` | character | Czech offense code(s), e.g. VYSH (high sticking), PODR (tripping); comma-joined for two penalties. Null in 2016-17. |
| `strength` | character | Strength of a goal: EQ (read as even strength; inferred, the only value observed). Null where the on-ice block is absent (all of 2016-17). |
| `message` | character | Czech commentary text (may contain \<br /\>). |
| `written` | character | When the entry was written, local time YYYY-MM-DD HH:MM:SS. |
| `last_change` | character | Last edit of the entry, local time YYYY-MM-DD HH:MM:SS. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `elh_pbp_mobile` / `elhPbpMobile`

| col_name | type | description |
|---|---|---|
| `comment_id` | integer | Onlajny commentary entry id (Int64); equals the mobile file's comment id. |
| `event_type` | character | Entry kind: goal, penalty, time (period start/end), important, normal, expertComment. |
| `game_seconds` | integer | Seconds from the start of the game. |
| `content` | character | Czech commentary text (plain, newline line breaks). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `elh_scoreboard` / `elhScoreboard`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Scoreboard league key: 101 Tipsport extraliga (ELH), 82 Maxa liga, 130 para hockey. |
| `league_name` | character | League name, e.g. Tipsport extraliga. |
| `hokejcz_game_id` | integer | hokej.cz game id (the S3 file name; shots match.id, scoreboard hokejcz_id). Int64. |
| `onlajny_game_id` | integer | Onlajny game id; the scoreboard is the only place it meets the hokej.cz game id. |
| `game_date` | date | Game date (shots: YYYY-MM-DD string; scoreboard: Date). |
| `start_time` | character | Start time, local HH:MM. |
| `status_code` | character | Game state code: K = finished (others unobserved). |
| `status_name` | character | Game state in Czech, e.g. konec zapasu (end of game). |
| `match_status` | character | Status in Czech, e.g. po zapase (after the game). |
| `home_score` | integer | Home goals (after the entry on play-by-play rows; final on the scoreboard). |
| `away_score` | integer | Away goals (after the entry on play-by-play rows; final on the scoreboard). |
| `score_periods` | character | Per-period scores home:away, comma-joined, e.g. 2:0,0:0,1:0. |
| `hokejcz_home_team_id` | integer | hokej.cz team id of the home team (Sparta = 8); NOT the onlajny id of the play-by-play. |
| `onlajny_home_team_id` | integer | Onlajny team id of the home team (Sparta = 156); joins the play-by-play onlajny_team_id. |
| `home_team_name` | character | Home team full name. |
| `home_team_short_name` | character | Home team short name, e.g. Sparta. |
| `home_team_code` | character | Home team code, e.g. SPA. |
| `hokejcz_away_team_id` | integer | hokej.cz team id of the away team (Vitkovice = 7); NOT the onlajny id of the play-by-play. |
| `onlajny_away_team_id` | integer | Onlajny team id of the away team (Vitkovice = 168); joins the play-by-play onlajny_team_id. |
| `away_team_name` | character | Away team full name. |
| `away_team_short_name` | character | Away team short name. |
| `away_team_code` | character | Away team code, e.g. VIT. |
| `stream_url` | character | Stream code; md in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `elh_shots` / `elhShots`

| col_name | type | description |
|---|---|---|
| `hokejcz_game_id` | integer | hokej.cz game id (the S3 file name; shots match.id, scoreboard hokejcz_id). Int64. |
| `game_date` | character | Game date (shots: YYYY-MM-DD string; scoreboard: Date). |
| `hokejcz_home_team_id` | integer | hokej.cz team id of the home team (Sparta = 8); NOT the onlajny id of the play-by-play. |
| `home_team_name` | character | Home team full name. |
| `home_team_code` | character | Home team code, e.g. SPA. |
| `hokejcz_away_team_id` | integer | hokej.cz team id of the away team (Vitkovice = 7); NOT the onlajny id of the play-by-play. |
| `away_team_name` | character | Away team full name. |
| `away_team_code` | character | Away team code, e.g. VIT. |
| `shot_id` | integer | Feed id of the shot event. |
| `hokejcz_player_id` | integer | hokej.cz player id of the shooter (Hradec = 10093378); NOT an onlajny id. No player crosswalk is published. |
| `jersey` | integer | Shooter's jersey number (the join key for a per-game crosswalk with the play-by-play names). |
| `first_name` | character | Shooter's given name. |
| `last_name` | character | Shooter's family name. |
| `hokejcz_team_id` | integer | hokej.cz team id of the shooting team (equals the home or away team id). |
| `team_side` | character | The team's side: home or away. |
| `match_shot_resutl_id` | integer | Shot result code, provider's typo kept: 4 = goal (verified against the play-by-play); 1/2/3/5 unknown. |
| `shot_result_id` | integer | Alias of match_shot_resutl_id: 4 = goal; 1/2/3/5 unknown. |
| `is_goal` | logical | True when the result code is 4 (goal). |
| `time` | integer | Seconds from the start of the game; in 2016-17 only the period's start offset (0 / 1200 / 2400), use real_date. |
| `period` | integer | Period number derived from the game clock (20-minute periods; 4 = overtime); null on a clockless entry. |
| `coordinate_x` | numeric | Shot position along the rink LENGTH (goal to goal), centered at 0, about 1 unit = 1 ft (goal lines near +-89). The home team shoots at +x and the away team at -x in every period. Measured on the fixtures, not documented by the provider. |
| `coordinate_y` | numeric | Shot position across the rink WIDTH, centered at 0 and normalized so +-100 are the boards (1 unit is about 0.425 ft). Which board is positive is not verified. Measured on the fixtures, not documented by the provider. |
| `real_date` | character | Wall-clock time of the shot, local YYYY-MM-DD HH:MM:SS. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/elh.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
