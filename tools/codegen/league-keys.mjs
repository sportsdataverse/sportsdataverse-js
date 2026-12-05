// ESPN endpoint league-key validation (sdv-py tools/codegen/spec.py `validate_league_keys`).
// A typo in any of these would otherwise silently drop (or keep) the endpoint, its example
// or its default for the league it was meant for:
//   - `include_prefixes`, `league_example_args` and `league_defaults` keys are league PREFIXES
//     of leagues.yaml;
//   - `exclude_leagues` entries are ESPN league SLUGS (`LeagueConfig.league`: `usa.1`, `cfl`);
//   - a `league_defaults[prefix]` key names a query param of the endpoint.

/**
 * Throws when an ESPN endpoint names an unknown league key or query param.
 *
 * @param {Array<{api?: string, family?: string, short: string, includePrefixes?: string[], excludeLeagues?: string[], leagueExampleArgs?: object, leagueDefaults?: object, queryParams?: Array<{name: string}>}>} endpoints
 * @param {Array<{prefix: string, league: string}>} leagues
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
    const params = new Set((ep.queryParams ?? []).map((p) => p.name));
    for (const [prefix, values] of Object.entries(leagueDefaults)) {
      const badParams = Object.keys(values ?? {}).filter((k) => !params.has(k));
      if (badParams.length) {
        throw new Error(`${where}: league_defaults[${prefix}] names unknown query param(s) ${JSON.stringify(badParams.sort())}`);
      }
    }
  }
}
