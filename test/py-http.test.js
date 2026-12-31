/**
 * How a session of the translated families sends its requests (src/py/http.ts): the cookies Python's `requests` and
 * `curl_cffi` keep. khl.ru needs them: its first page answers 307 with the cookie that the second request must have.
 */
import 'should';
import { configure, resetConfig } from '../dist/index.js';
import { _timer } from '../dist/core/request.js';
import { SessionClass, drive, resetWaits } from '../dist/py/http.js';
import * as errors from '../dist/py/errors.js';
import * as $ from '../dist/py/rt.js';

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
