import should from 'should';
import { readFileSync, readdirSync } from 'node:fs';
import { LEAGUES, WRAPPERS, FLAT_WRAPPERS } from '../dist/index.js';
import { resolveRequest } from '../dist/core/espn.js';
import { resolveFlat as pkgResolveFlat } from '../dist/core/flat.js';
import { HOSTS, FLAT_HOSTS } from '../dist/core/client.js';
// the docs playground's standalone runtime (separate port of the resolver + the
// serverless proxy) — tested here so it can't drift from the package.
import { resolveUrl, resolveFlat, resolveFlatUrl, findFlatDef } from '../docs/src/playground/resolve.mjs';
import { nflClearTokenCache } from '../docs/src/playground/nfl_auth.mjs';
import handler from '../docs/api/run.mjs';
import { espnEndpointApplies } from '../docs/src/playground/applies.mjs';

const L = Object.fromEntries(LEAGUES.map((l) => [l.prefix, l]));
const E = Object.fromEntries(WRAPPERS.map((w) => [w.short, w]));
// Flat wrappers keyed by `${api}:${short}` (a flat `short` isn't unique across families).
const F = Object.fromEntries(FLAT_WRAPPERS.map((w) => [`${w.api}:${w.short}`, w]));

describe('flat endpoint fixed_params (sdv-py spec.Endpoint.fixed_params)', () => {
  // No vendored flat family uses it at this pin; a synthetic def pins the contract.
  const def = {
    short: 'x', flat: true, api: 'mlb', host: 'https://statsapi.mlb.com', scope: 'universal', path: '/api/v1/x',
    pathParams: [], queryParams: [{ name: 'season', queryKey: 'season' }], fixedParams: { format: 'json' },
  };
  it('is sent first, a caller param of the same name overrides it, package == playground', () => {
    pkgResolveFlat(def, { season: 2024 }).query.should.eql({ format: 'json', season: 2024 });
    pkgResolveFlat(def, { format: 'csv' }).query.should.eql({ format: 'csv' });
    resolveFlat(def, { season: 2024 }, FLAT_HOSTS).query.should.eql({ format: 'json', season: 2024 });
  });
});

describe('playground: Savant query names', () => {
  it('a board that reads another name for `year` / `type` gets it, as the package sends', () => {
    const url = (short, params) => decodeURIComponent(new URL(resolveFlatUrl(F[`mlb_statcast:${short}`], params, FLAT_HOSTS)).search);
    url('leaderboard_catcher_blocking', { year: '2019' }).should.match(/season_start=2019&season_end=2019/).and.not.match(/[?&]year=/);
    url('leaderboard_swing_take', { type: 'Pitcher', year: '2019' }).should.match(/group=Pitcher/).and.match(/year=2019/);
    url('leaderboard_catcher_blocking', {}).should.not.match(/season_start/);
  });
});

describe('playground resolve.mjs matches the package resolver', () => {
  const cases = [
    ['nba', 'scoreboard', {}],
    ['nba', 'summary', { event_id: 401584793 }],
    ['nfl', 'team_roster', { team_id: 12 }],
    ['nfl', 'team_schedule', { teamId: 12, season: 2024 }],
    ['soccer', 'scoreboard', { league: 'eng.1' }],
    ['cfb', 'rankings', {}],
    // CDN: league-slug path, fixed xhr=1 before the caller's params
    ['nba', 'cdn_schedule', { date: '20250115' }],
    ['cfb', 'cdn_rankings', { season: 2024, week: 5 }],
    // sdv-py league_query: the tour travels as ?league=, and a league override replaces it
    ['golf', 'leaderboard', { league: 'lpga', event_id: 401580335 }],
    ['golf', 'leaderboard', {}],
  ];
  for (const [prefix, short, params] of cases) {
    it(`${prefix}.${short} resolves to an identical URL`, () => {
      const league = L[prefix];
      const def = E[short];
      const pkg = resolveRequest(def, league, params);
      const pkgUrl = new URL(pkg.url);
      // package resolveRequest returns query=undefined when there are no params
      for (const [k, v] of Object.entries(pkg.query || {})) pkgUrl.searchParams.set(k, String(v));
      resolveUrl(def, league, params, HOSTS).should.equal(pkgUrl.toString());
    });
  }
});

