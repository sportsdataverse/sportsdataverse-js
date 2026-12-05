import should from 'should';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import sdv, { FLAT_WRAPPERS, configure, resetConfig, kenpomClearSessionCache } from '../dist/index.js';
import { WRITTEN_FLAT } from '../dist/generated/flat/index.js';
import { resolveFlat } from '../dist/core/flat.js';
import { _timer } from '../dist/core/request.js';
import { nflProClearTokenCache } from '../dist/core/nfl_pro_runtime.js';
import { buildHockeytechUrl } from '../dist/core/hockeytech_runtime.js';
import { _impitLoader } from '../dist/core/transport.js';
import { captureWarnings } from './helpers/warnings.mjs';

// Every generated flat-API (non-ESPN) wrapper, CALLED (no network), with its endpoint's sdv-py `example_args`
// (or, where the YAML has none, its required path params). flat-contract.test.js checks the wrapper table through
// resolveFlat(def, ...); this calls the exported functions of src/generated/flat/<api>.ts through a stub transport
// (installed for every family by name, so a family's own default transport, e.g. stats.nba.com's TLS
// impersonation, never runs), and checks the request each one sends against the endpoint YAML itself:
//   - the URL is the YAML host + path with the path params substituted (an absent optional one dropped, a
//     `now_variant` taken when its toggle is absent), and equals resolveFlat's;
//   - the query holds every argument passed under its YAML `query_key`, every other `extra_params` default
//     (a `null` / `""` default is never sent: src/core/flat.ts `lookup`), and the endpoint's `fixed_params`,
//     and nothing else, and equals resolveFlat's;
//   - the request on the wire is resolveFlat's URL + query, or, for a family whose getter rebuilds the request
//     (WIRE below), what that family's exported request builder makes of resolveFlat's query.
// Data-driven: a new endpoint in tools/codegen/endpoints/*.yaml is called here with no edit.
// A param with a `transform` (format_nhl_season, bool_str) is checked against resolveFlat only (the transform
// tests own its value). Auth flows (nfl_api token, KenPom login, NFL Pro token) run against the stub with dummy
// credentials; the wrapper's own request is the one to its own URL. What a family's getter does with the stub
// payload afterwards is the parser tests' job, so an error after the request is recorded, not failed.

const ENDPOINTS = fileURLToPath(new URL('../tools/codegen/endpoints/', import.meta.url));
const toCamel = (s) => s.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());

// api -> { host, endpoints: Map(short -> YAML endpoint) }, from every flat family YAML
const SPEC = new Map();
for (const file of readdirSync(ENDPOINTS)) {
  if (!file.endsWith('.yaml')) continue;
  const doc = parse(readFileSync(`${ENDPOINTS}${file}`, 'utf8'));
  if (!doc?.api || !Array.isArray(doc.endpoints)) continue;
  SPEC.set(doc.api, { host: doc.host, endpoints: new Map(doc.endpoints.map((e) => [e.short, e])) });
}
const specOf = (def) => SPEC.get(def.api)?.endpoints.get(def.short);

// Families whose getter rebuilds the request from resolveFlat's query. HockeyTech consumes `league` and injects
// the league's key / client_code / site_id / lang (src/core/hockeytech_runtime.ts buildHockeytechUrl); the
// stats.nba.com / stats.wnba.com getter zero-pads `GameID` to 10 (src/core/nba_stats_runtime.ts nbaStatsGet).
// The HockeyTech expectation runs through the getter's own builder, so the PWHL wire request is also pinned to
// HOCKEYTECH_PWHL below, independently of it; the builder's own output is covered by test/parsers/hockeytech.test.js.
const nbaStatsWire = (want) => {
  const query = stringify(want.query);
  if ('GameID' in query) query.GameID = query.GameID.padStart(10, '0');
  return { url: want.url, query };
};
const WIRE = {
  nba_stats: nbaStatsWire,
  wnba_stats: nbaStatsWire,
  hockeytech: (want) => {
    const u = new URL(buildHockeytechUrl(want.query));
    return { url: `${u.origin}${u.pathname}`, query: Object.fromEntries(u.searchParams) };
  },
};

// Independent of buildHockeytechUrl: where a PWHL request must go and what it must carry.
const HOCKEYTECH_PWHL = { base: 'https://lscluster.hockeytech.com/feed/index.php', client_code: 'pwhl' };

