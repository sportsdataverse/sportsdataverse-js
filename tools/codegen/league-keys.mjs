// ESPN endpoint league-key validation (sdv-py tools/codegen/spec.py `validate_league_keys`).
// A typo in any of these would otherwise silently drop (or keep) the endpoint, its example
// or its default for the league it was meant for:
//   - `include_prefixes`, `league_example_args` and `league_defaults` keys are league PREFIXES
//     of leagues.yaml;
//   - `exclude_leagues` entries are ESPN league SLUGS (`LeagueConfig.league`: `usa.1`, `cfl`);
//   - a `league_defaults[prefix]` key names a query or path param of the endpoint. A required
//     path param takes none, and only a path param in an optional `[...]` segment takes `null`;
//   - a `league_defaults_when` rule can fire (sdv-py `_validate_defaults_when`).

/** Names of the path params inside an optional `[...]` segment of a path template. */
export function optionalSegmentParams(path) {
  return new Set(
    [...String(path ?? "").matchAll(/\[([^\]]*)\]/g)].flatMap(([, inner]) => [...inner.matchAll(/\{(\w+)\}/g)].map((t) => t[1]))
  );
}

const isMap = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Throws unless every `league_defaults_when` rule can fire: `{ league: { query param: { value, when: [other query params] } } }`
 * for a league the endpoint is emitted for, with a value of the param's type.
 */
function validateDefaultsWhen(ep, leagues, where) {
  if (ep.leagueDefaultsWhen === undefined) return;
  const at = `${where}: league_defaults_when`;
  if (!isMap(ep.leagueDefaultsWhen)) throw new Error(`${at} must map league prefixes to rules`);
  const types = new Map((ep.queryParams ?? []).map((p) => [p.name, p.type]));
  for (const [prefix, rules] of Object.entries(ep.leagueDefaultsWhen)) {
    // the conditions of src/core/espn.ts `leagueEmits`
    const emitted = leagues.some(
      (l) =>
        l.prefix === prefix &&
        l.scopes.includes(ep.scope) &&
        (!ep.includePrefixes?.length || ep.includePrefixes.includes(prefix)) &&
        !ep.excludeLeagues?.includes(l.league) &&
        (!l.endpoints || l.endpoints.includes(ep.short))
    );
    if (!emitted) throw new Error(`${at}[${prefix}]: the endpoint is not emitted for that league`);
    if (!isMap(rules) || !Object.keys(rules).length) {
      throw new Error(`${at}[${prefix}] must map query params to {value: ..., when: [params]}`);
    }
    for (const [name, rule] of Object.entries(rules)) {
      if (!types.has(name)) throw new Error(`${at}[${prefix}].${name} is not a query param of the endpoint`);
      if (!isMap(rule) || Object.keys(rule).sort().join() !== "value,when") {
        throw new Error(`${at}[${prefix}].${name} must be {value: ..., when: [params]}`);
      }
      const { value, when } = rule;
      const typed = types.get(name) === "int" ? Number.isInteger(value) : typeof value === "string" && value !== "";
      if (!typed) throw new Error(`${at}[${prefix}].${name} value must be of type ${types.get(name)}; got ${JSON.stringify(value)}`);
      if (!Array.isArray(when) || !when.length || when.some((w) => w === name || !types.has(w))) {
        throw new Error(`${at}[${prefix}].${name} when must list other query params; got ${JSON.stringify(when)}`);
      }
    }
  }
}

/**
 * Throws when an ESPN endpoint names an unknown league key or param, or gives a path param a league default it cannot take.
 *
 * @param {Array<{api?: string, family?: string, short: string, includePrefixes?: string[], excludeLeagues?: string[], leagueExampleArgs?: object, leagueDefaults?: object, leagueDefaultsWhen?: object, scope?: string, queryParams?: Array<{name: string, type?: string}>, path?: string, pathParams?: Array<{name: string, required?: boolean}>}>} endpoints
 * @param {Array<{prefix: string, league: string, scopes?: string[], endpoints?: string[]}>} leagues
 */
export function validateLeagueKeys(endpoints, leagues) {
  const known = new Set(leagues.map((l) => l.prefix));
  const slugs = new Set(leagues.map((l) => l.league));
  for (const ep of endpoints) {
    const where = `${ep.api ?? ep.family}.${ep.short}`;
    const leagueDefaults = ep.leagueDefaults ?? {};
    const badPrefixes = [
      ...new Set([...(ep.includePrefixes ?? []), ...Object.keys(ep.leagueExampleArgs ?? {}), ...Object.keys(leagueDefaults)]),
    ].filter((p) => !known.has(p));
    if (badPrefixes.length) {
      throw new Error(`${where}: unknown league prefix(es) ${JSON.stringify(badPrefixes.sort())}`);
    }
    const badSlugs = (ep.excludeLeagues ?? []).filter((s) => !slugs.has(s));
    if (badSlugs.length) {
      throw new Error(
        `${where}: exclude_leagues names unknown league slug(s) ${JSON.stringify(badSlugs.sort())} (ESPN slugs such as usa.1, not prefixes)`
      );
    }
    validateDefaultsWhen(ep, leagues, where);
    const params = new Set([...(ep.queryParams ?? []), ...(ep.pathParams ?? [])].map((p) => p.name));
    const optionalSegment = optionalSegmentParams(ep.path);
    for (const [prefix, values] of Object.entries(leagueDefaults)) {
      const badParams = Object.keys(values ?? {}).filter((k) => !params.has(k));
      if (badParams.length) {
        throw new Error(`${where}: league_defaults[${prefix}] names unknown param(s) ${JSON.stringify(badParams.sort())}`);
      }
      for (const pp of ep.pathParams ?? []) {
        if (!Object.hasOwn(values ?? {}, pp.name)) continue;
        if (pp.required !== false) {
          throw new Error(`${where}: league_defaults[${prefix}] sets required path param ${pp.name}`);
        }
        if (values[pp.name] === null && !optionalSegment.has(pp.name)) {
          throw new Error(
            `${where}: league_defaults[${prefix}] sets path param ${pp.name} to null, but only an optional segment may be left out`
          );
        }
      }
    }
  }
}
