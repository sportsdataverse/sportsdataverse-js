import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import should from 'should';
import { parse as parseYaml } from 'yaml';
import {
  parse_athlete_career_stats,
  parse_athlete_eventlog,
  parse_core_leaders,
  parse_event_competitor_statistics,
  ESPN_ENDPOINT_PARSERS,
} from '../../dist/parsers/espn.js';
import sdv, { configure, resetConfig } from '../../dist/index.js';

// ESPN Core v2 athlete statistics / eventlog and season-type leaders parsers (ports of
// sdv-py #1540) held to sdv-py's own output on five REAL captures (test/fixtures/espn/,
// provenance in test/fixtures/espn/README.md): every row and column of
// test/fixtures/espn/core_v2_oracle.json.gz, written by tools/parity/espn_core_v2_oracle.py
// at the vendor pin. Ids py types Int64 are decimal strings in JS (the v4 id rule).

const dir = new URL('../fixtures/espn/', import.meta.url);
const load = (name) => JSON.parse(gunzipSync(readFileSync(new URL(name, dir))).toString('utf8'));
const oracle = load('core_v2_oracle.json.gz');
const PARSERS = { parse_athlete_career_stats, parse_athlete_eventlog, parse_core_leaders };
const captures = readdirSync(dir).filter((f) => /^(athlete_career_stats|athlete_eventlog|season_type_leaders)_.*\.json\.gz$/.test(f));
const ID = /(^|_)id$/;

/** Run `fn` with process warnings captured; returns [result, messages]. */
function withWarnings(fn) {
  const seen = [];
  const orig = process.emitWarning;
  process.emitWarning = (m, opts) => seen.push(opts?.code ? `${opts.code}: ${m}` : String(m));
  try {
    return [fn(), seen];
  } finally {
    process.emitWarning = orig;
  }
}

