"""Turn sportsdataverse-py modules into TypeScript that behaves the same.

The parsers and request code of the families in ``modules.json`` are not ported by hand: this script reads
them at the pinned sportsdataverse-py commit and writes ``src/generated/py/*.ts``. Every Python operation
whose JavaScript twin behaves differently (truthiness, slices, ``str()``, dict order, regular expressions,
dates, frames) goes through the runtime in ``src/py/rt.ts``. A construct this script does not know is an
error, never a guess.

    SDV_PY_REPO=<checkout at the pin> python tools/transpile/py2ts.py    # write
    python tools/transpile/py2ts.py --check                              # fail when a committed file is stale

``--check`` reads ``LOCK.json`` (the pin, this script and the hash of every file written), so it needs no
checkout; with ``SDV_PY_REPO`` set it translates again and compares.
"""

from __future__ import annotations

import ast
import hashlib
import json
import os
import re
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path

RESERVED = set(
    "arguments await break case catch class const continue debugger default delete do else enum eval export extends "
    "false finally for function if implements import in instanceof interface let new null package private protected "
    "public return static super switch this throw true try typeof undefined var void while with yield".split()
)
BUILTINS = set(
    "abs all any bool bytes callable chr dict divmod enumerate filter float format frozenset getattr hasattr hash id "
    "int isinstance issubclass iter len list map max min next object ord pow print range repr reversed round set "
    "setattr slice sorted str sum tuple type vars zip bytearray complex".split()
)
EXCEPTIONS = set(
    "ArithmeticError AttributeError BaseException ConnectionError EOFError Exception ImportError IndexError KeyError "
    "LookupError ModuleNotFoundError NotImplementedError OSError OverflowError RecursionError RuntimeError "
    "StopIteration TimeoutError TypeError UnicodeDecodeError UnicodeEncodeError UnicodeError ValueError Warning "
    "UserWarning DeprecationWarning ZeroDivisionError RuntimeWarning FutureWarning AssertionError ConnectionRefusedError".split()
)
# Python library modules the runtime provides, by the name it exports them under.
LIBRARIES = {
    "json": "json", "re": "re", "math": "math", "datetime": "datetime", "time": "time", "html": "html",
    "html.parser": "html_parser", "collections": "collections", "itertools": "itertools", "functools": "functools",
    "polars": "pl", "warnings": "warnings", "threading": "threading", "contextlib": "contextlib",
    "urllib.parse": "urllib_parse", "zoneinfo": "zoneinfo", "base64": "base64", "hashlib": "hashlib", "io": "io",
    "csv": "csv", "os": "os", "random": "random", "string": "string", "unicodedata": "unicodedata", "zlib": "zlib",
    "zipfile": "zipfile", "gzip": "gzip", "logging": "logging", "operator": "operator", "calendar": "calendar",
    "xml.etree.ElementTree": "ElementTree", "bs4": "bs4", "lxml.html": "lxml_html", "lxml": "lxml", "types": "types",
    "decimal": "decimal", "uuid": "uuid", "secrets": "secrets", "requests": "requests", "pandas": "pd",
    "struct": "struct", "hmac": "hmac", "binascii": "binascii", "enum": "enum_", "importlib": "importlib",
    "collections.abc": "collections_abc", "email.utils": "email_utils", "inspect": "inspect", "copy": "copy",
    "dataclasses": "dataclasses", "urllib": "urllib", "sys": "sys", "requests.exceptions": "requests",
    "urllib.error": "urllib_error", "urllib.request": "urllib_request", "http.cookies": "http_cookies",
    "xml.etree": "xml_etree", "concurrent.futures": "futures", "curl_cffi": "curl_cffi", "curl_cffi.requests": "curl_cffi",
    "numpy": "np", "pyarrow": "pa", "importlib.resources": "importlib_resources", "lxml.etree": "lxml_etree",
    "defusedxml.ElementTree": "ElementTree", "requests.adapters": "requests", "ssl": "ssl", "statistics": "statistics", "bisect": "bisect", "http": "http",
    "contextvars": "contextvars", "http.cookiejar": "http_cookiejar", "pathlib": "pathlib", "xml.sax.saxutils": "saxutils",
    "urllib3.exceptions": "urllib3_exceptions", "bs4.builder": "bs4", "zlib": "zlib",
}
PLAIN_DTYPES = {f"pl.{t}" for t in "Int64 Int32 Int16 Int8 UInt32 UInt64 Float64 Float32 String Utf8 Boolean Date Time Null".split()}
TYPING = {"typing", "typing_extensions", "__future__", "collections.abc"}
CMP = {ast.Lt: "lt", ast.LtE: "le", ast.Gt: "gt", ast.GtE: "ge"}
BIN = {
    ast.Add: "add", ast.Sub: "sub", ast.Mult: "mul", ast.Div: "div", ast.FloorDiv: "floordiv", ast.Mod: "mod",
    ast.Pow: "pow", ast.BitOr: "bor", ast.BitAnd: "band", ast.BitXor: "bxor", ast.LShift: "lshift", ast.RShift: "rshift",
}


class Unsupported(Exception):
    pass


@dataclass
class Sig:
    """A function's parameters in Python order: positional, *args, keyword-only, **kwargs."""

    pos: list
    vararg: str | None
    kwonly: list
    kwarg: str | None

    @classmethod
    def of(cls, args: ast.arguments, drop_self=False):
        pos = [a.arg for a in args.posonlyargs + args.args]
        return cls(
            pos[1:] if drop_self else pos,
            args.vararg.arg if args.vararg else None,
            [a.arg for a in args.kwonlyargs],
            args.kwarg.arg if args.kwarg else None,
        )

    def text(self):
        parts = list(self.pos)
        if self.vararg:
            parts.append("*" + self.vararg)
        elif self.kwonly:
            parts.append("*")
        parts += self.kwonly
        if self.kwarg:
            parts.append("**" + self.kwarg)
        return ",".join(parts)


@dataclass
class Module:
    name: str  # dotted, below sportsdataverse
    tree: ast.Module
    stem: str
    functions: dict = field(default_factory=dict)  # name -> Sig
    classes: dict = field(default_factory=dict)  # name -> ClassDef
    names: set = field(default_factory=set)  # every module-level name


def file_stem(name: str) -> str:
    return name.replace(".", "_").strip("_") if not name.startswith("_") else name.replace(".", "_")


def is_overload(fn) -> bool:
    return any(isinstance(d, (ast.Name, ast.Attribute)) and (getattr(d, "id", None) or getattr(d, "attr", None)) == "overload" for d in fn.decorator_list)


def type_checking(test) -> bool:
    return (getattr(test, "id", None) or getattr(test, "attr", None)) == "TYPE_CHECKING"


def load(root: Path, name: str) -> Module:
    path = root / "sportsdataverse" / (name.replace(".", "/") + ".py")
    if not path.exists():
        path = root / "sportsdataverse" / name.replace(".", "/") / "__init__.py"
    m = Module(name, ast.parse(path.read_text(encoding="utf-8")), file_stem(name))
    for s in m.tree.body:
        if isinstance(s, ast.FunctionDef) and not is_overload(s):
            m.functions[s.name] = Sig.of(s.args)
            m.names.add(s.name)
        elif isinstance(s, ast.ClassDef):
            m.classes[s.name] = s
            m.names.add(s.name)
        elif isinstance(s, ast.If) and type_checking(s.test):
            continue
        else:
            for n in ast.walk(s):
                if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
                    m.names.add(n.id)
    return m


def js(name: str) -> str:
    return name + "_" if name in RESERVED or name.startswith("$") else name


def q(s: str) -> str:
    """A JavaScript string literal (JSON, with the two line separators escaped)."""
    return json.dumps(s, ensure_ascii=False).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


def plain_key(s) -> bool:
    """A key a plain JS object keeps in insertion order (array-index keys are reordered)."""
    return isinstance(s, str) and not re.fullmatch(r"0|[1-9]\d*", s) and s != "__proto__"


def prop(s: str) -> str:
    return s if re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", s) else q(s)


class Scope:
    def __init__(self, parent, kind, node=None):
        self.parent, self.kind, self.node = parent, kind, node
        self.locals: set = set()
        self.params: set = set()
        self.temps: list = []
        self.sigs: dict = {}  # nested functions with a known signature
        self.consts: set = set()
        self.globals: set = set()
        self.generator = False

    def has(self, name):
        return name in self.locals or name in self.params or name in self.sigs


def assigned(body, *, into_comps=False):
    """Names a function body binds (not those of nested functions, classes or comprehensions)."""
    out, glob = [], set()

    def visit(n):
        if isinstance(n, (ast.FunctionDef, ast.ClassDef)):
            out.append(n.name)
            for d in n.decorator_list:
                visit(d)
            return
        if isinstance(n, ast.Lambda):
            return
        if isinstance(n, (ast.Global, ast.Nonlocal)):
            glob.update(n.names)
            return
        if isinstance(n, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp)):
            for w in ast.walk(n):
                if isinstance(w, ast.NamedExpr):
                    out.append(w.target.id)
            return
        if isinstance(n, ast.Name) and isinstance(n.ctx, (ast.Store, ast.Del)):
            out.append(n.id)
        if isinstance(n, ast.ExceptHandler) and n.name:
            out.append(n.name)
        if isinstance(n, (ast.Import, ast.ImportFrom)):
            return
        for c in ast.iter_child_nodes(n):
            visit(c)

    for s in body:
        visit(s)
    return list(dict.fromkeys(x for x in out if x not in glob)), glob


def own_nodes(body):
    """The nodes of a function body outside its nested functions and lambdas."""
    stack = list(body)
    while stack:
        n = stack.pop()
        yield n
        if isinstance(n, (ast.FunctionDef, ast.Lambda, ast.ClassDef)):
            continue
        stack.extend(ast.iter_child_nodes(n))


