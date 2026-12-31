---
title: cebl
sidebar_label: cebl
sidebar_position: 76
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


# `cebl` — native provider reference

- **namespace:** `sdv.cebl` *(standalone — not an ESPN league)*
- **families:** CEBL stats API
- **wrappers:** 12 native

`cebl` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.cebl`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.cebl.ceblGames({ season: 2025, parsed: true });
```

## Native API — CEBL stats API

Flat (non-ESPN) wrappers for [CEBL stats API](https://www.cebl.ca). Host: `https://api.data.cebl.ca`. Each method is exposed under BOTH its snake_case name `cebl_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.cebl`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `cebl_games` / `ceblGames` | `https://api.data.cebl.ca/games/{season}/` | `season`\* | `team_id` | `parse_cebl_games` | — |
| `cebl_news` / `ceblNews` | `https://api.data.cebl.ca/news/articles/{language}/` | `language`\* | `team_source_id` | `parse_cebl_news` | — |
| `cebl_player` / `ceblPlayer` | `https://api.data.cebl.ca/players/{player_id}/` | `player_id`\* | — | `parse_cebl_player` | — |
| `cebl_player_gamelog` / `ceblPlayerGamelog` | `https://api.data.cebl.ca/players/{player_id}/gamelog/` | `player_id`\* | `season`, `competition` | `parse_cebl_player_gamelog` | — |
| `cebl_player_leaders` / `ceblPlayerLeaders` | `https://api.data.cebl.ca/players/statistics/leaders/` | — | `statistics`, `mode`, `season`, `competition`, `team_id` | `parse_cebl_player_leaders` | — |
| `cebl_player_seasons` / `ceblPlayerSeasons` | `https://api.data.cebl.ca/players/{player_id}/statistics/` | `player_id`\* | `mode`, `career_only`, `competition` | `parse_cebl_player_seasons` | — |
| `cebl_player_stats` / `ceblPlayerStats` | `https://api.data.cebl.ca/players/statistics/aggregated/` | — | `mode`, `season`, `competition`, `segment`, `team_id` | `parse_cebl_player_stats` | — |
| `cebl_roster` / `ceblRoster` | `https://api.data.cebl.ca/teams/{team_id}/roster/{season}/` | `team_id`\*, `season`\* | — | `parse_cebl_roster` | — |
| `cebl_seasons` / `ceblSeasons` | `https://api.data.cebl.ca/seasons/` | — | — | `parse_cebl_seasons` | — |
| `cebl_standings` / `ceblStandings` | `https://api.data.cebl.ca/teams/{season}/` | `season`\* | — | `parse_cebl_standings` | — |
| `cebl_team_stats` / `ceblTeamStats` | `https://api.data.cebl.ca/teams/statistics/aggregated/` | — | `mode`, `season`, `competition`, `segment`, `vs_team_id`, `vs_conference` | `parse_cebl_team_stats` | — |
| `cebl_teams` / `ceblTeams` | `https://api.data.cebl.ca/teams/` | — | — | `parse_cebl_teams` | — |

### Returns — `cebl_games` / `ceblGames`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the game: the year of start_time_utc (the calendar year = the sdv END year). |
| `game_id` | integer | CEBL game id (its own key space: 568 in 2019, 8 digits from 2025, e.g. 14708701). No route is keyed by it; the Genius match id is in `stats_url_en`. |
| `genius_match_id` | integer | Genius LiveStats match id parsed from the stats URL (the join to the genius family, organization CEBL, where play-by-play and shots live). Derived from the URL, not fetched; null when the URL is absent. |
| `start_time_utc` | datetime | Scheduled tip-off, ISO 8601 in UTC ('2025-05-11T22:00:00Z'). |
| `competition` | character | REGULAR (regular season) or FINALS (playoffs). |
| `status` | character | Game status. Observed: COMPLETE (final) and CANELLED (sic: canceled; 1 game in 2025, 2 in 2026). The Stats Hub also knows SCHEDULED, IN_PROGRESS, DELAYED and FINISHED. |
| `period` | integer | Last period played when the API sets it (seen only on a canceled game, which carried period 3); null on a finished game. |
| `venue_name` | character | Arena name ('Edmonton EXPO Centre'). |
| `home_team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). The home team. |
| `home_team_name` | character | Home team full English name. |
| `home_team_score` | integer | Home team final score. On the 3 canceled games: null, 0 or a partial score; before tip-off unobserved. |
| `away_team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). The away team. |
| `away_team_name` | character | Away team full English name. |
| `away_team_score` | integer | Away team final score. On the 3 canceled games: null, 0 or a partial score; before tip-off unobserved. |
| `home_team_logo_url` | character | URL of the home team's logo image as the games feed lists it (a team-level asset, the same on every game of that team in the season). |
| `home_team_stats_url_en` | character | Home team's cebl.ca stats page (English). |
| `home_team_stats_url_fr` | character | Home team's cebl.ca stats page (French). |
| `away_team_logo_url` | character | URL of the away team's logo image as the games feed lists it (a team-level asset, the same on every game of that team in the season). |
| `away_team_stats_url_en` | character | Away team's cebl.ca stats page (English). |
| `away_team_stats_url_fr` | character | Away team's cebl.ca stats page (French). |
| `stats_url_en` | character | Genius LiveStats box-score page, `https://fibalivestats.dcd.shared.geniussports.com/u/CEBL/\{matchId\}/`. The segment after `/u/CEBL/` is the Genius match id: the join to genius-livestats/ (org CEBL), whose `data/\{matchId\}/data.json` holds the box score, play-by-play and shot chart. Only match 2600563 is banked there; the others are derived, and canceled (CANELLED) games carry a filled-in URL whose `data.json` is unverified. |
| `stats_url_fr` | character | The same Genius LiveStats page in French (`.../u/CEBL/\{matchId\}/index_fr_FR.html`). |
| `cebl_stats_url_en` | character | The game page on cebl.ca, `https://www.cebl.ca/game?id=\{matchId\}`: `id` is the Genius match id, not this row's `id`. |
| `cebl_stats_url_fr` | character | The French cebl.ca game page (`https://www.cebl.ca/fr-ca/game?id=\{matchId\}`). |
| `tickets_url_en` | character | Ticket-sales page for the game (English). |
| `tickets_url_fr` | character | Ticket-sales page for the game (French). |
| `broadcast_partner_logo_urls` | character | Logo URLs of the game's broadcasters (TSN+, CEBL+, ...); 2 to 7 per game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_news` / `ceblNews`

