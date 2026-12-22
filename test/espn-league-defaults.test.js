import should from 'should';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import sdv, { LEAGUES, WRAPPERS, configure, resetConfig } from '../dist/index.js';
import { resolveRequest as pkgResolve } from '../dist/core/espn.js';
import { resolveRequest } from '../docs/src/playground/resolve.mjs';
import { optionalSegmentParams, validateLeagueKeys } from '../tools/codegen/league-keys.mjs';

// sdv-py `league_defaults` (a per-league default for a query or path param) and `league_example_args`
// (a per-league example), vendored in tools/codegen/endpoints/espn_*.yaml.

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const ESPN_YAML = ['espn_site_v2', 'espn_core_v2', 'espn_web_v3', 'espn_cdn', 'espn_fitt_v3'];

describe('league_defaults: the mbb / wbb scoreboard defaults to Division I', () => {
  let seen = null;
  before(() => {
    configure({
      retries: 0,
      transport: async (req) => {
        seen = req;
        return { status: 200, headers: { 'content-type': 'application/json' }, data: {}, url: req.url };
      },
    });
  });
  after(() => resetConfig());
  const groups = () => (seen.query?.groups === undefined ? null : String(seen.query.groups));

  it('is carried by the scoreboard def, for exactly mbb and wbb', () => {
    const def = WRAPPERS.find((w) => w.short === 'scoreboard');
    def.leagueDefaults.should.eql({ mbb: { groups: 50 }, wbb: { groups: 50 } });
    def.leagueDefaults.should.have.keys('mbb', 'wbb');
  });

  it('a league module carries only its own defaults (nba: none, mbb: its own)', () => {
    const gen = (p) => readFileSync(new URL(`../src/generated/espn/${p}.ts`, import.meta.url), 'utf8');
    gen('nba').should.not.containEql('leagueDefaults');
    gen('mbb').should.containEql('"leagueDefaults"');
    gen('mbb').should.not.containEql('"wbb"');
  });

  for (const prefix of ['mbb', 'wbb']) {
    it(`${prefix} scoreboard: an explicit null opts out of the league default; undefined and '' keep it`, async () => {
      await sdv[prefix][`espn_${prefix}_scoreboard`]({ groups: null });
      should(groups()).equal(null);
      await sdv[prefix][`espn_${prefix}_scoreboard`]({ groups: undefined });
      groups().should.equal('50'); // undefined is "omitted", not an opt-out
      await sdv[prefix][`espn_${prefix}_scoreboard`]({ groups: '' });
      groups().should.equal('50'); // '' is "omitted" for a league-defaulted param (the playground drops it too)
      await sdv[prefix][`espn_${prefix}_scoreboard`]({ groups: 0 });
      groups().should.equal('0'); // a falsy value is a value
    });
  }

  for (const prefix of ['mbb', 'wbb']) {
    it(`${prefix} scoreboard sends groups=50 by default`, async () => {
      await sdv[prefix][`espn_${prefix}_scoreboard`]();
      groups().should.equal('50');
      await sdv[prefix][`espn_${prefix}_scoreboard`]({ dates: '20240115' });
      groups().should.equal('50');
    });

    it(`${prefix} scoreboard: a caller's groups wins over the league default`, async () => {
      await sdv[prefix][`espn_${prefix}_scoreboard`]({ groups: 100 });
      groups().should.equal('100');
      await sdv[prefix][`espn_${prefix}_scoreboard`]({ groups: '55' });
      groups().should.equal('55');
    });
  }

  it('other leagues send no groups', async () => {
    for (const fn of [sdv.nba.espn_nba_scoreboard, sdv.cfb.espn_cfb_scoreboard, sdv.nfl.espn_nfl_scoreboard]) {
      await fn();
      should(groups()).equal(null);
    }
  });

  it('mbb keeps the other query-param defaults (limit)', async () => {
    await sdv.mbb.espn_mbb_scoreboard();
    String(seen.query.limit).should.equal('500');
  });
});

