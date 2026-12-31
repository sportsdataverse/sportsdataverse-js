---
title: Native API
sidebar_label: Native API
sidebar_position: 5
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


# `sdv.fiba` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.fiba` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.fiba`.

## Native API — FIBA digital API and game pages

Flat (non-ESPN) wrappers for [FIBA digital API and game pages](https://www.fiba.basketball). Host: `https://digital-api.fiba.basketball/hapi`. Each method is exposed under BOTH its snake_case name `fiba_gdap_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.fiba`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `fiba_gdap_awards` / `fibaGdapAwards` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionawardsbyid` | — | `comp` → `gdapCompetitionId`, `discipline_format` → `disciplineFormat` | `parse_fiba_gdap_awards` | — |
| `fiba_gdap_competition` / `fibaGdapCompetition` | `https://digital-api.fiba.basketball/hapi/getGdapCompetitionById` | — | `comp` → `gdapCompetitionId` | `parse_fiba_gdap_competition` | — |
| `fiba_gdap_editions` / `fibaGdapEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `family_id` → `competitionMarketingNameId`, `season` → `fromSeason`, `to_season` → `toSeason` | `parse_fiba_gdap_editions` | — |
| `fiba_gdap_federation_games` / `fibaGdapFederationGames` | `https://digital-api.fiba.basketball/hapi/getgdapfederationgamesbyfederationid` | — | `federation_id` → `gdapFederationId` | `parse_fiba_gdap_federation_games` | — |
| `fiba_gdap_federation_ranking` / `fibaGdapFederationRanking` | `https://digital-api.fiba.basketball/hapi/getgdapfederationsranking` | — | `category` → `gdapCategory`, `zone_id` → `zoneRankingId`, `as_of_date` → `asOfDate` | `parse_fiba_gdap_federation_ranking` | — |
| `fiba_gdap_final_standings` / `fibaGdapFinalStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `comp` → `gdapCompetitionId` | `parse_fiba_gdap_final_standings` | — |
| `fiba_gdap_game` / `fibaGdapGame` | `https://digital-api.fiba.basketball/hapi/getgdapgamebyid` | — | `game_id` → `gdapGameId` | `parse_fiba_gdap_game` | — |
| `fiba_gdap_game_officials` / `fibaGdapGameOfficials` | `https://digital-api.fiba.basketball/hapi/getgdapgamebyid` | — | `game_id` → `gdapGameId` | `parse_fiba_gdap_game_officials` | — |
| `fiba_gdap_game_periods` / `fibaGdapGamePeriods` | `https://digital-api.fiba.basketball/hapi/getgdapgamebyid` | — | `game_id` → `gdapGameId` | `parse_fiba_gdap_game_periods` | — |
| `fiba_gdap_games_between` / `fibaGdapGamesBetween` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbetweentwodates` | — | `date_from` → `dateFrom`, `date_to` → `dateTo` | `parse_fiba_gdap_games_between` | — |
| `fiba_gdap_gateway_competition_ids` / `fibaGdapGatewayCompetitionIds` | `https://digital-api.fiba.basketball/hapi/getcustomgateway` | — | `start_date` → `startDate`, `end_date` → `endDate` | `parse_fiba_gdap_gateway_competition_ids` | — |
| `fiba_gdap_gateway_federation_ranking` / `fibaGdapGatewayFederationRanking` | `https://digital-api.fiba.basketball/hapi/getcustomgateway` | — | `gender`, `zone_id` → `zoneId`, `as_of_date` → `asOfDate` | `parse_fiba_gdap_gateway_federation_ranking` | — |
| `fiba_gdap_medal_count` / `fibaGdapMedalCount` | `https://digital-api.fiba.basketball/hapi/getgdapmedalcount` | — | `family_id` → `competitionMarketingNameId` | `parse_fiba_gdap_medal_count` | — |
| `fiba_gdap_national_teams` / `fibaGdapNationalTeams` | `https://digital-api.fiba.basketball/hapi/getgdapnationalteams` | — | — | `parse_fiba_gdap_national_teams` | — |
| `fiba_gdap_nominations` / `fibaGdapNominations` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionnominationsbyid` | — | `comp` → `gdapCompetitionId`, `level` | `parse_fiba_gdap_nominations` | — |
| `fiba_gdap_player_game_stats` / `fibaGdapPlayerGameStats` | `https://digital-api.fiba.basketball/hapi/getgdapplayergamestatisticsbyplayerid` | — | `player_id` → `gdapPlayerId`, `comp` → `gdapCompetitionId` | `parse_fiba_gdap_player_game_stats` | — |
| `fiba_gdap_player_info` / `fibaGdapPlayerInfo` | `https://digital-api.fiba.basketball/hapi/getgdapplayerinfobycompetitionid` | — | `player_id` → `gdapPlayerId`, `comp` → `gdapCompetitionId` | `parse_fiba_gdap_player_info` | — |
| `fiba_gdap_player_stats` / `fibaGdapPlayerStats` | `https://digital-api.fiba.basketball/hapi/getgdapplayercompetitionstatisticsbyplayerid` | — | `player_id` → `gdapPlayerId`, `comp` → `gdapCompetitionId` | `parse_fiba_gdap_player_stats` | — |
| `fiba_gdap_ranking_zones` / `fibaGdapRankingZones` | `https://digital-api.fiba.basketball/hapi/getgdaprankingzones` | — | — | `parse_fiba_gdap_ranking_zones` | — |
| `fiba_gdap_roster` / `fibaGdapRoster` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamrosterbyteamid` | — | `team_id` → `gdapTeamId`, `discipline_format` → `disciplineFormat` | `parse_fiba_gdap_roster` | — |
| `fiba_gdap_roster_coaches` / `fibaGdapRosterCoaches` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamrosterbyteamid` | — | `team_id` → `gdapTeamId`, `discipline_format` → `disciplineFormat` | `parse_fiba_gdap_roster_coaches` | — |
| `fiba_gdap_roster_latest` / `fibaGdapRosterLatest` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamlatestrosterbyteamid` | — | `team_id` → `gdapTeamId` | `parse_fiba_gdap_roster_latest` | — |
| `fiba_gdap_round_gamedays` / `fibaGdapRoundGamedays` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionroundgamedaysbyid` | — | `comp` → `gdapCompetitionId` | `parse_fiba_gdap_round_gamedays` | — |
| `fiba_gdap_round_standings` / `fibaGdapRoundStandings` | `https://digital-api.fiba.basketball/hapi/getgdaproundsbycompetitionid` | — | `comp` → `gdapCompetitionId` | `parse_fiba_gdap_round_standings` | — |
| `fiba_gdap_rounds` / `fibaGdapRounds` | `https://digital-api.fiba.basketball/hapi/getgdaproundsbycompetitionid` | — | `comp` → `gdapCompetitionId` | `parse_fiba_gdap_rounds` | — |
| `fiba_gdap_schedule` / `fibaGdapSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `comp` → `gdapCompetitionId` | `parse_fiba_gdap_schedule` | — |
| `fiba_gdap_team_games` / `fibaGdapTeamGames` | `https://digital-api.fiba.basketball/hapi/getgdapgameswithleaderdetailsbyteamid` | — | `team_id` → `gdapTeamId` | `parse_fiba_gdap_team_games` | — |
| `fiba_gdap_team_player_stats` / `fibaGdapTeamPlayerStats` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamstatisticsbyteamid` | — | `team_id` → `gdapTeamId` | `parse_fiba_gdap_team_player_stats` | — |
| `fiba_gdap_team_staff` / `fibaGdapTeamStaff` | `https://digital-api.fiba.basketball/hapi/getgdapteamstaffbycompetitionid` | — | `comp` → `gdapCompetitionId` | `parse_fiba_gdap_team_staff` | — |
| `fiba_gdap_team_stats` / `fibaGdapTeamStats` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamstatisticsbyteamid` | — | `team_id` → `gdapTeamId` | `parse_fiba_gdap_team_stats` | — |
| `fiba_gdap_teams` / `fibaGdapTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `comp` → `gdapCompetitionId` | `parse_fiba_gdap_teams` | — |

### Returns — `fiba_gdap_awards` / `fibaGdapAwards`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_end_date` | character | Last day of the competition, YYYY-MM-DD. |
| `award_date` | character | Date awarded, YYYY-MM-DD. |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Official name of the competition edition the award was given in. |
| `award_name` | character | Award name (All-Star 5, MVP...). |
| `award_code` | character | Award code (ALLSTAR, MVP...). |
| `award_level_id` | integer | Id of the object the award is attached to: the competitionId when awardLevel is Competition. |
| `award_level` | character | Level the award is given at: Competition. |
| `award_label` | character | Extra label; null in every sample. |
| `player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `player_first_name` | character | Awarded player's first name. |
| `player_last_name` | character | Awarded player's last name. |
| `player_date_of_birth` | character | Awarded player's date of birth, YYYY-MM-DD. |
| `player_nationality` | character | Awarded player's nationality, FIBA code. |
| `teams` | character | Teams the awarded player played for in the competition. Stored as a JSON string. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_competition` / `fibaGdapCompetition`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_editions` / `fibaGdapEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_federation_games` / `fibaGdapFederationGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name` | character | Competition family, shared by every edition; always null in the samples, values unverified. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_federation_ranking` / `fibaGdapFederationRanking`

| col_name | type | description |
|---|---|---|
| `as_of_date` | character | Date of the ranking returned: the latest ranking published on or before the requested date. |
| `zone_ranking_code` | character | Ranking zone code (WORLD, AFRICA...). |
| `zone_ranking_official_name` | character | Ranking zone official name. |
| `world_rank` | integer | Position in the FIBA world ranking (1 = best). |
| `country_name` | character | Country name in English. |
| `zone_rank` | integer | Rank within the zone. |
| `ioc_code` | character | IOC country code. |
| `fiba_code` | character | FIBA three-letter country code (GER, USA; historic URS, YUG). |
| `current_points` | numeric | Ranking points (one decimal). |
| `world_rank_variation` | integer | Change in world rank since the previous release (positive = up). |
| `comments` | character | Ranking note; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_final_standings` / `fibaGdapFinalStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_game` / `fibaGdapGame`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `technical_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `game_day` | integer | Game day number within the round. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `team_a_aggregated_score` | integer | Two-leg aggregate score of team A (0 when not a two-leg tie). |
| `team_b_aggregated_score` | integer | Two-leg aggregate score of team B (0 when not a two-leg tie). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_id` | integer | Qualifier window id; null otherwise. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_game_officials` / `fibaGdapGameOfficials`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64) of the game the official was nominated to. |
| `person_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name (officials: upper case). |
| `gender` | character | Sex of the person: M or F (Male/Female on getgdapcompetitionnominationsbyid). |
| `role_code` | character | Role code (REF, FIBATDEL...). |
| `role_name` | character | Role name on the game (Crew chief, Umpire, Commissioner, Assistant scorer...). |
| `role_order` | character | Order within the role; a numeric string or null. |
| `default_nationality` | character | FIBA code of the official's main nationality. |
| `license_nationality` | character | FIBA code of the federation that licenses the official. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_game_periods` / `fibaGdapGamePeriods`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64) of the game the period belongs to. |
| `name` | character | Period name ('Q1'...'OT1'). |
| `number` | integer | Period number (1-based). |
| `team_a_score` | integer | Team A points in the period. |
| `team_b_score` | integer | Team B points in the period. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_games_between` / `fibaGdapGamesBetween`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name` | character | Competition family, shared by every edition; always null in the samples, values unverified. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_gateway_competition_ids` / `fibaGdapGatewayCompetitionIds`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64, GDAP key space) of a competition that runs in the window. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_gateway_federation_ranking` / `fibaGdapGatewayFederationRanking`

