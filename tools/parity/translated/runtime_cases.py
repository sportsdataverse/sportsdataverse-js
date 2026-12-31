"""Python the runtime in ``src/py/`` must behave like, where the recorded responses do not reach it.

``runtime.py`` runs these functions in Python, turns them into JavaScript with ``tools/transpile/py2ts.py`` and
writes both down; ``test/py-runtime.test.js`` compares. Each function returns a list; its items are compared by
``repr``. Add a line here when a runtime function gets a new behaviour the fixtures do not show.
"""

import base64
import collections
import contextlib
import copy
import datetime as dt
import functools
import html
import io
import itertools
import json
import logging
import math
import os
import re
import threading
import warnings
import xml.etree.ElementTree as ET
import zlib
from datetime import date, datetime, time, timedelta, timezone
from typing import NamedTuple
from urllib.parse import parse_qs, parse_qsl, quote, quote_plus, unquote, unquote_plus, urlencode, urljoin, urlsplit
from zoneinfo import ZoneInfo

import lxml.html
import polars as pl
from bs4 import BeautifulSoup


class Point(NamedTuple):
    x: int
    y: int = 2


class Shape:
    sides = 0

    def __init__(self, name):
        self.name = name


class Square(Shape):
    sides = 4


def fails(f):
    """The class of the error a call raises."""
    try:
        f()
    except Exception as e:
        return type(e).__name__
    return "nothing"


# ---------------------------------------------------------------- core


def text_methods():
    s = "Hello World"
    return [
        s.swapcase(), s.center(17, "*"), "ab".rjust(5), "ab".rjust(5, "."), "ab".ljust(4, "-"), "7".zfill(3), "-7".zfill(4),
        s.rfind("o"), s.rfind("z"), s.rindex("l"), fails(lambda: s.rindex("z")), " \t".isspace(), "".isspace(), "a b".isspace(),
        "abc".islower(), "aBc".islower(), "ABC".isupper(), "abc".isascii(), "é".isascii(), "ab_1".isidentifier(), "1ab".isidentifier(),
        "a\nb".isprintable(), "ab".isprintable(), "a\tb".expandtabs(4), "a\r\nb\nc\n".splitlines(), "a\nb".splitlines(True),
        "{a}-{b:>4}".format_map({"a": 1, "b": "x"}), "abc".translate(str.maketrans("ab", "xy", "c")), "abc".translate({97: "Z", 98: None}),
        "abc".translate(str.maketrans({"a": "1", "b": "22"})), chr(233), ord("é"), "Straße".casefold(), "x" * 3, "aXbX".partition("X"), "aXbX".rpartition("X"),
    ]


def number_methods():
    return [
        (5).bit_length(), (0).bit_length(), (2.5).conjugate(), divmod(7, 3), divmod(-7, 3), divmod(7.5, 2), bool(0), bool("a"), bool([]),
        round(2.5), round(3.5), round(-2.5), round(2.675, 2), round(1250, -2), abs(-3), abs(-2.5), abs(timedelta(days=-1)), not 0, not "a",
        format(1234567.891, ",.2f"), format(0.256, ".1%"), format(255, "x"), format(5, "03d"), format(12345.6789, ".3g"), format("a", ">3"),
        fails(lambda: 1 / 0), fails(lambda: int("x")), 7 // 2, -7 // 2, -7 % 3, 2**10, 5 & 3, 5 | 3, 5 ^ 3, 1 << 4, 256 >> 2,
    ]


