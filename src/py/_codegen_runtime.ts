/** The parts of sportsdataverse-py's `_codegen_runtime` the generated code calls. */
import { type Fn, Kw, OSError, ValueError, bind, dict_, entries, funcName, get, getattr, hasattr, isDict, isExc, kwargs as plain, m, named, repr, sig, sigOf, str, typeName } from './core.js';
import { AssetFetchError, NoDataError, SchemaDriftWarning, _error_envelope_code, _redact_secrets } from './errors.js';
import { type Response, download } from './http.js';
import { json, urllib_parse, warnings } from './lib.js';
import { DataFrame, type DType, Int64, type Series, pl } from './polars.js';

/** The game a set of rows is from, for a warning. */
export function _page_of(rows: unknown): string {
  if (!Array.isArray(rows) || !rows.length || !rows.every(isDict)) return '';
  for (const key of ['match_id', 'game_id', 'game_cms_id']) {
    const v = m(rows[0], 'get', key);
    if (typeof v !== 'object' && rows.every((r) => m(r, 'get', key) === v)) return `${key} ${str(v)}: `;
  }
  return '';
}
/** `pl.from_dicts` that never raises: an odd cell is null and an unreadable table empty, each with a warning. */
export function _from_rows(rows: unknown): unknown {
  let rs = rows as unknown[];
  let problem = '';
  let df: unknown;
  try {
    const odd = [...new Set(rs.flatMap((r) => Array.from(entries(r)).filter(([, v]) => Array.isArray(v) || isDict(v)).map(([k]) => k as string)))].sort();
    if (odd.length) {
      rs = rs.map((r) => Object.fromEntries(Array.from(entries(r), ([k, v]) => [k, Array.isArray(v) || isDict(v) ? null : v])));
      problem = `a list or object in ${repr(odd)}, where a plain value belongs, is null`;
    }
    df = pl.from_dicts(rs, new Kw({ infer_schema_length: null, strict: false }));
  } catch (e) {
    df = new DataFrame([]);
    problem = `the rows could not be read, so the table is empty (${typeName(e)})`;
  }
  if (problem) warnings.warn(`${_page_of(rs)}${problem}`);
  return df;
}
/** Id columns as whole numbers, a column with any other value left as it came. */
export function _cast_ids_int64(df: unknown, cols: unknown, dtype: unknown = Int64): unknown {
  let out = df as DataFrame;
  for (const c of cols as string[]) {
    const col = out.cols.get(c);
    if (!col || col.dtype.__eq__(dtype)) continue;
    let src = col;
    if (src.dtype.kind === 'String') src = src.with(src.values.map((v) => (v as string | null)?.trim() || null));
    const cast = m(src, 'cast', dtype, new Kw({ strict: false })) as Series;
    const nulls = (s: Series): number => s.values.filter((v) => v === null).length;
    if (nulls(cast) !== nulls(src)) continue;
    if (!src.dtype.is_integer()) {
      const back = m(cast, 'cast', src.dtype, new Kw({ strict: false })) as Series;
      if (!back.values.every((v, i) => v === src.values[i])) continue;
    }
    out = out.with_columns(cast);
  }
  return out;
}
export function _cast_id_columns(df: unknown, where: unknown, text_ids: unknown = []): unknown {
  const f = df as DataFrame;
  const skip = new Set(text_ids as Iterable<unknown>);
  const cols = (f.columns as string[]).filter((c) => (c === 'id' || c.endsWith('_id')) && !skip.has(c));
  const out = _cast_ids_int64(f, cols) as DataFrame;
  const refused = cols.filter((c) => !out.column(c).dtype.__eq__(Int64) && out.column(c).dtype.kind !== 'Null');
  if (refused.length) warnings.warn(`${str(where)}: id columns ${repr(refused)} hold values that are not integer ids; kept as they came`, SchemaDriftWarning);
  return out;
}
/** pandas is a Python choice; the rows are the same either way. */
export const _as_pandas = (df: unknown): unknown => df;
export const _pandas_ids = (df: unknown, out: unknown = null): unknown => out ?? df;
export type { DType };

// ---------------------------------------------------------------- fetching: the shared error vocabulary