describe('league_defaults: the docs playground resolver (resolve.mjs) applies them too', () => {
  const ENDPOINTS = JSON.parse(read('../docs/src/playground/endpoints.json'));
  const def = ENDPOINTS.endpoints.find((w) => w.short === 'scoreboard');
  const query = (prefix, params) =>
    resolveRequest(def, ENDPOINTS.leagues.find((l) => l.prefix === prefix), params, ENDPOINTS.hosts).query;

  it('mbb and wbb resolve groups=50 by default', () => {
    query('mbb', {}).groups.should.equal(50);
    query('wbb', { dates: '20240115' }).groups.should.equal(50);
  });

  it("a caller's groups wins; null omits it; other leagues have none", () => {
    query('mbb', { groups: 100 }).groups.should.equal(100);
    query('mbb', { groups: '55' }).groups.should.equal('55');
    query('mbb', { groups: null }).should.not.have.property('groups');
    query('nba', {}).should.not.have.property('groups');
  });

  it('the generated docs name the league default (JSDoc and the param table), and only for that league', () => {
    read('../src/generated/espn/mbb.ts').should.containEql('default `50` for this league (`null` omits it)');
    read('../docs/docs/mbb/reference/site.md').should.containEql('default `50` for this league');
    read('../docs/docs/wbb/reference/site.md').should.containEql('default `50` for this league');
    read('../docs/docs/nba/reference/site.md').should.not.containEql('for this league');
  });

  it('agrees with the package resolver', () => {
    for (const params of [{}, { groups: 100 }, { groups: null }]) {
      const cfg = LEAGUES.find((l) => l.prefix === 'mbb');
      query('mbb', params).should.eql(pkgResolve(WRAPPERS.find((w) => w.short === 'scoreboard'), cfg, params).query);
    }
  });
});

describe('league_defaults: athletes_index `active` (a null league default; null omits it in every league)', () => {
  const ENDPOINTS = JSON.parse(read('../docs/src/playground/endpoints.json'));
  const def = WRAPPERS.find((w) => w.short === 'athletes_index');
  const docDef = ENDPOINTS.endpoints.find((w) => w.short === 'athletes_index');
  const active = (prefix, params) => {
    const a = pkgResolve(def, LEAGUES.find((l) => l.prefix === prefix), params).query;
    const b = resolveRequest(docDef, ENDPOINTS.leagues.find((l) => l.prefix === prefix), params, ENDPOINTS.hosts).query;
    b.should.eql(a); // the package and the playground resolver agree
    return a.active;
  };

  it('is a nullOmits param, and the leagues ESPN answers HTTP 400 for default to null', () => {
    def.queryParams.find((p) => p.name === 'active').should.containEql({ default: true, nullOmits: true });
    for (const p of ['wnba', 'nbagl', 'nbl', 'fiba', 'cfl', 'epl', 'college_baseball']) should(def.leagueDefaults[p]).eql({ active: null }, p);
    for (const p of ['nba', 'nfl', 'mlb', 'nhl', 'mbb', 'wbb', 'cfb']) should(def.leagueDefaults[p]).equal(undefined, p);
  });

  it('nba sends active=true by default; null sends none (every athlete, sdv-py active=None); false sends false', () => {
    active('nba', {}).should.equal('true');
    should(active('nba', { active: null })).equal(undefined);
    active('nba', { active: false }).should.equal('false');
    active('nba', { active: 'false' }).should.equal('false'); // bool_str parses strings (sdv-py A-M17)
    active('nba', { active: '' }).should.equal('true'); // '' is "omitted" for a nullOmits param in both resolvers
    (() => pkgResolve(def, LEAGUES.find((l) => l.prefix === 'nba'), { active: 'yes' })).should.throw(/^active must be a bool/);
  });

  it("wnba sends no active by default (null league default); a caller's value is sent; '' is omitted", () => {
    should(active('wnba', {})).equal(undefined);
    should(active('wnba', { active: null })).equal(undefined);
    should(active('wnba', { active: '' })).equal(undefined);
    active('wnba', { active: true }).should.equal('true');
  });

  it('the docs say so: nba "default `true` (`null` omits it)", wnba "not sent for this league unless you pass it"', () => {
    read('../docs/docs/nba/reference/core.md').should.containEql('default `true` (`null` omits it)');
    read('../docs/docs/wnba/reference/core.md').should.containEql('not sent for this league unless you pass it');
    read('../src/generated/espn/wnba.ts').should.not.containEql('default `null`');
  });
});