// Arguments a family needs that no example carries: HockeyTech resolves its host and key from `league`.
const FAMILY_ARGS = { hockeytech: { league: 'pwhl' } };
const argsFor = (def, ep) => {
  const params = { ...(FAMILY_ARGS[def.api] ?? {}), ...(ep.example_args ?? {}) };
  for (const p of ep.path_params ?? []) {
    if (params[p.name] === undefined && p.required !== false && p.default === undefined) {
      params[p.name] = p.transform === 'format_nhl_season' ? 2025 : 12345;
    }
  }
  return params;
};

// src/core/flat.ts `lookup`: a param by its snake_case name or camelCase alias; `null` and `""` are missing.
const given = (v) => (v === undefined || v === null || v === '' ? undefined : v);
const lookup = (params, name) => given(params[name]) ?? given(params[toCamel(name)]);

/** The request the endpoint YAML describes for `params` (transformed params: undefined = not checked here). */
function specRequest(def, ep, params) {
  const host = ep.host ?? SPEC.get(def.api).host;
  const pathParams = new Map((ep.path_params ?? []).map((p) => [p.name, p]));
  const toggle = ep.now_toggle ?? ep.path_params?.[0]?.name;
  const path = ep.now_variant && params[toggle] === undefined ? ep.now_variant : ep.path;
  let checkable = true;
  const url = path.replace(/\{(\w+)\}/g, (_m, name) => {
    const p = pathParams.get(name);
    if (p?.transform) checkable = false;
    const v = lookup(params, name) ?? p?.default;
    return v === undefined || v === null ? '' : String(v);
  });
  // fixed_params first, so a caller param of the same name wins (src/core/flat.ts cleanQuery)
  const query = {};
  for (const [k, v] of Object.entries(ep.fixed_params ?? {})) query[k] = String(lookup(params, k) ?? v);
  for (const p of ep.extra_params ?? []) {
    const key = p.query_key ?? p.name;
    if (p.transform) {
      query[key] = undefined; // the transform tests own this value
      continue;
    }
    const v = lookup(params, p.name) ?? p.default;
    if (v !== undefined && v !== null && v !== '') query[key] = String(v);
  }
  return { url: checkable ? `${host}${url}` : undefined, query };
}

const stringify = (q) => Object.fromEntries(Object.entries(q ?? {}).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)]));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
// An NFL Pro token the runtime accepts offline: unexpired, with an active NFL_PLUS plan.
const NFL_PRO_TOKEN = `${b64({ alg: 'none' })}.${b64({ exp: Math.floor(Date.now() / 1000) + 3600, plans: [{ plan: 'NFL_PLUS_PREMIUM', status: 'ACTIVE' }] })}.x`;
const CREDENTIALS = { PFF_API_KEY: 'test-pff-key', KENPOM_EMAIL: 'test@example.com', KENPOM_PW: 'test-pw', NFLPRO_TOKEN: NFL_PRO_TOKEN };
const ENV = [...Object.keys(CREDENTIALS), 'SDV_PFF_API_KEY', 'KENPOM_PASSWORD', 'KP_USER', 'KP_PW', 'SDV_KENPOM_EMAIL', 'SDV_KENPOM_PW', 'NFLPRO_EMAIL', 'NFLPRO_PW', 'ODDS_API_KEY'];

/** A stub answer: the token / login pages the auth flows read, a JSON body for everything else. */
function answer(req) {
  const json = (data) => ({ status: 200, headers: { 'content-type': 'application/json' }, data, url: req.url });
  if (/\/identity\/v3\/token/.test(req.url)) return json({ accessToken: 'test-access-token', expiresIn: 3600 });
  if (/kenpom\.com/.test(req.url)) return { status: 200, headers: { 'content-type': 'text/html', 'set-cookie': 'PHPSESSID=test' }, data: '<html><body><table></table></body></html>', url: req.url };
  return json({ resultSets: [{ name: 'Stub', headers: ['A'], rowSet: [[1]] }], data: [], items: [] });
}

