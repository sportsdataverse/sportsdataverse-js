import should from 'should';
import {
  parse_mlb_statcast_leaderboard,
  parse_mlb_statcast_search,
  parse_mlb_statcast_gamefeed,
  parse_mlb_statcast_schedule,
  parse_mlb_statcast_html_leaderboard,
  parse_mlb_statcast_player,
  csvToRowsRaw,
  underscoreKeys,
} from '../../dist/parsers/mlb_statcast.js';
import {
  pipe,
  translateFilters,
  dateChunks,
} from '../../dist/leagues/mlb_statcast_extra.js';
import { parserFor, PARSERS } from '../../dist/parsers/_registry.js';
import sdv from '../../dist/index.js';
import { configure, resetConfig } from '../../dist/core/config.js';
import { SAVANT_QUERY_NAMES, statcastGet } from '../../dist/core/statcast_runtime.js';
import { AssetFetchError, InvalidParameterError } from '../../dist/core/errors.js';
import { _int64Warned } from '../../dist/core/int64.js';
import { SAVANT_QUERY_NAMES as PLAYGROUND_NAMES } from '../../docs/src/playground/resolve.mjs';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse as parseYaml } from 'yaml';

// Unit tests for the Baseball Savant / Statcast parsers + the hand-written
// search/player helpers. Inline raw payloads (no network) -> tidy rows: row
// count + key columns. CSV text -> leaderboard rows; a gamefeed JSON ->
// per-pitch rows; an HTML <script>const data=[...] -> html-leaderboard rows; a
// serverVals HTML -> player rows; a schedule JSON -> per-game rows. Plus the
// _pipe / filter-translation unit tests (incl. scalar season=2024).

