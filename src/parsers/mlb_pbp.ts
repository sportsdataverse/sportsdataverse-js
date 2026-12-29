// One row per pitch, pickoff throw, substitution or other event of a game, from the MLB
// Stats API live feed. Faithful port of sdv-py's `sportsdataverse/mlb/mlb_api_pbp_parser.py`.
//
// The feed has the same shape for the majors, every minor league and the winter, Mexican and
// college summer leagues, so the columns are fixed: what a level doesn't measure is null, and
// games of any two levels stack. Hot and cold zones, links and URL names are left out.
//
// Four things are worked out from the feed: the count and outs before the event
// (`count_*_start`), the runners on base before it (`pre_on_*`), the last pitch of the plate
// appearance (`last_pitch_of_ab`), and which team bats.

import { idColumnsToStrings } from "../core/int64.js";
import type { ParserRow } from "../core/types.js";
import { isPlainObject, pyUnderscore } from "./_frames.js";

type Obj = Record<string, any>;
type Kind = "int" | "text" | "real" | "bool";
type Field = { path: string[]; kind: Kind };

const words = (s: string): string[] => s.trim().split(/\s+/);

/** Fields of a `playEvents[]` entry, by type, as paths in the feed. `link` repeats the id beside it: left out. */
const EVENT_FIELDS: Record<Kind, string> = {
  int: `index pitchNumber player.id details.awayScore details.homeScore details.disengagementNum base
    count.balls count.strikes count.outs pitchData.zone pitchData.breaks.spinRate pitchData.breaks.spinDirection
    replacedPlayer.id umpire.id details.violation.player.id reviewDetails.challengeTeamId reviewDetails.player.id`,
  text: `startTime endTime type playId pfxId actionPlayId battingOrder injuryType details.description details.event
    details.eventType details.code details.call.code details.call.description details.type.code
    details.type.description details.ballColor details.trailColor details.violation.type
    details.violation.description details.violation.player.fullName hitData.trajectory hitData.hardness
    hitData.location position.code position.name position.type position.abbreviation reviewDetails.reviewType
    reviewDetails.player.fullName`,
  bool: `isPitch isBaseRunningPlay isSubstitution details.isInPlay details.isStrike details.isBall details.isOut
    details.isScoringPlay details.hasReview details.fromCatcher details.runnerGoing reviewDetails.isOverturned
    reviewDetails.inProgress`,
  real: `pitchData.startSpeed pitchData.endSpeed pitchData.strikeZoneTop pitchData.strikeZoneBottom
    pitchData.strikeZoneWidth pitchData.strikeZoneDepth pitchData.typeConfidence pitchData.plateTime
    pitchData.extension pitchData.coordinates.aX pitchData.coordinates.aY pitchData.coordinates.aZ
    pitchData.coordinates.pfxX pitchData.coordinates.pfxZ pitchData.coordinates.pX pitchData.coordinates.pZ
    pitchData.coordinates.vX0 pitchData.coordinates.vY0 pitchData.coordinates.vZ0 pitchData.coordinates.x
    pitchData.coordinates.y pitchData.coordinates.x0 pitchData.coordinates.y0 pitchData.coordinates.z0
    pitchData.breaks.breakAngle pitchData.breaks.breakLength pitchData.breaks.breakY
    pitchData.breaks.breakVertical pitchData.breaks.breakVerticalInduced pitchData.breaks.breakHorizontal
    hitData.launchSpeed hitData.launchAngle hitData.totalDistance hitData.coordinates.coordX
    hitData.coordinates.coordY`,
};
/** Fields of the plate appearance (an `allPlays[]` entry), on each of its events. */
const PLAY_FIELDS: Partial<Record<Kind, string>> = {
  int: `result.rbi result.awayScore result.homeScore about.inning about.captivatingIndex matchup.batter.id
    matchup.pitcher.id matchup.postOnFirst.id matchup.postOnSecond.id matchup.postOnThird.id`,
  text: `result.type result.event result.eventType result.description about.halfInning about.startTime about.endTime
    matchup.batter.fullName matchup.batSide.code matchup.batSide.description matchup.pitcher.fullName
    matchup.pitchHand.code matchup.pitchHand.description matchup.splits.batter matchup.splits.pitcher
    matchup.splits.menOnBase matchup.postOnFirst.fullName matchup.postOnSecond.fullName
    matchup.postOnThird.fullName`,
  bool: `result.isOut about.isTopInning about.isComplete about.isScoringPlay about.hasReview about.hasOut`,
};
/** Fields of a review of the plate appearance's last play, which the feed keeps apart from its events' reviews. */
const REVIEW_FIELDS: Partial<Record<Kind, string>> = {
  int: "reviewDetails.challengeTeamId reviewDetails.player.id",
  text: "reviewDetails.reviewType reviewDetails.player.fullName",
  bool: "reviewDetails.isOverturned reviewDetails.inProgress",
};
/** Fields of `gameData.teams.<side>`, with the names they get after `home_` or `away_`. */
const TEAM_FIELDS: Record<string, Field> = {
  team: { path: ["name"], kind: "text" },
  team_id: { path: ["id"], kind: "int" },
  level_id: { path: ["sport", "id"], kind: "int" },
  level_name: { path: ["sport", "name"], kind: "text" },
  parent_org_id: { path: ["parentOrgId"], kind: "int" },
  parent_org_name: { path: ["parentOrgName"], kind: "text" },
  league_id: { path: ["league", "id"], kind: "int" },
  league_name: { path: ["league", "name"], kind: "text" },
};
const BASES = ["1B", "2B", "3B"] as const;
const POST: Record<string, string> = { "1B": "postOnFirst", "2B": "postOnSecond", "3B": "postOnThird" };
const PLACED: ReadonlyArray<[string, string]> = [["1st", "1B"], ["2nd", "2B"], ["3rd", "3B"]];
const PARTS = ["balls", "strikes", "outs"] as const;
const SIDES = ["home", "away"] as const;

