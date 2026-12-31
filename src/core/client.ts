import { PY_HOSTS } from "../generated/py_families.js";
import { SdvError } from "./errors.js";
import { request } from "./request.js";
import type { EspnFamily } from "./types.js";

/**
 * Base hosts for each ESPN URL family. Wrapper `path` templates are
 * host-relative and already include the league nesting (`/{sport}/{league}/...`
 * for the site families, `/{sport}/leagues/{league}/...` for the Core API).
 */
export const HOSTS: Record<EspnFamily, string> = {
  site_v2: "https://site.api.espn.com/apis/site/v2/sports",
  site_v2_alt: "https://site.api.espn.com/apis/v2/sports",
  web_v3: "https://site.web.api.espn.com/apis/common/v3/sports",
  core_v2: "https://sports.core.api.espn.com/v2/sports",
  fitt_v3: "https://site.web.api.espn.com/apis/fitt/v3/sports",
  // espn.com's own page data (JSON with `xhr=1`); keyed by league slug, no {sport}.
  cdn: "https://cdn.espn.com/core",
};

/**
 * Base hosts for the non-ESPN "flat API" families, keyed by family stem
 * (`WrapperDef.api`). Unlike `HOSTS`, these are absolute API roots; the flat
 * wrapper `path` templates are appended verbatim (with `{token}` substitution).
 * Each wrapper also carries its own absolute `host` for self-containment — this
 * map is the canonical lookup the playground / proxy can share.
 */