| col_name | type | description |
|---|---|---|
| `news_id` | integer | CEBL news article id; null when the API gives none. Unobserved: the route answered an empty list on every probe. |
| `language` | character | Language code of the request ('en'); the body does not echo it. |
| `title` | character | Article headline (upstream schema; unobserved, the route answered an empty list on every probe). |
| `published_at_utc` | datetime | Publication time in UTC (upstream schema; unobserved, no article was ever served). |
| `image_url` | character | Article image URL (upstream schema; unobserved, no article was ever served). |
| `html_content` | character | Article body as HTML (upstream schema; unobserved, no article was ever served). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_player` / `ceblPlayer`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | CEBL player id (its own key space). Joins /players/\{player_id\}/ and `id` in the other player rows. Genius LiveStats `data.json` carries no person id, so the join to Genius play-by-play is by name, team and jersey number (unverified). |
| `full_name` | character | Player's full name. |
| `nationality` | character | Nationality: an upper-case English country name ('CANADA', 'UNITED STATES', 'SOUTH SUDAN'); null when unknown. |
| `birth_date` | date | Date of birth, YYYY-MM-DD (players' public bio field); null when unknown. |
| `age` | integer | Age in whole years on the day of the request (computed by the API); null when the birth date is unknown. |
| `position` | character | Playing position: G (guard), F (forward), C (center), or a combination such as 'C/F'; null when unknown. |
| `jersey_number` | character | Jersey number, as a string of up to 2 characters ('0', '00' and '1' are distinct); null when unknown. |
| `team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). The player's latest team. |
| `team_name_en` | character | Full English name of the player's team. |
| `team_short_name_en` | character | Short English name (city) of the player's team. |
| `team_name_fr` | character | Full French name of the player's team. |
| `team_short_name_fr` | character | Short French name (city) of the player's team. |
| `team_icon_url` | character | Icon URL (without the name) of the player's team. |
| `team_stats_url_en` | character | cebl.ca stats page of the player's team (English). |
| `team_stats_url_fr` | character | cebl.ca stats page of the player's team (French). |
| `photo_url` | character | Player headshot URL on the Genius Sports image CDN (images.statsengine.playbyplay.api.geniussports.com). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_player_gamelog` / `ceblPlayerGamelog`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | CEBL player id of the log asked for (from the request; the body does not echo it). |
| `season` | integer | Season of the game: the year of game_date (the calendar year = the sdv END year). |
| `game_date` | datetime | Tip-off of the game, ISO 8601 in UTC (same as the game's `start_time_utc`). |
| `genius_match_id` | integer | Genius LiveStats match id parsed from the stats URL (the join to the genius family, organization CEBL, where play-by-play and shots live). Derived from the URL, not fetched; null when the URL is absent. |
| `team_abbreviated_name` | character | Three-letter code of the player's team in that game ('OTT'). |
| `matchup` | character | '\{TEAM\} \{team score\} \{vs or @\} \{opponent score\} \{OPP\}': the player's team code and score first; `vs` = a home game, `@` = an away game ('OTT 91 @ 95 BHB'). |
| `minutes` | numeric | Minutes played as decimal minutes (26.4), not mm:ss; the API sends a string. |
| `points` | integer | Points scored in the game. An integer. |
| `field_goals_made` | integer | Field goals made (2- and 3-pointers) in the game. An integer. |
| `field_goals_attempted` | integer | Field goals attempted (2- and 3-pointers) in the game. An integer. |
| `field_goal_percentage` | numeric | Field-goal percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the game. A string. |
| `three_points_made` | integer | Three-pointers made in the game. An integer. |
| `three_points_attempted` | integer | Three-pointers attempted in the game. An integer. |
| `three_point_percentage` | numeric | Three-point percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the game. A string. |
| `free_throws_made` | integer | Free throws made in the game. An integer. |
| `free_throws_attempted` | integer | Free throws attempted in the game. An integer. |
| `free_throw_percentage` | numeric | Free-throw percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the game. A string. |
| `offensive_rebounds` | integer | Offensive rebounds in the game. An integer. |
| `defensive_rebounds` | integer | Defensive rebounds in the game. An integer. |
| `rebounds` | integer | Total rebounds in the game; the API sends it as a string ('5'), cast to Int64. |
| `assists` | integer | Assists in the game. An integer. |
| `turn_overs` | integer | Turnovers in the game. An integer. |
| `steals` | integer | Steals in the game. An integer. |
| `blocks` | integer | Shots blocked in the game. An integer. |
| `fouls` | integer | Personal fouls committed in the game. An integer. |
| `is_target_scorer` | logical | True when the player made the basket that reached the Elam Ending target score and ended the game. |
| `game_stats_url_en` | character | cebl.ca game page, `https://www.cebl.ca/game?id=\{matchId\}`: `id` is the Genius match id (the join to genius-livestats/). |
| `game_stats_url_fr` | character | French cebl.ca game page (`https://www.cebl.ca/fr-ca/game?id=\{matchId\}`). |
| `team_stats_url_en` | character | cebl.ca stats page of the player's team in that game (English). |
| `team_stats_url_fr` | character | cebl.ca stats page of the player's team in that game (French). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_player_leaders` / `ceblPlayerLeaders`

