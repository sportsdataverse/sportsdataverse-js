import { HOSTS, get } from "./client.js";
import type { LeagueConfig, Scope, WrapperDef } from "./types.js";
import { applyTransform } from "./transforms.js";
import { WRAPPERS } from "../generated/wrappers.js";
import { LEAGUES } from "../generated/leagues.js";
import { DEPRECATED_ENDPOINT_CODE, warnOnce } from "./deprecation.js";
import { ESPN_ENDPOINT_PARSERS, SECTIONED_ENDPOINTS, parserForEndpoint } from "../parsers/espn.js";

/** snake_case -> camelCase (e.g. `event_id` -> `eventId`, `espn_nba_scoreboard` -> `espnNbaScoreboard`). */
export function toCamel(s: string): string {
  return s.replace(/_([a-z0-9])/g, (_m, c: string) => c.toUpperCase());
}

/**
 * Look a param up by its canonical (snake_case) name OR a camelCase alias, so
 * callers can pass either `{ event_id }` or `{ eventId }`. With `blankIsOmitted`,
 * `''` counts as not given under either name.
 */
function lookup(params: Record<string, any>, name: string, blankIsOmitted = false): any {
  for (const key of [name, toCamel(name)]) {
    const v = params[key];
    if (v !== undefined && v !== null && !(blankIsOmitted && v === "")) return v;
  }
  return undefined;
}

/** Drop undefined/null query values so we don't send `?dates=undefined`. */
function cleanQuery(
  def: WrapperDef,
  cfg: LeagueConfig,
  params: Record<string, any>
): Record<string, any> | undefined {
  const out: Record<string, any> = {};
  // Constant params first (sdv-py renders them before the caller's), so a caller
  // param of the same name still overrides one.
  for (const [k, v] of Object.entries(def.fixedParams ?? {})) out[k] = lookup(params, k) ?? v;
  // sdv-py league_query: the league slug as a query param (a leagueParam league honours a `league` override).
  if (def.leagueQuery) out[def.leagueQuery] = (cfg.leagueParam ? lookup(params, "league") : undefined) ?? cfg.league;
  const leagueDefaults = def.leagueDefaults?.[cfg.prefix];
  const conditional = def.leagueDefaultsWhen?.[cfg.prefix];
  for (const qp of def.queryParams) {
    // caller's value, else this league's default (sdv-py league_defaults REPLACES the param default), else the param's own default.
    // For a league-defaulted param an explicit `null` sends nothing (sdv-py `groups=None`) and `''` counts as omitted;
    // so does `null` for a `nullOmits` param (some other league defaults it: sdv-py `active=None`).
    // `undefined` is "omitted". Any other param keeps the old fallback (null -> its own default).
    const leagueDefault = leagueDefaults?.[qp.name];
    const leagueDefaulted = leagueDefault !== undefined || qp.nullOmits === true;
    const optOut = leagueDefaulted && (params[qp.name] === null || params[toCamel(qp.name)] === null);
    const own = lookup(params, qp.name, leagueDefaulted || conditional?.[qp.name] !== undefined);
    const v = applyTransform(qp.transform, own ?? (optOut ? undefined : leagueDefault === undefined ? qp.default : leagueDefault), undefined, qp.name);
    if (v !== undefined && v !== null) out[qp.queryKey] = v;
  }
  // sdv-py league_defaults_when: fill a param the caller left out only when one of its `when` params is sent.
  // Codegen checks that a rule names real query params (tools/codegen/league-keys.mjs).
  const keyOf = (name: string) => def.queryParams.find((qp) => qp.name === name)!.queryKey;
  const sent = (name: string) => (out[keyOf(name)] ?? "") !== "";
  for (const [name, rule] of Object.entries(conditional ?? {})) {
    if (!sent(name) && rule.when.some(sent)) out[keyOf(name)] = rule.value;
  }
  return Object.keys(out).length ? out : undefined;
}

/**
 * Substitute the `{sport}`/`{league}` slugs, optional `[/{token}]` segments, and
 * required `{token}` path params into a path template.
 */
