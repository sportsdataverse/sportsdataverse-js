// ESPN endpoint `related:` / `deprecated:` and league `slug_doc:` (sdv-py tools/codegen/spec.py
// `_related`, `_validate_related`, `_slug_doc`, the `deprecated` checks of `validate_league_keys`,
// and generate.py `_deprecation` / `_see_also_fns`).
//
//   - `related: {<short>: <one-line note>}` names the sibling wrappers a wrapper's docs point at
//     (the same resource on another ESPN API, or its league-wide / per-athlete counterpart).
//     Declared on BOTH sides of a pair; a deprecated endpoint takes none and is named by none.
//   - `deprecated: {replacement?: <short>, note?: <text>}` keeps a dead route callable: the
//     wrapper warns once per process and its docs name the replacement (as this league spells it).
//   - `slug_doc:` on a `league_param` family says where a valid `league` slug comes from.

const oneLine = (s) => String(s).split(/\s+/).filter(Boolean).join(" ");

/**
 * An endpoint's `related:` as `{short: note}`, each note whitespace-collapsed (sdv-py `_related`).
 *
 * @param {unknown} raw - The YAML value (`undefined` / `null` when absent).
 * @param {string} where - `<file> <short>`, for the error.
 * @returns {Record<string, string>}
 */
export function parseRelated(raw, where) {
  if (raw == null) return {};
  if (typeof raw !== "object" || Array.isArray(raw) || !Object.values(raw).every((v) => typeof v === "string")) {
    throw new Error(`${where}: related must map an endpoint short to a note, got ${JSON.stringify(raw)}`);
  }
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, oneLine(v)]));
}

/**
 * An endpoint's `deprecated:` block as `{replacement?, note?}` (note whitespace-collapsed), or
 * `undefined` when absent. Only `replacement` / `note` are allowed (sdv-py `validate_league_keys`).
 *
 * @param {unknown} raw
 * @param {string} where
 * @returns {{replacement?: string, note?: string} | undefined}
 */
export function parseDeprecated(raw, where) {
  if (raw == null) return undefined;
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(`${where}: deprecated must be a mapping of replacement / note, got ${JSON.stringify(raw)}`);
  }
  const extra = Object.keys(raw).filter((k) => k !== "replacement" && k !== "note");
  if (extra.length) throw new Error(`${where}: deprecated takes only replacement / note, got ${JSON.stringify(extra)}`);
  const out = {};
  if (raw.replacement) out.replacement = String(raw.replacement);
  if (raw.note) out.note = oneLine(raw.note);
  // an empty block deprecates nothing: sdv-py tests `if ep.deprecated`, and `{}` is falsy there
  return Object.keys(out).length ? out : undefined;
}

/** A Python literal as JS: `True` / `False` / `None` -> `true` / `false` / `null`; anything else as written. */
const jsValue = (v) => ({ True: "true", False: "false", None: "null" })[v.trim()] ?? v.trim();

