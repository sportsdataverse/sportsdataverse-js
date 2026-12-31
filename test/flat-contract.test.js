import should from 'should';
import sdv, { FLAT_WRAPPERS } from '../dist/index.js';
import { PY_FAMILIES, PY_NAMESPACES } from '../dist/generated/py_families.js';
// deep import (not public API) — exercise flat request building w/o network
import { resolveFlat } from '../dist/core/flat.js';
import { FLAT_HOSTS } from '../dist/core/client.js';
import { parserFor } from '../dist/parsers/_registry.js';

// No-network contract tests for the flat-API (non-ESPN) surface. Mirrors
// espn-contract.test.js but for the absolute-host MLB Stats API slice: every
// flat wrapper is exposed under both names on its target namespace and builds a
// valid absolute https URL with no unresolved {tokens}.

const toCamel = (s) => s.replace(/_([a-z0-9])/g, (_m, c) => c.toUpperCase());

// api stem -> sdv namespace prefix (mirrors index.ts FLAT_API_NAMESPACES)
const FLAT_API_NAMESPACES = {
  mlb: 'mlb',
  mlb_statcast: 'mlb',
  nhl_api_web: 'nhl',
  nhl_edge: 'nhl',
  nhl_stats_rest: 'nhl',
  nhl_records: 'nhl',
  nfl_api: 'nfl',
  odds_api: 'odds',
  recruiting: 'recruiting',
  sports247: 'sports247',
  sports247_site_pages: 'sports247',
  cbs: 'cbs',
  fox: 'fox',
  yahoo_scores: 'yahoo',
  yahoo: 'yahoo',
  pff_api: 'nfl',
  nfl_pro: 'nfl',
  kenpom: 'mbb',
  bart_wbb: 'torvik',
  mls_api: 'mls',
  nwsl_api: 'nwsl',
  nba_stats: 'nba',
  wnba_stats: 'wnba',
  nbagl_stats: 'nbagl',
  ...PY_NAMESPACES,
};

// Families whose every wrapper carries `auth: true` (credentials applied in request()).
// sports247: the guest JWT minted by src/core/sports247_runtime.ts.
const AUTH_FAMILIES = new Set(['nfl_api', 'sports247', 'pff_api', 'nfl_pro', 'kenpom']);

/** Fill every required path param so the URL fully resolves. */
function minimalParams(def) {
  const params = {};
  for (const p of def.pathParams || []) {
    if (p.required !== false && p.default === undefined) {
      // format_nhl_season (sdv-py transform) rejects a non-season value, as py does.
      params[p.name] = p.transform === 'format_nhl_season' ? 2025 : 12345;
    }
  }
  return params;
}

