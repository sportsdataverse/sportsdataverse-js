import 'should';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Every examples/NN_*.mjs runs OFFLINE (examples/_offline.mjs routes each request
// to a committed fixture; an unrouted URL throws) and must exit 0 having printed
// at least one table. The `--import ./_resolve.mjs` preload resolves the package
// to this worktree's dist/ (built by `pretest`), so no `npm install` in
// examples/ is needed. The 9x_* scripts take
// @sportsdataverse/{sdvplot,sporty,sdvtables} from this repo's devDependencies. Their
// DATA comes from the fixtures too; the logos and headshot some of them put on a PNG are
// third-party artwork, deliberately not committed, so sdvplot downloads them or, without
// a network, leaves them out with a warning: the result here is the same either way. Only
// 96 may skip: its PNG needs playwright, which is not installed by `npm ci`.

const __dirname = dirname(fileURLToPath(import.meta.url));
const EXAMPLES = join(__dirname, '..', 'examples');

const scripts = readdirSync(EXAMPLES).filter((f) => /^\d\d_.*\.mjs$/.test(f)).sort();

describe('examples/ run offline against committed fixtures', function () {
  this.timeout(60_000);

  it('has at least 12 numbered scripts', () => {
    scripts.length.should.be.aboveOrEqual(12);
  });

  for (const script of scripts) {
    it(`${script} exits 0 and prints a table`, function () {
      const res = spawnSync(process.execPath, ['--import', './_resolve.mjs', script], {
        cwd: EXAMPLES,
        encoding: 'utf8',
        env: { ...process.env, SDV_LIVE: '' },
        timeout: 55_000,
      });
      res.status.should.equal(0, `${script}\n--- stdout ---\n${res.stdout}\n--- stderr ---\n${res.stderr}`);
      if (res.stdout.startsWith('skipped:')) {
        script.should.startWith('96_', `only the playwright example may skip itself:\n${res.stdout}`);
        return this.skip();
      }
      res.stdout.should.match(/^\| .+ \|$/m, `${script} printed no table:\n${res.stdout}`);
      res.stdout.should.not.match(/SDV_LIVE=1/);
    });
  }
});