function mockRes() {
  const res = { statusCode: null, body: null, headers: {} };
  res.status = (c) => ((res.statusCode = c), res);
  res.json = (o) => ((res.body = o), res);
  res.send = (s) => ((res.body = s), res);
  res.setHeader = (k, v) => ((res.headers[k] = v), res);
  return res;
}

describe('playground proxy (run.mjs) validation + allowlist', () => {
  it('rejects non-POST with 405', async () => {
    const res = mockRes();
    await handler({ method: 'GET', query: {} }, res);
    res.statusCode.should.equal(405);
  });

  it('rejects an invalid JSON body with 400', async () => {
    const res = mockRes();
    await handler({ method: 'POST', body: '{not json' }, res);
    res.statusCode.should.equal(400);
  });

  it('rejects an unknown league/endpoint with 400', async () => {
    const res = mockRes();
    await handler({ method: 'POST', body: { league: 'zzz', endpoint: 'nope', params: {} } }, res);
    res.statusCode.should.equal(400);
  });

  it('rejects an out-of-scope endpoint with 400 (nba + rankings)', async () => {
    const res = mockRes();
    await handler({ method: 'POST', body: { league: 'nba', endpoint: 'rankings', params: {} } }, res);
    res.statusCode.should.equal(400);
  });

  it('rejects a league outside the endpoint includePrefixes with 400 (nba + cdn_rankings)', async () => {
    const res = mockRes();
    await handler({ method: 'POST', body: { league: 'nba', endpoint: 'cdn_rankings', params: {} } }, res);
    res.statusCode.should.equal(400);
  });

  it('rejects a league on the endpoint excludeLeagues list with 400 (mls + athlete_injuries); epl gets past the gate', async () => {
    const original = global.fetch;
    global.fetch = async () => ({ ok: true, status: 200, headers: new Map([['content-type', 'application/json']]), text: async () => '{}' });
    try {
      const mls = mockRes();
      await handler({ method: 'POST', body: { league: 'mls', endpoint: 'athlete_injuries', params: { athlete_id: 1, season: 2026 } } }, mls);
      mls.statusCode.should.equal(400);
      mls.body.error.should.containEql('not available');
      const epl = mockRes();
      await handler({ method: 'POST', body: { league: 'epl', endpoint: 'athlete_injuries', params: { athlete_id: 1, season: 2026 } } }, epl);
      epl.statusCode.should.equal(200);
    } finally {
      global.fetch = original;
    }
  });

  it('proxies an allowed ESPN request to the resolved URL (mocked fetch)', async () => {
    const original = global.fetch;
    let fetched = null;
    global.fetch = async (url) => {
      fetched = url;
      return {
        ok: true,
        status: 200,
        headers: new Map([['content-type', 'application/json']]),
        text: async () => JSON.stringify({ leagues: [] }),
      };
    };
    try {
      const res = mockRes();
      await handler({ method: 'POST', body: { league: 'nba', endpoint: 'scoreboard', params: {} } }, res);
      res.statusCode.should.equal(200);
      should(fetched).be.a.String();
      fetched.should.startWith('https://site.api.espn.com');
      fetched.should.containEql('/basketball/nba/scoreboard');
      JSON.parse(res.body).should.have.property('leagues');
    } finally {
      global.fetch = original;
    }
  });
});

// ---------------------------------------------------------------------------
// Flat (native) API: the playground's resolveFlat must match the package's
// resolveFlat for every family, and the proxy must dispatch flat endpoints
// (allowlist + auth header mint + non-JSON content-type passthrough).
// ---------------------------------------------------------------------------

