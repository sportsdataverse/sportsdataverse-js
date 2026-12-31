/**
 * sportsdataverse-py's `basketball/basketball_runtime`: sessions that leave time between two requests
 * to one host. Written by hand, because the waiting is done where the request is really sent (`http.ts`).
 * A proxy is this package's transport's business (`configure({ transport })`), so the ones Python reads from
 * its environment are not read here.
 */
import { type Fn, Kw, bind, kwargs, m, set_, sig, str, takeKw } from './core.js';
import { AssetFetchError } from './errors.js';
import { RETRYABLE, type Response, Session } from './http.js';
import { _get as sharedGet, _no_content_is_empty, _no_content_transport, _where } from './_codegen_runtime.js';

export const MIN_INTERVAL = 1;
export const RETRY_STATUSES: unknown = set_(RETRYABLE.filter((s) => s !== 403));
export const GLOBAL_PROXY_ENV = 'SDV_PY_PROXY';
/** The answer, unless it is a bot-check page whatever its status: a refusal, so nothing asks again. */
function refuseBotCheck(r: unknown): unknown {
  const resp = r as Response;
  const marked = str(m(resp.headers, 'get', 'cf-mitigated', '')).toLowerCase() === 'challenge';
  if (marked || new TextDecoder().decode(resp.content.subarray(0, 2048)).toLowerCase().includes('<title>just a moment'))
    throw new AssetFetchError([`${_where(resp.url)} refused the request: HTTP ${resp.status_code} with a bot-check page (not retried)`]);
  return r;
}
export class PoliteSession extends Session {
  constructor() {
    super();
    this.$interval = MIN_INTERVAL;
  }
  override request(method: unknown, url: unknown, ...a: unknown[]): unknown {
    return refuseBotCheck(super.request(method, url, ...a));
  }
}
/** A polite session with its own spacing; `clock` names a URL whose host's turn every request waits for. */
export class SpacedSession extends PoliteSession {
  constructor(...a: unknown[]) {
    super();
    const [interval, clock = null] = bind('interval,clock', a, takeKw(a));
    this.interval = interval;
    this.clock = clock;
    this.$interval = Number(interval);
    if (clock !== null) this.$clock = new URL(clock as string).host;
  }
}
/** Redirects are returned, never followed. */
export class NoRedirectSession extends PoliteSession {
  constructor() {
    super();
    this.$redirect = 'manual';
  }
}
export const SESSION: unknown = new PoliteSession();
export const NOREDIRECT_SESSION: unknown = new NoRedirectSession();
/** The wait is the session's own: a request sent through one of these sessions takes its turn. */
export const _polite_wait = (_url: unknown, _interval: unknown = MIN_INTERVAL): null => null;
export const _one_proxy = (getter: unknown): unknown => getter;
export const proxy_from_env = (..._a: unknown[]): null => null;
/** One GET with Chrome's TLS in Python; here the family's transport decides that (`impit`). */
export function _chrome_get(url: unknown, kw: unknown = {}): unknown {
  return (SESSION as { request: Fn }).request('GET', url, new Kw(kwargs(kw)));
}
sig(_chrome_get, 'url,**kwargs');
export function _fetch_json(url: unknown, params: unknown = null, _proxy_env: unknown = null, kw: unknown = {}): unknown {
  const k = { ...kwargs(kw) };
  delete k.proxy;
  return sharedGet(url, params, null, null, _no_content_transport(), { session: SESSION, retry_statuses: RETRY_STATUSES, ...k });
}
sig(_fetch_json, 'url,params,*,proxy_env,**kwargs');
export const _get = _no_content_is_empty(_fetch_json) as typeof _fetch_json;
export const _QUIET: unknown = null;
