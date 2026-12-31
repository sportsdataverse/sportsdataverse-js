// The basketball competition names: sdv-py mints `fiba_wc_schedule`, `wbbl_pbp`, `lnb_standings`, ...
// (254 of them) at import time from tools/codegen/basketball_competitions.yaml, so no endpoint YAML
// describes them. This builds the three families' endpoint YAMLs (`fiba_comps`, `genius_comps`,
// `atrium_comps`) from that registry and the base endpoints each name calls. The functions themselves
// are translated (tools/transpile); test/competitions.test.js holds the parameters written here to
// the translated signatures, so a change upstream fails instead of going stale.
import { parse, Document } from "yaml";

export const REGISTRY_FILE = "basketball_competitions.yaml";

const EDITION =
  "Edition season key (see the season rule above). Omitted = the newest edition that has started.";
const COMP =
  "FIBA competition id (one per edition); skips the edition lookup. Needed when a season lists several editions. " +
  "Checked to be an edition of this competition (one cached request).";
const LOCALE = "Label locale, e.g. en-EN; omitted = the site's own language.";

const int = (name, description, more) => ({ name, query_key: name, type: "int", description, ...more });
const str = (name, description, more) => ({ name, query_key: name, type: "str", description, ...more });

const fibaListing = [int("season", EDITION), int("comp", COMP)];
const fibaGame = [
  int("season", "Edition season key. Required unless comp is given: a game function never guesses the edition."),
  int("comp", COMP),
];
const fibaId = int("game_id", "FIBA game id (game_id in the schedule).", { required: true });
const geniusId = int("match_id", "Genius match id (match_id in the schedule) of a game of this competition.", {
  required: true,
});
const atriumListing = [
  int("season", "Season END year (see the season rule above). Omit season and season_id for the site's current season."),
  str("season_id", "Season UUID (season_id in the seasons listing); skips the END-year lookup."),
  str("competition_id", "Competition UUID (a site carries many: conferences, cups); needed when several share the season."),
  str("locale", LOCALE),
];
const atriumId = str("fixture_id", "Fixture UUID (fixture_id in the schedule).", { required: true });

// platform -> suffix -> [base family, base short, query params, path/id param, summary]
export const COMPETITIONS = {
  fiba: {
    editions: [
      "fiba_gdap",
      "editions",
      [int("season", "First season (inclusive); omitted = all editions."), int("to_season", "Last season, inclusive.")],
      null,
      (c) => `Every edition of ${c}.`,
    ],
    schedule: ["fiba_gdap", "schedule", fibaListing, null, (c) => `Schedule and results of one ${c} edition, one row per game.`],
    standings: ["fiba_gdap", "final_standings", fibaListing, null, (c) => `Final standings of one ${c} edition.`],
    teams: ["fiba_gdap", "teams", fibaListing, null, (c) => `Teams of one ${c} edition.`],
    player_box: ["fiba_gamepage", "box_players", fibaGame, fibaId, (c) => `Player box score of one ${c} game.`],
    team_box: ["fiba_gamepage", "box_teams", fibaGame, fibaId, (c) => `Team box score of one ${c} game.`],
    pbp: ["fiba_gamepage", "pbp", fibaGame, fibaId, (c) => `Play-by-play of one ${c} game.`],
    shots: ["fiba_gamepage", "shots", fibaGame, fibaId, (c) => `Shot chart of one ${c} game.`],
  },
  genius: {
    competitions: ["genius", "competitions", [], null, (c, e) => `Every competition of the ${e.org} Genius org (${c}), with its END-year season.`],
    schedule: [
      "genius",
      "schedule",
      [
        int("season", "END-year season (see the season rule above). Omitted = the newest season the org lists."),
        int("comp_id", "Genius competition id; skips the season lookup (needed when the label rule matches several competitions)."),
        int("round_number", "Round to list; -1 (default) lists every round.", { default: -1 }),
      ],
      null,
      (c) => `Every match of one ${c} season (hosted WebStats): ids, status, venue, teams and scores.`,
    ],
    team_box: ["genius", "team_box", [], geniusId, (c) => `Team box score of a finished ${c} game.`],
    player_box: ["genius", "player_box", [], geniusId, (c) => `Player box score of a finished ${c} game.`],
    pbp: ["genius", "pbp", [], geniusId, (c) => `Play-by-play of a finished ${c} game.`],
    shots: ["genius", "shots", [], geniusId, (c) => `Shot chart of a finished ${c} game.`],
  },
  atrium: {
    seasons: ["atrium", "seasons", [str("locale", LOCALE)], null, (c) => `Every season and competition id of ${c}.`],
    schedule: ["atrium", "fixtures", atriumListing, null, (c) => `Fixtures (schedule and results) of a ${c} season.`],
    standings: ["atrium", "standings", atriumListing, null, (c) => `Standings of a ${c} season.`],
    teams: ["atrium", "teams", atriumListing, null, (c) => `Teams of a ${c} season.`],
    player_box: ["atrium", "box_score", [str("locale", LOCALE)], atriumId, (c) => `Player box score of a ${c} game.`],
    team_box: ["atrium", "team_box_score", [str("locale", LOCALE)], atriumId, (c) => `Team box score of a ${c} game.`],
    pbp: ["atrium", "pbp", [str("locale", LOCALE)], atriumId, (c) => `Play-by-play of a ${c} game.`],
    shots: ["atrium", "shots", [str("locale", LOCALE)], atriumId, (c) => `Shot chart of a ${c} game.`],
  },
};

