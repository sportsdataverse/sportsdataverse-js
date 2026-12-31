/**
 * The HTML and XML readers the generated code uses: Python's `html.parser`, and the parts of `lxml`,
 * `bs4` and `xml.etree` it calls, on one small tree built the way libxml2 builds it (no `tbody` is
 * invented, an unclosed cell or list item ends at the next one).
 */
import { decodeHTML, decodeHTMLAttribute, decodeXML } from 'entities';
import { type Fn, IndexError, KeyError, PyException, type PyTuple, ValueError, bind, callf, list, m as call, pyStrip, str, t, takeKw, tuple_ } from './core.js';
import { Pattern } from './re.js';

// ---------------------------------------------------------------- tokens

interface Handler {
  start(tag: string, attrs: [string, string | null][], selfClosing: boolean): void;
  end(tag: string): void;
  data(text: string): void;
  comment(text: string): void;
}
const ATTR = /((?<=['"\s/])[^\s/>][^\s/=>]*)(\s*=+\s*('[^']*'|"[^"]*"|(?!['"])[^>\s]*))?(?:\s|\/(?!>))*/g;
const TAG = /^<([a-zA-Z][^\t\n\r\f />]*)(?:[\s/]*(?:(?<=['"\s/])[^\s/>][^\s/=>]*(?:\s*=+\s*(?:'[^']*'|"[^"]*"|(?!['"])[^>\s]*)\s*)?(?:\s|\/(?!>))*)*)?\s*/;
const RAW = new Set(['script', 'style']);
const RCDATA = new Set(['textarea', 'title']);
/** Python's `HTMLParser(convert_charrefs=True)` over a whole document. */
function tokenize(s: string, h: Handler, xml = false): void {
  let i = 0;
  const text = (x: string): void => {
    if (x) h.data(xml ? decodeXML(x) : decodeHTML(x));
  };
  while (i < s.length) {
    const j = s.indexOf('<', i);
    if (j < 0) {
      text(s.slice(i));
      return;
    }
    const rest2 = s[j + 1];
    let end = -1;
    let run: (() => void) | null = null;
    if (rest2 !== undefined && /[a-zA-Z_]/.test(rest2)) {
      const m = TAG.exec(s.slice(j, j + 65536)) ?? null;
      if (m) {
        const at = j + m[0].length;
        const self = s.startsWith('/>', at);
        if (s[at] === '>' || self) end = at + (self ? 2 : 1);
        else {
          const g = s.indexOf('>', at);
          end = g < 0 ? s.length : g + 1;
        }
        const name = xml ? m[1] : m[1].toLowerCase();
        const attrs: [string, string | null][] = [];
        for (const a of s.slice(j + 1 + m[1].length, at).matchAll(ATTR)) {
          let v: string | null = a[2] === undefined ? null : a[3];
          if (v && ((v[0] === "'" && v.endsWith("'")) || (v[0] === '"' && v.endsWith('"'))) && v.length > 1) v = v.slice(1, -1);
          attrs.push([xml ? a[1] : a[1].toLowerCase(), v === null ? null : xml ? decodeXML(v) : decodeHTMLAttribute(v)]);
        }
        const stop = end;
        run = () => {
          h.start(name, attrs, self);
          if (!xml && !self && (RAW.has(name) || RCDATA.has(name))) {
            const c = new RegExp(`</${name}(?=[\\s/>])`, 'ig');
            c.lastIndex = stop;
            const e = c.exec(s);
            const body = s.slice(stop, e ? e.index : s.length);
            if (body) h.data(RAW.has(name) ? body : decodeHTML(body));
            end = e ? e.index : s.length;
          }
        };
      }
    } else if (rest2 === '/') {
      if (/[a-zA-Z_]/.test(s[j + 2] ?? '')) {
        const g = s.indexOf('>', j + 2);
        end = g < 0 ? s.length : g + 1;
        const name = (/^[^\t\n\r\f />]+/.exec(s.slice(j + 2, end)) as RegExpExecArray)[0];
        run = () => h.end(xml ? name : name.toLowerCase());
      } else if (s[j + 2] === '>') end = j + 3;
      else if (s[j + 2] !== undefined) {
        const g = s.indexOf('>', j + 2);
        end = g < 0 ? s.length : g + 1;
      }
    } else if (s.startsWith('<!--', j)) {
      const g = s.indexOf('-->', j + 4);
      end = g < 0 ? s.length : g + 3;
      const c = s.slice(j + 4, g < 0 ? s.length : g);
      run = () => h.comment(c);
    } else if (s.startsWith('<![CDATA[', j)) {
      const g = s.indexOf(']]>', j);
      end = g < 0 ? s.length : g + 3;
      const c = s.slice(j + 9, g < 0 ? s.length : g);
      run = xml ? () => h.data(c) : () => undefined;
    } else if (rest2 === '!' || rest2 === '?') {
      const g = s.indexOf('>', j + 2);
      end = g < 0 ? s.length : g + 1;
    }
    if (end < 0) {
      // A `<` that opens nothing is text, joined to what follows it.
      const k = s.indexOf('<', j + 1);
      text(s.slice(i, k < 0 ? s.length : k));
      i = k < 0 ? s.length : k;
      continue;
    }
    text(s.slice(i, j));
    run?.();
    i = end;
  }
}

