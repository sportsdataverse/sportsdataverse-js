/** sportsdataverse-py's `nfl_api_runtime` for the team-trends routes: the token is the family's auth provider's. */
import { Kw, kwargs, sig } from './core.js';
import { download } from './http.js';

export function _fetch(url: unknown, params: unknown = null, headers: unknown = null, kw: unknown = {}): unknown {
  return download(new Kw({ url, params, headers, ...kwargs(kw) }));
}
sig(_fetch, 'url,params,headers,**kwargs');