| col_name | type | description |
|---|---|---|
| `as_of_date` | character | Date of the ranking returned: the latest ranking published on or before the requested date. |
| `zone_ranking_code` | character | Ranking zone code (WORLD, AFRICA...). |
| `zone_ranking_official_name` | character | Ranking zone official name. |
| `world_rank` | integer | Position in the FIBA world ranking (1 = best). |
| `country_name` | character | Country name in English. |
| `zone_rank` | integer | Rank within the zone. |
| `ioc_code` | character | IOC country code. |
| `fiba_code` | character | FIBA three-letter country code (GER, USA; historic URS, YUG). |
| `current_points` | numeric | Ranking points (one decimal). |
| `world_rank_variation` | integer | Change in world rank since the previous release (positive = up). |
| `comments` | character | Ranking note; null in every sample. |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `organisation_status_code` | character | Organization status: ACT active. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_medal_count` / `fibaGdapMedalCount`

| col_name | type | description |
|---|---|---|
| `team_name` | character | Team name (country or club). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `fiba_code` | character | FIBA three-letter country code (GER, USA; historic URS, YUG). |
| `team_zone_code` | character | Zone code of the team (E Europe, NAM Americas north...). |
| `rank` | integer | Rank (1 = first). |
| `total_first_rank` | integer | Gold medals (first places). |
| `total_second_rank` | integer | Number of silver medals the federation has won in the competition family. |
| `total_third_rank` | integer | Number of bronze medals the federation has won in the competition family. |
| `total_participations` | integer | Editions played. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_national_teams` / `fibaGdapNationalTeams`

| col_name | type | description |
|---|---|---|
| `national_federation_id` | integer | Federation organization id (organisationId key space: 64 = Germany). |
| `display_name` | character | English display name of the federation (the country), as the FIBA site shows it. |
| `official_name` | character | Federation's official name. |
| `country_id` | integer | FIBA country id (country table key space; not an organisationId). |
| `country_name` | character | Country name in English. |
| `country_fiba_code` | character | FIBA code of the federation's country. |
| `zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_name` | character | FIBA zone (Europe, Africa...). |
| `organisation_status_code` | character | Organization status: ACT active. |
| `membership_status_code` | character | FIBA membership status: ACT active. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_nominations` / `fibaGdapNominations`

| col_name | type | description |
|---|---|---|
| `competition_level` | character | Level the nomination is attached to: Competition. |
| `competition_level_id` | integer | Id of the object the nomination is attached to: the competitionId when competitionLevel is Competition. |
| `competition_role` | character | Role label at competition level; null in every sample. |
| `role` | character | Role: Referee, FIBA Table Officials, FIBA Certified Statisticians, FIBA Technical Delegate, FIBA Referee Instructor. |
| `role_code` | character | Role code (REF, FIBATDEL...). |
| `game_assignment_role` | character | Role on a game assignment; null at competition level. |
| `game_assignment_role_code` | character | Code of gameAssignmentRole; null at competition level. |
| `game_assignment_role_order` | character | Order of gameAssignmentRole; null at competition level. |
| `person_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name (officials: upper case). |
| `gender` | character | Sex of the person: M or F (Male/Female on getgdapcompetitionnominationsbyid). |
| `nationalities` | character | Nationalities (FIBA codes on player info; country objects on rosters and officials). Stored as a JSON string. |
| `license_nationality` | character | FIBA code of the federation that licenses the official. |
| `affiliated_national_federation_country_code` | character | FIBA code of the federation the official is affiliated to. |
| `affiliated_national_federation_country_name` | character | Country of the federation the official is affiliated to. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_player_game_stats` / `fibaGdapPlayerGameStats`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | FIBA person id (Int64), global; the player_id argument. |
| `competition_id` | integer | FIBA competition id (Int64) the game log belongs to; the comp argument. |
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_day` | integer | Game day number within the round. |
| `round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_name` | character | Player's team name. |
| `team_code` | character | Player's team code. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `versus_team_id` | integer | Opponent's competition team id (see teamId). |
| `versus_team_name` | character | Opponent's name. |
| `versus_team_code` | character | Opponent's code. |
| `versus_team_organisation_id` | integer | Opponent's organization id (see organisationId). |
| `play_duration_in_seconds` | integer | Playing time in seconds in the game. |
| `points` | integer | Points in the game. |
| `field_goals_made` | integer | Field goals made in the game. |
| `field_goals_attempted` | integer | Field goals attempted in the game. |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (in the game; full float precision in averages). |
| `two_points_made` | integer | Two-point field goals made in the game. |
| `two_points_attempted` | integer | Two-point field goals attempted in the game. |
| `two_points_percentage` | numeric | Two-point field-goal percentage, 0-100 (in the game; full float precision in averages). |
| `three_points_made` | integer | Three-point field goals made in the game. |
| `three_points_attempted` | integer | Three-point field goals attempted in the game. |
| `three_points_percentage` | numeric | Three-point field-goal percentage, 0-100 (in the game; full float precision in averages). |
| `free_throws_made` | integer | Free throws made in the game. |
| `free_throws_attempted` | integer | Free throws attempted in the game. |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (in the game; full float precision in averages). |
| `offensive_rebounds` | integer | Offensive rebounds in the game. |
| `defensive_rebounds` | integer | Defensive rebounds in the game. |
| `rebounds` | integer | Rebounds in the game. |
| `assists` | integer | Assists in the game. |
| `personal_fouls` | integer | Personal fouls in the game. |
| `turnovers` | integer | Turnovers in the game. |
| `steals` | integer | Steals in the game. |
| `blocked_shots` | integer | Blocked shots in the game. |
| `plus_minus` | integer | Plus/minus (point differential while on court) in the game. |
| `efficiency` | integer | Efficiency (FIBA EFF) in the game. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_player_info` / `fibaGdapPlayerInfo`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name (officials: upper case). |
| `height_cm` | integer | Height in centimeters. |
| `height_ft_in` | character | Height, feet and inches string. |
| `club_name` | character | Club at the time of the competition. |
| `club_code` | character | Club abbreviation; always null in the samples, values unverified. |
| `is_player_free_agent` | logical | True when the player had no club. |
| `points_per_game` | numeric | The player's average points per game played. |
| `rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `rebounds_per_game` | numeric | The player's average rebounds per game played. |
| `rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `assists_per_game` | numeric | The player's average assists per game played. |
| `rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `points_per_game_per_competition_category` | numeric | Average points per game across the competition category, the comparison baseline (unverified). |
| `rebounds_per_game_per_competition_category` | numeric | Average rebounds per game across the competition category, the comparison baseline (unverified). |
| `assists_per_game_per_competition_category` | numeric | Average assists per game across the competition category, the comparison baseline (unverified). |
| `birth_date` | character | Date of birth, YYYY-MM-DD. |
| `nationalities` | character | Nationalities (FIBA codes on player info; country objects on rosters and officials). Stored as a JSON string. |
| `social_media_website` | character | Website URL; always null in the samples, values unverified. |
| `social_media_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `social_media_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `social_media_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `social_media_youtube` | character | YouTube handle; always null in the samples, values unverified. |
| `social_networks` | character | Social-network handles. Stored as a JSON string. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_player_stats` / `fibaGdapPlayerStats`

