---
title: thesportsdb
sidebar_label: thesportsdb
sidebar_position: 68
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


# `thesportsdb` — native provider reference

- **namespace:** `sdv.thesportsdb` *(standalone — not an ESPN league)*
- **families:** TheSportsDB
- **wrappers:** 12 native

`thesportsdb` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.thesportsdb`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.thesportsdb.thesportsdbLeagueNextEvents({ id: '4328', parsed: true });
```

## Native API — TheSportsDB

Flat (non-ESPN) wrappers for [TheSportsDB](https://www.thesportsdb.com). Host: `https://www.thesportsdb.com/api/v1/json/123`. Each method is exposed under BOTH its snake_case name `thesportsdb_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.thesportsdb`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** Free test key by default; THESPORTSDB_API_KEY for your own.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `thesportsdb_event` / `thesportsdbEvent` | `https://www.thesportsdb.com/api/v1/json/123/lookupevent.php` | — | `id` | `parse_thesportsdb` | — |
| `thesportsdb_league` / `thesportsdbLeague` | `https://www.thesportsdb.com/api/v1/json/123/lookupleague.php` | — | `id` | `parse_thesportsdb` | — |
| `thesportsdb_league_next_events` / `thesportsdbLeagueNextEvents` | `https://www.thesportsdb.com/api/v1/json/123/eventsnextleague.php` | — | `id` | `parse_thesportsdb` | — |
| `thesportsdb_league_teams` / `thesportsdbLeagueTeams` | `https://www.thesportsdb.com/api/v1/json/123/search_all_teams.php` | — | `league_name` → `l` | `parse_thesportsdb` | — |
| `thesportsdb_leagues` / `thesportsdbLeagues` | `https://www.thesportsdb.com/api/v1/json/123/all_leagues.php` | — | — | `parse_thesportsdb` | — |
| `thesportsdb_player` / `thesportsdbPlayer` | `https://www.thesportsdb.com/api/v1/json/123/lookupplayer.php` | — | `id` | `parse_thesportsdb` | — |
| `thesportsdb_player_search` / `thesportsdbPlayerSearch` | `https://www.thesportsdb.com/api/v1/json/123/searchplayers.php` | — | `player_name` → `p` | `parse_thesportsdb` | — |
| `thesportsdb_season_events` / `thesportsdbSeasonEvents` | `https://www.thesportsdb.com/api/v1/json/123/eventsseason.php` | — | `id`, `season` → `s` | `parse_thesportsdb` | — |
| `thesportsdb_sports` / `thesportsdbSports` | `https://www.thesportsdb.com/api/v1/json/123/all_sports.php` | — | — | `parse_thesportsdb` | — |
| `thesportsdb_table` / `thesportsdbTable` | `https://www.thesportsdb.com/api/v1/json/123/lookuptable.php` | — | `league_id` → `l`, `season` → `s` | `parse_thesportsdb` | — |
| `thesportsdb_team` / `thesportsdbTeam` | `https://www.thesportsdb.com/api/v1/json/123/lookupteam.php` | — | `id` | `parse_thesportsdb` | — |
| `thesportsdb_team_players` / `thesportsdbTeamPlayers` | `https://www.thesportsdb.com/api/v1/json/123/lookup_all_players.php` | — | `id` | `parse_thesportsdb` | — |

### Returns — `thesportsdb_event` / `thesportsdbEvent`

| col_name | type | description |
|---|---|---|
| `id_event` | character | Provider event identifier, stored as text (e.g., "2267073"). |
| `id_ap_ifootball` | character | Cross-reference id for the same fixture in API-Football, stored as text (e.g., "1378969"). |
| `str_timestamp` | character | Scheduled start of the event as an ISO 8601 date-time string without a time zone (e.g., "2025-08-15T19:00:00"). |
| `str_event` | character | Event name in home-vs-away form (e.g., "Liverpool vs Bournemouth"). |
| `str_event_alternate` | character | Alternate event name in away-at-home form (e.g., "Bournemouth @ Liverpool"). |
| `str_filename` | character | Provider filename-style label combining league, date and matchup (e.g., "English Premier League 2025-08-15 Liverpool vs Bournemouth"). |
| `str_sport` | character | Sport the event belongs to (e.g., "Soccer"). |
| `id_league` | character | Provider identifier of the event's league, stored as text (e.g., "4328"). |
| `str_league` | character | Name of the event's league (e.g., "English Premier League"). |
| `str_league_badge` | character | URL of the league's badge image. |
| `str_season` | character | Season label of the event (e.g., "2025-2026"). |
| `str_description_en` | character | English-language event description. Often an empty string. |
| `str_home_team` | character | Name of the home team (e.g., "Liverpool"). |
| `str_away_team` | character | Name of the away team (e.g., "Bournemouth"). |
| `int_home_score` | character | Home team's score, stored as text (e.g., "4"); null for events not yet played. |
| `int_home_score_extra` | character |  |
| `int_away_score_extra` | character |  |
| `int_round` | character | Round or matchweek number of the event within the season, stored as text (e.g., "1"). |
| `int_away_score` | character | Away team's score, stored as text (e.g., "2"); null for events not yet played. |
| `int_spectators` | character | Reported attendance, stored as text. Null when not recorded. |
| `str_official` | character | Name of the match official, when recorded. Often an empty string. |
| `str_weather` | character | Weather conditions recorded for the event. Usually null. |
| `date_event` | character | Event date in UTC as a YYYY-MM-DD string (e.g., "2025-08-15"); date_event_local holds the local date. |
| `date_event_local` | character | Event date in the venue's local time zone, as a YYYY-MM-DD string. |
| `str_time` | character | Scheduled start time in UTC as an HH:MM:SS string (e.g., "19:00:00"); str_time_local holds the local time. |
| `str_time_local` | character | Scheduled start time in the venue's local time zone, as an HH:MM:SS string (e.g., "20:00:00"). |
| `str_group` | character |  |
| `id_home_team` | character | Provider identifier of the home team, stored as text (e.g., "133602"). |
| `str_home_team_badge` | character | URL of the home team's badge image. |
| `id_away_team` | character | Provider identifier of the away team, stored as text (e.g., "134301"). |
| `str_away_team_badge` | character | URL of the away team's badge image. |
| `int_score` | character |  |
| `int_score_votes` | character |  |
| `str_result` | character |  |
| `id_venue` | character | Provider identifier of the venue, stored as text (e.g., "15407"). |
| `str_venue` | character | Name of the venue (e.g., "Anfield"). |
| `str_country` | character | Country where the event takes place (e.g., "England"). |
| `str_city` | character | City where the event takes place. Often an empty string. |
| `str_poster` | character | URL of the event's poster image. |
| `str_square` | character | URL of the event's square artwork image. |
| `str_fanart` | character | URL of the event's fan-art image. Null when none exists. |
| `str_thumb` | character | URL of the event's thumbnail image. |
| `str_banner` | character | URL of the event's banner image. |
| `str_map` | character |  |
| `str_tweet1` | character | Linked social-media post for the event. Often an empty string. |
| `str_video` | character | URL of a highlight video for the event (e.g., a YouTube link). |
| `str_status` | character | Event status code (e.g., "FT" for full time). |
| `str_postponed` | character | Whether the event was postponed, e.g. "no". |
| `str_locked` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_league` / `thesportsdbLeague`

| col_name | type | description |
|---|---|---|
| `id_league` | character | TheSportsDB's identifier for the league. |
| `id_ap_ifootball` | character | API-Football's identifier for the league. |
| `id_ap_ifootballv3` | character | Identifier for the league in version 3 of API-Football. |
| `str_sport` | character | Sport the league plays, such as Soccer. |
| `str_league` | character | Name of the league, such as English Premier League. |
| `str_league_alternate` | character | Alternate names and related search terms for the league, separated by commas. |
| `int_division` | character |  |
| `id_cup` | character |  |
| `str_current_season` | character | Season label the provider lists as the league's current season. |
| `int_formed_year` | character | Year the league was founded. |
| `date_first_event` | character | Date of the league's first recorded event. |
| `str_gender` | character | Gender category of the competition, as labeled by the provider. |
| `str_country` | character | Country the league is based in or associated with. |
| `str_website` | character | Official website address of the league. |
| `str_facebook` | character | Address of the league's Facebook page. |
| `str_instagram` | character | Address of the league's Instagram account. |
| `str_twitter` | character | Address of the league's Twitter/X account. |
| `str_youtube` | character | Address of the league's YouTube channel. |
| `str_rss` | character | Address of an RSS news feed for the league. |
| `str_description_en` | character | Descriptive text about the league in English. |
| `str_description_de` | character | Descriptive text about the league in German. |
| `str_description_fr` | character | Descriptive text about the league in French. |
| `str_description_it` | character | Descriptive text about the league in Italian. |
| `str_description_cn` | character | Descriptive text about the league in Chinese. |
| `str_description_jp` | character | Descriptive text about the league in Japanese. |
| `str_description_ru` | character | Descriptive text about the league in Russian. |
| `str_description_es` | character | Descriptive text about the league in Spanish. |
| `str_description_pt` | character | Descriptive text about the league in Portuguese. |
| `str_description_se` | character | Descriptive text about the league in Swedish. |
| `str_description_nl` | character | Descriptive text about the league in Dutch. |
| `str_description_hu` | character | Descriptive text about the league in Hungarian. |
| `str_description_no` | character | Descriptive text about the league in Norwegian. |
| `str_description_pl` | character | Descriptive text about the league in Polish. |
| `str_description_il` | character | Descriptive text about the league in Hebrew. |
| `str_tv_rights` | character | Free-text list of the league's television broadcasters by country or region, with the years covered given for some. |
| `str_fanart1` | character | Link to the first fan-art image for the league. |
| `str_fanart2` | character | Link to the second fan-art image for the league. |
| `str_fanart3` | character | Link to the third fan-art image for the league. |
| `str_fanart4` | character | Link to the fourth fan-art image for the league. |
| `str_banner` | character | Link to the league's banner image. |
| `str_badge` | character | Link to the league's badge image. |
| `str_logo` | character | Link to the league's logo image. |
| `str_poster` | character | Link to the league's poster image. |
| `str_trophy` | character | Link to an image of the league's trophy. |
| `str_naming` | character | Template for building event names in the league, with placeholders in braces for values such as the home and away team names. |
| `str_complete` | character |  |
| `str_locked` | character | Lock status the provider gives the league's record, such as unlocked. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_league_next_events` / `thesportsdbLeagueNextEvents`

| col_name | type | description |
|---|---|---|
| `id_event` | character | TheSportsDB event identifier, as a numeric string (e.g., "2494052"). |
| `id_ap_ifootball` | character | Cross-reference fixture identifier from the API-Football provider, as a numeric string; null when no mapping exists. |
| `str_timestamp` | character | Scheduled start as an ISO 8601 date-time string without an offset (e.g., "2026-10-10T11:30:00"). |
| `str_event` | character | Event title in "Home vs Away" form (e.g., "Arsenal vs Leeds United"). |
| `str_event_alternate` | character | Alternate event title in "Away @ Home" form (e.g., "Leeds United @ Arsenal"). |
| `str_filename` | character | Descriptive file-style name combining league, date and matchup (e.g., "English Premier League 2026-10-10 Arsenal vs Leeds United"). |
| `str_sport` | character | Sport the event belongs to (e.g., "Soccer"). |
| `id_league` | character | TheSportsDB league identifier, as a numeric string (e.g., "4328"). |
| `str_league` | character | Name of the league the event is played in (e.g., "English Premier League"). |
| `str_league_badge` | character | URL of the league's badge image on TheSportsDB's media host. |
| `str_season` | character | Season label for the event (e.g., "2026-2027"). |
| `str_description_en` | character |  |
| `str_home_team` | character | Name of the home team. |
| `str_away_team` | character | Name of the away team. |
| `int_home_score` | character | Home team's score as a numeric string; null for events not yet played. |
| `int_home_score_extra` | character |  |
| `int_away_score_extra` | character |  |
| `int_round` | character | Round or matchweek number within the season, as a numeric string (e.g., "6"). |
| `int_away_score` | character | Away team's score as a numeric string; null for events not yet played. |
| `int_spectators` | character | Reported attendance as a numeric string; null when not recorded. |
| `str_official` | character | Name of the match official; an empty string when none is listed. |
| `str_weather` | character |  |
| `date_event` | character | Scheduled event date as a YYYY-MM-DD string (e.g., "2026-10-10"). |
| `date_event_local` | character | Scheduled event date in local time, as a YYYY-MM-DD string. |
| `str_time` | character | Scheduled start time as an HH:MM:SS string, matching the time part of the timestamp. |
| `str_time_local` | character | Scheduled start time in local time, as an HH:MM:SS string. |
| `str_group` | character |  |
| `id_home_team` | character | TheSportsDB team identifier of the home team, as a numeric string. |
| `str_home_team_badge` | character | URL of the home team's badge image on TheSportsDB's media host. |
| `id_away_team` | character | TheSportsDB team identifier of the away team, as a numeric string. |
| `str_away_team_badge` | character | URL of the away team's badge image on TheSportsDB's media host. |
| `int_score` | character |  |
| `int_score_votes` | character |  |
| `str_result` | character |  |
| `id_venue` | character | TheSportsDB venue identifier, as a numeric string. |
| `str_venue` | character | Name of the venue hosting the event (e.g., "Emirates Stadium"). |
| `str_country` | character | Country associated with the event (e.g., "England"). |
| `str_city` | character |  |
| `str_poster` | character | URL of the event's poster artwork image; null when none exists. |
| `str_square` | character | URL of the event's square artwork image; null when none exists. |
| `str_fanart` | character |  |
| `str_thumb` | character | URL of the event's thumbnail image; null when none exists. |
| `str_banner` | character | URL of the event's banner image; null when none exists. |
| `str_map` | character |  |
| `str_tweet1` | character |  |
| `str_video` | character | URL of a YouTube video for the event. |
| `str_status` | character | Short event status code (e.g., "NS" for not started). |
| `str_postponed` | character | Whether the event has been postponed, as "yes" or "no". |
| `str_locked` | character | Lock state of the event record on TheSportsDB (e.g., "unlocked"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_league_teams` / `thesportsdbLeagueTeams`

| col_name | type | description |
|---|---|---|
| `id_team` | character | TheSportsDB identifier of the team, stored as text. |
| `id_espn` | character | ESPN identifier of the team as cross-referenced by TheSportsDB, stored as text; null when unmapped. |
| `id_ap_ifootball` | character | API-Football identifier of the team as cross-referenced by TheSportsDB, stored as text; null when unmapped. |
| `int_loved` | character |  |
| `str_team` | character | Full team name (e.g., "Arsenal"). |
| `str_team_alternate` | character | Comma-separated alternate names and aliases for the team. |
| `str_team_short` | character | Short team abbreviation (e.g., "ARS"). |
| `int_formed_year` | character | Year the team was founded, stored as a string (e.g., "1892"). |
| `str_sport` | character | Sport the team plays (e.g., "Soccer"). |
| `str_league` | character | Name of the team's primary league. |
| `id_league` | character | Identifier of the team's primary league, stored as a string. |
| `str_league2` | character | Name of the second competition the team is linked to, such as a domestic cup; null when absent. |
| `id_league2` | character | Identifier of the second competition the team is linked to; null when absent. |
| `str_league3` | character | Name of the third competition the team is linked to; null when absent. |
| `id_league3` | character | Identifier of the third competition the team is linked to; null when absent. |
| `str_league4` | character | Name of the fourth competition the team is linked to; null when absent. |
| `id_league4` | character | Identifier of the fourth competition the team is linked to; null when absent. |
| `str_league5` | character | Name of the fifth competition the team is linked to; null when absent. |
| `id_league5` | character | Identifier of the fifth competition the team is linked to; null when absent. |
| `str_league6` | character | Name of the sixth competition the team is linked to; null when absent. |
| `id_league6` | character | Identifier of the sixth competition the team is linked to; null when absent. |
| `str_league7` | character | Name of the seventh competition the team is linked to; null when absent. |
| `id_league7` | character | Identifier of the seventh competition the team is linked to; null when absent. |
| `str_division` | character | Division or conference the team belongs to within its league; often null. |
| `id_venue` | character | Identifier of the team's home venue, stored as a string. |
| `str_stadium` | character | Name of the team's home stadium (e.g., "Emirates Stadium"). |
| `str_keywords` | character | Comma-separated nicknames and search keywords associated with the team. |
| `str_rss` | character | URL of an RSS news feed for the team; often an empty string. |
| `str_location` | character | Free-text home location of the team, typically district, city and country. |
| `str_website` | character | Official team website address, usually without a URL scheme (e.g., "www.arsenal.com"). |
| `str_facebook` | character | Team Facebook page address, usually without a URL scheme. |
| `str_twitter` | character | Team Twitter/X profile address, usually without a URL scheme. |
| `str_instagram` | character | Team Instagram profile address, usually without a URL scheme. |
| `str_description_en` | character | Long-form English description of the team's history and profile. |
| `str_description_de` | character | Long-form German description of the team; null when not translated. |
| `str_description_fr` | character | Long-form French description of the team; null when not translated. |
| `str_description_cn` | character | Long-form Chinese description of the team; null when not translated. |
| `str_description_it` | character | Long-form Italian description of the team; null when not translated. |
| `str_description_jp` | character | Long-form Japanese description of the team; null when not translated. |
| `str_description_ru` | character | Long-form Russian description of the team; null when not translated. |
| `str_description_es` | character | Long-form Spanish description of the team; null when not translated. |
| `str_description_pt` | character | Long-form Portuguese description of the team; null when not translated. |
| `str_description_se` | character | Long-form Swedish description of the team; null when not translated. |
| `str_description_nl` | character | Long-form Dutch description of the team; null when not translated. |
| `str_description_hu` | character | Long-form Hungarian description of the team; null when not translated. |
| `str_description_no` | character | Long-form Norwegian description of the team; null when not translated. |
| `str_description_il` | character |  |
| `str_description_pl` | character | Long-form Polish description of the team; null when not translated. |
| `str_colour1` | character | Primary team color as a hex RGB string with leading hash (e.g., "#EF0107"). |
| `str_colour2` | character | Secondary team color as a hex RGB string with leading hash. |
| `str_colour3` | character | Tertiary team color as a hex RGB string with leading hash. |
| `str_gender` | character | Gender category of the team (e.g., "Male"). |
| `str_country` | character | Country the team is based in (e.g., "England"). |
| `str_badge` | character | URL of the team's badge/crest image (PNG). |
| `str_logo` | character | URL of the team's logo image (PNG). |
| `str_fanart1` | character | URL of the first fan-art background image for the team. |
| `str_fanart2` | character | URL of the second fan-art background image for the team. |
| `str_fanart3` | character | URL of the third fan-art background image for the team. |
| `str_fanart4` | character | URL of the fourth fan-art background image for the team. |
| `str_banner` | character | URL of the team's wide banner image. |
| `str_equipment` | character | URL of an image of the team's kit or uniform. |
| `str_youtube` | character | Team YouTube channel address, usually without a URL scheme. |
| `str_locked` | character | Editing lock status of the team record (e.g., "unlocked"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_leagues` / `thesportsdbLeagues`

| col_name | type | description |
|---|---|---|
| `id_league` | character | Unique league identifier issued by TheSportsDB, such as 4328. |
| `str_league` | character | Full name of the league, such as English Premier League. |
| `str_sport` | character | Name of the sport the league plays, such as Soccer. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_player` / `thesportsdbPlayer`

| col_name | type | description |
|---|---|---|
| `id_player` | character | TheSportsDB unique identifier of the player, as a numeric string (e.g., "34145937"). |
| `id_team` | character | TheSportsDB identifier of the player's current primary team, as a numeric string. |
| `id_team2` | character | TheSportsDB identifier of a secondary team the player is attached to; null when there is none. |
| `id_team_national` | character | TheSportsDB identifier of the national team the player represents; null when not set. |
| `id_ap_ifootball` | character | Cross-reference identifier for the player in the API-Football service (e.g., "1917"). |
| `id_player_manager` | character |  |
| `id_wikidata` | character | Wikidata entity identifier for the player (e.g., "Q129700"). |
| `id_transfer_mkt` | character | Cross-reference identifier for the player on Transfermarkt. |
| `id_espn` | character | Cross-reference identifier for the player on ESPN. |
| `id_google` | character | Google Knowledge Graph identifier for the player, as a text path starting with `/g/`. |
| `str_nationality` | character | Player's nationality as a country name (e.g., "Italy"). |
| `str_player` | character | Player's full display name. |
| `str_player_alternate` | character | Alternate or fuller form of the player's name, such as a full birth name. |
| `str_team` | character | Name of the player's current team; free agents carry a placeholder such as "_Free Agent Soccer". |
| `str_team2` | character | Name of a secondary team the player is attached to; empty string or null when there is none. |
| `str_sport` | character | Sport the player competes in (e.g., "Soccer"). |
| `int_soccer_xml_team_id` | character | Cross-reference identifier for the player's team in the XMLSoccer data service, stored as text. |
| `date_born` | character | Player's date of birth as a YYYY-MM-DD string. |
| `date_died` | character | Player's date of death as a YYYY-MM-DD string; null for living players. |
| `str_number` | character | Player's shirt or jersey number, stored as text (e.g., "9"). |
| `date_signed` | character | Date the player signed with the current team, as a YYYY-MM-DD string. |
| `str_signing` | character | Transfer fee paid to sign the player, as free text with a currency symbol and amount; can be an empty string. |
| `str_wage` | character | Free-text wage or salary figure for the player; often empty. |
| `str_outfitter` | character | Apparel or boot sponsor the player is outfitted by; often empty. |
| `str_kit` | character | Brand and model of the boots the player wears, as free text; can be an empty string. |
| `str_agent` | character | Name of the player's agent or representative; often empty. |
| `str_birth_location` | character | Player's place of birth as free text (e.g., "Palermo, Italy"). |
| `str_death_location` | character | Player's place of death as free text; null for living players. |
| `str_ethnicity` | character | Player's ethnicity as recorded by TheSportsDB contributors. |
| `str_status` | character | Player's current career status (e.g., "Free Agent"). |
| `str_description_en` | character | English-language biography of the player as free text. |
| `str_description_de` | character | German-language biography of the player; null when no translation exists. |
| `str_description_fr` | character | French-language biography of the player; null when no translation exists. |
| `str_description_cn` | character | Chinese-language biography of the player; null when no translation exists. |
| `str_description_it` | character | Italian-language biography of the player; null when no translation exists. |
| `str_description_jp` | character | Japanese-language biography of the player; null when no translation exists. |
| `str_description_ru` | character | Russian-language biography of the player; null when no translation exists. |
| `str_description_es` | character | Spanish-language biography of the player; null when no translation exists. |
| `str_description_pt` | character | Portuguese-language biography of the player; null when no translation exists. |
| `str_description_se` | character | Swedish-language biography of the player; null when no translation exists. |
| `str_description_nl` | character | Dutch-language biography of the player; null when no translation exists. |
| `str_description_hu` | character | Hungarian-language biography of the player; null when no translation exists. |
| `str_description_no` | character | Norwegian-language biography of the player; null when no translation exists. |
| `str_description_il` | character | Hebrew-language biography of the player; null when no translation exists. |
| `str_description_pl` | character | Polish-language biography of the player; null when no translation exists. |
| `str_gender` | character | Player's gender (e.g., "Male"). |
| `str_side` | character | Player's preferred side (e.g., "Right"). |
| `str_position` | character | Player's playing position as free text (e.g., "Centre-Forward"). |
| `str_college` | character | College the player attended; null when not applicable or not recorded. |
| `str_facebook` | character | Player's Facebook page address, typically without the URL scheme. |
| `str_website` | character | Player's official website address; often empty. |
| `str_twitter` | character | Player's Twitter/X profile address, typically without the URL scheme. |
| `str_instagram` | character | Player's Instagram profile address, typically without the URL scheme. |
| `str_youtube` | character | Player's YouTube channel address; often empty. |
| `str_height` | character | Player's height as free text including its unit (e.g., "189 cm"). |
| `str_weight` | character | Player's weight as free text including its unit (e.g., "192 lbs"). |
| `int_loved` | character | Number of TheSportsDB users who have marked the player as loved, stored as text. |
| `str_thumb` | character | URL of the player's thumbnail headshot image on TheSportsDB. |
| `str_poster` | character | URL of the player's poster image on TheSportsDB; null when none exists. |
| `str_cutout` | character | URL of the player's cutout image (transparent-background PNG) on TheSportsDB. |
| `str_cartoon` | character | URL of the player's cartoon-style image on TheSportsDB; null when none exists. |
| `str_render` | character | URL of a render image of the player on TheSportsDB. |
| `str_banner` | character | URL of the player's banner image on TheSportsDB; null when none exists. |
| `str_fanart1` | character | URL of the first fan-art image for the player on TheSportsDB. |
| `str_fanart2` | character | URL of the second fan-art image for the player on TheSportsDB. |
| `str_fanart3` | character | URL of the third fan-art image for the player on TheSportsDB. |
| `str_fanart4` | character | URL of the fourth fan-art image for the player on TheSportsDB. |
| `str_creative_commons` | character | Flag indicating whether the player's image is Creative Commons licensed (e.g., "Yes"). |
| `str_creative_commons_attribution` | character | Attribution and license text for the Creative Commons player image, including author and source link. |
| `str_locked` | character | Edit-lock state of the player record on TheSportsDB (e.g., "unlocked"). |
| `str_last_name` | character | Player's last name (surname). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_player_search` / `thesportsdbPlayerSearch`

| col_name | type | description |
|---|---|---|
| `id_player` | character | Provider player identifier, stored as a numeric string (e.g., "34145395"). |
| `id_team` | character | Provider identifier of the player's team, stored as a numeric string (e.g., "133610"). |
| `str_player` | character | Full name of the player matched by the search (e.g., "Danny Welbeck"). |
| `str_team` | character | Name of the team the player is listed with (e.g., "Chelsea"). |
| `str_sport` | character | Sport the player competes in (e.g., "Soccer"). |
| `str_thumb` | character | URL of the player's thumbnail photo. |
| `str_cutout` | character | URL of the player's cutout image, a background-free PNG. |
| `str_nationality` | character | Country of nationality listed for the player (e.g., "England"). |
| `date_born` | character | Player's date of birth as a YYYY-MM-DD string. |
| `str_status` | character | Player's career status label (e.g., "Active"). |
| `str_gender` | character | Gender listed for the player (e.g., "Male"). |
| `str_position` | character | Playing position listed for the player (e.g., "Centre-Forward"). |
| `relevance` | character | Search relevance score for the match, stored as a decimal string (e.g., "30.17"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_season_events` / `thesportsdbSeasonEvents`

| col_name | type | description |
|---|---|---|
| `id_event` | character | TheSportsDB event identifier, stored as a numeric string (e.g., "2267073"). |
| `str_event` | character | Event title in home-vs-away form (e.g., "Liverpool vs Bournemouth"). |
| `str_event_alternate` | character | Alternate event title in away-at-home form (e.g., "Bournemouth @ Liverpool"). |
| `str_season` | character | Season label the event belongs to (e.g., "2025-2026"). |
| `id_league` | character | TheSportsDB league identifier, stored as a numeric string (e.g., "4328"). |
| `str_league` | character | Name of the league the event is played in (e.g., "English Premier League"). |
| `str_league_badge` | character | URL of the league's badge image. |
| `str_sport` | character | Sport of the event (e.g., "Soccer"). |
| `str_home_team` | character | Name of the home team (e.g., "Liverpool"). |
| `str_away_team` | character | Name of the away team (e.g., "Bournemouth"). |
| `id_home_team` | character | TheSportsDB team identifier of the home team, stored as a numeric string. |
| `id_away_team` | character | TheSportsDB team identifier of the away team, stored as a numeric string. |
| `int_round` | character | Round or matchday number of the event within the season, stored as a string (e.g., "1"). |
| `int_home_score` | character | Home team's final or current score, stored as a string. |
| `int_away_score` | character | Away team's final or current score, stored as a string. |
| `str_timestamp` | character | Scheduled start as an ISO 8601 date-time string without offset (e.g., "2025-08-15T19:00:00"); its date and time match date_event and str_time rather than the local fields. |
| `date_event` | character | Scheduled event date as a YYYY-MM-DD string, on the same clock as str_time rather than the local date. |
| `date_event_local` | character | Event date in the venue's local time zone as a YYYY-MM-DD string. |
| `str_time` | character | Scheduled start time as an HH:MM:SS string, on the same clock as date_event and str_timestamp; compare str_time_local for the venue's local time. |
| `str_time_local` | character | Scheduled start time in the venue's local time zone as an HH:MM:SS string (e.g., "20:00:00"). |
| `str_home_team_badge` | character | URL of the home team's badge image. |
| `str_away_team_badge` | character | URL of the away team's badge image. |
| `str_venue` | character | Name of the venue hosting the event (e.g., "Anfield"). |
| `str_country` | character | Country where the event is played (e.g., "England"). |
| `str_thumb` | character | URL of the event's thumbnail image. |
| `str_poster` | character | URL of the event's poster image. |
| `str_video` | character | URL of a video for the event, such as a YouTube link. |
| `str_postponed` | character | Whether the event was postponed, as a string such as "no". |
| `str_filename` | character | Descriptive file-name string combining league, date and matchup (e.g., "English Premier League 2025-08-15 Liverpool vs Bournemouth"). |
| `str_status` | character | Event status code (e.g., "FT" for full time). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_sports` / `thesportsdbSports`

| col_name | type | description |
|---|---|---|
| `id_sport` | character | TheSportsDB numeric identifier for the sport, stored as a string (e.g., "102"). |
| `str_sport` | character | Name of the sport as TheSportsDB labels it (e.g., "Soccer"). |
| `str_format` | character | Competition format of the sport, describing how participants face off (e.g., "TeamvsTeam"). |
| `str_sport_thumb` | character | URL of the sport's thumbnail image on TheSportsDB. |
| `str_sport_thumb_bw` | character | URL of the black-and-white version of the sport's thumbnail image on TheSportsDB. |
| `str_sport_icon_green` | character | URL of the sport's green PNG icon on TheSportsDB. |
| `str_sport_description` | character | Free-text prose description of the sport. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_table` / `thesportsdbTable`

| col_name | type | description |
|---|---|---|
| `id_standing` | character | Identifier of this standings-row record, stored as a string (e.g., "9765486"). |
| `int_rank` | character | Team's position in the table, as a string (e.g., "1"). |
| `id_team` | character | TheSportsDB identifier of the team in this standings row, stored as a string, such as 133604. |
| `str_team` | character | Name of the team in this standings row (e.g., "Arsenal"). |
| `str_badge` | character | URL of the team's badge image, served at the provider's "tiny" size. |
| `id_league` | character | Identifier of the league the table belongs to, stored as a string (e.g., "4328"). |
| `str_league` | character | Name of the league the table belongs to (e.g., "English Premier League"). |
| `str_season` | character | Season of the table in start-end year form (e.g., "2025-2026"). |
| `str_group` | character | Group or table name the row is listed under (e.g., "Premier League"). |
| `str_form` | character | Recent results as a string of W/D/L letters, one per match (e.g., "WWWWW"). |
| `str_description` | character | Qualification or relegation note attached to the table position (e.g., "Promotion - Champions League (League phase)"). |
| `int_played` | character | Matches played by the team, as a string. |
| `int_win` | character | Matches won by the team, as a string. |
| `int_loss` | character | Matches lost by the team, as a string. |
| `int_draw` | character | Matches drawn by the team, as a string. |
| `int_goals_for` | character | Goals scored by the team, as a string. |
| `int_goals_against` | character | Goals conceded by the team, as a string. |
| `int_goal_difference` | character | Goals scored minus goals conceded, as a string. |
| `int_points` | character | League points accumulated by the team, as a string. |
| `date_updated` | character | Date and time the standings data was last updated, as a `YYYY-MM-DD HH:MM:SS` string with no time zone given. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_team` / `thesportsdbTeam`

| col_name | type | description |
|---|---|---|
| `id_team` | character | TheSportsDB identifier of the team, stored as text (e.g., "133604"). |
| `id_espn` | character | ESPN identifier of the team as cross-referenced by TheSportsDB, stored as text (e.g., "359"). |
| `id_ap_ifootball` | character | API-Football identifier of the team as cross-referenced by TheSportsDB, stored as text (e.g., "42"). |
| `int_loved` | character | Number of TheSportsDB users who have marked the team as loved, stored as text (e.g., "10"). |
| `str_team` | character | Primary name of the team (e.g., "Arsenal"). |
| `str_team_alternate` | character | Comma-separated alternate names and aliases for the team (e.g., "Arsenal Football Club, AFC, Arsenal FC"). |
| `str_team_short` | character | Short abbreviation of the team name (e.g., "ARS"). |
| `int_formed_year` | character | Year the team was founded, stored as text (e.g., "1892"). |
| `str_sport` | character | Sport the team plays (e.g., "Soccer"). |
| `str_league` | character | Name of the team's primary league (e.g., "English Premier League"). |
| `id_league` | character | TheSportsDB identifier of the team's primary league, stored as text (e.g., "4328"). |
| `str_league2` | character | Name of the second league or competition the team is linked to (e.g., "FA Cup"); null or empty when there is none. |
| `id_league2` | character | TheSportsDB identifier of the team's second linked league or competition, stored as text; null or empty when there is none. |
| `str_league3` | character | Name of the third league or competition the team is linked to (e.g., "EFL Cup"); null or empty when there is none. |
| `id_league3` | character | TheSportsDB identifier of the team's third linked league or competition, stored as text; null or empty when there is none. |
| `str_league4` | character | Name of the fourth league or competition the team is linked to (e.g., "UEFA Champions League"); null or empty when there is none. |
| `id_league4` | character | TheSportsDB identifier of the team's fourth linked league or competition, stored as text; null or empty when there is none. |
| `str_league5` | character | Name of the fifth league or competition the team is linked to (e.g., "Emirates Cup"); null or empty when there is none. |
| `id_league5` | character | TheSportsDB identifier of the team's fifth linked league or competition, stored as text; null or empty when there is none. |
| `str_league6` | character | Name of the sixth league or competition the team is linked to (e.g., "Club Friendlies"); null or empty when there is none. |
| `id_league6` | character | TheSportsDB identifier of the team's sixth linked league or competition, stored as text; null or empty when there is none. |
| `str_league7` | character | Name of the seventh league or competition the team is linked to (e.g., "FA Community Shield"); null or empty when there is none. |
| `id_league7` | character | TheSportsDB identifier of the team's seventh linked league or competition, stored as text; null or empty when there is none. |
| `str_division` | character | Name of the division the team belongs to within its league; null when the team has no division. |
| `id_venue` | character | TheSportsDB identifier of the team's home venue, stored as text (e.g., "15528"). |
| `str_stadium` | character | Name of the team's home stadium (e.g., "Emirates Stadium"). |
| `str_keywords` | character | Comma-separated keywords and nicknames associated with the team (e.g., "Gunners, Gooners"). |
| `str_rss` | character | URL of an RSS news feed for the team; empty string when none is recorded. |
| `str_location` | character | Place where the team is based, as free text (e.g., "Holloway, London, England"). |
| `str_website` | character | Official website address of the team, usually without a scheme (e.g., "www.arsenal.com"). |
| `str_facebook` | character | Address of the team's Facebook page, usually without a scheme (e.g., "www.facebook.com/Arsenal"). |
| `str_twitter` | character | Address of the team's Twitter/X profile, usually without a scheme (e.g., "twitter.com/arsenal"). |
| `str_instagram` | character | Address of the team's Instagram profile, usually without a scheme (e.g., "instagram.com/arsenal"). |
| `str_description_en` | character | English-language text description and history of the team. |
| `str_description_de` | character | German-language text description of the team; null when no German text exists. |
| `str_description_fr` | character | French-language text description of the team; null when no French text exists. |
| `str_description_cn` | character | Chinese-language text description of the team; null when no Chinese text exists. |
| `str_description_it` | character | Italian-language text description of the team; null when no Italian text exists. |
| `str_description_jp` | character | Japanese-language text description of the team; null when no Japanese text exists. |
| `str_description_ru` | character | Russian-language text description of the team; null when no Russian text exists. |
| `str_description_es` | character | Spanish-language text description of the team; null when no Spanish text exists. |
| `str_description_pt` | character | Portuguese-language text description of the team; null when no Portuguese text exists. |
| `str_description_se` | character | Swedish-language text description of the team; null when no Swedish text exists. |
| `str_description_nl` | character | Dutch-language text description of the team; null when no Dutch text exists. |
| `str_description_hu` | character | Hungarian-language text description of the team; null when no Hungarian text exists. |
| `str_description_no` | character | Norwegian-language text description of the team; null when no Norwegian text exists. |
| `str_description_il` | character | Hebrew-language text description of the team; null when no Hebrew text exists. |
| `str_description_pl` | character | Polish-language text description of the team; null when no Polish text exists. |
| `str_colour1` | character | Primary team color as a hex RGB string with leading hash (e.g., "#EF0107"). |
| `str_colour2` | character | Secondary team color as a hex RGB string with leading hash (e.g., "#fbffff"). |
| `str_colour3` | character | Tertiary team color as a hex RGB string with leading hash (e.g., "#013373"). |
| `str_gender` | character | Gender category of the team (e.g., "Male"). |
| `str_country` | character | Country the team is based in (e.g., "England"). |
| `str_badge` | character | URL of the team's badge/crest image hosted by TheSportsDB. |
| `str_logo` | character | URL of the team's logo image hosted by TheSportsDB. |
| `str_fanart1` | character | URL of the first fan-art image for the team hosted by TheSportsDB. |
| `str_fanart2` | character | URL of the second fan-art image for the team hosted by TheSportsDB. |
| `str_fanart3` | character | URL of the third fan-art image for the team hosted by TheSportsDB. |
| `str_fanart4` | character | URL of the fourth fan-art image for the team hosted by TheSportsDB. |
| `str_banner` | character | URL of the team's banner image hosted by TheSportsDB. |
| `str_equipment` | character | URL of an image of the team's kit/equipment hosted by TheSportsDB. |
| `str_youtube` | character | Address of the team's YouTube channel, usually without a scheme (e.g., "www.youtube.com/user/ArsenalTour"). |
| `str_locked` | character | Edit-lock status of the team record on TheSportsDB (e.g., "unlocked"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `thesportsdb_team_players` / `thesportsdbTeamPlayers`

| col_name | type | description |
|---|---|---|
| `id_player` | character | Provider's unique player identifier, as a numeric string (e.g., "34433685"). |
| `id_team` | character | Provider's identifier of the player's primary team, as a numeric string (e.g., "133604"). |
| `id_team2` | character | Provider's identifier of a secondary team for the player; null when there is none. |
| `id_team_national` | character | Provider's identifier of the player's national team; null when not set. |
| `id_ap_ifootball` | character | Cross-reference id of the player in API-Football; null when not mapped. |
| `id_player_manager` | character | Cross-reference player-manager id the provider stores for the player; null when not set. |
| `id_wikidata` | character | Wikidata entity id of the player (e.g., "Q9144353"); null when not mapped. |
| `id_transfer_mkt` | character | Cross-reference id of the player on Transfermarkt; null when not mapped. |
| `id_espn` | character | Cross-reference id of the player on ESPN; null when not mapped. |
| `id_google` | character | Cross-reference Google knowledge-graph id of the player; null when not mapped. |
| `str_nationality` | character | Player's nationality as a country name (e.g., "The Netherlands"). |
| `str_player` | character | Full display name of the player. |
| `str_player_alternate` | character | Alternate spelling or name for the player; empty string when none. |
| `str_team` | character | Name of the player's primary team (e.g., "Arsenal"). |
| `str_team2` | character | Name of a secondary team for the player; empty string when none. |
| `str_sport` | character | Sport the player is associated with (e.g., "Soccer"). |
| `int_soccer_xml_team_id` | character | Soccer-XML feed team id cross-reference, stored as text; null when not mapped. |
| `date_born` | character | Player's date of birth as a YYYY-MM-DD string (e.g., "1970-08-05"). |
| `date_died` | character | Player's date of death as a YYYY-MM-DD string; null for living players. |
| `str_number` | character | Player's shirt or jersey number as text; empty string when not set. |
| `date_signed` | character | Date the player signed with the team; null when not recorded. |
| `str_signing` | character | Free-text signing or transfer details for the player; empty string when not set. |
| `str_wage` | character | Free-text wage information for the player; empty string when not set. |
| `str_outfitter` | character | Kit or apparel outfitter associated with the player; empty string when not set. |
| `str_kit` | character | Kit details for the player; empty string when not set. |
| `str_agent` | character | Name of the player's agent; empty string when not set. |
| `str_birth_location` | character | Place of birth as city and country text (e.g., "Rotterdam, Netherlands"). |
| `str_death_location` | character | Place of death as free text; null for living players. |
| `str_ethnicity` | character | Ethnicity label the provider records for the player (e.g., "White"). |
| `str_status` | character | Player's current status label (e.g., "Coaching"). |
| `str_description_en` | character | English-language biography text for the player. |
| `str_description_de` | character | German-language biography text for the player; null when not provided. |
| `str_description_fr` | character | French-language biography text for the player; null when not provided. |
| `str_description_cn` | character | Chinese-language biography text for the player; null when not provided. |
| `str_description_it` | character | Italian-language biography text for the player; null when not provided. |
| `str_description_jp` | character | Japanese-language biography text for the player; null when not provided. |
| `str_description_ru` | character | Russian-language biography text for the player; null when not provided. |
| `str_description_es` | character | Spanish-language biography text for the player; null when not provided. |
| `str_description_pt` | character | Portuguese-language biography text for the player; null when not provided. |
| `str_description_se` | character | Swedish-language biography text for the player; null when not provided. |
| `str_description_nl` | character | Dutch-language biography text for the player; null when not provided. |
| `str_description_hu` | character | Hungarian-language biography text for the player; null when not provided. |
| `str_description_no` | character | Norwegian-language biography text for the player; null when not provided. |
| `str_description_il` | character | Biography text for the player in the provider's "IL" language field; null when not provided. |
| `str_description_pl` | character | Polish-language biography text for the player; null when not provided. |
| `str_gender` | character | Player's gender label (e.g., "Male"). |
| `str_side` | character |  |
| `str_position` | character | Player's position or roster role (e.g., "Assistant Coach"). |
| `str_college` | character | College the player attended; null when not recorded. |
| `str_facebook` | character | Facebook page URL or handle for the player; empty string when not set. |
| `str_website` | character | Personal website URL for the player; empty string when not set. |
| `str_twitter` | character | Twitter/X profile URL or handle for the player; empty string when not set. |
| `str_instagram` | character | Instagram profile URL or handle for the player; empty string when not set. |
| `str_youtube` | character | YouTube channel URL for the player; empty string when not set. |
| `str_height` | character | Player height as free text, often metric with imperial in parentheses (e.g., "1.72 m (5 ft 8 in)"). |
| `str_weight` | character | Player weight as free text; empty string when not set. |
| `int_loved` | character | Number of user 'loves' the player has received on the provider site, stored as text (e.g., "0"). |
| `str_thumb` | character | URL of the player's thumbnail image. |
| `str_poster` | character | URL of the player's poster image; null when none. |
| `str_cutout` | character | URL of the player's cutout image (transparent-background PNG). |
| `str_cartoon` | character | URL of a cartoon-style image of the player; null when none. |
| `str_render` | character | URL of a render image of the player; null when none. |
| `str_banner` | character | URL of the player's banner image; null when none. |
| `str_fanart1` | character | URL of the first fan-art image for the player; null when none. |
| `str_fanart2` | character | URL of the second fan-art image for the player; null when none. |
| `str_fanart3` | character | URL of the third fan-art image for the player; null when none. |
| `str_fanart4` | character | URL of the fourth fan-art image for the player; null when none. |
| `str_creative_commons` | character | Whether the player's images are Creative Commons licensed, as "Yes" or "No". |
| `str_creative_commons_attribution` | character | Attribution text required for Creative Commons images; null when not applicable. |
| `str_locked` | character | Edit-lock state of the player record on the provider site (e.g., "unlocked"). |
| `str_last_name` | character | Player's family name (e.g., "Stuivenberg"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/thesportsdb.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
