// The one predicate for "does this league get this ESPN endpoint" in the docs playground, shared by
// the UI (components/Playground) and the serverless proxy (api/run.mjs). It mirrors sdv-py
// `League.emits`: scope, the endpoint's `includePrefixes` (league prefixes), its `excludeLeagues`
// (ESPN league slugs, `league.league`), and the league's own `endpoints` allowlist.

/** True when `league` gets the endpoint `def` (an entry of endpoints.json `endpoints`). */
export function espnEndpointApplies(def, league) {
  return (
    league.scopes.includes(def.scope) &&
    (!def.includePrefixes || def.includePrefixes.includes(league.prefix)) &&
    !def.excludeLeagues?.includes(league.league) &&
    (!league.endpoints || league.endpoints.includes(def.short))
  );
}
