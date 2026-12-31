/**
 * How a session of the translated families sends its requests (src/py/http.ts): the cookies Python's `requests` and
 * `curl_cffi` keep. khl.ru needs them: its first page answers 307 with the cookie that the second request must have.
 */
import 'should';
import { inspect } from 'node:util';
import sdv, { AssetFetchError, InvalidParameterError, configure, resetConfig } from '../dist/index.js';
import { _timer } from '../dist/core/request.js';
import { SessionClass, drive, resetWaits } from '../dist/py/http.js';
import * as errors from '../dist/py/errors.js';
import * as $ from '../dist/py/rt.js';
import { captureWarnings } from './helpers/warnings.mjs';

const answer = (status, headers = {}, body = '{}') => ({ status, headers, data: Buffer.from(body) });
/** Answers in order; `sent` is what was asked. */
function site(...answers) {
  const sent = [];
  configure({
    transport: {
      py_http_test: async (r) => {
        sent.push([r.method, r.url, Object.fromEntries(Object.entries(r.headers).filter(([k]) => k !== 'User-Agent')), r.redirect]);
        return { url: r.url, ...answers[sent.length - 1] };
      },
    },
  });
  return sent;
}
const run = (f) => drive('py_http_test', f);

describe('sessions of the translated families', () => {
  const sleep = _timer.sleep;
  before(() => (_timer.sleep = async () => {}));
  beforeEach(resetWaits);
  afterEach(resetConfig);
  after(() => (_timer.sleep = sleep));

  it('keep the cookies of a redirect and of each answer, also for a session made inside the call', async () => {
    const sent = site(
      answer(307, { 'set-cookie': 'a=1; Path=/; HttpOnly\nb=2; Domain=.site.test', location: '/home' }),
      answer(200, { 'set-cookie': 'a=; Max-Age=0' }),
      answer(200),
    );
    const status = await run(() => {
      const s = SessionClass();
      $.m(s, 'get', 'https://www.site.test/');
      return $.attr($.m(s, 'post', 'https://www.site.test/api', $.kw({ data: $.dict_(['x', 1]) })), 'status_code');
    });
    status.should.equal(200);
    sent.map((x) => [x[0], x[1], x[2].Cookie]).should.eql([
      ['GET', 'https://www.site.test/', undefined],
      ['GET', 'https://www.site.test/home', 'a=1; b=2'],
      ['POST', 'https://www.site.test/api', 'b=2'],
    ]);
  });

  it('give a new session none of the last one\'s cookies', async () => {
    const sent = site(answer(200, { 'set-cookie': 'a=1' }), answer(200), answer(200));
    let kept = null; // made in the call and kept after it, as the KHL's is
    await run(() => {
      kept ??= SessionClass();
      $.m(kept, 'get', 'https://site.test/1');
      $.m(kept, 'get', 'https://site.test/2');
      return $.m(SessionClass(), 'get', 'https://site.test/3');
    });
    sent.map((x) => x[2].Cookie).should.eql([undefined, 'a=1', undefined]);
  });

  it('send a token or a secure cookie over https only', async () => {
    const sent = site(answer(302, { 'set-cookie': 's=1; Secure\np=2\nx=3; Domain=com\ny=4; Domain=bank.test', location: 'http://site.test/x' }), answer(200));
    await run(() => $.m(SessionClass(), 'get', 'https://site.test/', $.kw({ headers: $.dict_(['Authorization', 'Bearer t']) })));
    sent[1][2].should.eql({ Cookie: 'p=2' });
  });

  it('ask again for what they stored, when the call throws it away', async () => {
    const sent = site(answer(200, {}, '1'), answer(307), answer(200, {}, '2'), answer(200));
    let token = null; // stored on the way, as the KHL's session is
    const get = (path) => $.m(SessionClass(), 'get', `https://site.test/${path}`);
    const got = await run(() => {
      for (;;) {
        token ??= $.attr(get('token'), 'text');
        const r = get(`data?token=${token}`);
        if ($.attr(r, 'status_code') === 200) return token;
        token = null;
      }
    });
    got.should.equal('2');
    sent.map((x) => x[1].slice(18)).should.eql(['token', 'data?token=1', 'token', 'data?token=2']);
  });

  it('show another host neither the cookies nor the authorization, and turn a 302 after a POST into a GET', async () => {
    const sent = site(answer(302, { 'set-cookie': 'a=1', location: 'https://other.test/x' }), answer(200));
    await run(() => $.m(SessionClass(), 'post', 'https://site.test/', $.kw({ data: $.dict_(['q', 1]), headers: $.dict_(['Authorization', 'Bearer t'], ['Accept', 'x']) })));
    sent[1].slice(0, 3).should.eql(['GET', 'https://other.test/x', { Accept: 'x' }]);
  });

  it('say on a failed call which URL answered and with what status, without its query or a key in its path', async () => {
    site(answer(403));
    const error = await run(() => {
      const r = $.m(SessionClass(), 'get', 'https://site.test/api/v1/json/KEY9/x', $.kw({ params: $.dict_(['q', 1]) }));
      throw new errors.AssetFetchError(`answered ${$.attr(r, 'status_code')}`);
    }).should.be.rejected();
    [error.status, error.url].should.eql([403, 'https://site.test/api/v1/json/REDACTED/x']);
  });

  it('return a redirect when the call says not to follow it, and keep no cookies under a policy that refuses them', async () => {
    const sent = site(answer(302, { 'set-cookie': 'a=1', location: '/x' }), answer(200, { 'set-cookie': 'a=1' }), answer(200));
    await run(() => {
      const s = SessionClass();
      return $.attr($.m(s, 'get', 'https://site.test/', $.kw({ allow_redirects: false })), 'status_code');
    }).should.be.fulfilledWith(302);
    await run(() => {
      const s = SessionClass();
      $.m($.attr(s, 'cookies'), 'set_policy', $.http_cookiejar.DefaultCookiePolicy());
      $.m(s, 'get', 'https://site.test/1');
      return $.attr($.m(s, 'get', 'https://site.test/2'), 'status_code');
    });
    (sent[2][2].Cookie === undefined).should.be.true();
  });
});

