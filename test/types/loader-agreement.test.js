import should from 'should';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import ts from 'typescript';
import { parse } from 'yaml';
import sdv, { configure, resetConfig, RELEASES_FAMILY } from '../../dist/index.js';
import { _warn } from '../../dist/core/releases.js';
import { loadLoaderSchemas, loaderColumnType } from '../../tools/codegen/loader-types.mjs';

// Loader type / runtime agreement (T18b-2): every value a release loader returns on the
// committed REAL release fixtures (test/fixtures/releases/README.md) must be a value of
// its GENERATED row type (src/generated/loader_rows/<ns>.ts, from sdv-py's loader
// schemas), read with the TypeScript parser, so it checks what users see. A column the
// schema does not list is allowed (the index signature: `unknown`) and counted.

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..', '..');
const fixture = (f) => readFileSync(join(ROOT, 'test', 'fixtures', 'releases', f));

/** `name -> allowed runtime kinds` of a generated loader row interface. */
function rowType(ns, iface) {
  const file = join(ROOT, 'src', 'generated', 'loader_rows', `${ns}.ts`);
  const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.ES2022, true);
  let found;
  ts.forEachChild(sf, (n) => {
    if (ts.isInterfaceDeclaration(n) && n.name.text === iface) found = n;
  });
  if (!found) throw new Error(`${ns}: no interface ${iface}`);
  const kinds = (node) => {
    if (ts.isUnionTypeNode(node)) return node.types.flatMap(kinds);
    if (ts.isParenthesizedTypeNode(node)) return kinds(node.type);
    if (node.kind === ts.SyntaxKind.StringKeyword) return ['string'];
    if (node.kind === ts.SyntaxKind.NumberKeyword) return ['number'];
    if (node.kind === ts.SyntaxKind.BigIntKeyword) return ['bigint'];
    if (node.kind === ts.SyntaxKind.BooleanKeyword) return ['boolean'];
    if (node.kind === ts.SyntaxKind.UnknownKeyword) return ['unknown'];
    if (ts.isLiteralTypeNode(node) && node.literal.kind === ts.SyntaxKind.NullKeyword) return ['null'];
    if (ts.isTypeReferenceNode(node) && node.typeName.getText() === 'Date') return ['Date'];
    if (ts.isTypeReferenceNode(node) && node.typeName.getText() === 'Array') return [{ array: kinds(node.typeArguments[0]) }];
    throw new Error(`unsupported column type ${node.getText()}`);
  };
  const cols = new Map();
  let index = false;
  for (const m of found.members) {
    if (ts.isIndexSignatureDeclaration(m)) index = true;
    else cols.set(m.name.getText().replace(/^"|"$/g, ''), kinds(m.type));
  }
  return { cols, index };
}

/** Is `v` a value of a column of kinds `ks`? */
function fits(v, ks) {
  if (ks.includes('unknown')) return true;
  if (v === null || v === undefined) return ks.includes('null');
  if (v instanceof Date) return ks.includes('Date');
  if (Array.isArray(v)) {
    const arr = ks.find((k) => typeof k === 'object');
    return Boolean(arr) && v.every((x) => fits(x, arr.array));
  }
  return ks.includes(typeof v);
}

// [namespace, loader, row interface, fixture, args]
const CASES = [
  ['cfb', 'loadCfbRatings', 'LoadCfbRatingsRow', 'cfb_ratings_2024.parquet', { seasons: 2024 }],
  ['cfb', 'loadCfbTeamPortal', 'LoadCfbTeamPortalRow', 'cfb_team_portal_2024.parquet', { seasons: 2024 }],
  ['cfb', 'loadCfbPbp', 'LoadCfbPbpRow', 'cfb_pbp_2024_head20.parquet', { seasons: 2024 }],
  ['cfb', 'loadCfbPbp', 'LoadCfbPbpRow', 'cfb_pbp_2013_head20.parquet', { seasons: 2013 }],
  ['cfb', 'loadCfbPbpR', 'LoadCfbPbpRRow', 'cfb_pbp_r_2024_head20.parquet', { seasons: 2024 }],
  ['nfl', 'loadNflFtnCharting', 'LoadNflFtnChartingRow', 'ftn_charting_2022_head100.parquet', { seasons: 2022 }],
  ['nfl', 'loadNflPbpParticipation', 'LoadNflPbpParticipationRow', 'pbp_participation_2025_head20.parquet', { seasons: 2025 }],
  ['nhl', 'loadNhlGroups', 'LoadNhlGroupsRow', 'nhl_groups.parquet', {}],
];

