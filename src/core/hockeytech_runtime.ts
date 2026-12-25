// HockeyTech / LeagueStat runtime for the generated `hockeytech` flat wrappers.
// Faithful port of the Python `sportsdataverse/hockeytech/_leagues.py` +
// `_client.py`: the league registry, the JSONP URL builder (with the `gc` feed's
// `tab=` quirk + the PWHL play-by-play key override), and the content getter
// that strips the `angular.callbacks._N(...)` wrapper before JSON.parse.
//
// HockeyTech serves every league from one feed gateway (`/feed/index.php`);
// the league is chosen by a `league` query param the wrapper carries. The
// shared no-auth getter (`src/core/client.ts` `get`) can't parse the JSONP
// body, and the per-league host / key / client_code / site_id all have to be
// injected, so this family registers `hockeytechGet` in GETTER_OVERRIDES
// (src/leagues/_make_flat.ts).

import { parse_hockeytech_seasons } from "../parsers/hockeytech.js";
import { AssetFetchError, InvalidParameterError, NoDataError, SdvError } from "./errors.js";
import { request } from "./request.js";

/** A HockeyTech league's web-client defaults (public, shipped in each site's JS). */
export interface HockeytechLeague {
  /** Display name (e.g. `"PWHL"`). */
  name: string;
  /** Feed `client_code` (note QMJHL's is `lhjmq`, not `qmjhl`). */
  clientCode: string;
  /** Default feed `key`. */
  apiKey: string;
  /** League id used by the scorebar / standings views. */
  leagueId: number;
  /** Feed `site_id`. */
  siteId: number;
  /** Absolute feed base URL (host differs for QMJHL — cluster.leaguestat.com). */
  baseUrl: string;
  /** Play-by-play payload dialect; both parse the same way onto one 600x300 canvas. */
  pbpStyle: "hockeytech_a" | "hockeytech_b";
  /** Regular-season overtime length in seconds, from the league's rulebook (informational). */
  otPeriodLength: number;
}

const LSCLUSTER = "https://lscluster.hockeytech.com/feed/index.php";
const LEAGUESTAT = "https://cluster.leaguestat.com/feed/index.php";

/**
 * League registry (values lifted from the canonical sdv-py `_leagues.py`, in
 * turn from maxtixador/scrapernhl). Each league's `key` can be overridden at
 * runtime with the `SDV_<LEAGUE>_API_KEY` environment variable.
 */
