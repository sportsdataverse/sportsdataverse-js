/**
 * The basketball competition names (fiba_wc_schedule, wbbl_pbp, lnb_schedule, ...). Python mints them at run time from a
 * registry, so tools/codegen/competitions.mjs writes their endpoints itself: here they are held to the translated
 * functions and to the facts sportsdataverse-py's tests/basketball/test_competition_factories.py pins. What each
 * returns is test/translated.test.js's.
 */
import 'should';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse as parseYaml } from 'yaml';
import sdv, { FLAT_WRAPPERS, configure, resetConfig } from '../dist/index.js';
import { PY_FAMILIES, PY_NAMESPACES } from '../dist/generated/py_families.js';
import { _timer } from '../dist/core/request.js';
import { sigOf } from '../dist/py/core.js';
import { COMPETITIONS } from '../tools/codegen/competitions.mjs';

const REGISTRY = parseYaml(readFileSync(new URL('../tools/codegen/basketball_competitions.yaml', import.meta.url), 'utf8'));
const PLATFORMS = ['fiba', 'genius', 'atrium'];
const names = (platform) => FLAT_WRAPPERS.filter((w) => w.api === `${platform}_comps`);

/** Every answer kept in a family's fixture, by URL. */
function answers(family) {
  const data = JSON.parse(gunzipSync(readFileSync(new URL(`./fixtures/py/translated/${family}.json.gz`, import.meta.url))));
  const whole = (v) => (Number.isInteger(v?.__at__) ? data.kept[v.__at__] : v);
  return new Map(data.records.flatMap((r) => r.log.map((x) => [x.url, { ...x.res, body: whole(x.res.body) }])));
}
/** A transport that answers from `kept` and with a 404 for the rest; `sent` lists the URLs asked for. */
function replay(kept) {
  const sent = [];
  const transport = async (r) => {
    const query = Object.entries(r.query ?? {}).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    const url = query ? `${r.url}${r.url.includes('?') ? '&' : '?'}${query}` : r.url;
    sent.push(url);
    const res = kept.get(url) ?? { status: 404, ctype: '', body: '' };
    const data = Buffer.from(res.body, 'latin1');
    return { status: res.status, headers: { 'content-type': res.ctype }, url, data: data.buffer.slice(data.byteOffset, data.byteOffset + data.length) };
  };
  return { transport, sent };
}

