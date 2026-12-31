/** The parts of polars the generated parsers use: typed columns, frames and expressions, on plain arrays. */
import {
  type Fn, Kw, PyDict, PyException, PySet, PyTuple, TypeError, ValueError, add as pyAdd, bind, callf, cmp, dict_, div as pyDiv, entries, floatRepr, hash, isDict, library, list, mul as pyMul, mod as pyMod, pyStrip, repr,
  same, str, sub as pySub, t, takeKw, tuple_, typeName, wholeNumber,
} from './core.js';
import { DateOnly, DateTime, Time, Timezone, readTime, wallKind, wallOffset, zone } from './datetime.js';

export class PolarsError extends PyException {}
export class ShapeError extends PolarsError {}
export class SchemaError extends PolarsError {}
export class ComputeError extends PolarsError {}
export class InvalidOperationError extends PolarsError {}
export class ColumnNotFoundError extends PolarsError {}
export const exceptions = { PolarsError, ShapeError, SchemaError, ComputeError, InvalidOperationError, ColumnNotFoundError };

// ---------------------------------------------------------------- types

export class DType {
  constructor(
    readonly kind: string,
    readonly inner: DType | null = null,
    readonly unit: string | null = null,
    readonly tz: string | null = null,
    readonly fields: [string, DType][] | null = null,
  ) {}
  __eq__(o: unknown): boolean {
    const b = typeof o === 'function' ? new DType((o as unknown as { $kind: string }).$kind) : o;
    if (!(b instanceof DType) || this.kind !== b.kind) return false;
    if (typeof o === 'function') return true; // the bare class matches every one of its kind
    if (this.kind === 'List') return this.inner === null || b.inner === null || this.inner.__eq__(b.inner);
    if (this.kind === 'Datetime') return this.unit === b.unit && this.tz === b.tz;
    if (this.kind === 'Struct') return repr(this) === repr(b);
    return true;
  }
  __hash__(): string {
    return repr(this);
  }
  is_integer(): boolean {
    return /^U?Int/.test(this.kind);
  }
  is_float(): boolean {
    return this.kind.startsWith('Float');
  }
  is_numeric(): boolean {
    return this.is_integer() || this.is_float();
  }
  is_temporal(): boolean {
    return ['Date', 'Datetime', 'Time', 'Duration'].includes(this.kind);
  }
  is_nested(): boolean {
    return ['List', 'Struct'].includes(this.kind);
  }
  base_type(): unknown {
    return this;
  }
  __repr__(): string {
    if (this.kind === 'List') return this.inner ? `List(${repr(this.inner)})` : 'List';
    if (this.kind === 'Datetime') return `Datetime(time_unit='${this.unit}', time_zone=${repr(this.tz)})`;
    if (this.kind === 'Struct') return `Struct({${(this.fields ?? []).map(([n, d]) => `'${n}': ${repr(d)}`).join(', ')}})`;
    return this.kind;
  }
}
const plain = (k: string): DType => new DType(k);
export const Int64 = plain('Int64');
export const Int32 = plain('Int32');
export const Int16 = plain('Int16');
export const Int8 = plain('Int8');
export const UInt32 = plain('UInt32');
export const UInt64 = plain('UInt64');
export const Float64 = plain('Float64');
export const Float32 = plain('Float32');
export const String = plain('String');
export const Utf8 = String;
export const Boolean = plain('Boolean');
export const Date = plain('Date');
export const Time_ = plain('Time');
export const Null = plain('Null');
export const Object_ = plain('Object');
/** A type that takes arguments: called it gives a dtype, uncalled it stands for all of its kind. */
const family = (kind: string, make: Fn): Fn & { $kind: string; $test: (x: unknown) => boolean } => Object.assign(((...a: unknown[]) => make(...a)) as Fn, { $kind: kind, $test: (x: unknown) => x instanceof DType && x.kind === kind });
export const Datetime = family('Datetime', (...a) => {
  const [unit = 'us', tz = null] = bind('time_unit,time_zone', a, takeKw(a)) as [string?, (string | null)?];
  return new DType('Datetime', null, unit, tz);
});
export const List = family('List', (inner) => new DType('List', dt(inner)));
export const Struct = family('Struct', (f) => new DType('Struct', null, null, null, Array.from(entries(f), ([n, d]) => [n as string, dt(d)])));
function dt(x: unknown): DType {
  if (x instanceof DType) return x;
  if (typeof x === 'function') {
    const k = (x as unknown as { $kind?: string }).$kind;
    if (k === 'Datetime') return new DType('Datetime', null, 'us', null);
    if (k) return new DType(k);
    const n = { str: String, int: Int64, float: Float64, bool: Boolean, date: Date, datetime: new DType('Datetime', null, 'us', null) }[repr(x).replace(/^<class '|'>$/g, '')];
    if (n) return n;
  }
  throw new TypeError(`cannot parse input ${repr(x)} into Polars data type`);
}

/** The dtype polars gives a list of Python values. */
function infer(vs: unknown[], strict: boolean): DType {
  let got: DType = Null;
  for (const v of vs) {
    if (v === null || v === undefined) continue;
    let d: DType;
    if (typeof v === 'boolean') d = Boolean;
    else if (typeof v === 'number') d = Number.isInteger(v) ? Int64 : Float64;
    else if (typeof v === 'bigint') d = Int64;
    else if (typeof v === 'string') d = String;
    else if (v instanceof DateTime) d = new DType('Datetime', null, 'us', v.tzinfo ? tzName(v) : null);
    else if (v instanceof DateOnly) d = Date;
    else if (v instanceof Time) d = Time_;
    else if (Array.isArray(v) || v instanceof PySet) d = new DType('List', infer(list(v), strict));
    else if (isDict(v)) d = new DType('Struct', null, null, null, Array.from(entries(v), ([k, x]) => [k as string, infer([x], strict)]));
    else d = Object_;
    if (got === Null) got = d;
    else if (!got.__eq__(d) || got.kind === 'List' || got.kind === 'Struct') got = merge(got, d, strict, v);
  }
  return got;
}
function merge(a: DType, b: DType, strict: boolean, v?: unknown): DType {
  if (a.kind === 'Null') return b;
  if (b.kind === 'Null') return a;
  if (a.is_numeric() && b.is_numeric()) return a.is_float() || b.is_float() ? Float64 : Int64;
  if (a.kind === 'List' && b.kind === 'List') return new DType('List', merge(a.inner ?? Null, b.inner ?? Null, strict, v));
  if (a.kind === 'Struct' && b.kind === 'Struct') {
    const f = new Map(a.fields);
    for (const [n, d] of b.fields ?? []) f.set(n, merge(f.get(n) ?? Null, d, strict, v));
    return new DType('Struct', null, null, null, [...f]);
  }
  if (a.__eq__(b)) return a;
  if (strict) throw new TypeError(`unexpected value while building Series of type ${repr(a)}; found value of type ${repr(b)}`);
  if (a.kind === 'Boolean' && b.is_numeric()) return b;
  if (b.kind === 'Boolean' && a.is_numeric()) return a;
  return String;
}
const tzName = (d: DateTime): string => (d.tzinfo instanceof Timezone ? (d.offset() === 0 ? 'UTC' : d.tzinfo.name()) : str(d.tzinfo));
const zoneOf = (n: string): { utc(us: number): number; name(us: number): string } => (n === 'UTC' ? UTC : zone(n));
const UTC = new Timezone({ us: 0 });

