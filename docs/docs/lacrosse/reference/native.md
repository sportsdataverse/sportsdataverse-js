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


# `sdv.lacrosse` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.lacrosse` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.lacrosse`.

## Native API — Premier Lacrosse League stats API

Flat (non-ESPN) wrappers for [Premier Lacrosse League stats API](https://stats.premierlacrosseleague.com). Host: `https://stats.premierlacrosseleague.com`. Each method is exposed under BOTH its snake_case name `pll_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.lacrosse`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** No key; the proxy answers only the stats site's own Referer, which the runtime sends.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `pll_career_leaders` / `pllCareerLeaders` | `https://stats.premierlacrosseleague.com/api/v4/players/stats/career-leaders` | — | `stats`, `limit` | `parse_pll_career_leaders` | — |
| `pll_game` / `pllGame` | `https://stats.premierlacrosseleague.com/api/v4/events/{event_slug}` | `event_slug`\* | — | `parse_pll_game` | — |
| `pll_game_insights` / `pllGameInsights` | `https://stats.premierlacrosseleague.com/api/v4/events/{event_slug}/insights` | `event_slug`\* | — | `parse_pll_game_insights` | — |
| `pll_glg_schedule` / `pllGlgSchedule` | `https://stats.premierlacrosseleague.com/api/glg/{glg_league}/games` | `glg_league` | `year` | `parse_pll_schedule` | — |
| `pll_glg_standings` / `pllGlgStandings` | `https://stats.premierlacrosseleague.com/api/glg/{glg_league}/standings` | `glg_league` | `year` | `parse_pll_standings` | — |
| `pll_play_by_play` / `pllPlayByPlay` | `https://stats.premierlacrosseleague.com/api/v4/events/{event_slug}/playlogs` | `event_slug`\* | — | `parse_pll_play_by_play` | — |
| `pll_player` / `pllPlayer` | `https://stats.premierlacrosseleague.com/api/v4/players/{player_slug}` | `player_slug`\* | `year` | `parse_pll_player` | — |
| `pll_player_advanced_stats` / `pllPlayerAdvancedStats` | `https://stats.premierlacrosseleague.com/api/v4/players/stats/advanced` | — | `year`, `season_segment` → `seasonSegment` | `parse_pll_player_advanced_stats` | — |
| `pll_player_box` / `pllPlayerBox` | `https://stats.premierlacrosseleague.com/api/v4/events/{event_slug}/players/stats` | `event_slug`\* | — | `parse_pll_player_box` | — |
| `pll_player_season_stats` / `pllPlayerSeasonStats` | `https://stats.premierlacrosseleague.com/api/v4/players/season-stats` | — | `year`, `season_segment` → `seasonSegment` | `parse_pll_player_season_stats` | — |
| `pll_player_seasons` / `pllPlayerSeasons` | `https://stats.premierlacrosseleague.com/api/v4/players/{player_slug}/stats/seasons` | `player_slug`\* | — | `parse_pll_player_seasons` | — |
| `pll_schedule` / `pllSchedule` | `https://stats.premierlacrosseleague.com/api/v4/events` | — | `year`, `include_champ_series` → `includeCS` | `parse_pll_schedule` | — |
| `pll_season_leaders` / `pllSeasonLeaders` | `https://stats.premierlacrosseleague.com/api/v4/players/stats/season-leaders` | — | `year`, `season_segment` → `seasonSegment`, `limit`, `stats` | `parse_pll_season_leaders` | — |
| `pll_standings` / `pllStandings` | `https://stats.premierlacrosseleague.com/api/v4/standings` | — | `year`, `champ_series` → `champSeries` | `parse_pll_standings` | — |
| `pll_team_box` / `pllTeamBox` | `https://stats.premierlacrosseleague.com/api/v4/events/{event_slug}/teams/stats` | `event_slug`\* | — | `parse_pll_team_box` | — |
| `pll_team_roster` / `pllTeamRoster` | `https://stats.premierlacrosseleague.com/api/v4/teams/{team_slug}/roster` | `team_slug`\* | `year`, `season_segment` → `seasonSegment` | `parse_pll_team_roster` | — |
| `pll_team_season_stats` / `pllTeamSeasonStats` | `https://stats.premierlacrosseleague.com/api/v4/teams/season-stats` | — | `year`, `season_segment` → `seasonSegment` | `parse_pll_team_season_stats` | — |
| `pll_team_stats` / `pllTeamStats` | `https://stats.premierlacrosseleague.com/api/v4/teams/{team_slug}/stats` | `team_slug`\* | `year` | `parse_pll_team_stats` | — |
| `pll_wll_schedule` / `pllWllSchedule` | `https://stats.premierlacrosseleague.com/api/wll/v1/events` | — | `year` | `parse_pll_schedule` | — |

### Returns — `pll_career_leaders` / `pllCareerLeaders`

| col_name | type | description |
|---|---|---|
| `stat` | character | Stat name, snake case (points, save_pct, faceoff_pct, ...). |
| `rank` | integer | 1-based position in the league's list for the stat (ties are not merged). |
| `player_id` | character | Six-digit league player id (a STRING, e.g. 003009); the column to join players on. |
| `player_slug` | character | Player slug, the id pll_player and pll_player_seasons take (e.g. michael-sowers). |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `status` | character | Player status (current on a roster; active or retired on career leaderboards). |
| `team_id` | character | Team code (e.g. WAT). |
| `team_name` | character | Team name (e.g. Waterdogs). |
| `stat_value` | double | The stat's value. |
| `games_played` | integer | Games played in the season segment (or career, on career leaderboards). |
| `seasons_played` | integer | PLL seasons played. |
| `avg_per_season` | double | Career stat value per season played (stat_value / seasons_played). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_game` / `pllGame`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Numeric game id (a STRING); the per-game routes take event_slug, not this. |
| `event_slug` | character | Game slug, the id every per-game wrapper takes (e.g. 2026-ev-4; the format changes by season). |
| `event_id` | character | League event id (e.g. 2026_game_4; LACROSSE_PLL_2019_... in 2019-2020). |
| `external_id` | character | External event id (not ESPN's event id; join ESPN on start_time and the team codes). |
| `league` | character | League code: PLL, WLL, INTLM (Global Lacrosse Games men) or INTLW (women). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `week` | integer | Week of the season (0 for the Championship Series). |
| `game_number` | integer | Game number within the season. |
| `start_time` | datetime | Start time, UTC: a polars Datetime(ms, UTC). |
| `event_status` | integer | Game status code (3 on final 2021-2026 games; the 2019 games carry 2). |
| `period` | integer | Period (quarter; 5 and up is overtime). |
| `home_team_id` | character | Home team code (e.g. WAT; equals ESPN's abbreviation). |
| `home_team_name` | character | Home team name (e.g. Waterdogs). |
| `home_team_location` | character | Home team city or region. |
| `home_team_location_code` | character | Home team three-letter location code (e.g. PHI). |
| `home_team_conference` | character | Home team conference (eastern, western; null for GLG and WLL). |
| `away_team_id` | character | Away team code (e.g. WHP; equals ESPN's abbreviation). |
| `away_team_name` | character | Away team name (e.g. Whipsnakes). |
| `away_team_location` | character | Away team city or region. |
| `away_team_location_code` | character | Away team three-letter location code. |
| `away_team_conference` | character | Away team conference. |
| `home_score` | integer | Home team points (a 2-point goal counts 2). |
| `away_score` | integer | Away team points (the API's visitorScore). |
| `venue` | character | Venue (stadium) name. |
| `location` | character | City of the game, or the team's city or region. |
| `broadcaster` | character | Broadcast and streaming outlets, comma-separated. |
| `description` | character | Game description (round labels on Championship Series games; null on most), or the play text. |
| `url_streaming` | character | Streaming link. |
| `home_period_scores` | list | Home team points per period: a list of integers (List(Int64)), one per period played. |
| `away_period_scores` | list | Away team points per period: a list of integers (List(Int64)), one per period played. |
| `home_team_wins` | integer | Home team wins, as the API reports them on the game. |
| `home_team_losses` | integer | Home team losses, as the API reports them on the game. |
| `home_team_ties` | integer | Home team ties. |
| `away_team_wins` | integer | Away team wins, as the API reports them on the game. |
| `away_team_losses` | integer | Away team losses, as the API reports them on the game. |
| `away_team_ties` | integer | Away team ties. |
| `pregame_home_win_probability` | double | Home team's pregame win probability (0-1). |
| `pregame_away_win_probability` | double | Away team's pregame win probability (0-1). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_game_insights` / `pllGameInsights`

| col_name | type | description |
|---|---|---|
| `event_slug` | character | Game slug, the id every per-game wrapper takes (e.g. 2026-ev-4; the format changes by season). |
| `insight_index` | integer | 0-based position of the insight in the league's list. |
| `title` | character | Headline of the insight (e.g. Save Streak). |
| `insight_type` | character | Insight kind (save-streak, faceoff-streak, ...). |
| `subject` | character | Player or team the insight is about. |
| `detail` | character | Insight text (e.g. 'has made 4 saves in a row'). |
| `team_id` | character | Team code (e.g. WAT). |
| `player_id` | character | Six-digit league player id (a STRING, e.g. 003009); the column to join players on. |
| `position` | character | Position code: A, M, SSDM, LSM, D, FO, G. |
| `jersey_number` | character | Jersey number (a STRING). |
| `period` | integer | Period (quarter; 5 and up is overtime). |
| `minutes` | integer | Clock minutes remaining in the period. |
| `seconds` | integer | Clock seconds remaining in the period. |
| `primary_image_url` | character | Main image of the insight. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_glg_schedule` / `pllGlgSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Numeric game id (a STRING); the per-game routes take event_slug, not this. |
| `event_slug` | character | Game slug, the id every per-game wrapper takes (e.g. 2026-ev-4; the format changes by season). |
| `event_id` | character | League event id (e.g. 2026_game_4; LACROSSE_PLL_2019_... in 2019-2020). |
| `external_id` | character | External event id (not ESPN's event id; join ESPN on start_time and the team codes). |
| `league` | character | League code: PLL, WLL, INTLM (Global Lacrosse Games men) or INTLW (women). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `week` | integer | Week of the season (0 for the Championship Series). |
| `game_number` | integer | Game number within the season. |
| `start_time` | datetime | Start time, UTC: a polars Datetime(ms, UTC). |
| `event_status` | integer | Game status code (3 on final 2021-2026 games; the 2019 games carry 2). |
| `period` | integer | Period (quarter; 5 and up is overtime). |
| `home_team_id` | character | Home team code (e.g. WAT; equals ESPN's abbreviation). |
| `home_team_name` | character | Home team name (e.g. Waterdogs). |
| `home_team_location` | character | Home team city or region. |
| `home_team_location_code` | character | Home team three-letter location code (e.g. PHI). |
| `home_team_conference` | character | Home team conference (eastern, western; null for GLG and WLL). |
| `away_team_id` | character | Away team code (e.g. WHP; equals ESPN's abbreviation). |
| `away_team_name` | character | Away team name (e.g. Whipsnakes). |
| `away_team_location` | character | Away team city or region. |
| `away_team_location_code` | character | Away team three-letter location code. |
| `away_team_conference` | character | Away team conference. |
| `home_score` | integer | Home team points (a 2-point goal counts 2). |
| `away_score` | integer | Away team points (the API's visitorScore). |
| `venue` | character | Venue (stadium) name. |
| `location` | character | City of the game, or the team's city or region. |
| `broadcaster` | character | Broadcast and streaming outlets, comma-separated. |
| `description` | character | Game description (round labels on Championship Series games; null on most), or the play text. |
| `url_streaming` | character | Streaming link. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_glg_standings` / `pllGlgStandings`

| col_name | type | description |
|---|---|---|
| `league` | character | League code: PLL, WLL, INTLM (Global Lacrosse Games men) or INTLW (women). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `champ_series` | logical | True for the Championship Series table (the request's champ_series). |
| `team_id` | character | Team code (e.g. WAT). |
| `full_name` | character | Team name (e.g. Waterdogs). |
| `location` | character | City of the game, or the team's city or region. |
| `location_code` | character | Three-letter location code (e.g. PHI). |
| `conference` | character | Conference (eastern or western; null before conferences, 2019-2020). |
| `seed` | integer | Playoff seed (null until set). |
| `conference_seed` | integer | Seed within the conference (null until set). |
| `wins` | integer | Wins in the season or segment. |
| `losses` | integer | Losses in the season or segment. |
| `ties` | integer | Ties in the season or segment. |
| `scores` | integer | Points scored (a 2-point goal counts 2). |
| `scores_against` | integer | Points allowed (a 2-point goal counts 2). |
| `score_diff` | integer | Points scored minus points allowed. |
| `conference_wins` | integer | Wins against conference opponents. |
| `conference_losses` | integer | Losses against conference opponents. |
| `conference_ties` | integer | Ties against conference opponents. |
| `conference_scores` | integer | Points scored against conference opponents. |
| `conference_scores_against` | integer | Points allowed to conference opponents. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_play_by_play` / `pllPlayByPlay`

| col_name | type | description |
|---|---|---|
| `event_slug` | character | Game slug, the id every per-game wrapper takes (e.g. 2026-ev-4; the format changes by season). |
| `play_index` | integer | 0-based position of the play in the log (the log is in game order). |
| `marker_id` | character | Play marker id (\<type\>-\<sequence\>). |
| `event_type` | character | Play type: faceoff, groundball, shot, goal, turnover, penalty, shotclockexpired, pregame, gameEnd. |
| `period` | integer | Period (quarter; 5 and up is overtime). |
| `minutes` | integer | Clock minutes remaining in the period. |
| `seconds` | integer | Clock seconds remaining in the period. |
| `seconds_passed` | integer | Game seconds elapsed at the play, cumulative across periods (720 per quarter). |
| `team_id` | character | Team code (e.g. WAT). |
| `description` | character | Game description (round labels on Championship Series games; null on most), or the play text. |
| `shot_type` | character | Shot value: 1_PT, 2_PT (MU or MU_2_PT on some man-up rows; null when not a shot). |
| `home_score` | integer | Home team points (a 2-point goal counts 2). The score after the play on shot and goal rows; other rows carry the final score in the 2026 logs (the running score in 2021), so forward-fill from shot rows. |
| `away_score` | integer | Away team points (the API's visitorScore). The score after the play on shot and goal rows; other rows carry the final score in the 2026 logs (the running score in 2021), so forward-fill from shot rows. |
| `home_win_probability` | double | Home team's win probability after the play (0-1; null on some rows). |
| `away_win_probability` | double | Away team's win probability after the play (0-1; null on some rows). |
| `penalty_length` | integer | Penalty length, seconds. |
| `penalty_description` | character | Penalty description. |
| `faceoff_winner_id` | character | Player id of the faceoff winner (a STRING). |
| `faceoff_loser_id` | character | Player id of the faceoff loser (a STRING). |
| `ground_ball_player_id` | character | Player id of the player who picked up the ground ball (a STRING). |
| `committed_turnover_id` | character | Player id of the player who committed the turnover (a STRING; null on a team turnover). |
| `caused_turnover_id` | character | Player id of the defender who caused the turnover (a STRING). |
| `shooter_id` | character | Player id of the shooter (a STRING). |
| `goalie_id` | character | Player id of the defending goalie (a STRING). |
| `offense_goalie_id` | character | Player id of the shooting team's goalie (a STRING). |
| `committed_penalty_id` | character | Player id of the penalized player (a STRING). |
| `shot_assist_id` | character | Player id of the assisting player on a goal (a STRING). |
| `assist_opportunity_player_id` | character | Player id of the passer on a shot that was a potential assist (a STRING). |
| `closest_defender_id` | character | Player id of the closest defender on the shot (a STRING). |
| `shot_on_goal` | logical | True when the shot was on goal (null where the log has no shot details, e.g. 2021). |
| `shot_saved` | logical | True when the shot was saved (null where the log has no shot details). |
| `save_type` | character | Save kind, clean or messy (null where the log has no shot details). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_player` / `pllPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | character | Six-digit league player id (a STRING, e.g. 003009); the column to join players on. |
| `player_slug` | character | Player slug, the id pll_player and pll_player_seasons take (e.g. michael-sowers). |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `last_name_suffix` | character | Name suffix (Jr., III; null or empty when none). |
| `nickname` | character | Nickname (null when none). |
| `team_id` | character | Team code (e.g. WAT). |
| `team_name` | character | Team name (e.g. Waterdogs). |
| `position` | character | Position code: A, M, SSDM, LSM, D, FO, G. |
| `position_name` | character | Position name (Attack, Midfield, Defensive Midfield, Long Stick Midfield, Defense, Faceoff, Goalie). |
| `jersey_number` | character | Jersey number (a STRING). |
| `dob` | character | Date of birth (YYYY-MM-DD). |
| `age` | integer | Age in years on the day of the request. |
| `height` | character | Height (feet and inches, e.g. 6'1). |
| `weight` | integer | Weight in pounds. |
| `handedness` | character | Shooting hand (R, L, or R/L). |
| `country` | character | Country of birth. |
| `country_code` | character | Country code (ISO 3166-1 alpha-3). |
| `hometown` | character | Player's hometown (city, state). |
| `high_school` | character | High school the player attended. |
| `college` | character | College the player attended. |
| `college_year` | integer | Final college season (graduation year). |
| `club_team` | character | Club (amateur) team. |
| `exp_from_year` | integer | First professional season. |
| `is_captain` | logical | true for a team captain. |
| `scratch` | logical | true when scratched from the lineup. |
| `injury_status` | character | Injury status code (H healthy, Q questionable, IR injured reserve, as observed). |
| `injury_description` | character | Injury description (null when healthy). |
| `status` | character | Player status (current on a roster; active or retired on career leaderboards). |
| `contract_status` | character | Final season under contract (e.g. 2028). |
| `all_years` | list | Seasons the player has a PLL record in: a list of integers (List(Int64)). |
| `bio` | character | Player biography text. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_player_advanced_stats` / `pllPlayerAdvancedStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `player_id` | character | Six-digit league player id (a STRING, e.g. 003009); the column to join players on. |
| `player_slug` | character | Player slug, the id pll_player and pll_player_seasons take (e.g. michael-sowers). |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `jersey_number` | character | Jersey number (a STRING). |
| `position` | character | Position code: A, M, SSDM, LSM, D, FO, G. |
| `position_name` | character | Position name (Attack, Midfield, Defensive Midfield, Long Stick Midfield, Defense, Faceoff, Goalie). |
| `experience` | integer | PLL seasons of experience. |
| `team_id` | character | Team code (e.g. WAT). |
| `team_name` | character | Team name (e.g. Waterdogs). |
| `goals` | integer | Goals (1-point plus 2-point; goals = one_point_goals + two_point_goals). |
| `unassisted_goals` | integer | Unassisted goals. |
| `assisted_goals` | integer | Goals scored off an assist. |
| `settled_goals` | integer | Goals in the settled offense. |
| `fastbreak_goals` | integer | Goals in transition (fast break). |
| `substitution_goals` | integer | Goals the league's tracking tags as substitution goals (its label; the API does not define it). |
| `doorstep_goals` | integer | Goals the league's tracking tags as doorstep goals (in tight to the crease; its label). |
| `power_play_goals` | integer | Power-play goals. |
| `assist_opportunities` | integer | Passes that led to a shot (a potential assist). |
| `settled_assists` | integer | Assists in the settled offense. |
| `power_play_assists` | integer | Assists on the power play. |
| `fastbreak_assists` | integer | Assists in transition (fast break). |
| `dodge_assists` | integer | Assists off a dodge. |
| `pnr_assists` | integer | Assists off a pick-and-roll. |
| `unassisted_shots` | integer | Unassisted shots. |
| `assisted_shots` | integer | Shots taken off a pass that would be an assist if scored. |
| `unassisted_shot_pct` | double | Goals per shot on unassisted shots. |
| `assisted_shot_pct` | double | Goals per shot on assisted shots. |
| `pipe_shots` | integer | Shots the league's tracking tags as pipe shots (its label; the API does not define it). |
| `lh_shots` | integer | Left-handed shots. |
| `lh_goals` | integer | Left-handed goals. |
| `lh_shot_pct` | double | Goals per shot, left-handed. |
| `rh_shots` | integer | Right-handed shots. |
| `rh_goals` | integer | Right-handed goals. |
| `rh_shot_pct` | double | Goals per shot, right-handed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_player_box` / `pllPlayerBox`

| col_name | type | description |
|---|---|---|
| `event_slug` | character | Game slug, the id every per-game wrapper takes (e.g. 2026-ev-4; the format changes by season). |
| `player_id` | character | Six-digit league player id (a STRING, e.g. 003009); the column to join players on. |
| `player_slug` | character | Player slug, the id pll_player and pll_player_seasons take (e.g. michael-sowers). |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `team_id` | character | Team code (e.g. WAT). |
| `position` | character | Position code: A, M, SSDM, LSM, D, FO, G. |
| `position_name` | character | Position name (Attack, Midfield, Defensive Midfield, Long Stick Midfield, Defense, Faceoff, Goalie). |
| `jersey_number` | character | Jersey number (a STRING). |
| `points` | integer | Points (one_point_goals + 2 x two_point_goals + assists; checked on the captures). |
| `goals` | integer | Goals (1-point plus 2-point; goals = one_point_goals + two_point_goals). |
| `one_point_goals` | integer | 1-point goals (inside the arc). |
| `two_point_goals` | integer | 2-point goals (from beyond the arc). |
| `assists` | integer | Assists credited (passes leading directly to a goal). |
| `shots` | integer | Shots taken (on and off goal). |
| `shot_pct` | double | Goals per shot (goals / shots). |
| `shots_on_goal` | integer | Shots that were on goal (saved or scored). |
| `two_point_shots` | integer | Shots from beyond the arc. |
| `ground_balls` | integer | Ground balls picked up. |
| `turnovers` | integer | Turnovers committed. |
| `caused_turnovers` | integer | Caused turnovers (takeaways credited to a defender). |
| `faceoffs_won` | integer | Faceoffs won by the player or team. |
| `faceoffs_lost` | integer | Faceoffs lost by the player or team. |
| `faceoffs` | integer | Faceoffs taken (faceoff_pct = faceoffs_won / faceoffs; won + lost can fall short of it, as in the captures). |
| `faceoff_pct` | double | Faceoffs won per faceoff taken (faceoffs_won / faceoffs). |
| `saves` | integer | Saves made by the goalie (or team). |
| `save_pct` | double | Saves per shot on goal faced (saves / (saves + goals_against); checked on the captures). |
| `clean_saves` | integer | Saves the goalie controlled cleanly (no rebound). |
| `messy_saves` | integer | Saves that left a rebound. |
| `clean_save_pct` | double | Clean saves per save (clean_saves / saves). |
| `scores_against` | integer | Points allowed (a 2-point goal counts 2). |
| `goals_against` | integer | Goals allowed (each goal once, whatever its point value). |
| `two_point_goals_against` | integer | 2-point goals allowed. |
| `saa` | double | Scores against per 48 minutes on the field (scores_against / (tof / 2880); checked on the captures). |
| `gaa` | double | Scores against per game played (scores_against / games_played). |
| `two_pt_gaa` | double | 2-point goals against per game played. |
| `num_penalties` | integer | Penalties committed. |
| `pim` | double | Penalty minutes. |
| `assist_opportunities` | integer | Passes that led to a shot (a potential assist). |
| `total_passes` | integer | Passes made, as the league's tracking counts them. |
| `touches` | integer | Touches (possessions of the ball by the player). |
| `games_played` | integer | Games played in the season segment (or career, on career leaderboards). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_player_season_stats` / `pllPlayerSeasonStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `player_id` | character | Six-digit league player id (a STRING, e.g. 003009); the column to join players on. |
| `player_slug` | character | Player slug, the id pll_player and pll_player_seasons take (e.g. michael-sowers). |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `jersey_number` | character | Jersey number (a STRING). |
| `position` | character | Position code: A, M, SSDM, LSM, D, FO, G. |
| `position_name` | character | Position name (Attack, Midfield, Defensive Midfield, Long Stick Midfield, Defense, Faceoff, Goalie). |
| `experience` | integer | PLL seasons of experience. |
| `team_id` | character | Team code (e.g. WAT). |
| `team_name` | character | Team name (e.g. Waterdogs). |
| `points` | integer | Points (one_point_goals + 2 x two_point_goals + assists; checked on the captures). |
| `scoring_points` | integer | Points from goals alone (one_point_goals + 2 x two_point_goals). |
| `goals` | integer | Goals (1-point plus 2-point; goals = one_point_goals + two_point_goals). |
| `one_point_goals` | integer | 1-point goals (inside the arc). |
| `two_point_goals` | integer | 2-point goals (from beyond the arc). |
| `assists` | integer | Assists credited (passes leading directly to a goal). |
| `shots` | integer | Shots taken (on and off goal). |
| `shot_pct` | double | Goals per shot (goals / shots). |
| `shots_on_goal` | integer | Shots that were on goal (saved or scored). |
| `shots_on_goal_pct` | double | Shots on goal per shot. |
| `two_point_shots` | integer | Shots from beyond the arc. |
| `two_point_shot_pct` | double | Goals per shot from beyond the arc. |
| `two_point_shots_on_goal` | integer | 2-point shots on goal. |
| `two_point_shots_on_goal_pct` | double | 2-point shots on goal per 2-point shot. |
| `ground_balls` | integer | Ground balls picked up. |
| `turnovers` | integer | Turnovers committed. |
| `caused_turnovers` | integer | Caused turnovers (takeaways credited to a defender). |
| `faceoffs_won` | integer | Faceoffs won by the player or team. |
| `faceoffs_lost` | integer | Faceoffs lost by the player or team. |
| `faceoffs` | integer | Faceoffs taken (faceoff_pct = faceoffs_won / faceoffs; won + lost can fall short of it, as in the captures). |
| `faceoff_pct` | double | Faceoffs won per faceoff taken (faceoffs_won / faceoffs). |
| `saves` | integer | Saves made by the goalie (or team). |
| `save_pct` | double | Saves per shot on goal faced (saves / (saves + goals_against); checked on the captures). |
| `clean_saves` | integer | Saves the goalie controlled cleanly (no rebound). |
| `messy_saves` | integer | Saves that left a rebound. |
| `clean_save_pct` | double | Clean saves per save (clean_saves / saves). |
| `scores_against` | integer | Points allowed (a 2-point goal counts 2). |
| `goals_against` | integer | Goals allowed (each goal once, whatever its point value). |
| `two_point_goals_against` | integer | 2-point goals allowed. |
| `saa` | double | Scores against per 48 minutes on the field (scores_against / (tof / 2880); checked on the captures). |
| `gaa` | double | Scores against per game played (scores_against / games_played). |
| `two_pt_gaa` | double | 2-point goals against per game played. |
| `goalie_wins` | integer | Wins as the goalie of record. |
| `goalie_losses` | integer | Losses as the goalie of record. |
| `goalie_ties` | integer | Ties as the goalie of record. |
| `num_penalties` | integer | Penalties committed. |
| `pim` | double | Penalty minutes. |
| `pim_value` | double | Penalty time as minutes (0.5 = a 30-second penalty). |
| `power_play_goals` | integer | Power-play goals. |
| `power_play_shots` | integer | Power-play shots. |
| `short_handed_goals` | integer | Short-handed goals. |
| `short_handed_shots` | integer | Short-handed shots. |
| `short_handed_goals_against` | integer | Short-handed goals allowed. |
| `power_play_goals_against` | integer | Power-play goals allowed. |
| `tof` | integer | Time on the field, seconds. |
| `plus_minus` | integer | Plus-minus as the league reports it. |
| `shot_turnovers` | integer | Shots that ended the possession (the league's tracking count). |
| `touches` | integer | Touches (possessions of the ball by the player). |
| `total_passes` | integer | Passes made, as the league's tracking counts them. |
| `unassisted_goals` | integer | Unassisted goals. |
| `assisted_goals` | integer | Goals scored off an assist. |
| `pass_rate` | double | Passes per touch (total_passes / touches). |
| `shot_rate` | double | Shots per touch (shots / touches). |
| `goal_rate` | double | Goals per touch (goals / touches). |
| `assist_rate` | double | Assists per touch (assists / touches). |
| `turnover_rate` | double | Turnovers per touch (turnovers / touches). |
| `games_played` | integer | Games played in the season segment (or career, on career leaderboards). |
| `games_started` | integer | Games the player started. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_player_seasons` / `pllPlayerSeasons`

| col_name | type | description |
|---|---|---|
| `player_slug` | character | Player slug, the id pll_player and pll_player_seasons take (e.g. michael-sowers). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `team_id` | character | Team code (e.g. WAT). |
| `team_name` | character | Team name (e.g. Waterdogs). |
| `points` | integer | Points (one_point_goals + 2 x two_point_goals + assists; checked on the captures). |
| `scoring_points` | integer | Points from goals alone (one_point_goals + 2 x two_point_goals). |
| `goals` | integer | Goals (1-point plus 2-point; goals = one_point_goals + two_point_goals). |
| `one_point_goals` | integer | 1-point goals (inside the arc). |
| `two_point_goals` | integer | 2-point goals (from beyond the arc). |
| `assists` | integer | Assists credited (passes leading directly to a goal). |
| `shots` | integer | Shots taken (on and off goal). |
| `shot_pct` | double | Goals per shot (goals / shots). |
| `shots_on_goal` | integer | Shots that were on goal (saved or scored). |
| `shots_on_goal_pct` | double | Shots on goal per shot. |
| `two_point_shots` | integer | Shots from beyond the arc. |
| `two_point_shot_pct` | double | Goals per shot from beyond the arc. |
| `two_point_shots_on_goal` | integer | 2-point shots on goal. |
| `two_point_shots_on_goal_pct` | double | 2-point shots on goal per 2-point shot. |
| `ground_balls` | integer | Ground balls picked up. |
| `turnovers` | integer | Turnovers committed. |
| `caused_turnovers` | integer | Caused turnovers (takeaways credited to a defender). |
| `faceoffs_won` | integer | Faceoffs won by the player or team. |
| `faceoffs_lost` | integer | Faceoffs lost by the player or team. |
| `faceoffs` | integer | Faceoffs taken (faceoff_pct = faceoffs_won / faceoffs; won + lost can fall short of it, as in the captures). |
| `faceoff_pct` | double | Faceoffs won per faceoff taken (faceoffs_won / faceoffs). |
| `saves` | integer | Saves made by the goalie (or team). |
| `save_pct` | double | Saves per shot on goal faced (saves / (saves + goals_against); checked on the captures). |
| `clean_saves` | integer | Saves the goalie controlled cleanly (no rebound). |
| `messy_saves` | integer | Saves that left a rebound. |
| `clean_save_pct` | double | Clean saves per save (clean_saves / saves). |
| `scores_against` | integer | Points allowed (a 2-point goal counts 2). |
| `goals_against` | integer | Goals allowed (each goal once, whatever its point value). |
| `two_point_goals_against` | integer | 2-point goals allowed. |
| `saa` | double | Scores against per 48 minutes on the field (scores_against / (tof / 2880); checked on the captures). |
| `gaa` | double | Scores against per game played (scores_against / games_played). |
| `two_pt_gaa` | double | 2-point goals against per game played. |
| `goalie_wins` | integer | Wins as the goalie of record. |
| `goalie_losses` | integer | Losses as the goalie of record. |
| `goalie_ties` | integer | Ties as the goalie of record. |
| `num_penalties` | integer | Penalties committed. |
| `pim` | double | Penalty minutes. |
| `pim_value` | double | Penalty time as minutes (0.5 = a 30-second penalty). |
| `power_play_goals` | integer | Power-play goals. |
| `power_play_shots` | integer | Power-play shots. |
| `short_handed_goals` | integer | Short-handed goals. |
| `short_handed_shots` | integer | Short-handed shots. |
| `short_handed_goals_against` | integer | Short-handed goals allowed. |
| `power_play_goals_against` | integer | Power-play goals allowed. |
| `tof` | integer | Time on the field, seconds. |
| `plus_minus` | integer | Plus-minus as the league reports it. |
| `shot_turnovers` | integer | Shots that ended the possession (the league's tracking count). |
| `touches` | integer | Touches (possessions of the ball by the player). |
| `total_passes` | integer | Passes made, as the league's tracking counts them. |
| `unassisted_goals` | integer | Unassisted goals. |
| `assisted_goals` | integer | Goals scored off an assist. |
| `pass_rate` | double | Passes per touch (total_passes / touches). |
| `shot_rate` | double | Shots per touch (shots / touches). |
| `goal_rate` | double | Goals per touch (goals / touches). |
| `assist_rate` | double | Assists per touch (assists / touches). |
| `turnover_rate` | double | Turnovers per touch (turnovers / touches). |
| `games_played` | integer | Games played in the season segment (or career, on career leaderboards). |
| `games_started` | integer | Games the player started. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_schedule` / `pllSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Numeric game id (a STRING); the per-game routes take event_slug, not this. |
| `event_slug` | character | Game slug, the id every per-game wrapper takes (e.g. 2026-ev-4; the format changes by season). |
| `event_id` | character | League event id (e.g. 2026_game_4; LACROSSE_PLL_2019_... in 2019-2020). |
| `external_id` | character | External event id (not ESPN's event id; join ESPN on start_time and the team codes). |
| `league` | character | League code: PLL, WLL, INTLM (Global Lacrosse Games men) or INTLW (women). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `week` | integer | Week of the season (0 for the Championship Series). |
| `game_number` | integer | Game number within the season. |
| `start_time` | datetime | Start time, UTC: a polars Datetime(ms, UTC). |
| `event_status` | integer | Game status code (3 on final 2021-2026 games; the 2019 games carry 2). |
| `period` | integer | Period (quarter; 5 and up is overtime). |
| `home_team_id` | character | Home team code (e.g. WAT; equals ESPN's abbreviation). |
| `home_team_name` | character | Home team name (e.g. Waterdogs). |
| `home_team_location` | character | Home team city or region. |
| `home_team_location_code` | character | Home team three-letter location code (e.g. PHI). |
| `home_team_conference` | character | Home team conference (eastern, western; null for GLG and WLL). |
| `away_team_id` | character | Away team code (e.g. WHP; equals ESPN's abbreviation). |
| `away_team_name` | character | Away team name (e.g. Whipsnakes). |
| `away_team_location` | character | Away team city or region. |
| `away_team_location_code` | character | Away team three-letter location code. |
| `away_team_conference` | character | Away team conference. |
| `home_score` | integer | Home team points (a 2-point goal counts 2). |
| `away_score` | integer | Away team points (the API's visitorScore). |
| `venue` | character | Venue (stadium) name. |
| `location` | character | City of the game, or the team's city or region. |
| `broadcaster` | character | Broadcast and streaming outlets, comma-separated. |
| `description` | character | Game description (round labels on Championship Series games; null on most), or the play text. |
| `url_streaming` | character | Streaming link. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_season_leaders` / `pllSeasonLeaders`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `stat` | character | Stat name, snake case (points, save_pct, faceoff_pct, ...). |
| `rank` | integer | 1-based position in the league's list for the stat (ties are not merged). |
| `player_id` | character | Six-digit league player id (a STRING, e.g. 003009); the column to join players on. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `jersey_number` | character | Jersey number (a STRING). |
| `position` | character | Position code: A, M, SSDM, LSM, D, FO, G. |
| `team_id` | character | Team code (e.g. WAT). |
| `team_name` | character | Team name (e.g. Waterdogs). |
| `stat_value` | double | The stat's value. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_standings` / `pllStandings`

| col_name | type | description |
|---|---|---|
| `league` | character | League code: PLL, WLL, INTLM (Global Lacrosse Games men) or INTLW (women). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `champ_series` | logical | True for the Championship Series table (the request's champ_series). |
| `team_id` | character | Team code (e.g. WAT). |
| `full_name` | character | Team name (e.g. Waterdogs). |
| `location` | character | City of the game, or the team's city or region. |
| `location_code` | character | Three-letter location code (e.g. PHI). |
| `conference` | character | Conference (eastern or western; null before conferences, 2019-2020). |
| `seed` | integer | Playoff seed (null until set). |
| `conference_seed` | integer | Seed within the conference (null until set). |
| `wins` | integer | Wins in the season or segment. |
| `losses` | integer | Losses in the season or segment. |
| `ties` | integer | Ties in the season or segment. |
| `scores` | integer | Points scored (a 2-point goal counts 2). |
| `scores_against` | integer | Points allowed (a 2-point goal counts 2). |
| `score_diff` | integer | Points scored minus points allowed. |
| `conference_wins` | integer | Wins against conference opponents. |
| `conference_losses` | integer | Losses against conference opponents. |
| `conference_ties` | integer | Ties against conference opponents. |
| `conference_scores` | integer | Points scored against conference opponents. |
| `conference_scores_against` | integer | Points allowed to conference opponents. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_team_box` / `pllTeamBox`

| col_name | type | description |
|---|---|---|
| `event_slug` | character | Game slug, the id every per-game wrapper takes (e.g. 2026-ev-4; the format changes by season). |
| `team_id` | character | Team code (e.g. WAT). |
| `scores` | integer | Points scored (a 2-point goal counts 2). |
| `scores_against` | integer | Points allowed (a 2-point goal counts 2). |
| `goals` | integer | Goals (1-point plus 2-point; goals = one_point_goals + two_point_goals). |
| `one_point_goals` | integer | 1-point goals (inside the arc). |
| `two_point_goals` | integer | 2-point goals (from beyond the arc). |
| `assists` | integer | Assists credited (passes leading directly to a goal). |
| `shots` | integer | Shots taken (on and off goal). |
| `shot_pct` | double | Goals per shot (goals / shots). |
| `shots_on_goal` | integer | Shots that were on goal (saved or scored). |
| `shots_on_goal_pct` | double | Shots on goal per shot. |
| `two_point_shots` | integer | Shots from beyond the arc. |
| `two_point_shot_pct` | double | Goals per shot from beyond the arc. |
| `two_point_shots_on_goal` | integer | 2-point shots on goal. |
| `two_point_shots_on_goal_pct` | double | 2-point shots on goal per 2-point shot. |
| `goals_against` | integer | Goals allowed (each goal once, whatever its point value). |
| `two_point_goals_against` | integer | 2-point goals allowed. |
| `saves` | integer | Saves made by the goalie (or team). |
| `save_pct` | double | Saves per shot on goal faced (saves / (saves + goals_against); checked on the captures). |
| `clean_saves` | integer | Saves the goalie controlled cleanly (no rebound). |
| `messy_saves` | integer | Saves that left a rebound. |
| `clean_save_pct` | double | Clean saves per save (clean_saves / saves). |
| `ground_balls` | integer | Ground balls picked up. |
| `turnovers` | integer | Turnovers committed. |
| `caused_turnovers` | integer | Caused turnovers (takeaways credited to a defender). |
| `faceoffs_won` | integer | Faceoffs won by the player or team. |
| `faceoffs_lost` | integer | Faceoffs lost by the player or team. |
| `faceoffs` | integer | Faceoffs taken (faceoff_pct = faceoffs_won / faceoffs; won + lost can fall short of it, as in the captures). |
| `faceoff_pct` | double | Faceoffs won per faceoff taken (faceoffs_won / faceoffs). |
| `clears` | integer | Successful clears. |
| `clear_attempts` | integer | Clearing attempts (moving the ball from the defensive to the offensive half). |
| `clear_pct` | double | Successful clears per attempt (clears / clear_attempts). |
| `ride_attempts` | integer | Riding attempts (opponent clears contested). |
| `num_penalties` | integer | Penalties committed. |
| `pim` | double | Penalty minutes. |
| `shot_clock_expirations` | integer | Shot-clock violations. |
| `times_man_up` | integer | Man-up (power-play) chances. |
| `power_play_goals` | integer | Power-play goals. |
| `power_play_shots` | integer | Power-play shots. |
| `power_play_pct` | double | Power-play goals per man-up chance. |
| `times_short_handed` | integer | Man-down (short-handed) spells. |
| `power_play_goals_against` | integer | Power-play goals allowed. |
| `power_play_goals_against_pct` | double | Power-play goals allowed per opponent man-up chance. |
| `man_down_pct` | double | Man-down (penalty kill) success rate. |
| `total_passes` | integer | Passes made, as the league's tracking counts them. |
| `touches` | integer | Touches (possessions of the ball by the player). |
| `time_in_possesion` | integer | Time in possession, seconds (the API's spelling). |
| `time_in_possesion_pct` | double | Share of game time in possession (0-1). |
| `total_possessions` | integer | Team possessions in the game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_team_roster` / `pllTeamRoster`

| col_name | type | description |
|---|---|---|
| `team_slug` | character | Team slug, the id pll_team_stats and pll_team_roster take (e.g. waterdogs). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `player_id` | character | Six-digit league player id (a STRING, e.g. 003009); the column to join players on. |
| `player_slug` | character | Player slug, the id pll_player and pll_player_seasons take (e.g. michael-sowers). |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `last_name_suffix` | character | Name suffix (Jr., III; null or empty when none). |
| `nickname` | character | Nickname (null when none). |
| `jersey_number` | character | Jersey number (a STRING). |
| `position` | character | Position code: A, M, SSDM, LSM, D, FO, G. |
| `position_name` | character | Position name (Attack, Midfield, Defensive Midfield, Long Stick Midfield, Defense, Faceoff, Goalie). |
| `dob` | character | Date of birth (YYYY-MM-DD). |
| `age` | integer | Age in years on the day of the request. |
| `height` | character | Height (feet and inches, e.g. 6'1). |
| `weight` | integer | Weight in pounds. |
| `handedness` | character | Shooting hand (R, L, or R/L). |
| `country` | character | Country of birth. |
| `country_code` | character | Country code (ISO 3166-1 alpha-3). |
| `hometown` | character | Player's hometown (city, state). |
| `high_school` | character | High school the player attended. |
| `college` | character | College the player attended. |
| `college_year` | integer | Final college season (graduation year). |
| `club_team` | character | Club (amateur) team. |
| `experience` | integer | PLL seasons of experience. |
| `is_captain` | logical | true for a team captain. |
| `scratch` | logical | true when scratched from the lineup. |
| `injury_status` | character | Injury status code (H healthy, Q questionable, IR injured reserve, as observed). |
| `injury_description` | character | Injury description (null when healthy). |
| `status` | character | Player status (current on a roster; active or retired on career leaderboards). |
| `contract_status` | character | Final season under contract (e.g. 2028). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_team_season_stats` / `pllTeamSeasonStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `team_id` | character | Team code (e.g. WAT). |
| `team_slug` | character | Team slug, the id pll_team_stats and pll_team_roster take (e.g. waterdogs). |
| `full_name` | character | Team name (e.g. Waterdogs). |
| `location` | character | City of the game, or the team's city or region. |
| `location_code` | character | Three-letter location code (e.g. PHI). |
| `conference` | character | Conference (eastern or western; null before conferences, 2019-2020). |
| `games_played` | integer | Games played in the season segment (or career, on career leaderboards). |
| `scores` | integer | Points scored (a 2-point goal counts 2). |
| `scores_against` | integer | Points allowed (a 2-point goal counts 2). |
| `scores_pg` | double | Points scored per game. |
| `goals` | integer | Goals (1-point plus 2-point; goals = one_point_goals + two_point_goals). |
| `one_point_goals` | integer | 1-point goals (inside the arc). |
| `two_point_goals` | integer | 2-point goals (from beyond the arc). |
| `assists` | integer | Assists credited (passes leading directly to a goal). |
| `shots` | integer | Shots taken (on and off goal). |
| `shots_pg` | double | Shots per game. |
| `shot_pct` | double | Goals per shot (goals / shots). |
| `shots_on_goal` | integer | Shots that were on goal (saved or scored). |
| `shots_on_goal_pct` | double | Shots on goal per shot. |
| `two_point_shots` | integer | Shots from beyond the arc. |
| `two_point_shot_pct` | double | Goals per shot from beyond the arc. |
| `two_point_shots_on_goal` | integer | 2-point shots on goal. |
| `two_point_shots_on_goal_pct` | double | 2-point shots on goal per 2-point shot. |
| `goals_against` | integer | Goals allowed (each goal once, whatever its point value). |
| `two_point_goals_against` | integer | 2-point goals allowed. |
| `saa` | double | Scores against per 48 minutes on the field (scores_against / (tof / 2880); checked on the captures). |
| `saves` | integer | Saves made by the goalie (or team). |
| `save_pct` | double | Saves per shot on goal faced (saves / (saves + goals_against); checked on the captures). |
| `clean_saves` | integer | Saves the goalie controlled cleanly (no rebound). |
| `messy_saves` | integer | Saves that left a rebound. |
| `clean_save_pct` | double | Clean saves per save (clean_saves / saves). |
| `ground_balls` | integer | Ground balls picked up. |
| `turnovers` | integer | Turnovers committed. |
| `caused_turnovers` | integer | Caused turnovers (takeaways credited to a defender). |
| `faceoffs_won` | integer | Faceoffs won by the player or team. |
| `faceoffs_lost` | integer | Faceoffs lost by the player or team. |
| `faceoffs` | integer | Faceoffs taken (faceoff_pct = faceoffs_won / faceoffs; won + lost can fall short of it, as in the captures). |
| `faceoff_pct` | double | Faceoffs won per faceoff taken (faceoffs_won / faceoffs). |
| `clears` | integer | Successful clears. |
| `clear_attempts` | integer | Clearing attempts (moving the ball from the defensive to the offensive half). |
| `clear_pct` | double | Successful clears per attempt (clears / clear_attempts). |
| `rides` | integer | Successful rides (opponent clears stopped). |
| `ride_attempts` | integer | Riding attempts (opponent clears contested). |
| `rides_pct` | double | Successful rides per ride attempt. |
| `num_penalties` | integer | Penalties committed. |
| `pim` | double | Penalty minutes. |
| `offsides` | integer | Offsides violations. |
| `shot_clock_expirations` | integer | Shot-clock violations. |
| `times_man_up` | integer | Man-up (power-play) chances. |
| `power_play_goals` | integer | Power-play goals. |
| `power_play_shots` | integer | Power-play shots. |
| `power_play_pct` | double | Power-play goals per man-up chance. |
| `times_short_handed` | integer | Man-down (short-handed) spells. |
| `short_handed_goals` | integer | Short-handed goals. |
| `short_handed_shots` | integer | Short-handed shots. |
| `short_handed_pct` | double | Short-handed goals per man-down chance. |
| `power_play_goals_against` | integer | Power-play goals allowed. |
| `power_play_shots_against` | integer | Power-play shots allowed. |
| `power_play_goals_against_pct` | double | Power-play goals allowed per opponent man-up chance. |
| `short_handed_goals_against` | integer | Short-handed goals allowed. |
| `short_handed_shots_against` | integer | Short-handed shots allowed. |
| `short_handed_goals_against_pct` | double | Short-handed goals allowed per man-up chance. |
| `man_down_pct` | double | Man-down (penalty kill) success rate. |
| `total_passes` | integer | Passes made, as the league's tracking counts them. |
| `touches` | integer | Touches (possessions of the ball by the player). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_team_stats` / `pllTeamStats`

| col_name | type | description |
|---|---|---|
| `team_id` | character | Team code (e.g. WAT). |
| `team_slug` | character | Team slug, the id pll_team_stats and pll_team_roster take (e.g. waterdogs). |
| `full_name` | character | Team name (e.g. Waterdogs). |
| `location` | character | City of the game, or the team's city or region. |
| `location_code` | character | Three-letter location code (e.g. PHI). |
| `conference` | character | Conference (eastern or western; null before conferences, 2019-2020). |
| `wins` | integer | Wins in the season or segment (the season record, repeated on each segment row). |
| `losses` | integer | Losses in the season or segment (the season record, repeated on each segment row). |
| `ties` | integer | Ties in the season or segment (the season record, repeated on each segment row). |
| `seed` | integer | Playoff seed (null until set). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `games_played` | integer | Games played in the season segment (or career, on career leaderboards). |
| `scores` | integer | Points scored (a 2-point goal counts 2). |
| `scores_against` | integer | Points allowed (a 2-point goal counts 2). |
| `scores_pg` | double | Points scored per game. |
| `goals` | integer | Goals (1-point plus 2-point; goals = one_point_goals + two_point_goals). |
| `one_point_goals` | integer | 1-point goals (inside the arc). |
| `two_point_goals` | integer | 2-point goals (from beyond the arc). |
| `assists` | integer | Assists credited (passes leading directly to a goal). |
| `shots` | integer | Shots taken (on and off goal). |
| `shots_pg` | double | Shots per game. |
| `shot_pct` | double | Goals per shot (goals / shots). |
| `shots_on_goal` | integer | Shots that were on goal (saved or scored). |
| `shots_on_goal_pct` | double | Shots on goal per shot. |
| `two_point_shots` | integer | Shots from beyond the arc. |
| `two_point_shot_pct` | double | Goals per shot from beyond the arc. |
| `two_point_shots_on_goal` | integer | 2-point shots on goal. |
| `two_point_shots_on_goal_pct` | double | 2-point shots on goal per 2-point shot. |
| `goals_against` | integer | Goals allowed (each goal once, whatever its point value). |
| `two_point_goals_against` | integer | 2-point goals allowed. |
| `saa` | double | Scores against per 48 minutes on the field (scores_against / (tof / 2880); checked on the captures). |
| `saves` | integer | Saves made by the goalie (or team). |
| `save_pct` | double | Saves per shot on goal faced (saves / (saves + goals_against); checked on the captures). |
| `clean_saves` | integer | Saves the goalie controlled cleanly (no rebound). |
| `messy_saves` | integer | Saves that left a rebound. |
| `clean_save_pct` | double | Clean saves per save (clean_saves / saves). |
| `ground_balls` | integer | Ground balls picked up. |
| `turnovers` | integer | Turnovers committed. |
| `caused_turnovers` | integer | Caused turnovers (takeaways credited to a defender). |
| `faceoffs_won` | integer | Faceoffs won by the player or team. |
| `faceoffs_lost` | integer | Faceoffs lost by the player or team. |
| `faceoffs` | integer | Faceoffs taken (faceoff_pct = faceoffs_won / faceoffs; won + lost can fall short of it, as in the captures). |
| `faceoff_pct` | double | Faceoffs won per faceoff taken (faceoffs_won / faceoffs). |
| `clears` | integer | Successful clears. |
| `clear_attempts` | integer | Clearing attempts (moving the ball from the defensive to the offensive half). |
| `clear_pct` | double | Successful clears per attempt (clears / clear_attempts). |
| `rides` | integer | Successful rides (opponent clears stopped). |
| `ride_attempts` | integer | Riding attempts (opponent clears contested). |
| `rides_pct` | double | Successful rides per ride attempt. |
| `num_penalties` | integer | Penalties committed. |
| `pim` | double | Penalty minutes. |
| `offsides` | integer | Offsides violations. |
| `shot_clock_expirations` | integer | Shot-clock violations. |
| `times_man_up` | integer | Man-up (power-play) chances. |
| `power_play_goals` | integer | Power-play goals. |
| `power_play_shots` | integer | Power-play shots. |
| `power_play_pct` | double | Power-play goals per man-up chance. |
| `times_short_handed` | integer | Man-down (short-handed) spells. |
| `short_handed_goals` | integer | Short-handed goals. |
| `short_handed_shots` | integer | Short-handed shots. |
| `short_handed_pct` | double | Short-handed goals per man-down chance. |
| `power_play_goals_against` | integer | Power-play goals allowed. |
| `power_play_shots_against` | integer | Power-play shots allowed. |
| `power_play_goals_against_pct` | double | Power-play goals allowed per opponent man-up chance. |
| `short_handed_goals_against` | integer | Short-handed goals allowed. |
| `short_handed_shots_against` | integer | Short-handed shots allowed. |
| `short_handed_goals_against_pct` | double | Short-handed goals allowed per man-up chance. |
| `man_down_pct` | double | Man-down (penalty kill) success rate. |
| `total_passes` | integer | Passes made, as the league's tracking counts them. |
| `touches` | integer | Touches (possessions of the ball by the player). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `pll_wll_schedule` / `pllWllSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | character | Numeric game id (a STRING); the per-game routes take event_slug, not this. |
| `event_slug` | character | Game slug, the id every per-game wrapper takes (e.g. 2026-ev-4; the format changes by season). |
| `event_id` | character | League event id (e.g. 2026_game_4; LACROSSE_PLL_2019_... in 2019-2020). |
| `external_id` | character | External event id (not ESPN's event id; join ESPN on start_time and the team codes). |
| `league` | character | League code: PLL, WLL, INTLM (Global Lacrosse Games men) or INTLW (women). |
| `season` | integer | Season (from the body, or from the request when the body does not say); null on every row when neither does, as when the call leaves year out. |
| `season_segment` | character | Season segment: regular, post (playoffs), champseries (Championship Series) or allstar. |
| `week` | integer | Week of the season (0 for the Championship Series). |
| `game_number` | integer | Game number within the season. |
| `start_time` | datetime | Start time, UTC: a polars Datetime(ms, UTC). |
| `event_status` | integer | Game status code (3 on final 2021-2026 games; the 2019 games carry 2). |
| `period` | integer | Period (quarter; 5 and up is overtime). |
| `home_team_id` | character | Home team code (e.g. WAT; equals ESPN's abbreviation). |
| `home_team_name` | character | Home team name (e.g. Waterdogs). |
| `home_team_location` | character | Home team city or region. |
| `home_team_location_code` | character | Home team three-letter location code (e.g. PHI). |
| `home_team_conference` | character | Home team conference (eastern, western; null for GLG and WLL). |
| `away_team_id` | character | Away team code (e.g. WHP; equals ESPN's abbreviation). |
| `away_team_name` | character | Away team name (e.g. Whipsnakes). |
| `away_team_location` | character | Away team city or region. |
| `away_team_location_code` | character | Away team three-letter location code. |
| `away_team_conference` | character | Away team conference. |
| `home_score` | integer | Home team points (a 2-point goal counts 2). |
| `away_score` | integer | Away team points (the API's visitorScore). |
| `venue` | character | Venue (stadium) name. |
| `location` | character | City of the game, or the team's city or region. |
| `broadcaster` | character | Broadcast and streaming outlets, comma-separated. |
| `description` | character | Game description (round labels on Championship Series games; null on most), or the play text. |
| `url_streaming` | character | Streaming link. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — National Lacrosse League stats feed

Flat (non-ESPN) wrappers for [National Lacrosse League stats feed](https://www.nll.com). Host: `https://nllstatsapp.aordev.com`. Each method is exposed under BOTH its snake_case name `nll_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.lacrosse`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Undocumented feed behind nll.com.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `nll_match` / `nllMatch` | `https://nllstatsapp.aordev.com/` | — | `match_id` | `parse_nll_match` | — |
| `nll_match_goals` / `nllMatchGoals` | `https://nllstatsapp.aordev.com/` | — | `match_id` | `parse_nll_match_goals` | — |
| `nll_match_penalties` / `nllMatchPenalties` | `https://nllstatsapp.aordev.com/` | — | `match_id` | `parse_nll_match_penalties` | — |
| `nll_match_player_stats` / `nllMatchPlayerStats` | `https://nllstatsapp.aordev.com/` | — | `match_id` | `parse_nll_match_player_stats` | — |
| `nll_match_team_stats` / `nllMatchTeamStats` | `https://nllstatsapp.aordev.com/` | — | `match_id` | `parse_nll_match_team_stats` | — |
| `nll_players` / `nllPlayers` | `https://nllstatsapp.aordev.com/` | — | `season`, `team_id` | `parse_nll_players` | — |
| `nll_schedule` / `nllSchedule` | `https://nllstatsapp.aordev.com/` | — | `season`, `phase`, `week` | `parse_nll_schedule` | — |
| `nll_standings` / `nllStandings` | `https://nllstatsapp.aordev.com/` | — | `season` | `parse_nll_standings` | — |
| `nll_teams` / `nllTeams` | `https://nllstatsapp.aordev.com/` | — | `season` | `parse_nll_teams` | — |

### Returns — `nll_match` / `nllMatch`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it ends in (2027 is 2026-27). |
| `match_id` | integer | The league's id for the match. |
| `match_type` | character | Kind of match, such as Regular Season or Quarter Final. |
| `competition` | character | Full name of the season's competition. |
| `week` | integer | Week of the season, counted on through the playoffs. |
| `start_time` | datetime | Start time in UTC. Some early seasons store placeholder or morning times. |
| `start_time_local` | datetime | Start time at the venue; missing in some early seasons. |
| `venue_id` | integer | The league's id for the venue. |
| `venue` | character | Name of the venue, as it is called now. |
| `time_zone` | character | Time zone of the venue. |
| `home_team_id` | integer | The league's id for the home team. |
| `home_team` | character | Full name of the home team. |
| `home_code` | character | Short code of the home team. |
| `home_score` | integer | Goals the home team has scored. |
| `away_team_id` | integer | The league's id for the away team. |
| `away_team` | character | Full name of the away team. |
| `away_code` | character | Short code of the away team. |
| `away_score` | integer | Goals the away team has scored. |
| `result` | character | Result in words, as the feed writes it. |
| `status` | character | State of the match, such as Complete. |
| `period` | integer | Quarter of the match; overtime counts on from 5. |
| `winner_id` | integer | Team id of the winner; null until the match is over. |
| `attendance` | integer | People at the match; null when the feed has none. |
| `duration` | character | How long the match lasted, as the feed writes it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nll_match_goals` / `nllMatchGoals`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | The league's id for the match. |
| `period` | integer | Quarter of the match; overtime counts on from 5. |
| `time_remaining` | character | Clock at the time, in minutes and seconds left in the quarter. |
| `team_id` | integer | The league's id for the team. |
| `team` | character | Name of the team, as the feed gives it. |
| `player_id` | integer | The league's id for the player. |
| `player` | character | Full name of the player. |
| `power_play_goal` | logical | Whether the goal came on a power play. |
| `home_score` | integer | Goals the home team has scored. |
| `away_score` | integer | Goals the away team has scored. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nll_match_penalties` / `nllMatchPenalties`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | The league's id for the match. |
| `period` | integer | Quarter of the match; overtime counts on from 5. |
| `time_remaining` | character | Clock at the time, in minutes and seconds left in the quarter. |
| `team_id` | integer | The league's id for the team. |
| `team` | character | Name of the team, as the feed gives it. |
| `player_id` | integer | The league's id for the player. |
| `player` | character | Full name of the player. |
| `penalty` | character | What the penalty was called for. |
| `length` | character | Length of the penalty, as the feed writes it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nll_match_player_stats` / `nllMatchPlayerStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | The league's id for the match. |
| `team_id` | integer | The league's id for the team. |
| `player_id` | integer | The league's id for the player. |
| `player` | character | Full name of the player. |
| `jersey_number` | integer | Number the player wears. |
| `goals` | integer | Goals the player scored; null when the feed records none. |
| `assists` | integer | Assists by the player; null when the feed records none. |
| `points` | integer | Goals plus assists; null when the feed records none. |
| `shots_on_goal` | integer | Shots on goal in the match. |
| `loose_balls` | integer | Loose balls the player picked up; null when the feed records none. |
| `turnovers` | integer | Turnovers by the player; null when the feed records none. |
| `caused_turnovers` | integer | Turnovers the player forced; null when the feed records none. |
| `blocked_shots` | integer | Shots the player blocked; null when the feed records none. |
| `penalty_minutes` | integer | Penalty minutes in the match. |
| `saves` | integer | Saves by a goalkeeper; null for the other players. |
| `goals_allowed` | integer | Goals a goalkeeper let in; null for the other players. |
| `goalkeeper_seconds` | integer | Seconds a goalkeeper played; null for the other players. |
| `goalkeeper_win` | integer | 1 when the goalkeeper is credited with the win. |
| `goalkeeper_loss` | integer | 1 when the goalkeeper is charged with the loss. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nll_match_team_stats` / `nllMatchTeamStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | The league's id for the match. |
| `home_away` | character | Which side the team was: ``home`` or ``away``. |
| `team_id` | integer | The league's id for the team. |
| `team` | character | Name of the team, as the feed gives it. |
| `score` | integer | Goals the team scored in the match. |
| `q1` | integer | Goals in the first quarter. |
| `q2` | integer | Goals in the second quarter. |
| `q3` | integer | Goals in the third quarter. |
| `q4` | integer | Goals in the fourth quarter. |
| `ot1` | integer | Goals in the first overtime; null without one. |
| `ot2` | integer | Goals in the second overtime; null without one. |
| `shots_on_goal` | integer | Shots on goal in the match. |
| `faceoffs` | integer | Faceoffs taken in the match, both teams together. |
| `faceoffs_won` | integer | Faceoffs the team won. |
| `power_plays` | integer | Power plays the team had. |
| `power_play_goals` | integer | Goals the team scored on power plays. |
| `penalty_minutes` | integer | Penalty minutes in the match. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nll_players` / `nllPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it ends in (2027 is 2026-27). |
| `player_id` | integer | The league's id for the player. |
| `player` | character | Full name of the player. |
| `first_name` | character | First name of the player. |
| `last_name` | character | Last name of the player. |
| `team_id` | integer | The league's id for the team. |
| `team_code` | character | Short code of the player's team. |
| `jersey_number` | integer | Number the player wears. |
| `position` | character | Playing position, as a letter code (such as F, D, T or G). |
| `role` | character | Role of the person on the roster, such as Player. |
| `shoots` | character | Hand the player shoots with, ``L`` or ``R``. |
| `height` | character | Height in feet and inches, as the feed writes it. |
| `height_inches` | integer | Height in inches. |
| `weight_pounds` | integer | Weight in pounds. |
| `birth_date` | date | Date of birth of the player. |
| `hometown` | character | Where the player is from. |
| `rookie_or_veteran` | character | The feed's rookie or veteran mark; often missing. |
| `matches` | integer | Matches the player has played. |
| `headshot` | character | Address of the player's photo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nll_schedule` / `nllSchedule`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it ends in (2027 is 2026-27). |
| `phase` | character | Part of the season: ``REG`` for the regular season, ``PO`` for the playoffs. |
| `week` | integer | Week of the season, counted on through the playoffs. |
| `week_name` | character | Name of the week or playoff round, as nll.com shows it. |
| `match_id` | integer | The league's id for the match. |
| `match_type` | character | Kind of match, such as Regular Season or Quarter Final. |
| `start_time` | datetime | Start time in UTC. Some early seasons store placeholder or morning times. |
| `start_time_local` | datetime | Start time at the venue; missing in some early seasons. |
| `venue_id` | integer | The league's id for the venue. |
| `venue` | character | Name of the venue, as it is called now. |
| `time_zone` | character | Time zone of the venue. |
| `home_team_id` | integer | The league's id for the home team. |
| `home_team` | character | Full name of the home team. |
| `home_code` | character | Short code of the home team. |
| `home_score` | integer | Goals the home team has scored. |
| `away_team_id` | integer | The league's id for the away team. |
| `away_team` | character | Full name of the away team. |
| `away_code` | character | Short code of the away team. |
| `away_score` | integer | Goals the away team has scored. |
| `status` | character | State of the match, such as Complete. |
| `period` | integer | Quarter of the match; overtime counts on from 5. |
| `winner_id` | integer | Team id of the winner; null until the match is over. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nll_standings` / `nllStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it ends in (2027 is 2026-27). |
| `position` | integer | Place in the table, first is 1. |
| `team_id` | integer | The league's id for the team. |
| `team` | character | Name of the team, as the feed gives it. |
| `clinch` | character | What the team has clinched, as the feed marks it (such as y); null when nothing. |
| `games_played` | integer | Matches the team has played. |
| `wins` | integer | Matches the team has won. |
| `losses` | integer | Matches the team has lost. |
| `win_percentage` | number | Share of matches won, from 0 to 1. |
| `goals_for` | integer | Goals the team has scored. |
| `goals_against` | integer | Goals the team has allowed. |
| `goal_difference` | integer | Goals scored less goals allowed. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nll_teams` / `nllTeams`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season, named by the year it ends in (2027 is 2026-27). |
| `team_id` | integer | The league's id for the team. |
| `team` | character | Name of the team, as the feed gives it. |
| `city` | character | City or region the team is named for. |
| `nickname` | character | Team's nickname, without its city. |
| `code` | character | Short code of the team. |
| `first_season` | integer | First season the feed gives for the team; null when it has none. |
| `website` | character | Address of the team's site. |
| `logo` | character | Address of the team's logo image. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/pll.yaml (vendored from sdv-py) + tools/codegen/endpoints/nll.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
