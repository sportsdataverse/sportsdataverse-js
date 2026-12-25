import should from 'should';
import sdv, { LEAGUES, WRAPPERS } from '../dist/index.js';
// deep imports (not public API) — exercise request building + hosts w/o network
import { resolveRequest } from '../dist/core/espn.js';
import { HOSTS } from '../dist/core/client.js';

// Exhaustive, no-network contract tests for the full generated ESPN surface:
// every wrapper, on every league it applies to, is exposed under both names and
// builds a well-formed ESPN URL. See test/doc-counts.test.js for the counts.

const toCamel = (s) => s.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());
const FAMILIES = new Set(['site_v2', 'site_v2_alt', 'web_v3', 'core_v2', 'fitt_v3', 'cdn']);
// cdn.espn.com/core/{league}/{page}: keyed by the league slug only (no {sport}).
const NO_SPORT = new Set(['cdn']);
const SCOPES = new Set(['universal', 'ncaa', 'football', 'mlb', 'golf', 'individual', 'mma', 'racing', 'tennis']);

/** Wrappers applicable to a league = scope in its scopes, its includePrefixes / excludeLeagues (slug) lists and its own `endpoints` allowlist. */
function applicable(league) {
  const scopes = new Set(league.scopes);
  return WRAPPERS.filter(
    (w) =>
      scopes.has(w.scope) &&
      (!w.includePrefixes || w.includePrefixes.includes(league.prefix)) &&
      !w.excludeLeagues?.includes(league.league) &&
      (!league.endpoints || league.endpoints.includes(w.short))
  );
}

/** Fill every path param that has no other resolution source, so URLs fully resolve. */
function minimalParams(league, def) {
  const params = {};
  if (league.leagueParam) params.league = league.league;
  for (const p of def.pathParams || []) {
    if (p.default === undefined && p.defaultFrom === undefined) params[p.name] = 12345;
  }
  return params;
}

describe('ESPN wrapper metadata invariants', () => {
  it('exposes a non-trivial, unique wrapper table', () => {
    WRAPPERS.length.should.be.above(100);
    const shorts = WRAPPERS.map((w) => w.short);
    new Set(shorts).size.should.equal(shorts.length, 'duplicate wrapper short names');
  });

  it('every wrapper has a valid family, scope, and sport-templated absolute path', () => {
    for (const w of WRAPPERS) {
      FAMILIES.has(w.family).should.be.true(`bad family on ${w.short}: ${w.family}`);
      SCOPES.has(w.scope).should.be.true(`bad scope on ${w.short}: ${w.scope}`);
      w.path.startsWith('/').should.be.true(`path not absolute on ${w.short}: ${w.path}`);
      const slug = NO_SPORT.has(w.family) ? '{league}' : '{sport}';
      w.path.includes(slug).should.be.true(`path lacks ${slug} on ${w.short}`);
      Array.isArray(w.pathParams).should.be.true(`pathParams not an array on ${w.short}`);
      Array.isArray(w.queryParams).should.be.true(`queryParams not an array on ${w.short}`);
    }
  });

  it('HOSTS provides an https base for every family in use', () => {
    for (const fam of new Set(WRAPPERS.map((w) => w.family))) {
      (typeof HOSTS[fam]).should.equal('string', `no host for family ${fam}`);
      HOSTS[fam].startsWith('https://').should.be.true(`host not https for ${fam}`);
    }
  });
});

describe('every wrapper is exposed under both names on every applicable league', () => {
  for (const league of LEAGUES) {
    const wrappers = applicable(league);
    it(`${league.prefix}: ${wrappers.length} wrappers present as camelCase + snake (same fn)`, () => {
      const ns = sdv[league.prefix];
      should(ns).be.an.Object();
      for (const w of wrappers) {
        // v4 public name (sdv-py's); pre-v4 names are covered by test/naming.test.js
        const pub = league.publicShorts?.[w.short] ?? w.publicShort ?? w.short;
        const snake = `espn_${league.prefix}_${pub}`;
        const camel = toCamel(snake);
        (typeof ns[snake]).should.equal('function', `missing ${snake}`);
        (typeof ns[camel]).should.equal('function', `missing ${camel}`);
        ns[camel].should.equal(ns[snake], `${camel} and ${snake} differ`);
      }
    });
  }

  // sdv-py leagues.yaml `endpoints:` (League.emits): an allowlisted league exposes
  // none of the in-scope wrappers left off its list.
  for (const league of LEAGUES.filter((l) => l.endpoints)) {
    it(`${league.prefix}: exposes only its leagues.yaml endpoints allowlist`, () => {
      const scopes = new Set(league.scopes);
      const left = WRAPPERS.filter(
        (w) =>
          scopes.has(w.scope) &&
          (!w.includePrefixes || w.includePrefixes.includes(league.prefix)) &&
          !w.excludeLeagues?.includes(league.league) &&
          !league.endpoints.includes(w.short)
      );
      left.length.should.be.above(0);
      for (const w of left) {
        const pub = league.publicShorts?.[w.short] ?? w.publicShort ?? w.short;
        (sdv[league.prefix][`espn_${league.prefix}_${pub}`] === undefined).should.be.true(`${w.short} is not on the allowlist`);
      }
    });
  }
});

