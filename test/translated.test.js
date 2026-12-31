/**
 * The families translated from sportsdataverse-py (tools/transpile/) against sportsdataverse-py itself.
 *
 * Each record of test/fixtures/py/translated/<family>.json.gz (tools/parity/translated/oracle.py) is one Python
 * call: its arguments, the requests it sent with the saved real answers it was given, the body it returned, the
 * table its parser made, and what it did with one answer broken (an error status, an empty body, a page, a dead
 * connection). The JavaScript function gets the same answers and must send the same requests, in the same order,
 * and give the same body, the same table and the same error.
 */
import 'should';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { parse as parseYaml } from 'yaml';
import sdv, { FLAT_WRAPPERS, configure, resetConfig } from '../dist/index.js';
import { PY_FAMILIES, PY_NAMESPACES } from '../dist/generated/py_families.js';
import { _timer } from '../dist/core/request.js';
import { drive, resetWaits } from '../dist/py/http.js';
import { DataFrame } from '../dist/py/polars.js';
import { WRITTEN_FLAT } from '../dist/generated/flat/index.js';
import * as $ from '../dist/py/rt.js';
import { captureWarnings } from './helpers/warnings.mjs';

const DIR = new URL('./fixtures/py/translated/', import.meta.url);
const TOKEN = /\/identity\/v3\/token/; // api.nfl.com's: nflAuth fetches it here, the runtime in Python
/** The records of a family. A competition family writes a long body its records share once, under `kept`. */
function records(family) {
  const data = JSON.parse(gunzipSync(readFileSync(new URL(`${family}.json.gz`, DIR))));
  if (Array.isArray(data)) return data;
  const whole = (v) => (Number.isInteger(v?.__at__) ? data.kept[v.__at__] : v);
  for (const r of data.records) {
    for (const o of [r, ...r.altered.map((a) => a.out)]) if ('raw' in o) o.raw = whole(o.raw);
    for (const x of r.log) x.res.body = whole(x.res.body);
  }
  return data.records;
}
const families = Object.keys(PY_FAMILIES).filter((f) => !process.env.SDV_TRANSLATED || process.env.SDV_TRANSLATED.split(',').includes(f));

const decoded = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const pairs = (q) => [...new URLSearchParams(q ?? '')].map(([k, v]) => `${k}=${v}`);
/** A request as one line of text: method, URL, query in order, body. */
const line = (method, url, query, body) => {
  const [path, own] = url.split('?');
  return JSON.stringify([method, decoded(path), [...pairs(own), ...query], body ?? '']);
};
const asked = (x) => line(x.method, x.url, [], x.body);

/** A transport that gives each request the answer Python got for it. */
function standIn(answers) {
  const sent = [];
  const turns = new Map();
  const transport = async (r) => {
    if (TOKEN.test(r.url)) return { status: 200, headers: {}, url: r.url, data: { accessToken: 't', refreshToken: 'r', expiresIn: 4102444800 } };
    const query = Object.entries(r.query ?? {}).flatMap(([k, v]) => [v].flat().map((x) => `${k}=${x}`));
    const body = r.body === undefined || typeof r.body === 'string' ? r.body : Buffer.from(r.body).toString('latin1');
    const key = line(r.method, r.url, query, body);
    sent.push({ key, headers: Object.fromEntries(Object.entries(r.headers ?? {}).map(([k, v]) => [k.toLowerCase(), String(v)])) });
    const mine = answers.filter((a) => a.key === key);
    if (!mine.length) throw new Error(`Python never sent ${key}`);
    const turn = turns.get(key) ?? 0;
    turns.set(key, turn + 1);
    const { res } = mine[Math.min(turn, mine.length - 1)];
    if (res.status === -1) throw new Error('dead');
    const data = Buffer.from(res.body, 'latin1');
    return { status: res.status, headers: { ...(res.ctype && { 'content-type': res.ctype }), ...(res.location && { location: res.location }) }, url: r.url, data: data.buffer.slice(data.byteOffset, data.byteOffset + data.length) };
  };
  return { transport, sent };
}
async function call(family, record, answers) {
  const { calls } = await PY_FAMILIES[family]();
  $.resetKept();
  resetWaits();
  const { transport, sent } = standIn(answers);
  configure({ transport: { [family]: transport, nfl_api: transport } });
  try {
    return { sent, got: await drive(family, () => $.callf(calls[record.fn], [], $.kw($.kwargs($.json.loads(JSON.stringify(record.args)))))) };
  } catch (error) {
    return { sent, error };
  }
}

