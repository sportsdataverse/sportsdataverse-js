// Flat-API parser registry. A flat wrapper carries a `parser` name on its
// `WrapperDef`; when a caller passes `{ parsed: true }` the wrapper dispatch
// (src/leagues/_make_flat.ts) looks the parser up here and runs it over the raw
// JSON. Mirrors the `ENDPOINT_PARSERS` / `MLB_ENDPOINT_PARSERS` registries
// in `sportsdataverse-py`.

import {
  parse_mlb_list,
  parse_mlb_teams,
  parse_mlb_schedule,
  parse_mlb_team_roster,
  parse_mlb_standings,
  parse_mlb_person_stats,
  parse_mlb_boxscore,
  parse_mlb_linescore,
  parse_mlb_play_by_play,
  parse_mlb_win_probability,
  parse_mlb_draft_latest,
  parse_mlb_timecodes,
  parse_mlb_draft,
  parse_mlb_game_content,
  parse_mlb_game_context_metrics,
  parse_mlb_meta,
} from "./mlb.js";
import { parse_mlb_pbp } from "./mlb_pbp.js";
import {
  parse_nhl_web_pbp,
  parse_nhl_web_boxscore,
  parse_nhl_web_landing,
  parse_nhl_web_right_rail,
  parse_nhl_web_schedule,
  parse_nhl_web_score,
  parse_nhl_web_club_schedule,
  parse_nhl_web_standings,
  parse_nhl_web_standings_season,
  parse_nhl_web_club_stats,
  parse_nhl_web_roster,
  parse_nhl_web_player_landing,
  parse_nhl_web_player_game_log,
  parse_nhl_web_leaders,
  parse_nhl_web_draft_picks,
  parse_nhl_web_player_spotlight,
  parse_nhl_web_draft_rankings,
  parse_nhl_web_playoff_series,
  parse_nhl_web_partner_game_odds,
  parse_nhl_web_flat,
  parse_nhl_web_playoff_bracket,
  parse_nhl_web_playoff_carousel,
  parse_nhl_web_ppt_replay,
  parse_nhl_web_team_prospects,
  parse_nhl_web_tv_schedule,
} from "./nhl_api_web.js";
import {
  parse_edge_top10,
  parse_edge_detail,
  parse_edge_shot_location,
  parse_edge_zone_time,
  parse_edge_sog_details,
  parse_edge_sog_summary,
  parse_edge_hardest_shots,
  parse_edge_payload,
} from "./nhl_edge.js";
import { parse_nhl_stats_rest } from "./nhl_stats_rest.js";
import { parse_nhl_records } from "./nhl_records.js";
import {
  parse_nfl_standings,
  parse_nfl_rosters,
  parse_nfl_teams_history,
  parse_nfl_team,
  parse_nfl_weeks,
  parse_nfl_weeks_by_date,
  parse_nfl_combine_profiles,
  parse_nfl_draft_picks,
  parse_nfl_injuries,
  parse_nfl_game_summaries,
  parse_nfl_weekly_game_details,
} from "./nfl_api.js";
import {
  parse_mlb_statcast_leaderboard,
  parse_mlb_statcast_search,
  parse_mlb_statcast_gamefeed,
  parse_mlb_statcast_schedule,
  parse_mlb_statcast_html_leaderboard,
  parse_mlb_statcast_player,
} from "./mlb_statcast.js";
import {
  parse_odds_api_sports,
  parse_odds_api_sports_odds,
  parse_odds_api_sports_scores,
  parse_odds_api_sports_events,
  parse_odds_api_sports_participants,
  parse_odds_api_event_odds,
  parse_odds_api_event_markets,
  parse_odds_api_sports_odds_history,
  parse_odds_api_sports_events_history,
  parse_odds_api_event_odds_history,
} from "./odds_api.js";
import {
  parse_recruiting_list,
  parse_recruiting_paged_list,
  parse_recruiting_institution_rankings,
  parse_recruiting_ranking_feed,
} from "./recruiting.js";
import {
  parse_sports247_result_set,
  parse_sports247_teams,
  parse_sports247_institution_rankings,
  parse_sports247_site_page,
} from "./sports247.js";
import {
  parse_cbs_list,
  parse_cbs_scoreboard,
  parse_cbs_standings,
  parse_cbs_odds,
} from "./cbs.js";
import {
  parse_fox_list,
  parse_fox_scoreboard,
  parse_fox_standings,
  parse_fox_event,
  parse_fox_team_roster,
  parse_fox_search,
} from "./fox.js";
import {
  parse_yahoo_scores_list,
  parse_yahoo_scores_scoreboard,
  parse_yahoo_scores_boxscore,
} from "./yahoo_scores.js";
import {
  parse_yahoo_league_odds,
  parse_yahoo_list,
  parse_yahoo_stats,
  parse_yahoo_tennis_matches,
} from "./yahoo.js";
import {
  parse_hockeytech_seasons,
  parse_hockeytech_schedule,
  parse_hockeytech_teams,
  parse_hockeytech_team_roster,
  parse_hockeytech_player_stats,
  parse_hockeytech_game_shifts,
  parse_hockeytech_standings,
  parse_hockeytech_leaders,
  parse_hockeytech_pbp,
  parse_hockeytech_game_summary,
  parse_hockeytech_scorebar,
  parse_hockeytech_player_search,
  parse_hockeytech_stats,
  parse_hockeytech_player_game_log,
  parse_hockeytech_transactions,
  parse_hockeytech_playoff_bracket,
} from "./hockeytech.js";
import {
  parse_torvik_ratings,
  parse_torvik_team_factors,
  parse_torvik_game_stats,
  parse_torvik_player_stats,
  parse_torvik_game_schedule,
} from "./torvik.js";
import {
  parse_pff_report,
  parse_pff_player_detail,
  parse_pff_v2_table,
} from "./pff_api.js";
import { parse_nfl_pro_stats } from "./nfl_pro.js";
import { parse_on3_rdb } from "./on3.js";
import { parse_asa, parse_asa_goals_added } from "./asa.js";
import { parse_mls_api, parse_mls_entity, parse_mls_standings, parse_mls_match } from "./mls_api.js";
import { parse_mls_match_commentary, parse_mls_match_events } from "./mls_match_feed.js";
import { parse_nwsl_sdp, parse_nwsl_standings, parse_nwsl_stats, parse_nwsl_lineups } from "./nwsl_api.js";
import { parse_nba_stats_result_sets } from "./nba_stats.js";
import type { ParsedTables, ParserRow } from "../core/types.js";

