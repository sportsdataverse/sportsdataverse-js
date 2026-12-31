/**
 * How synchronous Python fetch code runs here. The generated code calls `download()` and sessions as
 * Python does, and gets its answer at once; the request itself is asynchronous. So {@link drive} runs
 * the code until it needs an answer that has not arrived, sends that request, and runs the code again
 * from the start with the answers so far, until it returns. Nothing is sent twice: an answer is found
 * again by its request (and its turn, when the same request is made more than once).
 *
 * The code is paused by throwing {@link Pause}, which no Python `except` matches; while paused, the
 * generated `finally` blocks and `with` exits are skipped, so no state changes on the way out.
 */
import { _userLimits, registerFamilyDefaults, resolveFamily } from '../core/config.js';
import { _timer, retryDelayMs } from '../core/request.js';
import { SdvError, redactSecrets, safeCause } from '../core/errors.js';
import { type TransportRequest, type TransportResponse, createImpersonatingTransport, mergeHeaders } from '../core/transport.js';
import { Kw, NotImplementedError, OSError, PyDict, PyException, ValueError, b_int, bind, entries, heldLocks, in_, isDict, library, list, m, named, pyClass, setPaused, str, t, takeKw } from './core.js';
import { NoDataError, _redact_secrets } from './errors.js';
import { json as pyJson, urllib_parse } from './lib.js';

// ---------------------------------------------------------------- responses

