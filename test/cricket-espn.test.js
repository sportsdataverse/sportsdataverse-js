import should from 'should';
import { readFileSync } from 'node:fs';
import sdv, { DEPRECATED_ENDPOINT_CODE, LEAGUES, WRAPPERS, configure, makeLeagueModule, resetConfig } from '../dist/index.js';
import { espnPublicName } from '../dist/core/espn.js';
import { resetWarnOnce } from '../dist/core/deprecation.js';
import { captureWarnings } from './helpers/warnings.mjs';

// Cricket's ESPN surface after sportsdataverse-py#1487 / #1490 (all offline):
//   - the league is the IPL, 8048 (it was the soccer slug eng.1), in the config, the JSDoc and the docs example;
//   - leagues.yaml `deprecated_apis: {espn_core_v2: <reason>}` deprecates every Core v2 cricket wrapper: each
//     carries `@deprecated` and warns once per process (SDV_DEPRECATED_ENDPOINT) before it fetches, and the
//     deprecated set equals the one sdv-py's generated cricket_espn_ext.py warns for with that reason.

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const toCamel = (s) => s.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());
const CRICKET = LEAGUES.find((l) => l.prefix === 'cricket');
const applicable = (league) =>
  WRAPPERS.filter(
    (w) =>
      league.scopes.includes(w.scope) &&
      (!w.includePrefixes || w.includePrefixes.includes(league.prefix)) &&
      !w.excludeLeagues?.includes(league.league) &&
      (!league.endpoints || league.endpoints.includes(w.short))
  );
const requiredParams = (def) =>
  Object.fromEntries((def.pathParams || []).filter((p) => p.default === undefined && p.defaultFrom === undefined).map((p) => [p.name, 1]));

// sdv-py's generated cricket wrappers that warn with the league's Core v2 reason (its `extra` starts with it).
const pyCoreV2Deprecated = (reason) => {
  const py = read('../tools/codegen/vendor/upstream/py/sportsdataverse/cricket/cricket_espn_ext.py');
  const out = new Set();
  // one call per match (it ends at its own `\n    )`); its extra= is single- or double-quoted
  for (const m of py.matchAll(/warn_deprecated\(\s*"(espn_cricket_\w+)",([\s\S]*?)\n {4}\)/g)) {
    const extra = m[2].match(/extra=(?:'([^']*)'|"([^"]*)")/);
    if (extra && (extra[1] ?? extra[2]).startsWith(reason)) out.add(m[1]);
  }
  return out;
};

