---
title: espn_fantasy
sidebar_label: espn_fantasy
sidebar_position: 64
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


# `espn_fantasy` — native provider reference

- **namespace:** `sdv.espn_fantasy` *(standalone — not an ESPN league)*
- **families:** ESPN Fantasy (public leagues)
- **wrappers:** 16 native

`espn_fantasy` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.espn_fantasy`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.espn_fantasy.espnFantasyProSchedule({ game: 'fba', season: 2027, parsed: true });
```

## Native API — ESPN Fantasy (public leagues)

Flat (non-ESPN) wrappers for [ESPN Fantasy (public leagues)](https://www.espn.com). Host: `https://lm-api-reads.fantasy.espn.com/apis/v3`. Each method is exposed under BOTH its snake_case name `espn_fantasy_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.espn_fantasy`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `espn_fantasy_default_scoring` / `espnFantasyDefaultScoring` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leaguedefaults/{league_default_id}` | `game`\*, `season`\*, `league_default_id`\* | — | `parse_espn_fantasy_scoring` | — |
| `espn_fantasy_games` / `espnFantasyGames` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games` | — | — | `parse_espn_fantasy_games` | — |
| `espn_fantasy_league_boxscores` / `espnFantasyLeagueBoxscores` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{league_id}` | `game`\*, `season`\*, `league_id`\* | `scoring_period_id` → `scoringPeriodId` | `parse_espn_fantasy_league_boxscores` | — |
| `espn_fantasy_league_directory` / `espnFantasyLeagueDirectory` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/leaguedirectory/{league_sub_type}` | `game`\*, `season`\*, `league_sub_type` | — | `parse_espn_fantasy_league_directory` | — |
| `espn_fantasy_league_draft` / `espnFantasyLeagueDraft` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{league_id}` | `game`\*, `season`\*, `league_id`\* | — | `parse_espn_fantasy_league_draft` | — |
| `espn_fantasy_league_matchups` / `espnFantasyLeagueMatchups` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{league_id}` | `game`\*, `season`\*, `league_id`\* | — | `parse_espn_fantasy_league_matchups` | — |
| `espn_fantasy_league_rosters` / `espnFantasyLeagueRosters` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{league_id}` | `game`\*, `season`\*, `league_id`\* | — | `parse_espn_fantasy_league_rosters` | — |
| `espn_fantasy_league_scoring` / `espnFantasyLeagueScoring` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{league_id}` | `game`\*, `season`\*, `league_id`\* | — | `parse_espn_fantasy_scoring` | — |
| `espn_fantasy_league_teams` / `espnFantasyLeagueTeams` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{league_id}` | `game`\*, `season`\*, `league_id`\* | — | `parse_espn_fantasy_league_teams` | — |
| `espn_fantasy_league_transactions` / `espnFantasyLeagueTransactions` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{league_id}` | `game`\*, `season`\*, `league_id`\* | `scoring_period_id` → `scoringPeriodId` | `parse_espn_fantasy_league_transactions` | — |
| `espn_fantasy_player_news` / `espnFantasyPlayerNews` | `https://site.api.espn.com/apis/fantasy/v3/games/{game}/news/players` | `game`\* | `player_id` → `playerId` | `parse_espn_fantasy_player_news` | — |
| `espn_fantasy_player_pool` / `espnFantasyPlayerPool` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/segments/0/leagues/{league_id}` | `game`\*, `season`\*, `league_id`\* | `fantasy_filter` → `X-Fantasy-Filter` | `parse_espn_fantasy_player_pool` | — |
| `espn_fantasy_players` / `espnFantasyPlayers` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}/players` | `game`\*, `season`\* | `fantasy_filter` → `X-Fantasy-Filter` | `parse_espn_fantasy_players` | — |
| `espn_fantasy_pro_schedule` / `espnFantasyProSchedule` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}` | `game`\*, `season`\* | — | `parse_espn_fantasy_pro_schedule` | — |
| `espn_fantasy_pro_teams` / `espnFantasyProTeams` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons/{season}` | `game`\*, `season`\* | — | `parse_espn_fantasy_pro_teams` | — |
| `espn_fantasy_seasons` / `espnFantasySeasons` | `https://lm-api-reads.fantasy.espn.com/apis/v3/games/{game}/seasons` | `game`\* | — | `parse_espn_fantasy_seasons` | — |

