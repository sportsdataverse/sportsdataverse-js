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

/**
 * A flat (non-ESPN) endpoint's `deprecated:` as the ONE text its warning, TSDoc and reference row carry:
 * a plain string as written, or sdv-py's `{replacement, note}` block as "use <public name>() instead. <note>".
 *
 *   - `replacement` must be another endpoint of the family that is not deprecated itself;
 *   - a note sentence naming a family function JS does not have (a hand-written Python helper) is dropped
 *     and reported through `onDrop`;
 *   - a token holding a brace (`/game/{gamePk}/guids`) is code-formatted: a bare `{` breaks the MDX docs;
 *   - a Python keyword argument (`sort='x'`) is the JS param, `{ sort: 'x' }`; a URL's `?k=v` is left alone.
 *
 * @param {unknown} raw
 * @param {{where: string, short: string, names: Map<string, string>, dead: Set<string>, onDrop?: (sentence: string, reason: string) => void}} opts -
 *   `names` maps each short of the family to its public name; `dead` holds the deprecated shorts.
 * @returns {string | undefined}
 */
export function flatDeprecation(raw, { where, short, names, dead, onDrop = () => {} }) {
  if (typeof raw === "string") return raw || undefined;
  const dep = parseDeprecated(raw, where);
  if (!dep) return undefined;
  const { replacement } = dep;
  if (replacement && (replacement === short || !names.has(replacement) || dead.has(replacement))) {
    throw new Error(`${where}: deprecated.replacement ${replacement} is not another live endpoint of the family`);
  }
  const known = new Set(names.values());
  const prefix = names.get(short).split("_", 1)[0];
  const note = (dep.note ?? "").split(/(?<=\.)\s+/).filter((sentence) => {
    const missing = sentence.match(new RegExp(`\\b${prefix}_[a-z]\\w*`, "g"))?.find((n) => !known.has(n));
    if (missing) onDrop(sentence, `${missing} is not a function of this package`);
    return !missing;
  });
  return [replacement && `use ${names.get(replacement)}() instead.`, ...note]
    .filter(Boolean)
    .join(" ")
    .replace(/(?<![\w?&/.])(\w+)=('[^']*'|\w[\w.-]*\w|\w)|[^\s()]*\{[^\s()]*/g, (m, name, value, at, s) => {
      if (!name) return `\`${m}\``;
      // the value must be the whole argument: a list, a path, an inner quote or a code span needs a rewritten note
      if (value === "None" || s[at - 1] === "`" || !/^([.,;:)]*(\s|$))/.test(s.slice(at + m.length))) {
        throw new Error(`${where}: deprecated.note argument ${m} has no plain JS spelling: reword the note`);
      }
      return `\`{ ${name}: ${jsArg(value)} }\``;
    });
}

/** The JS control params every ESPN wrapper takes on top of its declared path / query params. */
export const CONTROL_PARAMS = Object.freeze(["parsed", "section", "league"]);

/** A Python literal as JS: `True` / `False` -> `true` / `false`; anything else as written. `None` is refused by the caller. */
const jsValue = (v) => ({ True: "true", False: "false" })[v.trim()] ?? v.trim();

/** A bare word of a note's `name=word` as a JS string; a quoted value, a number or a boolean as JS writes it. */
const jsArg = (v) => (/^('|-?(0|[1-9]\d*)(\.\d+)?$|(True|False|true|false)$)/.test(v) ? jsValue(v) : `'${v}'`);

/** One `name=value` / `'k': v` value: refused when it holds a `,` (two arguments, or a Python tuple) or is `None`. */
function checkedValue(name, value, where) {
  const v = value.trim();
  if (v.includes(",")) throw new Error(`${where}: ${name}=${v} holds a ',' (two arguments or a tuple): write the note for one param`);
  // JS has no "send nothing" literal: a param set to null falls back to its default, which is not what Python's None says.
  if (v === "None") throw new Error(`${where}: ${name}=None has no JS spelling (null means "use the default", not "send nothing")`);
  return jsValue(v);
}

/**
 * A vendored sdv-py note (RST ``code`` marks kept) with its Python call syntax spelled as the JS call:
 * the ONE rewrite the generated TSDoc, the reference pages and the runtime warning all go through.
 *
 *   - "pass ``return_parsed=False``" -> "leave ``parsed`` off" (JS returns raw JSON unless `parsed: true`);
 *   - ``params={'k': v}`` -> ``{ k: v }`` (a JS wrapper takes its query params in the one params object);
 *     a key that is not in `target` (the params of the wrapper the sentence points at) drops that whole
 *     sentence, reported through `onDrop`: a Python-only tip is legitimate upstream but false in JS;
 *   - a ``name=value`` keyword argument -> ``{ name: value }`` (``return_parsed`` -> ``parsed``), where
 *     `name` must be one of `known` (the documented wrapper's and its target's params, plus the control
 *     params): anything else, a value holding `,`, or `None` throws, so a new vendored note fails codegen
 *     instead of rendering Python.
 *
 * Text outside a note (an endpoint summary's ``how="diagonal"``) never comes through here.
 *
 * @param {string} text
 * @param {{known?: Iterable<string>, target?: Iterable<string>, where?: string, onDrop?: (sentence: string, reason: string) => void}} [opts]
 * @returns {string}
 */
export function pyToJsNote(text, { known = [], target = [], where = "note", onDrop = () => {} } = {}) {
  const knownSet = new Set([...known, ...CONTROL_PARAMS]);
  const targetSet = new Set(target);
  const kept = [];
  for (const sentence of String(text).split(/(?<=\.)\s+/)) {
    let missing = null;
    const out = sentence
      .replace(/pass ``return_parsed=False``/g, "leave ``parsed`` off")
      .replace(/(?<![\w.])params=\{([^}]*)\}/g, (_m, body) => {
        const pairs = body.split(",").map((pair) => {
          const m = /^\s*(['"])(\w+)\1\s*:\s*(.+?)\s*$/.exec(pair);
          if (!m) throw new Error(`${where}: params={${body}} is not a {'key': value} dict`);
          if (!targetSet.has(m[2])) missing ??= m[2];
          return `${m[2]}: ${checkedValue(m[2], m[3], where)}`;
        });
        return `{ ${pairs.join(", ")} }`;
      })
      .replace(/``(\w+)=([^`=\s][^`]*)``/g, (_m, name, value) => {
        const js = name === "return_parsed" ? "parsed" : name;
        if (!knownSet.has(js)) throw new Error(`${where}: ${name}= is no param of the documented wrapper or its target`);
        return `\`\`{ ${js}: ${checkedValue(name, value, where)} }\`\``;
      });
    if (missing) onDrop(sentence, `${missing} is not a param of the wrapper it names`);
    else kept.push(out);
  }
  return kept.join(" ");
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
