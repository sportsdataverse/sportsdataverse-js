import should from 'should';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import sdv from '../../dist/index.js';
import { configure, resetConfig } from '../../dist/core/config.js';
import { AssetFetchError, InvalidParameterError, NoDataError } from '../../dist/core/errors.js';
import { HOCKEYTECH_LEAGUES, resolveSeasonId, stripJsonp } from '../../dist/core/hockeytech_runtime.js';
import * as FLAT from '../../dist/generated/flat/hockeytech.js';
import * as A from '../../dist/analytics/hockeytech.js';
import { parse_hockeytech_pbp } from '../../dist/parsers/hockeytech.js';
import { isIdColumn, pyIdRows } from '../helpers/parity.mjs';

// Parity: every case below is compared cell-by-cell against `oracle.json`, produced ONCE by
// running sdv-py @aa0b309, HOCKEYTECH_PIN (tools/oracle/hockeytech_analytics_oracle.py) over the REAL committed
// HockeyTech captures in test/fixtures/hockeytech/analytics/. Ids and strings compare strictly;
// only the trig/sqrt geometry columns allow a 1e-12 relative slack.
const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'hockeytech', 'analytics');
const load = (n) => JSON.parse(readFileSync(join(dir, `${n}.json`), 'utf8'));
const O = load('oracle').cases;
const shifts42 = load('pwhl_gameshifts_42');
const pbp42 = load('pwhl_pbp_42');
const meta42 = load('pwhl_game_summary_42');
const ohlPbp = load('ohl_pbp_27225');

const FUZZY = new Set(['shot_distance', 'shot_angle']);
/** An oracle frame as the public wrappers return it: py's integer ids as decimal strings (the v4 id rule). */
const ids = (o) => ({ ...o, rows: pyIdRows(o.rows) });

// py returns an enriched frame in its documented column order; JS keeps the event columns first.
const anyOrder = { anyOrder: true };

function expectFrame(rows, oracle, { sortBy, anyOrder } = {}) {
  if (oracle.rows.length === 0) return rows.length.should.equal(0);
  const order = (rs) => (sortBy ? [...rs].sort(sortBy) : rs);
  const got = order(rows);
  const want = order(oracle.rows);
  got.length.should.equal(want.length);
  const cols = Object.keys(got[0]);
  if (anyOrder) cols.sort().should.eql([...oracle.columns].sort());
  else cols.should.eql(oracle.columns);
  got.forEach((row, i) => {
    for (const c of oracle.columns) {
      const a = row[c];
      const b = want[i][c];
      if (FUZZY.has(c) && typeof a === 'number' && typeof b === 'number') {
        Math.abs(a - b).should.be.belowOrEqual(1e-12 * Math.max(1, Math.abs(b)), `row ${i} ${c}`);
      } else {
        assert.deepStrictEqual(a, b, `row ${i} column ${c}: ${a} vs ${b}`);
      }
    }
  });
}
/** A pure function keeps the feed's own ids (number or string): compare which id, not its type. */
const expectPure = (rows, oracle, opts) => expectFrame(pyIdRows(rows), ids(oracle), opts);
const byPid = (a, b) =>
  String(a.player_id).localeCompare(String(b.player_id), 'en', { numeric: true }) ||
  String(a.first_name).localeCompare(String(b.first_name));
const byTeam = (a, b) => String(a.team_id).localeCompare(String(b.team_id));

describe('hockeytech analytics: parsers vs the sdv-py oracle (real PWHL game 42 / OHL game 27225)', () => {
  it('parse_shifts: one row per stint, ids strict', () => {
    const rows = A.parse_shifts(shifts42, 42);
    rows.length.should.equal(730);
    expectFrame(rows, O.pwhl_shifts);
    rows.every((r) => r.start_s >= r.end_s).should.be.true(); // countdown clock
  });
  it('parse_pbp dialect a (PWHL) and b (OHL)', () => {
    expectPure(A.parse_pbp(pbp42, 'hockeytech_a', 42), O.pwhl_pbp_parsed);
    expectPure(A.parse_pbp(ohlPbp, 'hockeytech_b', 27225), O.ohl_pbp_parsed);
  });
  it('mmss_to_seconds edge cases', () => {
    A.mmss_to_seconds('03:16').should.equal(196);
    A.mmss_to_seconds('00:00').should.equal(0);
    should(A.mmss_to_seconds(null)).be.null();
    should(A.mmss_to_seconds('')).be.null();
    should(A.mmss_to_seconds('3')).be.null();
    should(A.mmss_to_seconds('a:b')).be.null();
  });
  it('empty / malformed payloads give []', () => {
    A.parse_shifts(null).should.eql([]);
    A.parse_shifts({}).should.eql([]);
    A.parse_pbp(null).should.eql([]);
    A.parse_pbp({ not: 'a list' }).should.eql([]);
  });
});

