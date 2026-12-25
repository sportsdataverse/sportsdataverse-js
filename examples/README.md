# Runnable examples

One script per topic, `NN_<topic>.mjs`. Each prints one to three small tables and
runs **offline by default** against the captured fixtures under `test/fixtures/`
(`_offline.mjs` installs a `configure({ transport })` that serves them by URL;
an unrouted URL throws so nothing silently returns `{}`). Set `SDV_LIVE=1` to hit
the real hosts instead. Every script is also a docs tutorial
(`docs/docs/tutorials/`) whose output + source the injector freezes
(`npm run docs:examples`).

```sh
cd examples
node --import ./_resolve.mjs 01_nba_scoreboard_to_table.mjs            # offline, no install needed
SDV_LIVE=1 node --import ./_resolve.mjs 01_nba_scoreboard_to_table.mjs # live
```

`_resolve.mjs` is a preload that resolves `import sdv from 'sportsdataverse'` to
this repo's `dist/` (run `npm run build` at the root first), so the scripts stay
copy-pasteable and need no install here. `npm install` in this directory
(`package.json` links the package with `file:..`) is an optional convenience for
plain `node NN_*.mjs`.

| Script | Sources |
| --- | --- |
| `01_nba_scoreboard_to_table.mjs` | ESPN site v2 scoreboard |
| `02_nba_pbp_shots.mjs` | ESPN site v2 summary (plays, the measured shot-coordinate frame) |
| `03_wnba_standings.mjs` | ESPN v2 standings |
| `04_nfl_schedule_and_standings.mjs` | ESPN site v2 scoreboard + v2 standings, joined on `team_id` |
| `05_cfb_rankings_and_pbp.mjs` | ESPN CDN rankings + playbyplay (drives / drive_plays / scoring_plays) |
| `06_college_basketball_torvik_and_espn.mjs` | BartTorvik CSV + ESPN summary box scores |
| `07_mlb_statcast_and_stats_api.mjs` | Baseball Savant CSV leaderboard + MLB Stats API |
| `08_nhl_api_web_and_edge.mjs` | NHL api-web standings / play-by-play + EDGE landing |
| `09_hockeytech_pwhl_corsi.mjs` | HockeyTech (PWHL) pbp, shifts, Corsi analytics |
| `10_soccer_cross_league.mjs` | ESPN soccer with the `league` param + CDN scoreboard |
| `11_providers_odds_math.mjs` | The Odds API historical snapshot + `sdv.odds` market math |
| `12_release_loaders.mjs` | GitHub-release parquet loaders (`load*`, the string-id rule) |
| `13_discover_and_utilities.mjs` | `listFunctions` / `findTeam` / `sportsdataverse/parsers` |
| `90_sdvplot_shot_chart.mjs` | ESPN plays → sporty court → SVG (sdvplot-js, below) |
| `91_sdvplot_standings_colors.mjs` | ESPN standings → bar chart in team colours (sdvplot-js) |
| `92_sdvplot_roster_table.mjs` | ESPN roster → HTML table with headshots + logo (sdvplot-js) |
| `93_scores_card_action.mjs` | ESPN scoreboard → scores card PNG for a nightly GitHub Action (sdvplot-js + `@resvg/resvg-js`; workflow in `workflows/`) |
| `94_sdvplot_shots_vs_league.mjs` | ESPN plays + the 2023-24 league snapshot → hexagons vs league → PNG (sdvplot-js, Plot, jsdom, resvg) |
| `95_rankings_ladder_action.mjs` | ESPN CDN rankings → AP Top 25 ladder PNG for a weekly GitHub Action (sdvplot-js + `@resvg/resvg-js`; workflow in `workflows/`) |
| `96_sdvplot_nfl_standings_table.mjs` | ESPN NFL standings → two sdvtables tables → PNG (sdvplot-js, playwright + chromium) |
| `97_sdvplot_player_gamelog.mjs` | ESPN player game log → rolling form chart → PNG (sdvplot-js, Plot, jsdom, resvg) |

`test/examples.test.js` runs every script offline (exit 0 + at least one table).

## The `9x` scripts

They use the plotting packages of [sdvplot-js](https://plot.sportsdataverse.org):
`@sportsdataverse/sdvplot` (team colours, logo + headshot URLs, chart marks),
`@sportsdataverse/sporty` (sport surfaces, SVG) and `@sportsdataverse/sdvtables`
(tables). These, `@observablehq/plot`, `jsdom` and `@resvg/resvg-js` are
devDependencies of this repo, so `npm ci` at the root is all they need. In your own
project:

```sh
npm install sportsdataverse @sportsdataverse/sdvplot @sportsdataverse/sporty @sportsdataverse/sdvtables
```

- **90-92** are offline: colours and URLs come from sdvplot's bundled index, and the
  logo / headshot values are URL strings that nothing fetches.
- **93-95 and 97** write PNGs with resvg. Their logos and headshot are third-party
  artwork, so they are downloaded and not committed; one that can't be reached is left
  out of the PNG with a warning. The data still comes from the fixtures.
- **96** draws its PNG in Chromium through playwright, which `npm ci` does not install
  (it brings a browser). Without it the script prints `skipped:` and exits 0, so
  `test/examples.test.js` skips it and the docs injector keeps its committed output. To
  run it: `npm install --no-save playwright && npx playwright install chromium`.

To try the scripts against an unreleased sdvplot-js, `npm link` its packages here.