describe('flat-API wrapper metadata invariants', () => {
  it('exposes a non-empty, flagged flat wrapper table', () => {
    FLAT_WRAPPERS.length.should.be.above(0);
    for (const w of FLAT_WRAPPERS) {
      w.flat.should.be.true(`flat flag missing on ${w.short}`);
      (typeof w.api).should.equal('string', `api stem missing on ${w.short}`);
      w.host.startsWith('https://').should.be.true(`host not https on ${w.short}`);
      w.path.startsWith('/').should.be.true(`path not absolute on ${w.short}: ${w.path}`);
      Array.isArray(w.pathParams).should.be.true(`pathParams not an array on ${w.short}`);
      Array.isArray(w.queryParams).should.be.true(`queryParams not an array on ${w.short}`);
    }
  });

  it('FLAT_HOSTS provides an https base for every api family in use', () => {
    for (const api of new Set(FLAT_WRAPPERS.map((w) => w.api))) {
      (typeof FLAT_HOSTS[api]).should.equal('string', `no FLAT_HOSTS entry for ${api}`);
      FLAT_HOSTS[api].startsWith('https://').should.be.true(`host not https for ${api}`);
    }
  });

  it('includes the proof-slice mlb teams + schedule endpoints', () => {
    const shorts = FLAT_WRAPPERS.filter((w) => w.api === 'mlb').map((w) => w.short);
    shorts.should.containEql('teams');
    shorts.should.containEql('schedule');
  });

  it('registers all four NHL native-API families with their endpoint counts', () => {
    const countFor = (api) => FLAT_WRAPPERS.filter((w) => w.api === api).length;
    countFor('nhl_api_web').should.equal(38);
    countFor('nhl_edge').should.equal(35);
    countFor('nhl_stats_rest').should.equal(21);
    countFor('nhl_records').should.equal(44);
  });

  it('nhl_api_web + nhl_edge are separate api stems sharing one host', () => {
    const web = FLAT_WRAPPERS.find((w) => w.api === 'nhl_api_web');
    const edge = FLAT_WRAPPERS.find((w) => w.api === 'nhl_edge');
    should(web).be.ok();
    should(edge).be.ok();
    web.host.should.equal('https://api-web.nhle.com');
    edge.host.should.equal('https://api-web.nhle.com');
    web.api.should.not.equal(edge.api);
  });

  it('FLAT_HOSTS carries the three distinct NHL hosts', () => {
    FLAT_HOSTS.nhl_api_web.should.equal('https://api-web.nhle.com');
    FLAT_HOSTS.nhl_edge.should.equal('https://api-web.nhle.com');
    FLAT_HOSTS.nhl_stats_rest.should.equal('https://api.nhle.com/stats/rest');
    FLAT_HOSTS.nhl_records.should.equal('https://records.nhl.com/site/api');
  });

  it('registers the mlb_statcast family (39 endpoints) on https://baseballsavant.mlb.com', () => {
    const sc = FLAT_WRAPPERS.filter((w) => w.api === 'mlb_statcast');
    sc.length.should.equal(39); // 35 CSV + 2 HTML leaderboards + gamefeed + schedule
    FLAT_HOSTS.mlb_statcast.should.equal('https://baseballsavant.mlb.com');
    for (const w of sc) w.host.should.equal('https://baseballsavant.mlb.com');
    // the 2 HTML-embedded leaderboards + the gamefeed + schedule are present
    const shorts = sc.map((w) => w.short);
    shorts.should.containEql('leaderboard_fielding_run_value');
    shorts.should.containEql('leaderboard_park_factors');
    shorts.should.containEql('gamefeed');
    shorts.should.containEql('schedule');
  });

  it('every mlb_statcast wrapper names a registered statcast parser, none auth', () => {
    for (const w of FLAT_WRAPPERS.filter((x) => x.api === 'mlb_statcast')) {
      (typeof w.parser).should.equal('string', `parser missing on ${w.short}`);
      w.parser.should.startWith('parse_mlb_statcast_');
      should(w.auth).not.be.true(`unexpected auth flag on mlb_statcast_${w.short}`);
    }
  });

  it('registers the nfl_api family (15 endpoints) on https://api.nfl.com', () => {
    const nfl = FLAT_WRAPPERS.filter((w) => w.api === 'nfl_api');
    nfl.length.should.equal(15);
    FLAT_HOSTS.nfl_api.should.equal('https://api.nfl.com');
    for (const w of nfl) w.host.should.equal('https://api.nfl.com');
  });

  it('flags every wrapper of the auth families auth:true (and no other)', () => {
    for (const w of FLAT_WRAPPERS) {
      if (AUTH_FAMILIES.has(w.api)) w.auth.should.be.true(`auth flag missing on ${w.api}_${w.short}`);
      else should(w.auth).not.be.true(`unexpected auth flag on ${w.api}_${w.short}`);
    }
  });

  it('registers the subscription families (PFF API 68, KenPom 30, NFL Pro 16) on their hosts', () => {
    const want = { pff_api: [68, 'https://api.pff.com'], kenpom: [30, 'https://kenpom.com'], nfl_pro: [16, 'https://pro.nfl.com'] };
    for (const [api, [count, host]] of Object.entries(want)) {
      const defs = FLAT_WRAPPERS.filter((w) => w.api === api);
      defs.length.should.equal(count, api);
      FLAT_HOSTS[api].should.equal(host);
      for (const w of defs) w.host.should.equal(host);
    }
  });

  it('every flat wrapper parser name resolves in the registry', () => {
    // Vendored families carry py parser names mapped through tools/codegen/
    // vendor.yaml; an unmapped py name would silently return raw JSON.
    for (const w of FLAT_WRAPPERS.filter((x) => x.parser && !(x.api in PY_FAMILIES))) {
      (typeof parserFor(w.parser)).should.equal(
        'function',
        `${w.api}_${w.short}: parser ${w.parser} is not registered`
      );
    }
  });

  it('every nfl_api wrapper names a registered parser', () => {
    for (const w of FLAT_WRAPPERS.filter((x) => x.api === 'nfl_api')) {
      (typeof w.parser).should.equal('string', `parser missing on ${w.short}`);
      w.parser.should.startWith('parse_nfl_');
    }
  });

  it('registers the odds_api family (10 endpoints) on https://api.the-odds-api.com', () => {
    const odds = FLAT_WRAPPERS.filter((w) => w.api === 'odds_api');
    odds.length.should.equal(10);
    FLAT_HOSTS.odds_api.should.equal('https://api.the-odds-api.com');
    for (const w of odds) w.host.should.equal('https://api.the-odds-api.com');
    const shorts = odds.map((w) => w.short).sort();
    shorts.should.deepEqual([
      'event_markets',
      'event_odds',
      'event_odds_history',
      'sports',
      'sports_events',
      'sports_events_history',
      'sports_odds',
      'sports_odds_history',
      'sports_participants',
      'sports_scores',
    ]);
  });

  it('every odds_api wrapper names a registered parser, none auth', () => {
    for (const w of FLAT_WRAPPERS.filter((x) => x.api === 'odds_api')) {
      (typeof w.parser).should.equal('string', `parser missing on ${w.short}`);
      w.parser.should.startWith('parse_odds_api_');
      should(w.auth).not.be.true(`unexpected auth flag on odds_api_${w.short}`);
    }
  });

  it('every odds_api wrapper requires apiKey as a query param (apiKey, no bearer auth)', () => {
    for (const w of FLAT_WRAPPERS.filter((x) => x.api === 'odds_api')) {
      const apiKey = (w.queryParams || []).find((q) => q.queryKey === 'apiKey');
      should.exist(apiKey, `odds_api_${w.short} missing apiKey query param`);
      apiKey.name.should.equal('api_key');
    }
  });
});