describe('hockeytech analytics: enrichment + metrics vs the oracle', () => {
  const parsed = A.parse_pbp(pbp42, 'hockeytech_a', 42);
  const enriched = A.enrich_pbp(parsed, 'pwhl', 42, { meta_payload: meta42, shifts_payload: shifts42 });

  it('enrich_pbp (meta + coords + clock + PP back-fill + geometry + on-ice) matches py', () => {
    expectPure(enriched, O.pwhl_pbp_enriched, anyOrder);
    // known-positive control: on-ice lists really were populated (not a vacuous all-null match)
    enriched.filter((r) => r.on_ice_home !== null).length.should.be.above(100);
    enriched.filter((r) => r.event === 'goal').length.should.be.above(0);
  });
  it('enrich_pbp without meta / shifts (OHL, no shifts feed): on_ice null, meta ids null', () => {
    const ohl = A.enrich_pbp(A.parse_pbp(ohlPbp, 'hockeytech_b', 27225), 'ohl', 27225, {
      meta_payload: {},
      shifts_payload: {},
    });
    expectPure(ohl, O.ohl_pbp_enriched_no_meta_no_shifts, anyOrder);
    ohl.every((r) => r.on_ice_home === null && r.on_ice_away === null).should.be.true();
    // No meta means no home team id (null): no event has a known side, so the right / vertical
    // frames are null while the fixed frame (no side needed) is filled.
    ohl.every((r) => r.home_team_id === null && r.x_coord_right === null && r.y_coord_vertical === null).should.be.true();
    ohl.some((r) => r.x_coord_fixed !== null).should.be.true();
  });
  it('player_toi (tie order undefined in py -> compared sorted)', () => {
    expectFrame(A.player_toi(A.parse_shifts(shifts42, 42)), O.pwhl_player_toi, { sortBy: byPid });
  });
  it('corsi_fenwick (team) and corsi_fenwick_on_ice', () => {
    expectPure(A.corsi_fenwick(enriched), O.pwhl_corsi_fenwick_team, { sortBy: byTeam });
    expectPure(A.corsi_fenwick_on_ice(enriched), O.pwhl_corsi_fenwick_on_ice);
  });
  it('game_corsi_rows == py <lg>_game_corsi', () => {
    expectPure(A.game_corsi_rows(enriched, A.parse_shifts(shifts42, 42)), O.pwhl_family_game_corsi);
  });
  it('add_strength_state with and without goalie ids', () => {
    const g = O.pwhl_strength_state.goalie_ids;
    expectPure(A.add_strength_state(enriched, g), O.pwhl_strength_state.out, anyOrder);
    expectPure(A.add_strength_state(enriched), O.pwhl_strength_state_no_goalies, anyOrder);
  });
});