/** Column name -> its path in the feed and its type. */
function named(fields: Partial<Record<Kind, string>>, prefix = ""): Record<string, Field> {
  const out: Record<string, Field> = {};
  for (const [kind, paths] of Object.entries(fields)) {
    for (const path of words(paths)) {
      out[prefix + pyUnderscore(path).replace(/\./g, "_")] = { path: path.split("."), kind: kind as Kind };
    }
  }
  return out;
}

const EVENT = named(EVENT_FIELDS);
const PLAY = { ...named(PLAY_FIELDS), ...named(REVIEW_FIELDS, "play_") };

/** Every column of the result, in order, with its type. */
const SCHEMA: Record<string, Kind> = { game_pk: "int", game_date: "text", at_bat_index: "int" };
for (const [name, f] of Object.entries(EVENT)) SCHEMA[name] = f.kind;
for (const when of ["start", "end"]) for (const part of PARTS) SCHEMA[`count_${part}_${when}`] = "int";
for (const base of BASES) SCHEMA[`pre_on_${base.toLowerCase()}`] = "int";
SCHEMA.last_pitch_of_ab = "bool";
for (const [name, f] of Object.entries(PLAY)) SCHEMA[name] = f.kind;
SCHEMA.batting_team = "text";
SCHEMA.fielding_team = "text";
for (const side of SIDES) for (const [name, f] of Object.entries(TEAM_FIELDS)) SCHEMA[`${side}_${name}`] = f.kind;

const asObj = (v: unknown): Obj => (isPlainObject(v) ? v : {});
const objs = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isPlainObject) : []);
const nil = (v: unknown): v is null | undefined => v === null || v === undefined;

function at(node: any, path: readonly string[]): any {
  for (const key of path) {
    if (!isPlainObject(node)) return null;
    node = node[key];
  }
  return node ?? null;
}

/** The value as its column's type; null when it can't be read as one (polars' non-strict cast). */
function cell(value: unknown, kind: Kind): unknown {
  if (nil(value)) return null;
  if (kind === "text") return typeof value === "object" ? null : String(value);
  if (kind === "bool") return typeof value === "boolean" ? value : null;
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(n)) return null;
  return kind === "int" ? Math.trunc(n) : n;
}

type Movement = { index: number; runner: any; start: any; end: any };

/** The play's runner movements in order: event index, runner, base left, base reached (null when put out). */
function movements(play: Obj): Movement[] {
  const out: Movement[] = [];
  for (const runner of objs(play.runners)) {
    const move = asObj(runner.movement);
    const details = asObj(runner.details);
    if (nil(details.playIndex)) continue;
    out.push({
      index: details.playIndex,
      runner: at(details, ["runner", "id"]),
      start: move.start ?? null,
      end: move.isOut ? null : (move.end ?? null),
    });
  }
  return out.sort((a, b) => a.index - b.index);
}

/** Who is on each base before each event of a half-inning. */
class Bases {
  on: Record<string, any> = { "1B": null, "2B": null, "3B": null };

  /** Move every runner of `batch` at once: all leave their bases, then each stands where he ended. */
  move(batch: Movement[]): void {
    for (const { start } of batch) if (start in this.on) this.on[start] = null;
    const last = new Map(batch.map((m) => [m.runner, m.end]));
    for (const [runner, end] of last) if (end in this.on) this.on[end] = runner;
  }

