// Dependency-free port of the package's request resolver (src/core/espn.ts),
// driven by the generated endpoints.json so it can never drift from the real
// wrappers. Imported by BOTH the browser playground component and the
// /api/run serverless proxy. Pure ESM, no dependencies.
//
// The only deliberate deviation from the package: empty-string param values are
// treated as "not provided" (the playground's text inputs yield "" when blank).

// Param transforms — a dependency-free copy of src/core/transforms.ts (exact
// ports of the sdv-py functions the vendored YAML names in `transform:`).
// test/transforms.test.js checks this copy against the package's.
function pyTruthy(v) {
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string' || Array.isArray(v)) return v.length > 0;
  if (v !== null && typeof v === 'object') return Object.keys(v).length > 0;
  return Boolean(v);
}
export const TRANSFORMS = {
  bool_str: (v, _def, param = 'value') => {
    if (v === null || v === undefined) return v;
    if (typeof v === 'string') {
      const t = v.trim().toLowerCase();
      if (t === 'true' || t === '1') return 'true';
      if (t === 'false' || t === '0') return 'false';
      throw new Error(`${param} must be a bool or one of 'true'/'false'/'1'/'0'; got ${JSON.stringify(v)}`);
    }
    return pyTruthy(v) ? 'true' : 'false';
  },
  _bool_str: (v) => (v === null || v === undefined ? v : String(v).toLowerCase()),
  format_nhl_season: (season) => {
    if (season === null || season === undefined) return season;
    const s = String(season);
    if (s.length === 8 && /^\d+$/.test(s)) return s;
    if (s.length === 4 && /^\d+$/.test(s)) return `${Number(s) - 1}${s}`;
    throw new Error(`Unrecognized NHL season ${JSON.stringify(season)}`);
  },
  season_latest_with_data: (season, def) => {
    if (season !== null && season !== undefined) return season;
    return new DefaultSeason(latestSeason(def?.api === 'wnba_stats' ? '10' : '00'));
  },
};
// sdv-py nba_stats_runtime `_FIRST_ROWS` / `_latest_season` / `_DefaultSeason` (see
// src/core/transforms.ts): the latest season with rows on `today`, per league/endpoint/SeasonType.
const FIRST_ROWS = new Map([
  ['00', [11, 0]], ['20', [1, 1]], ['15', [8, 0]], ['10', [6, 0]], ['draftcombine', [6, 0]],
  ['00 drafthistory', [7, 0]], ['10 drafthistory', [5, 0]],
  ['00 playoffs', [5, 1]], ['20 playoffs', [5, 1]], ['10 playoffs', [10, 0]],
  ['00 allstar', [3, 1]], ['10 allstar', [8, 0]],
  ['playernextngames', [8, 0]], ['10 playernextngames', [1, 0]],
]);
export function latestSeason(leagueId = '00', endpoint = '', today = new Date(), seasonType) {
  if (endpoint === 'commonplayoffseries' || seasonType === 'Playoffs' || seasonType === 'PlayIn') endpoint = 'playoffs';
  else if (seasonType === 'All Star') endpoint = 'allstar';
  else if (endpoint.startsWith('draftcombine')) endpoint = 'draftcombine';
  const [month, lag] =
    FIRST_ROWS.get(`${leagueId} ${endpoint}`) ?? FIRST_ROWS.get(endpoint) ?? FIRST_ROWS.get(leagueId) ?? FIRST_ROWS.get('00');
  const start = today.getFullYear() - lag - (today.getMonth() + 1 < month ? 1 : 0);
  return leagueId === '10' || endpoint === 'drafthistory' ? String(start) : `${start}-${String(start + 1).slice(2)}`;
}
class DefaultSeason extends String {}
function redateDefaultSeasons(def, query) {
  for (const key of ['Season', 'SeasonYear']) {
    if (!(query[key] instanceof DefaultSeason)) continue;
    const league = String(query.LeagueID || ((def.host || '').includes('wnba') ? '10' : '00'));
    const endpoint = (def.path || '').replace(/\/+$/, '').split('/').pop() || '';
    query[key] = latestSeason(league, endpoint, new Date(), query.SeasonType);
  }
}
function applyTransform(name, value, def) {
  if (!name) return value;
  if (!TRANSFORMS[name]) throw new Error(`unknown param transform "${name}"`);
  return TRANSFORMS[name](value, def);
}

/** snake_case -> camelCase (e.g. `event_id` -> `eventId`). */
function toCamel(s) {
  return s.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());
}

/** Look a param up by snake_case name OR a camelCase alias. */
function lookup(params, name) {
  if (params[name] !== undefined && params[name] !== null && params[name] !== '') {
    return params[name];
  }
  const camel = toCamel(name);
  if (camel !== name && params[camel] !== undefined && params[camel] !== null && params[camel] !== '') {
    return params[camel];
  }
  return undefined;
}