/**
 * A flat-API parser: raw JSON -> tidy rectangular rows.
 *
 * @remarks
 * `section` is only meaningful for a multi-table parser (see `MULTI_TABLE_SECTIONS` in
 * `_frames.ts`); single-table parsers ignore it.
 */
export type ParserFn = (raw: unknown, section?: string) => ParserRow[];

/** Named tables from one payload (a multi-table page, e.g. KenPom or PFF `/v1/teams`): the shared type. */
export type { ParsedTables };

/**
 * A registered flat-API parser: tidy rows, or — for a payload that carries
 * several tables (sdv-py returns a dict of frames there) — a dict of row arrays.
 *
 * @remarks
 * The dict shape is returned only by a dict-default multi-table parser called without a
 * `section` (`parse_pff_report`, `parse_kenpom_page`, `parse_nba_stats_result_sets`).
 */
export type FlatParserFn = (raw: unknown, section?: string) => ParserRow[] | ParsedTables;

/**
 * Registered parsers, keyed by the `parser` name on a flat `WrapperDef`.
 *
 * @remarks
 * Mirrors sdv-py's `ENDPOINT_PARSERS` / `MLB_ENDPOINT_PARSERS`. Node-only parsers (KenPom's
 * cheerio-backed HTML parser) are not listed here; they are added at import time through
 * {@link registerParser} and tracked in {@link NODE_ONLY_PARSERS}. The object is mutable: a
 * `registerParser` call adds a key in place. `parse_nba_stats_result_sets` is cast to
 * {@link ParserFn} because its multi-set payloads return a dict of row arrays.
 */
