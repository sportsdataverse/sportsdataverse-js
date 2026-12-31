// Tidy.js parser support: a `pandas.json_normalize` equivalent for the flat-API
// parser layer. Mirrors the Python parser contract in
// `sportsdataverse/mlb/mlb_parsers.py` (`_flatten_rows`):
//
//   - deep-flatten nested objects with a `_` separator,
//   - snake_case the resulting keys,
//   - stringify array-valued cells (JSON.stringify) so rows stay rectangular,
//   - an id column (`id`, `*_id`, `*_ids`, `*_pk`) of integers -> decimal
//     strings (sdv-py: Int64; the v4 id rule, src/core/int64.ts),
//   - non-array / empty input → [].
//
// `normalize` itself is plain TS (no @tidyjs/tidy dependency) so it has no
// surprises; downstream parsers may compose tidy verbs on the rectangular rows.

import { idColumnsToStrings } from "../core/int64.js";
import type { ParserRow } from "../core/types.js";

/**
 * Is `v` a plain object (not null, not an array, not a Date)?
 *
 * @param v - Any value.
 * @returns `true` for a non-null object that is neither an array nor a `Date`.
 * @remarks
 * A `Date` is excluded so {@link normalize} keeps it as a scalar cell instead of flattening
 * it to nothing. The `_frames.ts` twin does not exclude `Date`.
 * @example
 * isPlainObject({ a: 1 }); // true
 * isPlainObject(new Date()); // false
 */
export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return (
    v !== null &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    !(v instanceof Date)
  );
}

/**
 * Convert an arbitrary key to snake_case. Handles camelCase, PascalCase,
 * `dot.separated`, and runs of capitals (`ERA` -> `era`, `homeRBI` -> `home_rbi`).
 *
 * @param key - The source key.
 * @returns The snake_cased name: dots, spaces and `-` become `_`, runs of `_` collapse to one,
 *   leading / trailing `_` are trimmed, and the result is lower-cased.
 * @remarks
 * Stricter than sdv-py's `dl_utils.underscore` (see {@link underscore}): it also normalises
 * dots, whitespace and repeated / edge underscores, so it is not byte-for-byte py parity.
 * @example
 * snakeCase("teams.home.team.id"); // "teams_home_team_id"
 * snakeCase("homeRBI"); // "home_rbi"
 */