/** `html.parser.HTMLParser`: a subclass gives the `handle_*` methods. */
export class HTMLParser {
  [name: string]: unknown;
  constructor(_k?: unknown) {
    this.reset();
  }
  reset(): null {
    return null;
  }
  close(): null {
    return null;
  }
  handle_starttag(_tag: unknown, _attrs: unknown): unknown {
    return null;
  }
  handle_endtag(_tag: unknown): unknown {
    return null;
  }
  handle_startendtag(tag: unknown, attrs: unknown): unknown {
    (this.handle_starttag as Fn)(tag, attrs);
    return (this.handle_endtag as Fn)(tag);
  }
  handle_data(_d: unknown): unknown {
    return null;
  }
  handle_comment(_d: unknown): unknown {
    return null;
  }
  feed(s: unknown): null {
    tokenize(s as string, {
      start: (tag, attrs, self) => void (this[self ? 'handle_startendtag' : 'handle_starttag'] as Fn)(tag, attrs.map(([k, v]) => tuple_(k, v))),
      end: (tag) => void (this.handle_endtag as Fn)(tag),
      data: (d) => void (this.handle_data as Fn)(d),
      comment: (d) => void (this.handle_comment as Fn)(d),
    });
    return null;
  }
}
export const html_parser = { HTMLParser };

// ---------------------------------------------------------------- the tree

const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const group = (x: string): string[] => x.split(' ');
const P_ENDS = group('address blockquote body center dd dir div dl dt fieldset form h1 h2 h3 h4 h5 h6 head hr li listing menu ol p pre table tbody td tfoot th thead title tr ul');
/** For an open tag, the start tags that end it (libxml2's `htmlStartClose`). */
const ENDS: Record<string, Set<string>> = Object.fromEntries(
  Object.entries({
    a: group('a fieldset table td th'),
    p: P_ENDS,
    li: ['li'],
    dd: ['dd', 'dt'],
    dt: ['dd', 'dt'],
    option: ['option', 'optgroup'],
    optgroup: ['optgroup'],
    td: group('td th tr tbody tfoot'),
    th: group('td th tr tbody tfoot'),
    tr: group('tr tbody tfoot'),
    thead: group('tbody tfoot'),
    tfoot: ['tbody'],
    tbody: group('tbody tfoot'),
    caption: group('col colgroup tbody tfoot thead tr'),
    colgroup: group('colgroup tbody tfoot thead tr'),
    head: group('a abbr address b body center div dl font form h1 h2 h3 h4 h5 h6 hr i iframe img li main nav header section ol p pre span strong table ul'),
    ...Object.fromEntries(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map((h) => [h, group('fieldset form li p table')])),
  }).map(([k, v]) => [k, new Set(v)]),
);
const PRIORITY: Record<string, number> = { div: 150, td: 160, th: 160, tr: 170, thead: 180, tbody: 180, tfoot: 180, table: 190, head: 200, body: 200, html: 220 };
const rank = (n: string): number => PRIORITY[n] ?? (n === 'p' ? 10 : 100);
const HEAD = new Set(['title', 'meta', 'link', 'base', 'style', 'script']);

