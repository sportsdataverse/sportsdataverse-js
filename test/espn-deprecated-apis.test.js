import should from 'should';
import { DEPRECATED_ENDPOINT_CODE, LEAGUES, configure, makeLeagueModule, resetConfig } from '../dist/index.js';
import { resetWarnOnce } from '../dist/core/deprecation.js';
import { captureWarnings } from './helpers/warnings.mjs';

// LeagueConfig.deprecatedApis (sdv-py leagues.yaml `deprecated_apis`, keyed by URL family): every wrapper of a
// listed family warns once per process (SDV_DEPRECATED_ENDPOINT) and still fetches; other families never warn.
// Offline: a stub transport answers every request.

describe('LeagueConfig.deprecatedApis', () => {
  let urls;
  beforeEach(() => {
    urls = [];
    configure({ retries: 0, transport: async (req) => (urls.push(req.url), { status: 200, headers: {}, data: {}, url: req.url }) });
    resetWarnOnce();
  });
  afterEach(() => resetConfig());

  it('a deprecated family warns once per wrapper (under its v4 name) and still fetches; the others do not warn', async () => {
    const nba = LEAGUES.find((l) => l.prefix === 'nba');
    const mod = makeLeagueModule({ ...nba, deprecatedApis: { site_v2: 'Site v2 is gone (test).' } });
    const seen = await captureWarnings(async () => {
      await mod.espn_nba_scoreboard({}); // site_v2: warns
      await mod.espnNbaScoreboard({}); // the same wrapper under its camelCase name: already warned
      await mod.espn_nba_player_overview({ athlete_id: 1 }); // web_v3: v4 name, never warns
      await mod.espn_nba_league_root({}); // core_v2: never warns
    });
    urls.length.should.equal(4);
    seen.map((w) => [w.name, w.code, w.message]).should.eql([
      ['DeprecationWarning', DEPRECATED_ENDPOINT_CODE, 'espn_nba_scoreboard() is deprecated: Site v2 is gone (test).'],
    ]);
  });

  it('a league without deprecatedApis never warns', async () => {
    const nba = LEAGUES.find((l) => l.prefix === 'nba');
    should(nba.deprecatedApis).be.undefined();
    const mod = makeLeagueModule(nba);
    (await captureWarnings(() => mod.espn_nba_scoreboard({}))).should.eql([]);
  });
});
