// Yahoo Sports "shangrila" stats-graph API
// (graphite-secure.sports.yahoo.com/v1/query/shangrila) flat-API parsers: a
// port of sdv-py's `sportsdataverse/yahoo/yahoo_shangrila_parsers.py`
// (`parse_yahoo_shangrila` -> `parse_yahoo_list`, `parse_yahoo_shangrila_tables`
// -> `parse_yahoo_stats`), verified cell by cell against its output on the
// committed captures (test/parsers/parity.test.js). Same contract as
// src/parsers/cbs.ts / fox.ts / mlb.ts:
//
//   - return an array of flat row objects (the JS analogue of a polars frame);
//   - empty / malformed payloads return `[]` instead of throwing, so callers
//     can chain without null-checks;
//   - columns are `pandas.json_normalize(sep="_")`-flattened and snake_cased
//     exactly as sdv-py names them (`pyFrame`).
//
// Every shangrila body is the GraphQL envelope `{ data, extensions }`. The rows
// sit under one or more collections of `data`, sometimes behind single-key
// wrapper levels (`leagues: [{ leaders: [row, ...] }]`); `descend` walks those
// levels the way sdv-py's `_descend` does. sdv-py returns ONE frame per `data`
// collection for the multi-table queries (`statTypes` + `leagues`); a JS parser
// returns one frame, so `parse_yahoo_stats` returns the `leagues` frame (the
// leaders / team lines callers want) and `parse_yahoo_list` the first. The three
// tennis match queries have their own parser, `parse_yahoo_tennis_matches` (a port of
// `yahoo_tennis_parsers.py`): one row per match.

import { idColumnsToStrings } from "../core/int64.js";
import type { ParserRow } from "../core/types.js";
import { isPlainObject, underscore, uniqueColumnNames } from "./_normalize.js";

/**
 * Python's `str()` of a JSON number in a mixed (pandas object) column.
 * Booleans are never passed here: they stay native JS booleans even where pandas
 * would print "True" / "False" (a bool column with a null in it), the same
 * precedent as parse_on3_rdb / parse_cbs_standings; the parity harness exempts it.
 */
function pyStr(v: unknown): string {
  // ponytail: a float with no fraction prints "1.0" in Python, "1" here; JSON
  // can't tell 1 from 1.0 and no committed capture mixes such a float with text.
  return String(v);
}

/** sdv-py's column rule: non-word runs -> `_`, `underscore`, strip `_`. */
const pyName = (key: string): string =>
  underscore(key.replace(/[^\p{L}\p{N}_]+/gu, "_")).replace(/^_+|_+$/g, "");

/**
 * `pandas.json_normalize(record, sep="_")`: nested objects join their keys with
 * `_` (an empty object contributes nothing); lists and scalars are cells. Top-level
 * scalars come before the flattened objects, as pandas orders them.
 */
function flattenRecord(rec: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const nested: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) (isPlainObject(v) ? nested : out)[k] = v;
  const walk = (obj: Record<string, unknown>, prefix: string): void => {
    for (const [k, v] of Object.entries(obj)) {
      const key = `${prefix}_${k}`;
      if (isPlainObject(v)) walk(v, key);
      else out[key] = v;
    }
  };
  for (const [k, v] of Object.entries(nested)) walk(v as Record<string, unknown>, k);
  return out;
}

/**
 * sdv-py's `_rows_to_frame`: `json_normalize(sep="_")`, columns named by `pyName`
 * with `_2` / `_3` suffixes on collision, pandas' dtype inference (a column of
 * numbers, of strings or of booleans keeps its values; any other mix is an
 * object column whose list / object cells are JSON-encoded and whose numbers
 * are `str()`-ed — booleans stay native, see pyStr), then id columns (`isIdColumn`) of
 * integers as decimal strings. Rows come back rectangular (every column on every
 * row, `null` where the record had nothing). `[]` for no rows.
 * @internal shared with src/parsers/yahoo_scores.ts
 */
export function pyFrame(rows: unknown[]): ParserRow[] {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  if (!rows.some(isPlainObject)) {
    return rows.map((r) => ({ value: r === null || r === undefined ? null : pyStr(r) }));
  }
  const flat = rows.map((r) => (isPlainObject(r) ? flattenRecord(r) : { value: r }));
  // raw joined key -> py column name, in order of first appearance
  const keys = [...new Set(flat.flatMap((r) => Object.keys(r)))];
  const unique = uniqueColumnNames(keys.map(pyName));
  const names = new Map(keys.map((k, i) => [k, unique[i]]));
  const cols = [...new Set(names.values())];
  const out: Record<string, unknown>[] = flat.map((r) => {
    const o: Record<string, unknown> = {};
    for (const c of cols) o[c] = null;
    for (const [k, v] of Object.entries(r)) o[names.get(k) as string] = v === undefined ? null : v;
    return o;
  });
  for (const c of cols) {
    const vals = out.map((r) => r[c]).filter((v) => v !== null);
    const kinds = new Set(vals.map((v) => (typeof v === "object" ? "nested" : typeof v)));
    const native =
      kinds.size === 0 ||
      (kinds.size === 1 && (kinds.has("number") || kinds.has("string") || kinds.has("boolean")));
    if (native) continue;
    for (const r of out) {
      const v = r[c];
      if (v === null || typeof v === "string" || typeof v === "boolean") continue;
      r[c] = typeof v === "object" ? JSON.stringify(v) : pyStr(v);
    }
  }
  return idColumnsToStrings(out as ParserRow[]);
}