def containers():
    q = [3, 1, 2]
    q.insert(1, 9)
    q.insert(-1, 8)
    d = {"a": 1, "b": 2, "c": 3}
    last = d.popitem()
    e = d.copy()
    e["z"] = 0
    a = {1, 2, 3}
    b = {2, 3, 4}
    c = a.copy()
    c.remove(1)
    gone = set(a)
    gone.difference_update({2})
    empty = set(a)
    empty.clear()
    p = collections.deque([1, 2, 3])
    first = p.popleft()
    p.appendleft(7)
    cleared = {"a": 1}
    cleared.clear()
    return [
        q, last, d, e, sorted(a.symmetric_difference(b)), sorted(a ^ b), {2}.issubset(a), a.issuperset({5}), c, gone, len(empty), fails(lambda: c.remove(99)),
        fails(lambda: {}.popitem()), dict.fromkeys(["a", "b"]), dict.fromkeys("ab", 0), first, list(p), list(p.copy()), cleared, (1, 2, 1).count(1), [1, 1].count(1), [1, 2].copy(),
        [1, 2] + [3], (1,) + (2,), [0] * 3, [1, [2]] == [1, [2]], (1, 2) < (1, 3), sorted([3, 1, 2], reverse=True), list(reversed([1, 2])), sum([1, 2], 3), max([1, 5, 2]), min("b", "a"),
        list(zip([1, 2], "ab")), list(enumerate("ab", 1)), [*range(5, 0, -2)], list(map(str, [1, 2])), next(iter([]), "none"),
    ]


def named_tuples():
    p = Point(1)
    return [p.x, p.y, p._asdict(), p._replace(y=5)[1], tuple(p), p == (1, 2), Point(3, 4)[0], len(p)]


def classes():
    s = Square("q")
    return [
        issubclass(Square, Shape), issubclass(Shape, (int, Square)), issubclass(bool, int), isinstance(s, Shape), s.sides, getattr(s, "none", 5), hasattr(s, "name"),
        callable(Shape), callable(3), type(s).__name__, isinstance(True, int), isinstance(1, (str, float)), fails(lambda: s.nope),
    ]


def errors():
    out = []
    for f in (lambda: {}["k"], lambda: [][1], lambda: int("x"), lambda: None.x, lambda: "a" + 1, lambda: "ab".index("z"), lambda: json.loads("{"), lambda: next(iter([]))):
        out.append(fails(f))
    try:
        raise ValueError("a", 2)
    except ValueError as e:
        out.append(str(e))
        out.append(e.args)
    try:
        {}["k"]
    except KeyError as e:
        out.append(str(e))
    return out


def byte_methods():
    b = b"Hello, World"
    return [
        b.find(b"World"), b.find(b"zz"), b.hex(), b.split(b", "), b.startswith(b"Hell"), b.replace(b"l", b"L"), b.lower(), b.upper(), b.strip(b"Hd"), b.partition(b","),
        b.count(b"l"), b.index(b"W"), b"7".isdigit(), b"a\nb".splitlines(), b"-".join([b"a", b"b"]), bytearray(b"ab").hex(), len(bytes(3)), b[0], b[1:3], b"ab" + b"c", b"\xe9".decode("latin-1"),
        b.endswith((b"x", b"World")), "é".encode("latin-1").hex(), "é".encode().hex(), fails(lambda: b"\xff".decode()), b"\xffa".decode("ascii", "ignore"), b"a\xff".decode("utf-8", "ignore"),
    ]


# ---------------------------------------------------------------- dates


def deltas():
    a = timedelta(days=1, hours=2, minutes=3, seconds=4, microseconds=5)
    b = timedelta(hours=1)
    return [
        a, b, str(a), str(b), str(-b), repr(-b), a.days, a.seconds, a.microseconds, a.total_seconds(), (-b).days, (-b).seconds, a + b, a - b, a * 2, 2 * a, a / b, a / 2, a // b, a // 7, -a, abs(-a),
        a > b, a == timedelta(days=1, seconds=7384, microseconds=5), bool(timedelta(0)), bool(b), {a: 1}[a], str(timedelta(days=-3, seconds=5)), timedelta(weeks=1), max(a, b), timedelta(milliseconds=1500), timedelta(0),
    ]