export const _CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
/** Host and path of a URL: a query string can hold a key, so messages never have it. */
export function _where(url: unknown): string {
  const p = urllib_parse.urlsplit(url);
  return `${p.netloc}${p.path}`;
}
export const _excerpt = (s: unknown): string => ((s as string | null) ?? '').split(/\s+/).filter(Boolean).join(' ').slice(0, 200);
export class _NoContent extends NoDataError {}
/** Python's `_check_status`: 404 is no data, 400 and 422 a wrong request, any other failure a failed fetch. */
export function _check_status(url: unknown, status: unknown, text: unknown = '', label: unknown = null): void {
  const n = Number(status);
  if (n >= 200 && n < 300) return;
  const where = label === null ? _where(url) : str(label);
  if (n === 404) throw new NoDataError([`${where} answered HTTP 404`]);
  if (n === 400 || n === 422) throw new ValueError(_redact_secrets(`${where} rejected the request: HTTP ${n}: ${_excerpt(text)}`));
  throw new AssetFetchError([`${where} answered HTTP ${str(status)}: ${_excerpt(text)}`]);
}
export function _check_no_content(status: unknown): void {
  if (status === 204 || status === 205) throw new _NoContent([`answered HTTP ${status}: no content`]);
}
/** The arguments the wrapped getter was called with, whichever way it was called. */
const passOn = (f: unknown, run: (call: () => unknown) => unknown): unknown => {
  const g: Fn = (...a) => run(() => (f as Fn)(...a));
  const s = sigOf(f);
  return named(s === undefined ? g : sig(g, s), funcName(f));
};
export const _no_content_is_empty = (f: unknown): unknown =>
  passOn(f, (call) => {
    try {
      return call();
    } catch (e) {
      if (e instanceof _NoContent) return {};
      throw e;
    }
  });
const unknownAnswer = (where: unknown, e: unknown): never => {
  if (e instanceof _NoContent) throw new AssetFetchError([`${str(where)}: the lookup ${str(e)}, so the answer is unknown`]);
  throw e;
};
export const _no_content_is_unknown = (f: unknown): unknown =>
  passOn(f, (call) => {
    try {
      return call();
    } catch (e) {
      return unknownAnswer(funcName(f), e);
    }
  });
/** A `with` block: `on` sees the error that ends it. */
const block = (on: (e: unknown) => void): unknown => ({
  __enter__: () => null,
  __exit__: (ty: unknown, e: unknown) => {
    if (ty !== null) on(e);
    return false;
  },
});
export const _no_content_unknown = (where: unknown): unknown => block((e) => unknownAnswer(where, e));
export const _transport_errors = (url: unknown): unknown =>
  block((e) => {
    if (isExc(e, OSError)) throw Object.assign(new AssetFetchError([`${_where(url)}: fetch failed after retries: ${typeName(e)}`]), { __cause__: e });
  });
