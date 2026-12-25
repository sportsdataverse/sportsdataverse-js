// Parsers for the ESPN cross-league wrapper surface. A faithful TypeScript port
// of `sportsdataverse/_common_espn_parsers.py` — the dedicated + generic +
// 21-section-summary-dispatcher parser layer that turns the raw ESPN payloads
// (Site v2 / Site v2 alt / Web v3 / Core v2 / Core v3) into tidy rectangular
// rows.
//
// Same contract as the native flat-API parsers (mlb.ts, nhl_api_web.ts):
//
//   - every parser is `(payload: any) => ParserRow[]` (the JS analogue
//     of a polars frame — an array of flat row objects);
//   - empty / malformed / null payloads return `[]` instead of throwing, so
//     callers can chain without null-checks (mirrors each Python `_empty_frame`);
//   - column keys are deep-flattened (`_`) and snake_cased by funnelling the
//     extracted row list through `normalize()` (the `pd.json_normalize(sep="_")`
//     + `_snake_columns` equivalent).
//
// Each parser preserves the bespoke extraction logic of its Python original
// (which nested arrays it unrolls, the join keys it adds like `drive_id` /
// `drive_sequence`, the scalar+list hybrid columns, computed/literal columns).
// There is no `return_as_pandas` flag (JS has no pandas); the polars idioms
// (`pl.DataFrame(rows)`, `with_columns`, `pl.lit`) collapse to plain object ops.

import { isErrorEnvelope, normalize, snakeCase } from "./_normalize.js";
import type { ParserFn } from "./_registry.js";
import { pyUnderscore } from "./_frames.js";
import { idColumnsToStrings } from "../core/int64.js";
import type { ParserRow } from "../core/types.js";

/** Is `v` a plain object (not null, not an array)? */
function isPlainObject(v: any): boolean {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

/** Is `v` a scalar (string | number | boolean) or null/undefined? */
function isScalar(v: any): boolean {
  return (
    v === null ||
    v === undefined ||
    typeof v === "string" ||
    typeof v === "number" ||
    typeof v === "boolean"
  );
}

// ===========================================================================
// 1. Scoreboard
// ===========================================================================

/** Flatten one ESPN scoreboard event into a single row keyed by game_id. */
function scoreboardEventParsing(event: any): Record<string, any> {
  const comp = (event.competitions || [{}])[0] || {};
  const competitors = comp.competitors || [];
  const home = competitors.find((c: any) => c?.homeAway === "home") || {};
  const away = competitors.find((c: any) => c?.homeAway === "away") || {};
  const status = (event.status || {}).type || {};
  const venue = comp.venue || {};
  const notes = comp.notes || [];
  const noteText = notes.length ? notes[0].headline || "" : "";

  const team = (side: any): Record<string, any> => {
    const t = side.team || {};
    const logos = t.logos;
    return {
      id: t.id,
      name: t.name,
      abbreviation: t.abbreviation,
      display_name: t.displayName,
      location: t.location,
      color: t.color,
      alternate_color: t.alternateColor,
      logo: logos && logos.length ? (logos[0] || {}).href : t.logo,
      score: side.score,
      winner: side.winner,
      home_away: side.homeAway,
      rank: (side.curatedRank || {}).current,
    };
  };

  const h = team(home);
  const a = team(away);
  const season = event.season || {};
  const eventStatus = event.status || {};
  const address = venue.address || {};
  const broadcast = (comp.broadcasts || [])
    .map((b: any) => (b.names && b.names.length ? b.names[0] : b.market || ""))
    .join(", ");

  return {
    game_id: event.id,
    uid: event.uid,
    date: event.date,
    name: event.name,
    short_name: event.shortName,
    season_year: season.year,
    season_type: season.type,
    season_slug: season.slug,
    status_type_id: status.id,
    status_type_name: status.name,
    status_type_state: status.state,
    status_type_completed: status.completed,
    status_type_description: status.description,
    status_type_detail: status.detail,
    status_type_short_detail: status.shortDetail,
    status_clock: eventStatus.clock,
    status_display_clock: eventStatus.displayClock,
    status_period: eventStatus.period,
    neutral_site: comp.neutralSite,
    conference_competition: comp.conferenceCompetition,
    attendance: comp.attendance,
    venue_id: venue.id,
    venue_full_name: venue.fullName,
    venue_city: address.city,
    venue_state: address.state,
    venue_indoor: venue.indoor,
    broadcast,
    note: noteText,
    home_id: h.id,
    home_name: h.name,
    home_abbreviation: h.abbreviation,
    home_display_name: h.display_name,
    home_location: h.location,
    home_color: h.color,
    home_alternate_color: h.alternate_color,
    home_logo: h.logo,
    home_score: h.score,
    home_winner: h.winner,
    home_rank: h.rank,
    away_id: a.id,
    away_name: a.name,
    away_abbreviation: a.abbreviation,
    away_display_name: a.display_name,
    away_location: a.location,
    away_color: a.color,
    away_alternate_color: a.alternate_color,
    away_logo: a.logo,
    away_score: a.score,
    away_winner: a.winner,
    away_rank: a.rank,
  };
}

/** Parse a scoreboard response into one row per event (from `events[]`). */
export function parse_scoreboard(payload: any): ParserRow[] {
  if (!payload) return [];
  const events = payload.events || [];
  if (!events.length) return [];
  return normalize(events.map((ev: any) => scoreboardEventParsing(ev)));
}

// ===========================================================================
// 2. Teams (site v2)
// ===========================================================================

/**
 * Parse a site-v2 teams response into one row per team
 * (`sports[0].leagues[0].teams[]`, with `items`/`teams` Core v2 fallbacks).
 */
export function parse_teams(payload: any): ParserRow[] {
  if (!payload) return [];
  try {
    const sports = payload.sports || [];
    let teamsRaw: any[];
    if (sports.length) {
      const leagues = (sports[0] || {}).leagues || [];
      teamsRaw = leagues.length ? (leagues[0] || {}).teams || [] : [];
    } else {
      teamsRaw = payload.items || payload.teams || [];
    }
    if (!teamsRaw.length) return [];

    const drop = new Set(["record", "links", "nextEvent", "standingSummary"]);
    const cleaned = teamsRaw.map((entry: any) => {
      const t = { ...(entry.team || entry) };
      for (const k of drop) delete t[k];
      return { team: t };
    });
    return normalize(cleaned);
  } catch {
    return [];
  }
}

// ===========================================================================
// 3. Standings (alt v2)
// ===========================================================================

/** Recursively flatten standings entries from a `children[]` list. */
function extractStandingEntries(
  children: any[],
  parentName = "",
  parentAbbreviation = ""
): Record<string, any>[] {
  const rows: Record<string, any>[] = [];
  for (const child of children) {
    const groupName = child.name || parentName;
    const groupAbbr = child.abbreviation || parentAbbreviation;
    const entries = (child.standings || {}).entries || [];
    if (entries.length) {
      for (const entry of entries) {
        const team = entry.team || {};
        const statsList = entry.stats || [];
        const row: Record<string, any> = {
          group_name: groupName,
          group_abbreviation: groupAbbr,
          team_id: team.id,
          team_name: team.name,
          team_abbreviation: team.abbreviation,
          team_display_name: team.displayName,
          team_location: team.location,
          team_logo: team.logo,
        };
        for (const stat of statsList) {
          const col = snakeCase(stat.name || stat.abbreviation || "");
          row[col] = stat.value;
        }
        rows.push(row);
      }
    }
    const sub = child.children || [];
    if (sub.length) {
      rows.push(...extractStandingEntries(sub, groupName, groupAbbr));
    }
  }
  return rows;
}

/** Parse a standings (alt v2) response into one row per team entry. */
export function parse_standings(payload: any): ParserRow[] {
  if (!payload) return [];
  let children = payload.children || [];
  if (!children.length) {
    const entries = (payload.standings || {}).entries || [];
    if (entries.length) children = [payload];
  }
  if (!children.length) return [];
  const rows = extractStandingEntries(children);
  if (!rows.length) return [];
  return normalize(rows);
}

// ===========================================================================
// 4. Groups (conferences/divisions)
// ===========================================================================

/** Recursively flatten a groups list. */
function flattenGroups(groups: any[], parentId = "", depth = 0): Record<string, any>[] {
  const rows: Record<string, any>[] = [];
  for (const g of groups) {
    const children = g.children || [];
    const groupId = g.id || g.groupId;
    const row: Record<string, any> = {
      group_id: groupId,
      name: g.name,
      abbreviation: g.abbreviation || g.abbrev,
      short_name: g.shortName,
      is_conference: g.isConference !== undefined ? g.isConference : depth === 0,
      parent_group_id: parentId || null,
      depth,
      children_count: children.length,
    };
    rows.push(row);
    if (children.length) {
      rows.push(...flattenGroups(children, (groupId || "") as string, depth + 1));
    }
  }
  return rows;
}

/** Parse a groups response into one row per group (conference/division). */
export function parse_groups(payload: any): ParserRow[] {
  if (!payload) return [];
  let groups: any[];
  try {
    const sports = payload.sports || [];
    if (sports.length) {
      const leagues = (sports[0] || {}).leagues || [];
      groups = leagues.length ? (leagues[0] || {}).groups || [] : [];
    } else {
      groups = payload.groups || [];
    }
  } catch {
    groups = [];
  }
  if (!groups.length) return [];
  const rows = flattenGroups(groups);
  if (!rows.length) return [];
  return normalize(rows);
}

// ===========================================================================
// 5. Athlete overview
// ===========================================================================

/** Parse an athlete overview response into one row per stats split. */
export function parse_athlete_overview(payload: any): ParserRow[] {
  if (!payload) return [];
  const athlete = payload.athlete || {};
  const bio = {
    athlete_id: athlete.id,
    athlete_display_name: athlete.displayName,
    athlete_short_name: athlete.shortName,
    athlete_position: (athlete.position || {}).abbreviation,
    athlete_jersey: athlete.jersey,
    athlete_team_id: (athlete.team || {}).id,
    athlete_team_abbreviation: (athlete.team || {}).abbreviation,
  };

  const statistics = payload.statistics || {};
  const splits = statistics.splits || [];

  const rows: Record<string, any>[] = [];
  for (const split of splits) {
    const labels: string[] = statistics.labels || split.labels || [];
    const names: string[] = statistics.names || split.names || labels;
    const stats: any[] = split.stats || [];
    const row: Record<string, any> = { ...bio };
    row.split_name = split.name || split.displayName;
    row.split_category = split.category;
    stats.forEach((val, i) => {
      const col = i < names.length ? snakeCase(names[i]) : `stat_${i}`;
      row[col] = val;
    });
    rows.push(row);
  }

  if (!rows.length) {
    // Fallback: flatten whatever is in the payload as a single row.
    return normalize([payload]);
  }
  return normalize(rows);
}

// ===========================================================================
// 6. Athlete stats
// ===========================================================================

/** Parse an athlete stats response into one row per (category × split). */
export function parse_athlete_stats(payload: any): ParserRow[] {
  if (!payload) return [];
  let categories = payload.categories || [];
  if (!categories.length) {
    const labels = payload.labels || [];
    const splits = payload.splits || [];
    if (labels.length && splits.length) {
      categories = [{ labels, splits, name: "default" }];
    }
  }
  if (!categories.length) {
    return normalize([payload]);
  }

  const rows: Record<string, any>[] = [];
  for (const cat of categories) {
    const catName = cat.name || cat.displayName || "";
    const labels: string[] = cat.labels || cat.names || [];
    const names: string[] = cat.names || labels;
    const splits = cat.splits || [];
    for (const split of splits) {
      const stats: any[] = split.stats || [];
      const row: Record<string, any> = {
        category: catName,
        split_name: split.name || split.displayName,
        split_category: split.category,
        split_value: split.value,
      };
      stats.forEach((val, i) => {
        const col = i < names.length ? snakeCase(names[i]) : `stat_${i}`;
        row[col] = val;
      });
      rows.push(row);
    }
  }
  if (!rows.length) return [];
  return normalize(rows);
}

// ===========================================================================
// 7. Athlete gamelog
// ===========================================================================

/** Parse an athlete gamelog response into one row per game. */
export function parse_athlete_gamelog(payload: any): ParserRow[] {
  if (!payload) return [];
  let seasonTypes = payload.seasonTypes || [];
  if (!seasonTypes.length) {
    const events = payload.events || [];
    if (events.length) {
      seasonTypes = [{ id: null, name: null, categories: [{ name: null, events }] }];
    }
  }

  const rows: Record<string, any>[] = [];
  for (const st of seasonTypes) {
    const stId = st.id;
    const stName = st.name || st.displayName;
    const categories = st.categories || [];
    for (const cat of categories) {
      const catName = cat.name || cat.displayName;
      const labels: string[] = cat.labels || cat.names || [];
      const names: string[] = cat.names || labels;
      const events = cat.events || [];
      for (const ev of events) {
        const eventRef = ev.eventId || ev.id || (ev.event || {}).id;
        const opp = ev.opponent || {};
        const row: Record<string, any> = {
          season_type_id: stId,
          season_type_name: stName,
          category: catName,
          event_id: eventRef,
          event_date: ev.date,
          home_away: ev.homeAway,
          score: ev.score,
          opponent_id: opp.id,
          opponent_abbreviation: opp.abbreviation,
          opponent_display_name: opp.displayName,
          game_result: ev.gameResult,
          game_processed: ev.gameProcessed,
        };
        const stats: any[] = ev.stats || [];
        stats.forEach((val, i) => {
          const col = i < names.length ? snakeCase(names[i]) : `stat_${i}`;
          row[col] = val;
        });
        rows.push(row);
      }
    }
  }
  if (!rows.length) return [];
  return normalize(rows);
}

// ===========================================================================
// 8. Athlete splits
// ===========================================================================

/** Parse an athlete splits response into one row per split. */
export function parse_athlete_splits(payload: any): ParserRow[] {
  if (!payload) return [];
  const categories = payload.categories || [];
  const rows: Record<string, any>[] = [];

  for (const cat of categories) {
    const catName = cat.name || cat.displayName || "";
    const labels: string[] = cat.labels || cat.names || [];
    const names: string[] = cat.names || labels;
    const splits = cat.splits || [];
    for (const split of splits) {
      const stats: any[] = split.stats || [];
      const row: Record<string, any> = {
        category: catName,
        split_name: split.name || split.displayName,
        split_abbreviation: split.abbreviation,
        split_category: split.category,
        split_value: split.value,
        split_description: split.description,
      };
      stats.forEach((val, i) => {
        const col = i < names.length ? snakeCase(names[i]) : `stat_${i}`;
        row[col] = val;
      });
      rows.push(row);
    }
  }

  if (!rows.length) {
    return normalize([payload]);
  }
  return normalize(rows);
}

// ===========================================================================
// 9. Leaders (statistics/byathlete)
// ===========================================================================

/** Parse a statistics-by-athlete leaderboard into one row per athlete. */
export function parse_leaders(payload: any): ParserRow[] {
  if (!payload) return [];

  const categories = payload.categories || [];
  const rows: Record<string, any>[] = [];

  for (const cat of categories) {
    const catName = cat.name || cat.displayName || "";
    const labels: string[] = cat.labels || cat.names || [];
    const names: string[] = cat.names || labels;
    const leaders = cat.leaders || [];
    for (const leader of leaders) {
      const athlete = leader.athlete || {};
      const team = leader.team || {};
      const row: Record<string, any> = {
        category: catName,
        rank: leader.rank,
        athlete_id: athlete.id,
        athlete_display_name: athlete.displayName,
        athlete_short_name: athlete.shortName,
        athlete_jersey: athlete.jersey,
        athlete_position: (athlete.position || {}).abbreviation,
        team_id: team.id,
        team_abbreviation: team.abbreviation,
        team_display_name: team.displayName,
      };
      const stats: any[] = leader.stats || [];
      stats.forEach((val, i) => {
        let col: string;
        if (i < names.length) col = snakeCase(names[i]);
        else if (labels.length && i < labels.length) col = snakeCase(labels[i]);
        else col = `stat_${i}`;
        row[col] = val;
      });
      rows.push(row);
    }
  }

  if (!rows.length) {
    return normalize([payload]);
  }
  return normalize(rows);
}

// ===========================================================================
// 10. Coaches (season-scoped)
// ===========================================================================

/**
 * Flatten only scalar fields + one level of nested-scalar fields from an item.
 * Mirrors the Python "scalar / one-deep dict" flattening used by several
 * Core v2 parsers (coaches, event competitor roster, linescores).
 */
function flattenScalarOneDeep(item: any): Record<string, any> {
  const row: Record<string, any> = {};
  for (const [k, v] of Object.entries(item)) {
    if (isScalar(v)) {
      row[k] = v;
    } else if (isPlainObject(v)) {
      for (const [k2, v2] of Object.entries(v as Record<string, any>)) {
        if (isScalar(v2)) row[`${k}_${k2}`] = v2;
      }
    }
  }
  return row;
}

/** Parse a season coaches response into one row per coach (from `items[]`). */
export function parse_coaches(payload: any): ParserRow[] {
  if (!payload) return [];
  const items = payload.items || payload.coaches || [];
  if (!items.length) return [];
  const rows = items.map((item: any) => flattenScalarOneDeep(item));
  if (!rows.length) {
    return normalize(items);
  }
  return normalize(rows);
}

// ===========================================================================
// 11. Draft
// ===========================================================================

/** Parse a draft response into one row per pick (from `rounds[].picks[]`). */
export function parse_draft(payload: any): ParserRow[] {
  if (!payload) return [];
  const rounds = payload.rounds || [];
  let allPicks: any[] = [];

  if (rounds.length) {
    for (const rnd of rounds) {
      const roundNum = rnd.number || rnd.round;
      const picks = rnd.picks || rnd.items || [];
      for (const pick of picks) {
        const p = { ...pick };
        if (p.round_number === undefined) p.round_number = roundNum;
        allPicks.push(p);
      }
    }
  } else {
    allPicks = payload.picks || payload.items || [];
  }

  if (!allPicks.length) return [];
  return normalize(allPicks);
}

// ===========================================================================
// 12. Event competitor roster
// ===========================================================================

/** Parse an event competitor roster into one row per athlete. */
export function parse_event_competitor_roster(payload: any): ParserRow[] {
  if (!payload) return [];
  const entries = payload.entries || payload.items || [];
  if (!entries.length) return [];

  const rows: Record<string, any>[] = [];
  for (const entry of entries) {
    const athlete = entry.athlete || entry;
    const row = flattenScalarOneDeep(athlete);
    // Also carry entry-level metadata (status, active, etc.) without overriding.
    for (const k of ["active", "starter", "didNotPlay", "ejected", "playingTime"]) {
      if (k in entry && !(k in row)) row[k] = entry[k];
    }
    rows.push(row);
  }

  if (!rows.length) {
    return normalize(entries);
  }
  return normalize(rows);
}

// ===========================================================================
// 13. Event competitor statistics
// ===========================================================================

const objects = (v: any): any[] => (Array.isArray(v) ? v.filter(isPlainObject) : []);

/**
 * One row per stat of a statistics payload: `splits[].categories[].stats[]` (sdv-py
 * `_split_stat_rows`). Core v2 answers `splits` as ONE object ("All Splits"), not a list;
 * a payload with `categories` at the top level reads as one unnamed split.
 */
function splitStatRows(payload: any): Record<string, any>[] {
  // py `payload.get("splits") or []`: an empty object or list falls back to top-level `categories`.
  const raw = payload.splits;
  let splits: any[] = isPlainObject(raw) && Object.keys(raw).length ? [raw] : Array.isArray(raw) ? raw : [];
  if (!splits.length && Array.isArray(payload.categories) && payload.categories.length)
    splits = [{ name: null, categories: payload.categories }];
  const rows: Record<string, any>[] = [];
  for (const split of objects(splits)) {
    const splitName = split.name || split.displayName || null;
    for (const cat of objects(split.categories)) {
      const catName = cat.name || cat.displayName || null;
      for (const stat of objects(cat.stats)) {
        rows.push({
          split_name: splitName,
          category_name: catName,
          stat_name: stat.name ?? null,
          stat_abbreviation: stat.abbreviation ?? null,
          stat_value: stat.value ?? null,
          stat_display_value: stat.displayValue ?? null,
          stat_description: stat.description ?? null,
        });
      }
    }
  }
  return rows;
}

/** Not data (sdv-py `_zero_rows_unless_dict`): a non-object body, an error envelope, `{}`. */
const noData = (payload: any): boolean => !isPlainObject(payload) || isErrorEnvelope(payload) || !Object.keys(payload).length;

/** Parse event competitor statistics into one row per stat. */
export function parse_event_competitor_statistics(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const rows = splitStatRows(payload);
  if (!rows.length) {
    return normalize([payload]);
  }
  return normalize(rows);
}

// ===========================================================================
// 13b. Core v2 athlete statistics / eventlog and season-type leaders (sdv-py #1540)
// ===========================================================================

/** The URL of a Core v2 `{"$ref": url}` link, or null. */
const refUrl = (node: any): string | null => (isPlainObject(node) && typeof node.$ref === "string" ? node.$ref : null);

/** A run of digits as its exact decimal string (leading zeros dropped; no float rounding past 2^53). */
const digits = (d: string): string => d.replace(/^0+(?=\d)/, "");

/** The id after `/<segment>/` in a Core v2 link, as a decimal string (the v4 id rule), or null. */
function refId(node: any, segment: string): string | null {
  const m = refUrl(node)?.match(new RegExp(`/${segment}/(\\d+)`));
  return m ? digits(m[1]) : null;
}

/** `[season, season_type]` from a payload's own `$ref` (`/seasons/<y>/`, `/types/<t>/`), nulls when absent. */
function refSeason(payload: any): [number | null, number | null] {
  const ref = refUrl(payload) ?? "";
  const season = ref.match(/\/seasons\/(\d+)(?:\/|\?|$)/);
  const type = ref.match(/\/seasons\/\d+\/types\/(\d+)(?:\/|\?|$)/);
  return [season ? Number(season[1]) : null, type ? Number(type[1]) : null];
}

/** `v` when it is a finite JSON number, else null: `"--"`, a numeric string or a boolean is not a stat value. */
const num = (v: any): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
// ponytail: JSON.parse cannot tell `25.0` from `25`, so an integral float passes here where py's
// `type(x) is int` rejects it; ESPN sends these envelope fields as integers.
const int = (v: any): number | null => (Number.isInteger(v) ? v : null);

/** `v` when it is a JSON boolean, else null. */
const bool = (v: any): boolean | null => (typeof v === "boolean" ? v : null);

/** A JSON integer or a string of digits as exact decimal text (an id cell), else null (sdv-py `_int_or_none`). */
const intText = (v: any): string | null =>
  typeof v === "string" ? (/^\d+$/.test(v.trim()) ? digits(v.trim()) : null) : Number.isInteger(v) ? String(v) : null;

/** {@link intText} as a number, for a count, rank or season cell. */
const intCell = (v: any): number | null => {
  const text = intText(v);
  return text === null ? null : Number(text);
};

/** Warning code of a parsed page that is not the whole collection (filter on it with `process.on("warning")`). */
const ESPN_PAGE_TRUNCATED_CODE = "SDV_ESPN_PAGE_TRUNCATED";

/** Node: a process warning with `code`; other runtimes (the browser playground): console.warn. */
function warn(message: string, code: string): void {
  const proc = (globalThis as {
    process?: { emitWarning?: (m: string, o: { type: string; code: string }) => void };
  }).process;
  if (proc?.emitWarning) proc.emitWarning(message, { type: "UserWarning", code });
  else console.warn(message);
}

/** {@link splitStatRows} with sdv-py's column types (`_CAREER_STATS_SCHEMA`): `stat_value` a number or null, the rest text. */
const typedStatRows = (payload: any): Record<string, any>[] =>
  splitStatRows(payload).map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, k === "stat_value" ? num(v) : text(v)])));