  /** A pinch runner, or the runner an extra inning opens with: neither is a movement in the feed. */
  change(event: Obj): void {
    const player = at(event, ["player", "id"]);
    const details = asObj(event.details);
    if (details.eventType === "runner_placed") {
      const text = String(details.description);
      this.on[PLACED.find(([word]) => text.includes(word))?.[1] ?? "2B"] = player;
    } else if (event.isSubstitution) {
      const replaced = at(event, ["replacedPlayer", "id"]);
      for (const base of BASES) if (this.on[base] !== null && this.on[base] === replaced) this.on[base] = player;
    }
  }

  /** Take the feed's own word for the bases after the plate appearance. */
  settle(play: Obj): void {
    for (const base of BASES) this.on[base] = at(play, ["matchup", POST[base], "id"]);
  }
}

/** The events of one plate appearance. One without events (it can happen in an old game) is one row. */
function playRows(play: Obj, bases: Bases, outs: number): Obj[] {
  const listed = objs(play.playEvents);
  const events: Obj[] = listed.length ? listed : [{}];
  const shared: Obj = {};
  for (const [name, f] of Object.entries(PLAY)) shared[name] = at(play, f.path);
  const final = asObj(play.count);
  for (const part of PARTS) shared[`count_${part}_end`] = final[part];
  shared.at_bat_index = at(play, ["about", "atBatIndex"]) ?? play.atBatIndex;
  const lastPitch = events.filter((e) => e.isPitch).at(-1)?.index;
  const count: Record<string, any> = { balls: 0, strikes: 0, outs };
  let waiting = movements(play);
  const rows: Obj[] = [];
  for (const event of events) {
    const index = event.index;
    if (!nil(index)) {
      bases.move(waiting.filter((m) => m.index < index));
      waiting = waiting.filter((m) => m.index >= index);
    }
    const row: Obj = {};
    for (const [name, f] of Object.entries(EVENT)) row[name] = at(event, f.path);
    for (const part of PARTS) row[`count_${part}_start`] = count[part];
    for (const base of BASES) row[`pre_on_${base.toLowerCase()}`] = bases.on[base];
    row.last_pitch_of_ab = event.isPitch ? index === lastPitch : null;
    rows.push({ ...row, ...shared });
    bases.change(event);
    for (const part of PARTS) count[part] = row[`count_${part}`] ?? count[part];
  }
  return rows;
}

/** What is the same on every row: the game and its two teams. */
function gameColumns(payload: Obj): Obj {
  const data = asObj(payload.gameData);
  const when = asObj(data.datetime);
  const out: Obj = { game_pk: payload.gamePk, game_date: when.officialDate || when.originalDate };
  for (const side of SIDES) {
    const team = at(data, ["teams", side]);
    for (const [name, f] of Object.entries(TEAM_FIELDS)) out[`${side}_${name}`] = at(team, f.path);
  }
  return out;
}

/**
 * Parse `mlb_pbp()` into one row per event: each pitch, pickoff throw, substitution, steal or timeout.
 *
 * Every field of the event and of its plate appearance is a column, named by its place in the feed
 * (`details.call.code` is `details_call_code`). The columns are the same for every game. Before 2008,
 * and in many minor-league parks still, no pitch is tracked: the pitch columns are null there.
 * `pre_on_1b` / `_2b` / `_3b` hold the runner's id as a number, where the `*_id` columns are strings.
 *
 * @param raw - The live feed, or the body of `mlb_play_by_play()` (no game or team columns to fill).
 * @returns The events in the order played; `[]` when the payload has no plays.
 */
export function parse_mlb_pbp(raw: unknown): ParserRow[] {
  const payload = asObj(raw);
  const live = at(payload, ["liveData", "plays"]);
  const plays = isPlainObject(live) && Object.keys(live).length ? live : payload;
  const game = gameColumns(payload);
  const rows: Obj[] = [];
  let half = "";
  let bases = new Bases();
  let outs = 0;
  for (const play of objs(plays.allPlays)) {
    const about = asObj(play.about);
    const now = JSON.stringify([about.inning ?? null, about.halfInning ?? null]);
    if (now !== half) {
      half = now;
      bases = new Bases();
      outs = 0;
    }
    const [batting, fielding] = about.halfInning === "bottom" ? ["home", "away"] : ["away", "home"];
    const sides = { batting_team: game[`${batting}_team`], fielding_team: game[`${fielding}_team`] };
    for (const row of playRows(play, bases, outs)) rows.push({ ...game, ...row, ...sides });
    bases.settle(play);
    outs = at(play, ["count", "outs"]) || 0;
  }
  return idColumnsToStrings(
    rows.map((row) => Object.fromEntries(Object.entries(SCHEMA).map(([name, kind]) => [name, cell(row[name], kind)])))
  ) as ParserRow[];
}
