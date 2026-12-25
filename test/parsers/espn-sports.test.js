import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import should from 'should';
import { parse as parseYaml } from 'yaml';
import * as espn from '../../dist/parsers/espn.js';
import { pyUnderscore } from '../../dist/parsers/_frames.js';
import { isIdColumn } from '../../dist/core/id_columns.js';
import { WRAPPERS } from '../../dist/generated/wrappers.js';
import sdv from '../../dist/index.js';
import { configure, resetConfig } from '../../dist/core/config.js';

// The ESPN parsers of MMA, racing and tennis (ports of sdv-py's `{mma,racing,tennis}_espn_parsers`)
// held to sdv-py's own output on REAL captures (test/fixtures/espn/{mma,racing,tennis}/, provenance in
// test/fixtures/espn/README.md): every row and column of oracle.json.gz, written by
// tools/parity/espn_sports_oracle.py at the vendor pin. Ids py types Int64 are decimal strings in JS
// (the v4 id rule).

const { ESPN_ENDPOINT_PARSERS, ESPN_SPORT_PARSER_OVERRIDES, parserForEndpoint, parse_tourschedule } = espn;
const SPORTS = ['mma', 'racing', 'tennis'];
const loadFrom = (sport, name) => {
  const bytes = readFileSync(new URL(`../fixtures/espn/${sport}/${name}`, import.meta.url));
  return JSON.parse((name.endsWith('.gz') ? gunzipSync(bytes) : bytes).toString('utf8'));
};
const oracles = Object.fromEntries(SPORTS.map((s) => [s, loadFrom(s, 'oracle.json.gz')]));
/** sdv-py's parser name -> this package's (one differs: the calendar keeps its registry name). */
const jsName = (py) => (py === 'parse_tennis_tourschedule' ? 'parse_tourschedule' : py);
const yaml = (rel) => parseYaml(readFileSync(new URL(`../../tools/codegen/${rel}`, import.meta.url), 'utf8'));
/** `fn()` and the ESPN page warnings it emits. */
function withWarnings(fn) {
  const seen = [];
  const { emitWarning } = process;
  process.emitWarning = (message, options) => seen.push([message, options.code]);
  try {
    return [fn(), seen];
  } finally {
    process.emitWarning = emitWarning;
  }
}