/**
 * Parse a Core v2 athlete `statistics` response (`espn_{league}_player_career_stats`)
 * into one row per stat: the {@link parse_event_competitor_statistics} columns plus
 * `athlete_id` from the `athlete` link, so frames for several athletes stack.
 * `stat_value` is a number or null. No stats: no rows.
 */
export function parse_athlete_career_stats(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const athleteId = refId(payload.athlete, "athletes");
  return normalize(typedStatRows(payload).map((r) => ({ athlete_id: athleteId, ...r })));
}

/**
 * Parse a Core v2 athlete `eventlog` response (`espn_{league}_player_eventlog`) into one
 * row per game: `season` (from the payload's `$ref`), `event_id`, `competition_id`,
 * `team_id`, `played`, the `event_ref` / `competition_ref` / `statistics_ref` links
 * (the game's box line is one more request), and the page envelope's `count` and
 * `page_count`. ESPN serves 25 games a page: a later page warns and names the
 * wrapper's `page` param (a JS-owned param, tools/codegen/overlay/espn_core_v2.yaml; py's
 * text names `params={'page': n}` and prints `None` for a missing count where JS prints `?`).
 */
export function parse_athlete_eventlog(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const events = isPlainObject(payload.events) ? payload.events : {};
  const items = objects(events.items);
  const pages = int(events.pageCount);
  const index = int(events.pageIndex);
  if (items.length && pages !== null && index !== null && index < pages) {
    warn(
      `ESPN returned page ${index} of ${pages} (${items.length} of ${events.count ?? "?"} games); pass { page: n } to fetch the rest`,
      ESPN_PAGE_TRUNCATED_CODE,
    );
  }
  const [season] = refSeason(payload);
  const count = int(events.count);
  return normalize(
    items.map((it) => ({
      season,
      event_id: refId(it.event, "events"),
      competition_id: refId(it.competition, "competitions"),
      team_id: (typeof it.teamId === "number" || typeof it.teamId === "string") && /^\d+$/.test(String(it.teamId)) ? digits(String(it.teamId)) : null,
      played: bool(it.played),
      event_ref: refUrl(it.event),
      competition_ref: refUrl(it.competition),
      statistics_ref: refUrl(it.statistics),
      count,
      page_count: pages,
    })),
  );
}

/**
 * Parse a Core v2 `leaders` response (`espn_{league}_season_type_leaders`, `_leaders_core`,
 * `_event_leaders`, `_event_competitor_leaders`) into one row per category and leader:
 * `season` / `season_type` / `event_id` (from the payload's `$ref`; null where it names none),
 * the category's names, `sort_order` (the leader's place in the list from 1: a position, not
 * a rank), `athlete_id` / `team_id` from the links (`team_id` is null where ESPN gives no
 * team link), `value`, `display_value`, `short_display_value`, `active` (null unless ESPN
 * sends a boolean) and the three links.
 */
export function parse_core_leaders(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const [season, seasonType] = refSeason(payload);
  const eventId = refId(payload, "events");
  const rows: Record<string, any>[] = [];
  for (const cat of objects(payload.categories)) {
    objects(cat.leaders).forEach((leader, i) =>
      rows.push({
        season,
        season_type: seasonType,
        event_id: eventId,
        category_name: text(cat.name),
        category_display_name: text(cat.displayName),
        category_short_display_name: text(cat.shortDisplayName),
        category_abbreviation: text(cat.abbreviation),
        sort_order: i + 1,
        athlete_id: refId(leader.athlete, "athletes"),
        team_id: refId(leader.team, "teams"),
        value: num(leader.value),
        display_value: text(leader.displayValue),
        short_display_value: text(leader.shortDisplayValue),
        active: bool(leader.active),
        athlete_ref: refUrl(leader.athlete),
        team_ref: refUrl(leader.team),
        statistics_ref: refUrl(leader.statistics),
      }),
    );
  }
  return normalize(rows);
}

/**
 * Parse a Core v2 `athletes/{id}/vsathlete/{id}` response (`espn_{league}_player_vs_player`)
 * into one row per stat of the matchup: `athlete_id`, `opposing_athlete_id`, then the
 * {@link parse_athlete_career_stats} stat columns.
 */
export function parse_athlete_vs_athlete(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const ids = {
    athlete_id: refId(payload.athlete, "athletes"),
    opposing_athlete_id: refId(payload.opposingAthlete, "athletes"),
  };
  return normalize(typedStatRows(payload).map((r) => ({ ...ids, ...r })));
}

/**
 * Parse a Core v2 QBR response (`espn_{league}_season_qbr`, `_season_qbr_week`) into one row
 * per passer and stat: `athlete_id`, `team_id`, then the {@link parse_athlete_career_stats}
 * stat columns. A page that is not the whole list warns and names the wrapper's `limit`.
 */
export function parse_season_qbr(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const pages = int(payload.pageCount);
  if (pages !== null && pages > 1) {
    const got = Array.isArray(payload.items) ? payload.items.length : 0;
    warn(
      `ESPN returned page ${payload.pageIndex ?? "?"} of ${pages} (${got} of ${payload.count ?? "?"} passers); pass { limit: n } to fetch the rest`,
      ESPN_PAGE_TRUNCATED_CODE,
    );
  }
  return normalize(
    objects(payload.items).flatMap((item) => {
      const ids = { athlete_id: refId(item.athlete, "athletes"), team_id: refId(item.team, "teams") };
      return typedStatRows(item).map((r) => ({ ...ids, ...r }));
    }),
  );
}

/**
 * Parse a Core v2 play `personnel` response (`espn_{league}_event_play_personnel`) into one
 * row per athlete on the ice or field: the play's ids (from the payload's `$ref`), `team_id`,
 * `athlete_id`, `position_id`, where the athlete was (`whereabouts_*`) and the links.
 */
export function parse_event_play_personnel(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const play = {
    event_id: refId(payload, "events"),
    competition_id: refId(payload, "competitions"),
    play_id: refId(payload, "plays"),
  };
  return normalize(
    objects(payload.playPersonnel).flatMap((side) => {
      const teamId = refId(side.competitor, "competitors");
      return objects(side.entries).map((entry) => {
        const where = rec(entry.whereabouts);
        return {
          ...play,
          team_id: teamId,
          athlete_id: refId(entry.athlete, "athletes"),
          position_id: refId(entry.position, "positions"),
          whereabouts_id: intText(where.id),
          whereabouts_name: text(where.name),
          whereabouts_description: text(where.description),
          athlete_ref: refUrl(entry.athlete),
          statistics_ref: refUrl(entry.statistics),
        };
      });
    }),
  );
}

/**
 * Parse a Core v2 `calendar/{calendar_type}` response (`espn_{league}_league_calendar`) into
 * `{ dates, sections }`. `dates`: one row per date with games, and the calendar's window.
 * `sections`: one row per season type and week (football), or per season type where the
 * league has no weeks (the `week*` cells are null there).
 */