/** A Python value as a cell of a column of `d`; `undefined` when it does not belong there. */
function cell(v: unknown, d: DType, strict: boolean): unknown {
  if (v === null || v === undefined) return null;
  switch (d.kind) {
    case 'Null':
      return undefined;
    case 'Object':
      return v;
    case 'Boolean':
      return typeof v === 'boolean' ? v : !strict && typeof v === 'number' ? v !== 0 : undefined;
    case 'String':
      if (typeof v === 'string') return v;
      if (strict) return undefined;
      return typeof v === 'boolean' ? (v ? 'true' : 'false') : str(v);
    case 'Date':
      return v instanceof DateTime ? (strict ? undefined : v.date()) : v instanceof DateOnly ? v : undefined;
    case 'Time':
      return v instanceof Time ? v : undefined;
    case 'Datetime': {
      if (!(v instanceof DateTime)) return v instanceof DateOnly ? new DateTime(v.year, v.month, v.day) : undefined;
      if (!d.tz) return v.tzinfo ? DateTime.ofWall(v.instant()) : v;
      return DateTime.ofInstant(v.instant(), zoneOf(d.tz) as never);
    }
    case 'List': {
      if (!Array.isArray(v) && !(v instanceof PySet)) return undefined;
      const out = [];
      for (const x of v as Iterable<unknown>) {
        const c = d.inner ? cell(x, d.inner, strict) : x;
        if (c === undefined) return undefined;
        out.push(c);
      }
      return out;
    }
    case 'Struct': {
      if (!isDict(v)) return undefined;
      const src = new Map(entries(v));
      return dict_(...(d.fields ?? []).map(([n, f]) => [n, cell(src.get(n) ?? null, f, strict) ?? null] as [unknown, unknown]));
    }
  }
  if (d.is_integer()) {
    if ((typeof v === 'number' && Number.isInteger(v)) || typeof v === 'bigint') return v;
    if (strict) return undefined;
    return cast1(v, infer([v], false), d);
  }
  if (d.is_float()) {
    if (typeof v === 'number') return v;
    return strict ? undefined : cast1(v, infer([v], false), d);
  }
  return v;
}
/** `cast(strict=False)` of one cell; `null` when it cannot be read as the new type. */
function cast1(v: unknown, from: DType, to: DType): unknown {
  if (v === null || v === undefined) return null;
  if (from.__eq__(to)) return v;
  if (to.kind === 'String') {
    if (typeof v === 'boolean') return v ? 'true' : 'false';
    if (typeof v === 'bigint') return v.toString();
    if (typeof v === 'number') return from.is_float() && Number.isInteger(v) ? `${floatRepr(v)}.0` : floatRepr(v).replace('nan', 'NaN');
    if (v instanceof DateTime) return `${v.isoformat(' ', 'microseconds')}`;
    return Array.isArray(v) ? undefined : str(v);
  }
  if (to.is_integer()) {
    if (typeof v === 'boolean') return Number(v);
    if (typeof v === 'number') return Number.isFinite(v) && Math.abs(v) < 2 ** 63 ? Math.trunc(v) + 0 : null;
    if (typeof v === 'string') return /^[+-]?\d+$/.test(v) && Math.abs(Number(v)) < 2 ** 63 ? wholeNumber(v) : null;
    if (v instanceof DateTime) return v.instant();
    return v instanceof DateOnly ? v.toordinal() - 719163 : null;
  }
  if (to.is_float()) {
    if (typeof v === 'boolean' || typeof v === 'number') return Number(v);
    if (typeof v !== 'string') return null;
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v)) return Number(v);
    const w = /^([+-]?)(nan|inf|infinity)$/i.exec(v);
    return w ? (w[2].toLowerCase() === 'nan' ? NaN : w[1] === '-' ? -Infinity : Infinity) : null;
  }
  if (to.kind === 'Boolean') return typeof v === 'number' ? v !== 0 : v === 'true' ? true : v === 'false' ? false : null;
  if (to.kind === 'Date') return v instanceof DateTime ? v.date() : typeof v === 'number' ? DateOnly.ofDays(v) : typeof v === 'string' ? (readTime(v, '%Y-%m-%d', true)?.date() ?? null) : null;
  if (to.kind === 'Datetime') return typeof v === 'number' ? (cell(DateTime.ofInstant(v * (to.unit === 'ms' ? 1e3 : to.unit === 'ns' ? 1e-3 : 1), UTC as never), to, false) ?? null) : (cell(v, to, false) ?? null);
  if (to.kind === 'List' && Array.isArray(v)) return v.map((x) => cast1(x, from.inner ?? infer([x], false), to.inner ?? Null));
  return cell(v, to, false) ?? null;
}

// ---------------------------------------------------------------- columns

export class Series {
  readonly $lazy = undefined as unknown;
  constructor(
    readonly name: string,
    readonly dtype: DType,
    readonly values: unknown[],
    /** One value that stretches to the height of the frame. */
    readonly scalar = false,
  ) {}
  with(values: unknown[], dtype = this.dtype, name = this.name): Series {
    return new Series(name, dtype, values, this.scalar);
  }
  __len__(): number {
    return this.values.length;
  }
  __iter__(): unknown {
    return this.values;
  }
  __getitem__(i: unknown): unknown {
    const n = Number(i);
    return this.values[n < 0 ? n + this.values.length : n];
  }
  __repr__(): string {
    return `Series(${repr(this.name)}, ${repr(this.values)})`;
  }
  [m: string]: unknown;
}
function series(name: string, vs: unknown[], d: unknown, strict: boolean): Series {
  const type = d === null || d === undefined ? infer(vs, strict) : dt(d);
  const out = vs.map((v) => {
    const c = cell(v, type, strict);
    if (c !== undefined) return c;
    if (strict) throw new TypeError(`unexpected value while building Series of type ${repr(type)}; found value of type ${typeName(v)}`);
    return null;
  });
  return new Series(name, type, out);
}
const Series_: Fn = (...a) => {
  const k = takeKw(a) ?? {};
  let [name, vs, d] = a as [string, unknown, unknown];
  if (vs === undefined && typeof name !== 'string') [name, vs] = ['', name];
  d ??= k.dtype;
  return series(name ?? '', list(vs ?? []), d, k.strict === undefined || t(k.strict));
};
Object.assign(Series_, { prototype: Series.prototype, $test: (x: unknown) => x instanceof Series });
export { Series_ as SeriesFn };

