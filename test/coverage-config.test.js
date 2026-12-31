import should from 'should';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

// .c8rc.all.json (the Codecov report) counts the generated runtime modules and leaves out only the
// generated modules whose emit is type-only; .c8rc.generated.json reports the generated runtime modules
// alone and gates their function coverage. These tests keep both honest: a runtime statement added to an
// excluded module would drop out of Codecov unseen, and a counted type-only module (loaded: 100% for free;
// not loaded: every line missed) would skew it.
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (...p) => readFileSync(join(ROOT, ...p), 'utf8');
const json = (f) => JSON.parse(read(f));
const all = json('.c8rc.all.json');
const gen = json('.c8rc.generated.json');
const gate = json('.c8rc.json');
const translated = json('.c8rc.translated.json');
const TYPE_ONLY = [
  'dist/generated/rows/**',
  'dist/generated/loader_rows/**',
  'dist/generated/params/**',
  'dist/generated/namespaces.*',
];
// The code translated from sportsdataverse-py is reported apart: its branches are Python's, and the recorded
// responses do not reach them all, so it has floors of its own instead of lowering the others'.
const TRANSLATED = 'dist/generated/py/**';
// floors when each report landed; they are only ever raised
const GATE_MIN = { lines: 94, functions: 95, branches: 84 }; // hand-written (.c8rc.json)
const ALL_MIN = { lines: 99 }; // Codecov, 99.74% measured: a tripwire for a counted type-only module
const GENERATED_MIN = { lines: 99, functions: 99 }; // functions 100%: 5720 of 5720 (88.56% before every flat wrapper was called, 31.78% before every ESPN wrapper)
const TRANSLATED_MIN = { lines: 88, functions: 97, branches: 72 };

// a c8 exclude glob as a RegExp over a repo-relative posix path (`**` any depth, `*` within a segment)
const globRe = (g) =>
  new RegExp(`^${g.split('**').map((part) => part.split('*').map((s) => s.replaceAll('.', '[.]')).join('[^/]*')).join('.*')}$`);
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const generatedJs = walk(join(ROOT, 'dist', 'generated'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => relative(ROOT, f).split(sep).join('/'));

// what a compiled module holds once comments, the source-map pragma and blank lines are gone
const statements = (js) =>
  js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('//'));
const isTypeOnly = (js) => {
  const s = statements(js);
  return s.length === 1 && s[0] === 'export {};';
};

const atLeast = (cfg, min, name) => {
  for (const [k, v] of Object.entries(min)) cfg[k].should.be.a.Number().and.be.aboveOrEqual(v, `${name}: ${k}`);
};

describe('coverage config: the Codecov report counts generated code', () => {
  it('excludes exactly the type-only generated modules', () => {
    all.exclude.should.eql([...TYPE_ONLY, TRANSLATED]);
    all.include.should.eql(['dist/**']);
    all.reporter.should.containEql('lcov'); // the file Codecov gets
    all['report-dir'].should.equal('coverage-all');
    all['temp-directory'].should.equal(`${gate['report-dir']}/tmp`); // re-reports the same `npm test` run
  });

  it('the excluded modules are exactly the generated modules that emit no runtime code', () => {
    // scanned, not listed: a new type-only module, or a runtime statement in an excluded one, fails here
    const typeOnly = generatedJs.filter((f) => isTypeOnly(read(f))).sort();
    const excluded = generatedJs.filter((f) => TYPE_ONLY.some((g) => globRe(g).test(f))).sort();
    typeOnly.length.should.be.above(0);
    excluded.should.eql(typeOnly);
    for (const g of TYPE_ONLY) generatedJs.some((f) => globRe(g).test(f)).should.be.true(g); // no stale glob
  });

  it('every report keeps its floors (never lowered)', () => {
    gate.exclude.should.eql(['dist/generated/**']);
    for (const cfg of [gate, all, gen, translated]) cfg['check-coverage'].should.be.true();
    atLeast(gate, GATE_MIN, '.c8rc.json');
    atLeast(all, ALL_MIN, '.c8rc.all.json');
    atLeast(gen, GENERATED_MIN, '.c8rc.generated.json');
    atLeast(translated, TRANSLATED_MIN, '.c8rc.translated.json');
  });

  it('the generated-code report covers the generated runtime modules alone', () => {
    gen.include.should.eql(['dist/generated/**']);
    gen.exclude.should.eql(all.exclude);
    gen['temp-directory'].should.equal(all['temp-directory']);
  });

  it('the translated modules, left out of those two, are all in a report of their own that Codecov also gets', () => {
    translated.include.should.eql([TRANSLATED]);
    should.not.exist(translated.exclude);
    translated.all.should.be.true(); // a module no test loads counts as uncovered
    translated.reporter.should.containEql('lcov');
    translated['temp-directory'].should.equal(all['temp-directory']);
  });

  it('the README badge reads the generated functions floor from main', () => {
    read('README.md').should.match(
      /img\.shields\.io\/badge\/dynamic\/json\?url=https%3A%2F%2Fraw\.githubusercontent\.com%2Fsportsdataverse%2Fsportsdataverse-js%2Fmain%2F\.c8rc\.generated\.json&query=%24\.functions&[^)\s]*prefix=%E2%89%A5&suffix=%25/,
    );
  });

  it('CI re-reports with every config after the test step, enforcing, and uploads the Codecov report', () => {
    const steps = parse(read('.github', 'workflows', 'ci.yml')).jobs.build.steps;
    const test = steps.findIndex((s) => s.run === 'npm test');
    const report = steps.findIndex((s) => /npm run -s coverage:all/.test(s.run ?? ''));
    test.should.be.aboveOrEqual(0);
    report.should.be.above(test);
    const step = steps[report];
    step.shell.should.equal('bash'); // -eo pipefail: a failed threshold fails the step through `| tee`
    should.not.exist(step['continue-on-error']);
    should.not.exist(step.if);
    step.run.should.not.match(/\|\|/);
    step.run
      .split(/\r?\n/)
      .filter((l) => /\bnpm\b/.test(l))
      .should.eql([
        'npm run -s coverage:all 2>&1 | tee -a "$GITHUB_STEP_SUMMARY"',
        'npm run -s coverage:generated 2>&1 | tee -a "$GITHUB_STEP_SUMMARY"',
        'npm run -s coverage:translated 2>&1 | tee -a "$GITHUB_STEP_SUMMARY"',
      ]);
    const pkg = json('package.json');
    pkg.scripts['coverage:all'].should.equal('c8 report --config .c8rc.all.json');
    pkg.scripts['coverage:generated'].should.equal('c8 report --config .c8rc.generated.json');
    pkg.scripts['coverage:translated'].should.equal('c8 report --config .c8rc.translated.json');
    const upload = steps.findIndex((s) => /codecov\/codecov-action@/.test(s.uses ?? ''));
    upload.should.be.above(report);
    steps[upload].with.files.should.equal('coverage-all/lcov.info,coverage-translated/lcov.info');
    steps[upload]['continue-on-error'].should.be.true();
  });
});