export function parse_league_calendar(payload: any): Record<string, ParserRow[]> {
  if (noData(payload)) return { dates: [], sections: [] };
  const eventDate = rec(payload.eventDate);
  const window = {
    calendar_type: text(eventDate.type),
    start_date: text(payload.startDate),
    end_date: text(payload.endDate),
  };
  const dates = (Array.isArray(eventDate.dates) ? eventDate.dates : []).filter((d) => d !== null);
  const season = intCell(refId(payload.season, "seasons"));
  return {
    dates: normalize(dates.map((d) => ({ date: String(d), ...window }))),
    sections: normalize(
      objects(payload.sections).flatMap((sec) => {
        const type = refId(sec.seasonType, "types");
        const weeks = objects(sec.entries);
        // a season type without weeks keeps one row
        return (weeks.length ? weeks : [{}]).map((w) => ({
          season,
          season_type: Number(type) || intCell(sec.value),
          section_label: text(sec.label),
          section_detail: text(sec.detail),
          section_start_date: text(sec.startDate),
          section_end_date: text(sec.endDate),
          week: intCell(w.value),
          week_label: text(w.label),
          week_alternate_label: text(w.alternateLabel),
          week_detail: text(w.detail),
          week_start_date: text(w.startDate),
          week_end_date: text(w.endDate),
        }));
      }),
    ),
  };
}

/**
 * Parse a Core v2 `seasons/{season}/draft/rounds` response (`espn_{league}_season_draft_rounds`)
 * into one row per pick: `round_number`, `pick`, `overall`, trade and status columns, and the
 * `athlete_ref` / `team_ref` links (sdv-py names them `athlete_$ref` / `team_$ref`).
 */
export function parse_draft_rounds(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  return normalize(
    objects(payload.items).flatMap((rnd) =>
      objects(rnd.picks).map((pick) => {
        const status = rec(pick.status);
        return {
          round_number: intCell(rnd.number),
          pick: intCell(pick.pick),
          overall: intCell(pick.overall),
          traded: bool(pick.traded),
          trade_note: text(pick.tradeNote),
          status_id: intText(status.id),
          status_name: text(status.name),
          status_description: text(status.description),
          "athlete_$ref": refUrl(pick.athlete),
          "team_$ref": refUrl(pick.team),
        };
      }),
    ),
  );
}

// ===========================================================================
// 13c. Site v2 league statistics, draft and depth charts; Web v3 athlete bio
// ===========================================================================

/**
 * Parse a Site v2 `statistics` response (`espn_{league}_statistics_league`) into one row per
 * category and leader: the season, the split and category names, `sort_order` (the leader's
 * place in the list, from 1), the athlete and team, and the value. Soccer sends the category
 * list itself as `stats`; the other sports send one split that holds it.
 */
export function parse_statistics_league(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const season = rec(payload.season);
  const stats = payload.stats;
  const split = rec(stats);
  return normalize(
    objects(Array.isArray(stats) ? stats : split.categories).flatMap((cat) =>
      objects(cat.leaders).map((leader, i) => {
        const athlete = rec(leader.athlete);
        const ownTeam = rec(leader.team);
        const team = Object.keys(ownTeam).length ? ownTeam : rec(athlete.team);
        return {
          season: intCell(season.year),
          season_type: intCell(season.type),
          split_name: text(split.name),
          category_name: text(cat.name),
          category_display_name: text(cat.displayName),
          category_short_display_name: text(cat.shortDisplayName),
          category_abbreviation: text(cat.abbreviation),
          sort_order: i + 1,
          athlete_id: intText(athlete.id),
          athlete_display_name: text(athlete.displayName),
          athlete_short_name: text(athlete.shortName),
          athlete_jersey: text(athlete.jersey),
          team_id: intText(team.id),
          team_abbreviation: text(team.abbreviation),
          team_display_name: text(team.displayName),
          value: num(leader.value),
          display_value: text(leader.displayValue),
          short_display_value: text(leader.shortDisplayValue),
        };
      }),
    ),
  );
}

/**
 * Parse a Site v2 `draft` response (`espn_{league}_draft`) into one row per pick, with the
 * drafting team and position names looked up from the payload's own `teams` / `positions`.
 * `athlete_id` is the athlete's ESPN id; `prospect_id` is the draft site's own id.
 */
export function parse_site_draft(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const byId = (list: any): Map<string, any> => new Map(objects(list).map((o) => [String(o.id), o]));
  const teams = byId(payload.teams);
  const positions = byId(payload.positions);
  return normalize(
    objects(payload.picks).map((pick) => {
      const athlete = rec(pick.athlete) as Record<string, any>;
      const prior = rec(athlete.team);
      const positionId = rec(athlete.position).id;
      const team = rec(teams.get(String(pick.teamId)));
      const alternativeId = intText(athlete.alternativeId);
      const uid = typeof athlete.uid === "string" ? athlete.uid.match(/~a:(\d+)/) : null;
      const attrs = new Map(objects(athlete.attributes).map((a) => [a.name, intCell(a.displayValue)]));
      return {
        year: intCell(payload.year),
        round: intCell(pick.round),
        pick: intCell(pick.pick),
        overall: intCell(pick.overall),
        team_id: intText(pick.teamId),
        team_abbreviation: text(team.abbreviation),
        team_display_name: text(team.displayName),
        traded: bool(pick.traded),
        trade_note: text(pick.tradeNote),
        pick_status: text(pick.status),
        athlete_id: alternativeId && alternativeId !== "0" ? alternativeId : uid ? digits(uid[1]) : null,
        prospect_id: intText(athlete.id),
        athlete_display_name: text(athlete.displayName),
        position_id: intText(positionId),
        position_abbreviation: text(rec(positions.get(String(positionId))).abbreviation),
        athlete_height: text(athlete.displayHeight),
        athlete_weight: text(athlete.displayWeight),
        prior_team_abbreviation: text(prior.abbreviation),
        prior_team_location: text(prior.location),
        prior_team_name: text(prior.name),
        league_affiliation: text(athlete.leagueAffiliation),
        position_rank: attrs.get("rank") ?? null,
        overall_rank: attrs.get("overall") ?? null,
        grade: attrs.get("grade") ?? null,
      };
    }),
  );
}

/** An id as ESPN writes one (optional minus, no leading zero) as text, else null (sdv-py `_as_id`). */
function espnId(v: any): string | null {
  if (typeof v === "string") return /^-?(?:0|[1-9]\d*)$/.test(v.trim()) ? v.trim() : null;
  return Number.isInteger(v) ? String(v) : null;
}

/** `v` as text, null when missing (sdv-py `_text`); an object or list as JSON. */
const text = (v: any): string | null => (v === null || v === undefined ? null : typeof v === "object" ? JSON.stringify(v) : String(v));

/** The athlete's id, else the one in their player-card link, else in their headshot URL (sdv-py `_athlete_id`). */
function depthChartAthleteId(athlete: Record<string, any>): string | null {
  const direct = espnId(athlete.id);
  if (direct !== null) return direct;
  for (const link of objects(athlete.links)) {
    const m = /\/id\/(\d+)/.exec(String(link.href ?? ""));
    if (m) return digits(m[1]);
  }
  const shot = /\/(\d+)\.png/.exec(String(rec(athlete.headshot).href ?? ""));
  return shot ? digits(shot[1]) : null;
}

/**
 * Parse a Site v2 team `depthcharts` response (`espn_{league}_team_depthcharts`) into one row
 * per athlete slot. A chart is a list of groups (NFL: an offense, a defense and special
 * teams) of positions; `position_slot` is ESPN's own slot key, which is what tells the NFL's
 * `wr1` / `wr2` / `wr3` apart, and `depth_rank` is the athlete's place in the slot, from 1.
 */
export function parse_team_depthcharts(payload: any): ParserRow[] {
  if (noData(payload)) return [];
  const season = rec(payload.season);
  const team = rec(payload.team);
  const head = {
    season: intCell(season.year),
    season_type: intCell(season.type),
    team_id: espnId(team.id),
    team_display_name: text(team.displayName),
    team_abbreviation: text(team.abbreviation),
  };
  const rows: Record<string, any>[] = [];
  for (const group of objects(payload.depthchart)) {
    for (const [slot, value] of Object.entries(rec(group.positions))) {
      const position = rec(rec(value).position);
      const athletes = rec(value).athletes;
      (Array.isArray(athletes) ? athletes : []).forEach((athlete, i) => {
        if (!isPlainObject(athlete)) return; // the gap in depth_rank shows the skipped entry
        rows.push({
          ...head,
          group_id: espnId(group.id),
          group_name: text(group.name),
          position_slot: slot,
          position_id: espnId(position.id),
          position_abbreviation: text(position.abbreviation),
          position_name: text(position.displayName),
          depth_rank: i + 1,
          athlete_id: depthChartAthleteId(athlete),
          athlete_display_name: text(athlete.displayName),
          athlete_short_name: text(athlete.shortName),
          espn_timestamp: text(payload.timestamp),
        });
      });
    }
  }
  return normalize(rows);
}

/**
 * Parse a Web v3 athlete `bio` response (`espn_{league}_player_bio`) into
 * `{ team_history, awards }`: one row per team the athlete played for and one per award
 * (`[]` for the section ESPN omits; most athletes have no awards).
 */
export function parse_athlete_bio(payload: any): Record<string, ParserRow[]> {
  const body = noData(payload) ? {} : payload;
  return { team_history: rowPerItem(objects(body.teamHistory)), awards: rowPerItem(objects(body.awards)) };
}

// ===========================================================================
// 14. Event competitor linescores
// ===========================================================================

/** Parse event competitor linescores into one row per period (from `items[]`). */
export function parse_event_competitor_linescores(payload: any): ParserRow[] {
  if (!payload) return [];
  const items = payload.items || payload.linescores || [];
  if (!items.length) return [];

  const rows = items.map((item: any, i: number) => ({
    period: i + 1,
    ...flattenScalarOneDeep(item),
  }));
  return normalize(rows);
}

// ===========================================================================
// 15. Event plays
// ===========================================================================

/**
 * Parse an event plays response into one row per play (from `items[]`).
 *
 * `team_id`, `athlete_id` and `athlete2_id` come from the play's ESPN links: its team and the first two
 * entries of `participants`, in ESPN's order, which differs by sport (shooter then assister in basketball,
 * pitcher then batter in baseball); the entry's role is left out. They are decimal strings, null when the
 * play has no such link, and a play that carries one of these columns itself keeps its own.
 */
export function parse_event_plays(payload: any): ParserRow[] {
  if (!payload) return [];
  const listed = payload.items || payload.plays;
  const items = Array.isArray(listed) ? listed.filter(isPlainObject) : [];
  if (!items.length) return [];
  const pages = int(payload.pageCount);
  if (pages !== null && pages > 1) {
    warn(
      `ESPN returned page ${payload.pageIndex ?? "?"} of ${pages} (${items.length} of ${payload.count ?? "?"} plays); pass { page: n } to fetch the rest`,
      ESPN_PAGE_TRUNCATED_CODE,
    );
  }

  // Drop keys that are too deeply nested or too large for a flat frame.
  const skip = new Set(["participants", "athletesInvolved", "drive"]);

  const rows: Record<string, any>[] = [];
  const links: Record<string, string | null>[] = [];
  for (const play of items) {
    const row: Record<string, any> = {};
    for (const [k, v] of Object.entries(play)) {
      if (skip.has(k)) continue;
      if (isScalar(v)) {
        row[k] = v;
      } else if (isPlainObject(v)) {
        for (const [k2, v2] of Object.entries(v as Record<string, any>)) {
          if (isScalar(v2)) {
            row[`${k}_${k2}`] = v2;
          } else if (isPlainObject(v2)) {
            for (const [k3, v3] of Object.entries(v2 as Record<string, any>)) {
              if (isScalar(v3)) row[`${k}_${k2}_${k3}`] = v3;
            }
          }
        }
      } else if (Array.isArray(v)) {
        row[k] = String(v);
      }
    }
    rows.push(row);
    const people = Array.isArray(play.participants) ? play.participants.filter(isPlainObject) : [];
    links.push({
      team_id: refId(play.team, "teams"),
      athlete_id: refId(people[0]?.athlete, "athletes"),
      athlete2_id: refId(people[1]?.athlete, "athletes"),
    });
  }

  const out = normalize(rows);
  for (const col of ["team_id", "athlete_id", "athlete2_id"]) {
    out.forEach((row, i) => {
      if (!(col in row)) row[col] = links[i][col];
    });
  }
  return out;
}

// ===========================================================================
// Generic Core v2 paginated items
// ===========================================================================

// Keys that hold the row list in ESPN paginated / list payloads. Tried in
// priority order — the first one that resolves to a non-empty list is the
// row source.
const LIST_PAYLOAD_KEYS = ["items", "entries", "events", "athletes"];

/**
 * Generic parser for any ESPN paginated / list response. Walks
 * `LIST_PAYLOAD_KEYS` in order and flattens the first key that resolves to a
 * non-empty array. Core v2 `$ref`-only items yield a frame with a single
 * `_ref` (`$ref` → snake-cased) column — this parser does NOT auto-resolve.
 */
export function parse_items(payload: any): ParserRow[] {
  if (!payload || !isPlainObject(payload)) return [];
  let rows: any[] | null = null;
  for (const key of LIST_PAYLOAD_KEYS) {
    const candidate = payload[key];
    if (Array.isArray(candidate) && candidate.length) {
      rows = candidate;
      break;
    }
  }
  if (rows === null) return [];
  return normalize(rows);
}

/** Parse a Site v2 `transactions` response into one row per transaction, the team flattened (sdv-py `parse_transactions`). */
export function parse_transactions(payload: any): ParserRow[] {
  return normalize(objects(isPlainObject(payload) ? payload.transactions : null));
}

// ===========================================================================
// Team-scoped Site v2 payloads
// ===========================================================================

/** Parse a Site v2 `team/{id}/schedule` response into one row per event. */
export function parse_team_schedule(payload: any): ParserRow[] {
  if (!payload || !isPlainObject(payload)) return [];
  const events = payload.events;
  if (!Array.isArray(events) || !events.length) return [];
  return normalize(events);
}

/**
 * Parse a Site v2 `team/{id}/roster` response into one row per athlete.
 * Handles both the flat shape (NBA/WNBA/MBB/WBB/CFB — `athletes` is a list of
 * athlete dicts) and the position-grouped shape (MLB/NFL/NHL — `athletes` is a
 * list of `{position, items:[...]}` groups, unrolled with a `position_group`
 * column carried from the parent).
 */
export function parse_team_roster(payload: any): ParserRow[] {
  if (!payload || !isPlainObject(payload)) return [];
  const athletes = payload.athletes;
  if (!Array.isArray(athletes) || !athletes.length) return [];

  const first = athletes[0] || {};
  const isGrouped =
    isPlainObject(first) && "position" in first && Array.isArray(first.items);

  if (isGrouped) {
    const rows: Record<string, any>[] = [];
    for (const group of athletes) {
      if (!isPlainObject(group)) continue;
      const groupName = group.position;
      for (const player of group.items || []) {
        if (!isPlainObject(player)) continue;
        rows.push({ position_group: groupName, ...player });
      }
    }
    if (!rows.length) return [];
    return normalize(rows);
  }
  return normalize(athletes);
}