describe('hockeytech analytics: derived coordinates on the real PWHL game 42 (sdv-internal-refs #50 / #51)', () => {
  const rows = A.enrich_pbp(A.parse_pbp(pbp42, 'hockeytech_a', 42), 'pwhl', 42, { meta_payload: meta42 });
  const isHome = (r) => String(r.team_id) === String(r.home_team_id);
  const shots = rows.filter((r) => (r.event === 'shot' || r.event === 'goal') && r.x_coord_original !== null);
  const median = (xs) => {
    const s = [...xs].sort((a, b) => a - b);
    return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  };

  it('every shot and goal is on the rink in the fixed, right and vertical frames', () => {
    shots.length.should.be.above(50); // known-positive control: 70 shots + goals, both teams
    for (const r of shots) {
      for (const c of ['x_coord_fixed', 'x_coord_right', 'y_coord_vertical'])
        Math.abs(r[c]).should.be.belowOrEqual(100, `${c} ${r[c]}`);
      for (const c of ['y_coord_fixed', 'y_coord_right', 'x_coord_vertical'])
        Math.abs(r[c]).should.be.belowOrEqual(42.5, `${c} ${r[c]}`);
    }
  });
  it('every team shoots right in the right frame; the home team shoots right in the fixed frame', () => {
    const home = shots.filter(isHome);
    const visitor = shots.filter((r) => !isHome(r));
    home.length.should.be.above(20);
    visitor.length.should.be.above(20);
    median(home.map((r) => r.x_coord_right)).should.be.above(0);
    median(visitor.map((r) => r.x_coord_right)).should.be.above(0);
    median(home.map((r) => r.x_coord_fixed)).should.be.above(0);
    median(visitor.map((r) => r.x_coord_fixed)).should.be.below(0);
  });
  it('the vertical frame is the right frame turned 90 degrees: (-y_right, x_right)', () => {
    for (const r of rows) {
      should(r.x_coord_vertical).equal(r.y_coord_right === null ? null : -r.y_coord_right);
      should(r.y_coord_vertical).equal(r.x_coord_right);
    }
  });
  it('a centre-ice faceoff (raw 300, 150) is (0, 0) in the fixed frame', () => {
    const ctr = rows.filter((r) => r.event === 'faceoff' && r.x_coord_original === 300 && r.y_coord_original === 150);
    ctr.length.should.be.above(0);
    for (const r of ctr) (r.x_coord_fixed === 0 && r.y_coord_fixed === 0).should.be.true(); // -0 == 0
  });
  it('an event with no known side (faceoffs carry no team) has null right / vertical frames', () => {
    const fo = rows.filter((r) => r.event === 'faceoff');
    fo.length.should.be.above(0);
    for (const r of fo) {
      should(r.team_id).be.null();
      [r.x_coord_right, r.y_coord_right, r.x_coord_vertical, r.y_coord_vertical].should.eql([null, null, null, null]);
      r.x_coord_fixed.should.be.a.Number(); // the fixed frame needs no side
    }
  });
});

