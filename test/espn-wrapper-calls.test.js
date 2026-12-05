import should from 'should';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import sdv, { DEPRECATED_ENDPOINT_CODE, LEAGUES, WRAPPERS, configure, resetConfig } from '../dist/index.js';
import { resolveRequest } from '../dist/core/espn.js';
import { resetWarnOnce } from '../dist/core/deprecation.js';
import { captureWarnings } from './helpers/warnings.mjs';
import { ESPN_ENDPOINT_PARSERS, SECTIONED_ENDPOINTS, parserForEndpoint } from '../dist/parsers/espn.js';

// Every exported ESPN wrapper, on every league that exposes it, CALLED (no network). espn-contract.test.js
// checks the wrapper table through resolveRequest(def, ...); this calls the generated functions themselves,
// through a stub transport, so a wrapper bound to the wrong definition or league config fails here:
//   - raw mode: the request is exactly resolveRequest(def, league, params), and the payload comes back as served.
//     Each wrapper is called twice: with the required path params only (a league-param league left on its own
//     default league), and with every declared query and path param set to a non-default value (a league-param
//     league overridden), so a wrapper that drops, renames or mis-defaults a param fails.
//   - parsed mode (an endpoint with a recorded capture, on a league that uses the shared parser): the answer
//     equals that parser applied to the same capture, and holds rows. Only the 9 CAPTURES endpoints below have a
//     recording; every other ESPN_ENDPOINT_PARSERS entry is checked in raw mode only (its request, not its parse).
//     Golf's sport-specific scoreboard/leaderboard parsers are checked in test/parsers/golf.test.js.
// Payloads are recorded ESPN responses in test/fixtures/espn: scoreboard, standings, summary, news, injuries,
// leaders and team_roster _nba.json came with the parser layer (#37, 2026-06-17); README.md there gives the
// request of teams_site_nba.json (#72) and of rankings_mbb.json.gz (trimmed by sdv-py, as it notes).

const load = (name) => {
  const buf = readFileSync(fileURLToPath(new URL(`fixtures/espn/${name}`, import.meta.url)));
  return JSON.parse(name.endsWith('.gz') ? gunzipSync(buf).toString('utf8') : buf.toString('utf8'));
};
// endpoint short -> the recorded capture its parser reads (NBA unless noted)
const CAPTURES = {
  scoreboard: 'scoreboard_nba.json',
  standings: 'standings_nba.json',
  summary: 'summary_nba.json',
  news: 'news_nba.json',
  injuries: 'injuries_nba.json',
  leaders: 'leaders_nba.json',
  team_roster: 'team_roster_nba.json',
  teams_site: 'teams_site_nba.json',
  rankings: 'rankings_mbb.json.gz',
};
const RAW = load('scoreboard_nba.json'); // the payload of every raw-mode call

const toCamel = (s) => s.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());
const applicable = (league) => {
  const scopes = new Set(league.scopes);
  return WRAPPERS.filter(
    (w) =>
      scopes.has(w.scope) &&
      (!w.includePrefixes || w.includePrefixes.includes(league.prefix)) &&
      !w.excludeLeagues?.includes(league.league) &&
      (!league.endpoints || league.endpoints.includes(w.short))
  );
};
// required path params only; a league-param league keeps its own default league
const minimalParams = (league, def) => {
  const params = {};
  for (const p of def.pathParams || []) {
    if (p.default === undefined && p.defaultFrom === undefined) params[p.name] = 12345;
  }
  return params;
};
// a value no declared default equals
const other = (dflt, name) =>
  typeof dflt === 'number' ? dflt + 7 : typeof dflt === 'boolean' ? !dflt : dflt === undefined ? `v_${name}` : `${dflt}_x`;
// every declared param set to a non-default value: query params, path params, and the league of a
// league-param league. A `defaultFrom` path param gets its own value, distinct from its source's, so a wrapper
// that drops the explicit value fails; minimalParams leaves it unset, so its fallback to the source is checked too.
const fullParams = (league, def) => {
  const params = minimalParams(league, def);
  if (league.leagueParam) params.league = 'zz.9';
  for (const q of def.queryParams || []) params[q.name] = q.transform === 'bool_str' ? !q.default : other(q.default, q.name);
  for (const p of def.pathParams || []) {
    if (p.defaultFrom === undefined && p.default !== undefined) params[p.name] = other(p.default, p.name);
  }
  for (const p of def.pathParams || []) {
    if (p.defaultFrom === undefined) continue;
    if (params[p.defaultFrom] === undefined) params[p.defaultFrom] = 2031;
    params[p.name] = 67890;
  }
  return params;
};
const defined = (q) => Object.fromEntries(Object.entries(q ?? {}).filter(([, v]) => v !== undefined && v !== null));
const rows = (answer) =>
  Array.isArray(answer) ? answer.length : Object.values(answer ?? {}).reduce((n, v) => n + (Array.isArray(v) ? v.length : 0), 0);