class Emitter:
    def __init__(self, mod: Module, world, asyncs=frozenset()):
        self.mod, self.world = mod, world
        self.imports: dict = {}  # local name -> ("lib", expr) | ("mod", Module) | ("name", Module, name) | ("type",)
        self.overrides = False
        self.used_modules: dict = {}  # stem -> set of names / "*"
        self.scope = Scope(None, "module")
        self.lines: list = []
        self.ind = 0
        self.asyncs = asyncs
        self.is_async = False
        self.n = 0
        self.errors: list = []
        self.in_class = None
        self.expr_names = set()  # names given a value made with `pl.col`, `pl.lit` or `pl.element`
        for n in ast.walk(mod.tree):
            if isinstance(n, ast.Assign) and self.maybe_expr(n.value):
                self.expr_names.update(t.id for t in n.targets if isinstance(t, ast.Name))

    # ---- output ----
    def w(self, line):
        self.lines.append("  " * self.ind + line)

    def fail(self, node, why):
        raise Unsupported(f"{self.mod.name}:{getattr(node, 'lineno', '?')}: {why}")

    def temp(self):
        s = self.scope
        while s.kind == "expr":
            s = s.parent
        self.n += 1
        name = f"$t{self.n}"
        s.temps.append(name)
        return name

    # ---- names ----
    def lookup(self, name):
        s = self.scope
        while s:
            if s.has(name) and s.kind != "module":
                return s
            s = s.parent
        return None

    def module_ref(self, m: Module, name=None):
        self.used_modules.setdefault(m.name, set())
        alias = "m_" + m.stem
        return alias if name is None else f"{alias}.{js(name)}"

    def add_import(self, node):
        if isinstance(node, ast.Import):
            for a in node.names:
                top = a.name.split(".")[0]
                if a.name.startswith("sportsdataverse"):
                    self.fail(node, f"import {a.name}")
                if a.name in TYPING:
                    self.imports[a.asname or top] = ("type",)
                elif a.name in LIBRARIES:
                    self.imports[a.asname or top] = ("lib", LIBRARIES[a.name] if a.asname or "." not in a.name else LIBRARIES.get(top, "?"))
                else:
                    self.fail(node, f"import {a.name}")
            return
        if node.level:
            base = self.mod.name.split(".")[: -node.level]
            full = "sportsdataverse." + ".".join(base + ([node.module] if node.module else []))
        else:
            full = node.module
        full = full.rstrip(".")
        if full in TYPING:
            for a in node.names:
                self.imports[a.asname or a.name] = ("type", a.name)
            return
        if full == "sportsdataverse" or full.startswith("sportsdataverse."):
            sub = full[len("sportsdataverse") :].lstrip(".")
            for a in node.names:
                local = a.asname or a.name
                child = f"{sub}.{a.name}".lstrip(".")
                if self.world.is_module(child):
                    self.imports[local] = ("mod", child)
                else:
                    self.imports[local] = ("name", sub, a.name)
            return
        if full not in LIBRARIES:
            self.fail(node, f"from {full} import")
        for a in node.names:
            dotted = f"{full}.{a.name}"
            if dotted in LIBRARIES:
                self.imports[a.asname or a.name] = ("lib", LIBRARIES[dotted])
            else:
                self.imports[a.asname or a.name] = ("lib", f"{LIBRARIES[full]}.{js(a.name)}")

    def resolve(self, name):
        """(code, sig or None, kind) of a name."""
        s = self.lookup(name)
        if s:
            return js(name), s.sigs.get(name), "local"
        imp = self.imports.get(name)
        if imp and not (name in self.mod.names and imp[0] == "type"):
            if imp[0] == "lib":
                return "$." + imp[1], None, "lib"
            if imp[0] == "type":
                return None, None, "type"
            if imp[0] == "mod":
                m = self.world.get(imp[1])
                return self.module_ref(m), None, "mod"
            m, real = self.world.find(imp[1], imp[2])
            return self.module_ref(m, real), m.functions.get(real), "class" if real in m.classes else "global"
        if name in self.mod.names:
            return js(name), self.mod.functions.get(name), "class" if name in self.mod.classes else "global"
        if name in BUILTINS:
            return "$." + js(name) if name not in ("float", "int", "str", "bool", "list", "dict", "set", "tuple", "type", "bytes", "object") else "$.b_" + name, None, "builtin"
        if name in EXCEPTIONS:
            return "$." + name, None, "exc"
        if name == "__name__":
            return q("sportsdataverse." + self.mod.name), None, "const"
        if name == "NotImplemented" or name == "Ellipsis":
            return "null", None, "const"
        raise Unsupported(f"{self.mod.name}: unknown name {name}")

    # ---- expressions: each returns (code, type) with type in bool|str|num|arr|any ----
    def e(self, n) -> str:
        return self.ex(n)[0]

    def ex(self, n):
        f = getattr(self, "x_" + type(n).__name__, None)
        if not f:
            self.fail(n, type(n).__name__)
        r = f(n)
        return r if isinstance(r, tuple) else (r, "any")

    def test(self, n) -> str:
        """A boolean JavaScript expression with Python's truthiness."""
        if isinstance(n, ast.BoolOp):
            op = " && " if isinstance(n.op, ast.And) else " || "
            return "(" + op.join(self.test(v) for v in n.values) + ")"
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, ast.Not):
            return "!" + self.wrap(self.test(n.operand))
        c, t = self.ex(n)
        return c if t == "bool" else f"$.t({c})"

    @staticmethod
    def wrap(c):
        return c if re.fullmatch(r"[\w$.]+(\(.*\))?", c) and c.count("(") == 1 and c.endswith(")") else f"({c})"

    def x_Constant(self, n):
        v = n.value
        if v is None or v is Ellipsis:
            return "null"
        if isinstance(v, bool):
            return ("true" if v else "false"), "bool"
        if isinstance(v, str):
            return q(v), "str"
        if isinstance(v, bytes):
            return f"$.bytes_({q(v.decode('latin-1'))}{'' if v.isascii() else ', ' + q('latin-1')})"
        if isinstance(v, int):
            return (str(v) if abs(v) < 2**53 else f"{float(v)!r}"), "num"
        if isinstance(v, float):
            return repr(v), "num"
        self.fail(n, f"constant {v!r}")

    def x_Slice(self, n):
        return "$.slice(" + ", ".join(self.e(p) if p else "null" for p in (n.lower, n.upper, n.step)) + ")"

    def x_Name(self, n):
        code, _, kind = self.resolve(n.id)
        if kind == "type" and self.imports[n.id][-1] in ("Mapping", "MutableMapping", "Iterable", "Sequence", "Callable", "Iterator"):
            return f"$.collections_abc.{self.imports[n.id][-1]}"
        if kind == "type":
            self.fail(n, f"typing name {n.id} used as a value")
        return code

    def x_NamedExpr(self, n):
        c, t = self.ex(n.value)
        return f"({js(n.target.id)} = {c})", t

    def x_JoinedStr(self, n):
        out = []
        for v in n.values:
            if isinstance(v, ast.Constant):
                out.append(v.value.replace("\\", "\\\\").replace("`", "\\`").replace("${", "\\${").replace("\r", "\\r"))
                continue
            c, t = self.ex(v.value)
            if v.format_spec is not None:
                spec = self.e(v.format_spec)
                out.append("${$.fmt(" + (f"$.repr({c})" if v.conversion == 114 else c) + f", {spec})" + "}")
            elif v.conversion == 114:
                out.append("${$.repr(" + c + ")}")
            elif t == "str":
                out.append("${" + c + "}")
            else:
                out.append("${$.str(" + c + ")}")
        return "`" + "".join(out) + "`", "str"

    def items(self, elts):
        """List elements, `*x` spread."""
        return ", ".join(f"...$.iter({self.e(x.value)})" if isinstance(x, ast.Starred) else self.e(x) for x in elts)

    def x_List(self, n):
        return f"[{self.items(n.elts)}]", "arr"

    def x_Tuple(self, n):
        return f"$.tuple_({self.items(n.elts)})"

    def x_Set(self, n):
        return f"$.set_([{self.items(n.elts)}])"

    def x_Dict(self, n):
        plain = all(k is None or (isinstance(k, ast.Constant) and plain_key(k.value)) for k in n.keys)
        if n.keys and all(k is not None for k in n.keys) and plain:
            keys = [k.value for k in n.keys]
            if len(set(keys)) == len(keys):
                return "{ " + ", ".join(f"{prop(k.value)}: {self.e(v)}" for k, v in zip(n.keys, n.values)) + " }"
        if not n.keys:
            return "$.dict_()"
        parts = [f"$.star({self.e(v)})" if k is None else f"[{self.e(k)}, {self.e(v)}]" for k, v in zip(n.keys, n.values)]
        return f"$.dict_({', '.join(parts)})"

    def x_Attribute(self, n):
        if isinstance(n.value, ast.Name):
            code, _, kind = self.resolve(n.value.id) if n.value.id != "self" or not self.in_class else ("self", None, "self")
            if kind == "lib":
                return f"{code}.{js(n.attr)}"
            if kind == "mod":
                name = self.imports[n.value.id][1]
                m, real = self.world.find(name, n.attr)
                return self.module_ref(m, real)
            if kind == "self":
                return f"self.{js(n.attr)}"
        inner = self.lib_path(n.value)
        if inner:
            return f"{inner}.{js(n.attr)}"
        return f"$.attr({self.e(n.value)}, {q(n.attr)})"

    def lib_path(self, n):
        """`$.datetime.datetime` for a dotted path into a library module, else None."""
        if isinstance(n, ast.Name) and not self.lookup(n.id):
            imp = self.imports.get(n.id)
            return "$." + imp[1] if imp and imp[0] == "lib" else None
        if isinstance(n, ast.Attribute):
            p = self.lib_path(n.value)
            return f"{p}.{js(n.attr)}" if p else None
        return None

    def x_Subscript(self, n):
        o = self.e(n.value)
        if isinstance(n.slice, ast.Slice):
            s = n.slice
            parts = [self.e(p) if p else "null" for p in (s.lower, s.upper, s.step)]
            while len(parts) > 1 and parts[-1] == "null":
                parts.pop()
            return f"$.slice_({o}, {', '.join(parts)})"
        return f"$.get({o}, {self.e(n.slice)})"

    def x_UnaryOp(self, n):
        if isinstance(n.op, ast.Not):
            return "!" + self.wrap(self.test(n.operand)), "bool"
        c, t = self.ex(n.operand)
        if isinstance(n.op, ast.USub):
            return (f"-{c}" if t == "num" else f"$.neg({c})"), "num" if t == "num" else "any"
        if isinstance(n.op, ast.UAdd):
            return c, t
        return f"$.inv({c})"

    def x_BinOp(self, n):
        a, ta = self.ex(n.left)
        b, tb = self.ex(n.right)
        op = BIN.get(type(n.op))
        if not op:
            self.fail(n, type(n.op).__name__)
        if op == "add" and ta == tb == "str":
            return f"({a} + {b})", "str"
        if ta == tb == "num" and op in ("add", "sub", "mul"):
            return f"({a} {dict(add='+', sub='-', mul='*')[op]} {b})", "num"
        if op == "mod" and ta == "str":
            return f"$.percent({a}, {b})", "str"
        return f"$.{op}({a}, {b})"

    def x_BoolOp(self, n):
        kinds = []
        vals = []
        for v in n.values:
            c, t = self.ex(v)
            vals.append((c, t))
            kinds.append(t)
        if all(t == "bool" for t in kinds):
            return "(" + (" && " if isinstance(n.op, ast.And) else " || ").join(c for c, _ in vals) + ")", "bool"
        code, t = vals[-1]
        for c, ct in reversed(vals[:-1]):
            if ct == "bool":
                code = f"({c} ? {code} : false)" if isinstance(n.op, ast.And) else f"({c} ? true : {code})"
                continue
            tmp = self.temp()
            code = f"($.t({tmp} = {c}) ? {code} : {tmp})" if isinstance(n.op, ast.And) else f"($.t({tmp} = {c}) ? {tmp} : {code})"
        return code, kinds[0] if len(set(kinds)) == 1 else "any"

    def x_IfExp(self, n):
        t = self.test(n.test)
        a, ta = self.ex(n.body)
        b, tb = self.ex(n.orelse)
        return f"({t} ? {a} : {b})", ta if ta == tb else "any"

    def x_Compare(self, n):
        if len(n.ops) == 1:
            return self.cmp(n.ops[0], n.left, n.comparators[0]), "bool"
        out = []
        left = self.e(n.left)
        for i, (op, right) in enumerate(zip(n.ops, n.comparators)):
            last = i == len(n.ops) - 1
            if last or isinstance(right, (ast.Constant, ast.Name)):
                r = self.e(right)
                out.append(self.cmp_code(op, (left, "any"), (r, "any"), n))
                left = r
            else:
                t = self.temp()
                out.append(self.cmp_code(op, (left, "any"), (f"({t} = {self.e(right)})", "any"), n))
                left = t
        return "(" + " && ".join(out) + ")", "bool"

    def cmp(self, op, a, b):
        # type(x) is str / type(x) == int
        return self.cmp_code(op, self.ex(a), self.ex(b), a)

    def cmp_code(self, op, a, b, node):
        (ca, ta), (cb, tb) = a, b
        if isinstance(op, (ast.Is, ast.IsNot)):
            eq = "===" if isinstance(op, ast.Is) else "!=="
            return f"({ca} {eq} {cb})"
        if isinstance(op, (ast.Eq, ast.NotEq)):
            neg = isinstance(op, ast.NotEq)
            if ("str" in (ta, tb)) and "$.pl." not in ca + cb and not self.maybe_expr(node):
                return f"({ca} {'!==' if neg else '==='} {cb})"
            return f"$.{'ne' if neg else 'eq'}({ca}, {cb})"
        if isinstance(op, (ast.In, ast.NotIn)):
            c = f"$.in_({ca}, {cb})"
            return "!" + c if isinstance(op, ast.NotIn) else c
        return f"$.{CMP[type(op)]}({ca}, {cb})"

    def maybe_expr(self, node):
        """Could the left side be a polars expression (`pl.col("x") == "y"`)?"""
        return isinstance(node, ast.AST) and any(
            (isinstance(x, ast.Attribute) and x.attr in ("col", "element", "lit")) or (isinstance(x, ast.Name) and x.id in self.expr_names) for x in ast.walk(node)
        )

    # ---- comprehensions ----
    def comp(self, n, body, header, footer, star=""):
        """A comprehension as a function called at once: `body` is emitted inside its loops."""
        outer = self.scope
        first = self.e(n.generators[0].iter)
        self.scope = Scope(outer, "comp")
        save_lines, save_ind = self.lines, self.ind
        self.lines, self.ind = [], 0
        depth = 0
        for i, g in enumerate(n.generators):
            it = first if i == 0 else self.e(g.iter)
            names, _ = assigned([ast.Assign(targets=[g.target], value=ast.Constant(value=None))])
            self.scope.locals.update(names)
            if isinstance(g.target, ast.Name):
                self.lines.append(f"for (const {js(g.target.id)} of $.iter({it})) {{")
            else:
                self.n += 1
                self.lines.append(f"for (const $x{self.n} of $.iter({it})) {{")
                self.pattern(g.target, f"$x{self.n}")
            depth += 1
            for c in g.ifs:
                self.lines.append(f"if (!{self.wrap(self.test(c))}) continue;")
        self.lines.append(body())
        code = " ".join(self.lines) + " }" * depth
        temps = self.scope.temps
        self.lines, self.ind = save_lines, save_ind
        self.scope = outer
        decl = f"let {', '.join(t + ': unknown' for t in temps)}; " if temps else ""
        if star:
            return f"(function* (): Generator<unknown> {{ {decl}{code} }})()"
        return f"((): unknown => {{ {decl}{header} {code} {footer} }})()"

    def pattern(self, target, code):
        """Declare the names of a tuple target from the value `code`."""
        star = [i for i, t in enumerate(target.elts) if isinstance(t, ast.Starred)]
        parts, later = [], []
        for t in target.elts:
            t = t.value if isinstance(t, ast.Starred) else t
            if isinstance(t, ast.Name):
                parts.append(js(t.id))
            else:
                self.n += 1
                parts.append(f"$x{self.n}")
                later.append((t, f"$x{self.n}"))
        # `_` may stand twice in one target
        parts = [x if x not in parts[i + 1 :] else "" for i, x in enumerate(parts)]
        arg = f"{len(target.elts)}" + (f", {star[0]}" if star else "")
        self.lines.append(f"const [{', '.join(parts)}] = $.unpack({code}, {arg});")
        for t, x in later:
            self.pattern(t, x)

    def x_ListComp(self, n):
        return self.comp(n, lambda: f"$r.push({self.e(n.elt)});", "const $r: unknown[] = [];", "return $r;")

    def x_SetComp(self, n):
        return self.comp(n, lambda: f"$r.add({self.e(n.elt)});", "const $r = $.set_([]);", "return $r;")

    def x_DictComp(self, n):
        return self.comp(n, lambda: f"$r.set({self.e(n.key)}, {self.e(n.value)});", "const $r = $.dict_();", "return $r;")

    def x_GeneratorExp(self, n):
        return self.comp(n, lambda: f"yield {self.e(n.elt)};", "", "", star="*")

    def x_Lambda(self, n):
        outer = self.scope
        self.scope = Scope(outer, "lambda")
        sig = Sig.of(n.args)
        self.scope.params.update(sig.pos + sig.kwonly + [x for x in (sig.vararg, sig.kwarg) if x])
        walrus = list(dict.fromkeys(w.target.id for w in own_nodes([n.body]) if isinstance(w, ast.NamedExpr)))
        self.scope.locals.update(walrus)
        ps = self.params(n.args)
        body = self.e(n.body)
        names = [js(w) for w in walrus] + self.scope.temps
        self.scope = outer
        if names:
            return f"$.fn({q(sig.text())}, ({ps}): unknown => {{ let {', '.join(x + ': unknown' for x in names)}; return {body}; }})"
        return f"$.fn({q(sig.text())}, ({ps}): unknown => ({body}))"

    def x_Await(self, n):
        self.fail(n, "await")

    def x_Yield(self, n):
        return f"(yield {self.e(n.value) if n.value else 'null'})"

    def x_YieldFrom(self, n):
        return f"(yield* $.iter({self.e(n.value)}))"

    # ---- calls ----
    def x_Call(self, n):
        f = n.func
        star = any(isinstance(a, ast.Starred) for a in n.args) or any(k.arg is None for k in n.keywords)
        if isinstance(f, ast.Name) and f.id == "globals":
            return "$globals"
        if isinstance(f, ast.Attribute) and not n.args and not n.keywords and ast.unparse(f) in PLAIN_DTYPES:
            return self.e(f)  # pl.Int64() is pl.Int64
        if isinstance(f, ast.Name):
            special = getattr(self, "c_" + f.id, None)
            code, sig, kind = self.resolve(f.id) if f.id not in ("super",) else (None, None, "builtin")
            if kind == "type":
                if self.imports[f.id][-1] == "cast":
                    return self.ex(n.args[1])
                self.fail(n, f"call of typing.{f.id}")
            if special and kind in ("builtin",):
                r = special(n)
                if r is not None:
                    return r
            if kind == "class":
                return self.construct(n, code, f.id)
            if sig is not None and not star:
                return f"{code}({self.by_sig(n, sig)})"
            if kind == "local" or kind == "global":
                return f"$.callf({code}, {self.packed(n)})"
            if kind == "exc":
                return f"new {code}({self.args(n)})"
            return f"{code}({self.args(n)})", {"str": "str", "len": "num", "repr": "str"}.get(f.id, "any") if kind == "builtin" else "any"
        if isinstance(f, ast.Attribute):
            if isinstance(f.value, ast.Name) and not self.lookup(f.value.id) and self.imports.get(f.value.id, (0,))[0] == "type":
                if f.attr == "cast":
                    return self.ex(n.args[1])
                self.fail(n, f"typing.{f.attr}()")
            if isinstance(f.value, ast.Name) and not self.lookup(f.value.id) and self.imports.get(f.value.id, (0,))[0] == "mod":
                m, real = self.world.find(self.imports[f.value.id][1], f.attr)
                code = self.module_ref(m, real)
                if real in m.classes:
                    return self.construct(n, code, real, m)
                sig = m.functions.get(real)
                if sig is not None and not star:
                    return f"{code}({self.by_sig(n, sig)})"
                return f"$.callf({code}, {self.packed(n)})"
            lib = self.lib_path(f)
            if lib:
                return f"{lib}({self.args(n)})"
            if isinstance(f.value, ast.Call) and isinstance(f.value.func, ast.Name) and f.value.func.id == "super":
                sig = self.world.method_sig(self.mod, self.in_class, f.attr, above=True) if self.in_class else None
                if sig is None:  # a library class: it reads trailing keywords itself
                    return f"super.{js(f.attr)}({self.args(n)})"
                if star:
                    return f"super.{js(f.attr)}(...$.bound({q(sig.text())}, {self.packed(n)}))"
                return f"super.{js(f.attr)}({self.by_sig(n, sig)})"
            t = "any"
            if f.attr in ("startswith", "endswith", "isdigit", "isalpha", "isupper", "islower", "isnumeric", "isdecimal", "is_integer", "issubset", "isdisjoint"):
                t = "bool"
            elif f.attr in ("strip", "lower", "upper", "lstrip", "rstrip", "strftime", "isoformat", "title", "zfill", "casefold", "capitalize", "removeprefix", "removesuffix", "ljust", "rjust") or (f.attr in ("join",)):
                t = "str"
            obj, ot = self.ex(f.value)
            args = self.args(n)
            call = f"$.m({obj}, {q(f.attr)}{', ' + args if args else ''})"
            if t == "bool":
                return f"({call} as boolean)", t
            if t == "str" and f.attr != "join":
                # a polars expression has methods of these names too: keep the type open
                return call, "any"
            return call, "any"
        return f"$.callf({self.e(f)}, {self.packed(n)})"

    def args(self, n):
        """Arguments of a library call: positional, then `$.kw({...})` when there are keywords."""
        out = [f"...$.iter({self.e(a.value)})" if isinstance(a, ast.Starred) else self.e(a) for a in n.args]
        if n.keywords:
            out.append(self.kw(n))
        return ", ".join(out)

    def kw(self, n):
        parts = [f"...$.kwargs({self.e(k.value)})" if k.arg is None else f"{prop(k.arg)}: {self.e(k.value)}" for k in n.keywords]
        return "$.kw({ " + ", ".join(parts) + " })"

    def packed(self, n):
        out = "[" + self.items(n.args) + "]"
        return out + (", " + self.kw(n) if n.keywords else "")

    def by_sig(self, n, sig: Sig):
        """Positional JavaScript arguments of a call whose Python signature is known."""
        order = list(sig.pos)
        slots: dict = {}
        extra = []
        for i, a in enumerate(n.args):
            if i < len(order):
                slots[order[i]] = self.e(a)
            elif sig.vararg:
                extra.append(self.e(a))
            else:
                self.fail(n, "too many positional arguments")
        rest = []
        for k in n.keywords:
            if k.arg in slots:
                self.fail(n, f"argument {k.arg} given twice")
            if k.arg in sig.pos or k.arg in sig.kwonly:
                slots[k.arg] = self.e(k.value)
            elif sig.kwarg:
                rest.append(f"{prop(k.arg)}: {self.e(k.value)}")
            else:
                self.fail(n, f"unexpected keyword {k.arg}")
        out = [slots.get(p, "undefined") for p in order]
        if sig.vararg:
            out.append("[" + ", ".join(extra) + "]")
        out += [slots.get(p, "undefined") for p in sig.kwonly]
        if sig.kwarg:
            out.append("{ " + ", ".join(rest) + " }" if rest else "undefined")
        while out and out[-1] in ("undefined", "[]"):
            out.pop()
        return ", ".join(out)

    def construct(self, n, code, name, m=None):
        if any(isinstance(a, ast.Starred) for a in n.args) or any(k.arg is None for k in n.keywords):
            return f"$.make({code}, {self.packed(n)})"
        sig = self.world.init_sig(m or self.class_module(name), self.class_real(name))
        if sig is None:
            return f"new {code}({self.args(n)})"
        return f"new {code}({self.by_sig(n, sig)})"

    def class_module(self, name):
        imp = self.imports.get(name)
        return self.world.find(imp[1], imp[2])[0] if imp and imp[0] == "name" else self.mod

    def class_real(self, name):
        imp = self.imports.get(name)
        return self.world.find(imp[1], imp[2])[1] if imp and imp[0] == "name" else name

    # builtins with a shorter or typed form
    def c_isinstance(self, n):
        return f"$.isinstance({self.e(n.args[0])}, {self.classes_of(n.args[1])})", "bool"

    def c_issubclass(self, n):
        return f"$.issubclass({self.e(n.args[0])}, {self.classes_of(n.args[1])})", "bool"

    def classes_of(self, n):
        if isinstance(n, ast.Tuple):
            return "[" + ", ".join(self.classes_of(x) for x in n.elts) + "]"
        return self.e(n)

    def c_bool(self, n):
        return (self.test(n.args[0]) if n.args else "false"), "bool"

    def c_any(self, n):
        return f"$.any({self.args(n)})", "bool"

    def c_all(self, n):
        return f"$.all({self.args(n)})", "bool"

    def c_callable(self, n):
        return f"$.callable({self.args(n)})", "bool"

    def c_hasattr(self, n):
        return f"$.hasattr({self.args(n)})", "bool"

    def c_getattr(self, n):
        # A module here is an ES namespace, which not every bundler marks as one: it has its own lookup.
        at = re.fullmatch(r"m_\w+", self.ex(n.args[0])[0])
        return f"$.{'modattr' if at else 'getattr'}({self.args(n)})", None

    def c_str(self, n):
        if len(n.args) == 1 and not n.keywords:
            c, t = self.ex(n.args[0])
            return (c if t == "str" else f"$.str({c})"), "str"
        return f"$.str_({self.args(n)})", "str"

    def c_float(self, n):
        return f"$.float({self.args(n)})"

    def c_int(self, n):
        return f"$.int({self.args(n)})"

    def c_list(self, n):
        return f"$.list({self.args(n)})", "arr"

    def c_dict(self, n):
        return f"$.dict({self.args(n)})"

    def c_set(self, n):
        return f"$.set_({self.args(n)})"

    def c_frozenset(self, n):
        return f"$.set_({self.args(n)})"

    def c_tuple(self, n):
        return f"$.tuple({self.args(n)})"

    def c_type(self, n):
        return f"$.type({self.args(n)})"

    def c_super(self, n):
        self.fail(n, "super()")

    # ---- statements ----
    def params(self, a: ast.arguments, drop_self=False):
        pos = a.posonlyargs + a.args
        defaults = [None] * (len(pos) - len(a.defaults)) + list(a.defaults)
        out = []
        for i, (p, d) in enumerate(zip(pos, defaults)):
            if drop_self and i == 0:
                continue
            out.append(self.param(p.arg, d))
        if a.vararg:
            out.append(f"{js(a.vararg.arg)}: unknown = []")
        for p, d in zip(a.kwonlyargs, a.kw_defaults):
            out.append(self.param(p.arg, d))
        if a.kwarg:
            out.append(f"{js(a.kwarg.arg)}: unknown = $.dict_()")
        # a required parameter after an optional one is optional to TypeScript only as `?`
        seen = False
        for i, p in enumerate(out):
            if "=" in p:
                seen = True
            elif seen:
                out[i] = p.replace(": unknown", "?: unknown", 1)
        return ", ".join(out)

    def param(self, name, default):
        return f"{js(name)}: unknown" + (f" = {self.e(default)}" if default is not None else "")

    def function(self, fn, *, method=False, prefix="", static=False):
        """The text of a function from `(` on, and whether it is a generator."""
        outer, self.scope = self.scope, Scope(self.scope, "function", fn)
        sig = Sig.of(fn.args)
        drop = method and not static
        self.scope.params.update(sig.pos + sig.kwonly + [x for x in (sig.vararg, sig.kwarg) if x])
        names, glob = assigned(fn.body)
        self.scope.locals.update(x for x in names if x not in self.scope.params)
        saved_imports = dict(self.imports)
        for s in ast.walk(ast.Module(body=fn.body, type_ignores=[])):
            if isinstance(s, (ast.Import, ast.ImportFrom)):
                self.add_import(s)
        gen = any(isinstance(x, (ast.Yield, ast.YieldFrom)) for x in own_nodes(fn.body))
        # defaults are evaluated in the enclosing scope
        inner, self.scope = self.scope, outer
        ps = self.params(fn.args, drop_self=drop)
        self.scope = inner
        lines, self.lines = self.lines, []
        self.ind += 1
        body = fn.body
        if body and isinstance(body[0], ast.Expr) and isinstance(body[0].value, ast.Constant) and isinstance(body[0].value.value, str):
            body = body[1:]
        # nested functions defined at the body's top level keep their signature
        for s in body:
            if isinstance(s, ast.FunctionDef) and names.count(s.name) == 1 and not s.decorator_list:
                self.scope.sigs[s.name] = Sig.of(s.args)
                self.scope.locals.discard(s.name)
        self.block(body)
        if not body or not isinstance(body[-1], (ast.Return, ast.Raise)):
            if not gen:
                self.w("return null;")
        self.ind -= 1
        text, self.lines = self.lines, lines
        head = []
        if drop:
            head.append("  " * (self.ind + 1) + "const self = this;")
        decl = [js(x) for x in names if x in self.scope.locals] + self.scope.temps
        if decl:
            head.append("  " * (self.ind + 1) + "let " + ", ".join(f"{d}: unknown" for d in decl) + ";")
        self.scope = outer
        self.imports = saved_imports
        ret = "Generator<unknown>" if gen else "unknown"
        return ps, ret, gen, head + text

    def block(self, body):
        for s in body:
            f = getattr(self, "s_" + type(s).__name__, None)
            if not f:
                self.fail(s, type(s).__name__)
            f(s)

    def braces(self, head, body, tail="}"):
        self.w(head + " {")
        self.ind += 1
        self.block(body)
        self.ind -= 1
        self.w(tail)

    def s_Pass(self, s):
        pass

    def s_Import(self, s):
        if self.scope.kind == "module":
            self.add_import(s)

    s_ImportFrom = s_Import

    def s_Global(self, s):
        pass

    s_Nonlocal = s_Global

    def s_Expr(self, s):
        if isinstance(s.value, ast.Constant):
            return
        c = self.e(s.value)
        self.w(c + ";")

    def s_Return(self, s):
        self.w(f"return {self.e(s.value) if s.value else 'null'};")

    def s_Raise(self, s):
        if s.exc is None:
            self.w("throw $e;")
            return
        x = self.e(s.exc)
        if isinstance(s.exc, ast.Name):
            x = f"$.raising({x})"
        if s.cause and not (isinstance(s.cause, ast.Constant) and s.cause.value is None):
            x = f"$.from_({x}, {self.e(s.cause)})"
        self.w(f"throw {x};")

    def s_Assert(self, s):
        self.w(f"if (!{self.wrap(self.test(s.test))}) throw new $.AssertionError({self.e(s.msg) if s.msg else ''});")

    def s_If(self, s):
        if type_checking(s.test):
            return
        self.w(f"if ({self.test(s.test)}) {{")
        while True:
            self.ind += 1
            self.block(s.body)
            self.ind -= 1
            if len(s.orelse) == 1 and isinstance(s.orelse[0], ast.If):
                s = s.orelse[0]
                self.w(f"}} else if ({self.test(s.test)}) {{")
                continue
            if s.orelse:
                self.w("} else {")
                self.ind += 1
                self.block(s.orelse)
                self.ind -= 1
            break
        self.w("}")

    def s_While(self, s):
        flag = self.loop_flag(s)
        self.braces(f"{flag[1]}while ({self.test(s.test)})", s.body)
        self.loop_else(s, flag)

    def loop_flag(self, s):
        if not s.orelse:
            return None, ""
        self.n += 1
        label = f"$loop{self.n}"
        self.w(f"{label}_else: {{")
        self.ind += 1
        s._label = label + "_else"
        for x in self.loop_breaks(s.body):
            x._label = label + "_else"
        return label, ""

    def loop_breaks(self, body):
        """The `break`s that end this loop."""
        for st in body:
            if isinstance(st, ast.Break):
                yield st
            elif isinstance(st, (ast.For, ast.While)):
                yield from self.loop_breaks(st.orelse)
            elif isinstance(st, ast.If):
                yield from self.loop_breaks(st.body)
                yield from self.loop_breaks(st.orelse)
            elif isinstance(st, ast.Try):
                for b in (st.body, st.orelse, st.finalbody, *[h.body for h in st.handlers]):
                    yield from self.loop_breaks(b)
            elif isinstance(st, ast.With):
                yield from self.loop_breaks(st.body)

    def loop_else(self, s, flag):
        if flag[0]:
            self.block(s.orelse)
            self.ind -= 1
            self.w("}")

    def s_Break(self, s):
        self.w(f"break{' ' + s._label if hasattr(s, '_label') else ''};")

    def s_Continue(self, s):
        self.w("continue;")

    def s_For(self, s):
        flag = self.loop_flag(s)
        self.n += 1
        v = f"$v{self.n}"
        self.w(f"for (const {v} of $.iter({self.e(s.iter)})) {{")
        self.ind += 1
        self.assign_to(s.target, v)
        self.block(s.body)
        self.ind -= 1
        self.w("}")
        self.loop_else(s, flag)

    def assign_to(self, target, code):
        if isinstance(target, ast.Name):
            self.w(f"{js(target.id)} = {code};")
        elif isinstance(target, (ast.Tuple, ast.List)):
            star = [i for i, t in enumerate(target.elts) if isinstance(t, ast.Starred)]
            simple = all(isinstance(t, ast.Name) for t in target.elts)
            if simple:
                self.w(f"[{', '.join(js(t.id) for t in target.elts)}] = $.unpack({code}, {len(target.elts)});")
                return
            self.n += 1
            u = f"$u{self.n}"
            arg = f"{len(target.elts)}" + (f", {star[0]}" if star else "")
            self.w(f"const {u} = $.unpack({code}, {arg});")
            for i, t in enumerate(target.elts):
                self.assign_to(t.value if isinstance(t, ast.Starred) else t, f"{u}[{i}]")
        elif isinstance(target, ast.Subscript):
            if isinstance(target.slice, ast.Slice):
                sl = target.slice
                self.w(f"$.setslice({self.e(target.value)}, {self.e(sl.lower) if sl.lower else 'null'}, {self.e(sl.upper) if sl.upper else 'null'}, {code});")
            else:
                self.w(f"$.set({self.e(target.value)}, {self.e(target.slice)}, {code});")
        elif isinstance(target, ast.Attribute):
            if isinstance(target.value, ast.Name) and target.value.id == "self" and self.in_class:
                self.w(f"self.{js(target.attr)} = {code};")
            else:
                self.w(f"$.setattr({self.e(target.value)}, {q(target.attr)}, {code});")
        else:
            self.fail(target, "assignment target")

    def s_Assign(self, s):
        if len(s.targets) == 1:
            t = s.targets[0]
            if isinstance(t, (ast.Tuple, ast.List)) and isinstance(s.value, (ast.Tuple, ast.List)) and all(isinstance(x, ast.Name) for x in t.elts) and len(t.elts) == len(s.value.elts) and not any(isinstance(x, ast.Starred) for x in s.value.elts):
                self.w(f"[{', '.join(js(x.id) for x in t.elts)}] = [{', '.join(self.e(x) for x in s.value.elts)}];")
                return
            self.assign_to(t, self.e(s.value))
            return
        self.n += 1
        v = f"$a{self.n}"
        self.w(f"const {v} = {self.e(s.value)};")
        for t in s.targets:
            self.assign_to(t, v)

    def s_AnnAssign(self, s):
        if s.value is not None:
            self.assign_to(s.target, self.e(s.value))

    def s_AugAssign(self, s):
        op = BIN[type(s.op)]
        fn = "$.iadd" if op == "add" else "$.ibor" if op == "bor" else f"$.{op}"
        v = self.e(s.value)
        t = s.target
        if isinstance(t, ast.Name):
            self.w(f"{js(t.id)} = {fn}({js(t.id)}, {v});")
        elif isinstance(t, ast.Subscript):
            self.n += 1
            o, k = f"$o{self.n}", f"$k{self.n}"
            self.w(f"const {o} = {self.e(t.value)}, {k} = {self.e(t.slice)};")
            self.w(f"$.set({o}, {k}, {fn}($.get({o}, {k}), {v}));")
        else:
            self.assign_to(t, f"{fn}({self.e(t)}, {v})")

    def s_Delete(self, s):
        for t in s.targets:
            if isinstance(t, ast.Subscript):
                self.w(f"$.del({self.e(t.value)}, {self.e(t.slice)});")
            elif isinstance(t, ast.Name):
                self.w(f"{js(t.id)} = undefined;")
            else:
                self.fail(s, "del")

    def s_Try(self, s):
        ok = None
        if s.orelse:
            self.n += 1
            ok = f"$ok{self.n}"
            self.w(f"let {ok} = false;")
        if s.finalbody and s.orelse:
            self.w("try {")
            self.ind += 1
        self.w("try {")
        self.ind += 1
        self.block(s.body)
        if ok:
            self.w(f"{ok} = true;")
        self.ind -= 1
        if s.handlers:
            self.w("} catch ($e) {")
            self.ind += 1
            for i, h in enumerate(s.handlers):
                cond = f"$.isExc($e, {self.classes_of(h.type)})" if h.type else "true"
                self.w(("if" if i == 0 else "} else if") + f" ({cond}) {{")
                self.ind += 1
                if h.name:
                    self.w(f"{js(h.name)} = $e;")
                self.block(h.body)
                self.ind -= 1
            self.w("} else throw $e;")
            self.ind -= 1
        if s.finalbody and not s.orelse:
            self.w("} finally {")
            self.ind += 1
            self.braces("if (!$.isPaused())", s.finalbody)
            self.ind -= 1
        self.w("}")
        if ok:
            self.braces(f"if ({ok})", s.orelse)
            if s.finalbody:
                self.ind -= 1
                self.w("} finally {")
                self.ind += 1
                self.braces("if (!$.isPaused())", s.finalbody)
                self.ind -= 1
                self.w("}")

    def s_With(self, s):
        for item in s.items:
            self.n += 1
            c = f"$c{self.n}"
            self.w(f"const {c} = $.enter({self.e(item.context_expr)});")
            if item.optional_vars:
                self.assign_to(item.optional_vars, f"{c}.value")
            item._c = c
            self.w("try {")
            self.ind += 1
        self.block(s.body)
        for item in reversed(s.items):
            self.w(f"{item._c}.done();")
            self.ind -= 1
            self.w(f"}} catch ($e) {{ {item._c}.fail($e); }} finally {{ {item._c}.close(); }}")

    def s_FunctionDef(self, s):
        """A nested function."""
        if is_overload(s):
            return
        ps, ret, gen, text = self.function(s)
        sig = Sig.of(s.args)
        arrow = "" if gen else " =>"
        const = self.scope.sigs.get(s.name) is not None
        head = f"const {js(s.name)} = " if const else f"{js(s.name)} = "
        fn = f"function* ({ps}): {ret} {{" if gen else f"({ps}): {ret} => {{"
        deco = [self.e(d) for d in s.decorator_list]
        open_, close = ("", "") if const else (f"$.fn({q(sig.text())}, ", ")")
        for d in reversed(deco):
            open_, close = f"$.callf({d}, [" + open_, close + "])"
        self.w(head + open_ + fn)
        self.lines.extend(text)
        self.w("}" + close + ";")
        if const and s.name in self.world.dynamic:
            self.w(f"$.sig({js(s.name)}, {q(sig.text())});")

    # ---- module level ----
    def module(self):
        body = self.mod.tree.body
        if self.mod.name.endswith("_competitions_runtime"):
            body = [s for s in body if not isinstance(s, ast.For) and "__all__" not in ast.unparse(s).split("=")[0]]
        counts: dict = {}
        mutated = set()
        for n in ast.walk(self.mod.tree):
            if isinstance(n, ast.Global):
                mutated.update(n.names)
        names, _ = assigned(body)
        for s in body:
            for x in assigned([s])[0]:
                counts[x] = counts.get(x, 0) + 1
        for s in body:
            if isinstance(s, (ast.Import, ast.ImportFrom)):
                self.add_import(s)
        self.lets = {x for x, c in counts.items() if c > 1} | mutated
        self.globals_used = any(isinstance(n, ast.Name) and n.id == "globals" for n in ast.walk(self.mod.tree))
        declared = set()
        for s in body:
            if isinstance(s, (ast.Import, ast.ImportFrom)):
                continue
            if isinstance(s, ast.FunctionDef):
                if not is_overload(s):
                    self.top_function(s)
                continue
            if isinstance(s, ast.ClassDef):
                self.top_class(s)
                continue
            if isinstance(s, ast.If) and type_checking(s.test):
                continue
            if isinstance(s, ast.Expr) and isinstance(s.value, ast.Constant):
                continue
            if isinstance(s, ast.Assign) and f"{self.mod.name}.{ast.unparse(s.targets[0])}" in self.world.texts:
                folder = self.world.root / "sportsdataverse" / self.world.texts[f"{self.mod.name}.{ast.unparse(s.targets[0])}"]
                files = {f.name: f.read_text(encoding="utf-8") for f in sorted(folder.iterdir()) if f.is_file()}
                self.w(f"export const {js(s.targets[0].id)}: unknown = $.folder({json.dumps(files, ensure_ascii=False)});")
                continue
            if isinstance(s, (ast.Assign, ast.AnnAssign)):
                targets = s.targets if isinstance(s, ast.Assign) else [s.target]
                if s.value is None or self.typing_only(s):
                    continue
                if len(targets) == 1 and isinstance(targets[0], ast.Name):
                    x = targets[0].id
                    if (x == "__all__" and not self.globals_used) or x in self.world.drop.get(self.mod.name, ()):
                        continue
                    code = self.e(s.value)
                    self.flush_temps()
                    if x in declared:
                        self.w(f"{js(x)} = {code};")
                    else:
                        declared.add(x)
                        self.w(f"export {'let' if x in self.lets else 'const'} {js(x)}: unknown = {code};")
                    continue
            # any other statement: declare what it binds, then run it
            if any(isinstance(n, ast.Name) and n.id == "globals" for n in ast.walk(s)):
                own = [js(f) for f in self.mod.functions if not f.startswith("_")]
                self.w("const $globals: unknown = {")
                for f in own:
                    self.w(f"  get {f}(): unknown {{ return {f}; }}, set {f}(v: unknown) {{ {f} = v as typeof {f}; }},")
                self.w("};")
            for x in assigned([s])[0]:
                if x not in declared:
                    declared.add(x)
                    self.w(f"export let {js(x)}: unknown;")
            at = len(self.lines)
            self.block([s])
            tail, self.lines = self.lines[at:], self.lines[:at]
            self.flush_temps()
            self.lines += tail
        self.flush_temps()
        self.reset(body, mutated)
        if self.mod.name in self.world.wrappers:
            need = {}
            for f in body:
                if isinstance(f, ast.FunctionDef) and not is_overload(f):
                    need[f.name] = required(f)
            if self.mod.name.endswith("_competitions_runtime"):  # made when the module loads; an ES export needs its name written
                for f, key, req in minted(self.world, self.mod):
                    need[f] = req
                    self.w(f"export const {js(f)} = $.get($.get(FAMILIES, {q(key)}), {q(f)}) as $.Fn;")
            self.w("/** The arguments each function cannot do without. */")
            self.w(f"export const $required: Record<string, string[]> = {json.dumps({k: v for k, v in need.items() if v})};")
        return self.lines

    def reset(self, body, mutated):
        """Say how to put back what the module keeps between calls: its `global` names and its empty containers."""
        lines = []
        for s in body:
            if not isinstance(s, (ast.Assign, ast.AnnAssign)) or s.value is None:
                continue
            t = s.targets[0] if isinstance(s, ast.Assign) else s.target
            if not isinstance(t, ast.Name):
                continue
            v = s.value
            empty = (isinstance(v, (ast.Dict, ast.List)) and not (v.keys if isinstance(v, ast.Dict) else v.elts)) or ast.unparse(v) in ("set()", "dict()", "list()", "collections.OrderedDict()", "OrderedDict()")
            if t.id in mutated:
                lines.append(f"{js(t.id)} = {self.e(v)};")
            elif self.kept(t.id):
                lines.append(f"$.m({js(t.id)}, \"clear\");" + ("" if empty else f" $.m({js(t.id)}, \"{'extend' if isinstance(v, (ast.List, ast.ListComp)) else 'update'}\", {self.e(v)});"))
        if lines:
            self.flush_temps()
            self.w("$.onReset(() => { " + " ".join(lines) + " });")

    def kept(self, name):
        """Whether functions, and nothing at module level, change this module-level container."""

        def changed(tree):
            for n in ast.walk(tree):
                if isinstance(n, ast.Subscript) and isinstance(n.ctx, (ast.Store, ast.Del)):
                    n = n.value
                elif isinstance(n, ast.Call) and isinstance(n.func, ast.Attribute) and n.func.attr in ("append", "extend", "update", "setdefault", "pop", "clear", "add", "discard", "insert"):
                    n = n.func.value
                else:
                    continue
                if isinstance(n, ast.Name) and n.id == name:
                    return True
            return False

        inside = [s for s in self.mod.tree.body if isinstance(s, (ast.FunctionDef, ast.ClassDef))]
        return any(changed(s) for s in inside) and not any(changed(s) for s in self.mod.tree.body if s not in inside)

    def flush_temps(self):
        if self.scope.temps:
            self.w("let " + ", ".join(f"{t}: unknown" for t in self.scope.temps) + ";")
            self.scope.temps = []

    def typing_only(self, s):
        """`Frames = Dict[str, pl.DataFrame]`, a TypeVar or a TypeAlias: no value at run time."""
        ann = getattr(s, "annotation", None)
        if ann is not None and "TypeAlias" in ast.dump(ann):
            return True
        v = s.value
        while isinstance(v, (ast.Subscript, ast.BinOp, ast.Call)):
            v = v.value if isinstance(v, ast.Subscript) else v.left if isinstance(v, ast.BinOp) else v.func
        if isinstance(s.value, ast.Subscript) and isinstance(v, ast.Name) and v.id in ("dict", "list", "tuple", "set", "type"):
            return True
        root = v
        while isinstance(root, ast.Attribute):
            root = root.value
        return isinstance(root, ast.Name) and self.imports.get(root.id, (0,))[0] == "type" and root.id not in self.mod.names and self.imports[root.id][-1] != "cast"

    def top_function(self, s):
        if f"{self.mod.name}.{s.name}" in self.world.override:
            self.overrides = True
            self.w(f"export const {js(s.name)} = overrides.{self.mod.stem}_{s.name};")
            return
        deco = list(s.decorator_list)
        ps, ret, gen, text = self.function(s)
        self.flush_temps()
        sig = Sig.of(s.args)
        name = js(s.name)
        if deco:
            codes = [self.e(d) for d in deco]
            star = "function* " if gen else ""
            self.w(f"const {name}$ = {star}({ps}): {ret} {'{' if gen else '=> {'}")
            self.lines.extend(text)
            self.w("};")
            code = f"$.sig({name}$, {q(sig.text())})"
            for d in reversed(codes):
                code = f"$.callf({d}, [{code}])"
            opt = ", ".join(re.sub(r"\??: unknown( = .*)?$", "?: unknown", p.strip()) for p in split_params(ps))
            self.w(f"export {'let' if self.globals_used else 'const'} {name} = {code} as ({opt}) => unknown;")
            return
        if self.globals_used and not gen:  # `globals()[name] = ...` puts another function in its place
            self.w(f"export let {name} = ({ps}): {ret} => {{")
            self.lines.extend(text)
            self.w("};")
        else:
            self.w(f"export function{'*' if gen else ''} {name}({ps}): {ret} {{")
            self.lines.extend(text)
            self.w("}")
        if s.name in self.world.dynamic or s.name.startswith("parse_") or self.mod.name in self.world.wrappers:
            self.w(f"$.sig({name}, {q(sig.text())});")

    def top_class(self, s):
        if f"{self.mod.name}.{s.name}" in self.world.override:
            self.overrides = True
            self.w(f"export const {js(s.name)} = overrides.{self.mod.stem}_{s.name};")
            return
        deco = [ast.unparse(d) for d in s.decorator_list]
        bases = [ast.unparse(b) for b in s.bases]
        kind = next((b for b in bases if b.split(".")[-1] in ("NamedTuple", "TypedDict", "Protocol")), None)
        if kind and kind.split(".")[-1] in ("TypedDict", "Protocol"):
            self.w(f"export const {js(s.name)}: unknown = $.b_dict;")
            return
        base = "$.Obj"
        if kind:
            base = "$.NamedTuple"
        elif s.bases and bases[0] != "object":
            base = "$.Obj" if isinstance(s.bases[0], ast.Subscript) else self.e(s.bases[0])
            if len(s.bases) > 1:
                self.fail(s, "more than one base class")
        fields, methods, consts = [], [], []
        for m in s.body:
            if isinstance(m, ast.FunctionDef):
                if not is_overload(m):
                    methods.append(m)
            elif isinstance(m, ast.AnnAssign) and isinstance(m.target, ast.Name):
                fields.append((m.target.id, m.value))
            elif isinstance(m, ast.Assign) and isinstance(m.targets[0], ast.Name):
                consts.append((m.targets[0].id, m.value))
            elif isinstance(m, (ast.Pass,)) or (isinstance(m, ast.Expr) and isinstance(m.value, ast.Constant)):
                continue
            else:
                self.fail(m, "class body")
        record = kind or any("dataclass" in d for d in deco)
        attrs = []
        for m in methods:
            for n in ast.walk(m):
                if isinstance(n, ast.Attribute) and isinstance(n.ctx, ast.Store) and isinstance(n.value, ast.Name) and n.value.id == "self":
                    attrs.append(n.attr)
        inherited = self.world.attrs_of(self, s)
        self.w(f"export class {js(s.name)} extends {base} {{")
        self.ind += 1
        outer_class, self.in_class = self.in_class, s
        names = {m.name for m in methods}
        for k, v in consts:
            if k not in ("__slots__", "__match_args__"):
                self.w(f"{'declare ' if v is None else ''}{js(k)}: unknown = {self.e(v)};")
                self.w(f"static {js(k)}: unknown = {self.e(v)};")
        if record:
            self.w("static $fields = [" + ", ".join(q(f) for f, _ in fields) + "];")
            for f, _ in fields:
                self.w(f"declare {js(f)}: unknown;")
            ps = ", ".join(f"{js(f)}: unknown" + (f" = {self.field_default(v)}" if v is not None else "") for f, v in fields)
            self.w(f"constructor({ps}) {{")
            args = ", ".join(js(f) for f, _ in fields)
            self.w(f"  super([{args}]);")
            for f, _ in fields:
                self.w(f"  this.{js(f)} = {js(f)};")
            if "__post_init__" in names:
                self.w("  this.__post_init__();")
            self.w("}")
        else:
            for a in dict.fromkeys(attrs + [f for f, v in fields if v is None]):
                if a not in inherited and a not in names and a not in dict(consts):
                    self.w(f"declare {js(a)}: unknown;")
            for f, v in fields:
                if v is not None:
                    self.w(f"{js(f)}: unknown = {self.e(v)};")
        sigs = {}
        wrapped = []
        for m in methods:
            d = [ast.unparse(x) for x in m.decorator_list]
            wrapped += [(m.name, x) for x in m.decorator_list if ast.unparse(x) not in ("staticmethod", "classmethod", "property", "cached_property", "functools.cached_property", "override")]
            static = "staticmethod" in d
            cm = "classmethod" in d
            ps, ret, gen, text = self.function(m, method=True, static=static)
            sig = Sig.of(m.args, drop_self=not static)
            sigs[m.name] = sig.text()
            if m.name == "__init__":
                self.w(f"constructor({ps}) {{")
                sup = [i for i, t in enumerate(text) if "super.__init__(" in t]
                if sup:
                    t = text.pop(sup[0])
                    text.insert(0, t.replace("super.__init__(", "super("))
                else:
                    text.insert(0, "  " * (self.ind + 1) + "super();")
                self.lines.extend(x for x in text if x.strip() != "return null;")
                self.w("}")
                continue
            head = "static " if static or cm else ""
            if any(x in ("property", "functools.cached_property", "cached_property") for x in d):
                head += "get "
            self.w(f"{head}{'*' if gen else ''}{js(m.name)}({ps}): {ret} {{")
            if cm:
                text = [t.replace("const self = this;", f"const {js(m.args.args[0].arg)} = this;") if i == 0 else t for i, t in enumerate(text)]
            self.lines.extend(text)
            self.w("}")
        if sigs:
            self.w("static $sigs: Record<string, string> = { " + ", ".join(f"{prop(k)}: {q(v)}" for k, v in sigs.items()) + " };")
        self.in_class = outer_class
        self.ind -= 1
        self.w("}")
        for name, x in wrapped:
            self.w(f"$.decorate({js(s.name)}, {q(name)}, {self.e(x)});")

    def field_default(self, v):
        if isinstance(v, ast.Call) and ast.unparse(v.func).endswith("field"):
            for k in v.keywords:
                if k.arg == "default_factory":
                    return f"$.callf({self.e(k.value)}, [])"
                if k.arg == "default":
                    return self.e(k.value)
        return self.e(v)