### Returns — `espn_fantasy_default_scoring` / `espnFantasyDefaultScoring`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Default-settings template id (league_default_id), since a template is not a league. |
| `season_id` | integer | Season the template applies to. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `game_id` | integer | ESPN's number for the fantasy game (1 football, 3 men's basketball, ...). |
| `scoring_type` | character | Scoring format of the template (e.g. H2H_POINTS, H2H_CATEGORY, ROTO); points only matter in points formats. |
| `stat_id` | integer | Stat being scored (per-game enum, the keys of the stats maps). |
| `points` | numeric | Fantasy points per unit of the stat (negative for a penalty) in points formats; 1.0 on every item in ROTO. |
| `is_reverse_item` | logical | True when a lower value is better (categories leagues, e.g. turnovers). |
| `points_overrides` | character | JSON map of lineup-slot code to the points that slot earns instead (empty = none). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_games` / `espnFantasyGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | ESPN's number for the fantasy game (1 football, 2 baseball, 3 men's basketball, 4 hockey, 5 women's basketball). |
| `game_abbrev` | character | Game abbreviation as ESPN writes it (FFL, FLB, FBA, FHL, WFBA); the lower-case form is the game argument. |
| `game_name` | character | Display name of the fantasy game (e.g. "Fantasy Football"). |
| `pro_sport_abbrev` | character | Abbreviation of the professional league the game is played on (NFL, MLB, NBA, NHL, WNBA). |
| `pro_sport_name` | character | Name of the professional sport the game follows (e.g. "football"). |
| `active` | logical | True while ESPN runs the game. |
| `display` | logical | True when ESPN shows the game in its fantasy front end. |
| `current_season_id` | integer | The game's current season. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `current_scoring_period_id` | integer | Current scoring period of that season (NFL week for football, season day for the others). |
| `season_start_date` | datetime | Start of ESPN's rollover window for the current season (UTC); wider than the pro schedule. |
| `season_end_date` | datetime | End of ESPN's rollover window for the current season (UTC); wider than the pro schedule. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_league_boxscores` / `espnFantasyLeagueBoxscores`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Public league id (league_id in espn_fantasy_league_directory). |
| `season_id` | integer | Season of the league. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `scoring_period_id` | integer | Scoring period the box score is for (the scoring_period_id requested). |
| `matchup_id` | integer | Matchup number inside the league's season schedule. |
| `matchup_period_id` | integer | Head-to-head period the matchup belongs to. |
| `side` | character | Which side of the matchup the team is on (home or away). |
| `team_id` | integer | Team number inside the league. |
| `player_id` | integer | ESPN athlete id of the player in the lineup. |
| `full_name` | character | Player's full display name. |
| `pro_team_id` | integer | Pro-team number of the player's team; see espn_fantasy_pro_teams. |
| `default_position_id` | integer | ESPN's position code for the player in this game (per-game enum). |
| `lineup_slot_id` | integer | Lineup slot the player filled in that scoring period (per-game enum; bench included). |
| `applied_stat_total` | numeric | Fantasy points the player scored in the scoring period under the league's scoring. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_league_directory` / `espnFantasyLeagueDirectory`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Public league id, readable by the espn_fantasy_league_* wrappers. |
| `league_name` | character | League name ESPN gave the public league (e.g. "Minnesota Pro H2H Points League"). |
| `league_sub_type` | character | Directory the league was listed in (DRAFT_LOBBY or MOCKDRAFT_LOBBY). |
| `league_default_id` | integer | Default-settings template the league uses; pass it to espn_fantasy_default_scoring. |
| `league_size` | integer | Number of teams the league holds. |
| `teams_joined` | integer | Number of teams already claimed. |
| `full` | logical | True when every team is claimed. |
| `public` | logical | True for a public league anyone can join. |
| `standard_league` | logical | True when the league runs ESPN's standard settings for its template. |
| `customizable` | logical | True when the league manager may change the settings. |
| `draft_type` | character | Draft format (SNAKE or AUCTION). |
| `draft_date` | datetime | Scheduled draft start (UTC). A passed time does not mean the draft has finished. |
| `draft_available_date` | datetime | When the draft room opens (UTC). |
| `draft_in_progress` | logical | Flag ESPN sets on the directory entry; it can stay True after the draft ends. |
| `scoring_type` | character | Scoring format (H2H_POINTS, H2H_CATEGORY, H2H_MOST_CATEGORIES, ROTO, TOTAL_SEASON_POINTS, WEEKLY_ALL_PLAY_POINTS). |
| `experience_type` | character | Experience level ESPN labels the league with (BEGINNER, PRO or ANY). |
| `rank_type` | character | Player-rank list the league's draft uses (e.g. STANDARD, PPR). |
| `restriction_type` | character | Joining restriction on the league (NONE for open public leagues). |
| `roster_locktime_type` | character | When lineups lock (FIRSTGAME_SCORINGPERIOD or INDIVIDUAL_GAME). |
| `scoring_item_stat_ids` | character | JSON list of the stat ids the league scores. |
| `universe_ids` | character | JSON list of ESPN's player-universe groupings the league uses; ESPN does not document the values. |
| `season_id` | integer | Season of the league. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `game_id` | integer | ESPN's number for the fantasy game (1 football, 3 men's basketball, ...). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_league_draft` / `espnFantasyLeagueDraft`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Public league id (league_id in espn_fantasy_league_directory). |
| `season_id` | integer | Season of the league. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `pick_id` | integer | Pick record id in ESPN's draft detail (equal to the overall pick number in the captured draft). |
| `overall_pick_number` | integer | Overall pick number across all rounds. |
| `round_id` | integer | Draft round of the pick (1 = first round). |
| `round_pick_number` | integer | Pick number within the round. |
| `team_id` | integer | Team number inside the league that made the pick. |
| `player_id` | integer | ESPN athlete id of the drafted player. |
| `bid_amount` | integer | Winning bid in an auction draft; 0 in a snake draft. |
| `keeper` | logical | True when the pick is a kept player. |
| `reserved_for_keeper` | logical | True when the pick slot was reserved for a keeper. |
| `auto_draft_type_id` | integer | ESPN's code for how the pick was made (by the team, or one of ESPN's auto-draft modes). |
| `lineup_slot_id` | integer | Lineup slot the drafted player was placed in (per-game enum). |
| `nominating_team_id` | integer | Team that nominated the player in an auction draft; 0 in a snake draft. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_league_matchups` / `espnFantasyLeagueMatchups`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Public league id (league_id in espn_fantasy_league_directory). |
| `season_id` | integer | Season of the league. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `matchup_id` | integer | Matchup number inside the league's season schedule. |
| `matchup_period_id` | integer | Head-to-head period of the matchup (a week; it spans one or more scoring periods). |
| `playoff_tier_type` | character | Playoff bracket the matchup belongs to (NONE for the regular season). |
| `winner` | character | Result (HOME, AWAY, TIE, or UNDECIDED for an unplayed or running matchup). |
| `home_team_id` | integer | Team number of the home side; unique only within one league. |
| `away_team_id` | integer | Team number of the away side (unique only within one league); null for a bye. |
| `home_total_points` | numeric | Fantasy points of the home side (0 before the matchup is played). |
| `away_total_points` | numeric | Fantasy points of the away side (0 before the matchup is played). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_league_rosters` / `espnFantasyLeagueRosters`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Public league id (league_id in espn_fantasy_league_directory). |
| `season_id` | integer | Season of the league. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `team_id` | integer | Team number inside the league that rosters the player. |
| `player_id` | integer | ESPN athlete id of the rostered player. |
| `full_name` | character | Player's full display name. |
| `pro_team_id` | integer | Pro-team number of the player's team (0 = free agent); see espn_fantasy_pro_teams. |
| `default_position_id` | integer | ESPN's position code for the player in this game (per-game enum). |
| `lineup_slot_id` | integer | Lineup slot the player fills on the team now (per-game enum; bench and IR included). |
| `acquisition_type` | character | How the team got the player (e.g. DRAFT, ADD). |
| `acquisition_date` | datetime | When the team got the player (UTC). |
| `injury_status` | character | Injury status on the roster entry (NORMAL when healthy); the pool table's injury_status uses other values. |
| `player_status` | character | Player's pool status in the league (ONTEAM for every rostered player). |
| `applied_stat_total` | numeric | Fantasy points of the stats entry ESPN attaches to the roster entry: one recent scoring period, not the season. |
| `percent_owned` | numeric | Share of ESPN leagues (percent, 0-100) in which the player is rostered. |
| `percent_started` | numeric | Share of ESPN leagues (percent, 0-100) in which the player is in a starting slot. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_league_scoring` / `espnFantasyLeagueScoring`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Public league id the scoring settings belong to. |
| `season_id` | integer | Season of the league. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `game_id` | integer | ESPN's number for the fantasy game (1 football, 3 men's basketball, ...). |
| `scoring_type` | character | Scoring format of the league (e.g. H2H_POINTS, H2H_CATEGORY, ROTO); points only matter in points formats. |
| `stat_id` | integer | Stat being scored (per-game enum, the keys of the stats maps). |
| `points` | numeric | Fantasy points per unit of the stat (negative for a penalty) in points formats; 1.0 on every item in ROTO. |
| `is_reverse_item` | logical | True when a lower value is better (categories leagues, e.g. turnovers). |
| `points_overrides` | character | JSON map of lineup-slot code to the points that slot earns instead (empty = none). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_league_teams` / `espnFantasyLeagueTeams`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Public league id (league_id in espn_fantasy_league_directory). |
| `season_id` | integer | Season of the league. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `team_id` | integer | Team number inside the league; unique only within one league, so join on (league_id, team_id). |
| `team_name` | character | Team name its owner chose. |
| `team_abbrev` | character | Team abbreviation its owner chose. |
| `division_id` | integer | Division the team plays in (0 when the league has one division). |
| `wins` | integer | Head-to-head wins this season. |
| `losses` | integer | Head-to-head losses this season. |
| `ties` | integer | Head-to-head ties this season. |
| `win_percentage` | numeric | Share of matchups won (0-1). |
| `points_for` | numeric | Fantasy points the team has scored this season, including the matchup in progress. |
| `points_against` | numeric | Fantasy points scored against the team this season, including the matchup in progress. |
| `games_back` | numeric | Games behind the division leader. |
| `streak_type` | character | Current streak kind (WIN, LOSS, TIE or NONE). |
| `streak_length` | integer | Length of the current streak, in matchups. |
| `playoff_seed` | integer | Current playoff seed (standings rank). |
| `points` | numeric | Season fantasy-point total ESPN reports for the team (equal to points_for in head-to-head points leagues). |
| `current_projected_rank` | integer | ESPN's projected final rank for the team now. |
| `draft_day_projected_rank` | integer | ESPN's projected final rank on draft day. |
| `rank_calculated_final` | integer | Final rank once the season is over; 0 before then. |
| `waiver_rank` | integer | Team's position in the waiver order (1 claims first). |
| `acquisitions` | integer | Players the team has added this season. |
| `drops` | integer | Players the team has dropped this season. |
| `trades` | integer | Trades the team has completed this season. |
| `move_to_active` | integer | Moves from a reserve slot to the active lineup this season. |
| `move_to_ir` | integer | Moves to the injured-reserve slot this season. |
| `acquisition_budget_spent` | integer | Free-agent budget the team has spent (budget leagues; 0 otherwise). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_league_transactions` / `espnFantasyLeagueTransactions`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Public league id (league_id in espn_fantasy_league_directory). |
| `season_id` | integer | Season of the league. ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `transaction_id` | character | UUID of the transaction; every item row of one transaction shares it. |
| `transaction_type` | character | Kind of transaction (e.g. FREEAGENT, ROSTER, FUTURE_ROSTER). |
| `status` | character | Processing state of the transaction (e.g. EXECUTED). |
| `execution_type` | character | How ESPN processes the transaction (EXECUTE on every one seen). |
| `scoring_period_id` | integer | Scoring period the transaction takes effect in. |
| `proposed_date` | datetime | When the transaction was proposed (UTC). |
| `team_id` | integer | Team number inside the league that made the transaction. |
| `bid_amount` | integer | Free-agent budget bid (budget waivers); 0 otherwise. |
| `is_pending` | logical | True while the transaction waits to process. |
| `item_type` | character | What the item does (e.g. ADD, DROP, LINEUP); null for a transaction without items. |
| `player_id` | integer | ESPN athlete id the item moves. |
| `from_team_id` | integer | Team number the player leaves; 0 = none (the free-agent pool on an ADD, not applicable on LINEUP). |
| `to_team_id` | integer | Team number the player joins; 0 = none (the free-agent pool on a DROP, not applicable on LINEUP). |
| `from_lineup_slot_id` | integer | Lineup slot the player leaves (-1 = none: the player was not on the roster). |
| `to_lineup_slot_id` | integer | Lineup slot the player moves to (-1 = none: the player leaves the roster). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_player_news` / `espnFantasyPlayerNews`

| col_name | type | description |
|---|---|---|
| `news_id` | integer | ESPN's id for the news item; the number after the dash in now_id. |
| `now_id` | character | ESPN content id of the item as text (source prefix, then the item id, e.g. "23-54107746"). |
| `player_id` | integer | ESPN athlete id the news item is about. |
| `type` | character | Source or kind of the item (e.g. "Rotowire" for a third-party blurb, "Story" for ESPN's own). |
| `headline` | character | Headline of the news item. |
| `description` | character | Short summary of the news item. |
| `story` | character | Body text of the news item; null for a Media (video) item. |
| `published` | datetime | When the item was published (UTC). |
| `last_modified` | datetime | When the item was last edited (UTC). |
| `premium` | logical | True for an ESPN+ item. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_player_pool` / `espnFantasyPlayerPool`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ESPN athlete id, shared with ESPN's site and core APIs. |
| `full_name` | character | Player's full display name. |
| `pro_team_id` | integer | Pro-team number of the player's team (0 = free agent); see espn_fantasy_pro_teams. |
| `default_position_id` | integer | ESPN's position code for the player in this game (per-game enum). |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `eligible_slots` | character | JSON list of the lineup-slot codes the player may fill (per-game enum). |
| `jersey` | character | Player's jersey number as text. |
| `injured` | logical | True when the player carries an injury designation. |
| `injury_status` | character | Player's injury designation (e.g. ACTIVE, OUT); the roster table's injury_status uses other values. |
| `status` | character | Player's status in this league (FREEAGENT, WAIVERS or ONTEAM). |
| `on_team_id` | integer | Team number inside the league that rosters the player; 0 when unrostered. |
| `keeper_value` | integer | Keeper cost of the player in this league; 0 outside keeper leagues. |
| `draft_auction_value` | integer | Auction value ESPN assigns the player in this league; 0 outside auction leagues. |
| `percent_owned` | numeric | Share of ESPN leagues (percent, 0-100) in which the player is rostered. |
| `percent_started` | numeric | Share of ESPN leagues (percent, 0-100) in which the player is in a starting slot. |
| `percent_change` | numeric | Recent change in percent_owned, in percentage points. |
| `average_draft_position` | numeric | Average pick at which the player goes in ESPN drafts. |
| `auction_value_average` | numeric | Average winning bid for the player in ESPN auction drafts. |
| `last_news_date` | datetime | Time of the player's latest fantasy news item (UTC); see espn_fantasy_player_news. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_players` / `espnFantasyPlayers`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ESPN athlete id, shared with ESPN's site and core APIs. |
| `full_name` | character | Player's full display name. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `pro_team_id` | integer | Pro-team number of the player's team (0 = free agent); see espn_fantasy_pro_teams. |
| `default_position_id` | integer | ESPN's position code for the player in this game (per-game enum). |
| `eligible_slots` | character | JSON list of the lineup-slot codes the player may fill (per-game enum). |
| `droppable` | logical | False when ESPN does not let teams drop the player. |
| `percent_owned` | numeric | Share of ESPN leagues (percent, 0-100) in which the player is rostered. |
| `last_news_date` | datetime | Time of the player's latest fantasy news item (UTC); see espn_fantasy_player_news. |
| `universe_id` | integer | ESPN's player-universe grouping for the player; ESPN does not document its values. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_pro_schedule` / `espnFantasyProSchedule`

