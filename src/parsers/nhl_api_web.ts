// Parsers for the modern NHL game-feed API (`api-web.nhle.com/v1/`). Faithful
// port of `sportsdataverse/nhl/nhl_api_web_parsers.py`:
//
//   - return an array of flat row objects (the JS analogue of a polars frame);
//   - empty / malformed payloads return `[]` instead of throwing, so callers
//     can chain without null-checks;
//   - column keys are deep-flattened (`_`) and snake_cased via `normalize`.
//
// Each `nhl_api_web_*` wrapper ships a different payload shape — game-center
// deep dives carry per-team player arrays, schedules nest day -> games,
// leaderboards key by stat-category, and the right-rail endpoint exposes
// multiple independent sub-frames. The two Python dispatchers
// (`parse_nhl_web_right_rail`, `parse_nhl_web_club_stats`) return a dict of
// sub-frames by default; in the JS flat-API contract a parser returns one frame,
// so these return their PRIMARY sub-frame by default (right_rail ->
// season_series, club_stats -> skaters) and any other via `section`
// (MULTI_TABLE_SECTIONS). The every-frame forms are exported as
// `parse_nhl_web_right_rail_tables` / `parse_nhl_web_club_stats_tables`.

import { normalize } from "./_normalize.js";
import { pickSection } from "./_frames.js";
import type { ParserRow } from "../core/types.js";