describe('every flat wrapper is exposed under both names on sdv.mlb', () => {
  for (const def of FLAT_WRAPPERS) {
    const prefix = FLAT_API_NAMESPACES[def.api] ?? def.api;
    // v4 public name (sdv-py's); pre-v4 names are covered by test/naming.test.js
    const snake = def.publicName ?? `${def.api}_${def.short}`;
    it(`${snake} present as snake + camelCase (same fn) on sdv.${prefix}`, () => {
      const ns = sdv[prefix];
      should(ns).be.an.Object();
      const camel = toCamel(snake);
      (typeof ns[snake]).should.equal('function', `missing ${snake}`);
      (typeof ns[camel]).should.equal('function', `missing ${camel}`);
      ns[camel].should.equal(ns[snake], `${camel} and ${snake} differ`);
    });
  }

  it('flat wrappers coexist with the legacy + ESPN MLB surface (no clobbering)', () => {
    (typeof sdv.mlb.getPlayByPlay).should.equal('function'); // legacy
    (typeof sdv.mlb.espnMlbScoreboard).should.equal('function'); // ESPN
    (typeof sdv.mlb.mlbTeams).should.equal('function'); // mlb flat
    (typeof sdv.mlb.mlbStatcastGamefeed).should.equal('function'); // mlb_statcast flat
  });

  it('mlb_statcast flat wrappers merge onto sdv.mlb (snake + camel, same fn)', () => {
    sdv.mlb.mlbStatcastLeaderboardSprintSpeed.should.equal(
      sdv.mlb.mlb_statcast_leaderboard_sprint_speed
    );
    (typeof sdv.mlb.mlb_statcast_gamefeed).should.equal('function');
    (typeof sdv.mlb.mlbStatcastSchedule).should.equal('function');
    (typeof sdv.mlb.mlb_statcast_leaderboard_fielding_run_value).should.equal('function');
  });

  it('hand-written statcast search/player wrappers merge onto sdv.mlb (snake + camel)', () => {
    for (const snake of [
      'mlb_statcast_search',
      'mlb_statcast_search_minors',
      'mlb_statcast_search_wbc',
      'mlb_statcast_player',
    ]) {
      const camel = toCamel(snake);
      (typeof sdv.mlb[snake]).should.equal('function', `missing ${snake}`);
      (typeof sdv.mlb[camel]).should.equal('function', `missing ${camel}`);
      sdv.mlb[camel].should.equal(sdv.mlb[snake], `${camel} and ${snake} differ`);
    }
    // these are hand-written (not in the generated FLAT_WRAPPERS table)
    FLAT_WRAPPERS.some((w) => w.api === 'mlb_statcast' && w.short === 'search').should.be.false();
  });

  it('all four NHL families merge onto sdv.nhl alongside legacy + ESPN', () => {
    (typeof sdv.nhl.getPlayByPlay).should.equal('function'); // legacy
    (typeof sdv.nhl.espnNhlScoreboard).should.equal('function'); // ESPN
    (typeof sdv.nhl.nhlWebSchedule).should.equal('function'); // nhl_api_web (py: nhl_web_schedule)
    (typeof sdv.nhl.nhlEdgeSkaterDetail).should.equal('function'); // nhl_edge
    (typeof sdv.nhl.nhlStatsRestTeam).should.equal('function'); // nhl_stats_rest
    (typeof sdv.nhl.nhlRecordsFranchises).should.equal('function'); // nhl_records
  });

  it('nfl_api family merges onto sdv.nfl alongside legacy + ESPN (snake + camel)', () => {
    (typeof sdv.nfl.getPlayByPlay).should.equal('function'); // legacy
    (typeof sdv.nfl.espnNflScoreboard).should.equal('function'); // ESPN
    (typeof sdv.nfl.nfl_standings).should.equal('function'); // flat snake
    (typeof sdv.nfl.nflStandings).should.equal('function'); // flat camel
    sdv.nfl.nflStandings.should.equal(sdv.nfl.nfl_standings);
    (typeof sdv.nfl.nflWeeklyGameDetails).should.equal('function');
  });

  it('odds_api family creates the standalone sdv.odds namespace (snake + camel)', () => {
    // `odds` is NOT a league — there is no legacy/ESPN service, so this
    // namespace is created from scratch by the flat merge.
    should(sdv.odds).be.an.Object();
    (typeof sdv.odds.odds_api_sports).should.equal('function'); // flat snake
    (typeof sdv.odds.oddsApiSports).should.equal('function'); // flat camel
    sdv.odds.oddsApiSports.should.equal(sdv.odds.odds_api_sports);
    (typeof sdv.odds.oddsApiEventOdds).should.equal('function');
    (typeof sdv.odds.oddsApiSportsOddsHistory).should.equal('function');
  });

  it('recruiting family creates the standalone sdv.recruiting namespace (snake + camel)', () => {
    // `recruiting` is NOT a league — there is no legacy/ESPN service, so this
    // namespace is created from scratch by the flat merge.
    should(sdv.recruiting).be.an.Object();
    (typeof sdv.recruiting.recruiting_rankings).should.equal('function'); // flat snake
    (typeof sdv.recruiting.recruitingRankings).should.equal('function'); // flat camel
    sdv.recruiting.recruitingRankings.should.equal(sdv.recruiting.recruiting_rankings);
    (typeof sdv.recruiting.recruitingInstitutionRankings).should.equal('function');
    (typeof sdv.recruiting.recruitingTagsPhotosByType).should.equal('function');
  });
});

