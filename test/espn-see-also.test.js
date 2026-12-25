import should from 'should';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';
import { DEPRECATED_ENDPOINT_CODE, FLAT_WRAPPERS, LEAGUES, WRAPPERS, configure, makeLeagueModule, resetConfig } from '../dist/index.js';
import { WRITTEN_ESPN } from '../dist/generated/espn/index.js';
import { deprecationReason, espnPublicName, leagueEmits, toCamel } from '../dist/core/espn.js';
import { resetWarnOnce } from '../dist/core/deprecation.js';
import { captureWarnings } from './helpers/warnings.mjs';
import { escapeCell } from '../tools/codegen/returns-tables.mjs';
import {
  espnDeprecation,
  flatDeprecation,
  parseDeprecated,
  parseRelated,
  parseSlugDoc,
  pyToJsNote,
  seeAlsoFns,
  validateRelated,
} from '../tools/codegen/see-also.mjs';

// sdv-py PR #1519 `related:` / `slug_doc:` and the endpoint `deprecated:` block (spec.py `_related`,
// `_validate_related`, `_slug_doc`; generate.py `_deprecation`, `_see_also_fns`), ported to the
// generated TSDoc (`@see {@link …}`, `@deprecated`, the `league` param), the reference pages, and the
// runtime warning. The oracle for the generated text is the RUNTIME (WRAPPERS + leagueEmits +
// deprecationReason) plus the vendored YAML, not the generator's own helpers.

const ENDPOINTS = new URL('../tools/codegen/endpoints/', import.meta.url);
const yaml = (stem) => parse(readFileSync(new URL(`${stem}.yaml`, ENDPOINTS), 'utf8'));
const ESPN_FILES = ['espn_site_v2', 'espn_core_v2', 'espn_web_v3', 'espn_fitt_v3', 'espn_cdn'];
const RELATED = new Map(
  ESPN_FILES.flatMap((f) => (yaml(f).endpoints ?? []).filter((e) => e.related).map((e) => [e.short, e.related]))
);
const LEAGUES_YAML = yaml('leagues').leagues;
const moduleSource = (prefix) => readFileSync(new URL(`../src/generated/espn/${prefix}.ts`, import.meta.url), 'utf8');
const BY_SHORT = new Map(WRAPPERS.map((w) => [w.short, w]));

/** The TSDoc block of one export of a written module. */
function docOf(src, camel) {
  const at = src.indexOf(`\nexport const ${camel}:`);
  should(at).be.above(-1, `no export ${camel}`);
  return src.slice(src.lastIndexOf('/**', at), at);
}

/** What a league's `@see {@link}` rows must be, from the runtime: sdv-py `_see_also_fns`. */
function expectedSeeAlso(cfg, def) {
  const warns = (d) => Boolean(deprecationReason(cfg, d));
  if (warns(def)) {
    const r = def.deprecation?.replacement && BY_SHORT.get(def.deprecation.replacement);
    // a replacement is named only when the league emits it and it does not warn itself
    return r && leagueEmits(cfg, r) && !warns(r) ? [toCamel(espnPublicName(cfg, r))] : [];
  }
  return Object.keys(RELATED.get(def.short) ?? {})
    .map((s) => BY_SHORT.get(s))
    .filter((s) => leagueEmits(cfg, s) && !warns(s))
    .map((s) => toCamel(espnPublicName(cfg, s)));
}

