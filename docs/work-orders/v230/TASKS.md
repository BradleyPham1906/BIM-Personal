# V230 work orders: The model graph, on the registry
Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/commands/model-graph.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v230/v230.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v230/v230.test.mjs
    node --check src/js/engine/commands/model-graph.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimMgOrder(g)`

- **It must:** SPEC 5 WO-01: the node ids in an order where every node comes after the ones linked into it (Kahn's method: count each node's incoming links; a queue starts with the nodes that have none, in g.nodes order; take the first, add it, and for each link from it in g.links order lower its target's count, queueing the target when it reaches 0). null when not every node was placed (the links loop). Example: the test graph gives ['s1', 's2', 'n1', 'b1', 'a1', 'p1', 'a3', 'a2'], as BimCraft's `order` does.
- **May use:** nothing.
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 45
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0.

---

## [ ] WO-02 [Cline] `bimMgWouldCycle(g, from, to)`

- **It must:** SPEC 5 WO-02: true when a new link from -> to would close a loop: from === to, or from can be reached from to by following g.links forward.
- **May use:** nothing.
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimMgCheck(g, types)`

- **It must:** SPEC 5 WO-03: the first problem, in this order, or {ok: true}: g missing, format not 'model-graph' or version not 1 {error: 'not a model graph'}; nodes or links not arrays {error: 'nodes and links are lists'}; for each node at index i: id not a string matching /^[a-z][a-z0-9_-]{0,31}$/i {error: 'bad node id at ' + i}; an id seen before {error: 'duplicate node id ' + id}; type not an own property of types {error: 'unknown type ' + type + ' at ' + id}; then for each link at index i: from or to not a node {error: 'link ' + i + ' joins a missing node'}; out not among the from node type's outputs keys {error: 'link ' + i + ': ' + fromType + ' has no output ' + out}; in not among the to node type's inputs keys {error: 'link ' + i + ': ' + toType + ' has no input ' + in}; the input to + '.' + in already linked {error: 'input ' + to + '.' + in + ' has two links'}; then bimMgOrder null {error: 'the links loop'}.
- **May use:** bimMgOrder (WO-01).
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 90
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0+1+0+0+1+0 = 2.

---

## [ ] WO-04 [Cline] `bimMgDownstream(g, ids)`

- **It must:** SPEC 5 WO-04: the given ids and every node reachable from them by links, in bimMgOrder's order. Example: from ['n1'] in the test graph, ['n1', 'p1', 'a2'].
- **May use:** bimMgOrder (WO-01).
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0.

---

## [ ] WO-05 [Cline] `bimMgStamp(v)`

- **It must:** SPEC 5 WO-05: one text for a value, so equal inputs give equal stamps: null, undefined, NaN and infinities 'null'; a number String(v), with -0 as '0'; true and false 'true' and 'false'; a string JSON.stringify(v); an array '[' + each item's stamp joined by ',' + ']'; an object '{' + for each own key in sorted order whose value is not undefined, JSON.stringify(key) + ':' + its stamp, joined by ',' + '}'; anything else 'null'.
- **May use:** nothing (JSON.stringify for strings and keys).
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 45
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-06 [Cline] `bimMgDepth(v)`

- **It must:** SPEC 5 WO-06: how deep a value nests: 0 for a plain value; while v is an array, add 1 and step into its first item (an empty array stops there). [] is 1, [[1, 2]] is 2.
- **May use:** nothing.
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0.

---

## [ ] WO-07 [Cline] `bimMgRunNode(def, vals, budget)`

