import should from 'should';
import { readFileSync } from 'node:fs';
import sdv, { LEAGUES, WRAPPERS } from '../dist/index.js';
import { validateLeagueKeys } from '../tools/codegen/league-keys.mjs';

// sdv-py `exclude_leagues` (spec.py `League.emits`: `self.league in ep.exclude_leagues`).
// `athlete_injuries` (public `player_injuries`) is excluded for the ten ESPN league
// slugs whose Core v2 route answered HTTP 500 for every athlete tried (nine leagues,
// 2026-12-04/05) or lists no athletes (CFL). The slug is `LeagueConfig.league`, not
// the prefix: the generic `soccer` catch-all (slug eng.1) and `epl` keep the wrapper.

// ESPN slug -> JS prefix of the ten removed wrappers.
const REMOVED = {
  'usa.1': 'mls',
  'mex.1': 'ligamx',
  'uefa.champions': 'ucl',
  'uefa.europa': 'uel',
  'usa.nwsl': 'nwsl',
  'fifa.wwc': 'wwc',
  'fifa.world': 'wc',
  'college-baseball': 'college_baseball',
  'college-softball': 'college_softball',
  cfl: 'cfl',
};
const SLUGS = Object.keys(REMOVED);
const SHORT = 'athlete_injuries';

const def = WRAPPERS.find((w) => w.short === SHORT);
const scopes = (league) => new Set(league.scopes);
const inScope = (league) => scopes(league).has(def.scope) && (!def.includePrefixes || def.includePrefixes.includes(league.prefix));
// A league's own `endpoints` allowlist can also withhold the wrapper.
const allowlisted = (league) => !league.endpoints || league.endpoints.includes(SHORT);
const toCamel = (s) => s.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());

describe('athlete_injuries exclude_leagues', () => {
  it('the wrapper carries the ten ESPN slugs, not prefixes', () => {
    should(def).be.an.Object();
    [...def.excludeLeagues].sort().should.eql([...SLUGS].sort());
  });

  it('the ten player_injuries functions are absent from the built exports (both names)', () => {
    for (const [slug, prefix] of Object.entries(REMOVED)) {
      const league = LEAGUES.find((l) => l.prefix === prefix);
      should(league).be.an.Object();
      league.league.should.equal(slug);
      const snake = `espn_${prefix}_player_injuries`;
      (typeof sdv[prefix][snake]).should.equal('undefined', `${snake} still exported`);
      (typeof sdv[prefix][toCamel(snake)]).should.equal('undefined', `${toCamel(snake)} still exported`);
    }
  });

  it('soccer, epl, nba and every other working league keep the wrapper', () => {
    for (const prefix of ['soccer', 'epl', 'nba', 'wnba', 'mlb', 'nfl', 'nhl', 'cfb', 'mbb', 'wbb', 'laliga', 'bundesliga', 'seriea', 'ligue1']) {
      const snake = `espn_${prefix}_player_injuries`;
      (typeof sdv[prefix][snake]).should.equal('function', `${snake} missing`);
      (typeof sdv[prefix][toCamel(snake)]).should.equal('function', `${toCamel(snake)} missing`);
    }
  });

  it('the exclusion is exact: in-scope minus emitting is the ten plus the leagues an allowlist withholds it from', () => {
    const missing = [];
    for (const league of LEAGUES) {
      if (!inScope(league)) continue;
      const pub = league.publicShorts?.[SHORT] ?? def.publicShort ?? SHORT;
      const has = typeof sdv[league.prefix][`espn_${league.prefix}_${pub}`] === 'function';
      if (!has) missing.push(league);
    }
    const byExclusion = missing.filter((l) => allowlisted(l)).map((l) => l.prefix).sort();
    byExclusion.should.eql(Object.values(REMOVED).sort());
    // The only other leagues without it are the twelve whose own `endpoints` allowlist omits it (sdv-py's leagues.yaml).
    missing.filter((l) => !allowlisted(l)).map((l) => l.prefix).sort().should.eql([
      'australian_football', 'field_hockey', 'golf', 'lacrosse', 'mma', 'pwhl', 'racing', 'rugby', 'rugby_league',
      'tennis', 'volleyball', 'water_polo',
    ]);
    // The soccer catch-all is not caught by the ten slugs (its default slug is eng.1).
    LEAGUES.find((l) => l.prefix === 'soccer').league.should.equal('eng.1');
  });
});

describe('exclude_leagues validation (sdv-py validate_league_keys)', () => {
  const leagues = [{ prefix: 'mls', league: 'usa.1' }, { prefix: 'epl', league: 'eng.1' }];
  const wrapper = (excludeLeagues) => ({ family: 'core_v2', short: 'athlete_injuries', excludeLeagues });

  it('accepts ESPN league slugs and wrappers without a list', () => {
    validateLeagueKeys([wrapper(['usa.1']), wrapper(undefined)], leagues);
  });

  it('rejects a prefix, a typo and an unknown slug, naming them', () => {
    for (const bad of ['mls', 'USA.1', 'usa.2']) {
      (() => validateLeagueKeys([wrapper([bad])], leagues)).should.throw(new RegExp(`unknown league slug.*${bad}`));
    }
  });

  it('generate.mjs runs the validator on the loaded wrappers and leagues', () => {
    const src = readFileSync(new URL('../tools/codegen/generate.mjs', import.meta.url), 'utf8');
    const load = src.indexOf('const leagues = loadLeagues(leaguesDoc);');
    const call = src.search(/^validateLeagueKeys\(ESPN_KEY_DECLS, leagues\);$/m); // at line start: a commented-out call fails
    load.should.be.above(-1);
    call.should.be.above(load);
    src.should.match(/^import \{[^}]*\bvalidateLeagueKeys\b[^}]*\} from "\.\/league-keys\.mjs";$/m);
  });

  it('every shipped exclude_leagues entry is a slug of leagues.yaml', () => {
    const ep = WRAPPERS.filter((w) => w.excludeLeagues);
    ep.length.should.be.above(0);
    validateLeagueKeys(ep, LEAGUES);
  });
});
