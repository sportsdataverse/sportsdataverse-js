import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import should from 'should';
import { parse as parseYaml } from 'yaml';
import * as espn from '../../dist/parsers/espn.js';
import sdv, { configure, resetConfig } from '../../dist/index.js';

// The typed ESPN parsers sdv-py wrote for endpoints the generic parsers flattened (sdv-py #1540
// and #1676) held to sdv-py's own output on REAL captures (test/fixtures/espn/,
// provenance in test/fixtures/espn/README.md): every row and column of
// test/fixtures/espn/core_v2_oracle.json.gz, written by tools/parity/espn_core_v2_oracle.py
// at the vendor pin. Ids py types Int64 are decimal strings in JS (the v4 id rule).

const dir = new URL('../fixtures/espn/', import.meta.url);
const load = (name) => JSON.parse(gunzipSync(readFileSync(new URL(name, dir))).toString('utf8'));
// an integer JSON.parse would round (a 18-digit play id) is quoted first, so it compares exactly
const oracle = JSON.parse(
  gunzipSync(readFileSync(new URL('core_v2_oracle.json.gz', dir))).toString('utf8').replace(/([:[,]\s*)(\d{16,})(?=\s*[,\]}])/g, '$1"$2"')
);
const {
  parse_athlete_bio, parse_athlete_career_stats, parse_athlete_eventlog, parse_core_leaders, parse_draft_rounds,
  parse_event_competitor_statistics, parse_event_play_personnel, parse_league_calendar, parse_season_qbr,
  parse_site_draft, parse_statistics_league, parse_team_depthcharts, ESPN_ENDPOINT_PARSERS,
} = espn;
const captures = Object.keys(oracle).filter((k) => !k.startsWith('_'));
const PARSERS = Object.fromEntries(captures.map((f) => [oracle[f].parser, espn[oracle[f].parser]]));
/** A parser's result (or its oracle) as named tables: `{ '': rows }` for a one-table parser. */
const tablesOf = (out) => (Array.isArray(out) ? { '': out } : out);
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
  it('has an oracle entry for every capture its tool reads', () => {
    captures.length.should.equal(26);
    const committed = readdirSync(dir).filter((f) => f.endsWith('.json.gz'));
    captures.forEach((f) => committed.should.containEql(f));
    Object.keys(PARSERS).length.should.equal(13);
  });

  for (const file of captures) {
    it(`${file}: same tables, columns, row count and every cell`, () => {
      const want = oracle[file];
      const raw = load(file);
      const [out, warned] = withWarnings(() => PARSERS[want.parser](raw));
      const got = tablesOf(out);
      const frames = want.frames ?? { '': want };
      Object.keys(got).should.eql(Object.keys(frames));
      for (const [name, py] of Object.entries(frames)) {
        got[name].length.should.equal(py.rows.length, `${file} ${name} rows`);
        got[name].forEach((row, i) => {
          Object.keys(row).should.eql(py.columns, `${file} ${name} row ${i} columns`);
          for (const col of py.columns) {
            const cell = row[col];
            const pyCell = py.rows[i][col];
            // a list cell is JSON text here and Python's `str(list)` there: held to the payload below
            if (['parse_athlete_bio', 'parse_transactions'].includes(want.parser) && String(pyCell).startsWith('[')) JSON.parse(cell).should.be.an.Array();
            else should(cell).eql(ID.test(col) && pyCell !== null ? String(pyCell) : pyCell, `${file} ${name} row ${i} ${col}`);
          }
        });
      }
      // ESPN answers MLB's draft with no rounds
      Object.values(got).flat().length.should[file === 'season_draft_rounds_mlb.json.gz' ? 'equal' : 'above'](0);
      warned.length.should.equal(want.warnings.length, `${file} warnings`);
    });
  }

  it('parse_athlete_bio and parse_transactions keep a list cell as the payload list, in JSON', () => {
    const moves = load('transactions_nba.json.gz');
    espn.parse_transactions(moves).forEach((r, i) => JSON.parse(r.team_links).should.eql(moves.transactions[i].team.links));
    for (const nothing of [null, [], {}, { count: 0 }, { transactions: 'x' }]) espn.parse_transactions(nothing).should.eql([]);
    const raw = load('athlete_bio_nba.json.gz');
    const { team_history, awards } = parse_athlete_bio(raw);
    team_history.forEach((r, i) => JSON.parse(r.links).should.eql(raw.teamHistory[i].links));
    awards.forEach((r, i) => JSON.parse(r.seasons).should.eql(raw.awards[i].seasons));
  });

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
    // parser -> sdv-py's vendored schema stem, where it is not the docs schema's own stem
    const upstream = { core_leaders: 'season_type_leaders', site_draft: 'draft', draft_rounds: 'season_draft_rounds' };
    const yaml = (rel) => parseYaml(readFileSync(new URL(`../../tools/codegen/${rel}.yaml`, import.meta.url), 'utf8'));
    const tables = (doc) => Object.fromEntries((doc.frames ?? [{ section: '', columns: doc.columns }]).map((f) => [f.section, f.columns]));
    for (const fn of Object.keys(PARSERS)) {
      const stem = fn.replace('parse_', '');
      const schema = tables(yaml(`schemas/espn/${stem}`));
      const py = tables(yaml(`vendor/upstream/schemas/${upstream[stem] ?? stem}`));
      const parsed = withWarnings(() => captures.filter((f) => oracle[f].parser === fn).map((f) => tablesOf(PARSERS[fn](load(f)))))[0];
      Object.keys(schema).should.eql(Object.keys(py), fn);
      for (const [name, columns] of Object.entries(schema)) {
        const at = `${fn} ${name}`;
        const names = columns.map((c) => c.name);
        // a column sdv-py adds at the next vendor sync fails here until the parser and this schema follow
        names.should.eql(py[name].map((c) => c.name), `${at} vs sdv-py`);
        const rows = parsed.flatMap((t) => t[name]);
        rows.length.should.be.above(0, at);
        // sdv-py lists the bio's columns by name; its parser returns them in the payload's order
        const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
        if (fn === 'parse_athlete_bio') keys.sort();
        names.should.eql(keys, at);
        for (const c of columns) {
          // a double column also holds integral values (JSON has one number type)
          const seen = new Set(rows.map((r) => r[c.name]).filter((v) => v !== null && v !== undefined).map(typeOf)
            .map((t) => (c.type === 'double' && t === 'integer' ? 'double' : t)));
          // a column no capture fills has no type to check
          if (seen.size) [...seen].should.eql([c.type], `${at}.${c.name}`);
        }
      }
    }
  });

  it('every endpoint uses the parser sdv-py gives it', () => {
    const api = (f) => parseYaml(readFileSync(new URL(`../../tools/codegen/vendor/upstream/endpoints/${f}`, import.meta.url), 'utf8'));
    const files = readdirSync(new URL('../../tools/codegen/vendor/upstream/endpoints/', import.meta.url)).filter((f) => /^espn_(site_v2|core_v2|web_v3|fitt_v3|cdn)\.yaml$/.test(f));
    const all = files.flatMap((f) => api(f).endpoints ?? []).filter((ep) => ep.short);
    all.length.should.equal(148);
    // season_week_powerindex: vendor.yaml maps parse_weekly_powerindex to parse_items
    all.filter((ep) => ESPN_ENDPOINT_PARSERS[ep.short] !== espn[ep.parser]).map((ep) => ep.short).should.eql(['season_week_powerindex']);
    ESPN_ENDPOINT_PARSERS.event_competitor_record.should.equal(espn.parse_items); // one row per record, not one entity
    const records = load('event_competitor_record_nba.json.gz');
    espn.parse_items(records).length.should.equal(records.items.length);
  });

  it('the summary box score names every stat where the block ships no keys (AFL, rugby union, rugby league)', () => {
    const summaries = Object.entries(oracle._summary_boxscore);
    summaries.length.should.equal(3);
    for (const [file, sides] of summaries) {
      for (const [side, py] of Object.entries(sides)) {
        const rows = espn[`parse_summary_boxscore_${side}`](load(file));
        rows.length.should.equal(py.rows.length, `${file} ${side} rows`).and.be.above(0);
        rows.forEach((row, i) => {
          Object.keys(row).should.eql(py.columns, `${file} ${side} row ${i} columns`);
          for (const col of py.columns) {
            const cell = py.rows[i][col];
            should(row[col] ?? null).eql(ID.test(col) && cell !== null ? String(cell) : cell, `${file} ${side} row ${i} ${col}`);
          }
        });
      }
    }
  });

  it('a page of plays out of several warns and names the page param; one page is silent', () => {
    const items = [{ id: '1' }];
    withWarnings(() => espn.parse_event_plays({ items, pageCount: 1, pageIndex: 1, count: 1 }))[1].should.eql([]);
    const [rows, warned] = withWarnings(() => espn.parse_event_plays({ items, pageCount: 2, pageIndex: 1, count: 1600 }));
    rows.length.should.equal(1);
    warned.should.eql(['SDV_ESPN_PAGE_TRUNCATED: ESPN returned page 1 of 2 (1 of 1600 plays); pass { page: n } to fetch the rest']);
  });

  it('a one-page QBR answer is silent; a page of several warns and names the limit param', () => {
    const raw = load('season_qbr_nfl.json.gz');
    const [rows, warned] = withWarnings(() => parse_season_qbr({ ...raw, pageCount: 3, pageIndex: 1, count: 70 }));
    rows.length.should.equal(parse_season_qbr(raw).length);
    warned.should.eql([`SDV_ESPN_PAGE_TRUNCATED: ESPN returned page 1 of 3 (${raw.items.length} of 70 passers); pass { limit: n } to fetch the rest`]);
    withWarnings(() => parse_season_qbr({ pageCount: 2 }))[1].should.eql([
      'SDV_ESPN_PAGE_TRUNCATED: ESPN returned page ? of 2 (0 of ? passers); pass { limit: n } to fetch the rest',
    ]);
  });

  it('never throws on malformed input or an error envelope and returns []', () => {
    const bad = [null, undefined, 3, 'x', [], {}, { code: 404, message: 'not found' }];
    const empty = { parse_athlete_bio: { team_history: [], awards: [] }, parse_league_calendar: { dates: [], sections: [] } };
    for (const [name, parse] of Object.entries(PARSERS)) {
      for (const b of bad) parse(b).should.eql(empty[name] ?? [], name);
    }
    parse_core_leaders({ categories: ['x', { leaders: 'x' }, { name: 'a', leaders: [null, { value: '--' }] }] }).should.eql([
      {
        season: null, season_type: null, event_id: null, category_name: 'a', category_display_name: null,
        category_short_display_name: null, category_abbreviation: null, sort_order: 1,
        athlete_id: null, team_id: null, value: null, display_value: null, short_display_value: null, active: null,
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

  it('matches sdv-py on the edge shapes of the Site v2 and calendar parsers', () => {
    // py `_int_or_none`: digits only, exact ids, no bool or float
    const [pick] = parse_site_draft({
      year: '2026', teams: [{ id: '9', abbreviation: 'GS' }],
      picks: [{ round: 1, pick: ' 2 ', overall: 1.5, teamId: 9, traded: 'yes', athlete: { id: '007', alternativeId: '0', uid: 's:40~l:46~a:5105' } }],
    });
    pick.should.containEql({
      year: 2026, round: 1, pick: 2, overall: null, team_id: '9', team_abbreviation: 'GS', traded: null,
      prospect_id: '7', athlete_id: '5105', position_abbreviation: null, grade: null,
    });
    should(parse_site_draft({ picks: [{ athlete: { id: 1 } }] })[0].athlete_id).be.null();
    parse_site_draft({ picks: [{ athlete: { alternativeId: 12, uid: '~a:5' } }] })[0].athlete_id.should.equal('12');
    // the leader's own team wins; an empty one falls back to the athlete's
    const lead = (leader) => parse_statistics_league({ stats: [{ name: 'g', leaders: [leader] }] })[0];
    lead({ team: { id: 1 }, athlete: { team: { id: 2 } } }).team_id.should.equal('1');
    lead({ team: {}, athlete: { team: { id: 2 } } }).team_id.should.equal('2');
    parse_statistics_league({ stats: 'x' }).should.eql([]);
    // a number in a text column is text, as sdv-py's String columns give it
    lead({ displayValue: 5, athlete: { displayName: 5 }, team: { abbreviation: 5 } })
      .should.containEql({ display_value: '5', athlete_display_name: '5', team_abbreviation: '5' });
    parse_draft_rounds({ items: [{ picks: [{ tradeNote: 1 }] }] })[0].trade_note.should.equal('1');
    PARSERS.parse_season_qbr({ items: [{ splits: { name: 1, categories: [{ name: 2, stats: [{ name: 'q', abbreviation: 3, value: '4' }] }] } }] })[0]
      .should.containEql({ split_name: '1', category_name: '2', stat_abbreviation: '3', stat_value: null });
    // a season type without a link takes the section's own value; null dates are dropped
    const cal = parse_league_calendar({ eventDate: { type: 'ondays', dates: ['a', null] }, sections: [{ value: '2', entries: [{ value: '1' }] }, { label: 'Off' }] });
    cal.dates.should.eql([{ date: 'a', calendar_type: 'ondays', start_date: null, end_date: null }]);
    cal.sections.map((r) => [r.season_type, r.week, r.section_label]).should.eql([[2, 1, null], [null, null, 'Off']]);
    parse_event_play_personnel({ playPersonnel: [{ entries: [{}] }, null, { entries: 'x' }] }).should.have.length(1);
    parse_draft_rounds({ items: [{ number: 1, picks: [{ pick: 1, traded: false }] }] })[0].should.containEql({ traded: false, 'athlete_$ref': null });
  });

  it('every text column of the typed parsers is text or null, whatever ESPN sends', () => {
    const typed = ['core_leaders', 'statistics_league', 'site_draft', 'draft_rounds', 'event_play_personnel', 'league_calendar', 'athlete_career_stats', 'athlete_vs_athlete', 'season_qbr', 'team_depthcharts'];
    // the payload with every text cell a number (links and ids aside)
    const numbered = (v, k) =>
      Array.isArray(v) ? v.map((x) => numbered(x, k))
        : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([key, x]) => [key, numbered(x, key)]))
          : typeof v === 'string' && !/^http|~a:/.test(v) && !/^id$|Id$/.test(k ?? '') ? 5 : v;
    let checked = 0;
    for (const stem of typed) {
      const fn = `parse_${stem}`;
      const doc = parseYaml(readFileSync(new URL(`../../tools/codegen/schemas/espn/${stem}.yaml`, import.meta.url), 'utf8'));
      const frames = doc.frames ?? [{ section: '', columns: doc.columns }];
      for (const file of captures.filter((f) => oracle[f].parser === fn)) {
        const [before, after] = [load(file), numbered(load(file))].map((p) => withWarnings(() => tablesOf(PARSERS[fn](p)))[0]);
        for (const { section, columns } of frames) {
          for (const { name } of columns.filter((c) => c.type === 'character')) {
            const cells = after[section].map((r) => r[name]);
            cells.filter((c) => c !== null && typeof c !== 'string').should.eql([], `${file} ${section} ${name}`);
            if (before[section].some((r) => r[name] !== null)) cells.some((c) => c !== null).should.be.true(`${file} ${section} ${name} emptied`);
            checked++;
          }
        }
      }
    }
    checked.should.be.above(80);
    // an object is JSON, never "[object Object]"
    parse_site_draft({ picks: [{ status: { id: 1 } }] })[0].pick_status.should.equal('{"id":1}');
  });

  it('parse_team_depthcharts recovers a missing athlete id and keeps the depth of a malformed slot', () => {
    const chart = (athletes, group = {}) => parse_team_depthcharts({ depthchart: [{ ...group, positions: { wr1: { position: {}, athletes } } }] });
    // a team id is ESPN's own spelling or null, never a blank
    const teamId = (id) => parse_team_depthcharts({ team: { id }, depthchart: [{ positions: { qb: { position: {}, athletes: [{ id: 1 }] } } }] })[0].team_id;
    [teamId(12), teamId('12'), teamId('')].should.eql(['12', '12', null]);
    chart([{ id: '33' }, 'x', { id: 44 }]).map((r) => [r.depth_rank, r.athlete_id]).should.eql([[1, '33'], [3, '44']]);
    chart([{ links: [{}, { href: 'https://www.espn.com/nfl/player/_/id/0123/x' }] }])[0].athlete_id.should.equal('123');
    chart([{ id: 'x', headshot: { href: 'https://a.espncdn.com/i/headshots/nfl/players/full/77.png' } }])[0].athlete_id.should.equal('77');
    should(chart([{ id: '007' }])[0].athlete_id).be.null(); // zero-padded is not the id 7
    should(chart([{ id: 1.5 }])[0].athlete_id).be.null();
    chart('x').should.eql([]);
    chart([{ displayName: 5 }], { id: '-1', name: 'Base' })[0].should.containEql({ athlete_display_name: '5', group_id: '-1', group_name: 'Base' });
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