/** A Python dict body (`'k': v, 'j': w`) as JS object-literal keys (`k: v, j: w`). */
const jsDictBody = (body) => body.replace(/(['"])(\w+)\1\s*:\s*/g, "$2: ").replace(/:\s*(True|False|None)\b/g, (_m, v) => `: ${jsValue(v)}`).trim();

/**
 * A vendored sdv-py note (RST ``code`` marks kept) with its Python call syntax spelled as the JS call:
 * the ONE rewrite the generated TSDoc, the reference pages and the runtime warning all go through.
 *
 *   - "pass ``return_parsed=False``" -> "leave ``parsed`` off" (JS returns raw JSON unless `parsed: true`);
 *     any other ``return_parsed=X`` -> ``{ parsed: x }``;
 *   - ``params={'k': v}`` -> ``{ k: v }`` (a JS wrapper takes its query params in the one params object);
 *   - a ``name=value`` keyword argument -> ``{ name: value }``.
 *
 * @param {string} text
 * @returns {string}
 */
export function pyToJsNote(text) {
  return String(text)
    .replace(/pass ``return_parsed=False``/g, "leave ``parsed`` off")
    .replace(/(``)?return_parsed=(True|False)(``)?/g, (_m, a = "", v, b = "") => `${a}{ parsed: ${jsValue(v)} }${b}`)
    .replace(/params=\{([^}]*)\}/g, (_m, body) => `{ ${jsDictBody(body)} }`)
    .replace(/``(\w+)=([^`=\s][^`]*)``/g, (_m, k, v) => `\`\`{ ${k}: ${jsValue(v)} }\`\``);
}

/**
 * A league's `slug_doc`, whitespace-collapsed: required for a `league_param` family, refused
 * otherwise (sdv-py `_slug_doc`).
 *
 * @param {{prefix?: string, league_param?: boolean, slug_doc?: unknown}} lg - A leagues.yaml entry.
 * @returns {string}
 */
export function parseSlugDoc(lg) {
  const raw = lg.slug_doc || "";
  if (typeof raw !== "string") {
    throw new Error(`leagues.yaml ${lg.prefix}: slug_doc must be a string, got ${JSON.stringify(raw)}`);
  }
  const doc = oneLine(raw);
  if (Boolean(lg.league_param) !== Boolean(doc)) {
    throw new Error(`leagues.yaml ${lg.prefix}: slug_doc is required for, and only for, a league_param family`);
  }
  return doc;
}

/**
 * Throws when a `deprecated` replacement or a `related` sibling is malformed (sdv-py
 * `validate_league_keys` + `_validate_related`): a replacement must be another endpoint that is not
 * deprecated itself; a related sibling must be another endpoint, carry a one-line note, be declared
 * back on the sibling, and neither side may be deprecated.
 *
 * @param {Array<{api?: string, short: string, related?: Record<string, string>, deprecated?: {replacement?: string}}>} endpoints
 */
export function validateRelated(endpoints) {
  const byShort = new Map(endpoints.map((e) => [e.short, e]));
  for (const ep of endpoints) {
    const replacement = ep.deprecated?.replacement;
    if (replacement && !byShort.has(replacement)) {
      throw new Error(`${ep.api}.${ep.short}: deprecated replacement '${replacement}' is no endpoint`);
    }
    if (replacement && byShort.get(replacement).deprecated) {
      throw new Error(`${ep.api}.${ep.short}: deprecated replacement '${replacement}' is deprecated too`);
    }
    for (const [short, note] of Object.entries(ep.related ?? {})) {
      const where = `${ep.api}.${ep.short}: related['${short}']`;
      if (short === ep.short || !byShort.has(short)) throw new Error(`${where} is no other endpoint`);
      if (typeof note !== "string" || !note.trim() || note.trim().includes("\n")) {
        throw new Error(`${where} needs a one-line note`);
      }
      if (ep.deprecated || byShort.get(short).deprecated) {
        throw new Error(`${where}: a deprecated endpoint takes no related sibling and is named by none`);
      }
      if (!(ep.short in (byShort.get(short).related ?? {}))) {
        throw new Error(`${where}: ${short} does not list ${ep.short} back in its own related`);
      }
    }
  }
}

/**
 * One wrapper's deprecation on one league (sdv-py `_deprecation`), or `null` when it is current.
 * `leagueNote` is the league's `deprecated_apis` reason for the wrapper's API (it deprecates the
 * wrapper whether or not the endpoint does, and comes first). `byShort` maps every short the league
 * emits to its wrapper name; `dead` holds the names of the wrappers a `deprecated_apis` entry
 * deprecates, which are never named as a replacement. `src/core/espn.ts` (`deprecationReason`)
 * resolves the same thing at call time.
 *
 * @param {{deprecated?: {replacement?: string, note?: string}}} ep
 * @param {Map<string, string>} byShort
 * @param {string | undefined} leagueNote
 * @param {Set<string>} dead
 * @returns {{replacement: string | null, notes: string[]} | null} `notes`: the reason sentences, in order.
 */
export function espnDeprecation(ep, byShort, leagueNote, dead) {
  if (!ep.deprecated && !leagueNote) return null;
  let replacement = byShort.get(ep.deprecated?.replacement ?? "") ?? null;
  const notes = [];
  if (leagueNote) notes.push(leagueNote);
  if (replacement && dead.has(replacement)) {
    if (!leagueNote) notes.push(`Its replacement ${replacement}() is deprecated for this league too, so there is none here.`);
    replacement = null;
  }
  if (ep.deprecated?.note) notes.push(ep.deprecated.note);
  return { replacement, notes };
}

/**
 * The See Also rows `[[wrapper name, note], ...]` of one wrapper (sdv-py `_see_also_fns`): a
 * deprecated wrapper names its replacement (when the league has one) and nothing else; any other
 * names the siblings its endpoint declares in `related` that the league emits and that do not warn.
 *
 * @param {Record<string, string>} related - The endpoint's `related`.
 * @param {{replacement: string | null} | null} deprecation - From {@link espnDeprecation}.
 * @param {Map<string, string>} byShort - Every short the league emits -> its wrapper name.
 * @param {Set<string>} deprecatedFns - Wrapper names that warn (endpoint or API deprecated).
 * @returns {Array<[string, string]>}
 */
export function seeAlsoFns(related, deprecation, byShort, deprecatedFns) {
  if (deprecation) {
    return deprecation.replacement ? [[deprecation.replacement, "its replacement; this wrapper is deprecated."]] : [];
  }
  return Object.entries(related ?? {})
    .filter(([short]) => byShort.has(short) && !deprecatedFns.has(byShort.get(short)))
    .map(([short, note]) => [byShort.get(short), note]);
}