def days_():
    d = date(2024, 2, 29)
    n = datetime(2024, 2, 28, 23, 59, 59, 500000)
    return [
        d, str(d), d.isoweekday(), d.weekday(), d + timedelta(days=1), timedelta(days=1) + d, d - timedelta(days=60), d - date(2023, 2, 28), d.replace(year=2023, day=1), d.strftime("%A %d %B %Y, %j %b %a %y"),
        d == date(2024, 2, 29), d < date(2024, 3, 1), {d: "x"}[date(2024, 2, 29)], date.fromordinal(738945), d.toordinal(), date.fromisoformat("2024-01-02"), date.fromtimestamp(86400 * 365), f"{d:%d/%m}", f"{d}",
        n, str(n), n + timedelta(seconds=1), n - timedelta(days=366), n - datetime(2024, 1, 1), n.date(), n.time(), n.isoformat(" "), n.isoformat(timespec="minutes"), n.isoformat(timespec="milliseconds"),
        n.isoformat(timespec="hours"), n.isoformat(sep="T", timespec="seconds"), f"{n:%H:%M}", f"{n}", {n: 1}[n], n > datetime(2024, 1, 1), n == datetime(2024, 2, 28), n.replace(hour=1, microsecond=0),
        datetime.combine(d, time(1, 2)), datetime.combine(d, time(1, 2), tzinfo=timezone.utc), datetime.fromisoformat("2024-01-02T03:04:05+02:00"), datetime.fromisoformat("2024-01-02 03:04"),
        datetime.strptime("Jan 5, 2024 7:08 PM", "%b %d, %Y %I:%M %p"), fails(lambda: datetime.strptime("x", "%Y")), fails(lambda: date(2023, 2, 29)), fails(lambda: datetime.fromisoformat("nope")), n.tzname(), n.utcoffset(),
        date.today() == datetime.now().date(), abs((datetime.utcnow() - datetime.now(timezone.utc).replace(tzinfo=None)).total_seconds()) < 5, datetime.today().year == date.today().year, isinstance(n, date),
    ]


def zones():
    ny = ZoneInfo("America/New_York")
    u = datetime(2024, 3, 10, 6, 30, tzinfo=timezone.utc)
    local = u.astimezone(ny)
    fall = datetime(2024, 11, 3, 1, 30, tzinfo=ny)
    east = timezone(timedelta(hours=5, minutes=30))
    return [
        u, local, local.utcoffset(), local.tzname(), (u + timedelta(hours=1)).astimezone(ny), fall.utcoffset(), fall.replace(fold=1).utcoffset(), fall.astimezone(timezone.utc), fall.replace(fold=1).astimezone(timezone.utc),
        datetime(2024, 3, 10, 2, 30, tzinfo=ny).utcoffset(), str(ny), ny, u.timestamp(), datetime.fromtimestamp(1710052200, tz=timezone.utc), datetime.utcfromtimestamp(1710052200), u == local, hash(u) == hash(local), u - local,
        east, str(east), timezone(timedelta(hours=-3), "BRT").tzname(None), str(timezone.utc), timezone.utc, east == timezone(timedelta(minutes=330)), hash(east) == hash(timezone(timedelta(minutes=330))), east.utcoffset(None),
        u.astimezone(east).isoformat(), u.strftime("%z %Z"), local.strftime("%Y-%m-%dT%H:%M:%S%z"), fails(lambda: u - datetime(2024, 1, 1)), fails(lambda: u < datetime(2024, 1, 1)), fails(lambda: ZoneInfo("Mars/Base")), fails(lambda: timezone(timedelta(days=2))),
    ]


def clocks():
    t = time(13, 5, 7, 250000)
    return [t.isoformat(), str(t), t.strftime("%I:%M %p"), f"{t:%H.%M}", time(13, 5), repr(time(1, 2, 3)), t == time(13, 5, 7, 250000), {t: 1}[t], t > time(13), time.fromisoformat("04:05:06"), t.isoformat("seconds"), time()]


# ---------------------------------------------------------------- libraries


def counters():
    a = collections.Counter("abracadabra")
    b = collections.Counter({"a": 2, "z": 1})
    d = collections.defaultdict(list)
    d["x"].append(1)
    e = d.copy()
    e["y"].append(2)
    return [
        a.most_common(2), a["q"], a.total(), sorted(b.elements()), a + b, a - b, a.copy() == a, repr(collections.Counter()), dict(a), dict(d), sorted(e), fails(lambda: collections.defaultdict(None)["k"]),
        list(collections.OrderedDict([("a", 1)]).items()),
    ]