- **It must:** SPEC 5 WO-07: With the table `BIM_MG_DEPTH = {number: 0, text: 0, bool: 0, choice: 0, id: 0, point: 1, numbers: 1, ids: 1, texts: 1, points: 2, any: Infinity}` just above it: runs one node type over its input values with longest-list lacing. budget is {n, max} (default {n: 0, max: 10000}), shared through the recursion. The listed inputs are those whose kind is not any (an unknown kind counts as depth 0) and whose value nests deeper than the kind's depth (bimMgDepth(value) - depth > 0). None listed: add 1 to budget.n, throw Error('too many runs') when it passes budget.max, and return def.run(vals). Otherwise n = the longest listed list; for k from 0 to n - 1, a copy of vals with each listed input replaced by its item k (its last item when shorter; undefined when empty), run by bimMgRunNode with the same budget; the result is one object with, for each output key of def, the list of that key from each run (undefined where a run gave nothing). Examples: add over a [1, 3, 5, 7] and b [10, 20] gives {sum: [11, 23, 25, 27]}; a total node of kind numbers over [[1, 2], [3, 4, 5]] gives {sum: [3, 12]}; an empty list gives {sum: []}.
- **May use:** bimMgDepth (WO-06); the table BIM_MG_DEPTH (added with this task).
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 85
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0+1+0+0+1+0 = 2.

---

## [ ] WO-08 [Cline] `bimMgRun(g, types, cache, dirty)`

- **It must:** SPEC 5 WO-08: runs the graph: {error: 'the links loop'} when bimMgOrder is null. Otherwise a result {out: {}, errors: {}, ran: [], skipped: [], cache: {}}; for each node in that order: its values are, for each input of its type, the node's own v[key] when v has it, else the input's default; then each link into the node gives its input the from node's output (out[from][outKey]); when a node linking into it has an error, its error is 'upstream' and it is not run. Its stamp is bimMgStamp(values). When the node is not in dirty and cache[id] has the same stamp: out[id] and result.cache[id] are the cached ones and it goes in skipped. Otherwise bimMgRunNode(type, values): out[id] the outputs, result.cache[id] = {stamp, out}, and it goes in ran; when that throws, errors[id] is the error's message (String(e) when it has none), it goes in ran and nothing is cached for it. g and cache are not changed. Example: the test graph run twice with the first run's cache reruns only b1 (it failed); with n1 changed, it reruns n1, b1, p1 and a2.
- **May use:** bimMgOrder (WO-01), bimMgStamp (WO-05), bimMgRunNode (WO-07).
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 120
- **Test:** the cases named `WO-08 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0+1+0+0+1+0 = 2.

---

## [ ] WO-09 [Cline] `bimMgExprTokens(src)`

- **It must:** SPEC 5 WO-09: an expression's tokens, {tokens: [...]} or {error}. src null or undefined is ''. From the start, skipping white space: a number (/^(\\d+\\.?\\d*|\\.\\d+)([eE][+-]?\\d+)?/) gives {t: 'n', v: Number(text)}, but when a letter or _ follows right after it, {error: 'a unit or name right after a number at ' + that position}; a name (/^[A-Za-z_][A-Za-z0-9_]*/) gives {t: 'id', v}; an operator, two-character ones first (<= >= == != then - + * / % ^ < > ( ) ,) gives {t: 'op', v}; anything else {error: 'unexpected ' + the character + ' at ' + its position}.
- **May use:** nothing.
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 45
- **Test:** the cases named `WO-09 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-10 [Cline] `bimMgExprParse(src, names)`

