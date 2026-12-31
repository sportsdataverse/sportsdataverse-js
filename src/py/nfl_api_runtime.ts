/** sportsdataverse-py's `nfl_api_runtime` for the team-trends routes: the token is the family's auth provider's. */
import { Kw, OSError, isExc, kwargs, sig, typeName } from './core.js';
import { _where } from './_codegen_runtime.js';
import { AssetFetchError } from './errors.js';
import { download } from './http.js';

export function _fetch(url: unknown, params: unknown = null, headers: unknown = null, kw: unknown = {}): unknown {
  try {
    return download(new Kw({ url, params, headers, ...kwargs(kw) }));
  } catch (e) {
    if (!isExc(e, OSError)) throw e;
    throw Object.assign(new AssetFetchError([`${_where(url)}: fetch failed after retries: ${typeName(e)}`]), { __cause__: e });
  }
}
sig(_fetch, 'url,params,headers,**kwargs');
