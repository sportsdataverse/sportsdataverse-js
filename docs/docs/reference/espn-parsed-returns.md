---
title: ESPN parsed returns
sidebar_label: Parsed returns
sidebar_position: 1
---

:::danger Breaking in 5.0.0

- **Parsed `espn_<league>_teams_core` names its team URL column `$ref`** — Not `team_$ref`: it reads the Core v2 team index with `parse_items` (sdv-py #1484). Read `row['$ref']`. Raw mode is unchanged. ([changelog](/CHANGELOG#espn_league_teams_core-parsed-the-team-url-column-is-ref-not-team_ref))
- **`espn_<league>_player_injuries` requires `season`** — It requests `/seasons/{season}/athletes/{athlete_id}/injuries` (sdv-py #1484). A call without `season` is a TypeScript type error; the old unseasoned route always answered 404. ([changelog](/CHANGELOG#espn_league_player_injuries-requires-season))
- **`espn_<league>_player_injuries` is removed for ten leagues** — MLS, Liga MX, UCL, UEL, NWSL, WC, WWC, college baseball, college softball and CFL (sdv-py #1508): the Core v2 route answered HTTP 500 for every athlete tried (CFL lists none). Every other league, `soccer` and `epl` included, keeps it. ([changelog](/CHANGELOG#espn_league_player_injuries-is-removed-for-ten-leagues))
- **`espn_mbb_scoreboard` and `espn_wbb_scoreboard` default to `groups: 50`** — Division I, as sdv-py's `league_defaults` (sdv-py's hand-written schedules already send it). Without `groups` ESPN answers a short featured list, so a call that omitted it now returns the full Division I slate. Pass `groups` to choose another set, or `groups: null` to send none (`undefined` and `''` keep the default). ([changelog](/CHANGELOG#espn_mbb_scoreboard-and-espn_wbb_scoreboard-default-to-groups-50))
- **`espn_<league>_players_index`: `active: null` sends no `active`** — In the twelve leagues that default `active` to `true` (nba, mbb, wbb, cfb, nfl, mlb, nhl, mch, wch, cricket, lacrosse, golf), an explicit `active: null` now sends nothing, so ESPN lists every athlete, active and inactive, as sdv-py does when `active` is `None`; it used to send `active` as `true`. Pass `active: true` or leave `active` out for the old result. ([changelog](/CHANGELOG#espn_league_players_index-active-null-sends-no-active))
- **`espn_<league>_game_propbets` requires `provider_id`** — It requests one sportsbook's prop bets, `.../odds/{provider_id}/propBets` (sdv-py #1676; 100 is DraftKings). A call without `provider_id` is a TypeScript type error; the old route always answered 404. ([changelog](/CHANGELOG#espn_league_game_propbets-requires-provider_id))
- **`espn_<league>_season_qbr`, `_season_qbr_week` and `_player_vs_player` parsed: one row per stat** — They gave one row per passer (or one row in all) with the stats as JSON text in `splits_categories` (sdv-py #1676). The `splits_*`, `$ref` and `*_$ref` columns are gone: read `split_name`, `athlete_id` / `team_id`. Raw QBR keeps its shape and now sends a `limit` of 500, so it returns every passer, not 25. ([changelog](/CHANGELOG#espn_league_season_qbr-_season_qbr_week-and-_player_vs_player-parsed-one-row-per-stat))
- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))
- **CFB and NFL calls with a `week` send the regular season** — The CDN schedule and scoreboard with a `week`, and `espnCfbCdnRankings` and `sdv.cfb.getRankings` with a week or a season, send season type 2 unless you pass another (sdv-py #1760). For the bowls or the final poll pass `season_type: 3` (`getRankings`: `seasontype: 3`) with `week: 1`. ([changelog](/CHANGELOG#cfb-and-nfl-calls-with-a-week-send-the-regular-season))
- **Cricket defaults to the IPL, and `espn_<league>_player_awards` returns every award** — `sdv.cricket` wrappers send `league: '8048'` (the default was a soccer slug). `player_awards` sends a `limit` of 500 by default, so it returns every award, not the first 25. ([changelog](/CHANGELOG#cricket-defaults-to-the-ipl-and-espn_league_player_awards-returns-every-award))
- **Boolean query params read text: `"false"` is false, and other text rejects** — `{ active: "false" }` sends `false` (any non-empty text sent `true`), and text other than true, false, 1 or 0 rejects the call. ([changelog](/CHANGELOG#boolean-query-params-read-text-false-is-false-and-other-text-rejects))

:::

:::danger Breaking in 4.0.0

- **Public names are sportsdataverse-py's** — `athlete` → `player`, `event` → `game` on every ESPN league; sdv-py's `name_pattern` on the native families (`nhlApiWeb*` → `nhl*`, `nflApi*` → `nfl*`, CBS's 16 shorts, the 3.0.0 file-stem names). Every pre-v4 name still works as a deprecated alias that warns once. ([changelog](/CHANGELOG#public-names-are-sportsdataverse-pys-every-pre-v4-and-300-name-is-a-deprecated-alias))
- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))

:::


# ESPN parsed returns

Every ESPN endpoint returns the raw ESPN `Dict` by default. Pass `{ parsed: true }` to route the payload through the parser registered for that endpoint and get a tidy array of row objects instead (the JS analogue of a tidy DataFrame — mirrors `sdv-py`'s `return_parsed=True`):

```js
const raw  = await sdv.nba.espnNbaScoreboard({});               // raw Dict
const rows = await sdv.nba.espnNbaScoreboard({ parsed: true }); // tidy row[]
```

The **148** ESPN endpoints route through just **43** shared parsers, so the returned columns are determined by the endpoint's *parser*, not the league — the same parser yields the same shape across every league. Each parser's column set is documented once below; the **Endpoints** line under each lists the short names that use it. Columns are snake_cased and nested objects flattened with `_` (e.g. `team.abbreviation` -> `team_abbreviation`). Generic / league-variable passthroughs show no fixed table. 4 sports parse some endpoints their own way: see [Per-sport parsers](#per-sport-parsers).

## `parse_scoreboard`

One row per game on a Site v2 scoreboard (teams, score, status, odds).

**Endpoints (1):** `scoreboard`

| col_name | type | description |
|---|---|---|
| `game_id` | character |  |
| `uid` | character | ESPN universal event identifier in the form s:sport~l:league~e:event (e.g., "s:20~l:23~e:401636892"). |
| `date` | character | Match start timestamp (ISO 8601, UTC). |
| `name` | character | Full event name (e.g. 'Team A at Team B'). |
| `short_name` | character | Abbreviated event name (e.g. 'TA @ TB'). |
| `season_year` | integer | Integer season year ESPN assigns the event (e.g. 2025 for the 2025-26 season). |
| `season_type` | integer | ESPN season-type id of the event's season: 1 preseason, 2 regular season, 3 postseason, 4 offseason for the US leagues; soccer competitions carry their own competition-specific ids (e.g. 13481). |
| `season_slug` | character | ESPN slug of the event's season type (e.g. 'regular-season', 'post-season'; soccer competitions use their own, such as 'final' or 'torneo-apertura'). |
| `status_type_id` | character | ESPN status-type id for the game's state, stored as an integer (e.g., 3 for final). |
| `status_type_name` | character | ESPN status-type constant name (e.g., "STATUS_FINAL"). |
| `status_type_state` | character | Coarse game state: "pre" before the game starts, "in" while it is live, "post" once it is finished. |
| `status_type_completed` | logical | Whether the game has finished (TRUE once the status is final). |
| `status_type_description` | character | Short human-readable status label (e.g., "Final"). |
| `status_type_detail` | character | Full status text shown for the game (e.g., "Final"); while live it carries the clock and period. |
| `status_type_short_detail` | character | Abbreviated status text shown on the scoreboard (e.g., "Final"). |
| `status_clock` | integer | Game clock in seconds as ESPN reports it: time remaining in the period for clock sports, elapsed seconds for soccer (e.g. 5400.0 at full time); 0.0 once a game has ended. |
| `status_display_clock` | character | Game clock as ESPN displays it: minutes and seconds in most sports (e.g., "0:00"), seconds with a decimal late in a basketball period (e.g., "0.0"), or elapsed minutes with stoppage time in soccer (e.g., "90'+12'"). |
| `status_period` | integer | Current or final period number (quarter, half, inning or period, depending on the sport). |
| `neutral_site` | logical | Whether the match is played at a neutral venue. |
| `conference_competition` | logical | Whether the game is played between teams of the same conference. |
| `attendance` | integer | Reported attendance at the game, as an integer count of people (e.g., 45310). |
| `venue_id` | character | ESPN identifier of the venue where the game is played. |
| `venue_full_name` | character | Full name of the stadium or venue (e.g., "Mountain America Stadium"). |
| `venue_city` | character | City where the venue is located (e.g., "Tempe"). |
| `venue_state` | character | State abbreviation of the venue's address (e.g., "AZ"). |
| `venue_indoor` | logical | Whether the venue is indoors (TRUE) or outdoors (FALSE). |
| `broadcast` | character | Every network name of the competition in feed order, deduped and ", "-joined (an entry with no names gives its market); "" when the game lists no broadcast. |
| `note` | character | Event note text from the competition (e.g. a series or game label such as 'World Series - Game 1', or a shootout result); an empty string when there is none. |
| `home_id` | character | ESPN team id of the home team (e.g., 9). |
| `home_name` | character | Nickname of the home team without its location (e.g., "Sun Devils"). |
| `home_abbreviation` | character | Abbreviation of the home team (e.g., "ASU"). |
| `home_display_name` | character | Full display name of the home team, location plus nickname (e.g., "Arizona State Sun Devils"). |
| `home_location` | character | Location or school name of the home team (e.g., "Arizona State"). |
| `home_color` | character | Primary team color of the home team as a hex RGB string without the leading hash (e.g., "ffc627"). |
| `home_alternate_color` | character | Alternate team color of the home team as a hex RGB string without the leading hash (e.g., "8c1d40"). |
| `home_logo` | character | URL of the home team's logo image (e.g., "https://a.espncdn.com/i/teamlogos/ncaa/500/9.png"). |
| `home_score` | character | Home team's score. For cricket, the innings string (e.g. '161/5 (18/20 ov, target 156)'). |
| `home_winner` | logical | Whether the home team won the game; TRUE for the winner. |
| `home_rank` | character | Home team's current curated ranking (e.g., AP/CFP poll position); ESPN uses 99 for unranked teams. |
| `away_id` | character | ESPN team id of the away team. |
| `away_name` | character | Nickname of the away team without its location (e.g., "Utes"). |
| `away_abbreviation` | character | Abbreviation of the away team (e.g., "UTAH"). |
| `away_display_name` | character | Full display name of the away team, location plus nickname (e.g., "Utah Utes"). |
| `away_location` | character | Location or school name of the away team (e.g., "Utah"). |
| `away_color` | character | Primary team color of the away team as a hex RGB string without the leading hash. |
| `away_alternate_color` | character | Alternate team color of the away team as a hex RGB string without the leading hash. |
| `away_logo` | character | URL of the away team's logo image. |
| `away_score` | character | Away team's score. For cricket, the innings string. |
| `away_winner` | logical | Whether the away team won the game; TRUE for the winner. |
| `away_rank` | character | Away team's current curated ranking (e.g., AP/CFP poll position); ESPN uses 99 for unranked teams. |

## `parse_teams`

League team catalog (Site v2 / Core v2).

**Endpoints (1):** `teams_site`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_standings`

One row per team-standings entry with its stat columns.

**Endpoints (1):** `standings`

| col_name | type | description |
|---|---|---|
| `group_name` | character |  |
| `group_abbreviation` | character |  |
| `team_id` | character | ESPN team id |
| `team_name` | character |  |
| `team_abbreviation` | character | Team abbreviation |
| `team_display_name` | character | Team display name |
| `team_location` | character |  |
| `team_logo` | character |  |
| `avg_points_against` | number |  |
| `avg_points_for` | number |  |
| `clincher` | integer |  |
| `differential` | integer |  |
| `division_win_percent` | number |  |
| `games_behind` | integer |  |
| `league_win_percent` | number |  |
| `losses` | integer | Number of matches the team has lost. |
| `playoff_seed` | integer |  |
| `point_differential` | integer | Goal difference (for minus against). |
| `points` | integer | Competition points. |
| `points_against` | integer | Goals conceded. |
| `points_for` | integer | Goals (or runs) scored by the team. |
| `streak` | integer |  |
| `win_percent` | number |  |
| `wins` | integer | Number of matches the team has won. |
| `games_ahead` | integer |  |
| `overall` | character | Overall record summary as published by ESPN. |
| `home` | character |  |
| `road` | character |  |
| `vs_div` | character |  |
| `vs_conf` | character |  |
| `last_ten_games` | character |  |

## `parse_groups`

Conferences / groups (divisions) for the league.

**Endpoints (1):** `conferences`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_athlete_overview`

Web v3 athlete overview (bio + recent splits).

**Endpoints (1):** `athlete_overview`

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id |
| `athlete_display_name` | character | Athlete display name |
| `athlete_short_name` | character | Athlete short name |
| `athlete_position` | character | Position abbreviation |
| `athlete_jersey` | character | Jersey number |
| `athlete_team_id` | character | Athlete's team id |
| `athlete_team_abbreviation` | character | Athlete's team abbreviation |
| `split_name` | character | Split / season-segment name |
| `split_category` | character | Split category |

## `parse_athlete_stats`

Web v3 athlete statistics blocks.

**Endpoints (1):** `athlete_stats`

| col_name | type | description |
|---|---|---|
| `category` | character | Stat / leader category name |
| `split_name` | character | Split / season-segment name |
| `split_category` | character | Split category |
| `split_value` | character | Split value |

## `parse_athlete_gamelog`

Web v3 athlete game log (one row per game).

**Endpoints (1):** `athlete_gamelog`

| col_name | type | description |
|---|---|---|
| `season_type_id` | character | Season type id (regular/post) |
| `season_type_name` | character | Season type name |
| `category` | character | Stat / leader category name |
| `event_id` | character | ESPN event/game id |
| `event_date` | character | Event date (ISO 8601) |
| `home_away` | character | home or away |
| `score` | character | Final score for the athlete's team |
| `opponent_id` | character | Opponent ESPN team id |
| `opponent_abbreviation` | character | Opponent abbreviation |
| `opponent_display_name` | character | Opponent display name |
| `game_result` | character | Game result (W/L) |
| `game_processed` | logical | Whether the game has been processed |

## `parse_athlete_splits`

Web v3 athlete splits.

**Endpoints (1):** `athlete_splits`

| col_name | type | description |
|---|---|---|
| `category` | character | Stat / leader category name |
| `split_name` | character | Split / season-segment name |
| `split_abbreviation` | character | Split abbreviation |
| `split_category` | character | Split category |
| `split_value` | character | Split value |
| `split_description` | character | Split description |

## `parse_leaders`

League statistical leaders (one row per leader entry).

**Endpoints (1):** `leaders`

| col_name | type | description |
|---|---|---|
| `category` | character | Stat / leader category name |
| `rank` | integer | Rank within the category |
| `athlete_id` | character | ESPN athlete id |
| `athlete_display_name` | character | Athlete display name |
| `athlete_short_name` | character | Athlete short name |
| `athlete_jersey` | character | Jersey number |
| `athlete_position` | character | Position abbreviation |
| `team_id` | character | ESPN team id |
| `team_abbreviation` | character | Team abbreviation |
| `team_display_name` | character | Team display name |

## `parse_core_leaders`

Core v2 leaders (season type, league, event or competitor): one row per (category, leader), with the athlete and team ids and `$ref` links.

**Endpoints (4):** `event_competitor_leaders`, `event_leaders`, `leaders_core`, `season_type_leaders`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `season_type` | integer | Season type id (1 pre, 2 regular, 3 post) |
| `event_id` | character | ESPN event id (from the payload `$ref`; null for season leaders) |
| `category_name` | character | Leader category name |
| `category_display_name` | character | Leader category display name |
| `category_short_display_name` | character | Leader category short display name |
| `category_abbreviation` | character | Leader category abbreviation |
| `sort_order` | integer | Rank within the category (1 = leader) |
| `athlete_id` | character | ESPN athlete id |
| `team_id` | character | ESPN team id |
| `value` | double | Stat value |
| `display_value` | character | Stat value as ESPN displays it |
| `short_display_value` | character | Short display value |
| `active` | logical | Whether the athlete is active, where ESPN says so (null otherwise) |
| `athlete_ref` | character | Core v2 `$ref` URL of the athlete |
| `team_ref` | character | Core v2 `$ref` URL of the team |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |

## `parse_athlete_career_stats`

Core v2 athlete career statistics: one row per stat, with `athlete_id`.

**Endpoints (2):** `athlete_career_stats`, `season_athlete_statistics`

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id |
| `split_name` | character | Statistics split name (e.g. "All Splits") |
| `category_name` | character | Stat category name (e.g. offensive, defensive) |
| `stat_name` | character | Stat name |
| `stat_abbreviation` | character | Stat abbreviation |
| `stat_value` | double | Stat value |
| `stat_display_value` | character | Stat value as ESPN displays it |
| `stat_description` | character | Stat description |

## `parse_athlete_eventlog`

Core v2 athlete event log: one row per game on the requested page (a later page warns and names the `page` param).

**Endpoints (2):** `athlete_eventlog`, `season_athlete_eventlog`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season year (from the payload `$ref`) |
| `event_id` | character | ESPN event/game id |
| `competition_id` | character | ESPN competition id |
| `team_id` | character | ESPN team id |
| `played` | logical | Whether the athlete played in the game |
| `event_ref` | character | Core v2 `$ref` URL of the event |
| `competition_ref` | character | Core v2 `$ref` URL of the competition |
| `statistics_ref` | character | Core v2 `$ref` URL of the statistics resource |
| `count` | integer | Total games in the event log (all pages) |
| `page_count` | integer | Number of pages in the event log (pass `page` for the rest) |

## `parse_fpi`

Power index (cfb FPI, BPI elsewhere): one row per team, its stat columns named from the payload's categories, so they vary by league.

**Endpoints (1):** `fpi`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_athlete_vs_athlete`

Core v2 athlete-versus-athlete matchup: one row per stat, with both athletes' ids.

**Endpoints (1):** `athlete_vs_athlete`

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id of the batter, read from the payload's athlete link. |
| `opposing_athlete_id` | character | ESPN athlete id of the opposing pitcher, read from the payload's opposingAthlete link. |
| `split_name` | character | Name of the head-to-head split ("bvpCareer": the batter's career against the pitcher). |
| `category_name` | character | ESPN stat category of the row ("batting"). |
| `stat_name` | character | ESPN stat key in camelCase. |
| `stat_abbreviation` | character | Short label of the stat. |
| `stat_value` | double | Numeric value of the stat; null where ESPN sends no number. |
| `stat_display_value` | character | The value as ESPN displays it (a string). |
| `stat_description` | character | ESPN's one-sentence definition of the stat. |

## `parse_season_qbr`

Core v2 season or week QBR: one row per (passer, stat). A page that is not the whole list warns and names the `limit` param.

**Endpoints (2):** `season_qbr`, `season_qbr_week`

| col_name | type | description |
|---|---|---|
| `athlete_id` | character | ESPN athlete id of the passer, read from the item's athlete link. |
| `team_id` | character | ESPN team id of the passer's team, read from the item's team link. |
| `split_name` | character | Name of the QBR split ("TOTAL" for the season). |
| `category_name` | character | ESPN stat category of the row ("general"). |
| `stat_name` | character | ESPN QBR stat key (e.g., "qbr", "schedAdjQBR", "qbpaa", "cwepaPassesCondensed"). |
| `stat_abbreviation` | character | Short label of the stat. |
| `stat_value` | double | Numeric value of the stat; null where ESPN sends no number. |
| `stat_display_value` | character | The value as ESPN displays it (a string). |
| `stat_description` | character | ESPN's one-sentence definition of the stat. |

## `parse_statistics_league`

Site v2 league statistics: one row per (category, leader), with the athlete and team.

**Endpoints (1):** `statistics_league`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the leaderboard (payload season.year; the NBA 2026-27 season is 2027). |
| `season_type` | integer | Season type of the leaderboard (payload season.type; 2 regular season, 3 postseason, 4 off season; soccer gives its competition-season id instead, e.g., 14308 for the 2026-27 Premier League). |
| `split_name` | character | Name of the stats split the leaderboard covers (e.g., "TOTAL", "Season"); null for soccer, which sends no split. |
| `category_name` | character | ESPN stat key of the leaderboard (e.g., "passingYards", "goals"). |
| `category_display_name` | character | Full name of the leaderboard (e.g., "Passing Yards"). |
| `category_short_display_name` | character | Short name of the leaderboard (e.g., "PYDS"). |
| `category_abbreviation` | character | Abbreviation of the leaderboard's stat (e.g., "YDS"). |
| `sort_order` | integer | Place of the leader in the category's list, from 1 (up to 50 a category); a position, not a rank, so tied values still count up. |
| `athlete_id` | character | ESPN athlete id of the leader. |
| `athlete_display_name` | character | Full name of the leader (e.g., "Lamar Jackson"). |
| `athlete_short_name` | character | Short name of the leader (e.g., "L. Jackson"). |
| `athlete_jersey` | character | Jersey number of the leader as text; null where ESPN gives none. |
| `team_id` | character | ESPN team id of the leader's team; null where ESPN lists no team on the leader or the athlete (WNBA free agents in the off season). |
| `team_abbreviation` | character | Abbreviation of the leader's team (e.g., "BAL"). |
| `team_display_name` | character | Full name of the leader's team (e.g., "Baltimore Ravens"). |
| `value` | double | The leader's value of the category's stat. |
| `display_value` | character | The value as ESPN displays it (e.g., "509"; MLB batting lines read like "2-2, HR, 3 RBI, R"). |
| `short_display_value` | character | Short form of the soccer summary (e.g., "M: 15, G: 13: A: 0"); soccer only, null elsewhere. |

## `parse_athlete_bio`

Web v3 athlete bio: `{ team_history, awards }`, one row per team played for and one per award.

**Endpoints (1):** `athlete_bio`

**`team_history`**

| col_name | type | description |
|---|---|---|
| `display_name` | character | Team's full name (team_history). |
| `id` | character | ESPN id of the team (team_history) or of the award (awards). |
| `is_active` | logical | Whether the athlete is on this team now (team_history). |
| `links` | character | JSON-encoded list of the team's espn.com links (team_history). |
| `logo` | character | URL of the team's logo (team_history). |
| `logo_dark` | character | URL of the team's logo for dark backgrounds (team_history). |
| `season_count` | character | Number of seasons the athlete spent with the team (team_history). |
| `seasons` | character | Every stint with the team as season spans (team_history, e.g., "2003-2010, 2014-2018"), or the list of seasons the award was won (awards). |
| `slug` | character | ESPN slug of the team (team_history). |
| `uid` | character | ESPN universal id of the team (team_history). |

**`awards`**

| col_name | type | description |
|---|---|---|
| `display_count` | character | How many times the athlete won the award, as displayed (awards, e.g., "4x"). |
| `id` | character | ESPN id of the team (team_history) or of the award (awards). |
| `league` | character | League of the award (awards). |
| `name` | character | Name of the award (awards, e.g., "All-NBA 2nd Team"). |
| `seasons` | character | Every stint with the team as season spans (team_history, e.g., "2003-2010, 2014-2018"), or the list of seasons the award was won (awards). |

## `parse_coaches`

Coaches catalog.

**Endpoints (1):** `season_coaches`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_draft`

Draft rounds / picks.

**Endpoints (1):** `season_draft`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_site_draft`

Site v2 draft: one row per pick, with the team, athlete, position and prospect grades.

**Endpoints (1):** `draft`

| col_name | type | description |
|---|---|---|
| `year` | integer | Year of the draft (e.g., 2024). |
| `round` | integer | Round of the pick. |
| `pick` | integer | Pick number within the round. |
| `overall` | integer | Overall pick number across every round. |
| `team_id` | character | ESPN team id of the team holding the pick. |
| `team_abbreviation` | character | Abbreviation of the team holding the pick (e.g., "ATL"), looked up from the payload's teams list. |
| `team_display_name` | character | Full name of the team holding the pick (e.g., "Atlanta Hawks"). |
| `traded` | logical | Whether the pick changed hands before it was made. |
| `trade_note` | character | ESPN's note on a traded pick (e.g., "From CAR"); null when the pick was not traded. |
| `pick_status` | character | State of the pick (e.g., "SELECTION_MADE", "ON_THE_CLOCK"). |
| `athlete_id` | character | ESPN athlete id of the drafted player (the athlete's alternativeId, else read from its uid), the id every other ESPN route takes; null before the pick is made, and on every NHL pick (ESPN lists NHL picks without the athlete). |
| `prospect_id` | character | ESPN's id for the draft-prospect record, which differs from athlete_id. |
| `athlete_display_name` | character | Full name of the drafted player. |
| `position_id` | character | ESPN position id of the drafted player. |
| `position_abbreviation` | character | Abbreviation of the drafted player's position (e.g., "PG", "QB"), looked up from the payload's positions list. |
| `athlete_height` | character | Height of the drafted player as ESPN displays it (e.g., 6'9"). |
| `athlete_weight` | character | Weight of the drafted player as ESPN displays it (e.g., "195 lbs"); null where ESPN gives none. |
| `prior_team_abbreviation` | character | Abbreviation of the player's team before the draft (a college, club or country, e.g., "USC"). |
| `prior_team_location` | character | Location name of the player's pre-draft team (e.g., "Iowa"). |
| `prior_team_name` | character | Name of the player's pre-draft team (e.g., "Hawkeyes"). |
| `league_affiliation` | character | League or country the player came from when not a US college (e.g., "France", "G League Ignite"). |
| `position_rank` | integer | ESPN's pre-draft rank of the player among prospects at the position. |
| `overall_rank` | integer | ESPN's pre-draft overall rank of the player among prospects. |
| `grade` | integer | ESPN's pre-draft scouting grade of the player (NFL; rare elsewhere). |

## `parse_draft_rounds`

Core v2 draft, every round: one row per pick, with the athlete and team `$ref` links.

**Endpoints (1):** `season_draft_rounds`

| col_name | type | description |
|---|---|---|
| `round_number` | integer | Round of the pick, read from the round it is listed under. |
| `pick` | integer | Pick number within the round. |
| `overall` | integer | Overall pick number in the draft. |
| `traded` | logical | Whether the pick was traded. |
| `trade_note` | character | ESPN's note on how the team got the pick (e.g., "via IND"); it can be set when traded is false. |
| `status_id` | character | ESPN status id of the pick (3 is selection made). |
| `status_name` | character | Status key of the pick (e.g., "SELECTION_MADE"). |
| `status_description` | character | Status of the pick (e.g., "Selection Made"). |
| `athlete_$ref` | character | Core v2 URL of the drafted player's draft profile (/draft/athletes/\<id\>); that id is not the athlete id. |
| `team_$ref` | character | Core v2 URL of the team holding the pick. |

## `parse_team_depthcharts`

Site v2 team depth chart: one row per athlete slot (group, position slot, depth rank).

**Endpoints (1):** `team_depthcharts`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season the depth chart belongs to (payload season.year). |
| `season_type` | integer | Season type of the depth chart (payload season.type; 2 regular season, 4 off season). |
| `team_id` | character | ESPN team id (Int64), read from the payload's inline team object (team.id, sent as a string such as "4"); the same on every row. |
| `team_display_name` | character | Full name of the team (e.g., "Cincinnati Bengals"). |
| `team_abbreviation` | character | Abbreviation of the team (e.g., "CIN"). |
| `group_id` | character | ESPN id of the depth-chart group (e.g., 16 for the NFL's "Base 4-3 D"). |
| `group_name` | character | Name of the depth-chart group (e.g., "3WR 1TE", "Special Teams", "Power Play"; "Depth Chart" where a league has one group). |
| `position_slot` | character | ESPN's key for the slot (e.g., "wr1", "lde", "c"); it tells apart slots that share a position, such as NFL's three wide-receiver spots. |
| `position_id` | character | ESPN position id of the slot. |
| `position_abbreviation` | character | Abbreviation of the slot's position (e.g., "WR", "LDE"). |
| `position_name` | character | Full name of the slot's position (e.g., "Wide Receiver"). |
| `depth_rank` | integer | The athlete's place in the slot's list, from 1 (1 = the starter). |
| `athlete_id` | character | ESPN athlete id (Int64), read from the athlete entry's own id in the slot's athletes list (inline, sent as a string, no $ref). |
| `athlete_display_name` | character | Full name of the athlete. |
| `athlete_short_name` | character | Short name of the athlete (e.g., "B. Cook"). |
| `espn_timestamp` | character | Time ESPN stamped on the payload (ISO-8601 UTC, e.g., "2026-12-15T16:55:43Z"). |

## `parse_league_calendar`

Core v2 league calendar: `{ dates, sections }`, one row per date with games, and one per season type and week.

**Endpoints (1):** `league_calendar`

**`dates`**

| col_name | type | description |
|---|---|---|
| `date` | character | One listed date, as ESPN's ISO timestamp (e.g., "2026-10-03T07:00Z"). |
| `calendar_type` | character | The calendar the dates come from ("ondays", "offdays", "blacklist" or "whitelist"). |
| `start_date` | character | First day of the calendar's window (the current season). |
| `end_date` | character | Last day of the calendar's window. |

**`sections`**

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the calendar, read from the payload's season link (/seasons/\<year\>). |
| `season_type` | integer | ESPN season type of the section (1 preseason, 2 regular season, 3 postseason, 4 off season, 5 the NBA's play-in). |
| `section_label` | character | Name of the season type (e.g., "Regular Season"). |
| `section_detail` | character | Date range of the season type as ESPN displays it (e.g., "Oct 20-Apr 11"); null where ESPN gives none. |
| `section_start_date` | character | First day of the season type, as ESPN's ISO timestamp. |
| `section_end_date` | character | Last day of the season type, as ESPN's ISO timestamp. |
| `week` | integer | Week number within the season type; null for a season type without weeks. |
| `week_label` | character | Name of the week (e.g., "Week 1", "Preseason Week 1"); null for a season type without weeks. |
| `week_alternate_label` | character | ESPN's alternate name of the week; null for a season type without weeks. |
| `week_detail` | character | Date range of the week as ESPN displays it (e.g., "Sep 6-15"). |
| `week_start_date` | character | First day of the week, as ESPN's ISO timestamp. |
| `week_end_date` | character | Last day of the week, as ESPN's ISO timestamp. |

## `parse_event_competitor_roster`

Per-competitor roster on an event.

**Endpoints (1):** `event_competitor_roster`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_event_competitor_statistics`

Per-competitor statistics on an event.

**Endpoints (2):** `event_competitor_statistics`, `event_statistics`

| col_name | type | description |
|---|---|---|
| `split_name` | character | Split / season-segment name |
| `category_name` | character | Statistic category name |
| `stat_name` | character | Statistic name |
| `stat_abbreviation` | character | Statistic abbreviation |
| `stat_value` | number | Numeric statistic value |
| `stat_display_value` | character | Formatted statistic value |
| `stat_description` | character | Statistic description |

## `parse_event_competitor_linescores`

Per-competitor linescores on an event.

**Endpoints (1):** `event_competitor_linescores`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_event_plays`

Core v2 event plays.

**Endpoints (1):** `event_plays`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_event_play_personnel`

Core v2 play personnel: one row per athlete on the ice or field for one play.

**Endpoints (1):** `event_play_personnel`

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event (game) id, read from the payload's $ref. |
| `competition_id` | character | ESPN competition id, read from the payload's $ref (the event id for a single-competition game). |
| `play_id` | character | ESPN play id, read from the payload's $ref. |
| `team_id` | character | ESPN team id of the athlete's side, read from the competitor link. |
| `athlete_id` | character | ESPN athlete id, read from the entry's athlete link. |
| `position_id` | character | ESPN position id the athlete is listed at, read from the entry's position link. |
| `whereabouts_id` | character | ESPN id of the athlete's whereabouts on the play (1 = in play). |
| `whereabouts_name` | character | ESPN key of the athlete's whereabouts (e.g., "ROSTER_WHEREABOUTS_IN_PLAY"). |
| `whereabouts_description` | character | The whereabouts as ESPN describes it (e.g., "In Play"). |
| `athlete_ref` | character | Core v2 URL of the athlete for that season. |
| `statistics_ref` | character | Core v2 URL of the athlete's statistics for the game. |

## `parse_team_schedule`

A team's Site v2 schedule (one row per event).

**Endpoints (1):** `team_schedule`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_team_roster`

A team's roster (one row per athlete).

**Endpoints (1):** `team_roster`

| col_name | type | description |
|---|---|---|
| `id` | character |  |
| `uid` | character | ESPN universal id for the athlete. |
| `guid` | character |  |
| `alternate_ids_sdr` | character |  |
| `first_name` | character | Athlete's first (given) name. |
| `last_name` | character | Athlete's last (family) name. |
| `full_name` | character |  |
| `display_name` | character | Athlete's full display name as shown on ESPN. |
| `short_name` | character | Athlete's abbreviated display name (e.g. 'L. James'). |
| `weight` | integer | Athlete weight in pounds. |
| `display_weight` | character | Athlete weight, formatted for display. |
| `height` | integer | Athlete height in inches. |
| `display_height` | character | Athlete height, formatted for display. |
| `age` | integer | Athlete age in years. |
| `date_of_birth` | character | Athlete date of birth (ISO 8601). |
| `debut_year` | integer |  |
| `links` | character |  |
| `birth_place_city` | character |  |
| `birth_place_country` | character |  |
| `college_id` | character |  |
| `college_guid` | character |  |
| `college_mascot` | character |  |
| `college_name` | character |  |
| `college_short_name` | character |  |
| `college_abbrev` | character |  |
| `college_logos` | character |  |
| `slug` | character | URL slug for the athlete. |
| `headshot_href` | character |  |
| `headshot_alt` | character |  |
| `jersey` | character | Athlete's jersey number as a string. |
| `position_id` | character |  |
| `position_name` | character | Full position name (e.g. 'Point Guard', 'Goalkeeper'). |
| `position_display_name` | character |  |
| `position_abbreviation` | character |  |
| `position_leaf` | logical |  |
| `injuries` | character |  |
| `teams` | character |  |
| `contracts` | character |  |
| `experience_years` | integer |  |
| `contract_bird_status` | integer |  |
| `contract_base_year_compensation_active` | logical |  |
| `contract_poison_pill_provision_active` | logical |  |
| `contract_incoming_trade_value` | integer |  |
| `contract_outgoing_trade_value` | integer |  |
| `contract_minimum_salary_exception` | logical |  |
| `contract_option_type` | integer |  |
| `contract_salary` | integer |  |
| `contract_salary_remaining` | integer |  |
| `contract_years_remaining` | integer |  |
| `contract_season_year` | integer |  |
| `contract_season_start_date` | character |  |
| `contract_season_end_date` | character |  |
| `contract_trade_kicker_active` | logical |  |
| `contract_trade_kicker_percentage` | integer |  |
| `contract_trade_kicker_value` | integer |  |
| `contract_trade_kicker_trade_value` | integer |  |
| `contract_trade_restriction` | logical |  |
| `contract_unsigned_foreign_pick` | logical |  |
| `contract_active` | logical |  |
| `status_id` | character |  |
| `status_name` | character |  |
| `status_type` | character |  |
| `status_abbreviation` | character |  |
| `citizenship` | character | Athlete citizenship. |
| `birth_place_state` | character |  |
| `hand_type` | character |  |
| `hand_abbreviation` | character |  |
| `hand_display_value` | character |  |

## `parse_news`

ESPN news articles (league / team / athlete scoped).

**Endpoints (3):** `athlete_news`, `news`, `team_news`

| col_name | type | description |
|---|---|---|
| `id` | integer | ESPN numeric identifier for the article. |
| `now_id` | character | ESPN 'now' feed id. |
| `content_key` | character | Internal content key. |
| `data_source_identifier` | character | Source-system identifier. |
| `type` | character | Article type (Story, Media, HeadlineNews, etc.). |
| `headline` | character | Article headline. |
| `description` | character | Article summary/description. |
| `last_modified` | character | Last-modified timestamp (ISO 8601). |
| `published` | character | Publish timestamp (ISO 8601). |
| `images` | character | Article images (list, stringified). |
| `categories` | character | Article categories (list, stringified). |
| `premium` | logical | Whether the article is premium/paywalled. |
| `links_web_href` | character | Web article URL. |
| `links_mobile_href` | character | Mobile article URL. |
| `links_api_self_href` | character | ESPN API canonical self-link for the article resource. |
| `links_app_sportscenter_href` | character | SportsCenter app deep link. |
| `byline` | character | Author byline string as published by ESPN. |

## `parse_transactions`

Site v2 transactions: one row per transaction, with the date, the text and the team.

**Endpoints (1):** `transactions`

| col_name | type | description |
|---|---|---|
| `date` | character | Timestamp of the transaction in UTC ISO 8601 form (e.g., "2026-10-06T07:00Z"). |
| `description` | character | Text summary of the roster move, including the action, player position and player name (e.g., "Waived G Terrell Brown Jr."). |
| `team_abbreviation` | character | Short abbreviation of the team involved in the transaction (e.g., "UTAH"). |
| `team_alternate_color` | character | Secondary brand color of the team as a hex RGB string without the leading hash (e.g., "79a3dc"). |
| `team_color` | character | Primary brand color of the team as a hex RGB string without the leading hash (e.g., "4e008e"). |
| `team_display_name` | character | Full display name of the team involved in the transaction, including location and nickname (e.g., "Utah Jazz"). |
| `team_id` | character | ESPN numeric identifier of the team involved in the transaction (e.g., 26). |
| `team_links` | character | JSON-encoded list of ESPN web link nodes for the team, such as its clubhouse page, each with href, text, language and rel. |
| `team_location` | character | Location portion of the team's name, usually the city or state (e.g., "Utah"). |
| `team_logos` | character | JSON-encoded list of logo image nodes for the team, each with href, width, height, rel and last-updated timestamp. |
| `team_name` | character | Nickname of the team without the location (e.g., "Jazz"). |

## `parse_injuries`

Injury report rows (league / team / athlete scoped).

**Endpoints (2):** `injuries`, `team_injuries`

| col_name | type | description |
|---|---|---|
| `id` | character | ESPN numeric identifier for the team. |
| `display_name` | character | Team's full display name as shown on ESPN (e.g., "Atlanta Hawks"); each row is one team. |
| `injuries` | character | Injury entries for the team's athletes (list of dicts, stringified): each names the athlete and carries status, type, details, dates and ESPN's comments. |

## `parse_rankings`

Site v2 poll rankings (cfb, mbb, wbb, mch, wch): one row per (poll, team), ranked teams and those receiving votes.

**Endpoints (1):** `rankings`

| col_name | type | description |
|---|---|---|
| `poll_id` | integer | ESPN poll id as a decimal string, e.g. '1' = AP Top 25, '2' = Coaches Poll, '20' = FCS Coaches Poll, '10624' = USCHO Men's Poll. |
| `poll_name` | character | Full poll name, e.g. 'AP Top 25', 'AFCA Coaches Poll', "USCHO Women's Poll". |
| `poll_short_name` | character | Short poll label, e.g. 'AP Poll'. |
| `poll_type` | character | ESPN poll type code, e.g. 'ap', 'usa' (coaches), 'fcs', 'USCHOMENSPOLL'. |
| `season` | integer | Season year of the poll (ESPN's ending year for a season that spans two calendar years, e.g. 2026 for 2025-26). |
| `season_type` | integer | Season phase of the poll: 1 = preseason, 2 = regular season, 3 = postseason. |
| `week` | integer | Poll week within season_type (the week ESPN's Core v2 rankings URL uses). |
| `week_display` | character | Poll week as ESPN labels it, e.g. 'Week 6'. |
| `poll_date` | character | Date the poll was released (ISO 8601, UTC). |
| `ranked` | logical | true for the poll's ranked teams; false for teams that only received votes. |
| `team_id` | character | ESPN team id as a decimal string (the dtype of scoreboard home_id / away_id). |
| `rank` | integer | Rank in this poll (1 = top). Null on vote-receiving rows. |
| `previous_rank` | integer | Position in the previous poll; 0 when the team was unranked then. |
| `points` | double | Poll points received (0 for polls ESPN ships without points, such as USCHO). |
| `first_place_votes` | integer | First-place votes received. Null when the poll does not report them. |
| `trend` | character | Movement since the previous poll as ESPN prints it, e.g. '+3', '-2', or '-' for no change. |
| `record_summary` | character | Team's win-loss record at the poll date, e.g. '5-0'. |
| `team_uid` | character | ESPN universal team id, e.g. 's:20~l:23~t:251'. |
| `team_location` | character | Team location (school name), e.g. 'Texas'. |
| `team_name` | character | Team mascot name, e.g. 'Longhorns'. |
| `team_nickname` | character | Short team name ESPN displays, e.g. 'Texas'. |
| `team_abbreviation` | character | Short team code ESPN displays, e.g. 'TEX'. |
| `team_color` | character | Team primary color as a hex string without '#'. Null for teams ESPN ships without one. |
| `team_logo` | character | URL of the team logo on ESPN's CDN. |
| `last_updated` | character | When ESPN last updated this poll entry (ISO 8601, UTC). |

## `parse_leaderboard`

Golf leaderboard: one row per player in the event's field, sorted by leaderboard order.

**Endpoints (1):** `leaderboard`

| col_name | type | description |
|---|---|---|
| `event_id` | character | ESPN event (tournament) id. |
| `event_name` | character | Tournament name (e.g. "Masters Tournament"). |
| `event_date` | character | Tournament start date, ISO 8601 UTC as ESPN sends it. |
| `event_status` | character | Tournament status name (e.g. "STATUS_FINAL", "STATUS_IN_PROGRESS", "STATUS_SCHEDULED"). |
| `player_id` | character | ESPN golfer (athlete) id. |
| `player_name` | character | Golfer's display name. |
| `player_short_name` | character | Golfer's short name (e.g. "R. McIlroy"). |
| `country` | character | Country the golfer represents, from the flag ESPN shows beside the name. |
| `amateur` | logical | True for an amateur in the field. Null on the scoreboard, which does not carry it. |
| `sort_order` | integer | Leaderboard order (1 = leader). Players tied on score keep distinct values here. |
| `position` | character | Displayed position, with a "T" prefix for a tie (e.g. "1", "T3"). Null for a player off the board (missed cut, withdrawn) and on the scoreboard. |
| `position_is_tie` | logical | True when the position is shared. Null for a player off the board and on the scoreboard. |
| `player_status` | character | Player status name (e.g. "STATUS_FINISH", "STATUS_CUT", "STATUS_IN_PROGRESS"). ESPN files a withdrawal and a disqualification under "STATUS_CUT" too; player_status_abbr separates them. Null on the scoreboard. |
| `player_status_abbr` | character | Player status as ESPN abbreviates it ("F" finished, "CUT" missed cut, "WD" withdrawn, "DQ" disqualified). Null on the scoreboard. |
| `playoff` | logical | True for a player who was in the event's playoff, False otherwise. Null on the scoreboard. |
| `thru` | integer | Holes completed in the current round (18 when the round is done), whatever hole the round started on. 18 for a playoff player (playoff holes are not a round). Null on the scoreboard. |
| `to_par` | integer | Total score relative to par as an integer ("E" is 0, "-12" is -12); null when no score is posted. |
| `to_par_display` | character | Total score relative to par as ESPN displays it (e.g. "-12", "E", "+3"). |
| `total_strokes` | integer | Total strokes over the rounds played. On the scoreboard it is summed from round_1 to round_4. |
| `round_1` | integer | Strokes in round 1; null when the round was not played. A round in progress holds the strokes so far (see thru); a playoff is never a round. |
| `round_2` | integer | Strokes in round 2; null when the round was not played. |
| `round_3` | integer | Strokes in round 3; null when the round was not played (a missed cut, or not started). |
| `round_4` | integer | Strokes in round 4; null when the round was not played (a missed cut, a 54-hole event, or not started). |
| `round_1_to_par` | character | Round 1 score relative to par as ESPN displays it (e.g. "-5"); null when the round was not played. |
| `round_2_to_par` | character | Round 2 score relative to par as ESPN displays it; null when the round was not played. |
| `round_3_to_par` | character | Round 3 score relative to par as ESPN displays it; null when the round was not played. |
| `round_4_to_par` | character | Round 4 score relative to par as ESPN displays it; null when the round was not played. |
| `earnings` | numeric | Prize money won, in the tour's currency (0.0 for a missed cut). Null on the scoreboard. |
| `cup_points` | numeric | Season-long points earned at the event (FedExCup on the PGA Tour, the Race to the CME Globe on the LPGA). Null on the scoreboard. |

## `parse_tourschedule`

Tennis tour calendar: one row per tournament of a season, with each draw's champion and defending champion.

**Endpoints (1):** `tourschedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the calendar (e.g. 2026). |
| `event_id` | character | ESPN event id, the tournament in one season, as text: "\<tournament id\>-\<season\>" (e.g. "189-2026"). |
| `tournament_id` | character | ESPN tournament id, the same every season (e.g. 189, the US Open); the number event_id starts with. |
| `event_name` | character | Tournament name (e.g. "ASB Classic"). |
| `start_date` | character | First day of the tournament as ESPN sends it (ISO 8601, UTC). |
| `end_date` | character | Last day of the tournament as ESPN sends it (ISO 8601, UTC). |
| `location` | character | Host city and country; several places are joined with " / ". |
| `major` | logical | True for a Grand Slam tournament. |
| `event_status` | character | Tournament status name (e.g. "STATUS_FINAL"). |
| `mens_singles_champion` | character | Men's singles champion. Null when the draw is not held or not finished. |
| `mens_singles_champion_id` | character | ESPN athlete id of mens_singles_champion. |
| `womens_singles_champion` | character | Women's singles champion. Null when the draw is not held or not finished. |
| `womens_singles_champion_id` | character | ESPN athlete id of womens_singles_champion. |
| `mens_doubles_champion` | character | Men's doubles champion, first player of the pair. Null when the draw is not held or not finished. |
| `mens_doubles_champion_id` | character | ESPN athlete id of mens_doubles_champion. |
| `mens_doubles_champion_partner` | character | Men's doubles champion, second player of the pair. |
| `mens_doubles_champion_partner_id` | character | ESPN athlete id of mens_doubles_champion_partner. |
| `womens_doubles_champion` | character | Women's doubles champion, first player of the pair. Null when the draw is not held or not finished. |
| `womens_doubles_champion_id` | character | ESPN athlete id of womens_doubles_champion. |
| `womens_doubles_champion_partner` | character | Women's doubles champion, second player of the pair. |
| `womens_doubles_champion_partner_id` | character | ESPN athlete id of womens_doubles_champion_partner. |
| `mixed_doubles_champion` | character | Mixed doubles champion, first player of the pair. Null when the draw is not held or not finished. |
| `mixed_doubles_champion_id` | character | ESPN athlete id of mixed_doubles_champion. |
| `mixed_doubles_champion_partner` | character | Mixed doubles champion, second player of the pair. |
| `mixed_doubles_champion_partner_id` | character | ESPN athlete id of mixed_doubles_champion_partner. |
| `mens_singles_defending_champion` | character | Men's singles defending champion (the previous edition's winner). Null when ESPN names none. |
| `mens_singles_defending_champion_id` | character | ESPN athlete id of mens_singles_defending_champion. |
| `womens_singles_defending_champion` | character | Women's singles defending champion (the previous edition's winner). Null when ESPN names none. |
| `womens_singles_defending_champion_id` | character | ESPN athlete id of womens_singles_defending_champion. |
| `mens_doubles_defending_champion` | character | Men's doubles defending champion (the previous edition's winner), first player of the pair. Null when ESPN names none. |
| `mens_doubles_defending_champion_id` | character | ESPN athlete id of mens_doubles_defending_champion. |
| `mens_doubles_defending_champion_partner` | character | Men's doubles defending champion (the previous edition's winner), second player of the pair. |
| `mens_doubles_defending_champion_partner_id` | character | ESPN athlete id of mens_doubles_defending_champion_partner. |
| `womens_doubles_defending_champion` | character | Women's doubles defending champion (the previous edition's winner), first player of the pair. Null when ESPN names none. |
| `womens_doubles_defending_champion_id` | character | ESPN athlete id of womens_doubles_defending_champion. |
| `womens_doubles_defending_champion_partner` | character | Women's doubles defending champion (the previous edition's winner), second player of the pair. |
| `womens_doubles_defending_champion_partner_id` | character | ESPN athlete id of womens_doubles_defending_champion_partner. |
| `mixed_doubles_defending_champion` | character | Mixed doubles defending champion (the previous edition's winner), first player of the pair. Null when ESPN names none. |
| `mixed_doubles_defending_champion_id` | character | ESPN athlete id of mixed_doubles_defending_champion. |
| `mixed_doubles_defending_champion_partner` | character | Mixed doubles defending champion (the previous edition's winner), second player of the pair. |
| `mixed_doubles_defending_champion_partner_id` | character | ESPN athlete id of mixed_doubles_defending_champion_partner. |

## `parse_summary`

Site v2 game summary dispatcher — returns 21 sub-frames.

**Endpoints (1):** `summary`

`summary` is a dispatcher: `{ parsed: true }` returns an object of all 21 sub-frames keyed by section; `{ parsed: true, section: '<name>' }` returns just that one. See [Summary sub-frames](#summary-sub-frames) below.

## `parse_items`

Generic Core v2 paginated list — one row per item (often a `$ref` pointer).

**Endpoints (58):** `athlete_awards`, `athlete_contracts`, `athlete_injuries`, `athlete_notes`, `athlete_record`, `athlete_records`, `athlete_seasons`, `athlete_statisticslog`, `athletes_index`, `awards`, `calendar`, `circuits`, `event_broadcasts`, `event_competitions`, `event_competitor_record`, `event_competitors`, `event_odds`, `event_officials`, `event_probabilities`, `event_propbets`, `event_scoringplays`, `events`, `franchises`, `league_notes`, `positions`, `recruiting_athletes`, `recruiting_rankings`, `recruiting_years`, `season_athletes`, `season_awards`, `season_draft_round_picks`, `season_freeagents`, `season_futures`, `season_group_children`, `season_group_teams`, `season_groups`, `season_manufacturers`, `season_powerindex`, `season_powerindex_leaders`, `season_recruits`, `season_teams`, `season_type_corrections`, `season_type_standings`, `season_types`, `season_week_events`, `season_week_powerindex`, `season_week_rankings`, `season_weeks`, `seasons`, `talentpicks`, `team_history`, `team_leaders`, `team_record`, `team_transactions`, `teams_core`, `tournament_seasons`, `tournaments`, `venues`

| col_name | type | description |
|---|---|---|
| `$ref` | character | Core v2 $ref URL to the resource |

## `parse_single_entity`

Generic Core v2 single resource — one row for the entity.

**Endpoints (38):** `athlete_core`, `athlete_fights`, `athlete_hotzones`, `athlete_info`, `award`, `circuit`, `coach`, `coach_record`, `coach_season`, `event`, `event_competition`, `event_competitor`, `event_competitor_status`, `event_official_detail`, `event_play`, `event_powerindex`, `event_predictor`, `event_situation`, `event_status`, `franchise`, `league_root`, `position`, `season_athlete`, `season_group`, `season_info`, `season_manufacturer`, `season_pointer`, `season_team`, `season_type`, `season_type_standing`, `season_week`, `season_week_ranking`, `standings_core`, `team`, `team_core`, `tournament`, `tournament_season`, `venue`

_Generic / dynamic passthrough — the column set varies by league and payload (e.g. Core v2 `$ref` items or a league-specific catalog). Call with `{ parsed: true }` to inspect the columns for a given league._

## `parse_cdn_game`

CDN play-by-play / box-score page: its `gamepackageJSON` (a Site v2 summary) through the `summary` dispatcher — an object of 21 sub-frames, or one `section` (see [Summary sub-frames](#summary-sub-frames)).

**Endpoints (2):** `cdn_boxscore`, `cdn_playbyplay`


## `parse_cdn_scoreboard`

CDN scoreboard page: its `sbData` (a Site v2 scoreboard), one row per game — the `parse_scoreboard` columns.

**Endpoints (1):** `cdn_scoreboard`

| col_name | type | description |
|---|---|---|
| `game_id` | character |  |
| `uid` | character | ESPN universal event identifier in the form s:sport~l:league~e:event (e.g., "s:20~l:23~e:401636892"). |
| `date` | character | Match start timestamp (ISO 8601, UTC). |
| `name` | character | Full event name (e.g. 'Team A at Team B'). |
| `short_name` | character | Abbreviated event name (e.g. 'TA @ TB'). |
| `season_year` | integer | Integer season year ESPN assigns the event (e.g. 2025 for the 2025-26 season). |
| `season_type` | integer | ESPN season-type id of the event's season: 1 preseason, 2 regular season, 3 postseason, 4 offseason for the US leagues; soccer competitions carry their own competition-specific ids (e.g. 13481). |
| `season_slug` | character | ESPN slug of the event's season type (e.g. 'regular-season', 'post-season'; soccer competitions use their own, such as 'final' or 'torneo-apertura'). |
| `status_type_id` | character | ESPN status-type id for the game's state, stored as an integer (e.g., 3 for final). |
| `status_type_name` | character | ESPN status-type constant name (e.g., "STATUS_FINAL"). |
| `status_type_state` | character | Coarse game state: "pre" before the game starts, "in" while it is live, "post" once it is finished. |
| `status_type_completed` | logical | Whether the game has finished (TRUE once the status is final). |
| `status_type_description` | character | Short human-readable status label (e.g., "Final"). |
| `status_type_detail` | character | Full status text shown for the game (e.g., "Final"); while live it carries the clock and period. |
| `status_type_short_detail` | character | Abbreviated status text shown on the scoreboard (e.g., "Final"). |
| `status_clock` | integer | Game clock in seconds as ESPN reports it: time remaining in the period for clock sports, elapsed seconds for soccer (e.g. 5400.0 at full time); 0.0 once a game has ended. |
| `status_display_clock` | character | Game clock as ESPN displays it: minutes and seconds in most sports (e.g., "0:00"), seconds with a decimal late in a basketball period (e.g., "0.0"), or elapsed minutes with stoppage time in soccer (e.g., "90'+12'"). |
| `status_period` | integer | Current or final period number (quarter, half, inning or period, depending on the sport). |
| `neutral_site` | logical | Whether the match is played at a neutral venue. |
| `conference_competition` | logical | Whether the game is played between teams of the same conference. |
| `attendance` | integer | Reported attendance at the game, as an integer count of people (e.g., 45310). |
| `venue_id` | character | ESPN identifier of the venue where the game is played. |
| `venue_full_name` | character | Full name of the stadium or venue (e.g., "Mountain America Stadium"). |
| `venue_city` | character | City where the venue is located (e.g., "Tempe"). |
| `venue_state` | character | State abbreviation of the venue's address (e.g., "AZ"). |
| `venue_indoor` | logical | Whether the venue is indoors (TRUE) or outdoors (FALSE). |
| `broadcast` | character | Every network name of the competition in feed order, deduped and ", "-joined (an entry with no names gives its market); "" when the game lists no broadcast. |
| `note` | character | Event note text from the competition (e.g. a series or game label such as 'World Series - Game 1', or a shootout result); an empty string when there is none. |
| `home_id` | character | ESPN team id of the home team (e.g., 9). |
| `home_name` | character | Nickname of the home team without its location (e.g., "Sun Devils"). |
| `home_abbreviation` | character | Abbreviation of the home team (e.g., "ASU"). |
| `home_display_name` | character | Full display name of the home team, location plus nickname (e.g., "Arizona State Sun Devils"). |
| `home_location` | character | Location or school name of the home team (e.g., "Arizona State"). |
| `home_color` | character | Primary team color of the home team as a hex RGB string without the leading hash (e.g., "ffc627"). |
| `home_alternate_color` | character | Alternate team color of the home team as a hex RGB string without the leading hash (e.g., "8c1d40"). |
| `home_logo` | character | URL of the home team's logo image (e.g., "https://a.espncdn.com/i/teamlogos/ncaa/500/9.png"). |
| `home_score` | character | Home team's score. For cricket, the innings string (e.g. '161/5 (18/20 ov, target 156)'). |
| `home_winner` | logical | Whether the home team won the game; TRUE for the winner. |
| `home_rank` | character | Home team's current curated ranking (e.g., AP/CFP poll position); ESPN uses 99 for unranked teams. |
| `away_id` | character | ESPN team id of the away team. |
| `away_name` | character | Nickname of the away team without its location (e.g., "Utes"). |
| `away_abbreviation` | character | Abbreviation of the away team (e.g., "UTAH"). |
| `away_display_name` | character | Full display name of the away team, location plus nickname (e.g., "Utah Utes"). |
| `away_location` | character | Location or school name of the away team (e.g., "Utah"). |
| `away_color` | character | Primary team color of the away team as a hex RGB string without the leading hash. |
| `away_alternate_color` | character | Alternate team color of the away team as a hex RGB string without the leading hash. |
| `away_logo` | character | URL of the away team's logo image. |
| `away_score` | character | Away team's score. For cricket, the innings string. |
| `away_winner` | logical | Whether the away team won the game; TRUE for the winner. |
| `away_rank` | character | Away team's current curated ranking (e.g., AP/CFP poll position); ESPN uses 99 for unranked teams. |

## `parse_cdn_schedule`

CDN schedule page: every day's games, one row per game — the `parse_scoreboard` columns.

**Endpoints (1):** `cdn_schedule`

| col_name | type | description |
|---|---|---|
| `game_id` | character |  |
| `uid` | character | ESPN universal event identifier in the form s:sport~l:league~e:event (e.g., "s:20~l:23~e:401636892"). |
| `date` | character | Match start timestamp (ISO 8601, UTC). |
| `name` | character | Full event name (e.g. 'Team A at Team B'). |
| `short_name` | character | Abbreviated event name (e.g. 'TA @ TB'). |
| `season_year` | integer | Integer season year ESPN assigns the event (e.g. 2025 for the 2025-26 season). |
| `season_type` | integer | ESPN season-type id of the event's season: 1 preseason, 2 regular season, 3 postseason, 4 offseason for the US leagues; soccer competitions carry their own competition-specific ids (e.g. 13481). |
| `season_slug` | character | ESPN slug of the event's season type (e.g. 'regular-season', 'post-season'; soccer competitions use their own, such as 'final' or 'torneo-apertura'). |
| `status_type_id` | character | ESPN status-type id for the game's state, stored as an integer (e.g., 3 for final). |
| `status_type_name` | character | ESPN status-type constant name (e.g., "STATUS_FINAL"). |
| `status_type_state` | character | Coarse game state: "pre" before the game starts, "in" while it is live, "post" once it is finished. |
| `status_type_completed` | logical | Whether the game has finished (TRUE once the status is final). |
| `status_type_description` | character | Short human-readable status label (e.g., "Final"). |
| `status_type_detail` | character | Full status text shown for the game (e.g., "Final"); while live it carries the clock and period. |
| `status_type_short_detail` | character | Abbreviated status text shown on the scoreboard (e.g., "Final"). |
| `status_clock` | integer | Game clock in seconds as ESPN reports it: time remaining in the period for clock sports, elapsed seconds for soccer (e.g. 5400.0 at full time); 0.0 once a game has ended. |
| `status_display_clock` | character | Game clock as ESPN displays it: minutes and seconds in most sports (e.g., "0:00"), seconds with a decimal late in a basketball period (e.g., "0.0"), or elapsed minutes with stoppage time in soccer (e.g., "90'+12'"). |
| `status_period` | integer | Current or final period number (quarter, half, inning or period, depending on the sport). |
| `neutral_site` | logical | Whether the match is played at a neutral venue. |
| `conference_competition` | logical | Whether the game is played between teams of the same conference. |
| `attendance` | integer | Reported attendance at the game, as an integer count of people (e.g., 45310). |
| `venue_id` | character | ESPN identifier of the venue where the game is played. |
| `venue_full_name` | character | Full name of the stadium or venue (e.g., "Mountain America Stadium"). |
| `venue_city` | character | City where the venue is located (e.g., "Tempe"). |
| `venue_state` | character | State abbreviation of the venue's address (e.g., "AZ"). |
| `venue_indoor` | logical | Whether the venue is indoors (TRUE) or outdoors (FALSE). |
| `broadcast` | character | Every network name of the competition in feed order, deduped and ", "-joined (an entry with no names gives its market); "" when the game lists no broadcast. |
| `note` | character | Event note text from the competition (e.g. a series or game label such as 'World Series - Game 1', or a shootout result); an empty string when there is none. |
| `home_id` | character | ESPN team id of the home team (e.g., 9). |
| `home_name` | character | Nickname of the home team without its location (e.g., "Sun Devils"). |
| `home_abbreviation` | character | Abbreviation of the home team (e.g., "ASU"). |
| `home_display_name` | character | Full display name of the home team, location plus nickname (e.g., "Arizona State Sun Devils"). |
| `home_location` | character | Location or school name of the home team (e.g., "Arizona State"). |
| `home_color` | character | Primary team color of the home team as a hex RGB string without the leading hash (e.g., "ffc627"). |
| `home_alternate_color` | character | Alternate team color of the home team as a hex RGB string without the leading hash (e.g., "8c1d40"). |
| `home_logo` | character | URL of the home team's logo image (e.g., "https://a.espncdn.com/i/teamlogos/ncaa/500/9.png"). |
| `home_score` | character | Home team's score. For cricket, the innings string (e.g. '161/5 (18/20 ov, target 156)'). |
| `home_winner` | logical | Whether the home team won the game; TRUE for the winner. |
| `home_rank` | character | Home team's current curated ranking (e.g., AP/CFP poll position); ESPN uses 99 for unranked teams. |
| `away_id` | character | ESPN team id of the away team. |
| `away_name` | character | Nickname of the away team without its location (e.g., "Utes"). |
| `away_abbreviation` | character | Abbreviation of the away team (e.g., "UTAH"). |
| `away_display_name` | character | Full display name of the away team, location plus nickname (e.g., "Utah Utes"). |
| `away_location` | character | Location or school name of the away team (e.g., "Utah"). |
| `away_color` | character | Primary team color of the away team as a hex RGB string without the leading hash. |
| `away_alternate_color` | character | Alternate team color of the away team as a hex RGB string without the leading hash. |
| `away_logo` | character | URL of the away team's logo image. |
| `away_score` | character | Away team's score. For cricket, the innings string. |
| `away_winner` | logical | Whether the away team won the game; TRUE for the winner. |
| `away_rank` | character | Away team's current curated ranking (e.g., AP/CFP poll position); ESPN uses 99 for unranked teams. |

## `parse_cdn_rankings`

CDN poll rankings page (cfb): one row per (poll, team), ranked teams and those receiving votes.

**Endpoints (1):** `cdn_rankings`

| col_name | type | description |
|---|---|---|
| `poll_id` | integer | Poll id (1 = AP Top 25). |
| `poll_name` | character | Poll name (e.g. AP Top 25, AFCA Coaches Poll). |
| `poll_short_name` | character | Short poll name. |
| `ranked` | logical | true for a ranked team, false for a team receiving votes. |
| `team_id` | character | ESPN team id, read from team_url (null when the team is not linked). |
| `team_display_name` | character | Team display name. |
| `trend` | character | Movement since the previous poll. |
| `formatted_record` | character | Win-loss record (e.g. 4-0). |
| `first_place_votes` | integer | First-place votes. |
| `rank` | integer | Poll rank (null for teams receiving votes). |
| `previous_rank` | integer | Rank in the previous poll. |
| `team_abbreviation` | character | Team abbreviation. |
| `team_url` | character | espn.com team page URL. |
| `team_logo` | character | Team logo URL. |
| `points` | integer | Poll points. |

## Per-sport parsers

On these sports' leagues the parser below replaces the endpoint's shared one. Its columns are on the sport's own reference pages, under each endpoint.

| sport | parser | endpoints |
|---|---|---|
| golf | `parse_leaderboard` | `leaderboard`, `scoreboard` |
| mma | `parse_mma_fights` | `athlete_fights` |
| mma | `parse_mma_record` | `athlete_record` |
| mma | `parse_mma_bouts` | `event`, `event_competition`, `event_competitions` |
| mma | `parse_mma_scorecard` | `event_competitor_linescores` |
| mma | `parse_mma_scoreboard` | `scoreboard` |
| racing | `parse_racing_results` | `event`, `event_competition`, `event_competitions`, `event_competitor`, `event_competitors` |
| racing | `parse_racing_scoreboard` | `scoreboard` |
| racing | `parse_racing_standings_table` | `season_type_standing` |
| racing | `parse_racing_standings` | `standings` |
| tennis | `parse_tennis_eventlog` | `athlete_eventlog`, `season_athlete_eventlog` |
| tennis | `parse_tennis_event` | `event` |
| tennis | `parse_tennis_matches` | `event_competition`, `event_competitions` |
| tennis | `parse_tennis_competitors` | `event_competitor`, `event_competitors` |
| tennis | `parse_tennis_roster` | `event_competitor_roster` |
| tennis | `parse_tennis_rankings` | `rankings` |
| tennis | `parse_tennis_scoreboard` | `scoreboard` |
| tennis | `parse_tennis_week_ranking` | `season_week_ranking` |
| tennis | `parse_tennis_tournament_season` | `tournament_season` |

## Summary sub-frames

The `summary` dispatcher (`parse_summary`) yields these 21 sub-frames. Football (NFL / CFB) games additionally populate `drives` / `drive_plays` / `scoring_plays`; other sports return those as zero-row frames. Betting sections (`against_the_spread` / `pickcenter` / `odds`) are sparse in past-game captures.

### `boxscore_player`

| col_name | type | description |
|---|---|---|
| `team_id` | character | ESPN team id |
| `team_abbreviation` | character | Team abbreviation |
| `team_display_name` | character | Team display name |
| `team_location` | character |  |
| `athlete_id` | character | ESPN athlete id |
| `athlete_display_name` | character | Athlete display name |
| `athlete_short_name` | character | Athlete short name |
| `athlete_jersey` | character | Jersey number |
| `athlete_position` | character | Position abbreviation |
| `starter` | logical |  |
| `active` | logical |  |
| `did_not_play` | logical |  |
| `ejected` | logical |  |
| `reason` | character |  |
| `minutes` | character |  |
| `points` | character |  |
| `field_goals_made_field_goals_attempted` | character |  |
| `three_point_field_goals_made_three_point_field_goals_attempted` | character |  |
| `free_throws_made_free_throws_attempted` | character |  |
| `rebounds` | character |  |
| `assists` | character |  |
| `turnovers` | character |  |
| `steals` | character |  |
| `blocks` | character |  |
| `offensive_rebounds` | character |  |
| `defensive_rebounds` | character |  |
| `fouls` | character |  |
| `plus_minus` | character |  |

### `boxscore_team`

| col_name | type | description |
|---|---|---|
| `team_id` | character | ESPN team id |
| `team_abbreviation` | character | Team abbreviation |
| `team_display_name` | character | Team display name |
| `home_away` | character | home or away |
| `display_order` | integer | Position of the bracket slot within its round, controlling top-to-bottom rendering. |
| `stat_name` | character | Statistic name |
| `stat_label` | character |  |
| `stat_display_value` | character | Formatted statistic value |
| `stat_value` | character | Numeric statistic value |

### `plays`

| col_name | type | description |
|---|---|---|
| `id` | character |  |
| `sequence_number` | character |  |
| `type_id` | character |  |
| `type_text` | character |  |
| `text` | character |  |
| `away_score` | integer |  |
| `home_score` | integer |  |
| `period_number` | integer |  |
| `period_display_value` | character |  |
| `clock_display_value` | character |  |
| `scoring_play` | logical |  |
| `score_value` | integer |  |
| `team_id` | character | ESPN team id |
| `participants` | character |  |
| `wallclock` | character |  |
| `shooting_play` | logical |  |
| `coordinate_x` | integer |  |
| `coordinate_y` | integer |  |
| `points_attempted` | integer |  |
| `short_description` | character |  |

### `winprobability`

| col_name | type | description |
|---|---|---|
| `home_win_percentage` | number |  |
| `tie_percentage` | integer |  |
| `play_id` | character |  |

### `leaders`

| col_name | type | description |
|---|---|---|
| `team_id` | character | ESPN team id |
| `team_abbreviation` | character | Team abbreviation |
| `category_name` | character | Statistic category name |
| `category_display_name` | character |  |
| `athlete_id` | character | ESPN athlete id |
| `athlete_display_name` | character | Athlete display name |
| `athlete_position` | character | Position abbreviation |
| `value` | integer |  |
| `display_value` | character |  |
| `main_stat_value` | character |  |
| `main_stat_label` | character |  |
| `summary` | character |  |

### `game_info`

| col_name | type | description |
|---|---|---|
| `attendance` | integer |  |
| `venue_id` | character |  |
| `venue_guid` | character |  |
| `venue_full_name` | character |  |
| `venue_short_name` | character |  |
| `venue_address_city` | character |  |
| `venue_address_state` | character |  |
| `venue_grass` | logical |  |

### `officials`

| col_name | type | description |
|---|---|---|
| `full_name` | character |  |
| `display_name` | character |  |
| `position_name` | character |  |
| `position_display_name` | character |  |
| `position_id` | character |  |
| `order` | integer |  |

### `header`

| col_name | type | description |
|---|---|---|
| `id` | character |  |
| `uid` | character |  |
| `season_year` | integer |  |
| `season_current` | logical |  |
| `season_type` | integer |  |
| `time_valid` | logical |  |
| `competitions` | character |  |
| `links` | character |  |
| `league_id` | character |  |
| `league_uid` | character |  |
| `league_name` | character |  |
| `league_abbreviation` | character |  |
| `league_slug` | character |  |
| `league_is_tournament` | logical |  |
| `league_links` | character |  |
| `league_logos` | character |  |

### `season_series`

| col_name | type | description |
|---|---|---|
| `type` | character |  |
| `title` | character |  |
| `description` | character |  |
| `summary` | character |  |
| `completed` | logical |  |
| `total_competitions` | integer |  |
| `series_label` | character |  |
| `series_score` | character |  |
| `short_summary` | character |  |
| `events` | character |  |

### `against_the_spread`

_Zero rows in the reference capture (football-only or sparse-in-past-games); the shape populates on a live game of the relevant sport._

### `standings`

| col_name | type | description |
|---|---|---|
| `group_header` | character |  |
| `conference_header` | character |  |
| `division_header` | character |  |
| `team_id` | character | ESPN team id |
| `team_uid` | character |  |
| `team_location` | character |  |
| `games_behind` | character |  |
| `losses` | character | Number of matches the team has lost. |
| `streak` | character |  |
| `win_percent` | character |  |
| `wins` | character | Number of matches the team has won. |

### `broadcasts`

_Zero rows in the reference capture (football-only or sparse-in-past-games); the shape populates on a live game of the relevant sport._

### `format`

| col_name | type | description |
|---|---|---|
| `regulation_periods` | integer |  |
| `regulation_display_name` | character |  |
| `regulation_slug` | character |  |
| `regulation_clock` | integer |  |
| `overtime_display_name` | character |  |
| `overtime_slug` | character |  |
| `overtime_clock` | integer |  |

### `pickcenter`

_Zero rows in the reference capture (football-only or sparse-in-past-games); the shape populates on a live game of the relevant sport._

### `odds`

_Zero rows in the reference capture (football-only or sparse-in-past-games); the shape populates on a live game of the relevant sport._

### `article`

| col_name | type | description |
|---|---|---|
| `id` | integer |  |
| `now_id` | character |  |
| `content_key` | character |  |
| `data_source_identifier` | character |  |
| `publishedkey` | character |  |
| `type` | character |  |
| `game_id` | character |  |
| `headline` | character |  |
| `description` | character |  |
| `link_text` | character |  |
| `categorized` | character |  |
| `originally_posted` | character |  |
| `last_modified` | character |  |
| `published` | character |  |
| `section` | character |  |
| `source` | character |  |
| `images` | character |  |
| `video` | character |  |
| `categories` | character |  |
| `keywords` | character |  |
| `story` | character |  |
| `premium` | logical |  |
| `is_live_blog` | logical |  |
| `links_web_href` | character |  |
| `links_mobile_href` | character |  |
| `links_api_self_href` | character |  |
| `links_app_sportscenter_href` | character |  |
| `allow_comments` | logical |  |
| `allow_search` | logical |  |
| `allow_content_reactions` | logical |  |

### `injuries`

| col_name | type | description |
|---|---|---|
| `team_id` | character | ESPN team id |
| `team_uid` | character |  |
| `team_display_name` | character | Team display name |
| `team_abbreviation` | character | Team abbreviation |
| `team_links` | character |  |
| `team_logo` | character |  |
| `team_logos` | character |  |
| `injuries` | character | Injury entries for the team's athletes (list of dicts, stringified): each names the athlete and carries status, type, details, dates and ESPN's comments. |

### `news`

| col_name | type | description |
|---|---|---|
| `id` | integer | ESPN numeric identifier for the article. |
| `now_id` | character | ESPN 'now' feed id. |
| `content_key` | character | Internal content key. |
| `data_source_identifier` | character | Source-system identifier. |
| `type` | character | Article type (Story, Media, HeadlineNews, etc.). |
| `headline` | character | Article headline. |
| `description` | character | Article summary/description. |
| `last_modified` | character | Last-modified timestamp (ISO 8601). |
| `published` | character | Publish timestamp (ISO 8601). |
| `images` | character | Article images (list, stringified). |
| `categories` | character | Article categories (list, stringified). |
| `premium` | logical | Whether the article is premium/paywalled. |
| `links_web_href` | character | Web article URL. |
| `links_mobile_href` | character | Mobile article URL. |
| `links_api_self_href` | character | ESPN API canonical self-link for the article resource. |
| `links_app_sportscenter_href` | character | SportsCenter app deep link. |
| `byline` | character | Author byline string as published by ESPN. |

### `drives`

| col_name | type | description |
|---|---|---|
| `id` | character | ESPN id. |
| `description` | character | Human-readable description. |
| `team_id` | character | ESPN team id. |
| `team_name` | character | Team name. |
| `team_abbreviation` | character | Team abbreviation. |
| `team_display_name` | character | Team display name. |
| `team_short_display_name` | character |  |
| `team_logos` | character |  |
| `start_period_type` | character |  |
| `start_period_number` | integer |  |
| `start_clock_display_value` | character |  |
| `start_yard_line` | integer | Yard line at the start of the play. |
| `start_text` | character |  |
| `end_period_type` | character |  |
| `end_period_number` | integer |  |
| `end_clock_display_value` | character |  |
| `end_yard_line` | integer |  |
| `end_text` | character |  |
| `time_elapsed_display_value` | character |  |
| `yards` | integer | Net yards on the drive. |
| `is_score` | logical | Whether the drive ended in a score. |
| `offensive_plays` | integer | Number of offensive plays on the drive. |
| `result` | character | Drive result code. |
| `short_display_result` | character |  |
| `display_result` | character | Human-readable drive result. |
| `plays` | character | JSON list of play ids on the drive (unrolled in drive_plays). |

### `drive_plays`

| col_name | type | description |
|---|---|---|
| `drive_id` | character | Parent drive id (join key to the drives frame). |
| `drive_sequence` | integer | 1-based index of the play within its drive. |
| `id` | character | ESPN id. |
| `sequence_number` | character |  |
| `type_id` | character |  |
| `type_text` | character | Play type label. |
| `text` | character | Play description text. |
| `away_score` | integer | Away score after the play. |
| `home_score` | integer | Home score after the play. |
| `period_number` | integer | Quarter / period number. |
| `clock_display_value` | character | Game clock at the play (MM:SS). |
| `scoring_play` | logical | Whether the play resulted in a score. |
| `priority` | logical |  |
| `modified` | character |  |
| `wallclock` | character |  |
| `team_participants` | character |  |
| `is_penalty` | logical | Whether the play was a penalty. |
| `stat_yardage` | integer | Yards gained/lost on the play. |
| `start_down` | integer | Down at the start of the play. |
| `start_distance` | integer | Yards to go at the start of the play. |
| `start_yard_line` | integer | Yard line at the start of the play. |
| `start_yards_to_endzone` | integer |  |
| `start_team_id` | character |  |
| `end_down` | integer |  |
| `end_distance` | integer |  |
| `end_yard_line` | integer |  |
| `end_yards_to_endzone` | integer |  |
| `end_team_id` | character |  |
| `is_turnover` | logical | Whether the play was a turnover. |
| `type_abbreviation` | character |  |
| `start_down_distance_text` | character |  |
| `start_short_down_distance_text` | character |  |
| `start_possession_text` | character |  |
| `end_down_distance_text` | character |  |
| `end_short_down_distance_text` | character |  |
| `end_possession_text` | character |  |
| `scoring_type_name` | character |  |
| `scoring_type_display_name` | character |  |
| `scoring_type_abbreviation` | character |  |
| `point_after_attempt_id` | integer |  |
| `point_after_attempt_text` | character |  |
| `point_after_attempt_abbreviation` | character |  |
| `point_after_attempt_value` | integer |  |

### `scoring_plays`

| col_name | type | description |
|---|---|---|
| `id` | character | ESPN id. |
| `type_id` | character |  |
| `type_text` | character | Play type label. |
| `type_abbreviation` | character |  |
| `text` | character | Play description text. |
| `away_score` | integer | Away score after the play. |
| `home_score` | integer | Home score after the play. |
| `period_number` | integer | Quarter / period number. |
| `clock_value` | integer |  |
| `clock_display_value` | character | Game clock at the play (MM:SS). |
| `team_id` | character | ESPN team id. |
| `team_uid` | character |  |
| `team_display_name` | character | Team display name. |
| `team_abbreviation` | character | Team abbreviation. |
| `team_links` | character |  |
| `team_logo` | character |  |
| `team_logos` | character |  |
| `scoring_type_name` | character |  |
| `scoring_type_display_name` | character |  |
| `scoring_type_abbreviation` | character |  |

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/*.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/espn-vendored)._
