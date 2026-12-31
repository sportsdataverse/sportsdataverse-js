/**
 * No recorded answer in this public repository carries a person's address, a server's folder or a site's own keys.
 * sportsdataverse-py's tests/test_fixture_privacy.py holds its fixtures to the same rule.
 */
import 'should';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const DIR = new URL('./fixtures/py/translated/', import.meta.url);
/** Inboxes an organization publishes for everyone. */
const ROLES = /^(REDACTED|info|office|kontakt|kundcenter|toimisto|sekretar|vhl|jypliiga|ackreditering|huvudsektion)$/;
const RULES = [
  ["a person's e-mail address", /([\w.%+-]{1,64})@[a-z\d-]+(?:\.[a-z\d-]+)*\.(?!png|jpe?g|svg|webp|gif)[a-z]{2,}/gi, (m) => !ROLES.test(m[1])],
  ['an obfuscated e-mail address', /data-cfemail[\\"'=: ]+[0-9a-f]{12}/gi, () => true],
  ["a server's folder", /\/home\/([\w.-]+)\/src\//g, (m) => m[1] !== 'REDACTED'],
  ["a site's own key", /_KEY[\\"]+:[\\"]+([^"\\]+)/g, (m) => !/^(X+|(0123456789abcdef)+)$/.test(m[1])],
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY/g, () => true],
];
const files = readdirSync(DIR).filter((f) => f.endsWith('.gz'));

describe('the recorded answers of the translated families', () => {
  it('hold nobody\'s private details', () => {
    files.length.should.be.above(90);
    const found = files.flatMap((f) => {
      const text = gunzipSync(readFileSync(new URL(f, DIR))).toString();
      return RULES.flatMap(([what, re, bad]) => [...text.matchAll(re)].filter(bad).slice(0, 1).map(() => `${f}: ${what}`));
    });
    found.should.eql([]);
  }).timeout(60000);
  it('would be caught if they did', () => {
    const texts = ['Last-Translator: <jane.doe@site.com>', 'data-cfemail="0123456789ab"', '/home/jane/src/x', '\\"SEARCH_KEY\\":\\"abc1\\"', '-----BEGIN RSA PRIVATE KEY'];
    RULES.forEach(([what, re, bad], i) => [...texts[i].matchAll(re)].filter(bad).should.have.length(1, what));
  });
});