/** Is `v` a plain object (not null, not an array)? */
function isPlainObject(v: any): boolean {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

/**
 * sdv-py `_error_envelope_code`: a body of exactly `{code, message}` with an HTTP
 * 4xx/5xx `code` is an error, not data.
 */
function isErrorEnvelope(raw: Record<string, any>): boolean {
  const keys = Object.keys(raw);
  return (
    keys.length === 2 && "code" in raw && "message" in raw &&
    Number.isInteger(raw.code) && raw.code >= 400 && raw.code <= 599
  );
}

/** A data object for a single-row parser: not empty and not an error envelope (py `_as_dict`). */
function isRowObject(v: any): boolean {
  return isPlainObject(v) && Object.keys(v).length > 0 && !isErrorEnvelope(v);
}

// ---------------------------------------------------------------------------
// 1. Game-center
// ---------------------------------------------------------------------------

/**
 * Parse `nhl_api_web_pbp()` into one row per play.
 *
 * Walks `payload.plays` (~330 plays/game) and deep-flattens each play's nested
 * `periodDescriptor` / `details` sub-dicts. Plays are identified by `eventId` +
 * `sortOrder` and typed via `typeCode` / `typeDescKey`.
 */
export function parse_nhl_web_pbp(raw: any): ParserRow[] {
  return normalize((raw ?? {})?.plays ?? []);
}

/**
 * Parse `nhl_api_web_boxscore()` into one row per (team × player).
 *
 * Boxscore ships `playerByGameStats: {awayTeam: {forwards, defense, goalies},
 * homeTeam: {...}}`. Walks all six (team × position-group) buckets and tags
 * each row with `home_away` ("home"/"away") and `position_group`
 * ("forwards"/"defense"/"goalies") so the output is one tidy long-form frame.
 */
export function parse_nhl_web_boxscore(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const byTeam = raw.playerByGameStats ?? {};
  const rows: Record<string, any>[] = [];
  for (const side of ["awayTeam", "homeTeam"]) {
    const teamBlock = byTeam[side] ?? {};
    const ha = side === "awayTeam" ? "away" : "home";
    for (const posGroup of ["forwards", "defense", "goalies"]) {
      for (const player of teamBlock[posGroup] ?? []) {
        rows.push({ home_away: ha, position_group: posGroup, ...(player ?? {}) });
      }
    }
  }
  return normalize(rows);
}

/**
 * Parse `nhl_api_web_landing()` into a single-row game profile. The nested
 * `summary` sub-dict (scoring / threeStars / penalties) is stringified to keep
 * the output one row per call.
 */
export function parse_nhl_web_landing(raw: any): ParserRow[] {
  if (!isRowObject(raw)) return [];
  return normalize([raw]);
}

/**
 * py `_to_output`'s fallback: a column mixing numbers and strings is a pandas object
 * column polars cannot type, so py casts it with `str()`. Its numbers become strings
 * here too (right_rail `team_game_stats`: `24`, `"31/59"`, `0.525424`).
 */
function stringifyMixed(rows: ParserRow[]): ParserRow[] {
  const cols = new Set(rows.flatMap((r) => Object.keys(r)));
  for (const c of cols) {
    const kinds = new Set(rows.map((r) => r[c]).filter((v) => v !== null && v !== undefined).map((v) => typeof v));
    if (!(kinds.has("string") && kinds.has("number"))) continue;
    // ponytail: Python prints an integral float as "1.0", JS "1" (JSON can't tell them apart).
    for (const r of rows) if (typeof r[c] === "number") r[c] = String(r[c]);
  }
  return rows;
}

/** A non-empty dict as a one-row frame, else `[]` (py `_single_row`). */
function singleRow(v: any): ParserRow[] {
  return isRowObject(v) ? normalize([v]) : [];
}

/**
 * Every sub-frame of `nhl_api_web_right_rail()`, keyed as sdv-py's dispatcher keys them:
 * `season_series` (head-to-head games), `shots_by_period`, `team_game_stats` (one row per
 * category), `game_info` (one row), `linescore_by_period` and `season_series_wins` (one row).
 */
export function parse_nhl_web_right_rail_tables(raw: any): Record<string, ParserRow[]> {
  const p = isPlainObject(raw) ? raw : {};
  return {
    season_series: normalize(p.seasonSeries),
    shots_by_period: normalize(p.shotsByPeriod),
    team_game_stats: stringifyMixed(normalize(p.teamGameStats)),
    game_info: singleRow(p.gameInfo),
    linescore_by_period: normalize((p.linescore ?? {}).byPeriod),
    season_series_wins: singleRow(p.seasonSeriesWins),
  };
}

/**
 * Parse `nhl_api_web_right_rail()`: `season_series` (default; one row per head-to-head
 * game), or `shots_by_period` / `team_game_stats` / `game_info` / `linescore_by_period` /
 * `season_series_wins` via `section`.
 */
export function parse_nhl_web_right_rail(raw: any, section?: string): ParserRow[] {
  return pickSection("parse_nhl_web_right_rail", parse_nhl_web_right_rail_tables(raw), section);
}

// ---------------------------------------------------------------------------
// 2. Schedule / score
// ---------------------------------------------------------------------------

/**
 * Parse `nhl_api_web_schedule()` / `_schedule_calendar()` into one row per
 * scheduled game.
 *
 * Input: `{gameWeek: [{date, dayAbbrev, numberOfGames, games: [...]}, ...]}`.
 * Walks every `gameWeek[].games[]` and prefixes the day's `date` onto each game
 * row as `schedule_date`.
 */
export function parse_nhl_web_schedule(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const week = raw.gameWeek ?? [];
  const rows: Record<string, any>[] = [];
  for (const day of week) {
    const dateStr = (day ?? {}).date;
    for (const game of (day ?? {}).games ?? []) {
      rows.push({ schedule_date: dateStr, ...(game ?? {}) });
    }
  }
  return normalize(rows);
}

/**
 * Parse `nhl_api_web_score()` into one row per game for the date. Shape:
 * `{currentDate, games: [...], gameWeek: [...]}` — the `games` array flattened.
 */
export function parse_nhl_web_score(raw: any): ParserRow[] {
  return normalize((raw ?? {})?.games ?? []);
}

/**
 * Parse `nhl_api_web_club_schedule_season()` / `_month()` / `_week()` into one
 * row per game.
 *
 * All three club-schedule endpoints share the `{games: [...]}` payload shape
 * plus a few context fields (`currentSeason`, `previousSeason`, `nextSeason`,
 * `clubTimezone`). The context fields are prefixed onto each row as `club_*`.
 */
export function parse_nhl_web_club_schedule(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const ctx = {
    club_previous_season: raw.previousSeason,
    club_current_season: raw.currentSeason,
    club_next_season: raw.nextSeason,
    club_timezone: raw.clubTimezone,
  };
  const rows = (raw.games ?? []).map((game: any) => ({ ...ctx, ...(game ?? {}) }));
  return normalize(rows);
}

// ---------------------------------------------------------------------------
// 3. Standings
// ---------------------------------------------------------------------------

/** Parse `nhl_api_web_standings()` into one row per team. */
export function parse_nhl_web_standings(raw: any): ParserRow[] {
  return normalize((raw ?? {})?.standings ?? []);
}

/** Parse `nhl_api_web_standings_season()` into one row per season. */
export function parse_nhl_web_standings_season(raw: any): ParserRow[] {
  return normalize((raw ?? {})?.seasons ?? []);
}

// ---------------------------------------------------------------------------
// 4. Team / player surfaces
// ---------------------------------------------------------------------------

/** Both sub-frames of `nhl_api_web_club_stats()` / `_club_stats_season()`: `{ skaters, goalies }`. */
export function parse_nhl_web_club_stats_tables(raw: any): Record<string, ParserRow[]> {
  const p = isPlainObject(raw) ? raw : {};
  return { skaters: normalize(p.skaters), goalies: normalize(p.goalies) };
}

/**
 * Parse `nhl_api_web_club_stats()` / `_club_stats_season()`: one row per skater
 * (`skaters`, the default) or per goalie (`section: "goalies"`).
 */
export function parse_nhl_web_club_stats(raw: any, section?: string): ParserRow[] {
  return pickSection("parse_nhl_web_club_stats", parse_nhl_web_club_stats_tables(raw), section);
}

/**
 * Parse `nhl_api_web_roster()` / `_roster_season()` into one row per player.
 *
 * Shape: `{forwards: [...], defensemen: [...], goalies: [...]}`. Merges all
 * three position groups with a `position_group` column so the output is one
 * long-form frame instead of three.
 */
export function parse_nhl_web_roster(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const rows: Record<string, any>[] = [];
  for (const posGroup of ["forwards", "defensemen", "goalies"]) {
    for (const player of raw[posGroup] ?? []) {
      rows.push({ position_group: posGroup, ...(player ?? {}) });
    }
  }
  return normalize(rows);
}

/**
 * Parse `nhl_api_web_player_landing()` into a single-row player profile. Nested
 * `featuredStats` / `careerTotals` / `last5Games` sub-frames are stringified.
 */
export function parse_nhl_web_player_landing(raw: any): ParserRow[] {
  if (!isRowObject(raw)) return [];
  return normalize([raw]);
}

/**
 * Parse `nhl_api_web_player_game_log()` into one row per game. Walks
 * `payload.gameLog` (~76 games/season for a regular skater).
 */
export function parse_nhl_web_player_game_log(raw: any): ParserRow[] {
  return normalize((raw ?? {})?.gameLog ?? []);
}

// ---------------------------------------------------------------------------
// 5. Leaders + draft
// ---------------------------------------------------------------------------

/**
 * Parse `nhl_api_web_skater_leaders()` / `_goalie_leaders()` into one row per
 * (category × player).
 *
 * The leaders payloads are keyed by stat category at the top level — e.g.
 * `{points: [<10 player rows>], goals: [...], ...}` for skaters; `{wins: [...],
 * savePctg: [...]}` for goalies. Walks every top-level list-valued key, tags
 * each row with the `category` it came from, and concatenates.
 */
export function parse_nhl_web_leaders(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const rows: Record<string, any>[] = [];
  for (const [category, players] of Object.entries(raw)) {
    if (!Array.isArray(players)) continue;
    for (const player of players) {
      if (!isPlainObject(player)) continue;
      rows.push({ category, ...player });
    }
  }
  return normalize(rows);
}

/** Parse `nhl_api_web_draft_picks()` (and `_now` variants) into one row per pick. */
export function parse_nhl_web_draft_picks(raw: any): ParserRow[] {
  return normalize((raw ?? {})?.picks ?? []);
}

/**
 * Parse `nhl_api_web_player_spotlight()` into one row per featured player. The
 * `/v1/player-spotlight` endpoint returns a bare top-level JSON array.
 */
export function parse_nhl_web_player_spotlight(raw: any): ParserRow[] {
  if (!Array.isArray(raw)) return [];
  return normalize(raw);
}

/**
 * Parse `nhl_api_web_draft_rankings()` / `_now()` into one row per prospect.
 *
 * Input: `{draftYear, categoryId, categoryKey, rankings: [...]}`. Each
 * `rankings[]` row is flattened and prefixed with the draft-year / category
 * context so a row carries both the prospect and which board it came from.
 */
export function parse_nhl_web_draft_rankings(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const base = {
    draft_year: raw.draftYear,
    category_id: raw.categoryId,
    category_key: raw.categoryKey,
  };
  const rows = (raw.rankings ?? []).map((p: any) => ({ ...base, ...(p ?? {}) }));
  return normalize(rows);
}

/**
 * Parse `nhl_api_web_playoff_series()` into one row per series game.
 *
 * Input: `{round, seriesLetter, topSeedTeam, bottomSeedTeam, games: [...]}`.
 * Emits one row per game prefixed with series context (round, series letter,
 * top/bottom seed team ids + abbrevs).
 */
export function parse_nhl_web_playoff_series(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const top = raw.topSeedTeam ?? {};
  const bottom = raw.bottomSeedTeam ?? {};
  const base = {
    round: raw.round,
    series_letter: raw.seriesLetter,
    top_seed_team_id: top.id,
    top_seed_team_abbrev: top.abbrev,
    bottom_seed_team_id: bottom.id,
    bottom_seed_team_abbrev: bottom.abbrev,
  };
  const rows = (raw.games ?? []).map((game: any) => ({ ...base, ...(game ?? {}) }));
  return normalize(rows);
}

/**
 * Parse `nhl_partner_game_odds()` into one row per (game, team, odds line).
 *
 * Input: `{currentOddsDate, lastUpdatedUTC, bettingPartner: {...}, games:
 * [{gameId, gameType, startTimeUTC, homeTeam: {id, name, abbrev, logo, odds:
 * [{description, value, qualifier}, ...]}, awayTeam: {...}}]}`. Each team's
 * `odds[]` line becomes one row tagged `home_away` and prefixed with the game and
 * betting-partner context. A team carrying no odds lines still gives one row
 * (null `odds_*`), so no game drops out.
 */
export function parse_nhl_web_partner_game_odds(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const base = {
    currentOddsDate: raw.currentOddsDate ?? null,
    lastUpdatedUTC: raw.lastUpdatedUTC ?? null,
    bettingPartner: raw.bettingPartner || {},
  };
  const rows: Record<string, any>[] = [];
  for (const game of Array.isArray(raw.games) ? raw.games : []) {
    if (!isPlainObject(game)) continue;
    const gameCtx = {
      ...base,
      gameId: game.gameId ?? null,
      gameType: game.gameType ?? null,
      startTimeUTC: game.startTimeUTC ?? null,
    };
    for (const [side, homeAway] of [["homeTeam", "home"], ["awayTeam", "away"]] as const) {
      const team = game[side];
      if (!isPlainObject(team)) continue;
      const { odds, ...teamInfo } = team;
      const lines = (Array.isArray(odds) ? odds : []).filter(isPlainObject);
      for (const line of lines.length ? lines : [{}]) {
        rows.push({
          ...gameCtx,
          home_away: homeAway,
          team: teamInfo,
          odds_description: line.description ?? null,
          odds_value: line.value ?? null,
          odds_qualifier: line.qualifier ?? null,
        });
      }
    }
  }
  return normalize(rows);
}

/**
 * Parse a small api-web lookup payload as it stands (`nhl_postal_lookup()`,
 * `nhl_location()`, `nhl_smartlinks()`, `nhl_where_to_watch()`). A JSON object
 * gives one row (nested objects flatten to `parent_child` columns); a top-level
 * array gives one row per element; anything else gives `[]`.
 */
export function parse_nhl_web_flat(raw: any): ParserRow[] {
  if (Array.isArray(raw)) return normalize(raw.filter((r) => isPlainObject(r) && Object.keys(r).length > 0));
  if (!isRowObject(raw)) return [];
  return normalize([raw]);
}

/**
 * Parse `nhl_playoff_bracket()` into one row per playoff series. Input:
 * `{bracketLogo, bracketLogoFr, series: [...]}`; the nested `topSeedTeam` /
 * `bottomSeedTeam` objects flatten to `top_seed_team_*` / `bottom_seed_team_*`.
 */
export function parse_nhl_web_playoff_bracket(raw: any): ParserRow[] {
  if (!isPlainObject(raw) || isErrorEnvelope(raw) || !Array.isArray(raw.series)) return [];
  return normalize(raw.series.filter((s: any) => isPlainObject(s) && Object.keys(s).length > 0));
}

/**
 * Parse `nhl_playoff_carousel()` into one row per playoff series. Walks every
 * `rounds[].series[]` and prefixes the season, current round and the round's
 * number / label / abbreviation onto each series row.
 */
export function parse_nhl_web_playoff_carousel(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const base = { seasonId: raw.seasonId, currentRound: raw.currentRound };
  const rows: Record<string, any>[] = [];
  for (const rnd of Array.isArray(raw.rounds) ? raw.rounds : []) {
    if (!isPlainObject(rnd) || !Array.isArray(rnd.series)) continue;
    const ctx = { ...base, roundLabel: rnd.roundLabel, roundAbbrev: rnd.roundAbbrev };
    for (const series of rnd.series) {
      if (isPlainObject(series)) rows.push({ ...ctx, roundNumber: rnd.roundNumber, ...series });
    }
  }
  return normalize(rows);
}

/**
 * Parse `nhl_ppt_replay()` / `nhl_ppt_replay_goal()` into a single row: the game
 * header with `id` emitted as `game_id`, nested objects flattened to
 * `away_team_*` / `home_team_*` / `goal_*`. A non-goal event carries the header only.
 */
export function parse_nhl_web_ppt_replay(raw: any): ParserRow[] {
  if (!isRowObject(raw)) return [];
  const { id, ...rest } = raw;
  return normalize([{ gameId: id, ...rest }]);
}

/**
 * Parse `nhl_team_prospects()` into one row per prospect: the `forwards`,
 * `defensemen` and `goalies` groups merged with a `prospect_group` column.
 */
export function parse_nhl_web_team_prospects(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const rows: Record<string, any>[] = [];
  for (const group of ["forwards", "defensemen", "goalies"]) {
    const players = raw[group];
    if (!Array.isArray(players)) continue;
    for (const p of players) if (isPlainObject(p)) rows.push({ ...p, prospect_group: group });
  }
  return normalize(rows);
}

/**
 * Parse `nhl_tv_schedule()` into one row per NHL Network broadcast, each prefixed
 * with the requested day as `schedule_date`.
 */
export function parse_nhl_web_tv_schedule(raw: any): ParserRow[] {
  if (!isPlainObject(raw)) return [];
  const rows: Record<string, any>[] = [];
  for (const b of Array.isArray(raw.broadcasts) ? raw.broadcasts : []) {
    if (isPlainObject(b)) rows.push({ schedule_date: raw.date, ...b });
  }
  return normalize(rows);
}
