/**
 * Python's own behaviour, for the modules `tools/transpile/py2ts.py` turns from Python into
 * TypeScript (`src/generated/py/`): truth, comparison, arithmetic, containers, text methods,
 * formatting and errors. Hand-written; the library modules (`re`, `datetime`, `polars`, the HTML
 * readers) are beside it and `rt.ts` is what the generated code imports as `$`.
 *
 * Limits, on purpose: numbers are JavaScript numbers, so a whole-number float prints without
 * `.0`; and a plain object keeps integer-like keys in number order (`json.loads` here keeps the
 * document's order by returning a `PyDict` for such an object).
 */

export type Fn = (...args: unknown[]) => unknown;
type Obj_ = Record<string, unknown>;

const LIBRARY = Object.create(Object.prototype) as object;
/** An object of functions that is a module or an instance to Python, never a dict. */
export const library = <T extends object>(o: T): T => Object.setPrototypeOf(o, LIBRARY) as T;

/** The locks the code being run holds, outermost first (see `http.ts`: a request sent inside one has its turn). */
export const heldLocks: object[] = [];

const resets: (() => void)[] = [];
/** Generated modules say here how to forget what they keep between calls (a token, a kept answer). */
export const onReset = (f: () => void): void => void resets.push(f);
/** Forget everything the translated families keep between calls. */
export const resetKept = (): void => {
  for (const f of resets) f();
};

/** Keyword arguments, always passed last. */
export class Kw {
  constructor(readonly v: Obj_) {}
}
export const kw = (v: Obj_): Kw => new Kw(v);

// ---------------------------------------------------------------- errors

export class PyException extends Error {
  args: unknown[];
  declare __cause__: unknown;
  constructor(...args: unknown[]) {
    super('');
    this.args = tuple_(...args);
    this.name = new.target.name;
    Object.defineProperty(this, 'message', {
      configurable: true,
      get: () => this.__str__(),
    });
  }
  __str__(): string {
    if (this.args.length === 0) return '';
    return this.args.length === 1 ? str(this.args[0]) : repr(this.args);
  }
}
export { PyException as Exception };
export class BaseException extends PyException {}
export class Warning extends PyException {}
export class UserWarning extends Warning {}
export class DeprecationWarning extends Warning {}
export class RuntimeWarning extends Warning {}
export class FutureWarning extends Warning {}
export class ArithmeticError extends PyException {}
export class ZeroDivisionError extends ArithmeticError {}
export class OverflowError extends ArithmeticError {}
export class AssertionError extends PyException {}
export class AttributeError extends PyException {}
export class EOFError extends PyException {}
export class ImportError extends PyException {}
export class ModuleNotFoundError extends ImportError {}
export class LookupError extends PyException {}
export class IndexError extends LookupError {}
export class KeyError extends LookupError {
  override __str__(): string {
    return this.args.length === 1 ? repr(this.args[0]) : super.__str__();
  }
}
export class OSError extends PyException {}
export class ConnectionError extends OSError {}
export class ConnectionRefusedError extends ConnectionError {}
export class TimeoutError extends OSError {}
export class RuntimeError extends PyException {}
export class NotImplementedError extends RuntimeError {}
export class RecursionError extends RuntimeError {}
export class StopIteration extends PyException {}
export class TypeError_ extends PyException {
  constructor(...args: unknown[]) {
    super(...args);
    this.name = 'TypeError';
  }
}
export { TypeError_ as TypeError };
export class ValueError extends PyException {}
export class UnicodeError extends ValueError {}
export class UnicodeDecodeError extends UnicodeError {}
export class UnicodeEncodeError extends UnicodeError {}

/** Whether a caught value is one of these Python errors. A plain JS error only matches `Exception`. */
export function isExc(e: unknown, cls: unknown): boolean {
  if (Array.isArray(cls)) return cls.some((c) => isExc(e, c));
  if (cls === PyException || cls === BaseException) return e instanceof Error;
  return typeof cls === 'function' && e instanceof (cls as unknown as new () => object);
}
export const raising = (x: unknown): unknown =>
  typeof x === 'function' ? new (x as new () => unknown)() : x;
export function from_(x: unknown, cause: unknown): unknown {
  const e = raising(x) as Obj_;
  e.__cause__ = cause;
  if (cause !== null) Object.defineProperty(e, 'cause', { value: cause, configurable: true, enumerable: false });
  return e;
}

// ---------------------------------------------------------------- containers

export class PyTuple extends Array<unknown> {
  static override get [Symbol.species](): ArrayConstructor {
    return Array;
  }
}
export function tuple_(...items: unknown[]): PyTuple {
  const t = new PyTuple();
  for (let i = 0; i < items.length; i++) t.push(items[i]);
  return t;
}
export function tuple(it?: unknown): PyTuple {
  const t = new PyTuple();
  if (it !== undefined) for (const x of iter(it)) t.push(x);
  return t;
}
export class NamedTuple extends PyTuple {
  static $fields: string[] = [];
  constructor(items: unknown[]) {
    super();
    for (const x of items) this.push(x);
  }
  _asdict(): PyDict {
    const f = (this.constructor as typeof NamedTuple).$fields;
    return dict_(...f.map((n, i) => [n, this[i]] as [unknown, unknown]));
  }
  _replace(k: Kw): unknown {
    const C = this.constructor as unknown as typeof NamedTuple & (new (...a: unknown[]) => unknown);
    return new C(...C.$fields.map((n, i) => (n in k.v ? k.v[n] : this[i])));
  }
}
/** The base of a transpiled class with no other base. */
export class Obj {
  [name: string]: unknown;
}

let ids = 0;
const idOf = new WeakMap<object, number>();
export function id(x: unknown): number {
  if (x === null || typeof x !== 'object' && typeof x !== 'function') throw new TypeError_('id() of a plain value');
  let n = idOf.get(x as object);
  if (n === undefined) idOf.set(x as object, (n = ++ids));
  return n;
}

/** The Map key two equal Python values share. */
export function hash(x: unknown): unknown {
  if (typeof x === 'string') return x;
  if (typeof x === 'number') return x;
  if (typeof x === 'boolean') return x ? 1 : 0;
  if (typeof x === 'bigint') return Number.isSafeInteger(Number(x)) ? Number(x) : x;
  if (x === null || x === undefined) return null;
  if (x instanceof PyTuple) {
    return `\u0000t${x
      .map((v) => {
        const h = hash(v);
        return typeof h === 'string' ? `s${h.length}:${h}` : typeof h === 'object' && h !== null ? `o${id(h)}` : typeof h === 'function' ? `o${id(h)}` : `n${String(h)}`;
      })
      .join('\u0001')}`;
  }
  if (x instanceof PySet) return `\u0000f${[...x.map.keys()].map(String).sort().join('\u0001')}`;
  if (Array.isArray(x) || isDict(x)) throw new TypeError_(`unhashable type: '${typeName(x)}'`);
  const h = (x as Obj_).__hash__;
  return typeof h === 'function' ? `\u0000h${String((h as Fn).call(x))}` : x;
}

export class PyDict {
  readonly map = new Map<unknown, [unknown, unknown]>();
  get size(): number {
    return this.map.size;
  }
  set(k: unknown, v: unknown): this {
    const h = hash(k);
    const e = this.map.get(h);
    if (e) e[1] = v;
    else this.map.set(h, [k, v]);
    return this;
  }
  /** Missing keys go here: `defaultdict` and `Counter` override it. */
  missing(k: unknown): unknown {
    throw new KeyError(k);
  }
  copy(): PyDict {
    const d = new (this.constructor as new () => PyDict)();
    for (const [k, v] of this.map.values()) d.set(k, v);
    return d;
  }
}
export class PySet {
  readonly map = new Map<unknown, unknown>();
  constructor(it?: Iterable<unknown>) {
    if (it) for (const x of it) this.add(x);
  }
  get size(): number {
    return this.map.size;
  }
  has(x: unknown): boolean {
    return this.map.has(hash(x));
  }
  add(x: unknown): null {
    const h = hash(x);
    if (!this.map.has(h)) this.map.set(h, x);
    return null;
  }
  [Symbol.iterator](): IterableIterator<unknown> {
    return this.map.values();
  }
}

const own = Object.prototype.hasOwnProperty;
const has = (o: unknown, k: string): boolean => own.call(o, k);
function isPlain(x: unknown): x is Obj_ {
  if (x === null || typeof x !== 'object') return false;
  const p = Object.getPrototypeOf(x);
  return p === Object.prototype || p === null;
}
export const isDict = (x: unknown): x is PyDict | Obj_ => x instanceof PyDict || isPlain(x);

class Star {
  constructor(readonly d: unknown) {}
}
/** `**d` inside a dict display. */
export const star = (d: unknown): Star => new Star(d);
export function dict_(...items: ([unknown, unknown] | Star)[]): PyDict {
  const d = new PyDict();
  for (const it of items) {
    if (it instanceof Star) for (const [k, v] of entries(it.d)) d.set(k, v);
    else d.set(it[0], it[1]);
  }
  return d;
}
export function* entries(d: unknown): Generator<[unknown, unknown]> {
  if (d instanceof PyDict) for (const e of d.map.values()) yield e;
  else if (isPlain(d)) for (const k of Object.keys(d)) yield [k, d[k]];
  else if (d !== null && typeof d === 'object' && typeof (d as Obj_).items === 'function') {
    for (const e of ((d as Obj_).items as Fn)() as Iterable<[unknown, unknown]>) yield e;
  } else throw new TypeError_(`'${typeName(d)}' object is not a mapping`);
}
function fill(d: PyDict, src: unknown): void {
  if (isDict(src) || (src !== null && typeof src === 'object' && typeof (src as Obj_).keys === 'function' && !Array.isArray(src) && !(src instanceof PySet)))
    for (const [k, v] of entries(src)) d.set(k, v);
  else
    for (const p of iter(src)) {
      const [k, v] = unpack(p, 2);
      d.set(k, v);
    }
}
export function dict(...args: unknown[]): PyDict {
  const k = takeKw(args);
  const d = new PyDict();
  if (args.length) fill(d, args[0]);
  if (k) for (const n of Object.keys(k)) d.set(n, k[n]);
  return d;
}
export function set_(it?: unknown): PySet {
  return it === undefined ? new PySet() : new PySet(iter(it));
}
export { set_ as frozenset };
export const list = (it?: unknown): unknown[] => (it === undefined ? [] : Array.from(iter(it)));
/** `d` as the plain object keyword arguments travel in. */
export function kwargs(d: unknown): Obj_ {
  if (isPlain(d)) return d;
  const o: Obj_ = {};
  for (const [k, v] of entries(d)) o[k as string] = v;
  return o;
}

/** Pop a trailing `Kw` off an argument list. */
export function takeKw(args: unknown[]): Obj_ | null {
  const last = args[args.length - 1];
  if (!(last instanceof Kw)) return null;
  args.pop();
  return last.v;
}

// ---------------------------------------------------------------- calls

