---
title: genius
sidebar_label: genius
sidebar_position: 71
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


# `genius` — native provider reference

- **namespace:** `sdv.genius` *(standalone — not an ESPN league)*
- **families:** Genius Sports LiveStats, Genius Sports LiveStats
- **wrappers:** 89 native

`genius` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.genius`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

undefined```

## Native API — Genius Sports LiveStats

Flat (non-ESPN) wrappers for [Genius Sports LiveStats](https://fibalivestats.dcd.shared.geniussports.com). Host: `https://fibalivestats.dcd.shared.geniussports.com`. Each method is exposed under BOTH its snake_case name `genius_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.genius`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `genius_competition_games` / `geniusCompetitionGames` | `https://fibalivestats.dcd.shared.geniussports.com/data/competition/{comp_id}.json` | `comp_id`\* | — | `parse_genius_competition_games` | — |
| `genius_competitions` / `geniusCompetitions` | `https://hosted.dcd.shared.geniussports.com/{org}/en/schedule` | `org`\* | — | `parse_genius_competitions` | — |
| `genius_game` / `geniusGame` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_game` | — |
| `genius_match_competition` / `geniusMatchCompetition` | `https://fibalivestats.dcd.shared.geniussports.com/u/{org}/{match_id}/` | `org`\*, `match_id`\* | — | `parse_genius_match_competition` | — |
| `genius_pbp` / `geniusPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `genius_player_box` / `geniusPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `genius_schedule` / `geniusSchedule` | `https://hosted.dcd.shared.geniussports.com/{org}/en/competition/{comp_id}/schedule` | `org`\*, `comp_id`\* | `round_number` → `roundNumber` | `parse_genius_schedule` | — |
| `genius_schedule_embed` / `geniusScheduleEmbed` | `https://hosted.dcd.shared.geniussports.com/embednf/{org}/en/competition/{comp_id}/schedule` | `org`\*, `comp_id`\* | `round_number` → `roundNumber` | `parse_genius_schedule` | — |
| `genius_shots` / `geniusShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `genius_team_box` / `geniusTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `genius_widget_games` / `geniusWidgetGames` | `https://widget.wh.geniussports.com/widget/?{widget_key}` | `widget_key`\* | — | `parse_genius_widget_games` | — |

### Returns — `genius_competition_games` / `geniusCompetitionGames`

| col_name | type | description |
|---|---|---|
| `league_id` | integer | Genius league id of the org (ESAKE = 115); the leagueId column of the hosted chooser |
| `competition_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `match_id` | integer | Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `match_status` | character | Match status: COMPLETE, SCHEDULED, IN_PROGRESS, ... (upper case) |
| `match_time` | character | Local tip-off time, 'YYYY-MM-DD HH:MM:SS' (venue time zone, not stated) |
| `match_time_utc` | character | Tip-off time in UTC, 'YYYY-MM-DD HH:MM:SS' |
| `live` | integer | 1 while the game is live, else 0 |
| `period` | integer | Current period of a live or finished game (present on some rows only) |
| `period_type` | character | Current period type: REGULAR or OVERTIME (present on some rows only) |
| `clock` | character | Period clock of a live or finished game, 'mm:ss' remaining (present on some rows only) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_name` | character | Home team full name, in the competition's own script when the org enters one. |
| `home_name_international` | character | Home team name in Latin script |
| `home_code` | character | Home team short code, in the competition's own script when the org enters one. |
| `home_score` | integer | Home points: a string on most rows, an integer on some ('' before tip-off); cast it |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_name` | character | Away team full name, in the competition's own script when the org enters one. |
| `away_name_international` | character | Away team name in Latin script |
| `away_code` | character | Away team short code, in the competition's own script when the org enters one. |
| `away_score` | integer | Away points: a string on most rows, an integer on some ('' before tip-off); cast it |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_competitions` / `geniusCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_game` / `geniusGame`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `period` | integer | Current (or last) period number; restarts at 1 in overtime |
| `period_type` | character | Current period type: REGULAR or OVERTIME |
| `in_ot` | integer | 1 when the game is (or ended) in overtime, else 0 |
| `clock` | character | Clock of the current period at capture time, 'mm:ss' remaining ('00:00' once the game is over) |
| `periods_max` | integer | Number of regulation periods (4) |
| `period_length_regular` | integer | Length of a regulation period, minutes (10 under FIBA rules, 12 in some leagues) |
| `period_length_overtime` | integer | Length of an overtime period, minutes |
| `attendance` | integer | Attendance as entered by the org; 0 when not entered |
| `disable_match` | integer | 1 when the org disabled the public feed for this game, else 0 |
| `total_time_added` | integer | Clock time added by corrections, seconds (unverified; 0 in every sample) |
| `team1_name` | character | Full name of team 1, the team listed first (the home team on the hosted schedule and widget). |
| `team1_code` | character | Short code of team 1, in the competition's own script when the org enters one. |
| `team1_score` | integer | Final points of team 1 (cast to an integer; the 2014-15 feed sends a string). |
| `team2_name` | character | Full name of team 2, the team listed second. |
| `team2_code` | character | Short code of team 2, in the competition's own script when the org enters one. |
| `team2_score` | integer | Final points of team 2 (cast to an integer; the 2014-15 feed sends a string). |
| `referee1` | character | First referee's name, from officials.referee1 (international form) or the flat officials_referee1 text. |
| `referee2` | character | Second referee's name, from officials.referee2 (international form) or the flat officials_referee2 text. |
| `referee3` | character | Third referee's name when the feed lists one; null otherwise. |
| `commissioner` | character | Commissioner (game supervisor) name when the feed lists one; null otherwise. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_match_competition` / `geniusMatchCompetition`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id from the page's hidden input #matchId (equals the \{matchId\} asked for). Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `comp_id` | integer | Competition id from the hidden input #compId. Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths. The way to map a data.json game to its competition and season |
| `competition_name` | character | Competition label from #competitionName, free text ('Stoiximan GBL 2026-2027'); carries the season only when the org writes it in |
| `org_label` | character | First item of og:description: the org's display code (ESAKE) |
| `og_description` | character | The page's og:description: '\<ORG\> , \<competition\>, Check out the full statistics here' |
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_pbp` / `geniusPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_player_box` / `geniusPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_schedule` / `geniusSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_schedule_embed` / `geniusScheduleEmbed`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_shots` / `geniusShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_team_box` / `geniusTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `genius_widget_games` / `geniusWidgetGames`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the webcast link. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `webcast_org` | character | ORG code of the webcast link; can differ from the hosted ORG (NZNBL games link /webcast/NZN/) |
| `competition_name` | character | Competition label, free text |
| `status` | character | Status text as shown ('Final', 'Live', a tip-off time) |
| `date` | character | Date as shown, 'DD/MM/YYYY' in samples (format follows the widget locale; unverified for others) |
| `home_team_id` | integer | Home team from the 'tid\<N\>' class. Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_code` | character | Home team short code from the widget, in the local script when the org enters one. |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team from the 'tid\<N\>' class. Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_code` | character | Away team short code from the widget, in the local script when the org enters one. |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — Genius Sports LiveStats

Flat (non-ESPN) wrappers for [Genius Sports LiveStats](https://fibalivestats.dcd.shared.geniussports.com). Host: `https://fibalivestats.dcd.shared.geniussports.com`. Each method is exposed under BOTH its snake_case name `genius_comps_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.genius`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `bal_competitions` / `balCompetitions` | `https://hosted.dcd.shared.geniussports.com/BAL/en/schedule` | — | — | `parse_genius_competitions` | — |
| `bal_pbp` / `balPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `bal_player_box` / `balPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `bal_schedule` / `balSchedule` | `https://hosted.dcd.shared.geniussports.com/BAL/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `bal_shots` / `balShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `bal_team_box` / `balTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `esake_competitions` / `esakeCompetitions` | `https://hosted.dcd.shared.geniussports.com/ESAKE/en/schedule` | — | — | `parse_genius_competitions` | — |
| `esake_pbp` / `esakePbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `esake_player_box` / `esakePlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `esake_schedule` / `esakeSchedule` | `https://hosted.dcd.shared.geniussports.com/ESAKE/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `esake_shots` / `esakeShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `esake_team_box` / `esakeTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `ibl_competitions` / `iblCompetitions` | `https://hosted.dcd.shared.geniussports.com/IBL/en/schedule` | — | — | `parse_genius_competitions` | — |
| `ibl_pbp` / `iblPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `ibl_player_box` / `iblPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `ibl_schedule` / `iblSchedule` | `https://hosted.dcd.shared.geniussports.com/IBL/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `ibl_shots` / `iblShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `ibl_team_box` / `iblTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `lfb_competitions` / `lfbCompetitions` | `https://hosted.dcd.shared.geniussports.com/FFBB/en/schedule` | — | — | `parse_genius_competitions` | — |
| `lfb_pbp` / `lfbPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `lfb_player_box` / `lfbPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `lfb_schedule` / `lfbSchedule` | `https://hosted.dcd.shared.geniussports.com/FFBB/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `lfb_shots` / `lfbShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `lfb_team_box` / `lfbTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `lnbm_competitions` / `lnbmCompetitions` | `https://hosted.dcd.shared.geniussports.com/FRB/en/schedule` | — | — | `parse_genius_competitions` | — |
| `lnbm_pbp` / `lnbmPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `lnbm_player_box` / `lnbmPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `lnbm_schedule` / `lnbmSchedule` | `https://hosted.dcd.shared.geniussports.com/FRB/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `lnbm_shots` / `lnbmShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `lnbm_team_box` / `lnbmTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `lub_competitions` / `lubCompetitions` | `https://hosted.dcd.shared.geniussports.com/FUBB/en/schedule` | — | — | `parse_genius_competitions` | — |
| `lub_pbp` / `lubPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `lub_player_box` / `lubPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `lub_schedule` / `lubSchedule` | `https://hosted.dcd.shared.geniussports.com/FUBB/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `lub_shots` / `lubShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `lub_team_box` / `lubTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `mpbl_competitions` / `mpblCompetitions` | `https://hosted.dcd.shared.geniussports.com/MPBL/en/schedule` | — | — | `parse_genius_competitions` | — |
| `mpbl_pbp` / `mpblPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `mpbl_player_box` / `mpblPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `mpbl_schedule` / `mpblSchedule` | `https://hosted.dcd.shared.geniussports.com/MPBL/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `mpbl_shots` / `mpblShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `mpbl_team_box` / `mpblTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `nznbl_competitions` / `nznblCompetitions` | `https://hosted.dcd.shared.geniussports.com/NZNBL/en/schedule` | — | — | `parse_genius_competitions` | — |
| `nznbl_pbp` / `nznblPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `nznbl_player_box` / `nznblPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `nznbl_schedule` / `nznblSchedule` | `https://hosted.dcd.shared.geniussports.com/NZNBL/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `nznbl_shots` / `nznblShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `nznbl_team_box` / `nznblTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `sbl_dam_competitions` / `sblDamCompetitions` | `https://hosted.dcd.shared.geniussports.com/SBF/en/schedule` | — | — | `parse_genius_competitions` | — |
| `sbl_dam_pbp` / `sblDamPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `sbl_dam_player_box` / `sblDamPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `sbl_dam_schedule` / `sblDamSchedule` | `https://hosted.dcd.shared.geniussports.com/SBF/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `sbl_dam_shots` / `sblDamShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `sbl_dam_team_box` / `sblDamTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `sbl_herr_competitions` / `sblHerrCompetitions` | `https://hosted.dcd.shared.geniussports.com/SBF/en/schedule` | — | — | `parse_genius_competitions` | — |
| `sbl_herr_pbp` / `sblHerrPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `sbl_herr_player_box` / `sblHerrPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `sbl_herr_schedule` / `sblHerrSchedule` | `https://hosted.dcd.shared.geniussports.com/SBF/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `sbl_herr_shots` / `sblHerrShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `sbl_herr_team_box` / `sblHerrTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `slb_competitions` / `slbCompetitions` | `https://hosted.dcd.shared.geniussports.com/SLB/en/schedule` | — | — | `parse_genius_competitions` | — |
| `slb_pbp` / `slbPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `slb_player_box` / `slbPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `slb_schedule` / `slbSchedule` | `https://hosted.dcd.shared.geniussports.com/SLB/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `slb_shots` / `slbShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `slb_team_box` / `slbTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `urvalsdeild_competitions` / `urvalsdeildCompetitions` | `https://hosted.dcd.shared.geniussports.com/KKI/en/schedule` | — | — | `parse_genius_competitions` | — |
| `urvalsdeild_pbp` / `urvalsdeildPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `urvalsdeild_player_box` / `urvalsdeildPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `urvalsdeild_schedule` / `urvalsdeildSchedule` | `https://hosted.dcd.shared.geniussports.com/KKI/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `urvalsdeild_shots` / `urvalsdeildShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `urvalsdeild_team_box` / `urvalsdeildTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |
| `wbbl_competitions` / `wbblCompetitions` | `https://hosted.dcd.shared.geniussports.com/WBBL/en/schedule` | — | — | `parse_genius_competitions` | — |
| `wbbl_pbp` / `wbblPbp` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_pbp` | — |
| `wbbl_player_box` / `wbblPlayerBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_player_box` | — |
| `wbbl_schedule` / `wbblSchedule` | `https://hosted.dcd.shared.geniussports.com/WBBL/en/competition/{comp_id}/schedule` | — | `season`, `comp_id`, `round_number` | `parse_genius_schedule` | — |
| `wbbl_shots` / `wbblShots` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_shots` | — |
| `wbbl_team_box` / `wbblTeamBox` | `https://fibalivestats.dcd.shared.geniussports.com/data/{match_id}/data.json` | `match_id`\* | — | `parse_genius_team_box` | — |

### Returns — `bal_competitions` / `balCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `bal_pbp` / `balPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `bal_player_box` / `balPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `bal_schedule` / `balSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `bal_shots` / `balShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `bal_team_box` / `balTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `esake_competitions` / `esakeCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `esake_pbp` / `esakePbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `esake_player_box` / `esakePlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `esake_schedule` / `esakeSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `esake_shots` / `esakeShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `esake_team_box` / `esakeTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibl_competitions` / `iblCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibl_pbp` / `iblPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibl_player_box` / `iblPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibl_schedule` / `iblSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibl_shots` / `iblShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `ibl_team_box` / `iblTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lfb_competitions` / `lfbCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lfb_pbp` / `lfbPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lfb_player_box` / `lfbPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lfb_schedule` / `lfbSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lfb_shots` / `lfbShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lfb_team_box` / `lfbTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbm_competitions` / `lnbmCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbm_pbp` / `lnbmPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbm_player_box` / `lnbmPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbm_schedule` / `lnbmSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbm_shots` / `lnbmShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lnbm_team_box` / `lnbmTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lub_competitions` / `lubCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lub_pbp` / `lubPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lub_player_box` / `lubPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lub_schedule` / `lubSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lub_shots` / `lubShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `lub_team_box` / `lubTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mpbl_competitions` / `mpblCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mpbl_pbp` / `mpblPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mpbl_player_box` / `mpblPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mpbl_schedule` / `mpblSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mpbl_shots` / `mpblShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `mpbl_team_box` / `mpblTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nznbl_competitions` / `nznblCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nznbl_pbp` / `nznblPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nznbl_player_box` / `nznblPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nznbl_schedule` / `nznblSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nznbl_shots` / `nznblShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `nznbl_team_box` / `nznblTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_dam_competitions` / `sblDamCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_dam_pbp` / `sblDamPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_dam_player_box` / `sblDamPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_dam_schedule` / `sblDamSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_dam_shots` / `sblDamShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_dam_team_box` / `sblDamTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_herr_competitions` / `sblHerrCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_herr_pbp` / `sblHerrPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_herr_player_box` / `sblHerrPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_herr_schedule` / `sblHerrSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_herr_shots` / `sblHerrShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `sbl_herr_team_box` / `sblHerrTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `slb_competitions` / `slbCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `slb_pbp` / `slbPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `slb_player_box` / `slbPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `slb_schedule` / `slbSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `slb_shots` / `slbShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `slb_team_box` / `slbTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `urvalsdeild_competitions` / `urvalsdeildCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `urvalsdeild_pbp` / `urvalsdeildPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `urvalsdeild_player_box` / `urvalsdeildPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `urvalsdeild_schedule` / `urvalsdeildSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `urvalsdeild_shots` / `urvalsdeildShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `urvalsdeild_team_box` / `urvalsdeildTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wbbl_competitions` / `wbblCompetitions`

| col_name | type | description |
|---|---|---|
| `org` | character | ORG code the request used (the hosted ORG, or the LiveStats ORG for the /u/ shell). |
| `comp_id` | integer | Genius competition id (compId): one per org competition-season; the \{compId\} of hosted and data/competition paths |
| `label` | character | Competition label as the org typed it, free text in any language: may or may not carry a season ('BASKET LEAGUE 2019 - 20', '1st division', 'Κύπελλο Ελλάδας' = Greek Cup, 'Μαυροσκούφεια' = Mavroskoufeia youth tournament) |
| `league_id` | integer | Genius league id of the org (ESAKE = 115; IBBA has two: 187 and 549) |
| `year` | integer | Genius season year of the competition: the START year of a two-year season (BNXT '2023-2024' = 2023), the year itself for a calendar season. null when the page gives none |
| `season` | integer | sdv END-year season of the competition (2026 = 2025-26) from the label span, else the Genius year; null when no rule applies. See season_rule. |
| `season_rule` | character | Which rule produced season: 'label span', 'genius year + 1 (split)', 'genius year (calendar)', 'label year (calendar)' or 'unknown'. |
| `selected` | logical | True for the competition the hosted chooser pre-selects (the org's default, not always the newest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wbbl_pbp` / `wbblPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `row_index` | integer | Position of the action in the feed order, 0 = the newest action by game time (normally the game end row). The feed is not strictly sorted by action_number, so sort on action_number for entry order. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `previous_action` | integer | action_number of the linked earlier action (the shot an assist or rebound belongs to); null when the feed sends an empty string. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `gt` | character | Game clock, 'mm:ss' remaining in the period |
| `clock` | character | Game clock with hundredths, 'mm:ss:cc' remaining in the period; absent in older feeds (the 2014-15 WBBL sample has gt only) |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `player` | character | Player display name; '' when no player |
| `shirt_number` | character | Player shirt number (string); '' when no player |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `action_type` | character | Action type: 2pt, 3pt, freethrow, rebound, assist, turnover, steal, block, foul, foulon (foul drawn), substitution, timeout, jumpball, period, game, headcoachchallenge |
| `sub_type` | character | Action subtype, free-text code per actionType: shot type for 2pt/3pt (layup, drivinglayup, jumpshot, pullupjumpshot, turnaroundjumpshot, ...), 'in'/'out' for substitutions, 'start'/'end' for period and game, foul kind for fouls; empty string when none |
| `qualifier` | character | Qualifier codes of the action joined with commas (pointsinthepaint, fromturnover, 2ndchance, fastbreak, blocked, ...); null when none. |
| `success` | integer | 1 = made / successful, 0 = missed (shots, free throws); 1 for other actions |
| `scoring` | integer | 1 when the action is a scoring attempt (shot or free throw), else 0 |
| `score_1` | integer | Team 1 score after the action, always an integer (the feed sends a string in most games). |
| `score_2` | integer | Team 2 score after the action, always an integer (the feed sends a string in most games). |
| `lead` | integer | Score margin after the action, team 1 minus team 2 (negative when team 2 leads) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wbbl_player_box` / `wbblPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `name` | character | Display name ('T. Nichols') |
| `first_name` | character | Given name in the competition's own script and spelling (Greek, Hebrew, Czech, ... as entered) |
| `family_name` | character | Family name in the competition's own script |
| `international_first_name` | character | Given name in Latin script |
| `international_family_name` | character | Family name in Latin script (often upper case) |
| `scoreboard_name` | character | Short display name ('T. Nichols'), in the local script when the org enters one |
| `shirt_number` | character | Shirt number as a string ('0' and '00' differ) |
| `playing_position` | character | Playing position code (PG, SG, SF, PF, C, G, F, ...); empty string when not entered |
| `starter` | integer | 1 when the player started the game, else 0 |
| `captain` | integer | 1 for the team captain, else 0; absent in some orgs |
| `active` | integer | 1 when the player is on court now (at game end: on court at the final whistle), else 0 |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Field goals the player made in the game (two- and three-pointers together; a count). |
| `field_goals_attempted` | integer | Field goals the player attempted in the game (two- and three-pointers together; a count). |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Three-pointers made |
| `three_pointers_attempted` | integer | Three-pointers attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Two-pointers made |
| `two_pointers_attempted` | integer | Two-pointers attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Free throws the player made in the game (a count). |
| `free_throws_attempted` | integer | Free throws the player attempted in the game (a count). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Defensive rebounds |
| `rebounds_offensive` | integer | Offensive rebounds |
| `rebounds_total` | integer | Total rebounds (offensive plus defensive) the player collected in the game. |
| `assists` | integer | Assists credited to the player in the game. |
| `turnovers` | integer | Turnovers committed by the player in the game. |
| `steals` | integer | Steals credited to the player in the game. |
| `blocks` | integer | Shots the player blocked in the game (blocks made, not received). |
| `blocks_received` | integer | Own shots blocked by an opponent |
| `fouls_personal` | integer | Personal fouls committed |
| `fouls_on` | integer | Fouls drawn: personal fouls committed against the player in the game. |
| `points` | integer | Points the player scored in the game, free throws included. |
| `points_from_turnovers` | integer | Points off turnovers |
| `points_second_chance` | integer | Second-chance points |
| `points_fast_break` | integer | Fast-break points |
| `points_in_the_paint` | integer | Points the player scored in the paint in the game (the feed's sPointsInThePaint). |
| `plus_minus_points` | integer | Plus/minus: team point margin while the player was on court |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site. Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wbbl_schedule` / `wbblSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | From the block id extfix_\<id\>. Genius match id: the \{matchId\} of data.json and /u/; one global sequence across every Genius customer (~0.3 M in 2016, ~2.9 M in Oct 2026) |
| `link_match_id` | integer | Match id of the block's /match/\<id\>/summary link; equals match_id (the capture refuses a page where it does not); null when the org hides match pages (FFBB) |
| `comp_id` | integer | CompId of the match link, or of the team links when the org hides match pages (FFBB); equals the \{compId\} asked for. A 'To be determined' slot (no team or match link) takes the \{compId\} the page's other blocks prove |
| `org` | character | ORG code of the match link (or the team links, as comp_id) |
| `status` | character | Status from the block class STATUS_*: COMPLETE, SCHEDULED, POSTPONED, ... |
| `date_time` | character | Tip-off as displayed, 'Mon D, YYYY, h:mm AM' (local time, zone not stated); null when unscheduled |
| `venue_id` | integer | Genius venue id (the /venue/\{id\} of hosted pages); null when the venue is plain text (FFBB) |
| `venue_name` | character | Venue name as entered (local script) |
| `home_team_id` | integer | Home team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `home_team_name` | character | Home team full name |
| `home_team_code` | character | Home team code (local script possible) |
| `home_score` | integer | Home points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |
| `away_team_id` | integer | Away team: Genius team id (warehouse key space, global across orgs and seasons; the /team/\{id\} of hosted pages, the tid of the widget, the teamId of data/competition). data.json carries no team id: join on name/code |
| `away_team_name` | character | Away team full name |
| `away_team_code` | character | Away team code (local script possible) |
| `away_score` | integer | Away points; null before tip-off (typed integer only on a route whose 3 sampled rows were all played) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wbbl_shots` / `wbblShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `pno` | integer | Player number within this game, the key of the team's player map; 0 = no player. In-game only: not a person id and not the shirt number. |
| `action_number` | integer | Action sequence number, unique within the game (gaps where actions were deleted); a shot joins its play-by-play row on it. Null in the 2014-15 feed. |
| `period` | integer | Period number; restarts at 1 for the first overtime (read it with period_type). |
| `period_type` | character | Period type: REGULAR or OVERTIME. |
| `action_type` | character | Shot value: 2pt or 3pt |
| `sub_type` | character | Shot type (layup, drivinglayup, jumpshot, pullupjumpshot, dunk, ...) |
| `result` | integer | Shot result: 1 = made, 0 = missed. |
| `x` | numeric | Court x, PERCENT of the full court length (0-100, float), along the long axis. Not normalized to one basket: a team attacks one end in periods 1-2 and the other end in periods 3-4 (ESAKE 2902690: team 1 mean x 90 and 86 in P1-P2, 11 and 19 in P3-P4). Which end x = 0 is, and which end team 1 starts at, are unverified |
| `y` | numeric | Court y, PERCENT of the full court width (0-100, float), across the court (observed 1.7-97.2). Origin side unverified |
| `player` | character | Shooter's display name as the org enters it, in the local script when it uses one. |
| `shirt_number` | character | Shooter's shirt number (string) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `wbbl_team_box` / `wbblTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Genius match id of the game. data.json does not carry it: it is the match_id asked for, stamped by the runtime (the global match sequence shared by every Genius customer). |
| `tno` | integer | Team number within this game: 1 = the team listed first (home on the hosted schedule and widget), 2 = the other, 0 = no team. In-game only: not a team id. |
| `name` | character | Team name as the org enters it |
| `name_international` | character | Team name in Latin script |
| `short_name` | character | Short team name (shortName in the feed), in the competition's own script when the org enters one. |
| `code` | character | Team code, three letters as entered (may be in the local script, e.g. Greek 'ΑΕΚ') |
| `code_international` | character | Team code in Latin script |
| `coach` | character | Head coach display name |
| `score` | integer | Team points (current or final); a numeric string in the 2014-15 era sample (WBBL 12248), an integer since |
| `full_score` | integer | Team points including overtime; equal to score in every sample (a numeric string in the 2014-15 era) |
| `p1_score` | integer | Points scored in period 1 (a numeric string in the 2014-15 era) |
| `p2_score` | integer | Points scored in period 2 (a numeric string in the 2014-15 era) |
| `p3_score` | integer | Points scored in period 3 (a numeric string in the 2014-15 era) |
| `p4_score` | integer | Points scored in period 4 (a numeric string in the 2014-15 era) |
| `ot_score` | integer | Points the team scored in overtime; null without overtime. Whether several overtimes are summed is unverified. |
| `fouls` | integer | Team fouls in the current (last) period |
| `timeouts` | integer | Timeouts counter of the current period (unverified: remaining vs taken); 0 in every sampled (finished) game |
| `minutes` | character | Minutes as the feed prints them, an 'mm:ss' text (can exceed 59 for a team; '199:60' happens); the text of an integer when the feed sends one. |
| `seconds_played` | integer | Seconds played parsed from the printed mm:ss text as minutes * 60 + seconds (so '224:60' gives 13500); null when the feed sent an integer, whose unit is unknown. |
| `field_goals_made` | integer | Team total: field goals made |
| `field_goals_attempted` | integer | Team total: field goals attempted |
| `field_goals_percentage` | numeric | Team total: field-goal percentage, 0-100, rounded to an integer by the feed |
| `three_pointers_made` | integer | Team total: three-pointers made |
| `three_pointers_attempted` | integer | Team total: three-pointers attempted |
| `three_pointers_percentage` | numeric | Team total: three-point percentage, 0-100, rounded to an integer |
| `two_pointers_made` | integer | Team total: two-pointers made |
| `two_pointers_attempted` | integer | Team total: two-pointers attempted |
| `two_pointers_percentage` | numeric | Team total: two-point percentage, 0-100, rounded to an integer |
| `free_throws_made` | integer | Team total: free throws made |
| `free_throws_attempted` | integer | Team total: free throws attempted |
| `free_throws_percentage` | numeric | Team total: free-throw percentage, 0-100, rounded to an integer |
| `rebounds_defensive` | integer | Team total: defensive rebounds |
| `rebounds_offensive` | integer | Team total: offensive rebounds |
| `rebounds_total` | integer | Team total: total rebounds |
| `assists` | integer | Team total: assists |
| `turnovers` | integer | Team total: turnovers |
| `steals` | integer | Team total: steals |
| `blocks` | integer | Team total: blocks made |
| `blocks_received` | integer | Team total: own shots blocked by an opponent |
| `fouls_personal` | integer | Team total: personal fouls committed |
| `fouls_on` | integer | Team total: fouls drawn |
| `points` | integer | Team total: points |
| `points_from_turnovers` | integer | Team total: points off turnovers |
| `points_second_chance` | integer | Team total: second-chance points |
| `points_fast_break` | integer | Team total: fast-break points |
| `points_in_the_paint` | integer | Team total: points in the paint |
| `eff_1` | integer | Genius efficiency formula 1. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_2` | integer | Genius efficiency formula 2. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Team tot_eff_2 is 2 in every 2016+ sample (a constant, not a stat). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_3` | numeric | Genius efficiency formula 3. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_4` | numeric | Genius efficiency formula 4. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_5` | integer | Genius efficiency formula 5. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_6` | integer | Genius efficiency formula 6. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `eff_7` | integer | Genius efficiency formula 7. The feed carries seven formulas (eff_1..eff_7) with no labels; the definitions are not published. In samples eff_1/eff_6/eff_7 often agree (an index-rating style total), eff_3/eff_4 are decimals. Unverified: do not treat any as PIR/EFF without checking against a league site (team total). Absent in the 2014-15 era sample (WBBL 12248), which carries eff_1..eff_6 on players and no team tot_eff_* |
| `bench_points` | integer | Team total: points scored by non-starters |
| `biggest_lead` | integer | Team total: biggest lead, points |
| `biggest_scoring_run` | integer | Team total: biggest unanswered scoring run, points |
| `lead_changes` | integer | Team total: lead changes in the game (same value on both teams) |
| `times_scores_level` | integer | Team total: times the score was tied (same value on both teams) |
| `time_leading` | numeric | Team total: minutes the team led, decimal minutes (33.58 = 33 min 35 s) |
| `fouls_team` | integer | Team total: team (bench) fouls |
| `fouls_total` | integer | Team total: all fouls committed (personal + technical + team bench) |
| `rebounds_team` | integer | Team total: team rebounds (credited to no player) |
| `rebounds_team_defensive` | integer | Team total: team defensive rebounds |
| `rebounds_team_offensive` | integer | Team total: team offensive rebounds |
| `turnovers_team` | integer | Team total: team turnovers (credited to no player, e.g. shot clock) |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/genius.yaml (vendored from sdv-py) + tools/codegen/endpoints/genius_comps.yaml (JS-owned) — see [How this library is built](/docs/architecture/flat-vendored)._