describe('hockeytech analytics: edge cases vs the oracle (hand-built frames through the same py code)', () => {
  const S = O.synthetic_build_on_ice;
  it('build_on_ice: line-change boundary, goal epsilon (default / 0 / 5), clamp to period start, unseen period, null time', () => {
    expectFrame(A.build_on_ice(S.pbp, S.shifts), S.default_eps);
    expectFrame(A.build_on_ice(S.pbp, S.shifts, 0), S.eps0);
    expectFrame(A.build_on_ice(S.pbp, S.shifts, 5), S.eps5);
    expectFrame(A.build_on_ice(S.pbp, []), S.no_shifts); // empty shifts
  });
  it('add_strength_state: pulled goalie, impossible counts, duplicates, no / empty goalie list', () => {
    const T = O.synthetic_strength_state;
    expectFrame(A.add_strength_state(T.rows, T.goalie_ids), T.with_goalies);
    expectFrame(A.add_strength_state(T.rows), T.no_goalies);
    expectFrame(A.add_strength_state(T.rows, []), T.empty_goalie_list);
  });
  it('add_clock_columns: period starts, period offsets, null / unparseable parts', () => {
    expectFrame(A.add_clock_columns(O.synthetic_clock.rows), O.synthetic_clock.out);
    (() => A.add_clock_columns([{ time_of_period: 'oops', period_of_game: '1' }])).should.throw(/out of bounds/);
  });
  it('add_coord_transforms: home/away, null team, null coords', () => {
    const rows = A.add_coord_transforms(O.synthetic_coords.rows);
    expectFrame(rows, O.synthetic_coords.out);
    // [x_fixed, y_fixed, x_right, y_right, x_vertical, y_vertical], worked by hand from the feet
    // x = raw_x / 3 - 100, y = 42.5 - raw_y * 85 / 300 (raw rows: (300,150) home, (0,0) visitor,
    // (850,400) home, (null,20) null team, (425.5,null) visitor, (100,75) null home_team_id).
    const want = [
      [0, 0, 0, 0, 0, 0],
      [100, -42.5, -100, 42.5, -42.5, -100],
      [-550 / 3, 212.5 / 3, -550 / 3, 212.5 / 3, -212.5 / 3, -550 / 3],
      [null, -110.5 / 3, null, null, null, null],
      [-125.5 / 3, null, 125.5 / 3, null, null, 125.5 / 3],
      [200 / 3, -21.25, null, null, null, null],
    ];
    const derived = ['x_coord_fixed', 'y_coord_fixed', 'x_coord_right', 'y_coord_right', 'x_coord_vertical', 'y_coord_vertical'];
    rows.forEach((r, i) =>
      derived.forEach((c, j) => {
        const w = want[i][j];
        if (w === null) should(r[c]).equal(null, `row ${i} ${c}`);
        else r[c].should.be.approximately(w, 1e-9, `row ${i} ${c}`);
      })
    );
    // no home_team_id column at all: the side is unknown, never defaulted to the visitor
    const [r] = A.add_coord_transforms([{ x_coord: 450, y_coord: 75, team_id: '1' }]);
    [r.x_coord_right, r.y_coord_right, r.x_coord_vertical, r.y_coord_vertical].should.eql([null, null, null, null]);
    [r.x_coord_fixed, r.y_coord_fixed].should.eql([-50, -21.25]);
  });
  it('add_coord_transforms twice: feet stay feet, a row added since is still canvas', () => {
    const C = O.synthetic_coords_twice;
    expectFrame(A.add_coord_transforms(C.rows), C.out);
  });
  it('enrich_pbp: an "OT1" row, blank / non-numeric meta ids, an empty {} record', () => {
    const E = O.synthetic_enrich;
    E.pbp[0].should.eql({}); // dropped, not a blank event row
    for (const { meta, frame } of E.out) {
      const rows = A.enrich_pbp(A.parse_pbp(E.pbp, 'hockeytech_a', 1), 'pwhl', 1, { meta_payload: meta, shifts_payload: E.shifts });
      expectPure(rows, frame, anyOrder);
    }
  });
  it('nobody as id 0, "0" or "", a blocked shot flagged isGoal, a power play long over by the third overtime', () => {
    const R = O.synthetic_rare_events;
    const rows = A.parse_pbp(R.pbp, 'hockeytech_a', 1);
    expectPure(A.enrich_pbp(rows, 'pwhl', 1, { meta_payload: R.meta, shifts_payload: {} }), R.out, anyOrder);
  });
  it('add_shot_distance_angle / scoring_chances: thresholds, goal_x, non-shots, null coords, scale guard', () => {
    const G = O.synthetic_shot_geometry;
    expectFrame(A.scoring_chances(A.add_shot_distance_angle(G.rows)), G.out);
    expectFrame(A.scoring_chances(A.add_shot_distance_angle(G.rows, 80), 15), G.out_goalx80);
    (() => A.add_shot_distance_angle(G.rows, 250)).should.throw(RangeError);
    (() => A.add_shot_distance_angle(G.rows, 0)).should.throw(RangeError);
  });
  it('add_shot_distance_angle: an empty-net goal measures to the net its team attacks (sdv-internal-refs #52)', () => {
    // A real PWHL game-42 goal row (no committed capture has an empty-net goal) moved to the
    // shooter's own half. Canvas (560, 150) is x = 86.67 ft, y = 0; the home team attacks x = -89,
    // so the shot is 175.67 ft, not the 2.33 ft to the nearer net.
    const parsed = A.parse_pbp(pbp42, 'hockeytech_a', 42);
    const goal = parsed.find((r) => r.event === 'goal');
    const { home_team_id: home, away_team_id: away } = A.enrich_pbp(parsed, 'pwhl', 42, { meta_payload: meta42 })[0];
    home.should.not.equal(away);
    const run = (over, meta = meta42) => A.enrich_pbp([{ ...goal, ...over }], 'pwhl', 42, { meta_payload: meta })[0];
    const FAR = 175 + 2 / 3;
    const NEAR = 2 + 1 / 3;
    const homeEN = run({ x_coord: 560, y_coord: 150, team_id: home, empty_net: '1' });
    homeEN.shot_distance.should.be.approximately(FAR, 1e-9);
    homeEN.shot_angle.should.equal(0);
    homeEN.scoring_chance.should.be.false();
    // the same goal with a goalie in net: mirrored coordinates, nearer net
    const homeGoalie = run({ x_coord: 560, y_coord: 150, team_id: home, empty_net: '0' });
    homeGoalie.shot_distance.should.be.approximately(NEAR, 1e-9);
    homeGoalie.scoring_chance.should.be.true();
    run({ x_coord: 40, y_coord: 150, team_id: away, empty_net: '1' }).shot_distance.should.be.approximately(FAR, 1e-9);
    // on the attacking half the two formulas agree
    run({ x_coord: 40, y_coord: 150, team_id: home, empty_net: '1' }).shot_distance.should.be.approximately(NEAR, 1e-9);
    // unknown side (no meta, so home_team_id null; or a null team_id): nearer net kept
    run({ x_coord: 560, y_coord: 150, team_id: home, empty_net: '1' }, {}).shot_distance.should.be.approximately(NEAR, 1e-9);
    run({ x_coord: 560, y_coord: 150, team_id: null, empty_net: '1' }).shot_distance.should.be.approximately(NEAR, 1e-9);
    // the goal-twin shot row carries no empty_net: unchanged
    const twin = run({ event: 'shot', x_coord: 560, y_coord: 150, team_id: home, empty_net: undefined });
    twin.shot_distance.should.be.approximately(NEAR, 1e-9);
    // feet frame, columns absent: nearer net; a custom goal_x moves the attacked net too
    A.add_shot_distance_angle([{ event: 'goal', x_coord: 50, y_coord: 0, empty_net: '1' }])[0].shot_distance.should.equal(39);
    const g80 = A.add_shot_distance_angle([{ event: 'goal', x_coord: 50, y_coord: 30, empty_net: '1', team_id: 7, home_team_id: '7' }], 80)[0];
    g80.shot_distance.should.be.approximately(Math.hypot(130, 30), 1e-9);
    g80.shot_angle.should.be.approximately((Math.atan2(30, 130) * 180) / Math.PI, 1e-9);
  });
  it('backfill_power_play: window truncated at a goal, shorthanded flag, second penalty', () => {
    expectFrame(A.backfill_power_play(O.synthetic_backfill_power_play.rows), O.synthetic_backfill_power_play.out);
  });
  it('corsi_fenwick / corsi_fenwick_on_ice: null team, null on-ice, blocked shots Corsi-only', () => {
    const C = O.synthetic_corsi;
    expectPure(A.corsi_fenwick(C.rows), C.team, { sortBy: byTeam });
    expectPure(A.corsi_fenwick_on_ice(C.rows), C.on_ice);
    // a blank home team is an unknown side: no home / away split, so no rows for those events
    const B = O.synthetic_corsi_blank_home;
    expectPure(A.corsi_fenwick_on_ice(B.rows), B.on_ice);
  });
  it('player_toi: null end_s, multi-stint players', () => {
    expectFrame(A.player_toi(O.synthetic_toi.rows), O.synthetic_toi.out, { sortBy: byPid });
  });
  it('empty frames in, empty frames out', () => {
    for (const f of [A.player_toi, A.corsi_fenwick, A.corsi_fenwick_on_ice, A.add_clock_columns, A.backfill_power_play]) {
      f([]).should.eql([]);
    }
    A.enrich_pbp([], 'pwhl', 1).should.eql([]);
    A.game_corsi_rows([], []).should.eql([]);
  });
  it('per60', () => A.per60(20, 1131).should.equal(O.pwhl_family_game_corsi.rows[0].corsi_for_per60));
});