describe('parsers/mlb_statcast: parse_mlb_statcast_leaderboard (CSV)', () => {
  it('parses a tiny CSV into rows, keeping the comma first-header verbatim', () => {
    const csv =
      '"last_name, first_name",player_id,xwOBA,attempts\n' +
      '"Judge, Aaron",592450,0.458,540\n' +
      '"Ohtani, Shohei",660271,0.412,602';
    const rows = parse_mlb_statcast_leaderboard(csv);
    rows.length.should.equal(2);
    // first column header is preserved verbatim (comma + space), matching the
    // Python parser which does NOT collapse it to last_name_first_name.
    rows[0].should.have.property('last_name, first_name', 'Judge, Aaron');
    // numeric columns are numbers, as pandas.read_csv types them in sdv-py
    rows[0].should.have.property('player_id', '592450');
    rows[0].should.have.property('xw_oba', 0.458); // xwOBA -> xw_oba (underscore)
    rows[0].should.have.property('attempts', 540);
    rows[1].should.have.property('last_name, first_name', 'Ohtani, Shohei');
  });

  it('returns [] for empty / non-string input', () => {
    parse_mlb_statcast_leaderboard('').should.eql([]);
    parse_mlb_statcast_leaderboard('   ').should.eql([]);
    parse_mlb_statcast_leaderboard(null).should.eql([]);
    parse_mlb_statcast_leaderboard({}).should.eql([]);
  });

  it('parse_mlb_statcast_search shares the CSV path (one row per result)', () => {
    const csv = 'pitch_type,release_speed,launch_speed\nFF,95.2,108.4\nSL,87.1,92.0';
    const rows = parse_mlb_statcast_search(csv);
    rows.length.should.equal(2);
    rows[0].should.have.property('pitch_type', 'FF');
    rows[0].should.have.property('release_speed', 95.2);
    rows[1].should.have.property('launch_speed', 92);
  });

  it('types CSV columns the way pandas.read_csv does (NA cells null; numeric / bool columns)', () => {
    const csv = 'id,name,flag,pct,note\n1,A,True,0.5,\n2,,False,NA,x\n3,C,true,,NaN';
    parse_mlb_statcast_leaderboard(csv).should.eql([
      { id: '1', name: 'A', flag: true, pct: 0.5, note: null }, // an id column: decimal strings (v4)
      { id: '2', name: null, flag: false, pct: null, note: 'x' },
      { id: '3', name: 'C', flag: true, pct: null, note: null },
    ]);
  });

  it('integers beyond Number.MAX_SAFE_INTEGER stay exact as BigInt (one warning per column per process, code SDV_INT64); inf / -inf are +/-Infinity', async () => {
    _int64Warned.clear();
    const warned = [];
    const onWarn = (w) => warned.push(w);
    process.on('warning', onWarn);
    try {
      for (let call = 0; call < 2; call++) {
        parse_mlb_statcast_leaderboard('big,x\n9007199254740993,inf\n2,-inf').should.eql([
          { big: 9007199254740993n, x: Infinity },
          { big: 2n, x: -Infinity },
        ]);
      }
    } finally {
      await new Promise((r) => setImmediate(r));
      process.off('warning', onWarn);
    }
    const big = warned.filter((w) => /"big".*BigInt/.test(w.message));
    big.length.should.equal(1); // two calls, one warning
    big[0].code.should.equal('SDV_INT64');
  });

  it('an id column is exact decimal strings in every era: 6-digit and beyond-2^53 ids, CSV and JSON alike', () => {
    // CSV text is exact, so a 64-bit id never passes through a rounded number
    const rows = parse_mlb_statcast_leaderboard('player_id,game_pk,v\n592450,745444,1\n9007199254740993,401628579101849903,2');
    rows.map((r) => r.player_id).should.eql(['592450', '9007199254740993']);
    rows.map((r) => r.game_pk).should.eql(['745444', '401628579101849903']);
    rows.map((r) => r.v).should.eql([1, 2]);
    // `n_pk` is the pickoff count (leaderboard_pitcher_running_game / basestealing_run_value), not an id
    parse_mlb_statcast_leaderboard('player_id,n_pk,game_pk\n592450,3,745444')[0].should.eql({ player_id: '592450', n_pk: 3, game_pk: '745444' });
    JSON.stringify(rows).should.be.a.String(); // no BigInt left in an id column
    parse_mlb_statcast_gamefeed({ team_home: [{ game_pk: '401628579101849903', batter: 660271 }, { game_pk: '0745444', batter: '7' }] })
      .should.eql([{ game_pk: '401628579101849903', batter: '660271' }, { game_pk: '745444', batter: '7' }]);
  });

  it('pins MLBAM id columns to integers like sdv-py _pin_id_columns (CSV and the /gf feed)', () => {
    // the /gf feed ships game_pk as a digit string; sdv-py casts it to Int64
    parse_mlb_statcast_gamefeed({ team_home: [{ game_pk: '745444', batter: '660271', pitch_type: 'FF' }] }).should.eql([
      { game_pk: '745444', batter: '660271', pitch_type: 'FF' }, // Int64 in sdv-py: decimal strings (v4)
    ]);
    // a non-integral id column is left as read (sdv-py warns and does not cast)
    parse_mlb_statcast_leaderboard('game_pk,pitcher\n7.5,1\n8,2')[0].should.eql({ game_pk: 7.5, pitcher: '1' });
  });

  it('/gf "" id cell is null like sdv-py to_numeric (oracle: pin 719de79, pandas)', () => {
    parse_mlb_statcast_gamefeed({ team_home: [{ game_pk: '745444', batter: '' }, { game_pk: '745444', batter: '123' }] })
      .should.eql([{ game_pk: '745444', batter: null }, { game_pk: '745444', batter: '123' }]);
    parse_mlb_statcast_gamefeed({ team_home: [{ batter: '' }, { batter: null }, { batter: '4' }] })
      .should.eql([{ batter: null }, { batter: null }, { batter: '4' }]);
    // whitespace is not blank to pandas: column left as read
    parse_mlb_statcast_gamefeed({ team_home: [{ batter: ' ' }, { batter: '7' }] }).should.eql([{ batter: ' ' }, { batter: '7' }]);
  });

  it('mlb_statcast_search / _minors / _wbc with { parsed: true } return the typed rows (real 2024-06-15 capture)', async () => {
    // tests/fixtures/mlb_statcast/search_2024-06-15_head.csv at the sdv-py pin (test/fixtures/py/README.md)
    const csv = gunzipSync(
      readFileSync(new URL('../fixtures/py/mlb_statcast/search_2024-06-15_head.csv.gz', import.meta.url))
    ).toString('utf8');
    const transport = async (req) => ({ status: 200, headers: { 'content-type': 'text/csv' }, url: req.url, data: csv });
    configure({ transport: { mlb_statcast: transport } });
    try {
      const typed = parse_mlb_statcast_search(csv);
      typed.length.should.equal(46);
      for (const fn of ['mlb_statcast_search', 'mlb_statcast_search_minors', 'mlb_statcast_search_wbc']) {
        const rows = await sdv.mlb[fn]('2024-06-15', '2024-06-15', { parsed: true });
        rows.should.eql(typed, fn);
        rows[0].game_pk.should.be.a.String(); // MLBAM ids: decimal strings (v4 id rule)
        rows[0].batter.should.be.a.String();
        rows[0].release_speed.should.be.a.Number();
        const raw = await sdv.mlb[fn]('2024-06-15', '2024-06-15');
        raw[0].game_pk.should.be.a.String(); // raw = the CSV text cells
      }
    } finally {
      resetConfig();
    }
  });

  it('csvToRowsRaw keeps original headers; underscoreKeys applies the tidy pass', () => {
    // The hand-written search wrappers return csvToRowsRaw by default (raw) and
    // map through underscoreKeys only when { parsed: true } — this locks the split.
    const csv = '"last_name, first_name",xwOBA\n"Judge, Aaron",0.458';
    const raw = csvToRowsRaw(csv);
    raw.length.should.equal(1);
    raw[0].should.have.property('xwOBA', '0.458'); // raw: camelCase header preserved
    raw[0].should.have.property('last_name, first_name', 'Judge, Aaron');
    const tidy = raw.map(underscoreKeys);
    tidy[0].should.have.property('xw_oba', '0.458'); // tidy: underscore pass applied
    tidy[0].should.have.property('last_name, first_name', 'Judge, Aaron'); // comma preserved
  });
});

