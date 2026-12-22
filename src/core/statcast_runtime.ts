// Content-type-aware getter for the generated `mlb_statcast` (Baseball Savant)
// wrappers. Port of the Python `sportsdataverse/mlb/mlb_statcast_runtime.py`.
//
// Baseball Savant (`baseballsavant.mlb.com`) is heterogeneous: leaderboards
// return **CSV** when called with `csv=true` (`text/csv`), the per-game feed
// `/gf` and `/schedule` return **JSON** (`application/json`), and a couple of
// leaderboards (`fielding-run-value`, `statcast-park-factors`) return **HTML**
// with the rows embedded in a `<script>` blob even with `csv=true`.
//
// The shared no-auth getter (`src/core/client.ts` `get`) returns `res.data`,
// which axios has already JSON-parsed for JSON bodies but left as text for the
// rest. To make the shape deterministic — a parsed JSON object for JSON bodies
// and a raw text string for CSV/HTML — this getter fetches the raw body
// (`responseType: "text"`, no axios `transformResponse`) and branches on the
// `content-type` response header: JSON → `JSON.parse`, anything else → the raw
// text. Each endpoint's registered parser then receives the shape it expects
// (`parse_mlb_statcast_leaderboard` consumes CSV text,
// `parse_mlb_statcast_gamefeed` consumes the JSON object, the HTML-leaderboard
// parser consumes HTML text).

// A JSON-labelled body that does not decode, and an empty 200, are failed
// fetches (sdv-py `mlb_statcast_runtime._get`), never an empty table.

import { InvalidParameterError } from "./errors.js";
import { jsonBody, requestResponse, textBody } from "./request.js";

/** The paths Savant answers with a page whose script holds the rows; HTML from any other is its error page (sdv-py `_HTML_PAGES`). */
const HTML_PAGES = /^\/(leaderboard\/(fielding-run-value|statcast-park-factors)|savant-player\/[^/]+)\/*$/;

const RANGE = ["season_start", "season_end"];
const CAMEL_RANGE = ["seasonStart", "seasonEnd"];
/**
 * Boards that do not read the wrappers' `year` / `type` but the names given here (sdv-py
 * `mlb_statcast_runtime._QUERY_NAMES`). Savant ignores a name it does not know and answers the
 * CURRENT season (or its default group) with a 200, so a wrong name is silent.
 */
export const SAVANT_QUERY_NAMES: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  "/leaderboard/baserunning": { year: RANGE },
  "/leaderboard/baserunning-run-value": { year: RANGE },
  "/leaderboard/basestealing-run-value": { year: RANGE },
  "/leaderboard/catcher-blocking": { year: RANGE },
  "/leaderboard/catcher-throwing": { year: RANGE },
  "/leaderboard/pitch-tempo": { year: RANGE },
  "/leaderboard/pitcher-running-game": { year: RANGE },
  "/leaderboard/bat-tracking": { year: CAMEL_RANGE },
  "/leaderboard/bat-tracking/swing-path-attack-angle": { year: CAMEL_RANGE },
  "/leaderboard/catcher-framing": { year: CAMEL_RANGE },
  "/leaderboard/catcher-stance": { year: CAMEL_RANGE },
  "/leaderboard/fielding-run-value": { year: CAMEL_RANGE },
  "/leaderboard/bat-tracking/swing-timing-miss-distance": { year: ["season[]"] },
  "/leaderboard/pitch-timer-infractions": { year: ["season"] },
  "/leaderboard/pitcher-arm-angles": { year: ["season"] },
  "/leaderboard/home-runs": { type: ["player_type"] },
  "/leaderboard/statcast-year-to-year": { type: ["group"] },
  "/leaderboard/swing-take": { type: ["group"] },
};

/** `params` under the names the board at `url` reads; a name the caller sent itself wins. */
function savantParams(url: string, params: Record<string, unknown>): Record<string, unknown> {
  const path = new URL(url).pathname.replace(/\/+$/, "");
  const out = { ...params };
  for (const [ours, theirs] of Object.entries(SAVANT_QUERY_NAMES[path] ?? {})) {
    const value = out[ours];
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      throw new InvalidParameterError(`mlb_statcast: ${path} takes one ${ours} per call, got ${JSON.stringify(value)}`, { url });
    }
    delete out[ours];
    for (const name of theirs) out[name] ??= value;
  }
  return out;
}

/**
 * GET a Baseball Savant URL and return JSON (object) or raw text (string).
 *
 * Content-type drives the shape: `application/json` is parsed to an object;
 * anything else (`text/csv`, `application/download` for the search export,
 * `text/html` for the embedded-JSON leaderboards) is returned as the raw
 * response text. A 204 / 205 returns `{}` (JSON-labelled) or `""`.
 *
 * @param url    Fully-qualified Savant endpoint URL.
 * @param config `{ params, headers }`; `params` are passed through (the caller drops
 *               `undefined`/`null`), except the `year` / `type` of the boards that read
 *               another name ({@link SAVANT_QUERY_NAMES}).
 * @returns Parsed JSON object for JSON responses, raw `string` for CSV/HTML.
 * @throws NoDataError on 404; InvalidParameterError on 400 / 422, or a list for a board that
 *         takes one season; AssetFetchError on any
 *         other failed fetch, an empty 200, a JSON-labelled body that does not decode, or an HTML
 *         page from a path that serves none (Savant's error page is not data).
 */
export async function statcastGet(
  url: string,
  config: { params?: Record<string, unknown>; headers?: Record<string, string> } = {}
): Promise<any> {
  // Raw body text — we content-type-branch ourselves so CSV/HTML payloads
  // aren't silently coerced.
  const res = await requestResponse("mlb_statcast", {
    method: "GET",
    url,
    query: savantParams(url, config.params ?? {}),
    headers: config.headers,
    responseType: "text",
  });
  if (String(res.headers["content-type"] ?? "").toLowerCase().includes("json")) {
    return jsonBody("mlb_statcast", res, url);
  }
  return textBody("mlb_statcast", res, url, HTML_PAGES.test(new URL(url).pathname));
}