export class RequestException extends OSError {}
export class RequestsConnectionError extends RequestException {}
export class Timeout extends RequestException {}
named(RequestsConnectionError, 'ConnectionError');
/** Headers found whatever their case. */
export class Headers {
  private readonly m = new Map<string, [string, string]>();
  constructor(h: Record<string, unknown> = {}) {
    for (const [k, v] of Object.entries(h)) if (v !== undefined && v !== null) this.m.set(k.toLowerCase(), [k, Array.isArray(v) ? v.join(', ') : String(v)]);
  }
  get(k: unknown, d: unknown = null): unknown {
    return this.m.get((k as string).toLowerCase())?.[1] ?? d;
  }
  __getitem__(k: unknown): unknown {
    return this.get(k, '');
  }
  __contains__(k: unknown): boolean {
    return this.m.has((k as string).toLowerCase());
  }
  items(): unknown[] {
    return [...this.m.values()];
  }
}
export class Response {
  readonly headers: Headers;
  encoding: string | null;
  constructor(
    readonly status_code: number,
    headers: Record<string, unknown>,
    readonly content: Uint8Array,
    readonly url: string,
  ) {
    this.headers = new Headers(headers);
    const type = String(this.headers.get('content-type', ''));
    this.encoding = /charset=["']?([\w-]+)/i.exec(type)?.[1] ?? (/^text\//i.test(type) ? 'ISO-8859-1' : /json/i.test(type) ? 'utf-8' : null);
  }
  #text?: [encoding: string, text: string];
  get text(): string {
    const e = this.encoding ?? 'utf-8';
    if (this.#text?.[0] !== e) this.#text = [e, this.#decode(e)];
    return this.#text[1];
  }
  #decode(e: string): string {
    if (/^iso-8859-1$/i.test(e)) return latin1(this.content);
    try {
      return new TextDecoder(e, { ignoreBOM: true }).decode(this.content);
    } catch {
      return new TextDecoder('utf-8', { ignoreBOM: true }).decode(this.content);
    }
  }
  json(): unknown {
    return pyJson.loads(new TextDecoder().decode(this.content));
  }
  get ok(): boolean {
    return this.status_code < 400;
  }
  get is_redirect(): boolean {
    return [301, 302, 303, 307, 308].includes(this.status_code) && this.headers.__contains__('location');
  }
}
const latin1 = (b: Uint8Array): string => {
  if (typeof Buffer !== 'undefined') return Buffer.from(b.buffer, b.byteOffset, b.byteLength).toString('latin1');
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
};

// ---------------------------------------------------------------- the driver

/** A session's cookies by the domain they were set for. */
type Jar = Map<string, Map<string, [value: string, secure: boolean]>>;
// ponytail: a cookie's Path is not looked at; no source sets one that matters
function keepCookies(jar: Jar, url: string, set: string): void {
  for (const line of set.split('\n')) {
    const [pair, ...more] = line.split(';').map((x) => x.trim());
    const at = Object.fromEntries(more.map((x) => [x.split('=')[0].toLowerCase(), x.slice(x.indexOf('=') + 1)]));
    const host = new URL(url).hostname.toLowerCase();
    const domain = (at.domain || host).replace(/^\./, '').toLowerCase();
    const eq = pair.indexOf('=');
    // a site sets cookies for itself and the domain it is in, not for others or a whole top level
    if (eq < 1 || (domain !== host && !(domain.includes('.') && host.endsWith(`.${domain}`)))) continue;
    if (!jar.has(domain)) jar.set(domain, new Map());
    if (at['max-age'] !== undefined ? Number(at['max-age']) <= 0 : Date.parse(at.expires ?? '') < Date.now()) jar.get(domain)?.delete(pair.slice(0, eq));
    else jar.get(domain)?.set(pair.slice(0, eq), [pair.slice(eq + 1), 'secure' in at]);
  }
}
function cookieHeader(jar: Jar, url: string): Record<string, string> {
  const { hostname: host, protocol } = new URL(url);
  const mine = [...jar].filter(([d]) => host === d || host.endsWith(`.${d}`)).flatMap(([, c]) => [...c].filter(([, [, secure]]) => !secure || protocol === 'https:').map(([k, [v]]) => `${k}=${v}`));
  return mine.length ? { Cookie: mine.join('; ') } : {};
}

export interface Send {
  method: string;
  url: string;
  query: Record<string, unknown>;
  headers: Record<string, string>;
  body?: unknown;
  /** Attempts in all, and the statuses asked again. */
  attempts: number;
  retry: unknown;
  timeoutMs?: number;
  /** Seconds between two sends to one clock (a host, or a name several hosts share). */
  interval: number;
  clock: string;
  redirect: 'follow' | 'manual';
  /** The cookies of the session that sends it, which gets those of the answer whenever it reads that (again). */
  jar: Jar | null;
}
type Answer = { ok: Response; cookies: [url: string, set: string][] } | { error: Error };
interface Run {
  family: string;
  /** The most often one request is sent, when the user set `retries`. */
  most: number;
  answers: Map<string, Answer[]>;
  /** Every request sent so far, in order, and how far this run has read them. */
  trace: string[];
  read: number;
  used: Map<string, number>;
  /** Seconds the code asked to wait before its next request. */
  wait: number;
  started: number;
}
class Pause {
  constructor(
    readonly key: string,
    readonly send: Send,
    /** The lock the request is sent under. */
    readonly lock: object | undefined = heldLocks[0],
  ) {}
}
let run: Run | null = null;

/** The answer to one request, or a pause until it is there. */
function ask(send: Send): Response {
  if (!run) throw new NotImplementedError('a request outside a getter call');
  const key = JSON.stringify([send.method, send.url, send.query, send.headers, send.body instanceof Uint8Array ? [...send.body] : (send.body ?? null)]);
  // What an earlier run stored (a session, a token) is there from the start of this one, so it skips the requests that
  // got it: those answers are read, and the same request made again is a new one.
  const next = run.trace.indexOf(key, run.read);
  if (next >= 0) {
    for (const k of run.trace.slice(run.read, next)) run.used.set(k, (run.used.get(k) ?? 0) + 1);
    run.read = next + 1;
  }
  const n = run.used.get(key) ?? 0;
  const all = run.answers.get(key);
  const got = all?.[n] ?? (all && all.length >= run.most ? all.at(-1) : undefined);
  if (!got) {
    setPaused(true);
    throw new Pause(key, send);
  }
  run.used.set(key, n + 1);
  run.wait = 0;
  if ('error' in got) throw got.error;
  if (send.jar) for (const [url, set] of got.cookies) keepCookies(send.jar, url, set);
  return got.ok;
}
const slots = new Map<string, number>();
/** Forget when each host was last asked (tests). */
export const resetWaits = (): void => slots.clear();
async function turn(clock: string, interval: number): Promise<void> {
  if (!(interval > 0)) return;
  const now = performance.now() / 1e3;
  const at = Math.max(now, (slots.get(clock) ?? -Infinity) + interval);
  slots.set(clock, at);
  if (at > now) await _timer.sleep((at - now) * 1e3);
}
/** Translated code names Python's package in a User-Agent; this one says what it is. */
const named_ = (h: Record<string, string>, own: string): Record<string, string> => mergeHeaders({ 'User-Agent': own }, Object.fromEntries(Object.entries(h).filter(([k, v]) => k.toLowerCase() !== 'user-agent' || !v.includes('sportsdataverse-py'))));
/** Same site, or the same host moving from http to https. */
const sameSite = (from: string, to: string): boolean => {
  const [a, b] = [new URL(from), new URL(to)];
  return a.origin === b.origin || (a.hostname === b.hostname && a.protocol === 'http:' && b.protocol === 'https:');
};
const site = (url: string): string => new URL(url).hostname.split('.').slice(-2).join('.');
async function perform(family: string, s: Send, { headers: given = {}, home = s.url }: Sent): Promise<Answer> {
  const own = site(s.url) === site(home);
  // some families read a second provider: what identifies the caller is for the first alone
  const extra = own ? given : Object.fromEntries(Object.entries(given).filter(([k]) => !/^(authorization|cookie)$/i.test(k)));
  const cfg = resolveFamily(family);
  const limits = _userLimits();
  // code that asks once retries by itself, or means not to
  const sends = s.attempts > 1 && limits.retries !== undefined ? limits.retries + 1 : Math.min(s.attempts, cfg.retries + 1);
  const attempts = Math.min(sends, 5); // for a status, as everywhere in this package; a dead connection has them all
  const cookies: [string, string][] = [];
  for (let i = 0; ; i++) {
    await turn(s.clock, s.interval);
    try {
      const req: TransportRequest = {
        method: s.method as 'GET',
        url: s.url,
        query: s.query,
        headers: mergeHeaders(named_(s.headers, cfg.userAgent), extra),
        timeoutMs: limits.timeoutMs ?? s.timeoutMs ?? cfg.timeoutMs,
        responseType: 'arraybuffer',
        ...(s.body === undefined ? {} : { body: s.body }),
        ...(s.redirect === 'manual' ? { redirect: 'manual' as const } : {}),
      };
      const ctx = { family, transport: cfg.transport };
      let r = await followed(async (q) => cfg.transport(cfg.auth && own && sameSite(s.url, q.url) ? await cfg.auth.apply(q, ctx) : q), req, s.jar, cookies);
      if (r.status === 401 && cfg.auth?.refresh) {
        await cfg.auth.refresh({ ...ctx, request: req });
        r = await cfg.transport(await cfg.auth.apply(req, ctx));
      }
      if (i < attempts - 1 && in_(r.status, s.retry)) {
        await _timer.sleep(retryDelayMs(i, r.headers['retry-after']));
        continue;
      }
      return { ok: new Response(r.status, r.headers, bytes(r.data), r.url || s.url), cookies };
    } catch (e) {
      if (e instanceof SdvError) return { error: e };
      if (i < sends - 1) {
        await _timer.sleep(retryDelayMs(i));
        continue;
      }
      const err = new RequestsConnectionError(redactSecrets(e instanceof Error ? e.message : String(e)));
      err.__cause__ = safeCause(e);
      return { error: err };
    }
  }
}
const MOVED = [301, 302, 303, 307, 308];
/** Send with the session's cookies; a redirect is followed here, because the cookies it sets belong to the next request. */
async function followed(send: (r: TransportRequest) => Promise<TransportResponse>, req: TransportRequest, own: Jar | null, got: [string, string][]): Promise<TransportResponse> {
  if (!own) return send(req);
  const jar: Jar = new Map(Array.from(own, ([d, c]) => [d, new Map(c)]));
  for (const [url, set] of got) keepCookies(jar, url, set); // an earlier attempt's
  let q = req;
  for (let hops = 0; ; hops++) {
    const r = await send({ ...q, redirect: 'manual', headers: { ...cookieHeader(jar, q.url), ...q.headers } });
    const set = r.headers['set-cookie'];
    if (set) {
      got.push([q.url, set]);
      keepCookies(jar, q.url, set);
    }
    const to = r.headers.location;
    if (req.redirect === 'manual' || !to || !MOVED.includes(r.status) || hops === 30) return r;
    const get = r.status === 303 || (r.status < 303 && q.method === 'POST');
    const url = new URL(to, q.url);
    // another host is not shown who asks
    const drop = [...(sameSite(q.url, url.href) ? [] : ['authorization', 'cookie']), ...(get ? ['content-type'] : [])];
    const headers = Object.fromEntries(Object.entries(q.headers ?? {}).filter(([k]) => !drop.includes(k.toLowerCase())));
    q = { ...q, url: url.href, query: {}, headers, ...(get ? { method: 'GET', body: undefined } : {}) };
  }
}
/** A transport may hand the body over as bytes, text or (a stand-in in a test) parsed JSON. */
function bytes(d: unknown): Uint8Array {
  if (d instanceof Uint8Array) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
  if (d instanceof ArrayBuffer) return new Uint8Array(d);
  if (d === null || d === undefined) return new Uint8Array();
  return new TextEncoder().encode(typeof d === 'string' ? d : JSON.stringify(d));
}
/** Where a Python error came from: the last answer before it. */
export const at = new WeakMap<object, { url: string; status: number }>();
/** Who is sending under each lock: settled when that call has read its answer (and noted when). */
const turns = new Map<object, Promise<void>>();
export interface Sent {
  /** What the caller passed as `headers`: on every request of the call. */
  headers?: Record<string, string>;
  /** The family's own address. */
  home?: string;
  /** Filled with each request, for whoever wants to know what was asked. */
  log?: Send[];
}
/** Run one getter call to its end. */
export async function drive(family: string, call: () => unknown, sent: Sent = {}): Promise<unknown> {
  let free = (): void => undefined;
  const answers = new Map<string, Answer[]>();
  let last: { url: string; status: number } | null = null;
  const trace: string[] = [];
  const most = (_userLimits().retries ?? Infinity) + 1;
  for (;;) {
    let pause: Pause;
    heldLocks.length = 0;
    const me: Run = (run = { family, most, answers, trace, read: 0, used: new Map(), wait: 0, started: performance.now() / 1e3 });
    try {
      return call();
    } catch (e) {
      if (!(e instanceof Pause)) {
        // Python's errors carry a text only: where it came from is added for whoever reads `status` and `url`
        if (last && e instanceof SdvError && !(e as { url?: string }).url) Object.assign(e, last);
        else if (last && e instanceof PyException) at.set(e, last);
        throw e;
      }
      pause = e;
    } finally {
      run = null;
      setPaused(false);
      free();
    }
    if (pause.lock) {
      const before = turns.get(pause.lock);
      if (before) {
        await before;
        continue; // from the start: how long to wait depends on when the one before was answered
      }
      const { lock } = pause;
      turns.set(lock, new Promise((done) => (free = () => {
        turns.delete(lock);
        free = () => undefined;
        done();
      })));
    }
    try {
      if (me.wait > 0) await _timer.sleep(me.wait * 1e3);
      const a = answers.get(pause.key) ?? [];
      answers.set(pause.key, a);
      const got = await perform(family, pause.send, sent);
      sent.log?.push(pause.send);
      a.push(got);
      trace.push(pause.key);
      last = 'ok' in got ? { url: _redact_secrets(got.ok.url.split('?')[0]) as string, status: got.ok.status_code } : null;
    } catch (e) {
      free(); // nothing runs again to do it
      throw e;
    }
  }
}
/** Python's `time.sleep`, taken before the next request that is really sent. */
export function sleep(s: unknown): null {
  if (run) run.wait += Number(s);
  return null;
}
export const monotonic = (): number => performance.now() / 1e3 + (run?.wait ?? 0);

// ---------------------------------------------------------------- requests

const plainText = (v: unknown): unknown => (typeof v === 'boolean' || typeof v === 'number' ? str(v) : v);
/** Query values as `requests` writes them: null dropped, a list repeated. */
export function query(p: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (p === null || p === undefined) return out;
  for (const [k, v] of isDict(p) ? entries(p) : (list(p) as [unknown, unknown][])) {
    if (v === null) continue;
    const x = v !== null && typeof v === 'object' ? list(v).map(plainText) : plainText(v);
    const n = str(k);
    out[n] = n in out ? [out[n], x].flat() : x;
  }
  return out;
}
const heads = (...hs: unknown[]): Record<string, string> => {
  const out = new Map<string, [string, string]>();
  for (const h of hs)
    if (h !== null && h !== undefined)
      for (const [k, v] of h instanceof Headers ? (h.items() as [string, string][]) : entries(h)) {
        if (v === null) out.delete((k as string).toLowerCase());
        else out.set((k as string).toLowerCase(), [k as string, str(v)]);
      }
  return Object.fromEntries(out.values());
};
function payload(data: unknown, json: unknown, h: Record<string, string>): unknown {
  const has = Object.keys(h).some((k) => k.toLowerCase() === 'content-type');
  if (json !== null && json !== undefined) {
    if (!has) h['Content-Type'] = 'application/json';
    return pyJson.dumps(json);
  }
  if (data === null || data === undefined) return undefined;
  if (typeof data === 'string' || data instanceof Uint8Array) return data;
  if (!has) h['Content-Type'] = 'application/x-www-form-urlencoded';
  return urllib_parse.urlencode(data, new Kw({ doseq: true }));
}
/** `requests.Session`: default headers, and (for the polite ones) a wait between requests to one host. */
export class Session {
  [name: string]: unknown;
  headers: unknown = new PyDict();
  /** Seconds between two sends, and the clock they share (`null`: each host its own). */
  $interval = 0;
  $clock: string | null = null;
  $redirect: 'follow' | 'manual' = 'follow';
  $attempts = 1;
  $retry: unknown = [];
  $jar: Jar | null = new Map();
  readonly cookies = library({
    /** The one policy the translated code sets: keep no cookies. */
    set_policy: (): null => (this.$jar = null),
    clear: (): null => {
      this.$jar?.clear();
      return null;
    },
  });
  mount(): null {
    return null;
  }
  request(method: unknown, url: unknown, ...a: unknown[]): unknown {
    const k = takeKw(a) ?? {};
    const headers = heads(this.headers, k.headers);
    const body = payload(k.data ?? a[1], k.json, headers);
    const u = str(url);
    const redirect = k.allow_redirects === undefined || t(k.allow_redirects) ? this.$redirect : 'manual';
    return ask({ method: str(method).toUpperCase(), url: u, query: query(k.params ?? a[0]), headers, body, attempts: this.$attempts, retry: this.$retry, timeoutMs: ms(k.timeout), interval: Math.max(this.$interval, spaced.get(new URL(u).host) ?? 0), clock: this.$clock ?? new URL(u).host, redirect, jar: this.$jar });
  }
  get(url: unknown, ...a: unknown[]): unknown {
    const k = takeKw(a) ?? {};
    return m(this, 'request', 'GET', url, new Kw({ ...(a[0] === undefined ? {} : { params: a[0] }), ...k }));
  }
  post(url: unknown, ...a: unknown[]): unknown {
    const k = takeKw(a) ?? {};
    return m(this, 'request', 'POST', url, new Kw({ ...(a[0] === undefined ? {} : { data: a[0] }), ...(a[1] === undefined ? {} : { json: a[1] }), ...k }));
  }
  close(): null {
    return null;
  }
}
const ms = (x: unknown): number | undefined => {
  if (Array.isArray(x)) x = x[x.length - 1];
  return typeof x === 'number' ? x * 1e3 : undefined;
};
/** `requests.Session` as generated code uses it: called without `new`, or extended. */
export const SessionClass = pyClass(Session, 'Session') as unknown as typeof Session & (() => Session);
const plain = new Session();
export const SHARED_SESSION: unknown = plain;
const spaced = new Map<string, number>();
/** Keep `seconds` between two requests to the host of `url`, whatever sends them. */
export function space(url: unknown, seconds: unknown): void {
  const host = urllib_parse.urlsplit(url).netloc;
  if (host) spaced.set(host, Number(seconds));
}
/** `curl_cffi`: one request; whether it looks like a browser is the family's transport's choice. */
export const curl_cffi = {
  get: (url: unknown, ...a: unknown[]): unknown => plain.get(url, ...a),
  post: (url: unknown, ...a: unknown[]): unknown => plain.post(url, ...a),
  request: (method: unknown, url: unknown, ...a: unknown[]): unknown => plain.request(method, url, ...a),
  Session: SessionClass as unknown as (..._a: unknown[]) => unknown,
  CurlOpt: { RESOLVE: 'RESOLVE' },
};
// khl.ru answers 403 to a client whose TLS handshake is not a browser's, or whose User-Agent does not fit it.
const chrome = createImpersonatingTransport();
registerFamilyDefaults('khl_rest', { transport: (r) => chrome({ ...r, headers: Object.fromEntries(Object.entries(r.headers ?? {}).filter(([k]) => k !== 'User-Agent')) }) });
export const RETRYABLE = [403, 408, 429, 500, 502, 503, 504];
/** A 404, or ESPN's 200 whose body says 404, is "nothing here" from every `download`. */
function noData(resp: unknown): unknown {
  const r = resp as Response;
  let code = r.status_code;
  if (code !== 404 && r.content.length <= 4096 && r.content[0] === 123) {
    try {
      const body = r.json();
      if (isDict(body) && m(body, 'get', 'code') === 404) code = 404;
    } catch {
      // not JSON: the caller reads it
    }
  }
  if (code === 404) throw new NoDataError([`No data found for ${r.url.split('?')[0]}`]);
  return resp;
}
/** sportsdataverse-py's `download`: one URL, its retries, and the response whatever its status. */
export function download(...a: unknown[]): unknown {
  const [url, params = null, headers = null, , timeout, num_retries, session = null, , , retry = RETRYABLE, data = null, json_body = null] = bind(
    'url,params,headers,proxy,timeout,num_retries,session,logger,cache_ttl,retry_statuses,data,json_body',
    a,
    takeKw(a),
  );
  const s = (session ?? plain) as Session;
  const n = b_int.$test(num_retries) ? Number(num_retries) + 1 : 4;
  const k: Record<string, unknown> = { params, headers };
  if (data !== null) k.data = data;
  if (json_body !== null) k.json = json_body;
  if (typeof timeout === 'number' || Array.isArray(timeout)) k.timeout = timeout;
  const was = [s.$attempts, s.$retry] as const;
  s.$attempts = n;
  s.$retry = retry;
  try {
    return noData(m(s, 'request', data !== null || json_body !== null ? 'POST' : 'GET', url, new Kw(k)));
  } finally {
    [s.$attempts, s.$retry] = was;
  }
}
export class InvalidProxyURL extends ValueError {}
