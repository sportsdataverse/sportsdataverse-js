import should from 'should';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { parse } from 'yaml';
import { ESPN_ENDPOINT_PARSERS, ESPN_SPORT_PARSER_OVERRIDES, SECTIONED_ENDPOINTS, parserForEndpoint } from '../dist/parsers/espn.js';
import { WRAPPERS } from '../dist/generated/wrappers.js';

// Drift guard: tools/codegen/endpoints/espn_parser_map.yaml is committed metadata
// the codegen reads to render the shared "ESPN parsed returns" doc page (each
// endpoint -> its parser -> that parser's schema). Its source of truth is the
// runtime ESPN_ENDPOINT_PARSERS registry, filtered to the actual ESPN wrapper
// short names (WRAPPERS). This test fails if the committed map drifts from the
// registry — regenerate it if a parser/endpoint is added or removed.
const here = dirname(fileURLToPath(import.meta.url));
const mapFile = join(here, '..', 'tools', 'codegen', 'endpoints', 'espn_parser_map.yaml');

describe('codegen: espn_parser_map.yaml matches the runtime registry', () => {
  const map = parse(readFileSync(mapFile, 'utf8'))?.endpoints || {};
  const wrapShorts = new Set(WRAPPERS.map((w) => w.short));

  it('keys are exactly the wrapper shorts that have a registered parser', () => {
    const expected = [...wrapShorts].filter((s) => ESPN_ENDPOINT_PARSERS[s]).sort();
    Object.keys(map).sort().should.eql(expected);
  });

  it('every value is the registered parser fn name for that short', () => {
    for (const [short, fnName] of Object.entries(map)) {
      should(ESPN_ENDPOINT_PARSERS[short]).be.a.Function();
      ESPN_ENDPOINT_PARSERS[short].name.should.equal(fnName);
    }
  });

  it('dispatchers (codegen) == the runtime SECTIONED_ENDPOINTS (one sectioned-endpoint list)', () => {
    const doc = parse(readFileSync(mapFile, 'utf8'));
    const dispatchers = new Set(doc.dispatchers);
    // the shorts the codegen documents a `section` for ...
    const codegen = Object.entries(map).filter(([, fn]) => dispatchers.has(fn)).map(([s]) => s).sort();
    codegen.should.eql([...SECTIONED_ENDPOINTS].sort());
    codegen.should.eql(['cdn_boxscore', 'cdn_playbyplay', 'summary']);
    // ... and the dispatcher names are exactly the runtime parsers behind them
    [...new Set([...SECTIONED_ENDPOINTS].map((s) => ESPN_ENDPOINT_PARSERS[s].name))].sort().should.eql([...dispatchers].sort());
  });

  it('sport_overrides (codegen) == the runtime ESPN_SPORT_PARSER_OVERRIDES, and win on their sport', () => {
    const doc = parse(readFileSync(mapFile, 'utf8')).sport_overrides;
    const runtime = Object.fromEntries(
      Object.entries(ESPN_SPORT_PARSER_OVERRIDES).map(([sport, m]) => [sport, Object.fromEntries(Object.entries(m).map(([s, fn]) => [s, fn.name]))])
    );
    runtime.should.eql(doc);
    parserForEndpoint('scoreboard', 'golf').name.should.equal('parse_leaderboard');
    parserForEndpoint('scoreboard', 'basketball').should.equal(ESPN_ENDPOINT_PARSERS.scoreboard);
    parserForEndpoint('scoreboard').should.equal(ESPN_ENDPOINT_PARSERS.scoreboard);
  });

  it("every per-sport parser has a column table on its sport's reference pages, as the parsed-returns page says", () => {
    for (const [sport, parsers] of Object.entries(ESPN_SPORT_PARSER_OVERRIDES)) {
      const dir = join(here, '..', 'docs', 'docs', sport, 'reference');
      const pages = readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => readFileSync(join(dir, f), 'utf8').replace(/\r\n/g, '\n')).join('\n');
      for (const [short, fn] of Object.entries(parsers)) {
        pages.should.match(new RegExp(`via \`${fn.name}\`\\):\\n\\n\\| col_name \\|`), `${sport} ${short}`);
      }
    }
  });

  it('every ESPN wrapper short has a parser (ENDPOINT_PARSERS coverage invariant)', () => {
    const missing = [...wrapShorts].filter((s) => !ESPN_ENDPOINT_PARSERS[s]);
    missing.should.eql([]);
  });
});