export const FLAT_HOSTS: Record<string, string> = {
  mlb: "https://statsapi.mlb.com",
  // Baseball Savant / Statcast (heterogeneous CSV/JSON/HTML — see
  // src/core/statcast_runtime.ts for the content-type-aware getter).
  mlb_statcast: "https://baseballsavant.mlb.com",
  // NHL native APIs. `nhl_api_web` and `nhl_edge` are separate `api` stems
  // that share the same host (api-web.nhle.com); the Stats REST and Records
  // families each have their own host.
  nhl_api_web: "https://api-web.nhle.com",
  nhl_edge: "https://api-web.nhle.com",
  nhl_stats_rest: "https://api.nhle.com/stats/rest",
  nhl_records: "https://records.nhl.com/site/api",
  // NFL.com "Shield" API (token-auth; the wrapper dispatch mints a WEB_DESKTOP
  // bearer token — see src/core/nfl_auth.ts).
  nfl_api: "https://api.nfl.com",
  // The Odds API — the first cross-sport (non-league) provider family. Merges
  // onto the standalone `odds` namespace (sdv.odds.*). No bearer auth: the
  // caller passes `api_key` as a plain `apiKey` query param on every call.
  odds_api: "https://api.the-odds-api.com",
  // 247Sports Recruit Database — second cross-sport (non-league) provider
  // family. Merges onto the standalone `recruiting` namespace
  // (sdv.recruiting.*). The spec declares a JWT `Authorization: Bearer` header
  // but there is no public token-minting machinery, so this family is NOT
  // `auth: true`; the caller supplies their own token via the flat `headers`
  // arg (sdv.recruiting.recruiting_rankings({ headers: { Authorization: … } })).
  // DEPRECATED: api.247sports.com answers HTTP 500 — use `sports247` below.
  recruiting: "https://api.247sports.com",
  // 247Sports, the supported surface (sdv.sports247.*): the Recruit Database on
  // `ipa.` (guest JWT minted for free) and the www `*.json` page models. Both
  // need the browser-impersonating transport (src/core/sports247_runtime.ts).
  sports247: "https://ipa.247sports.com",
  sports247_site_pages: "https://247sports.com",
  // CBS Sports API — third cross-sport (non-league) provider family. Merges
  // onto the standalone `cbs` namespace (sdv.cbs.*). The CBS data resources are
  // anonymously reachable (the spec ships no securityScheme), so this family is
  // NOT `auth: true` — no token, no required `headers`.
  cbs: "https://api.cbssports.com/napi",
  // Fox Sports API — fourth cross-sport (non-league) provider family.
  // Merges onto the standalone `fox` namespace (sdv.fox.*). Auth is a public
  // apikey + api-version query pair (both default in the wrapper metadata), so
  // this family is NOT `auth: true` — no account/token, no required `headers`.
  fox: "https://api.foxsports.com",
  // Yahoo Sports — fifth (and final) cross-sport (non-league) provider family.
  // TWO api stems on TWO hosts share the standalone `yahoo` namespace
  // (sdv.yahoo.*): scores (api-secure.sports.yahoo.com) + stats-graph
  // (graphite-secure.sports.yahoo.com). Keyless (the specs ship no
  // securityScheme), so NOT `auth: true` — Yahoo rejects requests without
  // browser-y Origin/Referer, which the caller supplies via the flat `headers`.
  yahoo_scores: "https://api-secure.sports.yahoo.com",
  yahoo: "https://graphite-secure.sports.yahoo.com/v1/query/shangrila",
  // HockeyTech / LeagueStat — standalone `hockeytech` namespace (sdv.hockeytech.*)
  // for the PWHL + junior/minor leagues. This is the DEFAULT feed host (4 of 5
  // leagues); QMJHL is served from cluster.leaguestat.com, which the family's
  // content-type-aware JSONP getter (src/core/hockeytech_runtime.ts) selects
  // per-league. Responses are JSONP, so this family registers that getter in
  // GETTER_OVERRIDES (src/leagues/_make_flat.ts) instead of the shared `get`.
  hockeytech: "https://lscluster.hockeytech.com",
  // BartTorvik / T-Rank — standalone `torvik` namespace (sdv.torvik.*) for
  // men's college basketball analytics. Keyless, but barttorvik.com rejects
  // default programmatic User-Agents, so the family's getter
  // (src/core/torvik_runtime.ts) sets a browser UA + returns the raw body text
  // (the endpoints mix CSV / JSON) — registered in GETTER_OVERRIDES.
  torvik: "https://barttorvik.com",
  // Subscription families — each needs the caller's own credentials and has its
  // own runtime (src/core/{pff_api,nfl_pro,kenpom}_runtime.ts). None is reachable
  // from the docs playground proxy.
  pff_api: "https://api.pff.com",
  nfl_pro: "https://pro.nfl.com",
  kenpom: "https://kenpom.com",
  // Women's T-Rank (same site, /ncaaw data files) — shares sdv.torvik.
  bart_wbb: "https://barttorvik.com/ncaaw",
  // On3 Recruit Database (keyless public gateway; one endpoint carries a /rdb/v2 host override).
  on3: "https://api.on3.com/public/rdb/v1",
  // American Soccer Analysis public API (keyless).
  asa: "https://app.americansocceranalysis.com/api/v1",
  // Official MLS web API (stats-api; sportapi / dapi are per-endpoint host overrides).
  mls_api: "https://stats-api.mlssoccer.com",
  // NWSL StatsPerform SDP API (keyless).
  nwsl_api: "https://api-sdp.nwslsoccer.com/v1/nwsl/football",
  // stats.nba.com / stats.wnba.com — fingerprint-block plain clients (silent
  // hang), so the families install an impersonating transport by default (see
  // src/core/nba_stats_runtime.ts).
  nba_stats: "https://stats.nba.com",
  wnba_stats: "https://stats.wnba.com",
  nbagl_stats: "https://stats.nba.com",
  // Families translated from sdv-py (src/generated/py/).
  ...PY_HOSTS,
};

/**
 * GET a URL through `request()` (configured transport + auth, retry, error
 * classification) and return the body. `family` (required) selects the
 * transport / auth and enables the ESPN `{ code: 404 }` check for the ESPN
 * families — there is no fallback family, so a user's `default` entries are
 * never applied by accident.
 *
 * @throws NoDataError on 404 (or an ESPN `{ code: 404 }` body); InvalidParameterError on 400 / 422;
 *   AssetFetchError on any other failure, an empty 2xx body or a non-JSON one included. A 204 / 205 returns `{}`.
 */
export async function get(
  url: string,
  config: { params?: Record<string, unknown>; headers?: Record<string, string>; family: string }
): Promise<any> {
  if (!config?.family) {
    throw new SdvError(`get(${url}): a family is required (e.g. "site_v2", "mlb")`);
  }
  return request(config.family, {
    method: "GET",
    url,
    query: config.params,
    headers: config.headers,
  });
}
