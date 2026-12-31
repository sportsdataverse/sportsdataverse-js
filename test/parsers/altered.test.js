import should from 'should';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse } from 'yaml';
import { parserFor } from '../../dist/parsers/_registry.js';
import * as parsers from '../../dist/parsers/index.js';
import { assertFrame, pyOracleReviver } from '../helpers/parity.mjs';

// Real captures changed the way sdv-py's own tests change them (test/fixtures/py/altered.yaml):
// each JS parser must return what sdv-py returned for the same bytes and the same edits
// (tools/parity/altered_oracle.py). sdv-py also warns about schema drift there; JS parsers
// have no warning channel, so only the rows are compared.

const FIX = new URL('../fixtures/', import.meta.url);
const text = (path) => {
  const buf = readFileSync(new URL(path, FIX));
  return (path.endsWith('.gz') ? gunzipSync(buf) : buf).toString('utf8');
};
const body = (path) => (/\.(csv|html)(\.gz)?$/.test(path) ? text(path) : JSON.parse(text(path)));

/** Apply one case's edits; the Python twin is `alter` in tools/parity/altered_oracle.py. */
function alter(raw, edits = []) {
  const root = [raw];
  for (const edit of edits) {
    const [[op, args]] = Object.entries(edit);
    if (op === 'replace') {
      root[0].includes(args[0]).should.be.true(`text to replace is not in the capture: ${args[0]}`);
      root[0] = root[0].replace(args[0], () => args[1]);
      continue;
    }
    const steps = [0, ...args.at];
    const last = steps.pop();
    const node = steps.reduce((n, step) => n[step], root);
    if (op === 'set') node[last] = args.value;
    else if (op === 'insert') node.splice(last, 0, args.value);
    else if (op === 'delete') Array.isArray(node) ? node.splice(last, 1) : delete node[last];
    else if (op === 'wrap') node[last] = { [args.key]: node[last] };
    else if (op === 'keep') node[last] = Object.fromEntries(args.keys.map((k) => [k, node[last][k]]));
    else if (op === 'take') root[0] = node[last];
    else if (op === 'slice') node[last] = node[last].slice(args.from ?? 0, args.to);
    else throw new Error(`unknown operation: ${op}`);
  }
  return root[0];
}

const groups = parse(readFileSync(new URL('py/altered.yaml', FIX), 'utf8'));
const oracleFile = 'py/oracle/altered.json.gz';
const oracle = existsSync(new URL(oracleFile, FIX)) ? JSON.parse(text(oracleFile), pyOracleReviver).cases : {};

/** sdv-py's `frame(out)` against a JS result; both may be a {name: table} dict. */
function compare(out, py, name) {
  if (Array.isArray(py.columns) && 'n_rows' in py) {
    out.should.be.an.Array();
    // a frame without a column holds nothing, whatever its height (sdv-py `_documented_empty` reads it as empty)
    if (py.n_rows === 0 || !py.columns.length) out.should.eql([], `${name}: sdv-py returns no rows`);
    else assertFrame(out, py, name, name);
    return;
  }
  out.should.not.be.an.Array();
  Object.keys(out).sort().should.eql(Object.keys(py).sort());
  for (const [k, frame] of Object.entries(py)) compare(out[k], frame, `${name}.${k}`);
}

describe('parsers on altered real captures equal sdv-py', () => {
  const names = [];
  for (const group of groups) {
    for (const c of group.cases) {
      const parser = c.parser ?? group.parser;
      const name = `${parser}: ${c.name}`;
      names.push(name);
      it(name, () => {
        const py = oracle[name];
        should.exist(py, 'no oracle: run tools/parity/altered_oracle.py');
        const twin = c.js_parser ?? group.js_parser ?? parser;
        const fn = parserFor(twin) ?? parsers[twin];
        compare(fn(alter(body(c.capture), c.edits), ...(c.js ?? [])), py.out, name);
      });
    }
  }

  it('the oracle holds exactly the listed cases', () => {
    Object.keys(oracle).sort().should.eql(names.sort());
  });
});
