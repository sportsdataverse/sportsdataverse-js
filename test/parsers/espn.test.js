import should from 'should';
import fs from 'fs';
import { gunzipSync } from 'zlib';
import { parse as parseYaml } from 'yaml';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  parse_scoreboard,
  parse_teams,
  parse_standings,
  parse_leaders,
  parse_team_roster,
  parse_news,
  parse_injuries,
  parse_event_plays,
  parse_items,
  parse_single_entity,
  parse_summary,
  parse_summary_boxscore_player,
  parse_summary_plays,
  parse_rankings,
  SUMMARY_SECTION_PARSERS,
  ESPN_ENDPOINT_PARSERS,
  parserForEndpoint,
} from '../../dist/parsers/espn.js';

// Offline unit tests for the ESPN cross-league parser layer (a faithful port of
// sportsdataverse/_common_espn_parsers.py). Real ESPN captures (copied from the
// sdv-py espn fixtures dir) exercise the dedicated parsers; small inline
// payloads cover the two generics + the parsers whose fixture is degenerate.
// Assertions are payload-agnostic (row counts / key presence), mirroring sdv-py
// tests/test_espn_universal_parsers.py.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIX = path.join(__dirname, '..', 'fixtures', 'espn');
const load = (stem) => JSON.parse(fs.readFileSync(path.join(FIX, `${stem}.json`), 'utf8'));

describe('parsers/espn: generics (parse_items, parse_single_entity)', () => {
  it('parse_items walks the items key ($ref-only rows yield a $ref column)', () => {
    const rows = parse_items({ items: [{ $ref: 'https://x/1' }, { $ref: 'https://x/2' }] });
    rows.length.should.equal(2);
    rows[0].should.have.property('$ref', 'https://x/1');
  });

  it('parse_items falls back to the entries key (athlete_statisticslog shape)', () => {
    const rows = parse_items({ entries: [{ id: '1', value: 10 }, { id: '2', value: 20 }] });
    rows.length.should.equal(2);
    rows[0].should.have.property('value', 10);
  });

  it('parse_items returns [] when no known list key resolves', () => {
    parse_items({ foo: [1, 2] }).should.eql([]);
    parse_items({}).should.eql([]);
    parse_items(null).should.eql([]);
  });

  it('parse_single_entity flattens one dict to a single row (nested -> _ cols)', () => {
    const rows = parse_single_entity({ id: '5', venue: { fullName: 'Arena', address: { city: 'Boston' } } });
    rows.length.should.equal(1);
    rows[0].should.have.property('id', '5');
    rows[0].should.have.property('venue_full_name', 'Arena');
    rows[0].should.have.property('venue_address_city', 'Boston');
  });

  it('parse_single_entity returns [] for empty / non-dict input', () => {
    parse_single_entity({}).should.eql([]);
    parse_single_entity(null).should.eql([]);
    parse_single_entity([1, 2]).should.eql([]);
  });
});

describe('parsers/espn: parse_summary dispatcher', () => {
  const summary = load('summary_nba');

  it('returns an object with all 21 section keys when section omitted', () => {
    const out = parse_summary(summary);
    Object.keys(out).sort().should.eql(Object.keys(SUMMARY_SECTION_PARSERS).sort());
    Object.keys(out).length.should.equal(21);
    // every value is an array (a tidy frame)
    for (const v of Object.values(out)) Array.isArray(v).should.be.true();
  });

  it('returns rows[] for a known section', () => {
    const plays = parse_summary(summary, 'plays');
    Array.isArray(plays).should.be.true();
    plays.length.should.be.above(0);
  });

  it('throws for an unknown section', () => {
    (() => parse_summary(summary, 'not_a_section')).should.throw(/Unknown summary section/);
  });
});

