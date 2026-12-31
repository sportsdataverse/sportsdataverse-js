/** sportsdataverse-py's `_deprecation`: one warning per retired name. */
import { DeprecationWarning, sig, str } from './core.js';
import { warnings } from './lib.js';

const said = new Set<unknown>();
export function warn_deprecated(name: unknown, replacement: unknown = null, _since: unknown = null, _removed: unknown = null, extra: unknown = null): void {
  if (said.has(name)) return;
  said.add(name);
  warnings.warn(`${str(name)} is deprecated${replacement ? `; use ${str(replacement)}` : ''}.${extra ? ` ${str(extra)}` : ''}`, DeprecationWarning);
}
sig(warn_deprecated, 'name,*,replacement,since,removed_in,extra,stacklevel');