/** Build the `?key=value` query from the wrapper's queryParams (+ defaults). */
function cleanQuery(def, league, params) {
  const out = {};
  // Constant params first (the CDN's xhr=1); a caller param of the same name wins.
  for (const [k, v] of Object.entries(def.fixedParams || {})) out[k] = lookup(params, k) ?? v;
  // sdv-py league_query (golf leaderboard): the league slug as a query param.
  if (def.leagueQuery) out[def.leagueQuery] = (league.leagueParam ? lookup(params, 'league') : undefined) ?? league.league;
  const leagueDefaults = def.leagueDefaults?.[league.prefix];
  for (const qp of def.queryParams || []) {
    // caller's value, else this league's default (sdv-py league_defaults REPLACES the param default), else the param's own default.
    // For a league-defaulted param an explicit `null` sends nothing (sdv-py `groups=None`) and `''` counts as omitted;
    // so does `null` for a `nullOmits` param (some other league defaults it: sdv-py `active=None`).
    // `undefined` is "omitted". Any other param keeps the old fallback (null -> its own default).
    const given = lookup(params, qp.name);
    const leagueDefault = leagueDefaults?.[qp.name];
    const optOut = (leagueDefault !== undefined || qp.nullOmits) && (params[qp.name] === null || params[toCamel(qp.name)] === null);
    const own = leagueDefault !== undefined && given === '' ? undefined : given;
    const v = applyTransform(qp.transform, own ?? (optOut ? undefined : leagueDefault === undefined ? qp.default : leagueDefault), undefined, qp.name);
    if (v !== undefined && v !== null && v !== '') out[qp.queryKey] = v;
  }
  // sdv-py league_defaults_when: fill a param the caller left out only when one of its `when` params is sent.
  const keyOf = (name) => def.queryParams.find((qp) => qp.name === name).queryKey;
  const sent = (name) => (out[keyOf(name)] ?? '') !== '';
  for (const [name, rule] of Object.entries(def.leagueDefaultsWhen?.[league.prefix] || {})) {
    if (!sent(name) && rule.when.some(sent)) out[keyOf(name)] = rule.value;
  }
  return out;
}

/** Substitute {sport}/{league}, optional [/{token}] segments, and required tokens. */
function buildPath(def, league, params) {
  const override = league.leagueParam ? lookup(params, 'league') : undefined;
  const leagueSlug = override != null ? override : league.league;
  const byName = new Map((def.pathParams || []).map((p) => [p.name, p]));
  const leagueDefaults = def.leagueDefaults?.[league.prefix];

  // caller's value, else nothing for an explicit `null` on a `nullOmits` param (its optional segment drops), else
  // `defaultFrom`, else this league's default (it REPLACES the param default), else the param's own (mirrors src/core/espn.ts).
  const raw = (name) => {
    const v = lookup(params, name);
    if (v !== undefined) return v;
    const pp = byName.get(name);
    if (pp && pp.nullOmits && (params[name] === null || params[toCamel(name)] === null)) return undefined;
    if (pp && pp.defaultFrom != null) {
      const from = lookup(params, pp.defaultFrom);
      if (from !== undefined) return from;
    }
    const leagueDefault = leagueDefaults?.[name];
    return leagueDefault === undefined ? pp?.default : leagueDefault;
  };
  const resolve = (name) => applyTransform(byName.get(name)?.transform, raw(name), undefined, name);

  let path = def.path
    .replace('{sport}', league.sport)
    .replace('{league}', leagueSlug);

  // Optional `[...]` segments: included only when every token inside resolves.
  path = path.replace(/\[([^\]]*)\]/g, (_m, inner) => {
    const tokens = [...inner.matchAll(/\{(\w+)\}/g)].map((t) => t[1]);
    const vals = tokens.map(resolve);
    if (vals.some((v) => v === undefined || v === null || v === '')) return '';
    let seg = inner;
    tokens.forEach((t, i) => {
      seg = seg.replace(`{${t}}`, String(vals[i]));
    });
    return seg;
  });

  // Remaining required tokens.
  path = path.replace(/\{(\w+)\}/g, (_m, name) => {
    const v = resolve(name);
    if (v === undefined || v === null || v === '') {
      const pp = byName.get(name);
      if (pp && pp.required === false) return '';
      const pub = (league.publicShorts && league.publicShorts[def.short]) || def.publicShort || def.short;
      throw new Error(`espn_${league.prefix}_${pub}: missing required path parameter "${name}"`);
    }
    return String(v);
  });

  return path;
}

/** Build { url, query } for a wrapper without fetching (mirrors resolveRequest). */
export function resolveRequest(def, league, params, hosts) {
  return {
    url: hosts[def.family] + buildPath(def, league, params),
    query: cleanQuery(def, league, params),
  };
}

/** Full absolute URL including the query string (what the proxy will fetch). */
export function resolveUrl(def, league, params, hosts) {
  const { url, query } = resolveRequest(def, league, params, hosts);
  const u = new URL(url);
  for (const [k, v] of Object.entries(query)) u.searchParams.set(k, String(v));
  return u.toString();
}