def split_params(ps):
    """Split a parameter list on its top-level commas."""
    out, depth, cur, quote = [], 0, "", None
    for c in ps:
        if quote:
            quote = None if c == quote else quote
        elif c in "\"'`":
            quote = c
        elif c in "([{":
            depth += 1
        elif c in ")]}":
            depth -= 1
        elif c == "," and not depth:
            out.append(cur)
            cur = ""
            continue
        cur += c
    return out + [cur] if cur.strip() else out


def requests_only(m: Module):
    """Keep the half of a generated wrapper module that builds and sends the request.

    ``f(..., return_parsed=True, return_as_pandas=False)`` becomes ``f(...)`` returning the raw body: this
    package parses it (``parsed: true``) with the parser its own endpoint table names.
    """
    keep = []
    for s in m.tree.body:
        if isinstance(s, ast.ImportFrom) and (s.module or "").endswith("_parsers"):
            continue
        if isinstance(s, (ast.Assign, ast.AnnAssign)) and "_PARSER_COLUMNS" in ast.unparse(s).split("=")[0]:
            continue
        if isinstance(s, ast.FunctionDef):
            if is_overload(s):
                continue
            gone = {"return_parsed", "return_as_pandas"}
            pairs = [(a, d) for a, d in zip(s.args.kwonlyargs, s.args.kw_defaults) if a.arg not in gone]
            s.args.kwonlyargs, s.args.kw_defaults = [a for a, _ in pairs], [d for _, d in pairs]
            s.body = [x for x in s.body if not (isinstance(x, ast.If) and ast.unparse(x.test) == "return_parsed")]
            if any(isinstance(n, ast.Name) and n.id in gone for n in ast.walk(s)):
                raise Unsupported(f"{m.name}:{s.lineno}: a wrapper that uses return_parsed another way")
            m.functions[s.name] = Sig.of(s.args)
        keep.append(s)
    m.tree.body = keep


