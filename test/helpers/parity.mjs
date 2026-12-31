import 'should';
import { isIdColumn } from '../../dist/core/int64.js';

// Cell comparison for JS-parser vs sdv-py-oracle parity tests (keyless.test.js,
// parity.test.js). py frames are polars; object-dtype columns that py
// stringified compare by string form, everything else numerically.

/** A join-key column (`id`, `*_id`, `*_ids`, `*_pk`, MLBAM ids): the runtime's own rule, src/core/int64.ts. */
export { isIdColumn };

const PY_FLOAT = { nan: NaN, inf: Infinity, '-inf': -Infinity };

/**
 * `JSON.parse` reviver for the sdv-py oracles (tools/parity/py_oracle.py `clean`): JSON
 * has no NaN / inf, so py writes `{"__float__": "nan" | "inf" | "-inf"}`; this turns the
 * marker back into the JS number.
 */
export function pyOracleReviver(_key, v) {
  if (v === null || typeof v !== 'object' || Array.isArray(v)) return v;
  const keys = Object.keys(v);
  return keys.length === 1 && keys[0] === '__float__' && Object.hasOwn(PY_FLOAT, v.__float__) ? PY_FLOAT[v.__float__] : v;
}

/**
 * sdv-py golden rows as sdv-js v4 returns them: an integer in an id column becomes
 * its decimal string (the INT64 id rule); everything else is untouched.
 */
export const pyIdRows = (rows) =>
  rows.map((r) =>
    Object.fromEntries(Object.entries(r).map(([k, v]) => [k, isIdColumn(k) && Number.isSafeInteger(v) ? String(v) : v]))
  );

/**
 * Does a non-null JS value of column `col` have the JS type of a polars dtype
 * (the oracle's `dtypes`)? Integers / floats -> number|bigint, String -> string,
 * Boolean -> boolean, a List / Struct (JS JSON-encodes nested cells) or temporal
 * -> string, Null -> nothing (py has no value there). An unknown dtype fails
 * closed. An id column (`isIdColumn`) that py types numeric must be a STRING:
 * the v4 id rule makes py's Int64 id (or the Float64 pandas makes of one with
 * nulls) decimal strings in JS, so a number there fails.
 */
export function sameType(v, dtype, col) {
  if (/^(U?Int\d+|Float\d+|Decimal)/.test(dtype)) {
    return col !== undefined && isIdColumn(col) ? typeof v === 'string' : typeof v === 'number' || typeof v === 'bigint';
  }
  if (/^(String|Utf8|Categorical|Enum)/.test(dtype)) return typeof v === 'string';
  if (dtype === 'Boolean') return typeof v === 'boolean';
  if (/^(List|Array|Struct|Date|Datetime|Time|Duration)/.test(dtype)) return typeof v === 'string';
  if (dtype === 'Null') return false;
  if (dtype === 'Object') return true;
  throw new Error(`unknown polars dtype ${dtype}`);
}

