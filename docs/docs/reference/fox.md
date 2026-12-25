---
title: fox
sidebar_label: fox
sidebar_position: 58
toc_max_heading_level: 2
---

:::danger Breaking in 5.0.0

- **An error body or bare scalar on a 2xx rejects, and ESPN's "not supported" 400 is `NoDataError`** — A 2xx body of exactly `{ code, message }` with a 4xx / 5xx `code` rejects as that status would, and a bare `null`, number, string or boolean rejects with `AssetFetchError`. An error body came back as data (except ESPN's `code: 404`), as did a bare `null`, number or boolean outside ESPN. An ESPN 400 saying the resource is "not supported" is `NoDataError` (it was `InvalidParameterError`). ([changelog](/CHANGELOG#an-error-body-or-bare-scalar-on-a-2xx-rejects-and-espns-not-supported-400-is-nodataerror))
- **Boolean query params read text: `"false"` is false, and other text rejects** — `{ active: "false" }` sends `false` (any non-empty text sent `true`), and text other than true, false, 1 or 0 rejects the call. ([changelog](/CHANGELOG#boolean-query-params-read-text-false-is-false-and-other-text-rejects))

:::

:::danger Breaking in 4.0.0

- **Public names are sportsdataverse-py's** — `athlete` → `player`, `event` → `game` on every ESPN league; sdv-py's `name_pattern` on the native families (`nhlApiWeb*` → `nhl*`, `nflApi*` → `nfl*`, CBS's 16 shorts, the 3.0.0 file-stem names). Every pre-v4 name still works as a deprecated alias that warns once. ([changelog](/CHANGELOG#public-names-are-sportsdataverse-pys-every-pre-v4-and-300-name-is-a-deprecated-alias))
- **Integer id columns are decimal strings** — Every id column of integers (`id`, `*_id`, `game_pk`, `playerId`, …) comes back as exact decimal strings on every surface — parsers, producers, loaders, HockeyTech analytics. Compare and join ids as strings; `Number(row.game_id)` for a safe number back. ([changelog](/CHANGELOG#integer-id-columns-are-decimal-strings-everywhere))
- **An empty or non-JSON 2xx body raises `AssetFetchError`** — An empty 200 or an HTML challenge page is a failed fetch, not `""` / `[]`. Catch `AssetFetchError` (unknown — retry later) apart from `NoDataError` (nothing there). ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **400 / 422 raise `InvalidParameterError`** — For every family (it was `AssetFetchError`), never retried; the message names host, path and status with a redacted excerpt of the body. ([changelog](/CHANGELOG#a-failed-fetch-never-comes-back-as-empty-data-400--422-raise-invalidparametererror-sdv-py-696--700))
- **Typed returns — generated row types for `parsed: true`** — TypeScript only. A wrapper's raw payload resolves to `unknown` (was `any`); verified endpoints resolve to their row interfaces; the summary dispatchers to `ParsedTables`. Narrow or cast a raw payload. ([changelog](/CHANGELOG#typescript--typed-returns-generated-row-types-for-parsed-true))
- **Typed wrapper params and loader rows; `strict` mode** — TypeScript only. A param the endpoint does not have, a missing required path param or a non-boolean `bool` param is a type error; parser rows are `Record<string, unknown>`; loader rows are their generated row types. ([changelog](/CHANGELOG#typescript--typed-wrapper-params-and-loader-rows-strict-mode))
- **Wrapper failures raise `NoDataError` / `AssetFetchError`** — Instead of raw axios errors. `NoDataError` = the fetch worked and there is nothing there (404, ESPN `{ code: 404 }`); `AssetFetchError` = the fetch failed (403 / 429 / 5xx after retries, network). Retries follow `DEFAULT_RETRY_STATUSES` with backoff. ([changelog](/CHANGELOG#error-vocabulary-pluggable-transport--auth))
- **`sdv.fox` is vendored from sdv-py's `fox_api`** — The canonical names are `fox_api_*` / `foxApi*`; every pre-v4 `fox_*` name is a deprecated alias. ([changelog](/CHANGELOG#vendor-pin-81eb7e7060-espn-cdn-fox-statson3-returns-tables-on_missing))

:::


# `fox` — native provider reference

- **namespace:** `sdv.fox` *(standalone — not an ESPN league)*
- **families:** Fox Sports
- **wrappers:** 38 native

`fox` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.fox`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

// Fox Sports uses a public apikey + api-version query pair
// (both default out of the box — override apikey if you have your own):
await sdv.fox.fox_api_scoreboard({ sport: 'cfb' });
```

## Native API — Fox Sports

Flat (non-ESPN) wrappers for the Fox Sports API. Host: `https://api.foxsports.com`. Each method is exposed under BOTH its snake_case name `fox_api_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.fox`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `fox_api_event_data` / `foxApiEventData` *(was `fox_event_data`, `fox_bifrost_event_data`)* | `https://api.foxsports.com/bifrost/v1/{sport}/event/{event_id}/data` | `sport`\*, `event_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_event` | — |
| `fox_api_event_matchup` / `foxApiEventMatchup` *(was `fox_event_matchup`, `fox_bifrost_event_matchup`)* | `https://api.foxsports.com/bifrost/v1/{sport}/event/{event_id}/matchup` | `sport`\*, `event_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_event` | — |
| `fox_api_event_odds` / `foxApiEventOdds` *(was `fox_event_odds`, `fox_bifrost_event_odds`)* | `https://api.foxsports.com/bifrost/v1/{sport}/event/{event_id}/odds` | `sport`\*, `event_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_event_recap` / `foxApiEventRecap` *(was `fox_event_recap`, `fox_bifrost_event_recap`)* | `https://api.foxsports.com/bifrost/v1/{sport}/event/{event_id}/recap` | `sport`\*, `event_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_event_standings` / `foxApiEventStandings` *(was `fox_event_standings`, `fox_bifrost_event_standings`)* | `https://api.foxsports.com/bifrost/v1/{sport}/event/{event_id}/standings` | `sport`\*, `event_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_standings` | — |
| `fox_api_explore_browse` / `foxApiExploreBrowse` *(was `fox_explore_browse`, `fox_bifrost_explore_browse`)* | `https://api.foxsports.com/bifrost/v1/explore/browse/{section}/main` | `section`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_explore_favorite` / `foxExploreFavorite` *(was `fox_bifrost_explore_favorite`)* — **deprecated:** Fox never returned data for this route (sdv-py probe 2026-10-05: 400 for sports/players, 404 for nfl/cfb/teams, with ids/sections taken from a live explore/browse payload); sdv-py dropped it from fox_api (probe record: tools/codegen/endpoints/fox_api.yaml). Use fox_api_explore_browse(). | `https://api.foxsports.com/bifrost/v1/explore/favorite/{section}/main` | `section`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_explore_odds` / `foxApiExploreOdds` *(was `fox_explore_odds`, `fox_bifrost_explore_odds`)* | `https://api.foxsports.com/bifrost/v1/explore/odds/main` | — | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_foxpolls` / `foxApiFoxpolls` *(was `fox_foxpolls`, `fox_bifrost_foxpolls`)* | `https://api.foxsports.com/foxpolls/v1/polls` | — | `apikey`, `associated_entity_ids` → `associatedEntityIds`, `include_answers` → `includeAnswers` | `parse_fox_list` | — |
| `fox_fs_feed` / `foxFsFeed` *(was `fox_bifrost_fs_feed`)* — **deprecated:** Fox answers 404 (fault: Unable to identify proxy for host: secure) for /fs/feed with both the data and the feed key (sdv-py probe 2026-10-05); sdv-py dropped it from fox_api (probe record: tools/codegen/endpoints/fox_api.yaml). | `https://api.foxsports.com/fs/feed` | — | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_fs_images` / `foxFsImages` *(was `fox_bifrost_fs_images`)* — **deprecated:** Fox answers 404 (fault: Unable to identify proxy for host: secure) for /fs/images with both the data and the feed key (sdv-py probe 2026-10-05); sdv-py dropped it from fox_api (probe record: tools/codegen/endpoints/fox_api.yaml). | `https://api.foxsports.com/fs/images` | — | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_fs_layouts` / `foxFsLayouts` *(was `fox_bifrost_fs_layouts`)* — **deprecated:** Fox answers 404 (fault: Unable to identify proxy for host: secure) for /fs/layouts with both the data and the feed key (sdv-py probe 2026-10-05); sdv-py dropped it from fox_api (probe record: tools/codegen/endpoints/fox_api.yaml). | `https://api.foxsports.com/fs/layouts` | — | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_fs_videos` / `foxFsVideos` *(was `fox_bifrost_fs_videos`)* — **deprecated:** Fox answers 404 (fault: Unable to identify proxy for host: secure) for /fs/videos with both the data and the feed key (sdv-py probe 2026-10-05); sdv-py dropped it from fox_api (probe record: tools/codegen/endpoints/fox_api.yaml). | `https://api.foxsports.com/fs/videos` | — | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_league_conferences` / `foxApiLeagueConferences` *(was `fox_league_conferences`, `fox_bifrost_league_conferences`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/conferences` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_league_header` / `foxApiLeagueHeader` *(was `fox_league_header`, `fox_bifrost_league_header`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/header` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_league_odds` / `foxApiLeagueOdds` *(was `fox_league_odds`, `fox_bifrost_league_odds`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/odds` | `sport`\* | `apikey`, `api_version` → `api-version`, `group_id` → `groupId` | `parse_fox_list` | — |
| `fox_api_league_playernews` / `foxApiLeaguePlayernews` *(was `fox_league_playernews`, `fox_bifrost_league_playernews`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/playernews` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_league_polls` / `foxApiLeaguePolls` *(was `fox_league_polls`, `fox_bifrost_league_polls`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/polls` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_standings` | — |
| `fox_api_league_schedule` / `foxApiLeagueSchedule` *(was `fox_league_schedule`, `fox_bifrost_league_schedule`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/schedule` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_scoreboard` | — |
| `fox_api_league_scores` / `foxApiLeagueScores` *(was `fox_league_scores`, `fox_bifrost_league_scores`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/scores` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_scoreboard` | — |
| `fox_api_league_scores_segment` / `foxApiLeagueScoresSegment` *(was `fox_league_scores_segment`, `fox_bifrost_league_scores_segment`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/scores-segment/{segment_id}` | `sport`\*, `segment_id`\* | `apikey`, `api_version` → `api-version`, `group_id` → `groupId` | `parse_fox_scoreboard` | — |
| `fox_api_league_standings` / `foxApiLeagueStandings` *(was `fox_league_standings`, `fox_bifrost_league_standings`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/standings` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_standings` | — |
| `fox_api_league_stats` / `foxApiLeagueStats` *(was `fox_league_stats`, `fox_bifrost_league_stats`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/stats` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_league_stats_con` / `foxApiLeagueStatsCon` *(was `fox_league_stats_con`, `fox_bifrost_league_stats_con`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/stats-con/{who}/{category}/{page}` | `sport`\*, `who`\*, `category`\*, `page`\* | `apikey`, `api_version` → `api-version`, `group_id` → `groupId` | `parse_fox_standings` | — |
| `fox_api_league_teamnav` / `foxApiLeagueTeamnav` *(was `fox_league_teamnav`, `fox_bifrost_league_teamnav`)* | `https://api.foxsports.com/bifrost/v1/{sport}/league/teamnav` | `sport`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_scoreboard` / `foxApiScoreboard` *(was `fox_scoreboard`, `fox_bifrost_scoreboard`)* | `https://api.foxsports.com/bifrost/v1/{sport}/scoreboard/main` | `sport`\* | `apikey`, `api_version` → `api-version`, `group_id` → `groupId` | `parse_fox_scoreboard` | — |
| `fox_api_scorechip` / `foxApiScorechip` *(was `fox_scorechip`, `fox_bifrost_scorechip`)* | `https://api.foxsports.com/bifrost/v1/{sport}/scorechip/{chip_id}` | `sport`\*, `chip_id`\* | `apikey` | `parse_fox_list` | — |
| `fox_api_search_content` / `foxApiSearchContent` *(was `fox_search_content`, `fox_bifrost_search_content`)* | `https://api.foxsports.com/bifrost/v1/search/content` | — | `apikey`, `api_version` → `api-version`, `text` | `parse_fox_search` | — |
| `fox_api_search_entities` / `foxApiSearchEntities` *(was `fox_search_entities`, `fox_bifrost_search_entities`)* | `https://api.foxsports.com/bifrost/v1/search/entities` | — | `apikey`, `api_version` → `api-version`, `text` | `parse_fox_search` | — |
| `fox_api_search_popular` / `foxApiSearchPopular` *(was `fox_search_popular`, `fox_bifrost_search_popular`)* | `https://api.foxsports.com/bifrost/v1/search/popular` | — | `apikey`, `api_version` → `api-version` | `parse_fox_search` | — |
| `fox_api_team_gamelog` / `foxApiTeamGamelog` *(was `fox_team_gamelog`, `fox_bifrost_team_gamelog`)* | `https://api.foxsports.com/bifrost/v1/{sport}/team/{team_id}/gamelog` | `sport`\*, `team_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_team_header` / `foxApiTeamHeader` *(was `fox_team_header`, `fox_bifrost_team_header`)* | `https://api.foxsports.com/bifrost/v1/{sport}/team/{team_id}/header` | `sport`\*, `team_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_team_roster` / `foxApiTeamRoster` *(was `fox_team_roster`, `fox_bifrost_team_roster`)* | `https://api.foxsports.com/bifrost/v1/{sport}/team/{team_id}/roster` | `sport`\*, `team_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_team_roster` | — |
| `fox_api_team_standings` / `foxApiTeamStandings` *(was `fox_team_standings`, `fox_bifrost_team_standings`)* | `https://api.foxsports.com/bifrost/v1/{sport}/team/{team_id}/standings` | `sport`\*, `team_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_standings` | — |
| `fox_api_team_stats` / `foxApiTeamStats` *(was `fox_team_stats`, `fox_bifrost_team_stats`)* | `https://api.foxsports.com/bifrost/v1/{sport}/team/{team_id}/stats` | `sport`\*, `team_id`\* | `apikey`, `api_version` → `api-version` | `parse_fox_list` | — |
| `fox_api_topevents_scoreboard_segment` / `foxApiTopeventsScoreboardSegment` *(was `fox_topevents_scoreboard_segment`, `fox_bifrost_topevents_scoreboard_segment`)* | `https://api.foxsports.com/bifrost/v1/topevents/scoreboard/segment/{segment}` | `segment`\* | `apikey`, `api_version` → `api-version` | `parse_fox_scoreboard` | — |
| `fox_api_trending_articles` / `foxApiTrendingArticles` *(was `fox_trending_articles`, `fox_bifrost_trending_articles`)* | `https://api.foxsports.com/bifrost/v1/general/trending/articles` | — | `apikey`, `api_version` → `api-version`, `duration`, `tags` | `parse_fox_list` | — |
| `fox_api_trending_videos` / `foxApiTrendingVideos` *(was `fox_trending_videos`, `fox_bifrost_trending_videos`)* | `https://api.foxsports.com/bifrost/v1/general/trending/videos` | — | `apikey`, `api_version` → `api-version`, `duration`, `max_items` → `maxItems` | `parse_fox_list` | — |

### Returns — `fox_api_event_data` / `foxApiEventData`

| col_name | type | description |
|---|---|---|
| `id` | character | Play sequence id within the game's play-by-play feed, as a string ('1' is the opening play). |
| `play_description` | character | Play text as Fox displays it (e.g. 'Rueben Chinyelu vs. Malachi Moreno (Boogie Fland gains possession)'). |
| `left_team_score_change` | logical | Whether the play changed the left-hand (first-listed) team's score. |
| `right_team_score_change` | logical | Whether the play changed the right-hand (second-listed) team's score. |
| `time_of_play` | character | Game clock when the play occurred, as displayed (e.g. '20:00'). |
| `image_url` | character | URL of the image Fox shows beside the play (a player headshot or team logo), when any. |
| `image_type` | character | Fox image-type label of image_url (e.g. 'image-logo', 'image-headshot'). |
| `image_alt_text` | character | Alt text of image_url. |
| `left_team_score` | character | Left-hand team's score after the play, as a string. |
| `right_team_score` | character | Right-hand team's score after the play, as a string. |
| `left_team_abbr` | character | Left-hand team's abbreviation. |
| `right_team_abbr` | character | Right-hand team's abbreviation. |
| `entity_link_title` | character | Full name of the linked player in capital letters, used as the link title. |
| `entity_link_web_url` | character | Relative Fox Sports web path to the linked player's page, such as `/nfl/cj-henderson-player`. |
| `entity_link_color` | character | Fox color token of the linked entity ('\<alpha\>, \<r\>, \<g\>, \<b\>' as decimal components). |
| `entity_link_image_url` | character | URL of the linked player's headshot image, hosted by Fox Sports. |
| `entity_link_image_type` | character | Type of image supplied for the linked player, such as `image-headshot`. |
| `entity_link_image_alt_text` | character | Alternative text for the linked player's headshot, giving the player's full name. |
| `entity_link_content_uri` | character | Fox Sports content path for the linked player, made up of sport, league and athlete id, such as `football/nfl/athletes/21475`. |
| `entity_link_content_type` | character | Kind of Fox Sports content the row links to, such as `athlete`. |
| `entity_link_layout_path` | character | Relative Fox Sports path, with query parameters, for the page layout used by the linked player's league. |
| `entity_link_layout_tokens_id` | character | Fox Sports athlete id of the linked player, supplied as a token for the page layout. |
| `entity_link_layout_tokens_content_uri` | character | Fox Sports content path for the linked player, supplied as a token for the page layout, such as `football/nfl/athletes/21475`. |
| `entity_link_analytics_name` | character | Lowercase, hyphenated name of the linked player used for analytics, such as `cj-henderson`. |
| `entity_link_analytics_sport` | character | Lowercase league code for the linked player used for analytics, such as `nfl`. |
| `entity_link_type` | character | Type of link attached to the row, such as `playermodal`. |
| `alternate_image_url` | character | Alternate image URL for the play (e.g. the other team's logo), when any. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_event_matchup` / `foxApiEventMatchup`

| col_name | type | description |
|---|---|---|
| `entity_link_title` | character | Title of the player's link, giving the player's full name in capitals, such as DRAKE LONDON. |
| `entity_link_web_url` | character | Relative URL of the player's page on the Fox Sports website, such as /nfl/drake-london-player. |
| `entity_link_color` | character | Color attached to the player's link, as comma-separated alpha, red, green and blue values, such as 1, 240, 31, 65. |
| `entity_link_image_url` | character | URL of the headshot attached to the player's link. |
| `entity_link_image_type` | character | Kind of image attached to the player's link, such as image-headshot. |
| `entity_link_image_alt_text` | character | Alternative text for the headshot attached to the player's link, giving the player's full name. |
| `entity_link_content_uri` | character | Fox Sports content path for the player, made of sport, league and player id, such as football/nfl/athletes/22760. |
| `entity_link_content_type` | character | Kind of content the link points to, such as athlete. |
| `entity_link_layout_path` | character | Relative Fox Sports path, with query parameters, for the page layout used by the player's link. |
| `entity_link_layout_tokens_id` | character | Player id issued by Fox Sports, supplied as a token for the link's page layout. |
| `entity_link_layout_tokens_content_uri` | character | Fox Sports content path for the player, supplied as a token for the link's page layout, such as football/nfl/athletes/22760. |
| `entity_link_analytics_name` | character | Player's name as a lowercase hyphenated slug in the link's analytics fields, such as drake-london. |
| `entity_link_analytics_sport` | character | Lowercase league code in the link's analytics fields, such as nfl. |
| `entity_link_type` | character | Fox Sports type label for the player's link, such as entity. |
| `entity_link_alternate_image_url` | character | Alternate URL for the headshot attached to the player's link. |
| `entity_image_url` | character | URL of the headshot of the player featured in the note. |
| `entity_image_alt_url` | character | Alternate URL for the headshot of the player featured in the note. |
| `entity_image_type` | character | Kind of image supplied for the player, such as image-headshot. |
| `entity_image_alt_text` | character | Alternative text for the player's headshot, giving the player's full name. |
| `title` | character | Bifrost event_matchup field `title`. |
| `text` | character | Text of the note on the player's statistical milestone, such as a season high, a career high or a move up a team's all-time list. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_event_odds` / `foxApiEventOdds`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_event_recap` / `foxApiEventRecap`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_event_standings` / `foxApiEventStandings`

No returns table is published for this endpoint: these columns were written for parse_fox_standings's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_explore_browse` / `foxApiExploreBrowse`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_explore_odds` / `foxApiExploreOdds`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_conferences` / `foxApiLeagueConferences`

| col_name | type | description |
|---|---|---|
| `group` | character | Title of the conference group the row sits in on Fox's conference picker. |
| `fox_id` | character | Fox Sports id of the conference, matching the number at the end of `content_uri`. |
| `abbreviation` | character | Short name of the conference, such as Big Ten or SEC. |
| `name` | character | Conference name in capitals followed by the sport, such as BIG TEN FOOTBALL. |
| `content_uri` | character | Fox Sports content path for the conference, made up of sport, league and group id, such as football/cfb/groups/9. |
| `content_type` | character | Fox Sports content type of the entry, given as league for conferences. |
| `web_url` | character | Relative path of the conference's page on the Fox Sports website, such as /college-football/big-ten. |
| `color` | character | Conference color as four comma-separated numbers, an opacity value followed by red, green and blue from 0 to 255, such as 1, 0, 61, 166. |
| `logo_url` | character | URL of the conference's logo image, hosted by Fox Sports. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_header` / `foxApiLeagueHeader`

| col_name | type | description |
|---|---|---|
| `template` | character | Bifrost field `template`: template. |
| `title` | character | Bifrost field `title`: title. |
| `entity_id` | character | Fox id of the league as a string, the trailing number of content_uri. |
| `content_uri` | character | Bifrost field `content_uri`: content URI. |
| `content_type` | character | Bifrost field `content_type`: content type. |
| `color` | character | Bifrost field `color`: color. |
| `logo_url` | character | Bifrost field `logo_url`: logo URL. |
| `image_alt_text` | character | Bifrost field `image_alt_text`: image alt text. |
| `rank` | character | Rank text shown in the header; populated for team headers, null for a league header. |
| `details` | character | Header text giving a week of the league schedule and its date range, such as WEEK 5: OCT 8 - OCT 12. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_odds` / `foxApiLeagueOdds`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_playernews` / `foxApiLeaguePlayernews`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_polls` / `foxApiLeaguePolls`

| col_name | type | description |
|---|---|---|
| `section` | character | Name of the poll the ranking belongs to, such as ASSOCIATED PRESS. |
| `ranking` | character | Team's rank in the poll named in `section`, stored as text, with 1 the highest. |
| `v1` | character | Rank-movement magnitude from the unlabeled change cell (e.g. '2'); the direction is in rank_change. Named v1 because the header cell is blank. |
| `v2` | character | Team name as displayed in the poll table, with any first-place votes in parentheses, such as Texas (61); same text as `team` in the poll row. |
| `pts` | character | Total voting points the team received in the poll, stored as text; higher is better. |
| `entity_id` | character | Fox id of the team as a string, the trailing number of the row's entity link. |
| `team` | character | Name of the ranked team, followed by its first-place votes in parentheses when shown, such as Texas (61). |
| `rank_change` | integer | Number of places the team moved in the poll rankings since the previous poll, as a signed integer. |
| `rpi` | character | RPI value as a decimal string; populated only on RPI-ranking rows, null on poll rows. |
| `sos` | character | Strength-of-schedule value as a string; populated only on RPI-ranking rows. |
| `home` | character | Home record as a 'W-L' string; populated only on RPI-ranking rows. |
| `away` | character | Away record as a 'W-L' string; populated only on RPI-ranking rows. |
| `neutral` | character | Neutral-site record as a 'W-L' string; populated only on RPI-ranking rows. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_schedule` / `foxApiLeagueSchedule`

No returns table is published for this endpoint: these columns were written for parse_fox_scoreboard's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_scores` / `foxApiLeagueScores`

No returns table is published for this endpoint: these columns were written for parse_fox_scoreboard's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_scores_segment` / `foxApiLeagueScoresSegment`

| col_name | type | description |
|---|---|---|
| `segment_id` | character | Fox scoreboard segment the game was fetched from (e.g. '\{season\}-\{week\}-1'); null when the segment feed does not echo it. |
| `section_id` | character | Fox Sports identifier for the scores section the game is listed under, built from season, week and day of the week, such as 2026-3-1sun. |
| `section_title` | character | Display title of the scores section the game is listed under, such as Week 3. |
| `game_id` | character | Fox Sports identifier for the game. |
| `chip_id` | character | Fox Sports identifier for the game's score chip, made of the lowercase league code followed by `game_id`, such as nfl11195. |
| `league` | character | Abbreviation of the league the game belongs to, such as NFL. |
| `date` | character | Scheduled start date and time of the game in UTC, in ISO 8601 format. |
| `event_status` | integer | Fox Sports numeric code for the game's status, where 3 goes with a `status` of FINAL. |
| `status` | character | Display text for the game's status, such as FINAL for a completed game. |
| `tv_station` | character | TV network or streaming service carrying the game. |
| `headline` | character | Short news-style headline summing up the game's result and standout performances. |
| `odds_line` | character | Point spread for the game, given as a team abbreviation and that team's handicap in points, where minus marks the favorite and plus the underdog, such as KC -9.5. |
| `over_under_line` | character | Over/under result for a finished game: OVER or UNDER, the side the combined score landed on, followed by the betting total, such as OVER 43.5. |
| `home_team` | character | Full name of the home team, such as Green Bay Packers. |
| `home_team_id` | character | Fox Sports identifier for the home team. |
| `home_score` | integer | Points scored by the home team in the game. |
| `home_record` | character | Home team's season record as wins-losses, including this game once it is final, such as 2-1. |
| `away_team` | character | Full name of the away team, such as Atlanta Falcons. |
| `away_team_id` | character | Fox Sports identifier for the away team. |
| `away_score` | integer | Points scored by the away team in the game. |
| `away_record` | character | Away team's season record as wins-losses, including this game once it is final, such as 1-2. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_standings` / `foxApiLeagueStandings`

| col_name | type | description |
|---|---|---|
| `section` | character | Standings view the row belongs to: `DIVISION`, `CONFERENCE` or `PRESEASON`. |
| `afc_east` | character | Team's position in the AFC East standings, where 1 is first place; null on rows outside that division's table. |
| `v1` | character | Team nickname, such as Bills. |
| `w_l_t` | character | Team's win-loss-tie record, with wins listed first, such as 3-1. |
| `pct` | character | Team's winning percentage as a decimal from 0 to 1, stored as text such as .750. |
| `pf` | character | Total points the team has scored (points for). |
| `pa` | character | Total points the team has allowed (points against). |
| `home` | character | Team's record in home games, with wins listed first, such as 2-1. |
| `away` | character | Team's record in away games, with wins listed first, such as 1-0. |
| `conf` | character | Team's record against opponents in its own conference, with wins listed first, such as 2-1. |
| `div` | character | Team's record against opponents in its own division, with wins listed first, such as 0-1. |
| `strk` | character | Team's current streak, given as W for wins or L for losses followed by the number of games, such as W2. |
| `entity_id` | character | Fox id of the team as a string, the trailing number of the row's entity link. |
| `afc_north` | character | Team's position in the AFC North standings, where 1 is first place; null on rows outside that division's table. |
| `afc_south` | character | Team's position in the AFC South standings, where 1 is first place; null on rows outside that division's table. |
| `afc_west` | character | Team's position in the AFC West standings, where 1 is first place; null on rows outside that division's table. |
| `nfc_east` | character | Team's position in the NFC East standings, where 1 is first place; null on rows outside that division's table. |
| `nfc_north` | character | Team's position in the NFC North standings, where 1 is first place; null on rows outside that division's table. |
| `nfc_south` | character | Team's position in the NFC South standings, where 1 is first place; null on rows outside that division's table. |
| `nfc_west` | character | Team's position in the NFC West standings, where 1 is first place; null on rows outside that division's table. |
| `american_football_conference` | character | Team's position in the American Football Conference standings, where 1 is first place; null on rows outside that conference's table. |
| `national_football_conference` | character | Team's position in the National Football Conference standings, where 1 is first place; null on rows from other standings groups. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_stats` / `foxApiLeagueStats`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_stats_con` / `foxApiLeagueStatsCon`

No returns table is published for this endpoint: these columns were written for parse_fox_standings's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_league_teamnav` / `foxApiLeagueTeamnav`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_scoreboard` / `foxApiScoreboard`

No returns table is published for this endpoint: these columns were written for parse_fox_scoreboard's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_search_content` / `foxApiSearchContent`

| col_name | type | description |
|---|---|---|
| `group` | character | Search results section the item falls under, such as PLAYERS, TEAMS or STORIES. |
| `type` | character | Broad kind of search result, either `entity`, as used for players, or `content`. |
| `entity_id` | character | Fox id of the result as a string, the trailing number of content_uri. |
| `title` | character | Bifrost search_content field `title`. |
| `subtitle` | character | Secondary display text for the search result, such as the player's team in capitals; null when none is given. |
| `content_type` | character | Fox Sports label for the specific kind of item returned, such as athlete, team, league or live_blog_entry. |
| `content_uri` | character | Fox Sports resource path for the league, team or player, ending in its id, such as football/nfl/athletes/13107. |
| `web_url` | character | Relative path of the result's page on the Fox Sports website, such as /nfl/josh-allen-2-player. |
| `analytics_name` | character | Lowercase, hyphenated name of the player, team or league, such as patrick-mahomes. |
| `image_url` | character | URL of the image for the search result, such as a player headshot or team logo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_search_entities` / `foxApiSearchEntities`

| col_name | type | description |
|---|---|---|
| `group` | character | Heading of the search results section the row belongs to, in capitals, such as `TEAMS` or `PLAYERS`. |
| `type` | character | Kind of search result the row holds, given as `entity` for athletes, teams, leagues and topics. |
| `entity_id` | character | Fox id of the entity as a string, the trailing number of content_uri. |
| `title` | character | Bifrost search_entities field `title`. |
| `subtitle` | character | Secondary line shown with the result in capitals, giving context such as an athlete's team or a league's sport. |
| `content_type` | character | Kind of entity the result refers to: `athlete`, `team`, `league` or `topic`. |
| `content_uri` | character | Fox Sports content path for the entity, made up of segments such as sport, league, entity type and id, such as football/nfl/teams/11. |
| `web_url` | character | Relative path of the entity's Fox Sports web page, without the domain, such as /nfl/denver-broncos-team. |
| `analytics_name` | character | Lowercase, hyphenated form of the entity's name, such as kansas-city-chiefs. |
| `image_url` | character | URL of the image for the entity, such as an athlete's headshot or a team or league logo. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_search_popular` / `foxApiSearchPopular`

| col_name | type | description |
|---|---|---|
| `group` | character | Title of the popular-search group the row sits in. |
| `type` | character | Fox entity type of the row. |
| `entity_id` | character | Fox id of the entity as a string, the trailing number of content_uri. |
| `title` | character | Display name of the popular search item, a league or team, such as Dallas Cowboys. |
| `subtitle` | character | Secondary text for the item in capitals, giving the league for a team and the sport for a league. |
| `content_type` | character | Kind of item the row refers to, such as team or league. |
| `content_uri` | character | Fox Sports content path for the item, made up of sport, league, item kind and id, such as football/nfl/teams/15. |
| `web_url` | character | Relative path of the item's Fox Sports web page, without the domain, such as /nfl/dallas-cowboys-team. |
| `analytics_name` | character | Lowercase, hyphenated form of the item's name, such as dallas-cowboys. |
| `image_url` | character | URL of the logo image for the league or team. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_team_gamelog` / `foxApiTeamGamelog`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_team_header` / `foxApiTeamHeader`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_team_roster` / `foxApiTeamRoster`

| col_name | type | description |
|---|---|---|
| `position_group` | character | Roster section the athlete is listed under, as the payload labels it (e.g., "Pitchers", "offense", "OFFENSE"). |
| `player` | character | Athlete full name, including any suffix such as Jr. or II. |
| `pos` | character | Abbreviation of the athlete's playing position, such as `WR`. |
| `age` | character | Athlete age in years. |
| `ht` | character | Athlete height as text in feet and inches, with foot and inch marks. |
| `wt` | character | Athlete weight in pounds, stored as text with the unit, such as `190 lbs`. |
| `college` | character | College listed for the athlete, such as `Ohio State`. |
| `athlete_id` | character | ESPN numeric identifier for the athlete. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_team_standings` / `foxApiTeamStandings`

No returns table is published for this endpoint: these columns were written for parse_fox_standings's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_team_stats` / `foxApiTeamStats`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_topevents_scoreboard_segment` / `foxApiTopeventsScoreboardSegment`

| col_name | type | description |
|---|---|---|
| `segment_id` | character | Fox scoreboard segment the game was fetched from; null when the segment feed does not echo it. |
| `section_id` | character | Fox Sports identifier of the scoreboard section the game is listed under, made of `sport_` and the section title, such as sport_MLB. |
| `section_title` | character | Title of the scoreboard section the game is listed under, naming the league or sport, such as COLLEGE FOOTBALL. |
| `game_id` | character | Fox Sports identifier for the game, without the league prefix used in `chip_id`. |
| `chip_id` | character | Fox Sports identifier for the game's scoreboard chip, made of the lowercase league code and `game_id`, such as cfb43536. |
| `league` | character | Abbreviation of the league the game belongs to, such as MLB or CFB for college football. |
| `date` | character | Scheduled start date and time of the game in UTC, in ISO 8601 format. |
| `event_status` | integer | Fox Sports code for the state of the game, where 1 is a game in progress and 2 is a game that has not started. |
| `status` | character | Live progress text for a game under way, giving the period and clock or the inning and outs, such as 1ST 8:02. |
| `tv_station` | character | TV network or streaming service carrying the game, such as ESPN2 or Peacock. |
| `headline` | character | Short preview headline for the game, describing the matchup or a player to watch. |
| `odds_line` | character | First betting line shown for the game, a team abbreviation with its point spread or its American moneyline odds, such as FIU -6.5 or TB +143. |
| `over_under_line` | character | Second betting line shown for the game, either the over/under total, such as TOTAL 46.5, or a team's American moneyline odds, such as NYY -176. |
| `home_team` | character | Full name of the home team, such as Atlanta Braves. |
| `home_team_id` | character | Fox Sports identifier for the home team. |
| `home_score` | character | Points, runs or goals scored so far by the home team, null when the game has not started. |
| `home_record` | character | Home team's win-loss record, written as wins-losses, with overtime losses as a third number for NHL teams. |
| `away_team` | character | Full name of the away team, such as Cleveland Guardians. |
| `away_team_id` | character | Fox Sports identifier for the away team. |
| `away_score` | character | Points, runs or goals scored so far by the away team, null when the game has not started. |
| `away_record` | character | Away team's win-loss record, written as wins-losses, with overtime losses as a third number for NHL teams. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_trending_articles` / `foxApiTrendingArticles`

No returns table is published for this endpoint: these columns were written for parse_fox_list's output before it was ported to sdv-py's row builders (4.0.0) and no committed capture of this endpoint confirms them (tools/codegen/regen-capture-schemas.mjs)

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fox_api_trending_videos` / `foxApiTrendingVideos`

| col_name | type | description |
|---|---|---|
| `id` | character | Fox Sports unique identifier for the video, in UUID format. |
| `spark_id` | character | Fox Sports Spark identifier for the video, a UUID matching `id`. |
| `title` | character | Headline of the video, summarizing the play or topic it covers. |
| `description` | character | Short text summary of what the video shows. |
| `content_type` | character | Fox Sports content category label for the item, such as external_media_cloud. |
| `component_type` | character | Type of content component the item is, such as video. |
| `publication_date` | character | Date and time the video was published, in UTC as an ISO 8601 string ending in Z. |
| `last_published_date` | character | Date and time the video was most recently published, in UTC as an ISO 8601 string with a +00:00 offset. |
| `canonical_url` | character | Address of the video's watch page on foxsports.com, given without the https:// prefix. |
| `thumbnail_url` | character | URL of the video's thumbnail image, hosted on Fox's static media server. |
| `playback_url` | character | URL of the media used to play the video, hosted on a CloudFront address. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/fox.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