// ---------------------------------------------------------------------------
// Flat (non-ESPN) "flat API" resolver — dependency-free port of
// src/core/flat.ts (resolveFlat). Used by BOTH the browser playground and the
// /api/run proxy, exactly like resolveRequest above. There's no {sport}/{league}
// slug nesting and no optional [...] segments; the path is host-relative with
// bare {token} path params, and the host is absolute (the wrapper's own
// `def.host`, which carries any per-endpoint override, else `flatHosts[def.api]`).
// ---------------------------------------------------------------------------

const RANGE = ['season_start', 'season_end'];
const CAMEL_RANGE = ['seasonStart', 'seasonEnd'];
/** The names some Savant boards read for `year` / `type` (mirrors src/core/statcast_runtime.ts). */
export const SAVANT_QUERY_NAMES = {
  '/leaderboard/baserunning': { year: RANGE },
  '/leaderboard/baserunning-run-value': { year: RANGE },
  '/leaderboard/basestealing-run-value': { year: RANGE },
  '/leaderboard/catcher-blocking': { year: RANGE },
  '/leaderboard/catcher-throwing': { year: RANGE },
  '/leaderboard/pitch-tempo': { year: RANGE },
  '/leaderboard/pitcher-running-game': { year: RANGE },
  '/leaderboard/bat-tracking': { year: CAMEL_RANGE },
  '/leaderboard/bat-tracking/swing-path-attack-angle': { year: CAMEL_RANGE },
  '/leaderboard/catcher-framing': { year: CAMEL_RANGE },
  '/leaderboard/catcher-stance': { year: CAMEL_RANGE },
  '/leaderboard/fielding-run-value': { year: CAMEL_RANGE },
  '/leaderboard/bat-tracking/swing-timing-miss-distance': { year: ['season[]'] },
  '/leaderboard/pitch-timer-infractions': { year: ['season'] },
  '/leaderboard/pitcher-arm-angles': { year: ['season'] },
  '/leaderboard/home-runs': { type: ['player_type'] },
  '/leaderboard/statcast-year-to-year': { type: ['group'] },
  '/leaderboard/swing-take': { type: ['group'] },
};

/** Build the flat query map from `queryParams` (+ defaults), dropping empties. */
function cleanFlatQuery(def, params) {
  const out = {};
  for (const [k, v] of Object.entries(def.fixedParams || {})) out[k] = lookup(params, k) ?? v;
  for (const qp of def.queryParams || []) {
    const v = applyTransform(qp.transform, lookup(params, qp.name) ?? qp.default, def, qp.name);
    if (v !== undefined && v !== null && v !== '') out[qp.queryKey] = v;
  }
  redateDefaultSeasons(def, out);
  if (def.api === 'mlb_statcast') {
    for (const [ours, theirs] of Object.entries(SAVANT_QUERY_NAMES[def.path] || {})) {
      if (out[ours] === undefined) continue;
      for (const name of theirs) out[name] ??= out[ours];
      delete out[ours];
    }
  }
  return out;
}

/**
 * Build { url, query } for a flat wrapper without fetching (mirrors
 * src/core/flat.ts `resolveFlat`). The wrapper's own `def.host` wins (it carries
 * per-endpoint host overrides, e.g. Yahoo's editorial routes); `flatHosts` (the
 * generated per-family base-URL map, endpoints.json `flatHosts`) is the
 * fallback. A required `{token}` that can't be resolved throws.
 */
export function resolveFlat(def, params = {}, flatHosts = {}) {
  const host = def.host || (def.api && flatHosts[def.api]);
  if (!host) throw new Error(`${def.short}: flat wrapper missing host`);
  const byName = new Map((def.pathParams || []).map((p) => [p.name, p]));
  const useNow = def.nowVariant && def.nowToggle && lookup(params, def.nowToggle) === undefined;
  const path = (useNow ? def.nowVariant : def.path).replace(/\{(\w+)\}/g, (_m, name) => {
    const v = applyTransform(byName.get(name)?.transform, lookup(params, name) ?? byName.get(name)?.default, def, name);
    if (v === undefined || v === null || v === '') {
      const pp = byName.get(name);
      if (pp && pp.required === false) return '';
      const camel = toCamel(def.publicName || `${def.api || 'flat'}_${def.short}`);
      throw new Error(`${camel}: missing required path parameter "${name}"`);
    }
    return String(v);
  });
  return { url: `${host}${path}`, query: cleanFlatQuery(def, params) };
}

/**
 * The flat def for `api` + `short` (endpoints.json `flatApis`), also accepting a
 * pre-v4 short (`legacyShort`, e.g. CBS `boxscore` -> `game_boxscore`) so old
 * share links and proxy calls keep resolving. Undefined when neither matches.
 */
export function findFlatDef(flatApis, api, short) {
  return (
    flatApis.find((e) => e.api === api && e.short === short) ||
    flatApis.find((e) => e.api === api && e.legacyShort === short)
  );
}

/** Full absolute flat URL including the query string (what the proxy fetches). */
export function resolveFlatUrl(def, params, flatHosts) {
  const { url, query } = resolveFlat(def, params, flatHosts);
  const u = new URL(url);
  for (const [k, v] of Object.entries(query)) u.searchParams.set(k, String(v));
  return u.toString();
}