export function same(a, b, col) {
  const nil = (v) => v === null || v === undefined;
  // A nested list / object cell (never a join key, even under an `*_ids` name): JS
  // JSON-encodes it, py keeps it (a polars List / Struct) or stringifies it with
  // str() (Python repr) or json.dumps (JSON text, spaced differently). Same structure = same.
  if (typeof a === 'string' && /^[[{]/.test(a) && !nil(b) && (typeof b === 'object' || /^[[{(]/.test(String(b)))) {
    try {
      return deepSame(JSON.parse(a), typeof b === 'object' ? b : pyText(b));
    } catch {
      // not both parseable: compare as text below
    }
  }
  // Id columns are join keys: strict. Same value, no numeric coercion; py's integer
  // id (Int64, or an integral Float64) is JS's exact decimal string.
  if (col && isIdColumn(col) && !nil(a) && !nil(b)) {
    return a === b || (typeof a === 'string' && Number.isSafeInteger(b) && a === String(b));
  }
  // py stringifies a missing value in a mixed object column to "nan"; JS keeps null.
  if (b === 'nan' && nil(a)) return true;
  // py's NaN float (a decoded oracle marker) is a missing value too: JS null, or NaN.
  if (Number.isNaN(b)) return nil(a) || Number.isNaN(a);
  if (nil(a) || nil(b)) return (a ?? null) === (b ?? null);
  // CSV cells arrive as text in JS; py parsed them numerically.
  if (typeof a === 'string' && typeof b === 'number' && a.trim() !== '' && !Number.isNaN(Number(a))) a = Number(a);
  if (typeof a === 'number' && typeof b === 'number') return a === b || Math.abs(a - b) < 1e-9;
  // py's str() of an integral float in a stringified mixed column ("0.0"): JSON.parse
  // leaves JS the integer, so its String() is "0" (src/parsers/nhl_api_web.ts stringifyMixed).
  if (typeof a === 'string' && typeof b === 'string' && /^-?\d+\.0$/.test(b) && a === b.slice(0, -2)) return true;
  return String(a).toLowerCase() === String(b).toLowerCase();
}

/** Python's text of a list / dict: JSON (`json.dumps`), else its repr. */
function pyText(s) {
  try {
    return JSON.parse(s);
  } catch {
    return pyLiteral(s);
  }
}

function deepSame(a, b) {
  if (a === null || b === null) return a === b;
  if (typeof a === 'number' && typeof b === 'number') return a === b || Math.abs(a - b) < 1e-9;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => deepSame(x, b[i]));
  if (typeof a === 'object') {
    if (typeof b !== 'object' || Array.isArray(b)) return false;
    const ka = Object.keys(a);
    return ka.length === Object.keys(b).length && ka.every((k) => k in b && deepSame(a[k], b[k]));
  }
  return a === b;
}

const PY_ESC = { n: '\n', t: '\t', r: '\r', '\\': '\\', "'": "'", '"': '"' };

/** Parse Python literal text (`str()` of a list / dict / tuple) into JSON values; nan -> null. */
export function pyLiteral(s) {
  let i = 0;
  const fail = () => {
    throw new Error(`not a Python literal at ${i}: ${s.slice(i, i + 20)}`);
  };
  const ws = () => {
    while (i < s.length && /\s/.test(s[i])) i++;
  };
  const seq = (close, item) => {
    i++;
    for (ws(); s[i] !== close; ws()) {
      if (i >= s.length) fail();
      item();
      ws();
      if (s[i] === ',') i++;
    }
    i++;
  };
  const val = () => {
    ws();
    const c = s[i];
    if (c === '[' || c === '(') {
      const out = [];
      seq(c === '[' ? ']' : ')', () => out.push(val()));
      return out;
    }
    if (c === '{') {
      const out = {};
      seq('}', () => {
        const k = val();
        ws();
        if (s[i++] !== ':') fail();
        out[k] = val();
      });
      return out;
    }
    if (c === "'" || c === '"') {
      let str = '';
      for (i++; s[i] !== c; i++) {
        if (i >= s.length) fail();
        if (s[i] !== '\\') {
          str += s[i];
          continue;
        }
        const e = s[++i];
        const hex = { x: 2, u: 4, U: 8 }[e];
        if (hex) {
          str += String.fromCodePoint(parseInt(s.slice(i + 1, i + 1 + hex), 16));
          i += hex;
        } else str += PY_ESC[e] ?? `\\${e}`;
      }
      i++;
      return str;
    }
    const m = /^(True|False|None|nan|-?inf|[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?)/.exec(s.slice(i));
    if (!m) fail();
    i += m[0].length;
    const lit = { True: true, False: false, None: null, nan: null, inf: Infinity, '-inf': -Infinity };
    return m[0] in lit ? lit[m[0]] : Number(m[0]);
  };
  const out = val();
  ws();
  if (i !== s.length) fail();
  return out;
}

const nil = (v) => v === null || v === undefined;

/** Every column of a parser's rows (a JS row carries no schema, so the union over the rows). */
export const columnsOf = (rows) => [...new Set(rows.flatMap((r) => Object.keys(r)))];

/** JS rows vs one sdv-py oracle frame `{columns, dtypes, n_rows, rows}`. */
export function assertFrame(rows, py, label, parser) {
  rows.length.should.equal(py.n_rows, `${label}: row count`);
  if (!py.n_rows) return;
  columnsOf(rows).sort().should.eql([...py.columns].sort(), `${label}: column set`);
  // every non-null JS value has the JS type of py's polars dtype for that column
  const bad = [];
  py.columns.forEach((c, k) => {
    // Known sdv-py divergence, parse_on3_rdb + parse_cbs_standings ONLY: pandas stringifies a bool column
    // that has a null in it ('True' / 'False', 'nan' for the null), so py's dtype
    // is String; the JS port keeps booleans. Same values (same() folds case and
    // 'nan'); the column's py returns type (`character`) is wrong for JS, so
    // vendor.yaml marks those tables schema_incompatible. Scoped to that parser so
    // a "True"/"False" text column elsewhere (the nfl_pro ruling) stays strict.
    const boolText =
      (parser === 'parse_on3_rdb' || parser === 'parse_cbs_standings') &&
      py.dtypes[k] === 'String' &&
      py.rows.some((r) => r[c] === 'True' || r[c] === 'False') &&
      py.rows.every((r) => nil(r[c]) || ['True', 'False', 'nan'].includes(r[c]));
    const v = rows
      .map((r) => r[c])
      .find((x) => !nil(x) && !sameType(x, py.dtypes[k], c) && !(boolText && typeof x === 'boolean'));
    if (v !== undefined) bad.push(`${c}: py ${py.dtypes[k]}, JS ${typeof v} ${JSON.stringify(String(v)).slice(0, 40)}`);
  });
  bad.should.eql([], `${label}: JS value types disagree with sdv-py's dtypes`);
  py.rows.forEach((pr, i) => {
    for (const c of py.columns) {
      same(rows[i][c], pr[c], c).should.equal(
        true,
        `${label}[${i}].${c}: js=${JSON.stringify(rows[i][c])?.slice(0, 120)} py=${JSON.stringify(pr[c])?.slice(0, 120)}`
      );
    }
  });
}