for (const sport of SPORTS) {
  const { captures, parsers } = oracles[sport];
  describe(`${sport}: the ESPN parsers match sdv-py's`, () => {
    it('every endpoint sdv-py gives a parser of its own uses the port, and each parser has a capture', () => {
      for (const [short, py] of Object.entries(parsers)) parserForEndpoint(short, sport).name.should.equal(jsName(py), short);
      Object.keys(ESPN_SPORT_PARSER_OVERRIDES[sport]).filter((s) => !(s in parsers)).should.eql([]);
      const files = readdirSync(new URL(`../fixtures/espn/${sport}/`, import.meta.url)).filter((f) => f !== 'oracle.json.gz');
      Object.keys(captures).sort().should.eql(files.sort());
      new Set(Object.values(captures).map((c) => c.parser)).should.eql(new Set(Object.values(parsers)));
    });

    for (const [file, want] of Object.entries(captures)) {
      it(`${file}: same columns in order, row count and every cell`, () => {
        const [got, warnings] = withWarnings(() => espn[jsName(want.parser)](loadFrom(sport, file)));
        got.length.should.equal(want.rows.length).and.be.above(0);
        got.forEach((row, i) => {
          Object.keys(row).should.eql(want.columns);
          for (const col of want.columns) {
            const py = want.rows[i][col];
            should(row[col]).eql(isIdColumn(col) && py !== null ? String(py) : py, `${file} row ${i} ${col}`);
          }
        });
        // the same page warning; JS names the wrapper's `page` param where py names its raw passthrough
        warnings.should.eql(want.warnings.map((w) => [w.replace("params={'page': n}", '{ page: n }'), 'SDV_ESPN_PAGE_TRUNCATED']));
      });
    }

    it("the docs schemas list sdv-py's columns, typed as the JS values are", () => {
      const typeOf = { string: ['character'], number: ['integer', 'double', 'numeric'], boolean: ['logical'] };
      for (const [file, { parser, columns }] of Object.entries(captures)) {
        const name = jsName(parser);
        const schema = Object.fromEntries(yaml(`schemas/espn/${name.slice('parse_'.length)}.yaml`).columns.map((c) => [c.name, c.type]));
        // racing's standings add a column per race weekend (one season's are in the schema) ...
        const fixed = (list) => (name === 'parse_racing_standings' ? list.filter((c) => !c.startsWith('race_')) : list);
        let documented = Object.keys(schema);
        // ... and its Core v2 table one per stat of the payload, after the keys the schema lists
        if (name === 'parse_racing_standings_table') {
          const stats = loadFrom(sport, file).standings.flatMap((e) => e.records.flatMap((r) => r.stats.filter((s) => s.name).map((s) => pyUnderscore(s.name))));
          documented = [...new Set([...documented, ...stats])];
        }
        fixed(columns).should.eql(fixed(documented), file);
        for (const row of withWarnings(() => espn[name](loadFrom(sport, file)))[0]) {
          for (const [c, type] of Object.entries(schema)) {
            if ((row[c] ?? null) !== null) typeOf[typeof row[c]].should.containEql(type, `${file} ${c}`);
            if (type === 'integer' && (row[c] ?? null) !== null) Number.isInteger(row[c]).should.equal(true, `${file} ${c}`);
          }
        }
      }
    });

    it('never throws on malformed input and returns []', () => {
      const bad = [null, undefined, 3, 'x', [], {}, { events: null }, { events: [null, {}, 'x'] }, { events: { items: [null, 'x'] } }, { items: 'x' }, { items: [null] }, { code: 404, message: 'no' }];
      for (const name of new Set(Object.values(parsers).map(jsName))) for (const b of bad) espn[name](b).should.eql([], name);
    });

    it("the id columns the league's param docs cite are columns the parsers return", () => {
      const source = readFileSync(new URL(`../../src/generated/espn/${sport}.ts`, import.meta.url), 'utf8');
      const cited = new Set([...source.matchAll(/(?:scoreboard's|as) `(\w+_id)`/g)].map((m) => m[1]));
      const returned = new Set(Object.values(captures).flatMap((c) => c.columns));
      cited.size.should.be.above(0);
      [...cited].filter((c) => !returned.has(c)).should.eql([]);
    });
  });
}

describe('ESPN per-sport parser routing', () => {
  it('leaves every other sport on the shared parsers', () => {
    for (const { short } of WRAPPERS) {
      for (const sport of ['basketball', 'football', 'baseball', 'hockey', 'soccer', 'cricket', undefined]) {
        should(parserForEndpoint(short, sport)).equal(ESPN_ENDPOINT_PARSERS[short], `${sport} ${short}`);
      }
    }
  });

  for (const [method, sport, file, args] of [
    ['espn_mma_scoreboard', 'mma', 'ufc.scoreboard.json.gz', { league: 'ufc' }],
    ['espn_racing_standings', 'racing', 'f1.standings.json.gz', { league: 'f1' }],
    ['espn_tennis_game_competitions', 'tennis', 'wta.event_competitions.json.gz', { league: 'wta', event_id: '189-2026' }],
  ]) {
    it(`${method} parses with its sport's parser`, async () => {
      const raw = loadFrom(sport, file);
      const urls = [];
      configure({ transport: async (req) => (urls.push(req.url), { status: 200, headers: {}, data: raw, url: req.url }) });
      try {
        (await sdv[sport][method]({ ...args, parsed: true })).should.eql(espn[oracles[sport].captures[file].parser](raw));
        (await sdv[sport][method](args)).should.eql(raw);
        urls.length.should.equal(2);
        urls[0].should.containEql(`/${sport}/`).and.containEql(`/${args.league}/`);
      } finally {
        resetConfig();
      }
    });
  }
});

describe('mma, racing, tennis: cases no capture has', () => {
  it('mma: two methods named, or an unknown one, is null; a third competitor is ignored; judges sort by order', () => {
    const play = (t) => ({ type: { text: `Unofficial Winner ${t}` } });
    const bout = (details) => ({ events: [{ competitions: [{ details, competitors: [{ order: 1, id: '7', winner: true }, { order: 3, id: '9' }] }] }] });
    const method = (...t) => espn.parse_mma_scoreboard(bout(t.map(play)))[0].method;
    should(method('Kotko', 'Submission')).equal(null);
    should(method('Other')).equal(null);
    method('Kotko', 'Kotko').should.equal('ko_tko');
    const [row] = espn.parse_mma_scoreboard(bout([]));
    row.should.containEql({ winner: 1, fighter_1_id: '7', fighter_2_id: null, end_round: null });
    const judges = espn.parse_mma_scorecard({ items: [{ value: 57, linescores: [{ order: 2, value: 28 }, { order: 1, value: 29 }] }] });
    judges.map((r) => [r.judge, r.score, r.total]).should.eql([[1, 29, 57], [2, 28, 57]]);
  });

  it('racing: points fall back to the display value; a blank or a dash is null; a race one driver lacks is null for him', () => {
    const stat = (name, displayValue, id) => ({ name, displayValue, id });
    const rows = espn.parse_racing_standings({ standings: { season: 2026, entries: [
      { stats: [stat('points', '1,025.5'), stat('AUS', ' ', '1'), stat('CHN', '-', '2')] },
      { stats: [stat('AUS', '25', '1'), stat('constructor', '3')] },
    ] } });
    rows.map((r) => [r.points, r.race_aus, r.race_chn]).should.eql([[1025.5, null, null], [null, 25, null]]);
    Object.keys(rows[1]).should.eql(Object.keys(rows[0]));
  });

  it('tennis: a bye and an undecided side have a name and no ids; a side without an id does not throw', () => {
    const sides = [{ order: 1, id: '0', name: 'Bye' }, { order: 2, id: '-3', name: 'TBD' }];
    const [row] = espn.parse_tennis_matches({ id: '5', competitors: sides });
    row.should.containEql({ player_1_id: null, player_1_name: 'Bye', player_2_id: null, player_2_name: 'TBD', count: null });
    espn.parse_tennis_competitors({ items: [{ name: 'x' }] })[0].should.containEql({ competitor_id: null, name: 'x' });
  });
});

describe('the page warning', () => {
  it('names `page` only on a wrapper that takes it', () => {
    const page = (item) => ({ count: 40, pageIndex: 1, pageCount: 2, items: [item] });
    const message = (fn, item) => withWarnings(() => fn(page(item)))[1][0][0];
    const takesPage = (short) => WRAPPERS.find((w) => w.short === short).queryParams.some((p) => p.name === 'page');
    const start = 'ESPN returned page 1 of 2 (1 of 40 ';
    for (const short of ['event_competitions', 'athlete_eventlog', 'season_athlete_eventlog']) takesPage(short).should.equal(true, short);
    message(espn.parse_mma_bouts, {}).should.equal(`${start}bouts); pass { page: n } to fetch the rest`);
    message(espn.parse_tennis_matches, {}).should.equal(`${start}matches); pass { page: n } to fetch the rest`);
    message(espn.parse_racing_results, { competitors: [] }).should.equal(`${start}rows); pass { page: n } to fetch the rest`);
    takesPage('event_competitors').should.equal(false);
    message(espn.parse_racing_results, {}).should.equal(`${start}rows); this wrapper takes no page param`);
    // a first session with no drivers listed is still a page of sessions
    const mixed = { items: [{}, { competitors: [] }], count: 40, pageIndex: 1, pageCount: 2 };
    withWarnings(() => espn.parse_racing_results(mixed))[1][0][0].should.endWith('pass { page: n } to fetch the rest');
  });
});

describe('tennis: parse_tourschedule', () => {
  it('a doubles title fills both partners; an unknown draw and a person beyond the pair are ignored', () => {
    const athlete = (id) => ({ athlete: { id: String(id), displayName: `P${id}` } });
    const winners = [
      { competitionType: { text: "Women's Doubles" }, competitors: [athlete(1), athlete(2), athlete(3)] },
      { competitionType: { slug: 'mens-singles' }, competitors: { id: 4, displayName: ' P4 ' } },
      { competitionType: { slug: 'boys-singles' }, competitors: { id: 5, displayName: 'P5' } },
    ];
    const [row] = parse_tourschedule({ seasons: [{ year: 2026, events: [{ id: '189-2026', winners }] }] });
    row.should.containEql({
      season: 2026, event_id: '189-2026', tournament_id: '189',
      womens_doubles_champion: 'P1', womens_doubles_champion_id: '1',
      womens_doubles_champion_partner: 'P2', womens_doubles_champion_partner_id: '2',
      mens_singles_champion: 'P4', mens_singles_champion_id: '4', mens_singles_defending_champion: null,
    });
    JSON.stringify(row).should.not.match(/P3|P5/);
  });

  it('never throws on malformed seasons and returns []', () => {
    for (const bad of [{ seasons: null }, { seasons: [null, {}, { events: 'x' }] }]) parse_tourschedule(bad).should.eql([]);
  });

  it('is what the tourschedule wrapper parses with', async () => {
    ESPN_ENDPOINT_PARSERS.tourschedule.should.equal(parse_tourschedule);
    const raw = loadFrom('tennis', 'wta.tourschedule.json.gz');
    const urls = [];
    configure({ transport: async (req) => (urls.push(req.url), { status: 200, headers: {}, data: raw, url: req.url }) });
    try {
      (await sdv.tennis.espn_tennis_tourschedule({ league: 'wta', season: 2026, parsed: true })).should.eql(parse_tourschedule(raw));
      urls.length.should.equal(1);
      urls[0].should.containEql('/tennis/wta/tourschedule');
    } finally {
      resetConfig();
    }
  });
});