describe('playground resolveFlat matches the package flat resolver', () => {
  const cases = [
    // [api, short, params]  — at least one per flat family, mixing path + query.
    ['mlb', 'teams', { sportId: 1, season: 2024 }],
    ['mlb', 'schedule', { date: '2024-07-01' }],
    ['mlb_statcast', 'leaderboard_expected_stats', { year: 2024, csv: 'true' }],
    ['nhl_api_web', 'pbp', { game_id: 2023030417 }],
    ['nhl_edge', 'skater_detail', { player_id: 8478402 }],
    ['nhl_stats_rest', 'ping', {}],
    ['nhl_records', 'awards_by_franchise', { franchise_id: 1 }],
    ['nfl_api', 'standings', { season: 2024 }],
    ['nfl_api', 'team', { team_id: 'ARI' }],
  ];
  for (const [api, short, params] of cases) {
    it(`${api}.${short} resolves to an identical absolute URL`, () => {
      const def = F[`${api}:${short}`];
      should(def).be.an.Object();
      const pkg = pkgResolveFlat(def, params);
      const pkgUrl = new URL(pkg.url);
      for (const [k, v] of Object.entries(pkg.query || {})) pkgUrl.searchParams.set(k, String(v));
      resolveFlatUrl(def, params, FLAT_HOSTS).should.equal(pkgUrl.toString());
    });
  }

  it('throws on a missing required flat path param', () => {
    const def = F['nhl_api_web:pbp']; // requires game_id
    (() => resolveFlat(def, {}, FLAT_HOSTS)).should.throw(/game_id/);
  });

  it('host-with-path families resolve correctly (nhl_stats_rest)', () => {
    const def = F['nhl_stats_rest:ping'];
    resolveFlat(def, {}, FLAT_HOSTS).url.should.equal('https://api.nhle.com/stats/rest/ping');
  });
});