def iterators():
    return [
        list(itertools.chain([1], (2,), "a")), list(itertools.chain.from_iterable([[1], [2, 3]])), list(itertools.product([1, 2], "ab")), list(itertools.product([0, 1], repeat=2)), list(itertools.accumulate([1, 2, 3])),
        list(itertools.islice(itertools.count(5, 2), 3)), [(k, list(g)) for k, g in itertools.groupby([1, 1, 2, 1])], [(k, len(list(g))) for k, g in itertools.groupby("aAb", key=str.lower)],
        list(itertools.zip_longest([1, 2], "a")), list(itertools.zip_longest([1], [2, 3], fillvalue=0)), list(itertools.pairwise([1, 2, 3])), list(itertools.combinations("abc", 2)), list(itertools.islice("abcdef", 1, None, 2)),
        functools.reduce(lambda x, y: x * y, [1, 2, 3, 4]), functools.reduce(lambda x, y: x + y, [], 5), functools.partial(int, base=2)("101"), functools.partial(divmod, 9)(4),
    ]


def maths():
    return [
        math.isnan(math.nan), math.isnan(1), math.isinf(-math.inf), math.isinf(2), math.isfinite(1.5), math.floor(-1.5), math.ceil(-1.5), math.trunc(-1.7), math.sqrt(2.25), round(math.atan2(1, 2), 9), round(math.degrees(1), 9), round(math.radians(90), 9),
        math.hypot(3, 4), round(math.pi, 5),
    ]


def quieted():
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        warnings.filterwarnings("ignore")
        warnings.warn("unheard", UserWarning)
    log = logging.getLogger("sdv")
    log.addHandler(logging.NullHandler())
    out = [log.debug("a"), log.info("b")]
    lock = threading.Lock()
    with lock:
        out.append(1)
    out.append(lock.acquire())
    out.append(lock.release())
    with contextlib.suppress(KeyError):
        {}["k"]
    return out


def urls():
    u = urlsplit("https://me:pw@Example.com:8443/a/b;c?x=1&y=2#frag")
    return [
        u.scheme, u.netloc, u.hostname, u.port, u.username, u.path, u.query, u.fragment, u.geturl(), u._replace(query="", fragment="").geturl(), urlsplit("/only/path?q").port, urlsplit("//host/x").netloc, urlsplit("x").username,
        urljoin("https://a.b/c/d", "../e?f=1"), urljoin("https://a.b/c/", "g"), urljoin("https://a.b/c", ""), quote("a b/é~"), quote("a/b", safe=""), quote_plus("a b&c/é"), unquote("a%20b%2Fc%C3%A9"), unquote_plus("a+b%2B"),
        parse_qs("a=1&a=2&b=&c=x+y"), parse_qs("b=", keep_blank_values=True), parse_qsl("a=1&b=%20"), urlencode({"a": 1, "b": "x y"}), urlencode([("a", None), ("a", True)]), urlencode({"a": [1, 2]}, doseq=True), urlencode({"a": "x y/z"}, quote_via=quote),
    ]


def texts_and_bytes():
    f = io.StringIO("ab\ncd")
    whole = f.getvalue()
    return [
        whole, f.read(), f.read(), io.BytesIO(b"xy").read(), html.escape("<a href='x'>&\"</a>"), html.unescape("&lt;&eacute;&#39;&amp;"), base64.b64encode(b"\xfb\xefhi?"), base64.urlsafe_b64encode(b"\xfb\xefhi?"), base64.b64decode("aGk="),
        base64.urlsafe_b64decode("--8="), fails(lambda: base64.b64decode("abc")), zlib.decompress(base64.b64decode("eJxLTEoGAAJNASc=")), fails(lambda: zlib.decompress(b"nope")), zlib.decompressobj().decompress(base64.b64decode("eJxLTEoGAAJNASc=")),
        os.getenv("SDV_NOT_SET"), os.getenv("SDV_NOT_SET", "d"), os.environ.get("SDV_NOT_SET", 1), "SDV_NOT_SET" in os.environ, fails(lambda: os.environ["SDV_NOT_SET"]), copy.copy([1, 2]), copy.copy({"a": 1}), copy.deepcopy({"a": [1, (2, [3])]}),
        json.dumps({"a": [1, None, True, "é"], "b": {}}), json.dumps({"b": 1, "a": 2}, sort_keys=True, separators=(",", ":")), json.dumps([1, {"a": "é"}], indent=2, ensure_ascii=False), json.loads('[1, 2.5, null, "\\u00e9", {"a": []}]'),
    ]