type Kid = Node | string;
class Node {
  parent: Node | null = null;
  readonly kids: Kid[] = [];
  readonly attrs = new Map<string, string>();
  constructor(readonly name: string) {}
  add(k: Kid): void {
    if (typeof k === 'string') {
      const n = this.kids.length;
      if (n && typeof this.kids[n - 1] === 'string') this.kids[n - 1] = (this.kids[n - 1] as string) + k;
      else this.kids.push(k);
    } else {
      k.parent = this;
      this.kids.push(k);
    }
  }
  /** Take this node out of the tree; text after it stays. */
  cut(): void {
    const p = this.parent;
    if (!p) return;
    const i = p.kids.indexOf(this);
    p.kids.splice(i, 1);
    if (i > 0 && typeof p.kids[i - 1] === 'string' && typeof p.kids[i] === 'string') p.kids.splice(i - 1, 2, `${p.kids[i - 1] as string}${p.kids[i] as string}`);
    this.parent = null;
  }
  get els(): Node[] {
    return this.kids.filter((k): k is Node => typeof k !== 'string');
  }
  *walk(): Generator<Node> {
    yield this;
    const open = [this.kids.values()];
    while (open.length) {
      const next = open[open.length - 1].next();
      if (next.done) open.pop();
      else if (typeof next.value !== 'string') {
        yield next.value;
        open.push(next.value.kids.values());
      }
    }
  }
  *strings(): Generator<string> {
    for (const k of this.kids)
      if (typeof k === 'string') yield k;
      else yield* k.strings();
  }
  root(): Node {
    let n: Node = this;
    while (n.parent) n = n.parent;
    return n;
  }
}
function setAttrs(n: Node, attrs: [string, string | null][]): Node {
  for (const [k, v] of attrs) if (!n.attrs.has(k)) n.attrs.set(k, v ?? '');
  return n;
}
/** A document node over `html`, as libxml2 leaves it. */
function parseHtml(s: string): Node {
  const doc = new Node('#document');
  let html: Node | null = null;
  let body: Node | null = null;
  let cur = doc;
  const open = (name: string, attrs: [string, string | null][] = []): Node => {
    const n = setAttrs(new Node(name), attrs);
    cur.add(n);
    cur = n;
    return n;
  };
  const ready = (name: string): void => {
    if (!html) html = open('html');
    if (name === 'head' || name === 'body' || name === 'frameset') return;
    if (!body && cur === html) {
      if (HEAD.has(name)) {
        if (!html.els.some((e) => e.name === 'head')) open('head');
      } else body = open('body');
    }
  };
  const near = (): boolean => cur === doc || cur === html || cur.name === 'head';
  tokenize(s, {
    start(name, attrs, _self) {
      if (name === 'html') {
        if (html) setAttrs(html, attrs);
        else html = open('html', attrs);
        return;
      }
      if (name === 'body' && body) {
        setAttrs(body, attrs);
        return;
      }
      if (name === 'head' && html?.els.some((e) => e.name === 'head')) return;
      while (ENDS[cur.name]?.has(name)) cur = cur.parent as Node;
      ready(name);
      const n = open(name, attrs);
      if (name === 'body') body = n;
      if (VOID.has(name)) cur = n.parent as Node;
    },
    end(name) {
      if (name === 'html' || name === 'body') return;
      if (VOID.has(name)) return;
      let n: Node | null = cur;
      for (; n && n.name !== name; n = n.parent) if (rank(n.name) > rank(name)) return;
      if (!n || n === doc) {
        if (name === 'p') {
          ready('p');
          open('p');
          cur = cur.parent as Node;
        }
        return;
      }
      cur = n.parent as Node;
    },
    data(d) {
      if (near() && !/\S/.test(d)) {
        if (cur !== doc && cur !== html) cur.add(d);
        return;
      }
      if (near()) {
        if (cur.name === 'head') cur = cur.parent as Node;
        ready('p');
        if (cur === body) open('p');
      }
      cur.add(d);
    },
    comment() {},
  });
  return doc;
}
function parseXml(s: string): Node {
  const doc = new Node('#document');
  let cur = doc;
  const spaces: Record<string, string>[] = [{}];
  const named = (n: string, sc: Record<string, string>, isAttr = false): string => {
    const [p, l] = n.includes(':') ? n.split(':') : ['', n];
    const u = p || !isAttr ? sc[p] : undefined;
    return u ? `{${u}}${l}` : n;
  };
  const raw: string[] = [];
  tokenize(
    s.replace(/^\ufeff/, ''),
    {
      start(name, attrs, self) {
        const sc = { ...spaces[spaces.length - 1] };
        for (const [k, v] of attrs) if (k === 'xmlns' || k.startsWith('xmlns:')) sc[k.slice(6)] = v ?? '';
        const n = setAttrs(new Node(named(name, sc)), attrs.filter(([k]) => k !== 'xmlns' && !k.startsWith('xmlns:')).map(([k, v]) => [named(k, sc, true), v]));
        cur.add(n);
        if (!self) {
          cur = n;
          spaces.push(sc);
          raw.push(name);
        }
      },
      end(name) {
        if (raw.pop() !== name) throw new ParseError(`mismatched tag: </${name}>`);
        cur = cur.parent as Node;
        spaces.pop();
      },
      data(d) {
        if (cur === doc) {
          if (/\S/.test(d)) throw new ParseError('syntax error: text outside the root element');
        } else cur.add(d);
      },
      comment() {},
    },
    true,
  );
  if (cur !== doc) throw new ParseError('no element found: an element is not closed');
  if (doc.els.length !== 1) throw new ParseError(doc.els.length ? 'junk after document element' : 'no element found');
  return doc;
}

// ---------------------------------------------------------------- xpath