interface Parsed {
  pos: string[];
  vararg: boolean;
  kwonly: string[];
  kwarg: boolean;
}
const parsed = new Map<string, Parsed>();
function parseSig(text: string): Parsed {
  let p = parsed.get(text);
  if (p) return p;
  p = { pos: [], vararg: false, kwonly: [], kwarg: false };
  let star_ = false;
  for (const n of text ? text.split(',') : []) {
    if (n.startsWith('**')) p.kwarg = true;
    else if (n.startsWith('*')) {
      star_ = true;
      p.vararg = n.length > 1;
    } else (star_ ? p.kwonly : p.pos).push(n);
  }
  parsed.set(text, p);
  return p;
}
/** Python's argument binding: positional, `*args` as one array, keyword-only, `**kwargs` as one object. */
export function bind(sigText: string, args: unknown[], k: Obj_ | null, name = 'function'): unknown[] {
  const p = parseSig(sigText);
  if (!k && args.length <= p.pos.length && !p.vararg) return args;
  const out: unknown[] = args.slice(0, p.pos.length);
  const extra = args.slice(p.pos.length);
  if (extra.length && !p.vararg)
    throw new TypeError_(`${name}() takes ${p.pos.length} positional arguments but ${args.length} were given`);
  const rest: Obj_ = {};
  let restN = 0;
  const kwonly: unknown[] = p.kwonly.map(() => undefined);
  for (const n of k ? Object.keys(k) : []) {
    const i = p.pos.indexOf(n);
    const j = i < 0 ? p.kwonly.indexOf(n) : -1;
    if (i >= 0) {
      if (i < args.length) throw new TypeError_(`${name}() got multiple values for argument '${n}'`);
      out[i] = k![n];
    } else if (j >= 0) kwonly[j] = k![n];
    else if (p.kwarg) {
      rest[n] = k![n];
      restN++;
    } else throw new TypeError_(`${name}() got an unexpected keyword argument '${n}'`);
  }
  for (let i = 0; i < p.pos.length; i++) if (!(i in out)) out[i] = undefined;
  if (p.vararg) out.push(extra);
  out.push(...kwonly);
  if (p.kwarg) out.push(restN ? rest : undefined);
  return out;
}

/** A decorator on a method: applied to the method as the instance has it. */
export function decorate(C: unknown, name: string, deco: unknown): void {
  const proto = (C as { prototype: Obj_ }).prototype;
  const own_ = proto[name] as Fn;
  Object.defineProperty(proto, name, {
    configurable: true,
    writable: true,
    value: function (this: unknown, ...a: unknown[]) {
      return (callf(deco, [(...b: unknown[]) => own_.apply(this, b)]) as Fn)(...a);
    },
  });
}
/** The way back: arguments in the emitter's order as Python positionals and keywords. */
export function spread(sigText: string, a: unknown[]): [unknown[], Kw | undefined] {
  const p = parseSig(sigText);
  const pos = a.slice(0, p.pos.length);
  const k: Obj_ = {};
  while (pos.length && pos[pos.length - 1] === undefined) pos.pop();
  const hole = pos.indexOf(undefined);
  if (hole >= 0) {
    pos.slice(hole).forEach((v, i) => {
      if (v !== undefined) k[p.pos[hole + i]] = v;
    });
    pos.length = hole;
  }
  let i = p.pos.length;
  if (p.vararg) pos.push(...((a[i++] as unknown[] | undefined) ?? []));
  for (const n of p.kwonly) {
    if (a[i] !== undefined) k[n] = a[i];
    i++;
  }
  if (p.kwarg && a[i] !== undefined) Object.assign(k, kwargs(a[i]));
  return [pos, Object.keys(k).length ? new Kw(k) : undefined];
}

const SIG = Symbol('signature');
const NAME = Symbol('name');
type Tagged = Fn & { [SIG]?: string; [NAME]?: string };
export function sig<T>(f: T, text: string): T {
  (f as Tagged)[SIG] = text;
  return f;
}
export const fn = <T>(text: string, f: T): T => sig(f, text);
export const sigOf = (f: unknown): string | undefined => (f as Tagged)[SIG];
/** `functools.wraps`: the wrapper answers to the wrapped function's name and arguments. */
export function named<T>(f: T, name: string): T {
  (f as Tagged)[NAME] = name;
  return f;
}
export function funcName(f: unknown): string {
  const n = (f as Tagged)[NAME] ?? (f as Fn).name;
  return n.endsWith('$') ? n.slice(0, -1) : n;
}
/** A library class generated code calls without `new`, as Python does. */
export function pyClass<T extends object>(C: new (...a: never[]) => T, name: string, statics: Record<string, Fn | object> = {}): Fn & Record<string, Fn> {
  const K = C as unknown as new (...a: unknown[]) => T;
  const f = function (this: unknown, ...a: unknown[]): T {
    return Reflect.construct(K, a, new.target ?? K) as T;
  };
  f.prototype = K.prototype as object;
  Object.defineProperty(K.prototype, 'constructor', { value: f, configurable: true, writable: true });
  return Object.assign(named(f as Fn, name), statics, { $class: true }) as unknown as Fn & Record<string, Fn>;
}
const isClass = (f: unknown): boolean =>
  typeof f === 'function' && (has(f, '$class') || has(f, '$sigs') || has(f, '$fields') || (f as Fn).prototype instanceof PyException || /^class\b/.test(Function.prototype.toString.call(f)));

function classSig(C: unknown, name: string): string | undefined {
  for (let c = C as Obj_ | null; c && c !== (Function.prototype as unknown); c = Object.getPrototypeOf(c) as Obj_ | null) {
    if (has(c, '$sigs') && name in (c.$sigs as Obj_)) return (c.$sigs as Record<string, string>)[name];
    if (name === '__init__' && has(c, '$fields')) return (c.$fields as string[]).join(',');
  }
  return undefined;
}
export function make(C: unknown, args: unknown[], k?: Kw): unknown {
  const s = classSig(C, '__init__');
  const K = C as new (...a: unknown[]) => unknown;
  if (s !== undefined) return new K(...bind(s, args, k ? k.v : null, funcName(C)));
  return k ? new K(...args, k) : new K(...args);
}
export function callf(f: unknown, args: unknown[], k?: Kw): unknown {
  if (typeof f !== 'function') {
    const c = f !== null && typeof f === 'object' ? (f as Obj_).__call__ : undefined;
    if (typeof c === 'function') return callMethod(f as object, '__call__', c as Fn, args, k);
    throw new TypeError_(`'${typeName(f)}' object is not callable`);
  }
  const s = (f as Tagged)[SIG];
  if (s !== undefined) return (f as Fn)(...bind(s, args, k ? k.v : null, funcName(f)));
  if (isClass(f)) return make(f, args, k);
  return k ? (f as Fn)(...args, k) : (f as Fn)(...args);
}
function callMethod(o: object, name: string, f: Fn, args: unknown[], k?: Kw): unknown {
  const s = has(o, name) ? (f as Tagged)[SIG] : (classSig(o.constructor, name) ?? (f as Tagged)[SIG]);
  if (s !== undefined) return f.apply(o, bind(s, args, k ? k.v : null, name));
  return k ? f.call(o, ...args, k) : f.apply(o, args);
}
export function m(o: unknown, name: string, ...args: unknown[]): unknown {
  let table: Record<string, Fn> | undefined;
  if (typeof o === 'string') table = STR;
  else if (Array.isArray(o)) {
    if (o instanceof NamedTuple && typeof (o as unknown as Obj_)[name] === 'function' && !(name in LIST)) table = undefined;
    else table = LIST;
  } else if (isPlain(o)) table = DICT;
  else if (o instanceof PyDict) table = typeof (o as unknown as Obj_)[name] === 'function' && !(name in DICT) ? undefined : DICT;
  else if (o instanceof PySet) table = SET;
  else if (typeof o === 'number' || typeof o === 'boolean') table = NUM;
  else if (o instanceof Uint8Array) table = BYTES;
  if (table) {
    const f = table[name];
    if (f === undefined) throw new AttributeError(`'${typeName(o)}' object has no attribute '${name}'`);
    return f(o, ...args);
  }
  if (o === null || o === undefined) throw new AttributeError(`'NoneType' object has no attribute '${name}'`);
  const f = (o as Obj_)[name];
  if (typeof f !== 'function') {
    if (typeof o === 'function') {
      const t = o as unknown as PyType;
      if (t.$statics && name in t.$statics) return t.$statics[name](...args);
      if ((t as Partial<PyType>).$test) return m(args[0], name, ...args.slice(1));
      const u = (o.prototype as Obj_ | undefined)?.[name];
      if (typeof u === 'function') return m(args[0], name, ...args.slice(1));
    }
    if (f !== undefined) {
      const k = args.at(-1) instanceof Kw ? (args.pop() as Kw) : undefined;
      return callf(f, args, k);
    }
    throw new AttributeError(`'${typeName(o)}' object has no attribute '${name}'`);
  }
  const k = args.at(-1) instanceof Kw ? (args.pop() as Kw) : undefined;
  if (typeof o === 'function') {
    const s = classSig(o, name) ?? (f as Tagged)[SIG];
    return s !== undefined ? (f as Fn).apply(o, bind(s, args, k ? k.v : null, name)) : k ? (f as Fn).call(o, ...args, k) : (f as Fn).apply(o, args);
  }
  if (isClass(f) && !has(o, name) === false) return callf(f, args, k);
  return callMethod(o as object, name, f as Fn, args, k);
}
export function attr(o: unknown, name: string): unknown {
  if (o === null || o === undefined) throw new AttributeError(`'NoneType' object has no attribute '${name}'`);
  if (typeof o === 'function') {
    if (name === '__name__' || name === '__qualname__') return typeLabel(o);
    if (name === '__doc__') return null;
    if (name === '__wrapped__' && !has(o, name)) throw new AttributeError(`'function' object has no attribute '${name}'`);
    if ('$test' in o && !(name in o)) return (x: unknown, ...a: unknown[]): unknown => m(x, name, ...a); // `str.lower`
  }
  if (name === '__class__') return type(o);
  if (name === '__dict__') return { ...(o as Obj_) };
  const prim = typeof o !== 'object' && typeof o !== 'function';
  if (prim || Array.isArray(o) || isDict(o) || o instanceof PySet || o instanceof Uint8Array) {
    if (o instanceof NamedTuple && has(o, name)) return (o as unknown as Obj_)[name];
    if (typeof o === 'number' && (name === 'real' || name === 'numerator')) return o;
    const table = tableOf(o);
    if (table && name in table) return (...a: unknown[]): unknown => m(o, name, ...a);
    if (!prim && name in (o as object) && !(name in Array.prototype) && !isPlain(o)) return (o as Obj_)[name];
    throw new AttributeError(`'${typeName(o)}' object has no attribute '${name}'`);
  }
  if (o instanceof Error && (name === '__cause__' || name === '__context__')) return (o as unknown as Obj_)[name] ?? null;
  const v = (o as Obj_)[name];
  if (v === undefined) throw new AttributeError(`'${typeName(o)}' object has no attribute '${name}'`);
  if (typeof v === 'function' && typeof o === 'object' && !has(o, name) && !isClass(v) && !(v as Partial<PyType>).$test) {
    const s = classSig((o as object).constructor, name);
    const b: Fn = (...a) => (v as Fn).apply(o, a);
    return s === undefined ? b : sig(b, s);
  }
  return v;
}
function tableOf(o: unknown): Record<string, Fn> | undefined {
  if (typeof o === 'string') return STR;
  if (Array.isArray(o)) return LIST;
  if (isDict(o)) return DICT;
  if (o instanceof PySet) return SET;
  if (typeof o === 'number' || typeof o === 'boolean') return NUM;
  return o instanceof Uint8Array ? BYTES : undefined;
}
export function getattr(o: unknown, name: unknown, dflt?: unknown): unknown {
  if (dflt === undefined) return attr(o, name as string);
  try {
    return attr(o, name as string);
  } catch (e) {
    if (e instanceof AttributeError) return dflt;
    throw e;
  }
}
/** `getattr(module, name)`: a name of a translated module (one that is a word JavaScript keeps ends in `_`). */
export function modattr(m: object, name: unknown, dflt?: unknown): unknown {
  const at = m as Obj_;
  for (const k of [`${name}`, `${name}_`]) if (Object.hasOwn(at, k)) return at[k];
  if (dflt !== undefined) return dflt;
  throw new AttributeError(`module has no attribute '${str(name)}'`);
}
export function hasattr(o: unknown, name: unknown): boolean {
  try {
    attr(o, name as string);
    return true;
  } catch (e) {
    if (e instanceof AttributeError) return false;
    throw e;
  }
}
export function setattr(o: unknown, name: unknown, v: unknown): null {
  if (o === null || typeof o !== 'object' && typeof o !== 'function') throw new AttributeError(`'${typeName(o)}' object has no attribute '${str(name)}'`);
  (o as Obj_)[name as string] = v;
  return null;
}