describe('every wrapper builds a well-formed ESPN URL (no network)', () => {
  for (const league of LEAGUES) {
    it(`${league.prefix}: all wrappers resolve to a valid URL`, () => {
      for (const w of applicable(league)) {
        const { url, query } = resolveRequest(w, league, minimalParams(league, w));
        url.should.startWith(HOSTS[w.family], `${w.short}: wrong host`);
        if (!NO_SPORT.has(w.family)) url.should.containEql(`/${league.sport}/`, `${w.short}: missing sport slug`);
        if (w.leagueQuery) {
          // sdv-py league_query: the slug travels in the query, not the path
          should(query?.[w.leagueQuery]).equal(league.league, `${w.short}: missing ?${w.leagueQuery}=`);
        } else if (!league.leagueParam) {
          url.should.containEql(`/${league.league}`, `${w.short}: missing league slug`);
        }
        url.should.not.match(/[{}]/, `${w.short}: unresolved token in ${url}`);
      }
    });
  }
});

describe('league_query (golf leaderboard)', () => {
  const golf = LEAGUES.find((l) => l.prefix === 'golf');
  const def = WRAPPERS.find((w) => w.short === 'leaderboard');
  it('sends the league slug as ?league=, and a league override replaces it', () => {
    def.leagueQuery.should.equal('league');
    resolveRequest(def, golf, {}).query.should.eql({ league: golf.league });
    resolveRequest(def, golf, { league: 'lpga', event_id: 401580335 }).query.should.eql({ league: 'lpga', event: 401580335 });
    resolveRequest(def, golf, {}).url.should.endWith('/golf/leaderboard');
  });
});

describe('path-param resolution rules', () => {
  it('throws when a required path param is missing', () => {
    const def = WRAPPERS.find((w) =>
      (w.pathParams || []).some(
        (p) => p.required !== false && p.default === undefined && p.defaultFrom === undefined
      )
    );
    should(def).be.ok();
    const league = LEAGUES.find((l) => l.scopes.includes(def.scope));
    const base = league.leagueParam ? { league: league.league } : {};
    (() => resolveRequest(def, league, base)).should.throw(/missing required path parameter/);
  });

  it('honours camelCase aliases for path params', () => {
    const def = WRAPPERS.find(
      (w) => (w.pathParams || []).some((p) => p.name.includes('_'))
    );
    should(def).be.ok();
    const league = LEAGUES.find((l) => l.scopes.includes(def.scope) && !l.leagueParam);
    const snakeKey = def.pathParams.find((p) => p.name.includes('_')).name;
    const a = resolveRequest(def, league, { [snakeKey]: 7 }).url;
    const b = resolveRequest(def, league, { [toCamel(snakeKey)]: 7 }).url;
    a.should.equal(b);
  });

  it('honours camelCase aliases for query params (and maps to the ESPN key)', () => {
    const def = WRAPPERS.find(
      (w) => (w.queryParams || []).some((p) => p.name.includes('_'))
    );
    should(def).be.ok();
    const league = LEAGUES.find((l) => l.scopes.includes(def.scope) && !l.leagueParam);
    const qp = def.queryParams.find((p) => p.name.includes('_'));
    const snakeQuery = resolveRequest(def, league, { [qp.name]: 2 }).query;
    const camelQuery = resolveRequest(def, league, { [toCamel(qp.name)]: 2 }).query;
    JSON.stringify(snakeQuery).should.equal(JSON.stringify(camelQuery));
    // resolved under the ESPN query key, not the call-param name
    snakeQuery[qp.queryKey].should.equal(2);
  });
});
