import { WRAPPER_TABLES, callWrapper, espnPublicName, toCamel } from "../core/espn.js";
import { aliasesFor, withDeprecatedAliases } from "../core/deprecation.js";
import { ESPN_DEPRECATED_ALIASES } from "../generated/aliases.js";
import type { LeagueConfig, WrapperFn } from "../core/types.js";

/**
 * Build a league's cross-league ESPN surface: for each wrapper in the league's
 * scopes, expose it under BOTH names, resolving to the same function:
 *   - `espnNbaScoreboard(params)` — camelCase, the idiomatic JS canonical name
 *   - `espn_nba_scoreboard(params)` — snake_case alias, for parity with the
 *     `sportsdataverse-py` / R packages.
 * Names are sdv-py's (v4); every pre-v4 name a rename replaced is registered as
 * a deprecated alias (src/core/deprecation.ts). The JS analogue of sdv-py's
 * `make_league_module`.
 */
export function makeLeagueModule(
  cfg: LeagueConfig
): Record<string, WrapperFn> {
  const mod: Record<string, WrapperFn> = {};
  for (const scope of cfg.scopes) {
    for (const def of WRAPPER_TABLES[scope] ?? []) {
      if (def.includePrefixes && !def.includePrefixes.includes(cfg.prefix)) continue;
      if (def.excludeLeagues?.includes(cfg.league)) continue;
      if (cfg.endpoints && !cfg.endpoints.includes(def.short)) continue;
      const snake = espnPublicName(cfg, def);
      const fn: WrapperFn = (params = {}) => callWrapper(def, cfg, params);
      mod[snake] = fn; // py/R-parity alias
      mod[toCamel(snake)] = fn; // espnNbaScoreboard — idiomatic JS canonical
    }
  }
  return withDeprecatedAliases(mod, aliasesFor(mod, ESPN_DEPRECATED_ALIASES[cfg.prefix]));
}