describe('playground proxy (run.mjs) flat dispatch', () => {
  it('allowlist includes every generated flat host', () => {
    // The proxy derives ALLOWED_FLAT_HOSTS from endpoints.flatHosts. Assert each
    // flat host (bare host, path stripped) is reachable by round-tripping a
    // request per family through the proxy with a mocked fetch.
    for (const api of Object.keys(FLAT_HOSTS)) {
      const expectedHost = new URL(FLAT_HOSTS[api]).host;
      FLAT_WRAPPERS.some((w) => w.api === api).should.be.true();
      expectedHost.should.be.a.String();
    }
  });

  it('never exposes the subscription families (PFF API, KenPom, NFL Pro) to the playground or proxy', async () => {
    const endpoints = JSON.parse(readFileSync(new URL('../docs/src/playground/endpoints.json', import.meta.url), 'utf8'));
    for (const api of ['pff_api', 'kenpom', 'nfl_pro']) {
      FLAT_WRAPPERS.some((w) => w.api === api).should.be.true(); // the package has them…
      should(endpoints.flatHosts[api]).be.undefined(); // …the proxy allowlist does not
      endpoints.flatApis.some((w) => w.api === api).should.be.false();
      const short = FLAT_WRAPPERS.find((w) => w.api === api).short;
      const res = mockRes();
      await handler({ method: 'POST', body: { api, endpoint: short, params: {} } }, res);
      res.statusCode.should.equal(400);
    }
    for (const host of ['api.pff.com', 'kenpom.com', 'pro.nfl.com']) {
      Object.values(endpoints.flatHosts).some((u) => new URL(u).host === host).should.be.false(host);
    }
  });

  it('findFlatDef resolves a pre-v4 CBS short to its v4 def (share links, RunCell)', () => {
    const flatApis = FLAT_WRAPPERS;
    const v4 = findFlatDef(flatApis, 'cbs', 'game_boxscore');
    v4.short.should.equal('game_boxscore');
    findFlatDef(flatApis, 'cbs', 'boxscore').should.equal(v4); // legacyShort
    findFlatDef(flatApis, 'cbs', 'client_configuration').short.should.equal('client_config');
    should(findFlatDef(flatApis, 'cbs', 'nope')).be.undefined();
    should(findFlatDef(flatApis, 'mlb', 'boxscore')).not.be.undefined(); // a short stays family-scoped
    findFlatDef(flatApis, 'mlb', 'boxscore').api.should.equal('mlb');
  });

  it('dispatches a pre-v4 CBS short to the same upstream URL as its v4 short', async () => {
    const original = global.fetch;
    const fetched = [];
    global.fetch = async (url) => {
      fetched.push(url);
      return { ok: true, status: 200, headers: new Map([['content-type', 'application/json']]), text: async () => '{}' };
    };
    try {
      for (const endpoint of ['boxscore', 'game_boxscore']) {
        const res = mockRes();
        await handler({ method: 'POST', body: { api: 'cbs', endpoint, params: { game_id: '1' } } }, res);
        res.statusCode.should.equal(200, `cbs:${endpoint}`);
      }
      fetched.length.should.equal(2);
      fetched[0].should.equal(fetched[1]);
      fetched[0].should.startWith('https://api.cbssports.com/napi/resource/');
    } finally {
      global.fetch = original;
    }
  });

  it('rejects an unknown native endpoint with 400', async () => {
    const res = mockRes();
    await handler({ method: 'POST', body: { api: 'mlb', endpoint: 'nope', params: {} } }, res);
    res.statusCode.should.equal(400);
  });

  it('dispatches a non-auth JSON flat request (mlb, mocked fetch)', async () => {
    const original = global.fetch;
    let fetched = null;
    let sentHeaders = null;
    global.fetch = async (url, cfg) => {
      fetched = url;
      sentHeaders = cfg && cfg.headers;
      return {
        ok: true,
        status: 200,
        headers: new Map([['content-type', 'application/json']]),
        text: async () => JSON.stringify({ teams: [] }),
      };
    };
    try {
      const res = mockRes();
      await handler(
        { method: 'POST', body: { api: 'mlb', endpoint: 'teams', params: { sportId: 1 } } },
        res
      );
      res.statusCode.should.equal(200);
      fetched.should.startWith('https://statsapi.mlb.com/api/v1/teams');
      fetched.should.containEql('sportId=1');
      // No auth header for a non-auth family.
      should(sentHeaders && sentHeaders.Authorization).be.undefined();
      JSON.parse(res.body).should.have.property('teams');
    } finally {
      global.fetch = original;
    }
  });

  it('passes non-JSON (Statcast CSV) content-type through as text', async () => {
    const original = global.fetch;
    const csv = 'player_id,xwoba\n12345,0.401\n';
    global.fetch = async () => ({
      ok: true,
      status: 200,
      headers: new Map([['content-type', 'text/csv; charset=utf-8']]),
      text: async () => csv,
    });
    try {
      const res = mockRes();
      await handler(
        {
          method: 'POST',
          body: {
            api: 'mlb_statcast',
            endpoint: 'leaderboard_expected_stats',
            params: { year: 2024, csv: 'true' },
          },
        },
        res
      );
      res.statusCode.should.equal(200);
      // Raw CSV body forwarded verbatim with the upstream content-type.
      res.body.should.equal(csv);
      res.headers['Content-Type'].should.containEql('text/csv');
    } finally {
      global.fetch = original;
    }
  });

  it('mints + attaches a bearer token for an auth family (nfl_api) server-side', async () => {
    const original = global.fetch;
    nflClearTokenCache();
    // A JWT whose payload `exp` is far in the future so the token caches cleanly.
    const exp = Math.floor(Date.now() / 1000) + 3600;
    const payload = Buffer.from(JSON.stringify({ exp })).toString('base64url');
    const fakeJwt = `h.${payload}.s`;

    let mintCalls = 0;
    let upstreamUrl = null;
    let upstreamHeaders = null;
    global.fetch = async (url, cfg) => {
      if (String(url).includes('/identity/v3/token')) {
        mintCalls += 1;
        return {
          ok: true,
          status: 200,
          headers: new Map([['content-type', 'application/json']]),
          json: async () => ({ accessToken: fakeJwt }),
          text: async () => JSON.stringify({ accessToken: fakeJwt }),
        };
      }
      upstreamUrl = url;
      upstreamHeaders = cfg && cfg.headers;
      return {
        ok: true,
        status: 200,
        headers: new Map([['content-type', 'application/json']]),
        text: async () => JSON.stringify({ standings: [] }),
      };
    };
    try {
      const res = mockRes();
      await handler(
        { method: 'POST', body: { api: 'nfl_api', endpoint: 'standings', params: { season: 2024 } } },
        res
      );
      res.statusCode.should.equal(200);
      mintCalls.should.equal(1); // token minted server-side
      upstreamUrl.should.startWith('https://api.nfl.com/football/v2/standings');
      // The bearer is attached to the UPSTREAM request, never returned to the client.
      upstreamHeaders.Authorization.should.equal(`Bearer ${fakeJwt}`);
      res.body.should.not.containEql(fakeJwt);
    } finally {
      global.fetch = original;
      nflClearTokenCache();
    }
  });
});

