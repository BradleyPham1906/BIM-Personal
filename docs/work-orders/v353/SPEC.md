# V353 spec: Tools and definitions, the plug-in unit

Research: `docs/research/research-adaptive-layout.md` (part 4.5) and `docs/research/research-adaptive-layout/scripting-path.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- One tool registry in the app in MCP's tool shape (name, description, group read or edit, inputSchema), which V215's three SDK commands join; mirrored into BimCraft's frame when the BIM mode is open, so BimCraft's sealed Python sees the design side (decision 15).
- One definition format, the plug-and-play unit: format design-definition, id namespace::name, a semver version, typed inputs with defaults and ranges, outputs, and a body that is a graph, rules or Python (decision 16). The form in Properties is generated from the inputs (decision 11, 2026-11-15).
- A Python body may keep declaring its inputs as BimCraft's header lines; the app reads them into the same inputs (`# input name: type(range) = default | label`).
- Python bodies run on BimCraft's sealed CPython-for-WASI runner, never on Pyodide (decision 18); that runner's loading outside the frame is proved in Claude's C-09 before it is wired.

## 2. What it does for the user

Properties and the command palette: every design function the app exposes as a tool, with its inputs as a form; a Python script or a definition file brought in, checked, and shown as a form before it runs.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/commands/definitions.js` | new, after `js/engine/commands/command-catalogue.js` in `src/index.html` (header done) | 7 pure functions (part 5) | Cline, WO-01 to WO-07 |
| `docs/work-orders/v353/v353.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-08, C-09, C-10 |

## 4. Units

None: the functions check data, they compute no geometry.

## 5. Functions, `src/js/engine/commands/definitions.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimSchemaCheck(s, v, path)`**: checks a value v against a JSON Schema subset s and returns a list of messages ([] when it fits), each prefixed by its path (path || ''). No schema (not an object): []. When s has `enum` and v is not in it: [path + ': not one of ' + the values joined by ', '] and stop. type number or integer: a finite number, else [path + ': a number is needed'] and stop; integer also needs a whole number (': a whole number is needed'); minimum (': at least ' + min) and maximum (': at most ' + max). string (': text is needed'), boolean (': true or false is needed'). array: else ': a list is needed' and stop; minItems (': at least N items'); items checked for each element with path + '[i]'. object (not an array): else ': an object is needed' and stop; each name in required missing as an own property: (path ? path + '.' : '') + name + ': missing'; each own property also in properties checked with path (path ? path + '.' : '') + name. Example: ({type: 'number', minimum: 1}, 0) gives [': at least 1'].
- **WO-02 `bimToolCheck(d)`**: checks a tool definition, in this order: not an object {error: 'not a tool'}; name a string matching /^[a-z][a-z0-9_]{0,63}$/ else {error: 'bad name'}; description a non-empty string else {error: 'no description'}; group 'read' or 'edit' else {error: 'group is read or edit'}; inputSchema with type 'object' else {error: 'inputSchema must be an object schema'}. Otherwise {ok: true}.
- **WO-03 `bimToolArgs(d, args)`**: a copy of args' own properties ({} when args is missing), then for each own property of d.inputSchema.properties absent from the copy whose schema has a `default` (not undefined), that default; then bimSchemaCheck(d.inputSchema, copy, ''): {errors: the messages} when any, else {args: copy}. args is not changed. Example: a tool requiring bay with count defaulting to 4, given {bay: 6}, gives {args: {bay: 6, count: 4}}.
- **WO-04 `bimSemverCmp(a, b)`**: compares two versions written major.minor.patch (each digits only, /^(\d+)\.(\d+)\.(\d+)$/): -1, 0 or 1, comparing the numbers in turn (so 1.10.0 is after 1.9.3); NaN when either is not in that form.
- **WO-05 `bimDefCheck(d)`**: checks a design definition, in this order, returning the first error: format !== 'design-definition' {error: 'not a design definition'}; id not matching /^[a-z0-9_-]+::[a-z0-9_-]+$/i {error: 'bad id'}; version not valid (bimSemverCmp(version, '0.0.0') is NaN) {error: 'bad version'}; inputs not an object {error: 'no inputs'}; for each own input name: not /^[a-z_][a-z0-9_]*$/i {error: 'bad input name ' + name}; its type not number, integer, string or boolean {error: 'input ' + name + ': type is number, integer, string or boolean'}; a default (not undefined) that bimSchemaCheck rejects {error: 'input ' + name + ': its default does not fit'}; outputs not an object {error: 'no outputs'}; body.kind not graph, rules or python {error: 'body kind is graph, rules or python'}. Otherwise {ok: true}.
- **WO-06 `bimDefFromHeader(src)`**: reads a Python script's input lines as BimCraft writes them (its scripts.js): only the first 60 lines; a line matching /^#\s*input\s+([A-Za-z_][A-Za-z0-9_]*)\s*:\s*([a-z]+)(?:\(([^)]*)\))?\s*(?:=\s*([^|]*?))?\s*(?:\|\s*(.*))?$/ gives an input (name, type, argument, default, label); other lines are skipped. Types: number and integer -> {type} with, when the argument is present, minimum and maximum from 'a..b' (else {error: 'line N: range is a..b'}), and a default from Number (not finite -> {error: 'line N: default is not a number'}); text -> {type: 'string'} with the default as written; bool -> {type: 'boolean'}, default === 'true'; choice(a, b) -> {type: 'string', enum: the options trimmed} (no argument -> {error: 'line N: choice needs its options'}); anything else {error: 'line N: unknown type T'}. A default is set only when one is written (not empty); the label, trimmed, becomes description. N is the line's number from 1. Returns {inputs, order: the names in order}.
- **WO-07 `bimDefForm(inputs, order)`**: the form's fields, in order (order when it is a non-empty list, else the inputs' own key order), skipping names with no input: {name, label: description or the name, control: 'select' when the input has an enum, 'checkbox' for boolean, 'text' for string, else 'number', step: 1 for integer else 'any', min: minimum, max: maximum, choices: the enum or null, value: the default}.

## 6. Order of the work

WO-01 to WO-07 in order. Then Claude: **C-08** the registry: `{name, group, title, description, inputSchema, outputSchema, run}` entries checked with `bimToolCheck`, run with `bimToolArgs` and one undo step per edit run; V215's `snapshot`, `select` and `toast` moved into it; the programme, layout, split grammar and massing tools registered; mirrored into BimCraft's frame with `window.bimcraftControl.tool(...)` when the BIM mode is loaded; definitions opened, checked with `bimDefCheck` and shown with `bimDefForm`; the test to tests/unit/; npm run modules; **C-09** an experiment: BimCraft's CPython-for-WASI runner (Apache-2.0, `runtime/bimcraft-app/0.13.0/.../addons/python/lib/`, `assets/vendor/cpython-wasi/`) loaded in the app's own worker and from `file://`; if it loads, its library research and the owner's approval under the library rule, then Python bodies wired; if not, Python bodies run inside the BIM mode's frame, as the research says; **C-10** the records.

## 7. Not in this phase

V230's model graph and V232's canvas on the registry and the format (their own phases, rewritten after this one); sharing definitions through the Hub (V216); Pyodide for user code (never).