#: The module that mints the ``<competition>_<frame>`` functions, and the parser each listing it reads needs.
MINTERS = "basketball._competitions"
LISTINGS = {
    "fiba_gdap_editions": ("sportsdataverse.basketball.fiba_hub.fiba_gdap_parsers", "parse_fiba_gdap_editions"),
    "genius_competitions": ("sportsdataverse.basketball.genius.genius_parsers", "parse_genius_competitions"),
}
FLAGS = {"return_parsed", "return_as_pandas"}


class Minters(ast.NodeTransformer):
    """The minted functions without their help pages: ``_finish(fn, ...)`` is ``fn``, and each returns the raw body."""

    DOCS = {"_section", "_indent", "_doc", "_finish", "_BoundDoc", "_SEE_ALSO", "_FLAGS", "_PANDAS", "_KW", "_GENIUS_RAW"}

    def __init__(self):
        self.listing = 0  # inside a listing read through _cached

    def visit_Call(self, n):
        name = n.func.id if isinstance(n.func, ast.Name) else getattr(n.func, "attr", None)
        if name == "_finish":
            return self.visit(n.args[0])
        cached = name == "_cached"
        self.listing += cached
        self.generic_visit(n)
        self.listing -= cached
        n.keywords = [k for k in n.keywords if k.arg not in FLAGS]
        if self.listing and name in LISTINGS:  # this one is read as a table, so its body is parsed here
            where, parser = LISTINGS[name]
            return ast.copy_location(ast.Call(func=ast.Name(id=parser, ctx=ast.Load()), args=[n], keywords=[]), n)
        return n

    def visit_FunctionDef(self, n):
        a = n.args
        pairs = [(x, d) for x, d in zip(a.kwonlyargs, a.kw_defaults) if x.arg not in FLAGS]
        a.kwonlyargs, a.kw_defaults = [x for x, _ in pairs], [d for _, d in pairs]
        self.generic_visit(n)
        while True:  # locals only the help pages read
            used = {x.id for x in ast.walk(n) if isinstance(x, ast.Name) and isinstance(x.ctx, ast.Load)}
            body = [s for s in n.body if not self.unread(s, used)]
            if len(body) == len(n.body):
                return n
            n.body = body

    @staticmethod
    def unread(s, used):
        if not isinstance(s, ast.Assign) or len(s.targets) != 1:
            return False
        t = s.targets[0]
        if isinstance(t, ast.Tuple) and isinstance(s.value, ast.Tuple):
            keep = [(x, v) for x, v in zip(t.elts, s.value.elts) if x.id in used]
            t.elts, s.value.elts = [x for x, _ in keep], [v for _, v in keep]
            return not keep
        return isinstance(t, ast.Name) and t.id not in used