/**
 * sdv-py's `_descend`: walk down single-key wrapper levels to the row records.
 * A list whose elements are all the SAME single-key object (one league, or
 * several) descends into those values; an object with one collection-valued key
 * descends into it; any other object is one row; anything else is no rows.
 */
function descend(node: unknown): unknown[] {
  for (;;) {
    if (Array.isArray(node)) {
      const dicts = node.filter(isPlainObject);
      if (node.length && dicts.length === node.length && dicts.every((d) => Object.keys(d).length === 1)) {
        const keys = new Set(dicts.map((d) => Object.keys(d)[0]));
        if (keys.size === 1) {
          const inner = dicts.map((d) => d[Object.keys(d)[0]]);
          if (inner.every((v) => Array.isArray(v) || isPlainObject(v))) {
            node = inner.flatMap((v) => (Array.isArray(v) ? v : [v]));
            continue;
          }
        }
      }
      return node;
    }
    if (isPlainObject(node)) {
      const keys = Object.keys(node);
      if (keys.length === 1 && (Array.isArray(node[keys[0]]) || isPlainObject(node[keys[0]]))) {
        node = node[keys[0]];
        continue;
      }
      return keys.length ? [node] : [];
    }
    return [];
  }
}

/** sdv-py's `_tables`: `underscore(data key) -> rows` per `data` collection, in payload order. */
function tables(raw: unknown): Map<string, ParserRow[]> {
  const out = new Map<string, ParserRow[]>();
  const data = isPlainObject(raw) ? raw.data : undefined;
  if (!isPlainObject(data)) return out;
  for (const [key, value] of Object.entries(data)) out.set(underscore(key), pyFrame(descend(value)));
  return out;
}

/**
 * Generic shangrila parser (the DEFAULT for most endpoints) = sdv-py's
 * `parse_yahoo_shangrila`: the rows of the payload's FIRST `data` collection,
 * single-key wrappers descended (`leagues: [{ leaders: [...] }]` -> the leaders).
 * Returns `[]` for empty / malformed payloads (no `data` object, or a first
 * collection with no records).
 */
export function parse_yahoo_list(raw: unknown): ParserRow[] {
  const first = tables(raw).values().next();
  return first.done ? [] : first.value;
}

/**
 * Parse a `playbookLeagueOdds` payload into one row per game = sdv-py's `parse_yahoo_league_odds`.
 *
 * The games sit under `data.leagues[].<league>Games`. College football puts a `conferences` list
 * beside them, where the generic parser stops one level up, so this one takes the games of every
 * league and leaves the conference list out. `[]` when the payload holds no games.
 */
export function parse_yahoo_league_odds(raw: unknown): ParserRow[] {
  const data = isPlainObject(raw) ? raw.data : undefined;
  const leagues = isPlainObject(data) && Array.isArray(data.leagues) ? data.leagues.filter(isPlainObject) : [];
  return pyFrame(
    leagues.flatMap((league) =>
      Object.entries(league).flatMap(([key, rows]) => (key.endsWith("Games") && Array.isArray(rows) ? rows : []))
    )
  );
}

/**
 * Stats-query parser (seasonStats* / seasonTeamStats* / leagueStats* /
 * teamStatsLeadersV2): sdv-py's `parse_yahoo_shangrila_tables` returns one frame
 * per `data` collection; this returns its `leagues` frame (the leaders / team
 * stat lines, one row per entry, the per-entry `stats` list JSON-encoded) when it
 * has rows, then `events` (playbookGolfTournament's tournament, listed after its stat
 * glossary), else the first collection that has rows (`teams` for
 * teamStatsLeadersV2, whose `leagues` is empty). Returns `[]` when no collection
 * has rows or the payload is malformed.
 */
export function parse_yahoo_stats(raw: unknown): ParserRow[] {
  const t = tables(raw);
  for (const main of ["leagues", "events"]) {
    const rows = t.get(main);
    if (rows?.length) return rows;
  }
  return [...t.values()].find((rows) => rows.length) ?? [];
}

// ---- tennis: tennisTournament / tennisMatchesByDate / tennisTournamentsByDate ----

const TENNIS_SETS = [1, 2, 3, 4, 5];
const obj = (v: unknown): Record<string, unknown> => (isPlainObject(v) ? v : {});
const objs = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter(isPlainObject) : []);
/** sdv-py's `_text`: a non-blank string, trimmed, else null. */
const text = (v: unknown): string | null => (typeof v === "string" ? v.trim() || null : null);
/** sdv-py's `_int`: a JSON integer or a string of digits, else null. */
const int = (v: unknown): number | null =>
  typeof v === "number" ? (Number.isInteger(v) ? v : null) : typeof v === "string" && /^\d+$/.test(v) ? Number(v) : null;
