/** Python's `re`: its patterns rewritten for JavaScript's `v` flag, and its functions and match objects. */
import { IndexError, TypeError, type Fn, Kw, PY_SPACE, PyDict, PyException, bind, callf, dict_, len, repr, tuple_, typeName, unpack } from './core.js';

export class error extends PyException {}

export const A = 256;
export const ASCII = 256;
export const I = 2;
export const IGNORECASE = 2;
export const M = 8;
export const MULTILINE = 8;
export const S = 16;
export const DOTALL = 16;
export const X = 64;
export const VERBOSE = 64;
export const U = 32;
export const UNICODE = 32;

const W = '\\p{L}\\p{N}_';
const SETS: Record<string, string> = { w: W, d: '\\p{Nd}', s: PY_SPACE };
const ASCII_SETS: Record<string, string> = { w: 'a-zA-Z0-9_', d: '0-9', s: '\\t-\\r ' };
const ESC: Record<string, string> = { n: '\\n', r: '\\r', t: '\\t', f: '\\f', v: '\\v', a: '\\x07', 0: '\\x00' };
/** One literal character, outside or inside a class. */
const lit = (c: string): string => (/[\^$\\.*+?()[\]{}|/\-&!#%,:;<=>@`~]/.test(c) ? (/[\^$\\.*+?()[\]{}|/]/.test(c) ? `\\${c}` : `\\x${c.charCodeAt(0).toString(16)}`) : c);

/** The JavaScript source and flags of a Python pattern. */
export function translate(p: string, flags: number): { source: string; flags: string; names: string[] } {
  const g = /^\(\?([aimsxuL]+)\)/.exec(p);
  if (g) {
    p = p.slice(g[0].length);
    for (const c of g[1]) flags |= { a: 256, i: 2, m: 8, s: 16, x: 64, u: 32, L: 0 }[c] as number;
  }
  const cls = flags & 256 ? ASCII_SETS : SETS;
  const names: string[] = [];
  let out = '';
  let i = 0;
  const escape = (inClass: boolean): string => {
    const c = p[i + 1];
    i += 2;
    if (c === undefined) throw new error('bad escape (end of pattern)');
    if (c in SETS) return inClass ? cls[c] : `[${cls[c]}]`;
    const low = c.toLowerCase();
    if (low in SETS) return `[^${cls[low]}]`;
    if (c === 'x' || c === 'u' || c === 'U') {
      const n = c === 'x' ? 2 : c === 'u' ? 4 : 8;
      const h = p.slice(i, i + n);
      i += n;
      return `\\u{${h}}`;
    }
    if (!inClass) {
      if (c === 'b' || c === 'B') {
        const w = `[${cls.w}]`;
        const at = c === 'b' ? `(?:(?<=${w})(?!${w})|(?<!${w})(?=${w}))` : `(?:(?<=${w})(?=${w})|(?<!${w})(?!${w}))`;
        return at;
      }
      if (c === 'A') return '(?<![^])';
      if (c === 'Z') return '(?![^])';
      if (/[1-9]/.test(c)) {
        let d = c;
        while (/\d/.test(p[i] ?? '')) d += p[i++];
        return `(?:\\${d})`;
      }
    } else if (c === 'b') return '\\x08';
    if (c in ESC) return ESC[c];
    if (/[a-zA-Z]/.test(c)) throw new error(`bad escape \\${c}`);
    return lit(c);
  };
  while (i < p.length) {
    const c = p[i];
    if (c === '\\') out += escape(false);
    else if (c === '[') {
      i++;
      out += '[';
      if (p[i] === '^') {
        out += '^';
        i++;
      }
      let first = true;
      while (p[i] !== ']' || first) {
        if (i >= p.length) throw new error('unterminated character set');
        first = false;
        let a: string;
        if (p[i] === '\\') a = escape(true);
        else {
          const ch = String.fromCodePoint(p.codePointAt(i) as number);
          a = lit(ch);
          i += ch.length;
        }
        if (p[i] === '-' && p[i + 1] !== ']' && p[i + 1] !== undefined) {
          i++;
          let b: string;
          if (p[i] === '\\') b = escape(true);
          else {
            const ch = String.fromCodePoint(p.codePointAt(i) as number);
            b = lit(ch);
            i += ch.length;
          }
          out += `${a}-${b}`;
        } else out += a;
      }
      out += ']';
      i++;
    } else if (c === '(' && p[i + 1] === '?') {
      const named = /^\(\?P<(\w+)>/.exec(p.slice(i));
      const back = /^\(\?P=(\w+)\)/.exec(p.slice(i));
      const comment = /^\(\?#[^)]*\)/.exec(p.slice(i));
      if (named) {
        names.push(named[1]);
        out += `(?<${named[1]}>`;
        i += named[0].length;
      } else if (back) {
        out += `\\k<${back[1]}>`;
        i += back[0].length;
      } else if (comment) i += comment[0].length;
      else {
        const head = /^\(\?(?::|=|!|<=|<!)/.exec(p.slice(i));
        if (!head) throw new error(`unsupported group ${p.slice(i, i + 6)}`);
        out += head[0];
        i += head[0].length;
      }
    } else if (c === '^') {
      out += flags & 8 ? '(?<![^\\n])' : '(?<![^])';
      i++;
    } else if (c === '$') {
      out += flags & 8 ? '(?![^\\n])' : '(?=\\n?(?![^]))';
      i++;
    } else if (c === '.') {
      out += flags & 16 ? '[^]' : '[^\\n]';
      i++;
    } else if (c === '{') {
      const q = /^\{\d*,?\d*\}/.exec(p.slice(i));
      if (q && /\d/.test(q[0])) {
        out += q[0].replace('{,', '{0,');
        i += q[0].length;
      } else {
        out += '\\{';
        i++;
      }
    } else if ('()*+?|'.includes(c)) {
      out += c;
      i++;
    } else if (flags & 64 && /\s/.test(c)) i++;
    else if (flags & 64 && c === '#') {
      const e = p.indexOf('\n', i);
      i = e < 0 ? p.length : e;
    } else {
      out += lit(c);
      i++;
    }
  }
  return { source: out, flags: flags & 2 ? 'vi' : 'v', names };
}

const points = (s: string, at: number): number => (at < 0 ? -1 : /[\ud800-\udfff]/.test(s) ? len(s.slice(0, at)) : at);
const units = (s: string, at: number): number => (/[\ud800-\udfff]/.test(s) ? Array.from(s).slice(0, at).join('').length : at);

export class Match {
  constructor(
    readonly re: Pattern,
    readonly string: string,
    private readonly r: RegExpExecArray,
  ) {}
  private at(g: unknown): number {
    const i = typeof g === 'string' ? this.re.index(g) : Number(g);
    if (!(i >= 0 && i < this.r.length)) throw new IndexError('no such group');
    return i;
  }
  group(...g: unknown[]): unknown {
    if (g.length === 0) return this.r[0];
    if (g.length === 1) return this.r[this.at(g[0])] ?? null;
    return tuple_(...g.map((x) => this.r[this.at(x)] ?? null));
  }
  __getitem__(g: unknown): unknown {
    return this.group(g);
  }
  groups(d: unknown = null): unknown {
    return tuple_(...this.r.slice(1).map((x) => (x as string | undefined) ?? d));
  }
  groupdict(d: unknown = null): PyDict {
    return dict_(...this.re.names.map((n) => [n, this.r[this.at(n)] ?? d] as [unknown, unknown]));
  }
  start(g: unknown = 0): number {
    return points(this.string, this.span0(g)[0]);
  }
  end(g: unknown = 0): number {
    return points(this.string, this.span0(g)[1]);
  }
  span(g: unknown = 0): unknown {
    return tuple_(this.start(g), this.end(g));
  }
  private span0(g: unknown): [number, number] {
    const i = this.at(g);
    if (i === 0) return [this.r.index, this.r.index + this.r[0].length];
    if (this.r[i] === undefined) return [-1, -1];
    const d = this.re.indices(this.string, this.r.index)[i];
    return [d[0], d[1]];
  }
  get lastindex(): number | null {
    for (let i = this.r.length - 1; i > 0; i--) if (this.r[i] !== undefined) return i;
    return null;
  }
  get pos(): number {
    return 0;
  }
  __bool__(): boolean {
    return true;
  }
  __repr__(): string {
    return `<re.Match object; span=(${this.start()}, ${this.end()}), match=${repr(this.r[0])}>`;
  }
}

export class Pattern {
  readonly names: string[];
  readonly groups: number;
  private readonly source: string;
  private readonly jsFlags: string;
  private readonly anywhere: RegExp;
  private atStart?: RegExp;
  private entire?: RegExp;
  private withIndices?: RegExp;
  constructor(
    readonly pattern: string,
    readonly flags: number,
  ) {
    const t = translate(pattern, flags);
    this.source = t.source;
    this.jsFlags = t.flags;
    this.names = t.names;
    try {
      this.anywhere = new RegExp(this.source, `${t.flags}g`);
      this.groups = (new RegExp(`${this.source}|`, t.flags).exec('') as RegExpExecArray).length - 1;
    } catch (e) {
      throw new error(`${(e as Error).message} (from ${repr(pattern)})`);
    }
  }
  index(name: string): number {
    if (!this.names.includes(name)) throw new IndexError('no such group');
    let n = 0;
    for (const x of this.source.matchAll(/\\.|\[(?:\\.|[^\]\\])*\]|\((?!\?(?!<[A-Za-z_]))(?:\?<(\w+)>)?/g)) {
      if (x[0][0] !== '(') continue;
      n++;
      if (x[1] === name) return n;
    }
    return -1;
  }
  indices(s: string, at: number): [number, number][] {
    this.withIndices ??= new RegExp(this.source, `${this.jsFlags}yd`);
    this.withIndices.lastIndex = at;
    return (this.withIndices.exec(s) as RegExpExecArray).indices as [number, number][];
  }
  private all(text: string): IterableIterator<RegExpExecArray> {
    this.anywhere.lastIndex = 0;
    return text.matchAll(this.anywhere) as IterableIterator<RegExpExecArray>;
  }
  private run(r: RegExp, s: unknown, pos: unknown): Match | null {
    const text = check(s);
    r.lastIndex = pos === undefined ? 0 : units(text, Number(pos));
    const x = r.exec(text);
    return x && new Match(this, text, x);
  }
  search(s: unknown, pos?: unknown): Match | null {
    return this.run(this.anywhere, s, pos);
  }
  match(s: unknown, pos?: unknown): Match | null {
    this.atStart ??= new RegExp(this.source, `${this.jsFlags}y`);
    return this.run(this.atStart, s, pos);
  }
  fullmatch(s: unknown, pos?: unknown): Match | null {
    this.entire ??= new RegExp(`(?:${this.source})(?![^])`, `${this.jsFlags}y`);
    return this.run(this.entire, s, pos);
  }
  *finditer(s: unknown): Generator<Match> {
    const text = check(s);
    for (const x of this.all(text)) yield new Match(this, text, x);
  }
  findall(s: unknown): unknown[] {
    const out: unknown[] = [];
    for (const m of this.finditer(s)) out.push(this.groups === 0 ? m.group() : this.groups === 1 ? (m.group(1) ?? '') : m.groups(''));
    return out;
  }
  split(s: unknown, maxsplit: unknown = 0): unknown[] {
    const text = check(s);
    const n = Number(maxsplit instanceof Kw ? maxsplit.v.maxsplit : maxsplit);
    const out: unknown[] = [];
    let at = 0;
    let done = 0;
    for (const x of this.all(text)) {
      if (n && done >= n) break;
      out.push(text.slice(at, x.index), ...x.slice(1).map((g) => (g as string | undefined) ?? null));
      at = x.index + x[0].length;
      done++;
    }
    out.push(text.slice(at));
    return out;
  }
  subn(repl: unknown, s: unknown, count: unknown = 0): unknown {
    const text = check(s);
    const n = Number(count instanceof Kw ? count.v.count : count);
    let out = '';
    let at = 0;
    let done = 0;
    for (const x of this.all(text)) {
      if (n && done >= n) break;
      const m = new Match(this, text, x);
      out += text.slice(at, x.index) + (typeof repl === 'string' ? expand(repl, m) : (callf(repl, [m]) as string));
      at = x.index + x[0].length;
      done++;
    }
    return tuple_(out + text.slice(at), done);
  }
  sub(repl: unknown, s: unknown, count?: unknown): unknown {
    return unpack(this.subn(repl, s, count), 2)[0];
  }
  __hash__(): string {
    return `${this.flags}/${this.pattern}`;
  }
  __eq__(o: unknown): boolean {
    return o instanceof Pattern && o.pattern === this.pattern && o.flags === this.flags;
  }
  __repr__(): string {
    return `re.compile(${repr(this.pattern)})`;
  }
}
function check(s: unknown): string {
  if (typeof s !== 'string') throw new TypeError(`expected string or bytes-like object, got '${typeName(s)}'`);
  return s;
}
function expand(t: string, m: Match): string {
  if (!t.includes('\\')) return t;
  return t.replace(/\\(?:g<(\w+)>|(\d{1,2})|(.))/gs, (_, name: string | undefined, num: string | undefined, c: string) => {
    if (name !== undefined) return (m.group(/^\d+$/.test(name) ? Number(name) : name) as string | null) ?? '';
    if (num !== undefined) return (m.group(Number(num)) as string | null) ?? '';
    return { n: '\n', t: '\t', r: '\r' }[c] ?? c;
  });
}

const cache = new Map<string, Pattern>();
export function compile(p: unknown, flags: unknown = 0): Pattern {
  if (p instanceof Pattern) return p;
  const f = Number(flags instanceof Kw ? flags.v.flags : flags);
  const key = `${f}/${check(p)}`;
  let c = cache.get(key);
  if (!c) {
    c = new Pattern(p as string, f);
    if (cache.size > 2000) cache.clear();
    cache.set(key, c);
  }
  return c;
}
/** A module function: its Python arguments with the pattern first and `flags` last. */
const mod = (sigText: string, run: (p: Pattern, a: unknown[]) => unknown): Fn => (...args) => {
  const k = args.at(-1) instanceof Kw ? (args.pop() as Kw).v : null;
  const a = bind(sigText, args, k);
  return run(compile(a[0], a[sigText.split(',').length - 1] ?? 0), a.slice(1));
};
export const search = mod('pattern,string,flags', (p, a) => p.search(a[0]));
export const match = mod('pattern,string,flags', (p, a) => p.match(a[0]));
export const fullmatch = mod('pattern,string,flags', (p, a) => p.fullmatch(a[0]));
export const findall = mod('pattern,string,flags', (p, a) => p.findall(a[0])) as (...a: unknown[]) => unknown[];
export const finditer = mod('pattern,string,flags', (p, a) => p.finditer(a[0])) as (...a: unknown[]) => Generator<unknown>;
export const split = mod('pattern,string,maxsplit,flags', (p, a) => p.split(a[0], a[1])) as (...a: unknown[]) => unknown[];
export const sub = mod('pattern,repl,string,count,flags', (p, a) => p.sub(a[0], a[1], a[2]));
export const subn = mod('pattern,repl,string,count,flags', (p, a) => p.subn(a[0], a[1], a[2]));
export const escape = (s: unknown): string => (s as string).replace(/[()[\]{}?*+\-|^$\\.&~# \t\n\r\v\f]/g, '\\$&');