def minters(m: Module):
    """Rewrite ``_competitions.py`` for this package (see :class:`Minters`)."""
    names = lambda s: {getattr(s, "name", None), *(t.id for t in getattr(s, "targets", ()) if isinstance(t, ast.Name))}  # noqa: E731
    body = [s for s in m.tree.body if not names(s) & Minters.DOCS]
    m.tree.body = [Minters().visit(s) for s in body]
    if any(isinstance(n, ast.Name) and n.id in Minters.DOCS | FLAGS for n in ast.walk(m.tree)):
        raise Unsupported(f"{m.name}: a help page or return_parsed is used another way")
    imports = [ast.ImportFrom(module=w, names=[ast.alias(name=p)], level=0) for w, p in LISTINGS.values()]
    m.tree.body[1:1] = [ast.copy_location(ast.fix_missing_locations(i), m.tree.body[0]) for i in imports]


def minted(world, m: Module):
    """``(name, minter's entry key)`` of every function a ``*_competitions_runtime`` module spreads into itself."""
    kind = re.search(r'entries\("(\w+)"\)', ast.unparse(m.tree).replace("'", '"'))[1]
    reg = next(s for s in world.get(MINTERS + "_registry").tree.body if getattr(getattr(s, "target", None), "id", None) == "REGISTRY")
    maker = world.get(MINTERS)
    fns = {s.name: s for s in maker.tree.body if isinstance(s, ast.FunctionDef)}
    need: dict = {}

    def suffixes(fn):
        """The frames one minter makes, in its order, with the arguments each cannot do without."""
        local = {s.name: s for s in fn.body if isinstance(s, ast.FunctionDef)}
        for s in fn.body:
            if isinstance(s, ast.Assign) and isinstance(s.targets[0], ast.Subscript):
                f = local[s.value.id]
                need[s.targets[0].slice.values[1].value.lstrip("_")] = required(f)
            elif isinstance(s, ast.Expr) and isinstance(s.value, ast.Call):
                c = s.value
                if isinstance(c.func, ast.Name) and c.func.id in local:
                    need[c.args[1].value] = required(next(x for x in local[c.func.id].body if isinstance(x, ast.FunctionDef)))
                elif ast.unparse(c.func) == "out.update":
                    suffixes(fns[c.args[0].func.id])

    suffixes(fns[f"mint_{kind}"])
    return [(f"{e['prefix']}_{x}", e["key"], r) for e in ast.literal_eval(reg.value)[kind] for x, r in need.items()]


