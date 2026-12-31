// Parsers for NHL EDGE player/team-tracking payloads (`api-web.nhle.com/v1/edge/*`).
// Faithful port of `sportsdataverse/nhl/nhl_edge_parsers.py`. EDGE responses
// have no declared inner schema, so these parsers are DEFENSIVE by design: they
// walk a sequence of likely top-level keys, fall back to a single-row flatten,
// and return `[]` rather than throwing on empty input.
//
// Four primary shape families + three sub-frame parsers + one generic fallback:
//   - parse_edge_top10        — `*_top_10` leaderboards (list of rows)
//   - parse_edge_detail       — `*_detail` / `*_comparison` (single-row flatten)
//   - parse_edge_shot_location — `*_shot_location_*` heat-map grids (long form)
//   - parse_edge_zone_time    — `*_zone_time_*` possession-by-zone (long form)
//   - parse_edge_sog_details / parse_edge_sog_summary / parse_edge_hardest_shots
//     — sub-frame parsers for nested lists detail payloads stringify
//   - parse_edge_payload      — generic best-effort flatten (the fallback)

import { firstRow, isErrorEnvelope, normalize, normalizeRecords, objectRows } from "./_normalize.js";
import type { ParserRow } from "../core/types.js";

/** Is `v` a plain object (not null, not an array)? */
function isPlainObject(v: any): boolean {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

/** Is `v` a non-empty array? */
function isNonEmptyArray(v: any): v is any[] {
  return Array.isArray(v) && v.length > 0;
}

// ---------------------------------------------------------------------------
// Family 1 — leaderboards (`*_top_10`)
// ---------------------------------------------------------------------------

// Common top-level keys observed on EDGE leaderboard payloads, tried in order.
const TOP10_LIST_KEYS = [
  "top10",
  "leaderboard",
  "leaders",
  "players",
  "skaters",
  "goalies",
  "teams",
  "data",
  "items",
];

/**
 * Parse an EDGE leaderboard (`*_top_10`) response into a tidy frame. Tries a
 * sequence of likely top-level keys — the first that resolves to a list holding
 * a row is the row source; otherwise falls back to the first list-of-dicts found
 * anywhere in the payload. The live boards answer with the bare list of ranked
 * rows. Returns `[]` when nothing resolves.
 */
export function parse_edge_top10(raw: any): ParserRow[] {
  const payload = Array.isArray(raw) ? { items: raw } : raw;
  if (!isPlainObject(payload) || isErrorEnvelope(payload)) return [];
  // a placeholder-only list must not hide a populated leaderboard
  const key = TOP10_LIST_KEYS.find((k) => Array.isArray(payload[k]) && payload[k].some(carriesARow));
  const rows = key !== undefined ? payload[key] : Object.values(payload).find((v) => Array.isArray(v) && isPlainObject(firstRow(v)));
  return normalizeRecords(objectRows((rows ?? []).filter(carriesARow)) ?? []);
}

/** Neither null nor an empty object: a placeholder carries no row. */
function carriesARow(row: any): boolean {
  return row !== null && row !== undefined && !(isPlainObject(row) && Object.keys(row).length === 0);
}

// ---------------------------------------------------------------------------
// Family 2 — single-entity detail / comparison pages
// ---------------------------------------------------------------------------

/**
 * Parse an EDGE detail / comparison payload into a single-row frame. Flattens
 * the entire payload one level deep; list-valued attributes (season splits,
 * shot-location grids) stay as their string representation so the result
 * remains one row per detail call. Use `parse_edge_shot_location` /
 * `parse_edge_zone_time` to unroll the nested structures.
 */
export function parse_edge_detail(raw: any): ParserRow[] {
  if (!isPlainObject(raw) || Object.keys(raw).length === 0 || isErrorEnvelope(raw)) return [];
  return normalizeRecords([raw]);
}

// ---------------------------------------------------------------------------
// Family 3 — shot-location heat maps
// ---------------------------------------------------------------------------

/** Rows of the first of `keys` that holds any; none once a list has a row that is not an object. */
function firstRowList(raw: any, keys: string[]): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  for (const key of keys) {
    if (!isNonEmptyArray(raw[key])) continue;
    const rows = objectRows(raw[key]);
    if (!rows) return [];
    if (rows.length) return normalize(rows);
  }
  return [];
}

// Keys that host the per-zone heat-map grid, in priority order: most granular
// (17-cell) first, then the 4-12 row aggregates as a fallback.
const SHOT_LOCATION_KEYS = [
  "shotLocationDetails",
  "sogDetails",
  "shotLocationTotals",
  "shotLocationSummary",
  "sogSummary",
];

/**
 * Parse an EDGE shot-location heat map into long-form rows. Picks the most
 * granular zone list available (`shotLocationDetails` -> `sogDetails` ->
 * `shotLocationTotals` -> `shotLocationSummary` -> `sogSummary`); each zone
 * becomes one row. Falls back to a dict-of-sections shape (each section
 * carrying one of the zone keys), tagging each row with its `section`.
 */