def patterns():
    m = re.search(r"(\d+)-(?P<w>\w+)?", "x 12-ab 3-")
    p = re.compile(r"a(b)?", re.I)
    return [
        m.span(), m.span(1), m.span("w"), m.start(), m.end(2), m.pos, m.lastindex, m.groupdict(), m.groups(), m.group(0, 1), m["w"], p == re.compile(r"a(b)?", re.I), {p: 1}[p], p.pattern, re.search(r"z", "a"), re.fullmatch(r"a+", "aaa").group(),
        p.findall("abA"), re.split(r"[,;]\s*", "a, b;c"), re.sub(r"(\w)(\d)", r"\2\1", "a1 b2"), re.sub("a", lambda x: x.group().upper(), "banana", count=2), re.escape("a.b*"), [x.start() for x in re.finditer("a", "banana")], re.match(r"(a)|b", "b").lastindex, re.search(r"<a>(.*?)</a>", "x<a>1\n2</a>", re.S).group(1), re.search(r"a.*b$", "a\nb\n", re.S).group(), re.sub(r"\Aa|b\Z", "-", "ab"),
    ]


def emoji():
    """A character outside the basic plane is one character in Python and two places in a JavaScript string."""
    s = 'a😀b {"k": "😀"} c🏀 [1, 2]'
    out = [json.JSONDecoder().raw_decode(s, m.end()) for m in re.finditer(r"[bc🏀] (?=[\[{])", s)]
    m = re.search(r"c(🏀)", s)
    try:
        json.loads('{"😀": x}')
    except json.JSONDecodeError as e:
        out.append(str(e))
    return out + [len(s), s.find("b"), s.rfind("c"), s.index("🏀"), s[1], s[2:4], s[-6:], m.span(), m.span(1), re.compile("c").search(s, 5).start(), s.split("😀"), s[::-1][:9], "😀".encode().hex(), "😀x".center(5, "-"), "a😀".rjust(4)]


# ---------------------------------------------------------------- html


PAGE = """<html><body><div id="top" class="a b">Hi <b>there</b> you<!-- note --></div>
<ul><li>1</li><li class="x">2<span>s</span></li><li>3</li></ul><p>end</p><script>var a = 1;</script></body></html>"""


def lxml_():
    t = lxml.html.fromstring(PAGE)
    top = t.xpath("//div[@id='top']")[0]
    lis = t.xpath("//li")
    second = lis[1]
    texts = [x.text for x in t.xpath("//li[@class!='y']")]
    ul = t.xpath("//ul")[0]
    kept = [len(ul), bool(ul.getchildren()), ul[0].tag, ul[-1].text, [x.tag for x in ul], second.getprevious().text, lis[0].getprevious() is None, second.getnext().text, second.getparent().tag]
    second.drop_tree()
    return kept + [
        texts, len(t.xpath("//li")), dict(top.attrib), top.attrib["id"], top.attrib.get("zz"), "class" in top.attrib, list(top.attrib), len(top.attrib), top.get("class"), top.text, top[0].tail, list(top.itertext())[:2], top.findtext("b"), top.findtext("i"), top.findtext("i", "none"),
        top.find("b").text, top.find("i") is None, [x.text for x in t.findall(".//li")], [x.tag for x in top.iter()][:2], [x.text for x in t.iter("li")], top.text_content().strip()[:12], fails(lambda: t.xpath("//zz")[0]),
        [x.tag for x in top.xpath("following-sibling::*")], [x.tag for x in t.xpath("//p/preceding-sibling::*")], [x.tag for x in t.xpath("//b/parent::*")], [x.tag for x in t.xpath("//ul/descendant::*")], [x.tag for x in t.xpath("//b/ancestor::*")][-1],
        [x.tag for x in t.xpath("//b/following::li")], t.xpath("count(//li)"), t.xpath("string(//b)"), [x.text for x in t.xpath("//li[position()=2 or text()='1']")], [x.text for x in t.xpath("//li[not(@class) and text()!='1']")], t.xpath("//b/self::b")[0].text,
        t.xpath("//div/descendant-or-self::*")[1].tag, t.xpath("//div/@class"), t.xpath("normalize-space(//div)"), top == t.xpath("//div")[0], top != ul, fails(lambda: ul[9]), t.get_element_by_id("top").tag, fails(lambda: t.get_element_by_id("zz")),
    ]