// ---------------------------------------------------------------- types

export interface PyType extends Fn {
  $test: (x: unknown) => boolean;
  $statics?: Record<string, Fn>;
}
export function mkType(name: string, call: Fn, test: (x: unknown) => boolean, statics?: Record<string, Fn>): PyType {
  const f = ((...a: unknown[]) => call(...a)) as PyType;
  f.$test = test;
  if (statics) f.$statics = statics;
  return named(f, name);
}
const fromkeys: Fn = (keys, v = null) => {
  const d = new PyDict();
  for (const k of iter(keys)) d.set(k, v);
  return d;
};
export const b_int = mkType('int', (...a) => int(...a), (x) => typeof x === 'boolean' || (typeof x === 'number' && Number.isInteger(x)) || typeof x === 'bigint');
export const b_float = mkType('float', (x) => float(x), (x) => typeof x === 'number' && !Number.isInteger(x));
export const b_bool = mkType('bool', (x) => t(x), (x) => typeof x === 'boolean');
export const b_str = mkType('str', (...a) => str_(...a), (x) => typeof x === 'string', { maketrans: (...a) => maketrans(...a) });
export const b_list = mkType('list', (x) => list(x), (x) => Array.isArray(x) && !(x instanceof PyTuple));
export const b_tuple = mkType('tuple', (x) => tuple(x), (x) => x instanceof PyTuple);
export const b_dict = mkType('dict', (...a) => dict(...a), isDict, { fromkeys });
export const b_set = mkType('set', (x) => set_(x), (x) => x instanceof PySet);
export const b_frozenset = b_set;
export const b_bytes = mkType('bytes', (...a) => bytes_(...a), (x) => x instanceof Uint8Array);
export const b_bytearray = b_bytes;
export const bytearray = (...a: unknown[]): Uint8Array => bytes_(...a);
export const b_object = mkType('object', () => new Obj(), () => true);
export const b_type = mkType('type', (x) => type(x), (x) => typeof x === 'function' && (isClass(x) || '$test' in x));
export const b_none = mkType('NoneType', () => null, (x) => x === null || x === undefined);
const b_function = mkType('function', () => null, (x) => typeof x === 'function');

export function type(x: unknown): unknown {
  if (x === null || x === undefined) return b_none;
  switch (typeof x) {
    case 'string':
      return b_str;
    case 'number':
      return Number.isInteger(x) ? b_int : b_float;
    case 'bigint':
      return b_int;
    case 'boolean':
      return b_bool;
    case 'function':
      return isClass(x) || '$test' in x ? b_type : b_function;
  }
  if (Array.isArray(x)) return x instanceof NamedTuple ? x.constructor : x instanceof PyTuple ? b_tuple : b_list;
  if (isPlain(x)) return b_dict;
  if (x instanceof PyDict) return x.constructor === PyDict ? b_dict : x.constructor;
  if (x instanceof PySet) return b_set;
  if (x instanceof Uint8Array) return b_bytes;
  return (x as object).constructor;
}
function typeLabel(T: unknown): string {
  const n = funcName(T);
  return n === 'TypeError_' ? 'TypeError' : n === 'PyException' ? 'Exception' : n;
}
export const typeName = (x: unknown): string => typeLabel(type(x));
export function isinstance(x: unknown, cls: unknown): boolean {
  if (Array.isArray(cls)) return cls.some((c) => isinstance(x, c));
  if (cls === null) return x === null;
  const test = (cls as Partial<PyType>).$test;
  if (test) return test(x);
  if (cls === PyException) return x instanceof Error;
  return typeof cls === 'function' && x instanceof (cls as unknown as new () => object);
}
export function issubclass(a: unknown, b: unknown): boolean {
  if (Array.isArray(b)) return b.some((c) => issubclass(a, c));
  return a === b || (a === b_bool && b === b_int) || (typeof a === 'function' && typeof b === 'function' && b.prototype !== undefined && a.prototype instanceof (b as unknown as new () => object));
}
export const callable = (x: unknown): boolean =>
  typeof x === 'function' || (x !== null && typeof x === 'object' && typeof (x as Obj_).__call__ === 'function');

// ---------------------------------------------------------------- truth and comparison

export function t(x: unknown): boolean {
  switch (typeof x) {
    case 'boolean':
      return x;
    case 'number':
      return x !== 0;
    case 'string':
      return x !== '';
    case 'undefined':
      return false;
    case 'function':
      return true;
    case 'bigint':
      return x !== 0n;
  }
  if (x === null) return false;
  if (Array.isArray(x) || x instanceof Uint8Array) return x.length > 0;
  if (x instanceof PyDict || x instanceof PySet) return x.size > 0;
  if (isPlain(x)) {
    for (const k in x) if (has(x, k)) return true;
    return false;
  }
  const o = x as Obj_;
  if (typeof o.__bool__ === 'function') return t((o.__bool__ as Fn)());
  if (typeof o.__len__ === 'function') return (o.__len__ as Fn)() !== 0;
  return true;
}
export const not = (x: unknown): boolean => !t(x);

/** A whole number too large for a JavaScript number arrives as a `bigint`, and prints exactly. */
const isNum = (x: unknown): x is number | boolean => typeof x === 'number' || typeof x === 'boolean' || typeof x === 'bigint';
function dunder(a: unknown, b: unknown, name: string, back: string): unknown {
  if (a !== null && typeof a === 'object') {
    const f = (a as Obj_)[name];
    if (typeof f === 'function') {
      const r = (f as Fn).call(a, b);
      if (r !== undefined) return r;
    }
  }
  if (b !== null && typeof b === 'object') {
    const f = (b as Obj_)[back];
    if (typeof f === 'function') return (f as Fn).call(b, a);
  }
  return undefined;
}
/** Value equality as Python has it (a list never equals a tuple). */
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === undefined) return b === null;
  if (b === undefined) return a === null;
  if (a === null || b === null) return false;
  if (typeof a === 'bigint' && typeof b === 'bigint') return a === b;
  if (isNum(a) && isNum(b)) return Number(a) === Number(b);
  if (typeof a !== 'object' || typeof b !== 'object') {
    return typeof a === 'object' || typeof b === 'object' ? dunder(a, b, '__eq__', '__eq__') === true : false;
  }
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length || a instanceof PyTuple !== b instanceof PyTuple) return false;
    for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false;
    return true;
  }
  if (isDict(a)) {
    if (!isDict(b) || len(a) !== len(b)) return false;
    for (const [k, v] of entries(a)) if (!in_(k, b) || !same(v, DICT.get(b, k))) return false;
    return true;
  }
  if (a instanceof PySet) {
    if (!(b instanceof PySet) || a.size !== b.size) return false;
    for (const x of a) if (!b.has(x)) return false;
    return true;
  }
  if (a instanceof Uint8Array) return b instanceof Uint8Array && a.length === b.length && a.every((x, i) => x === b[i]);
  return dunder(a, b, '__eq__', '__eq__') === true;
}
/** `==`; a polars expression answers with an expression, everything else with a boolean. */
export function eq(a: unknown, b: unknown): boolean {
  const e = exprOf(a, b, '__eq__', '__eq__');
  return e === undefined ? same(a, b) : (e as boolean);
}
export function ne(a: unknown, b: unknown): boolean {
  const e = exprOf(a, b, '__ne__', '__ne__');
  return e === undefined ? !same(a, b) : (e as boolean);
}
const LAZY = '$lazy';
const isLazy = (x: unknown): boolean => x !== null && typeof x === 'object' && LAZY in x;
const exprOf = (a: unknown, b: unknown, n: string, r: string): unknown => (isLazy(a) || isLazy(b) ? dunder(a, b, n, r) : undefined);

/** -1, 0 or 1; `NaN` for values with no order (a NaN). */
export function cmp(a: unknown, b: unknown, op = '<'): number {
  if (typeof a === 'string' && typeof b === 'string') return a === b ? 0 : codeLess(a, b) ? -1 : 1;
  if (isNum(a) && isNum(b)) {
    const x = Number(a);
    const y = Number(b);
    return x < y ? -1 : x > y ? 1 : x === y ? 0 : NaN;
  }
  if (Array.isArray(a) && Array.isArray(b) && a instanceof PyTuple === b instanceof PyTuple) {
    const n = Math.min(a.length, b.length);
    for (let i = 0; i < n; i++) if (!same(a[i], b[i])) return cmp(a[i], b[i], op);
    return Math.sign(a.length - b.length);
  }
  if (a !== null && typeof a === 'object' && typeof (a as Obj_).__cmp__ === 'function') {
    const r = ((a as Obj_).__cmp__ as Fn)(b);
    if (r !== undefined) return r as number;
  }
  throw new TypeError_(`'${op}' not supported between instances of '${typeName(a)}' and '${typeName(b)}'`);
}
function codeLess(a: string, b: string): boolean {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a.charCodeAt(i);
    const y = b.charCodeAt(i);
    if (x !== y) {
      const sx = x >= 0xd800 && x < 0xe000;
      const sy = y >= 0xd800 && y < 0xe000;
      return sx === sy ? x < y : sy;
    }
  }
  return a.length < b.length;
}
const subset = (a: PySet, b: PySet): boolean => {
  for (const x of a) if (!b.has(x)) return false;
  return true;
};
function order(a: unknown, b: unknown, op: string, name: string, back: string, ok: (c: number) => boolean): boolean {
  if (typeof a === 'number' && typeof b === 'number') return ok(a < b ? -1 : a > b ? 1 : a === b ? 0 : NaN);
  if (a instanceof PySet && b instanceof PySet) {
    if (op[0] === '<') return subset(a, b) && (op === '<=' || a.size < b.size);
    return subset(b, a) && (op === '>=' || b.size < a.size);
  }
  const e = exprOf(a, b, name, back);
  if (e !== undefined) return e as boolean;
  return ok(cmp(a, b, op));
}
export const lt = (a: unknown, b: unknown): boolean => order(a, b, '<', '__lt__', '__gt__', (c) => c < 0);
export const le = (a: unknown, b: unknown): boolean => order(a, b, '<=', '__le__', '__ge__', (c) => c <= 0);
export const gt = (a: unknown, b: unknown): boolean => order(a, b, '>', '__gt__', '__lt__', (c) => c > 0);
export const ge = (a: unknown, b: unknown): boolean => order(a, b, '>=', '__ge__', '__le__', (c) => c >= 0);

/** `x in c`. */
export function in_(x: unknown, c: unknown): boolean {
  if (typeof c === 'string') {
    if (typeof x !== 'string') throw new TypeError_(`'in <string>' requires string as left operand, not ${typeName(x)}`);
    return c.includes(x);
  }
  if (Array.isArray(c)) {
    if (typeof x === 'string') return c.includes(x);
    for (const y of c) if (y === x || same(x, y)) return true;
    return false;
  }
  if (c instanceof PyDict) return c.map.has(hash(x));
  if (c instanceof PySet) return c.map.has(hash(x));
  if (isPlain(c)) {
    if (typeof x === 'string') return has(c, x);
    hash(x);
    return false;
  }
  if (c !== null && typeof c === 'object' && typeof (c as Obj_).__contains__ === 'function') return t(((c as Obj_).__contains__ as Fn)(x));
  if (c instanceof Uint8Array) return typeof x === 'number' ? c.includes(x) : bytesFind(c, x as Uint8Array, 0) >= 0;
  for (const y of iter(c)) if (y === x || same(x, y)) return true;
  return false;
}

// ---------------------------------------------------------------- arithmetic