describe('generated loader row types agree with the loaders on real release fixtures (src/generated/loader_rows)', () => {
  let realEmit;
  before(() => {
    realEmit = _warn.emit;
    _warn.emit = () => {}; // the INT64 / skipped-season warnings are tested elsewhere
  });
  after(() => {
    _warn.emit = realEmit;
    resetConfig();
  });

  const totals = { loaders: 0, typed: 0, cells: 0, undeclared: 0, mismatches: [] };
  for (const [ns, loader, iface, file, args] of CASES) {
    it(`${ns}.${loader} on ${file}: every value is of ${iface}`, async () => {
      configure({ transport: { [RELEASES_FAMILY]: async (req) => ({ status: 200, headers: {}, data: fixture(file), url: req.url }) } });
      const { cols, index } = rowType(ns, iface);
      index.should.equal(true, `${iface} has the index signature`);
      const rows = await sdv[ns][loader](args);
      rows.length.should.be.above(0);
      const undeclared = new Set();
      for (const row of rows) {
        for (const [k, v] of Object.entries(row)) {
          const ks = cols.get(k);
          if (!ks) {
            undeclared.add(k);
            continue;
          }
          totals.cells++;
          if (!fits(v, ks)) totals.mismatches.push(`${loader}(${file}).${k}: ${typeof v} ${String(v).slice(0, 40)} is not ${JSON.stringify(ks)}`);
        }
      }
      totals.loaders++;
      totals.typed += cols.size;
      totals.undeclared += undeclared.size;
      // `columns` + `format: "columns"` (the Pick / column-array overload) hold the same values.
      const pick = [...cols.keys()].filter((c) => c in rows[0]).slice(0, 3);
      const arrays = await sdv[ns][loader]({ ...args, columns: pick, format: 'columns' });
      Object.keys(arrays).should.eql(pick);
      for (const c of pick) arrays[c].every((v) => fits(v, cols.get(c))).should.equal(true, c);
    });
  }

  it('0 mismatches', () => {
    console.log(
      `      loader type/runtime agreement: ${totals.loaders} loads, ${totals.typed} typed columns, ` +
        `${totals.cells} cells, ${totals.undeclared} undeclared columns, ${totals.mismatches.length} mismatches`
    );
    totals.mismatches.should.eql([]);
  });
});

describe('overlay/loader_schemas.yaml: a dtype the published release still holds (`also`)', () => {
  const tmp = () => {
    const root = mkdtempSync(join(tmpdir(), 'sdv-ls-'));
    mkdirSync(join(root, 'schemas'));
    mkdirSync(join(root, 'overlay'));
    writeFileSync(join(root, 'schemas', 'loader_schemas.yaml'), 'load_x:\n- name: yds\n  type: Int64\n');
    return root;
  };
  const withOverlay = (text) => {
    const root = tmp();
    writeFileSync(join(root, 'overlay', 'loader_schemas.yaml'), text);
    return () => loadLoaderSchemas(join(root, 'schemas'));
  };

  it('types cfb_pbp yds_penalty as Int64 once the republish dropped its entry; an `also` gives the union', () => {
    // The espn_cfb_pbp republish (2026-12-14) holds yds_penalty as Int64 in every season, so the
    // row type no longer admits a string; the committed 2013 / 2024 fixtures carry 10 and -5.
    const src = readFileSync(join(ROOT, 'src', 'generated', 'loader_rows', 'cfb.ts'), 'utf8');
    const pbp = src.split('export interface LoadCfbPbpRow {')[1].split('\n}')[0];
    pbp.should.match(/`Int64` \*\/\n {2}yds_penalty\?: number \| bigint \| null;/);
    pbp.should.not.match(/published seasons may still hold/);
    loaderColumnType('yds_penalty', 'Int64', '', 'String').should.equal('number | bigint | string | null');
    loaderColumnType('game_id', 'Int64', '', 'String').should.equal('string | null'); // an id is a string either way
  });

  it('every `also` entry is still needed: a committed release fixture of its loader holds that dtype', async () => {
    // A wider type admits every value, so the agreement test above cannot see a stale entry;
    // refreshing the fixtures after the republish makes this fail until the entry is dropped.
    const overlay = parse(readFileSync(join(ROOT, 'tools', 'codegen', 'overlay', 'loader_schemas.yaml'), 'utf8')) ?? {};
    const JS_TYPE = { String: 'string', Float64: 'number' };
    const realEmit = _warn.emit;
    _warn.emit = () => {};
    try {
      for (const [fn, cols] of Object.entries(overlay)) {
        const cases = CASES.filter(([, loader]) => loader === fn.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase()));
        cases.length.should.be.above(0, `${fn} has a release fixture in CASES`);
        for (const [col, { also }] of Object.entries(cols)) {
          should.exist(JS_TYPE[also], `map ${also} to a JS typeof here`);
          let held = false;
          for (const [ns, loader, , file, args] of cases) {
            configure({ transport: { [RELEASES_FAMILY]: async (req) => ({ status: 200, headers: {}, data: fixture(file), url: req.url }) } });
            const rows = await sdv[ns][loader](args);
            held ||= rows.some((r) => typeof r[col] === JS_TYPE[also]);
          }
          held.should.equal(true, `${fn}.${col}: no committed fixture still holds ${also}; drop the overlay entry`);
        }
      }
    } finally {
      _warn.emit = realEmit;
      resetConfig();
    }
  });

  it('applies `also` and fails closed on a stale or no-op entry', () => {
    withOverlay('load_x:\n  yds:\n    also: String\n')().load_x[0].should.eql({ name: 'yds', type: 'Int64', also: 'String' });
    loadLoaderSchemas(join(tmp(), 'schemas')).load_x[0].should.eql({ name: 'yds', type: 'Int64' }); // no overlay file
    withOverlay('# comments only: no entries\n')().load_x[0].should.eql({ name: 'yds', type: 'Int64' }); // parses to null
    withOverlay('load_x:\n  gone:\n    also: String\n').should.throw(/load_x\.gone is not in the vendored loader schemas/);
    withOverlay('load_y:\n  yds:\n    also: String\n').should.throw(/load_y\.yds is not in the vendored loader schemas/);
    withOverlay('load_x:\n  yds:\n    also: Int64\n').should.throw(/also must name a dtype other than the vendored Int64/);
    withOverlay('load_x:\n  yds:\n    reason: x\n').should.throw(/also must name a dtype/);
  });
});
