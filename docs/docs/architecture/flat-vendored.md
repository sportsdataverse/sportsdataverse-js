---
title: Native families (vendored)
sidebar_label: Native, vendored
sidebar_position: 2
---

# Native (non-ESPN) families — vendored from sdv-py

**Source of truth:** sportsdataverse-py's endpoint YAML for each family at the pinned commit
(`tools/codegen/vendor.yaml` → `families:`), with its returns schemas under
`tools/codegen/schemas/native/<family>/`. A family's YAML names the host, every endpoint's
path and params, its parser and its returns schema. `vendor.yaml` records per family which
sdv-py parsers the JS parsers are faithful ports of (`schema_compatible`), so a returns table
is attached only when it describes what the JS parser returns (fail-closed: no table beats a
wrong one). A family with `tools/codegen/overlay/<family>.yaml` gets JS-only endpoints and
patches merged on top.

<!-- gen:status -->
sdv-py pin: [`b388f4e60898`](https://github.com/sportsdataverse/sportsdataverse-py/commit/b388f4e6089851333772a596040aade81434f306).

| Family | wrappers |
|---|---:|
| `mlb` | 78 |
| `mlb_statcast` | 39 |
| `nhl_api_web` | 38 |
| `nhl_edge` | 35 |
| `nhl_stats_rest` | 21 |
| `nhl_records` | 44 |
| `nfl_api` | 15 |
| `sports247` | 12 |
| `sports247_site_pages` | 35 |
| `cbs` | 82 |
| `fox` | 38 |
| `yahoo` | 105 |
| `torvik` | 5 |
| `pff_api` | 68 |
| `nfl_pro` | 16 |
| `kenpom` | 30 |
| `bart_wbb` | 1 |
| `on3` | 78 |
| `asa` | 16 |
| `mls_api` | 14 |
| `nwsl_api` | 9 |
| `nba_stats` | 136 |
| `wnba_stats` | 113 |
| `nbagl_stats` | 94 |
| `sleeper` | 15 |
| `espn_fantasy` | 16 |
| `mfl` | 33 |
| `fleaflicker` | 13 |
| `nfl_ngs_trends` | 13 |
| `uefa` | 7 |
| `fifa` | 9 |
| `openligadb` | 11 |
| `football_data` | 3 |
| `f1` | 15 |
| `polymarket` | 14 |
| `kalshi` | 9 |
| `thesportsdb` | 12 |
| `espn_content` | 3 |
| `euroleague` | 15 |
| `genius` | 11 |
| `atrium` | 22 |
| `fiba_gdap` | 31 |
| `fiba_gamepage` | 6 |
| `nbl_rosetta` | 22 |
| `feb` | 11 |
| `laliganacional` | 11 |
| `cibacopa` | 4 |
| `cebl` | 12 |
| `pgatour` | 26 |
| `pll` | 19 |
| `nascar` | 17 |
| `indycar` | 6 |
| `motogp` | 9 |
| `openf1` | 18 |
| `ufc` | 4 |
| `boxerbook` | 4 |
| `open_boxing` | 4 |
| `sumo` | 13 |
| `world_rugby` | 10 |
| `nrl` | 8 |
| `champion_data` | 4 |
| `afl` | 8 |
| `squiggle` | 7 |
| `fivb` | 4 |
| `lovb` | 8 |
| `mlv` | 10 |
| `ncaa_gql` | 8 |
| `lpga` | 12 |
| `dpworld` | 4 |
| `wagr` | 11 |
| `let` | 13 |
| `wta` | 15 |
| `wpbl` | 15 |
| `ausl` | 8 |
| `unrivaled` | 9 |
| `nll` | 9 |
| `cricsheet` | 10 |
| `ufa` | 6 |
| `world_aquatics` | 16 |
| `sihf_api_web` | 33 |
| `del_esports` | 12 |
| `icehl_esports` | 12 |
| `eihl_esports` | 9 |
| `metal_esports` | 8 |
| `elh` | 8 |
| `liiga` | 23 |
| `shl` | 27 |
| `ha` | 11 |
| `nationalleague` | 17 |
| `magnus` | 11 |
| `khl_rest` | 14 |
| `khl_webcaster` | 9 |
| `vhl` | 13 |
| `scb` | 23 |
| `legabasket` | 19 |
| `lnp` | 10 |
| `acb` | 45 |
| `ibba` | 16 |
| `ibba_segev` | 6 |
| `vtb_infobasket` | 35 |
| `vtb_league` | 3 |
| `kls` | 10 |
| `kzs` | 23 |
| `lkl` | 14 |
| `tbf` | 32 |
| `plk` | 8 |
| `hunbasket` | 12 |
| `proa` | 12 |
| `aba` | 12 |
| `sportpress` | 28 |
| `sportality` | 25 |
| `wjbl` | 19 |
| `kbl` | 22 |
| `bleague` | 14 |
| `easl` | 18 |
| `tpbl` | 17 |
| `pleague` | 11 |
| `pleague_preciser` | 7 |
| `cba` | 27 |
<!-- /gen:status -->

**Translated families:** for 95 of these and the three `*_comps` families, listed in `tools/transpile/modules.json`, the code behind
the wrapper is not a hand port. `tools/transpile/py2ts.py` translates sdv-py's own request code and
parsers into `src/generated/py/*.ts`, on a runtime that behaves like Python (`src/py/`). One recorded
Python call per function (its requests, body, table, and what it does with a broken answer) is the
test: `test/translated.test.js` compares, and `npm run transpile:check` fails when a translated file
is edited or stale. sdv-py endpoint files that are not here are listed with the reason in `vendor.yaml`
(`not_ported:`).

**Generator step:** `generate.mjs` loads each `tools/codegen/endpoints/<family>.yaml`, applies
sdv-py's `name_pattern` / `qualifier` naming, and renders `src/generated/flat/<family>.ts` (a
written module, one `export const` per endpoint, typed `Wrapper` / `SectionedWrapper`),
`src/generated/params/<family>.ts`, and — for every endpoint the parser-parity harness verified
on a real sdv-py capture (`test/fixtures/py/parity_coverage.json`) — a row interface in
`src/generated/rows/<family>.ts`. The docs get a "Native API — family" section on the league
page (`docs/docs/<league>/reference/native.md`) or a standalone provider page
(`docs/docs/reference/<namespace>.md`), with a returns table and the row type per endpoint.

**Where output lands:** `src/generated/flat/`, `src/generated/rows/`, `src/generated/params/`,
the league `native.md` pages and `docs/docs/reference/<provider>.md`.

**CI drift gate:** `npm run vendor:check`, `npm run codegen:check`, `test/flat-contract.test.js`,
the parser-parity harness (`test/parsers/parity.test.js`) and `test/types/agreement.test.js`
(every parsed value on the committed captures against its generated row type).

**How to change it:** endpoints change in sdv-py, then re-vendor. A JS-only endpoint or a
different parser binding goes in the family's overlay. A translated family changes in sdv-py, the translator or
`src/py/`, then `npm run transpile`. A parser port that diverges from sdv-py's
drops the returns table through `schema_incompatible` in `vendor.yaml` rather than shipping a
wrong one.
