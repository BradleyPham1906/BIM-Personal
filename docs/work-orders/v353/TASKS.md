# V353 work orders: Tools and definitions, the plug-in unit

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/commands/definitions.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v353/v353.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v353/v353.test.mjs
    node --check src/js/engine/commands/definitions.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimSchemaCheck(s, v, path)`

- **It must:** SPEC 5 WO-01: checks a value v against a JSON Schema subset s and returns a list of messages ([] when it fits), each prefixed by its path (path || ''). No schema (not an object): []. When s has `enum` and v is not in it: [path + ': not one of ' + the values joined by ', '] and stop. type number or integer: a finite number, else [path + ': a number is needed'] and stop; integer also needs a whole number (': a whole number is needed'); minimum (': at least ' + min) and maximum (': at most ' + max). string (': text is needed'), boolean (': true or false is needed'). array: else ': a list is needed' and stop; minItems (': at least N items'); items checked for each element with path + '[i]'. object (not an array): else ': an object is needed' and stop; each name in required missing as an own property: (path ? path + '.' : '') + name + ': missing'; each own property also in properties checked with path (path ? path + '.' : '') + name. Example: ({type: 'number', minimum: 1}, 0) gives [': at least 1'].
- **May use:** nothing.
- **Files:** `src/js/engine/commands/definitions.js`, `docs/work-orders/v353/v353.test.mjs`
- **Budget:** 54
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v353/v353.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-02 [Cline] `bimToolCheck(d)`

- **It must:** SPEC 5 WO-02: checks a tool definition, in this order: not an object {error: 'not a tool'}; name a string matching /^[a-z][a-z0-9_]{0,63}$/ else {error: 'bad name'}; description a non-empty string else {error: 'no description'}; group 'read' or 'edit' else {error: 'group is read or edit'}; inputSchema with type 'object' else {error: 'inputSchema must be an object schema'}. Otherwise {ok: true}.
- **May use:** nothing.
- **Files:** `src/js/engine/commands/definitions.js`, `docs/work-orders/v353/v353.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v353/v353.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimToolArgs(d, args)`

- **It must:** SPEC 5 WO-03: a copy of args' own properties ({} when args is missing), then for each own property of d.inputSchema.properties absent from the copy whose schema has a `default` (not undefined), that default; then bimSchemaCheck(d.inputSchema, copy, ''): {errors: the messages} when any, else {args: copy}. args is not changed. Example: a tool requiring bay with count defaulting to 4, given {bay: 6}, gives {args: {bay: 6, count: 4}}.
- **May use:** bimSchemaCheck (WO-01).
- **Files:** `src/js/engine/commands/definitions.js`, `docs/work-orders/v353/v353.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v353/v353.test.mjs`. **Score:** 0.

---

## [ ] WO-04 [Cline] `bimSemverCmp(a, b)`

- **It must:** SPEC 5 WO-04: compares two versions written major.minor.patch (each digits only, /^(\d+)\.(\d+)\.(\d+)$/): -1, 0 or 1, comparing the numbers in turn (so 1.10.0 is after 1.9.3); NaN when either is not in that form.
- **May use:** nothing.
- **Files:** `src/js/engine/commands/definitions.js`, `docs/work-orders/v353/v353.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v353/v353.test.mjs`. **Score:** 0.

---

## [ ] WO-05 [Cline] `bimDefCheck(d)`

- **It must:** SPEC 5 WO-05: checks a design definition, in this order, returning the first error: format !== 'design-definition' {error: 'not a design definition'}; id not matching /^[a-z0-9_-]+::[a-z0-9_-]+$/i {error: 'bad id'}; version not valid (bimSemverCmp(version, '0.0.0') is NaN) {error: 'bad version'}; inputs not an object {error: 'no inputs'}; for each own input name: not /^[a-z_][a-z0-9_]*$/i {error: 'bad input name ' + name}; its type not number, integer, string or boolean {error: 'input ' + name + ': type is number, integer, string or boolean'}; a default (not undefined) that bimSchemaCheck rejects {error: 'input ' + name + ': its default does not fit'}; outputs not an object {error: 'no outputs'}; body.kind not graph, rules or python {error: 'body kind is graph, rules or python'}. Otherwise {ok: true}.
- **May use:** bimSchemaCheck (WO-01), bimSemverCmp (WO-04).
- **Files:** `src/js/engine/commands/definitions.js`, `docs/work-orders/v353/v353.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v353/v353.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-06 [Cline] `bimDefFromHeader(src)`

- **It must:** SPEC 5 WO-06: reads a Python script's input lines as BimCraft writes them (its scripts.js): only the first 60 lines; a line matching /^#\s*input\s+([A-Za-z_][A-Za-z0-9_]*)\s*:\s*([a-z]+)(?:\(([^)]*)\))?\s*(?:=\s*([^|]*?))?\s*(?:\|\s*(.*))?$/ gives an input (name, type, argument, default, label); other lines are skipped. Types: number and integer -> {type} with, when the argument is present, minimum and maximum from 'a..b' (else {error: 'line N: range is a..b'}), and a default from Number (not finite -> {error: 'line N: default is not a number'}); text -> {type: 'string'} with the default as written; bool -> {type: 'boolean'}, default === 'true'; choice(a, b) -> {type: 'string', enum: the options trimmed} (no argument -> {error: 'line N: choice needs its options'}); anything else {error: 'line N: unknown type T'}. A default is set only when one is written (not empty); the label, trimmed, becomes description. N is the line's number from 1. Returns {inputs, order: the names in order}.
- **May use:** nothing.
- **Files:** `src/js/engine/commands/definitions.js`, `docs/work-orders/v353/v353.test.mjs`
- **Budget:** 48
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v353/v353.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-07 [Cline] `bimDefForm(inputs, order)`

- **It must:** SPEC 5 WO-07: the form's fields, in order (order when it is a non-empty list, else the inputs' own key order), skipping names with no input: {name, label: description or the name, control: 'select' when the input has an enum, 'checkbox' for boolean, 'text' for string, else 'number', step: 1 for integer else 'any', min: minimum, max: maximum, choices: the enum or null, value: the default}.
- **May use:** nothing.
- **Files:** `src/js/engine/commands/definitions.js`, `docs/work-orders/v353/v353.test.mjs`
- **Budget:** 21
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v353/v353.test.mjs`. **Score:** 0.

---

## [ ] C-08 [Claude] The registry and definitions

The registry, its mirror into BimCraft, definitions opened and shown as forms. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-09 [Claude] Python bodies

The runner proved outside the frame (or not), then Python bodies of definitions run on it.

---

## [ ] C-10 [Claude] The records

PIPELINE row 353, the engineering log, Notion.
