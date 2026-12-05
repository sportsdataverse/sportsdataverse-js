// sdv-py leagues.yaml `deprecated_apis` -> the per-league `deprecatedApis` map that
// generate.mjs writes onto LeagueConfig. Its own module so tests can import it
// (generate.mjs runs codegen on import).

/**
 * sdv-py leagues.yaml `deprecated_apis` (`{ <ESPN API>: <reason> }`, e.g. cricket's
 * `espn_core_v2`): every wrapper of that API on this league is deprecated. Returned
 * keyed by the API's URL family slug(s) (`{ core_v2: reason }`), the key `callWrapper`
 * reads off `def.family`. Mirrors sdv-py spec.py `_deprecated_apis` + generate.py:
 * a blank or non-string reason or an API that is not an ESPN family file fails; the
 * reason is whitespace-collapsed. A family shared by two API files would deprecate the
 * other API's endpoints too, so that fails as well. `undefined` when the league has none.
 *
 * @param {object} l a leagues.yaml league entry (`prefix`, `deprecated_apis`)
 * @param {Map<string, Set<string>>} apiFamilies ESPN API name -> the URL family slugs its endpoints use
 */
export function leagueDeprecatedApis(l, apiFamilies) {
  const raw = l.deprecated_apis;
  if (raw == null) return undefined;
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`leagues.yaml ${l.prefix}: deprecated_apis must map an ESPN API to a reason`);
  }
  const out = {};
  for (const [api, reason] of Object.entries(raw)) {
    const families = apiFamilies.get(api);
    if (!families) throw new Error(`leagues.yaml ${l.prefix}: deprecated_apis names no ESPN API: ${api}`);
    const text = typeof reason === "string" ? reason.split(/\s+/).filter(Boolean).join(" ") : "";
    if (!text) throw new Error(`leagues.yaml ${l.prefix}: deprecated_apis.${api} needs a reason (a non-blank string)`);
    for (const family of families) {
      for (const [other, fams] of apiFamilies) {
        if (other !== api && fams.has(family)) {
          throw new Error(`leagues.yaml ${l.prefix}: deprecated_apis.${api}: family ${family} is shared with ${other}`);
        }
      }
      out[family] = text;
    }
  }
  return Object.keys(out).length ? out : undefined;
}