| col_name | type | description |
|---|---|---|
| `player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `points_per_game` | numeric | The player's average points per game played. |
| `rebounds_per_game` | numeric | The player's average rebounds per game played. |
| `rebounds_offensive_per_game` | numeric | The player's average offensive rebounds per game played. |
| `rebounds_defensive_per_game` | numeric | The player's average defensive rebounds per game played. |
| `assists_per_game` | numeric | The player's average assists per game played. |
| `blocks_per_game` | numeric | The player's average blocked shots per game played. |
| `turnovers_per_game` | numeric | The player's average turnovers per game played. |
| `fouls_per_game` | numeric | The player's average personal fouls per game played. |
| `plus_minus_per_game` | numeric | The player's average plus/minus (point differential while on court) per game played. |
| `efficiency_per_game` | numeric | The player's average efficiency (FIBA EFF) per game played. |
| `play_time_in_seconds_per_game` | numeric | The player's average playing time in seconds per game played. |
| `field_goals_made_per_game` | numeric | The player's average field goals made per game played. |
| `field_goals_attempted_per_game` | numeric | The player's average field goals attempted per game played. |
| `two_points_made_per_game` | numeric | The player's average two-point field goals made per game played. |
| `two_points_attempted_per_game` | numeric | The player's average two-point field goals attempted per game played. |
| `three_points_made_per_game` | numeric | The player's average three-point field goals made per game played. |
| `three_points_attempted_per_game` | numeric | The player's average three-point field goals attempted per game played. |
| `free_throws_made_per_game` | numeric | The player's average free throws made per game played. |
| `free_throws_attempted_per_game` | numeric | The player's average free throws attempted per game played. |
| `points_from_turnovers_per_game` | numeric | The player's average points from turnovers per game played. |
| `fast_break_points_per_game` | numeric | The player's average fast-break points per game played. |
| `second_chance_points_per_game` | numeric | The player's average second-chance points per game played. |
| `points_in_the_paint_per_game` | numeric | The player's average points in the paint per game played. |
| `steals_per_game` | numeric | The player's average steals per game played. |
| `total_games_played` | integer | The player's total games played over the games played. |
| `total_games_won` | integer | The player's total games won over the games played. |
| `total_games_lost` | integer | The player's total games lost over the games played. |
| `total_rebounds` | integer | The player's total rebounds over the games played. |
| `total_rebounds_offensive` | integer | The player's total offensive rebounds over the games played. |
| `total_rebounds_defensive` | integer | The player's total defensive rebounds over the games played. |
| `total_blocks` | integer | The player's total blocked shots over the games played. |
| `total_turnovers` | integer | The player's total turnovers over the games played. |
| `total_fouls` | integer | The player's total personal fouls over the games played. |
| `total_assists` | integer | The player's total assists over the games played. |
| `total_plus_minus` | integer | The player's total plus/minus (point differential while on court) over the games played. |
| `total_efficiency` | integer | The player's total efficiency (FIBA EFF) over the games played. |
| `total_play_time_in_seconds` | integer | The player's total playing time in seconds over the games played. |
| `total_points` | integer | The player's total points over the games played. |
| `total_field_goals_made` | integer | The player's total field goals made over the games played. |
| `total_field_goals_attempted` | integer | The player's total field goals attempted over the games played. |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_two_points_made` | integer | The player's total two-point field goals made over the games played. |
| `total_two_points_attempted` | integer | The player's total two-point field goals attempted over the games played. |
| `two_points_percentage` | numeric | Two-point field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_three_points_made` | integer | The player's total three-point field goals made over the games played. |
| `total_three_points_attempted` | integer | The player's total three-point field goals attempted over the games played. |
| `three_points_percentage` | numeric | Three-point field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_free_throws_made` | integer | The player's total free throws made over the games played. |
| `total_free_throws_attempted` | integer | The player's total free throws attempted over the games played. |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (over the competition; full float precision in averages). |
| `total_double_doubles` | integer | The player's total double-doubles over the games played. |
| `total_triple_doubles` | integer | The player's total triple-doubles over the games played. |
| `total_quadruple_doubles` | integer | The player's total quadruple-doubles over the games played. |
| `total_quintuple_doubles` | integer | The player's total quintuple-doubles over the games played. |
| `total_points_from_turnovers` | integer | The player's total points from turnovers over the games played. |
| `total_fast_break_points` | integer | The player's total fast-break points over the games played. |
| `total_second_chance_points` | integer | The player's total second-chance points over the games played. |
| `total_points_in_the_paint` | integer | The player's total points in the paint over the games played. |
| `total_steals` | integer | The player's total steals over the games played. |
| `rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_ranking_zones` / `fibaGdapRankingZones`

