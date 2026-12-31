---
title: tbf
sidebar_label: tbf
sidebar_position: 108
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


# `tbf` — native provider reference

- **namespace:** `sdv.tbf` *(standalone — not an ESPN league)*
- **families:** TBF app API (BSL, TBL, KBSL)
- **wrappers:** 32 native

`tbf` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.tbf`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.tbf.tbfSchedule({ competition: 'bsl', season: 2027, week: 1, parsed: true });
```

## Native API — TBF app API (BSL, TBL, KBSL)

Flat (non-ESPN) wrappers for [TBF app API (BSL, TBL, KBSL)](https://miniappapi.tbf.org.tr). Host: `https://miniappapi.tbf.org.tr/webapi-service/api`. Each method is exposed under BOTH its snake_case name `tbf_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.tbf`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `tbf_daily_matches` / `tbfDailyMatches` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/get-daily-matches` | — | `match_date`, `season`, `competition` | `parse_tbf_daily_matches` | — |
| `tbf_game_header` / `tbfGameHeader` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/mac-header` | — | `match_id` | `parse_tbf_game_header` | — |
| `tbf_game_leaders` / `tbfGameLeaders` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/mac-leader` | — | `match_id` | `parse_tbf_game_leaders` | — |
| `tbf_game_players` / `tbfGamePlayers` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/mac-header` | — | `match_id` | `parse_tbf_game_players` | — |
| `tbf_highlights` / `tbfHighlights` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/mac-ozet` | — | `match_id` | `parse_tbf_highlights` | — |
| `tbf_leaders_assists` / `tbfLeadersAssists` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-asist-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_leaders_blocks` / `tbfLeadersBlocks` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-blok-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_leaders_efficiency` / `tbfLeadersEfficiency` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-mvp-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_leaders_minutes` / `tbfLeadersMinutes` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-duration-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_leaders_points` / `tbfLeadersPoints` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-point-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_leaders_rebounds` / `tbfLeadersRebounds` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-ribound-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_leaders_steals` / `tbfLeadersSteals` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-top-calma-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_leaders_threes` / `tbfLeadersThrees` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-3Point-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_leaders_turnovers` / `tbfLeadersTurnovers` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-top-kaybi-leaders` | — | `season`, `competition` | `parse_tbf_leaders` | — |
| `tbf_league_seasons` / `tbfLeagueSeasons` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/League/get-leagues-and-seasons-by-prefix` | — | `competition` | `parse_tbf_league_seasons` | — |
| `tbf_leagues` / `tbfLeagues` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/League/get-leagues-for-filter` | — | `season` | `parse_tbf_leagues` | — |
| `tbf_pbp` / `tbfPbp` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/game-flow` | — | `match_id` | `parse_tbf_pbp` | — |
| `tbf_period_scores` / `tbfPeriodScores` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/mac-ozet` | — | `match_id` | `parse_tbf_period_scores` | — |
| `tbf_player_box` / `tbfPlayerBox` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/mac-istatistik` | — | `match_id` | `parse_tbf_player_box` | — |
| `tbf_player_career` / `tbfPlayerCareer` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-player-detail-profile-and-career-info/{player_id}` | `player_id`\* | — | `parse_tbf_player_career` | — |
| `tbf_players` / `tbfPlayers` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Player/get-player-list` | — | `season`, `competition` | `parse_tbf_players` | — |
| `tbf_schedule` / `tbfSchedule` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/get-all-matches-for-filter` | — | `season`, `competition`, `week` | `parse_tbf_schedule` | — |
| `tbf_seasons` / `tbfSeasons` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Season/get-seasons` | — | — | `parse_tbf_seasons` | — |
| `tbf_shots` / `tbfShots` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/shot-chart` | — | `match_id` | `parse_tbf_shots` | — |
| `tbf_standings` / `tbfStandings` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/League/get-standings-table` | — | `season`, `competition`, `week` | `parse_tbf_standings` | — |
| `tbf_team_box` / `tbfTeamBox` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Match/mac-istatistik` | — | `match_id` | `parse_tbf_team_box` | — |
| `tbf_team_games` / `tbfTeamGames` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Team/get-team-detail-matches-by-season-and-league` | — | `season`, `competition`, `team_process_id` | `parse_tbf_team_games` | — |
| `tbf_team_player_stats` / `tbfTeamPlayerStats` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Team/get-team-detail-statistic` | — | `season`, `competition`, `team_process_id` | `parse_tbf_team_player_stats` | — |
| `tbf_team_roster` / `tbfTeamRoster` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Team/get-team-active-player-list-by-season-and-league` | — | `season`, `competition`, `team_process_id` | `parse_tbf_team_roster` | — |
| `tbf_team_staff` / `tbfTeamStaff` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Team/get-team-detail-team-staff-by-season-and-league` | — | `season`, `competition`, `team_process_id` | `parse_tbf_team_staff` | — |
| `tbf_teams` / `tbfTeams` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/Team/get-teams-by-leauge` | — | `season`, `competition` | `parse_tbf_teams` | — |
| `tbf_weeks` / `tbfWeeks` — **deprecated:** miniappapi.tbf.org.tr answers every request with HTTP 403 and a Cloudflare bot-challenge page ('Just a moment...'), probed 2026-12-15 from a residential IP for all 32 routes; the package does not solve bot challenges and TBF publishes no other API. | `https://miniappapi.tbf.org.tr/webapi-service/api/League/get-league-weeks` | — | `season`, `competition` | `parse_tbf_weeks` | — |

### Returns — `tbf_daily_matches` / `tbfDailyMatches`

| col_name | type | description |
|---|---|---|
| `group_name` | character | Competition group the app shows the game under (grup adi). |
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `match_code` | character | TBF short game code ('1EA4917'); unique per game, meaning of the letters unverified. |
| `genius_id` | integer | Genius Sports LiveStats match id (TBF spells it genuisId); joins the genius family. Null when TBF stored none: every game before 2018-19, many 2021-25 games and games not yet assigned one. |
| `activity_id` | integer | Activity id (faaliyet = activity; key space: TBF league-SEASONS, new every season: BSL 2026-27 = 22214, BSL 2025-26 = 20728, TBL 2026-27 = 22215, KBSL 2026-27 = 22209). Cast to an integer from the 22214 / 22214.0 the API sends. |
| `activity_name` | character | Activity name ('BSL 2026-2027'). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `season_id` | integer | Internal TBF season id (key space: TBF seasons, global across leagues: 174 = 2026-2027, 172 = 2025-2026; the odd ids are international UA- seasons). Never an sdv key: use season (END year). |
| `season_label` | character | Season label as TBF writes it, 'YYYY-YYYY' (start and end year). |
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `tipoff` | datetime | Tip-off as a naive timestamp in Turkey local time (Europe/Istanbul, UTC+3); the API sends no offset. |
| `match_date` | date | Tip-off date 'YYYY-MM-DD'; equals the MatchDate parameter (checked). |
| `week` | character | Week (hafta) label or number: 'N. Hafta' on schedule rows, the number on standings rows, a playoff round name later in the season. |
| `phase` | integer | Phase code as a string ('1' = first half of the regular season); see get-league-weeks devre_ID. |
| `status_id` | integer | Game status code: 1 = played (Oynandi), 4 = not played (Oynanmadi), 19 = fixture without a date and time. Cast to an integer from the 1 / 1.0 the API sends. |
| `home_team_process_id` | integer | Team-season id (teamProcessId = takimIslemId, 'team registration'; key space: TBF team registrations, a NEW id per club per league-season: Tofaş = 265995 in BSL 2026-27). The TeamProcessId parameter of the /Team/ routes. Not the club id (takimID / teamId of the team lists). |
| `home_team` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `home_score` | integer | Home points (null before the game). |
| `away_team_process_id` | integer | Team-season id (teamProcessId = takimIslemId, 'team registration'; key space: TBF team registrations, a NEW id per club per league-season: Tofaş = 265995 in BSL 2026-27). The TeamProcessId parameter of the /Team/ routes. Not the club id (takimID / teamId of the team lists). |
| `away_team` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `away_score` | integer | Away points (null before the game). |
| `venue` | character | Venue (salon) name. |
| `province` | character | Province (il) of the venue when sent, uppercase Turkish; null otherwise. |
| `gender` | character | Gender in Turkish when sent; empty on get-daily-matches, so null. |
| `broadcast_channel` | character | Broadcaster ('beINSports', 'HT SPOR', 'Youtube / TBF TV'), or ''. |
| `has_overtime` | logical | Overtime flag (uzatma = overtime). Reliability unverified: false on every one of 64 BSL 2025-26 games checked. |
| `status` | character | Game status text in Turkish: Oynandi = played, Oynanmadi = not played. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_game_header` / `tbfGameHeader`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `match_code` | character | TBF short game code ('1EA4917'). |
| `genius_id` | integer | Genius Sports LiveStats match id (TBF spells it genuisId); joins the genius family. Null when TBF stored none: every game before 2018-19, many 2021-25 games and games not yet assigned one. |
| `activity_id` | integer | Activity id (faaliyet = activity; key space: TBF league-SEASONS, new every season: BSL 2026-27 = 22214, BSL 2025-26 = 20728, TBL 2026-27 = 22215, KBSL 2026-27 = 22209). Cast to an integer from the 22214 / 22214.0 the API sends. |
| `activity_name` | character | Activity name ('BSL 2026-2027'). |
| `season_id` | integer | Internal TBF season id (key space: TBF seasons, global across leagues: 174 = 2026-2027, 172 = 2025-2026; the odd ids are international UA- seasons). Never an sdv key: use season (END year). |
| `season_label` | character | Season label 'YYYY-YYYY' (seasonName). |
| `season` | integer | Season END year, read from the season label (seasonName). |
| `tipoff` | datetime | Tip-off as a naive timestamp in Turkey local time (Europe/Istanbul, UTC+3). |
| `status_id` | integer | Game status code: 1 = played (Oynandi), 4 = not played (Oynanmadi), 19 = fixture without a date and time. Cast to an integer from the 1 / 1.0 the API sends. |
| `status` | character | Game status text in Turkish: Oynandi = played. Only finished games are served. |
| `venue` | character | Venue name (location) as TBF prints it. |
| `attendance` | integer | Spectator count (matchSpectatorCount); 0 when not recorded. |
| `has_overtime` | logical | Overtime flag (uzatma = overtime). Reliability unverified: false on every one of 64 BSL 2025-26 games checked. |
| `broadcast_channel` | character | Broadcaster (matchBroadcastChannel), e.g. beINSports, or null. |
| `home_team_process_id` | integer | Home team-season id (key space: TBF team registrations; the header calls it homeTeamProcessId). |
| `home_team` | character | Home team name as registered for that season, uppercase with Turkish letters. |
| `home_coach` | character | Home head coach name, uppercase. |
| `home_score` | integer | Home final score. |
| `away_team_process_id` | integer | Away team-season id (key space: TBF team registrations). |
| `away_team` | character | Away team name as registered for that season, uppercase with Turkish letters. |
| `away_coach` | character | Away head coach name, uppercase. |
| `away_score` | integer | Away final score. |
| `referee` | character | Main referee's name (names only: no contact or birth data is returned). |
| `first_assistant_referee` | character | First assistant referee's name. |
| `second_assistant_referee` | character | Second assistant referee's name. |
| `commissioner` | character | Commissioner's (temsilci = representative) name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_game_leaders` / `tbfGameLeaders`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `category` | character | Leader category code (leaderCategory), e.g. VerimlilikPuani = efficiency rating. |
| `category_label` | character | Leader category label in Turkish (leaderCategoryDescription), e.g. Verimlilik Puani. |
| `rank` | integer | Position in the category's list, 1 = best (top five per category). |
| `side` | character | Side of the leader's team (isHome). |
| `player_id` | integer | TBF person id of the leader (key space: TBF persons; equals the box score player_id). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `jersey_number` | character | Shirt number as a string, so '0' and '00' stay distinct. |
| `value` | numeric | The leader's value in the category (points, rebounds, ...). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_game_players` / `tbfGamePlayers`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `side` | character | Side of the game the row belongs to: home or away (from the route's isHome flag or home / away block). |
| `team` | character | Team name for the roster row; empty in the samples, so null. |
| `player_name` | character | Player name as the header roster lists it. |
| `jersey_number` | character | Shirt number as a string, so '0' and '00' stay distinct. |
| `is_starter` | logical | True for a starter in the header roster (isStarter). |
| `is_active` | logical | True when the player is flagged active in the header (isActive). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_highlights` / `tbfHighlights`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `title` | character | Statistic name in Turkish (Ribaund = rebounds, Asist = assists, Top Kaybi = turnovers). |
| `category` | character | Statistic code (leaderCategory), e.g. PointsFromPaint, LeadChanges, TimeLeading. |
| `home_value` | character | Home value exactly as sent (a string: '90', or '28:38' for TimeLeading). |
| `away_value` | character | Away value exactly as sent (a string: '89', or '8:19' for TimeLeading). |
| `home_number` | numeric | Home value as a number; null for a time value such as TimeLeading. |
| `away_number` | numeric | Away value as a number; null for a time value such as TimeLeading. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_assists` / `tbfLeadersAssists`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | The ranked statistic: the season total for kind total, the per-game average for kind average (the API names the field grup and sends it as a string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_blocks` / `tbfLeadersBlocks`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | The ranked statistic: the season total for kind total, the per-game average for kind average (the API names the field grup and sends it as a string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_efficiency` / `tbfLeadersEfficiency`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | The ranked statistic: the season total for kind total, the per-game average for kind average (the API names the field grup and sends it as a string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_minutes` / `tbfLeadersMinutes`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | Minutes played, as decimal minutes: the season total for kind total, the per-game average for kind average (the API names the field grup and sends a clock: '01:51:58' is 111.97). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_points` / `tbfLeadersPoints`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | The ranked statistic: the season total for kind total, the per-game average for kind average (the API names the field grup and sends it as a string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_rebounds` / `tbfLeadersRebounds`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | The ranked statistic: the season total for kind total, the per-game average for kind average (the API names the field grup and sends it as a string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_steals` / `tbfLeadersSteals`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | The ranked statistic: the season total for kind total, the per-game average for kind average (the API names the field grup and sends it as a string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_threes` / `tbfLeadersThrees`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | The ranked statistic: the season total for kind total, the per-game average for kind average (the API names the field grup and sends it as a string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leaders_turnovers` / `tbfLeadersTurnovers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `category` | character | Statistic of the wrapper: points, assists, blocks, rebounds, steals, minutes, threes, turnovers or efficiency. |
| `kind` | character | total = the server's top 20 by season TOTAL; average = the top 20 by PER-GAME average. |
| `rank` | integer | Rank in the list, 1 = best (the API's order). |
| `person_id` | integer | TBF person id (oyuncuKodu, sent as a string; key space: TBF persons). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `team_process_id` | integer | Team-season id (takimKodu, sent as a string; key space: TBF team registrations; despite the name NOT the club id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `games` | integer | Games played (macSayisi, sent as a string). |
| `value` | numeric | The ranked statistic: the season total for kind total, the per-game average for kind average (the API names the field grup and sends it as a string). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_league_seasons` / `tbfLeagueSeasons`

| col_name | type | description |
|---|---|---|
| `activity_id` | integer | Activity id (faaliyet = activity; key space: TBF league-SEASONS, new every season: BSL 2026-27 = 22214, BSL 2025-26 = 20728, TBL 2026-27 = 22215, KBSL 2026-27 = 22209). Cast to an integer from the 22214 / 22214.0 the API sends. |
| `activity_name` | character | League-season name as TBF prints it ('BSL 2026-2027'; the top flight reads 'TBL 2006-2007' until 2007-08). |
| `url` | character | League-season slug, '\<prefix\>-\<YYYY\>-\<YYYY\>' (bsl-2026-2027). |
| `season_id` | integer | Internal TBF season id (key space: TBF seasons, global across leagues: 174 = 2026-2027, 172 = 2025-2026; the odd ids are international UA- seasons). Never an sdv key: use season (END year). |
| `season_label` | character | Season label as TBF writes it, 'YYYY-YYYY' (start and end year). |
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_leagues` / `tbfLeagues`

| col_name | type | description |
|---|---|---|
| `activity_id` | integer | Activity id (faaliyet = activity; key space: TBF league-SEASONS, new every season: BSL 2026-27 = 22214, BSL 2025-26 = 20728, TBL 2026-27 = 22215, KBSL 2026-27 = 22209). Cast to an integer from the 22214 / 22214.0 the API sends. |
| `name` | character | Activity name '\<LEAGUE\> YYYY-YYYY' ('BSL 2026-2027'). |
| `display_name` | character | League short name ('BSL', 'KBSL', 'TBL', 'TKBL', 'TB2L', 'BGL', 'BGLK', 'KBBL'). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `gender` | character | Gender in Turkish: 'Erkek' = men, 'Kadın' = women. |
| `season_id` | integer | Internal TBF season id (key space: TBF seasons, global across leagues: 174 = 2026-2027, 172 = 2025-2026; the odd ids are international UA- seasons). Never an sdv key: use season (END year). |
| `season_label` | character | Season label as TBF writes it, 'YYYY-YYYY' (start and end year). |
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `sort` | integer | Display order in the app (integer, 1 = first: BSL). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_pbp` / `tbfPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `action_number` | integer | Play sequence number (actionNumber); gaps are deleted or hidden actions. Rows are in the API's game order, and a period-end line can carry a LOWER number than the last play of the period (884 after 885 in the sample), so sort by period and clock, not by this number. |
| `period` | integer | Period number (quarterNumber): 1-4; overtime numbering is unverified. |
| `period_type` | integer | Period type code: 1 = regulation, 2 = overtime (from the app code; no overtime game in the samples). |
| `clock` | character | Game clock REMAINING in the period as 'mm:ss' (counts down from 10:00). |
| `seconds_remaining` | integer | Game clock remaining in the period, in seconds. |
| `home_score` | integer | Running home score after the play (the home half of the 'home-away' score text). |
| `away_score` | integer | Running away score after the play (the away half of the score text). |
| `side` | character | Side of the acting team (isHome); null on game events (period start / end, game end). |
| `player_name` | character | Acting player's name; null on game events. The feed carries no player id. |
| `jersey_number` | character | Shirt number as a string, so '0' and '00' stay distinct. |
| `action` | character | Play type in Turkish exactly as TBF sends it (77 values seen). |
| `action_en` | character | English gloss of the Turkish action, from the refs action vocabulary; null for an action not in it. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_period_scores` / `tbfPeriodScores`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `side` | character | Side of the score: home (homeTeamScore) or away (awayTeamScore). |
| `period` | integer | Period number (quarter): 1-4 regulation; overtime numbering is unverified. |
| `period_type` | integer | Period type code: 1 = regulation, 2 = overtime (from the app code; no overtime game in the samples). |
| `points` | integer | Points the side scored IN the period (not cumulative). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_player_box` / `tbfPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `side` | character | Side of the game the row belongs to: home or away (from the route's isHome flag or home / away block). |
| `team_process_id` | integer | Team-season id of the player's side (from the game header; key space: TBF team registrations). |
| `player_id` | integer | TBF person id (key space: TBF persons, stable across seasons and clubs: 196413). The same value as person_id in the player and team tables and the player_id argument of tbf_player_career. |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `jersey_number` | character | Shirt number as a string, so '0' and '00' stay distinct. |
| `is_starter` | logical | True for the starting five (homeTopFive / awayTopFive block); none are flagged in 2006-07. |
| `seconds_played` | integer | Time on court in seconds, parsed from the 'mm:ss' or 'hh:mm:ss' text the API sends (team totals sum their players, so 200:00 = 12000). |
| `points` | integer | Points scored in the game (or season) the row covers. |
| `fg_made` | integer | Field goals made, 2PT + 3PT (successfulShots). |
| `fg_attempted` | integer | Field goals attempted, 2PT + 3PT (shotAttempts). |
| `fg_pct` | integer | Field-goal percentage 0-100, rounded to an integer by the API. |
| `fg2_made` | integer | Two-point field goals MADE (the API calls it twoPointShots; attempts are fg2_attempted). |
| `fg2_attempted` | integer | Two-point field goals attempted (twoPointShotAttempts). |
| `fg2_pct` | integer | Two-point percentage 0-100, an integer. |
| `fg3_made` | integer | Three-point field goals MADE (the API calls it threePointShots). |
| `fg3_attempted` | integer | Three-point field goals attempted (threePointShotAttempts). |
| `fg3_pct` | integer | Three-point percentage 0-100, an integer. |
| `ft_made` | integer | Free throws MADE (serbest atis; the API calls it freeThrows). |
| `ft_attempted` | integer | Free throws attempted (freeThrowAttempts). |
| `ft_pct` | integer | Free-throw percentage 0-100, an integer. |
| `off_rebounds` | integer | Offensive rebounds (hücum ribaundu). |
| `def_rebounds` | integer | Defensive rebounds (savunma ribaundu). |
| `rebounds` | integer | Total rebounds (toplam ribaund). |
| `assists` | integer | Assists in this game (asist). |
| `steals` | integer | Steals in this game (top çalma). |
| `blocks` | integer | Shots this player blocked in this game (blok). |
| `turnovers` | integer | Turnovers committed in this game (top kaybı). |
| `fouls` | integer | Personal fouls committed (faul). |
| `fouls_drawn` | integer | Fouls drawn (rivalFoul = foul committed by the opponent). |
| `blocks_received` | integer | Own shots blocked by an opponent (blocksReceived). |
| `plus_minus` | integer | Plus/minus while on court (plusMinus); null when the API sends ''. |
| `efficiency` | integer | Efficiency rating (verimlilik puani, PIR): points + rebounds + assists + steals + blocks + fouls drawn - missed shots - turnovers - fouls. An integer on player rows. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_player_career` / `tbfPlayerCareer`

| col_name | type | description |
|---|---|---|
| `person_id` | integer | TBF person id of the player asked for (the player_id argument). |
| `player_name` | character | Player's full name from the profile (the same on every row). |
| `nationality` | character | Nationality as a TURKISH country name from the profile (country). |
| `height_cm` | integer | Height in centimeters from the profile; null when TBF has none. |
| `season_label` | character | Career season as TBF writes it (seasonCode), e.g. 2025-2026. |
| `season` | integer | Career season END year, read from the season label. |
| `team_name` | character | Team the player represented that season, uppercase with Turkish letters (teamName). |
| `activity_name` | character | League-season name (activityName), e.g. 'BSL 2025-2026'. |
| `activity_type_id` | integer | Competition type id (faaliyetTuruId): 1 = BSL, 4 = TBL, 79 = BGL. |
| `activity_id` | integer | Activity id of the league-season (faaliyetAltAlaniId; key space: TBF league-seasons). |
| `games` | integer | Games played (macSayisi = game count). |
| `seconds_played` | integer | Total time on court that season in seconds (formattedTotalSeconds 'hh:mm:ss'). |
| `points` | integer | Points scored in the game (or season) the row covers. |
| `assists` | integer | Assists in that season and competition. |
| `fg_made` | integer | Field goals made (fieldGoalsMade), 2PT + 3PT. |
| `fg_attempted` | integer | Field goals attempted (fieldGoalsAttempted), 2PT + 3PT. |
| `fg3_made` | integer | Three-point field goals made (threePointsMade). |
| `fg3_attempted` | integer | Three-point field goals attempted (threePointsAttempted). |
| `ft_made` | integer | Free throws made (the API spells the field freeThows). |
| `ft_attempted` | integer | Free throws attempted (freeThowsAttempted). |
| `off_rebounds` | integer | Offensive rebounds in that season and competition. |
| `def_rebounds` | integer | Defensive rebounds in that season and competition. |
| `rebounds` | integer | Total rebounds in that season and competition. |
| `steals` | integer | Steals in that season and competition. |
| `turnovers` | integer | Turnovers (the API spells the field tournovers). |
| `blocks` | integer | Blocks in that season and competition. |
| `fouls` | integer | Personal fouls (the API spells the field fauls). |
| `efficiency` | integer | Efficiency rating total (playerEfficiency, PIR) for that season and competition. |
| `fouls_drawn` | integer | Fouls drawn (yapilanFaul). |
| `blocks_received` | integer | Own shots blocked by an opponent (yenilenBlok). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_players` / `tbfPlayers`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year of the request. |
| `competition` | character | League prefix the row reports (bsl, tbl or kbsl); equals the request's competition. |
| `person_id` | integer | TBF person id (kisiID; key space: TBF persons, stable across seasons and clubs). |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `nationality` | character | Nationality as a TURKISH country name (ABD = United States); see the nationality_code. |
| `nationality_code` | character | Nationality code (tabiyetKisa), ISO 3166-1 alpha-3 except GB for the United Kingdom. |
| `club_id` | integer | Stable club id (takimID / teamId of the team lists; key space: TBF clubs, the same across seasons and leagues: Tofas = 13). Not the team-season id (team_process_id). |
| `team_name` | character | Team name for that season, uppercase with Turkish letters. |
| `jersey_number` | character | Shirt number as a string, so '0' and '00' stay distinct. |
| `prefix` | character | League prefix of the row (bsl, tbl, kbsl); the runtime refuses any other than the request's. |
| `season_id` | integer | Internal TBF season id (key space: TBF seasons, global across leagues: 174 = 2026-2027, 172 = 2025-2026; the odd ids are international UA- seasons). Never an sdv key: use season (END year). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_schedule` / `tbfSchedule`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `match_code` | character | TBF short game code ('1EA4917'); unique per game, meaning of the letters unverified. |
| `genius_id` | integer | Genius Sports LiveStats match id (TBF spells it genuisId); joins the genius family. Null when TBF stored none: every game before 2018-19, many 2021-25 games and games not yet assigned one. |
| `activity_id` | integer | Activity id (faaliyet = activity; key space: TBF league-SEASONS, new every season: BSL 2026-27 = 22214, BSL 2025-26 = 20728, TBL 2026-27 = 22215, KBSL 2026-27 = 22209). Cast to an integer from the 22214 / 22214.0 the API sends. |
| `activity_name` | character | Activity name ('BSL 2026-2027'). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `season_id` | integer | Internal TBF season id (key space: TBF seasons, global across leagues: 174 = 2026-2027, 172 = 2025-2026; the odd ids are international UA- seasons). Never an sdv key: use season (END year). |
| `season_label` | character | Season label as TBF writes it, 'YYYY-YYYY' (start and end year). |
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `tipoff` | datetime | Tip-off as a naive timestamp in Turkey local time (Europe/Istanbul, UTC+3); the API sends no offset. |
| `match_date` | date | Tip-off date 'YYYY-MM-DD' (Turkey local). |
| `week` | character | Week label: 'N. Hafta' (week N) or the playoff round ('Playoff Final'). |
| `phase` | integer | Phase code as an integer: 1 = first half of the regular season; see tbf_weeks. |
| `status_id` | integer | Game status code: 1 = played (Oynandi), 4 = not played (Oynanmadi), 19 = fixture without a date and time. Cast to an integer from the 1 / 1.0 the API sends. |
| `home_team_process_id` | integer | Team-season id (teamProcessId = takimIslemId, 'team registration'; key space: TBF team registrations, a NEW id per club per league-season: Tofaş = 265995 in BSL 2026-27). The TeamProcessId parameter of the /Team/ routes. Not the club id (takimID / teamId of the team lists). |
| `home_team` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `home_score` | integer | Home points (null before the game; the API sends '' ). |
| `away_team_process_id` | integer | Team-season id (teamProcessId = takimIslemId, 'team registration'; key space: TBF team registrations, a NEW id per club per league-season: Tofaş = 265995 in BSL 2026-27). The TeamProcessId parameter of the /Team/ routes. Not the club id (takimID / teamId of the team lists). |
| `away_team` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `away_score` | integer | Away points (null before the game; the API sends '' ). |
| `venue` | character | Venue (salon) name. |
| `province` | character | Province (il) of the venue, uppercase Turkish ('ISTANBUL'). |
| `gender` | character | Gender in Turkish: Erkek = men, Kadin = women. |
| `broadcast_channel` | character | Broadcaster ('beINSports', 'HT SPOR', 'Youtube / TBF TV'), or ''. |
| `has_overtime` | logical | Overtime flag (uzatma = overtime). Reliability unverified: false on every one of 64 BSL 2025-26 games checked. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_seasons` / `tbfSeasons`

| col_name | type | description |
|---|---|---|
| `season_id` | integer | Internal TBF season id (key space: TBF seasons, global across leagues: 174 = 2026-2027, 172 = 2025-2026; the odd ids are international UA- seasons). Never an sdv key: use season (END year). |
| `season_label` | character | Season label as TBF writes it, 'YYYY-YYYY' (start and end year). |
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `start_date` | date | Season start, Turkey local time (Europe/Istanbul, UTC+3), ISO 8601 without zone: domestic seasons run 07-01 to 06-30, international ones 10-01 to 09-30. |
| `end_date` | date | Season end, Turkey local time (Europe/Istanbul, UTC+3), ISO 8601 without zone ('2027-06-30T23:59:00'). |
| `international` | logical | True for the international UA- seasons (odd season ids); false for domestic ones. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_shots` / `tbfShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `period` | integer | Period number of the attempt: 1-4; overtime numbering is unverified. |
| `period_type` | integer | Period type code: 1 = regulation, 2 = overtime (from the app code; no overtime game in the samples). |
| `side` | character | Side of the shooting team (isHome). |
| `shot_player_id` | integer | Shooter id in the SHOT-CHART key space, which is NOT the TBF person id of the box score (Quentin Peterson = 2814324 here, 501076 as a TBF person): join shots to box rows on player_name + jersey_number + side. |
| `player_name` | character | Player name as TBF prints it for that route (title case, Turkish letters kept). |
| `jersey_number` | character | Shirt number as a string, so '0' and '00' stay distinct. |
| `x` | integer | Court x position: integer percent (0-100) of the LENGTH of a horizontal full court from the LEFT baseline (baskets near 5 and 95); teams change ends at half-time. Meters (x / 100 x 28) are an inference. |
| `y` | integer | Court y position: integer percent (0-100) of the court WIDTH from the BOTTOM sideline (baskets near 50), verified from the app's drawing code (top = 100 - y). Meters (y / 100 x 15) are an inference. |
| `made` | logical | True when the attempt was made (isSucceed). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_standings` / `tbfStandings`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `group` | character | Group name (grup); empty for a single-group league. |
| `activity_id` | integer | Activity id (faaliyet = activity; key space: TBF league-SEASONS, new every season: BSL 2026-27 = 22214, BSL 2025-26 = 20728, TBL 2026-27 = 22215, KBSL 2026-27 = 22209). Cast to an integer from the 22214 / 22214.0 the API sends. |
| `team_process_id` | integer | Team-season id (teamProcessId = takimIslemId, a team REGISTRATION; key space: TBF team registrations, a NEW id per club per league-season: Tofas = 265995 in BSL 2026-27). The team_process_id argument of the team wrappers; not the stable club_id. |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters (sponsor name: 'PİZZABULLS BORDO BANDIRMA'). |
| `week` | integer | The week the table is computed after (hafta); equals the week argument, else the latest. |
| `rank` | integer | League rank (sira) after that week. |
| `played` | integer | Games played (o = oynanan). |
| `won` | integer | Games won (g = galibiyet). |
| `lost` | integer | Games lost (m = maglubiyet). |
| `points_for` | integer | Points scored (a = atilan). |
| `points_against` | integer | Points conceded (y = yenilen). |
| `points` | integer | League points (puan): 2 for a win, 1 for a loss. |
| `head_to_head_points` | integer | Head-to-head league points among teams tied on points (icP = ic puan). |
| `head_to_head_diff` | integer | Head-to-head point difference among teams tied on points (icA = ic averaj). |
| `total_diff` | integer | Total point difference over all games (toA = toplam averaj). |
| `excluded` | integer | Exclusion marker (ihrac = expulsion); 0 for teams still in the league. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_team_box` / `tbfTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | TBF game id (key space: TBF games, ONE global sequence across leagues and seasons: 62552 in 2006-07, 346279 in 2026-27). The match_id argument of every game wrapper; the routes echo it as a string or null, the runtime stamps the integer asked for. |
| `side` | character | Side of the game the row belongs to: home or away (from the route's isHome flag or home / away block). |
| `team_process_id` | integer | Team-season id of the side (from the game header; key space: TBF team registrations). |
| `seconds_played` | integer | Time on court in seconds, parsed from the 'mm:ss' or 'hh:mm:ss' text the API sends (team totals sum their players, so 200:00 = 12000). |
| `points` | integer | Points scored in the game (or season) the row covers. |
| `fg_made` | integer | Team field goals made, 2PT + 3PT. |
| `fg_attempted` | integer | Team field goals attempted, 2PT + 3PT. |
| `fg_pct` | integer | Team field-goal percentage 0-100, rounded to an integer by the API. |
| `fg2_made` | integer | Team two-point field goals MADE (the API calls it twoPointShots). |
| `fg2_attempted` | integer | Team two-point field goals attempted. |
| `fg2_pct` | integer | Team two-point percentage 0-100, an integer. |
| `fg3_made` | integer | Team three-point field goals MADE (the API calls it threePointShots). |
| `fg3_attempted` | integer | Team three-point field goals attempted. |
| `fg3_pct` | integer | Team three-point percentage 0-100, an integer. |
| `ft_made` | integer | Team free throws MADE. |
| `ft_attempted` | integer | Team free throws attempted. |
| `ft_pct` | integer | Team free-throw percentage 0-100, an integer. |
| `off_rebounds` | integer | Offensive rebounds (hücum ribaundu). |
| `def_rebounds` | integer | Defensive rebounds (savunma ribaundu). |
| `rebounds` | integer | Total rebounds (toplam ribaund). |
| `assists` | integer | Assists in this game (asist). |
| `steals` | integer | Steals in this game (top çalma). |
| `blocks` | integer | Shots this player blocked in this game (blok). |
| `turnovers` | integer | Turnovers committed in this game (top kaybı). |
| `fouls` | integer | Personal fouls committed (faul). |
| `fouls_drawn` | integer | Fouls drawn by the team (rivalFoul). |
| `blocks_received` | integer | Team shots blocked by the opponent. |
| `efficiency` | integer | Team efficiency rating (verimlilik puani): the players' ratings summed; a number on team rows. |
| `team_off_rebounds` | integer | Team offensive rebounds not credited to a player (homeTeamStats). |
| `team_def_rebounds` | integer | Team defensive rebounds not credited to a player. |
| `team_rebounds` | integer | Team rebounds not credited to a player (offensive + defensive). |
| `team_turnovers` | integer | Team turnovers not credited to a player. |
| `team_fouls` | integer | Team fouls not credited to a player (bench / coach technicals); 0 in the samples. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_team_games` / `tbfTeamGames`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `team_process_id` | integer | Team-season id of the request (key space: TBF team registrations). |
| `match_id` | integer | TBF game id (key space: TBF games, one global sequence). |
| `match_code` | character | TBF short game code. |
| `tipoff` | datetime | Tip-off as a naive timestamp in Turkey local time (tarih). |
| `week` | character | Week label (formattedWeek), e.g. '1. Hafta'. |
| `city` | character | City of the venue (sehir), uppercase Turkish. |
| `venue` | character | Venue name (salon). |
| `home_team_process_id` | integer | Home team-season id (takimAId; key space: TBF team registrations). |
| `home_team` | character | Home team name (takimA). |
| `home_score` | integer | Home points (skorA); null before the game. |
| `away_team_process_id` | integer | Away team-season id (takimBId). |
| `away_team` | character | Away team name (takimB). |
| `away_score` | integer | Away points (skorB); null before the game. |
| `team_is_home` | logical | True when the asked team was the home side (isHome). |
| `team_won` | logical | True when the asked team won (isWin); false for a loss or an unplayed game. |
| `is_played` | logical | True once the game has been played (isPlayed). |
| `status` | character | Game status text in Turkish: Oynandi = played, Oynanmadi = not played (durum). |
| `status_id` | integer | Game status code (durumId): 1 = played, 4 = not played. |
| `has_overtime` | logical | Overtime flag (uzatma = overtime). Reliability unverified: false on every one of 64 BSL 2025-26 games checked. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_team_player_stats` / `tbfTeamPlayerStats`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `team_process_id` | integer | Team-season id of the request (key space: TBF team registrations). |
| `person_id` | integer | TBF person id (code; key space: TBF persons, stable across seasons and clubs). |
| `jersey_number` | character | Shirt number (oyuncuNo) as a string. |
| `first_name` | character | Player's first name. |
| `last_name` | character | Player's last name. |
| `games` | integer | Games played (macSayisi). |
| `seconds_played` | integer | Season total time on court in seconds (sureToplam 'hh:mm:ss'). |
| `points` | integer | Season total points (sayiToplam; the API sends it as a string). |
| `fg_made` | integer | Season field goals made (agBasarili; sent as a string). |
| `fg_attempted` | integer | Season field goals attempted (agDeneme). |
| `fg2_made` | integer | Season two-point field goals made (puan20Toplam). |
| `fg2_attempted` | integer | Season two-point field goals attempted (puan21Toplam). |
| `fg3_made` | integer | Season three-point field goals made (puan30Toplam). |
| `fg3_attempted` | integer | Season three-point field goals attempted (puan31Toplam). |
| `ft_made` | integer | Season free throws made (sA0Toplam). |
| `ft_attempted` | integer | Season free throws attempted (sA1Toplam). |
| `def_rebounds` | integer | Season defensive rebounds (drToplam). |
| `off_rebounds` | integer | Season offensive rebounds (hrToplam). |
| `rebounds` | integer | Season total rebounds (trToplam). |
| `assists` | integer | Season assists (asistToplam). |
| `blocks` | integer | Season blocks (blokToplam). |
| `steals` | integer | Season steals (topCalmaToplam). |
| `turnovers` | integer | Season turnovers (topKaybiToplam). |
| `fouls` | integer | Season personal fouls (faulToplam). |
| `plus_minus` | numeric | Season plus/minus contribution (oyunaKatki = contribution to the game), a decimal string. |
| `efficiency` | integer | Season efficiency rating total (vpToplam, verimlilik puani). |
| `fg_pct` | numeric | Field-goal percentage 0-100 with two decimals (agYuzdesi). |
| `fg2_pct` | numeric | Two-point percentage 0-100 with two decimals (ikilikYuzdesi). |
| `fg3_pct` | numeric | Three-point percentage 0-100 with two decimals (uclukYuzdesi). |
| `ft_pct` | numeric | Free-throw percentage 0-100 with two decimals (serbestAtisYuzdesi). |
| `seconds_per_game` | integer | Average time on court per game in seconds (sureOrtalama 'hh:mm:ss'). |
| `points_per_game` | numeric | Points per game (sayiOrtalama). |
| `rebounds_per_game` | numeric | Rebounds per game (trOrtalama). |
| `assists_per_game` | numeric | Assists per game (asistOrtalama). |
| `steals_per_game` | numeric | Steals per game (topCalmaOrtalama). |
| `blocks_per_game` | numeric | Blocks per game (blokOrtalama). |
| `turnovers_per_game` | numeric | Turnovers per game (topKaybiOrtalama). |
| `efficiency_per_game` | numeric | Efficiency rating per game (vpOrtalama). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_team_roster` / `tbfTeamRoster`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `team_process_id` | integer | Team-season id of the request (key space: TBF team registrations). |
| `person_id` | integer | TBF person id (personId; key space: TBF persons). |
| `first_name` | character | Given name as registered with TBF, mixed case ('Yiğitcan'). |
| `last_name` | character | Family name as registered with TBF, mixed case ('Saybir'). |
| `nationality` | character | Nationality as a TURKISH country name (country); there is no code on this route. |
| `height_cm` | integer | Height in centimeters; null when TBF has none. |
| `jersey_number` | character | Shirt number as a string, so '0' and '00' stay distinct. |
| `games` | integer | Games played (macSayisi = game count). |
| `seconds_played` | integer | Season time on court in seconds (sure 'hh:mm:ss'). |
| `points_per_game` | numeric | Points per game (sayi). |
| `efficiency_per_game` | numeric | Efficiency rating per game (verimlilikPuani). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_team_staff` / `tbfTeamStaff`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `team_process_id` | integer | Team-season id of the request (key space: TBF team registrations). |
| `person_id` | integer | TBF person id of the staff member (code; staff are TBF persons too). |
| `first_name` | character | Given name(s) as registered with TBF, uppercase ('MEVLÜT TULGA'). |
| `last_name` | character | Family name as registered with TBF, uppercase ('ÖNGÖREN'). |
| `role` | character | Staff role in Turkish as sent (job), e.g. Antrenor = head coach. |
| `role_code` | integer | Staff sub-role code (subRolesCode). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_teams` / `tbfTeams`

| col_name | type | description |
|---|---|---|
| `season` | integer | Season END year (2027 = the 2026-2027 season), read from the 'YYYY-YYYY' label or the request; the sdv season key. Not the internal TBF season id (season_id). |
| `competition` | character | TBF league the row belongs to: bsl, tbl or kbsl (the request's competition, or the league prefix the API reports). |
| `team_process_id` | integer | Team-season id (teamProcessId = takimIslemId, a team REGISTRATION; key space: TBF team registrations, a NEW id per club per league-season: Tofas = 265995 in BSL 2026-27). The team_process_id argument of the team wrappers; not the stable club_id. |
| `club_id` | integer | Stable club id (takimID / teamId of the team lists; key space: TBF clubs, the same across seasons and leagues: Tofas = 13). Not the team-season id (team_process_id). |
| `team_name` | character | Team name as registered for that season, uppercase with Turkish letters. |
| `city` | character | Home city (teamCityName), uppercase Turkish. |
| `code` | character | Team short code (teamCode). |
| `season_id` | integer | Internal TBF season id (key space: TBF seasons, global across leagues: 174 = 2026-2027, 172 = 2025-2026; the odd ids are international UA- seasons). Never an sdv key: use season (END year). |
| `season_label` | character | Season label 'YYYY-YYYY' of the league-season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `tbf_weeks` / `tbfWeeks`

| col_name | type | description |
|---|---|---|
| `activity_id` | integer | Activity id of the request's league-season (key space: TBF league-seasons). |
| `season` | integer | Season END year of the request (2027 = 2026-2027). |
| `competition` | character | TBF league of the request: bsl, tbl or kbsl. |
| `week` | character | Week number as a string; the value the week argument of tbf_standings and tbf_schedule takes. |
| `phase` | integer | Phase code (devre = half / phase): 1 = first half of the regular season, 2 = second half, 3 = playoff quarter-final, 4 = semi-final, 5 = final. |
| `phase_name` | character | Phase name in Turkish on playoff weeks (Playoff Final = final); null on regular-season weeks. |
| `label` | character | Week label: 'Hafta N' (week N) or the playoff round name. |
| `is_current` | logical | True on the current (or last played) week; exactly one row. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/tbf.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