export const PARSERS: Record<string, FlatParserFn> = {
  // ---- MLB Stats API ----
  // Generic list flattener (the default for most endpoints).
  parse_mlb_list,
  // Dedicated parsers (extra unrolling logic).
  parse_mlb_teams,
  parse_mlb_schedule,
  parse_mlb_team_roster,
  parse_mlb_standings,
  parse_mlb_person_stats,
  parse_mlb_boxscore,
  parse_mlb_linescore,
  parse_mlb_play_by_play,
  parse_mlb_win_probability,
  parse_mlb_draft_latest,
  parse_mlb_timecodes,
  parse_mlb_pbp,
  parse_mlb_draft,
  parse_mlb_game_content,
  parse_mlb_game_context_metrics,
  parse_mlb_meta,
  // ---- NHL api-web (modern game-feed) ----
  parse_nhl_web_pbp,
  parse_nhl_web_boxscore,
  parse_nhl_web_landing,
  parse_nhl_web_right_rail,
  parse_nhl_web_schedule,
  parse_nhl_web_score,
  parse_nhl_web_club_schedule,
  parse_nhl_web_standings,
  parse_nhl_web_standings_season,
  parse_nhl_web_club_stats,
  parse_nhl_web_roster,
  parse_nhl_web_player_landing,
  parse_nhl_web_player_game_log,
  parse_nhl_web_leaders,
  parse_nhl_web_draft_picks,
  parse_nhl_web_player_spotlight,
  parse_nhl_web_draft_rankings,
  parse_nhl_web_playoff_series,
  parse_nhl_web_partner_game_odds,
  parse_nhl_web_flat,
  parse_nhl_web_playoff_bracket,
  parse_nhl_web_playoff_carousel,
  parse_nhl_web_ppt_replay,
  parse_nhl_web_team_prospects,
  parse_nhl_web_tv_schedule,
  // ---- NHL EDGE (player/team tracking) ----
  parse_edge_top10,
  parse_edge_detail,
  parse_edge_shot_location,
  parse_edge_zone_time,
  parse_edge_sog_details,
  parse_edge_sog_summary,
  parse_edge_hardest_shots,
  parse_edge_payload,
  // ---- NHL Stats REST + Records (shared {data:[...]} generic) ----
  parse_nhl_stats_rest,
  parse_nhl_records,
  // ---- NFL.com "Shield" API (api.nfl.com /football/v2) ----
  parse_nfl_standings,
  parse_nfl_rosters,
  parse_nfl_teams_history,
  parse_nfl_team,
  parse_nfl_weeks,
  parse_nfl_weeks_by_date,
  parse_nfl_combine_profiles,
  parse_nfl_draft_picks,
  parse_nfl_injuries,
  parse_nfl_game_summaries,
  parse_nfl_weekly_game_details,
  // ---- Baseball Savant / Statcast (baseballsavant.mlb.com) ----
  parse_mlb_statcast_leaderboard,
  parse_mlb_statcast_search,
  parse_mlb_statcast_gamefeed,
  parse_mlb_statcast_schedule,
  parse_mlb_statcast_html_leaderboard,
  parse_mlb_statcast_player,
  // ---- The Odds API (api.the-odds-api.com) ----
  parse_odds_api_sports,
  parse_odds_api_sports_odds,
  parse_odds_api_sports_scores,
  parse_odds_api_sports_events,
  parse_odds_api_sports_participants,
  parse_odds_api_event_odds,
  parse_odds_api_event_markets,
  parse_odds_api_sports_odds_history,
  parse_odds_api_sports_events_history,
  parse_odds_api_event_odds_history,
  // ---- 247Sports Recruit Database (api.247sports.com /rdb/v1) ----
  // Generic list flattener (the default for most endpoints).
  parse_recruiting_list,
  // Dedicated parsers (envelope unrolling logic).
  parse_recruiting_paged_list,
  parse_recruiting_institution_rankings,
  parse_recruiting_ranking_feed,
  // ---- 247Sports RDB (ipa.247sports.com) + site pages (247sports.com *.json) ----
  // Faithful ports of sdv-py's sports247 / sports247_site_pages parsers.
  parse_sports247_result_set,
  parse_sports247_teams,
  parse_sports247_institution_rankings,
  parse_sports247_site_page,
  // ---- CBS Sports API (api.cbssports.com/napi) ----
  // Generic list flattener (the default for most endpoints).
  parse_cbs_list,
  // Dedicated parsers (envelope unrolling logic).
  parse_cbs_scoreboard,
  parse_cbs_standings,
  parse_cbs_odds,
  // ---- Fox Sports Fox (api.foxsports.com/bifrost/v1) ----
  // Generic module-shell flattener (the default for most endpoints).
  parse_fox_list,
  // Dedicated parsers (nested-list unrolling logic).
  parse_fox_scoreboard,
  parse_fox_standings,
  parse_fox_event,
  parse_fox_team_roster,
  parse_fox_search,
  // ---- Yahoo Sports scores (api-secure.sports.yahoo.com /v1/scores/s) ----
  // Generic service-envelope flattener + two dedicated keyed-map unrollers.
  parse_yahoo_scores_list,
  parse_yahoo_scores_scoreboard,
  parse_yahoo_scores_boxscore,
  // ---- Yahoo Sports stats stats-graph (graphite-secure.sports.yahoo.com) ----
  // Generic GraphQL-envelope flattener (default) + nested stat-array unroller.
  parse_yahoo_league_odds,
  parse_yahoo_list,
  parse_yahoo_stats,
  parse_yahoo_tennis_matches,
  // ---- HockeyTech / LeagueStat (lscluster.hockeytech.com + cluster.leaguestat.com) ----
  // One parser per feed view (modulekit SiteKit envelopes, statviewfeed
  // standings/leaders/pbp, gc gamesummary).
  parse_hockeytech_seasons,
  parse_hockeytech_schedule,
  parse_hockeytech_teams,
  parse_hockeytech_team_roster,
  parse_hockeytech_player_stats,
  parse_hockeytech_game_shifts,
  parse_hockeytech_standings,
  parse_hockeytech_leaders,
  parse_hockeytech_pbp,
  parse_hockeytech_game_summary,
  parse_hockeytech_scorebar,
  parse_hockeytech_player_search,
  parse_hockeytech_stats,
  parse_hockeytech_player_game_log,
  parse_hockeytech_transactions,
  parse_hockeytech_playoff_bracket,
  // ---- BartTorvik / T-Rank (barttorvik.com) ----
  // Two header-CSV parsers, one headerless-CSV (67 positional cols), two
  // headerless-JSON (31 / 55 positional cols).
  parse_torvik_ratings,
  parse_torvik_team_factors,
  parse_torvik_game_stats,
  parse_torvik_player_stats,
  parse_torvik_game_schedule,
  // ---- PFF Developer API (api.pff.com) ----
  // /v1 envelopes (one table, or a dict for matrix / multi-key bodies), /v1
  // player-detail weeks, and the self-describing /v2 tables.
  // `section` (MULTI_TABLE_SECTIONS) maps to py's report / career / table.
  parse_pff_report,
  parse_pff_player_detail,
  parse_pff_v2_table,
  // ---- NFL Pro (pro.nfl.com /api/secured/stats/*) ----
  parse_nfl_pro_stats,
  // ---- KenPom (kenpom.com HTML): parse_kenpom_page is NODE-ONLY; importing
  // src/parsers/kenpom.ts adds it via registerParser (see NODE_ONLY_PARSERS).
  // ---- Keyless providers / league APIs (vendored from sdv-py) ----
  parse_on3_rdb,
  parse_asa,
  parse_asa_goals_added,
  parse_mls_api,
  parse_mls_entity,
  parse_mls_standings,
  parse_mls_match,
  parse_mls_match_events,
  parse_mls_match_commentary,
  parse_nwsl_sdp,
  parse_nwsl_standings,
  parse_nwsl_stats,
  parse_nwsl_lineups,
  // ---- stats.nba.com / stats.wnba.com (resultSets envelope; one generic parser) ----
  // Multi-set payloads return { [setName]: rows }, hence the cast.
  parse_nba_stats_result_sets: parse_nba_stats_result_sets as ParserFn,
};