def required(f):
    """The arguments a function has no default for."""
    a = f.args.posonlyargs + f.args.args
    return [x.arg for x in a[: len(a) - len(f.args.defaults)]] + [x.arg for x, d in zip(f.args.kwonlyargs, f.args.kw_defaults) if d is None]


class World:
    """Every module being translated, plus those the TypeScript side provides by hand."""

    def __init__(self, root: Path, cfg: dict):
        self.root, self.hand = root, cfg["hand"]
        self.override = set(cfg.get("override", ()))  # functions and classes written by hand (src/py/overrides.ts)
        self.texts = cfg.get("texts", {})  # a Path of a folder of query files: its files, inlined
        self.wrappers = {f["wrappers"] for f in cfg["families"].values() if "wrappers" in f}
        self.mods: dict = {}
        self.dynamic: set = set()
        self.drop: dict = {}

    def is_module(self, name):
        p = self.root / "sportsdataverse" / name.replace(".", "/")
        return p.with_suffix(".py").exists() or (p / "__init__.py").exists()

    def get(self, name) -> Module:
        if name not in self.mods:
            self.mods[name] = load(self.root, name)
            if name in self.wrappers:
                requests_only(self.mods[name])
            if name == MINTERS:
                minters(self.mods[name])
        return self.mods[name]

    def find(self, name, attr):
        """The module that defines `attr`, following re-exports."""
        m = self.get(name)
        if attr in m.names:
            return m, attr
        for s in m.tree.body:
            if isinstance(s, ast.ImportFrom):
                for a in s.names:
                    if (a.asname or a.name) == attr:
                        full = s.module or ""
                        if s.level:
                            base = name.split(".")[: -s.level]
                            full = ".".join(["sportsdataverse", *base, *([full] if full else [])])
                        if not full.startswith("sportsdataverse"):
                            raise Unsupported(f"{name}.{attr} comes from {full}")
                        return self.find(full[len("sportsdataverse") :].lstrip("."), a.name)
        raise Unsupported(f"{name} has no {attr}")

    def init_sig(self, m: Module, cls):
        node = m.classes[cls]
        for s in node.body:
            if isinstance(s, ast.FunctionDef) and s.name == "__init__":
                return Sig.of(s.args, drop_self=True)
        deco = any("dataclass" in ast.unparse(d) for d in node.decorator_list)
        if deco or any(ast.unparse(b).endswith("NamedTuple") for b in node.bases):
            return Sig([s.target.id for s in node.body if isinstance(s, ast.AnnAssign)], None, [], None)
        base = self.base_of(m, node)
        return self.init_sig(*base) if base else None

    def base_of(self, m: Module, node):
        """The translated base class of a class: its module and name."""
        for b in node.bases:
            if isinstance(b, ast.Name):
                if b.id in m.classes:
                    return m, b.id
                try:
                    where, real = self.find(m.name, b.id)
                except Unsupported:
                    continue
                if where.name not in self.hand and real in where.classes:
                    return where, real
        return None

    def method_sig(self, m: Module, node, name, above=False):
        if not above:
            for s in node.body:
                if isinstance(s, ast.FunctionDef) and s.name == name and not is_overload(s):
                    return Sig.of(s.args, drop_self=True)
        base = self.base_of(m, node)
        if not base:
            return None
        if name == "__init__" and not any(isinstance(s, ast.FunctionDef) and s.name == name for s in base[0].classes[base[1]].body):
            return self.init_sig(*base)
        return self.method_sig(base[0], base[0].classes[base[1]], name)

    def attrs_of(self, em, node):
        """Attributes the base classes already declare."""
        out = set()
        for b in node.bases:
            if isinstance(b, ast.Name):
                imp = em.imports.get(b.id)
                try:
                    m, real = self.find(imp[1], imp[2]) if imp and imp[0] == "name" else (em.mod, b.id)
                except Unsupported:
                    continue
                c = m.classes.get(real)
                if c:
                    for n in ast.walk(c):
                        if isinstance(n, ast.Attribute) and isinstance(n.ctx, ast.Store) and getattr(n.value, "id", None) == "self":
                            out.add(n.attr)
        return out