export function _no_content_transport(transport: unknown = null): unknown {
  return sig((kw: unknown): unknown => {
    const r = callTransport(transport ?? download, new Kw(plain(kw)));
    _check_no_content(getattr(r, 'status_code', null));
    return r;
  }, '**kwargs');
}
export function _check_response(resp: unknown, url: unknown): void {
  if (resp === null) throw new AssetFetchError([`${_where(url)}: no response`]);
  const status = getattr(resp, 'status_code', 200);
  if (!(Number(status) >= 200 && Number(status) < 300)) _check_status(url, status, getattr(resp, 'text', ''));
}
export function _text_body(resp: unknown, url: unknown, html: unknown = true): string {
  _check_response(resp, url);
  const text = (getattr(resp, 'text', '') as string | null) ?? '';
  const status = getattr(resp, 'status_code', 200);
  if (!text.trim() && status !== 204 && status !== 205) throw new AssetFetchError([`${_where(url)} answered HTTP ${str(status)} with an empty body`]);
  if (!html && text.replace(/^[\ufeff \t\r\n]+/, '').replace(/^\u00ef\u00bb\u00bf/, '').trimStart().startsWith('<')) throw new AssetFetchError([`${_where(url)} answered HTTP ${str(status)} with a page, not data: ${_excerpt(text)}`]);
  return text;
}
function _json_data(url: unknown, status: unknown, body: unknown): unknown {
  if (typeof body === 'string' && _where(url).startsWith('api.openligadb.de/getlastchangedate/')) return body;
  if (!isDict(body) && !Array.isArray(body)) throw new AssetFetchError([`${_where(url)} answered HTTP ${str(status)} with a JSON ${typeName(body)}, not an object or array: ${_excerpt(json.dumps(body))}`]);
  const code = _error_envelope_code(body);
  if (code !== null) _check_status(url, code, str(get(body, 'message')), `${_where(url)} (a 2xx error envelope)`);
  return body;
}
export function _json_text(url: unknown, status: unknown, text: unknown): unknown {
  _check_status(url, status, text);
  if (status === 204 || status === 205) return {};
  if (!((text as string | null) ?? '').trim()) throw new AssetFetchError([`${_where(url)} answered HTTP ${str(status)} with an empty body`]);
  let body: unknown;
  try {
    body = json.loads(text);
  } catch (e) {
    if (!isExc(e, ValueError)) throw e;
    throw new AssetFetchError([`${_where(url)} answered HTTP ${str(status)} with a non-JSON body: ${_excerpt(text)}`]);
  }
  return _json_data(url, status, body);
}
export function _json_body(resp: unknown, url: unknown): unknown {
  _check_response(resp, url);
  const status = getattr(resp, 'status_code', 200);
  let body: unknown;
  try {
    body = (resp as Response).json();
  } catch (e) {
    if (!isExc(e, ValueError)) throw e;
    return _json_text(url, status, getattr(resp, 'text', ''));
  }
  return _json_data(url, status, body);
}
export function _json_collection(body: unknown, url: unknown): unknown {
  if (isDict(body) || Array.isArray(body)) return body;
  throw new AssetFetchError([`${_where(url)} expected a JSON object or array`]);
}
function truncated(resp: unknown): boolean {
  const status = Number(getattr(resp, 'status_code', 200));
  const text = str(getattr(resp, 'text', '')).trimStart();
  if (!(status >= 200 && status < 300 && /^[{[]/.test(text))) return false;
  try {
    json.loads(text);
    return false;
  } catch {
    return true;
  }
}
/** A JSON body; one cut short in transit is asked for again, twice. */
export function _download_json(transport: unknown, url: unknown, kw: unknown = {}): unknown {
  for (let i = 0; ; i++) {
    let resp: unknown;
    try {
      resp = callTransport(transport, new Kw({ url, ...plain(kw) }));
    } catch (e) {
      if (!isExc(e, OSError)) throw e;
      throw Object.assign(new AssetFetchError([`${_where(url)}: fetch failed after retries: ${typeName(e)}`]), { __cause__: e });
    }
    try {
      return _json_body(resp, url);
    } catch (e) {
      if (!(e instanceof AssetFetchError) || i === 2 || !truncated(resp)) throw e;
    }
  }
}
const callTransport = (f: unknown, k: Kw): unknown => (sigOf(f) === undefined ? (f as Fn)(k) : (f as Fn)(...bind(sigOf(f) as string, [], k.v)));
const sent = (d: unknown): unknown => (isDict(d) ? dict_(...Array.from(entries(d)).filter(([, v]) => v !== null)) : d);
export function _get(url: unknown, params: unknown = null, data: unknown = null, body: unknown = null, transport: unknown = null, kw: unknown = {}): unknown {
  const k: Record<string, unknown> = { ...plain(kw), params: sent(params ?? {}) };
  if (data !== null) k.data = sent(data);
  if (body !== null) k.json_body = sent(body);
  return _download_json(transport ?? download, url, k);
}
sig(_get, 'url,params,data,json,*,transport,**kwargs');
sig(_download_json, 'transport,url,**kwargs');
/** One value as it goes into a URL. */
export function _wire_text(v: unknown): string {
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (v !== null && typeof v !== 'string' && (Array.isArray(v) || isDict(v) || hasattr(v, '__iter__'))) throw new ValueError(`expected a single value, got ${typeName(v)} ${repr(v)}`);
  return str(v);
}
export const _path_seg = (v: unknown): string => urllib_parse.quote(_wire_text(v), '');
/** Python answers an empty frame with the documented columns; rows are empty either way. */
export const _documented_empty = (_name: unknown, _arrow: unknown = false): unknown => (f: unknown) => {
  const own = sigOf(f) as string;
  return named(sig((...a: unknown[]) => (f as Fn)(...a), `${own},${own.includes('*') ? '' : '*,'}documented_table`), funcName(f));
};
export const _integral = (v: unknown): number | null => ((typeof v === 'number' && Number.isInteger(v)) || typeof v === 'bigint' ? (v as number) : null);
