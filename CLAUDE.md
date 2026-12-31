<!-- START doctoc generated TOC please keep comment here to allow auto update -->
<!-- DON'T EDIT THIS SECTION, INSTEAD RE-RUN doctoc TO UPDATE -->

- [CLAUDE.md — sportsdataverse (Node.js) Development Guide](#claudemd--sportsdataverse-nodejs-development-guide)
  - [Package Overview](#package-overview)
  - [Commit Convention](#commit-convention)
  - [Branches](#branches)
  - [Build & Development Commands](#build--development-commands)
  - [Architecture](#architecture)
    - [Codegen pipeline (the heart of the repo)](#codegen-pipeline-the-heart-of-the-repo)
    - [Vendored families (one-way sync from sdv-py)](#vendored-families-one-way-sync-from-sdv-py)
    - [ESPN cross-league surface](#espn-cross-league-surface)
    - [Flat-API families (native + providers)](#flat-api-families-native--providers)
    - [OpenAPI → endpoint-YAML transform](#openapi--endpoint-yaml-transform)
    - [Parser layer](#parser-layer)
    - [Namespace assembly (`src/index.ts`)](#namespace-assembly-srcindexts)
  - [Project Structure](#project-structure)
  - [Key Coding Conventions](#key-coding-conventions)
  - [Common Pitfalls](#common-pitfalls)
  - [Documentation Maintenance](#documentation-maintenance)
    - [Docs-overhaul features (live guides, injector, grouped sidebar)](#docs-overhaul-features-live-guides-injector-grouped-sidebar)

<!-- END doctoc generated TOC please keep comment here to allow auto update -->

# CLAUDE.md — sportsdataverse (Node.js) Development Guide

## Package Overview

`sportsdataverse` (npm) is the SportsDataverse's **Node.js / TypeScript** client and
the sister to the Python package [`sportsdataverse-py`](https://py.sportsdataverse.org/)
and the SportsDataverse R packages (`hoopR`, `wehoop`, `cfbfastR`, `fastRhockey`,
`baseballr`, …). It provides tidy access to play-by-play, box score, schedule,
roster, standings, odds, and many other surfaces across the major leagues.

As of **v4.0.0** the package is a **cross-league ESPN client _plus_ a native
(non-ESPN) live-API client** with a tidy parser layer:

- **148 ESPN endpoint short names** generated for **52 leagues**,
  exposed as `espn_<league>_<short>` (snake) + `espn<League><Short>` (camelCase).
- **2737 flat-API wrappers across 126 families** — 45 merged onto a league namespace
  and 81 on standalone provider namespaces (see
  [Flat-API families](#flat-api-families-native--providers)). `npm run codegen` prints
  the current counts; take numbers from it, not from this file.
- A **parser layer** (`src/parsers/`): every wrapper returns raw JSON by default;
  `{ parsed: true }` returns a tidy array of flat, snake_cased row objects.

When this guide differs from the current repo, treat `CONTRIBUTING.md`, the endpoint
YAML under `tools/codegen/endpoints/`, and the test suite under `test/` as
authoritative.

- **License:** MIT
- **Author:** Saiem Gilani
- **Default / release branch:** `main`
- **Runtime:** Node **≥ 20.18.1**, **ESM-only** (`"type": "module"`), TypeScript
- **Packaging:** npm (`package-lock.json` committed); ships `dist/` only
- **Docs:** Docusaurus 3 on Vercel (`js.sportsdataverse.org`) with a live playground

## Commit Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(nhl): add nhl_edge skater-tracking wrappers
fix(parsers): handle empty boxscore in parse_summary
docs(reference): regenerate after odds_api endpoint add
refactor(codegen): split flat-API rendering out of generate.mjs
chore(deps): bump esbuild + re-lock
ci(actions): add Node 22 to the test matrix
```

Prefer scoped subjects (`feat(mlb): …`, `fix(cfb): …`). Use `type!:` or a
`BREAKING CHANGE:` footer for breaking changes. Split unrelated work into separate
commits.

**Hard rule: never add AI/assistant co-author trailers or "Generated with …"
lines.** Omit all `Co-Authored-By:` trailers referencing AI tools (Claude, Copilot,
Cursor, GPT, Gemini, …) and never add a "🤖 Generated with" line to commits or PR
bodies. The human author is the sole attributable contributor. This applies whether
the change was generated, refactored, or reviewed with AI assistance.

## Branches

- **`main`** — default and release branch. The committed `src/generated/**`,
  `docs/docs/reference/**`, and `docs/src/playground/endpoints.json` MUST be in sync
  with `tools/codegen/endpoints/*.yaml` (the drift gate enforces this in CI).

## Build & Development Commands

```sh
npm ci                  # install from the lockfile

npm run build           # tsc -> dist/
npm run typecheck       # tsc --noEmit
npm test                # c8 + mocha (no network) — runs `npm run build` first via pretest;
                        # c8 thresholds (lines / functions / branches) are a GATE: never lower them
npm run coverage:all    # re-report that run with generated runtime code counted (.c8rc.all.json, Codecov; GATE lines 99)
npm run coverage:generated  # the generated runtime modules alone; GATE on their functions floor
npm run coverage:translated # the modules translated from sdv-py (dist/generated/py); floors of their own
npm run transpile       # translate sdv-py's request code and parsers (SDV_PY_REPO=<checkout at the pin>)
npm run transpile:check # TRANSLATION GATE — fails if src/generated/py was edited or is stale (offline: LOCK.json)

npm run codegen         # regenerate src/generated + docs/docs/reference + playground JSON
npm run codegen:check   # DRIFT GATE — fails if committed generated output is stale
npm run vendor          # re-vendor sdv-py endpoint YAML + schemas (--ref <sha> | --offline)
npm run vendor:check    # VENDOR GATE — fails on a hand-edit to a vendored file (offline)
npm run schemas:captures        # rewrite the capture-derived fox/cbs/yahoo returns schemas
npm run schemas:captures:check  # CAPTURE-SCHEMA GATE — fails if those schemas drift from the parsers
npm run bundle:parsers  # esbuild the browser parser bundle for the playground
npm run docs:examples   # re-run every injected example + examples/*.mjs script, freeze output into the docs
npm run docs:examples:check # EXAMPLES GATE — fails if an injected block or examples-source.json is stale
# (`npm run docs` — root TypeDoc HTML — is local-only; the site's TypeDoc API pages are built
#  by docs/docusaurus.config.js from the entry points listed there, at `cd docs && npm run build`)

npm run api:report      # rewrite etc/*.api.md (API Extractor) — commit with any public-API change
npm run api:check       # API GATE — fails if etc/*.api.md no longer matches dist/*.d.ts
npm run pack:check      # npm pack, then attw + publint --strict against that tarball
```

- The API reports cover the two entry points (`etc/sportsdataverse.api.md`,
  `etc/sportsdataverse-parsers.api.md`). The default export is typed `Sdv`: one
  generated interface per namespace (`src/generated/namespaces.ts`) lists every wrapper
  and `@deprecated` pre-v4 alias, so a new wrapper changes the report; the generated row
  types (`src/generated/rows/`, `tools/codegen/row-types.mjs`) are listed too.
- Generated row types exist only for the parity-verified endpoints
  (`test/fixtures/py/parity_coverage.json`); the column rule is in
  `tools/codegen/row-types.mjs`, which classifies ids with the runtime's own
  `src/core/id_columns.ts`. `test/types/agreement.test.js` checks every parsed value of
  every committed capture against the GENERATED TypeScript; `test/types/surface.check.ts`
  holds the overloads (compiled against `dist/*.d.ts` by `test/types/namespaces.test.js`).
- Every wrapper has a generated params type (`src/generated/params/`, rule in
  `tools/codegen/param-types.mjs`: required path params, `number | string` for
  `int` / `str`, snake_case or camelCase names, the family's per-call controls), and
  every release loader a row type from sdv-py's vendored `schemas/loader_schemas.yaml`
  (`src/generated/loader_rows/`, rule in `tools/codegen/loader-types.mjs`;
  `test/types/loader-agreement.test.js` checks the real release fixtures against it).
- The build is `strict: true` over all of `src/` (`tsconfig.strict.json` equals it). No
  new `any`: type a dynamic payload `unknown` and narrow it.

- `test` runs Mocha against `test/**/*.test.js` with no network access, under c8.
- **Local docs build gotcha (Windows dev box):** `@swc/html`'s native addon refuses to load
  here, so `cd docs && npx docusaurus build` fails in the HTML minimizer. Build through a
  throwaway wrapper config that spreads the real one and sets `future.faster` to the flag
  object with `swcHtmlMinimizer: false`; delete the wrapper before
  committing (CI and Vercel build the real config). `npx docusaurus serve --port 3005
  --config <wrapper>` serves the result for screenshots.
- `prepare` / `prepublishOnly` build `dist/`; only `dist/` is published (`files:
  ["dist"]`).

## Architecture

### Codegen pipeline (the heart of the repo)

The library is **codegen-driven**. `tools/codegen/generate.mjs` reads the vendored
endpoint YAML in `tools/codegen/endpoints/*.yaml` (plus return schemas under
`tools/codegen/schemas/`) and, from that single source of truth, generates:

| Output | Path | Purpose |
|---|---|---|
| Runtime wrapper / league / alias / namespace tables | `src/generated/{wrappers,leagues,aliases,namespaces}.ts` | the TS the package imports at runtime; `namespaces.ts` types the default export |
| Written ESPN modules | `src/generated/espn/<league>.ts` (+ `index.ts` barrel) | one typed `export const` per endpoint per league, with TSDoc (`@param` typed + described, `@returns`, `@see`) |
| Written flat-API modules | `src/generated/flat/<family>.ts` (+ barrel) | one typed `export const` per native endpoint |
| Params + row types | `src/generated/params/*.ts`, `src/generated/rows/*.ts` (`row-types.mjs`, parity-verified endpoints only) | the `Espn<Short>Params` / `<Family><Endpoint>Row` types re-exported from the root |
| Capture-derived returns schemas | `tools/codegen/schemas/native/{fox,cbs,yahoo,yahoo_scores}/*.yaml` (`npm run schemas:captures`, `:check` gate; `regen-capture-schemas.mjs`) | the JS-owned schemas of the families whose parsers sdv-py's tables do not describe, re-derived from the registered parsers' rows on the committed real captures (test/fixtures/{cbs,fox,yahoo}); an endpoint with no capture is `unverified` |
| Release dataset loaders | `src/generated/loaders/<league>.ts`, `src/generated/loader_rows/<league>.ts` | one `load*` per `endpoints/releases.yaml` entry (`render-loaders.mjs`, `loader-types.mjs`; runtime `src/core/releases.ts`: hyparquet decode, `releases` transport family, 404-season skip, INT64 policy) |
| Utilities table | `src/generated/utilities.ts` | name -> category of every hand-written non-data export (`utilities.yaml`); `discover.listFunctions({ detail: true })` labels with it |
| Per-league docs dirs | `docs/docs/<league>/{index.md,_category_.json,reference/{site,core,web,fitt,cdn,additional,native,loaders}.md}` | sdv-py-style per-function reference blocks (params, returns table + row type, example) |
| Shared reference pages | `docs/docs/reference/{index,espn-parsed-returns,deprecations,<provider>}.md` (+ `_category_.json`) | the overview, one returns table per ESPN parser, the deprecated-names + breaking-changes page, standalone provider pages |
| Utilities docs | `docs/docs/utilities/{index,<category>}.md` | the catalogue of non-data exports (`utilities.mjs` reads signatures off the TS source) |
| Architecture status blocks | `docs/docs/architecture/*.md` (hand-authored prose; only the `<!-- gen:status -->` block is rewritten) | "How this library is built" |
| Docs metadata | `docs/src/generated/{reference-sidebar.js,coverage.json,description_coverage.json}` | the sidebar groups (`reference`, `architecture`, `utilities`), homepage coverage, column-description fill rates |
| Playground metadata | `docs/src/playground/endpoints.json` | the in-browser playground endpoint list |

Every generated docs page ends with a visible footer naming its source and linking
the matching `docs/docs/architecture/` page; pages whose surface
`tools/codegen/breaking.yaml` names open with a `:::danger Breaking in <version>`
admonition. Returns-table column descriptions resolve through
`tools/codegen/descriptions.mjs` (schema text -> sdv-py's vendored
`manual_column_descriptions.yaml` by schema key then `_global` -> the league's R
package in `r_column_descriptions.yaml` -> `_merged`); `npm run codegen` prints the
fill rate per family and `test/codegen-descriptions.test.js` holds the floor.

- `npm run codegen` **writes** those outputs.
- `npm run codegen:check` (`--check`) is the **drift gate**: it regenerates in-memory
  and exits non-zero if any committed output differs. This runs in CI; there is no local pre-commit hook, so run it yourself.
- **Never hand-edit generated files.** Every generated file carries an
  `AUTO-GENERATED by tools/codegen/generate.mjs — do not edit by hand` header. Edit
  the YAML (or the string-builder renderers in `generate.mjs` / `render-loaders.mjs` /
  `row-types.mjs` / `utilities.mjs` / `breaking.mjs` — there are no templates) and rerun
  `npm run codegen`; otherwise the drift gate goes red.

The generator is a pure file-in / file-out renderer — it makes **no network calls**.

### Vendored families (one-way sync from sdv-py)

sdv-py's codegen YAML is the **source of truth** for the shared families:
`espn_site_v2`, `espn_core_v2`, `espn_web_v3`, `espn_fitt_v3`, `espn_cdn`, `leagues`,
`mlb_statcast`, `nfl_api`, the four `nhl_*`, `mlb` (py `mlb_api`), `torvik`, `cbs`
(py `cbs_napi`), `yahoo` (py `yahoo_shangrila`), `fox` (py `fox_api`), `sports247`,
`sports247_site_pages`, `on3`, `nba_stats`, `wnba_stats` (and the other keyless /
subscription families listed in `vendor.yaml`), plus `endpoints/releases.yaml` (verbatim) and every returns
schema those families reference. `tools/codegen/vendor.mjs` derives them from a
pinned sdv-py commit:

- `tools/codegen/vendor.yaml` — the manifest: `source.ref` (the pin) and, per family,
  `from` (py stem), `names` (py short → JS short; avoid — v4 names are sdv-py's), `parsers`
  (py parser → `{js, schema_compatible}`), family `schema_compatible: true`,
  `parser_overrides` (JS short → JS parser), `schemas` (returns-schema path prefix
  rewrite). A `names`/`parsers`/`parser_overrides` key that matches no vendored
  endpoint fails the vendor (stale).
- **Returns-schema policy (fail-closed):** a returns table must describe what the
  JS parser returns. A py `returns_schema` is kept only when compatibility is
  DECLARED: family `schema_compatible: true` (only for families whose JS parsers
  are faithful ports: `mlb_statcast`, `nfl_api`, the four `nhl_*`) for a py parser
  name kept as-is, or a `parsers` entry with `schema_compatible: true` (`mlb`), and
  no `parser_overrides` entry. Otherwise it is dropped and the overlay attaches
  JS's own schema where one exists (CBS, Yahoo, torvik and two MLB endpoints keep
  JS's; ESPN carries none). `test/vendor.test.js` enforces it, and `vendor.mjs`
  refuses to vendor a py schema over a JS-owned one an overlay attaches.
- **Param transforms:** a vendored param may name an sdv-py runtime function in
  `transform:` (`format_nhl_season`, `bool_str`, `_bool_str`). They are ported in
  `src/core/transforms.ts` (+ a copy in `docs/src/playground/resolve.mjs`) and applied
  by both resolvers to the resolved path/query value; `generate.mjs` fails on a name
  not in `tools/codegen/param-transforms.mjs`. A new upstream transform = port it,
  list it there, add tests.
- `tools/codegen/vendor/upstream/` — the fetched py files, **verbatim**
  (`.gitattributes` `-text`), plus `REF` and `LOCK` (each file's git blob sha from
  the pinned tree; the fetch verifies every file against it). Never edit them.
- `tools/codegen/overlay/<family>.yaml` — JS-owned additions (`mlb`'s 14 JS-only
  endpoints, `fox`'s 5 deprecated dead routes kept under their pre-v4 names via
  `public_name:`; an addition needs a `path`) and patches (an entry
  whose `short` is vendored replaces those keys; never `parser`). A patch for a
  short that isn't vendored, or a patched key that already equals upstream, fails
  the vendor ("remove it"), so stale patches surface on the next sync. This is the
  ONLY place to change a vendored family in JS.
- `npm run vendor -- --ref <sha>` fetches (GitHub raw, or a local clone via env
  `SDV_PY_REPO`, read with `git cat-file` at the ref — never its working tree),
  re-derives, and deletes orphaned schemas; `--ref` bumps the pin only after the
  fetch succeeds. `npm run vendor -- --offline` re-derives from `vendor/upstream/`
  after an overlay/manifest edit. Then `npm run codegen`.
- `npm run vendor:check` (CI, next to `codegen:check`) is offline: it re-hashes
  `vendor/upstream/` against `LOCK` (an edited, missing or extra upstream file
  fails; fix by re-fetching), then re-derives and fails on any difference, an
  orphan schema, or a pin/upstream mismatch.
- `.github/workflows/vendor-sync.yml` bumps the pin to sdv-py `main` weekly and opens
  one sync PR.
- JS-owned (hand-maintained, not vendored): `odds_api`, `hockeytech`,
  `yahoo_scores`, `recruiting`, and `espn_parser_map.yaml`.
- New or changed shared endpoints land in **sdv-py first**. A new py parser name
  needs a `parsers` mapping (the flat-contract test fails on an unregistered name);
  a new ESPN short needs an `ESPN_ENDPOINT_PARSERS` entry + `espn_parser_map.yaml`.
  A sport that parses a short differently (sdv-py `_SPORT_PARSER_OVERRIDES`, e.g.
  golf scoreboard → `parse_leaderboard`) goes in `ESPN_SPORT_PARSER_OVERRIDES` and
  the map's `sport_overrides:` block; a per-league `endpoints:` allowlist in
  `leagues.yaml` limits which wrappers a league gets.
- CBS and Yahoo schemas (`schemas/native/{cbs,yahoo}/`) stay JS-owned (their parsers
  aren't py ports), so `_enrich_cbs_napi_schemas.mjs` / `gen-yahoo-schemas.mjs` still
  apply there.
- A flat endpoint may carry its own `host` (MLS's `sportapi` / `dapi` routes): `generate.mjs`
  uses `ep.host ?? doc.host`, and `flatHosts` stays the family host.

### Translated families (sdv-py's own code as TypeScript)

98 flat families (95 vendored ones and the three `*_comps`) are not ported by hand. `tools/transpile/py2ts.py` turns
sdv-py's request code, parsers and wrapper modules into `src/generated/py/*.ts`, which run on
`src/py/`, a runtime that behaves like Python (truthiness, `str()`, slices, `re`, `datetime`,
`json`, `lxml` / `bs4`, `requests` sessions, the parts of polars the parsers use).

- `tools/transpile/modules.json` lists the families, their modules, namespace, label and notes
  (credit lines, terms; shown on the reference page as "Access and credit"), the modules written
  by hand (`hand`) and the single functions that are (`override`, `src/py/overrides.ts`). A Python
  construct the translator does not know is an error, never a guess.
- `not_ported:` in `vendor.yaml` lists the sdv-py endpoint files JS does not have, each with its
  reason; `npm run vendor:check` fails on a new one that is in neither list. sdv-py's hand-written
  readers (Basketball-Reference, stats.ncaa.org, …) have no endpoint file and are not tracked.
- A new or changed translated function needs a record: `oracle.py --find <family>` from the sdv-py
  checkout. `test/translated.test.js` fails on a function that has none.
- `tools/codegen/competitions.mjs` writes the 254 basketball competition names (`fiba_wc_schedule`,
  `wbbl_pbp`, `lnb_standings`, …) from sdv-py's registry; `test/competitions.test.js` holds them to it.
- **Never edit `src/generated/py/`.** Fix sdv-py, `py2ts.py` or `src/py/`, then `npm run transpile`.
- Calls go `sdv.<ns>.<fn>` → `callFlat` → `callPy` (`src/py/call.ts`) → `drive` (`src/py/http.ts`).
  Python's code is synchronous, so `drive` runs it until it needs an answer, sends that request,
  and runs it again from the start with the answers so far. Code in `src/py/` must therefore give
  the same result when it runs twice.
- Tests: `tools/parity/translated/oracle.py` records one Python call per function with the requests
  it sent, the body, the table, and what it does when an answer is broken; `test/translated.test.js`
  compares (`SDV_TRANSLATED=afl,wta` limits it). `oracle.py --live <file> <family>` asks the
  providers for families that have no saved capture. `runtime_cases.py` + `test/py-runtime.test.js`
  hold `src/py/` to Python. A recorded answer cannot show a cookie, a redirect or a firewall:
  call a new source live once.
- Python's proxy variables (`SDV_PY_PROXY`, `GENIUS_PROXY`, `CBA_PROXY`) are not read: a proxy is
  the transport's (`configure({ transport })`). `khl_rest` uses the impersonating transport
  (`impit`) by default. These families stay off the docs playground.

### ESPN cross-league surface

ESPN endpoints come from five family YAML files — `espn_site_v2.yaml`,
`espn_core_v2.yaml`, `espn_web_v3.yaml`, `espn_fitt_v3.yaml`, `espn_cdn.yaml` (whose
endpoints carry an `include_prefixes` league allowlist and a family `fixed_params`
`xhr: 1`) — and feed the `WRAPPERS` table in
`src/generated/wrappers.ts`. The pattern is **one core, parameterized on
`(sport, league)` slugs**, wrapped once per URL family.

- **148 distinct short names** are exposed across **52 leagues** (`leagues.yaml`).
- Each wrapper is registered under BOTH its sdv-py snake_case name (py/R parity)
  and the camelCase form (idiomatic JS) — both resolve to the same function.
- **v4 names are sdv-py's.** `tools/codegen/generate.mjs` ports py's emit-time rename
  layer: ESPN `athlete`→`player`, `event`→`game` (`event_competitor*`→`game_team*`,
  `event_competition_X`→`game_X`), py's curated `espn_rename_map.yaml` (vendored),
  `athlete_stats`→`player_stats_v3` where py hand-writes a `player_stats`
  (`vendor.yaml` `py_reserved`), and flat families named by py's `name_pattern` /
  `qualifier` (`nhl_boxscore`, `nhl_web_pbp`, `nfl_standings`), never by file stem.
  Never hand-rename; a new py collision goes in `py_reserved` (test/naming.test.js
  compares against sdv-py's generated names at the pin: `tools/codegen/py_public_names.json`,
  derived by `npm run vendor` from the verbatim py modules in `vendor/upstream/py/`).
- **Pre-v4 names are deprecated aliases.** Every name in
  `tools/codegen/pre_v4_names.json` that a rename replaced is registered by
  `withDeprecatedAliases` (`src/core/deprecation.ts`) from `src/generated/aliases.ts`:
  it forwards to the v4 wrapper and warns once per name per process. The file holds
  two frozen snapshots — `published` (every name of the `sportsdataverse@3.0.0` npm
  tarball) and the later pre-v4 development names (`exports` / `namespaces`, read from
  the built package at origin/main 76b0d719e4) — and aliases derive from their union.
  Never regenerate or edit
  `pre_v4_names.json`; CBS's pre-v4 shorts are `legacy_short:` in `overlay/cbs.yaml`.
- Endpoints carry a **scope**: `universal` (every league), `ncaa` (college),
  `football` (NFL / CFB / UFL), `mlb`. Each league starts from the endpoints in its
  scope set. Three narrowers sit on top, all
  mirroring sdv-py `League.emits` (the ESPN contract tests apply the same rule): an endpoint's `include_prefixes` (league prefixes), its
  `exclude_leagues` (ESPN league **slugs** such as `usa.1`, not prefixes; `generate.mjs`
  rejects a non-slug), and a league's own `endpoints` allowlist in `leagues.yaml`.
- The `summary` endpoint is a **dispatcher** returning 21 sub-frames; it honours a
  `section` arg (omit → all sub-frames as a dict).
- Multi-league sports take an extra `league` slug, e.g.
  `sdv.soccer.espnSoccerScoreboard({ league: "eng.1" })`.

### Flat-API families (native + providers)

Non-ESPN, absolute-host live APIs are generated into a **separate** `FLAT_WRAPPERS`
table (so the ESPN table stays untouched). **2737 flat-API wrappers across 126
families** (YAML stems; `npm run codegen` prints the counts):

**45 league families** — merged onto their league namespace:

| Family (YAML stem) | Namespace | Host | Auth |
|---|---|---|---|
| `mlb` | `sdv.mlb.mlb*` | `statsapi.mlb.com` | keyless |
| `mlb_statcast` | `sdv.mlb.mlbStatcast*` | `baseballsavant.mlb.com` | keyless (date-chunked search) |
| `nhl_api_web` | `sdv.nhl.nhl*` (`nhlWeb*` on collision) | `api-web.nhle.com` | keyless |
| `nhl_edge` | `sdv.nhl.nhlEdge*` | `api-web.nhle.com/v1/edge` | keyless |
| `nhl_stats_rest` | `sdv.nhl.nhlStatsRest*` | `api.nhle.com/stats/rest` | keyless |
| `nhl_records` | `sdv.nhl.nhlRecords*` | `records.nhl.com` | keyless |
| `nfl_api` | `sdv.nfl.nfl*` | `api.nfl.com` | **bearer token minted automatically** (anonymous `WEB_DESKTOP`, cached + auto-renewed; `src/core/nfl_auth.ts`) |
| `pff_api` | `sdv.nfl.pffApi*` | `api.pff.com` | **caller's PFF Pro key** (`api_key` / `PFF_API_KEY`; `src/core/pff_api_runtime.ts`) |
| `nfl_pro` | `sdv.nfl.nflPro*` | `pro.nfl.com` | **caller's user-bound NFL+ token** (`token` / `NFLPRO_TOKEN`, else an id.nfl.com browser login with `email` / `password` or `NFLPRO_EMAIL` / `NFLPRO_PW` via the optional peer `playwright`; offset paging; `src/core/nfl_pro_runtime.ts`) |
| `kenpom` | `sdv.mbb.kenpom*` | `kenpom.com` | **caller's subscription login** (`KENPOM_EMAIL` / `KENPOM_PW`; impersonating transport, needs `impit`; `src/core/kenpom_runtime.ts`) |
| `mls_api` | `sdv.mls.mls*` | `stats-api.mlssoccer.com` (+ `sportapi` / `dapi` per endpoint) | keyless (browser UA + the site `Referer`; `src/core/keyless_runtime.ts`) |
| `nwsl_api` | `sdv.nwsl.nwsl*` | `api-sdp.nwslsoccer.com` | keyless (browser UA + `Referer`; composite ids keep their `::`) |
| `nba_stats` | `sdv.nba.nba_stats*` | `stats.nba.com` | keyless, but **TLS impersonation by default** (`impit`; plain clients hang, never retried on 403; `src/core/nba_stats_runtime.ts`); live tests only under `SDV_NBA_STATS_LIVE=1` |
| `wnba_stats` | `sdv.wnba.wnba_stats*` | `stats.wnba.com` | as `nba_stats` |

The subscription families (`pff_api`, `nfl_pro`, `kenpom`) and the impersonation-only
ones (`nba_stats`, `wnba_stats`, both 247Sports stems) are never on the docs
playground or its proxy allowlist (`NO_PLAYGROUND_FAMILIES` in `generate.mjs`). KenPom's HTML parser needs cheerio, so it is node-only:
`src/parsers/kenpom.ts` registers it with `registerParser` on import instead of
listing it in the browser-safe `_registry.ts` (`NODE_ONLY_PARSERS`).

**81 provider families** — standalone `sdv.<ns>.*` namespaces (NOT leagues; 68
namespaces), each getting its own generated reference page:

| Family | Namespace | Auth |
|---|---|---|
| The Odds API (`odds_api`) | `sdv.odds.*` | `apiKey` query param (caller-supplied) |
| 247Sports (`sports247` + `sports247_site_pages`, vendored) | `sdv.sports247.*` | **guest JWT minted automatically** (`sports247`; `src/core/sports247_runtime.ts`); both need the impersonating transport (`impit`) and stay off the playground |
| 247Sports, old (`recruiting`, `api.247sports.com`) | `sdv.recruiting.*` | **deprecated** (host answers 500; one `DeprecationWarning` per method, naming its `sports247` replacement) |
| CBS Sports (`cbs`) | `sdv.cbs.*` | keyless |
| Fox Sports (`fox`, vendored from py `fox_api`) | `sdv.fox.*` (`fox_api_*`; pre-v4 `fox_*` are deprecated aliases) | public `apikey` + `api-version` query (defaulted; `scorechip` and `foxpolls` send no `api-version`) |
| Yahoo Sports (`yahoo_scores` + `yahoo`) | `sdv.yahoo.*` | keyless (browser-y `Origin`/`Referer` headers) |
| HockeyTech / LeagueStat (`hockeytech`) | `sdv.hockeytech.*` | keyless; **league-parameterized** (`league` slug) |
| BartTorvik / T-Rank (`torvik` + `bart_wbb`, women's) | `sdv.torvik.*` | keyless (needs a browser-like UA) |
| On3 Recruit Database (`on3`, vendored) | `sdv.on3.*` | keyless |
| American Soccer Analysis (`asa`, vendored) | `sdv.asa.*` | keyless |

`FLAT_API_NAMESPACES` in both `src/index.ts` and `generate.mjs` maps each stem to its
namespace — **keep the two copies in sync**. `standaloneFlatNamespaces()` in
`generate.mjs` decides which namespaces are providers (not leagues) and renders them
their own standalone reference page.

**HockeyTech + BartTorvik (HockeyTech is JS-owned, `torvik` vendored with JS parsers):**

- **HockeyTech / LeagueStat** (`sdv.hockeytech.*`, 16 endpoints: `seasons`,
  `schedule`, `scorebar`, `teams`, `team_roster`, `player_stats`, `player_game_log`,
  `player_search`, `stats`, `transactions`, `playoff_bracket`, `standings`, `leaders`,
  `game_shifts`, `pbp`, `game_summary`). One feed gateway (`/feed/index.php`) serves
  every league; the wrapper carries a `league` slug for **20 leagues** (PWHL, AHL, OHL,
  WHL, QMJHL and 15 minor / junior leagues; the registry is `HOCKEYTECH_LEAGUES`).
  Hosts: `lscluster.hockeytech.com` (+ `cluster.leaguestat.com` for QMJHL). The
  `src/core/hockeytech_runtime.ts` getter (registered as `hockeytechGet` in
  `GETTER_OVERRIDES`) unwraps the JSONP envelope (`angular.callbacks._N({…})`)
  before `JSON.parse`, switches the `gc` feed to `tab=` (not `view=`), applies a
  PWHL play-by-play key override, and injects each league's `client_code` / `key` /
  `site_id` (overridable via `SDV_<LEAGUE>_API_KEY`). It sends the configured
  User-Agent (`configure({ userAgent })`), no family override.
  **A failed fetch is never an empty result:** an empty or unparseable body, or
  HockeyTech's HTTP-200 error sentinel (`{"error": …}`, `{"SiteKit"|"GC": {"Undefined": …}}`),
  throws `AssetFetchError`; HTTP 404 throws `NoDataError`, any other HTTP failure
  `AssetFetchError`. The ONE reply that means "nothing here" is the plain-text
  `Feed type access denied.` (e.g. MJHL's key has no gamecenter access): `{}`, so
  the parsers return `[]` as sdv-py does. Analytics ported from sdv-py
  (`src/analytics/hockeytech*.ts`) add per-league `<lg>_game_shifts` / `<lg>_pbp` /
  `<lg>_player_toi` / `<lg>_game_corsi` plus league-parameterised `hockeytech_*` forms.
  Ported from `fastRhockey`'s `hockeytech_*.R` + sdv-py's `sportsdataverse/hockeytech/`.
- **BartTorvik / T-Rank** (`sdv.torvik.*`, 5 endpoints: `ratings`, `team_factors`,
  `game_stats`, `player_stats`, `game_schedule`) from `barttorvik.com`. The
  `src/core/torvik_runtime.ts` getter (`torvikGet`) sends a browser-like User-Agent
  (barttorvik rejects default programmatic UAs) and returns the raw body so each
  parser branches on format — CSV via papaparse, or `JSON.parse` of the
  **headerless positional column arrays** (31 / 55 / 67 fields, ported verbatim
  from `hoopR`'s `torvik_*.R`).

**Getter-runtime override convention.** The flat dispatch (`src/leagues/_make_flat.ts`)
defaults to the shared **JSON-only** no-auth getter (`src/core/client.ts` `get`). A
family that needs non-JSON bodies (CSV/HTML), envelope unwrapping (JSONP), per-league
credential injection, or custom request shaping registers its own getter in
`GETTER_OVERRIDES` keyed by `api` stem — `hockeytechGet`, `torvikGet`, and the MLB
Statcast getter (the JS analog of sdv-py's `mlb_statcast_runtime`) all use this hook.
The getter signature matches `get(url, config) => Promise<...>` so it slots in
transparently.

### OpenAPI → endpoint-YAML transform

`tools/codegen/from-openapi.mjs` turns a canonical **OpenAPI 3.x** spec (the
`sdv-swagger` collection; also handles Swagger-2 `host`+`basePath`) into a flat-API
endpoint-YAML **skeleton** in the shape of `odds_api.yaml` / `nfl_api.yaml`. It:

- emits only `GET` operations as wrappers;
- derives a stable snake_case `short` from `operationId` (else from the path),
  de-duplicating collisions;
- resolves `$ref` params against `components.parameters`, merges path-item + operation
  params, and rewrites path tokens to snake_case to match param names;
- sets top-level `auth: true` only for bearer / header-token schemes.

The output is a **skeleton**: `parser:` is a `parse_<api>_<short>` placeholder and
`returns_schema:` a `native/<api>/<short>` placeholder. Real parsers
(`src/parsers/<api>.ts`, registered in `_registry.ts`) and schemas
(`tools/codegen/schemas/native/<api>/*.yaml`) are authored by hand on top. CLI:
`node tools/codegen/from-openapi.mjs <spec.yaml> --api <stem> [--out <path>]`. This
transform is what made the provider families largely mechanical to add.

### Parser layer

`src/parsers/` registers one parser per endpoint. **Contract:**

- A parser is a function `(raw) => rows[]` — a tidy array of flat, snake_cased row
  objects. Nested fields are flattened by the in-house `normalize` (the JS analog of
  pandas `json_normalize`); keys are snake_cased via `snakeCase`.
- Empty / malformed payloads return `[]` (or a zero-row frame), never throw — callers
  can chain without null checks.
- The dispatch is **strictly additive**: a wrapper returns the **raw** payload by
  default; passing `{ parsed: true }` runs the registered parser. Omitting the kwarg
  preserves the raw return for every existing caller. This mirrors
  `sportsdataverse-py`'s `return_parsed=True`.
- ESPN parsed dispatch is a port of py's `_common_espn_parsers` — **43 parsers**
  (scoreboard / standings / rosters / leaders / athlete deep-dives / FPI / the
  21-sub-frame `summary` dispatcher + two generics for Core v2 list + single-resource,
  plus 4 for the ESPN CDN pages: `parse_cdn_game` runs `summary` on a game page's
  `gamepackageJSON`, so `cdn_playbyplay` / `cdn_boxscore` honour `section` like
  `summary` (`SECTIONED_ENDPOINTS`); `parse_cdn_scoreboard` / `parse_cdn_schedule`
  run the scoreboard parser on `content.sbData` / `content.schedule`;
  `parse_cdn_rankings` gives one row per poll entry). All 148 ESPN shorts route
  through these (`ESPN_ENDPOINT_PARSERS`). MMA, racing and tennis add 18 parsers of
  their own (`ESPN_SPORT_PARSER_OVERRIDES`; py's `{mma,racing,tennis}_espn_parsers`),
  held to py's output by `test/parsers/espn-sports.test.js`.
- The browser-safe barrel is `src/parsers/browser.ts`. It transitively imports
  only `_normalize`, sibling parser modules, and `papaparse` (all browser-safe —
  no node-only HTTP deps). `npm run bundle:parsers` esbuilds it into the
  playground so parsing happens client-side. **Rebundle whenever a parser
  changes.** The public `sportsdataverse/parsers` subpath export is
  `src/parsers/index.ts` = `browser.ts` + the two node-only KenPom HTML parsers
  (cheerio), which register themselves in `PARSERS` on import (`NODE_ONLY_PARSERS`).

### Namespace assembly (`src/index.ts`)

The default export `sdv` is assembled as:

1. Start from the **legacy** hand-written services (`cfb, mbb, mlb, nba, ncaa, nfl,
   nhl, tennis, wbb, wnba` from `src/services/`) — these preserve pre-3.0 convenience
   methods like `sdv.nba.getPlayByPlay(...)`.
2. Merge the generated ESPN wrappers onto each league via `makeLeagueModule(cfg)` for
   every `cfg` in `LEAGUES`, adding new namespaces (soccer, cricket, ufl, …) where no
   legacy service exists.
3. Merge the flat-API wrappers via `makeFlatModule` AFTER the ESPN merge (additive,
   never clobbering) using `FLAT_API_NAMESPACES`; provider stems land on standalone
   namespaces.
4. Merge `mlb_statcast_extra` (hand-written date-chunked search) onto `sdv.mlb`.

Named, tree-shakeable re-exports include `LEAGUES`, `WRAPPERS`, `FLAT_WRAPPERS`,
`makeLeagueModule`, `makeFlatModule`, `normalize`, `PARSERS` / `parserFor`, the
NFL-auth helpers, and `export * as tidy from '@tidyjs/tidy'`.

## Project Structure

```
src/
  core/           # espn.ts (ESPN dispatch), client.ts (FLAT_HOSTS), flat.ts,
                  # nfl_auth.ts (bearer mint), types.ts
  generated/      # AUTO-GENERATED — wrappers.ts, leagues.ts (do NOT hand-edit)
  leagues/        # _make.ts (ESPN league module), _make_flat.ts (flat module),
                  # mlb_statcast_extra.ts
  parsers/        # parser layer + index.ts barrel (sportsdataverse/parsers export)
  services/       # legacy hand-written per-sport scrapers (preserved)
  index.ts        # namespace assembly + default export
tools/codegen/
  generate.mjs    # the codegen entry point (writes generated + docs + playground)
  vendor.mjs      # one-way sdv-py -> JS sync (vendor.yaml, overlay/, vendor/upstream/)
  from-openapi.mjs# OpenAPI 3.x spec -> endpoint-YAML skeleton
  endpoints/*.yaml# SOURCE OF TRUTH (espn_* families + flat-API stems + leagues.yaml)
  schemas/        # return schemas consumed by the docs renderer
  *.mjs           # renderers (render-loaders, returns-tables, row-types, utilities,
                  # architecture, breaking, descriptions, sources) — there are NO templates
docs/             # Docusaurus 3 site (reference subtree is generated; rest authored)
test/             # Mocha no-network tests (test/**/*.test.js)
examples/         # NN_<topic>.mjs runnable scripts; _offline.mjs (fixture transport),
                  # _resolve.mjs (node --import preload: `sportsdataverse` -> dist/,
                  # `@sportsdataverse/*` are devDependencies), _util.mjs, README.md
package.json      # ESM, engines.node >= 20.18.1, scripts, exports (. and ./parsers)
tsconfig.json, typedoc.json
```

## Key Coding Conventions

- **ESM-only.** `"type": "module"`; use `import` / `export`, no `require`, and
  include the `.js` extension in relative import specifiers (TS NodeNext). No CommonJS
  entry point is published.
- **Dual-case naming.** Generated wrappers are registered under snake_case (py/R
  parity) AND camelCase (idiomatic JS canonical) — both resolve to the same function.
  Params accept snake_case or camelCase.
- **The drift gate must stay green.** After editing any `tools/codegen/endpoints/*.yaml`
  (or a renderer), run `npm run codegen` and commit the regenerated
  `src/generated/**`, `docs/docs/reference/**`, and playground JSON together.
  `npm run codegen:check` must pass.
- **`{ parsed: true }` is additive.** Never change a wrapper's default (raw) return.
  Add or fix the registered parser; leave the raw path alone.
- **Parser contract.** `(raw) => rows[]`, `[]` on empty, snake_cased flat rows via
  `normalize`. New flat-API families: author `src/parsers/<api>.ts`, register in
  `src/parsers/_registry.ts`, add returns schemas under
  `tools/codegen/schemas/native/<api>/`.
- **New flat-API family workflow.** Run `from-openapi.mjs` to get a YAML skeleton →
  drop it in `tools/codegen/endpoints/` → add the stem to `FLAT_API_FILES` /
  `FLAT_API_NAMESPACES` / `FLAT_API_META` in `generate.mjs` and the
  `FLAT_API_NAMESPACES` copy in `src/index.ts` → author parsers + schemas →
  `npm run codegen` → `npm run bundle:parsers` (if parsers are browser-relevant).
- **Tests are no-network.** Mocha + `should`. Use captured fixtures; don't hit live
  APIs in the default suite.
- **Fully typed.** New modules ship param + return types; `npm run typecheck` must be
  clean.

## Common Pitfalls

- **Don't hand-edit a vendored YAML or schema** (header `VENDORED from …`, or any
  file under a vendored family): `vendor:check` fails and `npm run vendor` clobbers
  it. Change it in sdv-py, or via `tools/codegen/overlay/<family>.yaml`.
- **Don't hand-edit `src/generated/**` or `docs/docs/reference/**`.** They're
  codegen-owned; the drift gate will fail and your edit will be clobbered on the next
  `npm run codegen`. Edit the YAML / renderer instead.
- **Rebundle parsers when they change.** The playground runs the esbuild bundle, not
  `src/parsers` directly — `npm run bundle:parsers` after any parser edit, or the
  browser playground serves stale parsing logic.
- **Keep `FLAT_API_NAMESPACES` in sync** between `generate.mjs` and `src/index.ts`. A
  mismatch routes a family's wrappers to the wrong namespace (or a missing one).
- **Legal comments in the bundle.** `bundle:parsers` uses
  `--legal-comments=eof`; don't strip the license footer from
  `docs/src/playground/parsers.bundle.mjs`.
- **Rate-limit live captures, not codegen.** `generate.mjs` makes no network calls.
  When capturing fixtures from ESPN Core v2 / providers, keep parallelism low —
  ESPN Core v2 in particular 403s under load.
- **NFL.com token is auto-minted.** `sdv.nfl.nfl*` (the NFL.com family) mints an anonymous
  `WEB_DESKTOP` bearer token (cached + auto-renewed in `src/core/nfl_auth.ts`); don't
  add a credential requirement or re-implement the mint.
- **The `{ parsed: true }` kwarg must never change the raw default.** Adding a parser
  is additive; verify a raw call still returns the untouched payload.
- **JSON imports need an explicit import attribute.** The Vercel proxy
  (`docs/api/run.mjs`) imports `endpoints.json` with `with { type: 'json' }` — Vercel
  traces (not bundles) the function, and native ESM fails to load the module without
  it. Don't drop the attribute (and don't use the deprecated `assert { type: 'json' }`).

## Documentation Maintenance

- The Docusaurus site lives under `docs/`. The per-league dirs (`docs/docs/<league>/`),
  the provider / shared reference pages (`docs/docs/reference/`), the utilities catalogue
  (`docs/docs/utilities/`), `docs/src/generated/` and the playground metadata are
  **generated** — never hand-edit them. Conceptual pages outside those dirs
  (`docs/docs/intro.mdx`, `docs/docs/sources.mdx`, `guides/`, `tutorials/`) are hand-authored and survive
  regeneration; `docs/docs/architecture/` is hand-authored prose whose
  `<!-- gen:status -->` block codegen rewrites (so `codegen:check` guards it).
- `CONTRIBUTING.md` is the canonical contributor onboarding file.
- `README.md` carries Install / Quick start / Architecture and the companion-package
  cross-links.
- Verify the docs build with `cd docs && npx docusaurus build` (`onBrokenLinks: 'throw'`)
  before shipping doc-affecting changes (see the local swc gotcha above).
- **Sidebar order** (`docs/sidebars.js`, hand-written): Getting started → Sources & coverage →
  How this library is built → Guides → Tutorials → Playground → Reference (by sport, generated)
  → Utilities (generated) → API reference (TypeDoc) → Changelog. The Guides category index
  has the stable slug `/docs/guides`; there is ONE quickstart (`guides/01-quickstart.mdx`,
  served at `/docs/guides/quickstart`) — `@docusaurus/plugin-client-redirects` sends the old
  `/docs/guides/01-quickstart` and `/docs/tutorials/quickstart` there. Removing a page means
  adding a redirect, not leaving a 404.
- **Sources-first.** Codegen writes `docs/src/generated/sources.json` (`tools/codegen/sources.mjs`:
  one row per upstream source — host, families with counts, leagues, `auth`, `ownership`,
  parity verified/total, description fill, docs path). `docs/src/components/SourcesCovered`
  renders it: `<SourcesCovered/>` on the homepage, `intro.mdx` and `sources.mdx`,
  `<SourcesCovered league="nba"/>` at the top of every generated league index (the
  generator emits the MDX import). `intro.mdx` quotes its counts as `{sources.totals.*}`
  expressions, so `test/doc-counts.test.js` no longer scans it; `test/docs-sources.test.js`
  holds the JSON to the registries. A new native family must be on a row in `SOURCES`
  (sources.mjs) or codegen throws.

### Docs-overhaul features (live guides, injector, grouped sidebar)

The docs site grew a literate-docs / live-runner layer. Five pieces, each
**data-driven or codegen-owned** so they self-maintain:

- **Sport-grouped reference sidebar is codegen-owned — never hand-edit it.**
  `tools/codegen/generate.mjs` emits `docs/src/generated/reference-sidebar.js`,
  which nests every ESPN league reference doc under a collapsible category named
  for its `sport` (read from `tools/codegen/endpoints/leagues.yaml`) plus a
  "Providers" group; `docs/sidebars.js` just `require()`s it. It carries an
  `@generated … do not edit by hand` header and is **drift-guarded** by
  `npm run codegen:check`. To regroup a league, edit `leagues.yaml` (its `sport`
  field) or the `SPORT_ORDER` in `generate.mjs`, then `npm run codegen` — don't
  touch the generated file or `sidebars.js`. The generated module exports three groups
  (`reference`, `architecture`, `utilities`) that `sidebars.js` places. Each league's
  reference is a per-league directory (`docs/docs/<league>/reference/*.md`) nested under
  its sport; standalone providers stay flat `docs/docs/reference/<ns>.md` pages.

- **`<RunCell>` is an embeddable live runner for `.mdx` guides.**
  `docs/src/components/RunCell/index.jsx` is a compact single-endpoint slice of
  the full `<Playground>`: editable params → resolved GET URL → **Run** (via the
  `/api/run` proxy) → raw JSON or a tidy parsed table. It is SSR-safe and reuses
  the playground's own `resolve.mjs` + `parsers.bundle.mjs` verbatim. It handles
  every endpoint kind — ESPN (incl. `leagueParam` leagues like soccer), the
  `summary` section selector, every flat family, enum dropdowns, and non-JSON
  Statcast CSV/HTML. Drop it inline in any guide: `import RunCell from
  '@site/src/components/RunCell'` then `<RunCell league="nba"
  endpoint="espn:scoreboard" parsed />`.

- **Build-time output injector freezes real parsed tables into guides.**
  `tools/docs/inject-outputs.mjs` reads the manifest `tools/docs/examples.mjs`
  and writes the first few rows × cols of each example's **real** parsed output
  as a markdown table between `<!-- inject:example:<id> -->` …
  `<!-- /inject -->` markers in the target guide. It runs the SAME committed
  `parsers.bundle.mjs` the playground uses, is **deterministic** (committed
  fixtures, no network), and covers ESPN array frames, flat families, and the
  `summary` dispatcher (`espn` / `flat` / `espn-summary` families). Scripts:
  `npm run docs:examples` (write) and `npm run docs:examples:check` (drift gate,
  wired into `.github/workflows/ci.yml`). **After changing `src/parsers/**` (then
  `npm run bundle:parsers`) or the example manifest, run `npm run docs:examples`
  and keep `docs:examples:check` green** — it is a CI gate. A no-network
  consistency guard lives in `test/docs-examples.test.js`.

- **Programmatic homepage + Playground links are data-driven.**
  `docs/src/pages/index.js` is a hero (Get started / Tutorials / Playground), the
  `<SourcesCovered/>` grid (`docs/src/generated/sources.json`) and the leagues-by-sport
  chips from `docs/src/generated/coverage.json`, so adding a source / league / provider and
  re-running `npm run codegen` updates the home page with no bespoke edit. The navbar and
  footer carry **Docs / News / Tutorials / Playground** (`docs/docusaurus.config.js`).

- **Examples + tutorials are one artefact.** `examples/NN_<topic>.mjs` scripts run offline
  by default (`_offline.mjs` serves `test/fixtures/**` by URL through `configure({ transport })`;
  `SDV_LIVE=1` goes live) and resolve the package without an install
  (`node --import ./_resolve.mjs <script>`; the `9x_*` scripts take `@sportsdataverse/{sdvplot,sporty,sdvtables}`,
  Plot, jsdom and resvg from the root devDependencies).
  The injector's `script` family (`tools/docs/examples.mjs`) freezes each script's source and
  stdout into `docs/docs/tutorials/<topic>.mdx` (artifacts to `docs/static/examples/`);
  `tools/docs/examples-source.mjs` writes `docs/src/generated/examples-source.json` for the
  StackBlitz button. `test/examples.test.js` runs every script; `docs:examples:check` gates
  the frozen output. A new tutorial = a script + a manifest entry + a page with the markers.
  **Not gated:** PNG artifacts (their bytes depend on the machine's fonts; refresh with
  `node tools/docs/inject-outputs.mjs --png` after looking at them) and the output of `96_*`, which needs
  playwright and prints `skipped:` without it. The PNGs of 93, 95 and 97 are not listed in
  `tools/docs/examples.mjs`: they come from a live run and are committed by hand.

- **llms.txt.** `docusaurus-plugin-llms` emits `llms.txt`, `llms-full.txt` and a `.md` beside
  every page at build; TypeDoc's `docs/api/**` is ignored in all three (the codegen reference
  covers every wrapper). `test/docs-llms.test.js` pins the config by reading its source.
  The local search (`@easyops-cn/docusaurus-search-local`) likewise ignores `docs/api/**`.

- **Live blocks + StackBlitz.** ```` ```jsx live ```` blocks run through
  `@docusaurus/theme-live-codeblock` with the swizzled `docs/src/theme/ReactLiveScope`
  (the parsers bundle, `fetchViaProxy(requestBody)`, `resolve` + `endpoints`, `<Table/>`,
  React) — see `guides/live-blocks.md`; react-live cannot `import`, so package snippets stay
  `<RunCell>`s. `docs/src/components/OpenInStackBlitz` opens a snippet as a Node project
  (`@stackblitz/sdk`, loaded on click) under every tutorial script and in the quickstart;
  RunKit is gone.

- **The `/api/run` proxy is what makes RunCell + the playground live.** It is a
  Vercel serverless function (`docs/api/run.mjs`) — host-allowlisted, with
  server-side NFL.com token minting and content-type passthrough. RunCell and the
  playground are no-ops without it; locally you need the proxy running for a live
  Run (the committed injected tables and the `build` itself need no network).

## Cheat sheet

There is a printable one-page reference for this package at
<https://sportsdataverse.org/cheatsheets/sportsdataverse-js.pdf>, one of [a set covering every SportsDataverse package](https://sportsdataverse.org/cheatsheets).
Keep it in mind when adding or renaming an exported function: the sheet is a
hand-built canvas, so a surface change means the sheet needs a revision too.