| col_name | type | description |
|---|---|---|
| `statistic` | character | Statistic this leader row ranks, the body's key for the list: POINTS, REBOUNDS, ASSISTS, TARGET_SCORES and the other names the request asked for. |
| `ranking` | integer | Rank in this statistic, 1 = best; ties share a rank and skip the next (1, 1, 1, 4). The list is the top 5 rows, no more. |
| `season` | integer | Season: the calendar year it is played in (May to August) = the sdv END year (2025). Taken from the request (the body does not echo it); null for the all-time table and for a bare body. |
| `mode` | character | Table mode of the request: TOTALS (sums over the selected games) or PER_GAME (per-game averages); the body does not echo it. |
| `competition` | character | Competition filter of the request: REGULAR or FINALS; null when both were asked. The body does not echo it. |
| `player_id` | integer | CEBL player id (its own key space). Joins /players/\{player_id\}/ and `id` in the other player rows. Genius LiveStats `data.json` carries no person id, so the join to Genius play-by-play is by name, team and jersey number (unverified). |
| `full_name` | character | Player's full name. |
| `team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). |
| `team_name_en` | character | Full English name of the player's team. |
| `team_short_name_en` | character | Short English name (city) of the player's team. |
| `team_name_fr` | character | Full French name of the player's team. |
| `team_short_name_fr` | character | Short French name (city) of the player's team. |
| `team_abbreviated_name` | character | Three-letter code of the player's team ('OTT', 'VAN'). |
| `team_logo_url` | character | Logo URL (icon with the name) of the player's team. |
| `value` | numeric | The player's figure for the statistic this list is keyed by, in the requested mode (TOTALS sum or PER_GAME average; percentages 0-100). A decimal string ('25.9'). |
| `photo_url` | character | Player headshot URL on the Genius Sports image CDN (images.statsengine.playbyplay.api.geniussports.com). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_player_seasons` / `ceblPlayerSeasons`

