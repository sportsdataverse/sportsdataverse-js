/** sportsdataverse-py's `_parser_common`: JSON records flattened the way pandas' `json_normalize` does it. */
import { Kw, type PyDict, dict_, entries, isDict, m, str } from './core.js';
import { underscore } from './dl_utils.js';
import { json } from './lib.js';
import { DataFrame, Int64, Series, pl } from './polars.js';
import type { Pattern } from './re.js';

type Row = Map<string, unknown>;
/** The parent's fields first, and kept where a child has the same name. */
export function _with_parent_fields(parent: unknown, child: unknown): unknown {
  const out: PyDict = dict_(...entries(parent));
  for (const [k, v] of entries(child)) m(out, 'setdefault', k, v);
  return out;
}
/** One record flattened: its own values first, then each nested object's in document order. */
function flat(rec: unknown, sep: string): Row {
  const out: Row = new Map();
  const nest = (d: unknown, prefix: string): void => {
    for (const [k, v] of entries(d)) {
      const name = prefix ? `${prefix}${sep}${str(k)}` : str(k);
      if (isDict(v)) nest(v, name);
      else out.set(name, v);
    }
  };
  for (const [k, v] of entries(rec)) if (!isDict(v)) out.set(str(k), v);
  for (const [k, v] of entries(rec)) if (isDict(v)) nest(v, str(k));
  return out;
}
/** Columns in order of first appearance; a missing key is null. */
function columns(rows: Row[]): Map<string, unknown[]> {
  const cols = new Map<string, unknown[]>();
  rows.forEach((r, i) => {
    for (const [k, v] of r) {
      let c = cols.get(k);
      if (!c) cols.set(k, (c = Array.from({ length: rows.length }, () => null)));
      c[i] = v;
    }
  });
  return cols;
}
const nested = (v: unknown): unknown => (Array.isArray(v) || isDict(v) ? json.dumps(v) : typeof v === 'number' && Number.isNaN(v) ? null : v);
const kind = (v: unknown): string => typeof v;
function frame(cols: Map<string, unknown[]>, n: number): DataFrame {
  return new DataFrame(
    Array.from(cols, ([name, vs]) => {
      let cells = vs.map(nested);
      if (new Set(cells.filter((v) => v !== null).map(kind)).size > 1) cells = cells.map((v) => (v === null ? null : str(v)));
      return pl.Series(name, cells) as Series;
    }),
    n,
  );
}
/** `json_normalize` of a record or a list of them, nested lists kept as JSON text. */
export function _json_normalize(data: unknown, record_path: unknown = null, sep: unknown = '.', record_prefix: unknown = ''): unknown {
  let recs = isDict(data) ? [data] : (data as unknown[]);
  if (record_path !== null) recs = recs.flatMap((p) => (m(p, 'get', record_path) as unknown[] | null) ?? []);
  const rows = recs.map((r) => flat(r, sep as string));
  const cols = columns(rows);
  return frame(new Map(Array.from(cols, ([k, v]) => [`${record_prefix as string}${k}`, v])), rows.length);
}
export const _rows_frame = (rows: unknown): unknown => frame(columns((rows as unknown[]).map((r) => new Map(Array.from(entries(r), ([k, v]) => [str(k), v])))), (rows as unknown[]).length);
/** Provider records as a frame: snake_case names (the first of two that collide), ids kept as text. */
export function _normalize_rows(rows: unknown, text_ids: unknown): unknown {
  if (!(rows as unknown[] | null)?.length) return new DataFrame([]);
  const recs = (rows as unknown[]).map((r) => flat(r, '_'));
  const cols = new Map<string, unknown[]>();
  for (const [k, v] of columns(recs)) if (!cols.has(underscore(k))) cols.set(underscore(k), v);
  const df = frame(cols, recs.length);
  const ids = [...df.cols.values()].filter((s) => (text_ids as Pattern).search(s.name) && s.dtype.kind !== 'String').map((s) => {
    const whole = s.dtype.is_float() ? (m(s, "cast", Int64, new Kw({ strict: false })) as Series) : s;
    return new Series(s.name, pl.String, whole.values.map((v) => (v === null ? null : typeof v === 'boolean' ? String(v) : str(v))));
  });
  return ids.length ? df.with_columns(ids) : df;
}