describe('hockeytech analytics: more saved games vs the oracle', () => {
  const count = (rows, f) => rows.filter(f).length;
  it('the second player and the goalie going out (real PWHL faceoffs, hits, penalties, goalie changes)', () => {
    const rows = A.parse_pbp(load('pwhl_second_players'), 'hockeytech_a', 0);
    expectPure(rows, O.pwhl_second_players);
    for (const ev of ['faceoff', 'hit', 'penalty']) count(rows, (r) => r.event === ev && r.player_two_id !== null).should.be.above(0, ev);
    count(rows, (r) => r.event === 'penalty' && r.player_two_id === null).should.be.above(0); // bench minors
    count(rows, (r) => r.goalie_out_id !== null).should.be.above(0);
  });
  const game = (lg, id) => {
    const { pbp, summary } = JSON.parse(gunzipSync(readFileSync(join(dir, 'shot_games', `${lg}_${id}.json.gz`))));
    const meta_payload = { GC: { Gamesummary: summary } };
    const rows = A.enrich_pbp(A.parse_pbp(pbp, HOCKEYTECH_LEAGUES[lg].pbpStyle, id), lg, id, { meta_payload, shifts_payload: {} });
    expectPure(rows, O[`game_${lg}_${id}`], anyOrder);
    return rows;
  };
  it('AHL 1027696: three overtimes', () => {
    count(game('ahl', 1027696), (r) => r.period_of_game === '6').should.be.above(0);
  });
  it('OHL 28455: penalty shots (one scored), overtime, a shootout', () => {
    const rows = game('ohl', 28455);
    count(rows, (r) => r.event === 'shootout' && r.player_id !== null && r.team_id !== null).should.equal(12);
    count(rows, (r) => r.event === 'penaltyshot').should.equal(2);
  });
});