function binary(a: unknown, b: unknown, op: string, name: string, back: string): never | unknown {
  const r = dunder(a, b, name, back);
  if (r !== undefined) return r;
  throw new TypeError_(`unsupported operand type(s) for ${op}: '${typeName(a)}' and '${typeName(b)}'`);
}
export function add(a: unknown, b: unknown): unknown {
  if (typeof a === 'number' && typeof b === 'number') return a + b;
  if (typeof a === 'string' && typeof b === 'string') return a + b;
  if (isNum(a) && isNum(b)) return Number(a) + Number(b);
  if (Array.isArray(a) && Array.isArray(b) && a instanceof PyTuple === b instanceof PyTuple) return a instanceof PyTuple ? tuple_(...a, ...b) : a.concat(b);
  if (a instanceof Uint8Array && b instanceof Uint8Array) {
    const out = new Uint8Array(a.length + b.length);
    out.set(a);
    out.set(b, a.length);
    return out;
  }
  if (typeof a === 'string') throw new TypeError_(`can only concatenate str (not "${typeName(b)}") to str`);
  return binary(a, b, '+', '__add__', '__radd__');
}
export function sub(a: unknown, b: unknown): unknown {
  if (isNum(a) && isNum(b)) return Number(a) - Number(b);
  if (a instanceof PySet && b instanceof PySet) return SET.difference(a, b);
  return binary(a, b, '-', '__sub__', '__rsub__');
}
export function mul(a: unknown, b: unknown): unknown {
  if (isNum(a) && isNum(b)) return Number(a) * Number(b);
  if (typeof a === 'string' && isNum(b)) return a.repeat(Math.max(0, Number(b)));
  if (a instanceof Uint8Array && isNum(b)) {
    const n = Math.max(0, Number(b));
    const out = new Uint8Array(a.length * n);
    for (let i = 0; i < n; i++) out.set(a, i * a.length);
    return out;
  }
  if (Array.isArray(a) && isNum(b)) {
    const out: unknown[] = [];
    for (let i = 0; i < Number(b); i++) out.push(...a);
    return a instanceof PyTuple ? tuple_(...out) : out;
  }
  if (isNum(a) && (typeof b === 'string' || Array.isArray(b))) return mul(b, a);
  return binary(a, b, '*', '__mul__', '__rmul__');
}
export function div(a: unknown, b: unknown): unknown {
  if (isNum(a) && isNum(b)) {
    if (Number(b) === 0) throw new ZeroDivisionError('division by zero');
    return Number(a) / Number(b);
  }
  return binary(a, b, '/', '__truediv__', '__rtruediv__');
}
export function floordiv(a: unknown, b: unknown): unknown {
  if (isNum(a) && isNum(b)) {
    if (Number(b) === 0) throw new ZeroDivisionError('integer division or modulo by zero');
    const x = Number(a);
    const y = Number(b);
    return (x - (mod(x, y) as number)) / y;
  }
  return binary(a, b, '//', '__floordiv__', '__rfloordiv__');
}
export function mod(a: unknown, b: unknown): unknown {
  if (typeof a === 'string') return percent(a, b);
  if (isNum(a) && isNum(b)) {
    const y = Number(b);
    if (y === 0) throw new ZeroDivisionError('integer division or modulo by zero');
    const r = Number(a) % y;
    return r !== 0 && r < 0 !== y < 0 ? r + y : r + 0;
  }
  return binary(a, b, '%', '__mod__', '__rmod__');
}
export function pow(a: unknown, b: unknown): unknown {
  if (isNum(a) && isNum(b)) return Number(a) ** Number(b);
  return binary(a, b, '**', '__pow__', '__rpow__');
}
export const divmod = (a: unknown, b: unknown): PyTuple => tuple_(floordiv(a, b), mod(a, b));
export function bor(a: unknown, b: unknown): unknown {
  if (typeof a === 'boolean' && typeof b === 'boolean') return a || b;
  if (isNum(a) && isNum(b)) return Number(a) | Number(b);
  if (a instanceof PySet && b instanceof PySet) return SET.union(a, b);
  if (isDict(a) && isDict(b)) {
    const d = dict(a);
    fill(d, b);
    return d;
  }
  if (typeof a === 'function' || typeof b === 'function') return [a, b]; // `int | None`
  return binary(a, b, '|', '__or__', '__ror__');
}
export function band(a: unknown, b: unknown): unknown {
  if (typeof a === 'boolean' && typeof b === 'boolean') return a && b;
  if (isNum(a) && isNum(b)) return Number(a) & Number(b);
  if (a instanceof PySet && b instanceof PySet) return SET.intersection(a, b);
  return binary(a, b, '&', '__and__', '__rand__');
}
export function bxor(a: unknown, b: unknown): unknown {
  if (typeof a === 'boolean' && typeof b === 'boolean') return a !== b;
  if (isNum(a) && isNum(b)) return Number(a) ^ Number(b);
  if (a instanceof PySet && b instanceof PySet) return SET.symmetric_difference(a, b);
  return binary(a, b, '^', '__xor__', '__rxor__');
}
export const lshift = (a: unknown, b: unknown): unknown => Number(a) * 2 ** Number(b);
export const rshift = (a: unknown, b: unknown): unknown => Math.floor(Number(a) / 2 ** Number(b));
export function iadd(a: unknown, b: unknown): unknown {
  if (Array.isArray(a) && !(a instanceof PyTuple)) {
    for (const x of Array.isArray(b) ? b.slice() : iter(b)) a.push(x);
    return a;
  }
  return add(a, b);
}
export function ibor(a: unknown, b: unknown): unknown {
  if (a instanceof PySet && b instanceof PySet) {
    for (const x of b) a.add(x);
    return a;
  }
  if (isDict(a)) {
    DICT.update(a, b);
    return a;
  }
  return bor(a, b);
}
export function neg(a: unknown): unknown {
  if (isNum(a)) return 0 - Number(a);
  return binary(a, null, 'unary -', '__neg__', '__neg__');
}
export function inv(a: unknown): unknown {
  if (isNum(a)) return ~Number(a);
  return binary(a, null, '~', '__invert__', '__invert__');
}

// ---------------------------------------------------------------- items