type Val = (Node | string)[] | string | number | boolean;
type Expr = (n: Node, pos: number, size: number) => Val;
const TOKEN = /\s*(?:(\/\/|::|\.\.|!=|<=|>=|[/()[\]@,|=<>+*.])|("[^"]*"|'[^']*')|(\d+(?:\.\d+)?)|([A-Za-z_][\w-]*))/y;
const strOf = (v: Val): string => (Array.isArray(v) ? (v.length ? nodeText(v[0]) : '') : String(v));
const nodeText = (n: Node | string): string => (typeof n === 'string' ? n : [...n.strings()].join(''));
const truth = (v: Val): boolean => (Array.isArray(v) || typeof v === 'string' ? v.length > 0 : Boolean(v));
const compiled = new Map<string, Expr>();
/** The parts of XPath 1.0 the readers use. */
function xpath(src: string): Expr {
  const old = compiled.get(src);
  if (old) return old;
  const toks: string[] = [];
  TOKEN.lastIndex = 0;
  const body = src.trimEnd();
  while (TOKEN.lastIndex < body.length) {
    const at = TOKEN.lastIndex;
    const x = TOKEN.exec(body);
    if (!x) throw new ValueError(`Invalid expression: ${src.slice(at)}`);
    toks.push(x[1] ?? x[2] ?? x[3] ?? x[4]);
  }
  let i = 0;
  const is = (x: string): boolean => toks[i] === x;
  const eat = (x: string): void => {
    if (toks[i++] !== x) throw new ValueError(`Invalid expression: ${src}`);
  };
  const binary = (next: () => Expr, ops: Record<string, (a: Val, b: Val) => Val>) => (): Expr => {
    let l = next();
    while (toks[i] in ops && Object.hasOwn(ops, toks[i])) {
      const f = ops[toks[i++]];
      const a = l;
      const b = next();
      l = (n, p, s) => f(a(n, p, s), b(n, p, s));
    }
    return l;
  };
  const same = (a: Val, b: Val): boolean => {
    if (Array.isArray(a)) return a.some((x) => same(nodeText(x), b));
    if (Array.isArray(b)) return same(b, a);
    if (typeof a === 'number' || typeof b === 'number') return Number(a) === Number(b);
    return a === b;
  };
  const num = (f: (a: number, b: number) => boolean) => (a: Val, b: Val): Val => f(Number(strOf(a)), Number(strOf(b)));
  /** Document order, by each node's place among its siblings on the way down: the page itself is not walked. */
  const order_ = (ns: (Node | string)[]): (Node | string)[] => {
    if (ns.length < 2 || typeof ns[0] === 'string') return ns;
    const places = new Map<Node, Map<Node | string, number>>();
    const way = (n: Node): number[] => {
      const up: number[] = [];
      for (let x = n; x.parent; x = x.parent) {
        let at = places.get(x.parent);
        if (!at) places.set(x.parent, (at = new Map(x.parent.kids.map((k, i) => [k, i]))));
        up.push(at.get(x) as number);
      }
      return up.reverse();
    };
    const ways = new Map((ns as Node[]).map((n) => [n, way(n)]));
    return [...ways.keys()].sort((a, b) => {
      const [p, q] = [ways.get(a) as number[], ways.get(b) as number[]];
      let i = 0;
      while (i < p.length && i < q.length && p[i] === q[i]) i++;
      return i < p.length && i < q.length ? p[i] - q[i] : p.length - q.length;
    });
  };
  const union: () => Expr = binary(() => path(), { '|': (a, b) => order_([...(a as Node[]), ...(b as Node[])]) });
  const rel = binary(union, { '<': num((a, b) => a < b), '>': num((a, b) => a > b), '<=': num((a, b) => a <= b), '>=': num((a, b) => a >= b) });
  const eql = binary(rel, { '=': same, '!=': (a, b) => !same(a, b) });
  const and = binary(eql, { and: (a, b) => truth(a) && truth(b) });
  const expr = binary(and, { or: (a, b) => truth(a) || truth(b) });
  const preds = (): Expr[] => {
    const out: Expr[] = [];
    while (is('[')) {
      i++;
      out.push(expr());
      eat(']');
    }
    return out;
  };
  const keep = (ns: (Node | string)[], ps: Expr[]): (Node | string)[] =>
    ps.reduce((xs, p) => xs.filter((x, k) => {
      const v = p(x as Node, k + 1, xs.length);
      return typeof v === 'number' ? v === k + 1 : truth(v);
    }), ns);
  const AXES: Record<string, (n: Node) => Node[]> = {
    child: (n) => n.els,
    descendant: (n) => [...n.walk()].slice(1),
    'descendant-or-self': (n) => [...n.walk()],
    self: (n) => [n],
    parent: (n) => (n.parent ? [n.parent] : []),
    ancestor: (n) => {
      const out: Node[] = [];
      for (let p = n.parent; p && p.name !== '#document'; p = p.parent) out.push(p);
      return out;
    },
    'following-sibling': (n) => (n.parent ? n.parent.els.slice(n.parent.els.indexOf(n) + 1) : []),
    'preceding-sibling': (n) => (n.parent ? n.parent.els.slice(0, n.parent.els.indexOf(n)).reverse() : []),
    preceding: (n) => {
      const up = new Set<Node>([n, ...AXES.ancestor(n)]);
      const out: Node[] = [];
      for (const x of n.root().walk()) {
        if (x === n) break;
        if (!up.has(x) && x.name !== '#document') out.push(x);
      }
      return out.reverse();
    },
    following: (n) => {
      const inside = new Set(n.walk());
      const all = [...n.root().walk()];
      return all.slice(all.indexOf(n) + 1).filter((x) => !inside.has(x));
    },
  };
  /** One step: from one node to the nodes (or attribute texts) it picks. */
  const step = (): ((n: Node) => (Node | string)[]) => {
    if (is('.')) {
      i++;
      return (n) => [n];
    }
    if (is('..')) {
      i++;
      return (n) => (n.parent ? [n.parent] : []);
    }
    if (is('@')) {
      i++;
      const name = toks[i++];
      return (n) => (name === '*' ? [...n.attrs.values()] : n.attrs.has(name) ? [n.attrs.get(name) as string] : []);
    }
    let axis = 'child';
    if (toks[i + 1] === '::') {
      axis = toks[i];
      i += 2;
      if (!(axis in AXES)) throw new ValueError(`Invalid expression: ${src}`);
    }
    const name = toks[i++];
    if (is('(')) {
      i++;
      eat(')');
      if (name === 'text') {
        const ps = preds();
        return (n) => keep(n.kids.filter((k) => typeof k === 'string'), ps);
      }
      const ps = preds();
      return (n) => keep(AXES[axis](n), ps); // node()
    }
    const ps = preds();
    return (n) => keep(AXES[axis](n).filter((x) => (name === '*' ? x.name !== '#document' : x.name === name)), ps);
  };
  const steps = (): ((ns: Node[]) => (Node | string)[]) => {
    const all: [boolean, (n: Node) => (Node | string)[]][] = [];
    let deep = false;
    if (is('/') || is('//')) deep = toks[i++] === '//';
    all.push([deep, step()]);
    while (is('/') || is('//')) {
      deep = toks[i++] === '//';
      all.push([deep, step()]);
    }
    return (ns) => {
      let now: (Node | string)[] = ns;
      for (const [d, f] of all) {
        const from = d ? new Set((now as Node[]).flatMap((n) => [...n.walk()])) : new Set(now as Node[]);
        const out = new Set<Node | string>();
        const texts: string[] = [];
        for (const n of from) for (const x of f(n)) if (typeof x === 'string') texts.push(x);
          else out.add(x);
        now = texts.length ? texts : [...out];
        if (!texts.length && from.size > 1) now = order_(now);
      }
      return now;
    };
  };
  const path = (): Expr => {
    const k = toks[i];
    if (k === undefined) throw new ValueError(`Invalid expression: ${src}`);
    let head: Expr;
    if (k === '(') {
      i++;
      head = expr();
      eat(')');
    } else if (k[0] === '"' || k[0] === "'") {
      i++;
      return () => k.slice(1, -1);
    } else if (/^\d/.test(k)) {
      i++;
      return () => Number(k);
    } else if (toks[i + 1] === '(' && k !== 'text' && k !== 'node') {
      i += 2;
      const args: Expr[] = [];
      while (!is(')')) {
        args.push(expr());
        if (is(',')) i++;
      }
      eat(')');
      head = func(k, args);
    } else {
      const abs = k === '/' || k === '//';
      const f = steps();
      return (n) => order(f([abs ? n.root() : n]));
    }
    const ps = preds();
    const base: Expr = ps.length ? (n, p, s) => keep(head(n, p, s) as Node[], ps) : head;
    if (!is('/') && !is('//')) return base;
    const f = steps();
    return (n, p, s) => order(f(base(n, p, s) as Node[]));
  };
  const order = order_;
  const func = (name: string, a: Expr[]): Expr => {
    const s1: (k: number) => (n: Node, p: number, s: number) => string = (k) => (n, p, s) => (a[k] ? strOf(a[k](n, p, s)) : nodeText(n));
    const [x, y] = [s1(0), s1(1)];
    switch (name) {
      case 'contains': return (n, p, s) => x(n, p, s).includes(y(n, p, s));
      case 'starts-with': return (n, p, s) => x(n, p, s).startsWith(y(n, p, s));
      case 'normalize-space': return (n, p, s) => x(n, p, s).split(/[ \t\r\n]+/).filter(Boolean).join(' ');
      case 'concat': return (n, p, s) => a.map((e) => strOf(e(n, p, s))).join('');
      case 'not': return (n, p, s) => !truth(a[0](n, p, s));
      case 'last': return (_n, _p, s) => s;
      case 'position': return (_n, p) => p;
      case 'count': return (n, p, s) => (a[0](n, p, s) as Node[]).length;
      case 'string': return (n, p, s) => x(n, p, s);
      case 'name': return (n) => n.name;
    }
    throw new ValueError(`Unregistered function: ${name}`);
  };
  const e = expr();
  if (i < toks.length) throw new ValueError(`Invalid expression: ${src}`);
  compiled.set(src, e);
  return e;
}

// ---------------------------------------------------------------- lxml and ElementTree

const wrapped = new WeakMap<Node, El>();
const el = (n: Node): El => {
  let e = wrapped.get(n);
  if (!e) wrapped.set(n, (e = new El(n)));
  return e;
};
const kidText = (kids: Kid[], from: number): string | null => (typeof kids[from] === 'string' ? (kids[from] as string) : null);
class Attrib {
  constructor(private readonly n: Node) {}
  get(k: unknown, d: unknown = null): unknown {
    return this.n.attrs.get(k as string) ?? d;
  }
  __getitem__(k: unknown): unknown {
    if (!this.n.attrs.has(k as string)) throw new KeyError(k);
    return this.n.attrs.get(k as string);
  }
  __contains__(k: unknown): boolean {
    return this.n.attrs.has(k as string);
  }
  items(): unknown[] {
    return Array.from(this.n.attrs, ([k, v]) => tuple_(k, v));
  }
  keys(): unknown[] {
    return [...this.n.attrs.keys()];
  }
  values(): unknown[] {
    return [...this.n.attrs.values()];
  }
  __iter__(): unknown {
    return this.keys();
  }
  __len__(): number {
    return this.n.attrs.size;
  }
}
/** An element of `lxml` or `xml.etree`. */
class El {
  constructor(readonly $n: Node) {}
  get tag(): string {
    return this.$n.name;
  }
  get text(): string | null {
    return kidText(this.$n.kids, 0);
  }
  get tail(): string | null {
    const p = this.$n.parent;
    return p ? kidText(p.kids, p.kids.indexOf(this.$n) + 1) : null;
  }
  get attrib(): unknown {
    return new Attrib(this.$n);
  }
  get(k: unknown, d: unknown = null): unknown {
    return this.$n.attrs.get(k as string) ?? d;
  }
  xpath(p: unknown): unknown {
    const v = xpath(p as string)(this.$n, 1, 1);
    return Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : el(x))) : v;
  }
  /** The path language of `find` / `findall`; `{*}name` and `{uri}name` match by name. */
  private match(p: string): Node[] {
    let now: Node[] = [this.$n];
    const parts = p.match(/\/\/|\/|(?:\{[^}]*\})?[^/{[]+(?:\[[^\]]*\])*|\{[^}]*\}[^/[]+/g) ?? [];
    let deep = false;
    for (const x of parts) {
      if (x === '//') deep = true;
      else if (x === '/') deep = false;
      else if (x !== '.') {
        const [, tag, preds] = /^((?:\{[^}]*\})?[^[]+)(.*)$/.exec(x) as RegExpExecArray;
        const ok = (n: Node): boolean => tag === '*' || n.name === tag || (tag.startsWith('{*}') && n.name.replace(/^\{[^}]*\}/, '') === tag.slice(3));
        now = now.flatMap((n) => {
          const from = (deep ? [...n.walk()].flatMap((y) => [y.els.filter(ok)]) : [n.els.filter(ok)]);
          return from.flatMap((set) => [...preds.matchAll(/\[([^\]]*)\]/g)].reduce((ys, [, q]) => ys.filter((y, k) => {
            const a = /^@([\w-]+)(?:=(['"])(.*)\2)?$/.exec(q);
            if (a) return a[3] === undefined ? y.attrs.has(a[1]) : y.attrs.get(a[1]) === a[3];
            if (/^\d+$/.test(q)) return k + 1 === Number(q);
            return y.els.some((z) => z.name === q);
          }), set));
        });
        deep = false;
      }
    }
    return now;
  }
  findall(p: unknown): unknown[] {
    return this.match(p as string).map(el);
  }
  find(p: unknown): unknown {
    const r = this.match(p as string);
    return r.length ? el(r[0]) : null;
  }
  findtext(p: unknown, d: unknown = null): unknown {
    const r = this.match(p as string);
    return r.length ? (el(r[0]).text ?? '') : d;
  }
  *iter(...tags: unknown[]): Generator<unknown> {
    for (const n of this.$n.walk()) if (!tags.length || tags.includes(n.name) || tags.includes('*')) yield el(n);
  }
  *itertext(): Generator<unknown> {
    yield* this.$n.strings();
  }
  text_content(): string {
    return nodeText(this.$n);
  }
  getparent(): unknown {
    const p = this.$n.parent;
    return p && p.name !== '#document' ? el(p) : null;
  }
  private sib(d: number): unknown {
    const s = this.$n.parent?.els ?? [];
    const x = s[s.indexOf(this.$n) + d];
    return x ? el(x) : null;
  }
  getnext(): unknown {
    return this.sib(1);
  }
  getprevious(): unknown {
    return this.sib(-1);
  }
  drop_tree(): null {
    this.$n.cut();
    return null;
  }
  getchildren(): unknown[] {
    return this.$n.els.map(el);
  }
  get_element_by_id(id: unknown, ...d: unknown[]): unknown {
    for (const n of this.$n.walk()) if (n.attrs.get('id') === id) return el(n);
    if (d.length) return d[0];
    throw new KeyError(id);
  }
  __iter__(): unknown {
    return this.getchildren();
  }
  __len__(): number {
    return this.$n.els.length;
  }
  __bool__(): boolean {
    return this.$n.els.length > 0;
  }
  __getitem__(i: unknown): unknown {
    const c = this.$n.els;
    const x = c[Number(i) < 0 ? Number(i) + c.length : Number(i)];
    if (!x) throw new IndexError('child index out of range');
    return el(x);
  }
  __eq__(o: unknown): boolean {
    return this === o;
  }
  __repr__(): string {
    return `<Element ${this.tag}>`;
  }
}
const decodeDoc = (s: unknown): string => {
  if (typeof s === 'string') return s;
  const head = Array.from((s as Uint8Array).slice(0, 2048), (b) => String.fromCharCode(b)).join('');
  const cs = /charset=["']?([\w-]+)|encoding=["']([\w-]+)["']/i.exec(head);
  return new TextDecoder(cs?.[1] ?? cs?.[2] ?? 'utf-8').decode(s as Uint8Array);
};
class ParserError extends PyException {}
export class ParseError extends PyException {}
const fromHtml = (s: unknown): unknown => {
  const x = decodeDoc(s);
  const d = parseHtml(x);
  if (!d.els.length) throw new ParserError('Document is empty');
  return el(d.els[0]);
};
export const lxml_html = { fromstring: fromHtml, document_fromstring: fromHtml, HtmlElement: El };
export const lxml_etree = { ParserError, XMLSyntaxError: ParseError, _Element: El };
export const lxml = { html: lxml_html, etree: lxml_etree };
export const ElementTree = { fromstring: (s: unknown): unknown => el(parseXml(decodeDoc(s)).els[0]), ParseError, Element: El };