const LEAGUE_TABLE = {
  // ushl: PBP ships goals/penalties/goalie changes only (no coordinates).
  // mjhl: its public key has no gamecenter access — gc/gamesummary answers `Feed type access
  // denied.` (-> empty); pbp ships goals/penalties/goalie changes only (live 2026-10-05).
  // New leagues take pbpStyle hockeytech_b.
  // otPeriodLength: echl 420 since 2019-20, bchl 600 since 2023-24; the junior A leagues without
  // a sourced format keep 300.
  pwhl: { name: "PWHL", clientCode: "pwhl", apiKey: "446521baf8c38984", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_a", otPeriodLength: 300 },
  ahl: { name: "AHL", clientCode: "ahl", apiKey: "ccb91f29d6744675", leagueId: 4, siteId: 3, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_a", otPeriodLength: 300 },
  ohl: { name: "OHL", clientCode: "ohl", apiKey: "f1aa699db3d81487", leagueId: 1, siteId: 1, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  whl: { name: "WHL", clientCode: "whl", apiKey: "f1aa699db3d81487", leagueId: 7, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  qmjhl: { name: "QMJHL", clientCode: "lhjmq", apiKey: "f322673b6bcae299", leagueId: 6, siteId: 0, baseUrl: LEAGUESTAT, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  echl: { name: "ECHL", clientCode: "echl", apiKey: "2c2b89ea7345cae8", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 420 },
  sphl: { name: "SPHL", clientCode: "sphl", apiKey: "8fa10d218c49ec96", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  chl: { name: "CHL", clientCode: "chl", apiKey: "ef96ea7d71574f2a", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  ushl: { name: "USHL", clientCode: "ushl", apiKey: "e828f89b243dc43f", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  bchl: { name: "BCHL", clientCode: "bchl", apiKey: "f3ed30007ad2124e", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 600 },
  ajhl: { name: "AJHL", clientCode: "ajhl", apiKey: "cbe60a1d91c44ade", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  sjhl: { name: "SJHL", clientCode: "sjhl", apiKey: "2fb5c2e84bf3e4a8", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  ojhl: { name: "OJHL", clientCode: "ojhl", apiKey: "cce66dd6bebf4790", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  cchl: { name: "CCHL", clientCode: "cchl", apiKey: "b370f3e6c805baf3", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  gojhl: { name: "GOJHL", clientCode: "gojhl", apiKey: "34b10d4d34d7b59a", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  mhl: { name: "MHL", clientCode: "mhl", apiKey: "4a948e7faf5ee58d", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  nojhl: { name: "NOJHL", clientCode: "nojhl", apiKey: "c1375ff55168bd71", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  vijhl: { name: "VIJHL", clientCode: "vijhl", apiKey: "4f1a61df18906b61", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  kijhl: { name: "KIJHL", clientCode: "kijhl", apiKey: "2589e0f644b1bb71", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
  mjhl: { name: "MJHL", clientCode: "mjhl", apiKey: "f894c324fe5fd8f0", leagueId: 1, siteId: 0, baseUrl: LSCLUSTER, pbpStyle: "hockeytech_b", otPeriodLength: 300 },
} satisfies Record<string, HockeytechLeague>;

/** A HockeyTech league slug (`pwhl`, `ahl`, `ohl`, ...): a key of {@link HOCKEYTECH_LEAGUES}. */
export type HockeytechLeagueSlug = keyof typeof LEAGUE_TABLE;

/** The league registry (see above), keyed by {@link HockeytechLeagueSlug}. */
export const HOCKEYTECH_LEAGUES: Record<string, HockeytechLeague> = LEAGUE_TABLE;

/**
 * `gameCenterPlayByPlay` uses a distinct key for PWHL on the statviewfeed PBP
 * view (observed live). Other leagues reuse their default key until proven
 * otherwise; add a `(league)` entry here if a different one is needed.
 */
const PBP_KEY_OVERRIDES: Record<string, string> = { pwhl: "694cfeed58c932ee" };

/** League-specific Referer headers (HockeyTech is lenient, but mirror the site). */
const LEAGUE_REFERER: Record<string, string> = {
  pwhl: "https://www.thepwhl.com/",
  ahl: "https://www.theahl.com/",
  ohl: "https://www.ontariohockeyleague.com/",
  whl: "https://www.whl.ca/",
  qmjhl: "https://www.theqmjhl.ca/",
};

// No family User-Agent: the configured one (`configure({ userAgent })`, default
// `Mozilla/5.0 (compatible; sportsdataverse-js/5.x)`) is sent. HockeyTech and Statcast both
// answered 200 to its `4.x` form on 2026-10-05; the old hard-coded `+https://` token overrode it.

const LEAGUE_ID_VIEWS = new Set(["scorebar", "transactions", "brackets", "teams"]);

/** Resolve the league config, honouring an env-var key override. */
export function resolveLeague(league: string): HockeytechLeague {
  const cfg = HOCKEYTECH_LEAGUES[league];
  if (!cfg) {
    throw new Error(
      `Unknown HockeyTech league ${JSON.stringify(league)}; expected one of ${Object.keys(HOCKEYTECH_LEAGUES).join(", ")}`
    );
  }
  return cfg;
}

/** The API key for a (league, view): env override > PBP override > default. */
export function resolveApiKey(league: string, view?: string): string {
  const env =
    typeof process !== "undefined" && process.env
      ? process.env[`SDV_${league.toUpperCase()}_API_KEY`]
      : undefined;
  if (env) return env;
  if (view === "gameCenterPlayByPlay" && PBP_KEY_OVERRIDES[league]) return PBP_KEY_OVERRIDES[league];
  return resolveLeague(league).apiKey;
}

/**
 * Strip an `angular.callbacks._N( ... )` (or bare `( ... )`) JSONP wrapper and a trailing `;`.
 * Faithful port of `_client._strip_jsonp`.
 */
export function stripJsonp(text: string): string {
  let t = text.trim();
  while (t.endsWith(";")) t = t.slice(0, -1).trimEnd();
  if (/^[A-Za-z_$][\w.$]*\(/.test(t) && t.endsWith(")")) {
    t = t.slice(t.indexOf("(") + 1, -1);
  } else if (t.startsWith("(") && t.endsWith(")")) {
    t = t.slice(1, -1);
  }
  return t.trim();
}

/**
 * Build the full HockeyTech feed URL from the resolved wrapper query params.
 *
 * `params` is the cleaned query the flat resolver produced — it carries the
 * control inputs `league`, `feed`, `view`, plus the per-view params. This pulls
 * `league`/`feed`/`view` out, injects `key`/`client_code`/`site_id`/`lang`,
 * applies the `gc`-feed `tab=` quirk + the per-view key override, and appends
 * the remaining params verbatim (dropping `undefined`/`null`/`""`). Returns the
 * absolute URL (the per-league base host) — exported so it is unit-testable
 * without network.
 */
export function buildHockeytechUrl(params: Record<string, any>): string {
  const { league, feed = "modulekit", view, ...rest } = params ?? {};
  if (!league) throw new Error("hockeytech: missing required `league` param");
  const cfg = resolveLeague(String(league));
  const sp = new URLSearchParams();
  sp.set("feed", String(feed));
  sp.set("key", resolveApiKey(String(league), view !== undefined ? String(view) : undefined));
  sp.set("client_code", cfg.clientCode);
  sp.set("site_id", String(cfg.siteId));
  sp.set("lang", "en");
  // The `gc` feed selects its view with `tab=`; every other feed uses `view=`.
  if (view !== undefined && view !== null && view !== "") {
    sp.set(feed === "gc" ? "tab" : "view", String(view));
  }
  for (const [k, v] of Object.entries(rest)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v));
  }
  // sdv-py sends the registry `league_id` on these views (scorebar,
  // standings, transactions, brackets); an explicit `league_id` param wins.
  if (LEAGUE_ID_VIEWS.has(String(view)) && !sp.has("league_id")) sp.set("league_id", String(cfg.leagueId));
  return `${cfg.baseUrl}?${sp.toString()}`;
}

/**
 * HockeyTech's one recognised "the source never has this" reply: HTTP 200 with the PLAIN-TEXT
 * body `Feed type access denied.` (observed 2026-10-05: MJHL `gc/gamesummary` — that league's
 * public key has no gamecenter access). It is "nothing here" (py returns an empty frame), not
 * a failed fetch. JS `\s` also covers a leading BOM (U+FEFF).
 */
export const HOCKEYTECH_ACCESS_DENIED = /^\s*Feed type access denied\.?\s*$/i;

const isObj = (v: unknown): v is Record<string, any> => v !== null && typeof v === "object" && !Array.isArray(v);

/**
 * The reason text when `payload` is a HockeyTech error sentinel (HTTP 200, error in the
 * body), else `null` — py `_client._invalid_view_reason`. Real shapes (captured 2026-07-12,
 * sdv-internal-refs `hockeytech/captures/samples/pwhl/{streaks,svf_streaks}.json`):
 * `{"SiteKit"|"GC": {..., "Undefined": "Undefined Tab <view>"}}` (modulekit / gc) and
 * `{"error": "InvalidView error: <view>"}` (statviewfeed).
 */
export function hockeytechErrorReason(payload: unknown): string | null {
  if (!isObj(payload)) return null;
  if (typeof payload.error === "string" && payload.error) return payload.error;
  for (const root of ["SiteKit", "GC"]) {
    const node = payload[root];
    if (isObj(node) && node.Undefined) return String(node.Undefined);
  }
  return null;
}

/**
 * Fetch a HockeyTech feed and classify its body. Resolves the parsed JSON, or `undefined`
 * for the recognised access-denied reply ({@link HOCKEYTECH_ACCESS_DENIED}). Throws
 * `AssetFetchError` for an empty or unparseable body and for an error sentinel
 * ({@link hockeytechErrorReason}): those are failed fetches whose answer is unknown, never
 * "no data". HTTP failures throw from `request()` (404 → `NoDataError`, else
 * `AssetFetchError`); a missing / unknown `league` throws before any request.
 */
export async function hockeytechFetch(params: Record<string, unknown>): Promise<unknown> {
  const text = await hockeytechGetText(params);
  if (text !== null && HOCKEYTECH_ACCESS_DENIED.test(text)) return undefined;
  const { league, feed = "modulekit", view } = params as Record<string, any>;
  const where = `HockeyTech ${league} ${feed}/${view}`;
  const details = { url: resolveLeague(String(league)).baseUrl, status: 200 };
  let payload: unknown;
  try {
    payload = JSON.parse(stripJsonp(text ?? ""));
  } catch {
    throw new AssetFetchError(`${where}: empty or unparseable response body`, details);
  }
  if (typeof payload !== "object" || payload === null) {
    throw new AssetFetchError(`${where}: answered a JSON ${payload === null ? "null" : typeof payload}, not an object or array`, details);
  }
  const reason = hockeytechErrorReason(payload);
  if (reason) throw new AssetFetchError(`${where}: upstream error sentinel (${reason})`, details);
  return payload;
}

/**
 * GET a HockeyTech feed and return its parsed JSON (object/array); `{}` only for the
 * recognised access-denied reply (parsers then give `[]`, py parity). Every other
 * unusable body throws — see {@link hockeytechFetch}.
 *
 * Signature matches `core/client.ts` `get` so it slots into the flat dispatch's
 * GETTER_OVERRIDES. The `url` arg (the gateway `/feed/index.php` the flat
 * resolver built) is ignored — the real per-league URL is assembled here from
 * `config.params` — so the wrapper's declared host/path stays a stable, valid
 * stand-in for the no-network contract test + playground metadata.
 */
export async function hockeytechGet(
  _url: string,
  config?: { params?: Record<string, unknown> }
): Promise<any> {
  const payload = await hockeytechFetch(config?.params ?? {});
  return payload === undefined ? {} : payload;
}

/**
 * The raw (still JSONP-wrapped) response text of a HockeyTech feed, or `null` for an empty
 * body. A failed fetch throws, and so does a missing / unknown `league` (a caller error, not
 * "no data"). Prefer {@link hockeytechFetch}, which classifies the body.
 */
export async function hockeytechGetText(params?: Record<string, unknown>): Promise<string | null> {
  const p = (params ?? {}) as Record<string, any>;
  const target = buildHockeytechUrl(p);
  const referer = p.league ? LEAGUE_REFERER[String(p.league)] : undefined;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (referer) headers.Referer = referer;
  // Split the key-bearing query off the URL so error messages never carry it.
  const u = new URL(target);
  const data = await request("hockeytech", {
    method: "GET",
    url: `${u.origin}${u.pathname}`,
    query: Object.fromEntries(u.searchParams),
    headers,
    responseType: "text", // raw text; we strip + parse ourselves
  });
  if (data == null) return null;
  return typeof data === "string" ? data : String(data);
}

// ---------------------------------------------------------------------------
// Season-id resolution (py `resolve_season_id` / `<lg>_season_id` /
// `most_recent_<lg>_season`).
// ---------------------------------------------------------------------------

/**
 * Hardcoded PWHL fallback (from fastRhockey; same table as py `_PWHL_SEASON_FALLBACK`) used
 * when the live seasons feed is unreachable or lacks the season. Ids 1-10 match the committed
 * seasons capture (test/fixtures/hockeytech/seasons/pwhl.json, a test locks it); 11 is the
 * live feed's "2026-27 Regular Season" (2026-10-05). Extend it when a season starts.
 */
const PWHL_SEASON_FALLBACK = [
  { season_id: 1, season_yr: 2024, game_type_label: "regular" },
  { season_id: 2, season_yr: 2024, game_type_label: "preseason" },
  { season_id: 3, season_yr: 2024, game_type_label: "playoffs" },
  { season_id: 4, season_yr: 2025, game_type_label: "preseason" },
  { season_id: 5, season_yr: 2025, game_type_label: "regular" },
  { season_id: 6, season_yr: 2025, game_type_label: "playoffs" },
  { season_id: 7, season_yr: 2026, game_type_label: "preseason" },
  { season_id: 8, season_yr: 2026, game_type_label: "regular" },
  { season_id: 9, season_yr: 2026, game_type_label: "playoffs" },
  { season_id: 10, season_yr: 2027, game_type_label: "preseason" },
  { season_id: 11, season_yr: 2027, game_type_label: "regular" },
];

/**
 * Season names that are one-off events, not a league's regular season or playoffs (py
 * `SPECIAL_EVENT_SEASON_RE`): the feed lists them as seasons too ("2026 All-Star Challenge",
 * "2025 Top Prospects", "CCHL Pre-Draft Combine 2026", ...), and the seasons parser labels them
 * "regular" because the name says neither playoff, preseason nor exhibition.
 */
const SPECIAL_EVENT_SEASON_RE = /all[- ]?star|showcase|prospect|combine|special event|exhibition|play[- ]?in\b/i;

/** The name says its game type (py `_GAME_TYPE_NAME_RE`): a resolveSeasonId tiebreak. */
const GAME_TYPE_NAME_RE: Record<string, RegExp> = {
  regular: /regular season/i,
  playoffs: /playoff/i,
  preseason: /pre[- ]?season/i,
  exhibition: /exhibition/i,
};

/** A name spanning two years (py `TWO_YEAR_NAME_RE`, also in the seasons parser). */
const TWO_YEAR_NAME_RE = /\d{2}\s*[-/]\s*\d{2}/;

const isRegularSeason = (r: Record<string, any>): boolean =>
  r.game_type_label === "regular" && !SPECIAL_EVENT_SEASON_RE.test(String(r.season_name ?? ""));

/**
 * All of a league's seasons (tidy rows incl. `season_yr` + `game_type_label`) — py
 * `<lg>_season_id`. A failed fetch (HTTP error, unparseable body, error sentinel) throws;
 * `[]` only when the feed answered with no seasons.
 */
export async function hockeytechSeasonId(league: string): Promise<Record<string, any>[]> {
  resolveLeague(league); // throw early on an unknown league
  const raw = await hockeytechGet("", { params: { league, feed: "modulekit", view: "seasons" } });
  return parse_hockeytech_seasons(raw);
}

/**
 * Newest regular season as an end-year integer — py `most_recent_<lg>_season`. Only rows
 * labelled "regular" whose name is not a one-off event count, so a preseason the feed lists
 * before its regular season ("2026 Preseason", 2027, ahead of "2026-27 Regular Season") is
 * never a default with no regular season behind it; a feed with no such row falls back to
 * the newest row of any kind. A seasons list the feed answered with no usable season is
 * `NoDataError`; a failed fetch throws `AssetFetchError` / `NoDataError` from the getter.
 */
export async function mostRecentHockeytechSeason(league: string): Promise<number> {
  const rows = (await hockeytechSeasonId(league)).filter((r) => r.season_yr != null);
  const regular = rows.filter(isRegularSeason);
  const yrs = (regular.length ? regular : rows).map((r) => Number(r.season_yr));
  if (!yrs.length) {
    throw new NoDataError(`HockeyTech ${league}: the seasons feed lists no season`, {
      url: resolveLeague(league).baseUrl,
      status: 200,
    });
  }
  return Math.max(...yrs);
}

/**
 * Resolve an end-year `season` (e.g. 2025) to the integer HockeyTech `season_id`
 * — py `resolve_season_id`. An explicit `seasonId` short-circuits. PWHL falls
 * back to a hardcoded table if the live feed lacks the season, or if the feed fails (with a
 * `UserWarning` naming the failure; a season the table lacks, or a 400 / 422, rethrows the error).
 * Anything else unresolved throws.
 *
 * Of the rows with that `season_yr` and `game_type_label`, regular and playoff lookups drop
 * one-off events, then the first row wins in this order: no other registered league's code
 * in the name ("CCHL 2009/2010" in the OJHL feed ranks last), the name says its game type,
 * the name spans two years, feed order. Single-year tournaments ("2025 Mowat Cup") rank last
 * but are not excluded: CHL lists nothing but its Memorial Cups. Divisions listed side by
 * side for one year with neither marker are not told apart (BCHL 2024 resolves to "2023-24
 * BC Regular Season" but "2024 AB Playoffs"); pass `seasonId` for the others.
 */
export async function resolveSeasonId(
  league: string,
  opts: {
    season?: number;
    seasonId?: number;
    gameType?: "regular" | "playoffs" | "preseason" | "exhibition";
  } = {}
): Promise<number> {
  const { season, seasonId, gameType = "regular" } = opts;
  if (seasonId !== undefined && seasonId !== null) return Number(seasonId);
  if (season === undefined || season === null) throw new Error("Provide either season (end-year) or seasonId");
  const fallbackId =
    league === "pwhl"
      ? PWHL_SEASON_FALLBACK.find((r) => r.season_yr === Number(season) && r.game_type_label === gameType)?.season_id
      : undefined;
  let rows: Record<string, any>[];
  try {
    rows = await hockeytechSeasonId(league);
  } catch (err) {
    // A failed fetch stays a failed fetch, never "no such season". A 400 / 422 is our bad request, not an outage.
    if (fallbackId === undefined || err instanceof InvalidParameterError || !(err instanceof SdvError)) throw err;
    if (typeof process !== "undefined" && process.emitWarning) {
      process.emitWarning(
        `HockeyTech pwhl: the seasons feed failed (${err.name}: ${err.message}); season_id ${fallbackId} for ` +
          `season=${season}, gameType=${gameType} comes from the bundled table, which may be stale`,
        { type: "UserWarning", code: "SDV_HOCKEYTECH_SEASON_FALLBACK" }
      );
    }
    return fallbackId;
  }
  const otherCodes = new RegExp(
    `\\b(?:${Object.keys(HOCKEYTECH_LEAGUES)
      .filter((code) => code !== league)
      .map((code) => code.toUpperCase())
      .join("|")})\\b`
  );
  // An untyped caller's unknown game type matches as a literal, like py's re.escape fallback.
  const named = GAME_TYPE_NAME_RE[gameType] ?? { test: (n: string) => n.includes(String(gameType)) };
  // Rank = (own league, named, spans two years) read as bits; the first row with the top rank
  // wins, which is py's stable descending sort on the three keys.
  let hit: Record<string, any> | undefined;
  let best = -1;
  for (const r of rows) {
    const name = String(r.season_name ?? "");
    if (r.season_yr == null || Number(r.season_yr) !== Number(season) || r.game_type_label !== gameType) continue;
    // "2025-26 Preseason Exhibition" is a preseason; one-off events never resolve as a regular
    // season or playoffs (AHL 2026: 90, not the 91 All-Star Challenge).
    if ((gameType === "regular" || gameType === "playoffs") && SPECIAL_EVENT_SEASON_RE.test(name)) continue;
    const rank = (otherCodes.test(name) ? 0 : 4) + (named.test(name) ? 2 : 0) + (TWO_YEAR_NAME_RE.test(name) ? 1 : 0);
    if (rank > best) {
      best = rank;
      hit = r;
    }
  }
  if (hit) return Number(hit.season_id);
  if (fallbackId !== undefined) return fallbackId;
  throw new Error(`No ${league} season for season=${season}, gameType=${gameType}`);
}