describe('league default REPLACES the param default (made-up def: season_type default 2, mbb league default 3)', () => {
  const ENDPOINTS = JSON.parse(read('../docs/src/playground/endpoints.json'));
  const mbb = LEAGUES.find((l) => l.prefix === 'mbb');
  const mbbDoc = ENDPOINTS.leagues.find((l) => l.prefix === 'mbb');
  const nba = LEAGUES.find((l) => l.prefix === 'nba');
  const def = {
    short: 'x', family: 'site_v2', scope: 'universal', path: '/{sport}/{league}/x', pathParams: [],
    queryParams: [
      { name: 'season_type', queryKey: 'seasontype', default: 2 },
      { name: 'limit', queryKey: 'limit', default: 500 },
    ],
    leagueDefaults: { mbb: { season_type: 3 } },
  };
  const both = (params, cfg = mbb, doc = mbbDoc) => {
    const a = pkgResolve(def, cfg, params).query;
    const b = resolveRequest(def, doc, params, ENDPOINTS.hosts).query;
    b.should.eql(a); // the package and the playground resolver agree on every case
    return a;
  };
  const st = (params, cfg, doc) => both(params, cfg, doc)?.seasontype;

  it('the league default replaces the param default; a caller wins; no league default keeps the param default', () => {
    st({}).should.equal(3);
    st({ season_type: 1 }).should.equal(1);
    st({ season_type: 0 }).should.equal(0);
    st({}, nba, ENDPOINTS.leagues.find((l) => l.prefix === 'nba')).should.equal(2);
  });

  it('null on a league-defaulted param sends nothing, not the param default (snake_case and camelCase)', () => {
    should(st({ season_type: null })).equal(undefined);
    should(st({ seasonType: null })).equal(undefined);
    both({ season_type: null }).limit.should.equal(500); // other params unaffected
  });

  it('snake_case wins the lookup: { season_type: null, seasonType: 1 } sends 1 (both resolvers)', () => {
    st({ season_type: null, seasonType: 1 }).should.equal(1);
  });

  it("'' is omitted for a league-defaulted param, and null keeps the param default where there is no league default", () => {
    st({ season_type: '' }).should.equal(3);
    st({ season_type: '', seasonType: 1 }).should.equal(1); // a blank name does not hide its alias
    st({ season_type: null }, nba, ENDPOINTS.leagues.find((l) => l.prefix === 'nba')).should.equal(2);
  });
});

