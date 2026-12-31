/** sportsdataverse-py's `dl_utils`: the name rule, and the one download function on this package's transport. */
import { set_ } from './core.js';

import { RETRYABLE } from './http.js';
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
