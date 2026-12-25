
## fpi_cfb_2024.json / py_oracle_fpi.json

`GET https://site.web.api.espn.com/apis/fitt/v3/sports/football/college-football/powerindex?season=2024&limit=3`, captured live 2026-10-05 (3 of 134 teams). `py_oracle_fpi.json` is sdv-py@719de79 `parse_fpi` on that body.

## teams_site_nba.json

`GET https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams?limit=1000`, captured live 2026-10-05 (all 30 teams). Used by the discover/find tests.

## cdn/*.json.gz

sdv-py@81eb7e7060 `tests/fixtures/espn/cdn/*.json`, gzipped verbatim (`gzip -9 -n`; byte-identical to the sdv-py blob after gunzip). Captured 2026-10-05 from `https://cdn.espn.com/core/{league}/{page}?xhr=1` and trimmed by sdv-py to the keys its parsers read (see that directory's README). Used by `test/parsers/espn_cdn.test.js`.

| File | Request |
|---|---|
| `playbyplay_nba` | `nba/playbyplay?gameId=401705127` (441 plays) |
| `playbyplay_cfb` | `college-football/playbyplay?gameId=401628551` (drives + scoringPlays) |
| `boxscore_mlb` | `mlb/boxscore?gameId=401696358` (618 plays) |
| `schedule_nba` | `nba/schedule?date=20250115` (7 days, 51 games) |
| `scoreboard_nba` | `nba/scoreboard?date=20250115` (11 games) |
| `scoreboard_epl` | `eng.1/scoreboard?date=20250201` (6 games) |
| `rankings_cfb` | `college-football/rankings?week=5&year=2024&seasontype=2` (5 polls) |

## rankings_*.json.gz

sdv-py@410c66c259 (sportsdataverse-py#732) `tests/fixtures/espn/rankings_*.json`, gzipped verbatim (`gzip -9 -n`; byte-identical to the sdv-py blob after gunzip). Captured live 2026-10-08 from `https://site.api.espn.com/apis/site/v2/sports/{sport}/{league}/rankings` (no query) and trimmed by sdv-py to the top-level `rankings` list, without each team's `logos` list or the season's `$ref` links. Used by `test/parsers/espn.test.js` and `test/espn_shapes.test.js`.

| File | Request | Polls |
|---|---|---|
| `rankings_cfb` | `football/college-football/rankings` | 5 (AP, AFCA Coaches, FCS, D-II, D-III), 2026 week 6; 125 ranked + 83 receiving votes |
| `rankings_mbb` | `basketball/mens-college-basketball/rankings` | 2 (AP, Coaches), 2025-26 postseason week 3 (`occurrence` number 20); 50 + 27 |
| `rankings_wbb` | `basketball/womens-college-basketball/rankings` | 2 (AP, Coaches), 2025-26 postseason week 3; 50 + 25 |
| `rankings_mch` | `hockey/mens-college-hockey/rankings` | 1 (USCHO Men's), 2026-27 week 2; 20 + 15, no `firstPlaceVotes` on ranked entries |
| `rankings_wch` | `hockey/womens-college-hockey/rankings` | 1 (USCHO Women's), 2026-27 week 3; 15 + 5 |

## standings_wnba_2025.json / scoreboard_nfl_2024_w1.json / standings_nfl_2024.json / standings_laliga_2024.json

Captured live 2026-10-06 (verbatim, untrimmed) for the runnable examples (`examples/`, served by `examples/_offline.mjs`) and the tutorial output injector.

| File | Request |
|---|---|
| `standings_wnba_2025.json` | `GET https://site.api.espn.com/apis/v2/sports/basketball/wnba/standings?season=2025` (2 conferences, 13 teams) |
| `scoreboard_nfl_2024_w1.json` | `GET https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?dates=2024&week=1&seasontype=2&limit=500` (16 games) |
| `standings_nfl_2024.json` | `GET https://site.api.espn.com/apis/v2/sports/football/nfl/standings?season=2024` (2 conferences, 32 teams) |
| `standings_laliga_2024.json` | `GET https://site.api.espn.com/apis/v2/sports/soccer/esp.1/standings?season=2024` (20 teams) |

## athlete_gamelog_nba_1966_2024.json.gz

`GET https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/1966/gamelog?season=2024`
(LeBron James, 2023-24), captured live 2026-10-08T22:58:10Z through
`sdv.nba.espnNbaPlayerGamelog({ athlete_id: '1966', season: 2024 })`: the whole
response (787,166 bytes as JSON; sha256 of the gunzipped bytes
`a71cffd3cb45f6fcaadb6522abe396a10998842018092129d382b47152464695`), gzipped with
zlib level 9 (25,087 bytes). Untrimmed: 82 games across the preseason, regular
season (73, of which 71 count), play-in and postseason blocks. Served to
`examples/97_sdvplot_player_gamelog.mjs` by `examples/_offline.mjs`;
`test/tutorial-fixtures.test.js` checks the sha256 and re-derives the official
regular season (71 games, 1,822 points).

## Core v2, Site v2 and Web v3 parser captures (\*.json.gz) and core_v2_oracle.json.gz

sportsdataverse-py's real captures (`tests/fixtures/espn/` at
`4a8bc29cd5ca9ee38d16bfec758a5428505e203d`, the vendor pin; captured 2026-12-05 and 2026-12-15 for
sdv-py #1520 / #1540 / #1676, `transactions_nba` earlier; URLs in that directory's README), each file byte for byte,
gzipped (`gzip -9 -n`). The `statistics_league_*` and `team_depthcharts_*` captures were
trimmed by sdv-py of every `links`, `logos` and `headshot` key, which no parser reads.

| file | parser |
|---|---|
| `athlete_career_stats_nba` (114 stats in 3 categories) | `parse_athlete_career_stats` |
| `athlete_eventlog_nba` (20 games, one page), `athlete_eventlog_nhl_3895074_p1` (page 1 of 2: 25 of 31 games) | `parse_athlete_eventlog` |
| `season_type_leaders_mlb_2024_2` (500 rows, 11 leaders without a team link), `season_type_leaders_eng1_2025_1` (soccer's `shortDisplayValue`), `leaders_core_nba`, `event_leaders_nfl`, `event_competitor_leaders_nba` | `parse_core_leaders` |
| `athlete_vs_athlete_mlb` (Ohtani against Gerrit Cole) | `parse_athlete_vs_athlete` |
| `season_qbr_nfl` (28 passers), `season_qbr_week_nfl` (32 passers) | `parse_season_qbr` |
| `event_play_personnel_nhl` (6 players a side: 5 skaters and the goalie) | `parse_event_play_personnel` |
| `league_calendar_nba`, `league_calendar_nfl` (76 game days, 26 week entries) | `parse_league_calendar` |
| `season_draft_rounds_nba` (60 picks), `season_draft_rounds_mlb` (ESPN lists no rounds) | `parse_draft_rounds` |
| `statistics_league_nfl`, `statistics_league_nhl`, `statistics_league_epl` (soccer's list shape) | `parse_statistics_league` |
| `draft_nba` (58 picks), `draft_wnba` (pick 30 has no `alternativeId`) | `parse_site_draft` |
| `team_depthcharts_nfl` (3 groups, 67 slots), `team_depthcharts_nhl` (3 groups, 45 slots) | `parse_team_depthcharts` |
| `transactions_nba` (25 rows), `transactions_nfl` (6 rows) | `parse_transactions` |
| `athlete_bio_nba` (team history and awards) | `parse_athlete_bio` |
| `event_competitor_record_nba` (5 records) | `parse_items` |
| `summary_afl`, `summary_rugby_180659`, `summary_rugby_league_3` (`{australian_football/afl,rugby/180659,rugby_league/3}/site-v2/summary.json`) | `parse_summary_boxscore_player`, `parse_summary_boxscore_team` |

`core_v2_oracle.json.gz` is sdv-py's output of each parser on each capture (every row,
column and warning), written by `tools/parity/espn_core_v2_oracle.py` at the vendor pin;
`test/parsers/espn-core-v2.test.js` holds the JS ports to it cell by cell. Regenerate it
when the pin moves.

## golf/

sportsdataverse-py's real ESPN golf captures (`tests/fixtures/espn/golf/` at
`9e69a41eb27ecc445184898d711a308236d75261`; capture dates, URLs and the two trimmed
scoreboards are described in that directory's README), each file byte for byte,
gzipped (`gzip -9 -n`) and renamed `<league>_<file>.json.gz`. The four
`*_leaderboard_<event id>` files pin a WD and a DQ filed as `STATUS_CUT` (2024 Genesis),
PGA and LIV playoffs (2024 Sony Open, LIV Hong Kong), split-tee starts and a no-cut event
(LIV Houston). `oracle.json.gz` is sdv-py's `parse_golf_leaderboard` output on each one,
written by `tools/parity/golf_oracle.py` at the vendor pin; `test/parsers/golf.test.js`
holds `parse_leaderboard` to it cell by cell. Regenerate it when the pin moves.

## mma/, racing/, tennis/

sportsdataverse-py's real ESPN captures of these sports (`tests/fixtures/espn/{mma,racing,tennis}/` at
`4a8bc29cd5ca9ee38d16bfec758a5428505e203d`, captured 2026-12-22; the URLs and what sdv-py trimmed are in each
directory's README there), each file byte for byte, gzipped, and named `<league slug>.<endpoint short>[.<case>].json.gz`.
Renamed from sdv-py's file: `athlete_fights` is its `web-v3/athlete.json` (`.no_clock`: `athlete_no_clock.json`),
`event_competitor_roster` its `event_doubles_roster.json`, the other cases `scoreboard_<case>.json` and
`event_competition_bye.json`; `tennis/atp.season_athlete_eventlog` is `tests/fixtures/espn/season_athlete_eventlog_tennis.json`.

The 17 plain `*.synthetic_*.json` files are NOT captures: hand-written payloads with made-up names and ids, for cases
no capture has (a five-set doubles match, a doubles player listed second in a pair's id, a doubles competitor, doubles champions, two fighters
under one `order`, an empty bout, odd display values, team id 0, and nine sparse payloads with a date, stat name, play or match type, draw, flag text, judge order or item count left out). Their expected output is sdv-py's too.

`oracle.json.gz` in each directory is the output of sdv-py's own parser for that endpoint and sport on every file
(rows, columns, page warnings) and sdv-py's endpoint-to-parser table, written by `tools/parity/espn_sports_oracle.py` at
the vendor pin; `test/parsers/espn-sports.test.js` holds the JS parsers to it cell by cell. Regenerate it when the pin moves.
