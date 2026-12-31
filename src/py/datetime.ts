/** Python's `datetime` and `zoneinfo`, with microseconds and time zones. */
import { type Fn, Kw, OverflowError, PyException, TypeError as PyTypeError, ValueError, b_int, bind, floordiv, pyClass, repr, typeName } from './core.js';

const DAY = 86400e6;
const pad = (n: number, w = 2): string => String(n).padStart(w, '0');
const kwArgs = (sigText: string, a: unknown[]): unknown[] => {
  const k = a.at(-1) instanceof Kw ? (a.pop() as Kw).v : null;
  return bind(sigText, a, k);
};
/** The nearest whole number, a half to the even one, as Python rounds. */
const even = (x: number): number => (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x)) + 0;
/** Days since 1970-01-01 of a proleptic Gregorian date. */
function days(y: number, m: number, d: number): number {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d);
  return Math.round(t.getTime() / 864e5);
}
const monthDays = (y: number, m: number): number => (m === 2 ? (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31);
function field(name: string, v: unknown, lo: number, hi: number): number {
  if (!b_int.$test(v)) throw new PyTypeError(`'${typeName(v)}' object cannot be interpreted as an integer`);
  const n = Number(v);
  if (n < lo || n > hi) throw new ValueError(name === 'day' ? 'day is out of range for month' : `${name} must be in ${lo}..${hi}`);
  return n;
}

export class Timedelta {
  readonly us: number;
  constructor(...a: unknown[]) {
    const [d = 0, s = 0, us = 0, ms = 0, mi = 0, h = 0, w = 0] = kwArgs('days,seconds,microseconds,milliseconds,minutes,hours,weeks', a) as number[];
    this.us = even(d * DAY + s * 1e6 + us + ms * 1e3 + mi * 6e7 + h * 3600e6 + w * 7 * DAY);
  }
  static of(us: number): Timedelta {
    return new Timedelta(0, 0, us);
  }
  get days(): number {
    return Math.floor(this.us / DAY);
  }
  get seconds(): number {
    return Math.floor((this.us - this.days * DAY) / 1e6);
  }
  get microseconds(): number {
    return ((this.us % 1e6) + 1e6) % 1e6;
  }
  total_seconds(): number {
    return this.us / 1e6;
  }
  __bool__(): boolean {
    return this.us !== 0;
  }
  __eq__(o: unknown): boolean {
    return o instanceof Timedelta && o.us === this.us;
  }
  __hash__(): string {
    return `td${this.us}`;
  }
  __cmp__(o: unknown): number | undefined {
    return o instanceof Timedelta ? Math.sign(this.us - o.us) : undefined;
  }
  __add__(o: unknown): unknown {
    return o instanceof Timedelta ? Timedelta.of(this.us + o.us) : undefined;
  }
  __sub__(o: unknown): unknown {
    return o instanceof Timedelta ? Timedelta.of(this.us - o.us) : undefined;
  }
  __mul__(n: unknown): unknown {
    return Timedelta.of(this.us * Number(n));
  }
  __rmul__(n: unknown): unknown {
    return this.__mul__(n);
  }
  __truediv__(o: unknown): unknown {
    return o instanceof Timedelta ? this.us / o.us : Timedelta.of(this.us / Number(o));
  }
  __floordiv__(o: unknown): unknown {
    return o instanceof Timedelta ? floordiv(this.us, o.us) : Timedelta.of(floordiv(this.us, o) as number);
  }
  __neg__(): unknown {
    return Timedelta.of(-this.us);
  }
  __abs__(): unknown {
    return Timedelta.of(Math.abs(this.us));
  }
  __str__(): string {
    const s = this.seconds;
    const d = this.days;
    const us = this.microseconds;
    return `${d ? `${d} day${Math.abs(d) === 1 ? '' : 's'}, ` : ''}${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}${us ? `.${pad(us, 6)}` : ''}`;
  }
  __repr__(): string {
    const parts = [this.days && `days=${this.days}`, this.seconds && `seconds=${this.seconds}`, this.microseconds && `microseconds=${this.microseconds}`].filter(Boolean);
    return `datetime.timedelta(${parts.join(', ') || '0'})`;
  }
}

interface Zone {
  /** Offset in microseconds of a UTC instant. */
  utc(us: number): number;
  name(us: number): string;
}
const offsetText = (us: number, colon = true): string => {
  const a = Math.abs(us) / 1e6;
  const s = a % 60;
  return `${us < 0 ? '-' : '+'}${pad(Math.floor(a / 3600))}${colon ? ':' : ''}${pad(Math.floor(a / 60) % 60)}${s ? `${colon ? ':' : ''}${pad(s)}` : ''}`;
};
export class Timezone implements Zone {
  private readonly off: number;
  private readonly label: string | null;
  constructor(offset: unknown, name: unknown = null) {
    this.off = (offset as Timedelta).us;
    if (Math.abs(this.off) >= DAY) throw new ValueError('offset must be a timedelta strictly between -timedelta(hours=24) and timedelta(hours=24).');
    this.label = name as string | null;
  }
  utc(): number {
    return this.off;
  }
  name(): string {
    return this.label ?? (this.off === 0 ? 'UTC' : `UTC${offsetText(this.off)}`);
  }
  tzname(_dt?: unknown): string {
    return this.name();
  }
  utcoffset(_dt?: unknown): unknown {
    return Timedelta.of(this.off);
  }
  __eq__(o: unknown): boolean {
    return o instanceof Timezone && o.off === this.off;
  }
  __hash__(): string {
    return `tz${this.off}`;
  }
  __str__(): string {
    return this.name();
  }
  __repr__(): string {
    return this.off === 0 ? 'datetime.timezone.utc' : `datetime.timezone(${repr(Timedelta.of(this.off))})`;
  }
}
const UTC = new Timezone(Timedelta.of(0));

export class ZoneInfoNotFoundError extends PyException {}
const zones = new Map<string, Zone_>();
class Zone_ implements Zone {
  private readonly f: Intl.DateTimeFormat;
  private readonly hours = new Map<number, number>();
  constructor(readonly key: string) {
    try {
      this.f = new Intl.DateTimeFormat('en-US', { timeZone: key, hourCycle: 'h23', era: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    } catch {
      throw new ZoneInfoNotFoundError(`No time zone found with key ${key}`);
    }
  }
  utc(us: number): number {
    // Offsets change on the quarter hour at the finest.
    const q = Math.floor(us / 900e6);
    let o = this.hours.get(q);
    if (o === undefined) {
      const at = q * 900e3;
      const p: Record<string, string> = {};
      for (const x of this.f.formatToParts(at)) p[x.type] = x.value;
      const y = p.era === 'BC' ? 1 - Number(p.year) : Number(p.year);
      o = (days(y, Number(p.month), Number(p.day)) * 86400 + Number(p.hour) * 3600 + Number(p.minute) * 60 + Number(p.second)) * 1e6 - at * 1e3;
      if (this.hours.size > 50000) this.hours.clear();
      this.hours.set(q, o);
    }
    return o;
  }
  name(us: number): string {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: this.key, timeZoneName: 'short' }).formatToParts(us / 1e3);
    return parts.find((x) => x.type === 'timeZoneName')?.value ?? this.key;
  }
  __str__(): string {
    return this.key;
  }
  __repr__(): string {
    return `zoneinfo.ZoneInfo(key=${repr(this.key)})`;
  }
}
export function zone(key: unknown): Zone_ {
  const k = key instanceof Kw ? (key.v.key as string) : (key as string);
  let z = zones.get(k);
  if (!z) zones.set(k, (z = new Zone_(k)));
  return z;
}
/** The offset of a wall-clock time: `fold` picks the second of two readings; a skipped time keeps the offset before it. */
export function wallOffset(z: Zone, wall: number, fold: number): number {
  if (z instanceof Timezone) return z.utc();
  const before = z.utc(wall - DAY);
  const after = z.utc(wall + DAY);
  const early = z.utc(wall - before) === before;
  const late = z.utc(wall - after) === after;
  if (early && late) return before === after ? before : fold ? after : before;
  if (early) return before;
  if (late) return after;
  return fold ? after : before; // skipped by the clock
}
/** Whether a wall-clock time exists in the zone, and whether it happens twice. */
export function wallKind(z: Zone, wall: number): 'once' | 'twice' | 'never' {
  if (z instanceof Timezone) return 'once';
  const before = z.utc(wall - DAY);
  const after = z.utc(wall + DAY);
  if (before === after) return 'once';
  const early = z.utc(wall - before) === before;
  const late = z.utc(wall - after) === after;
  return early && late ? 'twice' : early || late ? 'once' : 'never';
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
function strftime(x: DateTime, f: string): string {
  const doy = days(x.year, x.month, x.day) - days(x.year, 1, 1) + 1;
  const wd = x.weekday();
  return f.replace(/%([-#]?)([a-zA-Z%])/g, (all, flag: string, c: string) => {
    const n = (v: number, w = 2): string => (flag ? String(v) : pad(v, w));
    switch (c) {
      case 'Y': return String(x.year);
      case 'y': return n(x.year % 100);
      case 'm': return n(x.month);
      case 'd': return n(x.day);
      case 'H': return n(x.hour);
      case 'I': return n(x.hour % 12 || 12);
      case 'M': return n(x.minute);
      case 'S': return n(x.second);
      case 'f': return pad(x.microsecond, 6);
      case 'p': return x.hour < 12 ? 'AM' : 'PM';
      case 'j': return n(doy, 3);
      case 'B': return MONTHS[x.month - 1];
      case 'b': return MONTHS[x.month - 1].slice(0, 3);
      case 'A': return WEEKDAYS[wd];
      case 'a': return WEEKDAYS[wd].slice(0, 3);
      case 'w': return String((wd + 1) % 7);
      case 'u': return String(wd + 1);
      case 'F': return `${x.year}-${pad(x.month)}-${pad(x.day)}`;
      case 'T': return `${pad(x.hour)}:${pad(x.minute)}:${pad(x.second)}`;
      case 'z': return x.tzinfo ? offsetText(x.offset(), false) : '';
      case 'Z': return x.tzinfo ? (x.tzinfo as Zone).name(x.instant()) : '';
      case '%': return '%';
    }
    throw new ValueError(`unsupported format ${all}`);
  });
}

export class DateOnly {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  constructor(...a: unknown[]) {
    const [y, m, d] = kwArgs('year,month,day', a);
    this.year = field('year', y, 1, 9999);
    this.month = field('month', m, 1, 12);
    this.day = field('day', d, 1, monthDays(this.year, this.month));
  }
  static ofDays(n: number): DateOnly {
    const t = new Date(n * 864e5);
    const y = t.getUTCFullYear();
    if (!(y >= 1 && y <= 9999)) throw new OverflowError('date value out of range');
    return new DateOnly(y, t.getUTCMonth() + 1, t.getUTCDate());
  }
  toordinal(): number {
    return days(this.year, this.month, this.day) + 719163;
  }
  weekday(): number {
    return (((days(this.year, this.month, this.day) + 3) % 7) + 7) % 7;
  }
  isoweekday(): number {
    return this.weekday() + 1;
  }
  isoformat(..._a: unknown[]): string {
    return `${pad(this.year, 4)}-${pad(this.month)}-${pad(this.day)}`;
  }
  strftime(f: unknown): string {
    return strftime(new DateTime(this.year, this.month, this.day), f as string);
  }
  __format__(f: string): string {
    return f ? this.strftime(f) : this.__str__();
  }
  replace(k: Kw): unknown {
    return new DateOnly(k.v.year ?? this.year, k.v.month ?? this.month, k.v.day ?? this.day);
  }
  __str__(): string {
    return this.isoformat();
  }
  __repr__(): string {
    return `datetime.date(${this.year}, ${this.month}, ${this.day})`;
  }
  __eq__(o: unknown): boolean {
    return o instanceof DateOnly && !(o instanceof DateTime) && o.toordinal() === this.toordinal();
  }
  __hash__(): string {
    return `d${this.toordinal()}`;
  }
  __cmp__(o: unknown): number | undefined {
    return o instanceof DateOnly && !(o instanceof DateTime) ? Math.sign(this.toordinal() - o.toordinal()) : undefined;
  }
  __add__(o: unknown): unknown {
    return o instanceof Timedelta ? DateOnly.ofDays(days(this.year, this.month, this.day) + o.days) : undefined;
  }
  __radd__(o: unknown): unknown {
    return this.__add__(o);
  }
  __sub__(o: unknown): unknown {
    if (o instanceof Timedelta) return DateOnly.ofDays(days(this.year, this.month, this.day) + Timedelta.of(-o.us).days);
    return o instanceof DateOnly ? new Timedelta(this.toordinal() - o.toordinal()) : undefined;
  }
}

export class DateTime extends DateOnly {
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly microsecond: number;
  readonly tzinfo: Zone | null;
  readonly fold: number;
  constructor(...a: unknown[]) {
    const [y, m, d, h = 0, mi = 0, s = 0, us = 0, tz = null, fold = 0] = kwArgs('year,month,day,hour,minute,second,microsecond,tzinfo,*,fold', a);
    super(y, m, d);
    this.hour = field('hour', h, 0, 23);
    this.minute = field('minute', mi, 0, 59);
    this.second = field('second', s, 0, 59);
    this.microsecond = field('microsecond', us, 0, 999999);
    this.tzinfo = tz as Zone | null;
    this.fold = Number(fold);
  }
  /** From microseconds of wall-clock time since 1970. */
  static ofWall(us: number, tz: Zone | null = null, fold = 0): DateTime {
    const d = Math.floor(us / DAY);
    const r = us - d * DAY;
    const x = DateOnly.ofDays(d);
    return new DateTime(x.year, x.month, x.day, Math.floor(r / 3600e6), Math.floor(r / 6e7) % 60, Math.floor(r / 1e6) % 60, r % 1e6, tz, new Kw({ fold }));
  }
  static ofInstant(us: number, tz: Zone): DateTime {
    const off = tz.utc(us);
    const wall = us + off;
    return DateTime.ofWall(wall, tz, wallKind(tz, wall) === 'twice' && wallOffset(tz, wall, 0) !== off ? 1 : 0);
  }
  /** Wall-clock microseconds since 1970. */
  wall(): number {
    return days(this.year, this.month, this.day) * DAY + this.hour * 3600e6 + this.minute * 6e7 + this.second * 1e6 + this.microsecond;
  }
  offset(): number {
    return this.tzinfo ? wallOffset(this.tzinfo, this.wall(), this.fold) : 0;
  }
  /** Microseconds since 1970 UTC (a naive time is read as UTC). */
  instant(): number {
    return this.wall() - this.offset();
  }
  date(): unknown {
    return new DateOnly(this.year, this.month, this.day);
  }
  time(): unknown {
    return new Time(this.hour, this.minute, this.second, this.microsecond);
  }
  timestamp(): number {
    return this.instant() / 1e6;
  }
  utcoffset(): unknown {
    return this.tzinfo ? Timedelta.of(this.offset()) : null;
  }
  tzname(): string | null {
    return this.tzinfo ? this.tzinfo.name(this.instant()) : null;
  }
  astimezone(tz?: unknown): unknown {
    const z = tz instanceof Kw ? tz.v.tz : tz;
    return DateTime.ofInstant(this.instant(), (z ?? UTC) as Zone);
  }
  override replace(k: Kw): unknown {
    const v = k.v;
    return new DateTime(v.year ?? this.year, v.month ?? this.month, v.day ?? this.day, v.hour ?? this.hour, v.minute ?? this.minute, v.second ?? this.second, v.microsecond ?? this.microsecond, 'tzinfo' in v ? v.tzinfo : this.tzinfo, new Kw({ fold: v.fold ?? this.fold }));
  }
  override isoformat(...a: unknown[]): string {
    const [sep = 'T', spec = 'auto'] = kwArgs('sep,timespec', a);
    return `${super.isoformat()}${sep as string}${clock(this, spec as string)}${this.tzinfo ? offsetText(this.offset()) : ''}`;
  }
  override strftime(f: unknown): string {
    return strftime(this, f as string);
  }
  override __str__(): string {
    return this.isoformat(' ');
  }
  override __repr__(): string {
    const t = [this.hour, this.minute];
    if (this.second || this.microsecond) t.push(this.second);
    if (this.microsecond) t.push(this.microsecond);
    return `datetime.datetime(${[this.year, this.month, this.day, ...t].join(', ')}${this.tzinfo ? `, tzinfo=${repr(this.tzinfo)}` : ''})`;
  }
  override __eq__(o: unknown): boolean {
    return o instanceof DateTime && !this.tzinfo === !o.tzinfo && this.instant() === o.instant();
  }
  override __hash__(): string {
    return `dt${this.instant()}`;
  }
  override __cmp__(o: unknown): number | undefined {
    if (!(o instanceof DateTime)) return undefined;
    if (!this.tzinfo !== !o.tzinfo) throw new PyTypeError("can't compare offset-naive and offset-aware datetimes");
    return Math.sign(this.tzinfo === o.tzinfo ? this.wall() - o.wall() : this.instant() - o.instant());
  }
  override __add__(o: unknown): unknown {
    return o instanceof Timedelta ? DateTime.ofWall(this.wall() + o.us, this.tzinfo) : undefined;
  }
  override __sub__(o: unknown): unknown {
    if (o instanceof Timedelta) return DateTime.ofWall(this.wall() - o.us, this.tzinfo);
    if (!(o instanceof DateTime)) return undefined;
    if (!this.tzinfo !== !o.tzinfo) throw new PyTypeError("can't subtract offset-naive and offset-aware datetimes");
    return Timedelta.of(this.tzinfo === o.tzinfo ? this.wall() - o.wall() : this.instant() - o.instant());
  }
}
interface Clock {
  hour: number;
  minute: number;
  second: number;
  microsecond: number;
}
function clock(x: Clock, spec: string): string {
  const hm = `${pad(x.hour)}:${pad(x.minute)}`;
  if (spec === 'hours') return pad(x.hour);
  if (spec === 'minutes') return hm;
  const s = `${hm}:${pad(x.second)}`;
  if (spec === 'seconds') return s;
  if (spec === 'milliseconds') return `${s}.${pad(Math.floor(x.microsecond / 1e3), 3)}`;
  return spec === 'microseconds' || x.microsecond ? `${s}.${pad(x.microsecond, 6)}` : s;
}
export class Time implements Clock {
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
  readonly microsecond: number;
  readonly tzinfo: Zone | null;
  constructor(...a: unknown[]) {
    const [h = 0, mi = 0, s = 0, us = 0, tz = null] = kwArgs('hour,minute,second,microsecond,tzinfo', a);
    this.hour = field('hour', h, 0, 23);
    this.minute = field('minute', mi, 0, 59);
    this.second = field('second', s, 0, 59);
    this.microsecond = field('microsecond', us, 0, 999999);
    this.tzinfo = tz as Zone | null;
  }
  us(): number {
    return this.hour * 3600e6 + this.minute * 6e7 + this.second * 1e6 + this.microsecond;
  }
  isoformat(...a: unknown[]): string {
    return clock(this, (kwArgs('timespec', a)[0] as string | undefined) ?? 'auto');
  }
  strftime(f: unknown): string {
    return strftime(new DateTime(1900, 1, 1, this.hour, this.minute, this.second, this.microsecond), f as string);
  }
  __format__(f: string): string {
    return f ? this.strftime(f) : this.__str__();
  }
  __str__(): string {
    return this.isoformat();
  }
  __repr__(): string {
    return `datetime.time(${this.hour}, ${this.minute}${this.second || this.microsecond ? `, ${this.second}` : ''}${this.microsecond ? `, ${this.microsecond}` : ''})`;
  }
  __eq__(o: unknown): boolean {
    return o instanceof Time && o.us() === this.us();
  }
  __hash__(): string {
    return `t${this.us()}`;
  }
  __cmp__(o: unknown): number | undefined {
    return o instanceof Time ? Math.sign(this.us() - o.us()) : undefined;
  }
}

/** The fields a `strptime` format reads, or null when the text does not fit it. */
export function readTime(s: string, f: string, polars = false): DateTime | null {
  let re = '';
  const keys: string[] = [];
  const add = (k: string, r: string): void => {
    keys.push(k);
    re += `(${r})`;
  };
  const full = f.replace(/%T/g, '%H:%M:%S').replace(/%F/g, '%Y-%m-%d').replace(/%R/g, '%H:%M').replace(/%D/g, '%m/%d/%y');
  for (let i = 0; i < full.length; i++) {
    const c = full[i];
    if (c !== '%') {
      if (/\s/.test(c)) {
        while (/\s/.test(full[i + 1] ?? '')) i++;
        re += polars ? '\\s*' : '\\s+';
      } else re += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      continue;
    }
    let k = full[++i];
    if (k === '.' || k === '-' || /[369]/.test(k)) {
      if (k === '.') {
        while (/\d/.test(full[i + 1])) i++;
        k = full[++i];
        re += '(?:\\.';
        add('f', '\\d+');
        re += ')?';
        continue;
      }
      k = full[++i];
    }
    if (k === 'Y') add('Y', '\\d{4}');
    else if (k === 'm') add('m', '1[0-2]|0[1-9]|[1-9]');
    else if (k === 'd' || k === 'e') add('d', '3[01]|[12]\\d|0[1-9]|[1-9]| [1-9]');
    else if (k === 'H') add('H', '2[0-3]|[01]\\d|\\d');
    else if (k === 'I') add('I', '1[0-2]|0[1-9]|[1-9]');
    else if (k === 'M') add('M', '[0-5]\\d|\\d');
    else if (k === 'S') add('S', '6[01]|[0-5]\\d|\\d');
    else if (k === 'y') add('y', '\\d\\d');
    else if (k === 'f') add('f', polars ? '\\d+' : '\\d{1,6}');
    else if (k === 'j') add('j', '36[0-6]|3[0-5]\\d|[12]\\d\\d|0[1-9]\\d|00[1-9]|[1-9]\\d|0[1-9]|[1-9]');
    else if (k === 'p' || k === 'P') add('p', '[AaPp][Mm]');
    else if (k === 'B') add('B', MONTHS.join('|'));
    else if (k === 'b' || k === 'h') add('b', MONTHS.map((x) => x.slice(0, 3)).join('|'));
    else if (k === 'A') add('A', WEEKDAYS.join('|'));
    else if (k === 'a') add('A', WEEKDAYS.map((x) => x.slice(0, 3)).join('|'));
    else if (k === 'z' || k === ':') {
      if (k === ':') i++;
      add('z', '[+-]\\d\\d:?[0-5]\\d(?::?[0-5]\\d)?|Z');
    } else if (k === 'Z') add('Z', 'UTC|GMT');
    else if (k === '%') re += '%';
    else throw new ValueError(`'${k}' is a bad directive in format ${repr(f)}`);
  }
  const m = new RegExp(`^${re}$`, 'i').exec(s);
  if (!m) return null;
  const v: Record<string, string> = {};
  keys.forEach((k, i) => {
    if (m[i + 1] !== undefined) v[k] = m[i + 1];
  });
  const at = (names: string[], x: string): number => names.findIndex((n) => n.slice(0, 3).toLowerCase() === x.slice(0, 3).toLowerCase()) + 1;
  const y = v.Y ? Number(v.Y) : v.y ? Number(v.y) + (Number(v.y) < 69 ? 2000 : 1900) : 1900;
  let mo = v.m ? Number(v.m) : v.B ? at(MONTHS, v.B) : v.b ? at(MONTHS, v.b) : 1;
  let d = v.d ? Number(v.d) : 1;
  if (v.j) {
    const x = DateOnly.ofDays(days(y, 1, 1) + Number(v.j) - 1);
    mo = x.month;
    d = x.day;
  }
  let h = Number(v.H ?? 0);
  if (v.I) h = (Number(v.I) % 12) + (v.p?.toLowerCase() === 'pm' ? 12 : 0);
  let tz: Zone | null = null;
  if (v.z) tz = zoneOf(v.z);
  if (v.Y === '0000' || d > monthDays(y, mo) || Number(v.S ?? 0) > 59) {
    if (polars) return null;
  }
  return new DateTime(y, mo, d, h, Number(v.M ?? 0), Number(v.S ?? 0), Number((v.f ?? '').slice(0, 6).padEnd(6, '0')), tz);
}
function zoneOf(t: string): Zone {
  if (t === 'Z' || t === 'z') return UTC;
  const p = /^([+-])(\d\d):?(\d\d)(?::?(\d\d))?$/.exec(t);
  if (!p) throw new ValueError(`Invalid isoformat string`);
  const us = (Number(p[2]) * 3600 + Number(p[3]) * 60 + Number(p[4] ?? 0)) * 1e6 * (p[1] === '-' ? -1 : 1);
  return us === 0 ? UTC : new Timezone(Timedelta.of(us));
}
const ISO_DAY = /^(\d{4})(?:-(\d\d)-(\d\d)|(\d\d)(\d\d))$/;
const ISO_WEEK = /^(\d{4})-?W(\d\d)(?:-?([1-7]))?$/;
const ISO_CLOCK = /^(\d\d)(?::?(\d\d)(?::?(\d\d)(?:[.,](\d+))?)?)?(Z|[+-]\d\d(?::?\d\d(?::?\d\d)?)?)?$/;
function isoDay(s: string): DateOnly {
  const m = ISO_DAY.exec(s);
  if (m) return new DateOnly(Number(m[1]), Number(m[2] ?? m[4]), Number(m[3] ?? m[5]));
  const w = ISO_WEEK.exec(s);
  if (!w) throw new ValueError(`Invalid isoformat string: ${repr(s)}`);
  const jan4 = new DateOnly(Number(w[1]), 1, 4);
  return DateOnly.ofDays(days(Number(w[1]), 1, 4) - jan4.weekday() + (Number(w[2]) - 1) * 7 + Number(w[3] ?? 1) - 1);
}
const text = (s: unknown): string => {
  if (typeof s !== 'string') throw new PyTypeError('fromisoformat: argument must be str');
  return s;
};
function isoTime(s: unknown): DateTime {
  const x = text(s);
  const week = /^\d{4}-?W/.test(x);
  const n = week ? (/^\d{4}-?W\d\d(?:-?[1-7](?!\d))?/.exec(x)?.[0].length ?? 0) : x[4] === '-' ? 10 : 8;
  const d = isoDay(x.slice(0, n));
  if (x.length === n) return new DateTime(d.year, d.month, d.day);
  const m = ISO_CLOCK.exec(x.slice(n + 1));
  if (!m) throw new ValueError(`Invalid isoformat string: ${repr(x)}`);
  return new DateTime(d.year, d.month, d.day, Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0), Number((m[4] ?? '').slice(0, 6).padEnd(6, '0')), m[5] ? zoneOf(m[5].length === 3 ? `${m[5]}00` : m[5]) : null);
}
const clockNow = (): number => Date.now() * 1e3;
function fromStamp(...a: unknown[]): DateTime {
  const [t, tz = null] = kwArgs('timestamp,tz', a);
  const us = Math.round(Number(t) * 1e6);
  if (!Number.isFinite(us)) throw new ValueError('cannot convert float NaN to integer');
  if (Math.abs(us) > 2.6e17) throw new ValueError(`year is out of range`);
  // A naive time is this machine's own clock in Python; it is UTC here, as on the servers that run it.
  return tz ? DateTime.ofInstant(us, tz as Zone) : DateTime.ofWall(us);
}

export const timedelta = pyClass(Timedelta, 'timedelta');
export const timezone = pyClass(Timezone, 'timezone', { utc: UTC });
export const UTC_ = UTC;
export const date = pyClass(DateOnly, 'date', {
  today: () => DateOnly.ofDays(Math.floor(clockNow() / DAY)),
  fromisoformat: (s: unknown) => isoDay(text(s)),
  fromtimestamp: (t: unknown) => fromStamp(t).date(),
  fromordinal: (n: unknown) => DateOnly.ofDays(Number(n) - 719163),
});
export const datetime = pyClass(DateTime, 'datetime', {
  now: (tz: unknown = null) => {
    const z = tz instanceof Kw ? tz.v.tz : tz;
    return z ? DateTime.ofInstant(clockNow(), z as Zone) : DateTime.ofWall(clockNow());
  },
  utcnow: () => DateTime.ofWall(clockNow()),
  today: () => DateTime.ofWall(clockNow()),
  fromisoformat: isoTime,
  fromtimestamp: fromStamp,
  utcfromtimestamp: (t: unknown) => fromStamp(t),
  strptime: (s: unknown, f: unknown) => {
    if (typeof s !== 'string') throw new PyTypeError(`strptime() argument 1 must be str, not ${typeName(s)}`);
    const d = readTime(s, f as string);
    if (!d) throw new ValueError(`time data ${repr(s)} does not match format ${repr(f)}`);
    return d;
  },
  combine: (d: unknown, t: unknown, tz: unknown = null) => {
    const x = d as DateOnly;
    const c = t as Time;
    return new DateTime(x.year, x.month, x.day, c.hour, c.minute, c.second, c.microsecond, (tz instanceof Kw ? tz.v.tzinfo : tz) ?? c.tzinfo);
  },
});
export const time = pyClass(Time, 'time', {
  fromisoformat: (s: unknown) => {
    const m = ISO_CLOCK.exec(text(s).replace(/^T/, ''));
    if (!m) throw new ValueError(`Invalid isoformat string: ${repr(s)}`);
    return new Time(Number(m[1]), Number(m[2] ?? 0), Number(m[3] ?? 0), Number((m[4] ?? '').slice(0, 6).padEnd(6, '0')));
  },
});
export const ZoneInfo: Fn = Object.assign((k: unknown) => zone(k), { $class: true });


