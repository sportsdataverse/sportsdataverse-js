/** sportsdataverse-py's `errors` module as the generated code calls it, on this package's own error classes. */
import { AssetFetchError as CoreAssetFetchError, NoDataError as CoreNoDataError, SdvError } from '../core/errors.js';
import { type Fn, PyTuple, UserWarning, funcName, isDict, len, m, named, sig, sigOf, str } from './core.js';

/** Generated code passes Python's `*args` as one array. */
const text = (args: unknown[]): string => (args.length === 1 && Array.isArray(args[0]) ? text(args[0]) : args.length ? str(args[0]) : '');
/** Python's `NoDataError`: also what `except NoDataError` catches when this package's own transport raised it. */
export class NoDataError extends CoreNoDataError {
  constructor(...args: unknown[]) {
    super(_redact_secrets(text(args)) as string, { url: '' });
    this.name = new.target.name;
  }
  static [Symbol.hasInstance](e: unknown): boolean {
    return this === NoDataError ? Function.prototype[Symbol.hasInstance].call(CoreNoDataError, e) : Function.prototype[Symbol.hasInstance].call(this, e);
  }
}
named(NoDataError, 'NoDataError');
export { NoDataError as NoESPNDataError };
export class AssetFetchError extends CoreAssetFetchError {
  constructor(...args: unknown[]) {
    super(_redact_secrets(text(args)) as string, { url: '' });
    this.name = new.target.name;
  }
  static [Symbol.hasInstance](e: unknown): boolean {
    return this === AssetFetchError ? Function.prototype[Symbol.hasInstance].call(CoreAssetFetchError, e) : Function.prototype[Symbol.hasInstance].call(this, e);
  }
}
named(AssetFetchError, 'AssetFetchError');
export { SdvError as SportsDataverseError };
export class SchemaDriftWarning extends UserWarning {}
export class EmptyResponseWarning extends UserWarning {}

/** The status of an exact `{code, message}` error body, else null. */
export function _error_envelope_code(body: unknown): number | null {
  if (!isDict(body) || len(body) !== 2) return null;
  const code = m(body, 'get', 'code');
  return m(body, 'get', 'message', body) !== body && typeof code === 'number' && Number.isInteger(code) && code >= 400 && code <= 599 ? code : null;
}
function _normalize_payload(parse: unknown, fix: (x: unknown) => unknown): unknown {
  const f: Fn = (...a) => (parse as Fn)(a.length ? fix(a[0]) : undefined, ...a.slice(1));
  const s = sigOf(parse);
  return named(s === undefined ? f : sig(f, s), funcName(parse));
}
const empty = (x: unknown): boolean => isDict(x) && len(x) === 0;
export function _data_body(payload: unknown): unknown {
  if (_error_envelope_code(payload) !== null) return {};
  return Array.isArray(payload) && !(payload instanceof PyTuple) ? payload.filter((r) => !empty(r)) : payload;
}
/** Zero rows, never a raise, on a body that is not data. */
export const _data_only = (parse: unknown): unknown => _normalize_payload(parse, _data_body);
export const _dict_only = (parse: unknown): unknown => _normalize_payload(parse, (x) => (isDict(x) ? x : {}));
/** TheSportsDB has its key in the path. */
export const _redact_secrets = (s: unknown): unknown => (typeof s === 'string' ? s.replace(/(\/api\/v[12]\/json\/)[^/\s?#"']+/g, '$1REDACTED') : s);
export const _redact_exception = (_e: unknown): void => undefined;