def etree():
    r = ET.fromstring('<a x="1"><b>t</b><b k="v"><c/>tail</b><d>w</d></a>')
    return [
        r.tag, r.attrib, r.find("b").text, [b.get("k") for b in r.findall("b")], r.findtext("d"), r.findtext("zz", "no"), r.find("b[@k='v']").tag, r.find("b[2]/c").tail, [x.tag for x in r.iter()], [x.tag for x in r.findall(".//c")], len(r), r[1].get("zz", 0), [x.tag for x in r.findall("*")],
        fails(lambda: ET.fromstring("<a>")), r.find("b[c]").get("k"),
    ]


def soup():
    s = BeautifulSoup(PAGE, "html.parser")
    top = s.find("div")
    li = s.find_all("li")
    out = [
        top.name, top["class"], top.get("id"), top.attrs, "zz" in top.attrs, fails(lambda: top["zz"]), top.find("b").string, top.find("i"), top.get_text(), top.get_text("|", strip=True), list(top.stripped_strings),
        [x for x in top.strings], li[1].find_next("li").text, li[1].find_previous("li").text, li[0].find_parent("ul").name, li[0].find_next_sibling("li").get_text(), li[2].find_previous_sibling("li").get_text(), li[0].find_previous_sibling("li"), li[2].find_next_sibling(),
        s.select_one("li.x span").text, s.select_one("li.zz"), [x.text for x in s.select("ul > li")], [x.text for x in s.select("#top b, p")], [x.text for x in s.select("li:nth-of-type(2)")], len(s.select("div[class]")), li[1].parent.name, [getattr(x, "name", None) for x in li[1].children], len(li[1].contents), len(li[1]), [getattr(x, "name", None) for x in li[1]],
        li[1] == li[1], bool(li[0]), [x.text for x in s.find_all("li", limit=2)], [x.name for x in s.find_all(["p", "b"])], [x.text for x in s.find_all("li", class_="x")], [x.text for x in s.find_all("li", {"class": None})], [x.text for x in s.find_all(re.compile("^b$"))],
        [x.name for x in s.find_all(lambda t: t.name == "p")], [x.name for x in s.find("ul").find_all(True, recursive=False)], s.find("p", string="end").text,
    ]
    li[1].decompose()
    out.append(len(s.find_all("li")))
    out.append(s.find("b").extract().text)
    out.append(s.find("b"))
    return out


# ---------------------------------------------------------------- polars


def frame():
    return pl.DataFrame({"g": ["a", "b", "a", None], "n": [1, 2, 3, None], "x": [1.25, -2.5, None, 4.75], "b": [True, False, None, True]})