function buildPath(
  def: WrapperDef,
  cfg: LeagueConfig,
  params: Record<string, any>
): string {
  // Only league-parameterized leagues (soccer/cricket) honour a `league` override.
  const override = cfg.leagueParam ? lookup(params, "league") : undefined;
  const league = override != null ? override : cfg.league;
  const byName = new Map(def.pathParams.map((p) => [p.name, p]));
  const leagueDefaults = def.leagueDefaults?.[cfg.prefix];

  // Resolve a path token: explicit param -> an explicit `null` on a `nullOmits` param,
  // which drops its segment -> `defaultFrom` param -> this league's default (sdv-py
  // league_defaults REPLACES the param default) or `default` (each lookup accepts the
  // snake_case name or a camelCase alias), then the param's `transform`. As in
  // cleanQuery, `''` counts as omitted for a param some league defaults.
  const raw = (name: string): any => {
    const pp = byName.get(name);
    const leagueDefault = leagueDefaults?.[name];
    const v = lookup(params, name, leagueDefault !== undefined || pp?.nullOmits === true);
    if (v !== undefined) return v;
    if (pp?.nullOmits && (params[name] === null || params[toCamel(name)] === null)) return undefined;
    if (pp?.defaultFrom != null) {
      const from = lookup(params, pp.defaultFrom);
      if (from !== undefined) return from;
    }
    return leagueDefault === undefined ? pp?.default : leagueDefault;
  };
  const resolve = (name: string): any => applyTransform(byName.get(name)?.transform, raw(name), undefined, name);

  let path = def.path
    .replace("{sport}", cfg.sport)
    .replace("{league}", league);

  // Optional segments `[...]` (literals + tokens): include only when every
  // token inside resolves; otherwise drop the whole segment.
  path = path.replace(/\[([^\]]*)\]/g, (_m, inner: string) => {
    const tokens = [...inner.matchAll(/\{(\w+)\}/g)].map((t) => t[1]);
    const vals = tokens.map(resolve);
    if (vals.some((v) => v === undefined || v === null)) return "";
    let seg = inner;
    tokens.forEach((t, i) => {
      seg = seg.replace(`{${t}}`, String(vals[i]));
    });
    return seg;
  });

  // Remaining required tokens.
  path = path.replace(/\{(\w+)\}/g, (_m, name: string) => {
    const v = resolve(name);
    if (v === undefined || v === null) {
      if (byName.get(name)?.required === false) return "";
      throw new Error(
        `${toCamel(`espn_${cfg.prefix}_${cfg.publicShorts?.[def.short] ?? def.publicShort ?? def.short}`)}: missing required path parameter "${name}"`
      );
    }
    return String(v);
  });

  return path;
}

/**
 * Build the full request (URL + query) for a wrapper without fetching. Exported
 * so the param resolution (camelCase aliases, defaults, path substitution) is
 * unit-testable without network.
 */
export function resolveRequest(
  def: WrapperDef,
  cfg: LeagueConfig,
  params: Record<string, any> = {}
): { url: string; query?: Record<string, any> } {
  return {
    // ESPN defs always carry their family (codegen); only flat defs omit it.
    url: `${HOSTS[def.family!]}${buildPath(def, cfg, params)}`,
    query: cleanQuery(def, cfg, params),
  };
}

/**
 * A wrapper's v4 public snake_case name on a league: sdv-py's name
 * (`espn_nba_player_gamelog`, `espn_nba_player_stats_v3`). League-specific
 * overrides come from `cfg.publicShorts`, else from the generated league of the
 * same prefix.
 */
export function espnPublicName(cfg: LeagueConfig, def: WrapperDef): string {
  const overrides = cfg.publicShorts ?? LEAGUES.find((l) => l.prefix === cfg.prefix)?.publicShorts;
  // A written module's inlined def omits `publicShort`: take it from the wrapper table (shorts are unique there).
  const publicShort = def.publicShort ?? PUBLIC_SHORTS.get(def.short);
  return `espn_${cfg.prefix}_${overrides?.[def.short] ?? publicShort ?? def.short}`;
}

/** `short -> publicShort` of every wrapper-table def that has one. */
const PUBLIC_SHORTS: ReadonlyMap<string, string> = new Map(
  WRAPPERS.filter((w) => w.publicShort).map((w) => [w.short, w.publicShort!])
);

/** `short -> def` of every wrapper-table def (shorts are unique there). */
const BY_SHORT: ReadonlyMap<string, WrapperDef> = new Map(WRAPPERS.map((w) => [w.short, w]));

/**
 * True when league `cfg` gets a wrapper for `def` (sdv-py `League.emits`): the def's
 * scope is one of the league's, and its `includePrefixes`, its `excludeLeagues` and
 * the league's own `endpoints` allowlist all admit it.
 */