// ===========================================================================
// News / injuries (Site v2 league-wide + team / athlete scoped)
// ===========================================================================

/** Parse a Site v2 `news` response into one row per article. */
export function parse_news(payload: any): ParserRow[] {
  if (!payload || !isPlainObject(payload)) return [];
  const articles = payload.articles;
  if (!Array.isArray(articles) || !articles.length) return [];
  return normalize(articles);
}

/**
 * Parse a Site v2 `injuries` response into one row per team that has injuries
 * reported. The nested per-player `injuries` sub-list is stringified (kept as a
 * single column) — the outer rows are per team.
 */
export function parse_injuries(payload: any): ParserRow[] {
  if (!payload || !isPlainObject(payload)) return [];
  const teams = payload.injuries;
  if (!Array.isArray(teams) || !teams.length) return [];
  return normalize(teams);
}

// ===========================================================================
// Site v2 summary — multi-section dispatcher + per-section parsers
// ===========================================================================

/** Flatten a single dict to a one-row frame; `[]` on empty / non-dict. */
function singleRow(payloadDict: any): Record<string, any>[] {
  if (!isPlainObject(payloadDict) || Object.keys(payloadDict).length === 0) return [];
  return normalize([payloadDict]);
}

/** Flatten a list-of-dicts to one row per item; `[]` on empty / non-list. */
function rowPerItem(items: any): Record<string, any>[] {
  if (!Array.isArray(items) || !items.length) return [];
  return normalize(items);
}

/** Extract per-athlete boxscore stats from `boxscore.players`. */
export function parse_summary_boxscore_player(payload: any): ParserRow[] {
  if (!isPlainObject(payload)) return [];
  const bs = payload.boxscore || {};
  const teams = bs.players || [];
  if (!Array.isArray(teams) || !teams.length) return [];
  const teamStats = objects(bs.teams).flatMap((t) => objects(t.statistics));

  const rows: Record<string, any>[] = [];
  for (const entry of teams) {
    const team = (entry || {}).team || {};
    const teamRowBase = {
      team_id: team.id,
      team_abbreviation: team.abbreviation,
      team_display_name: team.displayName,
      team_location: team.location,
    };
    for (const statBlock of entry.statistics || []) {
      const keys: string[] = [statBlock.keys, statBlock.names].find((k) => k?.length) ?? labelKeys(statBlock, teamStats);
      for (const athleteRow of statBlock.athletes || []) {
        const ath = athleteRow.athlete || {};
        const row: Record<string, any> = {
          ...teamRowBase,
          athlete_id: ath.id,
          athlete_display_name: ath.displayName,
          athlete_short_name: ath.shortName,
          athlete_jersey: ath.jersey,
          athlete_position: (ath.position || {}).abbreviation,
          starter: athleteRow.starter,
          active: athleteRow.active,
          did_not_play: athleteRow.didNotPlay,
          ejected: athleteRow.ejected,
          reason: athleteRow.reason,
        };
        const stats = athleteRow.stats || [];
        const n = Math.min(keys.length, stats.length);
        for (let i = 0; i < n; i++) row[keys[i]] = stats[i];
        // rugby union and league: named statistics in the athlete's own blocks
        for (const block of objects(athleteRow.statistics)) {
          for (const s of objects(block.stats)) if (s.name) row[s.name] = s.value ?? null;
        }
        rows.push(row);
      }
    }
  }

  if (!rows.length) return [];
  return normalize(rows);
}

/**
 * Column names for a player block with `labels` and `descriptions` but no `keys` (the AFL; sdv-py `_label_keys`):
 * the team statistic's name for the same abbreviation or label (`K` -> `kicks`), else the description (`free_kicks_against`).
 */
function labelKeys(block: any, teamStats: any[]): string[] {
  const named = new Map<string, string>();
  for (const k of ["label", "abbreviation"]) for (const s of teamStats) if (s.name) named.set(String(s[k]), String(s.name));
  return (Array.isArray(block.labels) ? block.labels : []).map((label: unknown, i: number) => {
    const text = String(block.descriptions?.[i] ?? label);
    return named.get(String(label)) ?? named.get(text) ?? text.trim().toLowerCase().replaceAll(" ", "_");
  });
}

/** Extract per-team boxscore stats from `boxscore.teams`. */
export function parse_summary_boxscore_team(payload: any): ParserRow[] {
  if (!isPlainObject(payload)) return [];
  const bs = payload.boxscore || {};
  const teams = bs.teams || [];
  if (!Array.isArray(teams) || !teams.length) return [];

  const rows: Record<string, any>[] = [];
  for (const entry of teams) {
    const team = (entry || {}).team || {};
    const teamRowBase = {
      team_id: team.id,
      team_abbreviation: team.abbreviation,
      team_display_name: team.displayName,
      home_away: entry.homeAway,
      display_order: entry.displayOrder,
    };
    let stats = entry.statistics || [];
    // rugby union and league: one `general` group holds the list
    if (stats.length === 1 && stats[0]?.name === "general") stats = stats[0].stats || [];
    for (const stat of stats) {
      rows.push({
        ...teamRowBase,
        stat_name: stat.name,
        stat_label: stat.label || stat.shortDisplayName,
        stat_display_value: stat.displayValue,
        stat_value: stat.value,
      });
    }
  }

  if (!rows.length) return [];
  return normalize(rows);
}

/** Extract the play-by-play list from `payload["plays"]`. */
export function parse_summary_plays(payload: any): ParserRow[] {
  if (!isPlainObject(payload)) return [];
  const plays = payload.plays;
  if (!Array.isArray(plays) || !plays.length) return [];
  return normalize(plays);
}

/** Extract win-probability over time from `payload["winprobability"]`. */
export function parse_summary_winprobability(payload: any): ParserRow[] {
  if (!isPlainObject(payload)) return [];
  const wp = payload.winprobability;
  if (!Array.isArray(wp) || !wp.length) return [];
  return normalize(wp);
}

/** Extract per-game stat leaders from `payload["leaders"]`. */
export function parse_summary_leaders(payload: any): ParserRow[] {
  if (!isPlainObject(payload)) return [];
  const teams = payload.leaders;
  if (!Array.isArray(teams) || !teams.length) return [];

  const rows: Record<string, any>[] = [];
  for (const teamEntry of teams) {
    const team = (teamEntry || {}).team || {};
    const teamRowBase = {
      team_id: team.id,
      team_abbreviation: team.abbreviation,
    };
    for (const category of teamEntry.leaders || []) {
      const catName = category.name;
      const catDisplay = category.displayName;
      for (const leader of category.leaders || []) {
        const ath = leader.athlete || {};
        rows.push({
          ...teamRowBase,
          category_name: catName,
          category_display_name: catDisplay,
          athlete_id: ath.id,
          athlete_display_name: ath.displayName,
          athlete_position: (ath.position || {}).abbreviation,
          value: leader.value,
          display_value: leader.displayValue,
          main_stat: leader.mainStat,
          summary: leader.summary,
        });
      }
    }
  }

  if (!rows.length) return [];
  return normalize(rows);
}

/** Extract venue + attendance from `payload["gameInfo"]`. */
export function parse_summary_game_info(payload: any): ParserRow[] {
  const info = (payload || {}).gameInfo || {};
  if (!Object.keys(info).length) return [];
  const flat: Record<string, any> = { attendance: info.attendance };
  const venue = info.venue || {};
  for (const [k, v] of Object.entries(venue)) {
    if (isScalar(v)) {
      flat[`venue_${k}`] = v;
    } else if (isPlainObject(v)) {
      for (const [k2, v2] of Object.entries(v as Record<string, any>)) {
        if (isScalar(v2)) flat[`venue_${k}_${k2}`] = v2;
      }
    }
  }
  return singleRow(flat);
}

/** Extract the per-game officials list from `gameInfo.officials`. */
export function parse_summary_officials(payload: any): ParserRow[] {
  const officials = ((payload || {}).gameInfo || {}).officials;
  return rowPerItem(officials);
}

/** Extract the single-row game header from `payload["header"]`. */
export function parse_summary_header(payload: any): ParserRow[] {
  return singleRow(isPlainObject(payload) ? payload.header : null);
}

/** Extract head-to-head season series from `payload["seasonseries"]`. */
export function parse_summary_season_series(payload: any): ParserRow[] {
  return rowPerItem((payload || {}).seasonseries);
}

/** Extract per-team ATS records from `payload["againstTheSpread"]`. */
export function parse_summary_against_the_spread(payload: any): ParserRow[] {
  const teams = (payload || {}).againstTheSpread;
  if (!Array.isArray(teams) || !teams.length) return [];
  const rows: Record<string, any>[] = [];
  for (const entry of teams) {
    const team = (entry || {}).team || {};
    const teamBase = {
      team_id: team.id,
      team_abbreviation: team.abbreviation,
      team_display_name: team.displayName,
    };
    for (const rec of entry.records || []) {
      const row: Record<string, any> = { ...teamBase };
      for (const [k, v] of Object.entries(rec || {})) {
        if (isScalar(v)) {
          row[k] = v;
        } else if (isPlainObject(v)) {
          for (const [k2, v2] of Object.entries(v as Record<string, any>)) {
            if (isScalar(v2)) row[`${k}_${k2}`] = v2;
          }
        }
      }
      rows.push(row);
    }
  }
  if (!rows.length) return [];
  return normalize(rows);
}

/** Extract a standings snapshot from `payload["standings"]`. */
export function parse_summary_standings(payload: any): ParserRow[] {
  const st = (payload || {}).standings || {};
  const groups = st.groups || [];
  if (!Array.isArray(groups) || !groups.length) return [];
  const rows: Record<string, any>[] = [];
  for (const grp of groups) {
    if (!isPlainObject(grp)) continue;
    const grpBase = {
      group_header: grp.header,
      conference_header: grp.conferenceHeader,
      division_header: grp.divisionHeader,
    };
    for (const entry of (grp.standings || {}).entries || []) {
      const row: Record<string, any> = { ...grpBase };
      const teamField = entry.team;
      row.team_id = entry.id;
      row.team_uid = entry.uid;
      row.team_location = typeof teamField === "string" ? teamField : null;
      if (isPlainObject(teamField)) {
        row.team_abbreviation = teamField.abbreviation;
        row.team_display_name = teamField.displayName;
      }
      for (const stat of entry.stats || []) {
        const key = stat.name || stat.type;
        if (key) row[key] = stat.displayValue !== undefined ? stat.displayValue : stat.value;
      }
      rows.push(row);
    }
  }
  if (!rows.length) return [];
  return normalize(rows);
}

/** Extract TV broadcast info from `payload["broadcasts"]`. */
export function parse_summary_broadcasts(payload: any): ParserRow[] {
  return rowPerItem((payload || {}).broadcasts);
}

/** Extract the game format from `payload["format"]`. */
export function parse_summary_format(payload: any): ParserRow[] {
  return singleRow(isPlainObject(payload) ? payload.format : null);
}

/** Extract pre-game odds / picks from `payload["pickcenter"]`. */
export function parse_summary_pickcenter(payload: any): ParserRow[] {
  return rowPerItem((payload || {}).pickcenter);
}

/** Extract odds entries from `payload["odds"]`. */
export function parse_summary_odds(payload: any): ParserRow[] {
  return rowPerItem((payload || {}).odds);
}

/** Extract the recap article metadata from `payload["article"]`. */
export function parse_summary_article(payload: any): ParserRow[] {
  return singleRow(isPlainObject(payload) ? payload.article : null);
}

/** Extract per-team injuries from `payload["injuries"]`. */
export function parse_summary_injuries(payload: any): ParserRow[] {
  return rowPerItem((payload || {}).injuries);
}

/** Extract the embedded news feed from `payload["news"].articles`. */
export function parse_summary_news(payload: any): ParserRow[] {
  const news = (payload || {}).news || {};
  return rowPerItem(news.articles);
}

/**
 * Parse an ESPN fitt-v3 `powerindex` payload into one row per team (team-season
 * FPI). Faithful port of sdv-py's `parse_fpi`: the per-team `categories` blocks
 * carry POSITIONAL `values` and a null `names`, so labels come from the top-level
 * `categories` metadata, zipped by index with a length guard (a short value array
 * must not shift later labels). A name repeated across categories (`fpirank` in
 * both `fpi` and `resume`) gets the category appended instead of overwriting.
 */
export function parse_fpi(payload: any): ParserRow[] {
  const teams = (payload || {}).teams;
  if (!Array.isArray(teams) || teams.length === 0) return [];
  const namesByCat: Record<string, any[]> = {};
  for (const c of (payload || {}).categories || []) namesByCat[c?.name] = c?.names || [];
  const rows = teams.map((entry: any) => {
    const tm = entry?.team || {};
    const row: Record<string, any> = {
      team_id: tm.id,
      team_uid: tm.uid,
      team_abbreviation: tm.abbreviation,
      team_display_name: tm.displayName,
      team_short_display_name: tm.shortDisplayName,
      team_nickname: tm.nickname,
    };
    for (const cat of entry?.categories || []) {
      const names = cat.names || namesByCat[cat.name] || [];
      const values = cat.values || [];
      const n = Math.min(names.length, values.length);
      for (let i = 0; i < n; i++) {
        let key = pyUnderscore(String(names[i]));
        if (key in row) key = `${key}_${pyUnderscore(String(cat.name ?? "x"))}`;
        row[key] = values[i];
      }
    }
    // pandas.json_normalize puts the flattened nested `season` object last.
    row.season = payload.requestedSeason;
    return row;
  });
  return normalize(rows);
}

/** Generic single-row flattener for any ESPN single-entity payload. */
export function parse_single_entity(payload: any): ParserRow[] {
  return singleRow(isPlainObject(payload) ? payload : null);
}

/** Extract per-drive context from `payload["drives"].previous` (NFL/CFB). */
export function parse_summary_drives(payload: any): ParserRow[] {
  const drives = (payload || {}).drives || {};
  const previous = isPlainObject(drives) ? drives.previous : null;
  return rowPerItem(previous);
}

/** Extract the scoring-plays summary from `payload["scoringPlays"]`. */
export function parse_summary_scoring_plays(payload: any): ParserRow[] {
  return rowPerItem((payload || {}).scoringPlays);
}

/** Explode NFL/CFB `drives.previous[].plays[]` into long-form rows. */
export function parse_summary_drive_plays(payload: any): ParserRow[] {
  const drives = (payload || {}).drives || {};
  const previous = isPlainObject(drives) ? drives.previous : null;
  if (!Array.isArray(previous) || !previous.length) return [];
  const rows: Record<string, any>[] = [];
  previous.forEach((drive: any, idx: number) => {
    if (!isPlainObject(drive)) return;
    const driveId = drive.id;
    const driveSeq = idx + 1;
    for (const play of drive.plays || []) {
      if (!isPlainObject(play)) continue;
      rows.push({ drive_id: driveId, drive_sequence: driveSeq, ...play });
    }
  });
  return rowPerItem(rows);
}

