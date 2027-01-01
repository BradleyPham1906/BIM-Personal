/* SPDX-License-Identifier: Apache-2.0 */
/**
 * prelude.js — the Python side (PY.1): one string, run first inside CPython. It talks to the host through one device,
 * /dev/cs: a call is one JSON request written there and its answer read back at once (the read is where the host may take
 * time: runner.js suspends the WebAssembly program until the answer is in). It builds the `cadcraft` module from the job's
 * tool list, runs the script with a line budget, and reports an error with the script's own line number.
 */
export const PRELUDE = String.raw`
import json as _json, math as _math, sys as _sys, builtins as _bi, os as _os, ast as _ast, types as _types, inspect as _inspect, traceback as _tb

_fd = _os.open('/dev/cs', _os.O_RDWR)
class _Stopped(BaseException):
    pass

def _rpc(*a):
    _os.write(_fd, _json.dumps(a, allow_nan=False).encode())
    parts = []
    while True:
        b = _os.read(_fd, 1 << 20)
        if not b: break
        parts.append(b)
    r = _json.loads(b''.join(parts))
    if 'e' in r: raise _HostError(r['e'])
    return r.get('r')

class _HostError(Exception):
    pass

_job = _rpc('job')
_FILE = _job.get('file') or 'script.py'

# ---- the cadcraft module: one function per tool of the app, made from the tool list
cadcraft = _types.ModuleType('cadcraft')
cadcraft.__doc__ = 'The tools of ' + str(_job.get('app') or 'this app') + ' as Python functions. cadcraft.tools() lists them; help(cadcraft.<name>) says what one does.'
class ToolError(Exception):
    """A tool refused or failed; the message is the tool's own."""
cadcraft.ToolError = ToolError
ToolError.__module__ = 'cadcraft'

def _call(name, payload):
    try:
        return _rpc('tool', name, payload)
    except _HostError as e:
        raise ToolError(str(e)) from None
    except (TypeError, ValueError) as e:
        raise ToolError('An argument cannot be sent to the app: ' + str(e)) from None

def _make(meta):
    params = []
    for a in meta['args']:
        params.append(_inspect.Parameter(a['py'], _inspect.Parameter.KEYWORD_ONLY, default=(_inspect.Parameter.empty if a['required'] else None)))
    sig = _inspect.Signature(params)
    names = {a['py']: a['name'] for a in meta['args']}
    def f(*args, **kw):
        bound = sig.bind(*args, **kw)
        payload = {names[k]: v for k, v in bound.arguments.items() if v is not None}
        return _call(meta['name'], payload)
    f.__name__ = meta['py']
    f.__qualname__ = meta['py']
    f.__doc__ = meta['doc']
    f.__module__ = 'cadcraft'
    f.__signature__ = sig
    return f

_METAS = _job['tools']
for _m in _METAS:
    setattr(cadcraft, _m['py'], _make(_m))

def _tools(group=None):
    """A list of the tools this app offers: [{'name', 'function', 'group', 'description'}]. group = 'read', 'edit', 'save' or 'export' keeps one kind."""
    return [{'name': m['name'], 'function': m['py'], 'group': m['group'], 'description': m['summary']} for m in _METAS if group is None or m['group'] == group]
_tools.__name__ = 'tools'
cadcraft.tools = _tools
cadcraft.app = _job.get('app')
cadcraft.inputs = dict(_job.get('inputs') or {})   # PY.3: what the person typed in the form of a script button (an empty dict when there is none)
_sys.modules['cadcraft'] = cadcraft

# ---- PY.2: an app's own Python helpers (cadcraft.part in World BIM Platform), sent with the job and run once here
for _i, _x in enumerate(_job.get('extras') or []):
    exec(compile(_x, '<cadcraft-extra-' + str(_i) + '>', 'exec'), {'__name__': 'cadcraft_extra', '__builtins__': _bi, 'cadcraft': cadcraft})

# ---- help(): the text of the docstring, printed (the stock help() opens a pager, which does not exist here)
def _help(obj=None):
    if obj is None:
        print('Type help(cadcraft.<name>) for a tool, or cadcraft.tools() for the list.')
        return
    name = getattr(obj, '__name__', type(obj).__name__)
    try: sig = str(_inspect.signature(obj))
    except Exception: sig = ''
    print('Help on ' + name + ':\n\n' + name + sig + '\n\n' + (_inspect.getdoc(obj) or ''))
_bi.help = _help

# ---- run the script
def _run(src, ns, budget):
    code = compile(src, _FILE, 'exec')
    count = [0, 0]
    def tr(frame, event, arg):
        if event == 'line':
            count[0] += 1
            if count[0] >= 1000:
                count[0] = 0
                count[1] += 1000
                if budget and count[1] >= budget: _rpc('budget', budget)   # the host ends the program here: nothing in Python can catch it
        return tr
    _sys.settrace(tr)
    try: exec(code, ns)
    finally: _sys.settrace(None)

# ---- Step (MW.437): one top-level statement at a time in this one interpreter, so every variable stays. Before each statement the host is
# asked to "pause" with its first and last line; the answer comes when the person presses Step or Run to the cursor (or Stop ends the run).
def _run_steps(src, ns, budget):
    tree = _ast.parse(src, _FILE, 'exec')
    off = _job.get('offset', 0)
    for node in tree.body:
        first = min([node.lineno] + [d.lineno for d in getattr(node, 'decorator_list', [])])
        _rpc('pause', first + off, node.end_lineno + off)
        code = compile(_ast.Module(body=[node], type_ignores=[]), _FILE, 'exec')
        exec(code, ns)

# ---- Notebook (MW.583): one interpreter runs cell after cell in one namespace. The host is asked for the next "cell" (and given what the
# last one gave); the answer comes when the person runs one. A cell's value is its last line when that line is an expression, as at a prompt.
def _short(v):
    try: s = v if isinstance(v, str) else repr(v)
    except BaseException: s = '<' + type(v).__name__ + '>'
    return s[:201]

# ---- MW.1503: a chart as a cell's value. Numbers stay numbers; at most 5000 rows are kept, taken evenly.
_CHART_KINDS = ('line', 'bar', 'scatter', 'pie')

def _plain(v):
    if v is None or isinstance(v, str): return v if v is None else v[:201]
    if isinstance(v, bool): return str(v)
    try:
        if isinstance(v, int) and -9007199254740992 <= v <= 9007199254740992: return int(v)
        f = float(v)
        return f if _math.isfinite(f) else None
    except Exception:
        return _short(v)

def _columns(v):
    head, rows = [], []
    if isinstance(v, dict):
        vals = list(v.values())
        if vals and all(isinstance(c, (list, tuple, range)) for c in vals):
            head = list(v)
            rows = [[c[i] if i < len(c) else None for c in vals] for i in range(max(len(c) for c in vals))]
        elif vals and all(isinstance(r, dict) for r in vals):
            for r in vals:
                for k in r:
                    if k not in head: head.append(k)
            rows = [[k] + [r.get(h) for h in head] for k, r in v.items()]
            head = ['name'] + head
        else:
            head, rows = ['name', 'value'], [[k, x] for k, x in v.items()]
    elif isinstance(v, (list, tuple, range)):
        if v and all(isinstance(r, dict) for r in v):
            for r in v:
                for k in r:
                    if k not in head: head.append(k)
            rows = [[r.get(h) for h in head] for r in v]
        elif v and all(isinstance(r, (list, tuple)) for r in v):
            head = [str(i + 1) for i in range(max(len(r) for r in v))]
            rows = [list(r) + [None] * (len(head) - len(r)) for r in v]
        else:
            head, rows = ['value'], [[x] for x in v]
    else:
        raise TypeError('chart() takes a list of rows or a dict of columns, not ' + type(v).__name__)
    return head[:31], [r[:31] for r in rows]

def _data(head, rows):
    total = len(rows)
    if total > 5000: rows = [rows[round(i * (total - 1) / 4999)] for i in range(5000)]
    return {'head': [_short(h) for h in head], 'rows': [[_plain(x) for x in r] for r in rows], 'total': total}

class _Chart:
    def __init__(self, spec): self.spec = spec
    def __repr__(self): return '<chart ' + self.spec['kind'] + ', ' + str(self.spec['data']['total']) + ' rows>'

def chart(rows_or_dict, kind='line', x=None, y=None, title=None):
    """A chart of rows (a list of dicts or lists) or of columns (a dict of lists). kind: 'line', 'bar', 'scatter' or 'pie'.
    x names the column along the bottom, y one column or a list of them; left out, they are picked from the data."""
    if kind not in _CHART_KINDS: raise ValueError("kind is one of 'line', 'bar', 'scatter', 'pie', not " + repr(kind))
    head, rows = _columns(rows_or_dict)
    if not head or not rows: raise ValueError('There is nothing to chart: no rows.')
    names = [_short(h) for h in head]
    def col(n):
        if _short(n) not in names: raise ValueError('There is no column ' + repr(n) + '; the columns are ' + ', '.join(names))
        return _short(n)
    spec = {'type': 'chart', 'kind': kind, 'data': _data(head, rows)}
    if x is not None: spec['x'] = col(x)
    if y is not None: spec['y'] = [col(n) for n in (y if isinstance(y, (list, tuple)) else [y])]
    if title is not None: spec['title'] = str(title)[:200]
    return _Chart(spec)

def _table(head, rows, total, raw):
    out = {'type': 'table', 'head': head, 'rows': rows, 'total': total}
    # a table that will be shown cut keeps its values too, so that its chart has every row
    if total > len(rows) or sum(len(x) + 1 for r in rows for x in r) > 20000:
        try: out['data'] = _data(*_columns(raw))
        except Exception: pass
    return out

def _shape(v):
    try:
        if isinstance(v, _Chart): return v.spec
        if isinstance(v, (list, tuple)) and v:
            top = v[:200]
            if all(isinstance(r, dict) for r in top):
                head = []
                for r in top:
                    for k in r:
                        if k not in head: head.append(k)
                head = head[:31]
                return _table([_short(h) for h in head], [[_short(r[h]) if h in r else '' for h in head] for r in top], len(v), v)
            if all(isinstance(r, (list, tuple)) for r in top):
                return _table(None, [[_short(x) for x in r[:31]] for r in top], len(v), v)
        return {'type': 'text', 'text': repr(v)[:20001]}
    except BaseException as e:
        return {'type': 'text', 'text': '<' + type(v).__name__ + '>'}

def _run_cell(src, ns, name, budget):
    count = [0, 0]
    def tr(frame, event, arg):
        if event == 'line':
            count[0] += 1
            if count[0] >= 1000:
                count[0] = 0
                count[1] += 1000
                if budget and count[1] >= budget: _rpc('budget', budget)
        return tr
    res = {}
    try:
        tree = _ast.parse(src, name, 'exec')
        last = None
        if tree.body and isinstance(tree.body[-1], _ast.Expr):
            last = _ast.Expression(body=tree.body.pop().value)
        code = compile(tree, name, 'exec')
        value = compile(last, name, 'eval') if last is not None else None
        _sys.settrace(tr)
        try:
            exec(code, ns)
            if value is not None:
                v = eval(value, ns)
                if v is not None:
                    ns['_'] = v
                    res['value'] = _shape(v)
        finally:
            _sys.settrace(None)
    except SystemExit:
        pass
    except BaseException as e:
        frames = [f for f in _tb.extract_tb(e.__traceback__) if f.filename == name]
        line = frames[-1].lineno if frames else None
        if isinstance(e, SyntaxError) and e.filename == name: line = e.lineno
        try: message = ''.join(_tb.format_exception_only(type(e), e)).strip().split('\n')[-1]
        except BaseException: message = type(e).__name__
        res['error'] = {'message': message[:2000], 'line': line}
    try:
        _sys.stdout.flush(); _sys.stderr.flush()
    except BaseException:
        pass
    return res

# ---- MW.1503: a cell as a graph of its steps. Its own ast says what each top-level statement reads and writes; nothing is run.
_MUTATORS = ('append', 'extend', 'insert', 'add', 'update', 'pop', 'popitem', 'remove', 'discard', 'sort', 'reverse', 'clear', 'setdefault')

def _root(node):
    while isinstance(node, (_ast.Attribute, _ast.Subscript, _ast.Starred)): node = node.value
    return node.id if isinstance(node, _ast.Name) else None

class _Flow(_ast.NodeVisitor):
    """The names a statement needs from before it (reads) and the names it leaves set (writes), followed in the order it runs."""
    def __init__(self, modules=(), defined=()):
        self.reads, self.writes, self.defined, self.modules = {}, {}, set(defined), modules
    def read(self, n):
        if n not in self.defined: self.reads[n] = 1
    def write(self, n):
        self.writes[n] = 1
        self.defined.add(n)
    def all(self, nodes):
        for n in nodes:
            if n is not None: self.visit(n)
    def visit_Name(self, node):
        if isinstance(node.ctx, _ast.Load): self.read(node.id)
        else: self.write(node.id)
    def _changed(self, node):
        n = _root(node)
        if n is not None:
            self.read(n)
            self.write(n)
    def visit_Attribute(self, node):
        self.visit(node.value)
        if not isinstance(node.ctx, _ast.Load): self._changed(node)
    def visit_Subscript(self, node):
        self.visit(node.value)
        self.visit(node.slice)
        if not isinstance(node.ctx, _ast.Load): self._changed(node)
    def visit_Assign(self, node):
        self.visit(node.value)
        self.all(node.targets)
    def visit_AnnAssign(self, node):
        if node.value is not None:
            self.visit(node.value)
            self.visit(node.target)
    def visit_AugAssign(self, node):
        self.visit(node.value)
        if isinstance(node.target, _ast.Name):
            self.read(node.target.id)
            self.write(node.target.id)
        else: self.visit(node.target)
    def visit_NamedExpr(self, node):
        self.visit(node.value)
        self.visit(node.target)
    def visit_Call(self, node):
        self.generic_visit(node)
        f = node.func
        if isinstance(f, _ast.Attribute) and f.attr in _MUTATORS:
            n = _root(f.value)
            if n is not None and n not in self.modules: self.write(n)
    def visit_Import(self, node):
        for a in node.names: self.write(a.asname or a.name.split('.')[0])
    def visit_ImportFrom(self, node):
        for a in node.names:
            if a.name != '*': self.write(a.asname or a.name)
    def visit_For(self, node):
        self.visit(node.iter)
        self.visit(node.target)
        self.all(node.body + node.orelse)
    visit_AsyncFor = visit_For
    def visit_If(self, node):
        self.visit(node.test)
        before = set(self.defined)
        self.all(node.body)
        a, self.defined = self.defined, set(before)
        self.all(node.orelse)
        self.defined = a & self.defined
    def visit_ExceptHandler(self, node):
        if node.type is not None: self.visit(node.type)
        if node.name: self.write(node.name)
        self.all(node.body)
    def visit_MatchAs(self, node):
        self.generic_visit(node)
        if node.name: self.write(node.name)
    def visit_MatchStar(self, node):
        if node.name: self.write(node.name)
    def visit_MatchMapping(self, node):
        self.generic_visit(node)
        if node.rest: self.write(node.rest)
    def _inner(self, local, nodes):
        sub = _Flow(self.modules, self.defined | local)
        sub.all(nodes)
        for n in sub.reads: self.read(n)
        for n in sub.writes:
            if n not in local: self.write(n)
    def _comp(self, node, parts):
        self.visit(node.generators[0].iter)
        local = {x.id for g in node.generators for x in _ast.walk(g.target) if isinstance(x, _ast.Name)}
        rest = [g.iter for g in node.generators[1:]] + [c for g in node.generators for c in g.ifs]
        self._inner(local, rest + parts)
    def visit_ListComp(self, node): self._comp(node, [node.elt])
    visit_SetComp = visit_GeneratorExp = visit_ListComp
    def visit_DictComp(self, node): self._comp(node, [node.key, node.value])
    def _args(self, a):
        return {x.arg for x in a.posonlyargs + a.args + a.kwonlyargs + [a.vararg, a.kwarg] if x is not None}
    def visit_Lambda(self, node):
        self.all(node.args.defaults + node.args.kw_defaults)
        self._inner(self._args(node.args), [node.body])
    def _body(self, local, body):
        # what a def or a class body takes from outside: nothing it binds itself
        own = set(local)
        outer = set()
        for stmt in body:
            for x in _ast.walk(stmt):
                if isinstance(x, _ast.Global): outer.update(x.names)
                elif isinstance(x, _ast.Name) and not isinstance(x.ctx, _ast.Load): own.add(x.id)
                elif isinstance(x, (_ast.FunctionDef, _ast.AsyncFunctionDef, _ast.ClassDef)): own.add(x.name)
        sub = _Flow(self.modules, local)
        sub.all(body)
        for n in sub.reads:
            if n not in own or n in outer: self.read(n)
    def visit_FunctionDef(self, node):
        a = node.args
        self.all(node.decorator_list + a.defaults + a.kw_defaults)
        self._body(self._args(a) | {node.name}, node.body)
        self.write(node.name)
    visit_AsyncFunctionDef = visit_FunctionDef
    def visit_ClassDef(self, node):
        self.all(node.decorator_list + node.bases + [k.value for k in node.keywords])
        self._body({node.name}, node.body)
        self.write(node.name)

def _kind(node):
    if isinstance(node, (_ast.Assign, _ast.AugAssign, _ast.AnnAssign)): return 'assign'
    if isinstance(node, _ast.Expr): return 'call' if isinstance(node.value, _ast.Call) else 'expr'
    if isinstance(node, (_ast.For, _ast.AsyncFor, _ast.While)): return 'loop'
    if isinstance(node, (_ast.If, _ast.Match)): return 'cond'
    if isinstance(node, (_ast.FunctionDef, _ast.AsyncFunctionDef)): return 'def'
    if isinstance(node, _ast.ClassDef): return 'class'
    if isinstance(node, (_ast.Import, _ast.ImportFrom)): return 'import'
    return 'other'

def _flows(src):
    tree = _ast.parse(src, 'cell', 'exec')
    modules, out = set(), []
    for node in tree.body:
        f = _Flow(modules)
        f.visit(node)
        if isinstance(node, (_ast.Import, _ast.ImportFrom)): modules.update(f.writes)
        out.append((node, f))
    return out

def _graph(src, earlier):
    try:
        flows = _flows(src)
    except SyntaxError as e:
        return {'error': {'message': (type(e).__name__ + ': ' + str(e.msg))[:2000], 'line': e.lineno}}
    except BaseException as e:
        return {'error': {'message': type(e).__name__, 'line': None}}
    lines = src.splitlines()
    boxes = []
    for node, f in flows[:200]:
        first = min([node.lineno] + [d.lineno for d in getattr(node, 'decorator_list', [])])
        head = lines[node.lineno - 1].strip() if 0 < node.lineno <= len(lines) else ''
        if first == node.lineno and node.col_offset: head = (_ast.get_source_segment(src, node) or head).split('\n')[0]
        boxes.append({'line': first, 'end': node.end_lineno, 'kind': _kind(node), 'label': head[:80], 'reads': list(f.reads)[:60], 'writes': list(f.writes)[:60]})
    before = set()
    for text in earlier:
        try:
            for _, f in _flows(text): before.update(f.writes)
        except BaseException:
            pass
    used = {n for b in boxes for n in b['reads']}
    return {'boxes': boxes, 'more': max(0, len(flows) - 200), 'earlier': sorted(before & used),
            'builtin': sorted(n for n in used if n in _bi.__dict__ or n == 'chart'),
            'value': bool(flows) and isinstance(flows[-1][0], _ast.Expr)}

def _session():
    ns = {'__name__': '__main__', '__builtins__': _bi, 'chart': chart}
    reply, k = None, 0
    while True:
        c = _rpc('cell', reply)
        if c.get('graph'):
            try: reply = {'graph': _graph(c['src'], c.get('earlier') or [])}
            except BaseException as e: reply = {'graph': {'error': {'message': type(e).__name__, 'line': None}}}
            continue
        k += 1
        reply = _run_cell(c['src'], ns, 'cell-' + str(k), _job.get('budget') or 0)

def _main():
    if _job.get('session'):
        _session()
        return
    ns = {'__name__': '__main__', '__builtins__': _bi}
    try:
        (_run_steps if _job.get('step') else _run)(_job['src'], ns, _job.get('budget') or 0)
    except SystemExit:
        pass
    except BaseException as e:
        line = None
        frames = [f for f in _tb.extract_tb(e.__traceback__) if f.filename == _FILE]
        if frames: line = frames[-1].lineno
        if isinstance(e, SyntaxError) and e.filename == _FILE: line = e.lineno
        if line is not None: line += _job.get('offset', 0)
        out = ['Traceback (most recent call last):']
        for f in frames:
            out.append('  File "' + _FILE + '", line ' + str(f.lineno + _job.get('offset', 0)) + ', in ' + f.name)
            if f.line: out.append('    ' + f.line.strip())
        if isinstance(e, SyntaxError): out = ['  File "' + _FILE + '", line ' + str(line) + '', '    ' + (e.text or '').strip()]
        out.append(''.join(_tb.format_exception_only(type(e), e)).rstrip())
        _sys.stderr.write('\n'.join(out) + '\n')
        _rpc('error', {'message': ''.join(_tb.format_exception_only(type(e), e)).strip().split('\n')[-1], 'line': line, 'kind': 'error'})

_main()
`;
