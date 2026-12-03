import should from 'should';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import sdv, { LEAGUES, WRAPPERS, configure, resetConfig } from '../dist/index.js';
import { resolveRequest } from '../dist/core/espn.js';
import { ESPN_ENDPOINT_PARSERS, SECTIONED_ENDPOINTS, parserForEndpoint } from '../dist/parsers/espn.js';

// Every exported ESPN wrapper, on every league that exposes it, CALLED (no network). espn-contract.test.js
// checks the wrapper table through resolveRequest(def, ...); this calls the generated functions themselves,
// through a stub transport, so a wrapper bound to the wrong definition or league config fails here:
//   - raw mode: the request is exactly resolveRequest(def, league, params), and the payload comes back as served
//   - parsed mode (an endpoint with a recorded capture, on a league that uses the shared parser): the answer
//     equals that parser applied to the same capture, and holds rows. Only the CAPTURES endpoints below have a
//     recording; every other ESPN_ENDPOINT_PARSERS entry is checked in raw mode only (its request, not its parse).
// Payloads are recorded ESPN responses in test/fixtures/espn. The *_nba.json set came with the parser layer
// (#37, 2026-06-17); README.md there gives the request of teams_site_nba.json, the cdn/ set and the rest.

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
      (!league.endpoints || league.endpoints.includes(w.short))
  );
};
const minimalParams = (league, def) => {
  const params = {};
  if (league.leagueParam) params.league = league.league;
  for (const p of def.pathParams || []) {
    if (p.default === undefined && p.defaultFrom === undefined) params[p.name] = 12345;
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
      for (const w of wrappers) {
        const pub = league.publicShorts?.[w.short] ?? w.publicShort ?? w.short;
        const fn = ns[toCamel(`espn_${league.prefix}_${pub}`)];
        (typeof fn).should.equal('function', `${league.prefix}.${pub}`);
        const params = minimalParams(league, w);
        const want = resolveRequest(w, league, params);
        seen = null;
        const got = await fn(params);
        should.exist(seen, `${w.short}: no request`);
        seen.url.should.equal(want.url, `${w.short}: url`);
        defined(seen.query).should.eql(defined(want.query), `${w.short}: query`);
        got.should.eql(RAW, `${w.short}: raw payload`);
      }
    });
  }

  for (const league of LEAGUES) {
    const parsed = applicable(league).filter(
      (w) => CAPTURES[w.short] && parserForEndpoint(w.short, league.sport) === ESPN_ENDPOINT_PARSERS[w.short]
    );
    if (!parsed.length) continue;
    it(`${league.prefix}: { parsed: true } returns the shared parser's answer on a recorded capture`, async () => {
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
