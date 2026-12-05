import should from 'should';
import { DEPRECATED_ENDPOINT_CODE, LEAGUES, configure, makeLeagueModule, resetConfig } from '../dist/index.js';
import { resetWarnOnce } from '../dist/core/deprecation.js';
import { captureWarnings } from './helpers/warnings.mjs';
import { leagueDeprecatedApis } from '../tools/codegen/deprecated-apis.mjs';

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

describe('codegen leagueDeprecatedApis (leagues.yaml deprecated_apis)', () => {
  const families = new Map([
    ['espn_site_v2', new Set(['site_v2'])],
    ['espn_core_v2', new Set(['core_v2'])],
  ]);
  const league = (deprecated_apis) => ({ prefix: 'zz', deprecated_apis });

  it('maps an ESPN API to its families, the reason whitespace-collapsed', () => {
    leagueDeprecatedApis(league({ espn_core_v2: '  Gone\n  for good. ' }), families).should.eql({ core_v2: 'Gone for good.' });
    should(leagueDeprecatedApis(league(undefined), families)).be.undefined();
  });
  it('rejects deprecated_apis that is not a mapping', () => {
    for (const bad of ['espn_core_v2', ['espn_core_v2']]) {
      (() => leagueDeprecatedApis(league(bad), families)).should.throw(/deprecated_apis must map an ESPN API to a reason/);
    }
  });
  it('rejects an API that is no ESPN family file', () => {
    (() => leagueDeprecatedApis(league({ espn_nope: 'x' }), families)).should.throw(/names no ESPN API: espn_nope/);
  });
  it('rejects a blank or non-string reason', () => {
    (() => leagueDeprecatedApis(league({ espn_core_v2: '  ' }), families)).should.throw(/needs a reason/);
    (() => leagueDeprecatedApis(league({ espn_core_v2: { why: 'x' } }), families)).should.throw(/needs a reason/);
  });
  it('rejects a family two API files share', () => {
    const shared = new Map([...families, ['espn_other', new Set(['core_v2'])]]);
    (() => leagueDeprecatedApis(league({ espn_core_v2: 'x' }), shared)).should.throw(/family core_v2 is shared with espn_other/);
  });
});