| col_name | type | description |
|---|---|---|
| `mode` | character | Table mode of the request: TOTALS (sums over the selected games) or PER_GAME (per-game averages); the body does not echo it. |
| `competition` | character | Competition filter of the request: REGULAR or FINALS; null when both were asked. The body does not echo it. |
| `player_id` | integer | CEBL player id: the `player_id` of the request, on every row. Joins /players/\{player_id\}/ and `id` in the other player rows. Genius LiveStats `data.json` carries no person id, so the join to Genius play-by-play is by name, team and jersey number (unverified). |
| `season` | integer | Season (calendar year = sdv END year); null on the career row. |
| `is_career` | logical | True on the career row (null season): the sum or average over every season and team; false on a per-season row. |
| `team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). The player's team that season (on the career row, their latest). |
| `team_name_en` | character | Full English name of the player's team. |
| `team_short_name_en` | character | Short English name (city) of the player's team. |
| `team_name_fr` | character | Full French name of the player's team. |
| `team_short_name_fr` | character | Short French name (city) of the player's team. |
| `team_logo_url` | character | Logo URL (icon with the name) of the player's team. |
| `played` | integer | Games played (a count in both modes). |
| `started` | integer | Games started (a count in both modes). |
| `minutes` | numeric | Minutes played, decimal minutes (not mm:ss). TOTALS: the sum ('1281.7'); PER_GAME: the per-game average ('29.5'). A string. |
| `points` | numeric | Points scored. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goals_made` | numeric | Field goals made (2- and 3-pointers). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goals_attempted` | numeric | Field goals attempted (2- and 3-pointers). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goal_percentage` | numeric | Field-goal percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `three_points_made` | numeric | Three-pointers made. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `three_points_attempted` | numeric | Three-pointers attempted. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `three_point_percentage` | numeric | Three-point percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `free_throws_made` | numeric | Free throws made. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `free_throws_attempted` | numeric | Free throws attempted. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `free_throw_percentage` | numeric | Free-throw percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `offensive_rebounds` | numeric | Offensive rebounds. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `defensive_rebounds` | numeric | Defensive rebounds. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `rebounds` | numeric | Total rebounds (offensive + defensive). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `assists` | numeric | Assists. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `turn_overs` | numeric | Turnovers. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `steals` | numeric | Steals. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `blocks` | numeric | Shots blocked. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `fouls` | numeric | Personal fouls committed. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `double_doubles` | numeric | Double-doubles: games with 10 or more in two of points, rebounds, assists, steals, blocks. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `triple_doubles` | numeric | Triple-doubles: games with 10 or more in three of those. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `target_scores` | numeric | Target-score baskets: games in which the player made the basket that reached the Elam Ending target score and ended the game (CEBL has used the Elam Ending since 2020, so 2019 is 0). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_player_stats` / `ceblPlayerStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season: the calendar year it is played in (May to August) = the sdv END year (2025). Taken from the request (the body does not echo it); null for the all-time table and for a bare body. |
| `mode` | character | Table mode of the request: TOTALS (sums over the selected games) or PER_GAME (per-game averages); the body does not echo it. |
| `competition` | character | Competition filter of the request: REGULAR or FINALS; null when both were asked. The body does not echo it. |
| `segment` | character | Game-subset filter of the request (HOME, AWAY, L5G, MAY ...); null for all games. The body does not echo it. |
| `player_id` | integer | CEBL player id (its own key space). Joins /players/\{player_id\}/ and `id` in the other player rows. Genius LiveStats `data.json` carries no person id, so the join to Genius play-by-play is by name, team and jersey number (unverified). |
| `full_name` | character | Player's full name. |
| `nationality` | character | Nationality: an upper-case English country name ('CANADA', 'UNITED STATES', 'SOUTH SUDAN'); null when unknown. |
| `team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). |
| `team_name_en` | character | Full English name of the player's team. |
| `team_short_name_en` | character | Short English name (city) of the player's team. |
| `team_name_fr` | character | Full French name of the player's team. |
| `team_short_name_fr` | character | Short French name (city) of the player's team. |
| `team_logo_url` | character | Logo URL (icon with the name) of the player's team. |
| `played` | integer | Games played (a count in both modes). |
| `started` | integer | Games started (a count in both modes). |
| `minutes` | numeric | Minutes played, decimal minutes (not mm:ss). TOTALS: the sum ('1281.7'); PER_GAME: the per-game average ('29.5'). A string. |
| `points` | numeric | Points scored. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goals_made` | numeric | Field goals made (2- and 3-pointers). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goals_attempted` | numeric | Field goals attempted (2- and 3-pointers). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goal_percentage` | numeric | Field-goal percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `three_points_made` | numeric | Three-pointers made. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `three_points_attempted` | numeric | Three-pointers attempted. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `three_point_percentage` | numeric | Three-point percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `free_throws_made` | numeric | Free throws made. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `free_throws_attempted` | numeric | Free throws attempted. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `free_throw_percentage` | numeric | Free-throw percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `offensive_rebounds` | numeric | Offensive rebounds. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `defensive_rebounds` | numeric | Defensive rebounds. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `rebounds` | numeric | Total rebounds (offensive + defensive). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `assists` | numeric | Assists. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `turn_overs` | numeric | Turnovers. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `steals` | numeric | Steals. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `blocks` | numeric | Shots blocked. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `fouls` | numeric | Personal fouls committed. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `double_doubles` | numeric | Double-doubles: games with 10 or more in two of points, rebounds, assists, steals, blocks. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `triple_doubles` | numeric | Triple-doubles: games with 10 or more in three of those. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `target_scores` | numeric | Target-score baskets: games in which the player made the basket that reached the Elam Ending target score and ended the game (CEBL has used the Elam Ending since 2020, so 2019 is 0). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_roster` / `ceblRoster`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season of the roster asked for (from the request; the body does not echo it). |
| `team_id` | integer | CEBL team id of the roster asked for (from the request; the body does not echo it). |
| `player_id` | integer | CEBL player id (its own key space). Joins /players/\{player_id\}/ and `id` in the other player rows. Genius LiveStats `data.json` carries no person id, so the join to Genius play-by-play is by name, team and jersey number (unverified). |
| `full_name` | character | Player's full name. |
| `nationality` | character | Nationality: an upper-case English country name ('CANADA', 'UNITED STATES', 'SOUTH SUDAN'); null when unknown. |
| `birth_date` | date | Date of birth, YYYY-MM-DD (players' public bio field); null when unknown. |
| `position` | character | Playing position: G (guard), F (forward), C (center), or a combination such as 'C/F'; null when unknown. |
| `jersey_number` | character | Jersey number, as a string of up to 2 characters ('0', '00' and '1' are distinct); null when unknown. |
| `photo_url` | character | Player headshot URL on the Genius Sports image CDN (images.statsengine.playbyplay.api.geniussports.com). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_seasons` / `ceblSeasons`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | CEBL season row id (1 = 2019 ... 8 = 2026). No route takes it: routes take `year`. |
| `season` | integer | Season: the calendar year it is played in (May-August) = the sdv END year. The key every route's `season` param takes. |
| `is_active` | logical | True for the current season (one row: 2026 on 2026-10-12). |
| `is_live` | logical | True while the current season is in progress or open for live data (true for 2026 on 2026-10-12, after its last game: the exact meaning is unverified). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_standings` / `ceblStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season: the calendar year it is played in (May to August) = the sdv END year (2025). Taken from the request (the body does not echo it); null for the all-time table and for a bare body. |
| `team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). |
| `name_en` | character | Team full name in English ('Niagara River Lions'). |
| `short_name_en` | character | Team short name in English, usually the city ('Niagara'). |
| `name_fr` | character | Team full name in French ('River Lions de Niagara'). |
| `short_name_fr` | character | Team short name in French, usually the city. |
| `conference` | character | Conference: EAST or WEST. |
| `position` | integer | Rank in the team's conference standings (1 = first), not a playing position. |
| `played` | integer | Regular-season games played (24 a team in 2025). |
| `wins` | integer | Regular-season games won. |
| `win_percentage` | numeric | Win fraction, 0-1 (0.583), not a percentage; the API sends a decimal string. |
| `home_wins` | integer | Regular-season home games won. |
| `away_wins` | integer | Regular-season away games won. |
| `losses` | integer | Regular-season games lost. |
| `home_losses` | integer | Regular-season home games lost. |
| `away_losses` | integer | Regular-season away games lost. |
| `games_behind` | numeric | Games behind the conference leader; the API sends a decimal string ('0.0'). |
| `points_difference` | integer | Points scored minus points allowed over the season. An integer. |
| `last_five` | character | Record in the last 5 games, 'W-L' ('4-1'). |
| `streak` | character | Current streak: W or L and its length ('W4', 'L1'). |
| `logo_url` | character | Team logo URL (icon with the team name) on Google Cloud Storage. |
| `icon_url` | character | Team icon URL (without the team name) on Google Cloud Storage. |
| `tickets_url_en` | character | Ticket-sales page for the team's home games (English). |
| `tickets_url_fr` | character | Ticket-sales page for the team's home games (French). |
| `website_url_en` | character | The team's own website (English). |
| `website_url_fr` | character | The team's own website (French). |
| `shop_url_en` | character | The team's merchandise shop (English). |
| `shop_url_fr` | character | The team's merchandise shop (French). |
| `stats_url_en` | character | The team's stats page on cebl.ca (`https://cebl.ca/stats/\{slug\}`). |
| `stats_url_fr` | character | The team's stats page on the French cebl.ca (`https://cebl.ca/fr-ca/stats/\{slug\}`). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_team_stats` / `ceblTeamStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season: the calendar year it is played in (May to August) = the sdv END year (2025). Taken from the request (the body does not echo it); null for the all-time table and for a bare body. |
| `mode` | character | Table mode of the request: TOTALS (sums over the selected games) or PER_GAME (per-game averages); the body does not echo it. |
| `competition` | character | Competition filter of the request: REGULAR or FINALS; null when both were asked. The body does not echo it. |
| `segment` | character | Game-subset filter of the request (HOME, AWAY, L5G, MAY ...); null for all games. The body does not echo it. |
| `vs_conference` | character | Opponent-conference filter of the request (EAST or WEST); null when not asked. The body does not echo it. |
| `vs_team_id` | integer | Opponent team filter of the request (CEBL team id); null when not asked. The body does not echo it. |
| `team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). Null on the league row. |
| `is_league_row` | logical | True on the one league row of a team table (null team_id and names): the league's own figures, where played counts team-games and, in TOTALS, points equals points_against. |
| `name_en` | character | Team full name in English ('Niagara River Lions'). Null on the league row. |
| `short_name_en` | character | Team short name in English, usually the city ('Niagara'). Null on the league row. |
| `name_fr` | character | Team full name in French ('River Lions de Niagara'). Null on the league row. |
| `short_name_fr` | character | Team short name in French, usually the city. Null on the league row. |
| `played` | integer | Games played (a count in both modes). On the league row: team-games (twice the games). |
| `wins` | integer | Wins (a count in both modes). |
| `win_percentage` | numeric | Wins / games played, 0-1 with 3 decimals ('0.625'). A string. |
| `losses` | integer | Losses (a count in both modes). |
| `points` | numeric | Points scored. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `points_against` | numeric | Points allowed. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `point_difference` | numeric | Points scored minus points allowed. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goals_made` | numeric | Field goals made (2- and 3-pointers). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goals_attempted` | numeric | Field goals attempted (2- and 3-pointers). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `field_goal_percentage` | numeric | Field-goal percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `three_points_made` | numeric | Three-pointers made. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `three_points_attempted` | numeric | Three-pointers attempted. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `three_point_percentage` | numeric | Three-point percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `free_throws_made` | numeric | Free throws made. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `free_throws_attempted` | numeric | Free throws attempted. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `free_throw_percentage` | numeric | Free-throw percentage, 0-100 with 1 decimal ('44.7'): made / attempted over the selected games (the same in both modes). A string. |
| `offensive_rebounds` | numeric | Offensive rebounds. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `defensive_rebounds` | numeric | Defensive rebounds. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `rebounds` | numeric | Total rebounds (offensive + defensive). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `assists` | numeric | Assists. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `turn_overs` | numeric | Turnovers. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `steals` | numeric | Steals. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `blocks` | numeric | Shots blocked. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `fouls` | numeric | Personal fouls committed. TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `fouls_drawn` | numeric | Fouls drawn (committed by opponents). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `efficiency` | numeric | Efficiency rating (EFF); CEBL does not publish its formula (unverified: the usual Genius / FIBA EFF is PTS + REB + AST + STL + BLK - missed FG - missed FT - TO). TOTALS: the sum over the selected games; PER_GAME: the per-game average, 1 decimal. A decimal sent as a string ('2256.0', '12.7'). |
| `logo_url` | character | Team logo URL (icon with the team name) on Google Cloud Storage. Null on the league row. |
| `icon_url` | character | Team icon URL (without the team name) on Google Cloud Storage. Null on the league row. |
| `stats_url_en` | character | The team's stats page on cebl.ca (`https://cebl.ca/stats/\{slug\}`). Null on the league row. |
| `stats_url_fr` | character | The team's stats page on the French cebl.ca (`https://cebl.ca/fr-ca/stats/\{slug\}`). Null on the league row. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `cebl_teams` / `ceblTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | CEBL team id (its own key space; not a Genius id). Joins /teams/ `id`, the games' `home_team_id` / `away_team_id`, `team_id` in player rows and the `team_id` / `vs_team_id` params. A relocated or renamed franchise has a second id: the Stats Hub groups 15+56 (Saskatchewan Rattlers, Saskatoon Mamba), 17+53 (Calgary Surge, Guelph Nighthawks), 19+55 (Brampton, Hamilton Honey Badgers) and 16+54 (Vancouver, Fraser Valley Bandits). |
| `name_en` | character | Team full name in English ('Niagara River Lions'). |
| `short_name_en` | character | Team short name in English, usually the city ('Niagara'). |
| `name_fr` | character | Team full name in French ('River Lions de Niagara'). |
| `short_name_fr` | character | Team short name in French, usually the city. |
| `is_active` | logical | True for a team in the current league; false for a former identity (Guelph Nighthawks, Hamilton Honey Badgers, Fraser Valley Bandits, Saskatchewan Rattlers, Newfoundland Growlers). |
| `logo_url` | character | Team logo URL (icon with the team name; upstream: 'Should include the icon and team name'). |
| `icon_url` | character | Team icon URL (upstream: 'Should not include the team name'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/cebl.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