describe('hockeytech client + registry vs the oracle', () => {
  afterEach(() => resetConfig());
  it('stripJsonp drops a wrapper and trailing semicolons', () => {
    O.strip_jsonp.in.map(stripJsonp).should.eql(O.strip_jsonp.out);
  });
  it('otPeriodLength of every league', () => {
    Object.fromEntries(Object.entries(HOCKEYTECH_LEAGUES).map(([lg, c]) => [lg, c.otPeriodLength])).should.eql(O.ot_period_length);
  });
  it('resolveSeasonId("pwhl") when the seasons fetch fails: a warned table answer, or the fetch error (a 400 / 422 always)', async () => {
    let http;
    configure({ retries: 0, transport: async (req) => ({ status: http, headers: {}, data: '<html>oops</html>', url: req.url }) });
    const ERRORS = { AssetFetchError, NoDataError, ValueError: InvalidParameterError }; // py name -> JS class
    const warned = [];
    const onWarning = (w) => warned.push(w.code);
    process.on('warning', onWarning);
    try {
      for (const { status, season, gameType, season_id, error, warnings } of O.resolve_pwhl_failed_fetch) {
        http = status;
        warned.length = 0;
        const got = resolveSeasonId('pwhl', { season, gameType });
        if (error) await got.should.be.rejectedWith(ERRORS[error]);
        else (await got).should.equal(season_id);
        await new Promise((r) => setImmediate(r)); // warnings are emitted on the next tick
        warned.should.eql(warnings.map(() => 'SDV_HOCKEYTECH_SEASON_FALLBACK'));
      }
    } finally {
      process.off('warning', onWarning);
    }
  });
});

