import 'should';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

// .c8rc.all.json (the Codecov report) counts the generated runtime modules and leaves out only the
// generated directories whose emit is type-only; .c8rc.generated.json reports the generated runtime
// modules alone and gates their function coverage. These tests keep both honest: a runtime statement
// added to an excluded module would otherwise drop out of Codecov unseen.
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');
const json = (f) => JSON.parse(read(f));
const all = json('.c8rc.all.json');
const gen = json('.c8rc.generated.json');
const gate = json('.c8rc.json');
const TYPE_ONLY = ['rows', 'loader_rows', 'params'];
// floors when each report landed (measured, rounded down); they are only ever raised
const GATE_MIN = { lines: 94, functions: 95, branches: 84 }; // hand-written
const ALL_MIN = { lines: 99, functions: 40, branches: 88 }; // Codecov: 99.77 / 41.03 / 88.50
const GENERATED_FUNCTIONS_MIN = 31; // 31.78%: 1818 of 5720 generated functions

// what a compiled module holds once comments, the source-map pragma and blank lines are gone
const statements = (js) =>
  js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//'));

const atLeast = (cfg, min, name) => {
  for (const [k, v] of Object.entries(min)) cfg[k].should.be.a.Number().and.be.aboveOrEqual(v, `${name}: ${k}`);
};

describe('coverage config: the Codecov report counts generated code', () => {
  it('excludes exactly the type-only generated directories', () => {
    all.exclude.should.eql(TYPE_ONLY.map((d) => `dist/generated/${d}/**`));
    all.include.should.eql(['dist/**']);
    all['report-dir'].should.equal('coverage-all');
    all['temp-directory'].should.equal(`${gate['report-dir']}/tmp`); // re-reports the same `npm test` run
  });

  for (const dir of TYPE_ONLY) {
    it(`dist/generated/${dir}/ emits no runtime code (only \`export {};\`)`, () => {
      const files = readdirSync(join(ROOT, 'dist', 'generated', dir)).filter((f) => f.endsWith('.js'));
      files.length.should.be.above(0);
      for (const f of files) statements(read('dist', 'generated', dir, f)).should.eql(['export {};'], f);
    });
  }

  it('every report keeps its floors (never lowered)', () => {
    gate.exclude.should.eql(['dist/generated/**']);
    for (const cfg of [gate, all, gen]) cfg['check-coverage'].should.be.true();
    atLeast(gate, GATE_MIN, '.c8rc.json');
    atLeast(all, ALL_MIN, '.c8rc.all.json');
    atLeast(gen, { functions: GENERATED_FUNCTIONS_MIN }, '.c8rc.generated.json');
  });

  it('the generated-code report covers the generated runtime modules alone', () => {
    gen.include.should.eql(['dist/generated/**']);
    gen.exclude.should.eql(all.exclude);
    gen['temp-directory'].should.equal(all['temp-directory']);
  });

  it('the README badge reads the generated functions floor from main', () => {
    read('README.md').should.match(
      /img\.shields\.io\/badge\/dynamic\/json\?url=https%3A%2F%2Fraw\.githubusercontent\.com%2Fsportsdataverse%2Fsportsdataverse-js%2Fmain%2F\.c8rc\.generated\.json&query=%24\.functions&[^)\s]*prefix=%E2%89%A5&suffix=%25/,
    );
  });

  it('CI re-reports with .c8rc.all.json and .c8rc.generated.json after the test step and uploads the first', () => {
    const steps = parse(read('.github', 'workflows', 'ci.yml')).jobs.build.steps;
    const test = steps.findIndex((s) => s.run === 'npm test');
    const report = steps.findIndex((s) => /npm run -s coverage:all/.test(s.run ?? ''));
    test.should.be.aboveOrEqual(0);
    report.should.be.above(test);
    steps[report].shell.should.equal('bash');
    steps[report].run.should.match(/set -o pipefail/).and.match(/npm run -s coverage:generated/);
    const pkg = json('package.json');
    pkg.scripts['coverage:all'].should.equal('c8 report --config .c8rc.all.json');
    pkg.scripts['coverage:generated'].should.equal('c8 report --config .c8rc.generated.json');
    const upload = steps.findIndex((s) => /codecov\/codecov-action@/.test(s.uses ?? ''));
    upload.should.be.above(report);
    steps[upload].with.files.should.equal('coverage-all/lcov.info');
    steps[upload]['continue-on-error'].should.be.true();
  });
});
