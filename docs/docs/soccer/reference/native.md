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


# `sdv.soccer` — Native (non-ESPN) APIs

Beyond the ESPN surface, `sdv.soccer` also wraps the league's own live APIs. Same `{ parsed: true }` contract; each method is exposed under both snake_case and camelCase on `sdv.soccer`.

## Native API — UEFA

Flat (non-ESPN) wrappers for [UEFA](https://www.uefa.com). Host: `https://comp.uefa.com`. Each method is exposed under BOTH its snake_case name `uefa_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.soccer`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `uefa_competitions` / `uefaCompetitions` | `https://comp.uefa.com/v2/competitions` | — | `competition_ids` → `competitionIds` | `parse_uefa` | — |
| `uefa_livescore` / `uefaLivescore` | `https://match.uefa.com/v5/livescore` | — | — | `parse_uefa` | — |
| `uefa_matches` / `uefaMatches` | `https://match.uefa.com/v5/matches` | — | `competition_id` → `competitionId`, `season_year` → `seasonYear`, `limit`, `offset` | `parse_uefa` | — |
| `uefa_players` / `uefaPlayers` | `https://comp.uefa.com/v2/players` | — | `competition_id` → `competitionId`, `season_year` → `seasonYear`, `limit`, `offset` | `parse_uefa` | — |
| `uefa_standings` / `uefaStandings` | `https://standings.uefa.com/v1/standings` | — | `competition_id` → `competitionId`, `season_year` → `seasonYear` | `parse_uefa` | — |
| `uefa_team_statistics` / `uefaTeamStatistics` | `https://matchstats.uefa.com/v1/team-statistics/{match_id}` | `match_id`\* | — | `parse_uefa` | — |
| `uefa_teams` / `uefaTeams` | `https://comp.uefa.com/v2/teams` | — | `competition_id` → `competitionId`, `season_year` → `seasonYear`, `limit`, `offset` | `parse_uefa` | — |

### Returns — `uefa_competitions` / `uefaCompetitions`

| col_name | type | description |
|---|---|---|
| `age` | character | Age category of the competition (e.g. 'ADULT', 'U21'). |
| `code` | character | UEFA competition code (e.g. 'UCL', 'EURO', 'UECL'). |
| `id` | character | Provider identifier for the entity (Utf8 join key). |
| `region` | character | UEFA region of the competition (e.g. 'CONTINENTAL'). |
| `sex` | character | Sex category of the competition's participants (e.g. 'MALE'). |
| `sports_type` | character | Sport the competition is played in (e.g. 'FOOTBALL'). |
| `team_category` | character | Kind of team that competes in the competition (e.g. 'CLUB'). |
| `type` | character | Type discriminator for the record. |
| `images_full_logo` | character | URL of the competition's full-color logo image (SVG). |
| `meta_data_name` | character | Display name of the competition from the metadata node (e.g. 'UEFA Champions League'). |
| `translations_name_en` | character | Competition name in English (e.g. 'UEFA Champions League'). |
| `translations_name_fr` | character | Competition name in French. |
| `translations_name_de` | character | Competition name in German. |
| `translations_name_es` | character | Competition name in Spanish. |
| `translations_name_pt` | character | Competition name in Portuguese. |
| `translations_name_it` | character | Competition name in Italian. |
| `translations_name_ru` | character | Competition name in Russian (e.g. 'Лига чемпионов УЕФА'). |
| `translations_name_zh` | character | Competition name in Chinese (e.g. '欧洲冠军联赛'). |
| `translations_name_ar` | character | Competition name in Arabic (e.g. 'دوري أبطال أوروبا'). |
| `translations_prequalifying_name_en` | character | English name used for the competition's pre-qualifying stage. |
| `translations_prequalifying_name_fr` | character | French name used for the competition's pre-qualifying stage. |
| `translations_prequalifying_name_de` | character | German name used for the competition's pre-qualifying stage. |
| `translations_prequalifying_name_es` | character | Spanish name used for the competition's pre-qualifying stage. |
| `translations_prequalifying_name_pt` | character | Portuguese name used for the competition's pre-qualifying stage. |
| `translations_prequalifying_name_it` | character | Italian name used for the competition's pre-qualifying stage. |
| `translations_prequalifying_name_ru` | character | Russian name used for the competition's pre-qualifying stage. |
| `translations_prequalifying_name_zh` | character | Chinese name used for the competition's pre-qualifying stage. |
| `translations_prequalifying_name_ar` | character | Arabic name used for the competition's pre-qualifying stage. |
| `translations_qualifying_name_en` | character | English name used for the competition's qualifying stage. |
| `translations_qualifying_name_fr` | character | French name used for the competition's qualifying stage. |
| `translations_qualifying_name_de` | character | German name used for the competition's qualifying stage. |
| `translations_qualifying_name_es` | character | Spanish name used for the competition's qualifying stage. |
| `translations_qualifying_name_pt` | character | Portuguese name used for the competition's qualifying stage. |
| `translations_qualifying_name_it` | character | Italian name used for the competition's qualifying stage. |
| `translations_qualifying_name_ru` | character | Russian name used for the competition's qualifying stage. |
| `translations_qualifying_name_zh` | character | Chinese name used for the competition's qualifying stage. |
| `translations_qualifying_name_ar` | character | Arabic name used for the competition's qualifying stage. |
| `translations_tournament_name_en` | character | English name used for the competition's final tournament stage. |
| `translations_tournament_name_fr` | character | French name used for the competition's final tournament stage. |
| `translations_tournament_name_de` | character | German name used for the competition's final tournament stage. |
| `translations_tournament_name_es` | character | Spanish name used for the competition's final tournament stage. |
| `translations_tournament_name_pt` | character | Portuguese name used for the competition's final tournament stage. |
| `translations_tournament_name_it` | character | Italian name used for the competition's final tournament stage. |
| `translations_tournament_name_ru` | character | Russian name used for the competition's final tournament stage. |
| `translations_tournament_name_zh` | character | Chinese name used for the competition's final tournament stage. |
| `translations_tournament_name_ar` | character | Arabic name used for the competition's final tournament stage. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `uefa_livescore` / `uefaLivescore`

| col_name | type | description |
|---|---|---|
| `hash` | character | Provider-supplied hash string for the match's livescore record, e.g. "74435ff1eeaf91e06b98e573d3e9527c". |
| `id` | character | Provider identifier for the entity (Utf8 join key). |
| `lineup_status` | character | UEFA availability status of the match lineups (e.g., "NOT_AVAILABLE"). |
| `status` | character | UEFA match status (e.g. 'UPCOMING', 'LIVE', 'FINISHED'). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `uefa_matches` / `uefaMatches`

| col_name | type | description |
|---|---|---|
| `behind_closed_doors` | logical | Whether the match was played behind closed doors, without spectators. |
| `competition_phase` | character | Competition phase: TOURNAMENT (main draw) or QUALIFYING. |
| `full_time_at` | character | ISO-8601 UTC timestamp of when full time was recorded (e.g., "2026-05-30T19:00:24.003Z"). |
| `id` | character | Provider identifier for the entity (Utf8 join key). |
| `lineup_status` | character | Availability status code of the match lineups (e.g., "TACTICAL_AVAILABLE"). |
| `match_attendance` | integer | Reported spectator attendance for the match, as a head count. |
| `referees` | character | JSON-encoded list of the match's referees, with details such as image URLs for each. |
| `season_year` | character | Season year of the match as a string (e.g. '2026'). |
| `session_number` | integer |  |
| `status` | character | UEFA match status (e.g. 'UPCOMING', 'LIVE', 'FINISHED'). |
| `type` | character | Type discriminator for the record. |
| `away_team_association_id` | character | Identifier of the national football association the away team belongs to (e.g., "200039"). |
| `away_team_association_logo_url` | character | URL of the SVG logo of the away team's national association. |
| `away_team_big_logo_url` | character | URL of the away team's large 700x700 PNG logo. |
| `away_team_confederation_type` | character | Confederation of the away team's association (e.g., "UEFA"). |
| `away_team_country_code` | character | Away club: club: ISO country code. |
| `away_team_id` | character | Away club: club: provider identifier for the entity (Utf8 join key). |
| `away_team_id_provider` | character | Source system that issued the away team's identifier (e.g., "FAME"). |
| `away_team_international_name` | character | International name of the away team (e.g., "Arsenal"). |
| `away_team_is_place_holder` | logical | Whether the away team slot is a placeholder rather than a confirmed team. |
| `away_team_logo_url` | character | URL of the away team's small 70x70 PNG logo. |
| `away_team_medium_logo_url` | character | URL of the away team's medium 240x240 PNG logo. |
| `away_team_organization_id` | character | Provider organization identifier of the away team (e.g., "252280"). |
| `away_team_team_code` | character | Away team's three-letter UEFA code (e.g. 'PSG'); null when the team is not yet known. |
| `away_team_team_type_detail` | character | Detailed team-type code of the away team (e.g., "DOMESTIC_MEN_TEAM_A"). |
| `away_team_translations_country_name_en` | character | Away team's country name in English (e.g., "England"). |
| `away_team_translations_country_name_fr` | character | Away team's country name in French (e.g., "Angleterre"). |
| `away_team_translations_country_name_de` | character | Away team's country name in German (e.g., "England"). |
| `away_team_translations_country_name_es` | character | Away team's country name in Spanish (e.g., "Inglaterra"). |
| `away_team_translations_country_name_pt` | character | Away team's country name in Portuguese (e.g., "Inglaterra"). |
| `away_team_translations_country_name_it` | character | Away team's country name in Italian (e.g., "Inghilterra"). |
| `away_team_translations_country_name_ru` | character | Away team's country name in Russian (e.g., "Англия"). |
| `away_team_translations_country_name_zh` | character | Away team's country name in Chinese (e.g., "英格兰"). |
| `away_team_translations_country_name_ar` | character | Away team's country name in Arabic (e.g., "إنجلترا"). |
| `away_team_translations_display_name_en` | character | Away team's display name in English (e.g., "Arsenal"). |
| `away_team_translations_display_name_fr` | character | Away team's display name in French. |
| `away_team_translations_display_name_de` | character | Away team's display name in German. |
| `away_team_translations_display_name_es` | character | Away team's display name in Spanish. |
| `away_team_translations_display_name_pt` | character | Away team's display name in Portuguese. |
| `away_team_translations_display_name_it` | character | Away team's display name in Italian. |
| `away_team_translations_display_name_ru` | character | Away team's display name in Russian (e.g., "Арсенал"). |
| `away_team_translations_display_name_zh` | character | Away team's display name in Chinese (e.g., "阿森纳"). |
| `away_team_translations_display_name_ar` | character | Away team's display name in Arabic (e.g., "آرسنال"). |
| `away_team_translations_display_official_name_en` | character | Away team's official name in English (e.g., "Arsenal FC"). |
| `away_team_translations_display_official_name_fr` | character | Away team's official name in French. |
| `away_team_translations_display_official_name_de` | character | Away team's official name in German. |
| `away_team_translations_display_official_name_es` | character | Away team's official name in Spanish. |
| `away_team_translations_display_official_name_pt` | character | Away team's official name in Portuguese. |
| `away_team_translations_display_official_name_it` | character | Away team's official name in Italian. |
| `away_team_translations_display_official_name_ru` | character | Away team's official name in Russian. |
| `away_team_translations_display_official_name_zh` | character | Away team's official name in Chinese. |
| `away_team_translations_display_official_name_ar` | character | Away team's official name in Arabic. |
| `away_team_translations_display_team_code_en` | character | Away team's display code for English-language output (e.g., "ARS"). |
| `away_team_translations_display_team_code_fr` | character | Away team's display code for French-language output. |
| `away_team_translations_display_team_code_de` | character | Away team's display code for German-language output. |
| `away_team_translations_display_team_code_es` | character | Away team's display code for Spanish-language output. |
| `away_team_translations_display_team_code_pt` | character | Away team's display code for Portuguese-language output. |
| `away_team_translations_display_team_code_it` | character | Away team's display code for Italian-language output. |
| `away_team_translations_display_team_code_ru` | character | Away team's display code for Russian-language output. |
| `away_team_translations_display_team_code_zh` | character | Away team's display code for Chinese-language output. |
| `away_team_translations_display_team_code_ar` | character | Away team's display code for Arabic-language output. |
| `away_team_translations_short_name_en` | character | Away team's short name in English (e.g., "Arsenal"). |
| `away_team_translations_short_name_fr` | character | Away team's short name in French. |
| `away_team_translations_short_name_de` | character | Away team's short name in German. |
| `away_team_translations_short_name_es` | character | Away team's short name in Spanish. |
| `away_team_translations_short_name_pt` | character | Away team's short name in Portuguese. |
| `away_team_translations_short_name_it` | character | Away team's short name in Italian. |
| `away_team_translations_short_name_ru` | character | Away team's short name in Russian. |
| `away_team_translations_short_name_zh` | character | Away team's short name in Chinese. |
| `away_team_translations_short_name_ar` | character | Away team's short name in Arabic. |
| `away_team_type_is_national` | logical | Whether the away team is a national team rather than a club. |
| `away_team_type_team` | character | Team-type category of the away team (e.g., "DOMESTIC"). |
| `competition_age` | character | Age category of the competition (e.g., "ADULT"). |
| `competition_code` | character | Short code of the competition (e.g., "UCL"). |
| `competition_id` | character | Competition: provider identifier for the entity (Utf8 join key). |
| `competition_images_full_logo` | character | URL of the competition's full-color SVG logo. |
| `competition_meta_data_name` | character | Competition name as carried in its metadata (e.g., "UEFA Champions League"). |
| `competition_region` | character | Geographic scope of the competition (e.g., "CONTINENTAL"). |
| `competition_sex` | character | Gender category of the competition (e.g., "MALE"). |
| `competition_sports_type` | character | Sport the competition belongs to (e.g., "FOOTBALL"). |
| `competition_team_category` | character | Category of teams taking part in the competition (e.g., "CLUB"). |
| `competition_translations_name_en` | character | Competition name in English (e.g., "UEFA Champions League"). |
| `competition_translations_name_fr` | character | Competition name in French. |
| `competition_translations_name_de` | character | Competition name in German. |
| `competition_translations_name_es` | character | Competition name in Spanish. |
| `competition_translations_name_pt` | character | Competition name in Portuguese. |
| `competition_translations_name_it` | character | Competition name in Italian. |
| `competition_translations_name_ru` | character | Competition name in Russian (e.g., "Лига чемпионов УЕФА"). |
| `competition_translations_name_zh` | character | Competition name in Chinese (e.g., "欧洲冠军联赛"). |
| `competition_translations_name_ar` | character | Competition name in Arabic (e.g., "دوري أبطال أوروبا"). |
| `competition_translations_prequalifying_name_en` | character | Competition name used for its pre-qualifying stage, in English. |
| `competition_translations_prequalifying_name_fr` | character | Competition name used for its pre-qualifying stage, in French. |
| `competition_translations_prequalifying_name_de` | character | Competition name used for its pre-qualifying stage, in German. |
| `competition_translations_prequalifying_name_es` | character | Competition name used for its pre-qualifying stage, in Spanish. |
| `competition_translations_prequalifying_name_pt` | character | Competition name used for its pre-qualifying stage, in Portuguese. |
| `competition_translations_prequalifying_name_it` | character | Competition name used for its pre-qualifying stage, in Italian. |
| `competition_translations_prequalifying_name_ru` | character | Competition name used for its pre-qualifying stage, in Russian. |
| `competition_translations_prequalifying_name_zh` | character | Competition name used for its pre-qualifying stage, in Chinese. |
| `competition_translations_prequalifying_name_ar` | character | Competition name used for its pre-qualifying stage, in Arabic. |
| `competition_translations_qualifying_name_en` | character | Competition name used for its qualifying stage, in English. |
| `competition_translations_qualifying_name_fr` | character | Competition name used for its qualifying stage, in French. |
| `competition_translations_qualifying_name_de` | character | Competition name used for its qualifying stage, in German. |
| `competition_translations_qualifying_name_es` | character | Competition name used for its qualifying stage, in Spanish. |
| `competition_translations_qualifying_name_pt` | character | Competition name used for its qualifying stage, in Portuguese. |
| `competition_translations_qualifying_name_it` | character | Competition name used for its qualifying stage, in Italian. |
| `competition_translations_qualifying_name_ru` | character | Competition name used for its qualifying stage, in Russian. |
| `competition_translations_qualifying_name_zh` | character | Competition name used for its qualifying stage, in Chinese. |
| `competition_translations_qualifying_name_ar` | character | Competition name used for its qualifying stage, in Arabic. |
| `competition_translations_tournament_name_en` | character | Competition name used for its main tournament stage, in English. |
| `competition_translations_tournament_name_fr` | character | Competition name used for its main tournament stage, in French. |
| `competition_translations_tournament_name_de` | character | Competition name used for its main tournament stage, in German. |
| `competition_translations_tournament_name_es` | character | Competition name used for its main tournament stage, in Spanish. |
| `competition_translations_tournament_name_pt` | character | Competition name used for its main tournament stage, in Portuguese. |
| `competition_translations_tournament_name_it` | character | Competition name used for its main tournament stage, in Italian. |
| `competition_translations_tournament_name_ru` | character | Competition name used for its main tournament stage, in Russian. |
| `competition_translations_tournament_name_zh` | character | Competition name used for its main tournament stage, in Chinese. |
| `competition_translations_tournament_name_ar` | character | Competition name used for its main tournament stage, in Arabic. |
| `competition_type` | character | Competition: type discriminator for the record. |
| `home_team_association_id` | character | Identifier of the national football association the home team belongs to (e.g., "200043"). |
| `home_team_association_logo_url` | character | URL of the SVG logo of the home team's national association. |
| `home_team_big_logo_url` | character | URL of the home team's large 700x700 PNG logo. |
| `home_team_confederation_type` | character | Confederation of the home team's association (e.g., "UEFA"). |
| `home_team_country_code` | character | Home club: club: ISO country code. |
| `home_team_id` | character | Home club: club: provider identifier for the entity (Utf8 join key). |
| `home_team_id_provider` | character | Source system that issued the home team's identifier (e.g., "FAME"). |
| `home_team_international_name` | character | International name of the home team (e.g., "Paris"). |
| `home_team_is_place_holder` | logical | Whether the home team slot is a placeholder rather than a confirmed team. |
| `home_team_logo_url` | character | URL of the home team's small 70x70 PNG logo. |
| `home_team_medium_logo_url` | character | URL of the home team's medium 240x240 PNG logo. |
| `home_team_organization_id` | character | Provider organization identifier of the home team (e.g., "252747"). |
| `home_team_team_code` | character | Home team's three-letter UEFA code (e.g. 'ARS'); null when the team is not yet known. |
| `home_team_team_type_detail` | character | Detailed team-type code of the home team (e.g., "DOMESTIC_MEN_TEAM_A"). |
| `home_team_translations_country_name_en` | character | Home team's country name in English (e.g., "France"). |
| `home_team_translations_country_name_fr` | character | Home team's country name in French. |
| `home_team_translations_country_name_de` | character | Home team's country name in German (e.g., "Frankreich"). |
| `home_team_translations_country_name_es` | character | Home team's country name in Spanish (e.g., "Francia"). |
| `home_team_translations_country_name_pt` | character | Home team's country name in Portuguese (e.g., "França"). |
| `home_team_translations_country_name_it` | character | Home team's country name in Italian (e.g., "Francia"). |
| `home_team_translations_country_name_ru` | character | Home team's country name in Russian (e.g., "Франция"). |
| `home_team_translations_country_name_zh` | character | Home team's country name in Chinese (e.g., "法国"). |
| `home_team_translations_country_name_ar` | character | Home team's country name in Arabic (e.g., "فرنسا"). |
| `home_team_translations_display_name_en` | character | Home team's display name in English (e.g., "Paris"). |
| `home_team_translations_display_name_fr` | character | Home team's display name in French. |
| `home_team_translations_display_name_de` | character | Home team's display name in German. |
| `home_team_translations_display_name_es` | character | Home team's display name in Spanish. |
| `home_team_translations_display_name_pt` | character | Home team's display name in Portuguese. |
| `home_team_translations_display_name_it` | character | Home team's display name in Italian. |
| `home_team_translations_display_name_ru` | character | Home team's display name in Russian (e.g., "ПСЖ"). |
| `home_team_translations_display_name_zh` | character | Home team's display name in Chinese. |
| `home_team_translations_display_name_ar` | character | Home team's display name in Arabic. |
| `home_team_translations_display_official_name_en` | character | Home team's official name in English (e.g., "Paris Saint-Germain"). |
| `home_team_translations_display_official_name_fr` | character | Home team's official name in French. |
| `home_team_translations_display_official_name_de` | character | Home team's official name in German. |
| `home_team_translations_display_official_name_es` | character | Home team's official name in Spanish. |
| `home_team_translations_display_official_name_pt` | character | Home team's official name in Portuguese. |
| `home_team_translations_display_official_name_it` | character | Home team's official name in Italian. |
| `home_team_translations_display_official_name_ru` | character | Home team's official name in Russian (e.g., "Пари Сен-Жермен"). |
| `home_team_translations_display_official_name_zh` | character | Home team's official name in Chinese (e.g., "巴黎圣日耳曼"). |
| `home_team_translations_display_official_name_ar` | character | Home team's official name in Arabic (e.g., "باريس سان جيرمان"). |
| `home_team_translations_display_team_code_en` | character | Home team's display code in English (e.g., "PSG"). |
| `home_team_translations_display_team_code_fr` | character | Home team's display code in French (e.g., "PSG"). |
| `home_team_translations_display_team_code_de` | character | Home team's display code in German (e.g., "PSG"). |
| `home_team_translations_display_team_code_es` | character | Home team's display code in Spanish (e.g., "PSG"). |
| `home_team_translations_display_team_code_pt` | character | Home team's display code in Portuguese (e.g., "PSG"). |
| `home_team_translations_display_team_code_it` | character | Home team's display code in Italian (e.g., "PSG"). |
| `home_team_translations_display_team_code_ru` | character | Home team's display code in Russian (e.g., "PSG"). |
| `home_team_translations_display_team_code_zh` | character | Home team's display code in Chinese (e.g., "PSG"). |
| `home_team_translations_display_team_code_ar` | character | Home team's display code in Arabic (e.g., "PSG"). |
| `home_team_translations_short_name_en` | character | Home team's short name in English (e.g., "Paris"). |
| `home_team_translations_short_name_fr` | character | Home team's short name in French (e.g., "Paris"). |
| `home_team_translations_short_name_de` | character | Home team's short name in German (e.g., "Paris"). |
| `home_team_translations_short_name_es` | character | Home team's short name in Spanish (e.g., "Paris"). |
| `home_team_translations_short_name_pt` | character | Home team's short name in Portuguese (e.g., "Paris"). |
| `home_team_translations_short_name_it` | character | Home team's short name in Italian (e.g., "Paris"). |
| `home_team_translations_short_name_ru` | character | Home team's short name in Russian (e.g., "ПСЖ"). |
| `home_team_translations_short_name_zh` | character | Home team's short name as given for the Chinese locale (e.g., "Paris"). |
| `home_team_translations_short_name_ar` | character | Home team's short name in Arabic (e.g., "باريس"). |
| `home_team_type_is_national` | logical | Whether the home team is a national team rather than a club. |
| `home_team_type_team` | character | Home team category (e.g., "DOMESTIC" for a club side). |
| `kick_off_time_date` | character | Kick-off date of the match as a YYYY-MM-DD string (e.g., "2026-05-30"). |
| `kick_off_time_date_time` | character | Kick-off timestamp of the match as an ISO 8601 UTC string (e.g., "2026-05-30T16:00:00Z"). |
| `kick_off_time_utc_offset_in_hours` | integer | Local venue offset from UTC at kick-off, in hours (e.g., 2). |
| `matchday_competition_id` | character | Identifier of the competition the matchday belongs to (e.g., "1"). |
| `matchday_date_from` | character | Start of the matchday's date window as an ISO 8601 timestamp with offset (e.g., "2026-05-30T06:00:00+0000"). |
| `matchday_date_to` | character | End of the matchday's date window as an ISO 8601 timestamp with offset (e.g., "2026-05-30T21:59:59+0000"). |
| `matchday_format` | character | Match format applied on the matchday, i.e. how a draw is resolved (e.g., "EXTRA_TIME_WITH_PENALTIES"). |
| `matchday_id` | character | Provider identifier of the matchday (e.g., "36271"). |
| `matchday_long_name` | character | Full English label of the matchday (e.g., "Matchday 17"). |
| `matchday_name` | character | Abbreviated label of the matchday (e.g., "MD17"). |
| `matchday_phase` | character | Competition phase the matchday falls in (e.g., "TOURNAMENT"). |
| `matchday_round_id` | character | Identifier of the round the matchday belongs to (e.g., "2002115"). |
| `matchday_season_year` | character | Season year of the matchday as a string (e.g., "2026"). |
| `matchday_sequence_number` | character | Sequence number of the matchday, as a string (e.g., "1"). |
| `matchday_translations_long_name_en` | character | Full matchday label in English (e.g., "Matchday 17"). |
| `matchday_translations_long_name_fr` | character | Full matchday label in French (e.g., "Journée 17"). |
| `matchday_translations_long_name_de` | character | Full matchday label in German (e.g., "Spieltag 17"). |
| `matchday_translations_long_name_es` | character | Full matchday label in Spanish (e.g., "Jornada 17"). |
| `matchday_translations_long_name_pt` | character | Full matchday label in Portuguese (e.g., "Jornada 17"). |
| `matchday_translations_long_name_it` | character | Full matchday label in Italian (e.g., "Giornata 17"). |
| `matchday_translations_long_name_ru` | character | Full matchday label in Russian (e.g., "Тур 17"). |
| `matchday_translations_long_name_zh` | character | Full matchday label in Chinese (e.g., "比赛日 17"). |
| `matchday_translations_long_name_ar` | character | Full matchday label in Arabic (e.g., "الجولة 17"). |
| `matchday_translations_name_en` | character | Short matchday label in English (e.g., "MD 17"). |
| `matchday_translations_name_fr` | character | Short matchday label in French (e.g., "J 17"). |
| `matchday_translations_name_de` | character | Short matchday label in German (e.g., "ST 17"). |
| `matchday_translations_name_es` | character | Short matchday label in Spanish (e.g., "JOR 17"). |
| `matchday_translations_name_pt` | character | Short matchday label in Portuguese (e.g., "J 17"). |
| `matchday_translations_name_it` | character | Short matchday label in Italian (e.g., "G 17"). |
| `matchday_translations_name_ru` | character | Short matchday label in Russian (e.g., "Тур 17"). |
| `matchday_translations_name_zh` | character | Short matchday label in Chinese (e.g., "比赛日 17"). |
| `matchday_translations_name_ar` | character | Short matchday label as given for the Arabic locale (e.g., "MD 17"). |
| `matchday_type` | character | Type of the matchday (e.g., "FINAL"). |
| `player_events_penalty_scorers` | character |  |
| `player_events_scorers` | character | JSON-encoded list of the match's goalscoring events, each with an event id, a goal type such as SCORED and a phase. |
| `player_of_the_match_player_age` | character | Age of the player of the match, in years. |
| `player_of_the_match_player_birth_date` | character | Date of birth of the player of the match, in YYYY-MM-DD format. |
| `player_of_the_match_player_club_id` | character | UEFA identifier of the club the player of the match plays for, in the same id series as `away_team_id`. |
| `player_of_the_match_player_club_jersey_number` | character | Shirt number the player of the match wears for their club. |
| `player_of_the_match_player_club_shirt_name` | character | Name printed on the club shirt of the player of the match, such as VITINHA. |
| `player_of_the_match_player_country_code` | character | Three-letter country code of the player of the match, such as POR. |
| `player_of_the_match_player_detailed_field_position` | character | Detailed playing position code of the player of the match, with UNKNOWN when no specific position is given. |
| `player_of_the_match_player_field_position` | character | General playing position of the player of the match, such as MIDFIELDER or DEFENDER. |
| `player_of_the_match_player_gender` | character | Gender of the player of the match, such as MALE. |
| `player_of_the_match_player_id` | character | UEFA identifier of the player of the match. |
| `player_of_the_match_player_image_url` | character | URL of the 324x324 JPG image of the player of the match. |
| `player_of_the_match_player_international_name` | character | International name of the player of the match, such as Declan Rice. |
| `player_of_the_match_player_national_field_position` | character | General playing position of the player of the match for their national team, such as MIDFIELDER or DEFENDER. |
| `player_of_the_match_player_national_jersey_number` | character | Shirt number the player of the match wears for their national team. |
| `player_of_the_match_player_national_shirt_name` | character | Name printed on the national team shirt of the player of the match, such as Pacho. |
| `player_of_the_match_player_national_team_id` | character | UEFA identifier of the national team the player of the match plays for. |
| `player_of_the_match_player_translations_country_name_en` | character | Player of the match's country name in English, such as Ecuador. |
| `player_of_the_match_player_translations_country_name_fr` | character | Player of the match's country name in French, such as Équateur. |
| `player_of_the_match_player_translations_country_name_de` | character | Player of the match's country name in German, such as Ecuador. |
| `player_of_the_match_player_translations_country_name_es` | character | Player of the match's country name in Spanish, such as Inglaterra. |
| `player_of_the_match_player_translations_country_name_pt` | character | Player of the match's country name in Portuguese, such as Equador. |
| `player_of_the_match_player_translations_country_name_it` | character | Player of the match's country name in Italian, such as Portogallo. |
| `player_of_the_match_player_translations_country_name_ru` | character | Player of the match's country name in Russian, such as Португалия. |
| `player_of_the_match_player_translations_country_name_zh` | character | Player of the match's country name in Chinese, such as 葡萄牙. |
| `player_of_the_match_player_translations_country_name_ar` | character | Player of the match's country name in Arabic, such as البرتغال. |
| `player_of_the_match_player_translations_field_position_en` | character | Player of the match's playing position in English, such as Midfielder. |
| `player_of_the_match_player_translations_field_position_fr` | character | Player of the match's playing position in French, such as Milieu. |
| `player_of_the_match_player_translations_field_position_de` | character | Player of the match's playing position in German, such as Mittelfeldspieler. |
| `player_of_the_match_player_translations_field_position_es` | character | Player of the match's playing position in Spanish, such as Centrocampista. |
| `player_of_the_match_player_translations_field_position_pt` | character | Player of the match's playing position in Portuguese, such as Médio. |
| `player_of_the_match_player_translations_field_position_it` | character | Player of the match's playing position in Italian, such as Difensore. |
| `player_of_the_match_player_translations_field_position_ru` | character | Player of the match's playing position in Russian, such as Полузащитник. |
| `player_of_the_match_player_translations_field_position_zh` | character | Player of the match's playing position in Chinese, such as 中场球员. |
| `player_of_the_match_player_translations_field_position_ar` | character | Player of the match's playing position in Arabic, such as مدافع. |
| `player_of_the_match_player_translations_last_name_en` | character | Player of the match's last name in English, such as Rice. |
| `player_of_the_match_player_translations_last_name_fr` | character | Player of the match's last name in French, such as Pacho. |
| `player_of_the_match_player_translations_last_name_de` | character | Last name of the player of the match in German, such as Pacho. |
| `player_of_the_match_player_translations_last_name_es` | character | Last name of the player of the match in Spanish, such as Pacho. |
| `player_of_the_match_player_translations_last_name_pt` | character | Last name of the player of the match in Portuguese, such as Pacho. |
| `player_of_the_match_player_translations_last_name_it` | character | Last name of the player of the match in Italian, such as Pacho. |
| `player_of_the_match_player_translations_last_name_ru` | character | Last name of the player of the match in Russian, such as Райс. |
| `player_of_the_match_player_translations_last_name_zh` | character | Last name of the player of the match in Chinese, such as 赖斯. |
| `player_of_the_match_player_translations_last_name_ar` | character | Last name of the player of the match in Arabic, such as رايس. |
| `player_of_the_match_player_translations_name_en` | character | Name of the player of the match in English, such as Declan Rice. |
| `player_of_the_match_player_translations_name_fr` | character | Name of the player of the match in French, such as Declan Rice. |
| `player_of_the_match_player_translations_name_de` | character | Name of the player of the match in German, such as Declan Rice. |
| `player_of_the_match_player_translations_name_es` | character | Name of the player of the match in Spanish, such as Declan Rice. |
| `player_of_the_match_player_translations_name_pt` | character | Name of the player of the match in Portuguese, such as Declan Rice. |
| `player_of_the_match_player_translations_name_it` | character | Name of the player of the match in Italian, such as Declan Rice. |
| `player_of_the_match_player_translations_name_ru` | character | Name of the player of the match in Russian, such as Деклан Райс. |
| `player_of_the_match_player_translations_name_zh` | character | Name of the player of the match in Chinese, such as 德克兰·赖斯. |
| `player_of_the_match_player_translations_name_ar` | character | Name of the player of the match in Arabic, such as ديكلان رايس. |
| `player_of_the_match_player_translations_national_field_position_en` | character | National-team playing position of the player of the match in English, such as Midfielder. |
| `player_of_the_match_player_translations_national_field_position_fr` | character | National-team playing position of the player of the match in French, such as Milieu. |
| `player_of_the_match_player_translations_national_field_position_de` | character | National-team playing position of the player of the match in German, such as Mittelfeldspieler. |
| `player_of_the_match_player_translations_national_field_position_es` | character | National-team playing position of the player of the match in Spanish, such as Centrocampista. |
| `player_of_the_match_player_translations_national_field_position_pt` | character | Player of the match's national-team field position in Portuguese, such as Médio. |
| `player_of_the_match_player_translations_national_field_position_it` | character | Player of the match's national-team field position in Italian, such as Centrocampista. |
| `player_of_the_match_player_translations_national_field_position_ru` | character | Player of the match's national-team field position in Russian, such as Полузащитник. |
| `player_of_the_match_player_translations_national_field_position_zh` | character | Player of the match's national-team field position in Chinese, such as 中场球员. |
| `player_of_the_match_player_translations_national_field_position_ar` | character | Player of the match's national-team field position in Arabic, such as لاعب وسط. |
| `player_of_the_match_player_translations_short_name_en` | character | Player of the match's short name in English, such as Vitinha. |
| `player_of_the_match_player_translations_short_name_fr` | character | Player of the match's short name in French. |
| `player_of_the_match_player_translations_short_name_de` | character | Player of the match's short name in German. |
| `player_of_the_match_player_translations_short_name_es` | character | Player of the match's short name in Spanish. |
| `player_of_the_match_player_translations_short_name_pt` | character | Player of the match's short name in Portuguese. |
| `player_of_the_match_player_translations_short_name_it` | character | Player of the match's short name in Italian. |
| `player_of_the_match_player_translations_short_name_ru` | character | Player of the match's short name in Russian, such as Витинья. |
| `player_of_the_match_player_translations_short_name_zh` | character | Player of the match's short name in Chinese, such as 维蒂尼亚. |
| `player_of_the_match_player_translations_short_name_ar` | character | Player of the match's short name in Arabic, such as فيتينيا. |
| `player_of_the_match_team_id` | character | UEFA identifier of the team the player of the match played for, in the same format as `away_team_id`. |
| `round_active` | logical |  |
| `round_bench_gk_count` | integer |  |
| `round_bench_players_count` | integer |  |
| `round_bench_staff_count` | integer |  |
| `round_coefficient_winner_bonus` | numeric |  |
| `round_competition_id` | character | UEFA identifier of the competition the match's round belongs to. |
| `round_date_from` | character | Start of the round's date window, as an ISO-8601 timestamp with a UTC offset, such as 2026-05-30T06:00:00+0000. |
| `round_date_to` | character | End of the round's date window, as an ISO-8601 timestamp with a UTC offset, such as 2026-05-30T21:59:59+0000. |
| `round_field_players_count` | integer | Number of players each team fields at a time in the round's matches, goalkeeper included. |
| `round_group_count` | integer | Number of groups in the round, with each knockout tie counted as one group. |
| `round_id` | character | Composite id of the round. |
| `round_meta_data_name` | character | Name of the round in English, such as Semi-finals. |
| `round_meta_data_type` | character | Code for the round's stage in the competition, such as SEMIFINAL or FINAL. |
| `round_mode` | character | Code for the round's format, such as KNOCK_OUT or FINAL. |
| `round_mode_detail` | character | Detailed code for the round's format, giving the number of legs in a knockout tie, such as KNOCK_OUT_TWO_LEGS. |
| `round_order_in_competition` | integer | Position of the round in the competition's sequence of rounds, with later rounds numbered higher. |
| `round_phase` | character | Competition phase the round belongs to, such as TOURNAMENT (main draw). |
| `round_season_year` | character | Season year of the round as a string, such as 2026. |
| `round_secondary_type` | character | Secondary code classifying the round by broader stage, such as KNOCKOUT_PHASE for the semi-finals or FINALS for the final. |
| `round_stadium_name_type` | character | Code for which kind of stadium name applies to the round, such as OFFICIAL_NAME or SPECIAL_EVENTS_NAME. |
| `round_status` | character | Status code of the round, such as FINISHED. |
| `round_substitution_count` | integer | Number of substitutions each team is allowed per match in the round. |
| `round_team_count` | integer | Number of teams competing in the round. |
| `round_teams` | character | List of UEFA team identifiers attached to the round, whose length can differ from `round_team_count`. |
| `round_translations_abbreviation_en` | character | Abbreviated round name in English, such as SF for the semi-finals. |
| `round_translations_abbreviation_fr` | character | Abbreviated round name in French, such as DF for the semi-finals. |
| `round_translations_abbreviation_de` | character | Abbreviated name of the competition round in German, such as HF for the semi-finals. |
| `round_translations_abbreviation_es` | character | Abbreviated name of the competition round in Spanish, such as SF for the semi-finals. |
| `round_translations_abbreviation_pt` | character | Abbreviated name of the competition round in Portuguese, such as MF for the semi-finals. |
| `round_translations_abbreviation_it` | character | Abbreviated name of the competition round in Italian, such as SF for the semi-finals. |
| `round_translations_abbreviation_ru` | character | Abbreviated name of the competition round in Russian, such as 1/2 for the semi-finals. |
| `round_translations_abbreviation_zh` | character | Abbreviated name of the competition round for the Chinese locale, which can hold Latin-script text such as SF for the semi-finals. |
| `round_translations_abbreviation_ar` | character | Abbreviated name of the competition round for the Arabic locale, which can hold Latin-script text such as SF for the semi-finals. |
| `round_translations_name_en` | character | Name of the competition round in English, such as Semi-finals. |
| `round_translations_name_fr` | character | Name of the competition round in French, such as Demi-finales. |
| `round_translations_name_de` | character | Name of the competition round in German, such as Halbfinale. |
| `round_translations_name_es` | character | Name of the competition round in Spanish, such as Semifinales. |
| `round_translations_name_pt` | character | Name of the competition round in Portuguese, such as Meias-finais. |
| `round_translations_name_it` | character | Name of the competition round in Italian, such as Semifinali. |
| `round_translations_name_ru` | character | Name of the competition round in Russian, such as Полуфиналы. |
| `round_translations_name_zh` | character | Name of the competition round for the Chinese locale, which can hold English text such as Semi-finals. |
| `round_translations_name_ar` | character | Name of the competition round in Arabic, such as نصف النهائي. |
| `round_translations_short_name_en` | character | Short name of the competition round in English, such as Semi-finals. |
| `round_translations_short_name_fr` | character | Short name of the competition round in French, such as F for the final. |
| `round_translations_short_name_de` | character | Short name of the competition round in German, such as Halbfinale. |
| `round_translations_short_name_es` | character | Short name of the competition round in Spanish, such as Semifinales. |
| `round_translations_short_name_pt` | character | Short name of the competition round in Portuguese, such as Meias-finais. |
| `round_translations_short_name_it` | character | Short name of the competition round in Italian, such as Semifinali. |
| `round_translations_short_name_ru` | character | Short name of the competition round in Russian, such as 1/2 финала. |
| `round_translations_short_name_zh` | character | Short name of the competition round in Chinese, such as 半决赛, though some rounds carry a non-Chinese label such as Final. |
| `round_translations_short_name_ar` | character | Short name of the competition round in Arabic, such as نصف النهائي. |
| `score_penalty_away` | integer | Penalties the away team scored in the penalty shoot-out. |
| `score_penalty_home` | integer | Penalties the home team scored in the penalty shoot-out. |
| `score_regular_away` | integer | Goals credited to the away team in regular time. |
| `score_regular_home` | integer | Goals credited to the home team in regular time. |
| `score_total_away` | integer | Total goals credited to the away team in the match, excluding penalty shoot-out goals. |
| `score_total_home` | integer | Total goals credited to the home team in the match, excluding penalty shoot-out goals. |
| `stadium_address` | character | Stadium: street address of the stadium. |
| `stadium_capacity` | integer | Stadium: seating capacity of the stadium. |
| `stadium_city_country_code` | character | Three-letter code of the country where the stadium's city is located, such as HUN. |
| `stadium_city_id` | character | UEFA identifier of the city where the stadium is located. |
| `stadium_city_translations_name_en` | character | Name of the stadium's city in English, such as Munich. |
| `stadium_city_translations_name_fr` | character | Name of the stadium's city in French, such as Londres. |
| `stadium_city_translations_name_de` | character | Name of the stadium's city in German, such as München. |
| `stadium_city_translations_name_es` | character | Name of the stadium's city in Spanish, such as Múnich. |
| `stadium_city_translations_name_pt` | character | Name of the stadium's city in Portuguese, such as Munique. |
| `stadium_city_translations_name_it` | character | Name of the stadium's city in Italian, such as Monaco di Baviera. |
| `stadium_city_translations_name_ru` | character | Name of the stadium's city in Russian, such as Мюнхен. |
| `stadium_city_translations_name_zh` | character | Name in Chinese of the city where the stadium is located, such as 慕尼黑. |
| `stadium_city_translations_name_ar` | character | Name in Arabic of the city where the stadium is located, such as لندن. |
| `stadium_country_code` | character | Stadium: ISO country code. |
| `stadium_geolocation_latitude` | numeric | Latitude of the stadium in decimal degrees, such as 48.2187944. |
| `stadium_geolocation_longitude` | numeric | Longitude of the stadium in decimal degrees, with negative values west of Greenwich. |
| `stadium_id` | character | Stadium: provider identifier for the entity (Utf8 join key). |
| `stadium_images_medium_wide` | character | URL of the medium wide-format JPG image of the stadium. |
| `stadium_images_large_ultra_wide` | character | URL of the large ultra-wide JPG image of the stadium. |
| `stadium_opening_date` | character | Opening date of the stadium as a YYYY-MM-DD string, such as 2005-01-01. |
| `stadium_pitch_length` | integer | Length of the stadium's pitch in meters, such as 105. |
| `stadium_pitch_width` | integer | Width of the stadium's pitch in meters, such as 68. |
| `stadium_translations_media_name_en` | character | Media name of the stadium in English, such as Arsenal Stadium. |
| `stadium_translations_media_name_fr` | character | Media name of the stadium in French, such as Arsenal Stadium. |
| `stadium_translations_media_name_de` | character | Media name of the stadium in German, such as Fußball Arena München. |
| `stadium_translations_media_name_es` | character | Media name of the stadium in Spanish, such as Arsenal Stadium. |
| `stadium_translations_media_name_pt` | character | Media name of the stadium in Portuguese, such as Arsenal Stadium. |
| `stadium_translations_media_name_it` | character | Media name of the stadium in Italian, such as Arsenal Stadium. |
| `stadium_translations_media_name_ru` | character | Media name of the stadium in Russian, such as Арена Мюнхен. |
| `stadium_translations_media_name_zh` | character | Media name of the stadium in Chinese, though some names appear in Latin script, such as Arsenal Stadium. |
| `stadium_translations_media_name_ar` | character | Media name of the stadium in Arabic, such as استاد أرسنال. |
| `stadium_translations_name_en` | character | Name of the stadium in English, such as Arsenal Stadium. |
| `stadium_translations_name_fr` | character | Name of the stadium in French, such as Arsenal Stadium. |
| `stadium_translations_name_de` | character | Stadium name in German, such as Fußball Arena München. |
| `stadium_translations_name_es` | character | Stadium name in Spanish, such as Puskás Aréna. |
| `stadium_translations_name_pt` | character | Stadium name in Portuguese, such as Puskás Aréna. |
| `stadium_translations_name_it` | character | Stadium name in Italian, such as Puskás Aréna. |
| `stadium_translations_name_ru` | character | Stadium name in Russian, such as Пушкаш Арена. |
| `stadium_translations_name_zh` | character | Stadium name in Chinese, such as 普斯卡什竞技场; some values are in Latin script, such as Arsenal Stadium. |
| `stadium_translations_name_ar` | character | Stadium name in Arabic, such as بوشكاش أرينا. |
| `stadium_translations_official_name_en` | character | Official stadium name in English, such as Arsenal Stadium. |
| `stadium_translations_official_name_fr` | character | Official stadium name in French, such as Puskás Aréna. |
| `stadium_translations_official_name_de` | character | Official stadium name in German, such as Fußball Arena München. |
| `stadium_translations_official_name_es` | character | Official stadium name in Spanish, such as Puskás Aréna. |
| `stadium_translations_official_name_pt` | character | Official stadium name in Portuguese, such as Puskás Aréna. |
| `stadium_translations_official_name_it` | character | Official stadium name in Italian, such as Puskás Aréna. |
| `stadium_translations_official_name_ru` | character | Official stadium name in Russian, such as Пушкаш Арена. |
| `stadium_translations_official_name_zh` | character | Official stadium name in Chinese, such as 普斯卡什竞技场; some values are in Latin script, such as Arsenal Stadium. |
| `stadium_translations_official_name_ar` | character | Official stadium name in Arabic, such as بوشكاش أرينا. |
| `stadium_translations_special_events_name_en` | character | Stadium name used for special events, in English, such as Munich Football Arena. |
| `stadium_translations_special_events_name_fr` | character | Stadium name used for special events, French version, such as Munich Football Arena. |
| `stadium_translations_special_events_name_de` | character | Stadium name used for special events, German version, such as Munich Football Arena. |
| `stadium_translations_special_events_name_es` | character | Stadium name used for special events, Spanish version, such as Munich Football Arena. |
| `stadium_translations_special_events_name_pt` | character | Special-events name of the match stadium in Portuguese, which can differ from its sponsor name. |
| `stadium_translations_special_events_name_it` | character | Special-events name of the match stadium in Italian, which can differ from its sponsor name. |
| `stadium_translations_special_events_name_ru` | character | Special-events name of the match stadium in Russian, which can differ from its sponsor name. |
| `stadium_translations_special_events_name_zh` | character | Special-events name of the match stadium in Chinese, though some values are in Latin script. |
| `stadium_translations_special_events_name_ar` | character | Special-events name of the match stadium in Arabic, which can differ from its sponsor name. |
| `stadium_translations_sponsor_name_en` | character | Sponsor name of the match stadium in English, such as Allianz Arena. |
| `stadium_translations_sponsor_name_fr` | character | Sponsor name of the match stadium in French, such as Allianz Arena. |
| `stadium_translations_sponsor_name_de` | character | Sponsor name of the match stadium in German, such as Allianz Arena. |
| `stadium_translations_sponsor_name_es` | character | Sponsor name of the match stadium in Spanish, such as Allianz Arena. |
| `stadium_translations_sponsor_name_pt` | character | Sponsor name of the match stadium in Portuguese, such as Allianz Arena. |
| `stadium_translations_sponsor_name_it` | character | Sponsor name of the match stadium in Italian, such as Allianz Arena. |
| `stadium_translations_sponsor_name_ru` | character | Sponsor name of the match stadium in Russian, such as Allianz Арена. |
| `stadium_translations_sponsor_name_zh` | character | Sponsor name of the match stadium in Chinese, though some values are in Latin script. |
| `stadium_translations_sponsor_name_ar` | character | Sponsor name of the match stadium in Arabic, such as أليانز أرينا. |
| `winner_match_reason` | character | Code for how the match was decided, such as WIN_REGULAR or WIN_ON_PENALTIES, or DRAW when it had no winner. |
| `winner_match_team_association_id` | character | Provider identifier of the national association that the match-winning team belongs to (e.g., "200039"). |
| `winner_match_team_association_logo_url` | character | URL of the logo of the match-winning team's national association. |
| `winner_match_team_big_logo_url` | character | URL of the match-winning team's large (700x700) logo. |
| `winner_match_team_confederation_type` | character | Confederation of the match-winning team (e.g., "UEFA"). |
| `winner_match_team_country_code` | character | Three-letter country code of the match-winning team (e.g., "ENG"). |
| `winner_match_team_id` | character | Provider identifier of the team that won the match, stored as text. |
| `winner_match_team_id_provider` | character | Source system of the match-winning team's identifier (e.g., "FAME"). |
| `winner_match_team_international_name` | character | International name of the match-winning team (e.g., "Arsenal"). |
| `winner_match_team_is_place_holder` | logical | Whether the match-winning team node is a placeholder rather than a confirmed team. |
| `winner_match_team_logo_url` | character | URL of the match-winning team's small (70x70) logo. |
| `winner_match_team_medium_logo_url` | character | URL of the match-winning team's medium (240x240) logo. |
| `winner_match_team_organization_id` | character | Provider organization identifier of the match-winning team. |
| `winner_match_team_team_code` | character | Three-letter code of the match-winning team (e.g., "ARS"). |
| `winner_match_team_team_type_detail` | character | Detailed team-type category of the match-winning team (e.g., "DOMESTIC_MEN_TEAM_A"). |
| `winner_match_team_translations_country_name_en` | character | English name of the match-winning team's country. |
| `winner_match_team_translations_country_name_fr` | character | French name of the match-winning team's country. |
| `winner_match_team_translations_country_name_de` | character | German name of the match-winning team's country. |
| `winner_match_team_translations_country_name_es` | character | Spanish name of the match-winning team's country. |
| `winner_match_team_translations_country_name_pt` | character | Portuguese name of the match-winning team's country. |
| `winner_match_team_translations_country_name_it` | character | Italian name of the match-winning team's country. |
| `winner_match_team_translations_country_name_ru` | character | Russian name of the match-winning team's country. |
| `winner_match_team_translations_country_name_zh` | character | Chinese name of the match-winning team's country. |
| `winner_match_team_translations_country_name_ar` | character | Arabic name of the match-winning team's country. |
| `winner_match_team_translations_display_name_en` | character | English display name of the match-winning team. |
| `winner_match_team_translations_display_name_fr` | character | French display name of the match-winning team. |
| `winner_match_team_translations_display_name_de` | character | German display name of the match-winning team. |
| `winner_match_team_translations_display_name_es` | character | Spanish display name of the match-winning team. |
| `winner_match_team_translations_display_name_pt` | character | Portuguese display name of the match-winning team. |
| `winner_match_team_translations_display_name_it` | character | Italian display name of the match-winning team. |
| `winner_match_team_translations_display_name_ru` | character | Russian display name of the match-winning team. |
| `winner_match_team_translations_display_name_zh` | character | Chinese display name of the match-winning team. |
| `winner_match_team_translations_display_name_ar` | character | Arabic display name of the match-winning team. |
| `winner_match_team_translations_display_official_name_en` | character | Official name of the match-winning team in English, such as Arsenal FC; null when the match was drawn. |
| `winner_match_team_translations_display_official_name_fr` | character | Official name of the match-winning team in French, such as Arsenal FC; null when the match was drawn. |
| `winner_match_team_translations_display_official_name_de` | character | Official name of the match-winning team in German, such as Arsenal FC; null when the match was drawn. |
| `winner_match_team_translations_display_official_name_es` | character | Official name of the match-winning team in Spanish, such as Arsenal FC; null when the match was drawn. |
| `winner_match_team_translations_display_official_name_pt` | character | Official name of the match-winning team in Portuguese, such as Arsenal FC; null when the match was drawn. |
| `winner_match_team_translations_display_official_name_it` | character | Official name of the match-winning team in Italian, such as Paris Saint-Germain. |
| `winner_match_team_translations_display_official_name_ru` | character | Official name of the match-winning team in Russian, such as Пари Сен-Жермен. |
| `winner_match_team_translations_display_official_name_zh` | character | Official name of the match-winning team in Chinese, such as 巴黎圣日耳曼. |
| `winner_match_team_translations_display_official_name_ar` | character | Official name of the match-winning team in Arabic, such as باريس سان جيرمان. |
| `winner_match_team_translations_display_team_code_en` | character | Three-letter display code of the match-winning team for English, such as PSG. |
| `winner_match_team_translations_display_team_code_fr` | character | Three-letter display code of the match-winning team for French, such as PSG. |
| `winner_match_team_translations_display_team_code_de` | character | Three-letter display code of the match-winning team for German, such as PSG. |
| `winner_match_team_translations_display_team_code_es` | character | Three-letter display code of the match-winning team for Spanish, such as PSG. |
| `winner_match_team_translations_display_team_code_pt` | character | Three-letter display code of the match-winning team for Portuguese, such as PSG. |
| `winner_match_team_translations_display_team_code_it` | character | Three-letter display code of the match-winning team for Italian, such as PSG. |
| `winner_match_team_translations_display_team_code_ru` | character | Three-letter display code of the match-winning team for Russian, in Latin letters, such as PSG. |
| `winner_match_team_translations_display_team_code_zh` | character | Three-letter display code of the match-winning team for Chinese, in Latin letters, such as PSG. |
| `winner_match_team_translations_display_team_code_ar` | character | Three-letter display code of the match-winning team for Arabic, in Latin letters, such as PSG. |
| `winner_match_team_translations_short_name_en` | character | Short name of the match-winning team in English, such as Paris. |
| `winner_match_team_translations_short_name_fr` | character | Short name of the match-winning team in French, such as Paris. |
| `winner_match_team_translations_short_name_de` | character | Short name of the match-winning team in German, such as Paris. |
| `winner_match_team_translations_short_name_es` | character | Short name of the match-winning team in Spanish, such as Paris. |
| `winner_match_team_translations_short_name_pt` | character | Short name of the match-winning team in Portuguese, such as Paris. |
| `winner_match_team_translations_short_name_it` | character | Short name of the match-winning team in Italian, such as Paris. |
| `winner_match_team_translations_short_name_ru` | character | Short name of the match-winning team in Russian, such as ПСЖ. |
| `winner_match_team_translations_short_name_zh` | character | Short name of the match-winning team in the provider's Chinese translation, which can be in Latin script, such as Arsenal. |
| `winner_match_team_translations_short_name_ar` | character | Short name of the match-winning team in Arabic, such as باريس. |
| `winner_match_team_type_is_national` | logical | True when the match-winning team is a national team rather than a club. |
| `winner_match_team_type_team` | character | Team type of the match-winning team, such as DOMESTIC for a club side. |
| `winner_match_translations_reason_text_ru` | character | Russian text saying which team won the match and how, such as ПСЖ побеждает по пенальти. |
| `winner_match_translations_reason_text_de` | character | German text saying which team won the match and how, such as Paris gewinnt im Elfmeterschießen. |
| `winner_match_translations_reason_text_pt` | character | Portuguese text saying which team won the match and how, such as Paris vence nos penalties. |
| `winner_match_translations_reason_text_es` | character | Spanish text saying which team won the match and how, such as Paris gana en los penaltis. |
| `winner_match_translations_reason_text_it` | character | Italian text saying which team won the match and how, such as Paris vince ai rigori. |
| `winner_match_translations_reason_text_en` | character | English text saying which team won the match and how, such as Paris win on penalties. |
| `winner_match_translations_reason_text_zh` | character | Chinese text saying which team won the match and how, such as 巴黎圣日耳曼 点球大战取胜. |
| `winner_match_translations_reason_text_ar` | character | Arabic text saying which team won the match and how, such as فاز باريس بركلات الترجيح. |
| `winner_match_translations_reason_text_fr` | character | French text saying which team won the match and how, such as Paris: victoire aux tirs au but. |
| `winner_match_translations_reason_text_abbr_ru` | character | Russian text for the abbreviated version of how the match was won, which can match the full text, such as ПСЖ побеждает по пенальти. |
| `winner_match_translations_reason_text_abbr_de` | character | Abbreviated German text saying which team won the match and how, such as Paris i.E. for a win on penalties. |
| `winner_match_translations_reason_text_abbr_pt` | character | Abbreviated Portuguese text saying which team won the match and how, such as Paris ap for a win on penalties. |
| `winner_match_translations_reason_text_abbr_es` | character | Abbreviated Spanish text saying which team won the match and how, such as Paris gana en penaltis. |
| `winner_match_translations_reason_text_abbr_it` | character | Abbreviated Italian text saying which team won the match and how, such as Paris dcr for a win on penalties. |
| `winner_match_translations_reason_text_abbr_en` | character | Abbreviated English text saying which team won the match and how, such as Paris ap for a win on penalties. |
| `winner_match_translations_reason_text_abbr_zh` | character | Abbreviated Chinese text saying which team won the match and how, such as 巴黎圣日耳曼 ap for a win on penalties. |
| `winner_match_translations_reason_text_abbr_ar` | character | Abbreviated Arabic text stating how the match winner was decided or that the team advanced, such as تأهل باريس. |
| `winner_match_translations_reason_text_abbr_fr` | character | Abbreviated French text naming the match winner and how the win was decided, such as Paris: victoire aux t.a.b. |
| `related_matches` | character | JSON-style list of match records related to this match, each with nested details such as `awayTeam`. |
| `condition_humidity` | integer | Humidity recorded in the match conditions, as a whole number such as 86. |
| `condition_pitch_condition` | character | Provider code for the condition of the pitch for the match, such as EXCELLENT. |
| `condition_temperature` | integer | Temperature recorded in the match conditions, as a whole number such as 11. |
| `condition_translations_pitch_condition_name_en` | character | Pitch condition in English, such as excellent. |
| `condition_translations_pitch_condition_name_fr` | character | Pitch condition in French, such as impeccable. |
| `condition_translations_pitch_condition_name_de` | character | Pitch condition in German, such as exzellent. |
| `condition_translations_pitch_condition_name_es` | character | Pitch condition in Spanish, such as excelente. |
| `condition_translations_pitch_condition_name_pt` | character | Pitch condition in Portuguese, such as excelente. |
| `condition_translations_pitch_condition_name_it` | character | Pitch condition in Italian, such as eccellente. |
| `condition_translations_pitch_condition_name_ru` | character | Pitch condition in Russian, such as превосходное. |
| `condition_translations_pitch_condition_name_zh` | character | Pitch condition in Chinese, such as 非常好. |
| `condition_translations_pitch_condition_name_ar` | character | Pitch condition in Arabic, such as ممتاز. |
| `condition_translations_weather_condition_name_en` | character | Weather condition for the match in English, such as Partly cloudy night. |
| `condition_translations_weather_condition_name_fr` | character | Weather condition for the match in French, such as ciel nuageux. |
| `condition_translations_weather_condition_name_de` | character | Weather condition for the match in German, such as bewölkter Abend. |
| `condition_translations_weather_condition_name_es` | character | Weather condition for the match in Spanish, such as Noche nublada. |
| `condition_translations_weather_condition_name_pt` | character | Weather condition for the match in Portuguese, such as Noite nublada. |
| `condition_translations_weather_condition_name_it` | character | Weather condition for the match in Italian, such as Serata parzialmente nuvolosa. |
| `condition_translations_weather_condition_name_ru` | character | Weather condition for the match in Russian, such as Частично облачный вечер. |
| `condition_translations_weather_condition_name_zh` | character | Weather condition for the match in Chinese, such as 部分多云夜晚. |
| `condition_translations_weather_condition_name_ar` | character | Weather condition for the match in Arabic, such as ليلة غائمة جزئياً. |
| `condition_weather_condition` | character | Weather condition code for the match, such as PARTLY_CLOUDY_NIGHT. |
| `condition_wind_speed` | integer | Wind speed for the match as a whole number, in a unit the provider does not state. |
| `leg_date_time_from` | character | ISO-8601 UTC timestamp of the start of the date window for the leg the match belongs to, such as 2026-05-05T06:00:00Z. |
| `leg_date_time_to` | character | ISO-8601 UTC timestamp of the end of the date window for the leg the match belongs to, such as 2026-05-06T21:59:59Z. |
| `leg_number` | integer | Ordinal of this leg within a multi-leg tie, counting from 1. |
| `leg_translations_name_en` | character | Name in English of the leg of the tie the match belongs to, such as 2nd leg. |
| `leg_translations_name_fr` | character | Name in French of the leg of the tie the match belongs to, such as retour. |
| `leg_translations_name_de` | character | Name in German of the leg of the tie the match belongs to, such as Rückspiel. |
| `leg_translations_name_es` | character | Name in Spanish of the leg of the tie the match belongs to, such as Partido de vuelta. |
| `leg_translations_name_pt` | character | Name in Portuguese of the leg of the tie the match belongs to, such as 2ª mão. |
| `leg_translations_name_it` | character | Name in Italian of the leg of the tie the match belongs to, such as ritorno. |
| `leg_translations_name_ru` | character | Name in Russian of the leg of the tie the match belongs to, such as 2-й матч. |
| `leg_translations_name_zh` | character | Name in Chinese of the leg of the tie the match belongs to, such as 次回合. |
| `leg_translations_name_ar` | character | Name in Arabic of the leg of the tie the match belongs to, such as الإياب. |
| `player_of_the_match_player_translations_first_name_en` | character | First name in English of the player of the match, such as Declan. |
| `player_of_the_match_player_translations_first_name_fr` | character | First name in French of the player of the match, such as Declan. |
| `player_of_the_match_player_translations_first_name_de` | character | First name in German of the player of the match, such as Declan. |
| `player_of_the_match_player_translations_first_name_es` | character | Player of the match's first name in Spanish. |
| `player_of_the_match_player_translations_first_name_pt` | character | Player of the match's first name in Portuguese. |
| `player_of_the_match_player_translations_first_name_it` | character | Player of the match's first name in Italian. |
| `player_of_the_match_player_translations_first_name_ru` | character | Player of the match's first name in Russian, such as Виллиан. |
| `player_of_the_match_player_translations_first_name_zh` | character | Player of the match's first name in Chinese, such as 威廉. |
| `player_of_the_match_player_translations_first_name_ar` | character | Player of the match's first name in Arabic, such as ويليام. |
| `score_aggregate_away` | integer | Aggregate goals across the two-legged tie for the team playing away in this match. |
| `score_aggregate_home` | integer | Aggregate goals across the two-legged tie for the team playing at home in this match. |
| `winner_aggregate_reason` | character | Reason code for how the winner of the two-legged tie was decided, such as WIN_ON_AGGREGATE. |
| `winner_aggregate_team_association_id` | character | Provider identifier of the national association of the team that won the tie on aggregate (e.g., "200039"). |
| `winner_aggregate_team_association_logo_url` | character | URL of the national-association logo (SVG) of the team that won the tie on aggregate. |
| `winner_aggregate_team_big_logo_url` | character | URL of the large (700x700 PNG) crest of the team that won the tie on aggregate. |
| `winner_aggregate_team_confederation_type` | character | Continental confederation of the team that won the tie on aggregate (e.g., "UEFA"). |
| `winner_aggregate_team_country_code` | character | Three-letter country code of the team that won the tie on aggregate (e.g., "ENG"). |
| `winner_aggregate_team_id` | character | Provider identifier of the team that won the tie on aggregate, stored as text. |
| `winner_aggregate_team_id_provider` | character | Source system that issued the id of the team that won the tie on aggregate (e.g., "FAME"). |
| `winner_aggregate_team_international_name` | character | International name of the team that won the tie on aggregate (e.g., "Arsenal"). |
| `winner_aggregate_team_is_place_holder` | logical | Whether the aggregate-winner team entry is a placeholder rather than a confirmed team. |
| `winner_aggregate_team_logo_url` | character | URL of the small (70x70 PNG) crest of the team that won the tie on aggregate. |
| `winner_aggregate_team_medium_logo_url` | character | URL of the medium (240x240 PNG) crest of the team that won the tie on aggregate. |
| `winner_aggregate_team_organization_id` | character | Provider organization identifier of the team that won the tie on aggregate (e.g., "252280"). |
| `winner_aggregate_team_team_code` | character | Three-letter code of the team that won the tie on aggregate (e.g., "ARS"). |
| `winner_aggregate_team_team_type_detail` | character | Detailed team type of the team that won the tie on aggregate (e.g., "DOMESTIC_MEN_TEAM_A"). |
| `winner_aggregate_team_translations_country_name_en` | character | English country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_country_name_fr` | character | French country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_country_name_de` | character | German country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_country_name_es` | character | Spanish country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_country_name_pt` | character | Portuguese country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_country_name_it` | character | Italian country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_country_name_ru` | character | Russian country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_country_name_zh` | character | Chinese country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_country_name_ar` | character | Arabic country name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_en` | character | English display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_fr` | character | French display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_de` | character | German display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_es` | character | Spanish display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_pt` | character | Portuguese display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_it` | character | Italian display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_ru` | character | Russian display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_zh` | character | Chinese display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_name_ar` | character | Arabic display name of the team that won the tie on aggregate. |
| `winner_aggregate_team_translations_display_official_name_en` | character | Official name in English of the team that won the two-legged tie on aggregate, such as Paris Saint-Germain. |
| `winner_aggregate_team_translations_display_official_name_fr` | character | Official name in French of the team that won the two-legged tie on aggregate. |
| `winner_aggregate_team_translations_display_official_name_de` | character | Official name in German of the team that won the two-legged tie on aggregate. |
| `winner_aggregate_team_translations_display_official_name_es` | character | Official name in Spanish of the team that won the two-legged tie on aggregate. |
| `winner_aggregate_team_translations_display_official_name_pt` | character | Official name in Portuguese of the team that won the two-legged tie on aggregate. |
| `winner_aggregate_team_translations_display_official_name_it` | character | Official name in Italian of the team that won the two-legged tie on aggregate. |
| `winner_aggregate_team_translations_display_official_name_ru` | character | Official name in Russian of the team that won the two-legged tie on aggregate, such as Пари Сен-Жермен. |
| `winner_aggregate_team_translations_display_official_name_zh` | character | Official name in Chinese of the team that won the two-legged tie on aggregate, such as 巴黎圣日耳曼. |
| `winner_aggregate_team_translations_display_official_name_ar` | character | Official name in Arabic of the team that won the two-legged tie on aggregate, such as باريس سان جيرمان. |
| `winner_aggregate_team_translations_display_team_code_en` | character | Three-letter display code in English of the team that won the two-legged tie on aggregate, such as PSG. |
| `winner_aggregate_team_translations_display_team_code_fr` | character | Three-letter display code in French of the team that won the two-legged tie on aggregate, such as PSG. |
| `winner_aggregate_team_translations_display_team_code_de` | character | German-language display code of the team that won on aggregate, such as PSG. |
| `winner_aggregate_team_translations_display_team_code_es` | character | Spanish-language display code of the team that won on aggregate, such as PSG. |
| `winner_aggregate_team_translations_display_team_code_pt` | character | Portuguese-language display code of the team that won on aggregate, such as PSG. |
| `winner_aggregate_team_translations_display_team_code_it` | character | Italian-language display code of the team that won on aggregate, such as PSG. |
| `winner_aggregate_team_translations_display_team_code_ru` | character | Russian-language display code of the team that won on aggregate, such as PSG. |
| `winner_aggregate_team_translations_display_team_code_zh` | character | Chinese-language display code of the team that won on aggregate, such as PSG. |
| `winner_aggregate_team_translations_display_team_code_ar` | character | Arabic-language display code of the team that won on aggregate, such as PSG. |
| `winner_aggregate_team_translations_short_name_en` | character | Short name in English of the team that won on aggregate, such as Paris. |
| `winner_aggregate_team_translations_short_name_fr` | character | Short name in French of the team that won on aggregate, such as Paris. |
| `winner_aggregate_team_translations_short_name_de` | character | Short name in German of the team that won on aggregate, such as Paris. |
| `winner_aggregate_team_translations_short_name_es` | character | Short name in Spanish of the team that won on aggregate, such as Paris. |
| `winner_aggregate_team_translations_short_name_pt` | character | Short name in Portuguese of the team that won on aggregate, such as Paris. |
| `winner_aggregate_team_translations_short_name_it` | character | Short name in Italian of the team that won on aggregate, such as Paris. |
| `winner_aggregate_team_translations_short_name_ru` | character | Short name in Russian of the team that won on aggregate, such as ПСЖ. |
| `winner_aggregate_team_translations_short_name_zh` | character | Short name for Chinese-language display of the team that won on aggregate, which can be in Latin script, such as Paris. |
| `winner_aggregate_team_translations_short_name_ar` | character | Short name in Arabic of the team that won on aggregate, such as باريس. |
| `winner_aggregate_team_type_is_national` | logical | True when the team that won on aggregate is a national team rather than a club. |
| `winner_aggregate_team_type_team` | character | Team-type code of the team that won on aggregate, such as DOMESTIC for a club side. |
| `winner_aggregate_translations_reason_text_abbr_ru` | character | Abbreviated Russian text stating which team won on aggregate, such as ПСЖ побеждает. |
| `winner_aggregate_translations_reason_text_abbr_de` | character | Abbreviated German text stating which team won on aggregate, such as Paris gewinnt. |
| `winner_aggregate_translations_reason_text_abbr_pt` | character | Abbreviated Portuguese text naming the team that won the tie on aggregate, such as `Paris vence`. |
| `winner_aggregate_translations_reason_text_abbr_es` | character | Abbreviated Spanish text naming the team that won the tie on aggregate, such as `Gana Paris`. |
| `winner_aggregate_translations_reason_text_abbr_it` | character | Abbreviated Italian text naming the team that won the tie on aggregate, such as `Paris vince`. |
| `winner_aggregate_translations_reason_text_abbr_en` | character | Abbreviated English text naming the team that won the tie on aggregate, such as `Paris win`. |
| `winner_aggregate_translations_reason_text_abbr_zh` | character | Abbreviated Chinese text naming the team that won the tie on aggregate, such as `阿森纳 总比分取胜`. |
| `winner_aggregate_translations_reason_text_abbr_ar` | character | Abbreviated Arabic text naming the team that won the tie on aggregate, such as `فاز باريس بمجموع المباراتين`. |
| `winner_aggregate_translations_reason_text_abbr_fr` | character | Abbreviated French text naming the team that won the tie on aggregate, such as `Paris: vainqueur`. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `uefa_players` / `uefaPlayers`

| col_name | type | description |
|---|---|---|
| `age` | character | Player's age in years at capture (string), where the source lists it. |
| `birth_date` | character | Player's date of birth (YYYY-MM-DD), where the source lists it. |
| `club_jersey_number` | character | Player's shirt number at his club, as a string (e.g., "4"). |
| `club_shirt_name` | character | Name printed on the player's club shirt; empty string when the source does not set one. |
| `country_code` | character | ISO country code. |
| `detailed_field_position` | character | Finer-grained playing position code for the player; "UNKNOWN" when the source does not assign one. |
| `gender` | character | Player's gender as the source lists it (e.g. 'MALE'). |
| `height` | integer | Player's height as the source encodes it (PFF uses feet and inches without a separator, 602 = 6'02"; others use inches or centimeters). |
| `id` | character | Provider identifier for the entity (Utf8 join key). |
| `image_url` | character | URL of the player's headshot on the source CDN. |
| `international_name` | character | Player's display name in international (Latin-script) form (e.g., "Atli Gregersen"). |
| `national_jersey_number` | character | Player's shirt number for his national team, as a string. |
| `national_shirt_name` | character | Name printed on the player's national-team shirt; empty string when the source does not set one. |
| `national_team_id` | character | Provider identifier of the player's national team, stored as text. |
| `weight` | integer | Player's weight as the source lists it (pounds for US sources). |
| `translations_country_name_en` | character | Name of the player's country in English. |
| `translations_country_name_fr` | character | Name of the player's country in French. |
| `translations_country_name_de` | character | Name of the player's country in German. |
| `translations_country_name_es` | character | Name of the player's country in Spanish. |
| `translations_country_name_pt` | character | Name of the player's country in Portuguese. |
| `translations_country_name_it` | character | Name of the player's country in Italian. |
| `translations_country_name_ru` | character | Name of the player's country in Russian (Cyrillic script). |
| `translations_country_name_zh` | character | Name of the player's country in Chinese characters. |
| `translations_country_name_ar` | character | Name of the player's country in Arabic script. |
| `translations_first_name_en` | character | Player's first name as rendered in English. |
| `translations_first_name_fr` | character | Player's first name as rendered in French. |
| `translations_first_name_de` | character | Player's first name as rendered in German. |
| `translations_first_name_es` | character | Player's first name as rendered in Spanish. |
| `translations_first_name_pt` | character | Player's first name as rendered in Portuguese. |
| `translations_first_name_it` | character | Player's first name as rendered in Italian. |
| `translations_first_name_ru` | character | Player's first name transliterated into Russian (Cyrillic script). |
| `translations_first_name_zh` | character | Player's first name transliterated into Chinese characters. |
| `translations_first_name_ar` | character | Player's first name as rendered for the Arabic locale; it may stay in Latin script. |
| `translations_last_name_en` | character | Player's last name as rendered in English. |
| `translations_last_name_fr` | character | Player's last name as rendered in French. |
| `translations_last_name_de` | character | Player's last name as rendered in German. |
| `translations_last_name_es` | character | Player's last name as rendered in Spanish. |
| `translations_last_name_pt` | character | Player's last name as rendered in Portuguese. |
| `translations_last_name_it` | character | Player's last name as rendered in Italian. |
| `translations_last_name_ru` | character | Player's last name transliterated into Russian (Cyrillic script). |
| `translations_last_name_zh` | character | Player's last name transliterated into Chinese characters. |
| `translations_last_name_ar` | character | Player's last name as rendered for the Arabic locale; it may stay in Latin script. |
| `translations_name_en` | character | Player's full name as rendered in English. |
| `translations_name_fr` | character | Player's full name as rendered in French. |
| `translations_name_de` | character | Player's full name as rendered in German. |
| `translations_name_es` | character | Player's full name as rendered in Spanish. |
| `translations_name_pt` | character | Player's full name as rendered in Portuguese. |
| `translations_name_it` | character | Player's full name as rendered in Italian. |
| `translations_name_ru` | character | Player's full name transliterated into Russian (Cyrillic script). |
| `translations_name_zh` | character | Player's full name transliterated into Chinese characters. |
| `translations_name_ar` | character | Player's full name as rendered for the Arabic locale; it may stay in Latin script. |
| `translations_short_name_en` | character | Player's abbreviated name in English, usually first initial plus last name. |
| `translations_short_name_fr` | character | Player's abbreviated name in French, usually first initial plus last name. |
| `translations_short_name_de` | character | Player's abbreviated name in German, usually first initial plus last name. |
| `translations_short_name_es` | character | Player's abbreviated name in Spanish, usually first initial plus last name. |
| `translations_short_name_pt` | character | Player's abbreviated name in Portuguese, usually first initial plus last name. |
| `translations_short_name_it` | character | Player's abbreviated name in Italian, usually first initial plus last name. |
| `translations_short_name_ru` | character | Player's abbreviated name in Russian (Cyrillic script), usually first initial plus last name. |
| `translations_short_name_zh` | character | Player's abbreviated name in Chinese characters, often the transliterated surname alone. |
| `translations_short_name_ar` | character | Player's abbreviated name for the Arabic locale, usually first initial plus last name. |
| `club_id` | character | Provider identifier for the entity (Utf8 join key). |
| `field_position` | character | Ball spot expressed on Yahoo's 0-100 field scale, measured toward the offense's target goal line. |
| `national_field_position` | character | Player's broad playing position with his national team as an uppercase code (e.g., "DEFENDER"). |
| `translations_field_position_en` | character | Player's broad club playing position, in English. |
| `translations_field_position_fr` | character | Player's broad club playing position, in French. |
| `translations_field_position_de` | character | Player's broad club playing position, in German. |
| `translations_field_position_es` | character | Player's broad club playing position, in Spanish. |
| `translations_field_position_pt` | character | Player's broad club playing position, in Portuguese. |
| `translations_field_position_it` | character | Player's broad club playing position, in Italian. |
| `translations_field_position_ru` | character | Player's broad club playing position, in Russian (Cyrillic script). |
| `translations_field_position_zh` | character | Player's broad club playing position, in Chinese characters. |
| `translations_field_position_ar` | character | Player's broad club playing position, in Arabic script. |
| `translations_national_field_position_en` | character | Player's broad national-team playing position, in English. |
| `translations_national_field_position_fr` | character | Player's broad national-team playing position, in French. |
| `translations_national_field_position_de` | character | Player's broad national-team playing position, in German. |
| `translations_national_field_position_es` | character | Player's broad national-team playing position, in Spanish. |
| `translations_national_field_position_pt` | character | Player's broad national-team playing position, in Portuguese. |
| `translations_national_field_position_it` | character | Player's broad national-team playing position, in Italian. |
| `translations_national_field_position_ru` | character | Player's broad national-team playing position, in Russian (Cyrillic script). |
| `translations_national_field_position_zh` | character | Player's broad national-team playing position, in Chinese characters. |
| `translations_national_field_position_ar` | character | Player's broad national-team playing position, in Arabic script. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `uefa_standings` / `uefaStandings`

| col_name | type | description |
|---|---|---|
| `items` | character | JSON-encoded list of the standings entries in the group, with fields such as matches drawn, goals for, goals against and goal difference. |
| `qualification_labels` | character | JSON-encoded list of qualification labels, each with a `labelId` and translated label names such as the English text for a confirmed round of 16 place. |
| `status` | character | UEFA standings status (e.g. 'FINISHED', 'OFFICIAL'). |
| `group_competition_id` | character | Provider id of the competition the standings group belongs to (e.g., "1"). |
| `group_id` | character | UEFA group id the standings row belongs to; null for a league-phase table. |
| `group_meta_data_group_name` | character | Group name from the group's metadata block (e.g., "League"). |
| `group_meta_data_group_short_name` | character | Short group name from the group's metadata block (e.g., "League"). |
| `group_order` | integer |  |
| `group_phase` | character | Competition phase the group sits in (e.g., "TOURNAMENT"). |
| `group_round_id` | character | Id of the round that contains the group; it matches round_id. |
| `group_season_year` | character | Season-year label of the group as a string (e.g., "2026"). |
| `group_teams` | character | JSON-encoded list of the provider team ids assigned to the group. |
| `group_teams_qualified_number` | integer | Number of teams in the group that qualify for the next stage, as given by the provider (e.g., 24). |
| `group_translations_name_en` | character | English group name (e.g., "League"). |
| `group_translations_name_fr` | character | French translation of the group name. |
| `group_translations_name_de` | character | German translation of the group name. |
| `group_translations_name_es` | character | Spanish translation of the group name. |
| `group_translations_name_pt` | character | Portuguese translation of the group name. |
| `group_translations_name_it` | character | Italian translation of the group name. |
| `group_translations_name_ru` | character | Russian translation of the group name. |
| `group_translations_name_zh` | character | Chinese translation of the group name; may fall back to the English text. |
| `group_translations_name_ar` | character | Arabic translation of the group name; may fall back to the English text. |
| `group_translations_short_name_en` | character | English short group name (e.g., "League"). |
| `group_translations_short_name_fr` | character | French translation of the short group name. |
| `group_translations_short_name_de` | character | German translation of the short group name. |
| `group_translations_short_name_es` | character | Spanish translation of the short group name. |
| `group_translations_short_name_pt` | character | Portuguese translation of the short group name. |
| `group_translations_short_name_it` | character | Italian translation of the short group name. |
| `group_translations_short_name_ru` | character | Russian translation of the short group name. |
| `group_translations_short_name_zh` | character | Chinese translation of the short group name; may fall back to the English text. |
| `group_translations_short_name_ar` | character | Arabic translation of the short group name. |
| `group_type` | character | Provider classification of the group (e.g., "STANDARD"). |
| `round_active` | logical | Whether the round is currently in progress, per the provider flag. |
| `round_bench_gk_count` | integer | Number of bench goalkeepers configured for matches in the round (e.g., 12). |
| `round_bench_players_count` | integer | Number of bench players allowed per team in the round's matches (e.g., 12). |
| `round_bench_staff_count` | integer | Number of bench staff allowed per team in the round's matches (e.g., 15). |
| `round_coefficient_winner_bonus` | numeric |  |
| `round_competition_id` | character | Provider id of the competition the round belongs to (e.g., "1"). |
| `round_date_from` | character | Start of the round as an ISO 8601 timestamp with UTC offset (e.g., "2025-09-15T22:00:00+0000"). |
| `round_date_to` | character | End of the round as an ISO 8601 timestamp with UTC offset (e.g., "2026-01-28T22:59:59+0000"). |
| `round_field_players_count` | integer | Number of on-field players per team in the round's matches (e.g., 11). |
| `round_group_count` | integer | Number of standings groups in the round; 1 for a single league-phase table. |
| `round_id` | character | Composite id of the round. |
| `round_meta_data_name` | character | Round name from the round's metadata block (e.g., "League Phase"). |
| `round_meta_data_type` | character | Round type from the round's metadata block (e.g., "GROUP_STANDINGS"). |
| `round_mode` | character | Format mode of the round (e.g., "GROUP"). |
| `round_mode_detail` | character | Detailed format mode of the round (e.g., "GROUP"). |
| `round_order_in_competition` | integer | Sequence position of the round among the competition's rounds (e.g., 5). |
| `round_phase` | character | Competition phase the round belongs to (e.g., "TOURNAMENT"). |
| `round_season_year` | character | Season-year label of the round as a string (e.g., "2026"). |
| `round_secondary_type` | character | Secondary classification of the round (e.g., "GROUP_PHASE"). |
| `round_stadium_name_type` | character | Which stadium-name variant the round uses for venues (e.g., "OFFICIAL_NAME"). |
| `round_standings_ranking_formula_id` | character | Id of the ranking formula used to order the round's standings (e.g., "590"). |
| `round_status` | character | Status of the round (e.g., "FINISHED"). |
| `round_substitution_count` | integer | Maximum substitutions allowed per team in the round's matches (e.g., 5). |
| `round_team_count` | integer | Number of teams taking part in the round (e.g., 36). |
| `round_teams` | character | JSON-encoded list of the provider team ids taking part in the round. |
| `round_translations_abbreviation_en` | character | English round abbreviation (e.g., "LP"). |
| `round_translations_abbreviation_fr` | character | French round abbreviation (e.g., "Ph. lig."). |
| `round_translations_abbreviation_de` | character | German round abbreviation (e.g., "GP"). |
| `round_translations_abbreviation_es` | character | Spanish round abbreviation (e.g., "FL"). |
| `round_translations_abbreviation_pt` | character | Portuguese round abbreviation (e.g., "FL"). |
| `round_translations_abbreviation_it` | character | Italian round abbreviation (e.g., "FC"). |
| `round_translations_abbreviation_ru` | character | Russian round abbreviation. |
| `round_translations_abbreviation_zh` | character | Chinese round abbreviation; may fall back to the English text. |
| `round_translations_abbreviation_ar` | character | Arabic-language abbreviation of the round name; may fall back to Latin letters such as LP. |
| `round_translations_name_en` | character | English round name (e.g., "League phase"). |
| `round_translations_name_fr` | character | French round name (e.g., "Phase de ligue"). |
| `round_translations_name_de` | character | German round name (e.g., "Ligaphase"). |
| `round_translations_name_es` | character | Spanish round name (e.g., "Fase liga"). |
| `round_translations_name_pt` | character | Portuguese round name (e.g., "Fase da Liga"). |
| `round_translations_name_it` | character | Italian round name (e.g., "Fase campionato"). |
| `round_translations_name_ru` | character | Russian translation of the round name. |
| `round_translations_name_zh` | character | Chinese round name; may fall back to the English text. |
| `round_translations_name_ar` | character | Arabic translation of the round name. |
| `round_translations_short_name_en` | character | English short round name (e.g., "League phase"). |
| `round_translations_short_name_fr` | character | French short round name (e.g., "Phase de ligue"). |
| `round_translations_short_name_de` | character | German short round name (e.g., "Ligaphase"). |
| `round_translations_short_name_es` | character | Spanish short round name (e.g., "Fase liga"). |
| `round_translations_short_name_pt` | character | Portuguese short round name (e.g., "Fase da Liga"). |
| `round_translations_short_name_it` | character | Italian short round name (e.g., "Fase campionato"). |
| `round_translations_short_name_ru` | character | Russian short round name. |
| `round_translations_short_name_zh` | character | Chinese short round name; may fall back to the English text. |
| `round_translations_short_name_ar` | character | Arabic short round name. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `uefa_team_statistics` / `uefaTeamStatistics`

| col_name | type | description |
|---|---|---|
| `id_provider` | character | Code of the data provider that supplied the team's match statistics, as given in the payload (e.g., "FAME"). |
| `statistics` | character | The team's full statistic list for the match, JSON-encoded (one \{name, value\} object per statistic). |
| `team_id` | character | Club: provider identifier for the entity (Utf8 join key). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `uefa_teams` / `uefaTeams`

| col_name | type | description |
|---|---|---|
| `association_id` | character | UEFA identifier of the national football association the team belongs to. |
| `association_logo_url` | character | URL of the logo for the team's national association on UEFA's image CDN. |
| `big_logo_url` | character | URL of the large version of the team's logo, sized 700x700, on UEFA's image CDN. |
| `confederation_type` | character | Football confederation the team belongs to, such as UEFA. |
| `country_code` | character | ISO country code. |
| `id` | character | Provider identifier for the entity (Utf8 join key). |
| `id_provider` | character |  |
| `international_name` | character | Team name UEFA uses internationally, such as Bayern München. |
| `is_place_holder` | logical | True when the entry is a placeholder rather than an actual team. |
| `logo_url` | character | URL of the team's logo on the source CDN. |
| `medium_logo_url` | character | URL of the medium version of the team's logo, sized 240x240, on UEFA's image CDN. |
| `organization_id` | character | UEFA identifier of the organization the team belongs to, distinct from the team's own `id`. |
| `team_code` | character | Team's three-letter UEFA code (e.g. 'PSG'). |
| `team_type_detail` | character | Detailed team category code combining domestic status, gender and team level, such as DOMESTIC_MEN_TEAM_A. |
| `type_is_national` | logical | True when the team is a national team rather than a club side. |
| `type_team` | character | Broad team category code, such as DOMESTIC for club sides. |
| `translations_country_name_en` | character | Name of the team's country in English. |
| `translations_country_name_fr` | character | Name of the team's country in French. |
| `translations_country_name_de` | character | Name of the team's country in German. |
| `translations_country_name_es` | character | Name of the team's country in Spanish. |
| `translations_country_name_pt` | character | Name of the team's country in Portuguese. |
| `translations_country_name_it` | character | Name of the team's country in Italian. |
| `translations_country_name_ru` | character | Name of the team's country in Russian. |
| `translations_country_name_zh` | character | Name of the team's country in Chinese. |
| `translations_country_name_ar` | character | Name of the team's country in Arabic. |
| `translations_display_name_en` | character | Display name of the team in English, such as Arsenal. |
| `translations_display_name_fr` | character | Display name of the team in French. |
| `translations_display_name_de` | character | Display name of the team in German. |
| `translations_display_name_es` | character | Display name of the team in Spanish. |
| `translations_display_name_pt` | character | Display name of the team in Portuguese. |
| `translations_display_name_it` | character | Display name of the team in Italian. |
| `translations_display_name_ru` | character | Display name of the team in Russian, written in Cyrillic script. |
| `translations_display_name_zh` | character | Display name of the team in Chinese, written in Chinese characters. |
| `translations_display_name_ar` | character | Display name of the team in Arabic, written in Arabic script. |
| `translations_display_official_name_en` | character | Official name of the team in English, such as Arsenal FC. |
| `translations_display_official_name_fr` | character | Official name of the team in French. |
| `translations_display_official_name_de` | character | Official name of the team in German. |
| `translations_display_official_name_es` | character | Official name of the team in Spanish. |
| `translations_display_official_name_pt` | character | Official name of the team in Portuguese. |
| `translations_display_official_name_it` | character | Official name of the team in Italian. |
| `translations_display_official_name_ru` | character | Official name of the team in Russian, written in Cyrillic script. |
| `translations_display_official_name_zh` | character | Official name of the team in Chinese, written in Chinese characters. |
| `translations_display_official_name_ar` | character | Official name of the team in Arabic, written in Arabic script. |
| `translations_display_team_code_en` | character | Team's three-letter UEFA code as displayed in English, such as PSG. |
| `translations_display_team_code_fr` | character | Team's three-letter UEFA code for display in French, such as PSG. |
| `translations_display_team_code_de` | character | Team's three-letter UEFA code for display in German, such as PSG. |
| `translations_display_team_code_es` | character | Team's three-letter UEFA code for display in Spanish, such as PSG. |
| `translations_display_team_code_pt` | character | Team's three-letter UEFA code for display in Portuguese, such as PSG. |
| `translations_display_team_code_it` | character | Team's three-letter UEFA code for display in Italian, such as PSG. |
| `translations_display_team_code_ru` | character | Team's three-letter UEFA code for display in Russian, given in Latin letters such as PSG. |
| `translations_display_team_code_zh` | character | Team's three-letter UEFA code for display in Chinese, given in Latin letters such as PSG. |
| `translations_display_team_code_ar` | character | Team's three-letter UEFA code for display in Arabic, given in Latin letters such as PSG. |
| `translations_short_name_en` | character | Shortened name of the team in English, such as Bayern. |
| `translations_short_name_fr` | character | Shortened name of the team in French, such as Bayern. |
| `translations_short_name_de` | character | Shortened name of the team in German, such as Bayern. |
| `translations_short_name_es` | character | Shortened name of the team in Spanish, such as Bayern. |
| `translations_short_name_pt` | character | Shortened name of the team in Portuguese, such as Bayern. |
| `translations_short_name_it` | character | Shortened name of the team in Italian, such as Bayern. |
| `translations_short_name_ru` | character | Shortened name of the team in Russian, such as Бавария. |
| `translations_short_name_zh` | character | Shortened name of the team for display in Chinese, which can be in Latin letters, such as Bayern. |
| `translations_short_name_ar` | character | Shortened name of the team in Arabic, such as بايرن. |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — FIFA

Flat (non-ESPN) wrappers for [FIFA](https://api.fifa.com). Host: `https://api.fifa.com/api/v3`. Each method is exposed under BOTH its snake_case name `fifa_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.soccer`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `fifa_calendar_matches` / `fifaCalendarMatches` | `https://api.fifa.com/api/v3/calendar/matches` | — | `id_competition` → `idCompetition`, `id_season` → `idSeason`, `language`, `count` | `parse_fifa` | — |
| `fifa_competition` / `fifaCompetition` | `https://api.fifa.com/api/v3/competitions/{id_competition}` | `id_competition`\* | `language` | `parse_fifa` | — |
| `fifa_competitions` / `fifaCompetitions` | `https://api.fifa.com/api/v3/competitions` | — | `language`, `count` | `parse_fifa` | — |
| `fifa_live_football` / `fifaLiveFootball` | `https://api.fifa.com/api/v3/live/football` | — | `language` | `parse_fifa` | — |
| `fifa_players_search` / `fifaPlayersSearch` | `https://api.fifa.com/api/v3/players/search` | — | `name`, `language` | `parse_fifa` | — |
| `fifa_seasons` / `fifaSeasons` | `https://api.fifa.com/api/v3/seasons` | — | `id_competition` → `idCompetition`, `language`, `count` | `parse_fifa` | — |
| `fifa_stadiums` / `fifaStadiums` | `https://api.fifa.com/api/v3/stadiums` | — | `language`, `count` | `parse_fifa` | — |
| `fifa_team` / `fifaTeam` | `https://api.fifa.com/api/v3/teams/{id_team}` | `id_team`\* | `language` | `parse_fifa` | — |
| `fifa_teams_search` / `fifaTeamsSearch` | `https://api.fifa.com/api/v3/teams/search` | — | `name`, `language` | `parse_fifa` | — |

### Returns — `fifa_calendar_matches` / `fifaCalendarMatches`

| col_name | type | description |
|---|---|---|
| `id_competition` | character | FIFA competition id (17 = FIFA World Cup; Utf8 join key). |
| `id_season` | character | FIFA season id (285023 = FIFA World Cup 2026; Utf8 join key). |
| `id_stage` | character | Stage id within the season (Utf8 join key). |
| `id_group` | character | Group id within the stage (Utf8 join key). |
| `attendance` | character | Attendance. |
| `id_match` | character | FIFA match id (Utf8 join key). |
| `match_day` | character | Match day (round) within the stage. |
| `stage_name` | character | Localized stage name (e.g. First Stage), JSON list of `\{Locale, Description\}` objects. |
| `group_name` | character | Localized group name (e.g. Group A), JSON list of `\{Locale, Description\}` objects. |
| `competition_name` | character | Localized competition name, JSON list of `\{Locale, Description\}` objects. |
| `season_name` | character | Localized season name, JSON list of `\{Locale, Description\}` objects. |
| `season_short_name` | character | Localized short season name, JSON list of `\{Locale, Description\}` objects (often empty). |
| `date` | character | Kick-off in UTC (ISO 8601). |
| `local_date` | character | Kick-off in venue local time (ISO 8601; the trailing Z is not a UTC marker). |
| `home_team_score` | integer | Home team: goals scored. |
| `away_team_score` | integer | Away team: goals scored. |
| `aggregate_home_team_score` | character | Home team aggregate score over two legs (null for a single-leg tie). |
| `aggregate_away_team_score` | character | Away team aggregate score over two legs (null for a single-leg tie). |
| `home_team_penalty_score` | character | Home team: penalty shoot-out score (null when there was no shoot-out). |
| `away_team_penalty_score` | character | Away team: penalty shoot-out score (null when there was no shoot-out). |
| `last_period_update` | character | Time of the last period change (null in the captures). |
| `leg` | character | Leg number of a two-legged tie (null for a single-leg match). |
| `is_home_match` | character | IsHomeMatch flag from the API (null in the captures). |
| `is_ticket_sales_allowed` | character | IsTicketSalesAllowed flag from the API (null in the captures). |
| `match_time` | character | Match clock as displayed, e.g. 98'. |
| `second_half_time` | character | Second-half timing field (null in the captures). |
| `first_half_time` | character | First-half timing field (null in the captures). |
| `first_half_extra_time` | character | Stoppage time added to the first half, in minutes. |
| `second_half_extra_time` | character | Stoppage time added to the second half, in minutes. |
| `winner` | character | Team id of the winner (Utf8; null for a draw or an unplayed match). |
| `match_report_url` | character | URL of the match report (null in the captures). |
| `place_holder_a` | character | Draw placeholder for the home slot, e.g. A1 (group A, position 1). |
| `place_holder_b` | character | Draw placeholder for the away slot, e.g. A2 (group A, position 2). |
| `ball_possession` | character | Ball-possession block (null when not tracked). |
| `officials` | character | Match officials, JSON list (OfficialId, OfficialType, IdCountry, localized Name / NameShort). |
| `match_status` | integer | Match status code (FIFA integer enum: 0 = played, 1 = to be played). |
| `result_type` | integer | Result-type code (FIFA integer enum). |
| `match_number` | integer | Match number within the season. |
| `time_defined` | logical | Whether the kick-off time is confirmed. |
| `officiality_status` | integer | Officiality code of the result (FIFA integer enum). |
| `match_leg_info` | character | Two-legged tie details (null in the captures). |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `weather_humidity` | character | Weather: humidity (null in the captures). |
| `weather_temperature` | character | Weather: temperature (null in the captures). |
| `weather_wind_speed` | character | Weather: wind speed (null in the captures). |
| `weather_type` | character | Weather: condition code (null in the captures). |
| `weather_type_localized` | character | Weather: localized condition, JSON list of `\{Locale, Description\}` objects. |
| `home_score` | integer | Home team: goals scored. |
| `home_side` | character | Home team: side marker (null in the captures). |
| `home_id_team` | character | Home team: FIFA team id (Utf8 join key). |
| `home_picture_url` | character | Home team: image URL template with `\{format\}` and `\{size\}` placeholders. |
| `home_id_country` | character | Home team: three-letter FIFA country code, e.g. ARG. |
| `home_tactics` | character | Home team: formation, e.g. 4-2-3-1. |
| `home_team_type` | integer | Home team: team-type code (FIFA integer enum: 0 = club, 1 = national team). |
| `home_age_type` | integer | Home team: age-category code (FIFA integer enum; 7 = senior). |
| `home_team_name` | character | Home team: localized name, JSON list of `\{Locale, Description\}` objects. |
| `home_abbreviation` | character | Home team: abbreviation (e.g. ARG, FWC 2026). |
| `home_short_club_name` | character | Home team: short English team name. |
| `home_football_type` | integer | Home team: football discipline code (FIFA integer enum; 0 = eleven-a-side football). |
| `home_gender` | integer | Home team: gender code (FIFA integer enum: 1 = men, 2 = women). |
| `home_id_association` | character | Home team: three-letter code of the member association, e.g. ARG. |
| `away_score` | integer | Away team: goals scored. |
| `away_side` | character | Away team: side marker (null in the captures). |
| `away_id_team` | character | Away team: FIFA team id (Utf8 join key). |
| `away_picture_url` | character | Away team: image URL template with `\{format\}` and `\{size\}` placeholders. |
| `away_id_country` | character | Away team: three-letter FIFA country code, e.g. ARG. |
| `away_tactics` | character | Away team: formation, e.g. 4-2-3-1. |
| `away_team_type` | integer | Away team: team-type code (FIFA integer enum: 0 = club, 1 = national team). |
| `away_age_type` | integer | Away team: age-category code (FIFA integer enum; 7 = senior). |
| `away_team_name` | character | Away team: localized name, JSON list of `\{Locale, Description\}` objects. |
| `away_abbreviation` | character | Away team: abbreviation (e.g. ARG, FWC 2026). |
| `away_short_club_name` | character | Away team: short English team name. |
| `away_football_type` | integer | Away team: football discipline code (FIFA integer enum; 0 = eleven-a-side football). |
| `away_gender` | integer | Away team: gender code (FIFA integer enum: 1 = men, 2 = women). |
| `away_id_association` | character | Away team: three-letter code of the member association, e.g. ARG. |
| `stadium_id_stadium` | character | Stadium: FIFA stadium id (Utf8 join key). |
| `stadium_name` | character | Stadium: localized name, JSON list of `\{Locale, Description\}` objects. |
| `stadium_capacity` | character | Stadium: seating capacity. |
| `stadium_web_address` | character | Stadium: website URL. |
| `stadium_built` | character | Stadium: year built, as an ISO 8601 date. |
| `stadium_roof` | logical | Stadium: whether the stadium is roofed. |
| `stadium_turf` | character | Stadium: pitch surface (null in the captures). |
| `stadium_id_city` | character | Stadium: city id (Utf8 join key). |
| `stadium_city_name` | character | Stadium: localized city name, JSON list of `\{Locale, Description\}` objects. |
| `stadium_id_country` | character | Stadium: three-letter FIFA country code, e.g. ARG. |
| `stadium_postal_code` | character | Stadium: postal code. |
| `stadium_street` | character | Stadium: street address. |
| `stadium_email` | character | Stadium: contact e-mail. |
| `stadium_fax` | character | Stadium: contact fax number. |
| `stadium_phone` | character | Stadium: contact phone number. |
| `stadium_affiliation_country` | character | Stadium: affiliation country (null in the captures). |
| `stadium_affiliation_region` | character | Stadium: affiliation region (null in the captures). |
| `stadium_latitude` | character | Stadium: latitude in decimal degrees. |
| `stadium_longitude` | character | Stadium: longitude in decimal degrees. |
| `stadium_length` | character | Stadium: pitch length (null in the captures). |
| `stadium_width` | character | Stadium: pitch width (null in the captures). |
| `stadium_properties_id_ifes` | character | Stadium: IFES cross-reference id (Utf8). |
| `stadium_is_updateable` | character | Stadium: isUpdateable flag from the API (null in the captures). |
| `properties_id_ifes` | character | IFES cross-reference id (Utf8). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fifa_competition` / `fifaCompetition`

| col_name | type | description |
|---|---|---|
| `id_competition` | character | FIFA competition id (17 = FIFA World Cup; Utf8 join key). |
| `name` | character | Localized name, JSON list of `\{Locale, Description\}` objects. |
| `id_confederation` | character | Confederation code (e.g. UEFA, CONMEBOL); a JSON list on competitions and seasons. |
| `id_member_association` | character | Member-association codes (e.g. ENG), JSON list. |
| `id_owner` | character | Code of the body that owns the competition (FIFA or a confederation). |
| `gender` | integer | Gender code (FIFA integer enum: 1 = men, 2 = women). |
| `football_type` | integer | Football discipline code (FIFA integer enum; 0 = eleven-a-side football). |
| `team_type` | integer | Team-type code (FIFA integer enum: 0 = club, 1 = national team). |
| `competition_type` | integer | Competition-type code (FIFA integer enum). |
| `age_type` | integer | Age-category code (FIFA integer enum; 7 = senior). |
| `display_order` | character | Sort order for display. |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `properties_id_ifes` | character | IFES cross-reference id (Utf8). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fifa_competitions` / `fifaCompetitions`

| col_name | type | description |
|---|---|---|
| `id_competition` | character | FIFA competition id (17 = FIFA World Cup; Utf8 join key). |
| `name` | character | Localized name, JSON list of `\{Locale, Description\}` objects. |
| `id_confederation` | character | Confederation code (e.g. UEFA, CONMEBOL); a JSON list on competitions and seasons. |
| `id_member_association` | character | Member-association codes (e.g. ENG), JSON list. |
| `id_owner` | character | Code of the body that owns the competition (FIFA or a confederation). |
| `gender` | integer | Gender code (FIFA integer enum: 1 = men, 2 = women). |
| `football_type` | integer | Football discipline code (FIFA integer enum; 0 = eleven-a-side football). |
| `team_type` | integer | Team-type code (FIFA integer enum: 0 = club, 1 = national team). |
| `competition_type` | integer | Competition-type code (FIFA integer enum). |
| `age_type` | integer | Age-category code (FIFA integer enum; 7 = senior). |
| `display_order` | integer | Sort order for display. |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `properties_id_stats_perform` | character | Stats Perform (Opta) id of the record (Utf8 cross-reference). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fifa_live_football` / `fifaLiveFootball`

| col_name | type | description |
|---|---|---|
| `id_match` | character | FIFA match id (Utf8 join key). |
| `id_stage` | character | Stage id within the season (Utf8 join key). |
| `id_group` | character | Group id within the stage (Utf8 join key). |
| `id_season` | character | FIFA season id (285023 = FIFA World Cup 2026; Utf8 join key). |
| `coverage_level` | integer | Data-coverage level of the match (integer). |
| `id_competition` | character | FIFA competition id (17 = FIFA World Cup; Utf8 join key). |
| `competition_name` | character | Localized competition name, JSON list of `\{Locale, Description\}` objects. |
| `season_name` | character | Localized season name, JSON list of `\{Locale, Description\}` objects. |
| `season_short_name` | character | Localized short season name, JSON list of `\{Locale, Description\}` objects (often empty). |
| `result_type` | integer | Result-type code (FIFA integer enum). |
| `match_day` | character | Match day (round) within the stage. |
| `match_number` | character | Match number within the season. |
| `home_team_penalty_score` | character | Home team: penalty shoot-out score (null when there was no shoot-out). |
| `away_team_penalty_score` | character | Away team: penalty shoot-out score (null when there was no shoot-out). |
| `aggregate_home_team_score` | character | Home team aggregate score over two legs (null for a single-leg tie). |
| `aggregate_away_team_score` | character | Away team aggregate score over two legs (null for a single-leg tie). |
| `weather` | character | Weather block (null when not reported). |
| `attendance` | character | Attendance. |
| `date` | character | Kick-off in UTC (ISO 8601). |
| `local_date` | character | Kick-off in venue local time (ISO 8601; the trailing Z is not a UTC marker). |
| `match_time` | character | Match clock as displayed, e.g. 98'. |
| `second_half_time` | character | Second-half timing field (null in the captures). |
| `first_half_time` | character | First-half timing field (null in the captures). |
| `first_half_extra_time` | integer | Stoppage time added to the first half, in minutes. |
| `second_half_extra_time` | integer | Stoppage time added to the second half, in minutes. |
| `winner` | character | Team id of the winner (Utf8; null for a draw or an unplayed match). |
| `period` | integer | Match period code (FIFA integer enum). |
| `territorial_possesion` | character | Territorial possession block (sic: the API's spelling; null in the captures). |
| `territorial_third_possesion` | character | Territorial possession by third (sic: the API's spelling; null in the captures). |
| `officials` | character | Match officials, JSON list (OfficialId, OfficialType, IdCountry, localized Name / NameShort). |
| `match_status` | integer | Match status code (FIFA integer enum: 0 = played, 1 = to be played). |
| `group_name` | character | Localized group name (e.g. Group A), JSON list of `\{Locale, Description\}` objects. |
| `stage_name` | character | Localized stage name (e.g. First Stage), JSON list of `\{Locale, Description\}` objects. |
| `officiality_status` | integer | Officiality code of the result (FIFA integer enum). |
| `time_defined` | logical | Whether the kick-off time is confirmed. |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `stadium_id_stadium` | character | Stadium: FIFA stadium id (Utf8 join key). |
| `stadium_name` | character | Stadium: localized name, JSON list of `\{Locale, Description\}` objects. |
| `stadium_capacity` | integer | Stadium: seating capacity. |
| `stadium_web_address` | character | Stadium: website URL. |
| `stadium_built` | character | Stadium: year built, as an ISO 8601 date. |
| `stadium_roof` | logical | Stadium: whether the stadium is roofed. |
| `stadium_turf` | character | Stadium: pitch surface (null in the captures). |
| `stadium_id_city` | character | Stadium: city id (Utf8 join key). |
| `stadium_city_name` | character | Stadium: localized city name, JSON list of `\{Locale, Description\}` objects. |
| `stadium_id_country` | character | Stadium: three-letter FIFA country code, e.g. ARG. |
| `stadium_postal_code` | character | Stadium: postal code. |
| `stadium_street` | character | Stadium: street address. |
| `stadium_email` | character | Stadium: contact e-mail. |
| `stadium_fax` | character | Stadium: contact fax number. |
| `stadium_phone` | character | Stadium: contact phone number. |
| `stadium_affiliation_country` | character | Stadium: affiliation country (null in the captures). |
| `stadium_affiliation_region` | character | Stadium: affiliation region (null in the captures). |
| `stadium_latitude` | numeric | Stadium: latitude in decimal degrees. |
| `stadium_longitude` | numeric | Stadium: longitude in decimal degrees. |
| `stadium_length` | character | Stadium: pitch length (null in the captures). |
| `stadium_width` | character | Stadium: pitch width (null in the captures). |
| `stadium_is_updateable` | character | Stadium: isUpdateable flag from the API (null in the captures). |
| `home_team_score` | integer | Home team: goals scored. |
| `home_team_side` | character | Home team: side marker (null in the captures). |
| `home_team_id_team` | character | Home team: FIFA team id (Utf8 join key). |
| `home_team_picture_url` | character | Home team: image URL template with `\{format\}` and `\{size\}` placeholders. |
| `home_team_id_country` | character | Home team: three-letter FIFA country code, e.g. ARG. |
| `home_team_team_type` | integer | Home team: team-type code (FIFA integer enum: 0 = club, 1 = national team). |
| `home_team_age_type` | integer | Home team: age-category code (FIFA integer enum; 7 = senior). |
| `home_team_tactics` | character | Home team: formation, e.g. 4-2-3-1. |
| `home_team_team_name` | character | Home team: localized team name, JSON list of `\{Locale, Description\}` objects. |
| `home_team_abbreviation` | character | Home team: abbreviation (e.g. ARG, FWC 2026). |
| `home_team_coaches` | character | Home team: coaches, JSON list (IdCoach, IdCountry, Role, localized Name / Alias, ...). |
| `home_team_players` | character | Home team: line-up, JSON list (IdPlayer, ShirtNumber, Status, Captain, Position, localized PlayerName, ...). |
| `home_team_bookings` | character | Home team: cards, JSON list (Card, Period, Minute, IdPlayer, IdTeam, ...). |
| `home_team_goals` | character | Home team: goals, JSON list (Type, Period, Minute, IdPlayer, IdAssistPlayer, IdTeam, ...). |
| `home_team_substitutions` | character | Home team: substitutions, JSON list (Period, Minute, IdPlayerOff, IdPlayerOn, Reason, ...). |
| `home_team_staffs` | character | Home team: team staff, JSON list (empty in the captures). |
| `home_team_football_type` | integer | Home team: football discipline code (FIFA integer enum; 0 = eleven-a-side football). |
| `home_team_gender` | integer | Home team: gender code (FIFA integer enum: 1 = men, 2 = women). |
| `home_team_id_association` | character | Home team: three-letter code of the member association, e.g. ARG. |
| `home_team_short_club_name` | character | Home team: short English team name. |
| `away_team_score` | integer | Away team: goals scored. |
| `away_team_side` | character | Away team: side marker (null in the captures). |
| `away_team_id_team` | character | Away team: FIFA team id (Utf8 join key). |
| `away_team_picture_url` | character | Away team: image URL template with `\{format\}` and `\{size\}` placeholders. |
| `away_team_id_country` | character | Away team: three-letter FIFA country code, e.g. ARG. |
| `away_team_team_type` | integer | Away team: team-type code (FIFA integer enum: 0 = club, 1 = national team). |
| `away_team_age_type` | integer | Away team: age-category code (FIFA integer enum; 7 = senior). |
| `away_team_tactics` | character | Away team: formation, e.g. 4-2-3-1. |
| `away_team_team_name` | character | Away team: localized team name, JSON list of `\{Locale, Description\}` objects. |
| `away_team_abbreviation` | character | Away team: abbreviation (e.g. ARG, FWC 2026). |
| `away_team_coaches` | character | Away team: coaches, JSON list (IdCoach, IdCountry, Role, localized Name / Alias, ...). |
| `away_team_players` | character | Away team: line-up, JSON list (IdPlayer, ShirtNumber, Status, Captain, Position, localized PlayerName, ...). |
| `away_team_bookings` | character | Away team: cards, JSON list (Card, Period, Minute, IdPlayer, IdTeam, ...). |
| `away_team_goals` | character | Away team: goals, JSON list (Type, Period, Minute, IdPlayer, IdAssistPlayer, IdTeam, ...). |
| `away_team_substitutions` | character | Away team: substitutions, JSON list (Period, Minute, IdPlayerOff, IdPlayerOn, Reason, ...). |
| `away_team_staffs` | character | Away team: team staff, JSON list (empty in the captures). |
| `away_team_football_type` | integer | Away team: football discipline code (FIFA integer enum; 0 = eleven-a-side football). |
| `away_team_gender` | integer | Away team: gender code (FIFA integer enum: 1 = men, 2 = women). |
| `away_team_id_association` | character | Away team: three-letter code of the member association, e.g. ARG. |
| `away_team_short_club_name` | character | Away team: short English team name. |
| `ball_possession_intervals` | character | Ball possession: possession per interval, JSON list. |
| `ball_possession_last_x` | character | Ball possession: possession over the most recent stretch, JSON list. |
| `ball_possession_overall_home` | numeric | Ball possession: home team share of possession, percent. |
| `ball_possession_overall_away` | numeric | Ball possession: away team share of possession, percent. |
| `properties_id_stats_perform` | character | Stats Perform (Opta) id of the record (Utf8 cross-reference). |
| `ball_possession` | character | Ball-possession block (null when not tracked). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fifa_players_search` / `fifaPlayersSearch`

| col_name | type | description |
|---|---|---|
| `id_player` | character | FIFA player id (Utf8 join key). |
| `name` | character | Localized name, JSON list of `\{Locale, Description\}` objects. |
| `alias` | character | Localized alias, JSON list of `\{Locale, Description\}` objects. |
| `birth_date` | character | Date of birth (ISO 8601). |
| `weight` | numeric | Weight in kilograms. |
| `height` | numeric | Height in centimeters. |
| `birth_place` | character | Place of birth (a city name or a country code). |
| `id_country` | character | Three-letter FIFA country code, e.g. ARG. |
| `international_caps` | integer | International appearances (caps). |
| `international_debut` | character | Date of the international debut (ISO 8601). |
| `top_competition_debut` | character | Debut date in a top competition (null in the captures). |
| `picture_url` | character | Image URL template with `\{format\}` and `\{size\}` placeholders. |
| `thumbnail_url` | character | Thumbnail image URL (null in the captures). |
| `twitter_account` | character | Twitter / X handle (null in the captures). |
| `preferred_foot` | integer | Preferred-foot code (FIFA integer enum; 9999 when unset). |
| `media_content` | character | Media content entries, JSON list (empty in the captures). |
| `localized_twitter_accounts` | character | Localized Twitter / X handles (null in the captures). |
| `goals` | integer | Goals credited to the player. |
| `player_picture` | character | Player picture block (null in the captures). |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `properties_id_ifes` | character | IFES cross-reference id (Utf8). |
| `properties_id_stats_perform` | character | Stats Perform (Opta) id of the record (Utf8 cross-reference). |
| `properties_stats_perform_ifes_id` | character | IFES id as carried by the Stats Perform feed (Utf8). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fifa_seasons` / `fifaSeasons`

| col_name | type | description |
|---|---|---|
| `id_season` | character | FIFA season id (285023 = FIFA World Cup 2026; Utf8 join key). |
| `name` | character | Localized name, JSON list of `\{Locale, Description\}` objects. |
| `short_name` | character | Localized short name, JSON list of `\{Locale, Description\}` objects (often empty). |
| `abbreviation` | character | Abbreviation (e.g. ARG, FWC 2026). |
| `id_member_association` | character | Member-association codes (e.g. ENG), JSON list. |
| `id_confederation` | character | Confederation code (e.g. UEFA, CONMEBOL); a JSON list on competitions and seasons. |
| `id_competition` | character | FIFA competition id (17 = FIFA World Cup; Utf8 join key). |
| `start_date` | character | Start date (ISO 8601). |
| `end_date` | character | End date (ISO 8601). |
| `picture_url` | character | Image URL template with `\{format\}` and `\{size\}` placeholders. |
| `mascot_picture_url` | character | Mascot image URL template with `\{format\}` and `\{size\}` placeholders. |
| `match_ball_picture_url` | character | Match-ball image URL template with `\{format\}` and `\{size\}` placeholders. |
| `host_teams` | character | Host teams, JSON list of `\{IdTeam\}` objects. |
| `sport_type` | integer | Sport code (FIFA integer enum; 0 = football). |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `properties_id_ifes` | character | IFES cross-reference id (Utf8). |
| `properties_providers` | character | Data-provider tag of the record. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fifa_stadiums` / `fifaStadiums`

| col_name | type | description |
|---|---|---|
| `id_stadium` | character | FIFA stadium id (Utf8 join key). |
| `name` | character | Localized name, JSON list of `\{Locale, Description\}` objects. |
| `capacity` | character | Seating capacity. |
| `web_address` | character | Website URL. |
| `built` | character | Year built, as an ISO 8601 date. |
| `roof` | logical | Whether the stadium is roofed. |
| `turf` | character | Pitch surface (null in the captures). |
| `id_city` | character | City id (Utf8 join key). |
| `city_name` | character | Localized city name, JSON list of `\{Locale, Description\}` objects. |
| `id_country` | character | Three-letter FIFA country code, e.g. ARG. |
| `postal_code` | character | Postal code. |
| `street` | character | Street address. |
| `email` | character | Contact e-mail. |
| `fax` | character | Contact fax number. |
| `phone` | character | Contact phone number. |
| `affiliation_country` | character | Affiliation country (null in the captures). |
| `affiliation_region` | character | Affiliation region (null in the captures). |
| `latitude` | character | Latitude in decimal degrees. |
| `longitude` | character | Longitude in decimal degrees. |
| `length` | character | Pitch length (null in the captures). |
| `width` | character | Pitch width (null in the captures). |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `properties_id_ifes` | character | IFES cross-reference id (Utf8). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fifa_team` / `fifaTeam`

| col_name | type | description |
|---|---|---|
| `id_team` | character | FIFA team id (Utf8 join key). |
| `id_confederation` | character | Confederation code (e.g. UEFA, CONMEBOL); a JSON list on competitions and seasons. |
| `active_status` | integer | Activity-status code (FIFA integer enum). |
| `type` | integer | Team-type code (FIFA integer enum: 0 = club, 1 = national team). |
| `age_type` | integer | Age-category code (FIFA integer enum; 7 = senior). |
| `football_type` | integer | Football discipline code (FIFA integer enum; 0 = eleven-a-side football). |
| `gender` | integer | Gender code (FIFA integer enum: 1 = men, 2 = women). |
| `name` | character | Localized name, JSON list of `\{Locale, Description\}` objects. |
| `id_association` | character | Three-letter code of the member association, e.g. ARG. |
| `id_city` | character | City id (Utf8 join key). |
| `headquarters` | character | Headquarters (null in the captures). |
| `training_centre` | character | Training center (null in the captures). |
| `official_site` | character | Official website (null in the captures). |
| `city` | character | City of the team's headquarters. |
| `id_country` | character | Three-letter FIFA country code, e.g. ARG. |
| `postal_code` | character | Postal code. |
| `region_name` | character | Region name (null in the captures). |
| `short_club_name` | character | Short English team name. |
| `abbreviation` | character | Abbreviation (e.g. ARG, FWC 2026). |
| `street` | character | Street address. |
| `foundation_year` | integer | Year the team or association was founded. |
| `stadium` | character | Home stadium block (null in the captures). |
| `picture_url` | character | Image URL template with `\{format\}` and `\{size\}` placeholders. |
| `thumbnail_url` | character | Thumbnail image URL (null in the captures). |
| `display_name` | character | Localized display name (e.g. ARG), JSON list of `\{Locale, Description\}` objects. |
| `content` | character | Editorial content entries, JSON list (empty in the captures). |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `properties_id_ifes` | character | IFES cross-reference id (Utf8). |
| `properties_stats_perform_ifes_id` | character | IFES id as carried by the Stats Perform feed (Utf8). |
| `properties_id_stats_perform` | character | Stats Perform (Opta) id of the record (Utf8 cross-reference). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `fifa_teams_search` / `fifaTeamsSearch`

| col_name | type | description |
|---|---|---|
| `id_team` | character | FIFA team id (Utf8 join key). |
| `id_confederation` | character | Confederation code (e.g. UEFA, CONMEBOL); a JSON list on competitions and seasons. |
| `active_status` | integer | Activity-status code (FIFA integer enum). |
| `type` | integer | Team-type code (FIFA integer enum: 0 = club, 1 = national team). |
| `age_type` | integer | Age-category code (FIFA integer enum; 7 = senior). |
| `football_type` | integer | Football discipline code (FIFA integer enum; 0 = eleven-a-side football). |
| `gender` | integer | Gender code (FIFA integer enum: 1 = men, 2 = women). |
| `name` | character | Localized name, JSON list of `\{Locale, Description\}` objects. |
| `id_association` | character | Three-letter code of the member association, e.g. ARG. |
| `id_city` | character | City id (Utf8 join key). |
| `headquarters` | character | Headquarters (null in the captures). |
| `training_centre` | character | Training center (null in the captures). |
| `official_site` | character | Official website (null in the captures). |
| `city` | character | City of the team's headquarters. |
| `id_country` | character | Three-letter FIFA country code, e.g. ARG. |
| `postal_code` | character | Postal code. |
| `region_name` | character | Region name (null in the captures). |
| `short_club_name` | character | Short English team name. |
| `abbreviation` | character | Abbreviation (e.g. ARG, FWC 2026). |
| `street` | character | Street address. |
| `foundation_year` | integer | Year the team or association was founded. |
| `stadium` | character | Home stadium block (null in the captures). |
| `picture_url` | character | Image URL template with `\{format\}` and `\{size\}` placeholders. |
| `thumbnail_url` | character | Thumbnail image URL (null in the captures). |
| `display_name` | character | Localized display name (e.g. ARG), JSON list of `\{Locale, Description\}` objects. |
| `content` | character | Editorial content entries, JSON list (empty in the captures). |
| `is_updateable` | character | IsUpdateable flag from the API (null in the captures). |
| `properties_id_ifes` | character | IFES cross-reference id (Utf8). |
| `properties_stats_perform_ifes_id` | character | IFES id as carried by the Stats Perform feed (Utf8). |
| `properties_id_stats_perform` | character | Stats Perform (Opta) id of the record (Utf8 cross-reference). |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — OpenLigaDB

Flat (non-ESPN) wrappers for [OpenLigaDB](https://www.openligadb.de). Host: `https://api.openligadb.de`. Each method is exposed under BOTH its snake_case name `openligadb_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.soccer`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `openligadb_current_group` / `openligadbCurrentGroup` | `https://api.openligadb.de/getcurrentgroup/{league_slug}` | `league_slug`\* | — | `parse_openligadb` | — |
| `openligadb_goalgetters` / `openligadbGoalgetters` | `https://api.openligadb.de/getgoalgetters/{league_slug}/{season}` | `league_slug`\*, `season`\* | — | `parse_openligadb` | — |
| `openligadb_group_matches` / `openligadbGroupMatches` | `https://api.openligadb.de/getmatchdata/{league_slug}/{season}/{group}` | `league_slug`\*, `season`\*, `group`\* | — | `parse_openligadb` | — |
| `openligadb_groups` / `openligadbGroups` | `https://api.openligadb.de/getavailablegroups/{league_slug}/{season}` | `league_slug`\*, `season`\* | — | `parse_openligadb` | — |
| `openligadb_last_change_date` / `openligadbLastChangeDate` | `https://api.openligadb.de/getlastchangedate/{league_slug}/{season}/{group}` | `league_slug`\*, `season`\*, `group`\* | — | `parse_openligadb` | — |
| `openligadb_leagues` / `openligadbLeagues` | `https://api.openligadb.de/getavailableleagues` | — | — | `parse_openligadb` | — |
| `openligadb_match` / `openligadbMatch` | `https://api.openligadb.de/getmatchdata/{match_id}` | `match_id`\* | — | `parse_openligadb` | — |
| `openligadb_next_match` / `openligadbNextMatch` | `https://api.openligadb.de/getnextmatchbyleagueteam/{league_id}/{team_id}` | `league_id`\*, `team_id`\* | — | `parse_openligadb` | — |
| `openligadb_season_matches` / `openligadbSeasonMatches` | `https://api.openligadb.de/getmatchdata/{league_slug}/{season}` | `league_slug`\*, `season`\* | — | `parse_openligadb` | — |
| `openligadb_table` / `openligadbTable` | `https://api.openligadb.de/getbltable/{league_slug}/{season}` | `league_slug`\*, `season`\* | — | `parse_openligadb` | — |
| `openligadb_teams` / `openligadbTeams` | `https://api.openligadb.de/getavailableteams/{league_slug}/{season}` | `league_slug`\*, `season`\* | — | `parse_openligadb` | — |

### Returns — `openligadb_current_group` / `openligadbCurrentGroup`

| col_name | type | description |
|---|---|---|
| `group_name` | character | Display name of the current matchday group as given by the provider, in German (e.g., "5. Spieltag"). |
| `group_order_id` | character | Ordinal position of the current matchday group within the season (e.g., 5 for the fifth matchday). |
| `group_id` | character | Provider-assigned unique identifier of the current matchday group (e.g., "50637"). |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_goalgetters` / `openligadbGoalgetters`

| col_name | type | description |
|---|---|---|
| `goal_getter_id` | character | OpenLigaDB identifier of the goal scorer listed on the league-season scoring leaderboard. |
| `goal_getter_name` | character | Name of the goal scorer as provided by OpenLigaDB, for example "H. Kane". |
| `goal_count` | integer | Number of goals credited to the scorer in the requested league season. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_group_matches` / `openligadbGroupMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | character | OpenLigaDB identifier of the match (e.g., "77264"). |
| `match_date_time` | character | Scheduled kickoff in local time as an ISO-8601 timestamp without offset (e.g., "2025-08-23T15:30:00"); the zone is given in time_zone_id. |
| `time_zone_id` | character | Windows time-zone name that applies to match_date_time (e.g., "W. Europe Standard Time"). |
| `league_id` | character | OpenLigaDB identifier of the league season the match belongs to (e.g., "4821"). |
| `league_name` | character | Display name of the league season (e.g., "1. Fußball-Bundesliga 2025/2026"). |
| `league_season` | integer | Year in which the league season starts (e.g., 2025 for the 2025/2026 season). |
| `league_shortcut` | character | OpenLigaDB short code of the league (e.g., "bl1"). |
| `match_date_time_utc` | character | Scheduled kickoff in UTC as an ISO-8601 timestamp with a Z suffix (e.g., "2025-08-23T13:30:00Z"). |
| `last_update_date_time` | character | Timestamp of the provider's last update to the match record, as an ISO-8601 string without an offset (e.g., "2025-08-23T22:58:40.453"). |
| `match_is_finished` | logical | Whether the match has been completed. |
| `match_results` | character | JSON-encoded list of result snapshots for the match (e.g., half-time and final), each with result id, name, type kind, description, order and the points (goals) for team1 and team2. |
| `goals` | character | JSON-encoded list of goals in the match, each with fields such as the goal id, the score for team1 and team2, and the match minute. |
| `location` | character |  |
| `number_of_viewers` | character |  |
| `group_group_name` | character | Name of the matchday or round grouping the match belongs to (e.g., "1. Spieltag"). |
| `group_group_order_id` | character | Ordinal position of the matchday or round within the season (e.g., "1"). |
| `group_group_id` | character | OpenLigaDB identifier of the matchday or round grouping (e.g., "47611"). |
| `team1_team_id` | character | OpenLigaDB identifier of the first-listed team (e.g., "199"). |
| `team1_team_name` | character | Full name of the first-listed team (e.g., "1. FC Heidenheim 1846"). |
| `team1_short_name` | character | Short display name of the first-listed team (e.g., "Heidenheim"). |
| `team1_team_icon_url` | character | URL of the first-listed team's crest image. |
| `team1_team_group_name` | character |  |
| `team2_team_id` | character | OpenLigaDB identifier of the second-listed team (e.g., "131"). |
| `team2_team_name` | character | Full name of the second-listed team (e.g., "VfL Wolfsburg"). |
| `team2_short_name` | character | Short display name of the second-listed team (e.g., "Wolfsburg"). |
| `team2_team_icon_url` | character | URL of the second-listed team's crest image. |
| `team2_team_group_name` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_groups` / `openligadbGroups`

| col_name | type | description |
|---|---|---|
| `group_name` | character | Display name of the group (matchday or round) within the league season, as given by the provider (e.g., "1. Spieltag"). |
| `group_order_id` | character | Sequence number of the group within the season, giving the matchday or round order (e.g., 1 for the first matchday). |
| `group_id` | character | Provider-assigned unique identifier of the group (matchday or round) within the league season, e.g. 47611. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_last_change_date` / `openligadbLastChangeDate`

| col_name | type | description |
|---|---|---|
| `value` | character | Date and time of the last change to the OpenLigaDB data for the requested league, season and group, as an ISO 8601 string with no time zone offset. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_leagues` / `openligadbLeagues`

| col_name | type | description |
|---|---|---|
| `league_id` | character | Numeric identifier the source assigns to the league season entry. |
| `league_name` | character | Display name of the league. |
| `league_shortcut` | character | Short code OpenLigaDB uses for the league, such as `bl1`. |
| `league_season` | character | Season of the league entry as a four-digit year, the starting year when the season spans two years, such as `2007` for 2007/2008. |
| `sport_sport_id` | character | Yahoo identifier of the sport the league belongs to. |
| `sport_sport_name` | character | Name of the sport the league belongs to, in German, such as `Fußball`. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_match` / `openligadbMatch`

| col_name | type | description |
|---|---|---|
| `match_id` | character | Numeric identifier of the match in the provider feed, stored as text (e.g., "77264"). |
| `match_date_time` | character | Scheduled kickoff as a local ISO-8601 timestamp with no offset (e.g., "2025-08-23T15:30:00"); the zone is given in time_zone_id. |
| `time_zone_id` | character | Windows-style time-zone identifier for the local kickoff time (e.g., "W. Europe Standard Time"). |
| `league_id` | character | Provider identifier of the league season the match belongs to, stored as text. |
| `league_name` | character | Full name of the league season (e.g., "1. Fußball-Bundesliga 2025/2026"). |
| `league_season` | integer | Starting year of the league season (e.g., 2025 for 2025/2026). |
| `league_shortcut` | character | Short code the provider uses for the league the match belongs to, such as `bl1` for the 1. Fußball-Bundesliga. |
| `match_date_time_utc` | character | Scheduled kickoff as an ISO-8601 UTC timestamp with a trailing Z (e.g., "2025-08-23T13:30:00Z"). |
| `last_update_date_time` | character | Timestamp of the provider's most recent update to the match record, as a local ISO-8601 string with fractional seconds. |
| `match_is_finished` | logical | Whether the match has been completed. |
| `match_results` | character | JSON-encoded list of result entries (e.g., half-time and final), each with the points of team 1 and team 2, a result type kind such as "HalfTime", an order id, a result type id and a result name. |
| `goals` | character | JSON-encoded list of goals in the match, each with fields including a goal id, the score of team 1 and team 2, and the match minute. |
| `location` | character | Venue of the match as supplied by the provider; null when no venue is recorded. |
| `number_of_viewers` | character | Reported attendance for the match; null when not recorded. |
| `group_group_name` | character | Label of the matchday or round the match belongs to (e.g., "1. Spieltag"). |
| `group_group_order_id` | character | Ordinal position of the matchday or round within the season (e.g., 1 for the first matchday). |
| `group_group_id` | character | Provider identifier of the matchday or round group, stored as text. |
| `team1_team_id` | character | Provider identifier of the first-listed team, stored as text. |
| `team1_team_name` | character | Full name of the first-listed team (e.g., "1. FC Heidenheim 1846"). |
| `team1_short_name` | character | Short display name of the first-listed team (e.g., "Heidenheim"). |
| `team1_team_icon_url` | character | URL of the first-listed team's icon image. |
| `team1_team_group_name` | character | Group name assigned to the first-listed team within the competition; often null. |
| `team2_team_id` | character | Provider identifier of the second-listed team, stored as text. |
| `team2_team_name` | character | Full name of the second-listed team (e.g., "VfL Wolfsburg"). |
| `team2_short_name` | character | Short display name of the second-listed team (e.g., "Wolfsburg"). |
| `team2_team_icon_url` | character | URL of the second-listed team's icon image. |
| `team2_team_group_name` | character | Group name assigned to the second-listed team within the competition; often null. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_next_match` / `openligadbNextMatch`

| col_name | type | description |
|---|---|---|
| `match_id` | character | OpenLigaDB identifier of the match (e.g., "83196"). |
| `match_date_time` | character | Scheduled kickoff in local time as an ISO 8601 string without offset (e.g., "2026-10-10T15:30:00"); the zone is given by time_zone_id. |
| `time_zone_id` | character | Windows time-zone name that match_date_time is expressed in (e.g., "W. Europe Standard Time"). |
| `league_id` | character | OpenLigaDB identifier of the league season the match belongs to (e.g., "4937"). |
| `league_name` | character | Display name of the league including its season span (e.g., "1. Fußball-Bundesliga 2026/2027"). |
| `league_season` | integer | Starting year of the league season (e.g., 2026). |
| `league_shortcut` | character | OpenLigaDB short code for the league (e.g., "bl1"). |
| `match_date_time_utc` | character | Scheduled kickoff in UTC as an ISO 8601 string with a trailing Z (e.g., "2026-10-10T13:30:00Z"). |
| `last_update_date_time` | character | Timestamp of the provider's most recent update to this match record, as an ISO 8601 local-time string with fractional seconds. |
| `match_is_finished` | logical | Whether the match has been completed; false for a fixture that has not yet been played. |
| `match_results` | character | List of result entries for the match, stored as text; `[]` when no results are recorded, as for a fixture not yet played. |
| `goals` | character | List of goals recorded for the match, stored as text; `[]` when none are recorded, as for a fixture not yet played. |
| `location` | character | Venue information for the match when the provider supplies it; null when no venue is recorded. |
| `number_of_viewers` | character | Reported attendance for the match; null when not recorded, as is typical before kickoff. |
| `group_group_name` | character | Label of the matchday or round the match belongs to (e.g., "5. Spieltag"). |
| `group_group_order_id` | character | Sequential number of the matchday or round within the season (e.g., "5"). |
| `group_group_id` | character | OpenLigaDB identifier of the matchday or round grouping (e.g., "50637"). |
| `team1_team_id` | character | OpenLigaDB identifier of the first-listed team (e.g., "95"). |
| `team1_team_name` | character | Full name of the first-listed team (e.g., "FC Augsburg"). |
| `team1_short_name` | character | Short display name of the first-listed team (e.g., "Augsburg"). |
| `team1_team_icon_url` | character | URL of the first-listed team's crest image. |
| `team1_team_group_name` | character | Group label attached to the first-listed team in grouped competitions; null when the competition does not group teams. |
| `team2_team_id` | character | OpenLigaDB identifier of the second-listed team (e.g., "40"). |
| `team2_team_name` | character | Full name of the second-listed team (e.g., "FC Bayern München"). |
| `team2_short_name` | character | Short display name of the second-listed team (e.g., "Bayern"). |
| `team2_team_icon_url` | character | URL of the second-listed team's crest image. |
| `team2_team_group_name` | character | Group label attached to the second-listed team in grouped competitions; null when the competition does not group teams. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_season_matches` / `openligadbSeasonMatches`

| col_name | type | description |
|---|---|---|
| `match_id` | character | Provider identifier of the match (e.g., "77264"). |
| `match_date_time` | character | Scheduled kickoff in the match's local time zone, as an ISO 8601 timestamp without offset (e.g., "2025-08-23T15:30:00"). |
| `time_zone_id` | character | Name of the time zone that match_date_time is expressed in (e.g., "W. Europe Standard Time"). |
| `league_id` | character | Provider identifier of the league-season the match belongs to (e.g., "4821"). |
| `league_name` | character | Display name of the league-season (e.g., "1. Fußball-Bundesliga 2025/2026"). |
| `league_season` | integer | Starting year of the season the match belongs to (e.g., 2025). |
| `league_shortcut` | character | Short code of the league used in provider URLs (e.g., "bl1"). |
| `match_date_time_utc` | character | Scheduled kickoff in UTC, as an ISO 8601 timestamp with a trailing Z (e.g., "2025-08-23T13:30:00Z"). |
| `last_update_date_time` | character | Timestamp of the provider's most recent update to the match record (e.g., "2025-08-23T22:58:40.453"). |
| `match_is_finished` | logical | Whether the match has been completed. |
| `match_results` | character | JSON-encoded list of result entries (e.g., half-time and final), each with result id, name, type, order, description and the points or goals for each team. |
| `goals` | character | JSON-encoded list of goals in the match, each with goal id, the score for each team and the match minute, among other fields. |
| `location` | character |  |
| `number_of_viewers` | character |  |
| `group_group_name` | character | Name of the round or matchday the match belongs to (e.g., "1. Spieltag"). |
| `group_group_order_id` | character | Ordinal position of the round or matchday within the season (e.g., "1"). |
| `group_group_id` | character | Provider identifier of the round or matchday the match belongs to. |
| `team1_team_id` | character | Provider identifier of the first-listed team in the match. |
| `team1_team_name` | character | Full name of the first-listed team (e.g., "1. FC Heidenheim 1846"). |
| `team1_short_name` | character | Short display name of the first-listed team (e.g., "Heidenheim"). |
| `team1_team_icon_url` | character | URL of the first-listed team's logo image. |
| `team1_team_group_name` | character |  |
| `team2_team_id` | character | Provider identifier of the second-listed team in the match. |
| `team2_team_name` | character | Full name of the second-listed team (e.g., "VfL Wolfsburg"). |
| `team2_short_name` | character | Short display name of the second-listed team (e.g., "Wolfsburg"). |
| `team2_team_icon_url` | character | URL of the second-listed team's logo image. |
| `team2_team_group_name` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_table` / `openligadbTable`

| col_name | type | description |
|---|---|---|
| `team_info_id` | character | OpenLigaDB id of the team, as a string. |
| `team_name` | character | Full name of the team, such as FC Bayern München. |
| `short_name` | character | Short name of the team, such as Bayern. |
| `team_icon_url` | character | URL of the team's logo image. |
| `points` | integer | League points the team has in the table, with three for a win and one for a draw. |
| `opponent_goals` | integer | Goals the team conceded across its league matches. |
| `goals` | integer | Goals the team scored across its league matches. |
| `matches` | integer | League matches the team has played. |
| `won` | integer | League matches the team won. |
| `lost` | integer | League matches the team lost. |
| `draw` | integer | League matches the team drew. |
| `goal_diff` | integer | Goal difference, as goals scored minus goals conceded; positive when the team scored more than it conceded. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `openligadb_teams` / `openligadbTeams`

| col_name | type | description |
|---|---|---|
| `team_id` | character | ESPN numeric identifier for the team. |
| `team_name` | character |  |
| `short_name` | character | Shortened name of the team. |
| `team_icon_url` | character | URL of the team's logo image. |
| `team_group_name` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

## Native API — Football-Data.co.uk

Flat (non-ESPN) wrappers for [Football-Data.co.uk](https://www.football-data.co.uk). Host: `https://www.football-data.co.uk`. Each method is exposed under BOTH its snake_case name `football_data_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.soccer`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response. **Access and credit:** CSV archive.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `football_data_extra_league` / `footballDataExtraLeague` | `https://www.football-data.co.uk/new/{country}.csv` | `country`\* | — | `parse_football_data` | — |
| `football_data_fixtures` / `footballDataFixtures` | `https://www.football-data.co.uk/fixtures.csv` | — | — | `parse_football_data` | — |
| `football_data_league_season` / `footballDataLeagueSeason` | `https://www.football-data.co.uk/mmz4281/{season}/{div}.csv` | `season`\*, `div`\* | — | `parse_football_data` | — |

### Returns — `football_data_extra_league` / `footballDataExtraLeague`

| col_name | type | description |
|---|---|---|
| `country` | character | Name of the country whose league the match belongs to, such as Brazil. |
| `league` | character | Name of the league the match was played in, such as Serie A. |
| `season` | integer | Season the match belongs to, given as a year such as 2012. |
| `date` | character | Match Date (dd/mm/yy) |
| `time` | character | Time of match kick off (from 2019-20) |
| `home` | character | Name of the home team, such as Palmeiras. |
| `away` | character | Name of the away team, such as Portuguesa. |
| `hg` | integer | Full Time Home Team Goals |
| `ag` | integer | Full Time Away Team Goals |
| `res` | character | Full Time Result (H=Home Win, D=Draw, A=Away Win) |
| `psch` | numeric | Closing Pinnacle home win odds (closing odds, from 2012-13) |
| `pscd` | numeric | Closing Pinnacle draw odds (closing odds, from 2012-13) |
| `psca` | numeric | Closing Pinnacle away win odds (closing odds, from 2012-13) |
| `max_ch` | numeric | Closing Market maximum home win odds (closing odds, from 2019-20) |
| `max_cd` | numeric | Closing Market maximum draw win odds (closing odds, from 2019-20) |
| `max_ca` | numeric | Closing Market maximum away win odds (closing odds, from 2019-20) |
| `avg_ch` | numeric | Closing Market average home win odds (closing odds, from 2019-20) |
| `avg_cd` | numeric | Closing Market average draw win odds (closing odds, from 2019-20) |
| `avg_ca` | numeric | Closing Market average away win odds (closing odds, from 2019-20) |
| `bfech` | character | Closing Betfair Exchange home win odds (closing odds, from 2019-20) |
| `bfecd` | character | Closing Betfair Exchange draw odds (closing odds, from 2019-20) |
| `bfeca` | character | Closing Betfair Exchange away win odds (closing odds, from 2019-20) |
| `b365_ch` | character | Closing Bet365 home win odds (closing odds, from 2019-20) |
| `b365_cd` | character | Closing Bet365 draw odds (closing odds, from 2019-20) |
| `b365_ca` | character | Closing Bet365 away win odds (closing odds, from 2019-20) |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `football_data_fixtures` / `footballDataFixtures`

| col_name | type | description |
|---|---|---|
| `div` | character | League Division |
| `date` | character | Match Date (dd/mm/yy) |
| `time` | character | Time of match kick off (from 2019-20) |
| `home_team` | character | Home Team |
| `away_team` | character | Away Team |
| `referee` | character | Match Referee (from 2000-01, results-only files before) |
| `b365_h` | numeric | Bet365 home win odds (from 2002-03) |
| `b365_d` | numeric | Bet365 draw odds (from 2002-03) |
| `b365_a` | numeric | Bet365 away win odds (from 2002-03) |
| `bfdh` | numeric | Betfred home win odds (from 2025-26) |
| `bfdd` | numeric | Betfred draw odds (from 2025-26) |
| `bfda` | numeric | Betfred away win odds (from 2025-26) |
| `bvh` | numeric | Betvictor home win odds |
| `bvd` | numeric | Betvictor draw odds |
| `bva` | numeric | Betvictor away win odds |
| `bwh` | numeric | Bet&Win home win odds |
| `bwd` | numeric | Bet&Win draw odds |
| `bwa` | numeric | Bet&Win away win odds |
| `pph` | numeric | Paddy Power home win odds |
| `ppd` | numeric | Paddy Power draw odds |
| `ppa` | numeric | Paddy Power away win odds |
| `skbh` | numeric |  |
| `skbd` | numeric |  |
| `skba` | numeric |  |
| `max_h` | numeric | Market maximum home win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `max_d` | numeric | Market maximum draw win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `max_a` | numeric | Market maximum away win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_h` | numeric | Market average home win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_d` | numeric | Market average draw win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_a` | numeric | Market average away win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `bfeh` | numeric | Betfair Exchange home win odds (from 2024-25) |
| `bfed` | numeric | Betfair Exchange draw odds (from 2024-25) |
| `bfea` | numeric | Betfair Exchange away win odds (from 2024-25) |
| `b365>2.5` | numeric | Bet365 over 2.5 goals (from 2002-03) |
| `b365<2.5` | numeric | Bet365 under 2.5 goals (from 2002-03) |
| `max>2.5` | numeric | Market maximum over 2.5 goals (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `max<2.5` | numeric | Market maximum under 2.5 goals (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg>2.5` | numeric | Market average over 2.5 goals (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg<2.5` | numeric | Market average under 2.5 goals (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `bfe>2.5` | numeric | Betfair Exchange decimal odds for over 2.5 goals in the match. |
| `bfe<2.5` | numeric | Betfair Exchange decimal odds for under 2.5 goals in the match. |
| `a_hh` | numeric | Market size of handicap (home team) (since 2019/2020) |
| `b365_ahh` | numeric | Bet365 Asian handicap home team odds (from 2002-03) |
| `b365_aha` | numeric | Bet365 Asian handicap away team odds (from 2002-03) |
| `max_ahh` | numeric | Market maximum Asian handicap home team odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `max_aha` | numeric | Market maximum Asian handicap away team odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_ahh` | numeric | Market average Asian handicap home team odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_aha` | numeric | Market average Asian handicap away team odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `bfeahh` | numeric | Betfair Exchange Asian handicap home team odds, in decimal format. |
| `bfeaha` | numeric | Betfair Exchange Asian handicap away team odds, in decimal format. |
| `b365_ch` | character | Closing Bet365 home win odds (closing odds, from 2019-20) |
| `b365_cd` | character | Closing Bet365 draw odds (closing odds, from 2019-20) |
| `b365_ca` | character | Closing Bet365 away win odds (closing odds, from 2019-20) |
| `bfdch` | character | Closing Betfred home win odds (closing odds, from 2019-20) |
| `bfdcd` | character | Closing Betfred draw odds (closing odds, from 2019-20) |
| `bfdca` | character | Closing Betfred away win odds (closing odds, from 2019-20) |
| `bvch` | character | Closing Betvictor home win odds (closing odds, from 2019-20) |
| `bvcd` | character | Closing Betvictor draw odds (closing odds, from 2019-20) |
| `bvca` | character | Closing Betvictor away win odds (closing odds, from 2019-20) |
| `bwch` | character | Closing Bet&Win home win odds (closing odds, from 2019-20) |
| `bwcd` | character | Closing Bet&Win draw odds (closing odds, from 2019-20) |
| `bwca` | character | Closing Bet&Win away win odds (closing odds, from 2019-20) |
| `ppch` | character | Closing Paddy Power home win odds |
| `ppcd` | character | Closing Paddy Power draw odds |
| `ppca` | character | Closing Paddy Power away win odds |
| `skbch` | character |  |
| `skbcd` | character |  |
| `skbca` | character |  |
| `max_ch` | character | Closing Market maximum home win odds (closing odds, from 2019-20) |
| `max_cd` | character | Closing Market maximum draw win odds (closing odds, from 2019-20) |
| `max_ca` | character | Closing Market maximum away win odds (closing odds, from 2019-20) |
| `avg_ch` | character | Closing Market average home win odds (closing odds, from 2019-20) |
| `avg_cd` | character | Closing Market average draw win odds (closing odds, from 2019-20) |
| `avg_ca` | character | Closing Market average away win odds (closing odds, from 2019-20) |
| `bfech` | character | Closing Betfair Exchange home win odds (closing odds, from 2019-20) |
| `bfecd` | character | Closing Betfair Exchange draw odds (closing odds, from 2019-20) |
| `bfeca` | character | Closing Betfair Exchange away win odds (closing odds, from 2019-20) |
| `b365_c>2.5` | character | Closing Bet365 over 2.5 goals (closing odds, from 2019-20) |
| `b365_c<2.5` | character | Closing Bet365 under 2.5 goals (closing odds, from 2019-20) |
| `max_c>2.5` | character | Closing Market maximum over 2.5 goals (closing odds, from 2019-20) |
| `max_c<2.5` | character | Closing Market maximum under 2.5 goals (closing odds, from 2019-20) |
| `avg_c>2.5` | character | Closing Market average over 2.5 goals (closing odds, from 2019-20) |
| `avg_c<2.5` | character | Closing Market average under 2.5 goals (closing odds, from 2019-20) |
| `bfec>2.5` | character |  |
| `bfec<2.5` | character |  |
| `ah_ch` | character | Closing Market size of handicap (home team) (since 2019/2020) |
| `b365_cahh` | character | Closing Bet365 Asian handicap home team odds (closing odds, from 2019-20) |
| `b365_caha` | character | Closing Bet365 Asian handicap away team odds (closing odds, from 2019-20) |
| `max_cahh` | character | Closing Market maximum Asian handicap home team odds (closing odds, from 2019-20) |
| `max_caha` | character | Closing Market maximum Asian handicap away team odds (closing odds, from 2019-20) |
| `avg_cahh` | character | Closing Market average Asian handicap home team odds (closing odds, from 2019-20) |
| `avg_caha` | character | Closing Market average Asian handicap away team odds (closing odds, from 2019-20) |
| `bfecahh` | character |  |
| `bfecaha` | character |  |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `football_data_league_season` / `footballDataLeagueSeason`

| col_name | type | description |
|---|---|---|
| `div` | character | League Division |
| `date` | character | Match Date (dd/mm/yy) |
| `time` | character | Time of match kick off (from 2019-20) |
| `home_team` | character | Home Team |
| `away_team` | character | Away Team |
| `fthg` | integer | Full Time Home Team Goals |
| `ftag` | integer | Full Time Away Team Goals |
| `ftr` | character | Full Time Result (H=Home Win, D=Draw, A=Away Win) |
| `hthg` | integer | Half Time Home Team Goals |
| `htag` | integer | Half Time Away Team Goals |
| `htr` | character | Half Time Result (H=Home Win, D=Draw, A=Away Win) |
| `referee` | character | Match Referee (from 2000-01, results-only files before) |
| `hs` | integer | Home Team Shots (from 2000-01, results-only files before) |
| `as` | integer | Away Team Shots (from 2000-01, results-only files before) |
| `hst` | integer | Home Team Shots on Target (from 2000-01, results-only files before) |
| `ast` | integer | Away Team Shots on Target (from 2000-01, results-only files before) |
| `hf` | integer | Home Team Fouls Committed (from 2000-01, results-only files before) |
| `af` | integer | Away Team Fouls Committed (from 2000-01, results-only files before) |
| `hc` | integer | Home Team Corners (from 2000-01, results-only files before) |
| `ac` | integer | Away Team Corners (from 2000-01, results-only files before) |
| `hy` | integer | Home Team Yellow Cards (from 2000-01, results-only files before) |
| `ay` | integer | Away Team Yellow Cards (from 2000-01, results-only files before) |
| `hr` | integer | Home Team Red Cards (from 2000-01, results-only files before) |
| `ar` | integer | Away Team Red Cards (from 2000-01, results-only files before) |
| `b365_h` | numeric | Bet365 home win odds (from 2002-03) |
| `b365_d` | numeric | Bet365 draw odds (from 2002-03) |
| `b365_a` | numeric | Bet365 away win odds (from 2002-03) |
| `bfdh` | numeric | Betfred home win odds (from 2025-26) |
| `bfdd` | numeric | Betfred draw odds (from 2025-26) |
| `bfda` | numeric | Betfred away win odds (from 2025-26) |
| `bmgmh` | numeric | BetMGM home win odds |
| `bmgmd` | numeric | BetMGM draw odds |
| `bmgma` | numeric | BetMGM away win odds |
| `bvh` | numeric | Betvictor home win odds |
| `bvd` | numeric | Betvictor draw odds |
| `bva` | numeric | Betvictor away win odds |
| `bwh` | numeric | Bet&Win home win odds |
| `bwd` | numeric | Bet&Win draw odds |
| `bwa` | numeric | Bet&Win away win odds |
| `clh` | numeric | Coral home win odds |
| `cld` | numeric | Coral draw odds |
| `cla` | numeric | Coral away win odds |
| `lbh` | numeric | Ladbrokes home win odds |
| `lbd` | numeric | Ladbrokes draw odds |
| `lba` | numeric | Ladbrokes away win odds |
| `psh` | numeric | Pinnacle home win odds (from 2012-13) |
| `psd` | numeric | Pinnacle draw odds (from 2012-13) |
| `psa` | numeric | Pinnacle away win odds (from 2012-13) |
| `max_h` | numeric | Market maximum home win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `max_d` | numeric | Market maximum draw win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `max_a` | numeric | Market maximum away win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_h` | numeric | Market average home win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_d` | numeric | Market average draw win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_a` | numeric | Market average away win odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `bfeh` | numeric | Betfair Exchange home win odds (from 2024-25) |
| `bfed` | numeric | Betfair Exchange draw odds (from 2024-25) |
| `bfea` | numeric | Betfair Exchange away win odds (from 2024-25) |
| `b365>2.5` | numeric | Bet365 over 2.5 goals (from 2002-03) |
| `b365<2.5` | numeric | Bet365 under 2.5 goals (from 2002-03) |
| `p>2.5` | numeric | Pinnacle over 2.5 goals (from 2012-13) |
| `p<2.5` | numeric | Pinnacle under 2.5 goals (from 2012-13) |
| `max>2.5` | numeric | Market maximum over 2.5 goals (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `max<2.5` | numeric | Market maximum under 2.5 goals (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg>2.5` | numeric | Market average over 2.5 goals (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg<2.5` | numeric | Market average under 2.5 goals (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `bfe>2.5` | numeric | Betfair Exchange decimal odds for over 2.5 total goals in the match. |
| `bfe<2.5` | numeric | Betfair Exchange decimal odds for under 2.5 total goals in the match. |
| `a_hh` | numeric | Market size of handicap (home team) (since 2019/2020) |
| `b365_ahh` | numeric | Bet365 Asian handicap home team odds (from 2002-03) |
| `b365_aha` | numeric | Bet365 Asian handicap away team odds (from 2002-03) |
| `pahh` | numeric | Pinnacle Asian handicap home team odds (from 2012-13) |
| `paha` | numeric | Pinnacle Asian handicap away team odds (from 2012-13) |
| `max_ahh` | numeric | Market maximum Asian handicap home team odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `max_aha` | numeric | Market maximum Asian handicap away team odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_ahh` | numeric | Market average Asian handicap home team odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `avg_aha` | numeric | Market average Asian handicap away team odds (from 2005-06, as Betbrain Bb* averages until 2018-19 and under the Max/Avg names from 2019-20) |
| `bfeahh` | numeric | Betfair Exchange decimal odds for the home team on the Asian handicap. |
| `bfeaha` | numeric | Betfair Exchange decimal odds for the away team on the Asian handicap. |
| `b365_ch` | numeric | Closing Bet365 home win odds (closing odds, from 2019-20) |
| `b365_cd` | numeric | Closing Bet365 draw odds (closing odds, from 2019-20) |
| `b365_ca` | numeric | Closing Bet365 away win odds (closing odds, from 2019-20) |
| `bfdch` | numeric | Closing Betfred home win odds (closing odds, from 2019-20) |
| `bfdcd` | numeric | Closing Betfred draw odds (closing odds, from 2019-20) |
| `bfdca` | numeric | Closing Betfred away win odds (closing odds, from 2019-20) |
| `bmgmch` | numeric | Closing BetMGM home win odds (closing odds, from 2019-20) |
| `bmgmcd` | numeric | Closing BetMGM draw odds (closing odds, from 2019-20) |
| `bmgmca` | numeric | Closing BetMGM away win odds (closing odds, from 2019-20) |
| `bvch` | numeric | Closing Betvictor home win odds (closing odds, from 2019-20) |
| `bvcd` | numeric | Closing Betvictor draw odds (closing odds, from 2019-20) |
| `bvca` | numeric | Closing Betvictor away win odds (closing odds, from 2019-20) |
| `bwch` | numeric | Closing Bet&Win home win odds (closing odds, from 2019-20) |
| `bwcd` | numeric | Closing Bet&Win draw odds (closing odds, from 2019-20) |
| `bwca` | numeric | Closing Bet&Win away win odds (closing odds, from 2019-20) |
| `clch` | numeric | Closing Coral home win odds (closing odds, from 2019-20) |
| `clcd` | numeric | Closing Coral draw odds (closing odds, from 2019-20) |
| `clca` | numeric | Closing Coral away win odds (closing odds, from 2019-20) |
| `lbch` | numeric | Closing Ladbrokes home win odds (closing odds, from 2019-20) |
| `lbcd` | numeric | Closing Ladbrokes draw odds (closing odds, from 2019-20) |
| `lbca` | numeric | Closing Ladbrokes away win odds (closing odds, from 2019-20) |
| `psch` | numeric | Closing Pinnacle home win odds (closing odds, from 2012-13) |
| `pscd` | numeric | Closing Pinnacle draw odds (closing odds, from 2012-13) |
| `psca` | numeric | Closing Pinnacle away win odds (closing odds, from 2012-13) |
| `max_ch` | numeric | Closing Market maximum home win odds (closing odds, from 2019-20) |
| `max_cd` | numeric | Closing Market maximum draw win odds (closing odds, from 2019-20) |
| `max_ca` | numeric | Closing Market maximum away win odds (closing odds, from 2019-20) |
| `avg_ch` | numeric | Closing Market average home win odds (closing odds, from 2019-20) |
| `avg_cd` | numeric | Closing Market average draw win odds (closing odds, from 2019-20) |
| `avg_ca` | numeric | Closing Market average away win odds (closing odds, from 2019-20) |
| `bfech` | numeric | Closing Betfair Exchange home win odds (closing odds, from 2019-20) |
| `bfecd` | numeric | Closing Betfair Exchange draw odds (closing odds, from 2019-20) |
| `bfeca` | numeric | Closing Betfair Exchange away win odds (closing odds, from 2019-20) |
| `b365_c>2.5` | numeric | Closing Bet365 over 2.5 goals (closing odds, from 2019-20) |
| `b365_c<2.5` | numeric | Closing Bet365 under 2.5 goals (closing odds, from 2019-20) |
| `pc>2.5` | numeric | Closing Pinnacle over 2.5 goals (closing odds, from 2019-20) |
| `pc<2.5` | numeric | Closing Pinnacle under 2.5 goals (closing odds, from 2019-20) |
| `max_c>2.5` | numeric | Closing Market maximum over 2.5 goals (closing odds, from 2019-20) |
| `max_c<2.5` | numeric | Closing Market maximum under 2.5 goals (closing odds, from 2019-20) |
| `avg_c>2.5` | numeric | Closing Market average over 2.5 goals (closing odds, from 2019-20) |
| `avg_c<2.5` | numeric | Closing Market average under 2.5 goals (closing odds, from 2019-20) |
| `bfec>2.5` | numeric | Betfair Exchange closing decimal odds for over 2.5 total goals in the match. |
| `bfec<2.5` | numeric | Betfair Exchange closing decimal odds for under 2.5 total goals in the match. |
| `ah_ch` | numeric | Closing Market size of handicap (home team) (since 2019/2020) |
| `b365_cahh` | numeric | Closing Bet365 Asian handicap home team odds (closing odds, from 2019-20) |
| `b365_caha` | numeric | Closing Bet365 Asian handicap away team odds (closing odds, from 2019-20) |
| `pcahh` | numeric | Closing Pinnacle Asian handicap home team odds (closing odds, from 2019-20) |
| `pcaha` | numeric | Closing Pinnacle Asian handicap away team odds (closing odds, from 2019-20) |
| `max_cahh` | numeric | Closing Market maximum Asian handicap home team odds (closing odds, from 2019-20) |
| `max_caha` | numeric | Closing Market maximum Asian handicap away team odds (closing odds, from 2019-20) |
| `avg_cahh` | numeric | Closing Market average Asian handicap home team odds (closing odds, from 2019-20) |
| `avg_caha` | numeric | Closing Market average Asian handicap away team odds (closing odds, from 2019-20) |
| `bfecahh` | numeric | Betfair Exchange closing decimal odds for the home team on the Asian handicap. |
| `bfecaha` | numeric | Betfair Exchange closing decimal odds for the away team on the Asian handicap. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/uefa.yaml (vendored from sdv-py) + tools/codegen/endpoints/fifa.yaml (vendored from sdv-py) + tools/codegen/endpoints/openligadb.yaml (vendored from sdv-py) + tools/codegen/endpoints/football_data.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