describe('ESPN See Also (sdv-py related:)', () => {
  it('the vendored YAML carries related pairs (re-vendored past sdv-py #1519)', () => {
    [...RELATED.keys()].sort().should.eql(
      ['athlete_injuries', 'injuries', 'leaders', 'season_type_leaders', 'standings', 'standings_core', 'team', 'team_core', 'teams_core', 'teams_site'].sort()
    );
  });

  it('every league: the @see {@link} rows are exactly the emitted, non-warning siblings (or the replacement)', () => {
    let rows = 0;
    let dropped = 0;
    for (const cfg of LEAGUES) {
      const src = moduleSource(cfg.prefix);
      for (const def of WRAPPERS.filter((d) => leagueEmits(cfg, d))) {
        const camel = toCamel(espnPublicName(cfg, def));
        const links = [...docOf(src, camel).matchAll(/@see \{@link (\w+)\} — /g)].map((m) => m[1]);
        const want = expectedSeeAlso(cfg, def);
        links.should.eql(want, `${cfg.prefix} ${camel}`);
        for (const l of links) should(WRITTEN_ESPN[cfg.prefix]).have.property(l); // the target is exported by this module
        rows += links.length;
        dropped += Object.keys(RELATED.get(def.short) ?? {}).length - (deprecationReason(cfg, def) ? 0 : want.length);
      }
    }
    rows.should.be.above(200);
    dropped.should.be.above(0); // some league lacks a sibling (or deprecates its API): the row is dropped there
  });

  it('a sibling the league deprecates is dropped: cricket deprecates Core v2, so its team names no teamCore', () => {
    const src = moduleSource('cricket');
    docOf(src, 'espnCricketTeam').should.not.match(/@see \{@link/);
    docOf(src, 'espnCricketTeamCore').should.not.match(/@see \{@link/); // deprecated, no replacement: no row at all
    docOf(moduleSource('nba'), 'espnNbaTeam').should.match(/@see \{@link espnNbaTeamCore\} — the same team from Core v2\.\n/);
  });

  it('notes are rendered for JS: RST ``code`` becomes `code`, return_parsed becomes parsed', () => {
    const doc = docOf(moduleSource('nba'), 'espnNbaStandingsCore');
    doc.should.match(/@see \{@link espnNbaStandings\} — the standings table itself \(ESPN's `\/apis\/v2` Site host\)\.\n/);
    docOf(moduleSource('nba'), 'espnNbaLeaders').should.match(
      /@see \{@link espnNbaSeasonTypeLeaders\} — Core v2 leaders by category: one row per category and leader, with athlete and team ids but no names\.\n/,
    );
    moduleSource('nba').should.not.match(/return_parsed|``/);
  });

  it('the reference page lists the same siblings, linked to the page that holds each', () => {
    const md = readFileSync(new URL('../docs/docs/nba/reference/site.md', import.meta.url), 'utf8');
    const block = md.slice(md.indexOf('## `espnNbaTeam`'), md.indexOf('## `espnNbaTeamDepthcharts`'));
    block.should.match(/\*\*See also:\*\*\n\n- \[`espnNbaTeamCore`\]\(\.\/core\.md#espnnbateamcore\) — the same team from Core v2\.\n/);
  });
});

describe('ESPN league_param slug_doc', () => {
  const families = LEAGUES_YAML.filter((l) => l.league_param);

  it('every league_param family carries one, documented on the league param and in the reference table', () => {
    families.map((l) => l.prefix).sort().should.eql([
      'australian_football', 'cricket', 'field_hockey', 'golf', 'lacrosse', 'mma', 'racing', 'rugby', 'rugby_league',
      'soccer', 'tennis', 'volleyball', 'water_polo',
    ]);
    for (const l of families) {
      const doc = pyToJsNote(parseSlugDoc(l)).replace(/``/g, '`');
      const src = moduleSource(l.prefix);
      const params = [...src.matchAll(/ \* @param params\.league - (.*)\n/g)].map((m) => m[1]);
      params.length.should.be.above(0);
      for (const p of params) p.should.equal(`ESPN league slug override (default \`${l.league}\`). ${doc}`);
      const md = readFileSync(new URL(`../docs/docs/${l.prefix}/reference/site.md`, import.meta.url), 'utf8');
      // the whole cell: escapeCell, then the MDX escape of { } < > outside code spans (none of them needs one)
      const cell = escapeCell(`ESPN league slug override (default \`${l.league}\`). ${doc}`);
      cell.split(/(`[^`]*`)/).filter((_, i) => i % 2 === 0).join('').should.not.match(/[{}<>]/);
      md.should.containEql(`| \`league\` | \`league\` | no | ${cell} |\n`);
    }
  });

  it("a league's own param text (sdv-py league_param_docs) replaces the shared one, in its module and page only", () => {
    const text = "Bout (competition) id: `id` in an `espn_mma_game_competitions` row, or `events[].competitions[].id` in the raw scoreboard. Always pass it: the default, `event_id`, is the card and not a bout";
    moduleSource('mma').should.containEql(text);
    readFileSync(new URL('../docs/docs/mma/reference/core.md', import.meta.url), 'utf8').should.containEql(text);
    moduleSource('nba').should.not.containEql('Bout (competition) id');
    // sdv-py's text names columns of its own parsers for these sports, which JS rows do not have
    for (const l of ['mma', 'racing', 'tennis']) {
      moduleSource(l).should.not.match(/bout_id|session_id|match_id|competitor_id|scoreboard's `/);
    }
  });

  it('a non-league_param module documents no league param', () => {
    moduleSource('nba').should.not.match(/@param params\.league /);
  });
});

describe('ESPN endpoint deprecated: (the Site v2 team_* routes)', () => {
  const site = yaml('espn_site_v2').endpoints.filter((e) => e.deprecated);

  it('the vendored YAML deprecates the six Site v2 team_* routes, athlete_info, athlete_news and calendar', () => {
    site.map((e) => e.short).sort().should.eql(['athlete_info', 'athlete_news', 'calendar', 'team_history', 'team_injuries', 'team_leaders', 'team_news', 'team_record', 'team_transactions']);
    BY_SHORT.get('athlete_news').deprecation.replacement.should.equal('athlete_overview');
    for (const e of site) BY_SHORT.get(e.short).deprecation.should.be.an.Object();
  });

  it('each deprecated wrapper carries @deprecated naming the league replacement (when emitted) and the reason', () => {
    for (const cfg of LEAGUES) {
      const src = moduleSource(cfg.prefix);
      for (const e of site) {
        const def = BY_SHORT.get(e.short);
        if (!leagueEmits(cfg, def)) continue;
        const camel = toCamel(espnPublicName(cfg, def));
        const doc = docOf(src, camel);
        const reason = deprecationReason(cfg, def);
        const m = /^Use (\w+)\(\) instead\. /.exec(reason);
        const link = m ? `Use {@link ${toCamel(m[1])}} instead. ` : '';
        doc.should.containEql(` * @deprecated ${link}`, `${cfg.prefix} ${camel}`);
        doc.should.containEql(e.deprecated.note.split('(')[0].trim().replace(/\s+/g, ' ').slice(0, 40));
        if (m) should(WRITTEN_ESPN[cfg.prefix]).have.property(toCamel(m[1]));
      }
    }
    docOf(moduleSource('nba'), 'espnNbaTeamNews').should.containEql(' * @deprecated Use {@link espnNbaNews} instead. ESPN answered HTTP 200');
    docOf(moduleSource('nba'), 'espnNbaTeamHistory').should.match(/ \* @deprecated ESPN answered HTTP 200 .* ESPN publishes no season-by-season team history route\.\n/);
  });

  describe('runtime: warns once per wrapper, names the replacement, still fetches', () => {
    let urls;
    beforeEach(() => {
      urls = [];
      configure({ retries: 0, transport: async (req) => (urls.push(req.url), { status: 200, headers: {}, data: {}, url: req.url }) });
      resetWarnOnce();
    });
    afterEach(() => resetConfig());

    it('the written module (sdv.nba) and makeLeagueModule warn the same text, once', async () => {
      const nba = LEAGUES.find((l) => l.prefix === 'nba');
      const written = WRITTEN_ESPN.nba;
      const seen = await captureWarnings(async () => {
        await written.espnNbaTeamNews({ team_id: 13 });
        await written.espn_nba_team_news({ team_id: 13 }); // same wrapper, other name: already warned
        await makeLeagueModule(nba).espn_nba_team_news({ team_id: 13 }); // same name: already warned
        await written.espnNbaNews({}); // the replacement never warns
      });
      urls.length.should.equal(4);
      urls[0].should.endWith('/basketball/nba/teams/13/news');
      seen.map((w) => [w.name, w.code, w.message]).should.eql([
        [
          'DeprecationWarning',
          DEPRECATED_ENDPOINT_CODE,
          "espn_nba_team_news() is deprecated: Use espn_nba_news() instead. ESPN answered HTTP 200 with an empty object for nba, nfl and college-football (2026-11-17). Pass { team: <team_id> } to the league news feed instead.",
        ],
      ]);
    });

    it('a deprecated route with no replacement says only why', async () => {
      const seen = await captureWarnings(() => WRITTEN_ESPN.nfl.espnNflTeamHistory({ team_id: 1 }));
      seen.map((w) => w.message).should.eql([
        'espn_nfl_team_history() is deprecated: ESPN answered HTTP 200 with an empty object for nba, nfl and college-football (2026-11-17), and for nba, wnba, mbb, wbb, nfl, cfb, mlb and nhl with a team of a played game (2026-12-15). ESPN publishes no season-by-season team history route.',
      ]);
    });

    it('a replacement the league does not emit, or deprecates, is not named', () => {
      const nba = LEAGUES.find((l) => l.prefix === 'nba');
      const teamNews = BY_SHORT.get('team_news');
      deprecationReason({ ...nba, endpoints: ['team_news'] }, teamNews).should.startWith('ESPN answered HTTP 200');
      deprecationReason({ ...nba, deprecatedApis: { site_v2: 'Site v2 is gone (test).' } }, BY_SHORT.get('team_leaders')).should.startWith(
        'Use espn_nba_season_type_leaders() instead. Site v2 is gone (test). ESPN answered'
      );
      deprecationReason({ ...nba, deprecatedApis: { core_v2: 'Core v2 is gone (test).' } }, BY_SHORT.get('team_leaders')).should.startWith(
        'Its replacement espn_nba_season_type_leaders() is deprecated for this league too, so there is none here. ESPN answered'
      );
      should(deprecationReason(nba, BY_SHORT.get('news'))).be.undefined();
    });
  });
});

describe('codegen see-also.mjs (sdv-py spec validation)', () => {
  const ep = (short, extra = {}) => ({ api: 'espn_test', short, related: {}, ...extra });

  it('parseRelated collapses notes and refuses any other shape', () => {
    parseRelated({ b: '  one\n  line ' }, 'x').should.eql({ b: 'one line' });
    parseRelated(undefined, 'x').should.eql({});
    for (const bad of ['b', ['b'], { b: 1 }, { b: { note: 'x' } }]) {
      (() => parseRelated(bad, 'f.yaml a')).should.throw(/f\.yaml a: related must map an endpoint short to a note/);
    }
  });

  it('parseDeprecated takes only replacement / note', () => {
    parseDeprecated({ replacement: 'team', note: ' a\n b ' }, 'x').should.eql({ replacement: 'team', note: 'a b' });
    should(parseDeprecated(undefined, 'x')).be.undefined();
    should(parseDeprecated({}, 'x')).be.undefined(); // falsy in sdv-py: deprecates nothing
    (() => parseDeprecated({ replacment: 'team' }, 'f a')).should.throw(/f a: deprecated takes only replacement \/ note/);
    (() => parseDeprecated('gone', 'f a')).should.throw(/f a: deprecated must be a mapping/);
  });

  it('parseSlugDoc is required for, and only for, a league_param family', () => {
    parseSlugDoc({ prefix: 'soccer', league_param: true, slug_doc: ' see\n  here ' }).should.equal('see here');
    parseSlugDoc({ prefix: 'nba' }).should.equal('');
    (() => parseSlugDoc({ prefix: 'soccer', league_param: true })).should.throw(/soccer: slug_doc is required for, and only for, a league_param family/);
    (() => parseSlugDoc({ prefix: 'nba', slug_doc: 'x' })).should.throw(/nba: slug_doc is required for, and only for/);
    (() => parseSlugDoc({ prefix: 'soccer', league_param: true, slug_doc: ['x'] })).should.throw(/slug_doc must be a string/);
  });

  it('validateRelated accepts a pair declared both ways', () => {
    validateRelated([ep('a', { related: { b: 'B.' } }), ep('b', { related: { a: 'A.' } })]);
  });

  it('validateRelated refuses a malformed or deprecated related target', () => {
    const cases = [
      [[ep('a', { related: { a: 'self' } })], /espn_test\.a: related\['a'\] is no other endpoint/],
      [[ep('a', { related: { zz: 'gone' } })], /related\['zz'\] is no other endpoint/],
      [[ep('a', { related: { b: '  ' } }), ep('b', { related: { a: 'A.' } })], /related\['b'\] needs a one-line note/],
      [[ep('a', { related: { b: 'B.' } }), ep('b')], /related\['b'\]: b does not list a back in its own related/],
      [[ep('a', { related: { b: 'B.' } }), ep('b', { related: { a: 'A.' }, deprecated: {} })], /a deprecated endpoint takes no related sibling and is named by none/],
      [[ep('a', { related: { b: 'B.' }, deprecated: { note: 'x' } }), ep('b', { related: { a: 'A.' } })], /a deprecated endpoint takes no related sibling/],
    ];
    for (const [eps, re] of cases) (() => validateRelated(eps)).should.throw(re);
  });

  it('validateRelated refuses a replacement that is no endpoint, or deprecated too', () => {
    (() => validateRelated([ep('a', { deprecated: { replacement: 'zz' } })])).should.throw(/espn_test\.a: deprecated replacement 'zz' is no endpoint/);
    (() => validateRelated([ep('a', { deprecated: { replacement: 'b' } }), ep('b', { deprecated: {} })])).should.throw(
      /deprecated replacement 'b' is deprecated too/
    );
  });

  it('espnDeprecation + seeAlsoFns mirror sdv-py _deprecation / _see_also_fns', () => {
    const byShort = new Map([['a', 'espn_x_a'], ['b', 'espn_x_b'], ['c', 'espn_x_c']]);
    should(espnDeprecation({}, byShort, undefined, new Set())).be.null();
    const dep = espnDeprecation({ deprecated: { replacement: 'b', note: 'Gone.' } }, byShort, undefined, new Set());
    dep.should.eql({ replacement: 'espn_x_b', notes: ['Gone.'] });
    seeAlsoFns({ c: 'C.' }, dep, byShort, new Set()).should.eql([['espn_x_b', 'its replacement; this wrapper is deprecated.']]);
    espnDeprecation({ deprecated: { replacement: 'zz' } }, byShort, undefined, new Set()).should.eql({ replacement: null, notes: [] });
    espnDeprecation({ deprecated: { replacement: 'b' } }, byShort, undefined, new Set(['espn_x_b'])).notes.should.eql([
      'Its replacement espn_x_b() is deprecated for this league too, so there is none here.',
    ]);
    espnDeprecation({}, byShort, 'API gone.', new Set()).should.eql({ replacement: null, notes: ['API gone.'] });
    seeAlsoFns({ b: 'B.', c: 'C.', zz: 'Z.' }, null, byShort, new Set(['espn_x_c'])).should.eql([['espn_x_b', 'B.']]);
  });
});

describe('codegen flatDeprecation: a flat endpoint `deprecated:` as one text', () => {
  const opts = (short, dead = []) => ({
    where: 'mlb.yaml x',
    short,
    names: new Map([['pbp', 'mlb_pbp'], ['guids', 'mlb_game_guids']]),
    dead: new Set(['guids', ...dead]),
  });

  it('keeps a string, names the replacement by its public name and code-formats a braced path', () => {
    flatDeprecation('gone.', opts('guids')).should.equal('gone.');
    flatDeprecation({ replacement: 'pbp', note: '404 for /game/{gamePk}/guids (or /v1/{id}).' }, opts('guids'))
      .should.equal('use mlb_pbp() instead. 404 for `/game/{gamePk}/guids` (or `/v1/{id}`).');
    should(flatDeprecation(undefined, opts('guids'))).be.undefined();
    flatDeprecation({ note: `rank by sort='[{"a":"b c"}]' (a bare sort=points is ignored), not /x?sort=points.` }, opts('guids'))
      .should.equal('rank by `{ sort: \'[{"a":"b c"}]\' }` (a bare `{ sort: \'points\' }` is ignored), not /x?sort=points.');
  });

  it('refuses a keyword argument it cannot spell as one JS param', () => {
    const note = (text) => () => flatDeprecation({ note: text }, opts('guids'));
    for (const bad of ['x=None', 'ids=1,2,3', "`sort='x'`", "s='don't stop'", 'x=a/b', 'kw=S\u00fcd']) note(`pass ${bad} here.`).should.throw(/has no plain JS spelling/, bad);
    note('pass limit=1.5, full=True (or id=007).')().should.equal("pass `{ limit: 1.5 }`, `{ full: true }` (or `{ id: '007' }`).");
  });

  it('drops a sentence naming a function JS lacks, and reports it', () => {
    const dropped = [];
    flatDeprecation({ note: 'Answers 401. mlb_game_officials reads them.' }, { ...opts('guids'), onDrop: (...a) => dropped.push(a) })
      .should.equal('Answers 401.');
    dropped.should.eql([['mlb_game_officials reads them.', 'mlb_game_officials is not a function of this package']]);
  });

  it('refuses a replacement that is itself, unknown or deprecated', () => {
    for (const [replacement, dead] of [['guids', []], ['nope', []], ['pbp', ['pbp']]]) {
      (() => flatDeprecation({ replacement }, opts('guids', dead))).should.throw(/mlb.yaml x: deprecated.replacement .* is not another live endpoint/);
    }
  });

  it('every generated flat deprecation is readable text', () => {
    const texts = FLAT_WRAPPERS.filter((w) => w.deprecated).map((w) => w.deprecated);
    texts.length.should.be.above(40);
    texts.filter((t) => typeof t !== 'string' || t.includes('[object')).should.eql([]);
    FLAT_WRAPPERS.find((w) => w.api === 'mlb' && w.short === 'game_guids').deprecated.should.startWith('use mlb_pbp() instead. statsapi.mlb.com answers HTTP 401');
  });
});

describe('codegen pyToJsNote: vendored Python call syntax as the JS call', () => {
  const opts = (known, target = []) => ({ known, target, where: 'espn_test.x' });

  it('rewrites return_parsed, params={...} and name=value keyword arguments', () => {
    pyToJsNote('raw JSON only: pass ``return_parsed=False`` (the parsed frame is empty).').should.equal(
      'raw JSON only: leave ``parsed`` off (the parsed frame is empty).'
    );
    pyToJsNote('route through ``return_parsed=True``').should.equal('route through ``{ parsed: true }``');
    pyToJsNote("The feed takes ``params={'team': <team_id>}``.", opts([], ['team'])).should.equal('The feed takes ``{ team: <team_id> }``.');
    pyToJsNote('pass params={\'a\': 1, "b": True}', opts([], ['a', 'b'])).should.equal('pass { a: 1, b: true }');
    pyToJsNote('call it with ``season_type=2`` or ``active=False``', opts(['season_type', 'active'])).should.equal(
      'call it with ``{ season_type: 2 }`` or ``{ active: false }``'
    );
    pyToJsNote('the slug travels as ``league=``; see https://x.test/?limit=1000').should.equal('the slug travels as ``league=``; see https://x.test/?limit=1000');
    pyToJsNote('see query_params={"a": 1} outside a code span').should.equal('see query_params={"a": 1} outside a code span'); // anchored: not a params dict
  });

  it('drops (and reports) a sentence whose params key the target wrapper does not declare; keeps it once it does', () => {
    const text = "Gone. The league feed takes ``params={'team': <team_id>}``. Filter it.";
    const drops = [];
    pyToJsNote(text, { target: ['limit'], onDrop: (s, why) => drops.push([s, why]) }).should.equal('Gone. Filter it.');
    drops.should.eql([["The league feed takes ``params={'team': <team_id>}``.", 'team is not a param of the wrapper it names']]);
    // sdv-py #1540 declares `team` on news: the same note then renders the sentence, with no drop
    pyToJsNote(text, { target: ['limit', 'team'], onDrop: () => should.fail() }).should.equal('Gone. The league feed takes ``{ team: <team_id> }``. Filter it.');
  });

  it('throws on Python it cannot spell in JS: an unknown name, a comma, None', () => {
    const cases = [
      ['``how="diagonal"``', [], /how= is no param of the documented wrapper or its target/],
      ['``season=2024, week=1``', ['season', 'week'], /season=2024, week=1 holds a ','/],
      ['``query_params={"a": 1}``', [], /query_params= is no param/],
      ['``return_as_pandas=True``', [], /return_as_pandas= is no param/],
      ['``return_parsed=False, return_as_pandas=True``', [], /return_parsed=False, return_as_pandas=True holds a ','/],
      ['``limit=None``', ['limit'], /limit=None has no JS spelling/],
      ["``params={'limit': None}``", ['limit'], /limit=None has no JS spelling/],
    ];
    for (const [text, known, re] of cases) (() => pyToJsNote(text, opts(known, known))).should.throw(re);
  });

  it('a summary is never a note: athlete_injuries keeps its how="diagonal" out of the generated docs', () => {
    yaml('espn_core_v2').endpoints.find((e) => e.short === 'athlete_injuries').summary.should.match(/how="diagonal"/);
    moduleSource('nba').should.not.match(/how=/);
  });

  // Every text rendered from a vendored note: the generated modules and namespace docs, the generated
  // reference pages, the playground endpoint list, and the runtime warning of every deprecated wrapper on
  // every league. Hand-written guides are out of scope (their `params={{ ... }}` is a JSX prop);
  // `docs/docs/reference/espn-parsed-returns.md` names sdv-py's own `return_parsed=True` on purpose, once.
  const PY_SYNTAX = /params=\{(?!\{)|return_parsed|return_as_pandas/;
  // a keyword argument left in a code span. Checked on the ESPN output only: flat families' own vendored
  // param docs carry a few (`season_name="2024-25"`, `dateFormat=unix`), which no note rewrite touches.
  const KWARG_SPAN = /`\w+=[^`=\s]/;
  const SDV_PY_COMPARISON = "mirrors `sdv-py`'s `return_parsed=True`";
  const filesUnder = (dir, ext) =>
    readdirSync(new URL(dir, import.meta.url), { recursive: true })
      .filter((f) => f.endsWith(ext))
      .map((f) => [`${dir}${f}`, readFileSync(new URL(`${dir}${f.replace(/\\/g, '/')}`, import.meta.url), 'utf8')]);
  const PLAYGROUND = ['../docs/src/playground/endpoints.json', readFileSync(new URL('../docs/src/playground/endpoints.json', import.meta.url), 'utf8')];

  it('no generated module, generated reference page or playground entry carries Python call syntax', () => {
    const espn = [
      ...filesUnder('../src/generated/espn/', '.ts'),
      ...LEAGUES.flatMap((l) => filesUnder(`../docs/docs/${l.prefix}/reference/`, '.md')).filter(([f]) => !/\/(native|loaders)\.md$/.test(f)),
      PLAYGROUND,
    ];
    const files = [...filesUnder('../src/generated/', '.ts'), ...filesUnder('../docs/docs/reference/', '.md'), ...espn];
    files.length.should.be.above(300);
    files.filter(([, text]) => PY_SYNTAX.test(text.replace(SDV_PY_COMPARISON, ''))).map(([f]) => f).should.eql([]);
    espn.filter(([, text]) => KWARG_SPAN.test(text)).map(([f]) => f).should.eql([]);
  });

  it('no runtime deprecation warning carries Python call syntax', () => {
    let n = 0;
    for (const cfg of LEAGUES) {
      for (const def of WRAPPERS.filter((d) => leagueEmits(cfg, d))) {
        const reason = deprecationReason(cfg, def);
        if (!reason) continue;
        n += 1;
        reason.should.not.match(PY_SYNTAX, `${cfg.prefix} ${def.short}: ${reason}`);
        reason.should.not.match(/\w+=[^=\s]/, `${cfg.prefix} ${def.short}: ${reason}`);
      }
    }
    n.should.be.above(200);
  });

  // The gate: every `{ k: … }` a note renders is a param of the wrapper the note points at (a See Also row's
  // target; a deprecation's replacement, or the wrapper itself when none), on every league.
  const names = (def) => new Set([...def.pathParams.map((p) => p.name), ...def.queryParams.map((q) => q.name), 'parsed', 'section', 'league']);
  const objectKeys = (text) => [...text.matchAll(/\{ (\w+):/g)].map((m) => m[1]);

  it('every league: a rendered note names only params its target wrapper declares', () => {
    let checked = 0;
    for (const cfg of LEAGUES) {
      const byCamel = new Map(WRAPPERS.filter((d) => leagueEmits(cfg, d)).map((d) => [toCamel(espnPublicName(cfg, d)), d]));
      const src = moduleSource(cfg.prefix);
      for (const [camel, def] of byCamel) {
        const doc = docOf(src, camel);
        for (const [, target, note] of doc.matchAll(/@see \{@link (\w+)\} — (.*)\n/g)) {
          const keys = objectKeys(note);
          checked += keys.length;
          for (const k of keys) names(byCamel.get(target)).has(k).should.be.true(`${cfg.prefix} ${camel} -> ${target}: { ${k} }`);
        }
        const reason = deprecationReason(cfg, def);
        if (!reason || !def.deprecation) continue;
        const target = (def.deprecation.replacement && BY_SHORT.get(def.deprecation.replacement)) || def;
        const deprecated = /@deprecated (.*)\n/.exec(doc)[1];
        for (const k of [...objectKeys(reason), ...objectKeys(deprecated)]) {
          checked += 1;
          names(target).has(k).should.be.true(`${cfg.prefix} ${camel} -> ${target.short}: { ${k} }`);
        }
      }
    }
    // team_news: its `{ team }` sentence renders exactly when news declares `team` (sdv-py #1540)
    const teamNews = BY_SHORT.get('team_news').deprecation.note;
    if (names(BY_SHORT.get('news')).has('team')) teamNews.should.containEql('{ team: <team_id> }');
    else teamNews.should.not.containEql('league feed takes');
  });
});
