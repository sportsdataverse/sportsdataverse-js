import should from 'should';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getHeapStatistics } from 'node:v8';
import { parse, stringify } from 'yaml';
import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import sdv, {
  configure,
  resetConfig,
  SdvError,
  AssetFetchError,
  NoDataError,
  SeasonNotFoundError,
  RELEASES_FAMILY,
} from '../dist/index.js';
import { _timer } from '../dist/core/request.js';
import { captureWarnings } from './helpers/warnings.mjs';
import {
  _decode,
  _warn,
  applyInt64Policy,
  castIdInt64,
  defaultMaxCells,
  releaseUrl,
  seasonLoader,
} from '../dist/core/releases.js';
import { _int64Warned } from '../dist/core/int64.js';
import { leagueFirstSeasons, loadReleaseLoaders } from '../tools/codegen/render-loaders.mjs';
import { loaderRowName } from '../tools/codegen/loader-types.mjs';

// No-network tests for the generated release loaders (src/generated/loaders/,
// runtime src/core/releases.ts) against REAL release assets — see
// test/fixtures/releases/README.md for provenance. Every download goes through
// a fake `releases` transport; the retry backoff sleep is stubbed.

const fixture = (f) => readFileSync(new URL(`./fixtures/releases/${f}`, import.meta.url));
const SDV = 'https://github.com/sportsdataverse/sportsdataverse-data/releases/download/';
const MANIFEST = parse(
  readFileSync(new URL('../tools/codegen/endpoints/releases.yaml', import.meta.url), 'utf8')
);

/** A fake transport: `route(url)` returns a fixture name, a status number, or an Error. */
function releasesTransport(route) {
  const calls = [];
  const t = async (req) => {
    calls.push(req);
    const r = route(req.url);
    if (r instanceof Error) throw r;
    if (typeof r === 'number') return { status: r, headers: {}, data: Buffer.from('nope'), url: req.url };
    return { status: 200, headers: {}, data: fixture(r), url: req.url };
  };
  t.calls = calls;
  return t;
}