/**
 * Parsers registered at runtime by a node-side family runtime instead of listed
 * above, because they pull in a heavy dependency the browser parser bundle
 * (`npm run bundle:parsers`, the docs playground) must not carry — e.g. KenPom's
 * HTML parser needs cheerio (the bundle would grow ~4x), and the playground
 * never reaches that family. Importing the package root (or the
 * `sportsdataverse/parsers` entry, src/parsers/index.ts) registers them; the
 * browser bundle is built from src/parsers/browser.ts, which leaves them out.
 *
 * @remarks
 * Empty until a node-side runtime calls {@link registerParser}; in the browser parser
 * bundle it stays empty. Membership answers "is this parser absent from the browser bundle?".
 */
export const NODE_ONLY_PARSERS = new Set<string>();

/**
 * Register a node-only parser (see {@link NODE_ONLY_PARSERS}).
 *
 * @param name - The parser name a flat `WrapperDef` refers to (e.g. `"parse_kenpom_page"`).
 * @param fn - The parser; it is stored in {@link PARSERS} under `name`.
 * @returns Nothing.
 * @remarks
 * Mutates {@link PARSERS} and {@link NODE_ONLY_PARSERS} in place; an existing entry under
 * `name` is overwritten without warning.
 * @example
 * registerParser("parse_kenpom_page", parse_kenpom_page);
 * parserFor("parse_kenpom_page"); // the function just registered
 */
export function registerParser(name: string, fn: FlatParserFn): void {
  PARSERS[name] = fn;
  NODE_ONLY_PARSERS.add(name);
}

/**
 * Look up a parser by name. Returns `undefined` when `name` is missing or not
 * registered, so the caller falls back to returning the raw payload.
 *
 * @param name - A key of {@link PARSERS} (a flat wrapper's `parser`); `undefined` or `""`
 *   resolves to no parser.
 * @returns The registered parser, or `undefined`.
 * @example
 * const rows = parserFor("parse_nhl_web_pbp")?.(payload) ?? payload;
 */
export function parserFor(name?: string): FlatParserFn | undefined {
  return name ? PARSERS[name] : undefined;
}
