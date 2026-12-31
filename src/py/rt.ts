/** What generated code (`src/generated/py/`) imports as `$`: Python's builtins, operators and library modules. */
export * from './core.js';
export * from './lib.js';
export { bs4, ElementTree, html_parser, lxml, lxml_etree, lxml_html } from './html.js';
export { pl } from './polars.js';
import * as dt from './datetime.js';
import * as regex from './re.js';

export const datetime = { date: dt.date, datetime: dt.datetime, time: dt.time, timedelta: dt.timedelta, timezone: dt.timezone, UTC: dt.UTC_ };
export const zoneinfo = { ZoneInfo: dt.ZoneInfo, ZoneInfoNotFoundError: dt.ZoneInfoNotFoundError };
export { regex as re };

import * as h from './http.js';
export const time = { time: (): number => Date.now() / 1e3, monotonic: h.monotonic, sleep: h.sleep };
export const requests = {
  Session: h.SessionClass, HTTPAdapter: (..._a: unknown[]): null => null, Response: h.Response, RequestException: h.RequestException, ConnectionError: h.RequestsConnectionError, ConnectTimeout: h.Timeout, Timeout: h.Timeout,
  exceptions: { RequestException: h.RequestException, ConnectionError: h.RequestsConnectionError, Timeout: h.Timeout, InvalidProxyURL: h.InvalidProxyURL },
};
export const curl_cffi = h.curl_cffi;
