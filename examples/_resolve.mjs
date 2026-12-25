// Module-resolution preload for the example scripts, so they run against this
// checkout with no install in examples/:
//
//   node --import ./_resolve.mjs 01_nba_scoreboard_to_table.mjs
//
// It registers a resolve hook (node:module `register`) that maps the package's
// own name to this repo's build output, so the scripts keep their
// copy-pasteable `import sdv from 'sportsdataverse'`:
//
//   sportsdataverse          → ../dist/index.js          (run `npm run build` first)
//   sportsdataverse/parsers  → ../dist/parsers/index.js
//
// Everything else the scripts import (@sportsdataverse/sdvplot, sporty and
// sdvtables, Observable Plot, jsdom, resvg) is a devDependency of this repo, so
// it resolves from ../node_modules the ordinary way after `npm ci`. The one
// exception is playwright (it brings a browser), which only
// @sportsdataverse/sdvtables/export needs: without it, a script that imports
// that module prints one `skipped:` line and exits 0, so test/examples.test.js
// skips it and tools/docs/inject-outputs.mjs keeps its committed output.

import { existsSync, readFileSync } from 'node:fs';
import { register } from 'node:module';
import { fileURLToPath } from 'node:url';
import { isMainThread } from 'node:worker_threads';

const REPO = new URL('../', import.meta.url);

const LOCAL = {
  sportsdataverse: new URL('dist/index.js', REPO),
  'sportsdataverse/parsers': new URL('dist/parsers/index.js', REPO),
};

export async function resolve(specifier, context, next) {
  if (LOCAL[specifier]) return { url: LOCAL[specifier].href, shortCircuit: true };
  return next(specifier, context);
}

if (isMainThread) {
  // --import preload: runs on the main thread before the entry script.
  if (!existsSync(LOCAL.sportsdataverse)) {
    console.error(`examples/_resolve.mjs: ${fileURLToPath(LOCAL.sportsdataverse)} is missing — run \`npm run build\` at the repo root`);
    process.exit(1);
  }
  const entry = process.argv[1];
  if (entry && /from\s+['"]@sportsdataverse\/sdvtables\/export['"]/.test(readFileSync(entry, 'utf8'))) {
    try {
      import.meta.resolve('playwright');
    } catch {
      console.log('skipped: needs playwright and its Chromium (see examples/README.md)');
      process.exit(0);
    }
  }
  register(import.meta.url);
}
