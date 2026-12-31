---
title: acb
sidebar_label: acb
sidebar_position: 102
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


# `acb` — native provider reference

- **namespace:** `sdv.acb` *(standalone — not an ESPN league)*
- **families:** ACB (Liga Endesa)
- **wrappers:** 45 native

`acb` is a Basketball provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.acb`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.acb.acbRoundMatches({ round_id: 6017, season: 2027, parsed: true });
```

## Native API — ACB (Liga Endesa)

Flat (non-ESPN) wrappers for [ACB (Liga Endesa)](https://www.acb.com). Host: `https://api2.acb.com/api`. Each method is exposed under BOTH its snake_case name `acb_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.acb`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `acb_box_info` / `acbBoxInfo` | `https://api2.acb.com/api/matchdata/Result/boxscores` | — | `match_id` → `matchId` | `parse_acb_box_info` | — |
| `acb_bracket` / `acbBracket` | `https://api2.acb.com/api/seasondata/Competition/bracket` | — | `competition_id` → `competitionId`, `season` | `parse_acb_bracket` | — |
| `acb_bracket_games` / `acbBracketGames` | `https://api2.acb.com/api/seasondata/Competition/bracket` | — | `competition_id` → `competitionId`, `season` | `parse_acb_bracket_games` | — |
| `acb_calendar` / `acbCalendar` | `https://api2.acb.com/api/seasondata/Calendar/season-calendar` | — | `competition_id` → `competitionId`, `season` | `parse_acb_calendar` | — |
| `acb_career_stints` / `acbCareerStints` | `https://api2.acb.com/api/seasondata/PlayerProfile/career` | — | `player_id` → `playerLicenceId` | `parse_acb_career_stints` | — |
| `acb_career_trophies` / `acbCareerTrophies` | `https://api2.acb.com/api/seasondata/PlayerProfile/career` | — | `player_id` → `playerLicenceId` | `parse_acb_career_trophies` | — |
| `acb_club_data` / `acbClubData` | `https://api2.acb.com/api/seasondata/TeamProfile/club-data` | — | `club_id` → `clubId` | `parse_acb_club_data` | — |
| `acb_competition_current` / `acbCompetitionCurrent` | `https://api2.acb.com/api/matchdata/Menu/competition-data` | — | `competition_ids` → `competitionIds` | `parse_acb_competition_current` | — |
| `acb_competition_editions` / `acbCompetitionEditions` | `https://api2.acb.com/api/matchdata/Menu/competition-data` | — | `competition_ids` → `competitionIds` | `parse_acb_competition_editions` | — |
| `acb_competition_rounds` / `acbCompetitionRounds` | `https://api2.acb.com/api/matchdata/Menu/competition-data` | — | `competition_ids` → `competitionIds` | `parse_acb_competition_rounds` | — |
| `acb_competition_weeks` / `acbCompetitionWeeks` | `https://api2.acb.com/api/matchdata/Menu/competition-data` | — | `competition_ids` → `competitionIds` | `parse_acb_competition_weeks` | — |
| `acb_current_roster` / `acbCurrentRoster` | `https://api2.acb.com/api/seasondata/TeamProfile/current-roster` | — | `club_id` → `clubId`, `competition_id` → `competitionId`, `season` | `parse_acb_current_roster` | — |
| `acb_lead_stats` / `acbLeadStats` | `https://api2.acb.com/api/matchdata/Overview/lead-tracker` | — | `match_id` → `matchId` | `parse_acb_lead_stats` | — |
| `acb_lead_tracker` / `acbLeadTracker` | `https://api2.acb.com/api/matchdata/Overview/lead-tracker` | — | `match_id` → `matchId` | `parse_acb_lead_tracker` | — |
| `acb_league_zones` / `acbLeagueZones` | `https://api2.acb.com/api/seasondata/ShotChart/league-zones` | — | `competition_id` → `competitionId`, `season` | `parse_acb_league_zones` | — |
| `acb_lineup` / `acbLineup` | `https://api2.acb.com/api/matchdata/Overview/lineup` | — | `match_id` → `matchId` | `parse_acb_lineup` | — |
| `acb_match_advanced_stats` / `acbMatchAdvancedStats` | `https://api2.acb.com/api/matchdata/AdvancedStats/match-advanced-stats` | — | `match_id` → `matchId` | `parse_acb_match_advanced_stats` | — |
| `acb_match_header` / `acbMatchHeader` | `https://api2.acb.com/api/matchdata/MatchHeader/match-header` | — | `match_id` → `matchId` | `parse_acb_match_header` | — |
| `acb_match_leaders` / `acbMatchLeaders` | `https://api2.acb.com/api/matchdata/Overview/match-leaders` | — | `match_id` → `matchId` | `parse_acb_match_leaders` | — |
| `acb_matchlist` / `acbMatchlist` | `https://api2.acb.com/api/matchdata/Menu/matchlist` | — | `match_id` → `matchId`, `round_id` → `roundId`, `week_id` → `weekId` | `parse_acb_matchlist` | — |
| `acb_next_matches` / `acbNextMatches` | `https://api2.acb.com/api/seasondata/TeamProfile/next-matches` | — | `club_id` → `clubId`, `number_of_matches` → `numberOfMatches`, `competition_id` → `competitionId`, `season` | `parse_acb_next_matches` | — |
| `acb_pbp` / `acbPbp` | `https://api2.acb.com/api/matchdata/PlayByPlay/play-by-play` | — | `match_id` → `matchId` | `parse_acb_pbp` | — |
| `acb_period_scores` / `acbPeriodScores` | `https://api2.acb.com/api/matchdata/MatchHeader/match-header` | — | `match_id` → `matchId` | `parse_acb_period_scores` | — |
| `acb_player_advanced_stats` / `acbPlayerAdvancedStats` | `https://api2.acb.com/api/matchdata/AdvancedStats/player-advanced-stats` | — | `match_id` → `matchId`, `player_id` → `playerLicense` | `parse_acb_player_advanced_stats` | — |
| `acb_player_box` / `acbPlayerBox` | `https://api2.acb.com/api/matchdata/Result/boxscores` | — | `match_id` → `matchId` | `parse_acb_player_box` | — |
| `acb_player_data` / `acbPlayerData` | `https://api2.acb.com/api/seasondata/PlayerProfile/player-data` | — | `player_id` → `playerLicenceId` | `parse_acb_player_data` | — |
| `acb_player_matches` / `acbPlayerMatches` | `https://api2.acb.com/api/seasondata/PlayerProfile/matches` | — | `player_id` → `playerLicenceId`, `season` | `parse_acb_player_matches` | — |
| `acb_player_stats` / `acbPlayerStats` | `https://api2.acb.com/api/seasondata/PlayerProfile/player-stats` | — | `player_id` → `playerLicenceId`, `competition_id` → `competitionId`, `season` | `parse_acb_player_stats` | — |
| `acb_player_totals` / `acbPlayerTotals` | `https://api2.acb.com/api/seasondata/PlayerProfile/player-stats` | — | `player_id` → `playerLicenceId`, `competition_id` → `competitionId`, `season` | `parse_acb_player_totals` | — |
| `acb_quickfacts` / `acbQuickfacts` | `https://api2.acb.com/api/matchdata/Preview/quickfacts` | — | `match_id` → `matchId` | `parse_acb_quickfacts` | — |
| `acb_round_matches` / `acbRoundMatches` | `https://api2.acb.com/api/seasondata/Competition/matches` | — | `competition_id` → `competitionId`, `season`, `round_id` → `roundId`, `week_id` → `weekId`, `is_round_selected` → `isRoundSelected` | `parse_acb_round_matches` | — |
| `acb_search` / `acbSearch` | `https://api2.acb.com/api/seasondata/Search/search` | — | `search_term` → `searchTerm`, `limit` | `parse_acb_search` | — |
| `acb_season_leaders` / `acbSeasonLeaders` | `https://api2.acb.com/api/matchdata/Preview/season-leaders` | — | `match_id` → `matchId` | `parse_acb_season_leaders` | — |
| `acb_serie` / `acbSerie` | `https://api2.acb.com/api/matchdata/Overview/serie` | — | `match_id` → `matchId` | `parse_acb_serie` | — |
| `acb_shots` / `acbShots` | `https://api2.acb.com/api/matchdata/MatchShots/match-shots` | — | `match_id` → `matchId` | `parse_acb_shots` | — |
| `acb_standings` / `acbStandings` | `https://api2.acb.com/api/seasondata/Competition/standings` | — | `competition_id` → `competitionId`, `season`, `round_id` → `roundId` | `parse_acb_standings` | — |
| `acb_standings_rounds` / `acbStandingsRounds` | `https://api2.acb.com/api/seasondata/Competition/standings` | — | `competition_id` → `competitionId`, `season`, `round_id` → `roundId` | `parse_acb_standings_rounds` | — |
| `acb_team_box` / `acbTeamBox` | `https://api2.acb.com/api/matchdata/Result/boxscores` | — | `match_id` → `matchId` | `parse_acb_team_box` | — |
| `acb_team_comparison` / `acbTeamComparison` | `https://api2.acb.com/api/matchdata/Overview/match-team-comparison` | — | `match_id` → `matchId` | `parse_acb_team_comparison` | — |
| `acb_team_leaders` / `acbTeamLeaders` | `https://api2.acb.com/api/seasondata/TeamProfile/team-leaders` | — | `club_id` → `clubId`, `number_of_players` → `numberOfPlayers`, `competition_id` → `competitionId`, `season` | `parse_acb_team_leaders` | — |
| `acb_team_matches` / `acbTeamMatches` | `https://api2.acb.com/api/seasondata/TeamProfile/team-matches` | — | `club_id` → `clubId`, `competition_id` → `competitionId`, `season` | `parse_acb_team_matches` | — |
| `acb_team_records` / `acbTeamRecords` | `https://api2.acb.com/api/seasondata/TeamProfile/team-records` | — | `club_id` → `clubId` | `parse_acb_team_records` | — |
| `acb_team_stats` / `acbTeamStats` | `https://api2.acb.com/api/seasondata/TeamProfile/team-stats` | — | `club_id` → `clubId`, `competition_id` → `competitionId`, `season` | `parse_acb_team_stats` | — |
| `acb_team_totals` / `acbTeamTotals` | `https://api2.acb.com/api/seasondata/TeamProfile/team-stats` | — | `club_id` → `clubId`, `competition_id` → `competitionId`, `season` | `parse_acb_team_totals` | — |
| `acb_teams` / `acbTeams` | `https://api2.acb.com/api/seasondata/TeamProfile/teams` | — | `competition_id` → `competitionId`, `season` | `parse_acb_teams` | — |

### Returns — `acb_box_info` / `acbBoxInfo`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `team_side` | character | Side of the game the team played: home or away (the feed lists the home team first). |
| `team_id` | integer | Season-team entry id: one club in one competition edition, NEW every season (Barca = 4467 in Liga 2026-27). Not the club: use club_id to follow a club across seasons. |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `head_coach` | character | Head coach's name. |
| `assistant_coaches` | character | Assistant coaches' names joined with '; '. |
| `arena` | character | Arena where the game was played; repeats on both team rows. |
| `attendance` | integer | Announced attendance; repeats on both team rows. |
| `referees` | character | Referees' names joined with '; '; repeats on both team rows. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_bracket` / `acbBracket`

| col_name | type | description |
|---|---|---|
| `stage` | character | Bracket stage: quarter_finals, semifinals, final (other_positions when present). |
| `phase_id` | integer | Phase id of the series (111 = Play Off Titulo). |
| `subphase_id` | integer | Sub-phase id (the playoff stage). |
| `home_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `home_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `home_team` | character | Team name that season (sponsor names change) |
| `home_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `away_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `away_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `away_team` | character | Team name that season (sponsor names change) |
| `away_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `home_wins` | integer | Games won by the home-court team in the series. |
| `away_wins` | integer | Games won by the other team in the series. |
| `finished` | logical | True once the series is decided. |
| `best_of` | integer | Series length (best of N). |
| `n_games` | integer | Games listed for the series. |
| `edition_id` | integer | Season id (`editionId`) = season START year - 1935 (91 = 2026-27, 81 = 2016-17, 70 = 2005-06, 48 = 1983-84, the first). The sdv season (END year) is editionId + 1936. Season lists also carry `seasonStartYear` / `seasonEndYear` |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_bracket_games` / `acbBracketGames`

| col_name | type | description |
|---|---|---|
| `stage` | character | Bracket stage: quarter_finals, semifinals, final, other_positions. |
| `phase_id` | integer | Phase id of the series (111 = Play Off Titulo). |
| `subphase_id` | integer | Sub-phase id of the series (the playoff stage). |
| `series_home_team_id` | integer | Season-team entry of the series' home-court team (new every season). |
| `series_home_club_id` | integer | Stable club id of the series' home-court team. |
| `series_away_team_id` | integer | Season-team entry of the other team of the series. |
| `series_away_club_id` | integer | Stable club id of the other team of the series. |
| `series_home_wins` | integer | Games won by the home-court team in the series (the API's homeScore). |
| `series_away_wins` | integer | Games won by the other team in the series (the API's awayScore). |
| `series_finished` | logical | True once the series is decided. |
| `best_of` | integer | Series length (best of N) as sent; 0 in the 2016-17 final sample, so read 0 as unknown. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `match_id` | integer | Match id. Legacy ids (seasons up to 2019-20) sit below about 20000 (12559 = 2005-06 final, 17718 = 2016-17 final); from 2020-21 they start at about 100000 (102920 in 2021-22, 105401 in 2026-27). One key space across competitions: the matchId param of every matchdata route. |
| `home_team_id` | integer | Home team. Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `away_team_id` | integer | Away team. Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `home_score` | integer | Home points (null before the match) |
| `away_score` | integer | Away points (null before the match) |
| `start` | datetime | Tip-off, ISO 8601 UTC |
| `status` | character | Match state (x-match-statuses) |
| `is_on_half_time` | logical | At half time (live) |
| `current_quarter` | integer | Current or last quarter (5+ = overtime); not reliable after the match (1 in the 2017 series rows) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_calendar` / `acbCalendar`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `round_id` | integer | Global round id (6017 = Liga 2026-27 round 3); not the round number. |
| `round_number` | integer | Round number within its phase. |
| `subphase_id` | integer | Sub-phase id of the round (playoff stages); null in the regular season. |
| `subphase_number` | integer | Sub-phase number of the round; null in the regular season. |
| `week_id` | integer | Not sent by the calendar route (always null). |
| `match_id` | integer | Match id. Legacy ids (seasons up to 2019-20) sit below about 20000 (12559 = 2005-06 final, 17718 = 2016-17 final); from 2020-21 they start at about 100000 (102920 in 2021-22, 105401 in 2026-27). One key space across competitions: the matchId param of every matchdata route. |
| `home_team_id` | integer | Home season-team entry id (new every season; joins the body's team list). |
| `away_team_id` | integer | Away season-team entry id (new every season; joins the body's team list). |
| `home_score` | integer | Home points (null before the match) |
| `away_score` | integer | Away points (null before the match) |
| `start` | datetime | Tip-off, ISO 8601 UTC |
| `status` | character | Match state (x-match-statuses) |
| `is_on_half_time` | logical | At half time (live) |
| `current_quarter` | integer | Current or last quarter (5+ = overtime); not reliable after the match (1 in the 2017 series rows) |
| `home_club_id` | integer | Stable club id of the home team (looked up in the body's team list). |
| `home_team` | character | Home team name for the season (looked up in the body's team list). |
| `home_team_abbr` | character | Home team three-letter abbreviation (looked up in the body's team list). |
| `away_club_id` | integer | Stable club id of the away team (looked up in the body's team list). |
| `away_team` | character | Away team name for the season (looked up in the body's team list). |
| `away_team_abbr` | character | Away team three-letter abbreviation (looked up in the body's team list). |
| `ticketing_link` | character | Ticket shop URL; null when none. |
| `broadcasters` | character | Broadcast channel names of the game joined with '; ' (the first is the primary). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_career_stints` / `acbCareerStints`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ACB license number asked for. |
| `initial_year` | integer | Year the stint starts. |
| `end_year` | integer | Year the stint ends (the season's END year). |
| `team_id` | integer | Team entry of the stint's latest edition. |
| `club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `team` | character | Team name that season (sponsor names change) |
| `team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `edition_id` | integer | Season id of the stint's team entry (START year - 1935). |
| `n_editions` | integer | Editions the stint spans. |
| `has_no_validated_data` | logical | True when the stint has no validated data. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_career_trophies` / `acbCareerTrophies`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ACB license number asked for. |
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa (x-competitions) |
| `times_champion` | integer | Times the player won the competition. |
| `times_runner_up` | integer | Times the player was runner-up in the competition. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_club_data` / `acbClubData`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `team` | character | Team name that season (sponsor names change) |
| `team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa (x-competitions) |
| `edition_id` | integer | Season id (`editionId`) = season START year - 1935 (91 = 2026-27, 81 = 2016-17, 70 = 2005-06, 48 = 1983-84, the first). The sdv season (END year) is editionId + 1936. Season lists also carry `seasonStartYear` / `seasonEndYear` |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `stadium_name` | character | Arena name (the club's home venue). |
| `stadium_address` | character | Arena street address. |
| `stadium_capacity` | integer | Arena capacity. |
| `president` | character | Club president's name; null for most clubs. |
| `foundation_year` | integer | Year the club was founded. |
| `web_url` | character | Club website URL. |
| `ticketing_url` | character | Club ticket shop URL. |
| `merchandising_url` | character | Club merchandise shop URL (the API's merchanUrl). |
| `instagram_url` | character | Club Instagram URL. |
| `twitter_url` | character | Club X / Twitter URL. |
| `facebook_url` | character | Club Facebook URL. |
| `youtube_url` | character | Club YouTube URL. |
| `tiktok_url` | character | Club TikTok URL. |
| `validated` | logical | True when the club profile is validated by the league. |
| `temporary_roster` | logical | True while the club's roster is provisional. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_competition_current` / `acbCompetitionCurrent`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition the site opens by default. |
| `edition_id` | integer | Edition (season) the site opens by default. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `week_id` | integer | Week the site opens by default. |
| `round_id` | integer | Round the site opens by default. |
| `match_grouping` | character | round or week (current pointers) |
| `match_id` | integer | The current match (the featured game). |
| `status` | character | State of the current match. |
| `start` | datetime | Tip-off instant (UTC) of the current match. |
| `home_team_id` | integer | Home season-team entry id of the current match. |
| `home_club_id` | integer | Home stable club id of the current match. |
| `home_team` | character | Home team name of the current match. |
| `home_team_abbr` | character | Home team abbreviation of the current match. |
| `away_team_id` | integer | Away season-team entry id of the current match. |
| `away_club_id` | integer | Away stable club id of the current match. |
| `away_team` | character | Away team name of the current match. |
| `away_team_abbr` | character | Away team abbreviation of the current match. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_competition_editions` / `acbCompetitionEditions`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa. |
| `competition_name` | character | The API's competition name ('Liga Nacional' for the Liga). |
| `edition_id` | integer | Season id (START year - 1935). |
| `season_start_year` | integer | Calendar year the season starts (2026 for 2026-27). |
| `season` | integer | Season END year (2027 for 2026-27) = seasonEndYear. |
| `n_rounds` | integer | Rounds the edition lists. |
| `n_weeks` | integer | Weeks the edition lists. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_competition_rounds` / `acbCompetitionRounds`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa. |
| `edition_id` | integer | Season id the round belongs to (START year - 1935). |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `round_id` | integer | Round id: global across seasons, not the round number (6017 = Liga 2026-27 round 3; 2600 = 2016-17 round 1) |
| `round_number` | integer | Round number within the phase |
| `subphase_id` | integer | Sub-phase id inside a phase (a playoff round or a cup round, e.g. 291, 292, 293); null in the regular season |
| `subphase_number` | integer | Sub-phase number; null in the regular season |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_competition_weeks` / `acbCompetitionWeeks`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa. |
| `edition_id` | integer | Season id the week belongs to (START year - 1935). |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `week_id` | integer | Week id: global across seasons (2989 = the week of 2026-10-10) |
| `description` | character | Spanish week label ('Semana 1'). |
| `start_date` | datetime | Monday the week starts (UTC midnight). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_current_roster` / `acbCurrentRoster`

| col_name | type | description |
|---|---|---|
| `club_id` | integer | Stable club id asked for (the body names no club). |
| `role` | character | player or staff (head coach and assistants). |
| `person_id` | integer | ACB license number of the person; a player's player_id elsewhere. |
| `person_name` | character | Display name as the site shows it. |
| `first_name` | character | First name(s); null when the API does not send it. |
| `last_name` | character | Last name(s); null when the API does not send it. |
| `shirt_number` | character | Shirt number as a string; null for staff. |
| `game_role` | character | Position or staff role in Spanish (Base, Escolta, Alero, Ala-pivot, Pivot; Entrenador, Segundo Entrenador). |
| `licensing` | character | License code (for example EUR, JFL, CRE); meaning unverified. |
| `age` | integer | Age in years as sent by the roster route. |
| `nationality` | character | Nationality as sent, a Spanish country name ('Serbia', 'EE.UU.'). |
| `nationality_iso` | character | ISO 3166-1 alpha-2 code of nationality, from the 31 observed names; null for an unseen name. |
| `height_cm` | integer | Height in centimeters (players only). |
| `is_license_active` | logical | True when the license is active in the current season. |
| `edition_id` | integer | Season id the person record was read for (START year - 1935). |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `temporary_roster` | logical | True while the roster is provisional. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_lead_stats` / `acbLeadStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `stat` | character | Statistic: best_score_run, max_difference, time_ahead or lead_changes. |
| `side` | character | Side the value belongs to: home or away. |
| `value` | character | Display value as sent: a count, or 'mm:ss' for time_ahead. |
| `bar_progress` | numeric | Length of the site's comparison bar (a drawing value, not a statistic). |
| `is_highlighted` | logical | True for the side whose bar the site highlights as the better value. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_lead_tracker` / `acbLeadTracker`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `quarter` | integer | Period: 1-4, 5+ overtime |
| `minute` | integer | Game clock left in the period, minutes part. |
| `second` | integer | Game clock left in the period, seconds part. |
| `clock_seconds` | integer | Game clock REMAINING in the period as whole seconds (minute x 60 + second; the clock counts down from 600, overtimes from 300). |
| `home_score` | integer | Home score at that moment. |
| `away_score` | integer | Away score at that moment. |
| `margin` | integer | Home score minus away score at that moment (positive = the home team leads). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_league_zones` / `acbLeagueZones`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `phase_id` | integer | Phase the statistics cover; null in the sample (read as all phases, unverified). |
| `zone` | character | Court zone (acb_codes.SHOT_ZONES): restricted_area, paint, mid_range_*, corner_three_*, wing_three_*, top_three. |
| `attempts` | integer | Field-goal attempts in the zone, league-wide. |
| `made` | integer | Field goals made in the zone, league-wide. |
| `points_scored` | integer | Points scored from the zone, league-wide. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_lineup` / `acbLineup`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `team_side` | character | Side of the game the team played: home or away (the feed lists the home team first). |
| `team_id` | integer | Season-team entry id: one club in one competition edition, NEW every season (Barca = 4467 in Liga 2026-27). Not the club: use club_id to follow a club across seasons. |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `lineup_order` | integer | 1-based position of the player in the team's list (the feed lists the starters first, then the bench). |
| `player_id` | integer | ACB license number of the player. |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `short_name` | character | Short display name ('T. Martin'). |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `play_time` | character | Time on court in the game as 'mm:ss'. |
| `seconds_played` | integer | Time on court in whole seconds (play_time parsed). |
| `is_playing` | logical | True while the player is on court (false once the game is over). |
| `points` | integer | Points scored in the game. |
| `rebounds` | integer | Total rebounds in the game. |
| `assists` | integer | Assists in the game. |
| `fouls` | integer | Personal fouls committed in the game. |
| `differential` | integer | Point differential while the player was on court (plus/minus). |
| `rating` | integer | ACB rating (valoracion) of the game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_match_advanced_stats` / `acbMatchAdvancedStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `team_side` | character | Side of the game the team played: home or away (the feed lists the home team first). |
| `team_id` | integer | Season-team entry id: one club in one competition edition, NEW every season (Barca = 4467 in Liga 2026-27). Not the club: use club_id to follow a club across seasons. |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `group` | character | Statistic group in snake_case (four_factors, game_rhythm, ball_handling, shooting, points, ratings, rebounds). |
| `stat` | character | Statistic in snake_case (efg_pct, orb_pct, tov_pct, f_tr = free-throw rate, possessions, pace, points_per_possession, ast_ratio, ..., net_rating, oer, der, trb_pct). |
| `match_value` | numeric | The statistic in this game (the API's partido). |
| `season_value` | numeric | The team's value over the season (the API's temporada). |
| `win_value` | numeric | The team's value in its wins (the API's win). |
| `loss_value` | numeric | The team's value in its losses (the API's loss). |
| `season_diff` | numeric | Game value minus season value (temporadaDiff). |
| `win_diff` | numeric | Game value minus the wins value (winDiff). |
| `loss_diff` | numeric | Game value minus the losses value (lossDiff). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_match_header` / `acbMatchHeader`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id. Legacy ids (seasons up to 2019-20) sit below about 20000 (12559 = 2005-06 final, 17718 = 2016-17 final); from 2020-21 they start at about 100000 (102920 in 2021-22, 105401 in 2026-27). One key space across competitions: the matchId param of every matchdata route. |
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa (x-competitions) |
| `start` | datetime | Tip-off, ISO 8601 UTC |
| `status` | character | Game state: FINALIZED once over; the live and scheduled values are unverified. |
| `is_on_half_time` | logical | At half time (live) |
| `time_left` | character | Period clock remaining as 'mm:ss' ('00:00' once the game is over). |
| `current_quarter` | integer | Current or last quarter (5+ = overtime; 0 for 2005-06 matches) |
| `home_score` | integer | Home points: the final score once the game is over, else the live score. |
| `away_score` | integer | Away points: the final score once the game is over, else the live score. |
| `home_bonus` | integer | Home team-foul bonus counter of the current period (unverified meaning). |
| `away_bonus` | integer | Away team-foul bonus counter of the current period (unverified meaning). |
| `home_team_id` | integer | Home season-team entry id (new every season). |
| `home_club_id` | integer | Home stable club id (2 = Barca, 9 = Real Madrid). |
| `home_team` | character | Team name that season (sponsor names change) |
| `home_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `away_team_id` | integer | Away season-team entry id (new every season). |
| `away_club_id` | integer | Away stable club id. |
| `away_team` | character | Team name that season (sponsor names change) |
| `away_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `edition_id` | integer | Season id (START year - 1935) read from the home team entry. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `has_overview` | logical | True when the site offers the overview panels (lead tracker, lineups, leaders) for the game. |
| `has_play_by_play` | logical | True when the site offers play-by-play (2016-17 onward). |
| `has_boxscore` | logical | True when the site offers a box score for the game. |
| `has_advanced` | logical | True when the site offers advanced statistics for the game. |
| `highlights_url` | character | Highlights video URL; null when none is published. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_match_leaders` / `acbMatchLeaders`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `team_side` | character | Side of the game the team played: home or away (the feed lists the home team first). |
| `team_id` | integer | Season-team entry id: one club in one competition edition, NEW every season (Barca = 4467 in Liga 2026-27). Not the club: use club_id to follow a club across seasons. |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `metric` | character | Leader category in snake_case (the API's key, e.g. rating, points, rebounds, assists). |
| `rank` | integer | Place in the category list, 1 = the leader, in the order the feed lists them. |
| `value` | numeric | The player's count in the category (points, rebounds, assists, rating). |
| `player_id` | integer | ACB license number: the person id everywhere. A player's box-score `player.id`, their play-by-play and shot `playerLicenseId` and the `playerLicenceId` / `playerLicense` request params hold the same number (all 24 players of match 105401 match). 20209407 = Edy Tavares. Older licenses start 2020..., recent ones 3000.... |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_matchlist` / `acbMatchlist`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id. Legacy ids (seasons up to 2019-20) sit below about 20000 (12559 = 2005-06 final, 17718 = 2016-17 final); from 2020-21 they start at about 100000 (102920 in 2021-22, 105401 in 2026-27). One key space across competitions: the matchId param of every matchdata route. |
| `round_type` | character | Phase code: LR = Liga Regular (regular season), PO = playoffs (a bundle value, not in the samples); null on every row of /Menu/competition-data and /TeamProfile/next-matches |
| `round_id` | integer | Round id: global across seasons, not the round number (6017 = Liga 2026-27 round 3; 2600 = 2016-17 round 1) |
| `round_number` | integer | Round number within the phase |
| `group_id` | integer | Group id in group-stage competitions |
| `subphase_id` | integer | Sub-phase id inside a phase (a playoff round or a cup round, e.g. 291, 292, 293); null in the regular season |
| `subphase_number` | integer | Sub-phase number |
| `week_id` | integer | Week id: global across seasons (2989 = the week of 2026-10-10) |
| `status` | character | Match state (x-match-statuses) |
| `is_on_half_time` | logical | At half time (live) |
| `current_quarter` | integer | Current or last quarter (0 before the match and in some finished rows) |
| `home_score` | integer | Home points (null before the match) |
| `away_score` | integer | Away points (null before the match) |
| `start` | datetime | Tip-off, ISO 8601 UTC |
| `home_wins` | integer | Home team's series wins before the game (playoff series only). |
| `home_losses` | integer | Home team's series losses before the game (playoff series only). |
| `away_wins` | integer | Away team's series wins before the game (playoff series only). |
| `away_losses` | integer | Away team's series losses before the game (playoff series only). |
| `home_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `home_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `home_team` | character | Team name that season (sponsor names change) |
| `home_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `away_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `away_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `away_team` | character | Team name that season (sponsor names change) |
| `away_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa (x-competitions) |
| `edition_id` | integer | Season id (`editionId`) = season START year - 1935 (91 = 2026-27, 81 = 2016-17, 70 = 2005-06, 48 = 1983-84, the first). The sdv season (END year) is editionId + 1936. Season lists also carry `seasonStartYear` / `seasonEndYear` |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `is_selected_local` | logical | Null in this list (set only in a club's game list). |
| `match_grouping` | character | How the list was grouped: round or week. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_next_matches` / `acbNextMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id. Legacy ids (seasons up to 2019-20) sit below about 20000 (12559 = 2005-06 final, 17718 = 2016-17 final); from 2020-21 they start at about 100000 (102920 in 2021-22, 105401 in 2026-27). One key space across competitions: the matchId param of every matchdata route. |
| `round_type` | character | Phase code: LR = Liga Regular (regular season), PO = playoffs (a bundle value, not in the samples); null on every row of /Menu/competition-data and /TeamProfile/next-matches |
| `round_id` | integer | Round id: global across seasons, not the round number (6017 = Liga 2026-27 round 3; 2600 = 2016-17 round 1) |
| `round_number` | integer | Round number within the phase |
| `group_id` | integer | Group id in group-stage competitions |
| `subphase_id` | integer | Sub-phase id inside a phase (a playoff round or a cup round, e.g. 291, 292, 293); null in the regular season |
| `subphase_number` | integer | Sub-phase number |
| `week_id` | integer | Week id: global across seasons (2989 = the week of 2026-10-10) |
| `status` | character | Match state (x-match-statuses) |
| `is_on_half_time` | logical | At half time (live) |
| `current_quarter` | integer | Current or last quarter (0 before the match and in some finished rows) |
| `home_score` | integer | Home points (null before the match) |
| `away_score` | integer | Away points (null before the match) |
| `start` | datetime | Tip-off, ISO 8601 UTC |
| `home_wins` | integer | Home team's wins so far |
| `home_losses` | integer | Home team's losses so far |
| `away_wins` | integer | Away team's wins so far |
| `away_losses` | integer | Away team's losses so far |
| `home_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `home_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `home_team` | character | Team name that season (sponsor names change) |
| `home_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `away_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `away_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `away_team` | character | Team name that season (sponsor names change) |
| `away_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa (x-competitions) |
| `edition_id` | integer | Season id (`editionId`) = season START year - 1935 (91 = 2026-27, 81 = 2016-17, 70 = 2005-06, 48 = 1983-84, the first). The sdv season (END year) is editionId + 1936. Season lists also carry `seasonStartYear` / `seasonEndYear` |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `is_selected_local` | logical | Not sent by this route (always null). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_pbp` / `acbPbp`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `play_index` | integer | 1-based position of the event in the feed (the feed's order key is not unique). |
| `order` | integer | Event order key, ascending through the game (10, 301, 401, ...); not contiguous and not unique (the starting five share one). |
| `quarter` | integer | Period of the event: 1-4 quarters, 5+ overtimes. |
| `minute` | integer | Game clock left in the period, minutes part (10 at tip-off; overtimes are 5 minutes). |
| `second` | integer | Game clock left in the period, seconds part. |
| `clock_seconds` | integer | Game clock REMAINING in the period as whole seconds (minute x 60 + second; the clock counts down from 600, overtimes from 300). |
| `play_type` | integer | Event code (acb_codes.PLAY_TYPES decodes it; 599 = starting lineup, one row per starter at 10:00). |
| `play_name` | character | Bundle name of play_type (acb_codes.PLAY_TYPES, e.g. TWO_POINTER_MADE); null for a code the table lacks. Code 600 is on no ACB list; MINUTE_MARKER is our name for it. |
| `play_tag` | integer | Turnover detail code on turnovers (acb_codes.PLAY_TAGS); null otherwise. |
| `turnover_type` | character | Name of the turnover detail play_tag (acb_codes.PLAY_TAGS, e.g. BAD_PASS); null when there is no tag, and on tag 27, which the ACB's list does not name (see acb_codes). |
| `is_home` | logical | True when the event belongs to the home team (the API's local); false for the away team and for neutral events. |
| `score_home` | integer | Home score after the event. |
| `score_away` | integer | Away score after the event. |
| `license_type` | integer | License class of the player (202 on every player event); meaning unverified; null on team and clock events. |
| `player_id` | integer | ACB license number of the player; null on team and clock events. |
| `player_name` | character | Player display name; null on team and clock events. |
| `shirt_number` | character | Shirt number as a string; null on starting-lineup rows and on team events. |
| `run_points` | integer | The acting player's running points AFTER this event (cumulative in the game). |
| `run_free_throws_made` | integer | The acting player's running free throws made AFTER this event (cumulative in the game). |
| `run_free_throws_attempted` | integer | The acting player's running free throws attempted AFTER this event (cumulative in the game). |
| `run_two_pointers_made` | integer | The acting player's running two pointers made AFTER this event (cumulative in the game). |
| `run_two_pointers_attempted` | integer | The acting player's running two pointers attempted AFTER this event (cumulative in the game). |
| `run_three_pointers_made` | integer | The acting player's running three pointers made AFTER this event (cumulative in the game). |
| `run_three_pointers_attempted` | integer | The acting player's running three pointers attempted AFTER this event (cumulative in the game). |
| `run_assists` | integer | The acting player's running assists AFTER this event (cumulative in the game). |
| `run_off_rebounds` | integer | The acting player's running off rebounds AFTER this event (cumulative in the game). |
| `run_def_rebounds` | integer | The acting player's running def rebounds AFTER this event (cumulative in the game). |
| `run_total_rebounds` | integer | The acting player's running total rebounds AFTER this event (cumulative in the game). |
| `run_steals` | integer | The acting player's running steals AFTER this event (cumulative in the game). |
| `run_turnovers` | integer | The acting player's running turnovers AFTER this event (cumulative in the game). |
| `run_blocks` | integer | The acting player's running blocks AFTER this event (cumulative in the game). |
| `run_personal_fouls` | integer | The acting player's running personal fouls AFTER this event (cumulative in the game). |
| `run_fouls_drawn` | integer | The acting player's running fouls drawn AFTER this event (cumulative in the game). |
| `series_wins` | integer | Home team's series wins, on the END_OF_GAME event of a 2016-17 playoff game only. |
| `series_losses` | integer | Home team's series losses, on the same event. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_period_scores` / `acbPeriodScores`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `quarter` | integer | Period number: 1-4 quarters, 5+ overtimes (a finished game lists every period played). |
| `home_score` | integer | Points the home team scored IN this period (not cumulative). |
| `away_score` | integer | Points the away team scored IN this period (not cumulative). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_player_advanced_stats` / `acbPlayerAdvancedStats`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `player_id` | integer | ACB license number: the person id everywhere (box score, play-by-play, shots, rosters, the player routes). Taken from the request when the body does not name the player. |
| `group` | character | Statistic group in snake_case (four_factors, game_rhythm, ball_handling, shooting, points, ratings, rebounds). |
| `stat` | character | Statistic in snake_case (efg_pct, ts_pct, ast_pct, usage-style ratios, pace ...). |
| `match_value` | numeric | The statistic in this game (the API's partido). |
| `season_value` | numeric | The player's value over the season (temporada). |
| `win_value` | numeric | The player's value in their team's wins. |
| `loss_value` | numeric | The player's value in their team's losses. |
| `season_diff` | numeric | Game value minus season value (temporadaDiff). |
| `win_diff` | numeric | Game value minus the wins value (winDiff). |
| `loss_diff` | numeric | Game value minus the losses value (lossDiff). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_player_box` / `acbPlayerBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `team_side` | character | Side of the game the team played: home or away (the feed lists the home team first). |
| `team_id` | integer | Season-team entry id: one club in one competition edition, NEW every season (Barca = 4467 in Liga 2026-27). Not the club: use club_id to follow a club across seasons. |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `quarter` | integer | Period of the row: 0 = the whole game, 1-4 quarters, 5+ overtimes. |
| `player_id` | integer | ACB license number: the person id everywhere. A player's box-score `player.id`, their play-by-play and shot `playerLicenseId` and the `playerLicenceId` / `playerLicense` request params hold the same number (all 24 players of match 105401 match). 20209407 = Edy Tavares. Older licenses start 2020..., recent ones 3000.... |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |
| `on_court` | logical | True while the player is on court (false once the game is over). |
| `play_time` | character | Time on court as 'mm:ss' in the row's period. |
| `seconds_played` | integer | Time on court in whole seconds (play_time parsed). |
| `is_starter` | logical | True when the player started the game (the API's isStarted). |
| `points` | integer | Points (player box-score row) |
| `free_throws_made` | integer | Free throws the player made in the row's period (a count; quarter 0 is the whole game). |
| `free_throws_attempted` | integer | Free throws the player attempted in the row's period (a count; quarter 0 is the whole game). |
| `two_pointers_made` | integer | Two-point field goals made |
| `two_pointers_attempted` | integer | Two-point field goals attempted |
| `three_pointers_made` | integer | Three-point field goals made |
| `three_pointers_attempted` | integer | Three-point field goals attempted |
| `assists` | integer | Assists (player box-score row) |
| `off_rebounds` | integer | Offensive rebounds |
| `def_rebounds` | integer | Defensive rebounds |
| `total_rebounds` | integer | Total rebounds (player box-score row) |
| `steals` | integer | Steals (player box-score row) |
| `turnovers` | integer | Turnovers (player box-score row) |
| `blocks` | integer | Shots blocked (by this player or team) |
| `received_blocks` | integer | Own shots blocked by an opponent |
| `dunks` | integer | Dunks (player box-score row) |
| `personal_fouls` | integer | Fouls committed |
| `fouls_drawn` | integer | Fouls received (player box-score row) |
| `plus_minus` | integer | Point differential while on court (+/-) |
| `rating` | integer | Valoracion: ACB's efficiency rating (PIR) = points + rebounds + assists + steals + blocks + fouls received - missed field goals - missed free throws - turnovers - shots blocked by an opponent - fouls committed |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_player_data` / `acbPlayerData`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ACB license number of the player. |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |
| `is_license_active` | logical | True when the license is active in the current season. |
| `licensing` | character | License code (for example EUR, JFL); meaning unverified. |
| `birth_date` | date | Birth date (the API sends DD-MM-YYYY). |
| `birth_place` | character | Birth place (town or city) as sent. |
| `birth_country` | character | Birth country as sent, a Spanish name. |
| `birth_country_iso` | character | ISO 3166-1 alpha-2 code of the birth country; null for an unseen name. |
| `nationality` | character | Nationality as sent, a Spanish country name. |
| `nationality_iso` | character | ISO 3166-1 alpha-2 code of nationality; null for an unseen name. |
| `height_m` | numeric | Height in meters (the API sends '2,20', a decimal comma). |
| `player_number` | integer | Current shirt number (integer). |
| `team_id` | integer | Current team's season-team entry id. |
| `club_id` | integer | Current team's stable club id. |
| `team` | character | Current team name for the edition. |
| `team_abbr` | character | Current team abbreviation. |
| `edition_id` | integer | Season id the player record was read for (START year - 1935). |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `instagram` | character | Instagram handle; null when none. |
| `twitter` | character | X / Twitter handle; null when none. |
| `facebook` | character | Facebook handle; null when none. |
| `youtube` | character | YouTube handle; null when none. |
| `tiktok` | character | TikTok handle; null when none. |
| `pronunciation_url` | character | URL of an audio clip of the name; null when none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_player_matches` / `acbPlayerMatches`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ACB license number asked for. |
| `match_id` | integer | ACB match id of the game. |
| `round_type` | character | Phase code of the game (LR regular season, PO playoff). |
| `round_number` | integer | Round number within the phase. |
| `date` | datetime | Tip-off instant (UTC). |
| `home_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `home_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `home_team` | character | Team name that season (sponsor names change) |
| `home_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `away_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `away_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `away_team` | character | Team name that season (sponsor names change) |
| `away_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `edition_id` | integer | Season id read from the home team entry (START year - 1935). |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `is_selected_local` | logical | True when the player's team played at home. |
| `has_won` | logical | True when the player's team won the game. |
| `play_time` | character | Time on court as 'mm:ss'. |
| `seconds_played` | integer | Time on court in whole seconds (play_time parsed). |
| `points` | integer | Points (player game-log row) |
| `three_pointers_made` | integer | Three-point field goals made |
| `three_pointers_attempted` | integer | Three-point field goals attempted |
| `three_pointers_percentage` | numeric | Three-point percentage, 0-100 with one decimal; 0 when there was no attempt |
| `two_pointers_made` | integer | Two-point field goals made |
| `two_pointers_attempted` | integer | Two-point field goals attempted |
| `two_pointers_percentage` | numeric | Two-point percentage, 0-100 with one decimal; 0 when there was no attempt |
| `free_throws_made` | integer | Free throws the player made in that match (a count, not a season total). |
| `free_throws_attempted` | integer | Free throws the player attempted in that match (a count, not a season total). |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 with one decimal; 0 when there was no attempt |
| `rebounds` | integer | Total rebounds in the game. |
| `offensive_rebounds` | integer | Offensive rebounds the player took in that match (a count; part of the total rebounds). |
| `defensive_rebounds` | integer | Defensive rebounds the player took in that match (a count; part of the total rebounds). |
| `assists` | integer | Assists (player game-log row) |
| `steals` | integer | Steals (player game-log row) |
| `turnovers` | integer | Turnovers (player game-log row) |
| `blocks` | integer | Shots blocked (player game-log row) |
| `shots_rejected` | integer | Shots of the player that were blocked. |
| `dunks` | integer | Dunks (player game-log row) |
| `personal_fouls` | integer | Fouls committed |
| `fouls_received` | integer | Fouls drawn by the player in the game. |
| `rating` | integer | ACB rating (valoracion) of the game. |
| `plus_minus` | integer | Point differential while on court (+/-) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_player_stats` / `acbPlayerStats`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ACB license number asked for (the body names the player only in the totals block). |
| `team_id` | integer | Season-team entry the row covers (the API's teamEditionId). |
| `competition_id` | integer | Competition of the row. |
| `edition_id` | integer | Season id of the row (START year - 1935). |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `edition_year` | character | Season label as sent ('2026-2027'). |
| `club_id` | integer | Stable club id of the team. |
| `team` | character | Team name that season. |
| `team_abbr` | character | Team abbreviation that season. |
| `total_num_games` | integer | Season total of games played. |
| `total_time_played` | integer | Season total of time on court in seconds. |
| `total_starter` | integer | Season total of games started. |
| `total_points` | integer | Season total of points. |
| `total_max_points` | integer | Season total of most points in a single game. |
| `total_three_pointers_made` | integer | Season total of three-point field goals made. |
| `total_three_pointers_attempted` | integer | Season total of three-point field goals attempted. |
| `total_three_pointers_percentage` | numeric | Season total of three-point percentage (0-100). |
| `total_two_pointers_made` | integer | Season total of two-point field goals made. |
| `total_two_pointers_attempted` | integer | Season total of two-point field goals attempted. |
| `total_two_pointers_percentage` | numeric | Season total of two-point percentage (0-100). |
| `total_free_throws_made` | integer | Season total of free throws made. |
| `total_free_throws_attempted` | integer | Season total of free throws attempted. |
| `total_free_throws_percentage` | numeric | Season total of free-throw percentage (0-100). |
| `total_rebounds` | integer | Season total of total rebounds. |
| `total_offensive_rebounds` | integer | Season total of offensive rebounds. |
| `total_defensive_rebounds` | integer | Season total of defensive rebounds. |
| `total_assists` | integer | Season total of assists. |
| `total_steals` | integer | Season total of steals. |
| `total_turnovers` | integer | Season total of turnovers. |
| `total_blocks` | integer | Season total of blocks made. |
| `total_shots_rejected` | integer | Season total of own shots blocked. |
| `total_dunks` | integer | Season total of dunks. |
| `total_personal_fouls` | integer | Season total of personal fouls committed. |
| `total_fouls_received` | integer | Season total of fouls drawn. |
| `total_rating` | integer | Season total of ACB rating (valoracion). |
| `total_plus_minus` | integer | Season total of plus/minus. |
| `total_wins` | integer | Season total of team wins in the counted games (meaning unverified). |
| `total_losses` | integer | Season total of team losses in the counted games (meaning unverified). |
| `avg_num_games` | numeric | Per-game average of games played. |
| `avg_time_played` | numeric | Per-game average of time on court in seconds. |
| `avg_starter` | numeric | Per-game average of games started. |
| `avg_points` | numeric | Per-game average of points. |
| `avg_max_points` | numeric | Per-game average of most points in a single game. |
| `avg_three_pointers_made` | numeric | Per-game average of three-point field goals made. |
| `avg_three_pointers_attempted` | numeric | Per-game average of three-point field goals attempted. |
| `avg_three_pointers_percentage` | numeric | Per-game average of three-point percentage (0-100). |
| `avg_two_pointers_made` | numeric | Per-game average of two-point field goals made. |
| `avg_two_pointers_attempted` | numeric | Per-game average of two-point field goals attempted. |
| `avg_two_pointers_percentage` | numeric | Per-game average of two-point percentage (0-100). |
| `avg_free_throws_made` | numeric | Per-game average of free throws made. |
| `avg_free_throws_attempted` | numeric | Per-game average of free throws attempted. |
| `avg_free_throws_percentage` | numeric | Per-game average of free-throw percentage (0-100). |
| `avg_rebounds` | numeric | Per-game average of total rebounds. |
| `avg_offensive_rebounds` | numeric | Per-game average of offensive rebounds. |
| `avg_defensive_rebounds` | numeric | Per-game average of defensive rebounds. |
| `avg_assists` | numeric | Per-game average of assists. |
| `avg_steals` | numeric | Per-game average of steals. |
| `avg_turnovers` | numeric | Per-game average of turnovers. |
| `avg_blocks` | numeric | Per-game average of blocks made. |
| `avg_shots_rejected` | numeric | Per-game average of own shots blocked. |
| `avg_dunks` | numeric | Per-game average of dunks. |
| `avg_personal_fouls` | numeric | Per-game average of personal fouls committed. |
| `avg_fouls_received` | numeric | Per-game average of fouls drawn. |
| `avg_rating` | numeric | Per-game average of ACB rating (valoracion). |
| `avg_plus_minus` | numeric | Per-game average of plus/minus. |
| `avg_wins` | numeric | Per-game average of team wins in the counted games (meaning unverified). |
| `avg_losses` | numeric | Per-game average of team losses in the counted games (meaning unverified). |
| `per40_num_games` | numeric | Per-40-minute rate of games played. |
| `per40_time_played` | numeric | Always null: the per-40 block carries no time played. |
| `per40_starter` | numeric | Per-40-minute rate of games started. |
| `per40_points` | numeric | Per-40-minute rate of points. |
| `per40_max_points` | numeric | Per-40-minute rate of most points in a single game. |
| `per40_three_pointers_made` | numeric | Per-40-minute rate of three-point field goals made. |
| `per40_three_pointers_attempted` | numeric | Per-40-minute rate of three-point field goals attempted. |
| `per40_three_pointers_percentage` | numeric | Per-40-minute rate of three-point percentage (0-100). |
| `per40_two_pointers_made` | numeric | Per-40-minute rate of two-point field goals made. |
| `per40_two_pointers_attempted` | numeric | Per-40-minute rate of two-point field goals attempted. |
| `per40_two_pointers_percentage` | numeric | Per-40-minute rate of two-point percentage (0-100). |
| `per40_free_throws_made` | numeric | Per-40-minute rate of free throws made. |
| `per40_free_throws_attempted` | numeric | Per-40-minute rate of free throws attempted. |
| `per40_free_throws_percentage` | numeric | Per-40-minute rate of free-throw percentage (0-100). |
| `per40_rebounds` | numeric | Per-40-minute rate of total rebounds. |
| `per40_offensive_rebounds` | numeric | Per-40-minute rate of offensive rebounds. |
| `per40_defensive_rebounds` | numeric | Per-40-minute rate of defensive rebounds. |
| `per40_assists` | numeric | Per-40-minute rate of assists. |
| `per40_steals` | numeric | Per-40-minute rate of steals. |
| `per40_turnovers` | numeric | Per-40-minute rate of turnovers. |
| `per40_blocks` | numeric | Per-40-minute rate of blocks made. |
| `per40_shots_rejected` | numeric | Per-40-minute rate of own shots blocked. |
| `per40_dunks` | numeric | Per-40-minute rate of dunks. |
| `per40_personal_fouls` | numeric | Per-40-minute rate of personal fouls committed. |
| `per40_fouls_received` | numeric | Per-40-minute rate of fouls drawn. |
| `per40_rating` | numeric | Per-40-minute rate of ACB rating (valoracion). |
| `per40_plus_minus` | numeric | Per-40-minute rate of plus/minus. |
| `per40_wins` | numeric | Per-40-minute rate of team wins in the counted games (meaning unverified). |
| `per40_losses` | numeric | Per-40-minute rate of team losses in the counted games (meaning unverified). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_player_totals` / `acbPlayerTotals`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | ACB license number of the player. |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |
| `total_num_games` | integer | Season total of games played. |
| `total_time_played` | integer | Season total of time on court in seconds. |
| `total_starter` | integer | Season total of games started. |
| `total_points` | integer | Season total of points. |
| `total_max_points` | integer | Season total of most points in a single game. |
| `total_three_pointers_made` | integer | Season total of three-point field goals made. |
| `total_three_pointers_attempted` | integer | Season total of three-point field goals attempted. |
| `total_three_pointers_percentage` | numeric | Season total of three-point percentage (0-100). |
| `total_two_pointers_made` | integer | Season total of two-point field goals made. |
| `total_two_pointers_attempted` | integer | Season total of two-point field goals attempted. |
| `total_two_pointers_percentage` | numeric | Season total of two-point percentage (0-100). |
| `total_free_throws_made` | integer | Season total of free throws made. |
| `total_free_throws_attempted` | integer | Season total of free throws attempted. |
| `total_free_throws_percentage` | numeric | Season total of free-throw percentage (0-100). |
| `total_rebounds` | integer | Season total of total rebounds. |
| `total_offensive_rebounds` | integer | Season total of offensive rebounds. |
| `total_defensive_rebounds` | integer | Season total of defensive rebounds. |
| `total_assists` | integer | Season total of assists. |
| `total_steals` | integer | Season total of steals. |
| `total_turnovers` | integer | Season total of turnovers. |
| `total_blocks` | integer | Season total of blocks made. |
| `total_shots_rejected` | integer | Season total of own shots blocked. |
| `total_dunks` | integer | Season total of dunks. |
| `total_personal_fouls` | integer | Season total of personal fouls committed. |
| `total_fouls_received` | integer | Season total of fouls drawn. |
| `total_rating` | integer | Season total of ACB rating (valoracion). |
| `total_plus_minus` | integer | Season total of plus/minus. |
| `total_wins` | integer | Season total of team wins in the counted games (meaning unverified). |
| `total_losses` | integer | Season total of team losses in the counted games (meaning unverified). |
| `avg_num_games` | numeric | Per-game average of games played. |
| `avg_time_played` | numeric | Per-game average of time on court in seconds. |
| `avg_starter` | numeric | Per-game average of games started. |
| `avg_points` | numeric | Per-game average of points. |
| `avg_max_points` | numeric | Per-game average of most points in a single game. |
| `avg_three_pointers_made` | numeric | Per-game average of three-point field goals made. |
| `avg_three_pointers_attempted` | numeric | Per-game average of three-point field goals attempted. |
| `avg_three_pointers_percentage` | numeric | Per-game average of three-point percentage (0-100). |
| `avg_two_pointers_made` | numeric | Per-game average of two-point field goals made. |
| `avg_two_pointers_attempted` | numeric | Per-game average of two-point field goals attempted. |
| `avg_two_pointers_percentage` | numeric | Per-game average of two-point percentage (0-100). |
| `avg_free_throws_made` | numeric | Per-game average of free throws made. |
| `avg_free_throws_attempted` | numeric | Per-game average of free throws attempted. |
| `avg_free_throws_percentage` | numeric | Per-game average of free-throw percentage (0-100). |
| `avg_rebounds` | numeric | Per-game average of total rebounds. |
| `avg_offensive_rebounds` | numeric | Per-game average of offensive rebounds. |
| `avg_defensive_rebounds` | numeric | Per-game average of defensive rebounds. |
| `avg_assists` | numeric | Per-game average of assists. |
| `avg_steals` | numeric | Per-game average of steals. |
| `avg_turnovers` | numeric | Per-game average of turnovers. |
| `avg_blocks` | numeric | Per-game average of blocks made. |
| `avg_shots_rejected` | numeric | Per-game average of own shots blocked. |
| `avg_dunks` | numeric | Per-game average of dunks. |
| `avg_personal_fouls` | numeric | Per-game average of personal fouls committed. |
| `avg_fouls_received` | numeric | Per-game average of fouls drawn. |
| `avg_rating` | numeric | Per-game average of ACB rating (valoracion). |
| `avg_plus_minus` | numeric | Per-game average of plus/minus. |
| `avg_wins` | numeric | Per-game average of team wins in the counted games (meaning unverified). |
| `avg_losses` | numeric | Per-game average of team losses in the counted games (meaning unverified). |
| `per40_num_games` | numeric | Per-40-minute rate of games played. |
| `per40_time_played` | numeric | Always null: the per-40 block carries no time played. |
| `per40_starter` | numeric | Per-40-minute rate of games started. |
| `per40_points` | numeric | Per-40-minute rate of points. |
| `per40_max_points` | numeric | Per-40-minute rate of most points in a single game. |
| `per40_three_pointers_made` | numeric | Per-40-minute rate of three-point field goals made. |
| `per40_three_pointers_attempted` | numeric | Per-40-minute rate of three-point field goals attempted. |
| `per40_three_pointers_percentage` | numeric | Per-40-minute rate of three-point percentage (0-100). |
| `per40_two_pointers_made` | numeric | Per-40-minute rate of two-point field goals made. |
| `per40_two_pointers_attempted` | numeric | Per-40-minute rate of two-point field goals attempted. |
| `per40_two_pointers_percentage` | numeric | Per-40-minute rate of two-point percentage (0-100). |
| `per40_free_throws_made` | numeric | Per-40-minute rate of free throws made. |
| `per40_free_throws_attempted` | numeric | Per-40-minute rate of free throws attempted. |
| `per40_free_throws_percentage` | numeric | Per-40-minute rate of free-throw percentage (0-100). |
| `per40_rebounds` | numeric | Per-40-minute rate of total rebounds. |
| `per40_offensive_rebounds` | numeric | Per-40-minute rate of offensive rebounds. |
| `per40_defensive_rebounds` | numeric | Per-40-minute rate of defensive rebounds. |
| `per40_assists` | numeric | Per-40-minute rate of assists. |
| `per40_steals` | numeric | Per-40-minute rate of steals. |
| `per40_turnovers` | numeric | Per-40-minute rate of turnovers. |
| `per40_blocks` | numeric | Per-40-minute rate of blocks made. |
| `per40_shots_rejected` | numeric | Per-40-minute rate of own shots blocked. |
| `per40_dunks` | numeric | Per-40-minute rate of dunks. |
| `per40_personal_fouls` | numeric | Per-40-minute rate of personal fouls committed. |
| `per40_fouls_received` | numeric | Per-40-minute rate of fouls drawn. |
| `per40_rating` | numeric | Per-40-minute rate of ACB rating (valoracion). |
| `per40_plus_minus` | numeric | Per-40-minute rate of plus/minus. |
| `per40_wins` | numeric | Per-40-minute rate of team wins in the counted games (meaning unverified). |
| `per40_losses` | numeric | Per-40-minute rate of team losses in the counted games (meaning unverified). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_quickfacts` / `acbQuickfacts`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `team_side` | character | Side of the game the team played: home or away (the feed lists the home team first). |
| `team_id` | integer | Season-team entry id (new every season). |
| `club_id` | integer | Stable club id (2 = Barca, 9 = Real Madrid). |
| `team` | character | Team name for the season. |
| `team_abbr` | character | Three-letter team abbreviation. |
| `edition_id` | integer | Season id (START year - 1935). |
| `season` | integer | Season END year (edition_id + 1936). |
| `standing` | integer | League position before the game. |
| `wins` | integer | Wins before the game. |
| `losses` | integer | Losses before the game (the API's currentLoses). |
| `last_results` | character | Recent results joined with '; ' (WIN / LOSS), in the order the API sends them. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_round_matches` / `acbRoundMatches`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `round_id` | integer | Global round id (6017 = Liga 2026-27 round 3); not the round number. |
| `round_number` | integer | Round number within the phase, looked up from the body's round list. |
| `subphase_id` | integer | Sub-phase id of the round (playoff stages); null in the regular season. |
| `subphase_number` | integer | Sub-phase number of the round; null in the regular season. |
| `week_id` | integer | Week selected in the request (the API's selectedFilters.week); null when none. |
| `match_id` | integer | Match id. Legacy ids (seasons up to 2019-20) sit below about 20000 (12559 = 2005-06 final, 17718 = 2016-17 final); from 2020-21 they start at about 100000 (102920 in 2021-22, 105401 in 2026-27). One key space across competitions: the matchId param of every matchdata route. |
| `home_team_id` | integer | Home season-team entry id (new every season; joins the body's team list). |
| `away_team_id` | integer | Away season-team entry id (new every season; joins the body's team list). |
| `home_score` | integer | Home points (null before the match) |
| `away_score` | integer | Away points (null before the match) |
| `start` | datetime | Tip-off, ISO 8601 UTC |
| `status` | character | Match state (x-match-statuses) |
| `is_on_half_time` | logical | At half time (live) |
| `current_quarter` | integer | Current or last quarter (5+ = overtime); not reliable after the match (1 in the 2017 series rows) |
| `home_club_id` | integer | Stable club id of the home team (looked up in the body's team list). |
| `home_team` | character | Home team name for the season (looked up in the body's team list). |
| `home_team_abbr` | character | Home team three-letter abbreviation (looked up in the body's team list). |
| `away_club_id` | integer | Stable club id of the away team (looked up in the body's team list). |
| `away_team` | character | Away team name for the season (looked up in the body's team list). |
| `away_team_abbr` | character | Away team three-letter abbreviation (looked up in the body's team list). |
| `ticketing_link` | character | Ticket shop URL; null when none. |
| `broadcasters` | character | Broadcast channel names of the game joined with '; ' (the first is the primary). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_search` / `acbSearch`

| col_name | type | description |
|---|---|---|
| `kind` | character | player, team or coach. |
| `person_id` | integer | ACB license number (players, coaches) or the team entry id (teams). |
| `name` | character | Display name (nickname) of a player or coach; the team name of a team. |
| `short_name` | character | Short display name ('T. Martin'). |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |
| `is_license_active` | logical | The license is active in the current season |
| `club_id` | integer | Stable club id of a team hit; null for players. |
| `edition_id` | integer | Season id of the record; null in search results. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_season_leaders` / `acbSeasonLeaders`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `team_side` | character | Side of the game the team played: home or away (the feed lists the home team first). |
| `team_id` | integer | Season-team entry id: one club in one competition edition, NEW every season (Barca = 4467 in Liga 2026-27). Not the club: use club_id to follow a club across seasons. |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `metric` | character | Leader category in snake_case (the API's key, e.g. rating, points, rebounds, assists). |
| `rank` | integer | Place in the category list, 1 = the leader, in the order the feed lists them. |
| `value` | numeric | The player's season value in the category before this game (a total or an average depending on the category). |
| `player_id` | integer | ACB license number: the person id everywhere. A player's box-score `player.id`, their play-by-play and shot `playerLicenseId` and the `playerLicenceId` / `playerLicense` request params hold the same number (all 24 players of match 105401 match). 20209407 = Edy Tavares. Older licenses start 2020..., recent ones 3000.... |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_serie` / `acbSerie`

| col_name | type | description |
|---|---|---|
| `requested_match_id` | integer | The match asked for (any game of the series); every row of the series repeats it. |
| `phase_id` | integer | Phase id of the series (111 = Play Off Titulo). |
| `subphase_id` | integer | Sub-phase id of the series (the playoff stage). |
| `series_home_team_id` | integer | Season-team entry of the series' home-court team (new every season). |
| `series_home_club_id` | integer | Stable club id of the series' home-court team. |
| `series_away_team_id` | integer | Season-team entry of the other team of the series. |
| `series_away_club_id` | integer | Stable club id of the other team of the series. |
| `series_home_wins` | integer | Games won by the home-court team in the series (the API's homeScore). |
| `series_away_wins` | integer | Games won by the other team in the series (the API's awayScore). |
| `series_finished` | logical | True once the series is decided. |
| `best_of` | integer | Series length (best of N) as sent; 0 in the 2016-17 final sample, so read 0 as unknown. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `match_id` | integer | ACB match id of this game of the series. |
| `home_team_id` | integer | Home season-team entry of THIS game (the series' home-court team is series_home_team_id). |
| `away_team_id` | integer | Away season-team entry of THIS game. |
| `home_score` | integer | Home points of this game. |
| `away_score` | integer | Away points of this game. |
| `start` | datetime | Tip-off instant (UTC). |
| `status` | character | Game state: FINALIZED once over. |
| `is_on_half_time` | logical | True during the half-time break of a live game. |
| `current_quarter` | integer | Current or last period of the game (4 for a finished regulation game). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_shots` / `acbShots`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `shot_id` | integer | Event id of the attempt within one match; joins nothing outside this body. |
| `pos_x` | integer | Court x as sent. mm system: millimeters from the attacked basket towards midcourt (never negative; 0 for free throws and dunks); grid system: 0-100 percent of the court length, not mirrored. |
| `pos_y` | integer | Court y as sent. mm system: millimeters across the court (sidelines at -7500 and +7500, negative = the shooter's left); grid system: 0-100 percent of the width (which sideline is 0 is unverified). Free throws are (0, 0). |
| `coord_system` | character | Shot coordinate system, told by the match id: mm = millimeters from the attacked basket (match ids from 2020-21), grid = 0-100 percent of the full court (up to 2019-20). Null when the match id is unknown. |
| `x_basket_m` | numeric | Shot x in meters from the center of the attacked basket towards midcourt, when coord_system is mm and the attempt is a field goal; null otherwise. Units and origin are inferred by the refs (arc and sideline fit), not documented by ACB. |
| `y_basket_m` | numeric | Shot y in meters across the court from the basket line, negative = the shooter's left, when coord_system is mm and the attempt is a field goal; null otherwise (inferred by the refs, not documented by ACB). |
| `quarter` | integer | Period of the attempt: 1-4 quarters, 5+ overtimes. |
| `minute` | integer | Game clock left in the period, minutes |
| `second` | integer | Game clock left in the period, seconds part |
| `clock_seconds` | integer | Game clock REMAINING in the period as whole seconds (minute x 60 + second; the clock counts down from 600, overtimes from 300). |
| `play_type` | integer | Event code (92 free throw made, 93 two made, 94 three made, 96 free throw missed, 97 two missed, 98 three missed, 100 dunk, 533 dunk missed). |
| `play_name` | character | Bundle name of play_type (acb_codes.PLAY_TYPES, e.g. TWO_POINTER_MADE); null for a code the table lacks. Code 600 is on no ACB list; MINUTE_MARKER is our name for it. |
| `is_home` | logical | True when the shooter's team is the home team (the API's local). |
| `score_home` | integer | Home score after the attempt. |
| `score_away` | integer | Away score after the attempt. |
| `player_id` | integer | ACB license number of the shooter. |
| `player_name` | character | Shooter's short name from the game's shooter list (e.g. 'T. Martin'). |
| `shirt_number` | character | Shooter's shirt number as a string, from the game's shooter list. |
| `zone` | character | Shot zone (acb_codes.SHOT_ZONES: restricted_area, paint, mid_range_*, corner_three_*, wing_three_*, top_three); null on free throws; legacy zones (up to 2019-20) are unreliable. |
| `made` | logical | True when the shot went in; null on some free throws. |
| `points` | integer | Points the attempt scored (2 or 3 on made field goals); null on free throws and misses. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_standings` / `acbStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `round_id` | integer | Round the table is as of (the selected round). |
| `total_rounds` | integer | Rounds in the phase. |
| `team_id` | integer | Season-team entry id (new every season). |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `position` | integer | Table position (standings row) |
| `position_trend` | integer | Change in position since the previous round: positive = up (meaning of the sign unverified). |
| `played` | integer | Games played (standings row) |
| `wins` | integer | Wins (standings row) |
| `losses` | integer | Losses (the key is misspelt by the API) |
| `win_pct` | numeric | Win percentage, 0-100. |
| `points_for` | integer | Points scored (standings row) |
| `points_against` | integer | Points allowed (standings row) |
| `plus_minus` | integer | Point differential (points for minus points against). |
| `home_wins` | integer | Wins at home (the API's localBalanceWins). |
| `home_losses` | integer | Losses at home. |
| `away_wins` | integer | Wins away from home (the API's awayBalanceWins). |
| `away_losses` | integer | Losses away from home (the API's awayBalanceLosses). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_standings_rounds` / `acbStandingsRounds`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `team_id` | integer | Season-team entry id: one club in one competition edition, NEW every season (Barca = 4467 in Liga 2026-27). Not the club: use club_id to follow a club across seasons. |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `round_id` | integer | Global round id of the standing. |
| `round_number` | integer | Round number within the phase |
| `subphase_id` | integer | Sub-phase id inside a phase (a playoff round or a cup round, e.g. 291, 292, 293); null in the regular season |
| `subphase_number` | integer | Sub-phase number; null in the regular season |
| `position` | integer | The team's league position after this round. |
| `match_id` | integer | The team's game in this round. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_team_box` / `acbTeamBox`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `team_side` | character | Side of the game the team played: home or away (the feed lists the home team first). |
| `team_id` | integer | Season-team entry id: one club in one competition edition, NEW every season (Barca = 4467 in Liga 2026-27). Not the club: use club_id to follow a club across seasons. |
| `club_id` | integer | Stable ACB club id (2 = Barca, 9 = Real Madrid, 13 = Valencia Basket): the same across seasons and sponsor names, and the club_id request argument. |
| `team` | character | Team name as registered for that season (sponsor names change; the club id does not). |
| `team_abbr` | character | Three-letter team abbreviation (BAR, RMB, VBC). |
| `quarter` | integer | Period: 0 = the whole game, 1-4 the quarters, 5+ overtimes (games before about 2010 carry only 0). |
| `scope` | character | total = everything the team did (its players plus the team's own events); team = the part credited to the team itself rather than a player (team rebounds, team turnovers). |
| `points` | integer | Points, team total (players + team) |
| `free_throws_made` | integer | Free throws made, team total (players + team) |
| `free_throws_attempted` | integer | Free throws attempted, team total (players + team) |
| `two_pointers_made` | integer | Two-point field goals made, team total (players + team) |
| `two_pointers_attempted` | integer | Two-point field goals attempted, team total (players + team) |
| `three_pointers_made` | integer | Three-point field goals made, team total (players + team) |
| `three_pointers_attempted` | integer | Three-point field goals attempted, team total (players + team) |
| `assists` | integer | Assists, team total (players + team) |
| `off_rebounds` | integer | Offensive rebounds, team total (players + team) |
| `def_rebounds` | integer | Defensive rebounds, team total (players + team) |
| `total_rebounds` | integer | Total rebounds, team total (players + team) |
| `steals` | integer | Steals, team total (players + team) |
| `turnovers` | integer | Turnovers, team total (players + team) |
| `blocks` | integer | Shots blocked (by this player or team), team total (players + team) |
| `received_blocks` | integer | Own shots blocked by an opponent, team total (players + team) |
| `dunks` | integer | Dunks, team total (players + team) |
| `personal_fouls` | integer | Fouls committed, team total (players + team) |
| `fouls_drawn` | integer | Fouls received, team total (players + team) |
| `plus_minus` | integer | Point differential while on court (+/-), team total (players + team) |
| `rating` | integer | Valoracion: ACB's efficiency rating (PIR) = points + rebounds + assists + steals + blocks + fouls received - missed field goals - missed free throws - turnovers - shots blocked by an opponent - fouls committed, team total (players + team) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_team_comparison` / `acbTeamComparison`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | ACB match id (one global sequence for every competition; legacy ids are below about 20000 up to 2019-20, ids from 2020-21 start around 100000). Taken from the request when the body does not name the game. |
| `quarter` | integer | Period of the bar: 0 = the whole game, 1-4 quarters. |
| `stat` | character | Compared statistic (free_throws, two_pointers, three_pointers, field_goals, rebounds, assists, steals, turnovers, personal_fouls, time_outs, points_off_turnover, paint_points, second_chance_points, fast_break_points, bench_points ...). |
| `home_value` | numeric | Home value of the bar: a percentage 0-100 for the shooting statistics (the API's '79,17%' decimal comma parsed), a count otherwise. |
| `away_value` | numeric | Away value of the bar, same units as home_value. |
| `home_made` | integer | Home shots made, from the 'made/attempted' subtitle; null for the non-shooting statistics. |
| `home_attempted` | integer | Home shots attempted, from the subtitle; null for the non-shooting statistics. |
| `away_made` | integer | Away shots made, from the subtitle; null for the non-shooting statistics. |
| `away_attempted` | integer | Away shots attempted, from the subtitle; null for the non-shooting statistics. |
| `home_is_highlighted` | logical | True when the site highlights the home bar as the better value. |
| `away_is_highlighted` | logical | True when the site highlights the away bar as the better value. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_team_leaders` / `acbTeamLeaders`

| col_name | type | description |
|---|---|---|
| `club_id` | integer | Stable club id asked for. |
| `competition_id` | integer | Competition of the selected edition. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `scope` | character | all_time = club record holders (the API's leaders); edition = the selected season (seasonLeaders). The assignment is inferred from the values (689 games for J.C. Navarro is a career figure). |
| `metric` | character | Category in snake_case; avg_* are per-game averages, the rest totals. |
| `rank` | integer | Place in the category list, 1 = the leader, in the order the feed lists them. |
| `value` | numeric | The player's value in the category (a total or an average depending on the metric). |
| `player_id` | integer | ACB license number: the person id everywhere. A player's box-score `player.id`, their play-by-play and shot `playerLicenseId` and the `playerLicenceId` / `playerLicense` request params hold the same number (all 24 players of match 105401 match). 20209407 = Edy Tavares. Older licenses start 2020..., recent ones 3000.... |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_team_matches` / `acbTeamMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | integer | Match id. Legacy ids (seasons up to 2019-20) sit below about 20000 (12559 = 2005-06 final, 17718 = 2016-17 final); from 2020-21 they start at about 100000 (102920 in 2021-22, 105401 in 2026-27). One key space across competitions: the matchId param of every matchdata route. |
| `round_type` | character | Phase code: LR = Liga Regular (regular season), PO = playoffs (a bundle value, not in the samples); null on every row of /Menu/competition-data and /TeamProfile/next-matches |
| `round_id` | integer | Round id: global across seasons, not the round number (6017 = Liga 2026-27 round 3; 2600 = 2016-17 round 1) |
| `round_number` | integer | Round number within the phase |
| `group_id` | integer | Group id in group-stage competitions |
| `subphase_id` | integer | Sub-phase id of the round (playoff stages); null in the regular season. |
| `subphase_number` | integer | Sub-phase number of the round; null in the regular season. |
| `week_id` | integer | Week id: global across seasons (2989 = the week of 2026-10-10) |
| `status` | character | Match state (x-match-statuses) |
| `is_on_half_time` | logical | Not sent by this route (always null). |
| `current_quarter` | integer | Not sent by this route (always null). |
| `home_score` | integer | Home points (null before the match) |
| `away_score` | integer | Away points (null before the match) |
| `start` | datetime | Tip-off, ISO 8601 UTC |
| `home_wins` | integer | Not sent by this route (series records are in acb_matchlist). |
| `home_losses` | integer | Not sent by this route (series records are in acb_matchlist). |
| `away_wins` | integer | Not sent by this route (series records are in acb_matchlist). |
| `away_losses` | integer | Not sent by this route (series records are in acb_matchlist). |
| `home_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `home_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `home_team` | character | Team name that season (sponsor names change) |
| `home_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `away_team_id` | integer | Season-team id: one team's entry in one competition edition (4467 = Barça in Liga 2026-27, 4388 = Real Madrid in Liga 2025-26). Changes every season and competition. Joins every `homeTeamId` / `awayTeamId` / `teamId` / `teamEditionId`. Not the club id. |
| `away_club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `away_team` | character | Team name that season (sponsor names change) |
| `away_team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `competition_id` | integer | Competition id: 1 Liga Endesa, 2 Copa del Rey, 3 Supercopa Endesa, 10 Minicopa Endesa (x-competitions) |
| `edition_id` | integer | Season id (`editionId`) = season START year - 1935 (91 = 2026-27, 81 = 2016-17, 70 = 2005-06, 48 = 1983-84, the first). The sdv season (END year) is editionId + 1936. Season lists also carry `seasonStartYear` / `seasonEndYear` |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `is_selected_local` | logical | True when the requested club played at home. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_team_records` / `acbTeamRecords`

| col_name | type | description |
|---|---|---|
| `club_id` | integer | Stable club id asked for. |
| `stat` | character | Record category in snake_case (rating, points, rebounds, assists, steals, ...). |
| `value` | numeric | The record value (a count; Float64 so every category fits). |
| `game_id` | integer | Match id of the record game (legacy sequence for old games). |
| `game_date` | datetime | Date of the record game (UTC midnight). |
| `player_id` | integer | ACB license number: the person id everywhere. A player's box-score `player.id`, their play-by-play and shot `playerLicenseId` and the `playerLicenceId` / `playerLicense` request params hold the same number (all 24 players of match 105401 match). 20209407 = Edy Tavares. Older licenses start 2020..., recent ones 3000.... |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |
| `local_team_id` | integer | Home season-team entry of the record game. |
| `local_club_id` | integer | Home stable club id of the record game. |
| `local_team` | character | Home team name in the record game. |
| `local_team_abbr` | character | Home team abbreviation in the record game. |
| `visitor_team_id` | integer | Away season-team entry of the record game. |
| `visitor_club_id` | integer | Away stable club id of the record game. |
| `visitor_team` | character | Away team name in the record game. |
| `visitor_team_abbr` | character | Away team abbreviation in the record game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_team_stats` / `acbTeamStats`

| col_name | type | description |
|---|---|---|
| `club_id` | integer | Stable club id of the club asked for (2 = Barca). |
| `team_id` | integer | Season-team entry id of the selected edition. |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `player_id` | integer | ACB license number: the person id everywhere. A player's box-score `player.id`, their play-by-play and shot `playerLicenseId` and the `playerLicenceId` / `playerLicense` request params hold the same number (all 24 players of match 105401 match). 20209407 = Edy Tavares. Older licenses start 2020..., recent ones 3000.... |
| `player_name` | character | Display (sporting) name ('Edy Tavares') |
| `first_name` | character | Legal first name(s) |
| `last_name` | character | Legal last name(s) |
| `shirt_number` | character | Shirt number, a string ('' or null when unknown) |
| `game_role` | character | Position or staff role, in Spanish: Base (point guard), Escolta (shooting guard), Alero (small forward), Ala-pivot (power forward), Pivot (center); Entrenador (head coach), Segundo Entrenador / Entrenador Ayudante (assistant coach). Null or '' in many rows |
| `total_num_games` | integer | Season total of games played. |
| `total_time_played` | integer | Season total of time on court in seconds. |
| `total_starter` | integer | Season total of games started. |
| `total_points` | integer | Season total of points. |
| `total_max_points` | integer | Season total of most points in a single game. |
| `total_three_pointers_made` | integer | Season total of three-point field goals made. |
| `total_three_pointers_attempted` | integer | Season total of three-point field goals attempted. |
| `total_three_pointers_percentage` | numeric | Season total of three-point percentage (0-100). |
| `total_two_pointers_made` | integer | Season total of two-point field goals made. |
| `total_two_pointers_attempted` | integer | Season total of two-point field goals attempted. |
| `total_two_pointers_percentage` | numeric | Season total of two-point percentage (0-100). |
| `total_free_throws_made` | integer | Season total of free throws made. |
| `total_free_throws_attempted` | integer | Season total of free throws attempted. |
| `total_free_throws_percentage` | numeric | Season total of free-throw percentage (0-100). |
| `total_rebounds` | integer | Season total of total rebounds. |
| `total_offensive_rebounds` | integer | Season total of offensive rebounds. |
| `total_defensive_rebounds` | integer | Season total of defensive rebounds. |
| `total_assists` | integer | Season total of assists. |
| `total_steals` | integer | Season total of steals. |
| `total_turnovers` | integer | Season total of turnovers. |
| `total_blocks` | integer | Season total of blocks made. |
| `total_shots_rejected` | integer | Season total of own shots blocked. |
| `total_dunks` | integer | Season total of dunks. |
| `total_personal_fouls` | integer | Season total of personal fouls committed. |
| `total_fouls_received` | integer | Season total of fouls drawn. |
| `total_rating` | integer | Season total of ACB rating (valoracion). |
| `total_plus_minus` | integer | Season total of plus/minus. |
| `total_wins` | integer | Season total of team wins in the counted games (meaning unverified). |
| `total_losses` | integer | Season total of team losses in the counted games (meaning unverified). |
| `avg_num_games` | numeric | Per-game average of games played. |
| `avg_time_played` | numeric | Per-game average of time on court in seconds. |
| `avg_starter` | numeric | Per-game average of games started. |
| `avg_points` | numeric | Per-game average of points. |
| `avg_max_points` | numeric | Per-game average of most points in a single game. |
| `avg_three_pointers_made` | numeric | Per-game average of three-point field goals made. |
| `avg_three_pointers_attempted` | numeric | Per-game average of three-point field goals attempted. |
| `avg_three_pointers_percentage` | numeric | Per-game average of three-point percentage (0-100). |
| `avg_two_pointers_made` | numeric | Per-game average of two-point field goals made. |
| `avg_two_pointers_attempted` | numeric | Per-game average of two-point field goals attempted. |
| `avg_two_pointers_percentage` | numeric | Per-game average of two-point percentage (0-100). |
| `avg_free_throws_made` | numeric | Per-game average of free throws made. |
| `avg_free_throws_attempted` | numeric | Per-game average of free throws attempted. |
| `avg_free_throws_percentage` | numeric | Per-game average of free-throw percentage (0-100). |
| `avg_rebounds` | numeric | Per-game average of total rebounds. |
| `avg_offensive_rebounds` | numeric | Per-game average of offensive rebounds. |
| `avg_defensive_rebounds` | numeric | Per-game average of defensive rebounds. |
| `avg_assists` | numeric | Per-game average of assists. |
| `avg_steals` | numeric | Per-game average of steals. |
| `avg_turnovers` | numeric | Per-game average of turnovers. |
| `avg_blocks` | numeric | Per-game average of blocks made. |
| `avg_shots_rejected` | numeric | Per-game average of own shots blocked. |
| `avg_dunks` | numeric | Per-game average of dunks. |
| `avg_personal_fouls` | numeric | Per-game average of personal fouls committed. |
| `avg_fouls_received` | numeric | Per-game average of fouls drawn. |
| `avg_rating` | numeric | Per-game average of ACB rating (valoracion). |
| `avg_plus_minus` | numeric | Per-game average of plus/minus. |
| `avg_wins` | numeric | Per-game average of team wins in the counted games (meaning unverified). |
| `avg_losses` | numeric | Per-game average of team losses in the counted games (meaning unverified). |
| `per40_num_games` | numeric | Per-40-minute rate of games played. |
| `per40_time_played` | numeric | Always null: the per-40 block carries no time played. |
| `per40_starter` | numeric | Per-40-minute rate of games started. |
| `per40_points` | numeric | Per-40-minute rate of points. |
| `per40_max_points` | numeric | Per-40-minute rate of most points in a single game. |
| `per40_three_pointers_made` | numeric | Per-40-minute rate of three-point field goals made. |
| `per40_three_pointers_attempted` | numeric | Per-40-minute rate of three-point field goals attempted. |
| `per40_three_pointers_percentage` | numeric | Per-40-minute rate of three-point percentage (0-100). |
| `per40_two_pointers_made` | numeric | Per-40-minute rate of two-point field goals made. |
| `per40_two_pointers_attempted` | numeric | Per-40-minute rate of two-point field goals attempted. |
| `per40_two_pointers_percentage` | numeric | Per-40-minute rate of two-point percentage (0-100). |
| `per40_free_throws_made` | numeric | Per-40-minute rate of free throws made. |
| `per40_free_throws_attempted` | numeric | Per-40-minute rate of free throws attempted. |
| `per40_free_throws_percentage` | numeric | Per-40-minute rate of free-throw percentage (0-100). |
| `per40_rebounds` | numeric | Per-40-minute rate of total rebounds. |
| `per40_offensive_rebounds` | numeric | Per-40-minute rate of offensive rebounds. |
| `per40_defensive_rebounds` | numeric | Per-40-minute rate of defensive rebounds. |
| `per40_assists` | numeric | Per-40-minute rate of assists. |
| `per40_steals` | numeric | Per-40-minute rate of steals. |
| `per40_turnovers` | numeric | Per-40-minute rate of turnovers. |
| `per40_blocks` | numeric | Per-40-minute rate of blocks made. |
| `per40_shots_rejected` | numeric | Per-40-minute rate of own shots blocked. |
| `per40_dunks` | numeric | Per-40-minute rate of dunks. |
| `per40_personal_fouls` | numeric | Per-40-minute rate of personal fouls committed. |
| `per40_fouls_received` | numeric | Per-40-minute rate of fouls drawn. |
| `per40_rating` | numeric | Per-40-minute rate of ACB rating (valoracion). |
| `per40_plus_minus` | numeric | Per-40-minute rate of plus/minus. |
| `per40_wins` | numeric | Per-40-minute rate of team wins in the counted games (meaning unverified). |
| `per40_losses` | numeric | Per-40-minute rate of team losses in the counted games (meaning unverified). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_team_totals` / `acbTeamTotals`

| col_name | type | description |
|---|---|---|
| `club_id` | integer | Stable club id of the club asked for (2 = Barca). |
| `team_id` | integer | Season-team entry id (the API's teamEditionId). |
| `edition_id` | integer | Season id (editionId) = season START year - 1935 (91 = 2026-27). The wrappers take the END year, ``season``. |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `total_num_games` | integer | Season total of games played. |
| `total_time_played` | integer | Season total of time on court in seconds. |
| `total_starter` | integer | Season total of games started. |
| `total_points` | integer | Season total of points. |
| `total_max_points` | integer | Season total of most points in a single game. |
| `total_three_pointers_made` | integer | Season total of three-point field goals made. |
| `total_three_pointers_attempted` | integer | Season total of three-point field goals attempted. |
| `total_three_pointers_percentage` | numeric | Season total of three-point percentage (0-100). |
| `total_two_pointers_made` | integer | Season total of two-point field goals made. |
| `total_two_pointers_attempted` | integer | Season total of two-point field goals attempted. |
| `total_two_pointers_percentage` | numeric | Season total of two-point percentage (0-100). |
| `total_free_throws_made` | integer | Season total of free throws made. |
| `total_free_throws_attempted` | integer | Season total of free throws attempted. |
| `total_free_throws_percentage` | numeric | Season total of free-throw percentage (0-100). |
| `total_rebounds` | integer | Season total of total rebounds. |
| `total_offensive_rebounds` | integer | Season total of offensive rebounds. |
| `total_defensive_rebounds` | integer | Season total of defensive rebounds. |
| `total_assists` | integer | Season total of assists. |
| `total_steals` | integer | Season total of steals. |
| `total_turnovers` | integer | Season total of turnovers. |
| `total_blocks` | integer | Season total of blocks made. |
| `total_shots_rejected` | integer | Season total of own shots blocked. |
| `total_dunks` | integer | Season total of dunks. |
| `total_personal_fouls` | integer | Season total of personal fouls committed. |
| `total_fouls_received` | integer | Season total of fouls drawn. |
| `total_rating` | integer | Season total of ACB rating (valoracion). |
| `total_plus_minus` | integer | Season total of plus/minus. |
| `total_wins` | integer | Season total of team wins in the counted games (meaning unverified). |
| `total_losses` | integer | Season total of team losses in the counted games (meaning unverified). |
| `avg_num_games` | numeric | Per-game average of games played. |
| `avg_time_played` | numeric | Per-game average of time on court in seconds. |
| `avg_starter` | numeric | Per-game average of games started. |
| `avg_points` | numeric | Per-game average of points. |
| `avg_max_points` | numeric | Per-game average of most points in a single game. |
| `avg_three_pointers_made` | numeric | Per-game average of three-point field goals made. |
| `avg_three_pointers_attempted` | numeric | Per-game average of three-point field goals attempted. |
| `avg_three_pointers_percentage` | numeric | Per-game average of three-point percentage (0-100). |
| `avg_two_pointers_made` | numeric | Per-game average of two-point field goals made. |
| `avg_two_pointers_attempted` | numeric | Per-game average of two-point field goals attempted. |
| `avg_two_pointers_percentage` | numeric | Per-game average of two-point percentage (0-100). |
| `avg_free_throws_made` | numeric | Per-game average of free throws made. |
| `avg_free_throws_attempted` | numeric | Per-game average of free throws attempted. |
| `avg_free_throws_percentage` | numeric | Per-game average of free-throw percentage (0-100). |
| `avg_rebounds` | numeric | Per-game average of total rebounds. |
| `avg_offensive_rebounds` | numeric | Per-game average of offensive rebounds. |
| `avg_defensive_rebounds` | numeric | Per-game average of defensive rebounds. |
| `avg_assists` | numeric | Per-game average of assists. |
| `avg_steals` | numeric | Per-game average of steals. |
| `avg_turnovers` | numeric | Per-game average of turnovers. |
| `avg_blocks` | numeric | Per-game average of blocks made. |
| `avg_shots_rejected` | numeric | Per-game average of own shots blocked. |
| `avg_dunks` | numeric | Per-game average of dunks. |
| `avg_personal_fouls` | numeric | Per-game average of personal fouls committed. |
| `avg_fouls_received` | numeric | Per-game average of fouls drawn. |
| `avg_rating` | numeric | Per-game average of ACB rating (valoracion). |
| `avg_plus_minus` | numeric | Per-game average of plus/minus. |
| `avg_wins` | numeric | Per-game average of team wins in the counted games (meaning unverified). |
| `avg_losses` | numeric | Per-game average of team losses in the counted games (meaning unverified). |
| `per40_num_games` | numeric | Per-40-minute rate of games played. |
| `per40_time_played` | numeric | Always null: the per-40 block carries no time played. |
| `per40_starter` | numeric | Per-40-minute rate of games started. |
| `per40_points` | numeric | Per-40-minute rate of points. |
| `per40_max_points` | numeric | Per-40-minute rate of most points in a single game. |
| `per40_three_pointers_made` | numeric | Per-40-minute rate of three-point field goals made. |
| `per40_three_pointers_attempted` | numeric | Per-40-minute rate of three-point field goals attempted. |
| `per40_three_pointers_percentage` | numeric | Per-40-minute rate of three-point percentage (0-100). |
| `per40_two_pointers_made` | numeric | Per-40-minute rate of two-point field goals made. |
| `per40_two_pointers_attempted` | numeric | Per-40-minute rate of two-point field goals attempted. |
| `per40_two_pointers_percentage` | numeric | Per-40-minute rate of two-point percentage (0-100). |
| `per40_free_throws_made` | numeric | Per-40-minute rate of free throws made. |
| `per40_free_throws_attempted` | numeric | Per-40-minute rate of free throws attempted. |
| `per40_free_throws_percentage` | numeric | Per-40-minute rate of free-throw percentage (0-100). |
| `per40_rebounds` | numeric | Per-40-minute rate of total rebounds. |
| `per40_offensive_rebounds` | numeric | Per-40-minute rate of offensive rebounds. |
| `per40_defensive_rebounds` | numeric | Per-40-minute rate of defensive rebounds. |
| `per40_assists` | numeric | Per-40-minute rate of assists. |
| `per40_steals` | numeric | Per-40-minute rate of steals. |
| `per40_turnovers` | numeric | Per-40-minute rate of turnovers. |
| `per40_blocks` | numeric | Per-40-minute rate of blocks made. |
| `per40_shots_rejected` | numeric | Per-40-minute rate of own shots blocked. |
| `per40_dunks` | numeric | Per-40-minute rate of dunks. |
| `per40_personal_fouls` | numeric | Per-40-minute rate of personal fouls committed. |
| `per40_fouls_received` | numeric | Per-40-minute rate of fouls drawn. |
| `per40_rating` | numeric | Per-40-minute rate of ACB rating (valoracion). |
| `per40_plus_minus` | numeric | Per-40-minute rate of plus/minus. |
| `per40_wins` | numeric | Per-40-minute rate of team wins in the counted games (meaning unverified). |
| `per40_losses` | numeric | Per-40-minute rate of team losses in the counted games (meaning unverified). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `acb_teams` / `acbTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Season-team entry of the selected edition (new every season). |
| `club_id` | integer | Club id, stable across seasons and sponsor names (2 = Barça, 9 = Real Madrid, 13 = Valencia Basket): the `clubId` request param and every `homeClubId` / `awayClubId`. |
| `team` | character | Team name that season (sponsor names change) |
| `team_abbr` | character | Three-letter abbreviation (BAR, RMB) |
| `competition_id` | integer | Competition of the selected entry. |
| `edition_id` | integer | Season id of the selected entry (START year - 1935). |
| `season` | integer | Season END year (2027 = 2026-27) = edition_id + 1936: the key the wrappers take. |
| `latest_team_id` | integer | The club's most recent season-team entry. |
| `latest_team` | character | The club's most recent team name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/acb.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