/** An id as text: Yahoo sends one tournament id as `65` in one query and `"65"` in another. */
const id = (v: unknown): string | null => (Number.isInteger(v) ? String(v) : text(v));

/**
 * One side of a match as `player_<side>_*`. `sets_won` is Yahoo's own count, else the sets of a
 * finished match counted (`tennisTournamentsByDate` sends no count): null when a set lacks a
 * side's score, because a missing score is not a lost set. A forfeited match keeps the null
 * Yahoo gives it, because its last set was not played out.
 */
function tennisSide(match: Record<string, unknown>, side: 1 | 2): ParserRow {
  const scores = objs(match.setScores);
  const [first = {}, second = {}] = objs(match[`side${side}Players`]);
  let setsWon = int(match[`side${side}SetsWon`]);
  if (setsWon === null && match.status === "FINAL" && scores.length) {
    const sets = scores.map((s) => [int(s[`side${side}Score`]), int(s[`side${3 - side}Score`])]);
    if (sets.every(([mine, theirs]) => mine !== null && theirs !== null)) {
      setsWon = sets.filter(([mine, theirs]) => mine! > theirs!).length;
    }
  }
  const row: ParserRow = {
    id: id(first.playerId),
    name: text(first.displayName),
    country: text(obj(first.country).name),
    partner_id: id(second.playerId),
    partner_name: text(second.displayName),
    partner_country: text(obj(second.country).name),
    seed: int(match[`side${side}Seed`]),
    sets_won: setsWon,
  };
  for (const n of TENNIS_SETS) row[`set_${n}`] = null;
  for (const n of TENNIS_SETS) row[`set_${n}_tiebreak`] = null;
  for (const score of scores) {
    const n = int(score.setNumber);
    if (n === null || !TENNIS_SETS.includes(n)) continue;
    row[`set_${n}`] = int(score[`side${side}Score`]);
    row[`set_${n}_tiebreak`] = int(score[`side${side}TieBreakerScore`]);
  }
  return Object.fromEntries(Object.entries(row).map(([k, v]) => [`player_${side}_${k}`, v]));
}

/** 1 or 2: the side whose players are in `winnerIds`; null when nobody won. */
function tennisWinner(match: Record<string, unknown>): number | null {
  const won = Array.isArray(match.winnerIds) ? match.winnerIds : [];
  const has = (side: number): boolean =>
    objs(match[`side${side}Players`]).some((p) => p.playerId != null && won.includes(p.playerId));
  return has(1) ? 1 : has(2) ? 2 : null;
}

/**
 * The three Yahoo tennis queries that send whole draws -> one row per match (sdv-py's
 * `parse_yahoo_tennis_matches`): the tournament and event it belongs to, its date, round and
 * status, and both sides as `player_1_*` / `player_2_*` with seed, sets won, and games and
 * tiebreak points per set (a doubles side fills `partner_*` too). `winner` is 1 or 2, null for a
 * match cancelled or not over. `tennisTournamentsByDate` sends no `season`, `level` or
 * `event_name`: null there. `[]` for a payload without matches.
 */
export function parse_yahoo_tennis_matches(raw: unknown): ParserRow[] {
  return objs(obj(obj(raw).data).tennisTournaments).flatMap((tournament) => {
    const venue = obj(tournament.venue);
    return objs(tournament.events).flatMap((event) =>
      objs(event.matches).map((match): ParserRow => ({
        tournament_id: id(event.tournamentId) ?? id(tournament.tournamentId),
        tournament_name: text(tournament.displayName),
        tournament_status: text(tournament.tournamentStatus),
        tournament_start: text(tournament.startTime),
        tournament_end: text(tournament.endTime),
        venue_city: text(venue.city),
        venue_state: text(venue.state),
        venue_country: text(venue.country),
        season: int(event.season),
        level: text(event.level),
        event_id: id(event.eventGroupId) ?? id(match.tournId),
        event_name: text(event.eventDisplayName),
        gender: text(event.gender),
        match_type: text(event.matchType) ?? text(match.matchType),
        match_id: id(match.matchId),
        // "2026-07-01-05:00": a date with a UTC offset stuck to it
        match_date: text(match.startDate)?.slice(0, 10) ?? null,
        start_time: text(match.startTime),
        match_status: text(match.status),
        round: text(obj(match.tennisRound).displayName),
        winner: tennisWinner(match),
        url: text(obj(match.alias).url),
        ...tennisSide(match, 1),
        ...tennisSide(match, 2),
      }))
    );
  });
}

/**
 * Endpoint (parser name) -> parser. Mirrors the Python-side registries; keyed by
 * the parser function name the YAML references. Registered in
 * src/parsers/_registry.ts.
 */
export const YAHOO_PARSERS = {
  parse_yahoo_list,
  parse_yahoo_stats,
  parse_yahoo_tennis_matches,
};