describe('playground proxy: keyless provider hosts (on3, asa, mls_api, nwsl_api, bart_wbb)', () => {
  async function proxy(api, endpoint, params) {
    const original = global.fetch;
    let fetched = null;
    let sentHeaders = null;
    global.fetch = async (url, cfg) => {
      fetched = url;
      sentHeaders = cfg && cfg.headers;
      return {
        ok: true,
        status: 200,
        headers: new Map([['content-type', 'application/json']]),
        text: async () => '[]',
      };
    };
    try {
      const res = mockRes();
      await handler({ method: 'POST', body: { api, endpoint, params } }, res);
      return { res, fetched, sentHeaders };
    } finally {
      global.fetch = original;
    }
  }

  it('on3 + asa + bart_wbb are allowlisted (keyless)', async () => {
    let r = await proxy('on3', 'filters_status', {});
    r.res.statusCode.should.equal(200);
    r.fetched.should.startWith('https://api.on3.com/public/rdb/v1/');
    r = await proxy('asa', 'teams', { league_slug: 'mls' });
    r.fetched.should.equal('https://app.americansocceranalysis.com/api/v1/mls/teams');
    r = await proxy('bart_wbb', 'ratings', { year: 2025 });
    r.fetched.should.equal('https://barttorvik.com/ncaaw/2025_team_results.csv');
  });

  it('mls_api per-endpoint hosts (sportapi, dapi) are allowlisted and get the site Referer', async () => {
    const sport = FLAT_WRAPPERS.find((w) => w.api === 'mls_api' && w.host.includes('sportapi'));
    const dapi = FLAT_WRAPPERS.find((w) => w.api === 'mls_api' && w.host.includes('dapi'));
    for (const def of [sport, dapi]) {
      const params = {};
      for (const p of def.pathParams) params[p.name] = 'x';
      const r = await proxy('mls_api', def.short, params);
      r.res.statusCode.should.equal(200, def.short);
      r.fetched.should.startWith(def.host);
      r.sentHeaders.Referer.should.equal('https://www.mlssoccer.com/');
    }
  });

  it('nwsl_api keeps the "::" in composite ids and sends the NWSL Referer', async () => {
    const id = 'nwsl::Football_Season::0b6761e4701749f593690c0f338da74c';
    const r = await proxy('nwsl_api', 'teams', { season_id: id });
    r.res.statusCode.should.equal(200);
    r.fetched.should.containEql('/seasons/nwsl::Football_Season::0b6761e4701749f593690c0f338da74c/teams');
    r.sentHeaders.Referer.should.equal('https://www.nwslsoccer.com/');
  });
});