export function snakeCase(key: string): string {
  return key
    .replace(/\./g, "_")
    // camelCase / PascalCase boundary: insert `_` before an uppercase that
    // follows a lowercase or digit (fooBar -> foo_Bar, x1Y -> x1_Y).
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    // run-of-capitals boundary: ABCDef -> ABC_Def
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .replace(/[\s-]+/g, "_")
    .replace(/__+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
}

/**
 * Exact port of sdv-py's `dl_utils.underscore` (the inflection rule every py
 * parser snake-cases with). Unlike {@link snakeCase} it leaves dots, spaces and
 * repeated underscores alone — use it where output must match py byte-for-byte.
 *
 * @param word - The source key (camelCase, PascalCase, kebab-case, …).
 * @returns The lower-cased name with `_` inserted at capital-run and camel-hump boundaries and
 *   `-` replaced by `_`.
 * @example
 * underscore("MID-RANGE_FGM"); // "mid_range_fgm"
 * underscore("gamePk"); // "game_pk"
 */
export function underscore(word: string): string {
  return word
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2")
    .replace(/([a-z\d])([A-Z])/g, "$1_$2")
    .replace(/-/g, "_")
    .toLowerCase();
}

/**
 * Deep-flatten a single row object into a flat `{ snake_key: scalar }` map.
 * Nested objects are joined with `_`; array-valued cells are JSON.stringify'd
 * so the output stays rectangular (no nested structures, no arrays).
 */
function flattenRow(
  obj: Record<string, any>,
  prefix: string,
  out: Record<string, any>
): void {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}_${k}` : k;
    if (isPlainObject(v)) {
      flattenRow(v, key, out);
    } else if (Array.isArray(v)) {
      out[key] = JSON.stringify(v);
    } else {
      out[key] = v;
    }
  }
}

/**
 * json_normalize equivalent: flatten an array of (possibly nested) row objects
 * into rectangular rows with deep `_`-joined, snake_cased keys. Array-valued
 * cells are stringified; an id column of integers becomes decimal strings.
 * Non-array / empty input returns `[]`.
 *
 * @param rows - The records to flatten. A non-array (an object, `null`, `undefined`) or an
 *   empty array yields `[]`. A non-object element is kept under a single `value` column (an
 *   array element as its `JSON.stringify` text).
 * @returns New row objects with deep `_`-joined, {@link snakeCase}d keys and no nested
 *   structures: nested objects flatten, array cells are `JSON.stringify`'d. Rows are NOT
 *   padded to a common column set — a key absent from a record is absent from its row.
 * @remarks
 * Mirrors sdv-py `mlb/mlb_parsers.py::_flatten_rows` (`pandas.json_normalize`). The id rule
 * (`idColumnsToStrings`, src/core/int64.ts) runs last and in place over the new rows: an id
 * column (`id`, `*_id`, `*_ids`, `*_pk`) whose non-null cells are all exact integers becomes
 * decimal strings (`13` -> `"13"`, `-0` -> `"0"`); a JSON string id is kept exactly; a column
 * holding a fraction, boolean or a number past 2^53 is left as read. Two source keys that
 * snake_case to the same name overwrite each other (last wins) — unlike `rowsToFrame`.
 * @example
 * const rows = normalize(payload.dates[0].games);
 * rows[0].teams_home_team_id; // "147"
 */
export function normalize(rows: any[]): ParserRow[] {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const flat = rows.map((row) => {
    const out: Record<string, any> = {};
    if (isPlainObject(row)) {
      flattenRow(row, "", out);
    } else {
      // Bare scalar/array row — keep it under a single `value` column so the
      // frame stays rectangular (parity with json_normalize of scalars).
      out.value = Array.isArray(row) ? JSON.stringify(row) : row;
    }
    // snake_case the (already `_`-joined) keys for a stable column set.
    const snaked: Record<string, any> = {};
    for (const [k, v] of Object.entries(out)) snaked[snakeCase(k)] = v;
    return snaked;
  });
  // A table without a column has no rows: a list of nothing but `{}` (sdv-py's zero-width frame).
  return flat.some((row) => Object.keys(row).length > 0) ? idColumnsToStrings(flat) : [];
}

/** `rows` without its empty `{}` records, which carry no field (sdv-py `_data_only` and `not in (None, {})`). */
export function withoutEmptyRecords<T>(rows: T[]): T[] {
  return rows.filter((row) => !isPlainObject(row) || Object.keys(row).length > 0);
}

/**
 * {@link normalize} for the feeds where sdv-py reads an empty `{}` record as no row (NHL, MLB,
 * NFL.com, 247Sports). ESPN and the EDGE tables keep it as an all-null row: those parsers call `normalize`.
 */
export function normalizeRecords(rows: any[]): ParserRow[] {
  return Array.isArray(rows) ? normalize(withoutEmptyRecords(rows)) : [];
}

/**
 * An ESPN error body (sdv-py `_error_envelope_code`): exactly the keys `code` and
 * `message`, `code` an HTTP status (400-599). A payload that merely carries `code` is data.
 */
export function isErrorEnvelope(payload: Record<string, any>): boolean {
  const keys = Object.keys(payload);
  return keys.length === 2 && "code" in payload && "message" in payload && Number.isInteger(payload.code) && payload.code >= 400 && payload.code <= 599;
}

/**
 * The one row rule (sdv-py `_object_rows`): `rows` without its null rows. A `rows` that is
 * not an array, or any other row that is not an object, is a shape this parser does not
 * know: `null`, so the caller reads no rows from it. `null` / `undefined` is no rows.
 */
export function objectRows(rows: unknown): Record<string, any>[] | null {
  if (rows === null || rows === undefined) return [];
  if (!Array.isArray(rows)) return null;
  const kept = rows.filter((row) => row !== null && row !== undefined);
  return kept.every(isPlainObject) ? kept : null;
}

/** The first row that is not null (sdv-py `_first_row`): a leading null must not pick the shape. */
export function firstRow(rows: any[]): any {
  return rows.find((row) => row !== null && row !== undefined);
}

/**
 * A nested row with its parent's columns (sdv-py `_with_parent_fields`): the parent's come
 * first and win, an explicit `null` included, so a child field never replaces a join key.
 */
export function withParentFields(parent: Record<string, any>, child: Record<string, any>): Record<string, any> {
  return { ...parent, ...child, ...parent };
}

/**
 * Names for columns whose source keys fold to the same name (sdv-py `_unique_column_names`):
 * the first keeps the name, later ones gain `_2`, `_3`, ... and skip any suffixed name another
 * key already has, so `x, x, x_2` becomes `x, x_3, x_2`.
 */
export function uniqueColumnNames(names: string[]): string[] {
  const reserved = new Set(names);
  if (reserved.size === names.length) return names;
  const counts = new Map<string, number>();
  return names.map((name) => {
    let suffix = (counts.get(name) ?? 0) + 1;
    if (suffix > 1) while (reserved.has(`${name}_${suffix}`)) suffix += 1;
    counts.set(name, suffix);
    return suffix === 1 ? name : `${name}_${suffix}`;
  });
}
