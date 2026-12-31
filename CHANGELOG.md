# Changelog

All notable changes to `sportsdataverse` (Node.js) are documented here. The
docs-site copy lives at [`docs/src/pages/CHANGELOG.md`](docs/src/pages/CHANGELOG.md)
and renders at <https://js.sportsdataverse.org/CHANGELOG>.

## 5.0.0 (not yet on npm)

> **Breaking changes in this major release:** [`espn_<league>_teams_core` parsed: `$ref`, not `team_$ref`](#espn_league_teams_core-parsed-the-team-url-column-is-ref-not-team_ref), [`espn_<league>_player_injuries` requires `season`](#espn_league_player_injuries-requires-season), [`espn_<league>_player_injuries` is removed for ten leagues](#espn_league_player_injuries-is-removed-for-ten-leagues), [`espn_mbb_scoreboard` and `espn_wbb_scoreboard` default to `groups: 50`](#espn_mbb_scoreboard-and-espn_wbb_scoreboard-default-to-groups-50), [`espn_<league>_players_index`: `active: null` sends no `active`](#espn_league_players_index-active-null-sends-no-active), [`espn_<league>_game_propbets` requires `provider_id`](#espn_league_game_propbets-requires-provider_id), [`espn_<league>_season_qbr`, `_season_qbr_week` and `_player_vs_player` parsed: one row per stat](#espn_league_season_qbr-_season_qbr_week-and-_player_vs_player-parsed-one-row-per-stat), [KenPom parsed: the jersey column is `jersey`, and the depth chart's ids and jerseys are text](#kenpom-parsed-the-jersey-column-is-jersey-and-the-depth-charts-ids-and-jerseys-are-text), [Four cfb usage loaders start later](#four-cfb-usage-loaders-start-later), [18 Baseball Savant leaderboards take one `year` or `type` per call](#18-baseball-savant-leaderboards-take-one-year-or-type-per-call), [An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`](#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror), [Yahoo tennis and golf tournament calls parsed: matches and events, not wrapper rows](#yahoo-tennis-and-golf-tournament-calls-parsed-matches-and-events-not-wrapper-rows), [Yahoo college football odds parsed: one row per game](#yahoo-college-football-odds-parsed-one-row-per-game), [Five row types of ASA, MLS and NWSL are renamed after their table](#five-row-types-of-asa-mls-and-nwsl-are-renamed-after-their-table), [Baseball Savant park factors: counts and indexes are numbers, not text](#baseball-savant-park-factors-counts-and-indexes-are-numbers-not-text), [HockeyTech play-by-play: `x_coord` and `y_coord` are rink feet](#hockeytech-play-by-play-x_coord-and-y_coord-are-rink-feet), [HockeyTech play-by-play: `clock` at whole minutes, later overtimes, and null meta ids](#hockeytech-play-by-play-clock-at-whole-minutes-later-overtimes-and-null-meta-ids), [HockeyTech play-by-play: penalty shots, shootouts, blockers and second players are filled](#hockeytech-play-by-play-penalty-shots-shootouts-blockers-and-second-players-are-filled), [`resolveSeasonId('pwhl')` rejects with the fetch error when the seasons feed fails](#resolveseasonidpwhl-rejects-with-the-fetch-error-when-the-seasons-feed-fails), [`yahoo_editorial_boxscore` and `yahoo_editorial_scoreboard` are removed](#yahoo_editorial_boxscore-and-yahoo_editorial_scoreboard-are-removed), [NBA and WNBA Stats season and career highs parsed: the column is `stat_value`, not `stats_value`](#nba-and-wnba-stats-season-and-career-highs-parsed-the-column-is-stat_value-not-stats_value), [CFB and NFL calls with a `week` send the regular season](#cfb-and-nfl-calls-with-a-week-send-the-regular-season), [`load_cfb_pbp`: `yds_penalty` is a number, not text](#load_cfb_pbp-yds_penalty-is-a-number-not-text), [Six columns of three loader row types are retyped](#six-columns-of-three-loader-row-types-are-retyped), [Two college play-by-play row types lose seven columns](#two-college-play-by-play-row-types-lose-seven-columns), [Two college football loader row types change seven columns](#two-college-football-loader-row-types-change-seven-columns), [NBA and WNBA Stats calls reject a `GameID` that is not a whole number](#nba-and-wnba-stats-calls-reject-a-gameid-that-is-not-a-whole-number), [247Sports site pages parsed: jerseys, colors and postal codes are text](#247sports-site-pages-parsed-jerseys-colors-and-postal-codes-are-text), [Cricket defaults to the IPL, and `espn_<league>_player_awards` returns every award](#cricket-defaults-to-the-ipl-and-espn_league_player_awards-returns-every-award), [Baseball Savant and Torvik calls reject when the site answers with an error page](#baseball-savant-and-torvik-calls-reject-when-the-site-answers-with-an-error-page), [Boolean query params read text: `"false"` is false, and other text rejects](#boolean-query-params-read-text-false-is-false-and-other-text-rejects).

### BREAKING

#### `espn_<league>_teams_core` parsed: the team URL column is `$ref`, not `team_$ref`

_#144_

- **ESPN:** `espn_<league>_teams_core({ parsed: true })` names its team URL column `$ref`, not `team_$ref` (mirrors sdv-py #1484): it reads the Core v2 team index with `parse_items`, where it used the Site v2 `parse_teams`. Read `row['$ref']` where you read `row['team_$ref']`. sdv-py also adds `count` and `page_count` columns; the JS rows do not carry them. Raw mode is unchanged.

#### `espn_<league>_player_injuries` requires `season`

_#144_

- **ESPN:** `espn_<league>_player_injuries` (Core v2) takes a required `season` and requests `/seasons/{season}/athletes/{athlete_id}/injuries`; the unseasoned path answered 404 (a `NoDataError`). It takes `limit` and `page` (mirrors sdv-py #1484). A call without `season` is now a TypeScript type error and throws a missing-parameter error at runtime; since the old route never answered, no working call breaks.

#### `espn_<league>_player_injuries` is removed for ten leagues

_#146 (mirrors sdv-py #1508)_

- **ESPN:** `espn_{mls,ligamx,ucl,uel,nwsl,wc,wwc,college_baseball,college_softball,cfl}_player_injuries` no longer exist: the ten functions and their camelCase twins (`espnMlsPlayerInjuries` and so on), and the pre-v4 `athlete_injuries` aliases of those ten. Calling one throws a `TypeError` (not a function); `sdv.mls.espn_mls_player_injuries` is `undefined`, and in TypeScript it is a compile error (property does not exist). ESPN Core v2 `/seasons/{season}/athletes/{athlete_id}/injuries` answered HTTP 500 for every athlete tried (2026-12-04/05) in nine leagues (MLS, Liga MX, UEFA Champions League, UEFA Europa League, NWSL, Women's World Cup, World Cup, college baseball, college softball), and lists no CFL athletes. Every other league keeps the wrapper, including `soccer` (the generic catch-all, slug `eng.1`) and `epl`. `espnSoccerPlayerInjuries({ league: 'usa.1', ... })` can still reach the dead route, as in sdv-py. Mirrors sdv-py #1508 (`exclude_leagues` on `athlete_injuries`, matched against the league's ESPN slug).

#### `espn_mbb_scoreboard` and `espn_wbb_scoreboard` default to `groups: 50`

_Mirrors sdv-py `league_defaults`_

- **ESPN:** `espn_mbb_scoreboard` and `espn_wbb_scoreboard` send `groups=50` (Division I) when the caller passes no `groups`. ESPN's college basketball scoreboard without `groups` is a short featured list (6 of 44 Division I men's games and 12 of 72 women's on 2026-11-15, per sdv-py), so a call that omitted `groups` now returns the full Division I slate: more events, same shape. The signature does not change. Pass `groups` (a number or a numeric string) to choose another group; it wins over the league default. Pass `groups: null` to send no `groups` at all (sdv-py `groups=None`); `undefined` and `''` count as omitted and keep the default (an empty string used to be sent as `groups=`; the playground already dropped it). For a param that has a league default, `null` sends nothing even when the param also has its own default (the league default replaces it, as in sdv-py); for any other param `null` is unchanged. Every other league's scoreboard is unchanged.

#### `espn_<league>_players_index`: `active: null` sends no `active`

_Mirrors sdv-py #1540 (`active=None`)_

- **ESPN:** `espn_<league>_players_index({ active: null })` sends no `active` param, so ESPN lists every athlete, active and inactive. It used to fall back to the param's default and send `active=true` (active athletes only). This applies in the twelve leagues that still default `active` to `true`: nba, mbb, wbb, cfb, nfl, mlb, nhl, mch, wch, cricket, lacrosse and golf. A call that passed `null` now returns a larger list with the same shape. To keep the old result, pass `active: true` or leave `active` out. `undefined` and `''` still count as omitted and send `active=true`. The other 30 leagues, where ESPN answers HTTP 400 for `active`, send nothing by default (see Changed). The signature does not change.

#### `espn_<league>_game_propbets` requires `provider_id`

_Mirrors sdv-py #1676_

- **ESPN:** `espn_<league>_game_propbets` (Core v2) takes a required `provider_id` and requests `/events/{event_id}/competitions/{cid}/odds/{provider_id}/propBets`, one sportsbook's prop bets (100 is DraftKings). The old route without a provider answered 404 in every league, so no working call breaks: a call without `provider_id` is now a TypeScript type error and throws a missing-parameter error at runtime. It also takes `limit`.

#### `espn_<league>_season_qbr`, `_season_qbr_week` and `_player_vs_player` parsed: one row per stat

_Mirrors sdv-py #1676_

- **ESPN:** with `{ parsed: true }`, `espn_<league>_season_qbr` and `espn_<league>_season_qbr_week` give one row per passer and stat, and `espn_mlb_player_vs_player` and its siblings one row per stat, with named columns. They gave one row per passer (or one row in all) whose stats sat as JSON text in `splits_categories`. Every `splits_*` column is gone (`splits_name` is now `split_name`), and so are `$ref` and the `*_$ref` links: read `athlete_id`, `team_id` or `opposing_athlete_id` instead (`season_$ref` has no replacement). The new columns are on the ESPN parsed-returns page. Raw mode keeps its shape, but both QBR wrappers send `limit=500` by default (ESPN's page is 25), so a call now returns every passer.

#### KenPom parsed: the jersey column is `jersey`, and the depth chart's ids and jerseys are text

_Mirrors sdv-py #1676_

- **KenPom:** with `{ parsed: true }`, the unnamed jersey column is `jersey`: it was `column_0_rk` in the box-score player tables (their `column_0`, height, weight and class, is unchanged) and `column_0` in the roster table. It is now text, where a column of all-numeric jerseys came back as numbers (`"00"` and `"0"` both read as `0`), so compare it as a string. The depth chart's `player_id` and `number` are text (they were numbers), as every other id column is since 4.0.0. Raw mode is unchanged.
- **KenPom:** with `{ parsed: true }`, any other column with a zero-padded value stays text too, and box-score pairs use a plain hyphen (`"4-2"`), so a comparison against KenPom's non-breaking hyphen no longer matches.

#### Four cfb usage loaders start later

_Mirrors sdv-py_

- **CFB:** `load_cfb_usage_position_groups`, `load_cfb_usage_tackles` and `load_cfb_usage_position_group_tackles` accept seasons from 2014, and `load_cfb_usage_st_blocks` from 2008 (all four took 2004). ESPN's play-by-play carries no player positions or block participants before then, so no earlier season was published. A range that starts earlier, such as `{ seasons: [2013, 2014] }`, returned the published seasons and now throws `SeasonNotFoundError`: start the range at the new floor.

#### 18 Baseball Savant leaderboards take one `year` or `type` per call

_Mirrors sdv-py #1677_

- **Baseball Savant:** 18 leaderboards read `year` or `type` under another name, which the wrappers now send (see Fixed). A list there rejects with `InvalidParameterError`, where Savant ignored it and answered with the current season or its default group. 15 boards take one `year`, so make one call per season; `mlb_statcast_leaderboard_swing_take`, `_home_runs` and `_year_to_year` take one `type`.

#### An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`

- **All JSON APIs:** a 2xx answer whose body is exactly `{ code, message }` with a 4xx / 5xx `code` is an error and rejects as that status would: `NoDataError` for 404, `InvalidParameterError` for 400 / 422, `AssetFetchError` otherwise. A bare `null`, number, string or boolean rejects with `AssetFetchError`. Any other object with `code: 404` is `NoDataError` too, except on `nba_stats`, `wnba_stats` and `sports247`. An error body used to come back as data (except ESPN's `code: 404`), and so did a bare `null`, number or boolean outside ESPN. Mirrors sdv-py's `_json_data` and `no_espn_data`. HockeyTech, whose errors have their own shape, takes the bare-scalar rule only.
- **ESPN:** an HTTP 400 that says the resource is "not supported" (all-time leaders in a sport that has none) rejects with `NoDataError`, not `InvalidParameterError`. A 400 about a query param stays `InvalidParameterError`.

#### Yahoo tennis and golf tournament calls parsed: matches and events, not wrapper rows

_Mirrors sdv-py #1879 and #1881_

- **Yahoo:** with `{ parsed: true }`, `yahoo_tennis_matches_by_date`, `yahoo_tennis_tournament` and `yahoo_tennis_tournaments_by_date` return one row per match (`match_id`, `round`, `winner`, and each side's name, partner, seed, sets won, and games and tiebreak points per set). They returned one row per tournament with the matches as JSON text in one column. Read `row.match_id` where you parsed `row.events`; the tournament is in `tournament_id` and `tournament_name`. The rows are typed (`YahooTennisMatchesByDateRow`, `YahooTennisTournamentRow`, `YahooTennisTournamentsByDateRow`).
- **Yahoo:** `yahoo_playbook_golf_tournament` with `{ parsed: true }` returns the tournament (22 columns: dates, courses, purse, field). It returned a row of the payload's stat definitions. Raw mode is unchanged for all four.

#### Yahoo college football odds parsed: one row per game

_Mirrors sdv-py_

- **Yahoo:** `yahoo_playbook_league_odds({ league: 'ncaaf', parsed: true })` returns one row per game with the odds in columns, like the other leagues. It returned one row with every game as JSON text in one column. Raw mode is unchanged.

#### Five row types of ASA, MLS and NWSL are renamed after their table

_Mirrors sdv-py's returns schemas; TypeScript only_

- **TypeScript:** these endpoints return several tables, and sdv-py now documents each one, so each table has its own row type and the old name for the default table is gone. The rows do not change. Replace `AsaPlayersGoalsAddedRow` with `AsaPlayersGoalsAddedSummaryRow`, `AsaTeamsGoalsAddedRow` with `AsaTeamsGoalsAddedSummaryRow`, `MlsApiMatchRow` with `MlsApiMatchMatchInformationRow`, `MlsApiStandingsRow` with `MlsApiStandingsEntriesRow`, and `NwslApiMatchLineupsRow` with `NwslApiMatchLineupsPlayersRow`. The other tables (`section: 'actions'`, `'staff'`, `'referees'`, …) are typed too; they were `Row[]`.

#### Baseball Savant park factors: counts and indexes are numbers, not text

_Mirrors sdv-py #1879_

- **Baseball Savant:** `mlb_statcast_leaderboard_park_factors({ parsed: true })` and `parse_mlb_statcast_html_leaderboard` return a column of numeric text as numbers: `n_pa`, the 16 `index_*` columns and `key_year`, `key_is_year_rolling` and `key_num_years_rolling`. The page writes them as text (`"index_hr": "105"`), and the rows kept it. An empty cell is `null`. Ids stay strings. Drop the `Number(...)` around those columns, and compare `row.index_hr === 105`, not `"105"`. Raw mode is unchanged.

#### HockeyTech play-by-play: `x_coord` and `y_coord` are rink feet

_Mirrors sdv-py #1049_

- **HockeyTech:** `x_coord` and `y_coord` of `<league>_pbp`, `hockeytech_enriched_pbp`, `enrich_pbp` and `add_coord_transforms` are feet from center ice: -100 to 100, and -42.5 to 42.5 with positive at the top of the feed's canvas. They were pixels on that 600x300 canvas, which are still `x_coord_original` and `y_coord_original`: read those where you scaled `x_coord` yourself. The other derived columns, `shot_distance`, `shot_angle` and `scoring_chance` do not change. `parse_pbp` alone, and the raw feed, still give canvas pixels. Calling `add_coord_transforms` on rows it already converted leaves them in feet.

#### HockeyTech play-by-play: `clock` at whole minutes, later overtimes, and null meta ids

_Mirrors sdv-py_

- **HockeyTech:** in `<league>_pbp`, `hockeytech_enriched_pbp`, `enrich_pbp` and `add_clock_columns`, `clock` was a minute low for a play on a whole minute: 3:00 into a period read `16:00` and is `17:00`; 20:00 read `-1:00` and is `0:00`.
- **HockeyTech:** `sec_from_start` counts every overtime. A play in the third or a later overtime (period 6 and up) used to count from its own period's start (0:42 of the third overtime was 42, now 6042). A period sent as `"OT1"` reads as period 4. `power_play` and `short_handed` follow, since they come from `sec_from_start`: a penalty at 0:30 of the first period made an opponent's shot at 0:42 of the third overtime `1` / `0`, and both are now `null`.
- **HockeyTech:** a play whose period is sent as `"OT1"` or `"OT2"`, as sdv-py documents for overtime goals, gets its `on_ice_home` and `on_ice_away` from the shift chart; they were `null`. So `corsi_fenwick_on_ice` and `<league>_game_corsi` count it, and `corsi_*`, `fenwick_*` and `corsi_for_per60` change for such a game. A game whose periods are all numbers does not change.
- **HockeyTech:** `home_team_id`, `away_team_id` and `game_season_id` are `null` when the game summary is missing, blank or not a number; they were `""` or the feed's text. `corsi_fenwick_on_ice` and `<league>_game_corsi` skip a play whose home team is unknown; a blank one counted every shot as the visitor's.
- **HockeyTech:** a player id of `0` (the feed's "nobody", as on a bench minor) is `null` in the player and goalie id columns, and an empty `{}` event record gives no row.

#### HockeyTech play-by-play: penalty shots, shootouts, blockers and second players are filled

_Mirrors sdv-py #1860 and #1889_

- **HockeyTech:** `penaltyshot` and `shootout` rows of `parse_pbp` and `<league>_pbp` carry the shooter (`player_*`), `team_id`, `player_team_id`, the goalie and `goal`, which were null. A scored penalty shot has `goal: true` and `is_goal_twin: true`, since the feed also sends it as a `goal` event; a scored shootout attempt has `goal: true` and `is_goal_twin: false`. Count goals with `event === "goal"`; a count of `goal === true` now includes penalty shots and shootout attempts.
- **HockeyTech:** `player_two_*` names the blocker on a `blocked_shot`, the visiting player on a `faceoff` and the player hit on a `hit`; it was null on all three. Filter on `event` if you read `player_two_*` as the first assist or the player serving a penalty.

#### `resolveSeasonId('pwhl')` rejects with the fetch error when the seasons feed fails

_Mirrors sdv-py_

- **HockeyTech:** `resolveSeasonId('pwhl', ...)` and `hockeytech_resolve_season_id` still answer from the built-in season table when the seasons feed fails, and now emit a `SDV_HOCKEYTECH_SEASON_FALLBACK` process warning. For a season the table lacks they reject with the feed's own error, not `No pwhl season for ...`: `AssetFetchError` for an outage or an unreadable body, `NoDataError` for a 404. A 400 or 422 rejects with `InvalidParameterError` for every season, in the table or not. Other leagues are unchanged.

#### `yahoo_editorial_boxscore` and `yahoo_editorial_scoreboard` are removed

_sdv-py #1250_

- **Yahoo:** `yahoo_editorial_boxscore` and `yahoo_editorial_scoreboard`, and their camelCase twins `yahooEditorialBoxscore` and `yahooEditorialScoreboard`, no longer exist on `sdv.yahoo`, nor do the types `YahooEditorialBoxscoreParams` and `YahooEditorialScoreboardParams`. Yahoo switched the editorial API off on 2026-11-20 and every call has failed since, so no working call breaks. For a score use `yahoo_scoreboard_game`, one `game_id` a call, with the ids from `yahoo_league_game_ids_by_date`. Yahoo no longer serves the full box score: the raw `yahoo_playbook_boxscore` payload has up to 12 headline stats a player. `yahoo_scores_boxscore` and `yahoo_scores_scoreboard`, on the same feed, are still there but deprecated.

#### NBA and WNBA Stats season and career highs parsed: the column is `stat_value`, not `stats_value`

_Mirrors sdv-py #1434_

- **stats.nba.com / stats.wnba.com:** the `SeasonHighs` and `CareerHighs` tables of `playercareerstats` and `playerprofilev2`, with `{ parsed: true }` or through `parse_nba_stats_result_sets`, name the value `stat_value` whichever header the API sends. An older layout's `STATS_VALUE` came back as `stats_value`: read `row.stat_value`. A table that sends both headers keeps both. Raw mode is unchanged.

#### CFB and NFL calls with a `week` send the regular season

_Mirrors sdv-py #1760_

- **CFB and NFL:** `espnCfbCdnSchedule`, `espnCfbCdnScoreboard`, `espnNflCdnSchedule` and `espnNflCdnScoreboard` called with a `week`, and `espnCfbCdnRankings` called with a `week` or `season`, now send the regular season (`seasontype=2`) unless you pass `season_type`. Without it ESPN looks the week up in the current season phase: checked for cfb in bowl season, week 1 was the bowls (rankings: the final poll) and week 5 was 0 games or a web page. **If you relied on a bare `week: 1` for the bowls or the final poll, pass `season_type: 3`.** Calls without a `week` (rankings: or `season`) are unchanged.
- **CFB:** `sdv.cfb.getRankings({ year, week })` does the same: pass `seasontype: 3` with `week: 1` for the postseason poll. Week 0 throws a `RangeError`; it returned ESPN's latest poll.

#### `load_cfb_pbp`: `yds_penalty` is a number, not text

_Mirrors sdv-py #1544_

- **CFB:** `load_cfb_pbp` returns `yds_penalty` as a number, and its row type is `number | bigint | null` (4.0.0: `string | null`). The `espn_cfb_pbp` release republished 2026-12-14 holds it as INT64 in all 23 seasons (2004-2026). Drop the string handling (`row.yds_penalty?.trim()`, `Number(...)`).

#### Six columns of three loader row types are retyped

_Mirrors sdv-py's re-captured schemas; TypeScript only_

- **TypeScript:** the loaders return each release as published; only the row types change. `LoadNflModelPbpRow`: `drive_start_yard_line` and `drive_end_yard_line` are `string | null` (they were `number | bigint | null`), and `series` and `series_success` are `number | bigint | null` (`number | null`). `LoadCfbModelPbpRow`: `sequenceNumber` is `number | bigint | null` (`string | null`). `LoadPwhlRostersRow`: `jersey_number` is `number | bigint | null` (`number | null`). Wrap a `bigint` in `Number(...)` before arithmetic.

#### Two college play-by-play row types lose seven columns

_Mirrors sdv-py's re-captured schemas; TypeScript only_

- **TypeScript:** `LoadNcaaMbbPbpRow` and `LoadNcaaWbbPbpRow` no longer list `assist_player`, `ft_awarded`, `is_fastbreak`, `is_from_turnover`, `is_paint`, `is_second_chance` and `turnover_type`: the published `ncaa_mbb_pbp` and `ncaa_wbb_pbp` files do not carry them. `load_ncaa_mbb_pbp` and `load_ncaa_wbb_pbp` return each file as published, as before.

#### Two college football loader row types change seven columns

_Mirrors sdv-py's re-captured schemas; TypeScript only_

- **TypeScript:** `LoadCfbPlayerBoxRow` no longer lists `stat_1` to `stat_5`, and in `LoadCfbPbpRRow` `pass_breakup_player` is `string | null` and `pass_breakup_stat` is `number | null` (both were booleans). `load_cfb_player_box` and `load_cfb_pbp_r` return each file as published, as before.

#### NBA and WNBA Stats calls reject a `GameID` that is not a whole number

_Mirrors sdv-py #2263_

- **stats.nba.com / stats.wnba.com:** a `GameID` that is not a whole number of up to ten digits, or that is given twice, rejects with `InvalidParameterError` before any request. It used to be padded with zeros and sent. `22300001`, `"0022300001"` and the spreadsheet export `"22300001.0"` all send `0022300001`, and a blank one is sent blank ("every game" on the season endpoints).

#### 247Sports site pages parsed: jerseys, colors and postal codes are text

_Mirrors sdv-py #928_

- **247Sports:** `parse_sports247_site_page`, and the site-page wrappers with `{ parsed: true }`, return every column whose name ends in `jersey`, `color` or `postal_code` as text: `"3"` and `"32605"`, where a column of all-numeric text or a JSON number came back as numbers. Any other column with a zero-padded value (`"007"`) stays text. Compare them as strings. A latitude / longitude pair of exactly (0, 0), 247's no-location mark, is `null`. Raw mode is unchanged.

#### Cricket defaults to the IPL, and `espn_<league>_player_awards` returns every award

_Mirrors sdv-py #1487 and #1676_

- **Cricket:** every `sdv.cricket` ESPN wrapper defaults to `league: '8048'` (the IPL). The default was `'eng.1'`, a soccer slug. Pass `league` for another competition.
- **ESPN:** `espn_<league>_player_awards` sends `limit=500` by default, so a call returns every award, not ESPN's first page of 25. Pass `limit: 25` for the old page.
- **NBA and WNBA Stats:** `leagueseasonmatchups` sends `DefTeamID` and `OffTeamID` empty by default, as sdv-py does; the default was `0`.

#### Baseball Savant and Torvik calls reject when the site answers with an error page

_Mirrors sdv-py_

- **Baseball Savant and Torvik:** an HTML page from an endpoint that serves CSV or JSON is the site's error or outage page. The call now rejects with `AssetFetchError`; it used to return the page's text, or `[]` when parsed. Catch the error where you checked for an empty result.

#### Boolean query params read text: `"false"` is false, and other text rejects

_Mirrors sdv-py's `bool_str`_

- **ESPN, FOX and MLS:** `{ active: "false" }` and the other boolean query params given as text now send `false`; any non-empty text used to send `true`. `"true"`, `"1"`, `"false"` and `"0"` are read in any case. Other text rejects the call before the request; use `true` or `false`.

### Added

#### 96 more API families, and 254 basketball competition names

- **1,656 new functions, 2,737 in all.** Every API family sportsdataverse-py generates from an endpoint file is now here except two: FotMob, which refuses every client at the moment, and the retired PFF Premium API (`pff_api_*` is the current one). Its hand-written readers, such as Basketball-Reference and the stats.ncaa.org functions, are not. Names, arguments and rows are sportsdataverse-py's; `{ parsed: true }` gives tidy rows, or one table per name where an answer holds several (`section` picks one).
- **International basketball:** EuroLeague and EuroCup, FIBA, Genius Sports LiveStats, Sportradar Atrium, NBL / WNBL / NBL1 (Australia), Liga Endesa and the Spanish federation, Lega Basket and Serie A2 (Italy), BBL, DBBL and ProA (Germany), VTB, ABA League, BNXT, the leagues of Israel, Serbia, Slovenia, Lithuania, Turkey, Poland, Hungary and Denmark, B.LEAGUE and the W League (Japan), KBL (Korea), EASL, TPBL and P. LEAGUE+ (Taiwan), CBA (China), CEBL (Canada), CIBACOPA (Mexico), Liga Nacional and Liga Femenina (Argentina), Unrivaled, and the G League on stats.nba.com (`nbagl_stats_*`).
- **254 competition names** on three of those platforms: `fiba_wc_schedule`, `fiba_eurobasket_player_box`, `wbbl_pbp`, `bal_schedule`, `lnb_standings` and so on. Each asks for its own competition only, and refuses a game or an edition of another one.
- **European hockey:** DEL, ICEHL, EIHL, Metal Ligaen, the Czech Extraliga, Liiga, SHL, HockeyAllsvenskan, the National League, Ligue Magnus, KHL and VHL. The SIHF functions are here too and warn: its server has answered 403 to every request since 30 November 2026.
- **Soccer:** UEFA, FIFA, OpenLigaDB and Football-Data.co.uk. **Football:** Sleeper and NFL.com team trends (`nfl_ngs_trends_*`). **Fantasy:** ESPN Fantasy (public leagues), MyFantasyLeague and Fleaflicker. **Markets:** Kalshi and Polymarket, on `sdv.odds`.
- **Leagues' own feeds:** PGA TOUR, LPGA and Epson Tour, DP World Tour, Ladies European Tour, World Amateur Golf Ranking, WTA, NASCAR, IndyCar, MotoGP, Formula 1 (Jolpica and OpenF1), UFC, Boxerbook, Open Boxing, Sumo-API, PLL, NLL, World Rugby, NRL, AFL, Squiggle, Champion Data, FIVB, League One Volleyball, Major League Volleyball, the Women's Pro Baseball League, the Athletes Unlimited Softball League, Cricsheet, the Ultimate Frisbee Association, World Aquatics, NCAA.com scoreboards, TheSportsDB and ESPN's content API.
- **Read the source's terms.** Reference pages with an "Access and credit" line name the credit a source asks for or the limits it sets. Requests to one host are spaced as in sportsdataverse-py, mostly one second apart, so a call that needs several pages takes a few seconds.
- **How they are checked.** The code is sportsdataverse-py's own, translated to TypeScript (`tools/transpile/`). Of the 1,562 translated functions 1,561 are compared with Python on a recorded answer (some rebuilt around a real one): the requests sent, the body, the table, and the error raised when the answer is broken. The 94 G League stats functions are compared at the parser.
- `khl_*` calls to khl.ru need the optional package `impit`. sportsdataverse-py's proxy environment variables are not read; use `configure({ transport })`.

### Changed

#### League defaults and league examples (sdv-py `league_defaults`, `league_example_args`)

- `WrapperDef.leagueDefaults` (new optional field, ESPN only): per-league default query-param values keyed by league prefix, applied by `callWrapper` and by the docs playground resolver between the caller's value (which wins; an explicit `null` opts out) and the param's own default. A league's generated module carries only its own entry, and its `@param` JSDoc and reference-page param table name the league default. The vendored YAML declares three: `scoreboard` (`groups: 50` for mbb and wbb, see BREAKING), `athletes_index` (`active`) and `season_qbr` (`group_id` for nfl and cfb).
- The generated `@example` JSDoc and the docs-page example of an ESPN wrapper use the league's `league_example_args` where the YAML gives them, which replace the endpoint's `example_args` as in sdv-py (an empty entry, the cricket scoreboard's, renders `{}` when the endpoint has no required path param); a required path param the entry omits keeps its `'…'` placeholder. 46 endpoints give per-league args for 34 leagues (138 endpoint-league pairs); for example `espnNflPlayerInjuries({ athlete_id: '4698113', season: 2026 })`, and the CDN wrappers now show their `game_id` / `season` / `week` instead of `{}`. A league with no entry keeps the placeholder example.
- `tools/codegen/league-keys.mjs` ports the league-key checks of sdv-py's `validate_league_keys` (`validateLeagueKeys`, replacing `validateExcludeLeagues`; its `deprecated` checks live in `tools/codegen/see-also.mjs`, see below): an unknown league prefix in `include_prefixes`, `league_example_args` or `league_defaults`, and an unknown query param in a `league_defaults` entry, fail codegen with the same wording as sdv-py's messages (the list rendering differs: JSON, not a Python repr), as an `exclude_leagues` slug that is no league's did already.

#### See Also and the `league` argument in the ESPN docs (mirrors sdv-py #1519)

- Every generated ESPN wrapper's TSDoc ends with `@see {@link <sibling>} — <note>` rows, and its reference-page block with a **See also** list linking each sibling's block: the siblings its endpoint names in sdv-py's new `related:` (Site v2 vs Core v2 twins such as `espnNbaTeam` / `espnNbaTeamCore`, `standings` / `standings_core`, `teams_site` / `teams_core`, `leaders` / `season_type_leaders`, and the league-wide `injuries` vs one player's `player_injuries`). The rule is sdv-py's `_see_also_fns`: a row appears only when the league emits the sibling and the sibling does not warn (a `deprecated_apis` family or a deprecated endpoint), so cricket, which deprecates Core v2, gets no Core v2 rows; a deprecated wrapper names only its replacement. A note written for Python reads as JS, through one rewrite (`pyToJsNote`) that the TSDoc, the reference pages and the runtime warning share: "pass `return_parsed=False`" becomes "leave `parsed` off", and `params={'k': v}` becomes `{ k: v }` only when the wrapper the note points at declares `k`; otherwise that sentence is dropped for JS and codegen prints why. Today that drops one sentence, the `team_news` tip "The league feed takes `params={'team': <team_id>}`", because `news` declares only `limit`; sdv-py #1540 adds `team` to `news`, and the re-vendor after it brings the sentence back as `{ team: <team_id> }`. A `name=value` keyword argument becomes `{ name: value }` only for a declared param; any other name (`return_as_pandas`, an endpoint summary's `how="diagonal"`), a value holding `,`, or `None` fails codegen.
- The `league` param of a `league_param` family (`soccer`, `cricket`, `lacrosse`, `golf`) documents where a valid slug comes from (sdv-py's new `slug_doc:` in `leagues.yaml`), in its `@param params.league` TSDoc and the reference-page param table. The param keeps its JS meaning: an override of the league's default slug.
- `tools/codegen/see-also.mjs` ports sdv-py's checks: a `related` sibling must be another endpoint, carry a one-line note and list this endpoint back, and neither side may be deprecated; a `deprecated` block takes only `replacement` / `note`, and its replacement must be another endpoint that is not deprecated itself; `slug_doc` is required for, and only for, a `league_param` family. Each fails codegen with sdv-py's wording.

#### Vendor sync to sportsdataverse-py `b388f4e608`, and 138 more functions checked against it

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@b388f4e6089851333772a596040aade81434f306 (was 22e0d82e802a). No function, parameter or loader is removed.
- 610 of the 663 flat-API functions with a sdv-py returns table are now checked in full against sdv-py's own output on a real response or a published example (472 of 665 before), so 138 more resolve to a row interface with `{ parsed: true }` instead of `Row[]`: 43 of PFF, 34 of Baseball Savant, 18 of 247Sports site pages, 12 of NHL EDGE, 11 of NFL.com, 9 of American Soccer Analysis and 11 others. Another 35 give the same rows as sdv-py on a response that does not show every column.
- Six new release loaders with row types (618 in all): `load_ncaa_mfb_player_crosswalk` (stats.ncaa.org to ESPN player ids), `load_nba_stats_l2m` (Last Two Minute reports), `load_nba_stats_referee_assignments`, `load_pwhl_team_ratings`, `load_pwhl_game_predictions` and `load_pwhl_upcoming_predictions`.
- `load_cfb_matchup_line` accepts seasons from 2004 (it took 2015). `load_cfb_pbp_r` returns `home_team_id` and `away_team_id` as whole-number text in every season, like its other ids (some files store them as decimals).
- Loader row types gain columns: `yards_per_att` on `LoadCfbPassingRow`, `yards_per_catch` on `LoadCfbReceivingRow`, air yards and red-zone shares on the two cfb usage rows, touches on `LoadCfbAdvTeamUsageRow`, and `team` and `player_id` on `LoadNcaaBaseballPlayerStatsRow`. Two college football rows change seven columns (see BREAKING).
- The reference pages of `pff_api_team_list` and `pff_api_facet_rushing_direction` show no returns table: sdv-py's describes one of the several tables they return.

#### Vendor sync to sportsdataverse-py `22e0d82e80` (fixes the weekly vendor sync, #170)

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@22e0d82e802a3c459563a4f01de827145c26b249 (was 4a8bc29cd5ca). No function, parameter or loader is removed.
- 117 new release loaders with row types (612 at that commit): 22 nba, 19 nfl, 19 nhl, 14 mbb, 13 wbb, 12 wnba, 11 mlb and 7 cfb. Among them are ESPN's NFL play-by-play (`load_nfl_espn_pbp`, 2002 onward), game stints, lineup units, on/off and player and team splits for the NBA and WNBA, college adjusted breakdowns and coaches, NHL EDGE season tables, player props and futures, event odds, injuries, transactions and officials.
- `mls_match_events` and `mls_match_commentary` / `mlsMatchEvents` and `mlsMatchCommentary`: one MLS match's key events (shots with location and xG, fouls, cards, substitutions) and its text commentary. With `{ parsed: true }` they return every event or commentary item; `section: 'shots'` and `section: 'match_info'` return the other tables. The `parse_mls_match_events_tables` and `parse_mls_match_commentary_tables` exports of `sportsdataverse/parsers` return them all. MLS's terms allow personal, noncommercial use and forbid building a database from it.
- New optional parameters: `game_types` and `series_number` on `mlb_schedule_postseason`, `timecode` on `mlb_game_context_metrics` and `mlb_win_probability`, `venue_ids` on `mlb_venues`, `sport_id` and `date` on `mlb_umpires`, `sit_codes` on `mlb_teams_stats`, and `sport_key`, `year` or `abr` on eight On3 draft and NIL endpoints.
- Loader row types follow the published files. Two college play-by-play row types lose seven columns (see BREAKING), and the air-yards columns of `LoadNflAdvPlayerUsageRow` and `LoadNflAdvPositionGroupUsageRow` are numbers (they were `unknown`). Other rows only gain columns.
- `load_game_locations` takes `league: 'pwhl'` as well, the ninth league it publishes.

#### Vendor sync to sportsdataverse-py `4a8bc29cd5` (sdv-py #1800, #1808, #1858, #1879, #1880, #1881, #1891, #1902, #1912, #1919)

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@4a8bc29cd5ca9ee38d16bfec758a5428505e203d (was 3fa88e8fe803). The JS-owned schemas for the three Yahoo tennis endpoints are gone: sdv-py's match the real responses.
- `espn_<league>_game_plays` takes `page` (default 1; sdv-py #1891), for a game with more than the 1,000 plays of one page (an Australian football game has about 1,600). A parsed page that is one of several warns (`SDV_ESPN_PAGE_TRUNCATED`) and names the param.
- Ten new ESPN leagues (52 in all): `tennis` (ATP by default; `league: 'wta'`), `racing`, `mma`, `rugby`, `rugby_league`, `australian_football`, `volleyball`, `water_polo`, `field_hockey` and `pwhl`. Each carries the endpoints ESPN answers for it, from 4 (`pwhl`) to 46 (`volleyball`); all but `pwhl` take `league` for another tour, series or competition. Their parameter docs are the league's own (for a tennis match or an MMA bout, always pass `cid`).
- 19 new ESPN endpoints (148 in all), most for one of those sports: `tourschedule` (the season's tennis tournaments with every champion and defending champion, a port of sdv-py's parser), `tournament`, `tournament_seasons`, `tournament_season`, `season_week_ranking`, `season_player_statistics`, `season_player`, `season_player_eventlog`, `game_competitions`, `player_record`, `player_fights`, and racing's circuits, manufacturers, championship standings, `game_statistics` and `game_team_status`.
- `tennis`, `racing` and `mma` parse with ports of sdv-py's own parsers, so `{ parsed: true }` gives its rows and columns; the other seven new leagues use the shared parsers. A parsed scoreboard is one row per match in tennis (`match_id`, and each side's seed, sets won, and games and tiebreak points per set), one per bout in MMA (`bout_id`, `method`, and the three judges' totals), and in racing one per driver in each session (`session_id`, `position`). `event_id` is the tournament, card or race weekend, and `winner` is 1 or 2 for the `player_1` / `player_2` or `fighter_1` / `fighter_2` columns. The 18 parsers also cover events, competitions and competitors; tennis rankings, event logs, doubles rosters and tournament seasons; racing standings (a `race_<code>` column per Formula 1 race weekend); and MMA scorecards, fight logs and records. A page that is not the whole list warns (`SDV_ESPN_PAGE_TRUNCATED`). Racing's `game_competitions` rows are therefore drivers, not sessions.
- The reference pages list the endpoints only some sports have: the tennis, racing and MMA ones above, and also season QBR (NFL, college football) and MLB player hot zones, which had no entry.
- `summary` box scores (`section: 'boxscore_player'` / `'boxscore_team'`) name the statistics of Australian football, rugby union and rugby league, where ESPN ships labels or named blocks but no keys.
- 54 new release loaders with row types (495 in all): the Lahman Baseball Database (27 `load_mlb_lahman_*` tables), every men's World Cup (8 `load_soccer_world_cup_*` tables, the first loaders on `sdv.soccer`), percentiles, rolling windows, metric curves, team power index, team strength and adjustment ledgers for the NBA, WNBA, NFL and college basketball, college baseball batting from play-by-play, and `sdv.venues`: `load_espn_venues` and `load_game_locations`.
- `load_game_locations` has one file per league, so it takes a required `league`: `sdv.venues.load_game_locations({ league: 'nba', seasons: 2025 })`. A league it does not publish rejects with an `SdvError` that lists the eight it does, and a season before that league's first with `SeasonNotFoundError`.
- `load_wnba_rosters` accepts seasons from 2002 (it took 2024). `load_nfl_team_power_index` rejects with `NoDataError` for a season with no published asset, as the other NFL loaders do.
- Loader row types gain columns and lose none: about 100 each on `LoadNbaPbpRow`, `LoadWnbaPbpRow`, `LoadMbbPbpRow` and `LoadWbbPbpRow`, and a few on the cfb betting and ratings, MLB pbp and pitches, and WNBA rosters rows. `load_mlb_pbp`'s `game_type` is absent for the older files that do not store it (sdv-py fills it in).
- `nba_stats_playernextngames` / `nbaStatsPlayernextngames`: a player's next games (sdv-py #1919). Its season, and the WNBA one's, defaults to the coming season: from August for the NBA, from January for the WNBA. 41 stats.nba.com endpoints take `ist_round_nullable`, the NBA Cup round.
- Row types follow sdv-py's corrected dtypes (#1858, #1880): 31 `Mlb*Row` id columns are `string | null` (they were `string | number | null`); the values do not change. Baseball Savant's fielding run value and park factors leaderboards have row types for the first time (`MlbStatcastLeaderboardFieldingRunValueRow`, `MlbStatcastLeaderboardParkFactorsRow`). In the docs only, the returns tables of 12 Savant leaderboards list as numeric the columns they called character.
- `kenpom_game_plan({ parsed: true })` keeps the team's row in the three position tables, with each value's rank in a `<column>_rk` column (sdv-py #1879); only the `D-I Avg` row came back.

#### Vendor sync to sportsdataverse-py `3fa88e8fe8` (sdv-py #1676, #1677, #1756, #1760, #1769)

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@3fa88e8fe803ecd8bad145dc05a7e02247d70789 (was ab566ac7ee19). The JS-owned `tools/codegen/overlay/espn_cdn.yaml` is gone: sdv-py #1760 carries the regular-season default it added.
- Eight ESPN endpoints that returned `[]` with `{ parsed: true }` now give rows, through ports of sdv-py's parsers: `draft` (one row per pick; it takes `season`), `statistics_league` (one per category and leader), `team_depthcharts` (one per slot), `transactions` (one per transaction), `leaders_core`, `game_leaders` and `game_team_leaders` (one per category and leader), and `game_play_personnel` (one per player). The Core v2 leaders rows gain `event_id` and `active`.
- `espn_<league>_player_bio` reads `site.web.api.espn.com` (the Site v2 route answers 404), and `{ parsed: true }` gives `{ team_history, awards }` (its TypeScript type is `ParsedTables`, not `Row[]`). `espn_<league>_game_team_record` reads `/records` (`/record` answers 404) and gives one row per record. `espn_<league>_coach_season` reads `/seasons/{season}/coaches/{coach_id}` (the old path answered 404).
- Two new ESPN endpoints (129 in all): `espn_<league>_league_calendar` (`{ dates, sections }`: the listed dates, and each season type's weeks) and `espn_<league>_season_draft_rounds` (one row per pick).
- `espn_nfl_season_qbr` and `espn_cfb_season_qbr` default `group_id` to 9 and 80, since ESPN answers 404 without a group; `group_id: null` sends none. `player_awards`, `season_qbr` and `season_qbr_week` take `limit` (default 500; ESPN's page is 25), so `player_awards` returns every award (see BREAKING).
- `nba_stats_iststandings` / `nbaStatsIststandings`: the NBA Cup standings, one row per team, from 2023-24 (sdv-py #1769).
- `kenpom_win_probability({ parsed: true })` gives `{ winprob_dataset, game_data, runs }`, read from the page's script (a port of sdv-py's `parse_kenpom_win_probability`, exported next to `parse_kenpom_page`); it gave `{}`.
- 71 new release loaders with row types (441 in all): 18 for cfb (the 11 `load_cfb_adv_*` box-score tables, and defense-vs-position, league averages, metric curves, poll analytics, poll week summary, rolling windows and team opponent splits), 32 for nfl (the `load_nfl_adv_*` tables and the rest of the published stats and reference tables), 7 `load_nba_stats_*`, `load_wnba_stats_shot_quality`, MLB depth charts and officials, 2 college softball tables, NHL depth charts, and 8 college hockey group tables. The 32 nfl loaders reject with `NoDataError` for a season with no published asset; the others skip it with a warning.
- Row types gain columns and lose none: `LoadCfbPbpRow` (7), the cfb advanced team and game-log rows (4 each), the cfb team summaries (15 each), the cfb usage tackles (2 each), and the nfl usage player and position-group rows (4 each).
- Five loaders accept earlier seasons that were published but refused (sdv-py #1756): `load_cfb_team_talent` and `load_cfb_special_teams_phase` from 2004, `load_mlb_leverage_index` from 2015, and `load_nba_stats_player_boxscores` and `load_nba_stats_team_boxscores` from 1993.
- `nba_stats_playbyplayv3` and the Inside the Game endpoints (`dunkscoreleaders`, `gravityleaders`, `handlescore`, `leverageleaders`, `shotqualityleaders`, `zonedefenseteamleaders`, and the two WNBA ones) are verified against sdv-py on real captures, so their wrappers resolve to row interfaces.
- The docs playground and the inline live cells show a table picker for a parser that returns several tables.

#### Vendor sync to sportsdataverse-py `76420aa493` (sdv-py #1540, #1544, #1598, #1621, #1663)

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@76420aa4935d18b64f2f425c6675b7a551ae6107 (was 40159bbf6474). It supersedes the weekly sync PR #150 (pinned at `cb6002c6a3`).
- `espn_<league>_news` takes `team` (sdv-py #1540: one team's articles; omitted, the whole league's feed). The `team_news` deprecation note is back in JS as "Pass `{ team: <team_id> }` to the league news feed instead.", the sentence codegen dropped while `news` declared only `limit`.
- `espn_<league>_player_news` is deprecated (sdv-py #1540: ESPN answers it with no articles); it names `player_overview` and warns once per process when called.
- `espn_<league>_players_index`: the 30 league prefixes ESPN answers HTTP 400 for `active` (the WNBA, G League, NBL, FIBA, Olympic and summer-league basketball, college baseball and softball, the UFL, XFL and CFL, and the soccer leagues) no longer send it by default, so the call works there. `WrapperDef.leagueDefaults` values may be `null` (sends nothing unless the caller passes a value), and a query param that any league defaults is marked `QueryParam.nullOmits` (new optional field): an explicit `null` then sends nothing in every league, as sdv-py's `active=None` does, so `espnNbaPlayersIndex({ active: null })` lists every athlete (see BREAKING). An empty string counts as omitted for such a param in every league, in the package and the playground alike. The playground forms no longer pre-fill a param whose league default is `null`, because they had filled in the param's own default and sent `active=true`. The docs playground resolver applies the same rule. The docs read "not sent for this league unless you pass it" for a null league default.
- Eight new NBA.com stats wrappers (sdv-py #1598): `nba_stats_dunkscoreleaders`, `nba_stats_gravityleaders`, `nba_stats_handlescore`, `nba_stats_leverageleaders`, `nba_stats_shotqualityleaders`, `nba_stats_zonedefenseteamleaders`, `wnba_stats_gravityleaders` and `wnba_stats_shotqualityleaders`, with their returns tables.
- 16 new release loaders with row types: `load_cfb_injuries`, `load_cfb_player_war`, `load_mlb_oaa_direction`, `load_nba_current_impact`, `load_nba_play_context_lineup`, `load_nba_play_context_player`, `load_nba_play_context_shots`, `load_nba_play_context_team`, `load_nba_playtype`, `load_nba_shot_value`, `load_nba_shot_xfg`, `load_nba_tracking_value`, `load_wnba_current_impact`, `load_wnba_playtype_impact`, `load_wnba_shot_value_players` and `load_wnba_shot_value_teams`.
- Release loaders port sdv-py's `season_types` (#1621): the eight MLB model loaders that publish a postseason asset take `seasonType: "regular" | "postseason"` (default `"regular"`, also for `null`; each reads its own per-season asset, a missing one is skipped with a warning). Any other value, or a non-`"regular"` value on a loader with no `season_types`, rejects with `SdvError` before a fetch. `ReleaseLoaderDef.seasonTypes` and `SeasonLoaderOptions.seasonType` are new optional fields, and codegen fails closed on a `season_types` map sdv-py's `spec._season_types` would reject.
- `{ parsed: true }` on Core v2 `espn_<league>_season_type_leaders`, `espn_<league>_player_career_stats` and `espn_<league>_player_eventlog` now gives rows instead of an empty frame: ports of sdv-py's `parse_core_leaders` (one row per category and leader, with `season`, `season_type`, `sort_order`, the athlete and team ids and links), `parse_athlete_career_stats` (one row per stat, with `athlete_id`) and `parse_athlete_eventlog` (one row per game, with the event, competition and team ids and links; a later page warns and names the `page` param) (#1540). `espn_<league>_player_eventlog` takes `page` (JS-owned `tools/codegen/overlay/espn_core_v2.yaml`: ESPN serves 25 games a page, and sdv-py reaches the next through its raw `params=` passthrough). They match sdv-py's output cell for cell on five real captures (`tools/parity/espn_core_v2_oracle.py`). `parse_event_competitor_statistics` no longer throws on Core v2's single-object `splits`, and gives no rows for an error envelope, a non-object body or `{}` (sdv-py `_zero_rows_unless_dict`).
- `load_cfb_pbp`'s `yds_penalty` is a number (see BREAKING). JS-owned `tools/codegen/overlay/loader_schemas.yaml` can record a dtype a published release still holds ahead of its republish (`also`; the row type is then the union, as `yds_penalty` was between the vendor sync and the republish). Codegen fails if an entry's loader or column is gone, and `test/types/loader-agreement.test.js` fails once no committed release fixture still holds that dtype. The `cfb_pbp` 2013 and 2024 release fixtures are re-taken from the republish (632 and 639 columns, was 499 and 506).
- Column descriptions and returns schemas from sdv-py's new datasets and model columns (the possession, matchup-stint and play-context tables, the football WAR, excitement and per-play flags, the NCAA EP/WP columns).
- The ESPN parsed returns page and each league's reference page give the columns of `parse_core_leaders`, `parse_athlete_career_stats` and `parse_athlete_eventlog`. The JS-owned `tools/codegen/schemas/espn/{core_leaders,athlete_career_stats,athlete_eventlog}.yaml` hold sdv-py's columns at the pin and are tested against the parsers on the captures. `parse_fpi` gets the section it lacked; its columns vary by league (FPI for cfb, BPI elsewhere). Codegen fails if a parser in `espn_parser_map.yaml` has no section on that page.
- A later `player_eventlog` page warns with code `SDV_ESPN_PAGE_TRUNCATED`, so `process.on("warning")` can filter on it.
- The `bool_str` param transform (ESPN `active` and the other boolean query params) parses a string, as sdv-py's `bool_str` does: `"true"`/`"1"` and `"false"`/`"0"`, in any case. `{ active: "false" }` now sends `active=false`; it used to send `active=true`, because a non-empty string is truthy. Any other string rejects the call with an `Error` naming the param before the request (sdv-py raises `ValueError`); an empty string still counts as omitted. The docs playground resolver does the same.
- A season loader with season types names the type in its skipped-season warning, as sdv-py does: `load_mlb_expected_stats: no data for season(s) 2023 (season_type='postseason'; skipped)`.
- `load_nba_schedule` and `load_wnba_schedule` gain sdv-py's `_retype_exhibitions` `post_hook`, which types the All-Star games and Rising Stars games that ESPN files as STD as ALLSTAR. The JS loaders return the release as published. Each loader whose sdv-py version runs a Python `post_hook` (these two, `load_cfb_pbp`, the four cfb season-type loaders and the football usage loaders) now says so in its JSDoc and on the loaders page.

#### Vendor sync to sportsdataverse-py `40159bbf64` (sdv-py #1519)

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@40159bbf647daa4971b482c2f559e685ff33b6b2 (was 89e4273cba16). It brings sdv-py #1519's `related:` (ten ESPN endpoints) and `slug_doc:` (four leagues) (rendered in the ESPN docs by the See Also entry).
- A new release loader, `load_cfb_players_crosswalk` / `loadCfbPlayersCrosswalk` on `sdv.cfb` (sdv-py #1521: the CBS, Fox and Yahoo player ids matched to each ESPN athlete per season, from 2016), with its `LoadCfbPlayersCrosswalkRow` type.
- Column descriptions for the new loader, sdv-py's `ncaa_pbp_canonical` table (#1514), the NBA and WNBA lineup-season shot zones (#1512), and the ESPN play frame's `out_of_bounds` / `replay_or_challenge` / `replay_or_challenge_result` flags (#1515) and its `nflverse_game_id`, `penalty.*`, `review.*` and `yardsAfterCatch` columns (#1513); the NBA / WNBA `neutral_site` description (no longer "always False"), and the `load_cfb_player_aliases` descriptions for the recruit-id rows.

#### Vendor sync to sportsdataverse-py `89e4273cba` (sdv-py #1508, #146)

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@89e4273cba1691ec32f7d89a3624f399b341adbf (was 867313aa541f), the merge commit of sdv-py #1508.
- `tools/codegen/generate.mjs` honours the endpoint-level `exclude_leagues` (ESPN league slugs, `LeagueConfig.league`, not the prefix), as sdv-py's `League.emits` does, and rejects an `exclude_leagues` entry that is no league's slug (the `exclude_leagues` check of sdv-py's `validate_league_keys`; `tools/codegen/league-keys.mjs`); `makeLeagueModule`, the docs playground (UI and proxy, one shared predicate) and the contract tests apply it too.
- `WrapperDef.excludeLeagues` (new optional field): consumers that derive a league's endpoints from `WRAPPERS` must honour it.
- sdv-py #1500 re-captured 14 returns schemas. It retypes 11 `pff_api` columns from `list` to `character`, with "JSON-stringified" descriptions, which is what JS's `scalarize` already produced; and it types the `mlb_statcast` schedule's `linescore_innings` `list` (was `character`). JS carries a nested container as JSON text, so the row-type generator maps a `list` column to `string`: `MlbStatcastScheduleRow` keeps `linescore_innings` as `string | null`.

#### Vendor sync to sportsdataverse-py `867313aa54`

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@867313aa541f5bc333c475c3253ba399448e2ff9 (was c8151bdea148).
- Cricket's league is the IPL, `8048` (was the soccer slug `eng.1`, mirrors sdv-py #1487; see BREAKING): every `sdv.cricket` ESPN wrapper defaults to `league: '8048'`, and the cricket docs page example names it. ESPN's Site v2 answered scoreboard, news, player news and standings for 8048 (2026-12-03); the cricket scoreboard ignores `dates`. The live scoreboard smoke (`SDV_LIVE=1`) no longer skips cricket.
- `espn_<league>_player_injuries` (Core v2) requests `/seasons/{season}/athletes/{athlete_id}/injuries` with a required `season`, and takes `limit` (default 1000) and `page`; the unseasoned `/athletes/{athlete_id}/injuries` answered 404 (`NoDataError`). TypeScript: a call without `season` is now a type error (see BREAKING). With `{ parsed: true }` it reads the injury items with `parse_items`, `espn_<league>_teams_core` its team `$ref` index with `parse_items`, and `espn_<league>_standings_core` its single standings `$ref` with `parse_single_entity` (mirrors sdv-py #1484). The Site v2 `parse_injuries` and `parse_standings` that `player_injuries` and `standings_core` used found no rows in these Core v2 payloads; the Site v2 `parse_teams` that `teams_core` used did return the index, as a `team_$ref` column, which is now `$ref` (see BREAKING).
- The football usage loaders' schemas list sdv-py's new `rush_epa`, `target_epa`, `epa_per_rush` and `epa_per_target` (sdv-py #1486). sdv-py computes them in a Python `post_hook`, which the JS loaders do not run, as for the other `post_hook` columns.

#### Codecov counts generated code

- CI re-reports the test run with `.c8rc.all.json` (`npm run coverage:all`) and uploads that to Codecov: the generated runtime modules now count, and only the type-only generated emit is left out (`dist/generated/{rows,loader_rows,params}/` and `namespaces`, which compile to `export {};`; `test/coverage-config.test.js` scans for them). Its one floor, lines 99, trips if a type-only module is counted. The hand-written gate in `.c8rc.json` is unchanged.
- `npm run coverage:generated` now re-reports over the generated runtime modules alone (`.c8rc.generated.json`) and fails below a **functions** floor, 99% (measured 100%: 5,720 of 5,720 generated functions are called by the suite; it was 88.56% with every ESPN wrapper called, 31.78% before). A generated wrapper is a one-line arrow function, so its line coverage reads 100% whether it was called or not; function coverage is the number that tracks generated code. The README shows the floor as a badge next to the Codecov badge, now labelled "coverage (lines, incl. generated)".
- `test/espn-wrapper-calls.test.js` calls every exported ESPN wrapper on all 42 leagues through a stub transport. Each wrapper is called twice, with the required params only and with every declared param set to a non-default value (a league-param league overridden), and each request must equal `resolveRequest` for its definition; the raw payload comes back unchanged. `{ parsed: true }` must return the shared parser's answer on a recorded capture for the 9 endpoints that have one (scoreboard, standings, summary, news, injuries, leaders, team_roster, teams_site, rankings); the other endpoints are checked in raw mode only. This raised generated function coverage to 88.56%; `test/flat-wrapper-calls.test.js` (below) covers the flat-API wrappers.
- `test/flat-wrapper-calls.test.js` calls every generated flat-API (non-ESPN) wrapper, 1,071 across 27 families, through a stub transport installed for every family by name, with its endpoint's sdv-py `example_args` (or its required path params), and a second time with every untransformed `extra_params` set to a sentinel (`x_<name>`) that must reach the wire under its `query_key`. It reads the endpoint YAML itself: the URL must be the YAML host and path with the params substituted, and the query must hold every passed argument under its `query_key`, every other `extra_params` default (a `null` default is never sent; a declared `""` default is sent by sdv-py and dropped by sdv-js, the one divergence, pinned at 1,539 params on 122 nba_stats / wnba_stats endpoints), its `fixed_params` and nothing else; both must equal `resolveFlat`'s. Errors a wrapper raises after its own request are ignored but counted per family (32: 16 HockeyTech, 16 NFL Pro). The request on the wire must be `resolveFlat`'s, except where a family's getter rebuilds it: HockeyTech's is checked against `buildHockeytechUrl` and, independently, against the PWHL host `lscluster.hockeytech.com/feed/index.php` and `client_code=pwhl` (the builder's own output is covered by `test/parsers/hockeytech.test.js`), stats.nba.com's and stats.wnba.com's against the 10-digit `GameID` pad. The stub is installed per family by name because stats.nba.com, stats.wnba.com, 247Sports and KenPom each register a browser-impersonating default transport. A new endpoint in `tools/codegen/endpoints/*.yaml` is called with no test edit. Generated function coverage goes from 88.56% to 100% (5,720 of 5,720), and the `coverage:generated` functions floor rises from 88% to 99%.

#### Vendor sync to sportsdataverse-py `c8151bdea1`

- The vendored sdv-py codegen YAML follows sportsdataverse-py@c8151bdea148 (was 9e69a41eb2). Only the pin moves: the two upstream commits (`mbb_ncaa_*` play-by-play order repairs, `wexp` Elo) change no codegen YAML, schema or `releases.yaml`.

#### Vendor sync to sportsdataverse-py `9e69a41eb2` (fixes the weekly vendor-sync, #137)

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@9e69a41eb27ecc445184898d711a308236d75261 (was 162457499026).
- 12 new release loaders (353 in all), among them `load_nba_depth_charts`, `load_nhl_pregame_snapshots`, `load_nfl_percentiles` (raises on a missing season) and the `*_metric_curves` / `*_rolling_windows` stats tables.
- Two new ESPN leagues (42 in all): `sdv.lacrosse` and `sdv.golf`. Each exposes only the wrappers sdv-py's `leagues.yaml` lists for it (`League.endpoints`), now carried on `LeagueConfig.endpoints`. Golf adds the `golf` scope and its `leaderboard` short (127 shorts in all), which sends the tour as `?league=` (sdv-py `league_query`; `{ league: 'lpga' }` picks another tour). With `{ parsed: true }`, golf's `scoreboard` and `leaderboard` both give one row per player per event through a port of sdv-py's `parse_golf_leaderboard` (`parse_leaderboard`, chosen by the new per-sport `ESPN_SPORT_PARSER_OVERRIDES`; `parserForEndpoint` takes an optional `sport`).
- 11 new NHL api-web wrappers (`nhl_partner_game_odds`, `nhl_playoff_bracket`, `nhl_playoff_carousel`, `nhl_ppt_replay`, `nhl_ppt_replay_goal`, `nhl_team_prospects`, `nhl_tv_schedule`, `nhl_where_to_watch`, `nhl_postal_lookup`, `nhl_location`, `nhl_smartlinks`) with ports of their sdv-py parsers.
- A vendored query param with no `query_key` now sends its own name, as sdv-py's `spec.py` does.
- sdv-py removed its Yahoo editorial wrappers (#1250: Yahoo switched the editorial API off on 2026-11-20), and so does this release (see BREAKING). The feed's column descriptions live in the JS-owned `yahoo_scores` schemas.
- The browser bundle and the docs playground follow the same routing: `parseEndpoint` takes an optional `sport` (golf payloads go through `parse_leaderboard`), the playground lists only a league's allowlisted wrappers and sends golf's `?league=`. The golf `leaderboard` returns table is published in the parsed-returns reference.
- The ported NHL api-web parsers treat sdv-py's error envelope (a body of exactly `{code, message}` with a 4xx/5xx code) and an empty object as no row, in every single-row parser as sdv-py's `_as_dict` does; the lookup parsers drop `{}` rows, and partner odds keep a missing price as `null`.

#### Vendor sync to sportsdataverse-py `1624574990`

- The vendored sdv-py codegen YAML, returns schemas and `releases.yaml` follow sportsdataverse-py@162457499026b2cf06ab979302a7ffc34b1f357e (was b4229f1ceda5).
- 15 new release loaders (341 in all): `load_nba_stats_injury_report`, and team and player alias tables for nfl, cfb, nba, wnba, mbb, wbb, mlb and nhl (`load_<lg>_team_aliases`, `load_<lg>_player_aliases`).

#### The default User-Agent names 5.x

- Requests send `Mozilla/5.0 (compatible; sportsdataverse-js/5.x)` (was `4.x`); `configure({ userAgent })` still overrides it.

#### Plotting examples use the published packages

- **Docs and examples:** the sdvplot tutorials install `@sportsdataverse/sdvplot`, `sporty` and `sdvtables` 0.3.0 from npm, where they said the packages were not published. The shot chart, standings and roster tutorials have an **Open in StackBlitz** button, and every StackBlitz project installs `sportsdataverse` ^4.0.0. The two GitHub Actions templates install sdvplot ^0.3.0. CI now runs these examples and checks their pages.

### Deprecated

#### Two Yahoo queries that no longer answer (mirrors sdv-py)

- `yahoo_common_pills` (HTTP 404) and `yahoo_consensus_rankings_php` (HTTP 400) are deprecated: each warns once. No replacement is known.

#### The Yahoo scoreboard and box score on the retired feed

- `yahoo_scores_scoreboard` and `yahoo_scores_boxscore` are marked deprecated: Yahoo switched the feed off on 2026-11-20 and every league answers 404. Use `yahoo_scoreboard_game` for one game's score, with the ids from `yahoo_league_game_ids_by_date`. The raw `yahoo_playbook_boxscore` payload has up to 12 headline stats a player; Yahoo no longer serves the full box. The two `yahoo_editorial_*` names on the same feed are removed (see BREAKING). The playground preset for the feed is gone, and the playground now shows a deprecated endpoint's notice above its call.

#### Dead ESPN, MLB and NHL routes (mirrors sdv-py #1676)

- **ESPN Core v2:** `season_draft_round_picks` (use `season_draft_rounds`), `season_freeagents` (use `transactions`), `game_scoringplays` (use `summary`), `player_records`, `player_notes` and `league_notes`. **ESPN Site v2:** `calendar` (use `league_calendar`) and `player_info` (use `player_core`). ESPN answered each with 404, 400 or no rows in every league sdv-py probed (2026-12-15).
- **MLB:** ten Stats API routes that answer 404, or 401 with a login page: `game_guids`, `play_analytics`, `game_color` and `game_color_diff` (use `pbp`), `play_context_metrics_averages` (use `game_context_metrics`), `game_color_timestamps` (use `game_timestamps`), `analytics_games`, `analytics_guids`, `umpire_games` and `stats_metrics`.
- **NHL:** `where_to_watch` (use `postal_lookup`), and the records site's `skater_career_leaders` (use `skater_career_stats`). Both answer 404.
- Each still sends its request and warns once per process; its JSDoc and reference page carry the reason.

#### The six ESPN Site v2 `team_*` wrappers (mirrors sdv-py's endpoint `deprecated:`)

- ESPN answered `teams/{team_id}/record`, `/injuries`, `/transactions`, `/history`, `/news` and `/leaders` on Site v2 with HTTP 200 and an empty object for nba, nfl and college football (probed 2026-11-17). sdv-py marks the six endpoints `deprecated:` (a `replacement` short and a `note`), which codegen now reads: `espn_<league>_team_record`, `_team_injuries`, `_team_transactions`, `_team_history`, `_team_news` and `_team_leaders` carry `@deprecated` naming the league's replacement and why (`espnNbaTeamNews`: use `espnNbaNews`), get a `:::warning Deprecated` on their reference block, and warn once per process when called (a `DeprecationWarning` with code `SDV_DEPRECATED_ENDPOINT`), then fetch as before. `team_history` has no replacement. The block rides on `WrapperDef.deprecation` (new optional field, ESPN only: `{ replacement?, note? }`); `callWrapper` names the replacement as the calling league spells it, and only when that league emits it and does not deprecate its API, so `makeLeagueModule` warns the same text.

#### The 84 ESPN Core v2 cricket wrappers (mirrors sdv-py #1490)

- ESPN Core v2 serves no cricket: `/v2/sports/cricket/leagues` lists no leagues, and `/v2/sports/cricket/leagues/8048` answers HTTP 400 "Invalid sport/league combination" for every route. sdv-py's `leagues.yaml` marks it with `deprecated_apis: { espn_core_v2: <reason> }`, which codegen now honours: on that league every wrapper of the API carries `@deprecated` (its JSDoc, its snake_case alias and its `Sdv` namespace member), gets a `:::warning Deprecated` on its reference page and a line on the league page, and warns once per process when called (a `DeprecationWarning` with code `SDV_DEPRECATED_ENDPOINT`, as a deprecated flat endpoint does) before it fetches. The reason rides on `LeagueConfig.deprecatedApis` (`{ core_v2: <reason> }`), so `makeLeagueModule` warns too. Use the Site v2 cricket wrappers (`espn_cricket_scoreboard`, `espn_cricket_summary`, `espn_cricket_standings`, `espn_cricket_news`).

#### The 12 ESPN site wrappers sdv-py shadows are `*_site` (mirrors sdv-py #903)

- In the leagues where sdv-py hand-writes a function of the same name, the generated site-v2 wrapper now takes sdv-py's `*_site` name, so the public names stay sdv-py's: `espn_{cfb,mbb,mlb,nba,nfl,wbb,wnba}_calendar_site`, `espn_wnba_draft_site`, `espn_{wbb,wnba}_standings_site` and `espn_{wbb,wnba}_team_roster_site`. The old names keep working as deprecated aliases that warn once. The other leagues keep `espn_<lg>_calendar` and the rest unchanged.

### Fixed

- **NHL EDGE:** the leaderboards read a bare list of rows, which is how the site answers, and gave `[]` for it. Null and empty placeholder rows are skipped, a detail payload's own table wins over its list of seasons, and an error reply gives no rows (mirrors sdv-py #2249).
- **MLB:** `mlb_schedule({ parsed: true })` skips a null date, a null game and an empty game (mirrors sdv-py).
- **ASA and NWSL:** a goals-added or lineup row whose own field has the name of an id it inherits (the match, the side, the team) keeps the inherited one (mirrors sdv-py #2247 and #2276).
- **NWSL, MLS and NFL standings:** a reply whose rows are not in the expected shape gives no rows, where it gave a table with teams missing or every stat blank. A missing (`null`) player or staff list in an MLS match is no longer a column of `teams` (mirrors sdv-py).
- **247Sports:** a recruiting route whose list is null gives no rows, not one row about the reply, and a "not found" reply rejects with `NoDataError` without quoting the reply. The ten recruiting routes that need a guest session throw `AssetFetchError` when no session can be had, without calling the route, and an error never quotes the reply, which can repeat the session token (mirrors sdv-py).
- **NBA and WNBA Stats:** a blank column header is named `column_<position>`, and a `GameID` in the URL's own query is padded like one in `params` (mirrors sdv-py #2263).
- **PFF:** a player's rushing directions give one row per direction, and the snaps summary one row with a `snap_counts_<type>` column per snap type (mirrors sdv-py).
- **HockeyTech:** `hockeytech_teams` drops a team the feed lists from another season, and a team id of `0` or blank is null (mirrors sdv-py).
- **Yahoo and the shared table reader:** two columns that end up with the same name are both kept (`x` and `x_3`); the second replaced the first (mirrors sdv-py #2271).
- **Empty records:** an empty object (`{}`) among the rows of an NHL, MLB, NFL.com, 247Sports, On3, ASA, MLS (sportapi and dapi) or PFF `/v2` reply is no row; it was a blank one. ESPN's parsers and the NHL EDGE tables keep it, as sdv-py's do. A list of nothing but empty objects is an empty table in every family.
- **Yahoo tennis:** `sets_won` is null when a set has no score for one side; the set was skipped and the rest counted (mirrors sdv-py).
- **NBA and WNBA Stats:** a result set with two columns of the same name gives no rows, as in sdv-py; the second column replaced the first.
- **NWSL lineups:** a null player or staff list is no longer a column of the `teams` table (mirrors sdv-py).
- **PFF `/v2`:** a table with a column that is not an object, or has no name, gives no rows (mirrors sdv-py).
- **KenPom:** the win-probability page is read when its script has a `;` after the data (mirrors sdv-py).
- **CSV and JSON calls:** an HTML error page that starts with a byte order mark rejects with `AssetFetchError`; it was parsed as data.
- **MLB:** `mlb_pbp`, `mlb_draft`, `mlb_game_content`, `mlb_game_context_metrics` and `mlb_meta` return rows with `{ parsed: true }`; they returned `[]`. `mlb_pbp` is one row per pitch, pickoff throw, substitution or other event, with the count, outs and runners before it, and the same columns for every level and season. The parsers are ports of sdv-py's.
- **HockeyTech:** goalie-change rows name the goalie going out in the new columns `goalie_out_id`, `goalie_out_first` and `goalie_out_last` (mirrors sdv-py #1889).
- **HockeyTech:** `HOCKEYTECH_LEAGUES[league].otPeriodLength` is right for three leagues (mirrors sdv-py): 300 seconds for `pwhl` (was 600), 420 for `echl` (was 300) and 600 for `bchl` (was 300). `stripJsonp` drops a trailing `;`.
- **stats.nba.com / stats.wnba.com:** `playergamelogs` and `teamgamelogs` send the opponent filter as `OpponentTeamID`, the API's name for it (mirrors sdv-py #1919); they sent `OppTeamID`.
- **Fox:** a parsed section without a `title` takes its `section_title` from the menu label (mirrors sdv-py #1822); it was null.
- **ESPN plays:** `espn_<league>_game_plays({ parsed: true })` rows carry `team_id`, `athlete_id` and `athlete2_id` (mirrors sdv-py #1891), read from the ESPN links: the play's team and the first two players it lists, in ESPN's order, as decimal strings (integers in sdv-py). The parser dropped the players and kept no team id, and a null play made it throw. A play that has one of these ids itself keeps its own.
- **Baseball Savant:** `year` and `type` now reach every leaderboard (mirrors sdv-py #1677). 18 boards name those params differently, and Savant ignored ours and answered with the current season or its default group. A list for a renamed param now throws (see BREAKING). The docs playground sends the same names.
- **Baseball Savant and Torvik:** an HTML page from an endpoint that serves CSV or JSON is the site's error or outage page: it now rejects with `AssetFetchError`, as in sdv-py, instead of parsing to `[]` or coming back as text.
- **NBA Stats:** `{ parsed: true }` on `playbyplayv3` and the Inside the Game endpoints reads their payloads; it returned `[]`. `nba_stats_cumestatsteam` sends its default `GameIDs` with the leading zeros (`0022201094`).
- **KenPom:** a logged-in account whose subscription has lapsed raises an error that says so, instead of returning empty tables (mirrors sdv-py #1676). Box-score pairs use a plain hyphen (`"4-2"`; a comparison against KenPom's non-breaking hyphen no longer matches), zero-padded columns stay text (see BREAKING for both), and a cell holding only an unterminated `&nbsp` is `null` (it was the text `"&nbsp"`).
- **NHL Records:** `skater_career_stats` reads `/skater-career-scoring-regular-season`; the old route answers 404 (mirrors sdv-py #1676). Its returns table gains 27 columns.
- **NHL Edge:** the returns tables of `goalie_edge_save_pctg_top_10` and `goalie_shot_location_top_10` (22 columns each), `skater_shot_location_top_10` (17) and `team_shot_location_top_10` (12) list columns they left out.
- **Docs:** the reference index computes its ESPN endpoint and parser counts; it still said 116 endpoints and 22 parsers.
- **CFB:** `sdv.cfb.getRankings({ year, week })` returns data again. Without `seasontype` ESPN looks the week up in the current season phase, so in bowl season week 1 was the final poll and other weeks were a web page (an `AssetFetchError`). The method sends the regular season by default (see BREAKING).
- **Codegen:** `league_defaults` may name a path param, as in sdv-py (season QBR: ESPN group 9 for `nfl`, 80 for `cfb`). Before, the generator rejected it and the weekly sdv-py sync stopped. The league's value replaces the param's own default; a caller's value wins; an explicit `null` drops the optional segment (sdv-py `group_id=None`). The `3fa88e8fe8` sync uses it for `season_qbr`.
#### Cricket win probability: sync the Python refit (#133)

- Refresh the cricket win-probability tables and oracle to the same Python revision, including ODI regimes selected by match date.

#### 247Sports site pages: labels stay text, the (0, 0) location is null (mirrors sdv-py #928)

- `parse_sports247_site_page` keeps a jersey, colour or postal-code column as text whatever it holds (`postal_code` `"32605"`, `primary_color` `"000000"`); one 247 ships as a JSON number becomes text from the integer (`"3"`). Any other zero-padded column (`"007"`) stays text, so a cast never loses its zeros; id columns keep the v4 id rule. A latitude / longitude pair that is exactly (0, 0), 247's no-location sentinel, is `null`; a lone 0 is kept (see BREAKING).

#### ESPN Site v2 rankings parse (mirrors sdv-py #732)

- `espn_{cfb,mbb,wbb,mch,wch}_rankings({ parsed: true })` returned `[]` on the live payload: the `rankings` short was registered to `parse_items`, which reads a Core v2 `items` list, but the Site v2 payload keeps its polls in a top-level `rankings` list. A new `parse_rankings` (a port of sdv-py's) gives one row per ranked or vote-receiving team per poll: on the 2026-10-08 captures, cfb 208 rows over 5 polls, mbb 77, wbb 75, mch 35, wch 20. `poll_id` and `team_id` are decimal strings; `week` is the poll's week within its `season_type` (`occurrence.value`); `rank` is `null` on the vote-receiving rows. The college baseball and softball wrappers route through it too, but ESPN answers their rankings URL with a 404.

### Security

- Runtime dependencies patched: `axios` `^1.20.0` → `^1.23.0` (an uncaught exception in its fetch adapter, and a redirect past a slash-only `baseURL`) and `papaparse` `^5.7.0` → `^5.7.2` (slow parsing of crafted quoted CSV). No API change.
- `cheerio` 1.2.0, the latest release, still brings in `parse5`, `domutils` and `css-what` versions with denial-of-service advisories, and no cheerio release has the fixes yet. `SECURITY.md` says how far they reach.

## 4.0.0 (2026-10-07)

_The first release after 3.0.0: 3.1.0 was never published, and its entries are folded in
here._

### BREAKING

Each entry below changes a public contract of 3.0.0. Every pre-v4 and 3.0.0 name stays
callable as a deprecated alias (first entry); the rest change return values, errors or
TypeScript types.

#### Public names are sportsdataverse-py's; every pre-v4 and 3.0.0 name is a deprecated alias

_#69, #101_

Every generated wrapper now carries **sdv-py's public name**, so the same endpoint
has the same name in Python and JavaScript. `tools/codegen/generate.mjs` ports
sdv-py's emit-time rename layer (`tools/codegen/generate.py` at the vendor pin):

- **ESPN** (all 29 leagues): `athlete` → `player`, `event` → `game` (plurals too) as
  whole `_`-separated words (`espnNbaAthleteGamelog` → `espnNbaPlayerGamelog`,
  `espnNflEvents` → `espnNflGames`; `athlete_eventlog` → `player_eventlog`),
  `event_competitor*` → `game_team*`, `event_competition` → `game_competition`.
  sdv-py's curated CFB renames apply (`espnCfbSeasonFutures` → `espnCfbFutures`, …,
  from the now-vendored `espn_rename_map.yaml`). Where sdv-py hand-writes a
  `player_stats`, the web-v3 stats endpoint is `player_stats_v3`
  (`espnNbaAthleteStats` → `espnNbaPlayerStatsV3`; cfb, mbb, mlb, nba, nfl, nhl,
  wbb, wnba), elsewhere plain `player_stats`.
- **Native APIs** use sdv-py's `name_pattern` / `qualifier`: NHL api-web
  `nhlApiWeb*` → `nhl*` (`nhlWebPbp` / `nhlWebSchedule` where sdv-py's own
  `nhl_pbp` / `nhl_schedule` take the plain name); NFL.com `nflApi*` → `nfl*`.
- **CBS** takes sdv-py's 16 short names (`cbsBoxscore` → `cbsGameBoxscore`,
  `cbsClientConfiguration` → `cbsClientConfig`, …).
  The 16 CBS `FLAT_WRAPPERS[].short` values change with them (`boxscore` →
  `game_boxscore`); each def keeps its pre-v4 short as `legacyShort`, and the docs
  playground (share links `?e=flat:cbs:boxscore`, `RunCell`) and `/api/run`
  (`{ api: 'cbs', endpoint: 'boxscore' }`) still accept it. Code that matches
  `FLAT_WRAPPERS` by `short` should also match `legacyShort`.
- **3.0.0's file-stem names** for five native families take the v4 name of the same
  endpoint: `mlbApi*` → `mlb*` (`mlbApiSchedule` → `mlbSchedule`), `cbsNapi*` →
  `cbs*` (`cbsNapiBoxscore` → `cbsGameBoxscore`), `foxBifrost*` → `foxApi*`
  (`foxBifrostScoreboard` → `foxApiScoreboard`), `yahooShangrila*` → `yahoo*`, and
  `sdv.recruiting.sports247*` → `recruiting*` (itself deprecated, see Deprecated below).
- Families already named like sdv-py (Statcast, NHL edge / stats-rest / records,
  nba_stats, wnba_stats, Torvik) are unchanged.

**Nothing is removed.** Every public name of the published **3.0.0** (the
`sportsdataverse@3.0.0` tarball on npm) is still callable. All 1,766 renamed pre-v4
names (3,532 counting both snake_case and camelCase) are kept as deprecated aliases:
each forwards to the new wrapper (its `.name` is the old name) and emits one
`DeprecationWarning` per name per process, with `code: 'SDV_DEPRECATED_NAME'` so it
can be filtered. The full mapping is the new [Deprecated names (v4)](https://js.sportsdataverse.org/docs/reference/deprecations)
reference page. `tools/codegen/pre_v4_names.json` freezes the 3.0.0 tarball's names
(7,579 namespace members, plus the exports of both entry points) and the later
pre-v4 development names. `test/naming.test.js` asserts every one still resolves,
that each renamed 3.0.0 name forwards to its v4 wrapper and warns once, and that
the v4 names equal sdv-py's generated names at the pin. The raw-JSON default and `{ parsed: true }`
are unchanged. Wrapper defs gain `publicShort` (ESPN) / `publicName` (flat) and
`LeagueConfig` gains `publicShorts`; `makeLeagueModule` / `makeFlatModule` build
the v4 names and register the same aliases.

**Also BREAKING for `parsed: true`:** Baseball Savant CSV rows (`parse_mlb_statcast_leaderboard`, `parse_mlb_statcast_search`, and the hand-written `mlb_statcast_search` / `_search_minors` / `_search_wbc` with `{ parsed: true }`) are now typed the way sdv-py's pandas reader types them: numeric columns are numbers (were strings), an integer column with a value beyond `Number.MAX_SAFE_INTEGER` is `BigInt` (one warning per column per process), `inf` / `-inf` are `Infinity` / `-Infinity`, True/False columns booleans, NA cells (`""`, `NA`, `NaN`, ...) `null`. The MLBAM id columns (`batter`, `pitcher`, `on_1b`..`on_3b`, `fielder_2`..`fielder_9`, `game_pk`) are pinned to Int64 in the CSV rows and in `parse_mlb_statcast_gamefeed` (whose `game_pk` was the feed's string `"745444"`), as sdv-py's `_pin_id_columns` does, and come back as decimal strings (`"745444"`, the id rule in the next entry), so the two join. Found by the parser-parity harness below.

#### Integer id columns are decimal strings, everywhere

_#91_

- **One type per id column, in every row, call and season, on every surface.** A column whose name marks an id that holds integers now comes back as **exact decimal strings**, whatever width it was stored with (INT32, INT64, or a DOUBLE / JSON number holding integer ids, e.g. pandas' Float64 of an id column with nulls) and whatever the magnitude. Before, it was a `number` (or a `BigInt` past 2^53, with a warning), so its type changed with the season and the source: ESPN college play ids are 12-13 digits through 2013 and 18 digits from 2014-15, and one release stores `game_id` as INT32 where another stores it as INT64. Now `load_nhl_game_info` and `load_nhl_schedules` join on `game_id` (1,398 of 1,398 games in 2025), `load_cfb_schedule` and `load_cfb_team_info` on `venue_id` (662 of 662), loader ids join parser ids, and every result is JSON-safe. A string id is exact past 2^53 and works with `===`, `Set` and `Map` keys.
- **Which names are ids:** the last dotted segment of the column name is `id`; ends `_id` or `_ids`; is a numbered id (`athlete_id_1`, `sack_player_id2`, `team_id_247`); is `id_play` or `id_drive`; ends `_id_started` / `_id_ended` (`drive_play_id_started`); ends stats.nba.com's underscore-less `teamid`, `personid`, `playerid` or `matchupid` (`hometeam_teamid`, `gameleaders_homeleaders_personid`); or is camelCase `…Id` / `…Ids` (`playerId`, `homeTeamId`, `eventId`). Dotted names use their last segment (`start.team.id`, `participants.0.athlete.id`). Listed names count too: the MLBAM id columns `batter`, `pitcher`, `on_1b`..`on_3b`, `fielder_2`..`fielder_9`, `game_pk`, and the stats.nba.com video playlist's `hid` / `vid` (home / visitor team ids). Words such as `valid`, `paid`, `void`, `idle`, `width` and `event_idx` never match, and neither do the non-id columns `team_id_source` (`"espn"`), `*_sportec_id_overwrite` (a flag), `player_id_list` (a joined list) and Savant's `n_pk` (a pickoff count). Integer `*_key` join keys (247Sports / On3 / recruiting `player_key`, `institution_key`, ...) are not id-named and stay numbers, with the same type on every surface. One predicate (`isIdColumn`, `src/core/int64.ts`) decides on every surface. So `load_nba_pbp` `athlete_id_1` joins `load_nba_player_boxscore` `athlete_id`, `load_nhl_scoring` `playerId` joins `load_nhl_skater_boxscores` `player_id`, `load_cfb_pbp` `homeTeamId` joins `load_cfb_team_info` `team_id`, and `load_nfl_pbp` `drive_play_id_started` joins its `play_id`.
- **Release loaders** (`load*`; rows and `format: "columns"`, one season or many): every id column, e.g. `loadCfbPbp` `id` `"401628579101849903"` (2024) and `"332830097002"` (2013), `game_id` `"401628579"`; `loadNflPbp` / `loadNflPbpParticipation` `play_id` (a DOUBLE in the release) `"40"`, never `"40.0"`; INT32 ids such as `loadNflFtnCharting` `ftn_game_id`; `id_int64` columns (pinned to Int64 like sdv-py's `_cast_ids_int64`), e.g. `loadCfbRatings` `team_id` `"2306"`. Code-like id columns are strings in the loaders now too, as they already were in the parsers: `type_id`, `status_id`, `period_id`, `season_id`, ... (`r.type_id === 58` becomes `r.type_id === "58"`, or `Number(r.type_id) === 58`).
- **Producers:** the box producers' `game_id`, `team_id`, `athlete_id`, `opponent_team_id` (`helper_<lg>_player_box` / `helper_<lg>_team_box`), and the pbp producers' play `id`, `game_id`, `homeTeamId`, `awayTeamId`, the result's `gameId` and the `timeouts` id lists (`espn_<lg>_pbp` / `helper_<lg>_pbp`), for `nba`, `wnba`, `mbb`, `wbb`, so producer rows join the release rows.
- **Parsers** (`parsed: true` and the `parse_*` exports): every id column of integers. That covers `normalize` (MLB Stats API, NHL api-web / EDGE / stats-rest / records, ESPN, CBS, Fox, Yahoo, ...), `parse_nba_stats_result_sets` (`player_id`, `team_id`, ...; `game_id` already was a string), Baseball Savant (`game_pk`, `batter`, `pitcher`, `on_1b`..`on_3b`, `fielder_2`..`fielder_9`, `id`; an empty cell stays `null`), the PFF API, NFL Pro, `parse_cdn_rankings` (`poll_id`), 247Sports and the on3 / soccer frames.
- **HockeyTech analytics:** `<lg>_game_shifts`, `<lg>_player_toi`, `<lg>_pbp`, `<lg>_game_corsi` and the league-parameterised `hockeytech_shift_stints`, `hockeytech_player_toi`, `hockeytech_enriched_pbp`, `hockeytech_game_corsi` return their id columns (`game_id`, `player_id`, `goalie_id`, ...) as decimal strings, like `parse_hockeytech_pbp`. The pure frame functions in `dist/analytics/hockeytech.js` stay sdv-py-faithful.
- **Unchanged:** any other integer column is a `number` when every value is a safe integer, else a `BigInt`. Its warning is now emitted once per (loader or parser, column) per process, with its own code `SDV_INT64` (a loader's used to be `SDV_RELEASE`, on every call).
- **Not an integer:** an id column whose values are not exact integers (a fraction, a DOUBLE past 2^53, a boolean) is never turned into strings, since that would be a wrong id: a loader leaves it as read with one `SDV_INT64` warning per (loader, column) per process, and a parser leaves it as read. A missing DOUBLE (`NaN`) in an id column is `null`. Across seasons, an id column that is a string in one season and a DOUBLE in another is unified by the same rule (a DOUBLE NaN is `null`, never `"NaN"`; a fraction is left as read with the warning, never `"1.5"`). A fraction in one season does not change the other seasons, so such a column mixes strings and numbers (`["40", "71", 1.5, 2]`) where sdv-py's `diagonal_relaxed` makes one String column; no real release has one, and the warning names it. One real column stays a number for this reason: `load_cfb_pbp_r` `id_play`, whose 18-digit ESPN play ids the release stores as DOUBLE, already rounded past 2^53. A JSON number past 2^53 was already rounded by `JSON.parse`; the pbp producers throw a `TypeError` there (as before).
- **Migrating:** compare and join ids as strings. For a number back, `Number(row.game_id)` (safe ids only); for a 64-bit id keep the string or use `BigInt(row.id)`; for a column array, `cols.id.map(Number)` or `cols.id.map(BigInt)`. To match your own numeric id: `String(myId) === row.team_id`. This covers the widened names too: `athlete_id_1`, `playerId`, `homeTeamId`, `id_play`, `start.team.id` (e.g. `Number(r.playerId)`).
- **Also:** the loaders run the integer policy only on the id columns and the columns some season stores as INT64 (CFB pbp 2024: 153 INT64 columns of 506), about 2x faster after the decode; the `maxCells` default is documented as a measured heuristic (long-string-only selections cost more per cell).

#### A failed fetch never comes back as empty data; 400 / 422 raise `InvalidParameterError` (sdv-py #696 / #700)

_#103_

- **BREAKING: an empty or non-JSON 2xx body raises `AssetFetchError`.** Before, the shared getter returned any 2xx body as data for the non-ESPN families on it (`mlb`, `nhl_api_web`, `nhl_edge`, `nhl_stats_rest`, `nhl_records`, `cbs`, `yahoo`, `yahoo_scores`, `fox`, `nfl_api`, `odds_api`, `asa`, `recruiting`), so an empty 200 or an HTML challenge page came back as `""` or the page text, and `parsed: true` turned it into `[]`. Now `request()` raises for every family: on an empty 2xx (barttorvik's block page, pro.nfl.com's rejected params, a throttled stats host) and, on a JSON request, on a body that is not JSON. `torvik` / `bart_wbb` and `mlb_statcast` still return CSV and HTML as text, as sdv-py does, but a body they label JSON must decode, and an empty 200 raises there too (it returned `""`, then `[]`).
- **BREAKING: 400 / 422 raise `InvalidParameterError`** for every family (it was `AssetFetchError` everywhere but `pff_api`), and are never retried. The message names host, path and status with a redacted excerpt of at most 200 characters of the body, never the query string. The PFF message now quotes PFF's error body instead of reformatting it.
- **204 / 205 return `{}`** (`""` for a text request) on every path. ESPN raised `AssetFetchError` and the shared getter returned `""`. `nba_stats` / `wnba_stats` still read a blank reply as throttling (`AssetFetchError`), as sdv-py does.
- `classifyError` (`registerFamilyDefaults`) now also sees an empty or non-JSON 2xx, so `nfl_pro` keeps its empty-200 `InvalidParameterError`; 400 / 422 no longer reach the hook.
- **Checked against sdv-py:** `tools/oracle/error_vocabulary_oracle.py` records sdv-py's own `_get` outcome (sdv-py 938df90, #700) for 25 wire answers across the default, torvik and statcast getters. Served from a local server through the real axios transport, sdv-js gives the same outcome for all 25. A status-by-family matrix covers 19 families (17 JSON ones plus torvik and statcast), on real captured bodies where the repo has one.
- **Migrating:** code that read `[]`, `{}` or `""` as "no rows" after a failed fetch now gets an error. Catch `AssetFetchError` (the answer is unknown: retry later) apart from `NoDataError` (nothing is there), and catch `InvalidParameterError` for a 400 / 422 (fix the arguments). A 204 / 205 is still a success with nothing in it.

#### stats.nba.com / stats.wnba.com default season: the latest season with data (sdv-py #693)

_#99_

- **BREAKING: an unset season is now the latest season that has rows**, not the previous season. sdv-py #693 replaced `season_or_previous` with `season_latest_with_data`, and JS follows (`season_or_previous` is retired). The season is resolved per call, then dated for the request's league (`LeagueID`, else the host's), endpoint and `SeasonType`, in local time as sdv-py's `date.today()`. The NBA rolls over in November (`2025-26` until October 2026, `2026-27` from November). The G League (`league_id: "20"`) rolls over in January, the Summer League (`"15"`) in August (July 2026's is `2026-27`) and the WNBA in June. The draft combine (`SeasonYear`) rolls over in June, whichever league asks. `drafthistory` sends a year: July for the NBA, May for the WNBA. `commonplayoffseries` and a `SeasonType` of `Playoffs` or `PlayIn` roll over in the league's playoff month: May for the NBA and the G League, October for the WNBA. `All Star` rolls over in March for the NBA and August for the WNBA; the G League has no All-Star rows and keeps its regular rule. A fixed month table cannot follow a lockout or a pandemic calendar, so pass `season` for those years.
- 160 season arguments carry the default (91 `nba_stats`, 69 `wnba_stats`), as the vendored YAML says. They include 55 that had no default (30 NBA, 25 WNBA). The API answered those without a season with every season summed: `leaguedashteamstats` returned each franchise since 1996-97. `nba_stats_playerdashptshots` now defaults `team_id` to `1610612747`, the default player's team, because the API answers `TeamID` 0 with an HTTP 500 once a season is sent.
- **`season: ""` is sent as `Season=`**, the API's own no-season answer, as in sdv-py. Before, the default replaced it.
- Checked against sdv-py's own `_latest_season` on every day of 1999, 2008 and 2026, for 4 leagues, 4 endpoint classes and 5 season types: 87,680 cases, 0 diffs (`tools/parity/season_oracle.py`). sdv-py's every-day tests are ported too.
- Vendor sync to sdv-py `28ee34b`. It also brings #696, whose generated docstrings no longer list `requests.exceptions.RequestException` (no JS surface change), and #698 / #699, which are sdv-py test changes only.

#### TypeScript — Typed returns: generated row types for `parsed: true`

_#100_

- **Row types for every verified endpoint.** Codegen writes a row interface for each returns schema the parser-parity harness verified on a real sdv-py capture: 438 endpoints in 13 families (MLB Stats API, Statcast, the four NHL APIs, stats.nba.com, stats.wnba.com, ASA, MLS, NWSL, On3, 247Sports). They are exported from the package root (`MlbTeamRosterRow`, `NbaStatsBoxscoredefensivev2Tables`, ...), and `sdv.nhl.nhlRecordsAllTimeRecordVsFranchise({ parsed: true })` resolves to `NhlRecordsAllTimeRecordVsFranchiseRow[]`. Every other wrapper's parsed rows are `Row` (`Record<string, unknown>`).
- **The column rule:** an id column (the runtime's own `isIdColumn`) is `string`, or `string | number` when the schema stores a double (such an id past 2^53 is no exact integer and stays a number, as `load_cfb_pbp_r` `id_play` does); other numbers are `number`, `character` is `string`, `logical` is `boolean`. A column that is null in every capture is `unknown`. Every column is optional and nullable, because the MLB, NHL api-web and 247 parsers leave out a column the payload lacks. Dates are the payload's ISO strings (`string`). Release loader rows get their own row types from sdv-py's loader schemas (the next entry).
- **Wrapper signatures:** every wrapper is a `Wrapper` or `SectionedWrapper`. Without `parsed: true` it resolves to `unknown` (the raw payload; it was `any`). A stats.nba.com / stats.wnba.com endpoint resolves to its tables or, for a one-set payload, that table, as a union; `section` with a table name the schema types resolves to that table's rows. The summary dispatchers resolve to `ParsedTables`.
- **The default export is typed** `Sdv`: one interface per namespace (`NbaWrappers`, `NhlWrappers`, ...) lists every generated wrapper, and each pre-v4 alias carries `@deprecated` and its v4 wrapper's type. Legacy service methods, loaders and the hand-written members (Statcast search, HockeyTech analytics, cricket WP, the basketball producers, odds math) are typed too. A namespace or member that does not exist is now a type error.
- **Checked:** `test/types/agreement.test.js` parses the generated TypeScript and checks every value the parsers return on the committed captures against it (27,441 typed columns, 468,325 cells, 0 mismatches), including the key set of every row and table object and each typed `section`. `test/types/namespaces.test.js` compiles type tests against `dist/*.d.ts` under `strict` and holds every namespace's typed members equal to the runtime object's.
- **Migrating (TypeScript only; no runtime change):** narrow or cast a raw payload (`(await w(args)) as MyShape`), and read typed rows as `string | null | undefined` etc. The API report (`etc/sportsdataverse.api.md`) now lists every wrapper. The parser modules' row type is one exported `ParserRow`.

#### TypeScript — Typed wrapper params and loader rows; strict mode

_#102_

- **Every wrapper takes its endpoint's own params type.** Codegen writes one per endpoint from the endpoint YAML, exported from the package root: `EspnTeamRosterParams` (one per ESPN endpoint, shared by every league; a `soccer` / `cricket` wrapper also takes `league`), `MlbScheduleParams`, `PffApiPlayerDefenseSummaryParams`, and so on. A path param is required unless the YAML makes it optional (`required: false`, a default, `default_from`, or the `now_variant` toggle). A query param is optional unless the YAML marks it required. This is sdv-py's rule. `int`, `str` and `int|str` params take `number | string`, because both go on the URL as text and ids come back from parsed rows as decimal strings. `bool` params take a `boolean`, and `int|List[int]` params take one value or a list. Every param is accepted under its snake_case name or its camelCase alias (`team_id` or `teamId`), and an optional one may be `null` for unset. Flat families add their per-call controls: `headers` everywhere, PFF's `api_key` / `strict`, NFL Pro's `token` / `email` / `password` / `paginate` / `max_pages`, and KenPom's `email` / `password`. The params argument is optional exactly when every param is.
- **Release loaders return typed rows.** Each of the 323 loaders has a row type (`LoadNflPbpRow`, `LoadCfbRatingsRow`, ...) built from sdv-py's loader schemas (`schemas/loader_schemas.yaml`, now vendored at the pin). An id column of integers is `string`, and a DOUBLE id is `string | number`. Other INT64 columns are `number | bigint`, other numbers `number`, `String` is `string`, `Boolean` is `boolean`, `Date` / `Datetime` is `Date`, `List(T)` is an array, and a `Null` column is `unknown`. Every column is optional and nullable. A column the schema does not list reads as `unknown`, since releases add columns over the seasons. `columns: ["game_id", "epa"]` narrows the result to `Pick<LoadNflPbpRow, "game_id" | "epa">[]`, and `format: "columns"` returns `ReleaseColumns<Row>`, an array per column. A deprecated loader has its replacement's type.
- **Parser rows are `Record<string, unknown>`.** `ParserRow` and the return type of every `sportsdataverse/parsers` function (`ParserRow[]`, previously `Record<string, any>[]`) no longer use `any`. `ParserFn` / `FlatParserFn` take `raw: unknown`.
- **The package compiles under `strict`.** The root `tsconfig.json` is `strict: true` across all of `src/`, the legacy `get*` service methods included. Their ids are typed `number | string` and their `{ year, month, day }` arguments `number | string | null`, and T18a's `as any` casts are gone. `tsconfig.strict.json` now equals the build.
- **Checked:** `test/types/loader-agreement.test.js` loads the committed real release fixtures (8 loads, 1,462 typed columns, 35,422 cells) and checks every value against its generated row type: 0 mismatches. The parser agreement test still reports 0 mismatches, and `test/types/surface.check.ts` locks the params and loader overloads under `strict`.
- **Migrating (TypeScript only; no runtime change):** a param the endpoint does not have, a missing required path param, or a non-boolean `bool` param is now a type error. Narrow parser row values from `unknown`. A loader's rows are its row type rather than `Record<string, unknown>`.

#### Error vocabulary, pluggable transport + auth

_#63_

Every wrapper (ESPN and flat-API) now fetches through one runtime core
(`src/core/request.ts`): auth provider → transport → retry → classification.

- **BREAKING: wrapper failures raise `NoDataError` / `AssetFetchError` instead of
  raw axios errors.** `NoDataError` = the fetch worked and there is nothing there
  (HTTP 404, or an ESPN 200 body `{ code: 404 }`, which used to be returned as
  data). `AssetFetchError` = the fetch failed (403, 429, 5xx, network, retries
  exhausted; carries `status`, `url`, `cause`). They are siblings under `SdvError`;
  `NoESPNDataError` aliases `NoDataError`; `SeasonNotFoundError` and
  `TransportUnavailableError` are new too.
- **BREAKING: the Statcast, BartTorvik and HockeyTech getters no longer turn a
  failed HTTP fetch** into `{}` / `""` — they throw like every other wrapper, so
  a failed fetch can't be mistaken for an empty table. (HockeyTech's unknown-league and unparseable-200 cases, which still
  returned `{}` here, throw as of the "HockeyTech hardening" entry below.)
- **Retries:** network errors and the family's retry statuses (default
  `DEFAULT_RETRY_STATUSES` = 403 / 408 / 429 / 500 / 502 / 503 / 504, as
  sdv-py) are retried with exponential backoff + jitter (0.5s doubling, capped
  at 4s), honouring `Retry-After` (capped at 120s). The default budget is 3
  retries, with at most 4 spent on statuses. 403 is retried because ESPN Core v2
  answers 403 under load. Auth-gated families narrow the set with
  `registerFamilyDefaults(family, { retryStatuses })`; `nfl_api` never retries a
  403. A 401 refreshes credentials once.
- **`configure({ transport, auth, retries, timeoutMs, userAgent })`** +
  `getConfig()` / `resetConfig()`. Transports and auth are per family
  (`site_v2`, `core_v2`, `mlb`, `nfl_api`, …) with an optional `default`
  transport.
- **Transports:** `axiosTransport` (default) and `createImpersonatingTransport()`
  — browser TLS fingerprinting via the new **optional peer dependency
  [`impit`](https://github.com/apify/impit)** (`npm install impit`).
- **Auth helpers:** `bearerAuth`, `headerAuth`, `queryAuth`, `tokenAuth` (minted +
  cached tokens), `sessionAuth` (login cookies / headers). NFL.com auth is now a
  `tokenAuth` registered for `nfl_api` (same `NFL_ACCESS_TOKEN` /
  `NFL_CLIENT_KEY` / `NFL_CLIENT_SECRET` behaviour).
- **Fix:** a flat wrapper's `headers` argument is now forwarded for every family
  whose getter takes headers. It was dropped for non-`auth` families such as
  247Sports and Yahoo. HockeyTech's getter builds its own headers and still
  takes params only.
- New guide: *Transport, auth & errors*. CI adds a `strict: true` type-check of
  the runtime core (`npm run typecheck:strict`).

#### HockeyTech season years and season resolution (sdv-py parity)

_#93_

Same rules as sdv-py #694, checked cell for cell against sdv-py on the 20 leagues' seasons feeds (season year and label of all 1,102 rows, the default season, and 3,520 season lookups).

- **BREAKING: `season_yr` is the season's end year in every name form.** The first rule that matches wins: a `YYYY-YYYY`, `YYYY-YY` or `YYYY/YY` span (spaces allowed) gives its end year ("2025-2026" and "2025/26" are 2026; they were 2120 and 2025); a `YY-ZZ` span of consecutive years gives 20ZZ ("26-27 Regular Season" is 2027); otherwise the first 4-digit token, which is a year when it falls in 1950 to this year + 2 and a compact span when its halves are consecutive ("CCHL 2425 Special Events" is 2025, was 2425). Anything else is null. A preseason or exhibition named with the one year it starts in belongs to the next season ("2026 Pre-season", starting 2026-08, is 2027); PWHL's "2024 Preseason", which began 2023-11-01, stays 2024. Every league but AHL, CHL, MHL, PWHL, SJHL and USHL has rows that change.
- **BREAKING: exhibitions get their own `game_type_label`, "exhibition"** (was "regular"), and `hockeytech_resolve_season_id` takes `gameType: "exhibition"`. A "Preseason Exhibition" stays a preseason.
- **BREAKING: `most_recent_hockeytech_season` is the newest regular season** that is not a one-off event, falling back to the newest row of any kind when the feed lists no such season. A preseason the feed lists before its regular season is no longer the default: ECHL in the 2026 preseason window gives 2026, not 2027.
- **BREAKING: `hockeytech_resolve_season_id` skips one-off events and ranks what is left.** For a regular season or playoffs, all-star games, showcases, prospect games, combines, special events, exhibitions and play-ins are dropped (AHL 2026 is 90, not the 91 All-Star Challenge). The remaining rows rank by: no other league's code in the name ("CCHL 2009/2010" in the OJHL feed ranks last), the name says its game type, the name spans two years, then feed order. Single-year tournaments ("2025 Mowat Cup", "2025 Cottage Cup") therefore lose to the regular season but still resolve where they are all a league has (CHL's Memorial Cups). Divisions listed side by side with neither marker keep feed order (BCHL 2024: "2023-24 BC Regular Season" but "2024 AB Playoffs"); pass `seasonId` for the others.
- The PWHL fallback table (used when the seasons feed fails or lacks the season) now has ids 1 to 11, as in sdv-py.
- 50 return-column descriptions in the `hockeytech_scorebar`, `_schedule`, `_stats`, `_player_search`, `_leaders` and `_team_roster` tables, and the seasons table's `season_yr` and `game_type_label`, now use sdv-py's text (sdv-py #690 and #694), with sdv-py function names replaced by the JS ones.

#### HockeyTech hardening (error vocabulary, User-Agent, returns descriptions)

_#86_

- **BREAKING: a failed HockeyTech fetch is no longer an empty result.** The shared getter behind the 16 `hockeytech_*` wrappers and the season helpers used to turn any HTTP-200 body it could not use into `{}` (so `parsed: true` gave `[]`). It now throws `AssetFetchError` for an empty or unparseable body and for HockeyTech's in-body error sentinels (`{"SiteKit"|"GC": {"Undefined": "Undefined Tab <view>"}}`, `{"error": "InvalidView error: …"}`). The one reply that still reads as empty is the recognised plain-text `Feed type access denied.` (a league key without access to that feed, e.g. MJHL's game summary): `{}` raw, `[]` parsed, as in sdv-py. HTTP 404 stays `NoDataError`. A missing or unknown `league` now throws instead of returning `{}`.
- **BREAKING:** `most_recent_hockeytech_season` / `hockeytech_season_id` throw on a failed fetch instead of returning 2026 / `[]`. When the feed answers with no seasons, `hockeytech_season_id` returns `[]` and `most_recent_hockeytech_season` throws `NoDataError` (sdv-py returns a hard-coded 2026, already stale: PWHL's newest season is 2026-27). `hockeytech_resolve_season_id` keeps the PWHL fallback table for a failed fetch, but rethrows a non-`SdvError`.
- The `<lg>_pbp` / `<lg>_game_corsi` analytics now also reject a `GC` error sentinel on the game summary (they used to take it as blank game metadata).
- HockeyTech requests send the configured User-Agent (`configure({ userAgent })`, default `Mozilla/5.0 (compatible; sportsdataverse-js/4.x)`) instead of a hard-coded one carrying a `+https://` token, which also overrode `configure`. HockeyTech and Baseball Savant both answered 200 to the default UA (live check, 2026-10-05).
- `parse_hockeytech_scorebar` now shares `parse_hockeytech_schedule`'s implementation (same `SiteKit.Scorebar` payload); both names stay.
- The `hockeytech_scorebar`, `_stats`, `_player_search`, `_player_game_log`, `_playoff_bracket` and `_transactions` returns tables replace 250 placeholder descriptions ("HockeyTech `x` field.") with real ones: sdv-py's text where the column exists there and the captured data agrees with it, otherwise text written from the captured payloads. `hockeytech_schedule` (the same `SiteKit.Scorebar` frame) now carries the scorebar descriptions, replacing several that were wrong (`date`, `game_letter`, `quick_score`).

#### HockeyTech schedules read the season-scoped schedule view

_sdv-py "fix(hockeytech): schedules read the season-scoped modulekit/schedule view"; spec in sdv-internal-refs #49, sdv-swagger #34_

- **BREAKING: `hockeytech_schedule` / `hockeytechSchedule` reads `modulekit/schedule&season_id=<id>`**, which the feed scopes to that one season. It used to read `modulekit/scorebar` with a 10,000-day window and `limit=10000`; scorebar ignores the `season_id` it is sent, returns games oldest-first and stops at the limit, so AHL season 90 (2025-26) came back as 10,000 games from 1995 to 2012 and none from 2025-26. Live on 2026-10-08 the schedule view returned only the requested season in all 20 leagues (AHL 2025-26: 1,152 games, OHL 682, PWHL 120). With no `season_id` the feed returns the season in progress, which can be a preseason; a season's playoffs and preseason are separate season ids.
- **BREAKING: the date-window params are gone from `hockeytech_schedule`:** `number_of_days_back`, `number_of_days_ahead`, `limit` and `league_id`. Use `hockeytech_scorebar` / `hockeytechScorebar` (unchanged) for games in a date window. `hockeytech_schedule` takes `league`, `season_id` and a new optional `team_id` (one team's games).
- **BREAKING: `parsed: true` rows carry the schedule view's columns, not the scorebar's.** The main renames: `id` stays and `game_id` is added (equal); `home_id` → `home_team` (the HockeyTech team id) with the name in `home_team_name` (was `home_long_name`); `home_code` / `home_city` / `home_nickname` → `home_team_code` / `home_team_city` / `home_team_nickname`; `home_goals` → `home_goal_count`; every `visitor_*` → `visiting_*` (`visitor_id` → `visiting_team`, `visitor_goals` → `visiting_goal_count`, …); `game_status` is now the label (`"Final"`, `"Final OT"`, `"Final OT2"`, `"Final SO"`, `"Postponed"`, or the start time) where it was the numeric code, which moves to `status` (1 not started, 2 in progress, 3 unofficial final, 4 final); `game_status_string` / `_long` are gone. Same name, new meaning: `date` is the display date (`"Sep. 19"`; the YYYY-MM-DD date is `date_played`) and `scheduled_time` is the display time (`"7:00 pm EST"`; HH:MM:SS is `schedule_time`). `league_id` is gone. `date_time_played` is local time with a misleading `Z` suffix, not UTC: use `game_date_iso8601` for the real offset. The returns table lists all 78 columns seen on the 20 leagues' real replies; the 15 leagues without a `broadcasters` object ship flat `*_video_url` / `*_webcast_url` columns instead. This supersedes the #86 note above that schedule and scorebar share one `SiteKit.Scorebar` frame: `parse_hockeytech_scorebar` keeps returning the scorebar rows unchanged.

#### HockeyTech derived coordinates are rotations of the feet frame

_sdv-internal-refs #50 / #51 (`hockeytech/CANVAS.md`, "The derived columns, defined"); the same fix as fastRhockey #75, and the one going into sdv-py's `add_coord_transforms`_

- **BREAKING: `x_coord_fixed` / `y_coord_fixed`, `x_coord_right` / `y_coord_right` and `x_coord_vertical` / `y_coord_vertical` change values** in `add_coord_transforms`, `enrich_pbp` and the `<lg>_pbp` / `hockeytech_enriched_pbp` analytics. They are now rotations of the rink-feet frame `x = x_coord / 3 - 100` (−100..100), `y = 42.5 - y_coord * 85 / 300` (−42.5..42.5): `*_fixed` = `(-x, -y)` for every event, so the home team shoots right (the feed's home team attacks raw x = 0 in every period, 320 PWHL games); `*_right` = `(-x, -y)` for home events and `(x, y)` for visitor events, so every team shoots right; `*_vertical` = `(-y_coord_right, x_coord_right)`, so every team shoots up. The old home flip `100 + (100 - x)`, `42.5 - (y - 42.5)` was a 0–200 × 0–85 mirror applied to centre-origin feet: on PWHL game 42 the home team's shots and goals had `x_coord_right` 191.7–289.7 ft and `y_coord_right` 49.0–125.2 ft, off the rink; they now run −8.3–89.7 ft, like the visitor's −3.7–91.0. `x_coord_fixed` was `x / 3` and `y_coord_fixed` applied the y transform twice (74.8–96.4 ft); neither had a meaning.
- **BREAKING: the right and vertical columns are `null` when an event's side is unknown**: a null or empty `team_id` or `home_team_id`, or no `home_team_id` column. Faceoffs carry no team, so theirs are null, as is every event of a game enriched without its game summary. They used to take the visitor's (unflipped) values.
- `x_coord`, `y_coord`, `*_original`, `*_neutral`, `shot_distance` and `shot_angle` are unchanged. The `load_pwhl_pbp` release dataset is built by the R / Python producers, so its derived columns change when it is rebuilt with the fix.
- **Oracle:** the HockeyTech analytics oracle moves to sdv-py ac69bb7, the merge of sdv-py #728, which makes the same fix there (`HOCKEYTECH_PIN` in `tools/sdv_py_pin.py`; the other ports stay at `PORT_PIN`). Regenerated there, it differs from the old oracle only in the six derived columns, and the cell-by-cell parity test now compares them too.

#### HockeyTech empty-net goals measure to the net their team attacks

_sdv-internal-refs #52 (`hockeytech/CANVAS.md`, "Shot geometry"); the same rule as fastRhockey and sdv-py's `add_shot_distance_angle`_

- **BREAKING: `shot_distance` / `shot_angle` change for empty-net goals scored from the shooter's own half** in `add_shot_distance_angle`, `enrich_pbp` and the `<lg>_pbp` / `hockeytech_enriched_pbp` analytics, and `scoring_chance` (distance ≤ 25 ft) follows. A goal whose `empty_net` is `"1"` (the goal-level field `parse_pbp` takes from `properties.isEmptyNet`) is measured to the net its team attacks, `dx = |attack_x - x|`, with `attack_x = -goal_x` (−89 ft) for the home team and `+goal_x` for the visitor, as the feed lays out the rink; it used to measure to the nearer net, `dx = goal_x - |x|`. On 320 PWHL games, 27 such goals move from a median 59 ft to 126 ft. On the attacking half the two formulas agree.
- Every other event keeps the nearer net: per-event validation found that own-half events with a goalie in net carry mirrored coordinates. The goal-twin shot rows carry no `empty_net`, and a row with a null or empty `team_id` / `home_team_id` (or no such column, e.g. a game enriched without its summary) also keeps the nearer net.

#### Fox is vendored from sdv-py's `fox_api`

_#85_

- **BREAKING — Fox:** `sdv.fox` is now vendored from sdv-py's `fox_api`.
  - The canonical names are `fox_api_*` / `foxApi*`. Every pre-v4 `fox_*` name is a deprecated alias.
  - `scorechip` no longer sends `api-version`, which made it answer 400.
  - The 5 routes sdv-py dropped as dead (`fs_feed`, `fs_images`, `fs_layouts`, `fs_videos`, `explore_favorite`) keep their old names, are deprecated, and warn once (`DeprecationWarning`, code `SDV_DEPRECATED_ENDPOINT`, the code every deprecated endpoint now carries, `recruiting_*` included).
  - `parsed: true` output is unchanged.

#### Yahoo stats graph: no locale params, no `league` default

_#64_

- **`sdv.yahoo.*` (stats graph):** host is now
  `https://graphite-secure.sports.yahoo.com/v1/query/shangrila` (same final URLs).
  The wrappers no longer declare `lang` / `region` / `tz` (Yahoo applies the same
  locale defaults server-side) and the stats queries no longer default
  `league=ncaaf` — pass `league` explicitly. **BREAKING** for callers that passed a
  locale or relied on the `league` default.

#### Legacy `get*` methods: typed errors, retries, timeout

_#90_

- **BREAKING — errors:** a failed fetch throws a typed error instead of a raw axios error. HTTP 404 is `NoDataError`. A 403 / 429 / 5xx that persists after retries, or a network error, is `AssetFetchError`, whose `cause` carries no request config. These cases differ beyond the error class:
  - The ESPN methods that return the body as-is (`getScoreboard`, `getStandings`, `getTeamList`, `getTeamInfo`, `getTeamPlayers`, `getConferences`) now throw `NoDataError` for ESPN's HTTP 200 `{ code: 404 }` body, which they used to return. They throw `AssetFetchError` for a 2xx body that is not JSON, which they used to return as a string.
  - On such a body, `nba.getSummary` / `mlb.getSummary` used to return a 12-key object of `undefined`s and `mbb.getSummary` / `wbb.getSummary` a 7-key one. They now throw `NoDataError` / `AssetFetchError`. The other 12 summary-reading methods (`getSummary` on cfb / nfl / nhl / wnba, `getPicks` on 6 leagues, NHL `getPlayByPlay` / `getBoxScore`) used to throw a `TypeError` there. They now throw `NoDataError` / `AssetFetchError` as well.
  - `sdv.ncaa.getInfo` / `getBoxScore` / `getPlayByPlay` / `getScoreboard` (casablanca) used to return a 2xx body that is not JSON as a string. They now throw `AssetFetchError`.
  - A 403 / 408 / 429 / 5xx is now retried (at most 4 times) before it fails. The 247Sports and stats.ncaa.org families never retry a 403.
  - Requests now time out after 30 s by default (`configure({ timeoutMs })`); they had no timeout. They also send the sportsdataverse User-Agent instead of axios's. The deprecated 247Sports scrapers still send their own browser User-Agent.

### Added

#### `section` on the stats.nba.com / stats.wnba.com wrappers

_#98_

- **`nba_stats_*` / `wnba_stats_*`:** `{ parsed: true, section: "<result set>" }` returns that one result set, as sdv-py's `result_set` does; an unknown name returns `[]` (sdv-py: a zero-row frame, no error). Without `section` the result is unchanged. Each result set of the committed real captures equals sdv-py's frame. The playground passes `section` to flat multi-table parsers and offers a section picker; the parity oracles keep sdv-py's NaN / inf as a marker the tests decode.

#### NFL Pro email/password login

_#80_

- **NFL Pro** (`nfl_pro`) can now log in for you, ported from sdv-py's `nflpro_runtime`. The token resolves in sdv-py's order: `headers.Authorization` > `token` > `NFLPRO_TOKEN` > a headless-browser id.nfl.com login with `email` / `password` on the call, else `NFLPRO_EMAIL` / `NFLPRO_PW` (the same env var names as sdv-py) > `NflProAuthError` with instructions. `NFLPRO_TOKEN` wins over `email` / `password` on the call, as in sdv-py.
- The login drives id.nfl.com as a state machine (e-mail, an optional passkey offer, password, in whatever order the site shows them). It keeps only a token whose JWT carries an active `NFL_PLUS_*` plan, because an anonymous token looks the same. Tokens are cached per account until 120 s before they expire, keyed by an HMAC of e-mail + password under a random per-process key (a wrong password is never answered from the cache; expired entries are dropped). Concurrent calls for one account share one login; the whole login has one 3-minute deadline, after which the browser is closed and every waiter rejects. A `401` on a logged-in token drops it and logs in again once (a supplied token is never re-minted). The e-mail, password and token never reach an error, its `cause`, or a warning; note that `DEBUG=pw:api` makes Playwright itself log `fill()` values to stderr.
- The password is submitted **once**: if id.nfl.com still shows the password field afterwards, the login stops with "did not accept the password" instead of retrying (sdv-py resubmits, which with a wrong `NFLPRO_PW` is repeated failed attempts against a paid account).
- `playwright` is a new **optional** peer dependency, imported only when a login is actually needed: `npm i playwright && npx playwright install chromium`. Without it, a login throws `TransportUnavailableError` naming that command.
- New exports `nflProBrowserLogin(email, password, { playwright })` (the login itself; the module is injectable) and `nflProClearTokenCache()`, plus the `PlaywrightLike` type. `nflProToken` (new in this release) is now `async` and takes `{ token, email, password }`. Live test: `SDV_NFLPRO_LIVE=1` (or `SDV_NFL_PRO_LIVE=1`) with `NFLPRO_TOKEN` or `NFLPRO_EMAIL` / `NFLPRO_PW`.

#### ESPN basketball PBP producers (NBA / WNBA / MBB / WBB)

_#82_

- `sdv.<lg>.espn_<lg>_pbp(game_id, { raw })` plus `helper_<lg>_pbp(game_id, pbp_txt)` and its stages `helper_<lg>_pickcenter`, `helper_<lg>_game_data`, `helper_<lg>_pbp_features` (+ camelCase, e.g. `sdv.nba.espnNbaPbp`, `sdv.mbb.helperMbbPbp`) for `nba`, `wnba`, `mbb`, `wbb`, under sdv-py's names. `espn_<lg>_pbp` fetches the summary through `espn_<lg>_summary`, keeps sdv-py's incoming keys (absent ones defaulted as py does) and returns py's cleaned game dict: `plays` rows with py's column names and order (dotted, e.g. `end.half_seconds_remaining`), the `timeouts` map (team id -> `{"1": play ids, "2": play ids}`), and the summary keys passed through; `raw: true` returns the trimmed payload. The helpers are pure. Ported from sdv-py (pin 719de79) with its per-league facts: NBA quarters with the 720 / 1440 / 2160 / 2880 ladder; WNBA and WBB use the format's period count (else the season year: WNBA halves before 2006, WBB before 2016) for the 600-second quarter or 1200-second half ladders; MBB plays halves with its own columns (`half` = period, `start.period_seconds_remaining`, ...) and an Int32 M:SS clock -- a decimal clock such as `"23.4"` throws, as in py, but ESPN's college feeds use whole-second M:SS clocks, so that only happens on a non-MBB payload; OT is 300 seconds everywhere. Seconds-remaining columns round to float32 at every step like polars. `helper_<lg>_pickcenter` / `helper_<lg>_game_data` return a value taken from the pickcenter as a one-element array (py: a numpy array), e.g. `gameSpread: [-8.5]`; a league default stays a scalar. The play `id` column and the `timeouts` id lists are exact decimal strings in every era (see "integer id columns are decimal strings, everywhere" above). Lag / lead / row numbers never cross a `game_id`. Not ported, deliberately: `<lg>_pbp_disk` (it reads a local JSON path; in JS, `JSON.parse` the file and call `helper_<lg>_pbp`, and `fs` would break browser builds). Parity: every league is compared cell by cell with sdv-py's own `espn_<lg>_pbp` on 19 real captures (5 new live-captured games: WNBA 2003 halves, WBB 2015 halves + OT, WBB 4OT, MBB 2OT, NBA OT with two pickcenter providers) and 25 derived payloads, including the halves cutoffs pinned on both sides (`tools/parity/espn_basketball_pbp_oracle.py`).

#### ESPN basketball box producers (NBA / WNBA / MBB / WBB)

_#81_

- `sdv.<lg>.helper_<lg>_player_box(summary)` and `helper_<lg>_team_box(summary)` (+ camelCase, e.g. `sdv.nba.helperNbaPlayerBox`) for `nba`, `wnba`, `mbb`, `wbb`: one game's ESPN summary payload in, the rows the hoopR / wehoop box-score releases publish out. Pure (no network): fetch with `espn_<lg>_summary({ event_id })` and pass the result in. Ported from sdv-py (pin 719de79) with its per-league facts: NBA/WNBA carry `plus_minus` (a string such as `"+16"`), MBB/WBB do not; MBB/WBB skip a game whose second team ships no athletes, NBA/WNBA publish the first team's rows; MBB orders `active` last. Same columns, order and null handling as sdv-py; Int32 columns are numbers, except the id columns (`game_id`, `team_id`, `athlete_id`, `opponent_team_id`), which are decimal strings like the release loaders return; `game_date_time` and `game_date` are JS `Date`s, exactly as the release loaders decode the published parquet (the instant, and the New York calendar date at UTC midnight), so producer rows and loaded rows join on the same values. A payload sdv-py skips returns `[]`. Parity: every helper is compared cell by cell with sdv-py's output on 14 real captures (full games in all four leagues, plus archival, one-sided, scheduled and stat-less payloads) and 24 derived gate payloads (`tools/parity/espn_basketball_box_oracle.py`).

#### Release dataset loaders (323 `load*` functions)

_#67_

- **New:** one loader per entry of sdv-py's `releases.yaml` (vendored verbatim), generated onto its league namespace as camelCase + snake alias, e.g. `await sdv.cfb.loadCfbPbp({ seasons: 2024, columns: ['game_id', 'text', 'EPA', 'home_wp_before'] })` / `sdv.cfb.load_cfb_pbp(...)`: cfb 71, nba 41, mbb 34, wbb 34, wnba 34, mlb 32, nfl 29, nhl 27, pwhl 21 (new `sdv.pwhl` namespace). They read the published SportsDataverse / nflverse parquet assets — play-by-play with EPA/WP, schedules, rosters, box scores, ratings, player value — and resolve to an array of plain row objects. Options: `seasons` (one or a list; integers or 4-digit year strings, anything else raises `SdvError`), `columns` (read only those), `format` (`"rows"` default, or `"columns"` → `{ [column]: values[] }`, ~4x lighter), `maxCells`, `timeoutMs` (default 5 min).
- **Size guard:** before decoding each season, a loader adds its rows × columns (from the parquet footer) to a running total and checks it against `maxCells` (seasons are downloaded and decoded one at a time, so at most one compressed download is held) — by default V8 heap limit / 100 for rows (≈45M cells on Node's default 4 GB heap) and / 30 for `format: "columns"` — and throws a catchable `SdvError` naming `columns`, `format: "columns"` and `--max-old-space-size` instead of crashing the process. A full row-object read of CFB play-by-play 2024 (163,567 × 506) needs ~5.4 GB of heap; `format: "columns"` loads it in ~1.7 GB, and the generated play-by-play examples pass `columns`.
- Seasons below a loader's floor raise `SeasonNotFoundError` before any download; a season with no asset (HTTP 404) is skipped with a warning; any other failure raises `AssetFetchError`. Multi-season results union columns, null-fill gaps and cast a column whose type changed between seasons to the common type (sdv-py's `diagonal_relaxed`: an integer id that became a string → strings, `"123"` never `"123.0"`). `{season + 1}` assets (nba_stats) take the START year, as in sdv-py. The three `load_nba_stats_*_v3` loaders are deprecated aliases (one-time `DeprecationWarning`).
- Id columns (`id`, `*_id`, `*_ids`, `*_pk`) of integers are exact decimal strings whatever their stored width — ESPN play ids (`id` in CFB / MBB play-by-play, 18 digits) are beyond 2^53 — and `id_int64` columns are pinned to Int64 first, as sdv-py's `_cast_ids_int64` does (canonical integer strings convert; anything else is left untouched). Other INT64 columns are plain `number` when every value is a safe integer, else `BigInt` with one warning per column per process (see "integer id columns are decimal strings, everywhere" above).
- Downloads go through the new keyless `releases` transport family (default retry statuses, 403 included). Parquet is decoded by the new runtime dependencies `hyparquet` + `hyparquet-compressors` (the assets are ZSTD from Polars and SNAPPY from arrow-cpp). Node only; loaders are not in the docs playground. Each league's reference gains a **Dataset loaders** page.

#### Odds market math (sdv.odds)

_#74_

- `sdv.odds` market math, ported from sdv-py `wexp.market` (pin 719de79): `prob_from_american`, `prob_from_decimal`, `devig_multiplicative`, `devig_shin`, `spread_to_prob`, `logit_blend`, `moneyline_pair_prob` (snake_case + camelCase). Same formulas, edge cases and error types as Python; parity-tested against a committed sdv-py oracle over real The Odds API h2h rows.

#### 247Sports via `sdv.sports247` (supersedes `recruiting`)

_#68_

- New namespace `sdv.sports247` with 47 wrappers vendored from sdv-py at the pin. `sports247` (12) covers the 247Sports Recruit Database on `ipa.247sports.com`: recruits, transfers, coaches, institution rankings, the ranking feeds, target predictions, positions, sport years and tag autocomplete. `sports247_site_pages` (35) covers the `247sports.com/*.json` page models: player, recruitment, season, coach, institution, league and event. Parsers `parse_sports247_result_set` and `parse_sports247_site_page` are faithful ports of sdv-py's. sdv-py's returns tables are attached for `sports247` only. The site-page tables are left off because sdv-py's schemas at the pin type many numeric columns as `character`, and a test checks the column types of every attached table against the real captures.
- `sports247` mints the free 247Sports **guest JWT** for you (`GET https://247sports.com/` sets a `JWT` cookie, valid about 12 h). The registered `tokenAuth` caches it, re-mints it a minute before its `exp` and once after a `401`, and `sports247ClearTokenCache()` drops it. If the mint fails, the request goes out without a token, as in sdv-py, and one warning is emitted per process. Public routes still answer; routes that need the token fail with `AssetFetchError`. Neither 247 family retries a `403`.
- Both hosts block plain HTTP clients at the TLS layer, so both families default to the browser-impersonating transport, which needs the optional `impit` dependency (`npm install impit`). Without it, calls reject with `TransportUnavailableError`. The families are kept off the docs playground and its proxy allowlist.
- The 13 RDB routes that need a logged-in 247Sports session are not wrapped, as in sdv-py.

#### Cricket in-play win probability / WPA (`sdv.cricket`)

_#71_

- `sdv.cricket.cricket_win_probability` / `cricket_match_state` / `cricket_expected_runs` / `cricket_wpa` (+ camelCase): faithful port of sdv-py's cricket in-play win probability (resource surface + isotonic calibration, bundled as `dist/models/data/cricket_wp_tables.json`). Pure/offline; parity-tested to 1e-12 against sdv-py outputs on real ESPN + Cricsheet states.

#### Subscription families: PFF Developer API, KenPom, NFL Pro

_#70_

Vendored from sportsdataverse-py (`719de79`). Each needs the caller's own paid credentials, has its own runtime, never retries a `403`, and is left out of the docs playground and its proxy allowlist. See the "Subscription families" section of the Transport & auth guide.

- **PFF Developer API** — `sdv.nfl.pffApi*` (68 wrappers, `api.pff.com`). Bearer key from `headers.Authorization` > `api_key` > `SDV_PFF_API_KEY` > `PFF_API_KEY`. `400` / `422` throw the new `InvalidParameterError` with PFF's message; `404` → `NoDataError`; `401` / `403` / `429` / `5xx` and non-object `200` bodies → `AssetFetchError`. Columns withheld by entitlement (`restricted`) warn, or throw with `strict: true` / `SDV_PFF_STRICT=1`. `/v1` query keys stay snake_case as the spec. Parsers `parse_pff_report` / `parse_pff_player_detail` / `parse_pff_v2_table` are ports of sdv-py's and match its output on PFF's published examples.
- **KenPom** — `sdv.mbb.kenpom*` (30 wrappers, `kenpom.com`). Password login (`email` / `password`, or `KENPOM_EMAIL` / `KENPOM_PW`, hoopR's `KP_USER` / `KP_PW`), session reused for 30 minutes; a rejected login throws. The default transport for this family is the browser-impersonating one (kenpom.com's Cloudflare check answers `403` to Node's TLS fingerprint), so it needs the optional `impit`. `{ parsed: true }` returns every table on the page keyed by HTML id; the parser ports sdv-py's `parse_kenpom_page` and the `pandas.read_html` header rules it relies on, and matches sdv-py on the committed fixture and on eight live pages. The parser is node-only (cheerio), so it is registered by the runtime rather than in the browser parser bundle (`NODE_ONLY_PARSERS`).
- **NFL Pro** — `sdv.nfl.nflPro*` (16 wrappers, `pro.nfl.com`). User-bound bearer from `headers.Authorization` > `token` > `NFLPRO_TOKEN`, checked for an active `NFL_PLUS_*` plan and expiry first (`NflProAuthError`). Pages on `offset` until the envelope's `total`; a capped result is flagged `_truncated`. An empty `200` (how the API rejects a parameter) → `InvalidParameterError`. With no token it logs in with `email` / `password` (see "NFL Pro email/password login").
- Core: `registerFamilyDefaults(family, { classifyError })` lets a family map a final failed response to its own error (404 stays `NoDataError`). New exports: `InvalidParameterError`, `NflProAuthError`, `nflProToken`, `resolvePffApiKey`, `hasKenpomLogin`, `kenpomLogin`, `kenpomClearSessionCache`, `parse_kenpom_page`, `NODE_ONLY_PARSERS`, and the `FlatParserFn` / `ParsedTables` types (a flat parser may return a dict of tables, as for KenPom pages and PFF's multi-table bodies).
- Live tests: `SDV_PFF_LIVE=1`, `SDV_KENPOM_LIVE=1`, `SDV_NFL_PRO_LIVE=1`, each also skipped without its credentials.
- `section` (the `MULTI_TABLE_SECTIONS` mechanism, extended): `parse_pff_v2_table` `'rows'` (default) / `'teamTotals'`, `parse_pff_player_detail` `'weeks'` (default) / `'career'`, and for the dict-default `parse_pff_report` / `parse_kenpom_page`, one table by name (a PFF report or dict key, a KenPom table id). An unknown name throws, listing the valid ones. `MULTI_TABLE_SECTIONS` entries may now have `default: null` (sdv-py's dict of tables) and `sections: null` (payload-named tables, described by `dynamic`). The reference docs and JSDoc show `section` for every multi-table wrapper.
- **Public TS type change:** `PARSERS` / `parserFor` are now typed `FlatParserFn` (`(raw, section?) => rows | ParsedTables`), since a flat parser may return a dict of tables. Code that called `parserFor(...)(raw).map(...)` must narrow the result first.
- `sportsdataverse/parsers` exports `parse_pff_report` / `parse_pff_player_detail` / `parse_pff_v2_table` / `parse_pff_matrix` / `parse_nfl_pro_stats` and `parse_kenpom_page`. The playground bundle is now built from `src/parsers/browser.ts`, which excludes the node-only KenPom parser.
- KenPom: explicit-credential sessions are keyed by an HMAC of e-mail + password under a random per-process key (never the plaintext or an unsalted hash), cached only after a successful login, and capped at 8, so a corrected password now works. Concurrent calls for one account share a single login, and a request in flight keeps its session even if a ninth account evicts it from the cache. A page that comes back logged out refreshes the session it used once, then throws `AssetFetchError`; it is never returned as data. A `401` refreshes the session the request actually used (`AuthContext.request` is passed to `refresh`).
- NFL Pro: boolean query params are sent as sdv-py's `requests` sends them, `"True"` / `"False"` (unverified live).

#### HockeyTech analytics: shifts, time on ice, on-ice tracking, Corsi/Fenwick

_#73_

Port of sdv-py's `hockeytech/_analytics.py` (+ `parse_shifts` / `parse_pbp`) at the existing pin (`719de79`), in `src/analytics/hockeytech.ts` (pure) and `hockeytech_family.ts` (fetch).

- Every HockeyTech league gets `<lg>_game_shifts(gameId)`, `<lg>_player_toi(gameId)`, `<lg>_game_corsi(gameId)` and py's public `<lg>_pbp(gameId)` (fully enriched play-by-play) on `sdv.hockeytech` (camelCase aliases too, e.g. `sdv.hockeytech.pwhlGameCorsi(42)`), plus league-parameterised `hockeytech_shift_stints`, `hockeytech_enriched_pbp`, `hockeytech_player_toi`, `hockeytech_game_corsi` taking `{ league, game_id }`. `hockeytech_game_shifts` stays the raw-feed flat wrapper.
- Pure building blocks in `dist/analytics/hockeytech.js`: `parse_shifts`, `parse_pbp`, `enrich_pbp` (game meta, coordinate transforms, clock, power-play back-fill, shot geometry, on-ice), `build_on_ice`, `add_strength_state`, `corsi_fenwick`, `corsi_fenwick_on_ice`, `player_toi`, `game_corsi_rows`, and the rest of py's `_analytics`.
- A 200 body with no recognisable pbp / shift / game-summary structure (unparseable, error sentinel) throws `AssetFetchError`; only a present-but-empty structure gives `[]`. HockeyTech's plain-text `Feed type access denied.` reply (e.g. MJHL `gc/gamesummary`) is recognised as "no access" and treated as empty, as in sdv-py. New `hockeytechGetText` returns the raw feed text; `hockeytechGet` is unchanged.
- Corsi/Fenwick are proxies: the feed has no missed-shot event, so attempts = shot + blocked_shot + goal (`corsi_includes_missed = false`).
- Checked cell by cell against sdv-py's own output (`test/fixtures/hockeytech/analytics/oracle.json`, generated by `tools/oracle/hockeytech_analytics_oracle.py`) on the real PWHL game 42 / OHL game 27225 captures plus hand-built edge frames. Deliberate differences: `enrich_pbp` never fetches (pass the payloads), group-by output order is first-seen, and an empty pbp returns `[]` where py raises.

#### Discovery + name lookup (sdv-py `discover.py` / `find.py`)

_#72_

- `listFunctions` / `functionCount` (index of every wrapper per namespace, `search`, `parsersOnly`, `wrappersOnly`) and `findTeam` / `findAthlete` / `findEvent` / `clearTeamCache` (ESPN name -> id via teams, rosters, scoreboard). Built over the live registries, so generated/renamed wrappers appear automatically. py snake_case aliases exported too.

#### Keyless sdv-py families: On3, ASA, MLS, NWSL, women's T-Rank, ESPN FPI

_#66_

Vendored from sdv-py at the existing pin (`719de79`); no key or login for any of them.

- `sdv.on3.*` (78 endpoints, On3 Recruit Database `api.on3.com/public/rdb`), `sdv.asa.*` (15, American Soccer Analysis, `league_slug` = mls/nwsl/uslc/usl1/mlsnp), `sdv.mls.mls_*` (12, the three mlssoccer.com hosts) and `sdv.nwsl.nwsl_*` (9, StatsPerform SDP; sdv-py's names, v4). MLS and NWSL send the site `Referer` plus a browser User-Agent; NWSL composite ids (`nwsl::Football_Season::<hex>`) go on the wire with the `::` unencoded. The four deprecated On3 `_next/data` scrape shims are not ported.
- `sdv.torvik.bart_wbb_ratings` (women's T-Rank, `barttorvik.com/ncaaw`).
- `espn_<league>_fpi` on every league: ESPN's resolved Football Power Index table (`site.web.api.espn.com/apis/fitt/v3`, a fifth ESPN host family), parsed by `parse_fpi`.
- Parsers are ports of sdv-py's, checked cell by cell against sdv-py's own output on real captures. Multi-table parsers (ASA goals-added, MLS standings and match, NWSL lineups) return one sub-frame under `parsed: true` — the one sdv-py's returns schema documents (ASA `summary`, MLS `entries` / `match_information`, NWSL `players`) — and `section: "<name>"` selects any other (unknown name throws, listing the valid ones; values are in the generated reference). Every sub-frame at once: `parse_asa_goals_added_tables`, `parse_mls_standings_tables`, `parse_mls_match_tables`, `parse_nwsl_lineups_tables` from `sportsdataverse/parsers`.
- A 2xx non-JSON body (HTML bot block) from these JSON hosts is an `AssetFetchError`, not an empty result; a genuinely empty `[]` / `{}` is data.
- Playground proxy: the new hosts (and MLS's per-endpoint `sportapi` / `dapi` hosts) are allowlisted; the proxy supplies the MLS / NWSL `Referer`.

#### stats.nba.com / stats.wnba.com (`nba_stats` 128, `wnba_stats` 111)

_#65_

- Vendored from sdv-py@719de79 onto `sdv.nba.nba_stats_<slug>` (e.g. `nba_stats_leaguedashplayerstats`, `nba_stats_playercareerstats`) and `sdv.wnba.wnba_stats_<slug>`; `league_id` selects `"00"` NBA, `"20"` G-League, `"15"` Summer League (WNBA `"10"`). `{ parsed: true }` runs the ported `parse_nba_stats_result_sets` (single set -> rows, several -> `{ setName: rows }`, empty/malformed -> `[]`).
- **Needs a TLS-impersonating transport.** stats.nba.com fingerprint-blocks plain clients (the request hangs instead of failing) and hangs on datacenter/cloud IPs. Both families default to `createImpersonatingTransport({ browser: "chrome" })` (optional peer `impit`: `npm install impit`) with the sdv-py stats headers, and 403 is never retried. Without `impit`, calls reject with `TransportUnavailableError` explaining the install and the datacenter-IP caveat. A timeout, blank body or bare `{}` is a failure (`AssetFetchError`), never "no data".
- Not on the docs playground proxy. Live tests use their own gate `SDV_NBA_STATS_LIVE=1` (never set in CI).

#### HockeyTech: 15 more leagues, season-id helpers, PWHL views

_#60_

- Registry now covers all 20 sdv-py leagues: added `echl`, `sphl`, `chl`, `ushl`, `bchl`, `ajhl`, `sjhl`, `ojhl`, `cchl`, `gojhl`, `mhl`, `nojhl`, `vijhl`, `kijhl`, `mjhl` (keys/ids copied from sdv-py; `SDV_<LEAGUE>_API_KEY` overrides). Registry entries also carry `pbpStyle` and `otPeriodLength`. Caveats: `ushl` PBP has no coordinates; `mjhl`'s public key has no gamecenter access (pbp/game_summary come back empty).
- New wrappers (every league): `hockeytech_scorebar`, `_player_game_log`, `_player_search`, `_stats`, `_transactions`, `_playoff_bracket`. py's `streaks`, `game_info`, `player_box` and `player_info` are not ported (upstream view absent / non-functional in sdv-py).
- Season helpers on `sdv.hockeytech`: `hockeytech_season_id(league)`, `most_recent_hockeytech_season(league)`, `hockeytech_resolve_season_id(league, {season|seasonId, gameType})` (camelCase too).
- `hockeytech_seasons` parsed rows gain `season_yr` and `game_type_label`; `hockeytech_schedule` now defaults to the full-history window (`numberofdaysback/ahead/limit` = 10000, as sdv-py).
- Season ids: `hockeytech_schedule` / `hockeytech_playoff_bracket` take a raw `season_id` (py accepts an end-year `season=`). Resolve first with `hockeytech_resolve_season_id(league, { season })`; brackets need `gameType: 'playoffs'`. The views that sdv-py sends `league_id` on (schedule/scorebar, standings, transactions, brackets) now send the league's registry `leagueId` (overridable via `league_id`).

#### HockeyTech and BartTorvik families

_#49_

3.1.0 was never published to npm; its changes ship in 4.0.0.

Two standalone provider namespaces join the flat-API surface. Both expose
the usual dual-case names (snake_case + camelCase), accept `{ parsed: true }` for
tidy rows, and ship fully column-described returns tables.

- **HockeyTech / LeagueStat** (`sdv.hockeytech.*`, 10 endpoints) — a
  **league-parameterized** women's + junior hockey family covering the **PWHL**
  plus the CHL juniors (**AHL / OHL / WHL / QMJHL**); pick the league with a
  `league` slug (e.g. `sdv.hockeytech.hockeytech_schedule({ league: 'pwhl' })`).
  Endpoints: `seasons`, `schedule`, `teams`, `team_roster`, `player_stats`,
  `game_shifts`, `standings`, `leaders`, `pbp`, `game_summary`. Hosts:
  `lscluster.hockeytech.com` (and `cluster.leaguestat.com` for QMJHL). The
  `src/core/hockeytech_runtime.ts` getter unwraps the JSONP envelope
  (`angular.callbacks._N({…})`) before `JSON.parse`, switches the `gc` feed to its
  `tab=` form (not `view=`), applies the PWHL play-by-play key override, and
  injects each league's `client_code` / `key` / `site_id` from a per-league
  registry (overridable via `SDV_<LEAGUE>_API_KEY`). Ported from `fastRhockey`'s
  `hockeytech_*` and `sportsdataverse-py`'s `sportsdataverse/hockeytech/`.
- **BartTorvik / T-Rank** (`sdv.torvik.*`, 5 endpoints) — men's college-basketball
  advanced analytics (`ratings`, `team_factors`, `game_stats`, `player_stats`,
  `game_schedule`) from `barttorvik.com`. The `src/core/torvik_runtime.ts` getter
  sends a browser-like User-Agent (barttorvik rejects default programmatic UAs)
  and returns the raw response body so each parser can branch on format — CSV via
  papaparse, or `JSON.parse` of the **headerless positional column arrays**
  (31 / 55 / 67 fields, ported verbatim from `hoopR`'s `torvik_*.R`).

A flat family that needs non-JSON bodies or custom request shaping registers its
own getter runtime in `GETTER_OVERRIDES` (`src/leagues/_make_flat.ts`) — the same
pattern as the existing Statcast getter — so the shared no-auth getter stays
JSON-only.

> **Playground caveat.** QMJHL's secondary host (`cluster.leaguestat.com`) works
> from the **library**, but not from the in-browser **playground**: the `/api/run`
> proxy allowlist derives a single host per family, so QMJHL calls there hit the
> primary host. Use the library directly for QMJHL.

#### Returns-table descriptions, utilities catalogue, examples and tutorials

- **Returns-table column descriptions.** Every returns table (ESPN, native families, loaders)
  resolves its blank `description` cells the way sdv-py's generator does: the schema's own text,
  then sdv-py's hand-curated `manual_column_descriptions.yaml` (by schema key, then `_global`),
  then the column descriptions mined from the SDV R packages (`r_column_descriptions.yaml`: the
  league's own-sport packages only — see "Column descriptions are sport-strict" below). Both files are vendored verbatim at
  the sdv-py pin (`vendor.yaml` `copy:`, in the LOCK). `npm run codegen` prints
  `descriptions <family>: <filled>/<total>` and writes `docs/src/generated/description_coverage.json`;
  overall fill went from 26% to 95.8% (stats.nba.com / stats.wnba.com / MLB / the four NHL
  families from 0%). The generated row interfaces carry the descriptions as doc comments. (#107)
- **Loader returns tables + row types in the docs.** Every `load*` block documents its columns
  (`col_name | type | description`, the type being its generated row type's) and names its
  `Load<Name>Row`; ESPN and native blocks name their verified row interface, or say
  _Rows are untyped `Row[]` (not parity-verified yet)._ ESPN endpoints with no fixed table list
  the leagues that expose them and link the parser's section of the parsed-returns page. (#107)
- **Utilities catalogue.** `tools/codegen/utilities.yaml` labels every hand-written non-data export
  (parsers, analytics, odds, models, producers, discovery, transforms, HTTP core, errors, config);
  codegen renders `docs/docs/utilities/`, `src/generated/utilities.ts` and a "Utilities" sidebar
  group. `listFunctions(…, { detail: true })` returns `{ name, kind: 'data' | 'utility', category }`
  rows (`FunctionEntry`); `UTILITY_CATEGORIES` / `UtilityCategory` are exported. (#107)
- **Typed TSDoc on every generated wrapper:** every `@param params.x` carries its TypeScript type and a description
  (the YAML description where sdv-py wrote one, else what the param is), `@returns Promise<…>`
  naming the row interface, and `@see` linking the docs page. The TypeDoc API pages now cover the
  hand-written modules (parsers, analytics, odds, models, producers, HTTP core) besides the four
  basketball ESPN samples. (#107)
- **Breaking-change callouts.** `tools/codegen/breaking.yaml` records every 4.0.0 breaking change
  by surface; each affected generated page opens with a `:::danger Breaking in 4.0.0` admonition
  linking the changelog, and `reference/deprecations.md` carries the "Breaking changes by version" table. (#107)
- **"How this library is built"** (`docs/docs/architecture/`): per surface (ESPN vendored,
  native vendored, native JS-owned, loaders, hand-written) — source of truth, generator step,
  output, CI gate, how to change it, and a codegen-rewritten status block (counts + the sdv-py
  pin). Every generated docs page ends with a visible provenance footer linking its page
  (the hidden MDX comment is gone). (#107)
- **Capture-derived returns schemas for fox / cbs / yahoo / yahoo_scores.** `tools/codegen/regen-capture-schemas.mjs`
  (`npm run schemas:captures`, `--check` gate) rewrites the JS-owned returns schemas of the four
  families from the registered parsers' rows on the committed real captures (the parity manifest's
  cbs / fox / yahoo entries; yahoo_scores reads the editorial captures), so the tables describe the
  4.0.0 per-entity row builders (fox 13 endpoints, cbs 7, yahoo `season_stats_football_passing_ncaaf`,
  yahoo_scores `boxscore` 33 columns / `scoreboard` 104). The 18 fox and 24 yahoo schemas written for
  the pre-port output with no capture are marked `unverified` (the docs render the note, not the
  table). `test/parsers/capture-schema-agreement.test.js` holds every one to its parser: the column
  set is the rows' key union, every value is of its column's type, ids are decimal strings, and a
  capture-less endpoint publishes no table. (#107)
- **Column descriptions are sport-strict.** The cross-sport `_merged` union of the R-package
  descriptions is never read: a league resolves through its own sport's packages only (hoopR +
  wehoop for basketball, cfbfastR for cfb, the NFL packages for nfl, baseballr for baseball,
  fastRhockey for hockey); an unmapped namespace and the shared parsed-returns page get sdv-py's
  manual text only; the NFL aggregate families (nfl_api / nfl_pro / pff_api) get no play-level
  nflfastR text. Overall fill is 90.4% (honest; it read 95.8% with the leak), floor 0.90, with a
  denylist of sport-specific phrases asserted over the generated docs. (#107)
- **Breaking-change register:** the Baseball Savant `parsed: true` typing change is on record (19
  entries); a family's vendored / JS-owned label in the docs footer comes from vendor.mjs's
  `# VENDORED` header (kenpom is vendored; the yahoo page names both its families). (#107)
- **Runnable examples.** `examples/` holds 16 ESM scripts (`NN_<topic>.mjs`), one per surface
  (ESPN scoreboard / pbp / standings / rankings, Torvik, Statcast + MLB Stats, NHL api-web + EDGE,
  HockeyTech Corsi, soccer, The Odds API + odds math, release loaders, discovery, and three
  sdvplot-js integrations). They run **offline by default**: `examples/_offline.mjs` installs a
  `configure({ transport })` that serves `test/fixtures/**` by URL (an unrouted URL throws);
  `SDV_LIVE=1` hits the real hosts. `node --import ./_resolve.mjs <script>` resolves
  `sportsdataverse` from the repo's `dist/` (no install) and `@sportsdataverse/*` from a sibling
  sdvplot-js checkout (`SDVPLOT_JS_DIR`); a script that needs an unbuilt sdvplot-js prints
  `skipped:` and exits 0. `test/examples.test.js` runs every script. (#108)
- **Tutorials.** `docs/docs/tutorials/` grows to 17 pages (+ an index with a sources column), one
  per example script: the script's source and its frozen output are injected by the output
  injector's new `script` family (`inject:source` / `inject:example` markers; artifacts copied to
  `docs/static/examples/`) and drift-gated by `npm run docs:examples:check`. The ESPN basketball
  shot-coordinate frame used by the shot-chart tutorial was fitted on four captures, one of them
  committed and held to it by `test/examples-shot-frame.test.js` (`coordinate_x` = feet across, hoop
  at 25; `coordinate_y` = feet from the hoop, which fits at y ≈ 0–1; both teams on one basket; free
  throws carry a sentinel). New fixtures with provenance READMEs: WNBA 2025 / NFL 2024 /
  LaLiga 2024 standings, NFL 2024 week-1 scoreboard, one verbatim Odds API historical snapshot. (#108)
- **llms.txt.** `docusaurus-plugin-llms` emits `llms.txt`, `llms-full.txt` and a `.md` copy beside
  every docs page (TypeDoc's `docs/api/**` excluded from all three; `test/docs-llms.test.js` pins
  the config). (#108)
- **Live-editable code blocks.** `@docusaurus/theme-live-codeblock` with a swizzled
  `ReactLiveScope` exposing the browser parser bundle, `fetchViaProxy` (the `/api/run` request
  body), `resolve` + `endpoints`, `<Table/>` and React; new guide `guides/live-blocks.md`. (#108)
- **Open in StackBlitz.** An `OpenInStackBlitz` button under every tutorial's script and in the
  quickstart opens the snippet as a Node project on StackBlitz (`@stackblitz/sdk`, loaded on
  click). The source map `docs/src/generated/examples-source.json` is written by
  `tools/docs/examples-source.mjs` as part of `npm run docs:examples`. (#108)

### Changed

#### Version 4.0.0

_#105_

- `package.json` is `4.0.0`. The default User-Agent is `Mozilla/5.0 (compatible; sportsdataverse-js/4.x)` (was `3.x`; `configure({ userAgent })` still overrides it), and `SECURITY.md` names the 4.x line as the one receiving fixes.

#### sdv-py `frames_by` returns schemas

_#96_

- **Codegen:** sdv-py adds `frames_by` (a request parameter name) to a `kind: frames` returns schema when the function returns ONE table, whose columns are the frame that parameter's value names (the pff_api `/v2` reports: `position_report` and `team_report` by `report`, `team_leaders` by `group`, `team_stats` by `category`). `vendor` accepts the key only on `kind: frames`, only as a non-empty string, and only when every endpoint that attaches the schema takes that parameter; anything else still fails closed. The reference docs render one column table per value ("When `group` is `passing`") under a single-table heading instead of "an object of tables", and the wrapper's `@returns` says the columns depend on the parameter. The parity harness counts every frame's columns but leaves these endpoints unverified (a capture records no request parameter to pick the frame by). The returns-table renderer moved to `tools/codegen/returns-tables.mjs`, so the tests run the real sdv-py schema through it. Unblocks the vendor sync (#88, #95).

#### Tooling, playground and docs cleanup

_#92_

- **Exports:** `DEPRECATED_NAME_CODE` and `DEPRECATED_ENDPOINT_CODE` are exported from the package entry, so callers can filter the v4 rename and dead-route `DeprecationWarning`s by `w.code` without copying the strings.
- **Playground:** five Examples presets named pre-v4 family stems (`mlb_api`, `cbs_napi`, `fox_bifrost`, `yahoo_shangrila`, `yahoo_editorial`) and selected nothing; they now use `mlb`, `cbs`, `fox`, `yahoo` and `yahoo_scores`, and a test checks that every preset and guide cell resolves. The parser bundle is rebuilt (the HockeyTech scorebar parser was stale), and a test now compares it byte for byte with a fresh `npm run bundle:parsers`.
- **`from-openapi`:** a `--host` without its `https://` scheme now fails with a message that names the fix, instead of a bare `Invalid URL`.
- **Oracle generators:** every sdv-py oracle generator (`tools/parity`, `tools/oracle`) runs one shared guard, `tools/sdv_py_pin.py`: the checkout must be at the pin, clean, and the one `sportsdataverse` is imported from. The cricket and odds generators had no pin check before. The cricket and HockeyTech generators now produce the same bytes on every run; their committed fixtures changed in key and row order only. The six keyless-parser oracles (On3, ASA, MLS, NWSL, FPI, women's T-Rank) now have a generator too, `tools/parity/keyless_oracle.py`, which reproduces them byte for byte.
- **Tests:** a test scans every page Docusaurus compiles for braces and tags that MDX would parse (it reports file:line), so a broken page fails locally and not only on Vercel. Warn-once warnings share one registry that tests can reset, and tests that trigger a deprecation on purpose capture the warning instead of printing it.

#### Vendor tooling + CI hardening

_#89_

- **`fetchWithRetry`:** each attempt gets its own `AbortSignal.timeout` (30 s), and the body is read inside the attempt, so a hung socket or a mid-body reset is retried (error names the URL) and cannot stall a job. Worst case per URL: 3 x 30 s plus 1.5 s of backoff. `raw.githubusercontent.com` file fetches retry exactly like the API ones.
- **BOM:** upstream text is decoded by one function for a fresh fetch and a committed copy, so a leading BOM can never make the two diverge. The bytes on disk (and in LOCK) stay verbatim.
- **Overlays:** an overlay addition whose `path` duplicates a vendored endpoint (or an earlier addition) now throws. On a pin bump, `vendor` warns when a whole-key overlay patch replaces a key whose upstream value also changed in that bump (the change is masked).
- **`vendor.yaml`:** `py_reserved` gains `espn_nba_pbp`, `espn_wnba_pbp`, `espn_mbb_pbp`, `espn_wbb_pbp` (hand-written in sdv-py); a test checks no generated ESPN wrapper takes one.
- **Workflows:** `timeout-minutes` on every CI, vendor-sync and live-smoke job. The vendor and live steps have their own step timeouts, so a hang reaches the issue step. Live smoke serialises runs and files a separate `live-tests:build-failure` issue when install or build fails (only a failing live step is "drift"). The vendor-sync failure issue names the resolved sdv-py sha.
- **vendor-sync to CI:** the sync PR is opened with `GITHUB_TOKEN`, which starts no `pull_request` run. `ci.yml` gains `workflow_dispatch`, and a separate `dispatch-ci` job (fresh VM, no checkout or npm, the only place with `actions: write`) runs `gh workflow run ci.yml --ref chore/vendor-sync` after the PR is created or updated. The workflow-wide permissions are now empty; the `sync` job holds contents / pull-requests / issues write only, so its token cannot dispatch other workflows (for example a publish).
- **Masked overlay patches:** the check compares the raw upstream value (taken before the schema policy runs) and the warning shows old -> new; it lands in the sync PR body and the step summary. The duplicate-path check keys on host + path + params.
- **Tests:** the token-scoping check allows a token or secret expression only in a step `env` (any other place, including `toJSON(secrets)`, `secrets[...]`, `secrets: inherit` and container credentials, fails, proven on mutated workflow clones); the failed-fetch test runs on a temp copy (`SDV_VENDOR_ROOT`), never the real codegen dir; the pipefail semantics test no longer spawns a bare `bash` on Windows (WSL); the pruned-file check asserts the file is gone instead of reading a spawned process status; the skipped-family pre-bump message is covered.
- **Docs:** `@param params.parsed` on the 130 `kind: frames` flat endpoints now says it returns an object of tables keyed by result set (matching `@returns`). `FLAT_FAMILY_HOSTS` in the generator is built once and frozen.

#### Vendor pin 81eb7e7060: ESPN CDN, Fox, stats/On3 returns tables, `on_missing`

_#85_

- **Pin:** the vendored sdv-py ref moves from `719de79` to `81eb7e7060`. Two JS overlays the upstream absorbed are gone:
  - The MLB `pbp` `timecode` patch (sdv-py #679).
  - The torvik `game_stats` / `player_stats` / `game_schedule` additions. They are vendored now (sdv-py #678). Names are unchanged, and JS keeps its hoopR-ported parsers and its own returns tables.
- **Added — ESPN CDN (`cdn.espn.com/core`):** 5 endpoints become 41 wrappers on 14 leagues: `espn_<lg>_cdn_playbyplay`, `_cdn_boxscore`, `_cdn_schedule`, `_cdn_scoreboard`, and `espn_cfb_cdn_rankings`.
  - The generator honours sdv-py's per-endpoint `include_prefixes` (a probed league allowlist) and the family's `fixed_params` (`xhr=1`, which a caller param can override).
  - Ported parsers:
    - `parse_cdn_game` runs the summary dispatcher and takes `section`.
    - `parse_cdn_scoreboard` and `parse_cdn_schedule` return scoreboard rows.
    - `parse_cdn_rankings` returns a string `team_id`.
- **Fixed — legacy `getSchedule` dates:** `sdv.{nba,wnba,nhl,mlb,mbb,wbb,cfb,nfl}.getSchedule({ year, month, day })` sent `dates=`. The CDN ignores that key and answered with today's page for every date.
  - The methods now route through `espn_<lg>_cdn_schedule`, which sends `date=`. The signature and the return shape (`content.schedule`) are unchanged, and a failed fetch throws `AssetFetchError`.
  - The other legacy CDN methods (`getPlayByPlay`, `getBoxScore` on nba / wnba / mbb / wbb / mlb / cfb / nfl, `sdv.cfb.getRankings`, `sdv.nfl.getWeeklySchedule`) also route through the vendored `espn_<lg>_cdn_*` wrappers instead of raw axios over `http://`: https, the same signatures and return shapes, and the core error vocabulary.
- **Fixed — ESPN JSON families:** a 2xx response whose body is not a JSON object / array (the CDN's HTTP 202 HTML bot challenge, an error page, an empty body) now throws `AssetFetchError` instead of passing through as data. Before, a parsed CDN wrapper returned `[]` (a failed fetch that looked like no data) and the legacy `getSchedule` threw a `TypeError`.
  - Football pages ignore dates, so `cfb` / `nfl` take an optional `week`. A date without a `week` warns once (`SDV_CDN_FOOTBALL_DATE`).
- **BREAKING — Fox:** `sdv.fox` is now vendored from sdv-py's `fox_api`; see [Fox is vendored from sdv-py's `fox_api`](#fox-is-vendored-from-sdv-pys-fox_api) under BREAKING above.
- **Codegen:** an endpoint-level `fixed_params` on a flat family is honoured (sent first, overridable), as sdv-py's spec allows; a family-level one on a flat YAML fails codegen (sdv-py merges it only for ESPN families). `kind: frames` endpoints document their `parsed: true` return as an object of tables keyed by result set.
- **Loaders — `on_missing: raise`:** the 25 seasonal NFL loaders that sdv-py hand-writes (pbp, rosters, the usage/tendency tables, …) now throw `NoDataError` for a season with no published asset instead of skipping it. A failed fetch is still `AssetFetchError`.
- **Returns tables:** sdv-py now derives these from parser output, so they document their columns again:

  | family | tables documented |
  |---|---|
  | 247Sports site pages | 35 |
  | `nba_stats` | 126 of 128 |
  | `wnba_stats` | 110 of 111 |
  | On3 | 23 of 78 (48 are `unverified` upstream) |

  - A `kind: frames` schema renders one table per frame. An `unverified` schema prints its reason. The vendor fails closed on a schema shape it does not know.
  - Kept off, because the parity harness disproves them on real captures:
    - `nba_stats.leaguedashptstats`: the table documents the default measure type, and the 7 other tracking measure types return other columns.
    - 7 On3 tables: sdv-py stringifies a bool column that contains a null, while JS keeps booleans.
- **Parity harness:** 259 more sdv-py captures (124 NBA, 109 WNBA, 26 On3), with `kind: frames` checked frame by frame. Verified endpoints go from 179 to 438.

#### Package checks: attw + publint on the packed tarball, API Extractor reports

_#83_

- **New CI gates** (Node 20 and 22). `npm run pack:check` packs the package with `npm pack` and runs `@arethetypeswrong/cli` and `publint --strict` on that tarball. `npm run api:check` fails when the public API in `dist/*.d.ts` no longer matches the committed API Extractor reports, `etc/sportsdataverse.api.md` (package root) and `etc/sportsdataverse-parsers.api.md` (`sportsdataverse/parsers`). After an intended API change, run `npm run api:report` and commit the updated report, so the change shows up in the PR diff. Generated wrappers are not listed one by one in the report (the default export is typed `Record<string, Record<string, any>>`); they are reviewed through `src/generated/**` and the codegen drift gate.
- **Fixed:** `sportsdataverse/parsers` now resolves its types under TypeScript `moduleResolution: "node"` / `"node10"` (new `typesVersions` entry; the package root already resolved). The `exports` map is unchanged.
- `package.json` now says `"sideEffects": true`. Importing the package registers per-family transport defaults and the KenPom parser, so a bundler must not drop those imports. Behavior is unchanged (a missing field already meant `true`).
- The package stays ESM-only. attw's `cjs-resolves-to-esm` rule is ignored on purpose: CommonJS callers use `await import('sportsdataverse')`, or `require()` on Node 20.19+ / 22.12+.
- New devDependencies only: `@arethetypeswrong/cli`, `publint`, `@microsoft/api-extractor`. `npm audit` is clean.

#### Vendor LOCK online integrity check + vendor-sync hardening

_#78_

- **New:** `npm run vendor:check:online` (CI and the weekly vendor-sync) checks `vendor/upstream/LOCK` against sdv-py's `git/trees/<ref>` at the pinned ref: every blob sha must match, and LOCK's path set must equal exactly what the vendor fetches (computed by the same path-selection helper `npm run vendor` uses), so editing a copy together with its LOCK line, or dropping a LOCK line and hand-editing the vendored copy, both fail. A network failure is a failure to verify, never a pass; 5xx/network errors are retried (3 attempts), 403/404 are not.
- **vendor-sync:** `GITHUB_TOKEN` is exposed to the vendor step only (codegen runs in its own step without it); a ref/vendor/codegen failure opens or updates a "vendor-sync failed" issue naming the failing step (the run still goes red) instead of only failing.
- **Pin bumps:** `npm run vendor` (not `vendor:check`) now removes a py schema copy that the new pin renamed or dropped (byte-identical to the old upstream, not referenced by any endpoint; JS-authored files are never touched). It derives the outgoing outputs per family, and names any family whose prune was skipped.
- The vendor tests no longer flake against their timeout: endpoint-YAML parsing (the slow path, repeated per temp-tree copy) is memoized.

#### CI

_#59, 5447b6b1_

- New weekly `live-smoke.yml` runs the `SDV_LIVE=1` suite and opens/updates one `live-tests:drift` issue on failure; `npm-publish.yml` now runs `npm test` before publishing.
- Every GitHub Action still declaring `using: node20` is on its Node 24 major (`actions/checkout@v5`, `setup-node@v5`, `upload-artifact@v7`, `github-script@v9`, `cache@v5`, …); SHA-pinned steps are repinned to the new major's SHA, not loosened to a tag.

#### Written, documented generated source; bounded TypeDoc

_#51, #53, #54_

- Every ESPN league is emitted as written, TSDoc-documented source (`src/generated/espn/<league>.ts` + a barrel) instead of runtime-materialised wrappers, so TypeDoc and IDEs see every function; the flat-API families likewise (`src/generated/flat/<family>.ts` over a shared `callFlat` core). `makeLeagueModule` / `makeFlatModule` become fallbacks. The reference docs take sdv-py's per-function layout (sport → league category → one page per family, one block per function). TypeDoc over the whole package OOMs, so the site builds a bounded sample from `docs/typedoc.tsconfig.json`. A `.gitattributes` LF rule makes the drift gates deterministic on Windows.

#### Vendor sync to sdv-py `afafaedae4`

_#104_

- The vendored sdv-py ref moves to `afafaedae4`, the pin 4.0.0 ships with (the weekly `vendor-sync.yml` PR).

#### Vendor sync to sdv-py `89c638a6`: NFL Pro / On3 / Fox column descriptions

_#110_

- The vendored sdv-py ref moves from `afafaedae4` to `89c638a6` (sdv-py #700 to #715). It brings sdv-py #714's `manual_column_descriptions.yaml` (the NFL Pro, On3 and `fox_api_<short>` blocks plus five single columns), so the generated returns tables now describe those families. Description fill 89.9% to 93.3% overall (57,520/63,987 to 59,707/64,000 cells): `nfl_pro` 0/1,036 to 1,006/1,036 (97.1%), `on3` 152/1,024 to 1,024/1,024, `fox` 18/193 to 193/193; `asa`, `nba_stats`, `wnba_stats` and `pff_api` gain cells too. `r_column_descriptions.yaml` is unchanged. `test/codegen-descriptions.test.js` raises the overall fill floor from 0.89 to 0.93 (the measured 93.3%, rounded down); the wrong-sport denylist still passes on the sport-scoped text.
- ASA (sdv-py #715's codegen run): new `asa_players_xpass` wrapper (`/{league_slug}/players/xpass`, with its returns schema) and a `league_slug` parameter description on every ASA endpoint. The API report (`etc/sportsdataverse.api.md`), `test/fixtures/py/parity_coverage.json` (917 py tables, 617 documented, 438 verified) and the documented wrapper count (1,060 flat-API wrappers across 27 families) follow.

#### Parser-parity harness: returns tables verified on real captures

_#75_

- New `test/parsers/parity.test.js` runs the vendored parsers on sdv-py's real committed captures (216, listed in `test/fixtures/py/manifest.yaml`; provenance in `test/fixtures/py/README.md`) and checks each endpoint's py returns table against what the JS parser returns: every documented column present, each value's JS type matching the documented type, every value's type matching sdv-py's own dtype, and cells equal to sdv-py's own output on the same bytes (oracle regenerated by `tools/parity/py_oracle.py` at the vendor pin; join keys incl. `*_pk` and MLBAM ids compare strictly). 179 of the 239 endpoints carrying a py returns table are verified, including all of MLB Stats, NHL api-web / EDGE / Records / Stats REST and the 247Sports RDB.
- `test/fixtures/py/parity_coverage.json` (drift-checked) splits all 825 vendored py returns tables per family into documented / no_schema / incompatible / overridden / overlay_schema / undeclared (asserted to sum), and lists per verified endpoint the schema columns its captures exercise; 117 columns on 25 verified endpoints are null in every capture (unexercised, type unchecked) and must be typed `unknown`. Generated row types key on this file.
- Returns tables that fail on real captures are dropped (`tools/codegen/vendor.yaml`, evidence inline; the parsers still match sdv-py cell for cell). **`nba_stats`, `wnba_stats` and `on3` wholesale** (`schema_compatible: false`): sdv-py builds the stats.nba.com tables from its endpoint catalog rather than the parser (`fg3m` / `leagueid` vs the parsed `fg3_m` / `league_id`, multi-result-set payloads) and the On3 ones from other captures; every table the harness could check failed (11/13 NBA, 8/8 WNBA, 3/3 On3). They return when sdv-py regenerates those schemas from parser output (a later pin bump, gated by the harness). Per endpoint, via the new `schema_incompatible` key: NWSL `standings`, Statcast `gamefeed` / `leaderboard_catcher_stance`.
- `npm run vendor` / `vendor:check` delete / flag a py schema copy the vendor wrote and no longer attaches by its exact path (byte-identical to the upstream copy; this removed the copies of the three flipped families and a stale `native/bart_wbb/ratings.yaml`); a JS-authored schema is never touched, wherever it lives. A hand-added file in a vendored directory is no longer flagged.

#### Provider method naming: vendor codenames dropped (every 3.0.0 name still works)

_#52_

The provider methods no longer carry internal vendor API codenames. The namespaces
(`sdv.fox` / `sdv.cbs` / `sdv.yahoo` / `sdv.mlb` / `sdv.recruiting`) are unchanged.
The method prefixes `foxBifrost*`, `cbsNapi*`, `yahooShangrila*`, `mlbApi*` and
`sports247*` (on `sdv.recruiting`) take their v4 names, listed in the 4.0.0 naming
entry above. Each 3.0.0 name is kept as a deprecated alias of the same endpoint, so
this is not a removal. `yahooEditorial*` keeps its 3.0.0 name.

The codegen `api` stems, returns-schema paths, parser names, playground endpoint ids
and reference docs follow the new names. Upstream URL paths that contain the vendor
codename (Fox's `/bifrost/v1/…`, Yahoo's `/v1/query/shangrila/…`) are the real
endpoints and are unchanged. `odds_api`, `mlb_statcast`, the four `nhl_*` families,
`hockeytech` and `torvik` are real product names and were left as they are.

#### Shared endpoint YAML is vendored from sportsdataverse-py

_#64_

The shared codegen families (`espn_site_v2`, `espn_core_v2`, `espn_web_v3`,
`leagues`, `mlb_statcast`, `nfl_api`, the four `nhl_*`, `mlb`, `torvik`, `cbs`,
`yahoo`) and every returns schema they reference are now derived from a pinned
sportsdataverse-py commit by `tools/codegen/vendor.mjs` (`npm run vendor`), with
JS-only endpoints in `tools/codegen/overlay/`. `npm run vendor:check` (CI) fails
on a hand-edit; a weekly `vendor-sync.yml` PR bumps the pin. The first re-vendor
(sdv-py `719de79edb`) converges the 127 shared endpoint definitions that had
drifted since the 2026-06 fork:

- **New wrappers:** ESPN Core v2 `season_week_powerindex` (every league) and NCAA
  `recruiting_years` / `recruiting_athletes` / `recruiting_rankings`;
  `sdv.nfl.nflApi{GameDetailsBySlug,GameDetailsV2,LiveTeamStatistics,LivePlayerStatistics}`;
  `sdv.yahoo.yahooEditorial{Boxscore,Scoreboard}` (on the editorial host — flat
  endpoints may now carry their own `host`). Their py-only parsers fall back to the
  family's generic parser in JS.
- **New query defaults:** ESPN `team_roster` / `transactions` /
  `season_group_children` send `limit=500`; `awards` / `season_awards` /
  `positions` / `tournaments` `limit=200`; `teams_core` / `season_teams` /
  `season_recruits` `limit=1000` + `page=1`; `venues` `limit=1000`; `season_coaches`
  `limit=500`. ESPN otherwise pages these silently (CFB rosters were cut at 100).
  `nflApiRosters` gains `team_id`.
- **`sdv.yahoo.*` (stats graph):** new host, no locale params, no `league` default
  — **BREAKING**; see [Yahoo stats graph: no locale params, no `league` default](#yahoo-stats-graph-no-locale-params-no-league-default) under BREAKING above.
- **`sdv.cbs.*`:** host `https://api.cbssports.com/napi` (what sdv-py ships).
- **Param transforms:** `sdv.nhl.nhlEdge*` / `nhlApiWeb*` accept a 4-digit season
  and send the 8-digit form (`season: 2025` → `20242025`, sdv-py's
  `format_nhl_season`; an unrecognized season throws). `nflApi*` `include_*` flags and
  ESPN `athletes_index` `active` are sent as `"true"`/`"false"`. The codegen fails on
  a transform the runtime doesn't implement.
- 75 returns-schema files arrive from sdv-py (NHL Records, NHL EDGE, NHL Stats
  REST, NHL api-web, MLB Stats, nfl_api). A py schema is attached only where
  vendor.yaml declares the JS parser equivalent to sdv-py's (fail-closed); CBS,
  Yahoo, torvik, ESPN and the endpoints on a different or fallback parser keep JS's
  own schema or show none.

#### Docs-site overhaul

_#48, #50_

A docs-site overhaul that makes the guides literate and the navigation
data-driven:

- **Sport-grouped reference sidebar.** ESPN league reference docs are now nested
  under a collapsible category named for their sport (plus a Providers group),
  emitted by codegen into `docs/src/generated/reference-sidebar.js` and consumed
  by `docs/sidebars.js`. It's drift-guarded (`npm run codegen:check`) and regroups
  automatically from `leagues.yaml` — the reference pages stay flat (no URL change).
- **Nav/footer + sidebar Playground link.** Docs / News / Tutorials / Playground
  appear in both the navbar and the footer, and a 🛝 Playground link sits near the
  top of the docs sidebar.
- **Data-driven homepage.** `docs/src/pages/index.js` maps over the generated
  `endpoints.json` (leagues by sport + provider families), so adding a
  sport/provider updates the home page on `npm run codegen` — no bespoke edit.
- **Embeddable live RunCell guides.** `<RunCell>` is a compact single-endpoint
  live runner droppable inline in any `.mdx` guide: editable params → resolved URL
  → Run (via the `/api/run` proxy) → raw JSON or a parsed table. It handles every
  flat family, the `summary` section selector, enum dropdowns, and non-JSON
  Statcast CSV, and is SSR-safe.
- **Build-time output injector.** `tools/docs/inject-outputs.mjs` (+ the manifest
  `tools/docs/examples.mjs`) freezes real parsed tables into guides between
  `<!-- inject:example:ID -->` markers — deterministic (fixture-driven, no network).
  `npm run docs:examples` writes them; `npm run docs:examples:check` is a CI drift
  gate.
- **Site search + analytics** (#57): `@easyops-cn/docusaurus-search-local` gives the
  site full-text search (it had none) and Plausible's per-site script replaces the
  legacy tag.
- **Data status link** (#58): the README and the docs navbar link
  [sportsdataverse.org/status](https://sportsdataverse.org/status).
- **Rspack / SWC build** (#76): the site builds with `@docusaurus/faster` — the webpack
  client compile of the generated reference tree had reached Vercel's 8 GB ceiling.
  Only the `removeLegacyPostBuildHeadAttribute` v4 flag is enabled (full `future.v4`
  breaks the guides' HTML comments).
- **Cheat sheet** (2873d7d8): the README and the assistant instruction files link the
  printable sportsdataverse (Node.js) cheat sheet at
  [sportsdataverse.org/cheatsheets](https://sportsdataverse.org/cheatsheets).

#### Dependencies, coverage gate, docs search

- **Dependencies:** mocha 11 -> 12 and the root `overrides` block (js-yaml, serialize-javascript, diff — forced only for mocha 11) is gone; the resolved tree is at or above every forced floor. In-range bumps: papaparse 5.7.0 (the playground parser bundle is rebuilt for its BOM stripping), tabletojson 4.1.15, esbuild 0.28.2, typedoc 0.28.20, yaml 2.9.1, @microsoft/api-extractor 7.59.4, @types/node 22.20.5. `npm audit --omit=dev` is clean; the 4 dev-only moderate findings are `sprintf-js` under api-extractor with no upstream fix. `docs/`: lockfile refreshed (compression, proxy-addr) and `tinypool` overridden to `^2.2.0` under the `faster` build — 44 advisories (16 critical) down to 41 (0 critical). (#106)
- **Coverage:** `npm test` runs mocha under `c8` (`.c8rc.json`: `dist/**` minus `dist/generated/**`, which is contract-tested by the codegen suites; `text-summary` + `lcov` into `coverage/`). The measured baseline is the threshold — lines 94% / functions 95% / branches 84% (measured 94.82 / 95.91 / 84.58 on 4,374 tests) — and `--check-coverage` fails the run below it; CI uploads `coverage/lcov.info` as an artifact. `npm run coverage:generated` re-reports the same run over `dist/generated/**` alone. (#106)
- **Docs search:** the local search index no longer indexes the TypeDoc tree (`docs/api/**`),
  −13% on `search-index.json`; the playground copy says what it covers (every native family,
  the Parsed toggle, share links) and links the tutorials and the live-blocks guide. (#108)

### Deprecated

#### `sdv.recruiting` (api.247sports.com)

_#68_

- All 25 `recruiting_*` methods are `@deprecated`, because `api.247sports.com` answers HTTP 500. Each emits one `DeprecationWarning` on its first call. Twelve name their `sports247_*` replacement. The other 13 have none, since they need a logged-in 247Sports session. The methods still exist. Endpoint YAML can now mark any flat wrapper `deprecated:`.

#### Other deprecations

_#59_

- The six stats.ncaa.org scrapers in `sdv.ncaa` (`getSports`, `getSeasons`, `getDivisions`, `getSportDivisionData`, `getPlayerData`, `getTeamData`) are marked `@deprecated` and emit a one-time `DeprecationWarning` (the host 403s plain clients). `ncaa.getScoreboard` only serves historical seasons.

### Removed

- The unused `tsx` devDependency, and `decode-html`: the one call site (`ncaa.service.ts`'s `<select>` scraper) reads cheerio's already-decoded `.text()`, which is identical to `decode($(el).html())` on every entity the old helper handled (an offline test pins `&amp;amp;` / `&#39;` decoding; `SECURITY.md` no longer lists it or the root `overrides`). (#106)
- **RunKit:** the embedded RunKit notebooks (pinned to `sportsdataverse@^3`) and the `RunKit`
  component are gone; the quickstart, NHL and providers guides use the StackBlitz button beside
  their frozen output. (#108)

### Fixed

#### Redaction of quoted credential values (sdv-py #692)

_#103_

- `redactSecrets`, and so every error message and `cause`, follows sdv-py's pair grammar. A quoted value runs to its closing quote, so `password="a b"` no longer leaks ` b`, and the `,;)]}` closing an unquoted value stays outside the redaction (`(password=x), next` keeps `), next`). sdv-py's test table and its ten linear-time shapes are ported.

#### ESPN basketball pbp producers (mirrors sdv-py #688)

_#97_

- **Pickcenter spreads** (`espn_<lg>_pbp`, `helper_<lg>_pbp`, `helper_<lg>_pickcenter`; NBA, WNBA, MBB, WBB): a pickcenter with a single provider is now read; it used to fall back to the default (2.5, home favored, `gameSpreadAvailable` false), as on every game ESPN lists with DraftKings alone. The spread and the home favorite now come from the same provider row, the first with a spread in `str(provider.id)` order. Before, a record-only teamrankings row that sorts first lent its favorite flag to consensus' spread and flipped the home line's sign: sdv-py counts about 127 MBB games plus NBA 401430219, where MIA's home line is now +4.5, not -4.5. A spread of 0 takes that row's own favorite flag (home when unset), and a pickcenter with no spread keeps the defaults instead of throwing. `helper_<lg>_pickcenter` returns plain numbers and booleans, not one-element arrays. Fields that change: `gameSpread`, `homeFavorite`, `homeTeamSpread`, `overUnder` and `gameSpreadAvailable`, in the plays and in the game dict.
- **Team timeouts:** `homeTimeoutCalled` / `awayTimeoutCalled` and the `timeouts` map count every team-timeout type (RegularTimeOut, ShortTimeOut, Full / Short / No / Reset Timeout), not only NCAA ShortTimeOut, so the NBA and modern WNBA maps are no longer empty. Each timeout goes to the play's own `team.id`; a play without one falls back to the team's name as a whole word, so "Memphis" no longer matches PHI. Official and TV timeouts stay out.
- **MBB overtime and clocks:** `end.period_seconds_remaining` resets to 300 on the first play of every overtime, as `end.game_seconds_remaining` does (in 2OT and later it took the next play's value). A bare-seconds clock ("23.4") reads as 0:23 instead of throwing.
- **Oracle:** the basketball pbp oracle moves to sdv-py 3135873 (`BASKETBALL_PBP_PIN` in `tools/sdv_py_pin.py`; the other ports stay at `PORT_PIN`) and gains three live captures (NBA 401430219, NBA 260312029, WNBA 400927398) plus sdv-py's real pickcenter arrays. Regenerated at the new pin, it differs from the old oracle only in the cells #688 changes, and the JS output matches it cell for cell.

#### Legacy `get*` methods fetch through the request layer

_#90_

- The last 77 raw axios calls in the hand-written `sdv.<league>.get*` methods (`src/services`) now go through the core request layer. That gives them https, retries with backoff, `configure()` transports, and the `NoDataError` / `AssetFetchError` vocabulary. Signatures, URLs (bar `http://` → `https://`), queries and return shapes are unchanged. For each ESPN endpoint shape, the old and new code returned the same object live.
  - ESPN site API, family `site_v2`: `getSummary`, `getPicks`, `getScoreboard`, `getConferences`, `getTeamList`, `getTeamInfo`, `getTeamPlayers` on the 8 leagues, NHL `getPlayByPlay` / `getBoxScore` (read off the summary), and `sdv.tennis.getScoreboard`. `getStandings` (`site.web.api.espn.com`) uses family `web_v3`.
  - 247Sports HTML scrapers (deprecated `getPlayerRankings`, `getSchoolRankings`, `getSchoolCommits` on cfb / mbb): family `sports247_html`. Over `http://`, 247sports.com answered HTTP 406. Over https the pages load and parse again. As on the other 247 families, a 403 is the edge's block and is not retried.
  - `sdv.ncaa`: ncaa.com and data.ncaa.com (`getRedirectUrl`, `getInfo`, `getBoxScore`, `getPlayByPlay`, `getScoreboard`) use family `ncaa_com`. A 2xx casablanca response that is not JSON throws `AssetFetchError`. `getRedirectUrl` throws `AssetFetchError` when the final URL carries no game id (e.g. a custom transport that does not report redirects); it used to return `NaN`. The deprecated stats.ncaa.org scrapers use family `stats_ncaa` over https and keep their `DeprecationWarning`. Their Akamai 403 is a block, so it is not retried.
- **Fixed — `sdv.nba.getSummary` / `sdv.mlb.getSummary`:** 7 of their 12 fields (`teams`, `id`, `plays`, `competitions`, `season`, `seasonSeries`, `standings`) read a `gamepackageJSON` key, which only the CDN game pages have. A site v2 summary does not, so these fields were always `undefined`. They now read the summary's `header` (`teams`, `id`, `competitions`, `season`) and top level (`plays`, `seasonseries`, `standings`), as `sdv.wnba.getSummary` already did. `id` stays the header's string. MLB summaries have no `leaders` section, so `mlb` `leaders` (in `getSummary` and `getPicks`) is still `undefined`.
- **BREAKING — errors:** a failed fetch throws a typed error instead of a raw axios error; see [Legacy `get*` methods: typed errors, retries, timeout](#legacy-get-methods-typed-errors-retries-timeout) under BREAKING above.
#### Transport / auth runtime

_#87_

- **Date query values.** A `Date` passed as a query parameter is sent as ISO-8601 UTC again (`2025-02-01T00:00:00.000Z`, what axios sent before the transport layer); it had become `Date#toString()` (`"Sat Feb 01 2025 …"`). An invalid `Date` throws an `SdvError` naming the parameter before anything is sent. Both built-in transports serialise the same way, and axios' `config.url` stays query-free (an app interceptor that logs it never sees a query-param key). A date-only API (`YYYY-MM-DD`, ESPN's `YYYYMMDD`) wants a string.
- **Credential redaction.** `safeCause` (every `SdvError` cause) also redacts credential-looking text, so an error your own transport throws can't carry it: `Authorization` / `Proxy-Authorization` / `X-Api-Key` / `X-Auth-Token` / `X-Access-Token` / `Api-Key` / `Ocp-Apim-Subscription-Key` and `Cookie` / `Set-Cookie` values, `Bearer <token>` / `Basic <base64>`, JWT-shaped strings (also glued to a word or `%3D`), and the values of `password` / `token` / `accessToken` / `refreshToken` / `api_key` / `client_secret` / … pairs (`=`, `:`, URL-encoded, or `"password": "…"`; a bare `key=` only when the value looks like a credential). Ordinary text is untouched; the error name is redacted too. Every redaction pattern is now linear-time: the URL patterns were quadratic on long scheme-character runs (100 KB took seconds; now < 10 ms).
- **Retries / timeout per family.** `registerFamilyDefaults` takes `retries` and `timeoutMs`; a value you pass to `configure` still wins. `pff_api` now retries 4 times (sdv-py's budget; was 3). `nfl_pro` keeps sdv-py's 45 s timeout but no longer overrides `configure({ timeoutMs })`. Login and token-mint requests (KenPom, 247Sports, `nfl_api`) use the resolved timeout too. `pff_api` no longer retries a `408` (sdv-py retries `{429, 5xx}`; the read budget is shared).
- **`nfl_api`:** the built-in token mint retries a network error or a `408` / `429` / `5xx` itself (never `401` / `403`); since the transport layer one network blip at `/identity/v3/token` failed the call at once. When the retries run out, `nflTokenGen` throws an `AssetFetchError` (sanitized cause) instead of the transport's raw error.
- **`tokenAuth`:** a `401` on a request that carried your own credential no longer mints a token that would never be sent.
- **`sports247`:** a `403` re-mints the guest JWT once and retries, as sdv-py does (not when you sent your own `Authorization`); after a failed mint, calls go out tokenless for a minute instead of re-trying the site root on every call; `sports247ClearTokenCache()` also resets the once-per-process warning; the User-Agent is now the one impit's `chrome142` profile sends (was Chrome/124 over a Chrome 142 TLS fingerprint).
- **`torvik` / `bart_wbb`:** no hard-coded User-Agent any more (it carried a `+https://` token, which ESPN's site API answers with 403). They send the configured `userAgent`, so `configure({ userAgent })` applies; a caller `User-Agent` header still wins. barttorvik.com answered 200 to the default UA (one live request, 2026-10-05).
- **`nfl_pro` login:** the error name is scrubbed like the message; the browser-close cap no longer lets the process exit before the login settles.
- `AuthProvider` documents its failure contract on the interface. Test isolation: an `@internal` `_unregisterFamilyDefaults` seam.

#### Parser / analytics minors (sdv-py parity)

_#84_

- **Statcast `/gf`:** an empty-string id cell (`batter: ""`) is now `null`, like sdv-py's `to_numeric("")`; it kept the column text before (whitespace still leaves the column as read, as in py).
- **`findTeam` / `findAthlete`:** the team-list cache is keyed by namespace identity (an injected namespace no longer poisons or reads another's), caches the in-flight promise (concurrent first calls share one fetch) and evicts it on rejection.
- **Odds math:** `sum` is CPython 3.12+ compensated (Neumaier), so `devig_*` match py bit for bit; the Shin-fallback warning fires once per distinct message per process (py default filter); a NaN function value anywhere in the Shin solver is a `ValueError`, as in scipy.
- **Cricket `norm_cdf`:** relative-accurate in the far-left tail (was ~1.8e-11 relative off from the `1 - erf` branch; now ~4e-16 vs a 60-digit reference).
- **nba_stats:** documented/tested that a legit-empty `resultSets` is data (raw keeps the headers) and parses to `[]`/an empty entry.

#### Other fixes

_#77, #59, #56, #62_

- NHL api-web / EDGE / records wrappers now honor sdv-py's `now_variant`: omitting the toggle arg (`season`, `date`, ...) requests the endpoint's `now_variant` route (`/now`, `/current`, or the collection path) instead of a malformed dated URL (`now_variant`/`now_toggle` carried through codegen, `resolveFlat`, and the playground resolver).
- `sdv.cbs.*`: host is now `https://api.cbssports.com/napi` (every endpoint 404'd without the `/napi` base). `tools/codegen/from-openapi.mjs` no longer drops the spec base path when `--host` is a bare origin.
- `getPicks` (cfb, mbb, mlb, nba, nfl, nhl): `pickcenter` was populated from `winprobability`; it now returns the real `pickcenter`.
- `sdv.wnba.getTeamList()` no longer throws when called with no argument.
- ESPN site API rejected the default User-Agent (HTTP 403 on every site_v2 wrapper: scoreboard, summary, teams, rosters…); the default UA no longer carries the `+https://…` token.

#### Fox / CBS / Yahoo parsers on real captures

- **Fox Bifrost parsers** never reached the rows their endpoints are about on real captures (one row per date section with the games JSON-stringified; whole table objects for standings; `details[]` hijacking league/header, conferences and trending; layout cells for rosters; result buckets for search). They now port sdv-py's `_fox_layout` row builders and agree with sdv-py cell by cell on 13 captures; `search_popular` maps to `parse_fox_search` like py. (#106)
- **CBS NAPI parsers**: team/standings came out as one 151-column row (py: one row per `season_year` x `season_type`), endpoint/registry as one 64-column row (py: one row per `key`), the scoring plays / drives feeds skipped py's pinned columns and integer casts, and `{plays: []}` yielded a bogus row. `parse_cbs_list` / `parse_cbs_standings` now port `cbs_napi_parsers` (10 captures, cell-by-cell parity; booleans stay native as for `parse_on3_rdb`). (#106)
- **Yahoo parsers**: `parse_yahoo_stats` returned the statTypes dictionary instead of the leaders, and the editorial boxscore / scoreboard parsers joined the second id level into column names. They now port `yahoo_shangrila_parsers` (`entity_id` + `sub_id`, one column per stat type; the frame each endpoint is about — pinned in the parity harness) and agree with sdv-py on 4 captures. (#106)

### Security

#### Dependency patches and credential redaction

_#79, #70_

- Runtime dependencies patched: `axios` `^1.17.0` → `^1.20.0` (22 advisories, 8 high — header injection, prototype-pollution gadgets, ReDoS, HTTP/2 DoS, fetch-adapter redirect SSRF) and `undici` (pulled in by `cheerio`) 7.27.2 → 7.30.0 in the lockfile (21 advisories, 6 high). Both stay within their major version; no API change. `npm audit --omit=dev` is clean. The `undici` bump is lockfile-only: a consumer's install resolves cheerio's `^7.19.0` itself. sdv-js never sends requests through `undici`; it only calls `cheerio.load` on HTML that `axios` fetched, and the KenPom parser imports `cheerio/slim`.
- Dev-only dependencies patched (never shipped — `files` is `dist/` only): `js-yaml` 4.3.2 (override floor raised from `^4.2.0`), `brace-expansion` 2.1.7 / 5.0.12, `markdown-it` 14.3.2, `linkify-it` 5.0.2, all through `mocha` / `typedoc`. Root `npm audit` is clean.
- Docs-site dependencies (`docs/package-lock.json`, build-time only, never shipped) refreshed: every `@docusaurus/*` package 3.10.1 → 3.10.2 on one version (including `@docusaurus/faster` and `@docusaurus/types`, which the lockfile refresh would otherwise have left on 3.10.1), plus in-range patches that close 53 of 54 Dependabot advisories (`brace-expansion`, `fast-uri`, `js-yaml`, `joi`, `svgo`, `postcss`, `nanoid`, `image-size`, `browserslist`, `shell-quote`, `http-cache-semantics`, `webpack-dev-server`, `qs`, …). The one left, `braces` (GHSA-vfj7-8cjw-p6xm), has no fixed release and is build-time only; see `SECURITY.md`.
- Credentials no longer reach `err.cause`. A raw axios error carries its request config — the `Authorization` header, cookies, and a POSTed login form, password included — and it was attached as-is to `AssetFetchError` (network failures, auth failures), so `util.inspect(err)` or a logged error could expose them. Every `SdvError` now stores its `cause` through `safeCause` (name, message and stack with URL query strings and `user:password@` redacted, plus `code` / `errno` / `syscall` — nothing else). `axiosTransport` and the impersonating (impit) transport reject with the same sanitized errors. This applies to every family.

### Tests

- **Real captures replace synthetic payloads** in the CBS NAPI, Fox Bifrost, Yahoo shangrila + editorial, api.nfl.com, MLB Stats and NHL (api-web / EDGE / Stats REST / Records) parser suites. The CBS, Fox, Yahoo and NFL.com bodies are sdv-py's captures copied byte for byte into `test/fixtures/{cbs,fox,yahoo,nfl_api}/` (provenance READMEs); the MLB / NHL suites run on the captures already vendored under `test/fixtures/py/`. The assertions are concrete (row counts, named cells, snake_case keys, decimal-string id columns). Synthetic payloads survive only as labelled malformed-/empty-payload edge cases and in the three suites with no public capture anywhere (The Odds API, the 247 RDB, the token-gated api.nfl.com routes), listed under "Known synthetic suites" in `test/fixtures/README.md`. (#106)
- **Offline behaviour tests:** `test/espn_shapes.test.js` drives 40 real ESPN captures through their generated wrappers with `{ parsed: true }` behind a stubbed transport (rows, snake_case keys, string ids, the documented URL); `tennis.getScoreboard` gets its first offline test on a live-captured ATP scoreboard (`test/fixtures/legacy/`). (#106)
- `test/examples.test.js` (every example script offline), `test/docs-llms.test.js` (llms.txt
  config), `test/docs-examples.test.js` (the `script` injector family wiring). (#108)

### Docs

- **CHANGELOG:** the three 4.0.0 breaking changes that sat outside the BREAKING heading (Fox vendor
  pin, Yahoo `league` default, legacy `get*` errors) are under it; draft lines removed; sdv-js PR
  numbers added; 3.0.0 dated; 2.0.0 → 1.0.x backfilled from the git history and npm publish dates. (#108)
- **README** rewritten for 4.x (sources table, typed quick start, dataset loaders, utilities,
  errors & config, examples, how the library is built); `.github/copilot-instructions.md` and
  `CONTRIBUTING.md` brought up to date (loaders, error vocabulary, coverage gate, examples and
  tutorials workflow, utilities catalogue, `breaking.yaml`); the phantom `tools/codegen/templates/`
  references are gone. (#108)
- **Tutorials 17-19 with sdvplot-js** (`examples/94`, `96`, `97`): a game's shot chart against
  the 2023-24 league (the shot kit's `cellsVsLeague` / `shotCells`, PNG via resvg), the final 2024
  NFL standings as a publication table (sdvtables `gridTables` + `htmlToPNG`), and a player's
  form from his ESPN game log (Plot in Node, `meanLines`, `headshots`). New real fixtures with
  provenance and re-derivation tests (`test/tutorial-fixtures.test.js`): the 2023-24
  `espn_nba_shots` release counted per ESPN spot (`tools/snapshots/nba-league-shots.mjs`) and
  LeBron James's 2023-24 game log. `examples/_resolve.mjs` resolves `@observablehq/plot` and
  `jsdom` from the sdvplot-js checkout.

## v3.0.0 (2026-06-17)

A major release that turns `sportsdataverse` into a **cross-league ESPN client**
**plus a native (non-ESPN) live-API client** with a tidy parser layer.

### ESPN cross-league surface

- **116 endpoint wrappers** generated for **29 leagues** (31 namespaces) from a
  single YAML source of truth — every league exposes the same
  `espn_<league>_<short>` methods (e.g. `sdv.nba.espn_nba_scoreboard()`,
  `sdv.soccer.espn_soccer_scoreboard({ league: 'eng.1' })`). Soccer, cricket, and
  the UFL join the existing NBA/NFL/NHL/MLB/WNBA/MBB/WBB/CFB set.

### Native API integration (255 flat wrappers across 7 families)

Beyond ESPN, the package now wraps the major leagues' own live APIs, merged onto
the matching league namespace:

- **MLB Stats API** (`statsapi.mlb.com`) — `sdv.mlb.mlb*` (e.g. `mlbSchedule`).
- **Baseball Savant / Statcast** (`baseballsavant.mlb.com`) — `sdv.mlb.mlbStatcast*`,
  including date-chunked Statcast search; heterogeneous CSV/JSON/HTML responses are
  handled by a content-type-aware getter.
- **NHL** — api-web game feed + EDGE player tracking (`api-web.nhle.com`),
  Stats REST (`api.nhle.com/stats/rest`), and Records (`records.nhl.com`):
  `sdv.nhl.nhlApiWeb*` / `nhlEdge*` / `nhlStatsRest*` / `nhlRecords*`.
- **NFL.com "Shield" API** (`api.nfl.com`) — `sdv.nfl.nflApi*`, with automatic
  anonymous `WEB_DESKTOP` bearer-token minting (cached + auto-renewed; no
  credentials required).

### Provider families (5 cross-sport, standalone namespaces)

Beyond ESPN + the league-native APIs, v3.0.0 adds **five independent provider
families**, each generated from a canonical OpenAPI spec (the `sdv-swagger`
collection) via a new reusable **OpenAPI 3.x → endpoint-YAML transform**
(`tools/codegen/from-openapi.mjs`, with path / query / `$ref` param resolution +
auth detection). Each cross-sport family gets its own standalone `sdv.<ns>.*`
namespace and its own generated reference page; pass `{ parsed: true }` for tidy
rows. The transform makes adding the next provider largely mechanical.

- **The Odds API** (`sdv.odds.*`, 10 endpoints) — betting odds / scores / events
  across sports. `apiKey` is a plain query param you supply. Ported from
  [`oddsapiR`](https://oddsapiR.sportsdataverse.org); odds / event / history
  parsers unroll events → bookmakers → markets → outcomes to one row per outcome.
- **247Sports** (`sdv.recruiting.*`, 25 endpoints) — recruiting rankings /
  commits / profiles (caller-supplied JWT via `headers`). Supersedes the legacy
  `getPlayerRankings`-style service methods (kept for back-compat).
- **CBS Sports** (`sdv.cbs.*`, 82 endpoints) — the public NAPI (scores /
  standings / teams / odds across sports), keyless.
- **Fox Sports** (`sdv.fox.*`, 38 endpoints) — the Bifrost API (`{sport}` path
  param across 11 sports); a public `apikey` + `api-version` query pair, defaulted.
- **Yahoo Sports** (`sdv.yahoo.*`, 107 endpoints) — the editorial scoreboard /
  boxscore feed + the shangrila stats-graph API; keyless (needs browser-y
  `Origin` / `Referer` headers).

In total: **517 flat-API wrappers across 13 families** (the 7 native + 5 provider
+ Statcast).

### tidy.js parser layer

- Every native wrapper returns the raw response by default; pass `{ parsed: true }`
  to run the payload through a registered parser that flattens it to a tidy array
  of row objects via a shared in-house `normalize` helper (a `json_normalize`
  equivalent). Strictly additive — omitting `parsed` is the unchanged raw-response
  behavior, matching `sportsdataverse-py`'s `return_parsed=True`.
- The [`@tidyjs/tidy`](https://github.com/pbeshai/tidy) toolkit is re-exported
  (`import { tidy } from 'sportsdataverse'`) so the parsed tidy arrays compose
  directly with grammar-of-data-manipulation verbs (`groupBy`, `summarize`, …).
- **ESPN parsed dispatch.** The cross-league ESPN wrappers now accept the same
  `{ parsed: true }` flag — a faithful port of `sportsdataverse-py`'s
  `_common_espn_parsers` (22 parsers: scoreboard / standings / rosters / leaders /
  athlete deep-dives / the 21-sub-frame `summary` dispatcher, plus two generics
  for the Core v2 list + single-resource long tail). All **116** ESPN endpoints
  route through these parsers; `summary` additionally honours a `section` arg
  (`{ parsed: true, section: 'boxscore_team' }`). Omitting `parsed` is the
  unchanged raw-`Dict` behavior.

### Dual-case naming

- Every generated wrapper (ESPN and native) is exposed under BOTH its snake_case
  name (`mlb_teams`, py/R parity) and its camelCase canonical name
  (`mlbTeams`, idiomatic JS) — the same function under either name.

### Docs + playground

- Generated reference pages now include a **Native API — `<family>`** section per
  league (host, path, params, parser, auth gate).
- A shared **ESPN parsed returns** reference page documents the `col_name | type |
  description` columns each of the 22 ESPN parsers produces (the 116 endpoints
  share them, so they're documented once by parser rather than repeated per
  endpoint), with every league page linking to it.
- The live [playground](https://js.sportsdataverse.org/playground) groups native
  endpoints under their league by family and runs them through a flat-aware
  serverless proxy — host-allowlisted (derived from the generated metadata), with
  server-side token minting for NFL.com and content-type passthrough for Statcast
  CSV/HTML so credentials never reach the browser and non-JSON bodies display raw.
  It now also has a **Raw/Parsed toggle** (tidy rows render as a sortable table —
  with a section selector for the 21-sub-frame `summary` dispatcher),
  **deep-linkable URLs** (every call is shareable), and an **Examples menu** of
  curated presets across ESPN, the native APIs, and all 5 providers. The provider
  families each appear under their standalone namespace.
- **Getting-started guides** (`/docs/guides/`) — per-area recipe pages (quickstart,
  NBA/WNBA/college-basketball/NFL/MLB/NHL/CFB/soccer, providers) with runnable
  raw-vs-parsed snippets, "Open in playground" deep-links, and embedded **RunKit**
  live notebooks.

### Tooling / housekeeping

- **Migrated to TypeScript.** Authored in TypeScript; ships `.d.ts` declarations
  alongside the ESM build.
- **ESM-only, Node ≥ 20.18.1.** `cheerio` 1.2 (via `undici` 7) sets the floor.
- **Codegen + drift gate.** `npm run codegen` regenerates the wrapper tables
  (ESPN + flat) and docs from `tools/codegen/endpoints/*.yaml`;
  `npm run codegen:check` fails CI if the committed output is stale.
- **Legacy methods preserved.** Every pre-3.0 method (`sdv.nba.getPlayByPlay(id)`,
  etc.) still works — the generated wrappers are merged *alongside* them.

## v2.0.0 (2024-02-14)

- Converted to ESM (fixes the `tabletojson` import error).
- Dependency versions updated.
- Functions broken by upstream API 404s removed so the suite passes: mbb `getRankings`,
  wbb `getRankings`, ncaa `getTeamStats` / `getScoringSummary`.
- README and Markdown docs regenerated.

## v1.2.5 (2023-07-31)

- NFL `getWeeklySchedule(week, year, seasonType)` added by @unmonk (#20).
- The `tnns` test file renamed to `tennis` (#19).

## v1.2.4 (2023-06-20)

- MLB service (`sdv.mlb`) added by @unmonk (#17), with non-breaking `npm audit` fixes.
- jsdoc / jsdoc2md bumped, GitHub workflows fixed, optional mochawesome HTML test report.

## v1.2.3 (2022-03-16)

- `.npmignore` added; repository links moved from `master` to `main`.

## v1.2.2 (2022-03-05)

- Standings hotfixes (1.2.1 was not published).

## v1.2.0 (2022-03-03)

- Standings functions provide league-wide, conference and division splits for each
  applicable sport from ESPN (#15, #16); the `groups` parameters are documented.
- Dependencies updated per `npm audit`; the Docusaurus docs site (`docs2/`, started
  2021-12) takes its Dependabot bumps (#7–#13); repository location updated.

## v1.1.4 (2021-05-25)

- Committed editor settings and `node_modules` removed; `.gitignore` added (#6).

## v1.1.3 (2021-05-24)

- Dependency/patch release: `table-to-json` ^2.0.6 (no changelog recorded at the time).

## v1.1.2 (2021-05-11)

- Dependency/patch release: `underscore` dev-dependency patch (no changelog recorded at the time).

## v1.1.1 (2021-03-14)

- Module export fix and README update after the 1.1.0 restructure.

## v1.1.0 (2021-03-14)

Breaking changes:

- Submodules simplified/removed — all functions are now `{sport-league}.getXXX`
  (e.g. `cfb.getTeamList()` instead of `cfbTeams.getTeamList()`).
- Support for statistics from stats.ncaa.com added.
- Documentation website created.

## v1.0.x (2021-02-19 → 2021-03-12)

Twenty-four patch releases, 1.0.0 to 1.0.23, while the package took shape:

- **1.0.0–1.0.1 (2021-02-19):** initial release — ESPN scrapers for CFB, MBB, WBB,
  NBA, WNBA, NFL and NCAA, with the npm publish workflow.
- **1.0.2–1.0.5 (2021-02-20):** NCAA scoreboard; scoreboard service fixes; README.
- **1.0.6–1.0.12 (2021-02-21 → 02-24):** scoreboard fixes — `seasontype=2` default,
  the `groups` (not `group`) param, zero-padded month / day in dates (#2, #3).
- **1.0.13–1.0.14 (2021-03-02):** NHL support; `groups` / `seasontype` adjusted for the
  pro leagues; NCAA README examples (`ncaaGames`).
- **1.0.15–1.0.21 (2021-03-11):** `gameUrl` parameter on the NCAA game functions, so a
  redirected game id is resolved before the fetch (#5); schedule / scoreboard date
  parsing; first docs pages.
- **1.0.22–1.0.23 (2021-03-12):** NCAA team / player statistics service
  (`ncaaStatistics`) and its exports; more docs.