describe('every generated ESPN wrapper, called through a stub transport', () => {
  let served = RAW;
  let seen = null;
  before(() => {
    configure({
      retries: 0,
      transport: async (req) => {
        seen = req;
        return { status: 200, headers: { 'content-type': 'application/json' }, data: structuredClone(served), url: req.url };
      },
    });
  });
  after(() => resetConfig());

  for (const league of LEAGUES) {
    const wrappers = applicable(league);
    it(`${league.prefix}: ${wrappers.length} wrappers request their own URL and return the payload`, async () => {
      wrappers.length.should.be.above(0, `${league.prefix}: no applicable wrappers`); // never passes vacuously
      const ns = sdv[league.prefix];
      served = RAW;
      // a wrapper of an API the league deprecates (leagues.yaml deprecated_apis) warns before it fetches;
      // warnOnce is per process, so clear it or a wrapper another test already called would stay silent
      resetWarnOnce();
      const warnings = await captureWarnings(async () => {
        for (const w of wrappers) {
          const pub = league.publicShorts?.[w.short] ?? w.publicShort ?? w.short;
          const fn = ns[toCamel(`espn_${league.prefix}_${pub}`)];
          (typeof fn).should.equal('function', `${league.prefix}.${pub}`);
          for (const [kind, params] of [
            ['minimal', minimalParams(league, w)],
            ['every param', fullParams(league, w)],
          ]) {
            const want = resolveRequest(w, league, params);
            seen = null;
            const got = await fn(structuredClone(params));
            should.exist(seen, `${w.short} (${kind}): no request`);
            seen.url.should.equal(want.url, `${w.short} (${kind}): url`);
            defined(seen.query).should.eql(defined(want.query), `${w.short} (${kind}): query`);
            got.should.eql(RAW, `${w.short} (${kind}): raw payload`);
          }
        }
      });
      // exactly the wrappers of a deprecated API or a deprecated endpoint (the Site v2 team_* routes) warned, each once
      for (const warning of warnings) {
        warning.code.should.equal(DEPRECATED_ENDPOINT_CODE, `${league.prefix}: unexpected warning ${warning.message}`);
      }
      const warned = warnings.map((w) => w.message.slice(0, w.message.indexOf('('))).sort();
      const deprecated = wrappers
        .filter((w) => league.deprecatedApis?.[w.family] || w.deprecation)
        .map((w) => `espn_${league.prefix}_${league.publicShorts?.[w.short] ?? w.publicShort ?? w.short}`)
        .sort();
      warned.should.eql(deprecated, `${league.prefix}: the wrappers that warned`);
    });
  }

  for (const league of LEAGUES) {
    const parsed = applicable(league).filter(
      (w) => CAPTURES[w.short] && parserForEndpoint(w.short, league.sport) === ESPN_ENDPOINT_PARSERS[w.short]
    );
    it(`${league.prefix}: { parsed: true } returns the shared parser's answer on a recorded capture`, async () => {
      parsed.length.should.be.above(0, `${league.prefix}: no captured endpoint uses the shared parser`);
      const ns = sdv[league.prefix];
      for (const w of parsed) {
        const pub = league.publicShorts?.[w.short] ?? w.publicShort ?? w.short;
        served = load(CAPTURES[w.short]);
        const parser = ESPN_ENDPOINT_PARSERS[w.short];
        const want = SECTIONED_ENDPOINTS.has(w.short) ? parser(structuredClone(served), undefined) : parser(structuredClone(served));
        rows(want).should.be.above(0, `${w.short}: ${CAPTURES[w.short]} parses to no rows`);
        const got = await ns[toCamel(`espn_${league.prefix}_${pub}`)]({ ...minimalParams(league, w), parsed: true });
        got.should.eql(want, `${league.prefix} ${w.short}`);
      }
    });
  }

  it('the captures cover endpoints the wrappers serve', () => {
    for (const short of Object.keys(CAPTURES)) {
      WRAPPERS.some((w) => w.short === short).should.be.true(short);
      ESPN_ENDPOINT_PARSERS.should.have.property(short);
    }
  });
});
