// Endpoint `exclude_leagues` validation (sdv-py tools/codegen/spec.py `validate_league_keys`):
// an entry must be some league's ESPN slug (`LeagueConfig.league`: `usa.1`, `cfl`), not a prefix.
// A typo would otherwise silently keep the wrapper on the league it was meant to drop.

/** Throws when a wrapper's `excludeLeagues` names a string that is no league's slug. */
export function validateExcludeLeagues(wrappers, leagues) {
  const slugs = new Set(leagues.map((l) => l.league));
  for (const w of wrappers) {
    const bad = (w.excludeLeagues ?? []).filter((s) => !slugs.has(s));
    if (bad.length) {
      throw new Error(
        `${w.family}.${w.short}: exclude_leagues names unknown league slug(s) ${JSON.stringify(bad.sort())} (ESPN slugs such as usa.1, not prefixes)`
      );
    }
  }
}