describe('cricket ESPN surface (IPL 8048; Core v2 deprecated)', () => {
  const coreV2 = applicable(CRICKET).filter((w) => w.family === 'core_v2');
  const others = applicable(CRICKET).filter((w) => w.family !== 'core_v2');

  it('the league is the IPL (8048) and only Core v2 is deprecated', () => {
    CRICKET.league.should.equal('8048');
    CRICKET.leagueParam.should.be.true();
    Object.keys(CRICKET.deprecatedApis).should.eql(['core_v2']);
    CRICKET.deprecatedApis.core_v2.should.match(/^ESPN Core v2 serves no cricket/);
    // no other league deprecates an API today
    LEAGUES.filter((l) => l.deprecatedApis).map((l) => l.prefix).should.eql(['cricket']);
  });

  it('the deprecated set is exactly sdv-py\'s (cricket_espn_ext.py warn_deprecated with the Core v2 reason)', () => {
    const py = pyCoreV2Deprecated(CRICKET.deprecatedApis.core_v2);
    py.size.should.equal(84); // sportsdataverse-py#1490's 82, plus league_calendar and season_draft_rounds (#1676)
    new Set(coreV2.map((w) => espnPublicName(CRICKET, w))).should.eql(py);
  });

  it('each Core v2 wrapper warns once (SDV_DEPRECATED_ENDPOINT) and still fetches; no other cricket wrapper warns', async () => {
    const urls = [];
    configure({ retries: 0, transport: async (req) => (urls.push(req.url), { status: 200, headers: {}, data: {}, url: req.url }) });
    resetWarnOnce();
    try {
      const seen = await captureWarnings(async () => {
        for (const w of [...coreV2, ...others]) {
          const name = espnPublicName(CRICKET, w);
          await sdv.cricket[name](requiredParams(w));
          await sdv.cricket[toCamel(name)](requiredParams(w)); // same function: no second warning
        }
      });
      urls.length.should.equal(2 * (coreV2.length + others.length));
      urls.filter((u) => u.startsWith('https://sports.core.api.espn.com/v2/sports/cricket/leagues/8048')).length.should.equal(2 * coreV2.length);
      const ours = seen.filter((w) => w.code === DEPRECATED_ENDPOINT_CODE);
      ours.length.should.equal(seen.length, 'only endpoint deprecations');
      ours.every((w) => w.name === 'DeprecationWarning').should.be.true();
      // the Core v2 wrappers, plus the Site v2 team_* routes sdv-py deprecates on every league (endpoint `deprecated:`)
      const endpointDeprecated = others.filter((w) => w.deprecation);
      endpointDeprecated.length.should.be.above(0);
      const name = (w) => w.message.slice(0, w.message.indexOf('('));
      ours.map(name).sort().should.eql([...coreV2, ...endpointDeprecated].map((w) => espnPublicName(CRICKET, w)).sort());
      const core = new Set(coreV2.map((w) => espnPublicName(CRICKET, w)));
      ours.filter((w) => core.has(name(w))).every((w) => /\(\) is deprecated: (Use \w+\(\) instead\. )?ESPN Core v2 serves no cricket/.test(w.message)).should.be.true();
    } finally {
      resetConfig();
    }
  });

  it('the runtime factory (makeLeagueModule) warns the same way', async () => {
    configure({ retries: 0, transport: async (req) => ({ status: 200, headers: {}, data: {}, url: req.url }) });
    resetWarnOnce();
    try {
      const mod = makeLeagueModule(CRICKET);
      const seen = await captureWarnings(async () => {
        await mod.espn_cricket_league_root({});
        await mod.espn_cricket_scoreboard({});
      });
      seen.map((w) => [w.code, w.message.slice(0, w.message.indexOf('('))]).should.eql([[DEPRECATED_ENDPOINT_CODE, 'espn_cricket_league_root']]);
    } finally {
      resetConfig();
    }
  });

  it('the generated source marks exactly the Core v2 wrappers @deprecated (camel export and snake alias)', () => {
    const src = read('../src/generated/espn/cricket.ts');
    // no soccer league default leaks in (the athlete_news deprecation note names eng.1 in prose)
    src.should.not.match(/["'`]eng\.1["'`]/);
    const marked = new Set();
    for (const m of src.matchAll(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export const (\w+)/g)) {
      if (/@deprecated (Use \{@link \w+\} instead\. )?ESPN Core v2 serves no cricket/.test(m[1])) marked.add(m[2]);
    }
    const want = coreV2.flatMap((w) => [toCamel(espnPublicName(CRICKET, w)), espnPublicName(CRICKET, w)]);
    [...marked].sort().should.eql(want.sort());
    // every wrapper's league param documents the IPL default
    (src.match(/@param params\.league - ESPN league slug override \(default `8048`\)/g) || []).length.should.equal(coreV2.length + others.length);
  });

  it('the docs name 8048: the league page example and the Core v2 reference warning', () => {
    const index = read('../docs/docs/cricket/index.md');
    index.should.containEql("await sdv.cricket.espnCricketScoreboard({ league: '8048' });");
    index.should.containEql('- **league slug:** `8048`');
    index.should.not.containEql('eng.1');
    const core = read('../docs/docs/cricket/reference/core.md');
    (core.match(/:::warning Deprecated/g) || []).length.should.equal(coreV2.length);
    const site = read('../docs/docs/cricket/reference/site.md');
    site.should.not.containEql('ESPN Core v2 serves no cricket');
  });
});