describe('parsers/mlb_statcast: parse_mlb_statcast_gamefeed (JSON)', () => {
  it('concats team_home + team_away into one row per pitch', () => {
    const raw = {
      team_home: [
        { pitch_type: 'FF', start_speed: 95.2, batter: { id: 1 } },
        { pitch_type: 'SL', start_speed: 87.1, batter: { id: 1 } },
      ],
      team_away: [{ pitch_type: 'CH', start_speed: 84.0, batter: { id: 2 } }],
    };
    const rows = parse_mlb_statcast_gamefeed(raw);
    rows.length.should.equal(3); // 2 home + 1 away
    rows[0].should.have.property('pitch_type', 'FF');
    rows[0].should.have.property('start_speed', 95.2);
    rows[0].should.have.property('batter_id', '1'); // nested flatten batter.id -> batter_id
    rows[2].should.have.property('pitch_type', 'CH');
  });

  it('falls back to exit_velocity when neither side is present', () => {
    const rows = parse_mlb_statcast_gamefeed({
      exit_velocity: [{ launch_speed: 108.4, launch_angle: 28 }],
    });
    rows.length.should.equal(1);
    rows[0].should.have.property('launch_speed', 108.4);
    rows[0].should.have.property('launch_angle', 28);
  });

  it('returns [] for empty / malformed input', () => {
    parse_mlb_statcast_gamefeed({}).should.eql([]);
    parse_mlb_statcast_gamefeed({ team_home: [], team_away: [] }).should.eql([]);
    parse_mlb_statcast_gamefeed(null).should.eql([]);
    parse_mlb_statcast_gamefeed('nope').should.eql([]);
  });
});