export function parse_edge_shot_location(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];

  // Direct shape: one of SHOT_LOCATION_KEYS resolves to the zone list.
  for (const key of SHOT_LOCATION_KEYS) {
    if (!isNonEmptyArray(raw[key])) continue;
    const rows = objectRows(raw[key]);
    if (!rows) return [];
    if (rows.length) return normalize(rows);
  }

  // Nested shape: dict-of-sections, each containing one of SHOT_LOCATION_KEYS.
  const parts: Record<string, any>[] = [];
  for (const [section, contents] of Object.entries(raw)) {
    if (!isPlainObject(contents)) continue;
    for (const key of SHOT_LOCATION_KEYS) {
      const zones = (contents as Record<string, any>)[key];
      const rows = isNonEmptyArray(zones) ? objectRows(zones) : null;
      if (!rows?.length) continue;
      for (const zone of rows) parts.push({ section, ...zone });
      break;
    }
  }
  if (parts.length === 0) return [];
  return normalize(parts);
}

// ---------------------------------------------------------------------------
// Family 4 — zone-time / possession by zone
// ---------------------------------------------------------------------------

// Zone-time payloads contain one of these keys, tried in priority order:
// list-valued zoneTimeDetails (multi strength splits) first, then dict-valued
// zoneTimeDetails / zoneStarts (flatten to one row).
const ZONE_TIME_KEYS = [
  "zoneTimeDetails",
  "zoneTime",
  "zoneTimes",
  "zoneStarts",
  "zones",
  "byZone",
  "byStrength",
  "data",
];

/**
 * Parse an EDGE zone-time payload into long-form rows. Each zone / strength-
 * state row becomes one output row. Falls back to a single-row flatten
 * (`parse_edge_detail`) when no recognized zone key is found.
 */
export function parse_edge_zone_time(raw: any): ParserRow[] {
  if (!isPlainObject(raw) || isErrorEnvelope(raw)) return [];
  for (const key of ZONE_TIME_KEYS) {
    const candidate = raw[key];
    if (isNonEmptyArray(candidate)) {
      // Multi-row case: strength-state splits keyed by strengthCode.
      const rows = objectRows(candidate);
      if (rows?.length) return normalize(rows);
    }
    if (isPlainObject(candidate) && Object.keys(candidate).length > 0) {
      // Single-row case: flat metric dict.
      return normalize([candidate]);
    }
  }
  // No zone-shaped key found — fall back to a single-row flatten.
  return parse_edge_detail(raw);
}

// ---------------------------------------------------------------------------
// Family 5 — sub-frame parsers for detail-page nested lists
// ---------------------------------------------------------------------------

/**
 * Extract the 17-cell shots-on-goal heat-map grid from a detail payload. Looks
 * for `sogDetails` (skater/team detail) or `shotLocationDetails` (goalie /
 * `*-shot-location-detail`). One row per zone cell, else `[]`.
 */
export function parse_edge_sog_details(raw: any): ParserRow[] {
  return firstRowList(raw, ["sogDetails", "shotLocationDetails"]);
}

/**
 * Extract the 4-row shots-on-goal location aggregate from a detail payload.
 * Looks for `sogSummary` (skater/team detail), `shotLocationSummary` (goalie
 * detail), or `shotLocationTotals` (`*-shot-location-detail`). One row per
 * location code, else `[]`.
 */
export function parse_edge_sog_summary(raw: any): ParserRow[] {
  return firstRowList(raw, ["sogSummary", "shotLocationSummary", "shotLocationTotals"]);
}

/**
 * Extract the hardest-shots list from `skater-shot-speed-detail`. The endpoint
 * ships `hardestShots: list[10]` with per-shot metadata; returns those rows
 * tidied, else `[]`.
 */
export function parse_edge_hardest_shots(raw: any): ParserRow[] {
  return firstRowList(raw, ["hardestShots"]);
}

// ---------------------------------------------------------------------------
// Generic fallback
// ---------------------------------------------------------------------------

// The tables EDGE payloads are known to carry (sdv-py `_EDGE_TABLES`).
const EDGE_TABLES = new Set([
  "hardestShots",
  "topSkatingSpeeds",
  "savePctg5v5Last10",
  "savePctgLast10",
  "skatingDistanceLast10",
  "skatingDistanceDetails",
  "shotSpeedDetails",
  "shotLocationDetails",
  "shotLocationTotals",
  "shotLocationSummary",
  "sogDetails",
  "sogSummary",
  "zoneTimeDetails",
]);

/** The key of the payload's row list: known tables first, season metadata last, then the most object rows. */
function edgeTable(payload: Record<string, any>): string | null {
  let best: { key: string; priority: number; size: number } | null = null;
  for (const [key, rows] of Object.entries(payload)) {
    if (!Array.isArray(rows) || !isPlainObject(firstRow(rows))) continue;
    const priority = EDGE_TABLES.has(key) ? 2 : key === "seasonsWithEdgeStats" ? 0 : 1;
    const size = rows.filter(isPlainObject).length;
    // strictly greater: a tie keeps the payload's order
    if (!best || priority > best.priority || (priority === best.priority && size > best.size)) best = { key, priority, size };
  }
  return best && best.key;
}

/**
 * Generic best-effort flatten for any EDGE payload shape. Prefers the known EDGE
 * tables over unfamiliar lists and season metadata; within a group, the list with
 * the most object rows, ties in payload order. With no row list, flattens the
 * payload itself as a single row.
 */
export function parse_edge_payload(raw: any): ParserRow[] {
  if (!isPlainObject(raw) || isErrorEnvelope(raw)) return [];
  const key = edgeTable(raw);
  const rows = key === null ? null : objectRows(raw[key]);
  return rows ? normalize(rows) : parse_edge_detail(raw);
}
