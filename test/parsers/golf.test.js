import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import should from 'should';
import { parse_leaderboard, ESPN_ENDPOINT_PARSERS } from '../../dist/parsers/espn.js';
import { isIdColumn } from '../../dist/core/id_columns.js';
import sdv from '../../dist/index.js';
import { configure, resetConfig } from '../../dist/core/config.js';

// ESPN golf `leaderboard` parser (`parse_leaderboard`, a port of sdv-py's
// `parse_golf_leaderboard`) held to sdv-py's own output on seven REAL captures
// (test/fixtures/espn/golf/, provenance in test/fixtures/espn/README.md): every
// row and column of test/fixtures/espn/golf/oracle.json.gz, written by
// tools/parity/golf_oracle.py at the vendor pin. The captures cover a WD and a DQ
// filed as STATUS_CUT, PGA and LIV playoffs (a period-5 and a period-4 playoff
// line), split-tee starts, a no-cut event and two trimmed scoreboards.

const dir = new URL('../fixtures/espn/golf/', import.meta.url);
const load = (name) => JSON.parse(gunzipSync(readFileSync(new URL(name, dir))).toString('utf8'));
const oracle = load('oracle.json.gz');
const captures = readdirSync(dir).filter((f) => f.endsWith('.json.gz') && f !== 'oracle.json.gz');

describe('golf: parse_leaderboard matches sdv-py parse_golf_leaderboard', () => {
  it('has an oracle entry for every capture', () => {
    captures.length.should.equal(7);
    captures.forEach((f) => oracle.should.have.property(f));
  });

  for (const file of captures) {
    it(`${file}: same columns, row count and every cell`, () => {
      const want = oracle[file];
      const got = parse_leaderboard(load(file));
      got.length.should.equal(want.rows.length);
      want.rows.length.should.be.above(0);
      got.forEach((row, i) => {
        Object.keys(row).should.eql(want.columns, `${file} row ${i} columns`);
        for (const col of want.columns) {
          const py = want.rows[i][col];
          // sdv-py types ids Int64; here they are decimal strings (the v4 id rule)
          should(row[col]).eql(isIdColumn(col) && py !== null ? String(py) : py, `${file} row ${i} ${col}`);
        }
      });
    });
  }

  it('tells a WD and a DQ apart from a missed cut (2024 Genesis)', () => {
    const rows = parse_leaderboard(load('pga_leaderboard_401580335.json.gz'));
    const abbr = (name) => rows.find((r) => r.player_name === name).player_status_abbr;
    abbr('Tiger Woods').should.equal('WD');
    abbr('Jordan Spieth').should.equal('DQ');
  });

  it('never throws on malformed input and returns []', () => {
    for (const bad of [null, undefined, 3, 'x', [], {}, { events: 'x' }, { events: [null, { competitions: [{ competitors: [1, null] }] }] }]) {
      parse_leaderboard(bad).should.eql([]);
    }
    parse_leaderboard({ events: [{ id: 1, competitions: [{ competitors: [{ status: 'x', score: 7, linescores: 'x' }] }] }] })
      .length.should.equal(1);
  });

  it('espn_golf_scoreboard / espn_golf_leaderboard ({ parsed: true }) give the golf rows (sport override, ?league=)', async () => {
    const calls = [];
    const body = { scoreboard: load('pga_scoreboard.json.gz'), leaderboard: load('pga_leaderboard_401580335.json.gz') };
    configure({
      transport: async (req) => {
        calls.push(req);
        return { status: 200, headers: {}, url: req.url, data: req.url.includes('/leaderboard') ? body.leaderboard : body.scoreboard };
      },
    });
    try {
      const sb = await sdv.golf.espn_golf_scoreboard({ parsed: true });
      sb.should.eql(parse_leaderboard(body.scoreboard));
      sb.length.should.equal(oracle['pga_scoreboard.json.gz'].rows.length);
      const lb = await sdv.golf.espnGolfLeaderboard({ league: 'pga', event_id: '401580335', parsed: true });
      lb.length.should.equal(oracle['pga_leaderboard_401580335.json.gz'].rows.length);
      calls[1].url.should.endWith('/golf/leaderboard');
      calls[1].query.should.eql({ league: 'pga', event: '401580335' });
    } finally {
      resetConfig();
    }
  });

  it('is the registered parser for the golf-only leaderboard short', () => {
    ESPN_ENDPOINT_PARSERS.leaderboard.should.equal(parse_leaderboard);
    (typeof sdv.golf.espn_golf_leaderboard).should.equal('function');
    (typeof sdv.golf.espnGolfLeaderboard).should.equal('function');
    (sdv.nba.espn_nba_leaderboard === undefined).should.be.true();
  });
});