def columns_():
    c = pl.col
    exprs = {
        "is_null": c("n").is_null(), "not_null": c("n").is_not_null(), "is_nan": c("x").is_nan(), "is_not_nan": c("x").is_not_nan(), "is_finite": c("x").is_finite(), "is_unique": c("g").is_unique(), "first": c("g").is_first_distinct(), "is_in": c("g").is_in(["a"]),
        "floor": c("x").floor(), "ceil": c("x").ceil(), "abs": c("x").abs(), "round": c("x").round(1), "not_": c("b").not_(), "inv": ~c("b"), "neg": -c("n"), "add": c("n") + 1, "radd": 1 + c("n"), "sub": c("n") - 1, "rsub": 10 - c("n"), "mul": c("n") * c("x"), "rmul": 2 * c("n"),
        "div": c("n") / 2, "rdiv": 6 / c("n"), "mod": c("n") % 2, "eq": c("n") == 2, "ne": c("n") != 2, "lt": c("n") < 2, "le": c("n") <= 2, "gt": c("n") > 2, "ge": c("n") >= 2, "or": c("b") | (c("n") == 2), "and": c("b") & (c("n") == 1), "eqm": c("g").eq_missing(None), "fill": c("n").fill_null(0),
        "zero": c("n") / 0, "strcat": c("g") + "!", "map": c("n").map_elements(lambda v: v * 10, return_dtype=pl.Int64), "rep": c("g").replace_strict({"a": 1}, default=0), "case": pl.when(c("n") > 2).then(1).when(c("n") == 1).then(2).otherwise(None),
        "coal": pl.coalesce(c("n"), pl.lit(9)), "lit": pl.lit("k"), "cast": c("n").cast(pl.String), "castf": c("x").cast(pl.Int64), "castb": c("b").cast(pl.Int8), "up": c("g").str.to_uppercase(), "xs": pl.when(c("g") == "a").then(pl.lit("A")).otherwise(c("g")),
    }
    f = frame()
    return [(k, f.select(e.alias("v"))["v"].to_list()) for k, e in exprs.items()]


def reductions():
    f = frame()
    s = f["n"]
    return [
        s.sum(), s.max(), s.min(), s.mean(), f["g"].n_unique(), s.null_count(), s.len(), len(s), s.is_null().any(), s.is_not_null().all(), s.drop_nulls().to_list(), s.head(2).to_list(), sorted(f["g"].drop_nulls().unique().to_list()), s.sort().to_list(), s.sort(descending=True).to_list(), s.rename("q").name, s.name,
        s.equals(f["n"]), s[0], s[-1], list(s), f["x"].fill_nan(0).to_list(), pl.Series("a", [1.5, float("nan")]).fill_nan(None).to_list(), s.dtype == pl.Int64, f.select(pl.col("n").sum())["n"][0], pl.Series([1, 2]).to_list(), pl.Series("d", ["a"], dtype=pl.String).dtype,
    ]


def text_columns():
    c = pl.col("s")
    f = pl.DataFrame({"s": ["Ab 12", " xx ", None, "a-b-c", "7"]})
    exprs = [
        c.str.to_uppercase(), c.str.to_lowercase(), c.str.strip_chars(), c.str.strip_chars("A7c"), c.str.len_chars(), c.str.starts_with("A"), c.str.ends_with("c"), c.str.contains("b"), c.str.contains(r"^\w-"), c.str.contains("-", literal=True), c.str.replace("-", "+"), c.str.replace_all("-", "+"),
        c.str.replace_all(r"(\w)-(\w)", "$2${1}"), c.str.extract(r"(\d+)"), c.str.extract(r"(\w)(\d)", 2), c.str.split("-"), c.str.split("-").list.len(), c.str.split("-").list.get(0), c.str.split("-").list.join("/"), c.str.to_integer(strict=False), c.str.extract_groups(r"(?<l>\w)\s*(\d+)").struct.field("l"),
    ]
    return [f.select(e.alias("v"))["v"].to_list() for e in exprs]


def time_columns():
    c = pl.col("t")
    f = pl.DataFrame({"t": ["2024-03-10 06:30:00", None, "2024-11-03 05:30:00"]}).with_columns(t=pl.col("t").str.to_datetime("%Y-%m-%d %H:%M:%S"))
    ny = c.dt.replace_time_zone("UTC").dt.convert_time_zone("America/New_York")
    exprs = [
        c, c.dt.date(), c.dt.year(), c.dt.month(), c.dt.day(), c.dt.strftime("%d/%m/%Y"), c.dt.to_string("%H:%M"), ny.dt.date(), ny.dt.strftime("%Y-%m-%d %H:%M"), ny.dt.replace_time_zone(None), c.cast(pl.Date), c.dt.date().cast(pl.String),
        c.dt.replace_time_zone("America/New_York", ambiguous="earliest").dt.convert_time_zone("UTC").dt.replace_time_zone(None), c.dt.cast_time_unit("ms"),
    ]
    out = [f.select(e.alias("v"))["v"].to_list() for e in exprs]
    out.append(pl.DataFrame({"d": ["2024-01-05", "x"]}).select(pl.col("d").str.to_date("%Y-%m-%d", strict=False))["d"].to_list())
    out.append(fails(lambda: pl.DataFrame({"d": ["x"]}).select(pl.col("d").str.to_date("%Y-%m-%d"))))
    return out