| col_name | type | description |
|---|---|---|
| `pro_game_id` | integer | ESPN event id of the pro game (the same id ESPN's scoreboard and summary routes use). |
| `scoring_period_id` | integer | Fantasy scoring period the pro game counts toward (NFL week, or season day). |
| `game_date` | datetime | Scheduled start of the pro game (UTC). |
| `home_pro_team_id` | integer | Pro-team number of the home team (pro_team_id in espn_fantasy_pro_teams). |
| `away_pro_team_id` | integer | Pro-team number of the away team (pro_team_id in espn_fantasy_pro_teams). |
| `start_time_tbd` | logical | True while the pro game's start time is not set. |
| `stats_official` | logical | True once ESPN marks the pro game's stats official. |
| `valid_for_locking` | logical | ESPN's flag for whether the game's start counts toward lineup locks. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_pro_teams` / `espnFantasyProTeams`

| col_name | type | description |
|---|---|---|
| `pro_team_id` | integer | ESPN team id of the pro team (the id ESPN's site API uses for that pro league); 0 is the free-agent pool. |
| `pro_team_abbrev` | character | Pro team abbreviation (e.g. "IND"; "FA" for the free-agent pool). |
| `pro_team_location` | character | Pro team city or region (e.g. "Indianapolis"). |
| `pro_team_name` | character | Pro team nickname (e.g. "Colts"). |
| `bye_week` | integer | Football bye week (the NFL week the team does not play); 0 in the other games and for the pool. |
| `universe_id` | integer | ESPN's player-universe grouping for the team; ESPN does not document its values. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_fantasy_seasons` / `espnFantasySeasons`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | ESPN's number for the fantasy game the season belongs to (1 football, 3 men's basketball, ...). |
| `season_id` | integer | ESPN's season id: the start year for ffl (2026 = fall 2026), the end year for fba / fhl (2026-27 = 2027). |
| `season_abbrev` | character | Short season label, game plus year (e.g. "FFL 2026"). |
| `season_name` | character | Display name of the season (e.g. "Fantasy Football 2026"). |
| `active` | logical | True for the season ESPN currently runs. |
| `display` | logical | True when ESPN lists the season in its front end. |
| `current_scoring_period_id` | integer | Current (or final) scoring period of the season. |
| `start_date` | datetime | Start of ESPN's rollover window for the season (UTC); it can open months before the pro season. |
| `end_date` | datetime | End of ESPN's rollover window for the season (UTC); it can run past the next season's start. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_fantasy.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