export function leagueEmits(cfg: LeagueConfig, def: WrapperDef): boolean {
  return (
    cfg.scopes.includes(def.scope) &&
    (!def.includePrefixes || def.includePrefixes.includes(cfg.prefix)) &&
    !def.excludeLeagues?.includes(cfg.league) &&
    (!cfg.endpoints || cfg.endpoints.includes(def.short))
  );
}

/**
 * Why a wrapper warns on league `cfg`, or `undefined` when it is current (sdv-py
 * `_deprecation`): the league's `deprecatedApis` reason for its family, then, for a
 * deprecated endpoint, "Use <replacement>() instead." and the endpoint's note. The
 * replacement is named as this league spells it, and only when the league emits it and
 * does not deprecate its family too. tools/codegen/see-also.mjs renders the same text
 * into the wrapper's `@deprecated` tag.
 */
export function deprecationReason(cfg: LeagueConfig, def: WrapperDef): string | undefined {
  const leagueNote = def.family ? cfg.deprecatedApis?.[def.family] : undefined;
  const ep = def.deprecation;
  if (!ep) return leagueNote;
  const target = ep.replacement ? BY_SHORT.get(ep.replacement) : undefined;
  let replacement = target && leagueEmits(cfg, target) ? espnPublicName(cfg, target) : undefined;
  const parts: string[] = leagueNote ? [leagueNote] : [];
  if (replacement && target?.family && cfg.deprecatedApis?.[target.family]) {
    if (!leagueNote) parts.push(`Its replacement ${replacement}() is deprecated for this league too, so there is none here.`);
    replacement = undefined;
  }
  if (replacement) parts.unshift(`Use ${replacement}() instead.`);
  if (ep.note) parts.push(ep.note);
  return parts.join(" ") || undefined;
}

/**
 * Resolve a wrapper for a league, fetch the raw ESPN JSON, and — only when the
 * caller passes `{ parsed: true }` AND a parser is registered for this endpoint's
 * `short` name — run the payload through that parser. Omitting `parsed` returns
 * the raw payload unchanged, so the dispatch is strictly additive (mirrors the
 * native flat wrappers + sdv-py's `return_parsed=True`).
 *
 * The `summary` dispatcher (and the CDN game pages, which run it) additionally
 * honours a `section` control param:
 * `{ parsed: true, section: "boxscore_team" }` returns just that sub-frame, while
 * `{ parsed: true }` alone returns the dict of all 21 summary sub-frames.
 * `parsed`/`section` are control params, not declared query params, so
 * `cleanQuery` already keeps them out of the request URL.
 */
export async function callWrapper(
  def: WrapperDef,
  cfg: LeagueConfig,
  params: Record<string, any> = {}
): Promise<any> {
  // sdv-py leagues.yaml `deprecated_apis` (this league deprecates every wrapper of the API)
  // and endpoint `deprecated:` (a dead route kept callable).
  const deprecated = deprecationReason(cfg, def);
  if (deprecated) {
    const name = espnPublicName(cfg, def);
    warnOnce(`endpoint:${name}`, `${name}() is deprecated: ${deprecated}`, {
      type: "DeprecationWarning",
      code: DEPRECATED_ENDPOINT_CODE,
    });
  }
  const { url, query } = resolveRequest(def, cfg, params);
  const raw = await get(url, { params: query, family: def.family! });
  if (!params.parsed) return raw;
  const parser = parserForEndpoint(def.short, cfg.sport);
  if (!parser) return raw;
  // sectioned only when the cross-league dispatcher runs (a sport override is a plain parser)
  if (SECTIONED_ENDPOINTS.has(def.short) && parser === ESPN_ENDPOINT_PARSERS[def.short]) {
    return (parser as (p: any, section?: string) => any)(raw, params.section);
  }
  return (parser as (p: any) => any)(raw);
}

/** All wrappers grouped by scope (built from the generated table). */
export const WRAPPER_TABLES: Record<Scope, WrapperDef[]> = WRAPPERS.reduce(
  (acc, w) => {
    (acc[w.scope] ??= []).push(w);
    return acc;
  },
  {
    universal: [],
    ncaa: [],
    football: [],
    mlb: [],
    golf: [],
    individual: [],
    mma: [],
    racing: [],
    tennis: [],
  } as Record<Scope, WrapperDef[]>
);

export { WRAPPERS };
