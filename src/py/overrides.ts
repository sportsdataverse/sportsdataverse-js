/**
 * Functions written by hand where the Python one is written in pandas, by `<module>_<function>`;
 * `tools/transpile/modules.json` lists them under `override`.
 */
import { _cast_ids_int64 } from './_codegen_runtime.js';
import { _normalize_rows } from './_parser_common.js';
import { Session, space } from './http.js';
import { contextlib } from './lib.js';
import { type DataFrame } from './polars.js';
import * as re from './re.js';

const CONTENT_TEXT_ID = re.compile('^now_id$|(^|_)code$');
const CONTENT_ID = re.compile('(^|_)(id|code)$');
/** One row per headline: `_normalize_rows`, then the ids that are numbers as whole numbers. */
export function providers_espn_content_espn_content_parsers__to_frame(rows: unknown): unknown {
  const df = _normalize_rows(rows, CONTENT_TEXT_ID) as DataFrame;
  return _cast_ids_int64(df, (df.columns as string[]).filter((c) => CONTENT_ID.search(c) && !CONTENT_TEXT_ID.search(c)));
}

/** The European hockey spacing (one second between two requests to a host) is kept where a request is sent. */
export class hockey_euro_hockey_runtime_PoliteSession extends Session {
  constructor() {
    super();
    this.$interval = 1;
  }
}
export function hockey_euro_hockey_runtime__polite_wait(url: unknown, interval: unknown = 1): null {
  space(url, interval);
  return null;
}
export function hockey_euro_hockey_runtime__polite(url: unknown, interval: unknown = 1): unknown {
  space(url, interval);
  return contextlib.nullcontext();
}