def frames():
    f = frame()
    g = pl.DataFrame({"g": ["a", "b"], "n": [10, 20]})
    return [
        f.shape, f.height, f.width, f.columns, f.dtypes, dict(f.schema), len(f), "g" in f, "zz" in f, f.is_empty(), f.head(2).rows(), f.drop("x", "b").columns, f.drop(["x"]).columns, f.rename({"g": "G"}).columns, f.cast({"n": pl.Float64}).dtypes[1], f.sort("n").rows(), f.sort("n", descending=True, nulls_last=True)["n"].to_list(),
        f.sort(["g", "n"], descending=[True, False])["n"].to_list(), f.unique(subset="g", keep="first", maintain_order=True)["n"].to_list(), f.unique(subset=["g"], keep="last", maintain_order=True)["n"].to_list(), f.join(g, on="g", how="left").rows(), f.join(g, on="g", how="inner", suffix="_2").columns,
        f.with_row_index("i")["i"].to_list(), f.with_row_index().columns, f.get_column("n").to_list(), [s.name for s in f.get_columns()], f.to_series(1).to_list(), f.clone().rows() == f.rows(), f.filter(pl.col("n") > 1).to_dicts(), f.filter(pl.col("b"), pl.col("n") == 1).height, f[["n", "g"]].columns,
        f.select(pl.len())["len"][0], f.select(pl.exclude("n")).columns, f.select(pl.col(pl.String)).columns, f.select(pl.col("^[gn]$")).columns, f.select(pl.struct("g", "n").alias("s"))["s"].to_list(), list(f.iter_rows())[0], list(f.iter_rows(named=True))[1],
        pl.concat([g, g]).height, pl.concat([f.select("g"), g], how="diagonal")["n"].to_list(), pl.concat([g, f.select("n").head(2).rename({"n": "m"})], how="horizontal").columns, pl.from_dicts([{"a": 1, "b": None}, {"a": None, "b": "x"}]).to_dicts(), pl.DataFrame().is_empty(), pl.DataFrame(schema={"a": pl.Int64}).schema["a"],
        pl.DataFrame([(1, "a"), (2, "b")], schema=["n", "s"], orient="row").to_dicts(), pl.DataFrame([{"a": 1}, {"b": 2}]).to_dicts(), fails(lambda: f["zz"]), fails(lambda: bool(f)), fails(lambda: bool(pl.col("a"))), fails(lambda: pl.concat([g, f.select("g")])), fails(lambda: pl.DataFrame({"a": ["x"]}).select(pl.col("a").cast(pl.Int64))),
        pl.read_csv(io.StringIO('a,b,c\n1,"x, y",2.5\n2,,\n')).to_dicts(), pl.read_csv(io.StringIO("a;a\n1;t"), separator=";").columns, f["g"].is_first_distinct().to_list(),
    ]


def dtypes_():
    d = pl.Datetime("us", "UTC")
    return [
        pl.Int64, pl.String, pl.List(pl.Int64), d, pl.Struct({"a": pl.Int64}), pl.Date.is_temporal(), pl.Int64.is_temporal(), pl.List(pl.Int64).is_nested(), pl.Int64.is_nested(), pl.Int8.is_integer(), pl.Float32.is_float(), pl.String.is_numeric(), d == pl.Datetime, pl.List(pl.Int64) == pl.List, pl.List(pl.Int64) == pl.List(pl.String), {pl.Int64: 1}[pl.Int64], d.base_type() == pl.Datetime,
    ]
