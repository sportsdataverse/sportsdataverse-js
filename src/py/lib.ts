/** The other Python library modules the generated code uses, each under its Python name. */
import { gunzipSync, inflateRawSync, inflateSync } from 'node:zlib';
import { decodeHTML } from 'entities';
import {
  type Fn, KeyError, Kw, NamedTuple, NotImplementedError, OSError, PyDict, PyException, PySet, PyTuple, RuntimeError, type PyType, TypeError, ValueError, bytes_, callf, cmp, dict,
  dict_, entries, float, floatRepr, funcName, get, hash, heldLocks, int, isDict, isinstance, iter, list, mkType, named, named as rename, onReset, points, pyClass, repr, sig, sigOf, spread, str, t, takeKw, tuple_, units, typeName, library, wholeNumber,
} from './core.js';

const kwOf = (a: unknown[]): Record<string, unknown> => takeKw(a) ?? {};

// ---------------------------------------------------------------- json

class JSONDecodeError extends ValueError {
  constructor(
    readonly msg: string,
    doc: string,
    readonly pos: number,
  ) {
    const line = doc.slice(0, pos).split('\n');
    const last = line[line.length - 1];
    super(`${msg}: line ${line.length} column ${points(last, last.length) + 1} (char ${points(doc, pos)})`);
    this.name = 'JSONDecodeError';
  }
}
const NUM = /-?(?:0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/y;
const CHUNK = /[^"\\\u0000-\u001f]*/y;
const WORDS: [string, unknown][] = [['null', null], ['true', true], ['false', false], ['NaN', NaN], ['Infinity', Infinity], ['-Infinity', -Infinity]];
const ESCAPES: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
/** An object whose keys JavaScript would reorder (or that repeats a key) becomes a `PyDict`. */
const ORDERLY = /^(?:0|[1-9]\d{0,9})$/;
class Reader {
  at: number;
  constructor(
    readonly s: string,
    at = 0,
  ) {
    this.at = at;
  }
  skip(): void {
    for (let c = this.s.charCodeAt(this.at); c === 32 || c === 10 || c === 13 || c === 9; c = this.s.charCodeAt(this.at)) this.at++;
  }
  fail(m: string, at = this.at): never {
    throw new JSONDecodeError(m, this.s, at);
  }
  value(): unknown {
    const s = this.s;
    const c = s[this.at];
    if (c === '"') return this.string();
    if (c === '{') {
      const start = this.at++;
      const keys: string[] = [];
      const vals: unknown[] = [];
      let odd = false;
      this.skip();
      if (s[this.at] === '}') this.at++;
      else {
        for (;;) {
          if (s[this.at] !== '"') this.fail('Expecting property name enclosed in double quotes');
          const k = this.string();
          odd ||= ORDERLY.test(k) || k === '__proto__';
          this.skip();
          if (s[this.at] !== ':') this.fail("Expecting ':' delimiter");
          this.at++;
          this.skip();
          keys.push(k);
          vals.push(this.value());
          this.skip();
          if (s[this.at] === '}') {
            this.at++;
            break;
          }
          if (s[this.at] !== ',') this.fail("Expecting ',' delimiter");
          this.at++;
          this.skip();
        }
      }
      void start;
      if (odd) return dict_(...keys.map((k, i) => [k, vals[i]] as [unknown, unknown]));
      const o: Record<string, unknown> = {};
      for (let i = 0; i < keys.length; i++) o[keys[i]] = vals[i];
      return o;
    }
    if (c === '[') {
      this.at++;
      const out: unknown[] = [];
      this.skip();
      if (s[this.at] === ']') {
        this.at++;
        return out;
      }
      for (;;) {
        this.skip();
        out.push(this.value());
        this.skip();
        if (s[this.at] === ']') {
          this.at++;
          return out;
        }
        if (s[this.at] !== ',') this.fail("Expecting ',' delimiter");
        this.at++;
      }
    }
    if (c > '9' || c === '-')
      for (const [w, v] of WORDS)
        if (s.startsWith(w, this.at)) {
          this.at += w.length;
          return v;
        }
    NUM.lastIndex = this.at;
    const n = NUM.exec(s);
    if (!n) this.fail('Expecting value');
    this.at += n[0].length;
    return n[1] || n[2] ? Number(n[0]) : wholeNumber(n[0]);
  }
  string(): string {
    const s = this.s;
    const start = this.at++;
    let out = '';
    for (;;) {
      CHUNK.lastIndex = this.at;
      const m = (CHUNK.exec(s) as RegExpExecArray)[0];
      out += m;
      this.at += m.length;
      const c = s[this.at];
      if (c === undefined) this.fail('Unterminated string starting at', start);
      if (c === '"') {
        this.at++;
        return out;
      }
      if (c !== '\\') this.fail('Invalid control character at');
      const e = s[this.at + 1];
      if (e === 'u') {
        const h = s.slice(this.at + 2, this.at + 6);
        if (!/^[0-9a-fA-F]{4}$/.test(h)) this.fail('Invalid \\uXXXX escape', this.at + 1);
        out += String.fromCharCode(parseInt(h, 16));
        this.at += 6;
      } else {
        if (!(e in ESCAPES)) this.fail('Invalid \\escape', this.at);
        out += ESCAPES[e];
        this.at += 2;
      }
    }
  }
}
const ascii = (s: string): string => s.replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
function quote_(s: string, asciiOnly: boolean): string {
  const q = JSON.stringify(s).replace(/\\u([0-9a-f]{4})/g, (all, h: string) => (parseInt(h, 16) >= 0xd800 && !asciiOnly ? String.fromCharCode(parseInt(h, 16)) : all));
  return asciiOnly ? ascii(q) : q;
}
interface Dump {
  ascii: boolean;
  item: string;
  key: string;
  dflt: unknown;
  sort: boolean;
  indent: string | null;
}
function dump(x: unknown, o: Dump, depth: number): string {
  if (x === null || x === undefined) return 'null';
  if (typeof x === 'string') return quote_(x, o.ascii);
  if (typeof x === 'boolean') return String(x);
  if (typeof x === 'bigint') return x.toString();
  if (typeof x === 'number') return Number.isNaN(x) ? 'NaN' : !Number.isFinite(x) ? (x > 0 ? 'Infinity' : '-Infinity') : floatRepr(x);
  const nl = o.indent === null ? '' : `\n${o.indent.repeat(depth + 1)}`;
  const end = o.indent === null ? '' : `\n${o.indent.repeat(depth)}`;
  if (Array.isArray(x)) return x.length ? `[${nl}${x.map((v) => dump(v, o, depth + 1)).join(o.item + nl)}${end}]` : '[]';
  if (isDict(x)) {
    let es = Array.from(entries(x));
    if (o.sort) es = es.sort((a, b) => cmp(a[0], b[0]));
    const parts = es.map(([k, v]) => {
      if (k !== null && typeof k === 'object') throw new TypeError(`keys must be str, int, float, bool or None, not ${typeName(k)}`);
      return quote_(typeof k === 'string' ? k : k === null ? 'null' : typeof k === 'boolean' ? String(k) : str(k), o.ascii) + o.key + dump(v, o, depth + 1);
    });
    return parts.length ? `{${nl}${parts.join(o.item + nl)}${end}}` : '{}';
  }
  if (o.dflt) return dump(callf(o.dflt, [x]), o, depth);
  throw new TypeError(`Object of type ${typeName(x)} is not JSON serializable`);
}
const decoder = library({
  raw_decode: (s: unknown, idx: unknown = 0): unknown => {
    const r = new Reader(s as string, units(s as string, Number(idx)));
    const v = r.value();
    return tuple_(v, points(s as string, r.at));
  },
  decode: (s: unknown): unknown => json.loads(s),
});
export const json = {
  JSONDecodeError,
  JSONDecoder: (): unknown => decoder,
  loads: (s: unknown): unknown => {
    const x = s instanceof Uint8Array ? new TextDecoder().decode(s) : s;
    if (typeof x !== 'string') throw new TypeError(`the JSON object must be str, bytes or bytearray, not ${typeName(s)}`);
    const r = new Reader(x);
    r.skip();
    const v = r.value();
    r.skip();
    if (r.at < x.length) r.fail('Extra data');
    return v;
  },
  dumps: (...a: unknown[]): string => {
    const k = kwOf(a);
    const sep = k.separators ? (k.separators as string[]) : null;
    const ind = k.indent === undefined || k.indent === null ? null : typeof k.indent === 'string' ? k.indent : ' '.repeat(Number(k.indent));
    return dump(a[0], { ascii: k.ensure_ascii === undefined || t(k.ensure_ascii), item: sep ? sep[0] : ind === null ? ', ' : ',', key: sep ? sep[1] : ': ', dflt: k.default ?? null, sort: t(k.sort_keys), indent: ind }, 0);
  },
};

// ---------------------------------------------------------------- math, time, random

export const math = {
  inf: Infinity,
  nan: NaN,
  pi: Math.PI,
  isfinite: (x: unknown): boolean => Number.isFinite(float(x)),
  isnan: (x: unknown): boolean => Number.isNaN(float(x)),
  isinf: (x: unknown): boolean => Math.abs(float(x)) === Infinity,
  floor: (x: unknown): number => int(Math.floor(float(x))),
  ceil: (x: unknown): number => int(Math.ceil(float(x))),
  trunc: (x: unknown): number => int(x),
  sqrt: (x: unknown): number => Math.sqrt(float(x)),
  hypot: (...x: unknown[]): number => Math.hypot(...x.map(float)),
  atan2: (y: unknown, x: unknown): number => Math.atan2(float(y), float(x)),
  degrees: (x: unknown): number => (float(x) * 180) / Math.PI,
  radians: (x: unknown): number => (float(x) * Math.PI) / 180,
};

// ---------------------------------------------------------------- warnings, logging

let quiet = 0;
export const warnings = {
  warn: (...a: unknown[]): null => {
    const cat = a[1] instanceof Kw ? a[1].v.category : a[1];
    if (quiet) return null;
    const type = cat ? repr(cat).replace(/^<class '|'>$/g, '') : 'UserWarning';
    const message = str(a[0]);
    const proc = (globalThis as { process?: { emitWarning?: (m: string, o: { type: string }) => void } }).process;
    if (proc?.emitWarning) proc.emitWarning(message, { type });
    else console.warn(`${type}: ${message}`);
    return null;
  },
  simplefilter: (): null => null,
  filterwarnings: (): null => null,
  catch_warnings: (): unknown => ({
    __enter__: (): unknown => {
      quiet++;
      return null;
    },
    __exit__: (): boolean => {
      quiet--;
      return false;
    },
  }),
};
const silent = { debug: (): null => null, info: (): null => null, warning: (): null => null, error: (): null => null, addHandler: (): null => null };
export const logging = { getLogger: (_n?: unknown): unknown => library({ ...silent, __repr__: () => '<Logger>', handlers: [] }), NullHandler: (): unknown => null };

// ---------------------------------------------------------------- collections, itertools, functools

export class Counter_ extends PyDict {
  constructor(it?: unknown) {
    super();
    if (it === undefined) return;
    if (isDict(it)) for (const [k, v] of entries(it)) this.set(k, v);
    else for (const x of iter(it)) this.set(x, Number(this.map.get(hash(x))?.[1] ?? 0) + 1);
  }
  override missing(): unknown {
    return 0;
  }
  override copy(): PyDict {
    return new Counter_(this);
  }
  most_common(n: unknown = null): unknown[] {
    const all = Array.from(entries(this), ([k, v]) => tuple_(k, v)).sort((a, b) => Number(b[1]) - Number(a[1]));
    return n === null ? all : all.slice(0, Number(n));
  }
  total(): number {
    return Array.from(entries(this)).reduce((s, [, v]) => s + Number(v), 0);
  }
  elements(): unknown[] {
    return Array.from(entries(this)).flatMap(([k, v]) => Array.from({ length: Number(v) }, () => k));
  }
  private each(o: Counter_, f: (a: number, b: number) => number): Counter_ {
    const r = new Counter_();
    for (const [k, v] of entries(this)) r.set(k, f(Number(v), Number(get(o, k))));
    for (const [k, v] of entries(o)) if (!this.map.has(hash(k))) r.set(k, f(0, Number(v)));
    for (const [h, e] of r.map) if (!(Number(e[1]) > 0)) r.map.delete(h);
    return r;
  }
  __add__(o: unknown): unknown {
    return o instanceof Counter_ ? this.each(o, (a, b) => a + b) : undefined;
  }
  __sub__(o: unknown): unknown {
    return o instanceof Counter_ ? this.each(o, (a, b) => a - b) : undefined;
  }
  __repr__(): string {
    return this.size ? `Counter(${repr(dict_(...(this.most_common() as [unknown, unknown][])))})` : 'Counter()';
  }
}
export class DefaultDict extends PyDict {
  constructor(private readonly make: unknown = null) {
    super();
  }
  override missing(k: unknown): unknown {
    if (this.make === null) throw new KeyError(k);
    const v = callf(this.make, []);
    this.set(k, v);
    return v;
  }
  override copy(): PyDict {
    const d = new DefaultDict(this.make);
    for (const [k, v] of entries(this)) d.set(k, v);
    return d;
  }
}
export const collections = {
  Counter: pyClass(Counter_, 'Counter'),
  defaultdict: pyClass(DefaultDict, 'defaultdict'),
  OrderedDict: (...a: unknown[]): unknown => dict(...a),
  deque: (it?: unknown): unknown[] => list(it),
};
const hasMethod = (x: unknown, n: string): boolean => x !== null && typeof x === 'object' && typeof (x as Record<string, unknown>)[n] === 'function';
const isSeq = (x: unknown): boolean => typeof x === 'string' || Array.isArray(x) || x instanceof Uint8Array;
const abc = (name: string, test: (x: unknown) => boolean): PyType => mkType(name, () => { throw new NotImplementedError(name); }, test);
export const collections_abc = {
  Mapping: abc('Mapping', isDict),
  MutableMapping: abc('MutableMapping', isDict),
  Sequence: abc('Sequence', isSeq),
  Iterable: abc('Iterable', (x) => isSeq(x) || isDict(x) || x instanceof PySet || hasMethod(x, '__iter__') || (x !== null && typeof x === 'object' && Symbol.iterator in x)),
  Set: abc('Set', (x) => x instanceof PySet),
  Callable: abc('Callable', (x) => typeof x === 'function'),
};
export const itertools = {
  chain: Object.assign(function* (...its: unknown[]): Generator<unknown> {
    for (const it of its) yield* iter(it);
  }, {
    *from_iterable(its: unknown): Generator<unknown> {
      for (const it of iter(its)) yield* iter(it);
    },
  }),
  *islice(it: unknown, ...a: unknown[]): Generator<unknown> {
    const [from, to, step] = a.length === 1 ? [0, a[0], 1] : [a[0] ?? 0, a[1], a[2] ?? 1];
    const end = to === null ? Infinity : Number(to);
    let i = 0;
    let want = Number(from);
    if (want >= end) return;
    for (const src = iter(it); i < end; i++) {
      const n = src.next();
      if (n.done) return;
      if (i === want) {
        yield n.value;
        want += Number(step);
        if (want >= end) return;
      }
    }
  },
  *pairwise(it: unknown): Generator<unknown> {
    let last: unknown;
    let any = false;
    for (const x of iter(it)) {
      if (any) yield tuple_(last, x);
      last = x;
      any = true;
    }
  },
  *product(...a: unknown[]): Generator<unknown> {
    const k = kwOf(a);
    let pools = a.map(list);
    const n = Number(k.repeat ?? 1);
    pools = Array.from({ length: n }, () => pools).flat();
    const walk = function* (i: number, row: unknown[]): Generator<unknown> {
      if (i === pools.length) yield tuple_(...row);
      else for (const x of pools[i]) yield* walk(i + 1, [...row, x]);
    };
    yield* walk(0, []);
  },
  *combinations(it: unknown, r: unknown): Generator<unknown> {
    const p = list(it);
    const walk = function* (from: number, row: unknown[]): Generator<unknown> {
      if (row.length === Number(r)) yield tuple_(...row);
      else for (let i = from; i < p.length; i++) yield* walk(i + 1, [...row, p[i]]);
    };
    yield* walk(0, []);
  },
  *groupby(it: unknown, key: unknown = null): Generator<unknown> {
    const f = key instanceof Kw ? key.v.key : key;
    let rows: unknown[] = [];
    let last: unknown;
    for (const x of iter(it)) {
      const k = f === null ? x : callf(f, [x]);
      if (rows.length && cmpSame(k, last)) rows.push(x);
      else {
        if (rows.length) yield tuple_(last, rows[Symbol.iterator]());
        rows = [x];
        last = k;
      }
    }
    if (rows.length) yield tuple_(last, rows[Symbol.iterator]());
  },
  *zip_longest(...a: unknown[]): Generator<unknown> {
    const fill = kwOf(a).fillvalue ?? null;
    const ls = a.map(list);
    for (let i = 0; i < Math.max(0, ...ls.map((x) => x.length)); i++) yield tuple_(...ls.map((x) => (i < x.length ? x[i] : fill)));
  },
  *accumulate(it: unknown): Generator<unknown> {
    let s: number | null = null;
    for (const x of iter(it)) yield (s = s === null ? Number(x) : s + Number(x));
  },
  *count(start: unknown = 0, step: unknown = 1): Generator<unknown> {
    for (let i = Number(start); ; i += Number(step)) yield i;
  },
};
const cmpSame = (a: unknown, b: unknown): boolean => hash(a) === hash(b);
/** A cache of one function's answers; one that failed is not kept. */
function lru(f: unknown, max: number): unknown {
  const kept = new Map<unknown, unknown>();
  onReset(() => kept.clear());
  const g: Fn = (...a) => {
    const key = hash(tuple_(...a.map((x) => (x instanceof Kw ? tuple_(...Object.entries(x.v).map(([k, v]) => tuple_(k, v))) : (x ?? null)))));
    if (kept.has(key)) {
      const v = kept.get(key);
      kept.delete(key);
      kept.set(key, v);
      return v;
    }
    const v = (f as Fn)(...a);
    kept.set(key, v);
    if (kept.size > max) kept.delete(kept.keys().next().value);
    return v;
  };
  const s = sigOf(f);
  rename(g, funcName(f));
  if (s !== undefined) sig(g, s);
  return Object.assign(g, {
    cache_clear: () => {
      kept.clear();
      return null;
    },
    __wrapped__: f,
  });
}
export const functools = {
  lru_cache: (a?: unknown): unknown => (typeof a === 'function' ? lru(a, 128) : (f: unknown) => lru(f, a instanceof Kw ? Number(a.v.maxsize ?? Infinity) : Number(a ?? Infinity))),
  cache: (f: unknown): unknown => lru(f, Infinity),
  partial: (f: unknown, ...a: unknown[]): unknown => {
    const k = kwOf(a);
    return (...b: unknown[]) => {
      const j = kwOf(b);
      return callf(f, [...a, ...b], new Kw({ ...k, ...j }));
    };
  },
  /** The wrapper answers to the wrapped function's name and is called with its arguments. */
  wraps: (f: unknown): unknown => (g: unknown) => {
    const own = sigOf(f);
    if (own === undefined) return Object.assign(named(g, funcName(f)) as object, { __wrapped__: f });
    const h: Fn = (...a) => {
      const [pos, k] = spread(own, a);
      return callf(g, pos, k);
    };
    return Object.assign(sig(named(h, funcName(f)), own) as object, { __wrapped__: f });
  },
  reduce: (f: unknown, it: unknown, init?: unknown): unknown => list(it).reduce((a, b) => callf(f, [a, b]), ...((init === undefined ? [] : [init]) as [unknown])),
};

// ---------------------------------------------------------------- urls

const Q = /[^A-Za-z0-9_.~-]/g;
const enc = (s: string, safe: string): string => s.replace(/[\s\S]/gu, (c) => (safe.includes(c) ? c : c.replace(Q, (x) => Array.from(new TextEncoder().encode(x), (b) => `%${b.toString(16).toUpperCase().padStart(2, '0')}`).join(''))));
const unq = (s: string): string => s.replace(/(?:%[0-9a-fA-F]{2})+/g, (h) => new TextDecoder().decode(Uint8Array.from(h.slice(1).split('%'), (x) => parseInt(x, 16))));
export class SplitResult extends NamedTuple {
  static override $fields = ['scheme', 'netloc', 'path', 'query', 'fragment'];
  get scheme(): string {
    return this[0] as string;
  }
  get netloc(): string {
    return this[1] as string;
  }
  get path(): string {
    return this[2] as string;
  }
  get query(): string {
    return this[3] as string;
  }
  get fragment(): string {
    return this[4] as string;
  }
  get hostname(): string | null {
    const h = this.netloc.replace(/^.*@/, '');
    return (h.startsWith('[') ? h.slice(1).split(']')[0] : h.split(':')[0]).toLowerCase() || null;
  }
  get port(): number | null {
    const p = /:(\d+)$/.exec(this.netloc.replace(/^.*[@\]]/, ''));
    return p ? Number(p[1]) : null;
  }
  get username(): string | null {
    return this.netloc.includes('@') ? this.netloc.replace(/@[^@]*$/, '').split(':')[0] : null;
  }
  geturl(): string {
    return unsplit(this);
  }
  override _replace(k: Kw): SplitResult {
    return new SplitResult(['scheme', 'netloc', 'path', 'query', 'fragment'].map((n, i) => k.v[n] ?? this[i]));
  }
}
function urlsplit(u: unknown): SplitResult {
  let s = str(u ?? '').replace(/^[\x00-\x20]+|[\t\n\r]/g, '');
  const cut = (c: string): string => {
    const i = s.indexOf(c);
    if (i < 0) return '';
    const r = s.slice(i + 1);
    s = s.slice(0, i);
    return r;
  };
  let scheme = '';
  const m = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(s);
  if (m) {
    scheme = m[1].toLowerCase();
    s = s.slice(m[0].length);
  }
  let netloc = '';
  if (s.startsWith('//')) {
    const e = s.slice(2).search(/[/?#]/);
    netloc = e < 0 ? s.slice(2) : s.slice(2, 2 + e);
    s = e < 0 ? '' : s.slice(2 + e);
  }
  const fragment = cut('#');
  const query = cut('?');
  return new SplitResult([scheme, netloc, s, query, fragment]);
}
function unsplit(p: unknown): string {
  const [scheme, netloc, path, query, fragment] = list(p) as string[];
  let u = path;
  if (netloc || u.startsWith('//')) u = `//${netloc}${u && !u.startsWith('/') ? '/' : ''}${u}`;
  if (scheme) u = `${scheme}:${u}`;
  return `${u}${query ? `?${query}` : ''}${fragment ? `#${fragment}` : ''}`;
}
const plus = (s: string, safe = ''): string => enc(s, `${safe} `).replace(/ /g, '+');
function parseQsl(q: unknown, blank: boolean): PyTuple[] {
  const out: PyTuple[] = [];
  for (const part of (q as string).split('&')) {
    if (!part) continue;
    const i = part.indexOf('=');
    const k = i < 0 ? part : part.slice(0, i);
    const v = i < 0 ? '' : part.slice(i + 1);
    if (v || blank) out.push(tuple_(unq(k.replace(/\+/g, ' ')), unq(v.replace(/\+/g, ' '))));
  }
  return out;
}
export const urllib_parse = {
  urlsplit,
  urlparse: urlsplit,
  urlunsplit: unsplit,
  urljoin: (base: unknown, u: unknown): string => (u ? new URL(u as string, base as string).href : (base as string)),
  quote: (s: unknown, safe: unknown = '/'): string => enc(str(s), (safe instanceof Kw ? safe.v.safe : safe) as string),
  quote_plus: (s: unknown): string => plus(str(s)),
  unquote: (s: unknown): string => unq(s as string),
  unquote_plus: (s: unknown): string => unq((s as string).replace(/\+/g, ' ')),
  urlencode: (q: unknown, ...a: unknown[]): string => {
    const k = kwOf(a);
    const pairs = isDict(q) ? Array.from(entries(q)) : (list(q) as [unknown, unknown][]);
    const quoteBy = k.quote_via ? (s: string): string => callf(k.quote_via, [s, k.safe ?? '']) as string : (s: string): string => plus(s, (k.safe as string | undefined) ?? '');
    return pairs
      .flatMap(([n, v]) => (t(k.doseq) && v !== null && typeof v === 'object' ? list(v).map((x) => [n, x]) : [[n, v]]))
      .map(([n, v]) => `${quoteBy(str(n))}=${quoteBy(str(v))}`)
      .join('&');
  },
  parse_qsl: (q: unknown, ...a: unknown[]): unknown => parseQsl(q, t(kwOf(a).keep_blank_values)),
  parse_qs: (q: unknown, ...a: unknown[]): unknown => {
    const d = new PyDict();
    for (const [k, v] of parseQsl(q, t(kwOf(a).keep_blank_values))) {
      const e = d.map.get(hash(k));
      if (e) (e[1] as unknown[]).push(v);
      else d.set(k, [v]);
    }
    return d;
  },
};

// ---------------------------------------------------------------- text and bytes

export const html = {
  unescape: (s: unknown): string => ((s as string).includes('&') ? decodeHTML(s as string) : (s as string)),
  escape: (s: unknown): string => (s as string).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;'),
};
export const unicodedata = {
  normalize: (f: unknown, s: unknown): string => (s as string).normalize(f as 'NFKD'),
  combining: (c: unknown): number => (/\p{M}/u.test(c as string) && !/[\u20dd-\u20e0\u0488\u0489]/.test(c as string) ? 230 : 0),
};
class B64Error extends ValueError {}
export const binascii = { Error: rename(B64Error as unknown as Fn, 'Error') };
function b64(s: unknown, strict: boolean): Uint8Array {
  let x = typeof s === 'string' ? s : Array.from(s as Uint8Array, (b) => String.fromCharCode(b)).join('');
  if (strict && /[^A-Za-z0-9+/=]/.test(x)) throw new B64Error('Only base64 data is allowed');
  x = x.replace(/[^A-Za-z0-9+/=]/g, '');
  const body = x.replace(/=.*$/, '');
  if (body.length % 4 === 1) throw new B64Error('Invalid base64-encoded string: number of data characters cannot be 1 more than a multiple of 4');
  if (body.length + /=*$/.exec(x)![0].length < Math.ceil(body.length / 4) * 4) throw new B64Error('Incorrect padding');
  return Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
}
const toB64 = (b: unknown): string => btoa(Array.from(b as Uint8Array, (n) => String.fromCharCode(n)).join(''));
export const base64 = {
  b64decode: (s: unknown, ...a: unknown[]): Uint8Array => b64(s, t(kwOf(a).validate)),
  urlsafe_b64decode: (s: unknown): Uint8Array => b64(typeof s === 'string' ? s.replace(/-/g, '+').replace(/_/g, '/') : s, false),
  b64encode: (b: unknown): Uint8Array => bytes_(toB64(b)),
  urlsafe_b64encode: (b: unknown): Uint8Array => bytes_(toB64(b).replace(/\+/g, '-').replace(/\//g, '_')),
};
class StringIO_ {
  private at = 0;
  constructor(private readonly s: string = '') {}
  read(): string {
    const r = this.s.slice(this.at);
    this.at = this.s.length;
    return r;
  }
  getvalue(): string {
    return this.s;
  }
}
class BytesIO_ {
  constructor(readonly b: Uint8Array = new Uint8Array()) {}
  read(): Uint8Array {
    return this.b;
  }
}
export const io = { StringIO: pyClass(StringIO_, 'StringIO'), BytesIO: pyClass(BytesIO_, 'BytesIO') };

const env = (): Record<string, string | undefined> => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
export const os = {
  environ: library({ get: (k: unknown, d: unknown = null): unknown => env()[k as string] ?? d, __contains__: (k: unknown): boolean => env()[k as string] !== undefined, __getitem__: (k: unknown): unknown => {
    const v = env()[k as string];
    if (v === undefined) throw new KeyError(k);
    return v;
  } }),
  getenv: (k: unknown, d: unknown = null): unknown => env()[k as string] ?? d,
};

// ---------------------------------------------------------------- decimal

export class InvalidOperation extends PyException {}
class Decimal_ {
  readonly n: number;
  constructor(x: unknown) {
    if (typeof x === 'number') this.n = x;
    else {
      const s = str(x).trim();
      if (!/^[+-]?(?:(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?|inf(?:inity)?|s?nan\d*)$/i.test(s)) throw new InvalidOperation("[<class 'decimal.ConversionSyntax'>]");
      this.n = /[in]/i.test(s) ? (/nan/i.test(s) ? NaN : s.startsWith('-') ? -Infinity : Infinity) : Number(s);
    }
  }
  is_finite(): boolean {
    return Number.isFinite(this.n);
  }
  to_integral_value(): unknown {
    const f = Math.floor(this.n);
    const r = this.n - f;
    return new Decimal_(r > 0.5 || (r === 0.5 && f % 2 !== 0) ? f + 1 : f);
  }
  __int__(): number {
    return int(this.n);
  }
  __float__(): number {
    return this.n;
  }
  __bool__(): boolean {
    return this.n !== 0;
  }
  __eq__(o: unknown): boolean {
    return (o instanceof Decimal_ ? o.n : o) === this.n;
  }
  __hash__(): string {
    return `dec${this.n}`;
  }
  __cmp__(o: unknown): number {
    return Math.sign(this.n - (o instanceof Decimal_ ? o.n : Number(o)));
  }
  __str__(): string {
    return floatRepr(this.n);
  }
}
export const decimal = { Decimal: pyClass(Decimal_, 'Decimal'), InvalidOperation };

// ---------------------------------------------------------------- contexts and locks

/** `with nullcontext()`, and a generator function as a context manager. */
export const contextlib = {
  nullcontext: (v: unknown = null): unknown => ({ __enter__: () => v, __exit__: () => false }),
  suppress: (...cls: unknown[]): unknown => ({ __enter__: () => null, __exit__: (ty: unknown, e: unknown) => ty !== null && isinstance(e, cls) }),
  contextmanager: (f: unknown): unknown => {
    const g: Fn = (...a) => {
      const it = (f as Fn)(...a) as Generator<unknown>;
      return {
        __enter__: (): unknown => {
          const n = it.next();
          if (n.done) throw new RuntimeError("generator didn't yield");
          return n.value;
        },
        __exit__: (ty: unknown, e: unknown): boolean => {
          if (ty === null) {
            if (!it.next().done) throw new RuntimeError("generator didn't stop");
            return false;
          }
          if (!it.throw(e).done) throw new RuntimeError("generator didn't stop after throw()");
          return true;
        },
      };
    };
    const s = sigOf(f);
    return s === undefined ? g : sig(g, s);
  },
};
/** Two calls overlap only while one waits for a request, so that is where `http.ts` makes the next one wait for the lock. */
class Lock_ {
  acquire(): boolean {
    return true;
  }
  release(): null {
    return null;
  }
  __enter__(): boolean {
    heldLocks.push(this);
    return true;
  }
  __exit__(): boolean {
    heldLocks.pop();
    return false;
  }
}
export const threading = { Lock: pyClass(Lock_, 'Lock'), RLock: pyClass(Lock_, 'RLock') };

export const copy = {
  copy: (x: unknown): unknown => (Array.isArray(x) ? x.slice() : isDict(x) ? dict(x) : x),
  deepcopy: (x: unknown): unknown => (x instanceof PyTuple ? tuple_(...Array.from(x, copy.deepcopy)) : Array.isArray(x) ? x.map(copy.deepcopy) : isDict(x) ? dict_(...Array.from(entries(x), ([k, v]) => [k, copy.deepcopy(v)] as [unknown, unknown])) : x),
};
export const saxutils = {
  escape: (s: unknown): string => (s as string).replace(/&/g, '&amp;').replace(/>/g, '&gt;').replace(/</g, '&lt;'),
  quoteattr: (s: unknown): string => {
    const x = saxutils.escape(s).replace(/\n/g, '&#10;').replace(/\r/g, '&#13;').replace(/\t/g, '&#9;');
    return !x.includes('"') ? `"${x}"` : !x.includes("'") ? `'${x}'` : `"${x.replace(/"/g, '&quot;')}"`;
  },
};
export const http_cookiejar = { DefaultCookiePolicy: (..._a: unknown[]): unknown => null };
class ZlibError extends PyException {}
rename(ZlibError as unknown as Fn, 'error');
/** `zlib`, and the reading half of `zipfile`. */
export const zlib = {
  error: ZlibError,
  MAX_WBITS: 15,
  decompress: (b: unknown, ..._a: unknown[]): Uint8Array => {
    try {
      return new Uint8Array(inflateSync(b as Uint8Array));
    } catch (e) {
      throw new ZlibError((e as Error).message);
    }
  },
  decompressobj: (): unknown => library({ decompress: (b: unknown) => zlib.decompress(b), flush: () => new Uint8Array(), unused_data: new Uint8Array(), unconsumed_tail: new Uint8Array(), eof: true }),
};
class BadZipFile extends PyException {}
class ZipFile_ {
  private readonly at = new Map<string, [number, number, number]>();
  private readonly b: Uint8Array;
  private readonly v: DataView;
  constructor(src: unknown) {
    this.b = src instanceof Uint8Array ? src : (src as BytesIO_).b;
    this.v = new DataView(this.b.buffer, this.b.byteOffset, this.b.byteLength);
    let e = this.b.length - 22;
    while (e >= 0 && this.v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new BadZipFile('File is not a zip file');
    let p = this.v.getUint32(e + 16, true);
    for (let n = this.v.getUint16(e + 10, true); n > 0; n--) {
      const size = this.v.getUint16(p + 28, true);
      const name = new TextDecoder().decode(this.b.subarray(p + 46, p + 46 + size));
      this.at.set(name, [this.v.getUint16(p + 10, true), this.v.getUint32(p + 20, true), this.v.getUint32(p + 42, true)]);
      p += 46 + size + this.v.getUint16(p + 30, true) + this.v.getUint16(p + 32, true);
    }
  }
  namelist(): unknown[] {
    return [...this.at.keys()];
  }
  read(name: unknown): Uint8Array {
    const f = this.at.get(name as string);
    if (!f) throw new KeyError(`There is no item named ${repr(name)} in the archive`);
    const from = f[2] + 30 + this.v.getUint16(f[2] + 26, true) + this.v.getUint16(f[2] + 28, true);
    const raw = this.b.subarray(from, from + f[1]);
    return f[0] === 0 ? raw : new Uint8Array(inflateRawSync(raw));
  }
}
export const gzip = {
  decompress: (b: unknown): Uint8Array => {
    try {
      return new Uint8Array(gunzipSync(b as Uint8Array));
    } catch (e) {
      throw new OSError((e as Error).message);
    }
  },
};
/** `csv.DictReader`: a header row, then one dict per row; fields past the header go under `None`. */
export const csv = {
  *DictReader(src: unknown, ..._a: unknown[]): Generator<unknown> {
    const s = typeof src === 'string' ? src : (src as StringIO_).read();
    const rows: string[][] = [];
    let row: string[] = [];
    let f = '';
    let q = false;
    for (let i = 0; i <= s.length; i++) {
      const c = s[i];
      if (q) {
        if (c === '"' && s[i + 1] === '"') f += s[i++];
        else if (c === '"') q = false;
        else f += c ?? '';
      } else if (c === '"' && f === '') q = true;
      else if (c === ',') {
        row.push(f);
        f = '';
      } else if (c === undefined || c === '\n' || c === '\r') {
        if (c === '\r' && s[i + 1] === '\n') i++;
        if (row.length || f) rows.push([...row, f]);
        row = [];
        f = '';
      } else f += c;
    }
    const head = rows.shift() ?? [];
    for (const r of rows) {
      const d = dict_(...head.map((h, i) => [h, i < r.length ? r[i] : null] as [unknown, unknown]));
      if (r.length > head.length) d.set(null, r.slice(head.length));
      yield d;
    }
  },
};
export const zipfile = {
  is_zipfile: (src: unknown): boolean => {
    try {
      new ZipFile_(src);
      return true;
    } catch {
      return false;
    }
  },
  ZipFile: pyClass(ZipFile_, 'ZipFile'), BadZipFile };

class TextFile {
  constructor(private readonly text: string | undefined) {}
  is_file(): boolean {
    return this.text !== undefined;
  }
  read_text(..._a: unknown[]): string {
    if (this.text === undefined) throw new KeyError('no such file');
    return this.text;
  }
}
/** A folder of text files Python reads from its package, inlined by the generator: `folder / name`. */
class Folder {
  constructor(private readonly files: Record<string, string>) {}
  __truediv__(name: unknown): TextFile {
    return new TextFile(Object.hasOwn(this.files, name as string) ? this.files[name as string] : undefined);
  }
}
export const folder = (files: Record<string, string>): unknown => new Folder(files);
export const urllib3_exceptions = { NewConnectionError: class NewConnectionError extends PyException {} };