describe('parsers/mlb_statcast: parse_mlb_statcast_html_leaderboard (HTML-embedded JSON)', () => {
  it('extracts the embedded const data = [...] array and flattens it', () => {
    const html =
      '<html><head></head><body>' +
      '<script type="text/javascript">' +
      'var methods_data = {ignore: true};' + // word-boundary guard: must NOT match `data`
      'const data = [' +
      '{"player_id":592450,"name":"Judge","value":{"runs":7}},' +
      '{"player_id":660271,"name":"Ohtani","value":{"runs":5}}' +
      '];' +
      'var other = 1;' +
      '</script></body></html>';
    const rows = parse_mlb_statcast_html_leaderboard(html);
    rows.length.should.equal(2);
    rows[0].should.have.property('player_id', '592450');
    rows[0].should.have.property('name', 'Judge');
    rows[0].should.have.property('value_runs', 7); // nested flatten value.runs -> value_runs
  });

  it('types text columns as sdv-py _numeric_text does: "" is null, any other text leaves the column as read', () => {
    const col = (name, ...cells) =>
      parse_mlb_statcast_html_leaderboard(`<script>const data = ${JSON.stringify(cells.map((v) => ({ [name]: v })))};</script>`).map((r) => r[name]);
    // expected values: sdv-py parse_mlb_statcast_html_leaderboard at the vendor pin
    col('index_hr', '105', '').should.eql([105, null]);
    col('index_hr', ' 105 ', '98.5').should.eql([105, 98.5]);
    col('index_hr', '105', null).should.eql([105, null]);
    col('index_hr', '', '').should.eql([null, null]);
    col('index_hr', '105', '  ').should.eql(['105', '  ']);
    col('index_hr', ' ', ' ').should.eql([' ', ' ']);
    col('index_hr', '105', 'NA').should.eql(['105', 'NA']);
    col('venue_id', '3', '').should.eql(['3', null]); // the v4 id rule: ids stay strings
    col('venue_id', '3', '  ').should.eql(['3', '  ']);
  });

  it('returns [] when no data array is present / input not a string', () => {
    parse_mlb_statcast_html_leaderboard('<html>no script here</html>').should.eql([]);
    parse_mlb_statcast_html_leaderboard('').should.eql([]);
    parse_mlb_statcast_html_leaderboard(null).should.eql([]);
  });
});

describe('parsers/mlb_statcast: parse_mlb_statcast_player (serverVals HTML)', () => {
  it('decodes serverVals and flattens the requested section (default statcast)', () => {
    const html =
      '<script>var serverVals = {' +
      '"statcast":[{"season":2024,"xwoba":0.458,"team":{"abbrev":"NYY"}},{"season":2023,"xwoba":0.401,"team":{"abbrev":"NYY"}}],' +
      '"statcastGameLogs":[{"game_pk":745444,"hits":2}]' +
      '};</script>';
    const rows = parse_mlb_statcast_player(html);
    rows.length.should.equal(2);
    rows[0].should.have.property('season', 2024);
    rows[0].should.have.property('xwoba', 0.458);
    rows[0].should.have.property('team_abbrev', 'NYY'); // nested flatten

    const logs = parse_mlb_statcast_player(html, 'statcastGameLogs');
    logs.length.should.equal(1);
    logs[0].should.have.property('game_pk', '745444');
    logs[0].should.have.property('hits', 2);
  });

  it('returns [] when the page / section is absent', () => {
    parse_mlb_statcast_player('<html>nope</html>').should.eql([]);
    parse_mlb_statcast_player('<script>var serverVals = {"statcast":[]};</script>').should.eql([]);
    parse_mlb_statcast_player('').should.eql([]);
    parse_mlb_statcast_player(null).should.eql([]);
  });
});

describe('parsers/mlb_statcast: parse_mlb_statcast_schedule (JSON)', () => {
  it('unrolls schedule.dates[].games[] into one row per game', () => {
    const raw = {
      schedule: {
        dates: [
          {
            date: '2024-07-04',
            games: [
              { gamePk: 745444, teams: { home: { team: { id: 147 } } } },
              { gamePk: 745445, teams: { home: { team: { id: 121 } } } },
            ],
          },
          { date: '2024-07-05', games: [{ gamePk: 745446 }] },
        ],
      },
    };
    const rows = parse_mlb_statcast_schedule(raw);
    rows.length.should.equal(3);
    rows[0].should.have.property('game_pk', '745444'); // gamePk -> game_pk
    rows[0].should.have.property('teams_home_team_id', '147'); // nested flatten
    rows[2].should.have.property('game_pk', '745446');
  });

  it('returns [] for missing / malformed schedule', () => {
    parse_mlb_statcast_schedule({}).should.eql([]);
    parse_mlb_statcast_schedule({ schedule: {} }).should.eql([]);
    parse_mlb_statcast_schedule({ schedule: { dates: [] } }).should.eql([]);
    parse_mlb_statcast_schedule(null).should.eql([]);
  });
});