describe('hockeytech analytics: per-league wrappers (offline stub transport serving the captures)', () => {
  const jsonp = (o) => `angular.callbacks._0(${JSON.stringify(o)})`;
  const calls = [];
  let mode = 'ok'; // ok | garbage | sentinel | emptyGame
  before(() => {
    configure({
      retries: 0,
      transport: async (req) => {
        const q = req.query ?? {};
        calls.push({ url: req.url, q });
        if (mode === 'garbage') return { status: 200, headers: {}, data: '<html>blocked</html>', url: req.url };
        if (mode === 'sentinel') return { status: 200, headers: {}, data: jsonp({ error: 'invalid key' }), url: req.url };
        let body = {};
        if (mode === 'emptyGame') {
          if (q.view === 'gameshifts') body = { SiteKit: { Gameshifts: { home: [], visitor: [] } } };
          else if (q.feed === 'statviewfeed') body = [];
          else if (q.feed === 'gc') body = { GC: { Gamesummary: {} } };
          return { status: 200, headers: {}, data: jsonp(body), url: req.url };
        }
        if (q.client_code === 'pwhl') {
          if (q.feed === 'modulekit' && q.view === 'gameshifts') body = shifts42;
          else if (q.feed === 'statviewfeed') body = pbp42;
          else if (q.feed === 'gc') body = meta42;
        } else if (q.client_code === 'ohl' && q.feed === 'statviewfeed') body = ohlPbp;
        return { status: 200, headers: {}, data: jsonp(body), url: req.url };
      },
    });
  });
  after(() => resetConfig());

  it('every league exposes <lg>_game_shifts / _player_toi / _game_corsi on sdv.hockeytech (snake + camel)', () => {
    for (const lg of ['pwhl', 'ahl', 'ohl', 'whl', 'qmjhl', 'echl', 'mjhl']) {
      sdv.hockeytech[`${lg}_game_shifts`].should.be.a.Function();
      sdv.hockeytech[`${lg}_player_toi`].should.be.a.Function();
      sdv.hockeytech[`${lg}_game_corsi`].should.be.a.Function();
      sdv.hockeytech[`${lg}GameShifts`].should.be.a.Function();
      sdv.hockeytech[`${lg}PlayerToi`].should.be.a.Function();
      sdv.hockeytech[`${lg}GameCorsi`].should.be.a.Function();
    }
    sdv.hockeytech.hockeytech_game_shifts.should.be.a.Function(); // the raw-feed flat wrapper is untouched
  });
  it('pwhl_game_shifts / pwhl_player_toi / pwhl_game_corsi match py end to end', async () => {
    expectFrame(await sdv.hockeytech.pwhl_game_shifts(42), ids(O.pwhl_family_game_shifts));
    expectFrame(await sdv.hockeytech.pwhl_player_toi(42), ids(O.pwhl_family_player_toi), { sortBy: byPid });
    expectFrame(await sdv.hockeytech.pwhl_game_corsi(42), ids(O.pwhl_family_game_corsi));
    const shiftCall = calls.find((c) => c.q.view === 'gameshifts');
    String(shiftCall.q.game_id).should.equal('42');
    shiftCall.q.client_code.should.equal('pwhl');
  });
  it('generic league-parameterised forms', async () => {
    expectFrame(
      await sdv.hockeytech.hockeytech_player_toi({ league: 'pwhl', game_id: 42 }),
      ids(O.pwhl_family_player_toi),
      { sortBy: byPid }
    );
    expectFrame(await sdv.hockeytech.hockeytechGameCorsi({ league: 'pwhl', game_id: 42 }), ids(O.pwhl_family_game_corsi));
  });
  it('a valid game with no events / shifts (envelopes present, no rows) is [] for every function', async () => {
    mode = 'emptyGame';
    try {
      for (const f of ['game_shifts', 'player_toi', 'pbp', 'game_corsi']) {
        (await sdv.hockeytech[`ohl_${f}`](27225)).should.eql([]);
      }
    } finally {
      mode = 'ok';
    }
  });
  for (const bad of ['garbage', 'sentinel']) {
    it(`a ${bad} 200 body is AssetFetchError, never an empty game`, async () => {
      mode = bad;
      try {
        for (const f of ['game_shifts', 'player_toi', 'pbp', 'game_corsi']) {
          await sdv.hockeytech[`pwhl_${f}`](42).should.be.rejectedWith(AssetFetchError);
        }
        await sdv.hockeytech.hockeytech_enriched_pbp({ league: 'pwhl', game_id: 42 }).should.be.rejectedWith(AssetFetchError);
      } finally {
        mode = 'ok';
      }
    });
  }
  it('pwhl_pbp (public in py) matches the enriched oracle', async () => {
    expectFrame(await sdv.hockeytech.pwhl_pbp(42), ids(O.pwhl_family_pbp), anyOrder);
  });
  it('the four wrappers return id columns as decimal strings, like parse_hockeytech_pbp: ids join across them', async () => {
    const out = {
      shifts: await sdv.hockeytech.pwhl_game_shifts(42),
      toi: await sdv.hockeytech.pwhl_player_toi(42),
      pbp: await sdv.hockeytech.pwhl_pbp(42),
      corsi: await sdv.hockeytech.pwhl_game_corsi(42),
      flat: parse_hockeytech_pbp(pbp42),
    };
    for (const [name, rows] of Object.entries(out)) {
      rows.length.should.be.above(0, name);
      const idCols = Object.keys(rows[0]).filter(isIdColumn);
      idCols.length.should.be.above(0, name);
      for (const c of idCols) rows.every((r) => r[c] == null || typeof r[c] === 'string').should.be.true(`${name}.${c}`);
    }
    // the pure frame functions stay py-faithful (numbers); the wrappers convert on the way out
    A.parse_shifts(shifts42, 42).some((r) => typeof r.player_id === 'number').should.be.true();
    const toi = new Set(out.toi.map((r) => r.player_id));
    out.shifts.every((r) => toi.has(r.player_id)).should.be.true();
    out.corsi.every((r) => toi.has(r.player_id)).should.be.true();
    out.pbp[0].game_id.should.equal('42');
  });
  it('new public names never collide with an existing flat sdv.hockeytech key', () => {
    const flat = new Set(Object.keys(FLAT));
    const camel = (x) => x.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());
    const mine = [];
    for (const lg of ['pwhl', 'ahl', 'ohl', 'whl', 'qmjhl', 'echl', 'mjhl']) {
      for (const f of ['game_shifts', 'player_toi', 'game_corsi', 'pbp']) mine.push(`${lg}_${f}`);
    }
    mine.push('hockeytech_shift_stints', 'hockeytech_enriched_pbp', 'hockeytech_player_toi', 'hockeytech_game_corsi');
    for (const n of mine) {
      flat.has(n).should.be.false(n);
      flat.has(camel(n)).should.be.false(camel(n));
    }
    // and the real namespace carries the flat raw-feed wrappers unchanged
    sdv.hockeytech.hockeytech_game_shifts.should.equal(FLAT.hockeytech_game_shifts);
  });
});

