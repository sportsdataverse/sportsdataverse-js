import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import should from 'should';
import { parse as parseYaml } from 'yaml';
import { parse_tourschedule, ESPN_ENDPOINT_PARSERS } from '../../dist/parsers/espn.js';
import { isIdColumn } from '../../dist/core/id_columns.js';
import sdv from '../../dist/index.js';
import { configure, resetConfig } from '../../dist/core/config.js';

// ESPN tennis `tourschedule` parser (`parse_tourschedule`, a port of sdv-py's
// `parse_tennis_tourschedule`) held to sdv-py's own output on two REAL captures
// (test/fixtures/espn/tennis/, provenance in test/fixtures/espn/README.md): every row and
// column of oracle.json.gz, written by tools/parity/tennis_oracle.py at the vendor pin.
// Ids py types Int64 are decimal strings in JS (the v4 id rule).

const dir = new URL('../fixtures/espn/tennis/', import.meta.url);
const load = (name) => JSON.parse(gunzipSync(readFileSync(new URL(name, dir))).toString('utf8'));
const oracle = load('oracle.json.gz');
const captures = readdirSync(dir).filter((f) => f.endsWith('.json.gz') && f !== 'oracle.json.gz');

describe('tennis: parse_tourschedule matches sdv-py parse_tennis_tourschedule', () => {
  it('has an oracle entry for every capture', () => {
    captures.length.should.equal(2);
    Object.keys(oracle).filter((k) => k !== '_provenance').sort().should.eql(captures.sort());
  });

  for (const file of captures) {
    it(`${file}: same columns in order, row count and every cell`, () => {
      const want = oracle[file];
      const got = parse_tourschedule(load(file));
      got.length.should.equal(want.rows.length).and.be.above(0);
      got.forEach((row, i) => {
        Object.keys(row).should.eql(want.columns);
        for (const col of want.columns) {
          const py = want.rows[i][col];
          should(row[col]).eql(isIdColumn(col) && py !== null ? String(py) : py, `${file} row ${i} ${col}`);
        }
      });
    });
  }

  it("the docs schema lists sdv-py's columns, typed as the JS values are", () => {
    const yaml = (rel) => parseYaml(readFileSync(new URL(`../../tools/codegen/${rel}`, import.meta.url), 'utf8')).columns;
    const schema = yaml('schemas/espn/tourschedule.yaml');
    schema.map((c) => c.name).should.eql(yaml('vendor/upstream/schemas/tourschedule.yaml').map((c) => c.name));
    schema.map((c) => c.name).should.eql(oracle[captures[0]].columns);
    const typeOf = { string: 'character', number: 'integer', boolean: 'logical' };
    for (const row of captures.flatMap((f) => parse_tourschedule(load(f)))) {
      for (const c of schema) if (row[c.name] !== null) typeOf[typeof row[c.name]].should.equal(c.type, c.name);
    }
  });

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

  it('never throws on malformed input and returns []', () => {
    for (const bad of [null, undefined, 3, 'x', [], {}, { seasons: null }, { seasons: [null, {}, { events: 'x' }] }, { code: 404, message: 'no' }]) {
      parse_tourschedule(bad).should.eql([]);
    }
  });

  it('is what the tourschedule wrapper parses with', async () => {
    ESPN_ENDPOINT_PARSERS.tourschedule.should.equal(parse_tourschedule);
    const raw = load('tourschedule_wta.json.gz');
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
