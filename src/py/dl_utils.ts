/** sportsdataverse-py's `dl_utils`: the name rule, and the one download function on this package's transport. */
import { set_ } from './core.js';
import { RETRYABLE, SHARED_SESSION } from './http.js';

export { download } from './http.js';

export const _RETRYABLE_STATUS: unknown = set_(RETRYABLE);
/** `gameId` and `GameID` to `game_id`, as Python's `underscore` does it. */
export function underscore(word: unknown): string {
  return (word as string)
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z\p{Nd}])([A-Z])/gu, '$1_$2')
    .replace(/-/g, '_')
    .toLowerCase();
}

export const _MAX_RETRY_AFTER = 120;
export const _SHARED_SESSION: unknown = SHARED_SESSION;
/** Seconds in a `Retry-After` (a count or a date), or null when it is neither. */
export function _parse_retry_after(v: unknown): number | null {
  const s = v as string;
  const n = s.trim() === '' ? NaN : Number(s);
  if (!Number.isNaN(n)) return Math.max(0, n);
  const at = Date.parse(s);
  return Number.isNaN(at) ? null : Math.max(0, (at - Date.now()) / 1e3);
}