describe('every generated flat-API wrapper, called through a stub transport', function () {
  this.timeout(60000);
  let requests = [];
  let savedEnv;
  let realSleep;
  let realImpit;
  before(() => {
    savedEnv = Object.fromEntries(ENV.map((k) => [k, process.env[k]]));
    for (const k of ENV) delete process.env[k];
    Object.assign(process.env, CREDENTIALS);
    kenpomClearSessionCache();
    nflProClearTokenCache();
    realSleep = _timer.sleep;
    _timer.sleep = async () => {};
    // a default impit transport registered under a name the stub does not cover must fail, not reach the network
    realImpit = _impitLoader.load;
    _impitLoader.load = () => Promise.reject(new Error('network in offline test'));
    const stub = async (req) => (requests.push(req), answer(req));
    const families = new Set([...FLAT_WRAPPERS.map((w) => w.api), ...SPEC.keys()]);
    configure({ retries: 0, transport: Object.fromEntries([['default', stub], ...[...families].map((f) => [f, stub])]) });
  });
  after(() => {
    resetConfig();
    _timer.sleep = realSleep;
    _impitLoader.load = realImpit;
    for (const [k, v] of Object.entries(savedEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    kenpomClearSessionCache();
    nflProClearTokenCache();
  });

  it('every flat wrapper has an endpoint in the YAML and a generated export', () => {
    FLAT_WRAPPERS.length.should.be.above(1000);
    for (const def of FLAT_WRAPPERS) {
      should.exist(specOf(def), `${def.api}.${def.short}: no endpoint in tools/codegen/endpoints`);
      (typeof WRITTEN_FLAT[def.api]?.[toCamel(def.publicName ?? `${def.api}_${def.short}`)]).should.equal('function', `${def.api}.${def.short}`);
    }
    // and the reverse: every non-ESPN YAML endpoint has a wrapper
    const yamlEndpoints = [...SPEC].filter(([api]) => !api.startsWith('espn_')).reduce((n, [, s]) => n + s.endpoints.size, 0);
    FLAT_WRAPPERS.length.should.equal(yamlEndpoints);
  });

  const byApi = new Map();
  for (const def of FLAT_WRAPPERS) (byApi.get(def.api) ?? byApi.set(def.api, []).get(def.api)).push(def);
  // the sdv namespace each family merges onto (found by function identity, not a copied table)
  const surfaceOf = (fn) => Object.keys(sdv).find((ns) => sdv[ns] && typeof sdv[ns] === 'object' && Object.values(sdv[ns]).includes(fn));

  for (const [api, defs] of byApi) {
    it(`${api}: ${defs.length} wrappers request the URL and query their endpoint YAML describes`, async () => {
      const failures = [];
      await captureWarnings(async () => {
        // a deprecated endpoint (YAML `deprecated:`) warns before it fetches; that is checked in naming.test.js
        for (const def of defs) {
          const ep = specOf(def);
          const name = def.publicName ?? `${def.api}_${def.short}`;
          const fn = WRITTEN_FLAT[api][toCamel(name)];
          should.exist(surfaceOf(fn), `${name}: not on any sdv namespace`);
          WRITTEN_FLAT[api][name].should.equal(fn, `${name}: snake and camel differ`);
          const params = argsFor(def, ep);
          const want = resolveFlat(def, structuredClone(params));
          const spec = specRequest(def, ep, params);
          if (spec.url !== undefined && want.url !== spec.url) failures.push(`${name}: resolveFlat url ${want.url} != YAML ${spec.url}`);
          const resolved = stringify(want.query);
          for (const [k, v] of Object.entries(spec.query)) {
            if (v !== undefined && resolved[k] !== v) failures.push(`${name}: resolveFlat query ${k}=${resolved[k]} (YAML ${v})`);
          }
          const extra = Object.keys(resolved).filter((k) => !(k in spec.query));
          if (extra.length) failures.push(`${name}: resolveFlat query keys the YAML does not declare: ${extra.join(', ')}`);
          const wire = WIRE[api] ? WIRE[api](want) : { url: want.url, query: resolved };
          requests = [];
          let error;
          try {
            await fn(structuredClone(params));
          } catch (err) {
            error = err;
          }
          const own = requests.filter((r) => r.url === wire.url);
          if (!own.length) {
            failures.push(`${name}: no request to ${wire.url} (sent ${requests.map((r) => r.url).join(', ') || 'nothing'})${error ? `; threw ${error.message}` : ''}`);
            continue;
          }
          const got = stringify(own[own.length - 1].params ?? own[own.length - 1].query);
          if (api === 'hockeytech' && (!own[own.length - 1].url.startsWith(HOCKEYTECH_PWHL.base) || got.client_code !== HOCKEYTECH_PWHL.client_code)) {
            failures.push(`${name}: HockeyTech request ${own[own.length - 1].url} client_code=${got.client_code}, want ${HOCKEYTECH_PWHL.base} client_code=${HOCKEYTECH_PWHL.client_code}`);
          }
          if (JSON.stringify(Object.entries(got).sort()) !== JSON.stringify(Object.entries(wire.query).sort())) {
            failures.push(`${name}: sent query ${JSON.stringify(got)} != expected ${JSON.stringify(wire.query)}`);
          }
        }
      });
      failures.should.eql([], failures.slice(0, 10).join('\n'));
    });
  }
});