const camel = (s) => s.replace(/_+([a-z0-9])/g, (_, c) => c.toUpperCase());
/** The same call through the function this package exports, its arguments named as JavaScript names them. */
async function publicCall(family, record, answers, more) {
  $.resetKept();
  resetWaits();
  const { transport } = standIn(answers);
  configure({ transport: { [family]: transport, nfl_api: transport } });
  const f = WRITTEN_FLAT[family][camel(record.fn)];
  return f({ ...Object.fromEntries(Object.entries(record.args).map(([k, v]) => [camel(k), v])), ...more });
}
/** Where the rows a caller gets differ from the recorded table (its values are held by differsTable). */
function differsRows(rows, want, at = 'rows: ') {
  if (want.frames) {
    for (const [name, f] of Object.entries(want.frames)) {
      const d = differsRows(rows[name], f, `${name}: `);
      if (d) return d;
    }
    return '';
  }
  if (rows?.length !== want.n) return `${at}${rows?.length} not ${want.n}`;
  // sorted: a JavaScript object lists keys that are whole numbers ("1", "2") first
  return !want.n || JSON.stringify(Object.keys(rows[0]).sort()) === JSON.stringify([...want.columns].sort()) ? '' : `${at}columns ${Object.keys(rows[0])}`;
}

/** A nested value Python printed as JSON: a whole float has `.0` there and none here. */
const sameJson = (a, b) => {
  try {
    return typeof a === 'string' && /^[[{]/.test(a) && JSON.stringify(JSON.parse(a)) === JSON.stringify(JSON.parse(b));
  } catch {
    return false;
  }
};
/** Where a JavaScript value differs from the recorded Python one; '' when it does not. */
function differs(a, b, at = '') {
  if (a === undefined) a = null;
  const no = () => `${at || 'value'}: ${$.repr(a).slice(0, 120)} not ${JSON.stringify(b).slice(0, 120)}`;
  if (typeof b === 'string') return a === b || sameJson(a, b) ? '' : no();
  if (b === null || a === null) return a === b ? '' : no();
  if (Array.isArray(b)) {
    if (!(Array.isArray(a) || typeof a.__len__ === 'function') || $.len(a) !== b.length) return no();
    for (let i = 0; i < b.length; i++) {
      const d = differs($.get(a, i), b[i], `${at}[${i}]`);
      if (d) return d;
    }
    return '';
  }
  if (typeof b === 'object') {
    if ('__s__' in b) return $.str(a) === b.__s__ ? '' : no();
    if ('__f__' in b) return $.str(a) === b.__f__ ? '' : no();
    if ('__t__' in b) return differs(a, b.__t__, at);
    if (!$.isDict(a)) return no();
    const items = b.__d__ ?? Object.entries(b);
    if ($.len(a) !== items.length) return `${at}: keys ${$.list(a).slice(0, 8)} not ${items.map(([k]) => k).slice(0, 8)}`;
    for (const [k, v] of items) {
      if (!$.in_(k, a)) return `${at}.${k} is missing`;
      const d = differs($.get(a, k), v, `${at}.${k}`);
      if (d) return d;
    }
    return '';
  }
  return (typeof a === 'bigint' ? Number(a) : a) === b ? '' : no();
}
function differsTable(out, want, at = '') {
  if (want.frames) {
    if (!$.isDict(out)) return `${at}not a set of tables`;
    for (const [name, f] of Object.entries(want.frames)) {
      const d = $.in_(name, out) ? differsTable($.get(out, name), f, `${name}: `) : `table ${name} is missing`;
      if (d) return d;
    }
    return $.len(out) === Object.keys(want.frames).length ? '' : 'more tables than Python';
  }
  if (!(out instanceof DataFrame)) return `${at}not a table`;
  if (out.height !== want.n) return `${at}${out.height} rows, not ${want.n}`;
  if (!want.n) return ''; // rows are what this package returns: an empty table's columns do not reach it
  if (JSON.stringify(out.columns) !== JSON.stringify(want.columns)) return `${at}columns ${out.columns} not ${want.columns}`;
  const rows = out.rows();
  for (let i = 0; i < want.rows.length; i++)
    for (let j = 0; j < want.columns.length; j++) {
      const d = differs(rows[i][j], want.rows[i][j], `${at}row ${i} ${want.columns[j]}`);
      if (d) return d;
    }
  return '';
}

// Headers a transport adds or this package sets for every family.
const OWN_HEADERS = /^(user-agent|accept-encoding|connection|content-length|cookie|host|authorization)$/i;
function differsRequests(sent, log) {
  for (let i = 0; i < Math.max(sent.length, log.length); i++) {
    if (sent[i]?.key !== (log[i] && asked(log[i]))) return `request ${i + 1}: ${sent[i]?.key} not ${log[i] && asked(log[i])}`;
    for (const [k, v] of Object.entries(log[i].headers)) {
      if (OWN_HEADERS.test(k) || (/^accept$/i.test(k) && v === '*/*')) continue;
      if (sent[i].headers[k.toLowerCase()] !== v) return `request ${i + 1} header ${k}: ${sent[i].headers[k.toLowerCase()]} not ${v}`;
    }
  }
  return '';
}
/** Python names a 404 with its full URL and a hint; this package never puts a query in a message. */
const WORDED_APART = /No data found/;
function differsError({ error, got }, out) {
  if (!out.error) return error ? `threw ${$.typeName(error)}: ${$.str(error)}; Python answered` : differs(got, out.raw);
  if (!error) return `answered; Python raised ${out.error}: ${out.msg}`;
  if ($.typeName(error) !== out.error) return `${$.typeName(error)}: ${$.str(error)} not ${out.error}: ${out.msg}`;
  return $.str(error) === out.msg || WORDED_APART.test(out.msg) ? '' : `message "${$.str(error)}" not "${out.msg}"`;
}

describe('families translated from sportsdataverse-py', () => {
  const sleep = _timer.sleep;
  before(() => (_timer.sleep = async () => {}));
  after(() => {
    _timer.sleep = sleep;
    resetConfig();
  });

  for (const family of families) {
    it(`${family}: sends Python's requests and gives its answers`, async function () {
      this.timeout(120000);
      const { parsers } = await PY_FAMILIES[family]();
      const wrong = [];
      let raws = 0;
      await captureWarnings(async () => {
        for (const r of records(family)) {
          const log = r.log.filter((x) => !TOKEN.test(x.url));
          const answers = log.map((x) => ({ key: asked(x), res: x.res }));
          const run = await call(family, r, answers);
          let d = run.error ? `threw ${$.typeName(run.error)}: ${$.str(run.error)}` : differsRequests(run.sent, log) || differs(run.got, r.raw);
          if (!d) d = differsTable($.callf(parsers[r.parser], [run.got]), r.parsed, 'parsed: ');
          if (!d && !raws++) d = differs(await publicCall(family, r, answers), r.raw, 'public: ');
          if (!d) d = differsRows(await publicCall(family, r, answers, { parsed: true }), r.parsed);
          if (d) wrong.push(`${r.fn}: ${d}`);
          for (const a of r.altered) {
            const [method, url, body] = a.key;
            if (TOKEN.test(url)) continue;
            const key = line(method, url, [], body);
            const e = differsError(await call(family, r, [...answers.filter((x) => x.key !== key), { key, res: a.res }]), a.out);
            if (e) wrong.push(`${r.fn} [${a.res.status} ${a.res.body.slice(0, 20)}]: ${e}`);
          }
        }
      });
      wrong.should.eql([], wrong.slice(0, 5).join('\n'));
    });
  }

  it('gives rows and named tables through the public function', async () => {
    const r = records('afl').find((x) => x.fn === 'afl_matches');
    configure({ transport: { afl: standIn(r.log.map((x) => ({ key: asked(x), res: x.res }))).transport } });
    const rows = await sdv[PY_NAMESPACES.afl].aflMatches({ ...r.args, parsed: true });
    rows.should.have.length(r.parsed.n);
    Object.keys(rows[0]).should.eql(r.parsed.columns);
    (typeof rows[0].match_id).should.equal('string');
    await sdv[PY_NAMESPACES.afl].aflMatches({}).should.be.rejectedWith(/missing required parameter 'comp_season_id'/);
  });

  it('every function has a record, or a reason it has none', () => {
    const none = parseYaml(readFileSync(new URL('./no-record.yaml', DIR), 'utf8'));
    const have = new Set(readdirSync(DIR).filter((f) => f.endsWith('.gz')).flatMap((f) => records(f.replace('.json.gz', '')).map((r) => r.fn)));
    const all = FLAT_WRAPPERS.filter((w) => w.api in PY_FAMILIES).map((w) => w.publicName ?? `${w.api}_${w.short}`);
    all.filter((n) => !have.has(n)).sort().should.eql(Object.keys(none).sort());
  }).timeout(60000);
});
