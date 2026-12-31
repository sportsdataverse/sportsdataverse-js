// One MLS match as it happened: its key events (shots with location and xG, fouls, cards,
// substitutions) and its text commentary, from `stats-api.mlssoccer.com`. Faithful port of
// `parse_mls_match_events` / `parse_mls_match_commentary` in sdv-py's
// `soccer/mls/mls_api_parsers.py`; the other MLS parsers are in mls_api.ts.
//
// Both are multi-table payloads. A parser returns one table: every event or every commentary
// item by default, any other by `section`; the full sets are the `_tables` functions. Every
// row of a table carries the same columns for every match.
//
// Ids are opaque Sportec strings (`MLS-MAT/CLU/OBJ-*`) and event ids; both stay strings.

import { isPlainObject, pickSection, rowsToFrame, type Row } from "./_frames.js";
import { objectRows } from "./_normalize.js";

type Obj = Record<string, any>;

const OPTS = { ids: true, dropNull: true } as const;

/** Every match in the feed is laid out on a 105 x 68 meter pitch. */
const PITCH_LENGTH = 105;
const PITCH_WIDTH = 68;

const EVENT_COLUMNS = [
  "event_id", "event_type", "sub_type", "game_section", "minute", "stoppage_minute", "event_time", "side", "team_id",
  "team_name", "player_id", "player_name", "other_player_id", "other_player_name", "card_color", "foul_type",
  "corner_side", "result",
];
const SHOT_COLUMNS = [
  "event_id", "game_section", "minute", "stoppage_minute", "event_time", "side", "team_id", "team_name", "player_id",
  "player_name", "assist_player_id", "assist_player_name", "second_assist_player_id", "second_assist_player_name",
  "assist_type", "shot_type", "origin", "chance_evaluation", "shot_result", "is_goal", "is_penalty", "is_shootout",
  "xg", "x", "y", "distance_to_goal", "inside_box", "goal_mouth_y", "goal_mouth_z", "woodwork_location", "shot_speed",
  "position_x", "position_y", "result",
];
const COMMENTARY_COLUMNS = [
  "event_id", "event_type", "sub_type", "game_section", "minute", "stoppage_minute", "clock_seconds", "event_time",
  "team_id", "team_name", "team_abbreviation", "player_id", "other_player_id", "commentary",
];

/** Event type -> prefixes of its main and its second person's id / first_name / last_name / alias fields. */
const EVENT_PEOPLE: Record<string, [string, string]> = {
  substitutions: ["player_in_", "player_out_"],
  fouls: ["fouler_", "fouled_"],
  shot_at_goals: ["player_", "assist_player_"],
  penalties: ["player_", "causing_player_"],
};

const objs = (v: unknown): Obj[] => objectRows(v) ?? [];
/** A feed value as text; the feed's empty string means "none". */
const text = (v: unknown): string | null => (v === null || v === undefined || v === "" ? null : String(v));
/** A feed number; anything else is null. */
const number = (v: unknown): number | null => (typeof v === "number" ? v : null);
const digits = (s: string | undefined): number | null => (s && /^\d+$/.test(s) ? Number(s) : null);
const round2 = (v: number): number => Number(v.toFixed(2));

/** `[id, name]` of the person whose fields start with `prefix` (`""` for a coach). */
function person(event: Obj, prefix: string): [string | null, string | null] {
  const id = prefix ? event[`${prefix}id`] : event.person_id;
  const names = ["first_name", "last_name"].map((part) => text(event[prefix + part])).filter((n) => n !== null);
  return [text(id), names.join(" ") || text(event[`${prefix}alias`])];
}

