/**
 * The runtime the translated families run on (src/py/) against Python itself: tools/parity/translated/runtime_cases.py,
 * run in Python (expected.json) and translated by tools/transpile (cases.js), compared value by value.
 */
import 'should';
import { readFileSync } from 'node:fs';
import * as cases from './fixtures/py/runtime/cases.js';
import * as $ from '../dist/py/rt.js';

const EXPECTED = JSON.parse(readFileSync(new URL('./fixtures/py/runtime/expected.json', import.meta.url), 'utf8'));

describe('the Python runtime (src/py) behaves like Python', () => {
  it('has an answer for every case, and the cases of runtime_cases.py', () => {
    const src = readFileSync(new URL('../tools/parity/translated/runtime_cases.py', import.meta.url), 'utf8');
    const helpers = ['fails', 'frame'];
    Object.keys(EXPECTED).sort().should.eql([...src.matchAll(/^def (\w+)/gm)].map((m) => m[1]).filter((n) => !helpers.includes(n)).sort());
    Object.values(EXPECTED).flat().length.should.be.above(700);
  });
  for (const [name, want] of Object.entries(EXPECTED))
    it(name, () => {
      const got = $.list(cases[name]()).map((x) => $.repr(x).replace(/(?<=\d)\.0\b/g, ''));
      const wrong = want.map((w, i) => (got[i] === w ? '' : `item ${i}: ${got[i]} not ${w}`)).filter(Boolean);
      wrong.should.eql([], wrong.slice(0, 40).join('\n'));
      got.length.should.equal(want.length);
    });
});