def scan_dynamic(m: Module):
    """Function names used other than by a direct call with plain arguments."""
    out = set()
    direct = set()
    for n in ast.walk(m.tree):
        if isinstance(n, ast.Call):
            star = any(isinstance(a, ast.Starred) for a in n.args) or any(k.arg is None for k in n.keywords)
            if not star:
                direct.add(id(n.func))
    for n in ast.walk(m.tree):
        if id(n) in direct:
            continue
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load):
            out.add(n.id)
        elif isinstance(n, ast.Attribute) and isinstance(n.ctx, ast.Load):
            out.add(n.attr)
    return out


def render(world: World, name: str, ref: str) -> str:
    m = world.get(name)
    em = Emitter(m, world)
    lines = em.module()
    head = [
        f"// AUTO-GENERATED by tools/transpile/py2ts.py from sportsdataverse-py sportsdataverse/{name.replace('.', '/')}.py@{ref[:12]}: do not edit by hand.",
        "import * as $ from '../../py/rt.js';",
    ]
    if em.overrides:
        head.append("import * as overrides from '../../py/overrides.js';")
    for dep in sorted(em.used_modules):
        if dep == name:
            continue
        stem = world.get(dep).stem
        path = f"../../py/{world.hand[dep]}.js" if dep in world.hand else f"./{stem}.js"
        head.append(f"import * as m_{stem} from '{path}';")
    return "\n".join(head + [""] + lines) + "\n"