describe('parsers/espn: dedicated parsers (real fixtures)', () => {
  it('parse_scoreboard -> one row per event', () => {
    const rows = parse_scoreboard(load('scoreboard_nba'));
    rows.length.should.be.above(0);
    rows[0].should.have.property('game_id');
    rows[0].should.have.property('home_abbreviation');
    rows[0].should.have.property('away_abbreviation');
  });

  it('parse_team_roster (flat shape) -> one row per athlete', () => {
    const rows = parse_team_roster(load('team_roster_nba'));
    rows.length.should.be.above(0);
    rows[0].should.have.property('id');
    rows[0].should.have.property('display_name');
  });

  it('parse_team_roster (grouped shape) -> tags position_group', () => {
    const rows = parse_team_roster(load('team_roster_mlb'));
    rows.length.should.be.above(0);
    rows[0].should.have.property('position_group');
  });

  it('parse_standings -> one row per team, stats pivoted to columns', () => {
    const rows = parse_standings(load('standings_nba'));
    rows.length.should.be.above(0);
    rows[0].should.have.property('team_abbreviation');
    rows[0].should.have.property('group_name');
    rows[0].should.have.property('wins');
    rows[0].should.have.property('losses');
  });

  it('parse_news -> one row per article', () => {
    const rows = parse_news(load('news_nba'));
    rows.length.should.be.above(0);
    rows[0].should.have.property('headline');
    rows[0].should.have.property('type');
  });

  it('parse_injuries -> one row per team', () => {
    const rows = parse_injuries(load('injuries_nba'));
    rows.length.should.be.above(0);
    rows[0].should.have.property('id');
    rows[0].should.have.property('display_name');
    rows[0].should.have.property('injuries');
  });

  it('parse_summary_boxscore_player -> one row per (team x athlete)', () => {
    const rows = parse_summary_boxscore_player(load('summary_nba'));
    rows.length.should.be.above(0);
    rows[0].should.have.property('team_id');
    rows[0].should.have.property('athlete_id');
  });

  it('parse_summary_boxscore_player skips an empty keys / names list, as sdv-py does', () => {
    const row = (block) =>
      parse_summary_boxscore_player({ boxscore: { players: [{ team: { id: '9' }, statistics: [{ ...block, athletes: [{ athlete: { id: '1' }, stats: ['7'] }] }] }] } })[0];
    row({ keys: ['x'], names: ['a'] }).should.have.property('x', '7');
    row({ keys: [], names: ['a'] }).should.have.property('a', '7');
    row({ keys: [], names: [], labels: ['K'], descriptions: ['Kicks'] }).should.have.property('kicks', '7');
  });

  it('parse_summary_plays -> one row per play', () => {
    const rows = parse_summary_plays(load('summary_nba'));
    rows.length.should.be.above(100);
    rows[0].should.have.property('id');
  });
});