// Map summary section name -> parser. Used by parse_summary() and exposed so
// callers can introspect the section list. Keys verbatim from the Python
// `SUMMARY_SECTION_PARSERS` (21 sections).
export const SUMMARY_SECTION_PARSERS: Record<string, ParserFn> = {
  boxscore_player: parse_summary_boxscore_player,
  boxscore_team: parse_summary_boxscore_team,
  plays: parse_summary_plays,
  winprobability: parse_summary_winprobability,
  leaders: parse_summary_leaders,
  game_info: parse_summary_game_info,
  officials: parse_summary_officials,
  header: parse_summary_header,
  season_series: parse_summary_season_series,
  against_the_spread: parse_summary_against_the_spread,
  standings: parse_summary_standings,
  broadcasts: parse_summary_broadcasts,
  format: parse_summary_format,
  pickcenter: parse_summary_pickcenter,
  odds: parse_summary_odds,
  article: parse_summary_article,
  injuries: parse_summary_injuries,
  news: parse_summary_news,
  // NFL / CFB only — return zero-row frames for other sports
  drives: parse_summary_drives,
  drive_plays: parse_summary_drive_plays,
  scoring_plays: parse_summary_scoring_plays,
};

/**
 * Dispatcher: parse one section of a Site v2 summary payload.
 *
 * With `section` omitted, returns an object of every parsable sub-frame keyed
 * by section name (21 sections). With `section="<name>"`, returns just that one
 * parser's rows. An unknown section name throws.
 */
export function parse_summary(
  payload: any,
  section?: string
): ParserRow[] | Record<string, ParserRow[]> {
  if (section !== undefined) {
    if (!(section in SUMMARY_SECTION_PARSERS)) {
      const valid = Object.keys(SUMMARY_SECTION_PARSERS).sort();
      throw new Error(
        `Unknown summary section '${section}'. Choose one of ${JSON.stringify(
          valid
        )} or omit section for the full dict.`
      );
    }
    return SUMMARY_SECTION_PARSERS[section](payload);
  }
  const out: Record<string, Record<string, any>[]> = {};
  for (const [name, fn] of Object.entries(SUMMARY_SECTION_PARSERS)) {
    out[name] = fn(payload);
  }
  return out;
}

// ===========================================================================
// ESPN CDN (cdn.espn.com/core/{league}/{page}?xhr=1) page payloads
// ===========================================================================
//
// Port of the CDN parsers in sdv-py's _common_espn_parsers.py (#681): the pages
// embed payloads the parsers above already read (a Site v2 summary, scoreboard
// events), and the rankings page is parsed into one row per poll entry.

/** The `content` block of a CDN page payload, or `{}`. */
function cdnContent(payload: any): any {
  const content = isPlainObject(payload) ? payload.content : undefined;
  return isPlainObject(content) ? content : {};
}

/**
 * Parse a CDN `playbyplay` / `boxscore` page: its `gamepackageJSON` block is a
 * Site v2 summary payload, so this is {@link parse_summary} run on that block
 * (an object of every sub-frame, or the one `section`). A page without it yields
 * empty sub-frames. The page's `__gamepackage__.playerHash` is not parsed.
 */
export function parse_cdn_game(
  payload: any,
  section?: string
): ParserRow[] | Record<string, ParserRow[]> {
  const gp = isPlainObject(payload) ? payload.gamepackageJSON : undefined;
  return parse_summary(isPlainObject(gp) ? gp : {}, section);
}

/** Parse a CDN `scoreboard` page: its `content.sbData` block is a Site v2 scoreboard. */
export function parse_cdn_scoreboard(payload: any): ParserRow[] {
  const sb = cdnContent(payload).sbData;
  return parse_scoreboard(isPlainObject(sb) ? sb : {});
}

/**
 * Parse a CDN `schedule` page: `content.schedule` maps a `YYYYMMDD` key to that
 * day's block, whose `games` are scoreboard events; every day's games become one
 * frame of {@link parse_scoreboard} rows.
 */
export function parse_cdn_schedule(payload: any): ParserRow[] {
  const sch = cdnContent(payload).schedule;
  const days: any[] = isPlainObject(sch) ? Object.values(sch) : [];
  const games = days
    .filter(isPlainObject)
    .flatMap((day) => (Array.isArray(day.games) ? day.games : []))
    .filter(isPlainObject);
  return parse_scoreboard({ events: games });
}

const CDN_RANKINGS_LEAD = ["poll_id", "poll_name", "poll_short_name", "ranked", "team_id"];

/**
 * Parse a CDN `rankings` page into one row per (poll, team): each poll's `ranks`
 * (`ranked: true`) and `others` (teams receiving votes, `ranked: false`).
 * `team_id` is a string, like every other ESPN team id these parsers emit, read
 * from the team page URL (null on vote-receiving rows and unlinked teams); `poll_id`
 * is a decimal string too (the v4 id rule). Rows are rectangular: a column an
 * entry lacks is `null`.
 */
export function parse_cdn_rankings(payload: any): ParserRow[] {
  const data = cdnContent(payload).data;
  const polls = isPlainObject(data) ? data.rankings : undefined;
  const rows: Record<string, any>[] = [];
  for (const poll of Array.isArray(polls) ? polls : []) {
    if (!isPlainObject(poll)) continue;
    const head = { poll_id: poll.id, poll_name: poll.name, poll_short_name: poll.short_name };
    for (const [ranked, key] of [[true, "ranks"], [false, "others"]] as const) {
      for (const entry of Array.isArray(poll[key]) ? poll[key] : []) {
        if (isPlainObject(entry)) rows.push({ ...head, ranked, ...entry });
      }
    }
  }
  if (!rows.length) return [];
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const rest = cols.map(pyUnderscore).filter((c) => !CDN_RANKINGS_LEAD.includes(c));
  const tidy = rows.map((r) => {
    const snaked: Record<string, any> = {};
    for (const c of cols) snaked[pyUnderscore(c)] = r[c] ?? null;
    const url = snaked.team_url;
    const m = typeof url === "string" ? /\/id\/(\d+)/.exec(url) : null;
    const out: Record<string, any> = {};
    for (const c of CDN_RANKINGS_LEAD) out[c] = c === "team_id" ? (m ? m[1] : null) : snaked[c] ?? null;
    for (const c of rest) out[c] = snaked[c];
    return out;
  });
  return idColumnsToStrings(tidy);
}

/** An integer or decimal-integer string as a number, else `null` (sdv-py's non-strict Utf8 -> Int64 cast). */
function intOrNull(v: unknown): number | null {
  const s = typeof v === "number" ? String(v) : typeof v === "string" ? v.trim() : "";
  return /^-?\d+$/.test(s) ? Number(s) : null;
}

/** `v` as a record when it is a plain object, else `{}`. */
function rec(v: unknown): Record<string, unknown> {
  return isPlainObject(v) ? (v as Record<string, unknown>) : {};
}

/**
 * Parse a Site v2 `rankings` payload into one row per (poll, team). Port of sdv-py's
 * `parse_rankings`. The top-level `rankings` list holds one poll per entry (AP,
 * Coaches, FCS, USCHO, ...), each with `ranks` (`ranked: true`) and `others` (teams
 * receiving votes, `ranked: false`); `droppedOut` is not emitted (it lists last
 * week's teams, most of which reappear under `others`). `rank` is null on the
 * vote-receiving rows (ESPN ships `0`); `previous_rank` keeps ESPN's `0` for a team
 * unranked in the previous poll. `week` is the poll's week within its `season_type`
 * (`occurrence.value`, the week ESPN's own Core v2 rankings URL uses). `poll_id` and
 * `team_id` are decimal strings (the v4 id rule). Rows are rectangular.
 */
export function parse_rankings(payload: unknown): ParserRow[] {
  const polls = rec(payload).rankings;
  const rows: Record<string, unknown>[] = [];
  for (const p of Array.isArray(polls) ? polls : []) {
    if (!isPlainObject(p)) continue;
    const poll = rec(p);
    const season = rec(poll.season);
    const occurrence = rec(poll.occurrence);
    const head = {
      poll_id: poll.id ?? null,
      poll_name: poll.name ?? null,
      poll_short_name: poll.shortName ?? null,
      poll_type: poll.type ?? null,
      season: season.year ?? null,
      season_type: rec(season.type).type ?? null,
      week: intOrNull(occurrence.value),
      week_display: occurrence.displayValue ?? null,
      poll_date: poll.date ?? null,
    };
    for (const [ranked, key] of [[true, "ranks"], [false, "others"]] as const) {
      const entries = poll[key];
      for (const e of Array.isArray(entries) ? entries : []) {
        if (!isPlainObject(e)) continue;
        const entry = rec(e);
        const team = rec(entry.team);
        rows.push({
          ...head,
          ranked,
          team_id: team.id ?? null,
          rank: ranked ? entry.current ?? null : null,
          previous_rank: entry.previous ?? null,
          points: entry.points ?? null,
          first_place_votes: entry.firstPlaceVotes ?? null,
          trend: entry.trend ?? null,
          record_summary: entry.recordSummary ?? null,
          team_uid: team.uid ?? null,
          team_location: team.location ?? null,
          team_name: team.name ?? null,
          team_nickname: team.nickname ?? null,
          team_abbreviation: team.abbreviation ?? null,
          // ESPN ships the literal string "NULL" for some teams with no color.
          team_color: team.color === "NULL" ? null : team.color ?? null,
          team_logo: team.logo ?? null,
          last_updated: entry.lastUpdated ?? null,
        });
      }
    }
  }
  return idColumnsToStrings(rows);
}

// ===========================================================================
// Endpoint -> parser registry
// ===========================================================================
//
// ---------------------------------------------------------------------------
// Golf (scope: golf). A golf event is a field of players, not a home/away pair, so
// the generic scoreboard parser does not fit. Port of sdv-py
// `golf_espn_parsers.parse_golf_leaderboard` (registry entry `parse_leaderboard`).
// ---------------------------------------------------------------------------

/** Rounds kept as columns; a 54-hole event (LIV) leaves `round_4` null. */
const GOLF_ROUNDS = 4;
const GOLF_ROUND_KEYS = Array.from({ length: GOLF_ROUNDS }, (_, i) => `round_${i + 1}`);
const dict = (v: any): Record<string, any> => (v && typeof v === "object" && !Array.isArray(v) ? v : {});

/** `"-12"` -> -12, `"E"` -> 0, `"+3"` -> 3; anything else (`"-"`, `"--"`, null) -> null. */
function golfToPar(display: unknown): number | null {
  if (typeof display !== "string") return null;
  const text = display.trim();
  if (text.toUpperCase() === "E") return 0;
  return /^[+-]?\d+$/.test(text) ? parseInt(text.replace(/^\+/, ""), 10) : null;
}

/** `round_<n>` strokes + `round_<n>_to_par`; an unplayed round (value 0, to-par "-") is null, playoff lines skipped. */
function golfRounds(linescores: unknown): Record<string, any> {
  const out: Record<string, any> = {};
  for (const line of Array.isArray(linescores) ? linescores : []) {
    if (!line || typeof line !== "object" || line.isPlayoff === true) continue;
    const period = line.period;
    if (!Number.isInteger(period) || period < 1 || period > GOLF_ROUNDS) continue;
    const value = line.value;
    const played = typeof value === "number" && value > 0;
    out[`round_${period}`] = played ? Math.trunc(value) : null;
    out[`round_${period}_to_par`] = played ? line.displayValue : null;
  }
  return out;
}

/** Holes completed in the current round (`thru`, else from `hole`/`startHole`; 18 for a playoff player). */
function golfThru(status: Record<string, any>, inPlayoff: boolean): any {
  if (inPlayoff) return 18;
  if ("thru" in status) return status.thru;
  const { hole, startHole } = status;
  if (Number.isInteger(hole) && Number.isInteger(startHole) && startHole >= 1 && startHole <= 18) {
    return ((((hole - startHole) % 18) + 18) % 18) + 1;
  }
  return hole;
}

function golfStat(statistics: unknown, name: string): any {
  for (const s of Array.isArray(statistics) ? statistics : []) {
    if (s && typeof s === "object" && s.name === name) return s.value;
  }
  return null;
}

function golfPlayerRow(event: Record<string, any>, comp: Record<string, any>): ParserRow {
  const athlete = dict(comp.athlete);
  const status = dict(comp.status);
  const position = dict(status.position);
  // A player off the board (missed cut, withdrawn) is listed as "-": no position, no tie.
  const shown = position.displayName;
  const onBoard = typeof shown === "string" && shown !== "" && shown !== "-";
  const score = comp.score;
  // scoreboard ships `score` as the to-par string; leaderboard as {value: strokes, displayValue: to-par}
  const isScoreObj = score && typeof score === "object" && !Array.isArray(score);
  const toParDisplay = isScoreObj ? score.displayValue : score;
  const rounds = golfRounds(comp.linescores);
  let strokes = isScoreObj ? score.value : null;
  if (strokes == null) {
    const played = GOLF_ROUND_KEYS.map((k) => rounds[k]).filter((v) => v != null);
    strokes = played.length ? played.reduce((a, b) => a + b, 0) : null;
  }
  const playerId = comp.id || athlete.id;
  const inPlayoff = status.playoff === true;
  const statusType = dict(status.type);
  const row: ParserRow = {
    event_id: event.id != null ? String(event.id) : null,
    event_name: event.name ?? null,
    event_date: event.date ?? null,
    event_status: dict(dict(event.status).type).name ?? null,
    player_id: playerId != null ? String(playerId) : null,
    player_name: athlete.displayName || athlete.fullName || null,
    player_short_name: athlete.shortName ?? null,
    country: dict(athlete.flag).alt ?? null,
    amateur: ("amateur" in comp ? comp.amateur : athlete.amateur) ?? null,
    sort_order: ("sortOrder" in comp ? comp.sortOrder : comp.order) ?? null,
    position: onBoard ? shown : null,
    position_is_tie: onBoard ? position.isTie ?? null : null,
    player_status: statusType.name ?? null,
    player_status_abbr: statusType.shortDetail ?? null,
    playoff: Object.keys(status).length ? inPlayoff : null,
    thru: golfThru(status, inPlayoff) ?? null,
    to_par: golfToPar(toParDisplay),
    to_par_display: typeof toParDisplay === "string" ? toParDisplay : null,
    total_strokes: typeof strokes === "number" && strokes > 0 ? Math.trunc(strokes) : null,
  };
  for (const k of GOLF_ROUND_KEYS) row[k] = rounds[k] ?? null;
  for (const k of GOLF_ROUND_KEYS) row[`${k}_to_par`] = rounds[`${k}_to_par`] ?? null;
  row.earnings = comp.earnings ?? null;
  row.cup_points = golfStat(comp.statistics, "cupPoints");
  return row;
}

/**
 * Golf `leaderboard` (and golf `scoreboard`) payload -> one row per player per event,
 * sorted by `event_id` then `sort_order` (nulls last). The leaderboard adds the displayed
 * position (`T5`), tie flag, player status, holes completed, playoff flag, total strokes,
 * earnings and cup points; columns the payload does not carry are null. ESPN files a WD and
 * a DQ under `STATUS_CUT`: only `player_status_abbr` tells them apart. Never throws.
 */
export function parse_leaderboard(payload: any): ParserRow[] {
  const rows: ParserRow[] = [];
  const events = payload && typeof payload === "object" ? payload.events : null;
  for (const event of Array.isArray(events) ? events : []) {
    if (!event || typeof event !== "object" || Array.isArray(event)) continue;
    for (const competition of Array.isArray(event.competitions) ? event.competitions : []) {
      const competitors = dict(competition).competitors;
      for (const comp of Array.isArray(competitors) ? competitors : []) {
        if (comp && typeof comp === "object" && !Array.isArray(comp)) rows.push(golfPlayerRow(event, comp));
      }
    }
  }
  const cmp = (a: any, b: any): number => (a == null ? (b == null ? 0 : 1) : b == null ? -1 : a < b ? -1 : a > b ? 1 : 0);
  rows.sort((a, b) => cmp(a.event_id, b.event_id) || cmp(a.sort_order, b.sort_order));
  return rows;
}

