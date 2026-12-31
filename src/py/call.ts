/**
 * One call of a family translated from sportsdataverse-py: this package's parameter object in, the
 * decoded body or this package's row objects out, and its error classes for Python's.
 */
import { warnOnce } from '../core/deprecation.js';
import { AssetFetchError, InvalidParameterError, SdvError, redactSecrets } from '../core/errors.js';
import { idColumnsToStrings } from '../core/int64.js';
import type { WrapperDef } from '../core/types.js';
import { type Fn, Kw, OSError, PyException, PySet, TypeError, ValueError, callf, entries, isDict, list, sigOf, str, typeName } from './core.js';
import { DateOnly, DateTime, Time } from './datetime.js';
import { type Send, at, drive } from './http.js';
import { json } from './lib.js';
import { DataFrame } from './polars.js';

export interface PyFamily {
  /** The generated request functions, by Python name. */
  calls: Record<string, unknown>;
  parsers: Record<string, unknown>;
}

/** A Python value as plain JSON-like data: tuples and sets as arrays, dates as ISO text. */
export function plain(v: unknown): unknown {
  if (v === undefined) return null;
  if (typeof v === 'bigint') return v.toString();
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v) || v instanceof PySet) return Array.from(v as Iterable<unknown>, plain);
  if (v instanceof DateTime) return iso(v);
  if (v instanceof DateOnly || v instanceof Time) return v.isoformat();
  if (isDict(v)) return Object.fromEntries(Array.from(entries(v), ([k, x]) => [str(k), plain(x)]));
  if (v instanceof DataFrame) return rows(v);
  if (typeof (v as Record<string, unknown>).__len__ === 'function') return list(v).map(plain);
  return v;
}
/** An instant in UTC ends in `Z`; a wall-clock time without a zone has none. */
function iso(d: DateTime): string {
  const s = d.isoformat();
  return d.tzinfo && d.offset() === 0 ? s.replace(/\+00:00$/, 'Z') : s;
}
/** A frame as row objects: ids that are whole numbers as text, a nested value as JSON text. */
export function rows(f: DataFrame): Record<string, unknown>[] {
  const cols = [...f.cols.values()];
  const out: Record<string, unknown>[] = Array.from({ length: f.height }, () => ({}));
  for (const c of cols)
    c.values.forEach((v, i) => {
      out[i][c.name] = Array.isArray(v) || isDict(v) ? json.dumps(plain(v)) : typeof v === 'bigint' ? v : plain(v);
    });
  return idColumnsToStrings(out);
}
/** What a parser returned: rows, or one table of rows per name. */
function tables(parsed: unknown): Record<string, unknown>[] | Record<string, Record<string, unknown>[]> {
  if (parsed instanceof DataFrame) return rows(parsed);
  return Object.fromEntries(Array.from(entries(parsed), ([k, f]) => [str(k), rows(f as DataFrame)]));
}
/** Python takes a proxy from an environment variable; here it is the transport's. */
const PROXY_ADVICE = /set [A-Z_]+_PROXY to an http\(s\) proxy URL/;
function translated(e: unknown, name: string, asked = true): unknown {
  if (e instanceof SdvError && PROXY_ADVICE.test(e.message)) e.message = e.message.replace(PROXY_ADVICE, 'send it through a proxy with configure({ transport })');
  if (e instanceof SdvError || !(e instanceof PyException)) return e;
  const text = redactSecrets(`${name}: ${str(e)}`);
  const from = at.get(e) ?? { url: '' };
  if (e instanceof OSError) return new AssetFetchError(text, { ...from, cause: e });
  // before any request, a TypeError is an argument the function does not take
  if (e instanceof ValueError || (!asked && e instanceof TypeError)) return new InvalidParameterError(text, { ...from, cause: e });
  return new SdvError(redactSecrets(`${name}: ${typeName(e)}: ${str(e)}`), { cause: e });
}
const snake = (s: string): string => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
/** What this package reads itself, unless the endpoint has an argument of that name (`lpga_stat_tables` has a `section`). */
const CONTROLS = new Set(['parsed', 'section', 'headers']);

/** Whether a request carries a parameter of this name: in its query, its URL's, or its form or JSON body. */
const sentIt = (s: Send, k: string): boolean =>
  k in s.query || new URL(s.url).searchParams.has(k) || (typeof s.body === 'string' && (new URLSearchParams(s.body).has(k) || s.body.includes(`"${k}":`)));

export async function callPy(family: PyFamily, def: WrapperDef, params: Record<string, unknown>): Promise<unknown> {
  const name = def.publicName ?? `${def.api as string}_${def.short}`;
  const fn = family.calls[name] as Fn;
  const own = new Set(((sigOf(fn) as string).split(',')).filter((n) => !n.startsWith('*')));
  const args: Record<string, unknown> = {};
  const query: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || (CONTROLS.has(k) && !own.has(k))) continue;
    const n = own.has(k) ? k : snake(k);
    if (own.has(n)) args[n] = v;
    else query[k] = v; // sent as it is, like every other family's extra parameters
  }
  for (const p of (family.calls.$required as Record<string, string[]>)[name] ?? []) if (args[p] === undefined || args[p] === null) throw new InvalidParameterError(`${name}: missing required parameter '${p}'`, { url: '' });
  if (Object.keys(query).length) args.params = query;
  const headers = params.headers as Record<string, string> | undefined;
  if (headers && own.has('headers')) args.headers = headers;
  const log: Send[] = [];
  let raw: unknown;
  try {
    raw = await drive(def.api as string, () => callf(fn, [], new Kw(args)), { headers, home: def.host, log });
  } catch (e) {
    throw translated(e, name, log.length > 0);
  } finally {
    for (const k of Object.keys(query)) if (log.length && !log.some((x) => sentIt(x, k))) warnOnce(`param:${name}.${k}`, `${name}() has no argument '${k}'; it was not sent`, { code: 'SDV_UNKNOWN_PARAM' });
  }
  if (!params.parsed) return plain(raw);
  return parsePy(family, def, raw, own.has('section') ? undefined : (params.section as string | undefined));
}
/** The family's own parser on a body; `section` picks one table of several. */
export function parsePy(family: PyFamily, def: WrapperDef, raw: unknown, section?: string): unknown {
  let out: ReturnType<typeof tables>;
  try {
    out = tables(callf(family.parsers[def.parser as string], [raw]));
  } catch (e) {
    throw translated(e, def.parser as string);
  }
  if (section === undefined || Array.isArray(out)) return out;
  if (!(section in out)) throw new InvalidParameterError(`${def.parser as string}: unknown section '${section}'. Choose one of ${JSON.stringify(Object.keys(out))}.`, { url: '' });
  return out[section];
}