// ---------------------------------------------------------------- bs4

const tags = new WeakMap<Node, Tag>();
const tagOf = (n: Node): Tag => {
  let x = tags.get(n);
  if (!x) tags.set(n, (x = new Tag(n)));
  return x;
};
/** The class attribute as `bs4` has it: a list. */
const classes = (n: Node): string[] => (n.attrs.get('class') ?? '').split(/\s+/).filter(Boolean);
/** Whether one value fits a `bs4` filter: a text, a pattern, a list of them, True, None or a function. */
function fits(v: string | null, want: unknown): boolean {
  if (want === null || want === false) return v === null;
  if (want === true) return v !== null;
  if (typeof want === 'function') return t(callf(want, [v]));
  if (Array.isArray(want)) return want.some((w) => fits(v, w));
  if (want instanceof Pattern) return v !== null && want.search(v) !== null;
  return v === str(want);
}
function filter(a: unknown[]): { ok: (n: Node) => boolean; deep: boolean; limit: number } {
  const k = { ...(takeKw(a) ?? {}) };
  const name = a[0] ?? k.name ?? true;
  const want = new Map<string, unknown>();
  const attrs = a[1] ?? k.attrs;
  if (typeof attrs === 'string') want.set('class', attrs);
  else if (attrs !== undefined && attrs !== null) for (const p of list(call(attrs, 'items'))) want.set((p as PyTuple)[0] as string, (p as PyTuple)[1]);
  const deep = k.recursive === undefined || t(k.recursive);
  const text = k.string;
  const limit = Number(k.limit ?? 0);
  for (const n of ['name', 'attrs', 'recursive', 'string', 'limit']) delete k[n];
  for (const [n, v] of Object.entries(k)) want.set(n === 'class_' ? 'class' : n, v);
  return {
    deep,
    limit,
    ok: (n) => {
      if (typeof name === 'function' ? !t(callf(name, [tagOf(n)])) : !fits(n.name, name)) return false;
      for (const [at, v] of want) {
        if (at === 'class') {
          const cs = classes(n);
          if (!(cs.length ? cs.some((c) => fits(c, v)) || fits(n.attrs.get('class') as string, v) : fits(null, v))) return false;
        } else if (!fits(n.attrs.get(at) ?? null, v)) return false;
      }
      return text === undefined || fits(nodeText(n), text);
    },
  };
}
/** `select`: comma lists of compounds joined by descendant (space) and child (`>`) steps. */
function select(root: Node, css: string): Node[] {
  const out = new Set<Node>();
  for (const one of css.split(',')) {
    const parts = one.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/);
    const tests = parts.map((p) => {
      if (p === '>') return null;
      const m = /^([\w-]+|\*)?((?:[.#][\w-]+|\[[^\]]+\]|:nth-of-type\(\d+\))*)$/.exec(p);
      if (!m) throw new ValueError(`Invalid selector: ${css}`);
      const more = m[2].match(/[.#][\w-]+|\[[^\]]+\]|:nth-of-type\(\d+\)/g) ?? [];
      return (n: Node): boolean =>
        n.name !== '#document' && (!m[1] || m[1] === '*' || n.name === m[1]) && more.every((q) => {
          if (q[0] === '.') return classes(n).includes(q.slice(1));
          if (q[0] === '#') return n.attrs.get('id') === q.slice(1);
          if (q[0] === ':') return (n.parent?.els.filter((x) => x.name === n.name).indexOf(n) ?? -1) + 1 === Number(q.replace(/\D/g, ''));
          const [, a, op, , v] = /^\[([\w-]+)(?:([*^$~]?=)(["']?)(.*)\3)?\]$/.exec(q) as RegExpExecArray;
          const x = n.attrs.get(a);
          if (x === undefined || op === undefined) return x !== undefined;
          return op === '=' ? x === v : op === '*=' ? x.includes(v) : op === '^=' ? x.startsWith(v) : op === '$=' ? x.endsWith(v) : x.split(/\s+/).includes(v);
        });
    });
    const up = (n: Node, k: number): boolean => {
      if (k < 0) return true;
      const f = tests[k];
      if (f === null) {
        const g = tests[k - 1] as (n: Node) => boolean;
        return !!n.parent && g(n.parent) && up(n.parent, k - 2);
      }
      for (let p = n.parent; p; p = p.parent) if (f(p) && up(p, k - 1)) return true;
      return false;
    };
    const last = tests[tests.length - 1] as (n: Node) => boolean;
    for (const n of root.walk()) if (n !== root && last(n) && up(n, tests.length - 2)) out.add(n);
  }
  return [...out];
}
class Tag {
  constructor(readonly $n: Node) {}
  get name(): string {
    return this.$n.name;
  }
  get attrs(): unknown {
    return Object.fromEntries(Array.from(this.$n.attrs, ([k, v]) => [k, k === 'class' ? classes(this.$n) : v]));
  }
  get parent(): unknown {
    const p = this.$n.parent;
    return p ? tagOf(p) : null;
  }
  get children(): unknown {
    return this.contents;
  }
  get contents(): unknown[] {
    return this.$n.kids.map((k) => (typeof k === 'string' ? k : tagOf(k)));
  }
  get text(): string {
    return this.get_text();
  }
  get string(): string | null {
    const k = this.$n.kids;
    return k.length !== 1 ? null : typeof k[0] === 'string' ? k[0] : tagOf(k[0]).string;
  }
  get strings(): unknown[] {
    return [...this.shown()];
  }
  get stripped_strings(): unknown[] {
    return [...this.shown()].map(pyStrip).filter(Boolean);
  }
  /** Text as `get_text` sees it: scripts and styles count only inside themselves. */
  private *shown(n: Node = this.$n): Generator<string> {
    for (const k of n.kids)
      if (typeof k === 'string') yield k;
      else if (!RAW.has(k.name) && k.name !== 'template') yield* this.shown(k);
  }
  get_text(...a: unknown[]): string {
    const k = takeKw(a);
    const [sep = '', strip = false] = bind('separator,strip', a, k) as [string?, boolean?];
    return (t(strip) ? (this.stripped_strings as string[]) : [...this.shown()]).join(sep);
  }
  get(k: unknown, d: unknown = null): unknown {
    return k === 'class' && this.$n.attrs.has('class') ? classes(this.$n) : (this.$n.attrs.get(k as string) ?? d);
  }
  has_attr(k: unknown): boolean {
    return this.$n.attrs.has(k as string);
  }
  __getitem__(k: unknown): unknown {
    if (!this.has_attr(k)) throw new KeyError(k);
    return this.get(k);
  }
  __contains__(x: unknown): boolean {
    return this.contents.includes(x);
  }
  private all(a: unknown[], from: (deep: boolean) => Iterable<Node>, most = Infinity): Tag[] {
    const f = filter(a);
    const out: Tag[] = [];
    for (const n of from(f.deep)) {
      if (n.name === '#document' || !f.ok(n)) continue;
      out.push(tagOf(n));
      if (out.length >= Math.min(most, f.limit || Infinity)) break;
    }
    return out;
  }
  find_all(...a: unknown[]): unknown[] {
    return this.all(a, (deep) => (deep ? [...this.$n.walk()].slice(1) : this.$n.els));
  }
  find(...a: unknown[]): unknown {
    return this.all(a, (deep) => (deep ? [...this.$n.walk()].slice(1) : this.$n.els), 1)[0] ?? null;
  }
  private before(): Node[] {
    const out: Node[] = [];
    for (const x of this.$n.root().walk()) {
      if (x === this.$n) break;
      out.push(x);
    }
    return out.reverse();
  }
  private after(): Node[] {
    const all = [...this.$n.root().walk()];
    return all.slice(all.indexOf(this.$n) + 1);
  }
  private ups(): Node[] {
    const out: Node[] = [];
    for (let p = this.$n.parent; p; p = p.parent) out.push(p);
    return out;
  }
  find_previous(...a: unknown[]): unknown {
    return this.all(a, () => this.before(), 1)[0] ?? null;
  }
  find_next(...a: unknown[]): unknown {
    return this.all(a, () => this.after(), 1)[0] ?? null;
  }
  find_parent(...a: unknown[]): unknown {
    return this.all(a, () => this.ups(), 1)[0] ?? null;
  }
  find_next_sibling(...a: unknown[]): unknown {
    const s = this.$n.parent?.els ?? [];
    return this.all(a, () => s.slice(s.indexOf(this.$n) + 1), 1)[0] ?? null;
  }
  find_previous_sibling(...a: unknown[]): unknown {
    const s = this.$n.parent?.els ?? [];
    return this.all(a, () => s.slice(0, s.indexOf(this.$n)).reverse(), 1)[0] ?? null;
  }
  extract(): unknown {
    this.$n.cut();
    return this;
  }
  decompose(): null {
    this.$n.cut();
    return null;
  }
  select(css: unknown): unknown[] {
    return select(this.$n, css as string).map(tagOf);
  }
  select_one(css: unknown): unknown {
    return this.select(css)[0] ?? null;
  }
  __iter__(): unknown {
    return this.contents;
  }
  __len__(): number {
    return this.$n.kids.length;
  }
  __bool__(): boolean {
    return true;
  }
  __eq__(o: unknown): boolean {
    return this === o;
  }
  __repr__(): string {
    return `<${this.name}>`;
  }
}
class ParserRejectedMarkup extends PyException {}
export const bs4 = { BeautifulSoup: (s: unknown, ..._a: unknown[]): unknown => tagOf(parseHtml(decodeDoc(s))), Tag, ParserRejectedMarkup };