describe('mlb_statcast_extra: _pipe / filter translation', () => {
  it('pipe() formats scalars + iterables with a trailing pipe', () => {
    pipe(['FF', 'SL']).should.equal('FF|SL|');
    pipe('FF').should.equal('FF|');
    pipe('FF|').should.equal('FF|'); // already-piped string is left alone
    pipe(2024).should.equal('2024|'); // non-string scalar season=2024 -> "2024|"
    pipe(null).should.equal('');
    pipe(undefined).should.equal('');
    pipe([]).should.equal('');
  });

  it('translateFilters maps friendly kwargs to Savant query keys', () => {
    const out = translateFilters({
      season: 2024, // scalar -> "2024|" under hfSea
      pitch_type: ['FF', 'SL'],
      at_bat_result: 'home_run',
      batters_lookup: 592450, // -> batters_lookup[] list of strings
      team: 'NYY', // scalar passthrough
      hfZ: '7|8|9', // raw Savant param forwarded verbatim
    });
    out.should.have.property('hfSea', '2024|');
    out.should.have.property('hfPT', 'FF|SL|');
    out.should.have.property('hfAB', 'home_run|');
    out['batters_lookup[]'].should.eql(['592450']);
    out.should.have.property('team', 'NYY');
    out.should.have.property('hfZ', '7|8|9'); // unknown key passed through
  });

  it('dateChunks splits an inclusive range into windows', () => {
    dateChunks('2024-06-01', '2024-06-16', 7).should.eql([
      ['2024-06-01', '2024-06-07'],
      ['2024-06-08', '2024-06-14'],
      ['2024-06-15', '2024-06-16'],
    ]);
    // single day
    dateChunks('2024-06-01', '2024-06-01', 7).should.eql([['2024-06-01', '2024-06-01']]);
  });
});

describe('parsers/_registry: mlb_statcast parsers registered', () => {
  it('registers + resolves each statcast parser by name', () => {
    for (const name of [
      'parse_mlb_statcast_leaderboard',
      'parse_mlb_statcast_search',
      'parse_mlb_statcast_gamefeed',
      'parse_mlb_statcast_schedule',
      'parse_mlb_statcast_html_leaderboard',
      'parse_mlb_statcast_player',
    ]) {
      Object.keys(PARSERS).should.containEql(name);
      (typeof parserFor(name)).should.equal('function');
    }
  });
});

