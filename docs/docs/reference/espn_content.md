---
title: espn_content
sidebar_label: espn_content
sidebar_position: 69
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


# `espn_content` — native provider reference

- **namespace:** `sdv.espn_content` *(standalone — not an ESPN league)*
- **families:** ESPN content API
- **wrappers:** 3 native

`espn_content` is a cross-sport provider namespace (no ESPN `{sport}`/`{league}` nesting). Every method is exposed under BOTH its snake_case name (`<family>_<endpoint>`, py/R parity) and a camelCase canonical name (`<family><Endpoint>`) on `sdv.espn_content`. Pass `{ parsed: true }` to any endpoint to get tidy rows instead of raw JSON.

```js
import sdv from 'sportsdataverse';

await sdv.espn_content.espnContentLeagueNews({ league_slug: 'nfl', sport_slug: 'football', parsed: true });
```

## Native API — ESPN content API

Flat (non-ESPN) wrappers for [ESPN content API](https://www.espn.com). Host: `https://content.core.api.espn.com/v1`. Each method is exposed under BOTH its snake_case name `espn_content_<endpoint>` (sdv-py's name, py/R parity) and its camelCase form (canonical) on `sdv.espn_content`. Pass `{ parsed: true }` to run the payload through its tidy.js parser; omit it for the raw response.

| Method | HTTP | Path params | Query params | Parser | Auth |
|---|---|---|---|---|---|
| `espn_content_league_news` / `espnContentLeagueNews` | `https://content.core.api.espn.com/v1/sports/{sport_slug}/{league_slug}/news` | `sport_slug`\*, `league_slug`\* | `limit`, `offset` | `parse_espn_content` | — |
| `espn_content_news` / `espnContentNews` | `https://content.core.api.espn.com/v1/sports/news` | — | `limit`, `offset` | `parse_espn_content` | — |
| `espn_content_story` / `espnContentStory` | `https://content.core.api.espn.com/v1/sports/news/{id}` | `id`\* | — | `parse_espn_content` | — |

### Returns — `espn_content_league_news` / `espnContentLeagueNews`

| col_name | type | description |
|---|---|---|
| `id` | integer | ESPN content id of the news story (e.g., 50115183). |
| `now_id` | character | ESPN Now feed identifier for the story, formed as a prefix plus the story id (e.g., "1-50115183"). |
| `content_key` | character | Composite content key combining the story id with version or type segments (e.g., "50115183-1-5-1"). |
| `data_source_identifier` | character | Hexadecimal data-source identifier (DSI) ESPN assigns to the story (e.g., "c96c3917bcaa5"). |
| `publishedkey` | character | Published key of the story as a string, typically matching its content id (e.g., "50115183"). |
| `type` | character | Content type of the news item (e.g., "HeadlineNews"). |
| `feed_display_type` | character | Display treatment the item uses in the news feed (e.g., "Default"). |
| `headline` | character | Main headline of the story. |
| `description` | character | Short summary or teaser text for the story. |
| `title` | character | Title of the story, often identical to the headline. |
| `link_text` | character | Alternate promotional text used when linking to the story, which can differ from the headline. |
| `categorized` | character | UTC timestamp when the story was categorized, as an ISO 8601 string (e.g., "2026-10-06T06:26:42Z"). |
| `originally_posted` | character | UTC timestamp when the story was first posted, as an ISO 8601 string. |
| `last_modified` | character | UTC timestamp of the story's most recent modification, as an ISO 8601 string. |
| `published` | character | UTC publication timestamp of the story, as an ISO 8601 string. |
| `root` | character | Lowercase root site section of the story (e.g., "nfl"). |
| `section` | character | Display name of the site section the story belongs to (e.g., "NFL"). |
| `images` | character | JSON-encoded list of image nodes attached to the story, each with fields such as id, type, name, credit, height, width and URL. |
| `related` | character | JSON-encoded list of related stories, each with fields such as id, headline, title, byline, images and links. |
| `categories` | character | JSON-encoded list of category tags on the story, such as topic, league, team or athlete nodes with their ids and descriptions. |
| `keywords` | character | JSON-encoded list of keyword strings tagged on the story (e.g., "news"). |
| `story` | character | Full story body as HTML markup, including embedded player and team links. |
| `allow_amp` | logical | Whether the story may be served as an AMP (Accelerated Mobile Pages) page. |
| `allow_ads` | logical | Whether advertising may be shown alongside the story. |
| `allow_comments` | logical | Whether reader comments are enabled on the story. |
| `allow_commerce` | logical | Whether commerce or affiliate modules may appear with the story. |
| `allow_content_reactions` | logical | Whether reader content reactions are enabled on the story. |
| `allow_search` | logical | Whether the story is eligible to appear in search results. |
| `byline` | character | Author credit for the story, as a name string. |
| `is_live_blog` | logical | Whether the story is a live blog. |
| `premium` | logical | Whether the story is premium (subscriber-only) content. |
| `links_api_self_href` | character | URL of the story's resource in ESPN's content API. |
| `links_app_sportscenter_href` | character | Deep link that opens the story in the ESPN SportsCenter app. |
| `links_mobile_href` | character | URL of the story on ESPN's mobile site. |
| `links_web_href` | character | URL of the story on ESPN's website. |
| `video` | character | JSON-encoded list of video clips attached to the story, each with fields such as id, headline, description, links, plays and categories. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_content_news` / `espnContentNews`

| col_name | type | description |
|---|---|---|
| `id` | integer | ESPN numeric identifier for the article. |
| `now_id` | character | ESPN 'now' feed id. |
| `content_key` | character | Internal content key. |
| `data_source_identifier` | character | Source-system identifier. |
| `publishedkey` | character | Published-content key for the article, carried as a string; usually the same as the article id (e.g., "49778940"). |
| `type` | character | Article type (Story, Media, HeadlineNews, etc.). |
| `feed_display_type` | character | Display treatment the article uses in ESPN feeds (e.g., "Default"). |
| `headline` | character | Article headline. |
| `description` | character | Article summary/description. |
| `title` | character | Article title as carried on the content record, often identical to the headline. |
| `link_text` | character | Promotional link text used when the article is linked from other pages, which may differ from the headline. |
| `categorized` | character | Timestamp (ISO 8601, UTC) recording when the article was categorized. |
| `originally_posted` | character | Timestamp (ISO 8601) when the article was originally posted. |
| `last_modified` | character | Last-modified timestamp (ISO 8601). |
| `published` | character | Publish timestamp (ISO 8601). |
| `root` | character | Lowercase root site section the article belongs to (e.g., "soccer"). |
| `section` | character | Display name of the site section the article is filed under (e.g., "Soccer"). |
| `images` | character | Article images (list, stringified). |
| `categories` | character | Article categories (list, stringified). |
| `keywords` | character | Article keyword tags (list, stringified). |
| `story` | character | Full article body as HTML markup, including inline placeholders such as photo tags. |
| `allow_amp` | logical | Whether the article may be served as an AMP (Accelerated Mobile Pages) page. |
| `allow_ads` | logical | Whether advertising may be shown alongside the article. |
| `allow_comments` | logical | Whether reader comments are enabled on the article. |
| `allow_commerce` | logical | Whether commerce placements are permitted on the article. |
| `allow_content_reactions` | logical | Whether reader content reactions are enabled on the article. |
| `allow_search` | logical | Whether the article is eligible to appear in search results. |
| `byline` | character | Author byline string as published by ESPN. |
| `is_live_blog` | logical | Whether the article is a live blog. |
| `premium` | logical | Whether the article is premium/paywalled. |
| `links_api_self_href` | character | ESPN API canonical self-link for the article resource. |
| `links_app_sportscenter_href` | character | SportsCenter app deep link. |
| `links_mobile_href` | character | Mobile article URL. |
| `links_web_href` | character | Web article URL. |
| `video` | character | Videos attached to the article (list, stringified), with fields such as `id`, `dataSourceIdentifier` and `cerebroId` for each video. |

_Rows are untyped `Row[]` (not parity-verified yet)._

### Returns — `espn_content_story` / `espnContentStory`

| col_name | type | description |
|---|---|---|
| `id` | integer | ESPN content id of the story (e.g., 49778940). |
| `now_id` | character | ESPN Now feed identifier for the story, formed as a prefix and the content id (e.g., "1-49778940"). |
| `content_key` | character |  |
| `data_source_identifier` | character |  |
| `publishedkey` | character | Published-content key of the story, carried as a string (e.g., "49778940"). |
| `type` | character | Content type of the item (e.g., "Story"). |
| `feed_display_type` | character | Display treatment the item gets in news feeds (e.g., "Default"). |
| `headline` | character | Main headline of the story. |
| `description` | character | Short summary or teaser text for the story. |
| `title` | character | Title of the story, often identical to the headline. |
| `link_text` | character | Text used when linking to the story, which can differ from the headline. |
| `categorized` | character | UTC timestamp, in ISO 8601 form, when the story was categorized in the content system. |
| `originally_posted` | character | UTC timestamp, in ISO 8601 form, of the story's original posting date. |
| `last_modified` | character | UTC timestamp, in ISO 8601 form, when the story was last modified. |
| `published` | character | UTC timestamp, in ISO 8601 form, when the story was published. |
| `root` | character | Root sport path of the story (e.g., "soccer"). |
| `section` | character | Site section the story belongs to (e.g., "Soccer"). |
| `images` | character | JSON-encoded list of image nodes for the story, each with id, type, name, credit, height, width and URL. |
| `categories` | character | JSON-encoded list of category tags (league, team, topic) attached to the story, with ids, descriptions and links. |
| `keywords` | character | JSON-encoded list of keyword strings tagged on the story. |
| `story` | character | Full HTML body of the story, including inline placeholder tags such as \<photo1\>. |
| `allow_amp` | logical | Whether the story may be served as an AMP page. |
| `allow_ads` | logical | Whether ads may be shown alongside the story. |
| `allow_comments` | logical | Whether user comments are enabled on the story. |
| `allow_commerce` | logical | Whether commerce or affiliate content is allowed on the story. |
| `allow_content_reactions` | logical | Whether user content reactions are enabled on the story. |
| `allow_search` | logical | Whether the story is eligible to appear in search. |
| `byline` | character | Author credit of the story (e.g., "Chris Wright"). |
| `is_live_blog` | logical | Whether the story is a live blog. |
| `premium` | logical | Whether the story is premium (subscriber-only) content. |
| `links_api_self_href` | character | URL of the story's own resource in ESPN's content API. |
| `links_app_sportscenter_href` | character | SportsCenter app deep link that opens the story. |
| `links_mobile_href` | character | URL of the story on ESPN's mobile site. |
| `links_web_href` | character | URL of the story on ESPN's website. |

_Rows are untyped `Row[]` (not parity-verified yet)._

_Generated by tools/codegen/generate.mjs from tools/codegen/endpoints/espn_content.yaml (vendored from sdv-py) — see [How this library is built](/docs/architecture/flat-vendored)._