// ---------------------------------------------------------------------------
// Per-sport parsers for MMA, racing and tennis (sdv-py `_SPORT_PARSER_OVERRIDES`): their shared readers.
// Every column is always present, null where ESPN sends nothing; `[]` for a malformed payload.
// ---------------------------------------------------------------------------

/** A non-blank string, trimmed, else null (ESPN writes a missing label as `""`). */
const label = (v: any): string | null => (typeof v === "string" ? v.trim() || null : null);
/** The path part after `/<segment>/` in a Core v2 link, kept whole (`"189-2026"`), or null (sdv-py `_ref_part`). */
const refPart = (node: any, segment: string): string | null =>
  refUrl(node)?.match(new RegExp(`/${segment}/([^/?]+)`))?.[1] ?? null;
/** {@link refPart} when the whole part is an integer id, else null (sdv-py `_ref_int`). */
const refInt = (node: any, segment: string): string | null => intText(refPart(node, segment));

/** The `order` 1 and 2 competitors of a match or bout; ESPN has no home and away in these sports. */
const twoSides = (match: any): any[] => objects(match.competitors).filter((c) => c.order === 1 || c.order === 2);
const sideOf = (sides: any[], n: number): Record<string, any> => dict(sides.filter((c) => c.order === n).at(-1));
/**
 * Side `n`'s columns: null without one, and where ESPN repeats an `order` the later side's cells over the
 * earlier's (sdv-py `row.update`). `render` leaves a cell `undefined` when the side has no such line at all.
 */
function sideRow(sides: any[], n: number, render: (side: any, n: number) => Record<string, any>): ParserRow {
  const row: ParserRow = {};
  for (const side of [{}, ...sides.filter((c) => c.order === n)]) {
    for (const [col, v] of Object.entries(render(side, n))) if (v !== undefined || !(col in row)) row[col] = v ?? null;
  }
  return row;
}
/** 1 or 2, the side ESPN flags as the winner; null before a result, for a draw and for a no contest. */
const winnerSide = (sides: any[]): number | null => sides.find((c) => c.winner === true)?.order ?? null;
/** `status.type.name` (`STATUS_FINAL`). */
const statusName = (node: any): string | null => dict(dict(node.status).type).name ?? null;

/**
 * A page envelope's `count` / `page_count`, warning when later pages hold more (sdv-py `_page`). `paged`: the
 * wrapper takes `page`, so the warning names it.
 */
function pageInfo(envelope: any, returned: number, what: string, paged = true): { count: number | null; page_count: number | null } {
  const pages = intCell(envelope.pageCount);
  const index = intCell(envelope.pageIndex);
  if (returned && pages !== null && index !== null && index < pages) {
    warn(
      `ESPN returned page ${index} of ${pages} (${returned} of ${envelope.count ?? "?"} ${what}); ` +
        (paged ? "pass { page: n } to fetch the rest" : "this wrapper takes no page param"),
      ESPN_PAGE_TRUNCATED_CODE
    );
  }
  return { count: intCell(envelope.count), page_count: pages };
}

/** `[row, extra]` pairs -> rows with every row's extra columns, in first-seen order, null where a row has none. */
function widen(pairs: [ParserRow, Record<string, number | null>][]): ParserRow[] {
  const columns = [...new Set(pairs.flatMap(([, extra]) => Object.keys(extra)))];
  return pairs.map(([row, extra]) => ({ ...row, ...Object.fromEntries(columns.map((c) => [c, extra[c] ?? null])) }));
}

// ---------------------------------------------------------------------------
// MMA (scope: mma). Ports of sdv-py `mma_espn_parsers`. An event is a card and a competition a bout.
// ---------------------------------------------------------------------------

/** The tail of ESPN's "Unofficial Winner ..." play, by the method it stands for. */
const MMA_METHODS = new Map([["Decision", "decision"], ["Kotko", "ko_tko"], ["Submission", "submission"]]);

/** How a bout was won, when its plays name exactly one method (a few carry a corrected pair). */
function mmaMethod(bout: any): string | null {
  const prefix = "Unofficial Winner ";
  const plays = objects(bout.details).map((d) => label(dict(d.type).text) ?? "");
  const named = new Set(plays.filter((p) => p.startsWith(prefix)).map((p) => MMA_METHODS.get(p.slice(prefix.length)) ?? null));
  return named.size === 1 ? [...named][0] : null;
}

function mmaFighter(fighter: any, side: number): Record<string, any> {
  const athlete = dict(fighter.athlete);
  const judges = objects(fighter.linescores).flatMap((line) => objects(line.linescores));
  const col = `fighter_${side}`;
  return {
    [`${col}_id`]: intText(fighter.id),
    [`${col}_name`]: label(athlete.displayName),
    [`${col}_country`]: label(dict(athlete.flag).alt),
    [`${col}_record`]: label(objects(fighter.records).find((r) => r.type === "total")?.summary),
    ...Object.fromEntries([1, 2, 3].map((n) => [`${col}_judge_${n}`, judges[n - 1] && intCell(judges[n - 1].value)])),
  };
}

/**
 * ESPN MMA `scoreboard` -> one row per bout: the card (`event_*`, `venue*`), the bout (`bout_id`,
 * `weight_class`, `method`, `end_round`, `end_time`) and both fighters as `fighter_1_*` / `fighter_2_*`,
 * with the three judges' totals of a bout that went to the scorecards. `winner` is 1 or 2, the side
 * that won, and null for a draw or a no contest. `method` is null for the few bouts ESPN labels twice
 * or not at all. Never throws; `[]` for a malformed payload.
 */
export function parse_mma_scoreboard(payload: any): ParserRow[] {
  return objects(dict(payload).events).flatMap((event) =>
    objects(event.competitions).map((bout): ParserRow => {
      const status = dict(bout.status);
      const venue = dict(bout.venue);
      const address = dict(venue.address);
      const fighters = twoSides(bout);
      const completed = bool(dict(status.type).completed);
      const winner = winnerSide(fighters);
      return {
        event_id: intText(event.id),
        event_name: label(event.name),
        event_short_name: label(event.shortName),
        event_date: event.date ?? null,
        event_status: statusName(event),
        season: intCell(dict(event.season).year),
        season_type: intCell(dict(event.season).type),
        bout_id: intText(bout.id),
        bout_date: bout.date ?? null,
        weight_class_id: intText(dict(bout.type).id),
        weight_class: label(dict(bout.type).abbreviation),
        scheduled_rounds: intCell(dict(dict(bout.format).regulation).periods),
        bout_status: statusName(bout),
        completed,
        winner,
        method: winner ? mmaMethod(bout) : null,
        end_round: completed ? intCell(status.period) : null,
        end_time: completed ? label(status.displayClock) : null,
        venue_id: intText(venue.id),
        venue: label(venue.fullName),
        venue_city: label(address.city),
        venue_state: label(address.state),
        venue_country: label(address.country),
        broadcast: label(bout.broadcast),
        ...sideRow(fighters, 1, mmaFighter),
        ...sideRow(fighters, 2, mmaFighter),
      };
    })
  );
}

/**
 * Core v2 MMA `event` / `event_competitions` (every bout of a card) or `event_competition` (one bout)
 * -> one row per bout. `match_number` counts down to 1, the main event; `card_segment` is the broadcast
 * segment. Fighters come as ids (names are in {@link parse_mma_scoreboard}). Never throws.
 */
export function parse_mma_bouts(payload: any): ParserRow[] {
  const node = dict(payload);
  const items = objects(node.items);
  if (items.length) pageInfo(node, items.length, "bouts");
  const card = items.length ? items : objects(node.competitions);
  return (card.length || !objects(node.competitors).length ? card : [node]).map((bout): ParserRow => {
    const regulation = dict(dict(bout.format).regulation);
    const fighters = twoSides(bout);
    return {
      event_id: refInt(bout, "events"),
      bout_id: intText(bout.id),
      bout_date: bout.date ?? null,
      match_number: intCell(bout.matchNumber),
      card_segment: label(dict(bout.cardSegment).description),
      description: label(bout.description),
      weight_class_id: intText(dict(bout.type).id),
      weight_class: label(dict(bout.type).text) ?? label(dict(bout.type).abbreviation),
      scheduled_rounds: intCell(regulation.periods),
      round_seconds: intCell(num(regulation.clock)),
      fighter_1_id: intText(sideOf(fighters, 1).id),
      fighter_2_id: intText(sideOf(fighters, 2).id),
      winner: winnerSide(fighters),
      venue_id: intText(dict(bout.venue).id),
      venue: label(dict(bout.venue).fullName),
    };
  });
}

/**
 * Core v2 MMA `event_competitor_linescores` -> one row per judge: `judge` (1 to 3), `official_id`,
 * `score` and `total` (the three summed). ESPN has totals, not scores by round, and nothing for a bout
 * that ended early (`[]`).
 */
export function parse_mma_scorecard(payload: any): ParserRow[] {
  const rows = objects(dict(payload).items).flatMap((line) =>
    objects(line.linescores).map((judge) => ({
      judge: intCell(judge.order),
      official_id: refInt(judge.official, "officials"),
      score: intCell(judge.value),
      total: intCell(line.value),
    }))
  );
  return rows.sort((a, b) => (a.judge ?? 0) - (b.judge ?? 0));
}

/** The id behind `key` in an ESPN uid (`s:3301~l:3321~e:600061400~c:401913646`). */
const uidPart = (uid: string, key: string): string | null =>
  intText(uid.split("~").filter((p) => p.startsWith(`${key}:`)).at(-1)?.slice(key.length + 1));

/**
 * Web v3 MMA athlete (`athlete_fights`) -> a fighter's record bout by bout, newest first, across every
 * promotion ESPN covers. ESPN files a no contest under `result` `D`; its `method` is `no-contest`.
 */
export function parse_mma_fights(payload: any): ParserRow[] {
  const node = dict(payload);
  const athlete = dict(node.athlete);
  const bouts = dict(node.eventsMap);
  // an own, non-empty entry (py's truth test: `{}` is no bout)
  const known = (uid: unknown) => {
    const bout = typeof uid === "string" && Object.hasOwn(bouts, uid) ? bouts[uid] : null;
    return Boolean(bout) && (typeof bout !== "object" || Object.keys(bout).length > 0);
  };
  const uids: string[] = Array.isArray(node.events) ? node.events.filter(known) : [];
  return uids.map((uid): ParserRow => {
    const bout = dict(bouts[uid]);
    const opponent = dict(bout.opponent);
    const status = dict(bout.status);
    const result = dict(status.result);
    return {
      athlete_id: intText(athlete.id),
      athlete_name: label(athlete.displayName),
      event_id: intText(bout.id),
      bout_id: uidPart(uid, "c"),
      league_id: uidPart(uid, "l"),
      event_name: label(bout.name),
      event_short_name: label(bout.shortName),
      event_date: bout.gameDate ?? null,
      opponent_id: intText(opponent.id),
      opponent_name: label(opponent.displayName),
      result: label(bout.gameResult),
      method: label(result.name),
      method_name: label(result.displayName),
      end_round: intCell(status.period),
      end_time: label(String(status.displayClock || "").replace(/^-+|-+$/g, "")), // ESPN writes "-" for no clock
      title_fight: bool(bout.titleFight),
    };
  });
}

/** The record columns and the ESPN stat each one reads. */
const MMA_RECORD_STATS = {
  wins: "wins",
  losses: "losses",
  draws: "draws",
  no_contests: "noContests",
  ko_tko_wins: "tkos",
  ko_tko_losses: "tkoLosses",
  submission_wins: "submissions",
  submission_losses: "submissionLosses",
  title_wins: "titleWins",
  title_losses: "titleLosses",
  title_draws: "titleDraws",
};

/**
 * Core v2 MMA `athlete_record` -> a fighter's career record, one row per record type. `ko_tko_*` and
 * `submission_*` are part of `wins` and `losses`; the rest are decisions and disqualifications.
 */
export function parse_mma_record(payload: any): ParserRow[] {
  return objects(dict(payload).items).map((item): ParserRow => {
    const stats = new Map(objects(item.stats).map((s) => [s.name, s.value]));
    return {
      athlete_id: refInt(item, "athletes"),
      record_type: label(item.type),
      record_name: label(item.displayName),
      record: label(item.summary),
      win_percentage: num(item.value),
      ...Object.fromEntries(Object.entries(MMA_RECORD_STATS).map(([col, stat]) => [col, intCell(stats.get(stat))])),
    };
  });
}

// ---------------------------------------------------------------------------
// Racing (scope: racing). Ports of sdv-py `racing_espn_parsers`. An event is a race weekend, a competition
// one timed session of it (Formula 1: FP1 to Race; NASCAR and IndyCar: the race alone, `session` null).
// ---------------------------------------------------------------------------

/**
 * ESPN motorsport `scoreboard` -> one row per driver per session. `position` is ESPN's running order,
 * the finishing position once `completed` is true. A session with no entry list, such as a canceled
 * race, keeps one row whose driver columns are null. Never throws; `[]` for a malformed payload.
 */
export function parse_racing_scoreboard(payload: any): ParserRow[] {
  return objects(dict(payload).events).flatMap((event) => {
    const circuit = dict(event.circuit);
    return objects(event.competitions).flatMap((session) => {
      const status = dict(session.status);
      const drivers = objects(session.competitors);
      return (drivers.length ? drivers : [{}]).map((driver): ParserRow => ({
        event_id: intText(event.id),
        event_name: label(event.name),
        event_short_name: label(event.shortName),
        event_date: event.date ?? null,
        event_end_date: event.endDate ?? null,
        event_status: statusName(event),
        season: intCell(dict(event.season).year),
        season_type: intCell(dict(event.season).type),
        circuit_id: intText(circuit.id),
        circuit: label(circuit.fullName),
        circuit_city: label(dict(circuit.address).city),
        circuit_country: label(dict(circuit.address).country),
        session_id: intText(session.id),
        session: label(dict(session.type).abbreviation),
        session_date: session.date ?? null,
        session_status: statusName(session),
        completed: bool(dict(status.type).completed),
        laps: intCell(status.period),
        broadcast: label(session.broadcast),
        position: intCell(driver.order),
        athlete_id: intText(driver.id),
        athlete_name: label(dict(driver.athlete).displayName),
        athlete_country: label(dict(dict(driver.athlete).flag).alt),
        winner: bool(driver.winner),
      }));
    });
  });
}

/**
 * Entry lists with grid and finishing positions -> one row per driver per session. Takes any Core v2
 * node that lists drivers: `event` (all of its sessions), `event_competitions`, `event_competition`,
 * `event_competitors` or `event_competitor` (`session` / `session_date` are null for the last two, which do
 * not carry them). `winner` is null when ESPN flags nobody: use `position` 1 there.
 */