/** `"45+2"` (`"45'+2"` in the commentary) as `[45, 2]`; stoppage time is null outside it. */
function minutes(event: Obj): [number | null, number | null] {
  const played = String(event.minute_of_play || "").replace(/'/g, "");
  const plus = played.indexOf("+");
  return plus < 0 ? [digits(played), null] : [digits(played.slice(0, plus)), digits(played.slice(plus + 1))];
}

/** The columns the shots and the events table share. */
function eventBase(event: Obj, team = "team"): Obj {
  const [minute, stoppage] = minutes(event);
  const role = text(event[`${team}_role`]);
  return {
    event_id: text(event.event_id),
    game_section: text(event.game_section),
    minute,
    stoppage_minute: stoppage,
    event_time: text(event.event_time),
    side: role === "guest" ? "away" : role,
    team_id: text(event[`${team}_id`]),
    team_name: text(event[`${team}_name`]),
    result: text(event.result || event.final_result),
  };
}

/** One row of the events table. */
function eventRow(record: Obj, event: Obj): Obj {
  const kind = record.type;
  const [main, other] = EVENT_PEOPLE[String(kind)] ?? ["player_", null];
  const [playerId, playerName] = person(event, kind === "card_coaches" ? "" : main);
  const [otherId, otherName] = other ? person(event, other) : [null, null];
  return {
    ...eventBase(event, kind === "fouls" ? "team_fouler" : "team"),
    event_type: text(kind),
    sub_type: text(record.sub_type),
    player_id: playerId,
    player_name: playerName,
    other_player_id: otherId,
    other_player_name: otherName,
    card_color: text(event.card_color),
    foul_type: text(event.foul_type),
    corner_side: kind === "corner_kicks" ? text(event.side) : null,
  };
}

/** One row of the shots table, before the coordinates are turned to one direction. */
function shotRow(record: Obj, shot: Obj): Obj {
  const [playerId, playerName] = person(shot, "player_");
  const [assistId, assistName] = person(shot, "assist_player_");
  const [secondId, secondName] = person(shot, "second_assist_player_");
  let mouth = [number(shot.target_position_y), number(shot.target_position_z)];
  // the feed's placeholder on a shot that never reached the goal line
  if (mouth[0] === 0 && mouth[1] === 0) mouth = [null, null];
  const inside = text(shot.inside_box);
  return {
    ...eventBase(shot),
    player_id: playerId,
    player_name: playerName,
    assist_player_id: assistId,
    assist_player_name: assistName,
    second_assist_player_id: secondId,
    second_assist_player_name: secondName,
    assist_type: text(shot.assist_type_shot_at_goal),
    shot_type: text(shot.type_of_shot),
    origin: text(shot.origin),
    chance_evaluation: text(shot.chance_evaluation),
    shot_result: text(shot.shot_result),
    is_goal: record.sub_type === "goals",
    is_penalty: record.type === "penalties",
    is_shootout: shot.game_section === "penalty",
    xg: number(shot.xG),
    distance_to_goal: number(shot.distance_to_goal),
    inside_box: inside === null ? null : inside.toLowerCase() === "true",
    goal_mouth_y: mouth[0],
    goal_mouth_z: mouth[1],
    woodwork_location: text(shot.woodwork_location),
    shot_speed: number(shot.shot_speed),
    position_x: number(shot.position_x),
    position_y: number(shot.position_y),
  };
}

/**
 * Whether one shot was aimed at the goal at `position_x` 105. The feed's own distance to goal says so,
 * even for a shot from the other half; without it, the nearer goal.
 */
function attacksHighX(shot: Obj): boolean {
  const offCenter = shot.position_y - PITCH_WIDTH / 2;
  const toHigh = Math.hypot(PITCH_LENGTH - shot.position_x, offCenter);
  const toLow = Math.hypot(shot.position_x, offCenter);
  const distance = shot.distance_to_goal;
  return distance === null ? toHigh < toLow : Math.abs(toHigh - distance) < Math.abs(toLow - distance);
}

/**
 * Add `x` / `y`: every shot as if its team attacked the goal at `x` 105. A team attacks one goal for a
 * whole period, so its shots vote on which one.
 */
function turnToOneGoal(shots: Obj[]): void {
  const votes = new Map<string, number>();
  const located = shots.filter((s) => s.position_x !== null && s.position_y !== null);
  const key = (s: Obj): string => JSON.stringify([s.game_section, s.side]);
  for (const s of located) votes.set(key(s), (votes.get(key(s)) ?? 0) + (attacksHighX(s) ? 1 : -1));
  for (const s of located) {
    const high = (votes.get(key(s)) ?? 0) >= 0;
    s.x = high ? s.position_x : round2(PITCH_LENGTH - s.position_x);
    s.y = high ? s.position_y : round2(PITCH_WIDTH - s.position_y);
  }
}

/** Rows in time order (ties keep their order) with the same columns for every match. */
function timed(rows: Obj[], columns: readonly string[]): Row[] {
  const when = (r: Obj): string => r.event_time ?? "";
  return [...rows]
    .sort((a, b) => (when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : 0))
    .map((r) => Object.fromEntries(columns.map((c) => [c, r[c] ?? null])));
}

const matchInfo = (body: Obj): Row[] =>
  rowsToFrame(isPlainObject(body.match_info) && Object.keys(body.match_info).length ? [body.match_info] : [], OPTS);

/** The three tables of a key-events body: `match_info` (one row), `shots` and `events`, in the order played. */
export function parse_mls_match_events_tables(raw: unknown): { match_info: Row[]; shots: Row[]; events: Row[] } {
  const body: Obj = isPlainObject(raw) ? raw : {};
  const events: Obj[] = [];
  const shots: Obj[] = [];
  for (const record of objs(body.events)) {
    let event = record.event;
    if (!isPlainObject(event)) continue;
    // a penalty nests its shot
    if (record.type === "penalties" && isPlainObject(event.shot_at_goal)) event = { ...event, ...event.shot_at_goal };
    events.push(eventRow(record, event));
    if (record.type === "shot_at_goals" || record.type === "penalties") shots.push(shotRow(record, event));
  }
  turnToOneGoal(shots);
  return { match_info: matchInfo(body), shots: timed(shots, SHOT_COLUMNS), events: timed(events, EVENT_COLUMNS) };
}

/**
 * Parse a match's key events: `events` (default, one row per event), or `shots` / `match_info` via `section`.
 *
 * `x` / `y` of `shots` turn every shot to one goal, `x` 0 to 105 meters toward it and `y` 0 to 68 with the
 * attacking team's left at the high end; `position_x` / `position_y` keep the feed's values. An own goal is
 * an `own_goals` row of `events`, not a shot.
 */
export function parse_mls_match_events(raw: unknown, section?: string): Row[] {
  return pickSection("parse_mls_match_events", parse_mls_match_events_tables(raw), section);
}

/** One row of the commentary table. */
function commentaryRow(item: Obj): Obj {
  const [minute, stoppage] = minutes(item);
  const [min, sec] = [number(item.minute), number(item.second)];
  return {
    event_id: text(item.event_id),
    event_type: text(item.type),
    sub_type: text(item.sub_type),
    game_section: text(item.game_section),
    minute,
    stoppage_minute: stoppage,
    clock_seconds: min === null || sec === null ? null : Math.trunc(min * 60 + sec),
    event_time: text(item.event_time),
    team_id: text(item.team_id),
    team_name: text(item.team_short_name),
    team_abbreviation: text(item.team_three_letter_code),
    player_id: text(item.player_id),
    other_player_id: text(item.second_player_id),
    commentary: text(item.commentary),
  };
}

/** The two tables of a commentary body: `match_info` (one row) and `commentary`, first item first. */
export function parse_mls_match_commentary_tables(raw: unknown): { match_info: Row[]; commentary: Row[] } {
  const body: Obj = isPlainObject(raw) ? raw : {};
  // Items that share a second go by event id, the end of the match last.
  const last = (r: Obj): number => (r.event_type === "MatchEnd" ? 1 : 0);
  const rows = objs(body.commentary)
    .map(commentaryRow)
    .sort((a, b) => last(a) - last(b) || (digits(a.event_id) ?? 0) - (digits(b.event_id) ?? 0));
  return { match_info: matchInfo(body), commentary: timed(rows, COMMENTARY_COLUMNS) };
}

/**
 * Parse a match's text commentary: `commentary` (default, one row per item, first item first), or
 * `match_info` via `section`. `event_id` is the id of the same event in `parse_mls_match_events`.
 */
export function parse_mls_match_commentary(raw: unknown, section?: string): Row[] {
  return pickSection("parse_mls_match_commentary", parse_mls_match_commentary_tables(raw), section);
}