describe('league_defaults on a path param (sdv-py season_qbr: nfl group 9, cfb group 80)', () => {
  const ENDPOINTS = JSON.parse(read('../docs/src/playground/endpoints.json'));
  // sdv-py espn_core_v2.yaml `season_qbr`, written out so the cases do not depend on the vendored pin.
  const def = {
    short: 'season_qbr', family: 'core_v2', scope: 'football',
    path: '/{sport}/leagues/{league}/seasons/{season}/types/{season_type}[/groups/{group_id}]/qbr/{split}',
    pathParams: [
      { name: 'season' },
      { name: 'season_type', required: false, default: 2 },
      { name: 'group_id', required: false, nullOmits: true },
      { name: 'split', required: false, default: 0 },
    ],
    queryParams: [],
    leagueDefaults: { nfl: { group_id: 9 }, cfb: { group_id: 80 } },
  };
  const path = (prefix, params, over = {}) => {
    const d = { ...def, ...over };
    const args = { season: 2025, ...params };
    const a = pkgResolve(d, LEAGUES.find((l) => l.prefix === prefix), args).url;
    const b = resolveRequest(d, ENDPOINTS.leagues.find((l) => l.prefix === prefix), args, ENDPOINTS.hosts).url;
    b.should.equal(a); // the package and the playground resolver agree on every case
    return a.replace(/^.*\/seasons\//, '');
  };

  it('each league sends its own group; a league with no default sends no groups segment', () => {
    path('nfl', {}).should.equal('2025/types/2/groups/9/qbr/0');
    path('cfb', {}).should.equal('2025/types/2/groups/80/qbr/0');
    path('ufl', {}).should.equal('2025/types/2/qbr/0');
  });

  it("a caller's group wins (either case, 0 included); undefined and '' keep the league default", () => {
    path('nfl', { group_id: 7 }).should.equal('2025/types/2/groups/7/qbr/0');
    path('nfl', { groupId: 7 }).should.equal('2025/types/2/groups/7/qbr/0');
    path('nfl', { group_id: 0 }).should.equal('2025/types/2/groups/0/qbr/0');
    path('nfl', { group_id: undefined }).should.equal('2025/types/2/groups/9/qbr/0');
    path('nfl', { group_id: '' }).should.equal('2025/types/2/groups/9/qbr/0');
    path('ufl', { group_id: '' }).should.equal('2025/types/2/qbr/0');
    path('nfl', { group_id: '', groupId: 7 }).should.equal('2025/types/2/groups/7/qbr/0'); // a blank name does not hide its alias
  });

  it('an explicit null drops the optional segment (sdv-py group_id=None), in either case', () => {
    path('nfl', { group_id: null }).should.equal('2025/types/2/qbr/0');
    path('nfl', { groupId: null }).should.equal('2025/types/2/qbr/0');
    path('nfl', { group_id: null, groupId: 7 }).should.equal('2025/types/2/groups/7/qbr/0');
    path('ufl', { group_id: null }).should.equal('2025/types/2/qbr/0');
  });

  it('an explicit null drops the segment even where a `defaultFrom` param has a value', () => {
    const pathParams = def.pathParams.map((p) => (p.name === 'group_id' ? { ...p, defaultFrom: 'season' } : p));
    path('nfl', { group_id: null }, { pathParams }).should.equal('2025/types/2/qbr/0');
    path('nfl', {}, { pathParams }).should.equal('2025/types/2/groups/2025/qbr/0');
  });

  it('a null league default sends no segment unless the caller passes a value', () => {
    const over = { leagueDefaults: { nfl: { group_id: null } } };
    path('nfl', {}, over).should.equal('2025/types/2/qbr/0');
    path('nfl', { group_id: 9 }, over).should.equal('2025/types/2/groups/9/qbr/0');
  });

  it('outside an optional segment it replaces the param default, and null keeps it (no hole in the URL)', () => {
    const over = { leagueDefaults: { nfl: { season_type: 3 } } };
    path('nfl', {}, over).should.equal('2025/types/3/qbr/0');
    path('nfl', { season_type: null }, over).should.equal('2025/types/3/qbr/0');
    path('cfb', {}, over).should.equal('2025/types/2/qbr/0');
  });

  it('optionalSegmentParams finds the tokens inside `[...]` only', () => {
    [...optionalSegmentParams(def.path)].should.eql(['group_id']);
    [...optionalSegmentParams('/a[/{x}/b/{y}]/{z}[/{w}]')].should.eql(['x', 'y', 'w']);
    [...optionalSegmentParams('/a/{b}')].should.eql([]);
  });
});

describe('league_defaults_when: a football CDN week without a season type means the regular season', () => {
  const ENDPOINTS = JSON.parse(read('../docs/src/playground/endpoints.json'));
  const query = (short, prefix, params) => {
    const a = pkgResolve(WRAPPERS.find((w) => w.short === short), LEAGUES.find((l) => l.prefix === prefix), params).query;
    const b = resolveRequest(
      ENDPOINTS.endpoints.find((w) => w.short === short), ENDPOINTS.leagues.find((l) => l.prefix === prefix), params, ENDPOINTS.hosts
    ).query;
    b.should.eql(a); // the package and the playground resolver agree on every case
    return a;
  };

  for (const [prefix, short] of [['cfb', 'cdn_scoreboard'], ['cfb', 'cdn_schedule'], ['nfl', 'cdn_scoreboard'], ['nfl', 'cdn_schedule']]) {
    it(`${prefix} ${short}: a week gets seasontype 2; a plain call and a season alone stay bare`, () => {
      query(short, prefix, { week: 1 }).should.eql({ xhr: 1, week: 1, seasontype: 2 });
      query(short, prefix, { season: 2024, week: 5 }).should.eql({ xhr: 1, week: 5, year: 2024, seasontype: 2 });
      query(short, prefix, {}).should.eql({ xhr: 1 });
      query(short, prefix, { season: 2024 }).should.eql({ xhr: 1, year: 2024 });
    });
  }

  it('cfb cdn_rankings: a season alone gets it too', () => {
    query('cdn_rankings', 'cfb', { season: 2024 }).should.eql({ xhr: 1, year: 2024, seasontype: 2 });
    query('cdn_rankings', 'cfb', { week: 5 }).should.eql({ xhr: 1, week: 5, seasontype: 2 });
    query('cdn_rankings', 'cfb', {}).should.eql({ xhr: 1 });
  });

  it("a caller's season type wins in either case; null and undefined count as left out", () => {
    query('cdn_scoreboard', 'cfb', { week: 1, season_type: 3 }).seasontype.should.equal(3);
    query('cdn_scoreboard', 'cfb', { week: 1, seasonType: 3 }).seasontype.should.equal(3);
    query('cdn_scoreboard', 'cfb', { week: 1, season_type: null }).seasontype.should.equal(2);
    query('cdn_scoreboard', 'cfb', { week: 1, season_type: undefined }).seasontype.should.equal(2);
    query('cdn_scoreboard', 'cfb', { week: null }).should.eql({ xhr: 1 });
    query('cdn_scoreboard', 'cfb', { week: 0 }).seasontype.should.equal(2);
    query('cdn_scoreboard', 'cfb', { week: 1, season_type: '', seasonType: 3 }).seasontype.should.equal(3);
  });

  it("'' counts as left out, as the week and as the season type", () => {
    const def = WRAPPERS.find((w) => w.short === 'cdn_scoreboard');
    const cfb = LEAGUES.find((l) => l.prefix === 'cfb');
    pkgResolve(def, cfb, { week: 1, season_type: '' }).query.seasontype.should.equal(2);
    pkgResolve(def, cfb, { week: '' }).query.should.not.have.property('seasontype');
  });

  it('other leagues send no season type', () => {
    const others = LEAGUES.filter((l) => l.scopes.includes('universal') && !['cfb', 'nfl'].includes(l.prefix));
    others.map((l) => l.prefix).should.containEql('ufl');
    const def = WRAPPERS.find((w) => w.short === 'cdn_scoreboard');
    for (const l of others) (pkgResolve(def, l, { week: 1 }).query ?? {}).should.not.have.property('seasontype');
    Object.keys(def.leagueDefaultsWhen).should.eql(['cfb', 'nfl']);
    Object.keys(WRAPPERS.find((w) => w.short === 'cdn_schedule').leagueDefaultsWhen).should.eql(['cfb', 'nfl']);
    Object.keys(WRAPPERS.find((w) => w.short === 'cdn_rankings').leagueDefaultsWhen).should.eql(['cfb']);
    query('cdn_scoreboard', 'nba', { week: 1 }).should.eql({ xhr: 1, week: 1 });
  });

  it('the written league modules carry their own rule, and the docs name it', () => {
    for (const prefix of ['cfb', 'nfl']) read(`../src/generated/espn/${prefix}.ts`).should.containEql('"leagueDefaultsWhen"');
    read('../src/generated/espn/nba.ts').should.not.containEql('leagueDefaultsWhen');
    read('../docs/docs/cfb/reference/cdn.md').should.containEql('the wrapper sends 2 when `week` is given without it');
  });

  it('the exported functions send it', async () => {
    const seen = [];
    configure({
      retries: 0,
      transport: async (req) => {
        seen.push(req.query.seasontype);
        return { status: 200, headers: { 'content-type': 'application/json' }, data: {}, url: req.url };
      },
    });
    try {
      await sdv.cfb.espnCfbCdnScoreboard({ week: 5 });
      await sdv.nfl.espn_nfl_cdn_schedule({ week: 1 });
      await sdv.cfb.espnCfbCdnScoreboard();
    } finally {
      resetConfig();
    }
    seen.map((v) => (v === undefined ? null : Number(v))).should.eql([2, 2, null]);
  });
});

describe('league_example_args: a league example is used where the YAML gives one', () => {
  const src = (prefix) => read(`../src/generated/espn/${prefix}.ts`);

  it("espnNflPlayerInjuries' example names an NFL athlete, not a placeholder", () => {
    src('nfl').should.containEql("@example await sdv.nfl.espnNflPlayerInjuries({ athlete_id: '4698113', season: 2026 });");
    read('../docs/docs/nfl/reference/core.md').should.containEql("await sdv.nfl.espnNflPlayerInjuries({ athlete_id: '4698113', season: 2026 });");
    // another league gets its own athlete
    src('nba').should.containEql("espnNbaPlayerInjuries({ athlete_id: '4873201', season: 2027 })");
  });

  it('a league the YAML gives no example keeps the placeholder', () => {
    src('lacrosse').should.containEql('espnLacrosseSeasonInfo({ season: 2026 })');
    src('nba').should.containEql("espnNbaSeasonInfo({ season: '…' })");
    src('ufl').should.containEql("espnUflPlayerInjuries({ athlete_id: '3910148', season: 2026 })");
  });

  it('an empty league_example_args (cricket scoreboard) renders {}', () => {
    src('cricket').should.containEql('@example await sdv.cricket.espnCricketScoreboard({});');
    src('lacrosse').should.containEql("@example await sdv.lacrosse.espnLacrosseScoreboard({ dates: '20260801' });");
  });

  it('every shipped example arg names a param of its wrapper (or the league override), on a known league', () => {
    const prefixes = new Set(LEAGUES.map((l) => l.prefix));
    let n = 0;
    for (const stem of ESPN_YAML) {
      for (const ep of parse(read(`../tools/codegen/endpoints/${stem}.yaml`)).endpoints) {
        const def = WRAPPERS.find((w) => w.short === ep.short);
        const names = new Set([...def.pathParams, ...def.queryParams].map((p) => p.name));
        for (const [prefix, args] of Object.entries(ep.league_example_args ?? {})) {
          prefixes.has(prefix).should.equal(true, `${stem}.${ep.short}: ${prefix}`);
          for (const k of Object.keys(args)) {
            (names.has(k) || k === 'league').should.equal(true, `${stem}.${ep.short}[${prefix}]: ${k}`);
            n++;
          }
        }
      }
    }
    n.should.be.above(50);
  });
});

describe('validateLeagueKeys (sdv-py validate_league_keys)', () => {
  const leagues = [{ prefix: 'mbb', league: 'mens-college-basketball' }, { prefix: 'epl', league: 'eng.1' }];
  const ep = (over) => ({
    api: 'espn_site_v2',
    short: 'scoreboard',
    queryParams: [{ name: 'groups' }, { name: 'limit' }],
    path: '/{season}/types/{season_type}[/groups/{group_id}]',
    pathParams: [{ name: 'season' }, { name: 'season_type', required: false }, { name: 'group_id', required: false }],
    ...over,
  });

  it('accepts known prefixes, slugs, query params and optional path params', () => {
    validateLeagueKeys(
      [
        ep({
          includePrefixes: ['mbb'],
          excludeLeagues: ['eng.1'],
          leagueExampleArgs: { epl: { dates: '20240115' } },
          leagueDefaults: { mbb: { groups: 50, season_type: 3, group_id: 9 }, epl: { group_id: null } },
        }),
      ],
      leagues
    );
  });

  for (const field of ['includePrefixes', 'leagueExampleArgs', 'leagueDefaults']) {
    it(`rejects an unknown league prefix in ${field}, naming it`, () => {
      const bad = field === 'includePrefixes' ? ['mbbb'] : { mbbb: {} };
      (() => validateLeagueKeys([ep({ [field]: bad })], leagues)).should.throw(
        'espn_site_v2.scoreboard: unknown league prefix(es) ["mbbb"]'
      );
    });
  }

  it('rejects a slug where a prefix belongs, and a prefix where a slug belongs', () => {
    (() => validateLeagueKeys([ep({ includePrefixes: ['eng.1'] })], leagues)).should.throw(/unknown league prefix/);
    (() => validateLeagueKeys([ep({ excludeLeagues: ['epl'] })], leagues)).should.throw(/exclude_leagues names unknown league slug/);
  });

  it('rejects an unknown param in league_defaults, naming the league and param', () => {
    (() => validateLeagueKeys([ep({ leagueDefaults: { mbb: { group: 50 } } })], leagues)).should.throw(
      'espn_site_v2.scoreboard: league_defaults[mbb] names unknown param(s) ["group"]'
    );
  });

  it('rejects a league default on a required path param, and null outside an optional segment', () => {
    (() => validateLeagueKeys([ep({ leagueDefaults: { mbb: { season: 2025 } } })], leagues)).should.throw(
      'espn_site_v2.scoreboard: league_defaults[mbb] sets required path param season'
    );
    (() => validateLeagueKeys([ep({ leagueDefaults: { mbb: { season_type: null } } })], leagues)).should.throw(
      'espn_site_v2.scoreboard: league_defaults[mbb] sets path param season_type to null, but only an optional segment may be left out'
    );
  });

  it('rejects a league_defaults_when rule that is malformed or can never fire', () => {
    const good = { value: 2, when: ['week'] };
    const cfb = { prefix: 'cfb', league: 'college-football', scopes: ['universal'] };
    const nfl = { prefix: 'nfl', league: 'nfl', scopes: ['universal'] };
    const check = (leagueDefaultsWhen, over = {}, leagues = [cfb]) =>
      validateLeagueKeys(
        [{ api: 'a', short: 'x', scope: 'universal', queryParams: ['week', 'season_type'].map((name) => ({ name, type: 'int' })), leagueDefaultsWhen, ...over }],
        leagues
      );
    check({ cfb: { season_type: good } });
    for (const raw of [null, [], false, 0, '', ['cfb']]) (() => check(raw)).should.throw(/must map league prefixes/);
    for (const rules of [null, {}, 2, 'season_type', ['season_type']]) (() => check({ cfb: rules })).should.throw(/must map query params/);
    for (const rule of [2, null, { value: 2 }, { ...good, extra: 1 }]) (() => check({ cfb: { season_type: rule } })).should.throw(/must be \{value/);
    for (const value of [null, [2], true, '', 'two', 2.5]) (() => check({ cfb: { season_type: { ...good, value } } })).should.throw(/of type int/);
    const text = { queryParams: [{ name: 'week', type: 'int' }, { name: 'season_type', type: 'str' }] };
    check({ cfb: { season_type: { ...good, value: 'regular' } } }, text);
    for (const value of [2, true, '', null]) (() => check({ cfb: { season_type: { ...good, value } } }, text)).should.throw(/of type str/);
    for (const when of [[], 'week', ['weeks'], [['week']], ['season_type']]) {
      (() => check({ cfb: { season_type: { ...good, when } } })).should.throw(/when must list/);
    }
    (() => check({ cfb: { season_typ: good } })).should.throw(/not a query param/);
    // not emitted for the league: an unknown prefix, a scope, either allowlist, an exclusion
    const rule = { cfb: { season_type: good } };
    (() => check({ cfbb: { season_type: good } })).should.throw(/\[cfbb\]: the endpoint is not emitted/);
    for (const over of [{ scope: 'soccer' }, { includePrefixes: ['nfl'] }, { excludeLeagues: ['college-football'] }]) {
      (() => check(rule, over, [cfb, nfl])).should.throw(/\[cfb\]: the endpoint is not emitted/);
    }
    (() => check(rule, {}, [{ ...cfb, endpoints: ['y'] }])).should.throw(/not emitted/);
  });

  it('every shipped ESPN endpoint passes (the YAML as vendored)', () => {
    const decls = [];
    for (const stem of ESPN_YAML) {
      for (const e of parse(read(`../tools/codegen/endpoints/${stem}.yaml`)).endpoints) {
        const def = WRAPPERS.find((w) => w.short === e.short);
        decls.push({
          api: stem,
          short: e.short,
          includePrefixes: e.include_prefixes,
          excludeLeagues: e.exclude_leagues,
          leagueExampleArgs: e.league_example_args,
          leagueDefaults: e.league_defaults,
          leagueDefaultsWhen: e.league_defaults_when,
          scope: e.scope ?? 'universal',
          queryParams: def.queryParams.map((p, i) => ({ ...p, type: e.extra_params[i].type ?? 'str' })),
          path: e.path,
          pathParams: def.pathParams,
        });
      }
    }
    decls.length.should.be.above(100);
    validateLeagueKeys(decls, LEAGUES);
  });
});