export function parse_racing_results(payload: any): ParserRow[] {
  const node = dict(payload);
  const items = objects(node.items);
  // `event_competitions` items list their drivers and take `page`; `event_competitors` items are drivers and do not
  if (items.length) pageInfo(node, items.length, "rows", items.some((i) => Array.isArray(i.competitors)));
  const sessions = items.length ? items : objects(node.competitions);
  return (sessions.length || !node.$ref ? sessions : [node]).flatMap((entry) => {
    const listed = Array.isArray(entry.competitors);
    const drivers = listed ? objects(entry.competitors) : refInt(entry, "competitors") !== null ? [entry] : [];
    return drivers.map((driver): ParserRow => {
      const vehicle = dict(driver.vehicle);
      return {
        event_id: refInt(entry, "events"),
        session_id: refInt(entry, "competitions"),
        session: listed ? label(dict(entry.type).abbreviation) : null,
        session_date: listed ? (entry.date ?? null) : null,
        position: intCell(driver.order),
        start_position: intCell(driver.startOrder),
        athlete_id: intText(driver.id),
        winner: bool(driver.winner),
        vehicle_number: label(vehicle.number),
        manufacturer: label(vehicle.manufacturer),
        team: label(vehicle.team),
        sponsor: label(vehicle.sponsor),
        owner: label(vehicle.owner),
        crew_chief: label(vehicle.crewChief),
      };
    });
  });
}

/** ESPN's names for the standings totals every series shares, by the column they fill. */
const RACING_TOTALS = new Map([
  ["championshipPts", "points"],
  ...["points", "rank", "wins", "poles", "top5", "top10"].map((c): [string, string] => [c, c]),
]);

/** A race's points: ESPN sends `"-"` (did not score or start) and `" "` (not run) with no value. */
function racePoints(stat: any): number | null {
  const shown = label(String(stat.displayValue ?? "").replace(/,/g, ""));
  // decimal text only: `Number` alone would read "0x10"
  const points = shown !== null && /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(shown) ? num(Number(shown)) : null;
  return num(stat.value) ?? points;
}

/**
 * ESPN motorsport `standings` -> one row per driver, or per constructor in Formula 1's second `table`.
 * `wins`, `poles`, `top5` and `top10` are NASCAR's (null elsewhere: {@link parse_racing_standings_table} has
 * them for every series). Formula 1 adds one `race_<code>` column per race weekend, the points scored there.
 */
export function parse_racing_standings(payload: any): ParserRow[] {
  const node = dict(payload);
  const children = objects(node.children);
  return widen(
    (children.length ? children : [node]).flatMap((child) => {
      const table = dict(child.standings);
      return objects(table.entries).map((entry): [ParserRow, Record<string, number | null>] => {
        const athlete = dict(entry.athlete);
        const team = dict(entry.team);
        const totals: Record<string, number | null> = {};
        const races: Record<string, number | null> = {};
        for (const stat of objects(entry.stats)) {
          const column = RACING_TOTALS.get(stat.name);
          const points = racePoints(stat);
          if (column) totals[column] = column === "points" ? points : intCell(points);
          // a race: its id is the event's
          else if (typeof stat.name === "string" && intCell(stat.id)) races[`race_${stat.name.toLowerCase()}`] = points;
        }
        return [
          {
            season: intCell(table.season),
            table_id: intText(child.id),
            table: label(child.name) ?? label(table.displayName),
            rank: totals.rank ?? null,
            athlete_id: intText(athlete.id),
            athlete_name: label(athlete.displayName),
            athlete_country: label(dict(athlete.flag).alt),
            team_id: intText(team.id),
            team_name: label(team.displayName),
            points: totals.points ?? null,
            wins: totals.wins ?? null,
            poles: totals.poles ?? null,
            top5: totals.top5 ?? null,
            top10: totals.top10 ?? null,
          },
          races,
        ];
      });
    })
  );
}

/**
 * Core v2 motorsport `season_type_standing`, one standings table -> one row per driver or constructor: the
 * keys and one snake_cased column per stat ESPN sends (`championship_pts`, `starts`, `laps_lead`, ...), a set
 * that differs by series.
 */
export function parse_racing_standings_table(payload: any): ParserRow[] {
  const node = dict(payload);
  return widen(
    objects(node.standings).map((entry): [ParserRow, Record<string, number | null>] => {
      const team = refInt(entry.team, "teams");
      const keys: ParserRow = {
        season: intCell(refPart(node, "seasons")),
        season_type: intCell(refPart(node, "types")),
        table_id: intText(node.id),
        table: label(node.displayName),
        athlete_id: refInt(entry.athlete, "athletes"),
        team_id: team !== null && team !== "0" ? team : refInt(entry.manufacturer, "manufacturers"),
      };
      const stats: Record<string, number | null> = {};
      for (const stat of objects(entry.records).flatMap((r) => objects(r.stats))) {
        const column = typeof stat.name === "string" ? pyUnderscore(stat.name) : null;
        if (column !== null && !Object.hasOwn(keys, column)) stats[column] = num(stat.value);
      }
      return [keys, stats];
    })
  );
}

// ---------------------------------------------------------------------------
// Tennis (scope: tennis). Ports of sdv-py `tennis_espn_parsers` (`parse_tourschedule` is its
// `parse_tennis_tourschedule`). An event is a tournament in one season, a competition one match.
// ---------------------------------------------------------------------------

const TENNIS_DRAWS = ["mens-singles", "womens-singles", "mens-doubles", "womens-doubles", "mixed-doubles"];

/** The five draws' champions, every column present. The junior and senior draws older majors list have none. */
function tennisChampions(entries: unknown, kind: string): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  for (const draw of TENNIS_DRAWS) {
    const name = `${draw.replace("-", "_")}_${kind}`;
    for (const suffix of draw.endsWith("doubles") ? ["", "_partner"] : [""]) {
      out[`${name}${suffix}`] = null;
      out[`${name}${suffix}_id`] = null;
    }
  }
  for (const entry of objects(entries)) {
    // `defendingChampions` sends no slug, only the text: "Women's Singles"
    const type = dict(entry.competitionType);
    const draw = label(type.slug) ?? (label(type.text) ?? "").toLowerCase().replace(/'/g, "").replace(/ /g, "-");
    if (!TENNIS_DRAWS.includes(draw)) continue;
    const won = entry.competitors;
    // one athlete for a singles title; `[{ athlete }, { athlete }]` for a doubles pair
    const people = Array.isArray(won) ? objects(won).map((p) => dict(p.athlete)) : [dict(won)];
    const name = `${draw.replace("-", "_")}_${kind}`;
    people.slice(0, draw.endsWith("doubles") ? 2 : 1).forEach((person, i) => {
      const col = i ? `${name}_partner` : name;
      out[col] = label(person.displayName);
      out[`${col}_id`] = intText(person.id);
    });
  }
  return out;
}

/**
 * Tennis `tourschedule` (tour calendar) payload -> one row per tournament of a season, with each
 * draw's champion and defending champion (`mens_singles_champion`, its `_id`, and for doubles its
 * `_partner` / `_partner_id`); a draw not held or not finished is null. `event_id` is ESPN's text id
 * (`"189-2026"`), `tournament_id` its first part. Never throws; `[]` for a malformed payload.
 */
export function parse_tourschedule(payload: any): ParserRow[] {
  return objects(dict(payload).seasons).flatMap((season) =>
    objects(season.events).map((event): ParserRow => {
      const places: string[] = Array.isArray(event.locations) ? event.locations.filter((p: unknown) => typeof p === "string") : [];
      return {
        season: intCell(season.year),
        ...tennisEventKey(event.id),
        event_name: label(event.label),
        start_date: event.startDate ?? null,
        end_date: event.endDate ?? null,
        location: label(places.map((p) => p.replace(/\s+/g, " ")).join(" / ")), // ESPN writes "Brisbane,  Australia"
        major: bool(event.isMajor),
        event_status: dict(dict(event.fullStatus).type).name ?? null,
        ...tennisChampions(event.winners, "champion"),
        ...tennisChampions(event.defendingChampions, "defending_champion"),
      };
    })
  );
}

/** Sets kept as columns: the most any match on either tour can have. */
const TENNIS_SETS = [1, 2, 3, 4, 5];

/** `event_id` with the `tournament_id` it starts with: `"189-2026"` is tournament 189 in 2026. */
function tennisEventKey(id: any): { event_id: string | null; tournament_id: string | null } {
  const eventId = label(id);
  return { event_id: eventId, tournament_id: intText(eventId?.split("-")[0]) };
}

const tennisMatchKey = (node: any): ParserRow => ({
  ...tennisEventKey(refPart(node, "events")),
  match_id: refInt(node, "competitions"),
});

/**
 * A competitor id's players: `"1627-2695"` (a doubles pair) -> `["1627", "2695"]`, `"9250"` -> `["9250", null]`.
 * TBD (`"-3"`) and bye (`"0"`: kept, every bye would join as one player) -> `[null, null]`.
 */
function tennisPair(competitorId: any): [string | null, string | null] {
  const m = /^(\d+)(?:-(\d+))?$/.exec(text(competitorId) ?? "");
  const player = (d?: string) => (d && Number(d) ? digits(d) : null);
  return [player(m?.[1]), player(m?.[2])];
}

/** ESPN's one-line result, winner first: `"(1) Alexander Zverev (GER) bt (8) Ben Shelton (USA) 6-3 ..."`. */
const tennisScore = (match: any): string | null => objects(match.notes).map((n) => label(n.text)).find((t) => t !== null) ?? null;

function tennisScoreboardSide(side: any, n: number): Record<string, any> {
  const [playerId, partnerId] = tennisPair(side.id);
  // Singles carry `athlete`; a doubles pair carries `roster.athletes` in the order of its joined id.
  const pair = objects(dict(side.roster).athletes);
  const first = pair[0] ?? dict(side.athlete);
  const second = dict(pair[1]);
  const lines = objects(side.linescores);
  const col = `player_${n}`;
  return {
    [`${col}_id`]: playerId,
    [`${col}_name`]: label(first.displayName),
    [`${col}_country`]: label(dict(first.flag).alt),
    [`${col}_partner_id`]: partnerId,
    [`${col}_partner_name`]: label(second.displayName),
    [`${col}_partner_country`]: label(dict(second.flag).alt),
    [`${col}_seed`]: intCell(dict(side.curatedRank).current),
    [`${col}_sets_won`]: lines.length ? lines.filter((l) => l.winner === true).length : null,
    ...Object.fromEntries(TENNIS_SETS.map((s) => [`${col}_set_${s}`, lines[s - 1] && intCell(lines[s - 1].value)])),
    ...Object.fromEntries(TENNIS_SETS.map((s) => [`${col}_set_${s}_tiebreak`, lines[s - 1] && intCell(lines[s - 1].tiebreak)])),
  };
}

/**
 * ESPN tennis `scoreboard` -> one row per match: the tournament (`event_id`, `tournament_id`), the match
 * (`match_id`, `draw`, `round`, `court`, `score`) and both sides as `player_1_*` / `player_2_*` (seed, sets won,
 * games and tiebreak points per set; the `partner` columns for doubles). `winner` is 1 or 2, the side that
 * won. A tournament both tours play answers all of its draws for `atp` and `wta` alike: filter on `draw`.
 */
export function parse_tennis_scoreboard(payload: any): ParserRow[] {
  return objects(dict(payload).events).flatMap((event) =>
    objects(event.groupings).flatMap((grouping) =>
      objects(grouping.competitions).map((match): ParserRow => {
        const sides = twoSides(match);
        return {
          ...tennisEventKey(event.id),
          event_name: label(event.name),
          event_date: event.date ?? null,
          event_end_date: event.endDate ?? null,
          event_status: statusName(event),
          season: intCell(dict(event.season).year),
          major: bool(event.major),
          match_id: intText(match.id),
          match_date: match.date ?? null,
          time_valid: bool(match.timeValid),
          draw: dict(match.type).slug || (dict(grouping.grouping).slug ?? null),
          round_id: intText(dict(match.round).id),
          round: label(dict(match.round).displayName),
          venue: label(dict(match.venue).fullName),
          court: label(dict(match.venue).court),
          match_status: statusName(match),
          completed: bool(dict(dict(match.status).type).completed),
          was_suspended: bool(match.wasSuspended),
          winner: winnerSide(sides),
          score: tennisScore(match),
          broadcast: label(match.broadcast),
          ...sideRow(sides, 1, tennisScoreboardSide),
          ...sideRow(sides, 2, tennisScoreboardSide),
        };
      })
    )
  );
}

/** A page's `items`, or the payload itself when the endpoint answers one object. */
function pageItems(payload: any): any[] {
  const body = dict(payload);
  return "items" in body ? objects(body.items) : (body.id ?? null) !== null ? [body] : [];
}

/**
 * Core v2 tennis `event_competitions` / `event_competition` -> one row per match of a tournament (the asked
 * tour's draws, qualifying included, plus mixed doubles), or the one match asked for. `score` has the result
 * as text; {@link parse_tennis_scoreboard} has the sets as columns.
 */
export function parse_tennis_matches(payload: any): ParserRow[] {
  const items = pageItems(payload);
  const page = pageInfo(dict(payload), items.length, "matches");
  return items.map((match): ParserRow => {
    const venue = dict(match.venue);
    const sides = twoSides(match);
    const player = (n: number): ParserRow => {
      const side = sideOf(sides, n);
      const [playerId, partnerId] = tennisPair(side.id);
      return {
        [`player_${n}_id`]: playerId,
        [`player_${n}_partner_id`]: partnerId,
        [`player_${n}_name`]: label(side.name),
        [`player_${n}_seed`]: intCell(side.tournamentSeed),
      };
    };
    return {
      ...tennisEventKey(refPart(match, "events")),
      match_id: intText(match.id),
      match_date: match.date ?? null,
      time_valid: bool(match.timeValid),
      draw: dict(match.type).slug ?? null,
      round_id: intText(dict(match.round).roundType),
      round: label(dict(match.round).description),
      venue: label(venue.fullName) ?? label(dict(venue.address).summary),
      court: label(dict(match.court).description),
      winner: winnerSide(sides),
      score: tennisScore(match),
      ...player(1),
      ...player(2),
      ...page,
    };
  });
}

/**
 * Core v2 tennis `event_competitors` / `event_competitor` -> one row per side of a match. `competitor_id` is the
 * text id the other competitor wrappers take as `team_id` (`"1627-2695"` for a doubles pair); `player_id` and
 * `partner_id` are its two players.
 */
export function parse_tennis_competitors(payload: any): ParserRow[] {
  return pageItems(payload).map((side): ParserRow => {
    const [playerId, partnerId] = tennisPair(side.id);
    return {
      ...tennisMatchKey(side),
      competitor_id: text(side.id),
      player_id: playerId,
      partner_id: partnerId,
      order: intCell(side.order),
      name: label(side.name),
      seed: intCell(side.tournamentSeed),
      winner: bool(side.winner),
    };
  });
}

/** Core v2 tennis `event_competitor_roster` -> one row per player of a doubles pair (ESPN answers it for pairs only). */
export function parse_tennis_roster(payload: any): ParserRow[] {
  const body = dict(payload);
  return objects(body.entries).map((entry) => ({
    ...tennisMatchKey(body),
    competitor_id: refPart(body, "competitors"),
    player_id: intText(entry.playerId),
    active: bool(entry.active),
  }));
}

/**
 * Core v2 tennis `athlete_eventlog` / `season_athlete_eventlog` -> one row per match a player was entered in,
 * singles and doubles (`partner_id` set). ESPN serves 25 matches a page: a later page warns and names the
 * wrapper's `page` param; `count` and `page_count` cover every page.
 */