describe('release loaders', () => {
  let warnings;
  let realSleep;
  let realEmit;
  beforeEach(() => {
    resetConfig();
    warnings = [];
    realEmit = _warn.emit;
    _warn.emit = (m) => warnings.push(m);
    realSleep = _timer.sleep;
    _timer.sleep = async () => {};
  });
  afterEach(() => {
    _warn.emit = realEmit;
    _timer.sleep = realSleep;
    resetConfig();
  });

  const use = (t) => configure({ transport: { [RELEASES_FAMILY]: t } });

  describe('release loaders: surface', () => {
    it('generates one loader per releases.yaml entry on its league namespace (camel + snake)', () => {
      MANIFEST.loaders.length.should.equal(612);
      for (const ld of MANIFEST.loaders) {
        const camel = ld.fn.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());
        should(sdv[ld.league]).be.ok();
        sdv[ld.league][camel].should.be.a.Function();
        sdv[ld.league][ld.fn].should.equal(sdv[ld.league][camel]);
      }
    });

    it('marks CFB usage columns supplied by Python hooks as optional in JS and explains missing values', () => {
      const rows = readFileSync(new URL('../src/generated/loader_rows/cfb.ts', import.meta.url), 'utf8');
      const docs = readFileSync(new URL('../docs/docs/cfb/reference/loaders.md', import.meta.url), 'utf8');
      for (const name of ['players', 'position_groups', 'teams']) {
        const ld = MANIFEST.loaders.find((l) => l.fn === `load_cfb_usage_${name}`);
        const camel = ld.fn.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
        const lines = rows.split(`export interface ${loaderRowName(ld.fn)} {`)[1].split('\n}')[0].split('\n');
        const page = docs.split(`## \`${camel}\``)[1].split('\n## ')[0].split('\n');
        for (const col of Object.keys(ld.post_hook_columns)) {
          const i = lines.findIndex((line) => line.startsWith(`  ${col}?:`));
          i.should.be.above(0, `${ld.fn}.${col}`);
          lines[i - 1].should.match(/Parquet.*undefined/);
          should(page.find((line) => line.startsWith(`| \`${col}\` |`))).match(/Parquet.*undefined/);
        }
      }
    });

    it('is not on the playground (no loader in endpoints.json)', () => {
      const json = readFileSync(new URL('../docs/src/playground/endpoints.json', import.meta.url), 'utf8');
      json.should.not.match(/load_cfb_pbp|releases\/download/);
    });

    it('codegen fails closed on a stub entry and on a pbp loader without example columns', () => {
      const dir = mkdtempSync(join(tmpdir(), 'sdv-releases-'));
      const write = (ld) =>
        writeFileSync(join(dir, 'releases.yaml'), stringify({ bases: { b: 'https://x/' }, loaders: [ld] }));
      try {
        write({ fn: 'load_x_stuff', league: 'x', base: 'b', url: 'a.parquet', tag: 't', stub: true });
        (() => loadReleaseLoaders(dir)).should.throw(/is a stub/);
        write({ fn: 'load_x_pbp', league: 'x', base: 'b', url: 'a_{season}.parquet', tag: 't' });
        (() => loadReleaseLoaders(dir)).should.throw(/needs an EXAMPLE_COLUMNS entry/);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it('fills {season} and {season + N} like sdv-py spec.render_url', () => {
      releaseUrl('a/pbp_{season}.parquet', 2024).should.equal('a/pbp_2024.parquet');
      releaseUrl('a/sched_{season + 1}.parquet', 2024).should.equal('a/sched_2025.parquet');
    });
  });

  describe('release loaders: real fixtures', () => {
    it('loads cfb_ratings 2024 (ZSTD) through the releases family, ids pinned to decimal strings', async () => {
      const t = releasesTransport(() => 'cfb_ratings_2024.parquet');
      use(t);
      const rows = await sdv.cfb.loadCfbRatings({ seasons: 2024 });
      t.calls.length.should.equal(1);
      t.calls[0].url.should.equal(`${SDV}cfb_ratings/cfb_ratings_2024.parquet`);
      t.calls[0].responseType.should.equal('arraybuffer');
      rows.length.should.equal(134);
      Object.keys(rows[0]).length.should.equal(18);
      // INT64 `season` / `games` -> number; STRING `team_id` (id_int64 -> Int64, an id) -> decimal string.
      rows.every((r) => r.season === 2024).should.be.true();
      rows.every((r) => Number.isInteger(r.games) && /^\d+$/.test(r.team_id)).should.be.true();
      rows.find((r) => r.team_id === '2306').should.be.ok();
      warnings.should.eql([]);
    });

    it('`columns` reads only those columns; an unknown one is null-filled and named', async () => {
      use(releasesTransport(() => 'cfb_ratings_2024.parquet'));
      const rows = await sdv.cfb.load_cfb_ratings({ seasons: 2024, columns: ['team_id', 'net_rank', 'nope'] });
      rows.length.should.equal(134);
      Object.keys(rows[0]).should.eql(['team_id', 'net_rank', 'nope']);
      should(rows[0].nope).be.null();
      warnings.should.eql(['load_cfb_ratings: column(s) nope not in the loaded data (null-filled)']);
    });

    it('decodes an arrow-cpp SNAPPY asset (nflverse) with timestamps and booleans', async () => {
      use(releasesTransport(() => 'ftn_charting_2022_head100.parquet'));
      const rows = await sdv.nfl.loadNflFtnCharting({ seasons: 2022 });
      rows.length.should.equal(100);
      rows[0].nflverse_game_id.should.equal('2022_01_BUF_LA');
      rows[0].season.should.equal(2022);
      rows[0].date_pulled.should.be.instanceOf(Date);
      (typeof rows[0].is_rpo).should.equal('boolean');
    });

    it('single-asset loader reads the one asset (no seasons)', async () => {
      const t = releasesTransport(() => 'nhl_groups.parquet');
      use(t);
      const rows = await sdv.nhl.loadNhlGroups();
      t.calls[0].url.should.equal(`${SDV}nhl_groups/nhl_groups.parquet`);
      rows.length.should.equal(21);
      rows[0].league.should.equal('nhl');
    });

    it('{season + 1} loaders request the END-year asset', async () => {
      const t = releasesTransport(() => 404);
      use(t);
      (await sdv.nba.loadNbaStatsSchedules({ seasons: 2024 })).should.eql([]);
      t.calls[0].url.should.equal(`${SDV}nba_stats_schedules/nba_schedule_2025.parquet`);
    });

    it('a garbage 200 body is a decode error (SdvError), not a failed fetch', async () => {
      use(async (req) => ({ status: 200, headers: {}, data: Buffer.from('<html>'), url: req.url }));
      const err = await sdv.cfb.loadCfbRatings({ seasons: 2024 }).catch((e) => e);
      err.should.be.instanceOf(SdvError);
      (err instanceof AssetFetchError).should.be.false();
    });
  });

  describe('release loaders: seasons, 404 skip, failures', () => {
    it('a 404 season is skipped with one warning; the rest load', async () => {
      use(releasesTransport((u) => (u.includes('_2024.') ? 'cfb_ratings_2024.parquet' : 404)));
      const rows = await sdv.cfb.loadCfbRatings({ seasons: [2023, 2024, 2025] });
      rows.length.should.equal(134);
      warnings.should.eql(['load_cfb_ratings: no data for season(s) 2023, 2025 (skipped)']);
    });

    it('every season 404 -> [] with a warning (never an error)', async () => {
      use(releasesTransport(() => 404));
      (await sdv.cfb.loadCfbRatings({ seasons: 2024 })).should.eql([]);
      warnings.length.should.equal(1);
    });

    it('an absent single asset -> [] with a warning', async () => {
      use(releasesTransport(() => 404));
      (await sdv.nhl.loadNhlGroups()).should.eql([]);
      warnings.should.eql(['load_nhl_groups: no published asset (returning no rows)']);
    });

    it('a persistent 403 is retried (gateway family) then raises AssetFetchError', async () => {
      const t = releasesTransport(() => 403);
      use(t);
      const err = await sdv.cfb.loadCfbRatings({ seasons: 2024 }).catch((e) => e);
      err.should.be.instanceOf(AssetFetchError);
      err.status.should.equal(403);
      t.calls.length.should.equal(4); // 1 + 3 retries (default budget)
      warnings.should.eql([]);
    });

    it('a failure on a later season raises — never a partial / empty result', async () => {
      use(releasesTransport((u) => (u.includes('_2024.') ? 'cfb_ratings_2024.parquet' : 503)));
      const err = await sdv.cfb.loadCfbRatings({ seasons: [2024, 2025] }).catch((e) => e);
      err.should.be.instanceOf(AssetFetchError);
      err.status.should.equal(503);
    });

    it('a network error raises AssetFetchError', async () => {
      use(releasesTransport(() => new Error('ECONNRESET')));
      (await sdv.nhl.loadNhlGroups().catch((e) => e)).should.be.instanceOf(AssetFetchError);
    });

    it('on_missing: raise -> a 404 season throws NoDataError (sdv-py hand-written nfl loaders), no skip', async () => {
      use(releasesTransport(() => 404));
      const err = await sdv.nfl.loadNflUsagePlayers({ seasons: 2024 }).catch((e) => e);
      err.should.be.instanceOf(NoDataError);
      (err instanceof AssetFetchError).should.be.false();
      err.status.should.equal(404);
      err.message.should.match(/load_nfl_usage_players: no published asset for season 2024/);
      warnings.should.eql([]);
    });

    it('on_missing: raise -> a present season loads; a missing one in the list throws', async () => {
      use(releasesTransport((u) => (u.includes('_2022.') ? 'ftn_charting_2022_head100.parquet' : 404)));
      (await sdv.nfl.loadNflFtnCharting({ seasons: 2022 })).length.should.equal(100);
      (await sdv.nfl.loadNflFtnCharting({ seasons: [2022, 2023] }).catch((e) => e)).should.be.instanceOf(NoDataError);
    });

    it('on_missing: raise -> a failed fetch is still AssetFetchError, never NoDataError', async () => {
      use(releasesTransport(() => 503));
      const err = await sdv.nfl.loadNflUsagePlayers({ seasons: 2024 }).catch((e) => e);
      err.should.be.instanceOf(AssetFetchError);
      (err instanceof NoDataError).should.be.false();
    });

    it('on_missing: the generated defs raise exactly where releases.yaml says (others skip)', () => {
      const raise = MANIFEST.loaders.filter((ld) => ld.on_missing === 'raise').map((ld) => ld.fn).sort();
      raise.length.should.equal(78);
      raise.should.containEql('load_nfl_team_power_index');
      raise.should.containEql('load_nfl_usage_players');
      raise.should.containEql('load_nfl_coach_tendencies');
      const views = loadReleaseLoaders(new URL('../tools/codegen/endpoints/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
      views.filter((v) => v.raiseOnMissing).map((v) => v.fn).sort().should.eql(raise);
      const nfl = readFileSync(new URL('../src/generated/loaders/nfl.ts', import.meta.url), 'utf8');
      (nfl.match(/"onMissing":"raise"/g) ?? []).length.should.equal(raise.length);
    });

    it('codegen fails closed on an unknown on_missing value', () => {
      const dir = mkdtempSync(join(tmpdir(), 'sdv-releases-'));
      try {
        writeFileSync(
          join(dir, 'releases.yaml'),
          stringify({ bases: { b: 'https://x/' }, loaders: [{ fn: 'load_x_stuff', league: 'x', base: 'b', url: 'a.parquet', tag: 't', on_missing: 'ignore' }] })
        );
        (() => loadReleaseLoaders(dir)).should.throw(/on_missing must be 'skip' or 'raise'/);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it('seasonType (sdv-py season_type): "regular" reads `url`, "postseason" its own asset; anything else rejects before a fetch', async () => {
      const t = releasesTransport(() => 404);
      use(t);
      await sdv.mlb.loadMlbExpectedStats({ seasons: 2024 });
      await sdv.mlb.load_mlb_expected_stats({ seasons: 2024, seasonType: 'regular' });
      await sdv.mlb.loadMlbExpectedStats({ seasons: 2024, seasonType: null }); // null is omitted
      await sdv.mlb.loadMlbExpectedStats({ seasons: [2023, 2024], seasonType: 'postseason' });
      t.calls.map((c) => c.url).should.eql([
        `${SDV}mlb_hitting_models/mlb_expected_stats_2024.parquet`,
        `${SDV}mlb_hitting_models/mlb_expected_stats_2024.parquet`,
        `${SDV}mlb_hitting_models/mlb_expected_stats_2024.parquet`,
        `${SDV}mlb_hitting_models/mlb_expected_stats_postseason_2023.parquet`,
        `${SDV}mlb_hitting_models/mlb_expected_stats_postseason_2024.parquet`,
      ]);
      warnings.at(-1).should.equal("load_mlb_expected_stats: no data for season(s) 2023, 2024 (season_type='postseason'; skipped)");
      for (const bad of ['preseason', 'Postseason', 'toString', 3, '', false]) {
        const err = await sdv.mlb.loadMlbExpectedStats({ seasons: 2024, seasonType: bad }).catch((e) => e);
        err.should.be.instanceOf(SdvError);
        err.message.should.startWith('load_mlb_expected_stats: seasonType must be one of "regular", "postseason", got');
      }
      // a loader with no season_types takes only "regular"
      (await sdv.cfb.loadCfbRatings({ seasons: 2024, seasonType: 'postseason' }).catch((e) => e)).message.should.startWith(
        'load_cfb_ratings: seasonType must be one of "regular", got'
      );
      t.calls.length.should.equal(5);
    });

    it("reads each league's first season from the manifest's note, or fails codegen", () => {
      const read = (first, min_season = 2002) =>
        leagueFirstSeasons({ fn: 'x', min_season, notes: `One file per league (nba, wbb, nhl) and season. First seasons: ${first}. More.` });
      read('2002 nba, 2009 nhl and wbb').should.eql({ nba: 2002, wbb: 2009, nhl: 2009 });
      (() => read('2002 nba, 2009 nhl')).should.throw(/first season/); // wbb has none
      (() => read('2002 nba, 2009 nhl and wbb', 2001)).should.throw(/min_season/);
    });

    it('a per-league loader fills {league} from its required `league` option, and rejects before a fetch without one', async () => {
      const t = releasesTransport(() => 404);
      use(t);
      (await sdv.venues.loadGameLocations({ league: 'nba', seasons: [2024, 2025] })).should.eql([]);
      t.calls.map((c) => c.url).should.eql([2024, 2025].map((y) => `${SDV}game_locations/nba_game_locations_${y}.parquet`));
      warnings.should.eql(["load_game_locations: no data for season(s) 2024, 2025 (league='nba'; skipped)"]);
      for (const league of [undefined, null, '', 'NBA', 'xfl', 'constructor', '../nba', 3]) {
        const err = await sdv.venues.loadGameLocations({ league, seasons: 2025 }).catch((e) => e);
        err.should.be.instanceOf(SdvError);
        err.message.should.startWith('load_game_locations: league must be one of "nba", "wnba", "mbb", "wbb", "cfb", "nfl", "nhl", "mlb", "pwhl", got');
      }
      // each league has its own first season (sdv-py FIRST_SEASONS); the loader's 2001 is only the earliest
      const early = await sdv.venues.loadGameLocations({ league: 'wbb', seasons: [2012, 2011] }).catch((e) => e);
      early.should.be.instanceOf(SeasonNotFoundError);
      early.message.should.equal('load_game_locations: season cannot be less than 2012 for league "wbb" (got 2011)');
      t.calls.length.should.equal(2);
      const src = readFileSync(new URL('../src/generated/loaders/venues.ts', import.meta.url), 'utf8');
      src.should.containEql("@example await sdv.venues.loadGameLocations({ league: 'nba', seasons: 2025 });");
      src.should.containEql('seasonLoader<LoadGameLocationsRow, LeagueSeasonLoaderOptions>');
      // no loader is generated with a token nothing fills (it would 404 on every call)
      const dir = mkdtempSync(join(tmpdir(), 'sdv-releases-'));
      try {
        for (const url of ['a_{team}_{season}.parquet', 'a_{league}.parquet']) {
          writeFileSync(join(dir, 'releases.yaml'), stringify({ bases: { b: 'https://x/' }, loaders: [{ fn: 'load_x_stuff', league: 'x', base: 'b', url, tag: 't' }] }));
          (() => loadReleaseLoaders(dir)).should.throw(/token no loader option fills/);
        }
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it('codegen emits season_types as absolute urls, documents them, and fails closed on a bad map (sdv-py spec._season_types)', () => {
      const views = loadReleaseLoaders(new URL('../tools/codegen/endpoints/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
      const typed = views.filter((v) => v.seasonTypes);
      typed.length.should.equal(MANIFEST.loaders.filter((l) => l.season_types).length).and.be.above(0);
      views.find((v) => v.fn === 'load_mlb_expected_stats').seasonTypes.should.eql({
        postseason: `${SDV}mlb_hitting_models/mlb_expected_stats_postseason_{season}.parquet`,
      });
      const mlb = readFileSync(new URL('../src/generated/loaders/mlb.ts', import.meta.url), 'utf8');
      (mlb.match(/@param opts\.seasonType - /g) ?? []).length.should.equal(typed.length);
      const dir = mkdtempSync(join(tmpdir(), 'sdv-releases-'));
      // The real manifest plus one test loader: codegen also checks EXAMPLE_COLUMNS against the manifest's loaders.
      const real = parse(readFileSync(new URL('../tools/codegen/endpoints/releases.yaml', import.meta.url), 'utf8'));
      const write = (over) =>
        writeFileSync(
          join(dir, 'releases.yaml'),
          stringify({
            ...real,
            bases: { ...real.bases, b: 'https://x/' },
            loaders: [...real.loaders, { fn: 'load_x_stuff', league: 'x', base: 'b', url: 'a_{season}.parquet', tag: 't', ...over }],
          }),
        );
      try {
        write({ season_types: { regular: 'b_{season}.parquet' } });
        (() => loadReleaseLoaders(dir)).should.throw(/must not name 'regular'/);
        write({ season_types: { postseason: 'b.parquet' } });
        (() => loadReleaseLoaders(dir)).should.throw(/must carry the same season token/);
        write({ season_types: { 'post-season': 'b_{season}.parquet' } });
        (() => loadReleaseLoaders(dir)).should.throw(/is not an identifier/);
        write({ url: 'a.parquet', season_types: { postseason: 'b.parquet' } });
        (() => loadReleaseLoaders(dir)).should.throw(/needs a per-season url/);
        write({ deprecated_for: 'load_y', season_types: { postseason: 'b_{season}.parquet' } });
        (() => loadReleaseLoaders(dir)).should.throw(/cannot be set on a deprecated loader/);
        write({ season_types: { postseason: 'b_{season}.parquet' } });
        loadReleaseLoaders(dir).find((v) => v.fn === 'load_x_stuff').seasonTypes.should.eql({ postseason: 'https://x/b_{season}.parquet' });
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    });

    it('a season below min_season raises SeasonNotFoundError before any fetch', async () => {
      const t = releasesTransport(() => 'cfb_ratings_2024.parquet');
      use(t);
      const err = await sdv.cfb.loadCfbRatings({ seasons: [2024, 2003] }).catch((e) => e);
      err.should.be.instanceOf(SeasonNotFoundError);
      err.message.should.match(/less than 2004/);
      t.calls.length.should.equal(0);
    });

    it('seasons must be given, and be integers', async () => {
      const t = releasesTransport(() => 'cfb_ratings_2024.parquet');
      use(t);
      const missing = await sdv.cfb.loadCfbRatings({}).catch((e) => e);
      missing.should.be.instanceOf(SdvError);
      missing.message.should.match(/`seasons` is required/);
      (await sdv.cfb.loadCfbRatings({ seasons: [2024.5] }).catch((e) => e)).should.be.instanceOf(SdvError);
      t.calls.length.should.equal(0);
    });

    it('rejects values Number() would coerce (null, "", true, …) instead of fetching season 0 / 1', async () => {
      // Number(null) === 0, Number('') === 0, Number(true) === 1: without the check these
      // "seasons" passed validation; a loader with no floor would fetch them, 404, and skip.
      const t = releasesTransport(() => 'cfb_ratings_2024.parquet');
      use(t);
      const bad = [[null], '', [''], true, [false], ' 2024', '20x4', '24', [2024, null], NaN, Infinity, 2024n, [{}]];
      for (const seasons of bad) {
        const err = await sdv.cfb.loadCfbRatings({ seasons }).catch((e) => e);
        err.should.be.instanceOf(SdvError);
        err.message.should.match(/each season must be an integer or a 4-digit year string, got /);
      }
      (await sdv.cfb.loadCfbRatings({ seasons: [null] }).catch((e) => e)).message.should.endWith('got null');
      (await sdv.cfb.loadCfbRatings({ seasons: '' }).catch((e) => e)).message.should.endWith('got ""');
      (await sdv.cfb.loadCfbRatings({ seasons: 2024n }).catch((e) => e)).message.should.endWith('got 2024n');
      t.calls.length.should.equal(0); // nothing fetched for any of them
    });

    it('accepts integers and 4-digit year strings', async () => {
      const t = releasesTransport(() => 'cfb_ratings_2024.parquet');
      use(t);
      (await sdv.cfb.loadCfbRatings({ seasons: '2024' })).length.should.equal(134);
      (await sdv.cfb.loadCfbRatings({ seasons: [2024, '2024'] })).length.should.equal(268);
      t.calls.map((c) => c.url.endsWith('cfb_ratings_2024.parquet')).should.eql([true, true, true]);
    });

    it('seasons with drifting columns are unioned and null-filled', async () => {
      // Two real assets with different schemas stand in for a schema drift.
      use(releasesTransport((u) => (u.includes('_2022.') ? 'ftn_charting_2022_head100.parquet' : 'cfb_ratings_2024.parquet')));
      const rows = await sdv.nfl.loadNflFtnCharting({ seasons: [2022, 2023] });
      rows.length.should.equal(234);
      const keys = Object.keys(rows[0]);
      rows.every((r) => Object.keys(r).length === keys.length).should.be.true();
      should(rows[0].team_id).be.null();
      should(rows[233].nflverse_game_id).be.null();
    });

    it('a deprecated loader forwards to its replacement with a DeprecationWarning', async () => {
      const t = releasesTransport(() => 404);
      use(t);
      const seen = await captureWarnings(() => sdv.nba.loadNbaStatsPbpV3({ seasons: 2024 }));
      t.calls[0].url.should.equal(`${SDV}nba_stats_pbp/nba_play_by_play_2025.parquet`);
      seen.should.have.length(1);
      const [w] = seen;
      w.name.should.equal('DeprecationWarning');
      w.message.should.match(/load_nba_stats_pbp_v3 is deprecated; use load_nba_stats_pbp/);
    });
  });

  describe('release loaders: size guard (maxCells)', () => {
    // cfb_ratings_2024: 134 rows × 18 leaf columns = 2,412 cells.
    it('refuses before decoding with a catchable SdvError naming the escape hatches', async () => {
      const t = releasesTransport(() => 'cfb_ratings_2024.parquet');
      use(t);
      const err = await sdv.cfb.loadCfbRatings({ seasons: 2024, maxCells: 1000 }).catch((e) => e);
      err.should.be.instanceOf(SdvError);
      (err instanceof AssetFetchError).should.be.false();
      err.message.should.match(/134 rows × 18 columns \(2,412 cells\)/);
      err.message.should.match(/`columns`/);
      err.message.should.match(/format: "columns"/);
      err.message.should.match(/--max-old-space-size/);
      err.message.should.match(/maxCells: Infinity/);
    });

    /** Record fetches and decodes in order (the decode seam is spied, then restored). */
    function trace(route) {
      const events = [];
      const t = releasesTransport((u) => {
        events.push(`fetch ${u.match(/_(\d{4})\./)[1]}`);
        return route(u);
      });
      const real = { ..._decode };
      for (const k of ['rows', 'columns']) {
        _decode[k] = (def, asset) => {
          events.push(`decode ${asset.url.match(/_(\d{4})\./)[1]}`);
          return real[k](def, asset);
        };
      }
      return { t, events, restore: () => Object.assign(_decode, real) };
    }

    it('a running total over the seasons: the season that crosses is refused before it is decoded', async () => {
      const { t, events, restore } = trace(() => 'cfb_ratings_2024.parquet');
      use(t);
      try {
        const err = await sdv.cfb
          .loadCfbRatings({ seasons: [2022, 2023, 2024], maxCells: 2 * 2412 - 1 })
          .catch((e) => e);
        err.should.be.instanceOf(SdvError);
        err.message.should.match(
          /season 2023 \(134 rows × 18 columns\) brings the running total to 4,824 cells, which is over the 4,823-cell limit/
        );
        events.should.eql(['fetch 2022', 'decode 2022', 'fetch 2023']); // 2023 never decoded, 2024 never fetched
      } finally {
        restore();
      }
    });

    it('seasons are fetched and decoded one at a time (one download held at once), both formats', async () => {
      for (const format of ['rows', 'columns']) {
        const { t, events, restore } = trace(() => 'cfb_ratings_2024.parquet');
        use(t);
        try {
          await sdv.cfb.loadCfbRatings({ seasons: [2022, 2023, 2024], format });
          events.should.eql(['fetch 2022', 'decode 2022', 'fetch 2023', 'decode 2023', 'fetch 2024', 'decode 2024']);
        } finally {
          restore();
        }
      }
    });

    it('counts only the requested columns; Infinity disables the check', async () => {
      use(releasesTransport(() => 'cfb_ratings_2024.parquet'));
      (await sdv.cfb.loadCfbRatings({ seasons: 2024, columns: ['team_id', 'net_rank'], maxCells: 268 })).length.should.equal(134);
      (await sdv.cfb.loadCfbRatings({ seasons: 2024, maxCells: Infinity })).length.should.equal(134);
    });

    it('defaults scale with the V8 heap: limit / 100 for rows, / 30 for columns', () => {
      const limit = getHeapStatistics().heap_size_limit;
      defaultMaxCells('rows').should.equal(Math.floor(limit / 100));
      defaultMaxCells('columns').should.equal(Math.floor(limit / 30));
    });

    it('a format: "columns" read is checked against its own limit', async () => {
      use(releasesTransport(() => 'cfb_ratings_2024.parquet'));
      const err = await sdv.cfb.loadCfbRatings({ seasons: 2024, format: 'columns', maxCells: 10 }).catch((e) => e);
      err.should.be.instanceOf(SdvError);
      err.message.should.match(/limit for format "columns"/);
      err.message.should.not.match(/~4x lighter/);
    });
  });

  describe('release loaders: format "columns"', () => {
    it('returns one array per column, with the same id / INT64 handling as rows', async () => {
      use(releasesTransport(() => 'cfb_ratings_2024.parquet'));
      const cols = await sdv.cfb.loadCfbRatings({ seasons: 2024, format: 'columns' });
      Object.keys(cols).length.should.equal(18);
      Object.values(cols).every((v) => Array.isArray(v) && v.length === 134).should.be.true();
      cols.team_id.every((t) => /^\d+$/.test(t)).should.be.true(); // STRING id_int64 -> decimal strings
      cols.season.every((s) => s === 2024).should.be.true(); // INT64 -> numbers
      const rows = await sdv.cfb.loadCfbRatings({ seasons: 2024 });
      rows.map((r) => r.adj_net).should.eql(cols.adj_net);
    });

    it('decodes the SNAPPY asset and honours `columns`', async () => {
      use(releasesTransport(() => 'ftn_charting_2022_head100.parquet'));
      const cols = await sdv.nfl.loadNflFtnCharting({ seasons: 2022, format: 'columns', columns: ['date_pulled', 'is_rpo'] });
      Object.keys(cols).should.eql(['is_rpo', 'date_pulled']); // file order
      cols.date_pulled[0].should.be.instanceOf(Date);
      cols.is_rpo.length.should.equal(100);
    });

    it('single asset, absent asset, and drifting seasons', async () => {
      use(releasesTransport((u) => (u.includes('nhl_groups') ? 'nhl_groups.parquet' : u.includes('_2022.') ? 'ftn_charting_2022_head100.parquet' : u.includes('_2023.') ? 'cfb_ratings_2024.parquet' : 404)));
      (await sdv.nhl.loadNhlGroups({ format: 'columns' })).league.length.should.equal(21);
      const drift = await sdv.nfl.loadNflFtnCharting({ seasons: [2022, 2023], format: 'columns' });
      drift.team_id.length.should.equal(234);
      should(drift.team_id[0]).be.null();
      should(drift.nflverse_game_id[233]).be.null();
      (await sdv.cfb.loadCfbRatings({ seasons: 2026, format: 'columns' })).should.eql({}); // a skip loader (nfl ones raise)
    });

    it('rejects an unknown format', async () => {
      (await sdv.nhl.loadNhlGroups({ format: 'arrow' }).catch((e) => e)).should.be.instanceOf(SdvError);
    });
  });

  describe('release loaders: type drift across seasons (diagonal_relaxed supercast)', () => {
    // cfb_team_portal_2024 ships team_id INT64, cfb_ratings_2024 ships it STRING.
    // polars: pl.concat([portal, ratings], how="diagonal_relaxed") -> team_id String,
    // 370 rows, head ['2', '5', '6'], tail ['239', '66'] (fixtures README).
    const route = (u) => (u.includes('_2023.') ? 'cfb_team_portal_2024.parquet' : 'cfb_ratings_2024.parquet');

    it('int in one season + string in another -> strings for every row, "2" never "2.0"', async () => {
      use(releasesTransport(route));
      const rows = await sdv.cfb.loadCfbSchedule({ seasons: [2023, 2024] }); // no id_int64
      rows.length.should.equal(370);
      rows.every((r) => typeof r.team_id === 'string').should.be.true();
      rows.slice(0, 3).map((r) => r.team_id).should.eql(['2', '5', '6']);
      rows.slice(-2).map((r) => r.team_id).should.eql(['239', '66']);
      const cols = await sdv.cfb.loadCfbSchedule({ seasons: [2023, 2024], format: 'columns' });
      cols.team_id.should.eql(rows.map((r) => r.team_id));
    });

    it('then id_int64 pins it to Int64 (py: String supercast, then _cast_ids_int64): an id, so decimal strings', async () => {
      use(releasesTransport(route));
      const rows = await sdv.cfb.loadCfbRatings({ seasons: [2023, 2024] });
      rows.every((r) => typeof r.team_id === 'string').should.be.true();
      rows.slice(0, 3).map((r) => r.team_id).should.eql(['2', '5', '6']);
    });
  });

  describe('release loaders: INT64 policy', () => {
    const raw = async () => {
      const b = fixture('cfb_ratings_2024.parquet');
      const file = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
      return parquetReadObjects({ file, compressors });
    };

    it('hyparquet decodes INT64 as BigInt; safe columns become numbers, no warning', async () => {
      const rows = await raw();
      (typeof rows[0].games).should.equal('bigint');
      applyInt64Policy(rows, 'x');
      (typeof rows[0].games).should.equal('number');
      (typeof rows[0].season).should.equal('number');
      warnings.should.eql([]);
    });

    // The v4 id rule (owner decision 2026-10-05): an INT64 id column is exact decimal strings,
    // every row, every call. CFB play ids are 12 digits (safe) in 2013 and 18 (beyond 2^53) in 2024.
    const pbp = (u) => (u.includes('_2013.') ? 'cfb_pbp_2013_head20.parquet' : 'cfb_pbp_2024_head20.parquet');

    it('real data: the CFB pbp play `id` is an exact decimal string in an 18-digit (2024) season, no warning', async () => {
      use(releasesTransport(pbp));
      const rows = await sdv.cfb.loadCfbPbp({ seasons: 2024 });
      rows.length.should.equal(20);
      Object.keys(rows[0]).length.should.equal(639);
      rows.every((r) => typeof r.id === 'string').should.be.true();
      rows[0].id.should.equal('401628579101849903'); // pyarrow reads the same value
      rows[0].game_id.should.equal('401628579'); // a safe INT64 id in the same file: a string too
      (typeof rows[0].period).should.equal('number'); // a non-id INT64 column: number
      rows[0].pos_team_id.should.be.a.String(); // every INT64 id column
      warnings.should.eql([]);
    });

    it('real data: ... and in a 12-digit (2013) season; a mixed 2013 + 2024 batch is all strings (rows and columns)', async () => {
      use(releasesTransport(pbp));
      const old = await sdv.cfb.loadCfbPbp({ seasons: 2013 });
      old[0].id.should.equal('332830097002'); // pyarrow: 332830097002 (safe, was a number before v4)
      old[0].game_id.should.equal('332830097');
      // polars pl.concat([2013, 2024], how="diagonal_relaxed"): id Int64, 40 rows, 639 columns
      const rows = await sdv.cfb.loadCfbPbp({ seasons: [2013, 2024] });
      rows.length.should.equal(40);
      Object.keys(rows[0]).length.should.equal(639);
      // yds_penalty is Int64 since the 2026-12-14 republish (sdv-py #1544): polars gives 10 on
      // row 11 (2013) and -5 on row 28 (2024's ninth play), null elsewhere
      rows.flatMap((r, i) => (r.yds_penalty === null || r.yds_penalty === undefined ? [] : [[i, r.yds_penalty]])).should.eql([[11, 10], [28, -5]]);
      rows.every((r) => typeof r.id === 'string' && typeof r.game_id === 'string').should.be.true();
      [rows[0].id, rows[39].id].should.eql(['332830097002', '401628579101877912']); // polars head / tail
      const cols = await sdv.cfb.loadCfbPbp({ seasons: [2013, 2024], format: 'columns', columns: ['id', 'game_id', 'period'] });
      cols.id.should.eql(rows.map((r) => r.id));
      cols.game_id.should.eql(rows.map((r) => r.game_id));
      // the whole result is JSON-safe (a BigInt would throw)
      JSON.parse(JSON.stringify(rows)).length.should.equal(40);
      warnings.should.eql([]);
    });

    it('a non-id column with an unsafe value stays BigInt (exact); one SDV_INT64 warning per (loader, column) per process', async () => {
      // The same branch on the small ratings fixture, with one value bumped.
      _int64Warned.clear();
      const codes = [];
      _warn.emit = (m, code) => {
        warnings.push(m);
        codes.push(code);
      };
      for (let call = 0; call < 2; call++) {
        const rows = await raw();
        rows[5].games = 2n ** 60n;
        applyInt64Policy(rows, 'load_cfb_ratings');
        rows.every((r) => typeof r.games === 'bigint').should.be.true();
        rows[5].games.should.equal(2n ** 60n);
        (typeof rows[0].net_rank).should.equal('number'); // other INT64 columns still convert
      }
      warnings.should.eql([
        'load_cfb_ratings: column "games" holds integers beyond Number.MAX_SAFE_INTEGER; left as BigInt',
      ]); // two calls, one warning
      codes.should.eql(['SDV_INT64']);
    });

    it('applies inside lists / structs too (an id list column -> strings)', () => {
      const rows = [{ ids: [1n, 2n], s: { a: 3n }, play_ids: [401628579101849903n, 2n] }];
      applyInt64Policy(rows, 'x');
      rows[0].should.eql({ ids: [1, 2], s: { a: 3 }, play_ids: ['401628579101849903', '2'] });
    });

    // Owner decision 12:55: every id column of integers is decimal strings whatever its
    // width, so the same id joins across releases (an INT32 game_id in one, INT64 in another).
    it('real data, any width: INT32 (ftn_charting), INT64 (cfb_team_portal) and DOUBLE (pbp_participation) ids are decimal strings', async () => {
      use(releasesTransport((u) => (u.includes('ftn') ? 'ftn_charting_2022_head100.parquet' : u.includes('pbp_participation') ? 'pbp_participation_2025_head20.parquet' : 'cfb_team_portal_2024.parquet')));
      const ftn = await sdv.nfl.loadNflFtnCharting({ seasons: 2022, columns: ['ftn_game_id', 'ftn_play_id', 'nflverse_play_id', 'week'] });
      ftn.every((r) => /^\d+$/.test(r.ftn_game_id) && /^\d+$/.test(r.ftn_play_id) && /^\d+$/.test(r.nflverse_play_id)).should.be.true(); // INT32
      (typeof ftn[0].week).should.equal('number'); // a non-id INT32 column stays a number
      const part = await sdv.nfl.loadNflPbpParticipation({ seasons: 2025, columns: ['nflverse_game_id', 'play_id', 'defenders_in_box'] });
      part.slice(0, 5).map((r) => r.play_id).should.eql(['40', '71', '112', '141', '166']); // DOUBLE 40.0 -> "40", never "40.0"
      (typeof part[0].defenders_in_box).should.equal('number');
      const portal = await sdv.cfb.loadCfbTeamPortal({ seasons: 2024, columns: ['team_id'] });
      portal.every((r) => typeof r.team_id === 'string').should.be.true(); // INT64
      const cols = await sdv.nfl.loadNflPbpParticipation({ seasons: 2025, format: 'columns', columns: ['play_id'] });
      cols.play_id.should.eql(part.map((r) => r.play_id));
      warnings.should.eql([]);
    });

    it('an id column that is not exact integers is never stringified: one SDV_INT64 warning, then the non-id policy (no silent BigInt)', () => {
      _int64Warned.clear();
      const codes = [];
      _warn.emit = (m, code) => {
        warnings.push(m);
        codes.push(code);
      };
      for (let call = 0; call < 2; call++) {
        const rows = [{ play_id: 1.5 }, { play_id: 2n }, { play_id: null }];
        applyInt64Policy(rows, 'load_x');
        rows.map((r) => r.play_id).should.eql([1.5, 2, null]); // the safe bigint becomes a number, announced
        const big = [{ drive_id: 0.5 }, { drive_id: 2n ** 60n }];
        applyInt64Policy(big, 'load_x');
        big[1].drive_id.should.equal(2n ** 60n); // exact, with the BigInt warning
      }
      warnings.should.eql([
        'load_x: id column "play_id" holds values that are not exact integers (a fraction, a number beyond Number.MAX_SAFE_INTEGER, a boolean or an object); left as read, not decimal strings',
        'load_x: id column "drive_id" holds values that are not exact integers (a fraction, a number beyond Number.MAX_SAFE_INTEGER, a boolean or an object); left as read, not decimal strings',
        'load_x: column "drive_id" holds integers beyond Number.MAX_SAFE_INTEGER; left as BigInt',
      ]); // two calls, each warning once
      codes.should.eql(['SDV_INT64', 'SDV_INT64', 'SDV_INT64']);
    });

    // The generated-type rule for a DOUBLE id (tools/codegen/row-types.mjs `columnType`), on the
    // REAL column it exists for: cfbfastR's R-written pbp stores `id_play` as a DOUBLE already
    // rounded past 2^53 (its first two plays both read 401628319101849900), so it is no exact id:
    // the runtime leaves it a number (one SDV_INT64 warning) and the type says `string | number`.
    it('real data: load_cfb_pbp_r id_play (DOUBLE past 2^53) stays a number with one SDV_INT64 warning; a double id is typed string | number', async () => {
      _int64Warned.clear();
      const codes = [];
      _warn.emit = (m, code) => {
        warnings.push(m);
        codes.push(code);
      };
      use(releasesTransport(() => 'cfb_pbp_r_2024_head20.parquet'));
      const rows = await sdv.cfb.loadCfbPbpR({ seasons: 2024 });
      rows.length.should.equal(20);
      Object.keys(rows[0]).length.should.equal(362);
      rows.every((r) => typeof r.id_play === 'number' && Math.abs(r.id_play) > Number.MAX_SAFE_INTEGER).should.be.true();
      rows[0].id_play.should.equal(rows[1].id_play); // two plays, one rounded double: not an id
      rows[0].game_id.should.equal('401628319'); // an INT32 id in the same file: a string
      warnings.should.eql([
        'load_cfb_pbp_r: id column "id_play" holds values that are not exact integers (a fraction, a number beyond Number.MAX_SAFE_INTEGER, a boolean or an object); left as read, not decimal strings',
      ]);
      codes.should.eql(['SDV_INT64']);
      const { columnType } = await import('../tools/codegen/row-types.mjs');
      columnType('id_play', 'double', false).should.equal('string | number | null');
      columnType('game_id', 'integer', false).should.equal('string | null');
    });

    // Crafted parquet (test/fixtures/releases/README.md): play_id STRING (2021), DOUBLE with a
    // fraction (2022), DOUBLE integral + NaN (2023). The cross-season type unification must not
    // turn a DOUBLE NaN into "NaN" nor a fraction into "1.5": the id rule decides.
    describe('cross-season id unification (crafted parquet)', () => {
      const crafted = seasonLoader({ fn: 'load_crafted', url: 'https://x/crafted_ids_{season}.parquet' });
      const route = (u) => `crafted_ids_${/_(\d{4})\.parquet/.exec(u)[1]}.parquet`;
      const codes = [];
      beforeEach(() => {
        _int64Warned.clear();
        codes.length = 0;
        _warn.emit = (m, code) => {
          warnings.push(m);
          codes.push(code);
        };
        use(releasesTransport(route));
      });

      it('STRING season + integral DOUBLE season with a NaN: decimal strings, the NaN is null, no warning', async () => {
        for (const format of ['rows', 'columns']) {
          const out = await crafted({ seasons: [2021, 2023], format });
          const ids = format === 'rows' ? out.map((r) => r.play_id) : out.play_id;
          ids.should.eql(['40', '71', '40', '71', null, null]);
        }
        warnings.should.eql([]);
      });

      it('a fractional DOUBLE id is left as read with ONE SDV_INT64 warning (alone or after a STRING season); a NaN is still null', async () => {
        (await crafted({ seasons: 2022 })).map((r) => r.play_id).should.eql([1.5, 2, null]);
        (await crafted({ seasons: [2021, 2022] })).map((r) => r.play_id).should.eql(['40', '71', 1.5, 2, null]);
        const cols = await crafted({ seasons: [2022, 2023], format: 'columns' });
        cols.play_id.should.eql([1.5, 2, null, 40, 71, null, null]); // left as read, but a NaN is still null
        warnings.should.eql([
          'load_crafted: id column "play_id" holds values that are not exact integers (a fraction, a number beyond Number.MAX_SAFE_INTEGER, a boolean or an object); left as read, not decimal strings',
        ]);
        codes.should.eql(['SDV_INT64']);
      });
    });

    it('id_int64 (sdv-py _cast_ids_int64): canonical integer strings convert, anything else is left alone', () => {
      const ok = [{ id: '2306' }, { id: null }, { id: '-7' }];
      castIdInt64(ok, 'id');
      ok.map((r) => r.id).should.eql([2306n, null, -7n]);
      for (const bad of ['007', '1.5', 'abc', '9223372036854775808']) {
        const rows = [{ id: '1' }, { id: bad }];
        castIdInt64(rows, 'id');
        rows.map((r) => r.id).should.eql(['1', bad]);
      }
      // a DOUBLE past 2^53 is already rounded: never cast to digits that look exact
      const rounded = [{ id: 5 }, { id: 401628319101849900 }];
      castIdInt64(rounded, 'id');
      rounded.map((r) => r.id).should.eql([5, 401628319101849900]);
    });
  });
});