- **It must:** SPEC 5 WO-10: With the table `BIM_MG_FUNCS` just above it, each function's least and most arguments: sin, cos, tan, asin, acos, atan, sqrt, exp, ln, log, abs, sign, ceil, floor, int [1, 1]; atan2, pow [2, 2]; round [1, 2]; min, max [1, 99]; if [3, 3]: the tokens from bimMgExprTokens (its error returned as is), read by recursive descent into {ast} or {error}: cond := sum (one of < <= > >= == != then sum)? gives {op, a, b}; sum := term (+ or - term)*; term := unary (* / or % unary)*, each left to right as {op, a, b}. unary := - unary gives {op: 'neg', a}; + unary gives the unary itself; else power. power := primary (^ unary)? gives {op: '^', a, b}, so -2^2 is -(2^2) and 2^-1 and 2^3^2 = 2^(3^2) read as BimCraft's do. primary: a number {num: v}; a name followed by ( is a call: a name not in BIM_MG_FUNCS {error: 'unknown function ' + name}; the arguments are conds separated by ','; then ')' or {error: 'a ) is missing'}; an argument count outside the table's range {error: name + '() takes ' + (least === most ? least : least + ' to ' + most) + ' values'}; it gives {fn: name, args}. The name pi gives {num: Math.PI}. Any other name, when names is a list that does not hold it, {error: 'unknown name ' + name}; else {name}. ( cond ) gives the cond, ')' missing {error: 'a ) is missing'}. No token left {error: 'the expression ends too soon'}; any other token {error: 'unexpected ' + its v}. No tokens at all {error: 'the expression is empty'}; tokens left after the cond {error: 'unexpected ' + the next token's v}. The first error found is the one given.
- **May use:** bimMgExprTokens (WO-09); the table BIM_MG_FUNCS (added with this task).
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 230
- **Test:** the cases named `WO-10 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0+2+0+0+2+0 = 4.

---

## [ ] WO-11 [Cline] `bimMgExprEval(ast, vars)`

- **It must:** SPEC 5 WO-11: the value of a parsed expression, {value} or {error}, as BimCraft's expr.js `evaluate` gives it, with E = 1e-9 and degrees for angles: {num} its number; {name} vars' own property, which must be a finite number, else {error: name + ' has no value'}. neg: minus its value. + - * as written; / and % with a zero divisor {error: 'division by zero'}; % is a - b * floor(a / b) (so -7 % 3 is 2); ^ is Math.pow, not finite {error: '^ does not give a number'}. Comparisons give 1 or 0 with tol = E * max(1, |a|, |b|): < is a < b - tol; <= is a <= b + tol; > is a > b + tol; >= is a >= b - tol; == is |a - b| <= tol; != its opposite. Functions: if evaluates its first argument and then only the second (not 0) or the third; sin, cos, tan of degrees, sin and cos below 1e-12 in size given as 0, tan where |cos| < 1e-12 {error: 'tan() of 90 degrees has no value'}; asin and acos outside -1 - E to 1 + E {error: 'asin() takes a value from -1 to 1'} (acos likewise), clamped, in degrees; atan and atan2(y, x) in degrees; sqrt below -E {error: 'sqrt() of a negative number has no value'}, else of max(0, x); pow as ^ ({error: 'pow does not give a number'}); exp not finite {error: 'exp does not give a number'}; ln and log (base 10) of x <= 0 {error: 'ln() takes a number above zero'} (log likewise); abs; sign -1, 0 or 1; ceil(x - E max(1, |x|)); floor(x + E max(1, |x|)); int truncates x + sign(x) E max(1, |x|); round(x, d): d a whole number 0 to 10 else {error: 'round(x, digits) needs whole digits from 0 to 10'}, f = 10^d, y = |x| f, r = floor(y + 0.5 + E max(1, y)), the value (x < 0 ? -r : r) / f, so halves round away from zero; min and max of their arguments. A final value that is not finite {error: 'the expression does not give a number'}.
- **May use:** the tree bimMgExprParse (WO-10) gives; nothing else.
- **Files:** `src/js/engine/commands/model-graph.js`, `docs/work-orders/v230/v230.test.mjs`
- **Budget:** 175
- **Test:** the cases named `WO-11 ...` in `docs/work-orders/v230/v230.test.mjs`. **Score:** 0+2+0+0+1+0 = 3.

---

## [ ] C-12 [Claude] The graph in the app

Every registered tool a node type, the built-ins, definitions as nodes, the graph saved with the project, run on change with its cache, edit tools through V228's generated elements (SPEC 6). The test to tests/unit/; npm run modules.

---

## [ ] C-13 [Claude] The records

PIPELINE row 230, the engineering log, the queue, Notion.
