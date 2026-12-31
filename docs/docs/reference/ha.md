---
title: ha
sidebar_label: ha
sidebar_position: 94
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


# `ha` — native provider reference

- **namespace:** `sdv.ha` *(standalone — not an ESPN league)*
- **families:** HockeyAllsvenskan site API
- **wrappers:** 11 native

`ha` is a Hockey provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.ha`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.ha.haSchedule({ parsed: true });
```

## Native API — HockeyAllsvenskan site API

Flat (non-ESPN) wrappers for [HockeyAllsvenskan site API](https://hockeyallsvenskan.se). Host: `https://hockeyallsvenskan.se`. Each method is exposed under BOTH its snake_case name `ha_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.ha`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `ha_game` / `haGame` | `https://hockeyallsvenskan.se/api/game` | — | `slug` | `parse_ha_schedule` | — |
| `ha_games` / `haGames` | `https://hockeyallsvenskan.se/api/all-time-games-stats` | — | `season`, `phase`, `team_side`, `team`, `against_team`, `all_results`, `game_status`, `decided_in` | `parse_ha_games` | — |
| `ha_goalie_stats` / `haGoalieStats` | `https://hockeyallsvenskan.se/api/all-time-goalkeepers-stats` | — | `season`, `phase`, `category` → `categories`, `team_side`, `team`, `against_team`, `all_results`, `game_status`, `decided_in` | `parse_ha` | — |
| `ha_leaders` / `haLeaders` | `https://hockeyallsvenskan.se/api/player-leaderboard` | — | `metric`, `phase`, `team`, `is_goalkeeper` → `isGoalkeeper` | `parse_ha_leaders` | — |
| `ha_pbp` / `haPbp` | `https://hockeyallsvenskan.se/api/play-by-play` | — | `statnet_game_number` → `statNetGameNumber`, `home_statnet_id` → `homeStatNetId`, `away_statnet_id` → `awayStatNetId`, `scheduled_date_time` → `scheduledDateTime`, `played_date_time` → `playedDateTime` | `parse_ha_pbp` | — |
| `ha_players` / `haPlayers` | `https://hockeyallsvenskan.se/api/all-players` | — | `team` → `teamShortName`, `order_by` → `orderBy`, `search_query` → `searchQuery` | `parse_ha_players` | — |
| `ha_schedule` / `haSchedule` | `https://hockeyallsvenskan.se/pages/matcher` | — | — | `parse_ha_schedule` | — |
| `ha_skater_stats` / `haSkaterStats` | `https://hockeyallsvenskan.se/api/all-time-skaters-stats` | — | `season`, `phase`, `category` → `categories`, `position`, `ages`, `team_side`, `team`, `against_team`, `all_results`, `game_status`, `decided_in` | `parse_ha` | — |
| `ha_standings` / `haStandings` | `https://hockeyallsvenskan.se/api/league-standings-all-time` | — | `season`, `phase`, `location` | `parse_ha_standings` | — |
| `ha_team_stats` / `haTeamStats` | `https://hockeyallsvenskan.se/api/all-time-teams-stats` | — | `season`, `phase`, `category` → `categories`, `team_side`, `team`, `against_team`, `all_results`, `game_status`, `decided_in` | `parse_ha_team_stats` | — |
| `ha_teams` / `haTeams` | `https://hockeyallsvenskan.se/api/all-time-goalkeepers-stats` | — | `season`, `phase` | `parse_ha_teams` | — |

### Returns — `ha_game` / `haGame`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025/26). |
| `game_cms_id` | integer | CMS (Strapi) record id of the game. |
| `game_document_id` | character | CMS (Strapi) document id of the game. |
| `cms_season` | character | CMS season key as sent (season_2026 = 2026/27: a START year). |
| `statnet_game_number` | integer | StatNet game number (23401 = 2026/27 game 1); the play-by-play request key. |
| `slug` | character | Game slug yyyymmdd-home-away (lower-case CMS short names); the /api/game?slug= key. |
| `round` | integer | Round number of the game in the season schedule. |
| `scheduled_date_time` | character | Scheduled face-off time (ISO 8601 UTC). |
| `venue` | character | Arena name on the CMS game record. |
| `attendance` | integer | Attendance; null for an unplayed game (0 for a played one means unknown). |
| `current_period` | character | Live period while the game runs; empty string '' before and after. |
| `current_period_start` | character | Start time of the live period; null outside a live game. |
| `home_score` | integer | Home goals, final. |
| `away_score` | integer | Away goals, final. |
| `ended_date_time` | character | End time (ISO 8601 UTC). |
| `decided_in` | character | How the game was decided (FT, OT, SO); empty for a game not yet played. |
| `home_score_p1` | integer | Home goals in period 1. |
| `away_score_p1` | integer | Away goals in period 1. |
| `home_score_p2` | integer | Home goals in period 2. |
| `away_score_p2` | integer | Away goals in period 2. |
| `home_score_p3` | integer | Home goals in period 3. |
| `away_score_p3` | integer | Away goals in period 3. |
| `home_ot_score` | integer | Home overtime goals; null when the game had no overtime. |
| `away_ot_score` | integer | Away overtime goals; null when the game had no overtime. |
| `home_so_score` | integer | Home shootout goals; null when the game had no shootout. |
| `away_so_score` | integer | Away shootout goals; null when the game had no shootout. |
| `game_type` | character | Game type (phase): HA regular season, HAPlayoff playoffs, HAkval playout. |
| `play_off_game` | character | Game of the playoff series (1, 2, ...); null outside the playoffs. |
| `play_off_game_level` | character | Playoff round label. |
| `played_date_time` | character | Actual start time (ISO 8601 UTC). |
| `is_completed` | logical | true once the game is final. |
| `home_statnet_id` | character | StatNet team id of the home team (AIK, MODO, MIK). |
| `away_statnet_id` | character | StatNet team id of the away team. |
| `created_at` | character | CMS creation time of the record (ISO 8601 UTC). |
| `updated_at` | character | CMS update time of the record (ISO 8601 UTC). |
| `published_at` | character | CMS publish time of the record (ISO 8601 UTC). |
| `home_team_cms_id` | integer | CMS (Strapi) record id of the home team (81 = AIK). |
| `home_team_document_id` | character | Home team: CMS (Strapi) document id (string; stable across drafts and locales). |
| `home_team_name` | character | Home team: short club name (the teams list's name). |
| `home_team_code` | character | Display code of the home team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `home_team_main_color_hex` | character | Home team: primary color (hex). |
| `home_team_alternate_color_hex` | character | Home team: secondary color (hex). |
| `home_team_team_arena` | character | Home team: home arena. |
| `home_team_arena_address` | character | Home team: postal address of the arena (multi-line, newline-separated). |
| `home_team_arena_latitude` | numeric | Home team: arena latitude, decimal degrees. |
| `home_team_arena_longitude` | numeric | Home team: arena longitude, decimal degrees. |
| `home_team_arena_telephone` | character | Home team: arena telephone contact. |
| `home_team_tickets_provider_url` | character | Home team: ticket shop URL. |
| `home_team_club_mate_lottery_url` | character | Home team: club lottery URL. |
| `home_team_created_at` | character | Home team: CMS creation time of the record (ISO 8601 UTC). |
| `home_team_updated_at` | character | Home team: CMS update time of the record (ISO 8601 UTC). |
| `home_team_published_at` | character | Home team: CMS publish time of the record (ISO 8601 UTC). |
| `home_team_logo_url` | character | Logo URL of the home team. |
| `away_team_cms_id` | integer | CMS (Strapi) record id of the away team. |
| `away_team_document_id` | character | Away team: CMS (Strapi) document id (string; stable across drafts and locales). |
| `away_team_name` | character | Away team: short club name (the teams list's name). |
| `away_team_code` | character | Display code of the away team, not the StatNet id. |
| `away_team_main_color_hex` | character | Away team: primary color (hex). |
| `away_team_alternate_color_hex` | character | Away team: secondary color (hex). |
| `away_team_team_arena` | character | Away team: home arena. |
| `away_team_arena_address` | character | Away team: postal address of the arena (multi-line, newline-separated). |
| `away_team_arena_latitude` | numeric | Away team: arena latitude, decimal degrees. |
| `away_team_arena_longitude` | numeric | Away team: arena longitude, decimal degrees. |
| `away_team_arena_telephone` | character | Away team: arena telephone contact. |
| `away_team_tickets_provider_url` | character | Away team: ticket shop URL. |
| `away_team_club_mate_lottery_url` | character | Away team: club lottery URL. |
| `away_team_created_at` | character | Away team: CMS creation time of the record (ISO 8601 UTC). |
| `away_team_updated_at` | character | Away team: CMS update time of the record (ISO 8601 UTC). |
| `away_team_published_at` | character | Away team: CMS publish time of the record (ISO 8601 UTC). |
| `away_team_logo_url` | character | Logo URL of the away team. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_games` / `haGames`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025/26). |
| `date` | character | Game date (YYYY-MM-DD). |
| `home_team_code` | character | Display code of the home team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `away_team_code` | character | Display code of the away team, not the StatNet id. |
| `home_score` | integer | Home goals, final. |
| `away_score` | integer | Away goals, final. |
| `decided_in` | character | How the game was decided (FT, OT, SO); empty for a game not yet played. |
| `is_played` | logical | True when the game has been played (decided_in is not empty). |
| `arena` | character | Arena the game is played in, as the games table names it. |
| `attendance` | integer | Attendance; null for an unplayed game (0 for a played one means unknown). |
| `home_shots_total` | integer | Home team: shots on goal. |
| `home_shots_goal` | integer | Home team: goals. |
| `home_shots_efficiency` | numeric | Home team: shooting percentage (goals per 100 shots); sent as text, 0 or null. |
| `home_powerplay_goals` | integer | Home team: power-play goals. |
| `home_powerplay_num_pp` | integer | Home team: power plays. |
| `home_powerplay_efficiency` | numeric | Home team: power-play percentage; sent as text, 0 or null. |
| `home_expulsions_in_minutes` | integer | Home team: penalty minutes. |
| `away_shots_total` | integer | Away team: shots on goal. |
| `away_shots_goal` | integer | Away team: goals. |
| `away_shots_efficiency` | numeric | Away team: shooting percentage (goals per 100 shots); sent as text, 0 or null. |
| `away_powerplay_goals` | integer | Away team: power-play goals. |
| `away_powerplay_num_pp` | integer | Away team: power plays. |
| `away_powerplay_efficiency` | numeric | Away team: power-play percentage; sent as text, 0 or null. |
| `away_expulsions_in_minutes` | integer | Away team: penalty minutes. |
| `period_scores` | character | Goals per period, JSON list of \{Home, Away\}; null for an unplayed game. |
| `most_points` | character | Top point scorers of the game, JSON list of \{player, team (StatNet id), points\}. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_goalie_stats` / `haGoalieStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025/26). |
| `rank` | integer | Rank in the table. |
| `player_name` | character | Player name (the table carries no player id). |
| `team_statnet_id` | character | StatNet team id (AIK, MODO, MIK, NYB, OSIK), not the display code. |
| `svs` | integer | Saves made by the goalkeeper. |
| `svs_perc` | numeric | Save percentage ('92.61'). |
| `gp` | integer | Games played in the season and phase. |
| `gpi` | integer | Games played in (appeared). |
| `ga` | integer | Goals against: goals allowed in the season and phase. |
| `gaa` | numeric | Goals-against average. |
| `w` | integer | Wins credited to the goalkeeper. |
| `t` | integer | Ties credited to the goalkeeper (0 in the overtime era). |
| `l` | integer | Losses credited to the goalkeeper. |
| `so` | integer | Shutouts recorded by the goalkeeper. |
| `mip` | character | Minutes played, total mm:ss string ('1726:51'). |
| `valid_ranking` | integer | 1 when the goalkeeper qualifies for the ranked list (minimum games), else 0. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_leaders` / `haLeaders`

| col_name | type | description |
|---|---|---|
| `rank` | integer | Rank in the table. |
| `player_name` | character | Player name (the table carries no player id). |
| `team_code` | character | Display code of the team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `team_statnet_id` | character | StatNet team id (AIK, MODO, MIK, NYB, OSIK), not the display code. |
| `jersey_number` | integer | Jersey number of the player. |
| `position` | character | Playing position: F forward, D defense (G goalkeeper on goalie metrics). |
| `metric` | character | Metric code (echo of the request metric). |
| `metric_value` | character | Value of the metric (a count, a percentage or a clock, as text). |
| `player_statnet_id` | integer | StatNet player id (the same id space as SHL's isa id, verified on one player). |
| `first_name` | character | First name of the player. |
| `family_name` | character | Family name of the player. |
| `slug` | character | Player slug; joins ha_players. |
| `headshot` | character | Headshot URL (medium rendition). |
| `headshot_small` | character | Small headshot URL. |
| `headshot_medium` | character | Medium headshot URL. |
| `team_logo` | character | Logo URL of the player's team. |
| `team_name` | character | Team label as shown on the card (the display team code). |
| `team_main_color` | character | Team primary color (hex). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_pbp` / `haPbp`

| col_name | type | description |
|---|---|---|
| `statnet_game_number` | integer | StatNet game number (23401 = 2026/27 game 1); the play-by-play request key. |
| `home_statnet_id` | character | StatNet team id of the home team (AIK, MODO, MIK). |
| `away_statnet_id` | character | StatNet team id of the away team. |
| `period` | integer | Period number the event belongs to. |
| `period_label` | character | Period label ('Period 1'). |
| `event_type` | character | Event type: Shot, Goal, Penalty, GoalkeeperEvent or Timeout. |
| `time` | integer | Seconds into the period. |
| `is_entering` | logical | Goalkeeper event: true when the goalkeeper enters, false when they leave. |
| `team_name` | character | Team label as shown on the card (the display team code). |
| `team_code` | character | Display code of the team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `team_statnet_id` | character | StatNet team id (AIK, MODO, MIK, NYB, OSIK), not the display code. |
| `player_statnet_id` | integer | StatNet player id (the same id space as SHL's isa id, verified on one player). |
| `player_first_name` | character | Player: first name of the player. |
| `player_family_name` | character | Player: family name of the player. |
| `player_jersey_number` | integer | Player: jersey number of the player. |
| `event_description` | character | Shot outcome, goal strength (EQ), penalty text or timeout note. |
| `running_score` | character | Score after the goal, home-away. |
| `scorer_season_goals` | integer | Scorer's season goals after this goal. |
| `is_penalty_shot` | logical | Goal scored on a penalty shot. |
| `assist1_name` | character | First assist, by name (no id). |
| `assist1_jersey_today` | integer | First assist's jersey number in this game. |
| `assist1_season_assists` | integer | First assist's season assists after this goal. |
| `assist2_name` | character | Second assist, by name (no id). |
| `assist2_jersey_today` | integer | Second assist's jersey number in this game. |
| `assist2_season_assists` | integer | Second assist's season assists after this goal. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_players` / `haPlayers`

| col_name | type | description |
|---|---|---|
| `family_name` | character | Family name of the player. |
| `first_name` | character | First name of the player. |
| `player_cms_id` | integer | CMS (Strapi) record id of the player (not the StatNet id). |
| `player_document_id` | character | CMS (Strapi) document id of the player. |
| `headshots_large` | character | Headshot URL (large rendition). |
| `headshots_small` | character | Headshot URL (small rendition). |
| `headshots_thumb` | character | Headshot URL (thumb rendition). |
| `headshots_medium` | character | Headshot URL (medium rendition). |
| `position_code` | character | Playing position code (CE center, LW left wing, ...); positionName spells it out in English. |
| `jersey_number` | integer | Jersey number of the player. |
| `birth_date` | character | Birth date, YYYY-MM-DD. |
| `country` | character | Nationality, IOC/ISO alpha-3 code (SWE, NOR). |
| `height` | integer | Player height in centimeters. |
| `weight` | integer | Player weight in kilograms. |
| `shoots` | character | Shoots / catches: L or R. |
| `youth_team` | character | Youth (development) club. |
| `is_rookie` | logical | True when the CMS directory flags the player as a rookie. |
| `team_player` | character | Card label 'TEAM \\| POS JERSEY \\| Family name'. |
| `slug` | character | Player slug; joins ha_leaders. |
| `position_name` | character | Playing position, English label (Center, Left Wing, ...). |
| `team_cms_id` | integer | CMS (Strapi) record id of the team (81 = AIK). |
| `team_document_id` | character | CMS (Strapi) document id of the team. |
| `team_code` | character | Display code of the team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `team_main_color_hex` | character | Primary color of the team (hex). |
| `team_name` | character | Team label as shown on the card (the display team code). |
| `team_logo_url` | character | Logo URL of the team. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_schedule` / `haSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025/26). |
| `game_cms_id` | integer | CMS (Strapi) record id of the game. |
| `game_document_id` | character | CMS (Strapi) document id of the game. |
| `cms_season` | character | CMS season key as sent (season_2026 = 2026/27: a START year). |
| `statnet_game_number` | integer | StatNet game number (23401 = 2026/27 game 1); the play-by-play request key. |
| `slug` | character | Game slug yyyymmdd-home-away (lower-case CMS short names); the /api/game?slug= key. |
| `round` | integer | Round number of the game in the season schedule. |
| `scheduled_date_time` | character | Scheduled face-off time (ISO 8601 UTC). |
| `venue` | character | Arena name on the CMS game record. |
| `attendance` | integer | Attendance; null for an unplayed game (0 for a played one means unknown). |
| `current_period` | character | Live period while the game runs; empty string '' before and after. |
| `current_period_start` | character | Start time of the live period; null outside a live game. |
| `home_score` | integer | Home goals, final. |
| `away_score` | integer | Away goals, final. |
| `ended_date_time` | character | End time (ISO 8601 UTC). |
| `decided_in` | character | How the game was decided (FT, OT, SO); empty for a game not yet played. |
| `home_score_p1` | integer | Home goals in period 1. |
| `away_score_p1` | integer | Away goals in period 1. |
| `home_score_p2` | integer | Home goals in period 2. |
| `away_score_p2` | integer | Away goals in period 2. |
| `home_score_p3` | integer | Home goals in period 3. |
| `away_score_p3` | integer | Away goals in period 3. |
| `home_ot_score` | integer | Home overtime goals; null when the game had no overtime. |
| `away_ot_score` | integer | Away overtime goals; null when the game had no overtime. |
| `home_so_score` | integer | Home shootout goals; null when the game had no shootout. |
| `away_so_score` | integer | Away shootout goals; null when the game had no shootout. |
| `game_type` | character | Game type (phase): HA regular season, HAPlayoff playoffs, HAkval playout. |
| `play_off_game` | character | Game of the playoff series (1, 2, ...); null outside the playoffs. |
| `play_off_game_level` | character | Playoff round label. |
| `played_date_time` | character | Actual start time (ISO 8601 UTC). |
| `is_completed` | logical | true once the game is final. |
| `home_statnet_id` | character | StatNet team id of the home team (AIK, MODO, MIK). |
| `away_statnet_id` | character | StatNet team id of the away team. |
| `created_at` | character | CMS creation time of the record (ISO 8601 UTC). |
| `updated_at` | character | CMS update time of the record (ISO 8601 UTC). |
| `published_at` | character | CMS publish time of the record (ISO 8601 UTC). |
| `home_team_cms_id` | integer | CMS (Strapi) record id of the home team (81 = AIK). |
| `home_team_document_id` | character | Home team: CMS (Strapi) document id (string; stable across drafts and locales). |
| `home_team_name` | character | Home team: short club name (the teams list's name). |
| `home_team_code` | character | Display code of the home team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `home_team_main_color_hex` | character | Home team: primary color (hex). |
| `home_team_alternate_color_hex` | character | Home team: secondary color (hex). |
| `home_team_team_arena` | character | Home team: home arena. |
| `home_team_arena_address` | character | Home team: postal address of the arena (multi-line, newline-separated). |
| `home_team_arena_latitude` | numeric | Home team: arena latitude, decimal degrees. |
| `home_team_arena_longitude` | numeric | Home team: arena longitude, decimal degrees. |
| `home_team_arena_telephone` | character | Home team: arena telephone contact. |
| `home_team_tickets_provider_url` | character | Home team: ticket shop URL. |
| `home_team_club_mate_lottery_url` | character | Home team: club lottery URL. |
| `home_team_created_at` | character | Home team: CMS creation time of the record (ISO 8601 UTC). |
| `home_team_updated_at` | character | Home team: CMS update time of the record (ISO 8601 UTC). |
| `home_team_published_at` | character | Home team: CMS publish time of the record (ISO 8601 UTC). |
| `home_team_logo_url` | character | Logo URL of the home team. |
| `away_team_cms_id` | integer | CMS (Strapi) record id of the away team. |
| `away_team_document_id` | character | Away team: CMS (Strapi) document id (string; stable across drafts and locales). |
| `away_team_name` | character | Away team: short club name (the teams list's name). |
| `away_team_code` | character | Display code of the away team, not the StatNet id. |
| `away_team_main_color_hex` | character | Away team: primary color (hex). |
| `away_team_alternate_color_hex` | character | Away team: secondary color (hex). |
| `away_team_team_arena` | character | Away team: home arena. |
| `away_team_arena_address` | character | Away team: postal address of the arena (multi-line, newline-separated). |
| `away_team_arena_latitude` | numeric | Away team: arena latitude, decimal degrees. |
| `away_team_arena_longitude` | numeric | Away team: arena longitude, decimal degrees. |
| `away_team_arena_telephone` | character | Away team: arena telephone contact. |
| `away_team_tickets_provider_url` | character | Away team: ticket shop URL. |
| `away_team_club_mate_lottery_url` | character | Away team: club lottery URL. |
| `away_team_created_at` | character | Away team: CMS creation time of the record (ISO 8601 UTC). |
| `away_team_updated_at` | character | Away team: CMS update time of the record (ISO 8601 UTC). |
| `away_team_published_at` | character | Away team: CMS publish time of the record (ISO 8601 UTC). |
| `away_team_logo_url` | character | Logo URL of the away team. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_skater_stats` / `haSkaterStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025/26). |
| `rank` | integer | Rank in the table. |
| `player_name` | character | Player name (the table carries no player id). |
| `team_statnet_id` | character | StatNet team id (AIK, MODO, MIK, NYB, OSIK), not the display code. |
| `gp` | integer | Games played in the season and phase. |
| `tp` | integer | Points (goals + assists). |
| `g` | integer | Goals scored by the skater. |
| `a` | integer | Assists credited to the skater. |
| `pim` | integer | Penalty minutes. |
| `gwg` | integer | Game-winning goals. |
| `ppg` | integer | Power-play goals. |
| `sog` | integer | Shots on goal by the skater. |
| `hits` | integer | Hits (0 in seasons before tracking). |
| `bks` | integer | Blocked shots (0 in seasons before tracking). |
| `plus` | integer | Even-strength / short-handed goals for while on ice (plus count). |
| `minus` | integer | Goals against while on ice (minus count). |
| `plus_minus` | integer | Plus/minus: the Plus count less the Minus count. |
| `toi_gp` | character | Average time on ice per game, mm:ss string ('0:00' = not tracked, e.g. 2010). |
| `tppg` | numeric | Points per game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_standings` / `haStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025/26). |
| `rank` | integer | Rank in the table. |
| `team_code_mixed` | character | Upstream standings teamCode: the StatNet id for some clubs (MODO), the display code for others (MORA, NVIF, ÖIK). Join on team_code instead. |
| `team_code` | character | Display code of the team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `games_played` | integer | Games played in the season and phase. |
| `regulation_wins` | integer | Regulation wins only (the team table's wins_total also counts OT and shootout wins). |
| `regulation_losses` | integer | Regulation losses only. |
| `ties` | integer | Ties (0 in the overtime era). |
| `overtime_and_shootout_wins` | integer | Overtime wins, shootout wins included. |
| `overtime_and_shootout_losses` | integer | Overtime losses, shootout losses included. |
| `shootouts_wins` | integer | Shootout wins as sent (0 in every sampled row: they are counted in overtime_and_shootout_wins). |
| `shootouts_losses` | integer | Shootout losses as sent (0 in every sampled row). |
| `goals` | integer | Goals scored by the team (goals for). |
| `goals_against` | integer | Goals conceded by the team. |
| `goal_difference` | integer | Goal difference. |
| `total_points` | integer | Standings points of the team. |
| `power_play_perc` | numeric | Power-play percentage; empty-string placeholder '' in every sample. |
| `penalty_kill_perc` | numeric | Penalty-kill percentage; empty-string placeholder '' in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_team_stats` / `haTeamStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025/26). |
| `rank` | integer | Rank in the table. |
| `team_code` | character | Display code of the team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `gp` | integer | Games played in the season and phase. |
| `wins_total` | integer | Wins in total, overtime and shootout wins included (otw and sow are subsets). |
| `losses_total` | integer | Losses in total, overtime and shootout losses included (otl and sol are subsets). |
| `leading` | integer | Games or situations leading (StatNet 'Leading'; meaning unverified). |
| `trailing` | integer | Games or situations trailing (StatNet 'Trailing'; meaning unverified). |
| `g` | integer | Goals scored by the team. |
| `ga` | integer | Goals against: goals allowed in the season and phase. |
| `gfg` | integer | Games in which the team scored the first goal (inferred from the label; unverified). |
| `otw` | integer | Overtime wins (a subset of wins_total). |
| `otl` | integer | Overtime losses. |
| `sow` | integer | Shootout wins (a subset of wins_total). |
| `sol` | integer | Shootout losses. |
| `p_gp` | numeric | Points per game. |
| `gpg` | numeric | Goals for per game (number). |
| `gapg` | numeric | Goals against per game (number). |
| `points` | integer | Standings points: 3 per regulation win, 2 per overtime/shootout win, 1 per overtime/shootout loss (2025 IFB: 102 + 14 + 3 = 119). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ha_teams` / `haTeams`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2026 = 2025/26). |
| `team_statnet_id` | character | StatNet team id (AIK, MODO, MIK, NYB, OSIK), not the display code. |
| `team_code` | character | Display code of the team (AIK, MoDo, MORA, NVIF, ÖIK), not the StatNet id. |
| `name` | character | Short club name (the teams list's name). |
| `full_name` | character | Full club name (the teams list's fullName). |
| `logos_icon` | character | Logo: icon-size logo URL. |
| `logos_large` | character | Logo: large logo URL. |
| `logos_small` | character | Logo: small logo rendition (500 px). |
| `logos_medium` | character | Logo: medium logo URL. |
| `logos_xlarge` | character | Logo: extra-large logo URL. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/ha.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