type Op = (s: Series, a: unknown[], k: Record<string, unknown>) => Series;
const each = (s: Series, f: (v: unknown) => unknown, d: DType = s.dtype): Series => s.with(s.values.map((v) => (v === null ? null : (f(v) ?? null))), d);
const asS = (x: unknown): Series => (x instanceof Series ? x : new Series('literal', infer([x], false), [x ?? null], true));
/** Two columns cell by cell, a scalar stretched to the other's height. */
function pair(a: Series, x: unknown, f: (p: unknown, q: unknown) => unknown, d: (p: DType, q: DType) => DType, nulls = false): Series {
  const b = asS(x);
  const n = a.scalar ? (b.scalar ? 1 : b.values.length) : a.values.length;
  if (!a.scalar && !b.scalar && a.values.length !== b.values.length) throw new ShapeError('cannot combine columns of different lengths');
  const out: unknown[] = [];
  for (let i = 0; i < n; i++) {
    const p = a.scalar ? a.values[0] : a.values[i];
    const q = b.scalar ? b.values[0] : b.values[i];
    out.push(!nulls && (p === null || q === null) ? null : f(p, q));
  }
  return new Series(a.name, d(a.dtype, b.dtype), out, a.scalar && b.scalar);
}
const numeric = (p: DType, q: DType): DType => (p.kind === 'String' || q.kind === 'String' ? String : p.is_float() || q.is_float() ? Float64 : p.kind === 'Null' ? q : p);
const bool = (): DType => Boolean;
const kleene = (or: boolean) => (p: unknown, q: unknown): unknown => (p === or || q === or ? or : p === null || q === null ? null : or ? p || q : p && q);
const flip = (f: (p: unknown, q: unknown) => unknown) => (p: unknown, q: unknown): unknown => f(q, p);
const quiet = (f: (p: unknown, q: unknown) => unknown) => (p: unknown, q: unknown): unknown => (Number(q) === 0 ? (Number(p) === 0 || Number.isNaN(p) ? NaN : Number(p) > 0 ? Infinity : -Infinity) : f(p, q));
/** polars' own regular expressions, close enough for the plain patterns used. */
const rx = (p: unknown, flags = ''): RegExp => {
  let s = p as string;
  const g = /^\(\?([is]+)\)/.exec(s);
  if (g) {
    s = s.slice(g[0].length);
    flags += g[1];
  }
  return new RegExp(s.replace(/\(\?P</g, '(?<'), `u${flags}`);
};
const seen = (v: unknown): unknown => {
  if (Array.isArray(v)) return `[${v.map((x) => JSON.stringify(seen(x))).join()}]`;
  if (isDict(v)) return `{${Array.from(entries(v), ([k, x]) => JSON.stringify([k, seen(x)])).join()}}`;
  const h = hash(v);
  return typeof v === 'number' ? h : typeof v === 'string' ? `s${v}` : typeof v === 'boolean' ? `b${v}` : h === null ? '∅' : h;
};
const firsts = (vs: unknown[]): boolean[] => {
  const had = new Set<unknown>();
  return vs.map((v) => {
    const k = seen(v);
    if (had.has(k)) return false;
    had.add(k);
    return true;
  });
};
const reduce = (f: (vs: unknown[]) => unknown, d?: DType): Op => (s) => new Series(s.name, d ?? s.dtype, [f(s.values.filter((v) => v !== null)) ?? null], true);
const nums = (vs: unknown[]): number[] => vs.map(Number);

const OPS: Record<string, Op> = {
  alias: (s, [n]) => new Series(n as string, s.dtype, s.values, s.scalar),
  cast: (s, [d], k) => {
    const to = dt(d);
    const strict = k.strict === undefined || t(k.strict);
    const out = s.values.map((v) => {
      const c = cast1(v, s.dtype, to) ?? null;
      if (strict && c === null && v !== null) throw new InvalidOperationError(`conversion from \`${repr(s.dtype)}\` to \`${repr(to)}\` failed in column '${s.name}' for value ${repr(v)}`);
      return c;
    });
    return s.with(out, to);
  },
  is_null: (s) => s.with(s.values.map((v) => v === null), Boolean),
  is_not_null: (s) => s.with(s.values.map((v) => v !== null), Boolean),
  is_nan: (s) => each(s, Number.isNaN, Boolean),
  is_not_nan: (s) => each(s, (v) => !Number.isNaN(v), Boolean),
  is_finite: (s) => each(s, Number.isFinite, Boolean),
  is_in: (s, [xs]) => {
    const had = new Set(list(xs instanceof Series ? xs.values : xs).map(seen));
    return each(s, (v) => had.has(seen(v)), Boolean);
  },
  is_first_distinct: (s) => s.with(firsts(s.values), Boolean),
  is_unique: (s) => {
    const n = new Map<unknown, number>();
    for (const v of s.values) n.set(seen(v), (n.get(seen(v)) ?? 0) + 1);
    return s.with(s.values.map((v) => n.get(seen(v)) === 1), Boolean);
  },
  floor: (s) => each(s, (v) => Math.floor(v as number)),
  ceil: (s) => each(s, (v) => Math.ceil(v as number)),
  round: (s, [n = 0]) => {
    const p = 10 ** Number(n);
    return each(s, (v) => {
      const x = (v as number) * p; // a half goes to the even neighbour, as polars rounds
      return Number.isFinite(x) ? (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x)) / p : v;
    });
  },
  abs: (s) => each(s, (v) => Math.abs(v as number)),
  not_: (s) => each(s, (v) => !v, Boolean),
  __invert__: (s) => each(s, (v) => !v, Boolean),
  __neg__: (s) => each(s, (v) => 0 - (v as number)),
  __add__: (s, [o]) => pair(s, o, pyAdd, numeric),
  __radd__: (s, [o]) => pair(s, o, flip(pyAdd), numeric),
  __sub__: (s, [o]) => pair(s, o, pySub, numeric),
  __rsub__: (s, [o]) => pair(s, o, flip(pySub), numeric),
  __mul__: (s, [o]) => pair(s, o, pyMul, numeric),
  __rmul__: (s, [o]) => pair(s, o, pyMul, numeric),
  __truediv__: (s, [o]) => pair(s, o, quiet(pyDiv), () => Float64),
  __rtruediv__: (s, [o]) => pair(s, o, flip(quiet(pyDiv)), () => Float64),
  __mod__: (s, [o]) => pair(s, o, (p, q) => (q === 0 ? null : pyMod(p, q)), numeric),
  __eq__: (s, [o]) => pair(s, o, same, bool),
  __ne__: (s, [o]) => pair(s, o, (p, q) => !same(p, q), bool),
  __lt__: (s, [o]) => pair(s, o, (p, q) => cmp(p, q) < 0, bool),
  __le__: (s, [o]) => pair(s, o, (p, q) => cmp(p, q) <= 0, bool),
  __gt__: (s, [o]) => pair(s, o, (p, q) => cmp(p, q) > 0, bool),
  __ge__: (s, [o]) => pair(s, o, (p, q) => cmp(p, q) >= 0, bool),
  __or__: (s, [o]) => pair(s, o, kleene(true), bool, true),
  __ror__: (s, [o]) => pair(s, o, kleene(true), bool, true),
  __and__: (s, [o]) => pair(s, o, kleene(false), bool, true),
  __rand__: (s, [o]) => pair(s, o, kleene(false), bool, true),
  eq_missing: (s, [o]) => pair(s, o, same, bool, true),
  fill_null: (s, [o]) => pair(s, o, (p, q) => p ?? q, (p, q) => (p.kind === 'Null' ? q : p), true),
  fill_nan: (s, [o]) => each(s, (v) => (Number.isNaN(v) ? (o ?? null) : v)),
  replace_strict: (s, [map], k) => {
    const to = new Map(Array.from(entries(map), ([a, b]) => [seen(a), b]));
    const out = s.values.map((v) => {
      if (to.has(seen(v))) return to.get(seen(v));
      if (!('default' in k) && v !== null) throw new InvalidOperationError(`incomplete mapping specified for \`replace_strict\`: ${repr(v)}`);
      return k.default ?? null;
    });
    return k.return_dtype ? new Series(s.name, dt(k.return_dtype), out) : series(s.name, out, null, false);
  },
  map_elements: (s, [f], k) => {
    const out = s.values.map((v) => (v === null ? null : callf(f, [v])));
    return k.return_dtype ? new Series(s.name, dt(k.return_dtype), out) : series(s.name, out, null, false);
  },
  sum: reduce((v) => nums(v).reduce((a, b) => a + b, 0)),
  max: reduce((v) => v.reduce((a, b) => (cmp(b, a) > 0 ? b : a), v[0])),
  min: reduce((v) => v.reduce((a, b) => (cmp(b, a) < 0 ? b : a), v[0])),
  mean: reduce((v) => (v.length ? nums(v).reduce((a, b) => a + b, 0) / v.length : null), Float64),
  n_unique: (s) => new Series(s.name, UInt32, [firsts(s.values).filter((x) => x).length], true),
  drop_nulls: (s) => s.with(s.values.filter((v) => v !== null)),
  head: (s, [n = 10]) => s.with(s.values.slice(0, Number(n))),
  unique: (s) => {
    const f = firsts(s.values);
    return s.with(s.values.filter((_, i) => f[i]));
  },
  sort: (s, _a, k) => s.with([...s.values].sort((a, b) => (a === null ? -1 : b === null ? 1 : cmp(a, b) * (t(k.descending) ? -1 : 1)))),
};
const STR: Record<string, Op> = {
  strip_chars: (s, [cs]) => each(s, (v) => (cs === undefined || cs === null ? pyStrip(v as string) : trim(v as string, cs as string))),
  to_lowercase: (s) => each(s, (v) => (v as string).toLowerCase()),
  to_uppercase: (s) => each(s, (v) => (v as string).toUpperCase()),
  len_chars: (s) => each(s, (v) => Array.from(v as string).length, UInt32),
  starts_with: (s, [p]) => each(s, (v) => (v as string).startsWith(p as string), Boolean),
  ends_with: (s, [p]) => each(s, (v) => (v as string).endsWith(p as string), Boolean),
  contains: (s, [p], k) => each(s, t(k.literal) ? (v) => (v as string).includes(p as string) : ((r) => (v) => r.test(v as string))(rx(p)), Boolean),
  replace: (s, [p, r], k) => each(s, (v) => (t(k.literal) ? (v as string).replace(p as string, () => r as string) : (v as string).replace(rx(p), dollars(r as string)))),
  replace_all: (s, [p, r], k) => each(s, (v) => (t(k.literal) ? (v as string).split(p as string).join(r as string) : (v as string).replace(rx(p, 'g'), dollars(r as string)))),
  extract: (s, [p, g = 1]) => each(s, (v) => rx(p).exec(v as string)?.[Number(g)]),
  extract_groups: (s, [p]) => {
    const r = rx(p);
    const n = (new RegExp(`${r.source}|`, r.flags).exec('') as RegExpExecArray).length - 1;
    const names = Array.from({ length: n }, (_, i) => `${i + 1}`);
    [...(p as string).matchAll(/\((?!\?(?!P?<\w))(?:\?P?<(\w+)>)?/g)].forEach((m, i) => (names[i] = m[1] ?? names[i]));
    return s.with(
      s.values.map((v) => {
        const m = v === null ? null : r.exec(v as string);
        return dict_(...names.map((x, i) => [x, m?.[i + 1] ?? null] as [unknown, unknown]));
      }),
      new DType('Struct', null, null, null, names.map((x) => [x, String])),
    );
  },
  split: (s, [by]) => each(s, (v) => (v as string).split(by as string), new DType('List', String)),
  to_integer: (s) => each(s, (v) => cast1(v, String, Int64), Int64),
  to_date: (s, [f], k) => parseTimes(s, f, k, (d) => d.date(), Date),
  to_datetime: (s, [f], k) => parseTimes(s, f, k, (d) => (d.tzinfo ? DateTime.ofInstant(d.instant(), UTC as never) : d), new DType('Datetime', null, (k.time_unit as string | undefined) ?? 'us', (k.time_zone as string | undefined) ?? (/%z|%#z|%:z/.test((f as string | undefined) ?? '') ? 'UTC' : null))),
};
const trim = (v: string, cs: string): string => {
  let i = 0;
  let j = v.length;
  while (i < j && cs.includes(v[i])) i++;
  while (j > i && cs.includes(v[j - 1])) j--;
  return v.slice(i, j);
};
const dollars = (r: string): string => r.replace(/\$\{(\d+)\}/g, '$$$1').replace(/\$\{(\w+)\}/g, '$$<$1>');
function parseTimes(s: Series, f: unknown, k: Record<string, unknown>, as: (d: DateTime) => unknown, d: DType): Series {
  const strict = k.strict === undefined || t(k.strict);
  return s.with(
    s.values.map((v) => {
      if (v === null) return null;
      const x = readTime(v as string, (f as string | undefined) ?? '%Y-%m-%d', true);
      if (!x && strict) throw new InvalidOperationError(`conversion from \`str\` to \`${repr(d)}\` failed in column '${s.name}' for value ${repr(v)}`);
      return x ? as(x) : null;
    }),
    d,
  );
}
const inZone = (s: Series, tz: unknown): DType => new DType('Datetime', null, s.dtype.unit, (tz as string | null) ?? null);
const DT: Record<string, Op> = {
  replace_time_zone: (s, [tz], k) => {
    if (tz === null) return each(s, (v) => DateTime.ofWall((v as DateTime).wall()), inZone(s, null));
    const z = zoneOf(tz as string);
    return each(s, (v) => {
      const w = (v as DateTime).wall();
      const kind = wallKind(z, w);
      if (kind === 'never') {
        if (k.non_existent === 'null') return null;
        throw new ComputeError(`datetime '${str(v)}' is non-existent in time zone '${tz as string}'`);
      }
      const how = k.ambiguous ?? 'raise';
      if (kind === 'twice' && how === 'raise') throw new ComputeError(`datetime '${str(v)}' is ambiguous in time zone '${tz as string}'`);
      if (kind === 'twice' && how === 'null') return null;
      return DateTime.ofInstant(w - wallOffset(z, w, how === 'latest' ? 1 : 0), z as never);
    }, inZone(s, tz));
  },
  convert_time_zone: (s, [tz]) => each(s, (v) => DateTime.ofInstant((v as DateTime).instant(), zoneOf(tz as string) as never), inZone(s, tz)),
  cast_time_unit: (s, [u]) => s.with(s.values, new DType('Datetime', null, u as string, s.dtype.tz)),
  date: (s) => each(s, (v) => (v as DateTime).date(), Date),
  year: (s) => each(s, (v) => (v as DateOnly).year, Int32),
  month: (s) => each(s, (v) => (v as DateOnly).month, Int8),
  day: (s) => each(s, (v) => (v as DateOnly).day, Int8),
  strftime: (s, [f]) => each(s, (v) => (v as DateOnly).strftime(f), String),
  to_string: (s, [f]) => each(s, (v) => (v as DateOnly).strftime(f), String),
};
const STRUCT: Record<string, Op> = {
  field: (s, [n]) => new Series(n as string, s.dtype.fields?.find(([x]) => x === n)?.[1] ?? Null, s.values.map((v) => (v === null ? null : new Map(entries(v)).get(n) ?? null))),
};
const LISTS: Record<string, Op> = {
  len: (s) => each(s, (v) => (v as unknown[]).length, UInt32),
  join: (s, [sep]) => each(s, (v) => (v as unknown[]).join(sep as string), String),
  get: (s, [i]) => each(s, (v) => (v as unknown[])[Number(i)] ?? null, s.dtype.inner ?? Null),
};

// ---------------------------------------------------------------- expressions

type Eval = (df: DataFrame) => Series[];
export class Expr {
  /** Tells the comparison operators to build an expression, not to answer. */
  readonly $lazy = true;
  constructor(readonly ev: Eval) {}
  __bool__(): boolean {
    throw new TypeError('the truth value of an Expr is ambiguous');
  }
  over(): Expr {
    return this;
  }
  exclude(...n: unknown[]): Expr {
    const drop = new Set(n.flatMap((x) => (typeof x === 'string' ? [x] : list(x))));
    return new Expr((df) => this.ev(df).filter((s) => !drop.has(s.name)));
  }
  [m: string]: unknown;
}
const isExpr = (x: unknown): x is Expr => x instanceof Expr || x instanceof When;
const applied = (e: Expr, op: Op, a: unknown[]): Expr => {
  const k = takeKw(a) ?? {};
  return new Expr((df) => {
    const args = a.map((x) => (isExpr(x) ? x.ev(df)[0] : x));
    return e.ev(df).map((s) => op(s, args, k));
  });
};
/** `expr.str`, `when(...)` and the like: an object generated code calls methods on. */
class Methods {
  [m: string]: unknown;
}
const methods = (o: Record<string, Fn>): Methods => Object.assign(new Methods(), o);
function space(table: Record<string, Op>): { get(this: Expr | Series): unknown; configurable: true } {
  return {
    configurable: true,
    get() {
      return Object.assign(new Methods(), Object.fromEntries(Object.entries(table).map(([n, op]) => [n, (...a: unknown[]) => (this instanceof Series ? op(this, a.slice(0, a.at(-1) instanceof Kw ? -1 : undefined), a.at(-1) instanceof Kw ? (a.at(-1) as Kw).v : {}) : applied(this, op, a))])));
    },
  };
}
for (const [n, op] of Object.entries(OPS)) {
  Object.defineProperty(Expr.prototype, n, { configurable: true, value: function (this: Expr, ...a: unknown[]) { return applied(this, op, a); } });
  Object.defineProperty(Series.prototype, n, {
    configurable: true,
    value: function (this: Series, ...a: unknown[]) {
      const k = takeKw(a) ?? {};
      const r = op(this, a, k);
      return r.scalar && !this.scalar && ['sum', 'max', 'min', 'mean', 'n_unique'].includes(n) ? r.values[0] : r;
    },
  });
}
for (const C of [Expr, Series]) {
  Object.defineProperty(C.prototype, 'str', space(STR));
  Object.defineProperty(C.prototype, 'dt', space(DT));
  Object.defineProperty(C.prototype, 'struct', space(STRUCT));
  Object.defineProperty(C.prototype, 'list', space(LISTS));
}
Object.assign(Series.prototype, {
  to_list(this: Series) { return this.values.slice(); },
  null_count(this: Series) { return this.values.filter((v) => v === null).length; },
  len(this: Series) { return this.values.length; },
  any(this: Series) { return this.values.some((v) => v === true); },
  all(this: Series) { return this.values.every((v) => v !== false); },
  rename(this: Series, n: string) { return new Series(n, this.dtype, this.values); },
  equals(this: Series, o: unknown) { return o instanceof Series && o.dtype.__eq__(this.dtype) && o.values.length === this.values.length && this.values.every((v, i) => same(v, o.values[i]) || (Number.isNaN(v) && Number.isNaN(o.values[i]))); },
  set(this: Series, mask: unknown, v: unknown) { return this.with(this.values.map((x, i) => ((mask as Series).values[i] === true ? v : x))); },
  item(this: Series) { return this.values[0]; },
});
Object.defineProperty(Series.prototype, '$lazy', { value: undefined });

class When extends Expr {
  constructor(private readonly arms: [Expr, unknown][], rest?: unknown) {
    super((df) => {
      const val = (x: unknown): Series => (isExpr(x) ? x.ev(df)[0] : asS(x ?? null));
      const tests = arms.map(([c]) => val(c));
      const vals = arms.map(([, v]) => val(v));
      const last = val(rest);
      const all = [...tests, ...vals, last];
      const n = Math.max(...all.map((s) => (s.scalar ? 1 : s.values.length)), 0);
      const at = (s: Series, i: number): unknown => (s.scalar ? s.values[0] : s.values[i]);
      const out = Array.from({ length: all.every((s) => s.scalar) ? 1 : all.some((s) => !s.scalar && !s.values.length) ? 0 : n }, (_, i) => {
        const j = tests.findIndex((s) => at(s, i) === true);
        return at(j < 0 ? last : vals[j], i);
      });
      return [new Series(vals[0].name, [...vals, last].map((s) => s.dtype).reduce((a, b) => merge(a, b, false)), out, all.every((s) => s.scalar))];
    });
  }
  when(c: unknown): unknown {
    return methods({ then: (v) => new When([...this.arms, [c as Expr, v]]) });
  }
  otherwise(v: unknown): Expr {
    return new When(this.arms, v);
  }
}

// ---------------------------------------------------------------- frames

const exprs = (a: unknown[]): unknown[] => a.flatMap((x) => (typeof x === 'string' || isExpr(x) || x instanceof Series || x === null || typeof x !== 'object' ? [x] : list(x)));
export class DataFrame {
  readonly cols: Map<string, Series>;
  constructor(ss: Series[], n?: number) {
    const h = n ?? Math.max(0, ...ss.filter((s) => !s.scalar).map((s) => s.values.length), ss.length && ss.every((s) => s.scalar) ? 1 : 0);
    this.cols = new Map();
    for (const s of ss) {
      if (this.cols.has(s.name)) throw new PolarsError(`column with name '${s.name}' has more than one occurrence`);
      if (!s.scalar && s.values.length !== h) throw new ShapeError(`column ${s.name} has ${s.values.length} rows, not ${h}`);
      this.cols.set(s.name, s.scalar ? new Series(s.name, s.dtype, Array.from({ length: h }, () => s.values[0])) : s);
    }
    this.height = ss.length ? h : 0;
  }
  readonly height: number;
  get width(): number {
    return this.cols.size;
  }
  get shape(): unknown {
    return tuple_(this.height, this.width);
  }
  get columns(): unknown[] {
    return [...this.cols.keys()];
  }
  get dtypes(): unknown[] {
    return [...this.cols.values()].map((s) => s.dtype);
  }
  get schema(): PyDict {
    return dict_(...Array.from(this.cols.values(), (s) => [s.name, s.dtype] as [unknown, unknown]));
  }
  column(n: string): Series {
    const s = this.cols.get(n);
    if (!s) throw new ColumnNotFoundError(`unable to find column "${n}"; valid columns: ${repr(this.columns)}`);
    return s;
  }
  is_empty(): boolean {
    return this.height === 0;
  }
  __len__(): number {
    return this.height;
  }
  __bool__(): boolean {
    throw new TypeError('the truth value of a DataFrame is ambiguous');
  }
  __getitem__(k: unknown): unknown {
    if (typeof k === 'string') return this.column(k);
    if (Array.isArray(k)) return this.select(...(k as unknown[]));
    throw new TypeError('cannot select from a DataFrame that way');
  }
  __contains__(k: unknown): boolean {
    return this.cols.has(k as string);
  }
  private run(a: unknown[], lit: boolean): Series[] {
    const k = takeKw(a) ?? {};
    const one = (x: unknown): Series[] => (isExpr(x) ? x.ev(this) : x instanceof Series ? [x] : typeof x === 'string' && !lit ? [this.column(x)] : [asS(x)]);
    return [...exprs(a).flatMap(one), ...Object.entries(k).flatMap(([n, x]) => one(x).map((s) => new Series(n, s.dtype, s.values, s.scalar)))];
  }
  with_columns(...a: unknown[]): DataFrame {
    const m = new Map(this.cols);
    const add = this.run(a, false);
    for (const s of add) m.set(s.name, s);
    return new DataFrame([...m.values()], this.cols.size ? this.height : undefined);
  }
  select(...a: unknown[]): DataFrame {
    return new DataFrame(this.run(a, false));
  }
  /** The rows at these positions. */
  private at(ix: number[]): DataFrame {
    return new DataFrame([...this.cols.values()].map((s) => s.with(ix.map((i) => s.values[i]))), ix.length);
  }
  filter(...a: unknown[]): DataFrame {
    let ix = Array.from({ length: this.height }, (_, i) => i);
    for (const s of this.run(a, false)) ix = ix.filter((i) => (s.scalar ? s.values[0] : s.values[i]) === true);
    return this.at(ix);
  }
  drop(...a: unknown[]): DataFrame {
    takeKw(a);
    const gone = new Set(exprs(a));
    return new DataFrame([...this.cols.values()].filter((s) => !gone.has(s.name)), this.height);
  }
  rename(map: unknown): DataFrame {
    const to = new Map(entries(map));
    return new DataFrame([...this.cols.values()].map((s) => s.with(s.values, s.dtype, (to.get(s.name) as string | undefined) ?? s.name)), this.height);
  }
  cast(d: unknown, k: Kw = new Kw({})): DataFrame {
    const to = isDict(d) ? new Map(entries(d)) : null;
    return new DataFrame([...this.cols.values()].map((s) => (to && !to.has(s.name) ? s : OPS.cast(s, [to ? to.get(s.name) : d], k.v))), this.height);
  }
  head(n: unknown = 5): DataFrame {
    return this.at(Array.from({ length: Math.min(this.height, Number(n)) }, (_, i) => i));
  }
  sort(...a: unknown[]): DataFrame {
    const k = takeKw(a) ?? {};
    const keys = exprs(a.length ? a : [k.by]).map((x) => (isExpr(x) ? x.ev(this)[0] : this.column(x as string)));
    const flag = (v: unknown, i: number): boolean => (Array.isArray(v) ? t(v[i]) : t(v));
    const ix = Array.from({ length: this.height }, (_, i) => i).sort((p, q) => {
      for (let i = 0; i < keys.length; i++) {
        const x = keys[i].values[p];
        const y = keys[i].values[q];
        if (x === null || y === null) {
          if (x === y) continue;
          return (x === null) === flag(k.nulls_last, i) ? 1 : -1;
        }
        const c = cmp(x, y);
        if (c) return flag(k.descending, i) ? -c : c;
      }
      return p - q;
    });
    return this.at(ix);
  }
  unique(...a: unknown[]): DataFrame {
    const k = takeKw(a) ?? {};
    const by = a[0] ?? k.subset;
    const ks = (by === undefined || by === null ? [...this.cols.values()] : exprs([by]).map((n) => this.column(n as string)));
    const key = (i: number): unknown => JSON.stringify(ks.map((s) => seen(s.values[i])));
    const kept = new Map<unknown, number>();
    for (let i = 0; i < this.height; i++) if (k.keep === 'last' || !kept.has(key(i))) kept.set(key(i), i);
    return this.at([...kept.values()].sort((p, q) => p - q));
  }
  /** A left or inner join on columns both frames have; a repeated name on the right takes `suffix`. */
  join(...a: unknown[]): DataFrame {
    const k = takeKw(a) ?? {};
    const right = a[0] as DataFrame;
    const on = exprs([a[1] ?? k.on]) as string[];
    const how = (a[2] ?? k.how ?? 'inner') as string;
    if (how !== 'left' && how !== 'inner') throw new ValueError(`join how=${how} is not supported here`);
    const key = (f: DataFrame, i: number): string | null => {
      const vs = on.map((n) => f.column(n).values[i]);
      return vs.includes(null) ? null : JSON.stringify(vs.map(seen));
    };
    for (const n of on) if (!this.column(n).dtype.__eq__(right.column(n).dtype)) throw new SchemaError(`datatypes of join keys don't match - \`${n}\``);
    const at = new Map<string, number[]>();
    for (let i = 0; i < right.height; i++) {
      const x = key(right, i);
      if (x !== null) at.set(x, [...(at.get(x) ?? []), i]);
    }
    const pairs: [number, number | null][] = [];
    for (let i = 0; i < this.height; i++) {
      const x = key(this, i);
      const hits = x === null ? undefined : at.get(x);
      if (hits) for (const j of hits) pairs.push([i, j]);
      else if (how === 'left') pairs.push([i, null]);
    }
    const suffix = (k.suffix as string | undefined) ?? '_right';
    return new DataFrame(
      [
        ...[...this.cols.values()].map((s) => s.with(pairs.map(([i]) => s.values[i]))),
        ...[...right.cols.values()].filter((s) => !on.includes(s.name)).map((s) => s.with(pairs.map(([, j]) => (j === null ? null : s.values[j])), s.dtype, this.cols.has(s.name) ? s.name + suffix : s.name)),
      ],
      pairs.length,
    );
  }
  with_row_index(name: unknown = 'index'): DataFrame {
    return new DataFrame([new Series(name as string, UInt32, Array.from({ length: this.height }, (_, i) => i)), ...this.cols.values()]);
  }
  get_column(n: unknown): unknown {
    return this.column(n as string);
  }
  get_columns(): unknown[] {
    return [...this.cols.values()];
  }
  to_series(i: unknown = 0): unknown {
    return [...this.cols.values()][Number(i)];
  }
  iter_rows(...a: unknown[]): unknown[] {
    return t(takeKw(a)?.named) ? this.to_dicts() : this.rows();
  }
  rows(...a: unknown[]): unknown[] {
    if (t(takeKw(a)?.named)) return this.to_dicts();
    const ss = [...this.cols.values()];
    return Array.from({ length: this.height }, (_, i) => tuple_(...ss.map((s) => s.values[i])));
  }
  to_dicts(): unknown[] {
    const ss = [...this.cols.values()];
    return Array.from({ length: this.height }, (_, i) => dict_(...ss.map((s) => [s.name, s.values[i]] as [unknown, unknown])));
  }
  /** Rows are the JavaScript answer whichever engine the caller asked for. */
  to_pandas(..._a: unknown[]): DataFrame {
    return this;
  }
  clone(): DataFrame {
    return this;
  }
  __repr__(): string {
    return `DataFrame(${this.height} x ${this.width})`;
  }
}
const isRow = (x: unknown): boolean => isDict(x);
const Frame: Fn = (...a) => {
  const k = takeKw(a) ?? {};
  const data = a[0] ?? k.data ?? null;
  const strict = k.strict === undefined || t(k.strict);
  const sch = a[1] ?? k.schema;
  const over = new Map(k.schema_overrides ? entries(k.schema_overrides) : []);
  let want: [string, unknown][] | null = null;
  if (sch !== undefined && sch !== null)
    want = isDict(sch) ? (Array.from(entries(sch)) as [string, unknown][]) : list(sch).map((x) => (typeof x === 'string' ? [x, null] : [(x as PyTuple)[0] as string, (x as PyTuple)[1]]));
  const type = (n: string, d: unknown): unknown => over.get(n) ?? d;
  if (data === null) return new DataFrame((want ?? []).map(([n, d]) => new Series(n, d ? dt(d) : Null, [])));
  if (data instanceof DataFrame) return data;
  if (isDict(data)) {
    const src = new Map(entries(data)) as Map<string, unknown>;
    const names = want ? want.map(([n]) => n) : [...src.keys()];
    const types = new Map(want ?? []);
    return new DataFrame(
      names.map((n) => {
        const v = src.get(n);
        const d = type(n, types.get(n) ?? null);
        if (v instanceof Series) return d ? series(n, v.values, d, strict) : v.with(v.values, v.dtype, n);
        if (v === undefined) return new Series(n, d ? dt(d) : Null, []);
        return typeof v === 'object' && v !== null && !isDict(v) && !(v instanceof DateOnly) ? series(n, list(v), d, strict) : new Series(n, d ? dt(d) : infer([v], strict), [v], true);
      }),
    );
  }
  const rows = list(data);
  if (rows.length && rows.every((r) => r instanceof Series)) return new DataFrame((rows as Series[]).map((s, i) => (want ? s.with(s.values, s.dtype, want[i][0]) : s)));
  if (!rows.length) return new DataFrame((want ?? []).map(([n, d]) => new Series(n, d ? dt(d) : Null, [])));
  if (rows.every((r) => isRow(r) || r === null)) return fromDicts(rows, want, type, strict);
  if (k.orient === 'row' || rows[0] instanceof PyTuple) {
    const names = want ?? (rows[0] as unknown[]).map((_, i) => [`column_${i}`, null] as [string, unknown]);
    return new DataFrame(names.map(([n, d], i) => series(n, rows.map((r) => (r as unknown[])[i]), type(n, d), strict)));
  }
  const names = want ?? (Array.isArray(rows[0]) ? rows : [rows]).map((_, i) => [`column_${i}`, null] as [string, unknown]);
  const cs = Array.isArray(rows[0]) ? (rows as unknown[][]) : [rows];
  return new DataFrame(names.map(([n, d], i) => series(n, cs[i], type(n, d), strict)));
};
function fromDicts(rows: unknown[], want: [string, unknown][] | null, type: (n: string, d: unknown) => unknown, strict: boolean): DataFrame {
  const maps = rows.map((r) => new Map(r === null ? [] : entries(r)) as Map<string, unknown>);
  const names = new Map<string, unknown>(want ?? []);
  if (!want) for (const m of maps) for (const n of m.keys()) if (!names.has(n)) names.set(n, null);
  return new DataFrame([...names].map(([n, d]) => series(n, maps.map((m) => m.get(n) ?? null), type(n, d), strict)), rows.length);
}
Object.assign(Frame, { prototype: DataFrame.prototype, $test: (x: unknown) => x instanceof DataFrame });

function concat(fs: unknown, ...a: unknown[]): unknown {
  const how = ((takeKw(a) ?? {}).how as string | undefined) ?? 'vertical';
  const all = list(fs) as DataFrame[];
  if (!all.length) throw new ValueError('cannot concat empty list');
  if ((all[0] as unknown) instanceof Series) return new Series((all[0] as unknown as Series).name, (all[0] as unknown as Series).dtype, (all as unknown as Series[]).flatMap((s) => s.values));
  if (how.startsWith('horizontal')) return new DataFrame(all.flatMap((f) => [...f.cols.values()]));
  const names = new Map<string, DType>();
  for (const f of all)
    for (const s of f.cols.values()) {
      const old = names.get(s.name);
      if (old && !old.__eq__(s.dtype) && !how.endsWith('relaxed')) throw new SchemaError(`type ${repr(s.dtype)} is incompatible with expected type ${repr(old)}`);
      names.set(s.name, old ? merge(old, s.dtype, false) : s.dtype);
    }
  if (how.startsWith('vertical') && all.some((f) => f.width !== all[0].width)) throw new ShapeError('unable to append to a DataFrame of a different width');
  return new DataFrame([...names].map(([n, d]) => new Series(n, d, all.flatMap((f) => {
    const s = f.cols.get(n);
    return s ? s.values.map((v) => cast1(v, s.dtype, d) ?? null) : Array.from({ length: f.height }, () => null);
  }))));
}
/** `pl.read_csv` of a text: quoted fields, a header row, columns typed by their values. */
function read_csv(src: unknown, ...a: unknown[]): unknown {
  const k = takeKw(a) ?? {};
  const s = typeof src === 'string' ? src : ((src as { read(): unknown }).read() as string);
  const rows: string[][] = [[]];
  const q: boolean[][] = [[]];
  const sep = (k.separator as string | undefined) ?? ',';
  for (let i = 0, f = '', quoted = false; ; ) {
    const c = s[i];
    if (c === '"' && f === '' && !quoted) {
      quoted = true;
      for (i++; i < s.length; i++) {
        if (s[i] !== '"') f += s[i];
        else if (s[i + 1] === '"') f += s[i++];
        else break;
      }
      i++;
    } else if (c === undefined || c === sep || c === '\n' || c === '\r') {
      rows[rows.length - 1].push(f);
      q[q.length - 1].push(quoted);
      f = '';
      quoted = false;
      if (c === undefined) break;
      if (c === '\r' && s[i + 1] === '\n') i++;
      i++;
      if (c !== sep) {
        rows.push([]);
        q.push([]);
      }
    } else {
      f += c;
      i++;
    }
  }
  const blank = (r: string[]): boolean => r.length === 1 && r[0] === '';
  const body = rows.map((r, i) => [r, q[i]] as const).filter(([r]) => !blank(r));
  if (!body.length) throw new PolarsError('empty CSV');
  const head = (body.shift() as readonly [string[], boolean[]])[0].map((n) => n.replace(/^\ufeff/, ''));
  const had = new Map<string, number>();
  const names = head.map((n) => {
    const c = had.get(n) ?? 0;
    had.set(n, c + 1);
    return c ? `${n}_duplicated_${c - 1}` : n;
  });
  const nulls = new Set(typeof k.null_values === 'string' ? [k.null_values] : k.null_values ? (list(k.null_values) as string[]) : []);
  const asText = k.infer_schema === false || k.infer_schema_length === 0;
  const over = new Map(k.schema_overrides ? entries(k.schema_overrides) : []);
  return new DataFrame(
    names.map((n, i) => {
      const vs = body.map(([r, qs]) => {
        const v = r[i];
        return v === undefined || (v === '' && !qs[i]) || nulls.has(v) ? null : v;
      });
      const some = vs.filter((v): v is string => v !== null);
      const d = over.has(n) ? dt(over.get(n)) : asText || !some.length ? String : some.every((v) => /^[+-]?\d+$/.test(v)) ? Int64 : some.every((v) => cast1(v, String, Float64) !== null) ? Float64 : some.every((v) => v === 'true' || v === 'false') ? Boolean : String;
      return new Series(n, d, vs.map((v) => cast1(v, String, d) ?? null));
    }),
  );
}

const col: Fn = (...a) => {
  const xs = a.flatMap((x) => (typeof x === 'string' || x instanceof DType || typeof x === 'function' ? [x] : list(x)));
  return new Expr((df) => xs.flatMap((x) => (typeof x === 'string' ? (x === '*' ? [...df.cols.values()] : /^\^.*\$$/.test(x) ? [...df.cols.values()].filter((s) => rx(x).test(s.name)) : [df.column(x)]) : [...df.cols.values()].filter((s) => s.dtype.__eq__(x)))));
};
export const pl = library({
  Int64, Int32, Int16, Int8, UInt32, UInt64, Float64, Float32, String, Utf8, Boolean, Date, Time: Time_, Null, Object: Object_, Datetime, List, Struct,
  DataFrame: Frame,
  Series: Series_,
  Expr,
  exceptions,
  col,
  lit: (v: unknown, k: Kw = new Kw({})): Expr => new Expr(() => v instanceof Series ? [v] : [new Series('literal', k.v.dtype ? dt(k.v.dtype) : infer([v], false), [k.v.dtype ? (cell(v, dt(k.v.dtype), false) ?? null) : v], true)]),
  all: (): Expr => col('*') as Expr,
  exclude: (...a: unknown[]): Expr => (col('*') as Expr).exclude(...a),
  when: (c: unknown): unknown => methods({ then: (v) => new When([[c as Expr, v]]) }),
  coalesce: (...a: unknown[]): Expr =>
    new Expr((df) => {
      const ss = exprs(a).flatMap((x) => (isExpr(x) ? x.ev(df) : typeof x === 'string' ? [df.column(x)] : [asS(x)]));
      return [ss.reduce((p, q) => OPS.fill_null(p, [q], {}))];
    }),
  struct: (...a: unknown[]): Expr =>
    new Expr((df) => {
      const ss = exprs(a).flatMap((x) => (isExpr(x) ? x.ev(df) : [df.column(x as string)]));
      return [new Series(ss[0]?.name ?? '', new DType('Struct', null, null, null, ss.map((s) => [s.name, s.dtype])), Array.from({ length: df.height }, (_, i) => dict_(...ss.map((s) => [s.name, s.values[s.scalar ? 0 : i]] as [unknown, unknown]))))];
    }),
  concat,
  from_dicts: (rows: unknown, ...a: unknown[]): unknown => {
    const r = list(rows);
    const k = takeKw(a) ?? {};
    if (!r.length && !k.schema) throw new PolarsError('no data, cannot infer schema');
    return Frame(r, new Kw(k));
  },
  read_csv,
  len: (): Expr => new Expr((df) => [new Series('len', UInt32, [df.height], true)]),
});