describe('ESPN Core v2 parsers match sdv-py (athlete career stats / eventlog, season-type leaders)', () => {
  it('has an oracle entry for every capture', () => {
    captures.length.should.equal(5);
    captures.forEach((f) => oracle.should.have.property(f));
  });

  for (const file of captures) {
    it(`${file}: same columns, row count and every cell`, () => {
      const want = oracle[file];
      const [got, warned] = withWarnings(() => PARSERS[want.parser](load(file)));
      want.rows.length.should.be.above(0);
      got.length.should.equal(want.rows.length);
      got.forEach((row, i) => {
        Object.keys(row).should.eql(want.columns, `${file} row ${i} columns`);
        for (const col of want.columns) {
          const py = want.rows[i][col];
          should(row[col]).eql(ID.test(col) && py !== null ? String(py) : py, `${file} row ${i} ${col}`);
        }
      });
      warned.length.should.equal(want.warnings.length, `${file} warnings`);
    });
  }

  it('the 2024 MLB leaders keep the leaders ESPN gives no team link (team_id null)', () => {
    const rows = parse_core_leaders(load('season_type_leaders_mlb_2024_2.json.gz'));
    rows.length.should.equal(500);
    rows.filter((r) => r.team_id === null).length.should.equal(11);
    rows[0].should.containEql({ season: 2024, season_type: 2, sort_order: 1 });
  });

  it('a later eventlog page warns and names the page param (NHL page 1 of 2)', () => {
    const [rows, warned] = withWarnings(() => parse_athlete_eventlog(load('athlete_eventlog_nhl_3895074_p1.json.gz')));
    rows.length.should.equal(25);
    warned.should.eql(['SDV_ESPN_PAGE_TRUNCATED: ESPN returned page 1 of 2 (25 of 31 games); pass { page: n } to fetch the rest']);
  });

  it('the docs returns schemas (tools/codegen/schemas/espn) are sdv-py\'s columns and the parsers\' columns and types on the captures', () => {
    const typeOf = (v) => (typeof v === 'boolean' ? 'logical' : typeof v === 'string' ? 'character' : Number.isInteger(v) ? 'integer' : 'double');
    // [docs schema stem, sdv-py's vendored schema stem]
    const stems = { parse_core_leaders: ['core_leaders', 'season_type_leaders'], parse_athlete_career_stats: ['athlete_career_stats', 'athlete_career_stats'], parse_athlete_eventlog: ['athlete_eventlog', 'athlete_eventlog'] };
    const yaml = (rel) => parseYaml(readFileSync(new URL(`../../tools/codegen/${rel}.yaml`, import.meta.url), 'utf8'));
    for (const [fn, [stem, upstream]] of Object.entries(stems)) {
      const schema = yaml(`schemas/espn/${stem}`);
      // a column sdv-py adds at the next vendor sync fails here until the parser and this schema follow
      schema.columns.map((c) => c.name).should.eql(yaml(`vendor/upstream/schemas/${upstream}`).columns.map((c) => c.name), `${fn} vs sdv-py`);
      const rows = withWarnings(() => captures.filter((f) => oracle[f].parser === fn).flatMap((f) => PARSERS[fn](load(f))))[0];
      rows.length.should.be.above(0, fn);
      const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
      schema.columns.map((c) => c.name).should.eql(keys, fn);
      for (const c of schema.columns) {
        // a double column also holds integral values (JSON has one number type)
        const seen = new Set(rows.map((r) => r[c.name]).filter((v) => v !== null && v !== undefined).map(typeOf)
          .map((t) => (c.type === 'double' && t === 'integer' ? 'double' : t)));
        [...seen].should.eql([c.type], `${fn}.${c.name}`);
      }
    }
  });

  it('wires the three Core v2 endpoints to their parsers', () => {
    ESPN_ENDPOINT_PARSERS.athlete_career_stats.should.equal(parse_athlete_career_stats);
    ESPN_ENDPOINT_PARSERS.athlete_eventlog.should.equal(parse_athlete_eventlog);
    ESPN_ENDPOINT_PARSERS.season_type_leaders.should.equal(parse_core_leaders);
  });

  it('never throws on malformed input or an error envelope and returns []', () => {
    const bad = [null, undefined, 3, 'x', [], {}, { code: 404, message: 'not found' }];
    for (const parse of Object.values(PARSERS)) {
      for (const b of bad) parse(b).should.eql([]);
    }
    parse_core_leaders({ categories: ['x', { leaders: 'x' }, { name: 'a', leaders: [null, { value: '--' }] }] }).should.eql([
      {
        season: null, season_type: null, category_name: 'a', category_display_name: null,
        category_short_display_name: null, category_abbreviation: null, sort_order: 1,
        athlete_id: null, team_id: null, value: null, display_value: null, short_display_value: null,
        athlete_ref: null, team_ref: null, statistics_ref: null,
      },
    ]);
    parse_athlete_eventlog({ events: { items: 'x' } }).should.eql([]);
    should(parse_athlete_career_stats({ splits: { categories: [{ stats: [{ name: 's', value: true }] }] } })[0].stat_value).be.null();
  });

  it('matches sdv-py on the edge shapes: empty splits fall back, missing keys are null, exact ids, typed teamId', () => {
    const cats = [{ name: 'c', stats: [{ name: 's', value: 1 }] }];
    // py `payload.get("splits") or []`: an empty object or list reads the top-level categories
    parse_athlete_career_stats({ splits: {}, categories: cats }).should.have.length(1);
    parse_athlete_career_stats({ splits: [], categories: cats }).should.have.length(1);
    parse_athlete_career_stats({ splits: [1], categories: cats }).should.eql([]); // a non-empty list: no fallback
    parse_athlete_career_stats({ splits: { categories: cats } })[0].should.eql({
      athlete_id: null, split_name: null, category_name: 'c', stat_name: 's', stat_abbreviation: null,
      stat_value: 1, stat_display_value: null, stat_description: null,
    });
    const big = { $ref: 'http://x/athletes/0123456789012345678901/statistics' };
    parse_core_leaders({ categories: [{ leaders: [{ athlete: big }] }] })[0].athlete_id.should.equal('123456789012345678901');
    const team = (teamId) => parse_athlete_eventlog({ events: { items: [{ teamId }] } })[0].team_id;
    should(team('013')).equal('13');
    should(team(13)).equal('13');
    should(team(['13'])).be.null();
    should(team('1a')).be.null();
  });

  it('parse_event_competitor_statistics: no rows for an error envelope, a non-object body or {} (sdv-py _zero_rows_unless_dict)', () => {
    for (const b of [{ code: 404, message: 'nf' }, [1, 2], {}, null, 'x']) parse_event_competitor_statistics(b).should.eql([]);
    // a payload that merely carries `code` is data (the no-stats fallback keeps its fields)
    parse_event_competitor_statistics({ code: 7, message: 'm', x: 1 }).should.eql([{ code: 7, message: 'm', x: 1 }]);
  });

  it('espn_<league>_player_eventlog sends `page` (JS-owned overlay; ESPN serves 25 games a page)', async () => {
    const seen = [];
    configure({ retries: 0, transport: async (req) => (seen.push(req.query ?? {}), { status: 200, headers: {}, data: {}, url: req.url }) });
    try {
      await sdv.nhl.espnNhlPlayerEventlog({ athlete_id: '3895074', page: 2 });
      await sdv.nhl.espn_nhl_player_eventlog({ athlete_id: '3895074' });
    } finally {
      resetConfig();
    }
    String(seen[0].page).should.equal('2');
    should(seen[1].page).be.undefined(); // omitted: ESPN serves page 1
  });

  it('parse_event_competitor_statistics reads Core v2 single-object splits (no longer throws)', () => {
    const rows = parse_event_competitor_statistics({ splits: { name: 'All', categories: [{ name: 'c', stats: [{ name: 'pts', value: 7 }] }] } });
    rows.should.have.length(1);
    rows[0].should.containEql({ split_name: 'All', category_name: 'c', stat_name: 'pts', stat_value: 7 });
  });
});