describe('parsers/espn: parse_leaders + parse_event_plays (inline payloads)', () => {
  it('parse_leaders -> one row per (category x leader), stat cols from names', () => {
    const payload = {
      categories: [
        {
          name: 'points',
          names: ['pts', 'reb'],
          leaders: [
            { rank: 1, athlete: { id: '1', displayName: 'A', position: { abbreviation: 'G' } }, team: { id: '10', abbreviation: 'BOS' }, stats: [30, 8] },
            { rank: 2, athlete: { id: '2', displayName: 'B' }, team: { id: '11', abbreviation: 'LAL' }, stats: [28, 6] },
          ],
        },
      ],
    };
    const rows = parse_leaders(payload);
    rows.length.should.equal(2);
    rows[0].should.have.property('category', 'points');
    rows[0].should.have.property('athlete_id', '1');
    rows[0].should.have.property('pts', 30);
    rows[0].should.have.property('reb', 8);
    rows[0].should.have.property('team_abbreviation', 'BOS');
  });

  it('parse_leaders returns [] for empty payload', () => {
    parse_leaders(null).should.eql([]);
  });

  it('parse_event_plays -> one row per item, deep nesting skipped/flattened', () => {
    const payload = {
      items: [
        {
          id: 'p1',
          sequenceNumber: '1',
          text: 'Jump ball',
          type: { id: '1', text: 'Jumpball' },
          period: { number: 1 },
          participants: [{ athlete: { $ref: 'x' } }], // skipped
        },
        { id: 'p2', sequenceNumber: '2', text: 'Made shot', scoringPlay: true },
      ],
    };
    const rows = parse_event_plays(payload);
    rows.length.should.equal(2);
    rows[0].should.have.property('id', 'p1');
    rows[0].should.have.property('type_text', 'Jumpball'); // one-deep dict flatten
    rows[0].should.have.property('period_number', 1);
    rows[0].should.not.have.property('participants'); // skip key dropped
    rows[1].should.have.property('scoring_play', true);
  });

  it('parse_event_plays reads the team and the first two players from the ESPN links (sdv-py #1891)', () => {
    const base = 'http://sports.core.api.espn.com/v2/sports/australian-football/leagues/afl';
    const athlete = (id) => ({ athlete: { $ref: `${base}/seasons/2025/athletes/${id}?lang=en&region=us` } });
    const team = { $ref: `${base}/seasons/2025/teams/11?lang=en&region=us` };
    const rows = parse_event_plays({
      items: [
        { id: '1', text: 'Kick', team, participants: [athlete('4687'), athlete('9007199254740993'), athlete('3')] },
        { id: '2', text: 'Ball up', participants: [] },
        { id: '3', text: 'Mark', team, participants: [null, { type: 'x' }, athlete('5')] },
        { id: '4', text: 'Odd', team: 'x', participants: 'x' },
      ],
    });
    rows.map((r) => [r.team_id, r.athlete_id, r.athlete2_id]).should.eql([
      ['11', '4687', '9007199254740993'], // past 2^53: exact
      [null, null, null],
      ['11', null, '5'], // an entry with no athlete keeps its place; a null entry has none
      [null, null, null],
    ]);
    Object.keys(rows[0]).slice(-3).should.eql(['team_id', 'athlete_id', 'athlete2_id']); // after the old columns
  });

  it('parse_event_plays keeps an id the play carries itself, and reads the link of a play that has none', () => {
    const ref = { $ref: 'http://x/teams/7?lang=en' };
    const rows = parse_event_plays({ items: [{ id: '1', team: { id: '9', ...ref } }, { id: '2', team: ref }] });
    rows[0].team_id.should.equal('9');
    rows[1].team_id.should.equal('7');
    (rows[1].athlete_id === null).should.equal(true);
  });

  it('parse_event_plays returns [] when no items/plays list', () => {
    parse_event_plays({}).should.eql([]);
    parse_event_plays(null).should.eql([]);
    parse_event_plays({ items: 'x' }).should.eql([]);
  });

  it('parse_event_plays drops an entry that is not a play', () => {
    const team = { $ref: 'http://x/teams/7?lang=en' };
    const rows = parse_event_plays({ items: [null, { id: '1', team }, 'x', { id: '2' }] });
    rows.map((r) => [r.id, r.team_id]).should.eql([['1', '7'], ['2', null]]);
  });
});

describe('parsers/espn: ESPN_ENDPOINT_PARSERS registry', () => {
  it('has exactly 153 entries, all functions', () => {
    const entries = Object.entries(ESPN_ENDPOINT_PARSERS);
    entries.length.should.equal(153); // + the 5 CDN shorts (sdv-py #681), + golf leaderboard, league_calendar and season_draft_rounds
    for (const [, fn] of entries) (typeof fn).should.equal('function');
  });

  it('parserForEndpoint resolves known short names and returns undefined otherwise', () => {
    parserForEndpoint('scoreboard').should.equal(parse_scoreboard);
    parserForEndpoint('summary').should.equal(parse_summary);
    parserForEndpoint('team').should.equal(parse_single_entity);
    parserForEndpoint('venues').should.equal(parse_items);
    should(parserForEndpoint('nope')).be.undefined();
  });

  it('SUMMARY_SECTION_PARSERS has exactly 21 entries, all functions', () => {
    const entries = Object.entries(SUMMARY_SECTION_PARSERS);
    entries.length.should.equal(21);
    for (const [, fn] of entries) (typeof fn).should.equal('function');
  });
});