describe('hockeytech analytics: live 2026-10-05 captures (MJHL access denied, USHL partial pbp) vs the py oracle', () => {
  const live = (n) => readFileSync(join(dir, 'live-2026-10-05', `${n}.txt`), 'utf8');
  const GAMES = { mjhl: 7301, ushl: 13506 };
  let override = null; // { league, feed/view -> text }
  before(() => {
    configure({
      retries: 0,
      transport: async (req) => {
        const q = req.query ?? {};
        const key = q.view === 'gameshifts' ? 'shifts' : q.feed === 'statviewfeed' ? 'pbp' : 'summary';
        let text;
        if (override && override[key] !== undefined) text = override[key];
        else if (q.client_code === 'ohl' && key === 'shifts') text = live('ohl_shifts_29044');
        else text = live(`${q.client_code}_${key}_${GAMES[q.client_code]}`);
        return { status: 200, headers: {}, data: text, url: req.url };
      },
    });
  });
  after(() => resetConfig());
  afterEach(() => {
    override = null;
  });

  it('the MJHL summary really is the plain-text "Feed type access denied." reply', () => {
    live('mjhl_summary_7301').should.equal('Feed type access denied.');
  });
  for (const lg of ['mjhl', 'ushl']) {
    it(`${lg}: pbp (goals / penalties / goalie changes only) matches py; shifts / toi / corsi are [] like py`, async () => {
      const pbp = await sdv.hockeytech[`${lg}_pbp`](GAMES[lg]);
      expectFrame(pbp, ids(O[`live_${lg}_pbp`]), anyOrder);
      // known-positive control: real events came back, with no shot rows and no coordinates (partial feed)
      pbp.length.should.be.above(15);
      pbp.some((r) => r.event === 'goal').should.be.true();
      pbp.every((r) => r.event !== 'shot' && r.x_coord === null).should.be.true();
      expectFrame(await sdv.hockeytech[`${lg}_game_shifts`](GAMES[lg]), ids(O[`live_${lg}_game_shifts`]));
      expectFrame(await sdv.hockeytech[`${lg}_player_toi`](GAMES[lg]), ids(O[`live_${lg}_player_toi`]));
      expectFrame(await sdv.hockeytech[`${lg}_game_corsi`](GAMES[lg]), ids(O[`live_${lg}_game_corsi`]));
    });
  }
  it('an access-denied pbp or shifts feed is "nothing here" ([]), not a failed fetch', async () => {
    override = { pbp: 'Feed type access denied.', shifts: 'Feed type access denied.' };
    (await sdv.hockeytech.mjhl_pbp(7301)).should.eql([]);
    (await sdv.hockeytech.mjhl_game_shifts(7301)).should.eql([]);
    (await sdv.hockeytech.mjhl_game_corsi(7301)).should.eql([]);
  });
  it('the access-denied sentinel tolerates whitespace / CRLF / BOM / optional period', async () => {
    for (const body of [
      'Feed type access denied.\n',
      'Feed type access denied.\r\n',
      ' Feed type access denied.',
      '﻿Feed type access denied.',
      '﻿Feed type access denied\r\n',
      'feed type access denied',
    ]) {
      override = { pbp: body, shifts: body };
      (await sdv.hockeytech.mjhl_pbp(7301)).should.eql([], JSON.stringify(body));
      (await sdv.hockeytech.mjhl_game_shifts(7301)).should.eql([], JSON.stringify(body));
    }
  });
  it('near-miss sentinels are AssetFetchError', async () => {
    for (const body of ['Feed type access denied!', 'Feed type access deniedX', 'Feed type access denied. Contact us']) {
      override = { pbp: body };
      await sdv.hockeytech.mjhl_pbp(7301).should.be.rejectedWith(AssetFetchError);
      override = { shifts: body };
      await sdv.hockeytech.mjhl_game_shifts(7301).should.be.rejectedWith(AssetFetchError);
    }
  });
  it('an empty OHL shift envelope (real capture) is []', async () => {
    (await sdv.hockeytech.ohl_game_shifts(29044)).should.eql([]);
  });
  it('unrecognised bodies are still AssetFetchError (near-miss text, HTML, invalid-view sentinels)', async () => {
    const bads = [
      'Feed type access granted.',
      'Access denied.',
      '<html>blocked</html>',
      JSON.stringify({ error: 'InvalidView error: gameshifts' }),
      JSON.stringify({ SiteKit: { Undefined: 'Undefined Tab gameshifts' } }),
    ];
    for (const b of bads) {
      override = { shifts: b };
      await sdv.hockeytech.ushl_game_shifts(13506).should.be.rejectedWith(AssetFetchError);
      override = { pbp: b };
      await sdv.hockeytech.ushl_pbp(13506).should.be.rejectedWith(AssetFetchError);
    }
    override = { summary: 'nope' };
    await sdv.hockeytech.ushl_pbp(13506).should.be.rejectedWith(AssetFetchError);
  });
});
