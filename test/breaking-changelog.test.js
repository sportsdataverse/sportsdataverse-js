import 'should';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadBreaking } from '../tools/codegen/breaking.mjs';

// tools/codegen/breaking.yaml <-> CHANGELOG.md: every entry's `changelog_anchor` must resolve to a heading
// under the `## <version>` section equal to the entry's `version` (`Unreleased` -> `## Unreleased`), so a
// release that renames `## Unreleased` fails here until breaking.yaml follows.

const root = fileURLToPath(new URL('..', import.meta.url));
const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8').replace(/\r\n/g, '\n');

// github-slugger: lowercase, drop everything but letters, digits, `_`, `-` and spaces, spaces -> `-`
const slug = (h) => h.toLowerCase().replace(/[^\p{L}\p{N}_\- ]/gu, '').replace(/ /g, '-');

/** version -> Set of heading slugs under its `## <version>` section */
function anchorsByVersion() {
  const out = new Map();
  let version = null;
  let fence = false;
  for (const line of changelog.split('\n')) {
    if (line.startsWith('```')) fence = !fence;
    if (fence) continue;
    const h2 = /^## (\S+)/.exec(line);
    if (h2) {
      version = h2[1];
      out.set(version, out.get(version) ?? new Set());
      continue;
    }
    const h = /^#{3,6} (.+)$/.exec(line);
    if (h && version) out.get(version).add(slug(h[1].trim()));
  }
  return out;
}

describe('breaking.yaml vs CHANGELOG.md', () => {
  const entries = loadBreaking(join(root, 'tools', 'codegen'));
  const anchors = anchorsByVersion();

  it('every entry resolves under the CHANGELOG heading that names its version', () => {
    entries.length.should.be.above(20);
    const bad = entries.filter((e) => !anchors.get(String(e.version))?.has(e.changelog_anchor));
    bad.map((e) => `${e.version}: ${e.changelog_anchor}`).should.eql([]);
  });

  it('the slugger drops punctuation like the docs site does', () => {
    slug('`espn_<league>_teams_core` parsed: the team URL column is `$ref`, not `team_$ref`').should.equal(
      'espn_league_teams_core-parsed-the-team-url-column-is-ref-not-team_ref'
    );
  });
});