export class Slice {
  constructor(readonly a: unknown, readonly b: unknown, readonly c: unknown) {}
}
export const slice = (a: unknown, b?: unknown, c?: unknown): Slice => (b === undefined ? new Slice(null, a, null) : new Slice(a, b, c ?? null));
function span(n: number, a: unknown, b: unknown, c: unknown): [number, number, number] {
  const step = c === null || c === undefined ? 1 : Number(c);
  if (step === 0) throw new ValueError('slice step cannot be zero');
  const at = (v: unknown, d: number): number => {
    if (v === null || v === undefined) return d;
    if (!b_int.$test(v)) throw new TypeError_('slice indices must be integers or None or have an __index__ method');
    let i = Number(v);
    if (i < 0) i += n;
    return step > 0 ? Math.min(Math.max(i, 0), n) : Math.min(Math.max(i, -1), n - 1);
  };
  return step > 0 ? [at(a, 0), at(b, n), step] : [at(a, n - 1), at(b, -1), step];
}
let pairsOf = '';
let pairs: number[] = [];
/** Where the characters that take two places here (emoji) are in a text; the last text's are kept, a page is asked hundreds of times. */
function twos(s: string): number[] {
  if (s !== pairsOf) {
    pairs = Array.from(s.matchAll(/[\ud800-\udbff][\udc00-\udfff]/g), (m) => m.index);
    pairsOf = s;
  }
  return pairs;
}
/** How many of the sorted `ix` pass `f`, which holds up to some point and never after it. */
const upTo = (ix: number[], f: (x: number, i: number) => boolean): number => {
  let [lo, hi] = [0, ix.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (f(ix[mid], mid)) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};
/** A place in a JavaScript string as Python counts it, by characters; and the way back. */
export const points = (s: string, at: number): number => (at < 0 ? -1 : at - upTo(twos(s), (x) => x < at));
export const units = (s: string, at: number): number => at + upTo(twos(s), (x, i) => x - i < at);
const hasSurrogate = (s: string): boolean => /[\ud800-\udfff]/.test(s);
const chars = (s: string): string[] => (hasSurrogate(s) ? Array.from(s) : s.split(''));
export function slice_(x: unknown, a: unknown, b?: unknown, c?: unknown): unknown {
  if (typeof x === 'string') {
    if (!hasSurrogate(x)) {
      const [i, j, k] = span(x.length, a, b, c);
      if (k === 1) return i < j ? x.slice(i, j) : '';
    }
    const cs = chars(x);
    return pick(cs, span(cs.length, a, b, c)).join('');
  }
  if (Array.isArray(x)) {
    const r = pick(x, span(x.length, a, b, c));
    return x instanceof PyTuple ? tuple_(...r) : r;
  }
  if (x instanceof Uint8Array) return Uint8Array.from(pick(x, span(x.length, a, b, c)));
  return get(x, new Slice(a ?? null, b ?? null, c ?? null));
}
function pick<T>(x: ArrayLike<T>, [i, j, k]: [number, number, number]): T[] {
  const out: T[] = [];
  if (k > 0) for (let n = i; n < j; n += k) out.push(x[n]);
  else for (let n = i; n > j; n += k) out.push(x[n]);
  return out;
}
function index(k: unknown, n: number, what: string): number {
  if (!b_int.$test(k)) throw new TypeError_(`${what} indices must be integers or slices, not ${typeName(k)}`);
  const i = Number(k);
  const j = i < 0 ? i + n : i;
  if (j < 0 || j >= n) throw new IndexError(`${what} index out of range`);
  return j;
}
export function get(x: unknown, k: unknown): unknown {
  if (Array.isArray(x)) {
    if (k instanceof Slice) return slice_(x, k.a, k.b, k.c);
    return x[index(k, x.length, x instanceof PyTuple ? 'tuple' : 'list')];
  }
  if (x instanceof PyDict) {
    const e = x.map.get(hash(k));
    return e ? e[1] : x.missing(k);
  }
  if (isPlain(x)) {
    if (typeof k === 'string' && has(x, k)) return x[k];
    hash(k);
    throw new KeyError(k);
  }
  if (typeof x === 'string') {
    if (k instanceof Slice) return slice_(x, k.a, k.b, k.c);
    const cs = hasSurrogate(x) ? Array.from(x) : x;
    return cs[index(k, cs.length, 'string')];
  }
  if (x instanceof Uint8Array) return k instanceof Slice ? slice_(x, k.a, k.b, k.c) : x[index(k, x.length, 'bytes')];
  if (x !== null && typeof x === 'object') {
    const f = (x as Obj_).__getitem__;
    if (typeof f === 'function') return (f as Fn).call(x, k);
  }
  if (typeof x === 'function') return x; // list[int] and the like
  throw new TypeError_(`'${typeName(x)}' object is not subscriptable`);
}
export function set(x: unknown, k: unknown, v: unknown): unknown {
  if (Array.isArray(x) && !(x instanceof PyTuple)) x[index(k, x.length, 'list')] = v;
  else if (x instanceof PyDict) x.set(k, v);
  else if (isPlain(x)) {
    if (typeof k !== 'string') throw new TypeError_(`a plain object cannot hold the key ${repr(k)}`);
    if (k === '__proto__') Object.defineProperty(x, k, { value: v, enumerable: true, configurable: true, writable: true });
    else x[k] = v;
  } else if (x !== null && typeof x === 'object' && typeof (x as Obj_).__setitem__ === 'function') ((x as Obj_).__setitem__ as Fn)(k, v);
  else throw new TypeError_(`'${typeName(x)}' object does not support item assignment`);
  return v;
}
export function setslice(x: unknown, a: unknown, b: unknown, v: unknown): void {
  const arr = x as unknown[];
  const [i, j] = span(arr.length, a, b, null);
  arr.splice(i, Math.max(0, j - i), ...list(v));
}
export function del(x: unknown, k: unknown): void {
  if (Array.isArray(x)) {
    if (k instanceof Slice) {
      const [i, j, s] = span(x.length, k.a, k.b, k.c);
      const gone = new Set(pick(Array.from(x.keys()), [i, j, s]));
      const keep = x.filter((_, n) => !gone.has(n));
      x.length = 0;
      for (const y of keep) x.push(y);
    } else x.splice(index(k, x.length, 'list'), 1);
  } else if (x instanceof PyDict) {
    if (!x.map.delete(hash(k))) throw new KeyError(k);
  } else if (isPlain(x)) {
    if (typeof k !== 'string' || !has(x, k)) throw new KeyError(k);
    delete x[k];
  } else if (x !== null && typeof x === 'object' && typeof (x as Obj_).__delitem__ === 'function') ((x as Obj_).__delitem__ as Fn)(k);
  else throw new TypeError_(`'${typeName(x)}' object doesn't support item deletion`);
}
export function iter(x: unknown): IterableIterator<unknown> {
  if (Array.isArray(x)) return x[Symbol.iterator]();
  if (typeof x === 'string') return x[Symbol.iterator]();
  if (x instanceof PyDict) return keysOf(x);
  if (isPlain(x)) return Object.keys(x)[Symbol.iterator]();
  if (x !== null && typeof x === 'object') {
    const f = (x as Obj_).__iter__;
    if (typeof f === 'function') return iter((f as Fn).call(x));
    const g = (x as Partial<Iterable<unknown>>)[Symbol.iterator];
    if (typeof g === 'function') return g.call(x) as IterableIterator<unknown>;
  }
  throw new TypeError_(`'${typeName(x)}' object is not iterable`);
}
function* keysOf(d: PyDict): Generator<unknown> {
  const n = d.size;
  for (const e of d.map.values()) {
    yield e[0];
    if (d.size !== n) throw new RuntimeError('dictionary changed size during iteration');
  }
}
export function next(it: unknown, dflt?: unknown): unknown {
  const n = (it as Partial<Iterator<unknown>> | null)?.next;
  if (typeof n !== 'function') throw new TypeError_(`'${typeName(it)}' object is not an iterator`);
  const r = n.call(it as Iterator<unknown>);
  if (!r.done) return r.value;
  if (dflt === undefined) throw new StopIteration();
  return dflt;
}
export function unpack(x: unknown, n: number, starAt?: number): unknown[] {
  const a = Array.isArray(x) ? (x as unknown[]) : list(x);
  if (starAt === undefined) {
    if (a.length === n) return a;
    if (a.length < n) throw new ValueError(`not enough values to unpack (expected ${n}, got ${a.length})`);
    throw new ValueError(Array.isArray(x) || isDict(x) ? `too many values to unpack (expected ${n}, got ${a.length})` : `too many values to unpack (expected ${n})`);
  }
  if (a.length < n - 1) throw new ValueError(`not enough values to unpack (expected at least ${n - 1}, got ${a.length})`);
  const tail = n - 1 - starAt;
  return [...a.slice(0, starAt), a.slice(starAt, a.length - tail), ...a.slice(a.length - tail)];
}
export function len(x: unknown): number {
  if (typeof x === 'string') return hasSurrogate(x) ? Array.from(x).length : x.length;
  if (Array.isArray(x) || x instanceof Uint8Array) return x.length;
  if (x instanceof PyDict || x instanceof PySet) return x.size;
  if (isPlain(x)) return Object.keys(x).length;
  if (x !== null && typeof x === 'object' && typeof (x as Obj_).__len__ === 'function') return ((x as Obj_).__len__ as Fn)() as number;
  throw new TypeError_(`object of type '${typeName(x)}' has no len()`);
}

// ---------------------------------------------------------------- builtins

export function abs(x: unknown): unknown {
  return isNum(x) ? Math.abs(Number(x)) : binary(x, null, 'abs()', '__abs__', '__abs__');
}
export function any(it: unknown): boolean {
  for (const x of iter(it)) if (t(x)) return true;
  return false;
}
export function all(it: unknown): boolean {
  for (const x of iter(it)) if (!t(x)) return false;
  return true;
}
export function bool(x?: unknown): boolean {
  return t(x);
}
export const chr = (n: unknown): string => String.fromCodePoint(Number(n));
export const ord = (s: unknown): number => (s as string).codePointAt(0) as number;
export function* enumerate(it: unknown, start: unknown = 0): Generator<unknown> {
  let i = Number(start instanceof Kw ? start.v.start : start);
  for (const x of iter(it)) yield tuple_(i++, x);
}
export function* zip(...args: unknown[]): Generator<unknown> {
  const k = takeKw(args);
  const its = args.map(iter);
  if (!its.length) return;
  for (let row = 0; ; row++) {
    const r = tuple_();
    for (let i = 0; i < its.length; i++) {
      const n = its[i].next();
      if (n.done) {
        if (k && t(k.strict)) {
          if (i > 0) throw new ValueError(`zip() argument ${i + 1} is shorter than argument${i > 1 ? `s 1-${i}` : ' 1'}`);
          for (let j = 1; j < its.length; j++) if (!its[j].next().done) throw new ValueError(`zip() argument ${j + 1} is longer than argument${j > 1 ? `s 1-${j}` : ' 1'}`);
        }
        return;
      }
      r.push(n.value);
    }
    yield r;
  }
}
export function* map(f: unknown, ...its: unknown[]): Generator<unknown> {
  if (its.length === 1) for (const x of iter(its[0])) yield callf(f, [x]);
  else for (const r of zip(...its)) yield callf(f, r as unknown[]);
}
export function* filter(f: unknown, it: unknown): Generator<unknown> {
  for (const x of iter(it)) if (t(f === null ? x : callf(f, [x]))) yield x;
}
export function reversed(x: unknown): IterableIterator<unknown> {
  const a = Array.isArray(x) || typeof x === 'string' ? Array.from(x as Iterable<unknown>) : list(x);
  return a.reverse()[Symbol.iterator]();
}
export function range(a: unknown, b?: unknown, c: unknown = 1): unknown[] {
  let [i, j] = b === undefined ? [0, Number(a)] : [Number(a), Number(b)];
  if (![a, b ?? 0, c].every((x) => b_int.$test(x))) throw new TypeError_('range() needs integers');
  const s = Number(c);
  const out = tuple_();
  if (s > 0) for (; i < j; i += s) out.push(i);
  else for (; i > j; i += s) out.push(i);
  j = 0;
  return out;
}
export function sorted(it: unknown, ...rest: unknown[]): unknown[] {
  return sortInPlace(list(it), takeKw(rest));
}
function sortInPlace(a: unknown[], k: Obj_ | null): unknown[] {
  const key = k?.key ?? null;
  const rev = k ? t(k.reverse) : false;
  const c = (x: unknown, y: unknown): number => {
    const r = cmp(x, y);
    return Number.isNaN(r) ? 0 : r;
  };
  if (key === null) return a.sort(rev ? (x, y) => c(y, x) : c);
  const pairs = a.map((x) => [callf(key, [x]), x] as const);
  if (pairs.length === 1) return a;
  pairs.sort(rev ? (x, y) => c(y[0], x[0]) : (x, y) => c(x[0], y[0]));
  for (let i = 0; i < a.length; i++) a[i] = pairs[i][1];
  return a;
}
function extreme(name: string, args: unknown[], better: (c: number) => boolean): unknown {
  const k = takeKw(args);
  const items = args.length === 1 ? list(args[0]) : args;
  if (!items.length) {
    if (k && 'default' in k) return k.default;
    throw new ValueError(`${name}() iterable argument is empty`);
  }
  const key = k?.key ?? null;
  const val = (x: unknown): unknown => (key === null ? x : callf(key, [x]));
  let best = items[0];
  let bv = val(best);
  for (let i = 1; i < items.length; i++) {
    const v = val(items[i]);
    if (better(cmp(v, bv))) {
      best = items[i];
      bv = v;
    }
  }
  return best;
}
export const max = (...a: unknown[]): unknown => extreme('max', a, (c) => c > 0);
export const min = (...a: unknown[]): unknown => extreme('min', a, (c) => c < 0);
/** `sum`; floats are added with Neumaier's correction, as Python has done since 3.12. */
export function sum(it: unknown, start: unknown = 0): unknown {
  let s: unknown = start instanceof Kw ? start.v.start : start;
  let c = 0;
  let float_ = false;
  for (const x of iter(it)) {
    if (isNum(s) && isNum(x)) {
      const a = Number(s);
      const b = Number(x);
      const r = a + b;
      if (float_ || !Number.isInteger(b) || !Number.isInteger(a)) {
        float_ = true;
        c += Math.abs(a) >= Math.abs(b) ? a - r + b : b - r + a;
      }
      s = r;
    } else s = add(s, x);
  }
  return float_ && Number.isFinite(c) ? (s as number) + c : s;
}
const NUMERIC = /^[+-]?(?:\d+(?:_\d+)*\.?(?:\d+(?:_\d+)*)?|\.\d+(?:_\d+)*)(?:[eE][+-]?\d+(?:_\d+)*)?$/;
const asciiDigits = (s: string): string => s.replace(/\p{Nd}/gu, (c) => (c >= '0' && c <= '9' ? c : String(digit(c))));
function digit(c: string): number {
  // Unicode lays every decimal digit set out as ten consecutive code points.
  let n = c.codePointAt(0) as number;
  let d = 0;
  while (d < 9 && /\p{Nd}/u.test(String.fromCodePoint(n - 1))) {
    n--;
    d++;
  }
  return d;
}
export function float(x: unknown = 0): number {
  if (isNum(x)) return Number(x);
  if (typeof x === 'string') {
    const s = asciiDigits(pyStrip(x));
    if (NUMERIC.test(s)) return Number(s.replace(/_/g, ''));
    const w = /^([+-]?)(inf(?:inity)?|nan)$/i.exec(s);
    if (w) return w[2].toLowerCase() === 'nan' ? NaN : w[1] === '-' ? -Infinity : Infinity;
    throw new ValueError(`could not convert string to float: ${repr(x)}`);
  }
  if (x !== null && typeof x === 'object' && typeof (x as Obj_).__float__ === 'function') return ((x as Obj_).__float__ as Fn)() as number;
  throw new TypeError_(`float() argument must be a string or a real number, not '${typeName(x)}'`);
}
/** Digits as a number, or as a `bigint` when a number would round them. */
export function wholeNumber(s: string): number {
  const n = Number(s) + 0;
  return Number.isSafeInteger(n) ? n : (BigInt(s.replace('+', '')) as unknown as number);
}
export function int(x: unknown = 0, base?: unknown): number {
  if (typeof x === 'bigint') return x as unknown as number;
  if (isNum(x)) {
    const n = Number(x);
    if (Number.isNaN(n)) throw new ValueError('cannot convert float NaN to integer');
    if (!Number.isFinite(n)) throw new OverflowError('cannot convert float infinity to integer');
    return Math.trunc(n) + 0;
  }
  if (typeof x === 'string') {
    const s = asciiDigits(pyStrip(x));
    const b = base === undefined ? 10 : Number(base instanceof Kw ? base.v.base : base);
    if (b === 10 && /^[+-]?\d+(?:_\d+)*$/.test(s)) return wholeNumber(s.replace(/_/g, ''));
    if (b === 16 && /^[+-]?(?:0x)?[0-9a-f]+$/i.test(s)) return parseInt(s, 16);
    if (b !== 10 && b !== 16 && new RegExp(`^[+-]?[0-9a-z]+$`, 'i').test(s) && !Number.isNaN(parseInt(s, b))) return parseInt(s, b);
    throw new ValueError(`invalid literal for int() with base ${b}: ${repr(x)}`);
  }
  if (x !== null && typeof x === 'object' && typeof (x as Obj_).__int__ === 'function') return ((x as Obj_).__int__ as Fn)() as number;
  throw new TypeError_(`int() argument must be a string, a bytes-like object or a real number, not '${typeName(x)}'`);
}
/** `x` with `n` decimals, ties to even, as both `round` and `format` give it. */
export function fixed(x: number, n: number): string {
  if (Math.abs(x) >= 1e21) return BigInt(x).toString() + (n > 0 ? `.${'0'.repeat(n)}` : '');
  const s = x.toFixed(n);
  if (n > 74) return s;
  const long = x.toFixed(n + 26);
  const cut = long.length - 26;
  if (!/^50*$/.test(long.slice(cut))) return s;
  const down = long.slice(0, n === 0 ? cut - 1 : cut);
  const last = Number(down.replace(/\D/g, '').at(-1));
  return last % 2 === 0 ? down : s === down ? Number(x > 0 ? Number(down) + 10 ** -n : Number(down) - 10 ** -n).toFixed(n) : s;
}
export function round(x: unknown, n?: unknown): unknown {
  if (!isNum(x)) return binary(x, n ?? null, 'round()', '__round__', '__round__');
  const v = Number(x);
  if (n === undefined || n === null) {
    if (!Number.isFinite(v)) return int(v);
    return Number(fixed(v, 0)) + 0;
  }
  const d = Number(n instanceof Kw ? n.v.ndigits : n);
  if (Number.isInteger(v) && d >= 0) return v;
  if (d < 0) return Number(fixed(v / 10 ** -d, 0)) * 10 ** -d;
  return Number(fixed(v, d));
}

// ---------------------------------------------------------------- text of values

export function floatRepr(x: number): string {
  if (Number.isNaN(x)) return 'nan';
  if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
  const a = Math.abs(x);
  let s = a !== 0 && a < 1e-4 ? x.toExponential() : String(x);
  s = s.replace(/e([+-])(\d)$/, 'e$10$2');
  return s;
}
export function str(x: unknown): string {
  if (typeof x === 'string') return x;
  if (x instanceof PyException) return x.__str__();
  if (x instanceof Error) return x.message;
  if (x !== null && typeof x === 'object' && !Array.isArray(x)) {
    const f = (x as Obj_).__str__;
    if (typeof f === 'function' && !isPlain(x)) return (f as Fn).call(x) as string;
  }
  return repr(x);
}
/** `str(x, encoding, errors)`, and `str(x)` for a caller that may pass more. */
export function str_(...a: unknown[]): string {
  if (!a.length) return '';
  return a.length > 1 && a[0] instanceof Uint8Array ? (BYTES.decode(...a) as string) : str(a[0]);
}
export function repr(x: unknown): string {
  if (x === null || x === undefined) return 'None';
  switch (typeof x) {
    case 'string':
      return strRepr(x);
    case 'number':
      return floatRepr(x);
    case 'boolean':
      return x ? 'True' : 'False';
    case 'bigint':
      return x.toString();
    case 'function':
      return isClass(x) || '$test' in x ? `<class '${typeLabel(x)}'>` : `<function ${typeLabel(x)}>`;
  }
  if (x instanceof NamedTuple) {
    const f = (x.constructor as typeof NamedTuple).$fields;
    return `${typeName(x)}(${f.map((n, i) => `${n}=${repr(x[i])}`).join(', ')})`;
  }
  if (x instanceof PyTuple) return x.length === 1 ? `(${repr(x[0])},)` : `(${Array.from(x, repr).join(', ')})`;
  if (Array.isArray(x)) return `[${x.map(repr).join(', ')}]`;
  if (x instanceof PyDict && '__repr__' in x) return (x.__repr__ as Fn)() as string;
  if (isDict(x)) return `{${Array.from(entries(x), ([k, v]) => `${repr(k)}: ${repr(v)}`).join(', ')}}`;
  if (x instanceof PySet) return x.size ? `{${Array.from(x, repr).join(', ')}}` : 'set()';
  if (x instanceof Uint8Array) {
    const s = Array.from(x, (b) => (b === 92 ? '\\\\' : b === 10 ? '\\n' : b === 13 ? '\\r' : b === 9 ? '\\t' : b < 32 || b > 126 ? `\\x${b.toString(16).padStart(2, '0')}` : String.fromCharCode(b))).join('');
    return s.includes("'") && !s.includes('"') ? `b"${s}"` : `b'${s.replace(/'/g, "\\'")}'`;
  }
  const f = (x as Obj_).__repr__;
  if (typeof f === 'function') return (f as Fn).call(x) as string;
  if (x instanceof Error) return `${typeName(x)}(${Array.from(x instanceof PyException ? x.args : [x.message], repr).join(', ')})`;
  return `<${typeName(x)} object>`;
}
function strRepr(s: string): string {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = q;
  for (const c of s) {
    if (c === q || c === '\\') out += `\\${c}`;
    else if (c === '\n') out += '\\n';
    else if (c === '\r') out += '\\r';
    else if (c === '\t') out += '\\t';
    else if (c !== ' ' && /[\p{C}\p{Z}]/u.test(c)) {
      const n = c.codePointAt(0) as number;
      out += n < 0x100 ? `\\x${n.toString(16).padStart(2, '0')}` : n < 0x10000 ? `\\u${n.toString(16).padStart(4, '0')}` : `\\U${n.toString(16).padStart(8, '0')}`;
    } else out += c;
  }
  return out + q;
}
export { str as format_ };

const SPEC = /^(?:(.)?([<>=^]))?([+\- ])?(#)?(0)?(\d+)?([,_])?(?:\.(\d+))?([a-zA-Z%])?$/su;
export function fmt(x: unknown, spec: unknown = ''): string {
  const s = str(spec);
  if (x !== null && typeof x === 'object' && typeof (x as Obj_).__format__ === 'function') return ((x as Obj_).__format__ as Fn)(s) as string;
  if (s === '') return str(x);
  const p = SPEC.exec(s);
  if (!p) throw new ValueError(`Invalid format specifier '${s}' for object of type '${typeName(x)}'`);
  const [, fill_, al, sg, alt, zero, w, comma, prec, ty] = p;
  let body: string;
  let sign = '';
  const numeric = isNum(x) && !(typeof x === 'boolean' && !ty);
  if (numeric) {
    const v = Number(x);
    if ('dxXobc'.includes(ty ?? 'x') && ty && !Number.isInteger(v)) throw new ValueError(`Unknown format code '${ty}' for object of type 'float'`);
    if (ty === 's') throw new ValueError(`Unknown format code 's' for object of type '${typeName(x)}'`);
    const a = Math.abs(v);
    if (Number.isNaN(v)) body = 'nan';
    else if (!Number.isFinite(v)) body = 'inf';
    else if (ty === 'f' || ty === 'F') body = fixed(a, prec === undefined ? 6 : Number(prec));
    else if (ty === '%') body = `${fixed(a * 100, prec === undefined ? 6 : Number(prec))}%`;
    else if (ty === 'e' || ty === 'E') body = a.toExponential(prec === undefined ? 6 : Number(prec)).replace(/e([+-])(\d)$/, 'e$10$2');
    else if (ty === 'g' || ty === 'G' || (!ty && prec !== undefined)) body = general(a, prec === undefined ? 6 : Number(prec) || 1, !!alt);
    else if (ty === 'x') body = a.toString(16);
    else if (ty === 'X') body = a.toString(16).toUpperCase();
    else if (ty === 'o') body = a.toString(8);
    else if (ty === 'b') body = a.toString(2);
    else if (ty === 'c') body = String.fromCodePoint(a);
    else body = floatRepr(a);
    if (comma) body = body.replace(/^\d+/, (d) => d.replace(/\B(?=(\d{3})+$)/g, comma));
    sign = v < 0 || Object.is(v, -0) ? '-' : sg === '+' || sg === ' ' ? sg : '';
  } else {
    if (ty && ty !== 's') throw new ValueError(`Unknown format code '${ty}' for object of type '${typeName(x)}'`);
    if (typeof x !== 'string' && x !== null && typeof x === 'object') throw new TypeError_(`unsupported format string passed to ${typeName(x)}.__format__`);
    if (x === null) throw new TypeError_('unsupported format string passed to NoneType.__format__');
    body = str(x);
    if (prec !== undefined) body = chars(body).slice(0, Number(prec)).join('');
  }
  const width = w ? Number(w) : 0;
  const pad = Math.max(0, width - len(sign + body));
  const f = fill_ ?? (zero ? '0' : ' ');
  const a = al ?? (zero && numeric ? '=' : numeric ? '>' : '<');
  if (a === '=') return sign + f.repeat(pad) + body;
  if (a === '>') return f.repeat(pad) + sign + body;
  if (a === '^') return f.repeat(Math.floor(pad / 2)) + sign + body + f.repeat(pad - Math.floor(pad / 2));
  return sign + body + f.repeat(pad);
}
function general(a: number, p: number, alt: boolean): string {
  if (a === 0) return '0';
  const e = Number(a.toExponential(p - 1).split('e')[1]);
  const trim = (s: string): string => (alt || !s.includes('.') ? s : s.replace(/\.?0+$/, ''));
  if (e < -4 || e >= p) {
    const [mant, ex] = a.toExponential(p - 1).split('e');
    return `${trim(mant)}e${ex[0]}${ex.slice(1).padStart(2, '0')}`;
  }
  return trim(fixed(a, p - 1 - e));
}
/** `"%d of %s" % args`. */
export function percent(f: unknown, args: unknown): string {
  const a = args instanceof PyTuple ? args : tuple_(args);
  let i = 0;
  return (f as string).replace(/%(?:\((\w+)\))?([#0\- +]*)(\d+)?(?:\.(\d+))?([a-zA-Z%])/g, (_, name: string | undefined, flags: string, w: string | undefined, p: string | undefined, ty: string) => {
    if (ty === '%') return '%';
    const v = name !== undefined ? get(args, name) : a[i++];
    if (v === undefined) throw new TypeError_('not enough arguments for format string');
    const left = flags.includes('-') ? '<' : '';
    const spec = `${left}${flags.includes('+') ? '+' : ''}${flags.includes('0') && !left ? '0' : ''}${w ?? ''}${p ? `.${p}` : ''}`;
    if (ty === 's' || ty === 'r') return fmt(ty === 's' ? str(v) : repr(v), left || !w ? spec : `>${spec}`);
    if (!isNum(v)) throw new TypeError_(`%${ty} format: a real number is required, not ${typeName(v)}`);
    return fmt('di'.includes(ty) ? Math.trunc(Number(v)) : v, spec + (ty === 'i' ? 'd' : ty));
  });
}

// ---------------------------------------------------------------- methods

const WS = '\\t-\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000';
const L = new RegExp(`^[${WS}]+`);
const SPACE = new RegExp(`[${WS}]`);
/** Trailing whitespace off, read from the end: a `[ ]+$` pattern retries at every run of spaces in a long page. */
const rstrip = (s: string): string => {
  let n = s.length;
  while (n > 0 && SPACE.test(s[n - 1])) n--;
  return n === s.length ? s : s.slice(0, n);
};
const RUN = new RegExp(`[${WS}]+`);
export const PY_SPACE = WS;
export const pyStrip = (s: string): string => rstrip(s.replace(L, ''));
function strip(s: string, cs: unknown, left: boolean, right: boolean): string {
  if (cs === undefined || cs === null) {
    const x = left ? s.replace(L, '') : s;
    return right ? rstrip(x) : x;
  }
  const set1 = new Set(chars(cs as string));
  const a = chars(s);
  let i = 0;
  let j = a.length;
  if (left) while (i < j && set1.has(a[i])) i++;
  if (right) while (j > i && set1.has(a[j - 1])) j--;
  return a.slice(i, j).join('');
}
function split(s: string, sep: unknown, max_: unknown): string[] {
  const n = max_ === undefined || Number(max_) < 0 ? Infinity : Number(max_);
  const out: string[] = [];
  if (sep === undefined || sep === null) {
    let rest = s.replace(L, '');
    while (rest) {
      const w = out.length < n ? RUN.exec(rest) : null;
      if (!w) {
        out.push(out.length < n ? rest : rstrip(rest));
        break;
      }
      out.push(rest.slice(0, w.index));
      rest = rest.slice(w.index + w[0].length);
    }
    return out;
  }
  if (sep === '') throw new ValueError('empty separator');
  const d = sep as string;
  let i = 0;
  while (out.length < n) {
    const j = s.indexOf(d, i);
    if (j < 0) break;
    out.push(s.slice(i, j));
    i = j + d.length;
  }
  out.push(s.slice(i));
  return out;
}
function rsplit(s: string, sep: unknown, max_: unknown): string[] {
  const n = max_ === undefined || Number(max_) < 0 ? Infinity : Number(max_);
  if (n === Infinity) return split(s, sep, undefined);
  const out: string[] = [];
  if (sep === undefined || sep === null) {
    let rest = rstrip(s);
    while (rest) {
      const w = out.length < n ? new RegExp(`[${WS}]+(?=[^${WS}]*$)`).exec(rest) : null;
      if (!w) {
        out.unshift(rest.replace(L, ''));
        break;
      }
      out.unshift(rest.slice(w.index + w[0].length));
      rest = rest.slice(0, w.index);
      if (!rest) break;
    }
    return out;
  }
  const d = sep as string;
  let end = s.length;
  while (out.length < n) {
    const j = end - d.length < 0 ? -1 : s.lastIndexOf(d, end - d.length);
    if (j < 0) break;
    out.unshift(s.slice(j + d.length, end));
    end = j;
  }
  out.unshift(s.slice(0, end));
  return out;
}
const args2 = (a: unknown[], names: string[]): unknown[] => {
  const k = takeKw(a);
  return k ? names.map((n, i) => (n in k ? k[n] : a[i])) : a;
};
const S = (x: unknown): string => {
  if (typeof x !== 'string') throw new TypeError_(`must be str, not ${typeName(x)}`);
  return x;
};
const cased = (s: string, re: RegExp, other: RegExp): boolean => re.test(s) && !other.test(s);
const whole = (cls: string): ((s: unknown) => boolean) => {
  const re = new RegExp(`^${cls}+$`, 'u');
  return (s) => re.test(s as string);
};
function affix(name: 'startsWith' | 'endsWith', s: unknown, p: unknown, a: unknown, b: unknown): boolean {
  const u = a === undefined && b === undefined ? (s as string) : (slice_(s, a ?? null, b ?? null) as string);
  if (Array.isArray(p)) return p.some((x) => u[name](S(x)));
  if (typeof p !== 'string') throw new TypeError_(`${name.toLowerCase()} first arg must be str or a tuple of str, not ${typeName(p)}`);
  return u[name](p);
}
function maketrans(...a: unknown[]): PyDict {
  const d = new PyDict();
  if (a.length === 1) for (const [k, v] of entries(a[0])) d.set(typeof k === 'string' ? ord(k) : k, v);
  else {
    const x = Array.from(a[0] as string);
    const y = Array.from(a[1] as string);
    x.forEach((c, i) => d.set(ord(c), ord(y[i])));
    if (a[2] !== undefined) for (const c of a[2] as string) d.set(ord(c), null);
  }
  return d;
}
function pad(s: unknown, w: unknown, c: unknown, al: string): string {
  return fmt(s, `${str(c ?? ' ')}${al}${str(w)}`);
}
function formatStr(f: string, a: unknown[], k: Obj_): string {
  let auto = 0;
  return f.replace(/\{\{|\}\}|\{([^{}:!]*)(?:!([rs]))?(?::((?:[^{}]|\{[^{}]*\})*))?\}/g, (x, name: string | undefined, conv: string | undefined, spec: string | undefined) => {
    if (x === '{{') return '{';
    if (x === '}}') return '}';
    const parts = (name ?? '').split(/(?=[.[])/);
    const head = parts[0].startsWith('.') || parts[0].startsWith('[') ? '' : (parts.shift() ?? '');
    let v: unknown;
    if (head === '') v = a[auto++];
    else if (/^\d+$/.test(head)) v = a[Number(head)];
    else {
      if (!(head in k)) throw new KeyError(head);
      v = k[head];
    }
    if (v === undefined) throw new IndexError('Replacement index out of range for positional args tuple');
    for (const p of parts) v = p[0] === '.' ? attr(v, p.slice(1)) : get(v, /^\d+$/.test(p.slice(1, -1)) ? Number(p.slice(1, -1)) : p.slice(1, -1));
    if (conv) v = conv === 'r' ? repr(v) : str(v);
    return fmt(v, spec ? formatStr(spec, a, k) : '');
  });
}
export const STR: Record<string, Fn> = {
  strip: (s, c) => strip(s as string, c, true, true),
  lstrip: (s, c) => strip(s as string, c, true, false),
  rstrip: (s, c) => strip(s as string, c, false, true),
  split: (s, ...a) => {
    const [sep, n] = args2(a, ['sep', 'maxsplit']);
    return split(s as string, sep, n);
  },
  rsplit: (s, ...a) => {
    const [sep, n] = args2(a, ['sep', 'maxsplit']);
    return rsplit(s as string, sep, n);
  },
  splitlines: (s, keep) => {
    const re = /\r\n|[\n\r\v\f\x1c-\x1e\x85\u2028\u2029]/g;
    const out: string[] = [];
    let i = 0;
    for (const x of (s as string).matchAll(re)) {
      out.push((s as string).slice(i, x.index + (t(keep instanceof Kw ? keep.v.keepends : keep) ? x[0].length : 0)));
      i = x.index + x[0].length;
    }
    if (i < (s as string).length) out.push((s as string).slice(i));
    return out;
  },
  join: (s, it) => {
    const a = list(it);
    a.forEach((x, i) => {
      if (typeof x !== 'string') throw new TypeError_(`sequence item ${i}: expected str instance, ${typeName(x)} found`);
    });
    return a.join(s as string);
  },
  startswith: (s, p, a, b) => affix('startsWith', s, p, a, b),
  endswith: (s, p, a, b) => affix('endsWith', s, p, a, b),
  replace: (s, a, b, n) => {
    const from = S(a);
    const to = S(b);
    if (n === undefined || Number(n) < 0) return (s as string).split(from).join(to);
    const parts = split(s as string, from, n);
    return parts.join(to);
  },
  lower: (s) => (s as string).toLowerCase(),
  upper: (s) => (s as string).toUpperCase(),
  casefold: (s) => (s as string).toLowerCase().replace(/ß/g, 'ss').replace(/ς/g, 'σ').replace(/ŉ/g, 'ʼn').replace(/ﬀ/g, 'ff').replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl'),
  swapcase: (s) => Array.from(s as string, (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join(''),
  capitalize: (s) => {
    const a = Array.from(s as string);
    return a.length ? titleChar(a[0]) + a.slice(1).join('').toLowerCase() : '';
  },
  title: (s) => {
    let prev = false;
    let out = '';
    for (const c of s as string) {
      out += prev ? c.toLowerCase() : titleChar(c);
      prev = /\p{Cased}/u.test(c);
    }
    return out;
  },
  isdigit: whole('[\\p{Nd}²³¹⁰⁴-⁹₀-₉①-⑨]'),
  isdecimal: whole('\\p{Nd}'),
  isnumeric: whole('\\p{N}'),
  isalpha: whole('\\p{L}'),
  isalnum: whole('[\\p{L}\\p{N}]'),
  isspace: (s) => new RegExp(`^[${WS}]+$`).test(s as string),
  isupper: (s) => cased(s as string, /\p{Lu}/u, /[\p{Ll}\p{Lt}]/u),
  islower: (s) => cased(s as string, /\p{Ll}/u, /[\p{Lu}\p{Lt}]/u),
  isascii: (s) => /^[\x00-\x7f]*$/.test(s as string),
  isidentifier: (s) => /^[\p{L}_][\p{L}\p{N}_]*$/u.test(s as string),
  isprintable: (s) => !/[\p{C}\p{Zl}\p{Zp}]|[^\P{Zs} ]/u.test(s as string),
  find: (s, x, a, b) => find(s as string, S(x), a, b, false),
  rfind: (s, x, a, b) => find(s as string, S(x), a, b, true),
  index: (s, x, a, b) => {
    const i = find(s as string, S(x), a, b, false);
    if (i < 0) throw new ValueError('substring not found');
    return i;
  },
  rindex: (s, x, a, b) => {
    const i = find(s as string, S(x), a, b, true);
    if (i < 0) throw new ValueError('substring not found');
    return i;
  },
  count: (s, x) => (x === '' ? len(s) + 1 : (s as string).split(S(x)).length - 1),
  partition: (s, d) => {
    const i = (s as string).indexOf(S(d));
    return i < 0 ? tuple_(s, '', '') : tuple_((s as string).slice(0, i), d, (s as string).slice(i + (d as string).length));
  },
  rpartition: (s, d) => {
    const i = (s as string).lastIndexOf(S(d));
    return i < 0 ? tuple_('', '', s) : tuple_((s as string).slice(0, i), d, (s as string).slice(i + (d as string).length));
  },
  removeprefix: (s, p) => (p !== '' && (s as string).startsWith(S(p)) ? (s as string).slice((p as string).length) : s),
  removesuffix: (s, p) => (p !== '' && (s as string).endsWith(S(p)) ? (s as string).slice(0, -(p as string).length) : s),
  zfill: (s, w) => {
    const x = s as string;
    const sg = /^[+-]/.test(x) ? x[0] : '';
    return sg + x.slice(sg.length).padStart(Number(w) - sg.length, '0');
  },
  ljust: (s, w, c) => pad(s, w, c, '<'),
  rjust: (s, w, c) => pad(s, w, c, '>'),
  center: (s, w, c) => {
    const n = Number(w) - len(s);
    const left = (n >> 1) + (n & Number(w) & 1); // CPython's rule for an odd gap
    return n > 0 ? str(c ?? ' ').repeat(left) + (s as string) + str(c ?? ' ').repeat(n - left) : s;
  },
  format: (s, ...a) => {
    const k = takeKw(a) ?? {};
    return formatStr(s as string, a, k);
  },
  format_map: (s, d) => formatStr(s as string, [], kwargs(d)),
  encode: (s, ...a) => bytes_(s, ...(a.length ? a : ['utf-8'])),
  translate: (s, table) => {
    let out = '';
    for (const c of s as string) {
      const n = ord(c);
      if (!in_(n, table)) out += c;
      else {
        const v = get(table, n);
        out += v === null ? '' : typeof v === 'number' ? chr(v) : (v as string);
      }
    }
    return out;
  },
  expandtabs: (s, n) => {
    const w = Number(n ?? 8);
    let at = 0; // the column a tab stands in
    return (s as string).replace(/[^\t\r\n]+|\t|[\r\n]/g, (x) => {
      const out = x === '\t' ? ' '.repeat(w > 0 ? w - (at % w) : 0) : x;
      at = /[\r\n]/.test(x) ? 0 : at + out.length;
      return out;
    });
  },
};
/** Python's title case of one character ("ß" gives "Ss", the digraph "ǆ" gives "ǅ"). */
function titleChar(c: string): string {
  const u = c.toUpperCase();
  return u.length > c.length ? u[0] + u.slice(1).toLowerCase() : u;
}
function find(s: string, x: string, a: unknown, b: unknown, last: boolean): number {
  const u = hasSurrogate(s);
  const cs = u ? Array.from(s) : null;
  const n = cs ? cs.length : s.length;
  const [i, j] = span(n, a, b, null);
  if (i > j) return -1;
  const part = cs ? cs.slice(i, j).join('') : s.slice(i, j);
  const k = last ? part.lastIndexOf(x) : part.indexOf(x);
  return k < 0 ? -1 : i + (cs ? Array.from(part.slice(0, k)).length : k);
}

export const LIST: Record<string, Fn> = {
  append: (a, x) => {
    (a as unknown[]).push(x);
    return null;
  },
  extend: (a, it) => {
    for (const x of it === a ? (a as unknown[]).slice() : iter(it)) (a as unknown[]).push(x);
    return null;
  },
  insert: (a, i, x) => {
    const [n] = span((a as unknown[]).length, i, null, null);
    (a as unknown[]).splice(n, 0, x);
    return null;
  },
  pop: (a, i) => {
    const x = a as unknown[];
    if (!x.length) throw new IndexError('pop from empty list');
    if (i === undefined) return x.pop();
    return x.splice(index(i, x.length, 'pop'), 1)[0];
  },
  popleft: (a) => {
    if (!(a as unknown[]).length) throw new IndexError('pop from an empty deque');
    return (a as unknown[]).shift();
  },
  appendleft: (a, x) => {
    (a as unknown[]).unshift(x);
    return null;
  },
  remove: (a, x) => {
    const i = (a as unknown[]).findIndex((y) => same(x, y));
    if (i < 0) throw new ValueError('list.remove(x): x not in list');
    (a as unknown[]).splice(i, 1);
    return null;
  },
  index: (a, x, from = 0) => {
    const i = (a as unknown[]).findIndex((y, n) => n >= Number(from) && same(x, y));
    if (i < 0) throw new ValueError(a instanceof PyTuple ? 'tuple.index(x): x not in tuple' : `${repr(x)} is not in list`);
    return i;
  },
  count: (a, x) => (a as unknown[]).filter((y) => same(x, y)).length,
  sort: (a, k) => {
    sortInPlace(a as unknown[], k instanceof Kw ? k.v : null);
    return null;
  },
  reverse: (a) => {
    (a as unknown[]).reverse();
    return null;
  },
  copy: (a) => (a as unknown[]).slice(),
  clear: (a) => {
    (a as unknown[]).length = 0;
    return null;
  },
};

export const DICT: Record<string, Fn> = {
  get: (d, k, dflt = null) => {
    if (d instanceof PyDict) {
      const e = d.map.get(hash(k));
      return e ? e[1] : dflt;
    }
    if (typeof k === 'string') return has(d, k) ? (d as Obj_)[k] : dflt;
    hash(k);
    return dflt;
  },
  items: (d) => Array.from(entries(d), ([k, v]) => tuple_(k, v)),
  keys: (d) => {
    const s = new PySet();
    if (d instanceof PyDict) for (const [h, e] of d.map) s.map.set(h, e[0]);
    else for (const k of Object.keys(d as Obj_)) s.map.set(k, k);
    return s;
  },
  values: (d) => Array.from(entries(d), (e) => e[1]),
  pop: (d, k, dflt) => {
    if (in_(k, d)) {
      const v = d instanceof PyDict ? (d.map.get(hash(k)) as [unknown, unknown])[1] : (d as Obj_)[k as string];
      del(d, k);
      return v;
    }
    if (dflt === undefined) throw new KeyError(k);
    return dflt;
  },
  popitem: (d, last = true) => {
    const all_ = Array.from(entries(d));
    const e = t(last instanceof Kw ? last.v.last : last) ? all_.at(-1) : all_[0];
    if (!e) throw new KeyError('popitem(): dictionary is empty');
    del(d, e[0]);
    return tuple_(...e);
  },
  setdefault: (d, k, v = null) => {
    if (in_(k, d)) return DICT.get(d, k);
    set(d, k, v);
    return v;
  },
  update: (d, ...a) => {
    const k = takeKw(a);
    if (a.length) {
      const src = dict(a[0]);
      for (const [n, v] of src.map.values()) set(d, n, v);
    }
    if (k) for (const n of Object.keys(k)) set(d, n, k[n]);
    return null;
  },
  copy: (d) => (d instanceof PyDict ? d.copy() : { ...(d as Obj_) }),
  clear: (d) => {
    if (d instanceof PyDict) d.map.clear();
    else for (const k of Object.keys(d as Obj_)) delete (d as Obj_)[k];
    return null;
  },
  move_to_end: (d, k) => {
    const v = get(d, k);
    del(d, k);
    set(d, k, v);
    return null;
  },
};

const asSet = (x: unknown): PySet => (x instanceof PySet ? x : new PySet(iter(x)));
export const SET: Record<string, Fn> = {
  add: (s, x) => (s as PySet).add(x),
  discard: (s, x) => {
    (s as PySet).map.delete(hash(x));
    return null;
  },
  remove: (s, x) => {
    if (!(s as PySet).map.delete(hash(x))) throw new KeyError(x);
    return null;
  },
  pop: (s) => {
    for (const [h, x] of (s as PySet).map) {
      (s as PySet).map.delete(h);
      return x;
    }
    throw new KeyError('pop from an empty set');
  },
  update: (s, ...its) => {
    for (const it of its) for (const x of iter(it)) (s as PySet).add(x);
    return null;
  },
  difference_update: (s, ...its) => {
    for (const it of its) for (const x of list(it)) (s as PySet).map.delete(hash(x));
    return null;
  },
  copy: (s) => new PySet(s as PySet),
  clear: (s) => {
    (s as PySet).map.clear();
    return null;
  },
  union: (s, ...its) => {
    const r = new PySet(s as PySet);
    SET.update(r, ...its);
    return r;
  },
  intersection: (s, ...its) => {
    const o = its.map(asSet);
    return new PySet([...(s as PySet)].filter((x) => o.every((y) => y.has(x))));
  },
  difference: (s, ...its) => {
    const o = its.map(asSet);
    return new PySet([...(s as PySet)].filter((x) => !o.some((y) => y.has(x))));
  },
  symmetric_difference: (s, it) => {
    const o = asSet(it);
    return new PySet([...[...(s as PySet)].filter((x) => !o.has(x)), ...[...o].filter((x) => !(s as PySet).has(x))]);
  },
  issubset: (s, it) => subset(s as PySet, asSet(it)),
  issuperset: (s, it) => subset(asSet(it), s as PySet),
  isdisjoint: (s, it) => ![...asSet(it)].some((x) => (s as PySet).has(x)),
};

const NUM: Record<string, Fn> = {
  is_integer: (x) => Number.isInteger(Number(x)),
  bit_length: (x) => (Number(x) === 0 ? 0 : Math.floor(Math.log2(Math.abs(Number(x)))) + 1),
  conjugate: (x) => x,
};

// ---------------------------------------------------------------- bytes

const LABELS: Record<string, string> = { 'utf-8': 'utf-8', utf8: 'utf-8', 'utf-8-sig': 'utf-8-sig', 'utf_8': 'utf-8', 'latin-1': 'latin1', latin1: 'latin1', 'iso-8859-1': 'latin1', ascii: 'ascii', 'us-ascii': 'ascii' };
export { fmt as format };
export function bytes_(x: unknown = null, enc?: unknown, errors?: unknown): Uint8Array {
  if (typeof x === 'string') {
    const k = enc instanceof Kw ? enc.v : errors instanceof Kw ? errors.v : null;
    const e = LABELS[str(k?.encoding ?? (enc instanceof Kw ? 'utf-8' : (enc ?? 'utf-8'))).toLowerCase()] ?? str(enc);
    if (e === 'utf-8' || e === 'utf-8-sig') return new TextEncoder().encode(x);
    const mode = str(k?.errors ?? errors ?? 'strict');
    const top = e === 'latin1' ? 256 : 128;
    const out: number[] = [];
    for (const c of x) {
      const n = ord(c);
      if (n < top) out.push(n);
      else if (mode === 'replace') out.push(63);
      else if (mode !== 'ignore') throw new UnicodeEncodeError(`'${str(enc)}' codec can't encode character ${repr(c)}: ordinal not in range(${top})`);
    }
    return Uint8Array.from(out);
  }
  if (x === null) return new Uint8Array();
  if (typeof x === 'number') return new Uint8Array(x);
  return Uint8Array.from(list(x) as number[]);
}
function bytesFind(a: Uint8Array, b: Uint8Array, from: number): number {
  outer: for (let i = from; i <= a.length - b.length; i++) {
    for (let j = 0; j < b.length; j++) if (a[i + j] !== b[j]) continue outer;
    return i;
  }
  return -1;
}
const latin = (b: unknown): string => {
  let s = '';
  for (const n of b as Uint8Array) s += String.fromCharCode(n);
  return s;
};
const unlatin = (s: string): Uint8Array => Uint8Array.from(s, (c) => c.charCodeAt(0));
/** The bytes methods the string ones cover, run on a one-character-per-byte string. */
const viaText = (name: string): Fn => (b, ...a) => {
  const back = (x: unknown): unknown => (typeof x === 'string' ? unlatin(x) : Array.isArray(x) ? (x instanceof PyTuple ? tuple_(...Array.from(x, back)) : x.map(back)) : x);
  const into = (x: unknown): unknown => (x instanceof Uint8Array ? latin(x) : x instanceof PyTuple ? tuple_(...Array.from(x, into)) : x);
  return back(STR[name](latin(b), ...a.map(into)));
};
export const BYTES: Record<string, Fn> = {
  decode: (b, ...a) => {
    const [enc, errors] = args2(a, ['encoding', 'errors']);
    const name = str(enc ?? 'utf-8').toLowerCase();
    const e = LABELS[name] ?? name;
    const mode = errors ?? 'strict';
    if (e === 'latin1') return latin(b);
    if (e === 'ascii') {
      const s = latin(b);
      if (mode === 'strict' && /[^\x00-\x7f]/.test(s)) throw new UnicodeDecodeError(`'ascii' codec can't decode byte`);
      return s.replace(/[^\x00-\x7f]/g, mode === 'ignore' ? '' : '\ufffd');
    }
    let d: InstanceType<typeof TextDecoder>;
    try {
      d = new TextDecoder(e === 'utf-8-sig' ? 'utf-8' : e, { fatal: mode === 'strict' || mode === 'ignore', ignoreBOM: e !== 'utf-8-sig' });
    } catch {
      throw new LookupError(`unknown encoding: ${name}`);
    }
    try {
      return d.decode(b as Uint8Array);
    } catch {
      if (mode === 'ignore') return new TextDecoder(d.encoding, { ignoreBOM: true }).decode(b as Uint8Array).replace(/\ufffd/g, '');
      throw new UnicodeDecodeError(`'${name}' codec can't decode the bytes`);
    }
  },
  join: (b, it) => {
    const parts = list(it) as Uint8Array[];
    const out: number[] = [];
    parts.forEach((x, i) => {
      if (i) out.push(...(b as Uint8Array));
      for (const n of x) out.push(n);
    });
    return Uint8Array.from(out);
  },
  hex: (b) => Array.from(b as Uint8Array, (n) => n.toString(16).padStart(2, '0')).join(''),
};
for (const n of ['strip', 'lstrip', 'rstrip', 'split', 'startswith', 'endswith', 'find', 'index', 'count', 'replace', 'lower', 'upper', 'partition', 'splitlines', 'isdigit', 'removeprefix', 'removesuffix']) BYTES[n] = viaText(n);

// ---------------------------------------------------------------- with

let paused = false;
/** Set while the code is being left to wait for a request (see `http.ts`): nothing on the way out may run. */
export const setPaused = (on: boolean): void => {
  paused = on;
};
export const isPaused = (): boolean => paused;
export interface Context {
  value: unknown;
  done(): void;
  fail(e: unknown): void;
  close(): void;
}
/** One `with` block: `done` on a normal end, `fail` on an error (which it may swallow), `close` always. */
export function enter(ctx: unknown): Context {
  const o = ctx as { __enter__?: () => unknown; __exit__?: (t: unknown, e: unknown, tb: unknown) => unknown };
  if (typeof o?.__enter__ !== 'function' || typeof o.__exit__ !== 'function') throw new TypeError_(`'${typeName(ctx)}' object does not support the context manager protocol`);
  const value = o.__enter__();
  let open = true;
  const exit = (e: unknown): unknown => {
    open = false;
    return o.__exit__!(e === null ? null : type(e), e, null);
  };
  return {
    value,
    done: () => void exit(null),
    fail: (e) => {
      if (paused || !open || !t(exit(e))) throw e;
    },
    close: () => {
      if (open && !paused) exit(null); // left by return, break or continue
    },
  };
}