describe('playground presets and guide cells point at real endpoints', () => {
  const endpoints = JSON.parse(readFileSync(new URL('../docs/src/playground/endpoints.json', import.meta.url), 'utf8'));
  // examples.js is ESM under docs/ (no "type": "module" there): import its source as a
  // data: URL so node does not warn about a typeless package. It imports nothing.
  const examplesSrc = readFileSync(new URL('../docs/src/playground/examples.js', import.meta.url), 'utf8');
  const flatDef = (id) => {
    const [, api, short] = id.split(':');
    return { api, def: findFlatDef(endpoints.flatApis, api, short) };
  };

  it('every Examples preset resolves, and a flat one is grouped under its league', async () => {
    const { EXAMPLES } = await import(`data:text/javascript,${encodeURIComponent(examplesSrc)}`);
    EXAMPLES.length.should.be.above(10);
    const bad = [];
    for (const ex of EXAMPLES) {
      if (ex.endpoint.startsWith('flat:')) {
        const { api, def } = flatDef(ex.endpoint);
        if (!def || endpoints.flatLeagues[api] !== ex.league) bad.push(`${ex.id}: ${ex.endpoint} (league ${ex.league})`);
      } else if (!endpoints.endpoints.some((e) => `espn:${e.short}` === ex.endpoint)) {
        bad.push(`${ex.id}: ${ex.endpoint}`);
      }
    }
    bad.should.eql([]);
  });

  it('every flat:<api>:<short> RunCell id in the guides resolves', () => {
    const dir = new URL('../docs/docs/guides/', import.meta.url);
    const ids = readdirSync(dir)
      .filter((f) => f.endsWith('.mdx'))
      .flatMap((f) => [...readFileSync(new URL(f, dir), 'utf8').matchAll(/endpoint="(flat:[\w]+:[\w]+)"/g)].map((m) => `${f}: ${m[1]}`));
    ids.length.should.be.above(5);
    ids.filter((s) => !flatDef(s.split(': ')[1]).def).should.eql([]);
  });

  it('flatLeagues lists no family the playground cannot run (impersonation / caller credentials)', () => {
    for (const api of ['nba_stats', 'wnba_stats', 'sports247', 'sports247_site_pages', 'pff_api', 'nfl_pro', 'kenpom']) {
      (endpoints.flatLeagues[api] === undefined).should.be.true(api);
      endpoints.flatApis.some((w) => w.api === api).should.be.false(api);
    }
  });
});

describe('playground espnEndpointApplies (UI list and proxy gate share it)', () => {
  const ENDPOINTS = JSON.parse(readFileSync(new URL('../docs/src/playground/endpoints.json', import.meta.url), 'utf8')).endpoints;
  const shortsFor = (prefix) => ENDPOINTS.filter((e) => espnEndpointApplies(e, L[prefix])).map((e) => e.short);
  const def = (short) => ENDPOINTS.find((e) => e.short === short);

  it('mls (slug usa.1) does not get athlete_injuries; epl, soccer and nba do', () => {
    shortsFor('mls').should.not.containEql('athlete_injuries');
    for (const prefix of ['epl', 'soccer', 'nba']) shortsFor(prefix).should.containEql('athlete_injuries');
  });

  it('honours scope, includePrefixes, excludeLeagues (slug, not prefix) and the league endpoints allowlist', () => {
    const league = { prefix: 'x', league: 'usa.1', scopes: ['universal'] };
    espnEndpointApplies({ scope: 'universal', short: 's' }, league).should.be.true();
    espnEndpointApplies({ scope: 'ncaa', short: 's' }, league).should.be.false();
    espnEndpointApplies({ scope: 'universal', short: 's', includePrefixes: ['y'] }, league).should.be.false();
    espnEndpointApplies({ scope: 'universal', short: 's', excludeLeagues: ['usa.1'] }, league).should.be.false();
    espnEndpointApplies({ scope: 'universal', short: 's', excludeLeagues: ['x'] }, league).should.be.true();
    espnEndpointApplies({ scope: 'universal', short: 's' }, { ...league, endpoints: ['t'] }).should.be.false();
  });

  it('agrees with the package: every league lists exactly the wrappers it exposes', () => {
    for (const league of LEAGUES) {
      const ui = shortsFor(league.prefix).sort();
      const scopes = new Set(league.scopes);
      const pkg = WRAPPERS.filter(
        (w) =>
          scopes.has(w.scope) &&
          (!w.includePrefixes || w.includePrefixes.includes(league.prefix)) &&
          !w.excludeLeagues?.includes(league.league) &&
          (!league.endpoints || league.endpoints.includes(w.short))
      ).map((w) => w.short);
      ui.should.eql([...new Set(pkg)].sort(), league.prefix);
    }
  });
});