describe('what a caller sets applies to the translated families', () => {
  const sleep = _timer.sleep;
  const waits = [];
  let now = 0;
  beforeEach(() => {
    resetWaits();
    $.resetKept();
    waits.length = 0;
    _timer.sleep = async (ms) => void waits.push(ms);
  });
  afterEach(() => {
    _timer.sleep = sleep;
    resetConfig();
  });
  const transport = (sent, status, headers = {}, body = '{}') => async (r) => {
    sent.push({ ...r, at: (now = performance.now()) });
    return answer(status, headers, body);
  };

  it('headers of one call, also where the Python function takes none', async () => {
    const sent = [];
    configure({ transport: transport(sent, 200) });
    await sdv.feb.febGameInfo({ game_id: '1', headers: { 'X-Mine': '1', 'user-agent': 'me' } }).catch(() => {});
    sent.length.should.be.above(0);
    for (const r of sent) Object.entries(r.headers).filter(([k]) => /^(x-mine|user-agent)$/i.test(k)).map(([, v]) => v).sort().should.eql(['1', 'me']);
  });

  it('retries: the number of requests, and no waiting for one that is not sent', async () => {
    for (const [name, call] of [['kalshi', () => sdv.odds.kalshiEvents({})], ['fiba', () => sdv.fiba.fibaWcEditions({})], ['cebl', () => sdv.cebl.ceblStandings({ season: 2025 })]]) {
      const sent = [];
      configure({ retries: 0, transport: transport(sent, 429, { 'retry-after': '120' }) });
      await call().should.be.rejectedWith(AssetFetchError);
      new Set(sent.map((r) => r.url)).size.should.equal(sent.length, name); // no request twice
      waits.filter((ms) => ms > 5000).should.eql([], name);
    }
  });

  it('timeoutMs, over the one the Python code asks for', async () => {
    const sent = [];
    configure({ timeoutMs: 5000, transport: transport(sent, 200) });
    await sdv.vhl.vhlStandings({ season: 2026 }).catch(() => {});
    sent.length.should.be.above(0);
    sent.map((r) => r.timeoutMs).should.matchEach(5000);
  });

  it('keep their distance when called at once: one MyFantasyLeague request a second', async () => {
    _timer.sleep = sleep;
    const sent = [];
    configure({ transport: transport(sent, 200, {}, '{"league":{"id":"1"}}') });
    await Promise.all([1, 2, 3].map((id) => sdv.mfl.mflLeague({ season: 2025, league_id: 10000 + id }).catch(() => {})));
    sent.length.should.equal(3);
    (sent[1].at - sent[0].at).should.be.above(950);
    (sent[2].at - sent[1].at).should.be.above(950);
  }).timeout(10000);

  it('fail with this package\'s errors, which say the status and hide secrets', async () => {
    const fails = async (status, call, body) => {
      configure({ retries: 0, transport: transport([], status, {}, body) });
      return call().then(() => null, (e) => e);
    };
    const bad = await fails(400, () => sdv.odds.kalshiEvents({}), 'no');
    bad.should.be.instanceOf(InvalidParameterError);
    [bad.status, bad.url].should.eql([400, 'https://api.elections.kalshi.com/trade-api/v2/events']);
    (await fails(500, () => sdv.odds.kalshiEvents({}), '{"error":"apikey=SECRET123"}')).message.should.not.match(/SECRET123/);
    configure({ transport: async () => { throw Object.assign(new Error('dead'), { config: { headers: { Authorization: 'Bearer SECRET123' } } }); } });
    const dead = await sdv.golf.pgatourSchedule({ year: 2025 }).then(() => null, (e) => e);
    dead.should.be.instanceOf(AssetFetchError);
    inspect(dead, { depth: 10 }).should.not.match(/SECRET123/);
  });

  it('stay usable after a transport fails with something that is no error', async () => {
    let first = true;
    configure({ retries: 0, transport: async (r) => (first ? ((first = false), Promise.reject()) : { url: r.url, ...answer(200, {}, '{"records":[]}') }) });
    await sdv.sumo.sumoRikishi({ rikishi_id: 1 }).should.be.rejectedWith(AssetFetchError);
    await sdv.sumo.sumoRikishi({ rikishi_id: 1 });
  });

  it('show their token to the family\'s own site alone', async () => {
    const sent = [];
    configure({ transport: { khl_rest: transport(sent, 200) } });
    await sdv.khl.khlStandings({ season: 2026, headers: { Authorization: 'Bearer MINE', 'X-Mine': '1' } }).catch(() => {});
    const { headers } = sent.find((r) => r.url.includes('webcaster.pro')); // khl.ru's season list
    headers.should.not.have.property('Authorization');
    headers.should.have.property('X-Mine', '1');
  });

  it('are told about an argument the function does not have', async () => {
    configure({ transport: transport([], 200) });
    await sdv.laliganacional.laliganacionalStandings({ sesaon: 2025 }).should.be.rejectedWith(InvalidParameterError);
    const said = await captureWarnings(() => sdv.cebl.ceblStandings({ season: 2025, id: 3 }).catch(() => {}));
    JSON.stringify((said.warnings ?? said).map(String)).should.match(/cebl_standings\(\) has no argument 'id'/);
  });
});