// Savant ignores a query name it does not know and answers the CURRENT season with a 200, so each
// board must be sent the names it reads (sdv-py tests/codegen/test_runtime_errors.py).
describe('statcast leaderboards: `year` / `type` go out under the names each board reads', () => {
  let sent;
  beforeEach(() => {
    sent = [];
    configure({ transport: { mlb_statcast: async (req) => (sent.push(req), { status: 200, headers: { 'content-type': 'text/csv' }, data: 'player_id,pa\n1,2\n', url: req.url }) } });
  });
  afterEach(() => resetConfig());

  const cases = [
    ['expected_stats', { type: 'batter', year: 2024 }, { type: 'batter', year: 2024 }],
    ['catcher_blocking', { year: 2024 }, { season_start: 2024, season_end: 2024 }],
    ['catcher_framing', { type: 'catcher', year: 2024 }, { type: 'catcher', seasonStart: 2024, seasonEnd: 2024 }],
    ['arm_angles', { year: 2024 }, { season: 2024 }],
    ['swing_timing', { year: 2024 }, { 'season[]': 2024 }],
    ['swing_take', { type: 'Pitcher', year: 2024 }, { group: 'Pitcher', year: 2024 }],
    ['home_runs', { type: 'Pitcher', year: 2024 }, { player_type: 'Pitcher', year: 2024 }],
  ];
  for (const [board, args, query] of cases) {
    it(`${board} ${JSON.stringify(args)}`, async () => {
      await sdv.mlb[`mlb_statcast_leaderboard_${board}`](args);
      sent.length.should.equal(1);
      const { csv, ...got } = Object.fromEntries(Object.entries(sent[0].query).filter(([, v]) => v !== undefined && v !== null));
      String(csv).should.equal('true');
      got.should.eql(query);
    });
  }

  it('a name the caller sends itself wins over `year`; a blank `year` is left alone', async () => {
    const url = 'https://baseballsavant.mlb.com/leaderboard/catcher-blocking';
    await statcastGet(url, { params: { year: 2024, season_start: 2022 } });
    await statcastGet(`${url}/`, { params: { year: null } });
    sent.map((r) => r.query).should.eql([{ season_start: 2022, season_end: 2024 }, { year: null }]);
  });

  it('a list of years for a one-season board throws before any request', async () => {
    await sdv.mlb.mlb_statcast_leaderboard_catcher_blocking({ year: [2022, 2024] })
      .should.be.rejectedWith(InvalidParameterError, { message: /takes one year per call, got \[2022,2024\]/ });
    sent.should.eql([]);
  });

  it('the names are sdv-py\'s, on paths the vendored YAML has (a renamed path would drop out silently)', () => {
    const spec = parseYaml(readFileSync(new URL('../../tools/codegen/endpoints/mlb_statcast.yaml', import.meta.url), 'utf8'));
    const paths = new Set(spec.endpoints.map((e) => e.path));
    Object.keys(SAVANT_QUERY_NAMES).filter((p) => !paths.has(p)).should.eql([]);
    // sdv-py mlb_statcast_runtime._QUERY_NAMES at 3fa88e8fe8, written out: the map cannot vouch for itself
    const names = [
      ['/leaderboard/baserunning', 'year', 'season_start season_end'],
      ['/leaderboard/baserunning-run-value', 'year', 'season_start season_end'],
      ['/leaderboard/basestealing-run-value', 'year', 'season_start season_end'],
      ['/leaderboard/catcher-blocking', 'year', 'season_start season_end'],
      ['/leaderboard/catcher-throwing', 'year', 'season_start season_end'],
      ['/leaderboard/pitch-tempo', 'year', 'season_start season_end'],
      ['/leaderboard/pitcher-running-game', 'year', 'season_start season_end'],
      ['/leaderboard/bat-tracking', 'year', 'seasonStart seasonEnd'],
      ['/leaderboard/bat-tracking/swing-path-attack-angle', 'year', 'seasonStart seasonEnd'],
      ['/leaderboard/catcher-framing', 'year', 'seasonStart seasonEnd'],
      ['/leaderboard/catcher-stance', 'year', 'seasonStart seasonEnd'],
      ['/leaderboard/fielding-run-value', 'year', 'seasonStart seasonEnd'],
      ['/leaderboard/bat-tracking/swing-timing-miss-distance', 'year', 'season[]'],
      ['/leaderboard/pitch-timer-infractions', 'year', 'season'],
      ['/leaderboard/pitcher-arm-angles', 'year', 'season'],
      ['/leaderboard/home-runs', 'type', 'player_type'],
      ['/leaderboard/statcast-year-to-year', 'type', 'group'],
      ['/leaderboard/swing-take', 'type', 'group'],
    ];
    SAVANT_QUERY_NAMES.should.eql(Object.fromEntries(names.map(([path, ours, theirs]) => [path, { [ours]: theirs.split(' ') }])));
    PLAYGROUND_NAMES.should.eql(SAVANT_QUERY_NAMES); // the docs playground's copy
  });

  it('an HTML page is data only from the paths that serve one', async () => {
    const page = '\n<!DOCTYPE html><html></html>';
    configure({ transport: { mlb_statcast: async (req) => ({ status: 200, headers: { 'content-type': 'text/html' }, data: page, url: req.url }) } });
    const at = (path) => statcastGet(`https://baseballsavant.mlb.com${path}`);
    for (const path of ['/leaderboard/fielding-run-value', '/leaderboard/statcast-park-factors/', '/savant-player/592450']) {
      (await at(path)).should.equal(page);
    }
    for (const path of ['/leaderboard/catcher-blocking', '/leaderboard/fielding-run-value/x', '/savant-player/']) {
      await at(path).should.be.rejectedWith(AssetFetchError, { status: 200, message: /an HTML page, not data/ });
    }
  });
});