describe('every flat wrapper builds a well-formed absolute URL (no network)', () => {
  for (const def of FLAT_WRAPPERS) {
    it(`${def.api}_${def.short} resolves to a valid ${def.host} URL`, () => {
      const { url, query } = resolveFlat(def, minimalParams(def));
      url.should.startWith(def.host, `${def.short}: wrong host`);
      url.should.startWith('https://', `${def.short}: not https`);
      url.should.not.match(/[{}]/, `${def.short}: unresolved token in ${url}`);
      should(query).be.an.Object();
    });
  }

  it('mlb teams resolves to https://statsapi.mlb.com/api/v1/teams with default sportId', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'mlb' && w.short === 'teams');
    should(def).be.ok();
    const { url, query } = resolveFlat(def, {});
    url.should.equal('https://statsapi.mlb.com/api/v1/teams');
    query.sportId.should.equal(1); // default applied
  });

  it('honours camelCase + snake_case aliases for query params (mapped to the API key)', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'mlb' && w.short === 'teams');
    const snake = resolveFlat(def, { sport_id: 11 }).query;
    const camel = resolveFlat(def, { sportId: 11 }).query;
    JSON.stringify(snake).should.equal(JSON.stringify(camel));
    snake.sportId.should.equal(11); // resolved under the API key, not the call-param name
  });

  it('nhl_api_web pbp substitutes the game_id path token', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'nhl_api_web' && w.short === 'pbp');
    const { url } = resolveFlat(def, { game_id: 2024020001 });
    url.should.equal('https://api-web.nhle.com/v1/gamecenter/2024020001/play-by-play');
  });

  it('nhl_stats_rest applies the lang path default + names its own host', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'nhl_stats_rest' && w.short === 'team');
    const { url } = resolveFlat(def, {});
    url.should.equal('https://api.nhle.com/stats/rest/en/team'); // lang defaults to 'en'
  });

  it('nhl_edge fills the game_type default (2) for detail endpoints', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'nhl_edge' && w.short === 'skater_detail');
    const { url } = resolveFlat(def, { player_id: 8480801, season: 20242025 });
    url.should.equal('https://api-web.nhle.com/v1/edge/skater-detail/8480801/20242025/2');
  });

  it('nhl_records resolves a literal-path endpoint to its own host', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'nhl_records' && w.short === 'franchises');
    const { url } = resolveFlat(def, {});
    url.should.equal('https://records.nhl.com/site/api/franchise');
  });

  it('nfl_api standings resolves to https://api.nfl.com with its query defaults', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'nfl_api' && w.short === 'standings');
    should(def).be.ok();
    const { url, query } = resolveFlat(def, {});
    url.should.equal('https://api.nfl.com/football/v2/standings');
    query.season.should.equal(2024);
    query.seasonType.should.equal('REG'); // string code, not ESPN numeric
    query.week.should.equal(1);
    query.limit.should.equal(40);
  });

  it('nfl_api weeks substitutes the season + season_type path tokens', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'nfl_api' && w.short === 'weeks');
    const { url } = resolveFlat(def, { season: 2023, season_type: 'POST' });
    url.should.equal('https://api.nfl.com/football/v2/weeks/season/2023/seasonType/POST');
  });

  it('nfl_api weekly_game_details maps season_type to the `type` query key', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'nfl_api' && w.short === 'weekly_game_details');
    const { query } = resolveFlat(def, { season_type: 'PRE' });
    query.type.should.equal('PRE');
    should(query.seasonType).be.undefined();
  });

  it('nfl_api control keys (headers/parsed) do NOT leak into the query string', () => {
    const def = FLAT_WRAPPERS.find((w) => w.api === 'nfl_api' && w.short === 'standings');
    const { query } = resolveFlat(def, { headers: { Authorization: 'Bearer x' }, parsed: true });
    should(query.headers).be.undefined();
    should(query.parsed).be.undefined();
  });
});