export function parse_tennis_eventlog(payload: any): ParserRow[] {
  const body = dict(payload);
  const events = dict(body.events);
  const items = objects(events.items);
  const page = pageInfo(events, items.length, "matches");
  const athleteId = refInt(body, "athletes");
  return items.map((item): ParserRow => {
    const competitorId = refPart(item.competitor, "competitors");
    let [playerId, partnerId] = tennisPair(competitorId);
    // A pair's id lists its two players in either order.
    if (partnerId !== null && partnerId === athleteId) [playerId, partnerId] = [partnerId, playerId];
    return {
      season: intCell(refPart(body, "seasons")),
      ...tennisMatchKey(item.competition),
      competitor_id: competitorId,
      player_id: playerId,
      partner_id: partnerId,
      played: bool(item.played),
      ...page,
    };
  });
}

const tennisRank = (rank: any): ParserRow => ({
  rank: intCell(rank.current),
  previous_rank: intCell(rank.previous),
  points: num(rank.points),
  trend: label(rank.trend),
});

/** Site v2 tennis `rankings` -> the tour's current ranking, one row per player (the top 150 in singles). */
export function parse_tennis_rankings(payload: any): ParserRow[] {
  return objects(dict(payload).rankings).flatMap((ranking) =>
    objects(ranking.ranks).map((rank): ParserRow => {
      const athlete = dict(rank.athlete);
      return {
        ranking_id: intText(ranking.id),
        ranking_name: label(ranking.name),
        last_updated: label(ranking.update),
        ...tennisRank(rank),
        player_id: intText(athlete.id),
        player_name: label(athlete.displayName),
        player_short_name: label(athlete.shortname),
        country: label(athlete.flagAltText) ?? label(athlete.citizenshipCountry),
        age: intCell(athlete.age),
        birth_place: label(dict(athlete.birthPlace).summary),
        active: bool(athlete.active),
      };
    })
  );
}

/** Core v2 tennis `season_week_ranking` -> one row per player of one week. Join `player_id` to {@link parse_tennis_rankings} for names. */
export function parse_tennis_week_ranking(payload: any): ParserRow[] {
  const body = dict(payload);
  return objects(body.ranks).map((rank) => ({
    season: intCell(dict(body.season).year),
    week: intCell(dict(body.occurrence).number),
    ranking_id: intText(body.id),
    ranking_name: label(body.name),
    last_updated: label(body.lastUpdated),
    ...tennisRank(rank),
    player_id: refInt(rank.athlete, "athletes"),
  }));
}

/** Core v2 `tournament_season` -> one row per finished draw, with the finalists' ids; its `event_id` opens the tournament's matches. */
export function parse_tennis_tournament_season(payload: any): ParserRow[] {
  const body = dict(payload);
  return objects(body.winners).map((w) => ({
    season: intCell(refPart(body.season, "seasons")),
    event_id: refPart(body.event, "events"),
    tournament_id: intText(body.id),
    tournament_name: label(body.displayName),
    major: bool(body.major),
    draw: label(w.matchType)?.toLowerCase().replace(/ /g, "-") ?? null, // "Mens Singles" -> the scoreboard's "mens-singles"
    champion_id: refInt(w.winnerOne, "athletes"),
    champion_partner_id: refInt(w.winnerTwo, "athletes"),
    runner_up_id: refInt(w.runnerUpOne, "athletes"),
    runner_up_partner_id: refInt(w.runnerUpTwo, "athletes"),
  }));
}

/**
 * Core v2 tennis `event` -> one row, the tournament in one season; `matches` counts the matches in the payload,
 * which {@link parse_tennis_matches} reads as `{ items: payload.competitions }`.
 */
export function parse_tennis_event(payload: any): ParserRow[] {
  const body = dict(payload);
  if ((body.id ?? null) === null) return [];
  return [
    {
      ...tennisEventKey(body.id),
      event_name: label(body.name),
      event_short_name: label(body.shortName),
      event_date: body.date ?? null,
      event_end_date: body.endDate ?? null,
      event_status: statusName(body),
      season: intCell(refPart(body.season, "seasons")),
      city: label(dict(body.location).city),
      country: label(dict(body.location).country),
      matches: objects(body.competitions).length,
    },
  ];
}

// Maps the *short name* used in the ESPN cross-league wrapper tables to the
// parser that turns its raw payload into tidy rows. Mirrors the Python
// `ENDPOINT_PARSERS` registry verbatim. Most short names map to
// `parse_items` (Core v2 paginated lists) or `parse_single_entity` (Core v2
// single-resource payloads); the rich Site v2 surfaces get dedicated parsers,
// and `summary` is the multi-section dispatcher.

export const ESPN_ENDPOINT_PARSERS: Record<string, ParserFn | typeof parse_summary> = {
  // Site v2 (rich nested)
  scoreboard: parse_scoreboard,
  // golf-only (scope: golf): the golf field-of-players parser
  leaderboard: parse_leaderboard,
  // tennis-only (scope: tennis), or tennis, MMA and racing (scope: individual); sdv-py runs a
  // per-sport parser on most of these (see ESPN_SPORT_PARSER_OVERRIDES), these are its generic ones
  tourschedule: parse_tourschedule,
  event_competitions: parse_items,
  tournament: parse_single_entity,
  tournament_seasons: parse_items,
  tournament_season: parse_single_entity,
  season_week_ranking: parse_single_entity,
  season_athlete: parse_single_entity,
  season_athlete_eventlog: parse_athlete_eventlog,
  season_athlete_statistics: parse_athlete_career_stats,
  // racing-only (scope: racing) and MMA-only (scope: mma)
  circuits: parse_items,
  circuit: parse_single_entity,
  season_manufacturers: parse_items,
  season_manufacturer: parse_single_entity,
  season_type_standings: parse_items,
  season_type_standing: parse_single_entity,
  event_statistics: parse_event_competitor_statistics,
  event_competitor_status: parse_single_entity,
  athlete_fights: parse_single_entity,
  athlete_record: parse_items,
  teams_site: parse_teams,
  // summary is the dispatcher — returns an object of sub-frames by default
  summary: parse_summary,
  // Site v2 alt + Core v2 standings
  standings: parse_standings,
  standings_core: parse_single_entity, // one {"$ref": .../standings} pointer, not standings rows (sdv-py #1484)
  // Groups / conferences
  conferences: parse_groups,
  // Web v3 athlete deep dives
  athlete_overview: parse_athlete_overview,
  athlete_stats: parse_athlete_stats,
  athlete_gamelog: parse_athlete_gamelog,
  athlete_splits: parse_athlete_splits,
  leaders: parse_leaders,
  // Core v2 catalog (one-shot)
  teams_core: parse_items, // a paginated index of team $refs (sdv-py #1484)
  coaches: parse_coaches,
  season_coaches: parse_coaches,
  season_draft: parse_draft,
  season_draft_rounds: parse_draft_rounds,
  league_calendar: parse_league_calendar, // { dates, sections }
  // Event-competitor surface
  event_competitor_roster: parse_event_competitor_roster,
  event_competitor_statistics: parse_event_competitor_statistics,
  event_competitor_linescores: parse_event_competitor_linescores,
  event_plays: parse_event_plays,
  // Team-scoped Site v2
  team_schedule: parse_team_schedule,
  team_roster: parse_team_roster,
  // News (league-wide + team + athlete scoped)
  news: parse_news,
  team_news: parse_news,
  athlete_news: parse_news,
  // Injuries (league-wide + team + athlete scoped)
  injuries: parse_injuries,
  team_injuries: parse_injuries,
  athlete_injuries: parse_items, // Core v2 season-scoped injury items (sdv-py #1484)
  // Core v2 paginated list endpoints — parse_items returns a frame of raw items.
  venues: parse_items,
  franchises: parse_items,
  events: parse_items,
  athletes_index: parse_items,
  seasons: parse_items,
  season_types: parse_items,
  season_groups: parse_items,
  season_group_teams: parse_items,
  season_teams: parse_items,
  season_athletes: parse_items,
  season_weeks: parse_items,
  season_week_events: parse_items,
  season_awards: parse_items,
  season_recruits: parse_items,
  season_futures: parse_items,
  season_freeagents: parse_items,
  season_draft_round_picks: parse_items,
  awards: parse_items,
  tournaments: parse_items,
  positions: parse_items,
  transactions: parse_transactions,
  team_transactions: parse_items,
  team_record: parse_items,
  team_history: parse_items,
  athlete_career_stats: parse_athlete_career_stats, // one row per stat (sdv-py #1540)
  athlete_statisticslog: parse_items,
  athlete_eventlog: parse_athlete_eventlog, // one row per game (sdv-py #1540)
  athlete_contracts: parse_items,
  athlete_awards: parse_items,
  athlete_seasons: parse_items,
  athlete_records: parse_items,
  // ---- Site v2 list payloads (calendar variants, NCAA / football extras) ----
  calendar: parse_items,
  calendar_offseason: parse_items,
  calendar_regular_season: parse_items,
  calendar_postseason: parse_items,
  calendar_ondays: parse_items,
  draft: parse_site_draft,
  statistics_league: parse_statistics_league,
  team_depthcharts: parse_team_depthcharts,
  team_leaders: parse_items,
  rankings: parse_rankings,
  season_qbr: parse_season_qbr,
  season_qbr_week: parse_season_qbr,
  athlete_notes: parse_items,
  league_notes: parse_items,
  talentpicks: parse_items,
  // ---- Core v2 list payloads (more) ----
  leaders_core: parse_core_leaders,
  // ESPN fitt-v3 (FPI) team-season table.
  fpi: parse_fpi,
  season_powerindex: parse_items,
  season_powerindex_leaders: parse_items,
  season_type_corrections: parse_items,
  season_type_leaders: parse_core_leaders, // one row per category x leader (sdv-py #1540)
  season_week_rankings: parse_items,
  season_group_children: parse_items,
  // sdv-py names parse_weekly_powerindex here (not ported); the list parser is
  // the Core v2 fallback until it is.
  season_week_powerindex: parse_items,
  // NCAA recruiting (Core v2 list payloads).
  recruiting_years: parse_items,
  recruiting_athletes: parse_items,
  recruiting_rankings: parse_items,
  // ---- Event-scoped list payloads ----
  event_broadcasts: parse_items,
  event_competitors: parse_items,
  event_competitor_leaders: parse_core_leaders,
  event_leaders: parse_core_leaders,
  event_odds: parse_items,
  event_officials: parse_items,
  event_play_personnel: parse_event_play_personnel,
  event_probabilities: parse_items,
  event_propbets: parse_items,
  event_scoringplays: parse_items,
  // ---- Core v2 single-entity payloads (one row per call) ----
  team: parse_single_entity,
  team_core: parse_single_entity,
  venue: parse_single_entity,
  franchise: parse_single_entity,
  coach: parse_single_entity,
  coach_record: parse_single_entity,
  coach_season: parse_single_entity,
  position: parse_single_entity,
  award: parse_single_entity,
  league_root: parse_single_entity,
  athlete_core: parse_single_entity,
  athlete_info: parse_single_entity,
  athlete_bio: parse_athlete_bio, // { team_history, awards }
  athlete_vs_athlete: parse_athlete_vs_athlete,
  athlete_hotzones: parse_single_entity,
  season_pointer: parse_single_entity,
  season_info: parse_single_entity,
  season_type: parse_single_entity,
  season_group: parse_single_entity,
  season_week: parse_single_entity,
  season_team: parse_single_entity,
  // ---- Event-scoped single-entity payloads ----
  event: parse_single_entity,
  event_competition: parse_single_entity,
  event_competitor: parse_single_entity,
  event_competitor_record: parse_items,
  event_play: parse_single_entity,
  event_situation: parse_single_entity,
  event_status: parse_single_entity,
  event_predictor: parse_single_entity,
  event_powerindex: parse_single_entity,
  event_official_detail: parse_single_entity,
  // ---- ESPN CDN page payloads (cdn.espn.com/core) ----
  cdn_playbyplay: parse_cdn_game,
  cdn_boxscore: parse_cdn_game,
  cdn_schedule: parse_cdn_schedule,
  cdn_scoreboard: parse_cdn_scoreboard,
  cdn_rankings: parse_cdn_rankings,
};

/** The parsers that run the summary dispatcher (an object of sub-frames, or one `section`). */
const SUMMARY_DISPATCHERS = new Set<unknown>([parse_summary, parse_cdn_game]);

/**
 * Endpoint shorts whose parser is (or runs) the summary dispatcher: they take
 * `section`. Derived from the registry; tools/codegen/endpoints/espn_parser_map.yaml
 * `dispatchers` (the codegen's copy) is drift-tested against it.
 */
export const SECTIONED_ENDPOINTS: ReadonlySet<string> = new Set(
  Object.keys(ESPN_ENDPOINT_PARSERS).filter((k) => SUMMARY_DISPATCHERS.has(ESPN_ENDPOINT_PARSERS[k]))
);

/**
 * Per-sport parser overrides, applied before `ESPN_ENDPOINT_PARSERS` (sdv-py
 * `generate._SPORT_PARSER_OVERRIDES`). A golf event is a field of players, so golf's
 * `scoreboard` and `leaderboard` both parse with `parse_leaderboard`. MMA, racing and tennis
 * file bouts, sessions and matches as competitions, so they have parsers of their own. sdv-py's
 * soccer and cricket overrides are not ported yet: those sports use the generic parsers.
 */
export const ESPN_SPORT_PARSER_OVERRIDES: Readonly<Record<string, Readonly<Record<string, ParserFn>>>> = {
  golf: { scoreboard: parse_leaderboard, leaderboard: parse_leaderboard },
  mma: {
    scoreboard: parse_mma_scoreboard,
    event: parse_mma_bouts,
    event_competitions: parse_mma_bouts,
    event_competition: parse_mma_bouts,
    event_competitor_linescores: parse_mma_scorecard,
    athlete_fights: parse_mma_fights,
    athlete_record: parse_mma_record,
  },
  racing: {
    scoreboard: parse_racing_scoreboard,
    standings: parse_racing_standings,
    season_type_standing: parse_racing_standings_table,
    event: parse_racing_results,
    event_competitions: parse_racing_results,
    event_competition: parse_racing_results,
    event_competitors: parse_racing_results,
    event_competitor: parse_racing_results,
  },
  tennis: {
    scoreboard: parse_tennis_scoreboard,
    rankings: parse_tennis_rankings,
    event: parse_tennis_event,
    event_competitions: parse_tennis_matches,
    event_competition: parse_tennis_matches,
    event_competitors: parse_tennis_competitors,
    event_competitor: parse_tennis_competitors,
    event_competitor_roster: parse_tennis_roster,
    athlete_eventlog: parse_tennis_eventlog,
    season_athlete_eventlog: parse_tennis_eventlog,
    season_week_ranking: parse_tennis_week_ranking,
    tournament_season: parse_tennis_tournament_season,
  },
};

/**
 * Return the registered parser for an endpoint short name (on `sport`, when given:
 * its `ESPN_SPORT_PARSER_OVERRIDES` entry wins), or `undefined`. Mirrors the Python `parser_for`.
 */
export function parserForEndpoint(
  short: string,
  sport?: string
): ParserFn | typeof parse_summary | undefined {
  return (sport ? ESPN_SPORT_PARSER_OVERRIDES[sport]?.[short] : undefined) ?? ESPN_ENDPOINT_PARSERS[short];
}
