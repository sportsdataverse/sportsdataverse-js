import 'should';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

// .c8rc.all.json (the Codecov report) counts the generated runtime modules and leaves out only the
// generated directories whose emit is type-only. These tests keep that exclusion honest: a runtime
// statement added to one of those modules would otherwise drop out of Codecov unseen.
const all = JSON.parse(readFileSync('.c8rc.all.json', 'utf8'));
const gate = JSON.parse(readFileSync('.c8rc.json', 'utf8'));
const gen = JSON.parse(readFileSync('.c8rc.generated.json', 'utf8'));
// the generated-code functions floor when it landed (31.78% measured: 1818 of 5720 functions); only ever raised
const GENERATED_FUNCTIONS_BASELINE = 31;
const TYPE_ONLY = ['rows', 'loader_rows', 'params'];

// what a compiled module holds once comments, the source-map pragma and blank lines are gone
const statements = (js) =>
  js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//'));

describe('coverage config: the Codecov report counts generated code', () => {
  it('excludes exactly the type-only generated directories', () => {
    all.exclude.should.eql(TYPE_ONLY.map((d) => `dist/generated/${d}/**`));
    all.include.should.eql(['dist/**']);
    all['report-dir'].should.equal('coverage-all');
    all['temp-directory'].should.equal(`${gate['report-dir']}/tmp`); // re-reports the same `npm test` run
  });

  for (const dir of TYPE_ONLY) {
    it(`dist/generated/${dir}/ emits no runtime code (only \`export {};\`)`, () => {
      const files = readdirSync(join('dist', 'generated', dir)).filter((f) => f.endsWith('.js'));
      files.length.should.be.above(0);
      for (const f of files) {
        statements(readFileSync(join('dist', 'generated', dir, f), 'utf8')).should.eql(['export {};'], f);
      }
    });
  }

  it('the hand-written gate is unchanged and the Codecov report keeps a floor', () => {
    gate.exclude.should.eql(['dist/generated/**']);
    [gate.lines, gate.functions, gate.branches].should.eql([94, 95, 84]);
    all['check-coverage'].should.be.true();
    all.functions.should.be.a.Number().and.be.above(0);
  });

  it('the generated-code report covers the generated runtime modules alone and gates their functions', () => {
    gen.include.should.eql(['dist/generated/**']);
    gen.exclude.should.eql(all.exclude);
    gen['temp-directory'].should.equal(all['temp-directory']);
    gen['check-coverage'].should.be.true();
    gen.functions.should.be.a.Number().and.be.aboveOrEqual(GENERATED_FUNCTIONS_BASELINE);
  });

  it('the README badge reads the generated functions floor from main', () => {
    const readme = readFileSync('README.md', 'utf8');
    readme.should.match(/img\.shields\.io\/badge\/dynamic\/json\?url=[^)\s]*%2Fmain%2F\.c8rc\.generated\.json&query=%24\.functions/);
  });

  it('CI re-reports with .c8rc.all.json and .c8rc.generated.json after the test step and uploads the first', () => {
    const steps = parse(readFileSync('.github/workflows/ci.yml', 'utf8')).jobs.build.steps;
    const test = steps.findIndex((s) => s.run === 'npm test');
    const report = steps.findIndex((s) => /npm run -s coverage:all/.test(s.run ?? ''));
    report.should.be.above(test);
    steps[report].shell.should.equal('bash');
    steps[report].run.should.match(/set -o pipefail/).and.match(/npm run -s coverage:generated/);
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    pkg.scripts['coverage:all'].should.equal('c8 report --config .c8rc.all.json');
    pkg.scripts['coverage:generated'].should.equal('c8 report --config .c8rc.generated.json');
    const upload = steps.find((s) => /codecov\/codecov-action@/.test(s.uses ?? ''));
    upload.with.files.should.equal('coverage-all/lcov.info');
  });
});