const GENDER = { men: "men's", women: "women's", both: "men's and women's" };

/** The season of a documented Genius schedule where the league's own list ends before 2026. */
const LAST_SEASON = { esake: 2023, lnbm: 2017 };

function exampleArgs(platform, suffix, entry) {
  const season = entry.example_season;
  if (platform === "fiba") {
    if (entry.prefix === "fiba_wc" && COMPETITIONS.fiba[suffix][3]) return { game_id: 100720, season: 2023 };
    return COMPETITIONS.fiba[suffix][3] ? {} : { season };
  }
  return platform === "genius" && suffix === "schedule" ? { season: season ?? LAST_SEASON[entry.prefix] ?? 2026 } : {};
}

/** Endpoint YAMLs (name -> text) of the competition families, given the derived base families. */
export function competitionFamilies(registryText, baseText, ref) {
  const registry = parse(registryText);
  const unknown = Object.keys(registry).filter((k) => !COMPETITIONS[k]);
  if (unknown.length > 0) throw new Error(`${REGISTRY_FILE}: unknown platform(s) ${unknown.join(", ")}`);
  const bases = new Map();
  const base = (family, short) => {
    if (!bases.has(family)) bases.set(family, parse(baseText(family)));
    const doc = bases.get(family);
    const ep = doc.endpoints.find((e) => e.short === short);
    if (!ep) throw new Error(`${REGISTRY_FILE}: ${family} has no endpoint ${short}`);
    return { doc, ep };
  };
  const out = new Map();
  for (const [platform, table] of Object.entries(COMPETITIONS)) {
    const api = `${platform}_comps`;
    const endpoints = [];
    for (const entry of registry[platform] ?? []) {
      const { prefix, label, gender, season_rule: rule } = entry;
      if (!prefix || !label || !GENDER[gender] || !rule)
        throw new Error(`${REGISTRY_FILE}: ${platform} entry ${entry.key ?? prefix} lacks a prefix, label, gender or season_rule`);
      for (const [suffix, [family, short, query, id, summary]] of Object.entries(table)) {
        const { doc, ep } = base(family, short);
        const fixed = { website_id: entry.website_id, org: entry.org };
        const path = ep.path
          // an id these names may leave out: the function starts at the page without it (/{org}/en/schedule)
          .replace(/\/\w+\/\{(\w+)\}/g, (part, name) => (query.some((q) => q.name === name) ? "" : part))
          .replace(/\{(\w+)\}/g, (token, name) => fixed[name] ?? token);
        const inPath = id && path.includes(`{${id.name}}`);
        const { query_key: _key, ...pathId } = id ?? {};
        const extra = [...(id && !inPath ? [id] : []), ...query];
        endpoints.push({
          short: `${prefix}_${suffix}`,
          public_name: `${prefix}_${suffix}`,
          summary: `${summary(label, entry)} ${label} (${GENDER[gender]}); season rule: ${String(rule).trim().replace(/\.$/, "")}.`,
          ...(ep.host || doc.host !== base(...firstBase(table)).doc.host ? { host: ep.host ?? doc.host } : {}),
          path,
          ...(inPath ? { path_params: [pathId] } : {}),
          ...(extra.length > 0 ? { extra_params: extra } : {}),
          example_args: exampleArgs(platform, suffix, entry),
          parser: ep.parser,
          returns_schema: ep.returns_schema,
        });
      }
    }
    const { doc } = base(...firstBase(table));
    const yaml = new Document({ api, host: doc.host, endpoints }, { aliasDuplicateObjects: false });
    yaml.commentBefore =
      ` DERIVED from sportsdataverse/sportsdataverse-py@${ref}\n tools/codegen/${REGISTRY_FILE} by tools/codegen/competitions.mjs.` +
      "\n DO NOT EDIT: change the registry upstream, or the table in competitions.mjs, then `npm run vendor`.";
    out.set(api, yaml.toString({ lineWidth: 0, indentSeq: false }));
  }
  return out;
}

const firstBase = (table) => Object.values(table)[0].slice(0, 2);