describe('basketball competition names', () => {
  const sleep = _timer.sleep;
  before(() => (_timer.sleep = async () => {}));
  after(() => {
    _timer.sleep = sleep;
    resetConfig();
  });

  it('has every competition of the registry with every function of its platform', () => {
    PLATFORMS.map((p) => names(p).length).should.eql([136, 78, 40]);
    for (const p of PLATFORMS) {
      const wanted = REGISTRY[p].flatMap((e) => Object.keys(COMPETITIONS[p]).map((suffix) => `${e.prefix}_${suffix}`));
      names(p).map((w) => w.publicName).sort().should.eql(wanted.sort());
    }
  });

  it('declares the parameters its functions take, and requires the ones they require', async () => {
    for (const p of PLATFORMS) {
      const { calls } = await PY_FAMILIES[`${p}_comps`]();
      const { endpoints } = parseYaml(readFileSync(new URL(`../tools/codegen/endpoints/${p}_comps.yaml`, import.meta.url), 'utf8'));
      const needs = new Map(endpoints.map((e) => [e.short, [...(e.path_params ?? []), ...(e.extra_params ?? [])].filter((x) => x.required).map((x) => x.name)]));
      for (const w of names(p)) {
        const takes = sigOf(calls[w.publicName]).split(',').filter((n) => !n.startsWith('*'));
        const declared = [...w.pathParams, ...w.queryParams];
        declared.map((x) => x.name).sort().should.eql(takes.sort(), w.publicName);
        needs.get(w.short).should.eql(calls.$required[w.publicName] ?? [], w.publicName);
      }
    }
  });

  it('binds the ids sportsdataverse-py pins', () => {
    const by = (p, field) => Object.fromEntries(REGISTRY[p].map((e) => [e.key, e[field]]));
    by('fiba', 'family_id').should.eql({
      world_cup: 201, womens_world_cup: 306, olympics_men: 320, olympics_women: 352, bcl: 112, euroleague_women: 211,
      afrobasket: 179, womens_eurobasket: 297, eurobasket: 208, americup: 184, asia_cup: 195, eurocup_women: 165,
      bcl_americas: 110, womens_americup: 303, womens_asia_cup: 305, womens_afrobasket: 302, intercontinental_cup: 215,
    });
    by('genius', 'org').should.eql({
      wbbl: 'WBBL', slb: 'SLB', bal: 'BAL', nznbl: 'NZNBL', esake: 'ESAKE', lfb: 'FFBB', lnbm: 'FRB', lub: 'FUBB',
      mpbl: 'MPBL', ibl: 'IBL', sbl_herr: 'SBF', sbl_dam: 'SBF', urvalsdeild: 'KKI',
    });
    by('atrium', 'website_id').should.eql({ lnb: 12, lnbp: 14, nbl1: 3, lmb: 13, lpb: 22 });
  });

  it('sends its own competition: a World Cup schedule asks for family 201, the EuroBasket for 208', async () => {
    const kept = answers('fiba_comps');
    for (const [fn, family] of [['fibaWcSchedule', 201], ['fibaEurobasketSchedule', 208]]) {
      const { transport, sent } = replay(kept);
      configure({ transport: { fiba_comps: transport } });
      const season = REGISTRY.fiba.find((e) => e.family_id === family).example_season;
      await sdv[PY_NAMESPACES.fiba_comps][fn]({ season, parsed: true });
      sent.some((u) => u.includes(`competitionMarketingNameId=${family}&`)).should.equal(true, sent.join('\n'));
    }
  });

  it("refuses another competition's edition", async () => {
    const kept = answers('fiba_comps');
    const { transport, sent } = replay(kept);
    configure({ transport: { fiba_comps: transport } });
    const other = [...kept.keys()].filter((u) => u.includes('getGdapCompetitionById')).map((u) => Number(u.split('=').pop())).find((id) => id === 208182);
    other.should.equal(208182); // the 2023 World Cup
    await sdv[PY_NAMESPACES.fiba_comps].fibaEurobasketSchedule({ comp: other }).should.be.rejectedWith(/FIBA competition 208182 is an edition of family 201, not of .*\(family 208\)/);
    sent.some((u) => u.includes('getgdapgames')).should.equal(false);
  });

  it('refuses a game with neither its season nor its competition', async () => {
    const { transport, sent } = replay(new Map());
    configure({ transport: { fiba_comps: transport } });
    await sdv[PY_NAMESPACES.fiba_comps].fibaWcPbp({ game_id: 100803 }).should.be.rejectedWith(/pass season .* or comp/);
    sent.should.eql([]);
    await sdv[PY_NAMESPACES.fiba_comps].fibaWcPbp({ season: 2023 }).should.be.rejectedWith(/missing required parameter 'game_id'/);
  });

  it("refuses another league's game", async () => {
    const { transport, sent } = replay(answers('genius_comps'));
    configure({ transport: { genius_comps: transport } });
    // 2702542 is a Super League Basketball game: its data answers, the women's league has no page of it
    await sdv[PY_NAMESPACES.genius_comps].wbblPbp({ match_id: 2702542 }).should.be.rejectedWith(/match 2702542 is not a .* game/);
    sent.filter((u) => u.includes('/u/')).should.matchEach(/\/u\/WBBL\/2702542\//);
    (await sdv[PY_NAMESPACES.genius_comps].slbPbp({ match_id: 2702542, parsed: true })).length.should.be.above(100);
  });
});