// Site v2 `rankings` (cfb / mbb / wbb / mch / wch): the polls sit in a top-level
// `rankings` list, not the Core v2 `{items: [...]}` that parse_items reads (it
// returned [] on every league). Real captures: sdv-py's tests/fixtures/espn/
// rankings_*.json, gzipped verbatim (provenance in ../fixtures/espn/README.md).
describe('parsers/espn: parse_rankings (Site v2 rankings, real captures)', () => {
  const loadGz = (stem) => JSON.parse(gunzipSync(fs.readFileSync(path.join(FIX, `${stem}.json.gz`))).toString('utf8'));
  const ROWS = { cfb: 208, mbb: 77, wbb: 75, mch: 35, wch: 20 }; // ranks + others per poll
  const schema = parseYaml(
    fs.readFileSync(path.join(__dirname, '..', '..', 'tools', 'codegen', 'schemas', 'espn', 'rankings.yaml'), 'utf8')
  ).columns.map((c) => c.name);

  it('is the registered parser for the rankings short', () => {
    ESPN_ENDPOINT_PARSERS.rankings.should.equal(parse_rankings);
  });

  for (const [league, n] of Object.entries(ROWS)) {
    it(`${league}: one row per ranked or vote-receiving team, every poll`, () => {
      const raw = loadGz(`rankings_${league}`);
      const rows = parse_rankings(raw);
      rows.length.should.equal(n);
      for (const r of rows) Object.keys(r).should.eql(schema);
      for (const poll of raw.rankings) {
        const mine = rows.filter((r) => r.poll_id === String(poll.id));
        const ranked = mine.filter((r) => r.ranked === true);
        ranked.map((r) => r.rank).should.eql(poll.ranks.map((e) => e.current));
        ranked.map((r) => r.team_id).should.eql(poll.ranks.map((e) => e.team.id));
        const others = mine.filter((r) => r.ranked === false);
        others.length.should.equal(poll.others.length);
        // ESPN ships current=0 for a vote-receiving team; 0 is not a rank.
        for (const r of others) should(r.rank).be.null();
      }
      for (const r of rows) {
        r.team_id.should.be.a.String();
        r.poll_id.should.match(/^\d+$/); // the v4 id rule: ids are decimal strings
        r.week.should.be.a.Number();
      }
    });
  }

  it('the first cfb row is the AP number one', () => {
    const r = parse_rankings(loadGz('rankings_cfb'))[0];
    r.poll_name.should.equal('AP Top 25');
    [r.season, r.season_type, r.week].should.eql([2026, 2, 6]);
    [r.rank, r.team_id, r.team_abbreviation, r.first_place_votes].should.eql([1, '251', 'TEX', 61]);
  });

  it('week is the occurrence value, not its running number (mbb final poll: number 20, value 3)', () => {
    const rows = parse_rankings(loadGz('rankings_mbb'));
    [...new Set(rows.map((r) => r.week))].should.eql([3]);
    [...new Set(rows.map((r) => r.season_type))].should.eql([3]);
  });

  it('the literal "NULL" ESPN ships as one mch team color is null', () => {
    const raw = loadGz('rankings_mch');
    const sentinel = new Set(
      raw.rankings.flatMap((p) => [...p.ranks, ...p.others]).filter((e) => e.team.color === 'NULL').map((e) => e.team.id)
    );
    sentinel.size.should.be.above(0, 'the capture no longer carries the sentinel');
    const rows = parse_rankings(raw);
    rows.map((r) => r.team_color).should.not.containEql('NULL');
    rows.filter((r) => sentinel.has(r.team_id)).every((r) => r.team_color === null).should.be.true();
  });

  it('an empty or malformed payload is []', () => {
    for (const p of [null, {}, [], 'x', { rankings: [] }, { rankings: 'x' }, { rankings: [null, { ranks: null }] }, { rankings: [{ ranks: 1, others: 'x' }] }, { code: 404 }]) {
      parse_rankings(p).should.eql([]);
    }
  });
});