HERE = Path(__file__).resolve().parent
JS = HERE.parents[1]
OUT = JS / "src" / "generated" / "py"
LOCK = HERE / "LOCK.json"


def pin() -> str:
    """The sportsdataverse-py commit the vendored endpoint files are at."""
    return re.search(r"^\s+ref: ([0-9a-f]{40})$", (JS / "tools/codegen/vendor.yaml").read_text(encoding="utf-8"), re.M)[1]


def translate(root: Path, ref: str, only=("parsers", "runtime", "wrappers")) -> dict:
    """Every output file by name: the listed modules, and each module those use."""
    cfg = json.loads((HERE / "modules.json").read_text(encoding="utf-8"))
    roots = [m for f in cfg["families"].values() for k in only for m in ([f[k]] if isinstance(f.get(k), str) else f.get(k, []))]
    todo = [m for m in roots if m not in cfg["hand"]]
    world = World(root, cfg)
    seen: set = set()
    failed = []
    while True:  # a module's imports are known once it is rendered; render again until no new one appears
        for m in todo:
            if m not in seen:
                world.dynamic |= scan_dynamic(world.get(m))
        more = []
        files = {}
        for m in dict.fromkeys(todo):
            try:
                em = Emitter(world.get(m), world)
                em.module()
                files[world.get(m).stem + ".ts"] = render(world, m, ref)
                more += [d for d in em.used_modules if d not in cfg["hand"] and d not in todo and d not in more]
            except Unsupported as e:
                failed.append(str(e))
        if failed:
            raise SystemExit("not translated:\n" + "\n".join(dict.fromkeys(failed)))
        if not more:
            return files
        seen |= set(todo)
        todo += more


def digest(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def main(argv) -> int:
    ref = pin()
    repo = os.environ.get("SDV_PY_REPO")
    check = "--check" in argv
    lock = json.loads(LOCK.read_text(encoding="utf-8")) if LOCK.exists() else {}
    script = digest(Path(__file__).read_text(encoding="utf-8") + (HERE / "modules.json").read_text(encoding="utf-8"))
    have = {p.name: digest(p.read_text(encoding="utf-8")) for p in sorted(OUT.glob("*.ts"))}
    if check and not repo:
        bad = [n for n in sorted({*have, *lock.get("files", {})}) if have.get(n) != lock.get("files", {}).get(n)]
        if lock.get("ref") != ref:
            bad.append(f"the pin is {ref[:12]}, the files are from {str(lock.get('ref'))[:12]}")
        if lock.get("script") != script:
            bad.append("tools/transpile changed since the files were written")
        if bad:
            print("stale or edited by hand; run `npm run transpile`:\n" + "\n".join(bad))
        return 1 if bad else 0
    if not repo:
        raise SystemExit("set SDV_PY_REPO to a sportsdataverse-py checkout")
    head = subprocess.run(["git", "-C", repo, "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    if head != ref:
        raise SystemExit(f"{repo} is at {head[:12]}, not the pin {ref[:12]}")
    files = translate(Path(repo), ref)
    if check:
        bad = [n for n in sorted({*have, *files}) if have.get(n) != digest(files.get(n, ""))]
        print("\n".join(["stale:", *bad]) if bad else "up to date")
        return 1 if bad else 0
    OUT.mkdir(parents=True, exist_ok=True)
    for p in OUT.glob("*.ts"):
        if p.name not in files:
            p.unlink()
    for n, t in files.items():
        (OUT / n).write_text(t, encoding="utf-8", newline="\n")
    LOCK.write_text(json.dumps({"ref": ref, "script": script, "files": {n: digest(t) for n, t in sorted(files.items())}}, indent=1) + "\n", encoding="utf-8")
    print(f"{len(files)} modules")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