| col_name | type | description |
|---|---|---|
| `zone_ranking_id` | integer | Ranking zone id (getgdaprankingzones key space: 1 = World ... 5 = Europe). |
| `code` | character | Ranking zone code (W, AF, AM, AS, EU). |
| `official_name` | character | Official name of the ranking zone (World, FIBA Europe, FIBA Americas...). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_roster` / `fibaGdapRoster`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team code (FIBA country code or club abbreviation). |
| `team_name` | character | Team name (the country for a national team, the club for a club team). |
| `organisation_id` | integer | Stable federation or club id (Int64), the same in every competition and season (64 = Germany). |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `person_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name (officials: upper case). |
| `gender` | character | Sex of the person: M or F (Male/Female on getgdapcompetitionnominationsbyid). |
| `date_of_birth` | character | Date of birth, YYYY-MM-DD. |
| `uniform_number` | character | Jersey number (a string). |
| `uniform_name` | character | Name printed on the jersey. |
| `position` | character | Playing position (roster: Point Guard...; game page: PG, SG, SF, PF, C). |
| `height_in_cm` | integer | Player height in centimeters. |
| `height_in_feet_inches` | character | Height, feet and inches string (6'7"). |
| `nationality` | character | FIBA code of the main nationality. |
| `is_on_final_roster` | logical | True when on the final (12-player) roster. |
| `games_played` | integer | Games played in the competition. |
| `club_id` | integer | Organization id of the player's club (organisationId key space). |
| `club_name` | character | Club at the time of the competition. |
| `country_fiba_code` | character | FIBA code of the country the person represents. |
| `club_country_fiba_code` | character | FIBA code of the club's country. |
| `is_captain` | logical | True for the team captain. |
| `is_player_free_agent` | logical | True when the player had no club. |
| `final_roster_member_status_code` | character | Roster entry status: VALID, PARTIAL (incomplete registration). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_roster_coaches` / `fibaGdapRosterCoaches`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team code (FIBA country code or club abbreviation). |
| `team_name` | character | Team name (the country for a national team, the club for a club team). |
| `organisation_id` | integer | Stable federation or club id (Int64), the same in every competition and season (64 = Germany). |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `person_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name (officials: upper case). |
| `gender` | character | Sex of the person: M or F (Male/Female on getgdapcompetitionnominationsbyid). |
| `function` | character | Role: Head Coach, Coach, Assistant Coach. |
| `is_head_coach` | integer | 1 for the head coach, 0 otherwise (an integer flag, not a boolean). |
| `is_assistant_coach` | integer | 1 for an assistant coach, else null (integer flag). |
| `is_accompanying_coach` | logical | Accompanying-coach flag; always null in the samples, values unverified. |
| `coach_display_order` | integer | Display order; null when unset. |
| `is_on_final_roster` | logical | True when on the final (12-player) roster. |
| `nationalities` | character | Nationalities (FIBA codes on player info; country objects on rosters and officials). Stored as a JSON string. |
| `coach_license_organisation_name` | character | Federation that issued the coaching license. |
| `coach_license_country_code` | character | FIBA code of the licensing federation's country. |
| `final_roster_member_status_code` | character | Roster entry status: VALID, PARTIAL (incomplete registration). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_roster_latest` / `fibaGdapRosterLatest`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team code (FIBA country code or club abbreviation). |
| `team_name` | character | Team name (the country for a national team, the club for a club team). |
| `organisation_id` | integer | Stable federation or club id (Int64), the same in every competition and season (64 = Germany). |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `person_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name (officials: upper case). |
| `gender` | character | Sex of the person: M or F (Male/Female on getgdapcompetitionnominationsbyid). |
| `date_of_birth` | character | Date of birth, YYYY-MM-DD. |
| `uniform_number` | character | Jersey number (a string). |
| `uniform_name` | character | Name printed on the jersey. |
| `position` | character | Playing position (roster: Point Guard...; game page: PG, SG, SF, PF, C). |
| `height_in_cm` | integer | Player height in centimeters. |
| `height_in_feet_inches` | character | Height, feet and inches string (6'7"). |
| `nationality` | character | FIBA code of the main nationality. |
| `is_on_final_roster` | logical | True when on the final (12-player) roster. |
| `games_played` | integer | Games played in the competition. |
| `club_id` | integer | Organization id of the player's club (organisationId key space). |
| `club_name` | character | Club at the time of the competition. |
| `country_fiba_code` | character | FIBA code of the country the person represents. |
| `club_country_fiba_code` | character | FIBA code of the club's country. |
| `is_captain` | logical | True for the team captain. |
| `is_player_free_agent` | logical | True when the player had no club. |
| `final_roster_member_status_code` | character | Roster entry status: VALID, PARTIAL (incomplete registration). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_round_gamedays` / `fibaGdapRoundGamedays`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the rounds belong to; the comp argument. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_parent_round_id` | integer | roundId of the round this one belongs to; null for a top-level round. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_type_code` | character | Round type code: G group, NG non-group (knockout), S super round. |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_has_teams_assigned` | logical | True once the round's teams are known. |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_standing_header_code` | character | Code of the standings table the round feeds. |
| `round_standing_header_name` | character | Name of the standings table the round feeds. |
| `round_qualified_team_information` | character | Qualification note of the round; null in every sample. |
| `round_round_order` | integer | Display order of the round. |
| `gamedays` | character | Game days of the round as a JSON string; empty (null) for the competitions sampled. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_round_standings` / `fibaGdapRoundStandings`

| col_name | type | description |
|---|---|---|
| `round_id` | integer | Round id (Int64) the group belongs to. |
| `round_name` | character | Round name (Preliminary Round, Final Round...). |
| `round_code` | character | Round code (a short code such as G or F). |
| `group_name` | character | Group name within the round (A, B...). |
| `group_status_code` | character | Group status code (COMPL when the group is complete). |
| `rank` | integer | Rank in the group. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_code` | character | Team code (FIBA country code or club abbreviation). |
| `team_official_name` | character | Official team name (the country for a national team, the club for a club team). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `games_played` | integer | Games played in the group. |
| `games_lost` | integer | Losses in the group. |
| `games_won` | integer | Wins in the group. |
| `points` | integer | Standing points (2 per win, 1 per loss). |
| `points_against` | integer | Points conceded. |
| `points_for` | integer | Points the team scored in the group's games. |
| `starting_position` | integer | Seed / draw position in the group. |
| `final_position` | integer | Final position in the group. |
| `plus_minus` | integer | Point differential (pointsFor - pointsAgainst). |
| `penalty_points` | integer | Standing points deducted. |
| `draw_points` | integer | Points for a draw (0); null when not applicable. |
| `group_game_results` | character | This team's games in the group. Stored as a JSON string. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_rounds` / `fibaGdapRounds`

| col_name | type | description |
|---|---|---|
| `game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `parent_round_id` | integer | roundId of the round this one belongs to; null for a top-level round. |
| `round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_number` | integer | Round number within the competition (1-based). |
| `round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_type_code` | character | Round type code: G group, NG non-group (knockout), S super round. |
| `round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `start_date` | character | Round start, local date-time. |
| `end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `has_teams_assigned` | logical | True once the round's teams are known. |
| `round_kind` | character | Standard Round or Qualifiers. |
| `standing_header_code` | character | Code of the standings table the round feeds. |
| `standing_header_name` | character | Name of the standings table the round feeds. |
| `qualified_team_information` | character | Qualification note of the round; null in every sample. |
| `round_order` | integer | Display order of the round. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_schedule` / `fibaGdapSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_team_games` / `fibaGdapTeamGames`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status` | character | Game status label (Validated). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `game_day` | integer | Game day number within the round. |
| `team_a_from` | character | How team A qualified for this slot; null in group play. |
| `team_b_from` | character | How team B qualified for this slot; null in group play. |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Team A points in the period. |
| `team_b_score` | integer | Team B points in the period. |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country; always null in the samples, values unverified. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `buy_tickets_url` | character | Ticket link; always '' in the samples. |
| `watch_url` | character | Stream link; always '' in the samples. |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `is_live` | logical | True while the game is being played. |
| `leaders_team_a_points_leader_player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `leaders_team_a_points_leader_first_name` | character | Given name(s) as registered with FIBA. |
| `leaders_team_a_points_leader_last_name` | character | Last name (officials: upper case). |
| `leaders_team_a_points_leader_statistics_value` | integer | Leader's value for the statistic. |
| `leaders_team_a_points_leader_nationality` | character | FIBA code of the main nationality. |
| `leaders_team_a_points_leader_rank` | integer | Rank (1 = first). |
| `leaders_team_a_rebounds_leader_player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `leaders_team_a_rebounds_leader_first_name` | character | Given name(s) as registered with FIBA. |
| `leaders_team_a_rebounds_leader_last_name` | character | Last name (officials: upper case). |
| `leaders_team_a_rebounds_leader_statistics_value` | integer | Leader's value for the statistic. |
| `leaders_team_a_rebounds_leader_nationality` | character | FIBA code of the main nationality. |
| `leaders_team_a_rebounds_leader_rank` | integer | Rank (1 = first). |
| `leaders_team_a_assists_leader_player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `leaders_team_a_assists_leader_first_name` | character | Given name(s) as registered with FIBA. |
| `leaders_team_a_assists_leader_last_name` | character | Last name (officials: upper case). |
| `leaders_team_a_assists_leader_statistics_value` | integer | Leader's value for the statistic. |
| `leaders_team_a_assists_leader_nationality` | character | FIBA code of the main nationality. |
| `leaders_team_a_assists_leader_rank` | integer | Rank (1 = first). |
| `leaders_team_b_points_leader_player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `leaders_team_b_points_leader_first_name` | character | Given name(s) as registered with FIBA. |
| `leaders_team_b_points_leader_last_name` | character | Last name (officials: upper case). |
| `leaders_team_b_points_leader_statistics_value` | integer | Leader's value for the statistic. |
| `leaders_team_b_points_leader_nationality` | character | FIBA code of the main nationality. |
| `leaders_team_b_points_leader_rank` | integer | Rank (1 = first). |
| `leaders_team_b_rebounds_leader_player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `leaders_team_b_rebounds_leader_first_name` | character | Given name(s) as registered with FIBA. |
| `leaders_team_b_rebounds_leader_last_name` | character | Last name (officials: upper case). |
| `leaders_team_b_rebounds_leader_statistics_value` | integer | Leader's value for the statistic. |
| `leaders_team_b_rebounds_leader_nationality` | character | FIBA code of the main nationality. |
| `leaders_team_b_rebounds_leader_rank` | integer | Rank (1 = first). |
| `leaders_team_b_assists_leader_player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `leaders_team_b_assists_leader_first_name` | character | Given name(s) as registered with FIBA. |
| `leaders_team_b_assists_leader_last_name` | character | Last name (officials: upper case). |
| `leaders_team_b_assists_leader_statistics_value` | integer | Leader's value for the statistic. |
| `leaders_team_b_assists_leader_nationality` | character | FIBA code of the main nationality. |
| `leaders_team_b_assists_leader_rank` | integer | Rank (1 = first). |
| `periods` | character | Score by period. Stored as a JSON string. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_team_player_stats` / `fibaGdapTeamPlayerStats`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the averages belong to. |
| `player_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name (officials: upper case). |
| `uniform_number` | character | Jersey number (a string). |
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `points_per_game` | numeric | The player's average points per game played. |
| `rebounds_per_game` | numeric | The player's average rebounds per game played. |
| `rebounds_offensive_per_game` | numeric | The player's average offensive rebounds per game played. |
| `rebounds_defensive_per_game` | numeric | The player's average defensive rebounds per game played. |
| `assists_per_game` | numeric | The player's average assists per game played. |
| `blocks_per_game` | numeric | The player's average blocked shots per game played. |
| `turnovers_per_game` | numeric | The player's average turnovers per game played. |
| `fouls_per_game` | numeric | The player's average personal fouls per game played. |
| `plus_minus_per_game` | numeric | The player's average plus/minus (point differential while on court) per game played. |
| `efficiency_per_game` | numeric | The player's average efficiency (FIBA EFF) per game played. |
| `play_time_in_seconds_per_game` | numeric | The player's average playing time in seconds per game played. |
| `field_goals_made_per_game` | numeric | The player's average field goals made per game played. |
| `field_goals_attempted_per_game` | numeric | The player's average field goals attempted per game played. |
| `two_points_made_per_game` | numeric | The player's average two-point field goals made per game played. |
| `two_points_attempted_per_game` | numeric | The player's average two-point field goals attempted per game played. |
| `three_points_made_per_game` | numeric | The player's average three-point field goals made per game played. |
| `three_points_attempted_per_game` | numeric | The player's average three-point field goals attempted per game played. |
| `free_throws_made_per_game` | numeric | The player's average free throws made per game played. |
| `free_throws_attempted_per_game` | numeric | The player's average free throws attempted per game played. |
| `points_from_turnovers_per_game` | numeric | The player's average points from turnovers per game played. |
| `fast_break_points_per_game` | numeric | The player's average fast-break points per game played. |
| `second_chance_points_per_game` | numeric | The player's average second-chance points per game played. |
| `points_in_the_paint_per_game` | numeric | The player's average points in the paint per game played. |
| `steals_per_game` | numeric | The player's average steals per game played. |
| `total_games_played` | integer | The player's total games played over the games played. |
| `total_games_won` | integer | The player's total games won over the games played. |
| `total_games_lost` | integer | The player's total games lost over the games played. |
| `total_rebounds` | integer | The player's total rebounds over the games played. |
| `total_rebounds_offensive` | integer | The player's total offensive rebounds over the games played. |
| `total_rebounds_defensive` | integer | The player's total defensive rebounds over the games played. |
| `total_blocks` | integer | The player's total blocked shots over the games played. |
| `total_turnovers` | integer | The player's total turnovers over the games played. |
| `total_fouls` | integer | The player's total personal fouls over the games played. |
| `total_assists` | integer | The player's total assists over the games played. |
| `total_plus_minus` | integer | The player's total plus/minus (point differential while on court) over the games played. |
| `total_efficiency` | integer | The player's total efficiency (FIBA EFF) over the games played. |
| `total_play_time_in_seconds` | integer | The player's total playing time in seconds over the games played. |
| `total_points` | integer | The player's total points over the games played. |
| `total_field_goals_made` | integer | The player's total field goals made over the games played. |
| `total_field_goals_attempted` | integer | The player's total field goals attempted over the games played. |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_two_points_made` | integer | The player's total two-point field goals made over the games played. |
| `total_two_points_attempted` | integer | The player's total two-point field goals attempted over the games played. |
| `two_points_percentage` | numeric | Two-point field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_three_points_made` | integer | The player's total three-point field goals made over the games played. |
| `total_three_points_attempted` | integer | The player's total three-point field goals attempted over the games played. |
| `three_points_percentage` | numeric | Three-point field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_free_throws_made` | integer | The player's total free throws made over the games played. |
| `total_free_throws_attempted` | integer | The player's total free throws attempted over the games played. |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (over the competition; full float precision in averages). |
| `total_double_doubles` | integer | The player's total double-doubles over the games played. |
| `total_triple_doubles` | integer | The player's total triple-doubles over the games played. |
| `total_quadruple_doubles` | integer | The player's total quadruple-doubles over the games played. |
| `total_quintuple_doubles` | integer | The player's total quintuple-doubles over the games played. |
| `total_points_from_turnovers` | integer | The player's total points from turnovers over the games played. |
| `total_fast_break_points` | integer | The player's total fast-break points over the games played. |
| `total_second_chance_points` | integer | The player's total second-chance points over the games played. |
| `total_points_in_the_paint` | integer | The player's total points in the paint over the games played. |
| `total_steals` | integer | The player's total steals over the games played. |
| `rank` | integer | Rank (1 = first). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_team_staff` / `fibaGdapTeamStaff`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | FIBA team id (Int64), one per team per competition; the team the coach is registered with. |
| `team_name` | character | Team name the coach is registered with. |
| `team_code` | character | Team code (GER, USA...) the coach is registered with. |
| `person_id` | integer | FIBA person id, global across competitions and roles (player, coach, official): roster personId = play-by-play pId = game-page P_\<id\> = gdapPlayerId. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name (officials: upper case). |
| `gender` | character | Sex of the person: M or F (Male/Female on getgdapcompetitionnominationsbyid). |
| `function` | character | Role: Head Coach, Coach, Assistant Coach. |
| `is_head_coach` | integer | 1 for the head coach, 0 otherwise (an integer flag, not a boolean). |
| `is_assistant_coach` | integer | 1 for an assistant coach, else null (integer flag). |
| `is_accompanying_coach` | logical | Accompanying-coach flag; always null in the samples, values unverified. |
| `coach_display_order` | integer | Display order; null when unset. |
| `is_on_final_roster` | logical | True when on the final (12-player) roster. |
| `nationalities` | character | Nationalities (FIBA codes on player info; country objects on rosters and officials). Stored as a JSON string. |
| `coach_license_organisation_name` | character | Federation that issued the coaching license. |
| `coach_license_country_code` | character | FIBA code of the licensing federation's country. |
| `final_roster_member_status_code` | character | Roster entry status; always null in the samples, values unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_team_stats` / `fibaGdapTeamStats`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `points_per_game` | numeric | The team's average points per game played. |
| `rebounds_per_game` | numeric | The bench players' average rebounds per game played. |
| `rebounds_offensive_per_game` | numeric | The bench players' average offensive rebounds per game played. |
| `rebounds_defensive_per_game` | numeric | The bench players' average defensive rebounds per game played. |
| `assists_per_game` | numeric | The team's average assists per game played. |
| `blocks_per_game` | numeric | The team's average blocked shots per game played. |
| `turnovers_per_game` | numeric | The bench players' average turnovers per game played. |
| `fouls_per_game` | numeric | The bench players' average personal fouls per game played. |
| `plus_minus_per_game` | numeric | The team's average plus/minus (point differential while on court) per game played. |
| `efficiency_per_game` | numeric | The team's average efficiency (FIBA EFF) per game played. |
| `play_time_in_seconds_per_game` | numeric | The team's average playing time in seconds per game played. |
| `field_goals_made_per_game` | numeric | The team's average field goals made per game played. |
| `field_goals_attempted_per_game` | numeric | The team's average field goals attempted per game played. |
| `two_points_made_per_game` | numeric | The team's average two-point field goals made per game played. |
| `two_points_attempted_per_game` | numeric | The team's average two-point field goals attempted per game played. |
| `three_points_made_per_game` | numeric | The team's average three-point field goals made per game played. |
| `three_points_attempted_per_game` | numeric | The team's average three-point field goals attempted per game played. |
| `free_throws_made_per_game` | numeric | The team's average free throws made per game played. |
| `free_throws_attempted_per_game` | numeric | The team's average free throws attempted per game played. |
| `points_from_turnovers_per_game` | numeric | The team's average points from turnovers per game played. |
| `fast_break_points_per_game` | numeric | The team's average fast-break points per game played. |
| `second_chance_points_per_game` | numeric | The team's average second-chance points per game played. |
| `points_in_the_paint_per_game` | numeric | The team's average points in the paint per game played. |
| `from_bench_points_per_game` | numeric | The team's average points by bench players per game played. |
| `steals_per_game` | numeric | The team's average steals per game played. |
| `total_games_played` | integer | The bench players' total games played over the games played. |
| `total_games_won` | integer | The team's total games won over the games played. |
| `total_games_lost` | integer | The team's total games lost over the games played. |
| `total_rebounds` | integer | The bench players' total rebounds over the games played. |
| `total_rebounds_offensive` | integer | The bench players' total offensive rebounds over the games played. |
| `total_rebounds_defensive` | integer | The bench players' total defensive rebounds over the games played. |
| `total_blocks` | integer | The team's total blocked shots over the games played. |
| `total_turnovers` | integer | The bench players' total turnovers over the games played. |
| `total_fouls` | integer | The bench players' total personal fouls over the games played. |
| `total_assists` | integer | The team's total assists over the games played. |
| `total_plus_minus` | integer | The team's total plus/minus (point differential while on court) over the games played. |
| `total_efficiency` | integer | The team's total efficiency (FIBA EFF) over the games played. |
| `total_play_time_in_seconds` | integer | The team's total playing time in seconds over the games played. |
| `total_points` | integer | The team's total points over the games played. |
| `total_field_goals_made` | integer | The team's total field goals made over the games played. |
| `total_field_goals_attempted` | integer | The team's total field goals attempted over the games played. |
| `field_goals_percentage` | numeric | Field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_two_points_made` | integer | The team's total two-point field goals made over the games played. |
| `total_two_points_attempted` | integer | The team's total two-point field goals attempted over the games played. |
| `two_points_percentage` | numeric | Two-point field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_three_points_made` | integer | The team's total three-point field goals made over the games played. |
| `total_three_points_attempted` | integer | The team's total three-point field goals attempted over the games played. |
| `three_points_percentage` | numeric | Three-point field-goal percentage, 0-100 (over the competition; full float precision in averages). |
| `total_free_throws_made` | integer | The team's total free throws made over the games played. |
| `total_free_throws_attempted` | integer | The team's total free throws attempted over the games played. |
| `free_throws_percentage` | numeric | Free-throw percentage, 0-100 (over the competition; full float precision in averages). |
| `total_double_doubles` | integer | The team's total double-doubles over the games played. |
| `total_triple_doubles` | integer | The team's total triple-doubles over the games played. |
| `total_quadruple_doubles` | integer | The team's total quadruple-doubles over the games played. |
| `total_quintuple_doubles` | integer | The team's total quintuple-doubles over the games played. |
| `total_points_from_turnovers` | integer | The team's total points from turnovers over the games played. |
| `total_fast_break_points` | integer | The team's total fast-break points over the games played. |
| `total_second_chance_points` | integer | The team's total second-chance points over the games played. |
| `total_points_in_the_paint` | integer | The team's total points in the paint over the games played. |
| `total_from_bench_points` | integer | The team's total points by bench players over the games played. |
| `total_steals` | integer | The team's total steals over the games played. |
| `biggest_lead` | integer | Team's biggest lead in any game of the competition, points. |
| `bench_total_games_played` | integer | The bench players' total games played over the games played. |
| `bench_rebounds_per_game` | numeric | The bench players' average rebounds per game played. |
| `bench_rebounds_offensive_per_game` | numeric | The bench players' average offensive rebounds per game played. |
| `bench_rebounds_defensive_per_game` | numeric | The bench players' average defensive rebounds per game played. |
| `bench_turnovers_per_game` | numeric | The bench players' average turnovers per game played. |
| `bench_fouls_per_game` | numeric | The bench players' average personal fouls per game played. |
| `bench_total_rebounds` | integer | The bench players' total rebounds over the games played. |
| `bench_total_rebounds_offensive` | integer | The bench players' total offensive rebounds over the games played. |
| `bench_total_rebounds_defensive` | integer | The bench players' total defensive rebounds over the games played. |
| `bench_total_turnovers` | integer | The bench players' total turnovers over the games played. |
| `bench_total_fouls` | integer | The bench players' total personal fouls over the games played. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gdap_teams` / `fibaGdapTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — FIBA digital API and game pages

Flat (non-ESPN) wrappers for [FIBA digital API and game pages](https://www.fiba.basketball). Host: `https://www.fiba.basketball`. Each method is exposed under BOTH its snake_case name `fiba_gamepage_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.fiba`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `fiba_gamepage_box_players` / `fibaGamepageBoxPlayers` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_gamepage_box_teams` / `fibaGamepageBoxTeams` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_gamepage_lineup` / `fibaGamepageLineup` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `comp` | `parse_fiba_gamepage_lineup` | — |
| `fiba_gamepage_pbp` / `fibaGamepagePbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_gamepage_period_scores` / `fibaGamepagePeriodScores` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `comp` | `parse_fiba_gamepage_period_scores` | — |
| `fiba_gamepage_shots` / `fibaGamepageShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `comp` | `parse_fiba_gamepage_shots` | — |

### Returns — `fiba_gamepage_box_players` / `fibaGamepageBoxPlayers`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gamepage_box_teams` / `fibaGamepageBoxTeams`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gamepage_lineup` / `fibaGamepageLineup`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gamepage_pbp` / `fibaGamepagePbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gamepage_period_scores` / `fibaGamepagePeriodScores`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `points` | integer | Points the team scored in the period. |
| `points_first_five_min` | integer | Points the team scored in the first five minutes of the period (matches the play-by-play except free throws on the 5:00 boundary); null when absent. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_gamepage_shots` / `fibaGamepageShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — FIBA digital API and game pages

Flat (non-ESPN) wrappers for [FIBA digital API and game pages](https://www.fiba.basketball). Host: `https://digital-api.fiba.basketball/hapi`. Each method is exposed under BOTH its snake_case name `fiba_comps_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.fiba`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `fiba_afrobasket_editions` / `fibaAfrobasketEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_afrobasket_pbp` / `fibaAfrobasketPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_afrobasket_player_box` / `fibaAfrobasketPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_afrobasket_schedule` / `fibaAfrobasketSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_afrobasket_shots` / `fibaAfrobasketShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_afrobasket_standings` / `fibaAfrobasketStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_afrobasket_team_box` / `fibaAfrobasketTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_afrobasket_teams` / `fibaAfrobasketTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_americup_editions` / `fibaAmericupEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_americup_pbp` / `fibaAmericupPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_americup_player_box` / `fibaAmericupPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_americup_schedule` / `fibaAmericupSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_americup_shots` / `fibaAmericupShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_americup_standings` / `fibaAmericupStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_americup_team_box` / `fibaAmericupTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_americup_teams` / `fibaAmericupTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_asiacup_editions` / `fibaAsiacupEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_asiacup_pbp` / `fibaAsiacupPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_asiacup_player_box` / `fibaAsiacupPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_asiacup_schedule` / `fibaAsiacupSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_asiacup_shots` / `fibaAsiacupShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_asiacup_standings` / `fibaAsiacupStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_asiacup_team_box` / `fibaAsiacupTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_asiacup_teams` / `fibaAsiacupTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_bcl_editions` / `fibaBclEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_bcl_pbp` / `fibaBclPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_bcl_player_box` / `fibaBclPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_bcl_schedule` / `fibaBclSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_bcl_shots` / `fibaBclShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_bcl_standings` / `fibaBclStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_bcl_team_box` / `fibaBclTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_bcl_teams` / `fibaBclTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_bcla_editions` / `fibaBclaEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_bcla_pbp` / `fibaBclaPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_bcla_player_box` / `fibaBclaPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_bcla_schedule` / `fibaBclaSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_bcla_shots` / `fibaBclaShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_bcla_standings` / `fibaBclaStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_bcla_team_box` / `fibaBclaTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_bcla_teams` / `fibaBclaTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_ecw_editions` / `fibaEcwEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_ecw_pbp` / `fibaEcwPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_ecw_player_box` / `fibaEcwPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_ecw_schedule` / `fibaEcwSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_ecw_shots` / `fibaEcwShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_ecw_standings` / `fibaEcwStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_ecw_team_box` / `fibaEcwTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_ecw_teams` / `fibaEcwTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_elw_editions` / `fibaElwEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_elw_pbp` / `fibaElwPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_elw_player_box` / `fibaElwPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_elw_schedule` / `fibaElwSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_elw_shots` / `fibaElwShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_elw_standings` / `fibaElwStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_elw_team_box` / `fibaElwTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_elw_teams` / `fibaElwTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_eurobasket_editions` / `fibaEurobasketEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_eurobasket_pbp` / `fibaEurobasketPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_eurobasket_player_box` / `fibaEurobasketPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_eurobasket_schedule` / `fibaEurobasketSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_eurobasket_shots` / `fibaEurobasketShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_eurobasket_standings` / `fibaEurobasketStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_eurobasket_team_box` / `fibaEurobasketTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_eurobasket_teams` / `fibaEurobasketTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_icup_editions` / `fibaIcupEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_icup_pbp` / `fibaIcupPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_icup_player_box` / `fibaIcupPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_icup_schedule` / `fibaIcupSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_icup_shots` / `fibaIcupShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_icup_standings` / `fibaIcupStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_icup_team_box` / `fibaIcupTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_icup_teams` / `fibaIcupTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_oly_editions` / `fibaOlyEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_oly_pbp` / `fibaOlyPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_oly_player_box` / `fibaOlyPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_oly_schedule` / `fibaOlySchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_oly_shots` / `fibaOlyShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_oly_standings` / `fibaOlyStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_oly_team_box` / `fibaOlyTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_oly_teams` / `fibaOlyTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_wafrobasket_editions` / `fibaWafrobasketEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_wafrobasket_pbp` / `fibaWafrobasketPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_wafrobasket_player_box` / `fibaWafrobasketPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_wafrobasket_schedule` / `fibaWafrobasketSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_wafrobasket_shots` / `fibaWafrobasketShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_wafrobasket_standings` / `fibaWafrobasketStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_wafrobasket_team_box` / `fibaWafrobasketTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_wafrobasket_teams` / `fibaWafrobasketTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_wamericup_editions` / `fibaWamericupEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_wamericup_pbp` / `fibaWamericupPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_wamericup_player_box` / `fibaWamericupPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_wamericup_schedule` / `fibaWamericupSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_wamericup_shots` / `fibaWamericupShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_wamericup_standings` / `fibaWamericupStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_wamericup_team_box` / `fibaWamericupTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_wamericup_teams` / `fibaWamericupTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_wasiacup_editions` / `fibaWasiacupEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_wasiacup_pbp` / `fibaWasiacupPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_wasiacup_player_box` / `fibaWasiacupPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_wasiacup_schedule` / `fibaWasiacupSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_wasiacup_shots` / `fibaWasiacupShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_wasiacup_standings` / `fibaWasiacupStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_wasiacup_team_box` / `fibaWasiacupTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_wasiacup_teams` / `fibaWasiacupTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_wc_editions` / `fibaWcEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_wc_pbp` / `fibaWcPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_wc_player_box` / `fibaWcPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_wc_schedule` / `fibaWcSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_wc_shots` / `fibaWcShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_wc_standings` / `fibaWcStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_wc_team_box` / `fibaWcTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_wc_teams` / `fibaWcTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_weurobasket_editions` / `fibaWeurobasketEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_weurobasket_pbp` / `fibaWeurobasketPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_weurobasket_player_box` / `fibaWeurobasketPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_weurobasket_schedule` / `fibaWeurobasketSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_weurobasket_shots` / `fibaWeurobasketShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_weurobasket_standings` / `fibaWeurobasketStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_weurobasket_team_box` / `fibaWeurobasketTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_weurobasket_teams` / `fibaWeurobasketTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_woly_editions` / `fibaWolyEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_woly_pbp` / `fibaWolyPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_woly_player_box` / `fibaWolyPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_woly_schedule` / `fibaWolySchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_woly_shots` / `fibaWolyShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_woly_standings` / `fibaWolyStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_woly_team_box` / `fibaWolyTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_woly_teams` / `fibaWolyTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |
| `fiba_wwc_editions` / `fibaWwcEditions` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionsbyseasonsandcompetitionmarketingname` | — | `season`, `to_season` | `parse_fiba_gdap_editions` | — |
| `fiba_wwc_pbp` / `fibaWwcPbp` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_pbp` | — |
| `fiba_wwc_player_box` / `fibaWwcPlayerBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_players` | — |
| `fiba_wwc_schedule` / `fibaWwcSchedule` | `https://digital-api.fiba.basketball/hapi/getgdapgamesbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_schedule` | — |
| `fiba_wwc_shots` / `fibaWwcShots` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_shots` | — |
| `fiba_wwc_standings` / `fibaWwcStandings` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionfinalstandingbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_final_standings` | — |
| `fiba_wwc_team_box` / `fibaWwcTeamBox` | `https://www.fiba.basketball/en/games/{game_id}` | `game_id`\* | `season`, `comp` | `parse_fiba_gamepage_box_teams` | — |
| `fiba_wwc_teams` / `fibaWwcTeams` | `https://digital-api.fiba.basketball/hapi/getgdapcompetitionteamsbycompetitionid` | — | `season`, `comp` | `parse_fiba_gdap_teams` | — |

### Returns — `fiba_afrobasket_editions` / `fibaAfrobasketEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_afrobasket_pbp` / `fibaAfrobasketPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_afrobasket_player_box` / `fibaAfrobasketPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_afrobasket_schedule` / `fibaAfrobasketSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_afrobasket_shots` / `fibaAfrobasketShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_afrobasket_standings` / `fibaAfrobasketStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_afrobasket_team_box` / `fibaAfrobasketTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_afrobasket_teams` / `fibaAfrobasketTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_americup_editions` / `fibaAmericupEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_americup_pbp` / `fibaAmericupPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_americup_player_box` / `fibaAmericupPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_americup_schedule` / `fibaAmericupSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_americup_shots` / `fibaAmericupShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_americup_standings` / `fibaAmericupStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_americup_team_box` / `fibaAmericupTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_americup_teams` / `fibaAmericupTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_asiacup_editions` / `fibaAsiacupEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_asiacup_pbp` / `fibaAsiacupPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_asiacup_player_box` / `fibaAsiacupPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_asiacup_schedule` / `fibaAsiacupSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_asiacup_shots` / `fibaAsiacupShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_asiacup_standings` / `fibaAsiacupStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_asiacup_team_box` / `fibaAsiacupTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_asiacup_teams` / `fibaAsiacupTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcl_editions` / `fibaBclEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcl_pbp` / `fibaBclPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcl_player_box` / `fibaBclPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcl_schedule` / `fibaBclSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcl_shots` / `fibaBclShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcl_standings` / `fibaBclStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcl_team_box` / `fibaBclTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcl_teams` / `fibaBclTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcla_editions` / `fibaBclaEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcla_pbp` / `fibaBclaPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcla_player_box` / `fibaBclaPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcla_schedule` / `fibaBclaSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcla_shots` / `fibaBclaShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcla_standings` / `fibaBclaStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcla_team_box` / `fibaBclaTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_bcla_teams` / `fibaBclaTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_ecw_editions` / `fibaEcwEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_ecw_pbp` / `fibaEcwPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_ecw_player_box` / `fibaEcwPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_ecw_schedule` / `fibaEcwSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_ecw_shots` / `fibaEcwShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_ecw_standings` / `fibaEcwStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_ecw_team_box` / `fibaEcwTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_ecw_teams` / `fibaEcwTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_elw_editions` / `fibaElwEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_elw_pbp` / `fibaElwPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_elw_player_box` / `fibaElwPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_elw_schedule` / `fibaElwSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_elw_shots` / `fibaElwShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_elw_standings` / `fibaElwStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_elw_team_box` / `fibaElwTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_elw_teams` / `fibaElwTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_eurobasket_editions` / `fibaEurobasketEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_eurobasket_pbp` / `fibaEurobasketPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_eurobasket_player_box` / `fibaEurobasketPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_eurobasket_schedule` / `fibaEurobasketSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_eurobasket_shots` / `fibaEurobasketShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_eurobasket_standings` / `fibaEurobasketStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_eurobasket_team_box` / `fibaEurobasketTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_eurobasket_teams` / `fibaEurobasketTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_icup_editions` / `fibaIcupEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_icup_pbp` / `fibaIcupPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_icup_player_box` / `fibaIcupPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_icup_schedule` / `fibaIcupSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_icup_shots` / `fibaIcupShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_icup_standings` / `fibaIcupStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_icup_team_box` / `fibaIcupTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_icup_teams` / `fibaIcupTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_oly_editions` / `fibaOlyEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_oly_pbp` / `fibaOlyPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_oly_player_box` / `fibaOlyPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_oly_schedule` / `fibaOlySchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_oly_shots` / `fibaOlyShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_oly_standings` / `fibaOlyStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_oly_team_box` / `fibaOlyTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_oly_teams` / `fibaOlyTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wafrobasket_editions` / `fibaWafrobasketEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wafrobasket_pbp` / `fibaWafrobasketPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wafrobasket_player_box` / `fibaWafrobasketPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wafrobasket_schedule` / `fibaWafrobasketSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wafrobasket_shots` / `fibaWafrobasketShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wafrobasket_standings` / `fibaWafrobasketStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wafrobasket_team_box` / `fibaWafrobasketTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wafrobasket_teams` / `fibaWafrobasketTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wamericup_editions` / `fibaWamericupEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wamericup_pbp` / `fibaWamericupPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wamericup_player_box` / `fibaWamericupPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wamericup_schedule` / `fibaWamericupSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wamericup_shots` / `fibaWamericupShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wamericup_standings` / `fibaWamericupStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wamericup_team_box` / `fibaWamericupTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wamericup_teams` / `fibaWamericupTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wasiacup_editions` / `fibaWasiacupEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wasiacup_pbp` / `fibaWasiacupPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wasiacup_player_box` / `fibaWasiacupPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wasiacup_schedule` / `fibaWasiacupSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wasiacup_shots` / `fibaWasiacupShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wasiacup_standings` / `fibaWasiacupStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wasiacup_team_box` / `fibaWasiacupTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wasiacup_teams` / `fibaWasiacupTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wc_editions` / `fibaWcEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wc_pbp` / `fibaWcPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wc_player_box` / `fibaWcPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wc_schedule` / `fibaWcSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wc_shots` / `fibaWcShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wc_standings` / `fibaWcStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wc_team_box` / `fibaWcTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wc_teams` / `fibaWcTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_weurobasket_editions` / `fibaWeurobasketEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_weurobasket_pbp` / `fibaWeurobasketPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_weurobasket_player_box` / `fibaWeurobasketPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_weurobasket_schedule` / `fibaWeurobasketSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_weurobasket_shots` / `fibaWeurobasketShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_weurobasket_standings` / `fibaWeurobasketStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_weurobasket_team_box` / `fibaWeurobasketTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_weurobasket_teams` / `fibaWeurobasketTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_woly_editions` / `fibaWolyEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_woly_pbp` / `fibaWolyPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_woly_player_box` / `fibaWolyPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_woly_schedule` / `fibaWolySchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_woly_shots` / `fibaWolyShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_woly_standings` / `fibaWolyStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_woly_team_box` / `fibaWolyTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_woly_teams` / `fibaWolyTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wwc_editions` / `fibaWwcEditions`

| col_name | type | description |
|---|---|---|
| `hosts` | character | Host countries with their cities. Stored as a JSON string. |
| `competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `start` | character | First day, YYYY-MM-DD. |
| `end` | character | Last day, YYYY-MM-DD. |
| `status` | character | Competition status: In Progress, Completed, Closed. |
| `age_category` | character | Age category (Senior, Under 16...). |
| `gender` | character | Men or Women: the gender of the competition. |
| `fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_type` | character | National Teams or Clubs. |
| `competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `official_flag_item_code` | character | Official-status code: O = official. |
| `official_flag_item_name` | character | Official-status label. |
| `official` | character | Official-status label. |
| `discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_marketing_name_code` | character | Family code; null in every sample. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wwc_pbp` / `fibaWwcPbp`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `wall_time_ms` | integer | Wall-clock time of the action, Unix epoch milliseconds. |
| `score_a` | integer | Team A score after the action. |
| `score_b` | integer | Team B score after the action. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `action_family` | character | Action family: shot, subst, timeout, periods, and 'unknwown' (FIBA's spelling) for every other action. |
| `description` | character | English action text ('3pt jump shot missed', 'defensive rebound'); null on most OVR actions. |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `player2_id` | integer | FIBA person id (Int64) of the second player on a substitution; null when the game does not record it (the refs note FLS only, but the Paris 2024 final, an OVR game, carries it and the FLS games sampled leave it null). |
| `sub_direction` | character | Substitution direction: IN or OUT; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wwc_player_box` / `fibaWwcPlayerBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `first_name` | character | Given name(s) as registered with FIBA. |
| `last_name` | character | Last name as registered with FIBA. |
| `jersey` | character | Jersey number as a string. |
| `position` | character | Playing position code from the lineup card (PG, SG, SF, PF, C). |
| `is_captain` | logical | True for the team captain. |
| `is_starter` | logical | True for the starting five. |
| `has_played` | logical | True when the player got on the court. |
| `minutes` | character | Minutes played as an 'm:ss' string ('0:0' = did not play). |
| `seconds_played` | integer | Seconds played, derived from minutes. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `plus_minus` | integer | Plus/minus: the team's point differential while the player was on the court. |
| `cb` | logical | Boolean flag, false on every sampled player; meaning unverified. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wwc_schedule` / `fibaWwcSchedule`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id, global across competitions (GDAP key space): gdapGameId, the \<gameId\> of a game-page URL. |
| `game_name` | character | Technical game name '\<roundId\>-\<groupPairingCode\>-\<gameNumber\>'. |
| `game_number` | character | Game number within the round or pairing (a string: '1', 'A'). |
| `status_code` | character | Game status code: VALID (validated result), CLOS (closed, pre-2000 rows). |
| `team_a_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_a_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_a_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as OOST). |
| `team_a_official_name` | character | Official name of team A: the country for a national team, the club for a club team. |
| `team_a_short_name` | character | Short name of team A: the country code for a national team, the club's short name for a club. |
| `team_b_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_b_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `team_b_code` | character | Team code (national: FIBA country code; club: a club abbreviation such as NANT). |
| `team_b_official_name` | character | Official name of team B: the country for a national team, the club for a club team. |
| `team_b_short_name` | character | Short name of team B: the country code for a national team, the club's short name for a club. |
| `team_a_score` | integer | Final score of team A. |
| `team_b_score` | integer | Final score of team B. |
| `is_live` | logical | True while the game is being played. |
| `current_period` | character | Last period reached ('Q4', 'OT1'). |
| `chrono` | character | Game clock of the current period, 'mm:ss' ('00:00' when finished). |
| `live_game_status` | integer | Live state code: 999 on every finished game; 5 seen on a finished 2024 youth game; mapping unverified. |
| `current_period_status` | character | State of the current period: E = ended (the only value sampled). |
| `host_city` | character | City of the venue. |
| `host_country` | character | Country of the venue (name; a FIBA code in getgdapgameswithleaderdetailsbyteamid). |
| `host_country_code` | character | FIBA code of the venue's country. |
| `venue_id` | integer | Venue id (GDAP key space; 0 = unknown). |
| `venue_name` | character | Name of the arena the game is played in. |
| `game_date_time` | character | Tip-off in venue-local wall-clock time, ISO 8601 without offset (T00:00:00 when hasTimeGameDateTime is false). |
| `game_date_time_utc` | character | Tip-off in UTC, ISO 8601 without the Z. |
| `has_time_game_date_time` | logical | False when only the date is known (the time part is then 00:00:00). |
| `iana_time_zone` | character | IANA time zone of the venue. |
| `utc_offset` | numeric | Venue UTC offset at tip-off, in hours (Float64: a half-hour zone such as India +5.5 or Adelaide +9.5 is a fraction; whole hours in every sample). |
| `is_postponed` | logical | True when the game was postponed. |
| `is_played_behind_closed_doors` | logical | True when played without spectators. |
| `venue_capacity` | integer | Venue capacity (0 = unknown). |
| `spectators` | integer | Attendance at the game, as recorded by FIBA. |
| `statistic_system` | character | Live-stats system that scored the game: OVR (FIBA's Olympic/World Cup system), FLS (FIBA LiveStats), null before about 2006. |
| `group_id` | character | Group id (GDAP key space). |
| `group_pairing_code` | character | Group letter (group play) or pairing number (knockout bracket slot). |
| `round_round_id` | integer | Round id (GDAP key space, unique across competitions); the first segment of gameName. |
| `round_round_code` | character | Round code (GP group phase, QF, SF, F final, RS regular season, CL17-32 classification...). |
| `round_round_name` | character | Round label (Group Phase, Quarter-Finals, Final...). |
| `round_round_number` | integer | Round number within the competition (1-based). |
| `round_round_type` | character | Round type label: Group Round, Non Group Round, Super Round (getgdapgamesbycompetitionid uses the code G/NG here). |
| `round_round_status_code` | character | Round status: COMPL completed, PROGR in progress, CLOS closed. |
| `round_game_system` | character | Pairing system label (Single, Home and Away, Best of 3). |
| `round_game_system_code` | character | Pairing system code: S single game, HA home and away, BOF3 best of three. |
| `round_start_date` | character | Round start, local date-time. |
| `round_end_date` | character | Round end, local date-time (23:59:59.9999999 on the last day). |
| `round_round_kind` | character | Standard Round or Qualifiers. |
| `round_round_order` | integer | Display order of the round. |
| `competition_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `competition_competition_code` | character | Competition code (WMM men's World Cup, WOLYM, BCL, ELW...). |
| `competition_season` | integer | Season key, three rules: the END year for club competitions (BCL 2024-25 = 2025) and the event year for national-team events (World Cup 2023 = 2023), both equal to the sdv season key; qualifiers carry the TARGET tournament year, not the year played (World Cup 2027 qualifiers played in 2025 = 2027, EuroBasket 2029 pre-qualifiers = 2029), whose sdv mapping is an open Phase B decision. |
| `competition_official_name` | character | Edition title (FIBA Basketball World Cup; Paris 2024 Men's Olympic Basketball Tournament). |
| `competition_start` | character | First day, YYYY-MM-DD. |
| `competition_end` | character | Last day, YYYY-MM-DD. |
| `competition_status` | character | Competition status: In Progress, Completed, Closed. |
| `competition_age_category` | character | Age category (Senior, Under 16...). |
| `competition_gender` | character | Men or Women: the gender of the competition. |
| `competition_fiba_zone` | character | FIBA zone the competition belongs to (World, Europe, Americas...). |
| `competition_zone_information_zone_id` | integer | FIBA zone id (1 = World, 23 = Europe; zone table key space). |
| `competition_zone_information_zone_official_name` | character | Official name of the competition's FIBA zone (FIBA Europe, FIBA Americas, World). |
| `competition_zone_information_zone_code` | character | Zone code (W, E, AF, AM, AS, OC). |
| `competition_zone_information_top_zone_id` | integer | Parent zone id; null for top zones. |
| `competition_zone_information_top_zone_official_name` | character | Parent zone name; always null in the samples, values unverified. |
| `competition_zone_information_top_zone_code` | character | Parent zone code; always null in the samples, values unverified. |
| `competition_competition_type` | character | National Teams or Clubs. |
| `competition_competition_category_is_league` | logical | True for league-format club competitions. |
| `competition_competition_category_age_type` | character | Age type code: S senior, U16. |
| `competition_competition_category_code` | character | Category code (WC World Cup, OLY Olympic Tournament, CCC-1 continental club tier 1). |
| `competition_competition_category_name` | character | Name of the competition's category (FIBA Basketball World Cup, Olympic Basketball Tournament...). |
| `competition_official_flag_item_code` | character | Official-status code: O = official. |
| `competition_official_flag_item_name` | character | Official-status label. |
| `competition_official` | character | Official-status label. |
| `competition_discipline` | character | Discipline (Basketball; 3x3 is a separate platform). |
| `competition_competition_marketing_name_competition_marketing_name_id` | integer | Competition family id (201 = World Cup, 112 = BCL tier 1, 211 = EuroLeague Women); the \<histId\> of /en/history/ pages. |
| `competition_competition_marketing_name_marketing_name` | character | Competition family name; slugified it is the \<histSlug\> of /en/history/ pages. |
| `competition_competition_marketing_name_code` | character | Family code; null in every sample. |
| `game_statistic_status_code` | character | Box-score validation status: VALID. |
| `game_play_by_play_status_code` | character | Play-by-play availability flag: VALID or EMPTY. UNRELIABLE: World Cup 2014 and EuroBasket 2017 say EMPTY but their game pages carry full play-by-play; always check the page. |
| `game_result_status_code` | character | Result validation status: VALID. |
| `game_result_additional_information` | character | Free-text result note (forfeit, overtime remark); null when none. |
| `window_code` | character | Qualifier window code; null otherwise. |
| `window_name` | character | Qualifier window name; null otherwise. |
| `team_a_from` | character | How team A qualified for this slot ('Winner of Game 87', '1st of group C'); null in group play. |
| `team_b_from` | character | How team B qualified for this slot ('Winner of Game 88', '2nd of group A'); null in group play. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wwc_shots` / `fibaWwcShots`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `period` | character | Period name: Q1..Q4, then OT1, OT2... |
| `period_number` | integer | 1-based position of the period in the game. |
| `action_id` | character | Action id (String): '\<n\>:\<seq\>' in OVR games (3:0015), a sequence number in FLS games; unique within the game. |
| `order` | integer | Sort key within the period (OVR: 1, 2, ...; FLS: 1000, 2000, ...); null on some period events. |
| `clock` | character | Game clock: time REMAINING in the period, 'm:ss', counting down from 10:00 (5:00 in overtime). |
| `clock_seconds` | integer | Seconds remaining in the period, derived from clock. |
| `action_code` | character | Action code: P2 two-point shot, P3 three-point shot, FT free throw, REB rebound, TREB team rebound, ASS assist, ST steal, BS block, TO turnover, TTO team turnover, FOUL foul, RFOUL foul drawn, SUBST substitution, TIMO timeout, plus period events (STARTG, STARTP, ENDP, ENDG). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `player_id` | integer | FIBA person id (Int64), global across competitions and roles: the page's P_\<id\>, play-by-play pId, roster personId and fiba_gdap_roster.player_id. |
| `shot_type` | character | Shot type derived from action_code: 2PT, 3PT or FT; null on other actions. |
| `points_attempted` | integer | Points the attempt was worth (2, 3 or 1), made or not; null on other actions. |
| `made` | logical | True when the shot went in (two-pointers, three-pointers and free throws only; null otherwise). |
| `shot_x` | integer | Shot x, integer pixels on a half-court image across the court width (observed 0-278, basket near x = 139). Present only on shots; free throws are 0. Which sideline is x = 0 and the scale are UNVERIFIED. |
| `shot_y` | integer | Shot y, integer pixels from the baseline (y = 0) towards midcourt (observed 0-224, basket near y = 25); both teams' shots are drawn on one basket. Free throws are 0. Scale UNVERIFIED. |
| `has_location` | logical | True when shot_x / shot_y locate the shot (two- and three-pointers); False for free throws (always 0, 0); null on other actions. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wwc_standings` / `fibaWwcStandings`

| col_name | type | description |
|---|---|---|
| `competition_id` | integer | FIBA competition id (Int64) the final ranking belongs to; the comp argument. |
| `final_rank` | integer | Final rank in the competition. |
| `team_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `team_short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `team_profile` | character | Team profile; null in this route. |
| `team_status_code` | character | Team entry status; always null in the samples, values unverified. |
| `team_status_name` | character | Team entry status label; always null in the samples, values unverified. |
| `team_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wwc_team_box` / `fibaWwcTeamBox`

| col_name | type | description |
|---|---|---|
| `game_id` | integer | FIBA game id (Int64), global across competitions: gdapGameId, the \<gameId\> of a game-page URL. |
| `competition_id` | integer | FIBA competition id (Int64) of the game's edition; the comp argument. |
| `statistic_system` | character | Live-stats system of the game: OVR (World Cup, Olympics) or FLS (club competitions, most qualifiers); they differ in the play-by-play action ids, order and text. |
| `team_side` | character | A or B: whether the row is the schedule's team A or team B (null when the page does not say). |
| `organisation_id` | integer | Stable federation or club id (Int64) of the team, the same in every competition (64 = Germany); the page's T_\<id\> and the play-by-play oId. NOT the per-competition team_id. |
| `score` | integer | Team final score. |
| `points` | integer | Points scored in the game. |
| `fg_made` | integer | Field goals made (2 + 3 points). |
| `fg_attempted` | integer | Field goals attempted (2 + 3 points). |
| `fg_pct` | numeric | Field-goal percentage, 0-100. |
| `fg2_made` | integer | Two-point field goals made. |
| `fg2_attempted` | integer | Two-point field goals attempted. |
| `fg2_pct` | numeric | Two-point field-goal percentage, 0-100. |
| `fg3_made` | integer | Three-point field goals made. |
| `fg3_attempted` | integer | Three-point field goals attempted. |
| `fg3_pct` | numeric | Three-point field-goal percentage, 0-100. |
| `ft_made` | integer | Free throws made. |
| `ft_attempted` | integer | Free throws attempted. |
| `ft_pct` | numeric | Free-throw percentage, 0-100. |
| `reb_offensive` | integer | Offensive rebounds. |
| `reb_defensive` | integer | Defensive rebounds. |
| `reb_total` | integer | Total rebounds (a team row includes the team rebounds team_reb_total). |
| `assists` | integer | Assists credited in the game. |
| `steals` | integer | Steals credited in the game. |
| `blocks` | integer | Blocked shots (blocks made). |
| `blocks_received` | integer | Own shots blocked by the opponent (blocks received). |
| `turnovers` | integer | Turnovers (a team row includes the team turnovers team_turnovers). |
| `fouls` | integer | Personal fouls (a team row includes the team fouls team_fouls). |
| `fouls_drawn` | integer | Fouls drawn in the game. |
| `paint_fg_made` | integer | Field goals made in the paint (team points_in_paint = 2 x paint_fg_made on every sampled game). |
| `paint_fg_attempted` | integer | Field goals attempted in the paint. |
| `paint_fg_pct` | numeric | Field-goal percentage in the paint, 0-100. |
| `efficiency` | integer | Efficiency (FIBA EFF: points + rebounds + assists + steals + blocks - missed field goals - missed free throws - turnovers). |
| `biggest_lead` | integer | Biggest lead, points. |
| `biggest_lead_score` | character | Score when the biggest lead was reached, 'A-B' string (spacing varies; empty when the team never led). |
| `biggest_run` | integer | Biggest scoring run, points. |
| `biggest_run_score` | character | Score of the biggest scoring run, 'x-y' string; exact meaning unverified. |
| `fast_break_points` | integer | Fast-break points. |
| `points_off_turnovers` | integer | Points scored after turnovers. |
| `bench_points` | integer | Points from the bench (the sum of the non-starters' points). |
| `points_in_paint` | integer | Points in the paint (2 x paint_fg_made). |
| `second_chance_points` | integer | Second-chance points. |
| `a_act` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_ACT). |
| `a_foul` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_FOUL). |
| `a_tod` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOD). |
| `a_tot` | integer | Always 0 in the samples; meaning unverified (FIBA stat code A_TOT). |
| `team_reb_offensive` | integer | Team offensive rebounds, credited to no player. |
| `team_reb_defensive` | integer | Team defensive rebounds, credited to no player. |
| `team_reb_total` | integer | Team rebounds (total rebounds minus the players' sum). |
| `team_fouls` | integer | Team (bench/coach) fouls (personal fouls minus the players' sum). |
| `team_turnovers` | integer | Team turnovers (turnovers minus the players' sum). |
| `team_bench_points_flag` | integer | Bench points in FLS games (equal to bench_points); 0 in OVR games (FIBA stat code T_PFB). |
| `time_led` | character | Time the team led, 'mm:ss' string. |
| `lead_changes` | integer | Lead changes in the game (game-level; repeats on both team rows). |
| `times_tied` | integer | Times the score was tied (game-level; repeats on both team rows). |
| `duration` | character | Game duration as an 'h:mm' string (game-level; repeats on both team rows). |
| `attendance` | integer | Attendance (game-level; repeats on both team rows). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fiba_wwc_teams` / `fibaWwcTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `team_code` | character | Team abbreviation (FIBA country code or club abbreviation). |
| `short_name` | character | Short team name: the country code for a national team, the club's short name for a club. |
| `profile_team_id` | integer | Competition team id: one per team per competition (Germany = 279569 at the 2023 World Cup, 281545 at Paris 2024). Joins getgdapcompetitionteamrosterbyteamid / getgdapcompetitionteamstatisticsbyteamid gdapTeamId; not an organisationId. |
| `profile_organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |
| `profile_name` | character | Team name as registered for the competition. |
| `profile_code` | character | Team code (FIBA country code or club abbreviation). |
| `profile_country_name` | character | Country of the team, in English. |
| `profile_country_code` | character | Country FIBA code. |
| `profile_gender` | character | Men or Women: the gender of the team's competition. |
| `profile_facebook` | character | Facebook handle or URL; always null in the samples, values unverified. |
| `profile_twitter` | character | X/Twitter handle; always null in the samples, values unverified. |
| `profile_instagram` | character | Instagram handle; always null in the samples, values unverified. |
| `profile_website` | character | The team's website address. |
| `profile_you_tube` | character | YouTube handle; always null in the samples, values unverified. |
| `profile_final_ranking` | integer | Final rank in the competition. |
| `profile_points_per_game` | numeric | The team's average points per game played. |
| `profile_rebounds_per_game` | numeric | The team's average rebounds per game played. |
| `profile_assists_per_game` | numeric | The team's average assists per game played. |
| `profile_rank_points_per_game` | numeric | Rank in the competition by points per game (1 = highest). |
| `profile_rank_rebounds_per_game` | numeric | Rank in the competition by rebounds per game (1 = highest). |
| `profile_rank_assists_per_game` | numeric | Rank in the competition by assists per game (1 = highest). |
| `profile_total_games_won` | integer | The team's total games won over the games played. |
| `profile_total_games_lost` | integer | The team's total games lost over the games played. |
| `profile_social_networks` | character | Social-network handles. Stored as a JSON string. |
| `profile_competition_id` | integer | FIBA competition id (GDAP key space): one per edition (2023 World Cup = 208182, BCL 2024-25 = 208850); gdapCompetitionId. |
| `status_code` | character | Team entry status: APPR approved. |
| `status_name` | character | Team entry status label (Approved). |
| `organisation_id` | integer | Organization id, stable across competitions and seasons: the national federation for a national team (64 = Germany), the club for a club team (396 = Filou Oostende). Same key space as nationalFederationId, clubId, play-by-play oId and the game page's T_\<id\>. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/fiba_gdap.yaml (vendored from sdv-py) + tools/codegen/endpoints/fiba_gamepage.yaml (vendored from sdv-py) + tools/codegen/endpoints/fiba_comps.yaml (JS-owned) — see [How this library is built](/docs/architecture/flat-vendored)._
