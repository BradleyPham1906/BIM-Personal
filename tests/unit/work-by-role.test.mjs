import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine();

test('V374a: an app opened under a drawer leaves the drawer shut', () => {
  assert.equal(X.bimShellClears('takeoffcraft', 'browser', true), true);
  assert.equal(X.bimShellClears('bimcraft', 'civilcraft', true), true);
});
test('V374a: its button again, our own panels and a computer open the panel', () => {
  assert.equal(X.bimShellClears('bimcraft', 'bimcraft', true), false);
  assert.equal(X.bimShellClears('layers', 'browser', true), false);
  assert.equal(X.bimShellClears('bimcraft', 'browser', false), false);
});

/* ---- part B: the words people use at work (commands/words.js) ---- */
const list = (a) => Array.from(a);
const T = [[['punch list', 'snag'], ['P']], [['rebar', 'reinforcement'], ['F', 'W']], [['wall'], ['A']], [['retaining wall'], ['R', 'A']], [['cut and fill'], ['C']], [['truss'], ['S']]];
test('WO-01 bimWdFind: a phrase as it is typed, in any case and spacing', () => {
  const b = JSON.stringify(T);
  assert.deepEqual(list(X.bimWdFind('punch list', T)), ['P']);
  assert.equal(JSON.stringify(T), b, 'the input was changed');
  assert.deepEqual(list(X.bimWdFind('  Punch-List ', T)), ['P']);
  assert.deepEqual(list(X.bimWdFind('rebar', T)), ['F', 'W']);
});
test('WO-01 bimWdFind: the exact phrase first, then the one that begins so, then the one inside; no id twice', () => {
  assert.deepEqual(list(X.bimWdFind('retaining wall', T)), ['R', 'A'], 'exact R, A; wall inside gives A, there already');
  assert.deepEqual(list(X.bimWdFind('retaining wall drainage', T)), ['A', 'R'], 'both inside: the table\'s order');
  assert.deepEqual(list(X.bimWdFind('punch', T)), ['P']);
});
test('WO-01 bimWdFind: a plural is the same word, a part of a word is not', () => {
  assert.deepEqual(list(X.bimWdFind('snags', T)), ['P']); assert.deepEqual(list(X.bimWdFind('punch lists', T)), ['P']); assert.deepEqual(list(X.bimWdFind('truss', T)), ['S']);
  assert.deepEqual(list(X.bimWdFind('wallpaper', T)), []); assert.deepEqual(list(X.bimWdFind('drywall', T)), []);
});
test('WO-01 bimWdFind: a beginning needs three letters, and nothing typed is nothing found', () => {
  assert.deepEqual(list(X.bimWdFind('re', T)), []); assert.deepEqual(list(X.bimWdFind('reb', T)), ['F', 'W']);
  assert.deepEqual(list(X.bimWdFind('', T)), []); assert.deepEqual(list(X.bimWdFind(null, T)), []); assert.deepEqual(list(X.bimWdFind('and', T)), [], 'a word inside a phrase does not find it');
});
test('V374b: the line above the answers is for a phrase typed in full', () => {
  const N = [[['heat load'], ['C'], 'None.'], [['load'], ['A']]];
  assert.equal(X.bimWdNote('Heat loads', N), 'None.');
  assert.equal(X.bimWdNote('heat', N), ''); assert.equal(X.bimWdNote('load', N), ''); assert.equal(X.bimWdNote('', N), '');
});
/* the commands themselves are in the page's shell, which this engine has not; its aliases are read there by the browser check */
test('V374b: every word leads to a row of the search', () => {
  const have = new Set();
  X.HUB_BIM_TOOLS.rows.forEach((r) => have.add('craft:bim:' + r[3]));
  X.HUB_CRAFT_TOOLS.forEach((r) => have.add('craft:' + r[0] + ':' + r[2]));
  const lost = X.BIM_WORDS.flatMap((r) => list(r[1])).filter((id) => id.startsWith('craft:') && !have.has(id));
  assert.deepEqual(list(lost), []);
});
test('V374b: BimCraft\'s tools are each one row, none that it says is not built', () => {
  const R = X.HUB_BIM_TOOLS.rows, ids = R.map((r) => r[3]);
  assert.ok(R.length > 150); assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('duct') && !ids.includes('sync') && !ids.includes('titleblock'));
  assert.equal(X.hubBimToolItems().length, R.length);
});
test('V374b: Duct comes before Deduct, and letters in one of our own run-together names still count', () => {
  const bim = X.hubBimToolItems().find((i) => i.id === 'craft:bim:duct'), ded = X.hubCraftToolItems().find((i) => i.name === 'Deduct');
  assert.equal(X.bimCmdTier(bim, 'duct').tier, 0);
  assert.equal(X.bimCmdTier(ded, 'duct').tier, 7.5);
  assert.equal(X.bimCmdTier({ name: 'SUNSTUDY', aliases: [], desc: '', where: [], terms: '' }, 'study').tier, 4);
  assert.equal(X.bimCmdTier({ name: 'Electrical Devices', aliases: [], desc: '', where: [], terms: '', craft: {} }, 'dev').tier, 4);
});
test('V374b: a BimCraft tool that one of our commands opens is that command', () => {
  const a = X.hubBimActs();
  assert.equal(a.wall, 'bim:wall'); assert.equal(a.duct, undefined);
});

/* ---- part C: feet, and feet and inches (properties/units-text.js, units-project.js) ---- */
const near = (a, b, m) => assert.ok(typeof a === 'number' && Math.abs(a - b) < 1e-9, (m || '') + ' ' + a + ' is not ' + b);
/* ---- WO-02 ---- */
test('WO-02 bimUnRead: a bare number is in the unit set, inches for feet and inches', () => {
  const f = X.bimUnRead;
  near(f('3.5', 'm'), 3.5); near(f('350', 'cm'), 3.5); near(f('3500', 'mm'), 3.5); near(f('10', 'ft'), 3.048); near(f('10', 'ft-in'), 0.254); near(f('-2', 'm'), -2); near(f(' .5 ', 'm'), 0.5);
});
test('WO-02 bimUnRead: a unit that is written wins over the one that is set', () => {
  const f = X.bimUnRead;
  near(f('3 m', 'ft-in'), 3); near(f('3000mm', 'ft'), 3); near(f('30 CM', 'm'), 0.3); near(f('10 ft', 'm'), 3.048); near(f("10'", 'mm'), 3.048); near(f('6"', 'm'), 0.1524); near(f('6 in', 'm'), 0.1524);
});
test('WO-02 bimUnRead: feet, inches and fractions, as a drawing writes them', () => {
  const f = X.bimUnRead;
  near(f("12'-6 1/2\"", 'ft-in'), 3.8227); near(f("12' 6", 'ft-in'), 3.81); near(f("12'6", 'm'), 3.81); near(f("12.5'", 'ft-in'), 3.81); near(f('6 1/2"', 'ft-in'), 0.1651); near(f('1/2"', 'ft-in'), 0.0127); near(f('6 1/2', 'ft-in'), 0.1651);
  near(f("-2'-3\"", 'ft-in'), -0.6858, 'the minus is of the whole length'); near(f("12' 1/2\"", 'ft'), 3.6703);
});
test('WO-02 bimUnRead: what is not a length is null, never half read', () => {
  const f = X.bimUnRead;
  for (const s of ['', '  ', 'abc', '12abc', "12'6'", '1/0"', '3 4', '3 km', '--2', '1e3', null, undefined]) assert.equal(f(s, 'm'), null, JSON.stringify(s));
  assert.equal(f('6 1/2', 'm'), null, 'a fraction with no unit is only of inches');
});

/* ---- WO-03 ---- */
test('WO-03 bimUnText: feet and inches to a sixteenth, as the sister apps write them', () => {
  const f = X.bimUnText;
  assert.equal(f(3.8227, 'ft-in'), "12'-6 1/2\""); assert.equal(f(3.048, 'ft-in'), "10'-0\""); assert.equal(f(0.1524, 'ft-in'), "0'-6\""); assert.equal(f(0.0127, 'ft-in'), "0'-0 1/2\""); assert.equal(f(-1, 'ft-in'), "-3'-3 3/8\"");
  assert.equal(f(3.0479, 'ft-in'), "10'-0\"", '11 15.99/16 in is carried to the next foot'); assert.equal(f(-0.0001, 'ft-in'), "0'-0\"", 'no minus on nothing');
});
test('WO-03 bimUnText: the other units with their decimals, no needless zeros', () => {
  const f = X.bimUnText;
  assert.equal(f(3.048, 'ft', 2), '10 ft'); assert.equal(f(3.5, 'ft', 2), '11.48 ft'); assert.equal(f(3.5, 'm', 3), '3.5 m'); assert.equal(f(0.3, 'mm', 0), '300 mm'); assert.equal(f(100, 'm', 0), '100 m', 'the zeros of 100 stay'); assert.equal(f(-0.0001, 'm', 2), '0 m');
  assert.equal(f(NaN, 'm', 2), '\u2014'); assert.equal(f(null, 'ft-in'), '\u2014');
});
test('WO-03 and WO-02: what is written is read back, within a thirty-second of an inch', () => {
  const t = X.bimUnText, r = X.bimUnRead;
  for (let i = -40; i < 400; i++) { const m = i * 0.0371; assert.ok(Math.abs(r(t(m, 'ft-in'), 'ft-in') - m) <= 0.0254 / 32 + 1e-9, String(m)); }
});

/* ---- WO-04 ---- */
test('WO-04 bimUnStar: the length unit is set and everything else a person chose is kept', () => {
  const f = X.bimUnStar;
  assert.deepEqual(JSON.parse(f(null, 'm')), { v: 1, on: {}, star: { length: 'm' } });
  assert.deepEqual(JSON.parse(f('{"v":1,"on":{"area":["m2"]},"star":{"length":"mm","temperature":"degc"}}', 'ft-in')), { v: 1, on: { area: ['m2'] }, star: { length: 'ft-in', temperature: 'degc' } });
});
test('WO-04 bimUnStar: a broken entry starts again; a unit we do not know changes nothing', () => {
  const f = X.bimUnStar;
  for (const s of ['{', '[]', '7', '"m"', '{"on":3,"star":[]}']) assert.deepEqual(JSON.parse(f(s, 'ft')), { v: 1, on: {}, star: { length: 'ft' } }, s);
  assert.equal(f('{"v":1}', 'cubit'), '{"v":1}'); assert.equal(f(null, 'cubit'), null);
});

/* ---- C-12 ---- */
test('V374c: a phone\'s curly marks are feet and inches too', () => {
  near(X.bimUnRead('12\u2019 6\u201d', 'ft-in'), 3.81); near(X.bimUnRead('12\u2032-6\u2033', 'm'), 3.81);
});
test('V374c: a new project takes the starred unit, else feet and inches in a US English browser, else metres', () => {
  const f = X.bimUnNew;
  const is = (raw, lang, want) => assert.equal(JSON.stringify(f(raw, lang)), JSON.stringify(want), raw + ' ' + lang);
  is(null, 'en-US', { key: 'ft-in', dp: null, own: true }); is(null, 'en-GB', { key: 'm', dp: null, own: true }); is(null, undefined, { key: 'm', dp: null, own: true });
  is('{"star":{"length":"mm"}}', 'en-US', { key: 'mm', dp: null, own: true });
  is('{"star":{"length":"yd"}}', 'en-US', { key: 'ft-in', dp: null });
});
test('V374c: a project without the mark is not one that has set its unit', () => {
  X.bimApplyUnitState({ key: 'mm', dp: 1 }); assert.equal(JSON.stringify(X.A3D.units), '{"key":"mm","dp":1}');
  X.bimApplyUnitState(null); assert.equal(JSON.stringify(X.A3D.units), '{"key":"m","dp":null}');
  X.bimApplyUnitState({ key: 'cubit', own: true }); assert.equal(JSON.stringify(X.A3D.units), '{"key":"m","dp":null}', 'a unit it does not know is not a choice');
});
test('V374c: feet and inches in the fields, the read-outs and the areas; metres as they were', () => {
  const at = (k, g) => { X.bimApplyUnitState({ key: k, dp: null }); try { g(); } finally { X.bimApplyUnitState(null); } };
  at('ft-in', () => {
    assert.equal(X.bimDispLen(3.8227), "12'-6 1/2\""); assert.equal(X.bimFmtLen(3.8227), "12'-6 1/2\""); near(X.bimLenInputToMetres('10'), 0.254); near(X.bimLenInputToMetres("12'6-1/2\""), 3.8227, 'as AutoCAD writes it');
    assert.equal(X.bimUnAreaOr(100, '100 m2'), '1,076 ft\u00b2'); assert.equal(X.bimUnLotOr(30.48, 'x'), '100 ft'); assert.equal(X.bimDimLabelText(3.8227), "12'-6 1/2\"");
    assert.match(X.bimPropLen('Height', 3.8227, 'height'), /value="12'-6 1\/2&quot;"/, 'the inch mark does not end the field');
    assert.equal(JSON.stringify(X.bimGizmoParseValue('len2', "10',-6").v.map((n) => Math.round(n * 1e6) / 1e6)), '[3.048,-0.1524]');
  });
  at('ft', () => { assert.equal(X.bimDispLen(3.5), '11.48'); assert.equal(X.bimFmtLen(3.5), '11.48 ft'); near(X.bimLenInputToMetres('10'), 3.048); });
  at('m', () => { assert.equal(X.bimFmtLen(3.5), '3.5 m'); assert.equal(X.bimUnAreaOr(100, '100 m2'), '100 m2'); near(X.bimLenInputToMetres('2,5'), 2.5, 'a comma for a point'); assert.equal(X.bimLenInputToMetres('1,000'), null, 'a thousand or one: not guessed'); });
});
test('V374c: a point typed in feet and inches', () => {
  X.bimApplyUnitState({ key: 'ft-in', dp: null });
  try {
    const sk = { pts: [[1, 1]], liveDir: [1, 0] }, p = (s) => list(X.bimParseCoordInput(s, sk));
    near(p("10'")[0], 4.048); near(p('@6,1\'-6"')[0], 1.1524); near(p('@6,1\'-6"')[1], 1.4572); near(p("@10'<0")[0], 4.048); assert.equal(X.bimParseCoordInput("10'x", sk), null);
    assert.equal(X.bimUnTyped('10'), "10  =  0'-10\""); assert.equal(X.bimUnTyped("@1',6"), "@1',6  =  1'-0\", 0'-6\"");
  } finally { X.bimApplyUnitState(null); }
});

/* ---- WO-05 ---- */
const ROLES = [{ id: 'a', name: 'Architect', ws: 'build', tab: 'arch', does: [['Draw a wall', 'cad:WALL'], ['Print', 'cad:EXPORTPDF']] }, { id: 's', name: 'On site', ws: 'issue', tab: 'a3dannotate', does: [['Punch item', 'site:punch']] }];
test('WO-05 bimRoStart: a role\'s start, without a tool that is not there', () => {
  const b = JSON.stringify(ROLES), r = X.bimRoStart(ROLES, 'a', (x) => x !== 'cad:EXPORTPDF'); assert.equal(JSON.stringify(ROLES), b, 'the input was changed');
  assert.equal(r.id, 'a'); assert.equal(r.ws, 'build'); assert.equal(r.tab, 'arch'); assert.equal(JSON.stringify(r.does), '[["Draw a wall","cad:WALL"]]');
});
test('WO-05 bimRoStart: six at most, and a role it does not know is no role', () => {
  const f = X.bimRoStart, L = [{ id: 'x', name: 'X', ws: 'site', tab: 't', does: Array.from({ length: 9 }, (_, i) => ['n' + i, 'k' + i]) }];
  assert.equal(f(L, 'x', () => true).does.length, 6); assert.equal(f(L, 'x', (k) => k !== 'k0').does[0][1], 'k1', 'the missing one leaves room for the next'); assert.equal(f(L, 'zz', () => true), null); assert.equal(f(L, null, () => true), null);
});
test('V374d: eight roles, each on a workspace there is, with tools that are there', () => {
  const have = new Set(), ws = X.BIM_WORKSPACES.map((w) => w.id), R = X.BIM_ROLES; assert.equal(R.length, 8); assert.equal(new Set(R.map((r) => r.id)).size, 8);
  X.HUB_BIM_TOOLS.rows.forEach((r) => have.add('craft:bim:' + r[3])); X.HUB_CRAFT_TOOLS.forEach((r) => have.add('craft:' + r[0] + ':' + r[2]));
  R.forEach((r) => { assert.ok(ws.includes(r.ws), r.id); assert.ok(r.does.length >= 5 && r.does.length <= 6, r.id); r.does.forEach((d) => { if (/^craft:/.test(d[1])) assert.ok(have.has(d[1]), d[1]); }); });
});
test('V374d: the choice kept is a role, passed over, or not yet asked', () => {
  assert.equal(X.bimRoRead('mep', X.BIM_ROLES), 'mep'); assert.equal(X.bimRoRead('no', X.BIM_ROLES), 'no'); assert.equal(X.bimRoRead('pilot', X.BIM_ROLES), ''); assert.equal(X.bimRoRead(null, X.BIM_ROLES), '');
});
test('V374d: the heading reads as a sentence, and an id says who starts it', () => {
  const h = (id) => X.bimRoHead(X.BIM_ROLES.find((r) => r.id === id));
  assert.equal(h('arch'), 'Start as an architect'); assert.equal(h('civil'), 'Start as a civil engineer'); assert.equal(h('mep'), 'Start as an MEP engineer'); assert.equal(h('site'), 'Start on site');
  assert.deepEqual(list(X.bimRoKind('path:mass')), ['path', 'mass']); assert.deepEqual(list(X.bimRoKind('craft:civil:cmd:pipe')), ['cmd', 'craft:civil:cmd:pipe']);
});

/* ---- part E: the Field report on site (field/fr-site.js). Times are given in the runner's own zone, as the days are ---- */
const at = (day, h = 12) => new Date(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8), h).toISOString();
const H1 = 'h0123456789abcdef';
const mkItem = (title, day, o = {}) => { const it = X.frItemNew('Ann', at(day)); it.title = title; if (o.due) it.due = o.due; if (o.done) X.frSet(it, 'status', o.how || 'Closed', 'Ann', at(o.done)); if (o.photo) X.frPhoto(it, H1, 10, 10, 'Ann', '', at(o.photo)); return it; };
const report = (items, days = []) => ({ v: 1, items, days, edits: [] });
test('V374e frDaySum: one day on site, added up', () => {
  const d = X.frDayNew('Ann', '2026-12-28', 'F', at('2026-12-28')), r = X.frRowNew('crews', 'Ann'), gone = X.frRowNew('crews', 'Ann'); r.n = 8; gone.n = 5; gone.del = true; d.crews.push(r, gone); X.frPhoto(d, H1, 10, 10, 'Ann', '', at('2026-12-28'));
  const cut = mkItem('Cut', '2026-12-28'); cut.del = true;
  const R = report([mkItem('A', '2026-12-28'), mkItem('B', '2026-12-20', { done: '2026-12-28', photo: '2026-12-28' }), mkItem('C', '2026-12-29'), mkItem('D', '2026-12-01', { due: '2026-12-10' }), cut], [d]), b = JSON.stringify(R), s = X.frDaySum(R, '2026-12-28');
  assert.equal(JSON.stringify(R), b, 'the record was changed');
  assert.deepEqual([s.opened.length, s.closed.length, s.open, s.late, s.photos, s.reports, s.crew], [1, 1, 2, 1, 2, 1, 8]);
  assert.equal(X.frDaySumText(s), '1 opened, 1 closed, 2 still open, 1 late, 2 photos');
});
test('V374e frDaySum: what was open on that day, not what is open now; due that day is not late', () => {
  const R = report([mkItem('A', '2026-12-01', { due: '2026-12-10', done: '2026-12-30', how: 'Resolved' })]);
  assert.deepEqual([X.frDaySum(R, '2026-12-28').open, X.frDaySum(R, '2026-12-28').late], [1, 1]);
  assert.equal(X.frDaySum(R, '2026-12-10').late, 0); assert.equal(X.frDaySum(R, '2026-12-30').open, 0); assert.equal(X.frDaySum(R, '2026-11-30').open, 0);
  assert.equal(X.frDaySum(R, '2026-12-30').closed.length, 1, 'Resolved is done');
});
test('V374e frSiteLists: late first, then what is due, then the newest', () => {
  const R = report([mkItem('old', '2026-12-01'), mkItem('soon', '2026-12-02', { due: '2027-01-05' }), mkItem('late', '2026-12-03', { due: '2026-12-10' }), mkItem('new', '2026-12-04'), mkItem('done', '2026-12-01', { done: '2026-12-02' })]), L = X.frSiteLists(R);
  assert.deepEqual(Array.from(L.open, (x) => x.title), ['late', 'soon', 'new', 'old']); assert.deepEqual(Array.from(L.done, (x) => x.title), ['done']);
  assert.deepEqual(Array.from(X.frDueItems(R), (x) => x.title), ['late', 'soon']); assert.equal(X.frDueItems(null).length, 0);
});
test('V374e: a daily report keeps its deliveries, and one from before has none', () => {
  const d = X.frDayNew('Ann', '2026-12-28', 'F'); d.deliveries = 'Rebar, 4 t'; const old = X.frDayNew('Ann', '2026-12-27', 'F'); delete old.deliveries;
  const c = X.frClean(report([], [d, old])); assert.deepEqual(Array.from(c.days, (x) => x.deliveries).sort(), ['', 'Rebar, 4 t']);
  assert.match(X.frCsv(c, d.id), /Daily report,Deliveries,"Rebar, 4 t"/);
});
test('V374e frCsv: the list says who, by when and where', () => {
  const it = mkItem('Door sticks', '2026-12-20', { due: '2027-01-08' }); it.assignee = 'Joiner'; const L = X.frCsv(report([it]), '').trim().split('\r\n');
  assert.match(L[0], /Priority,Assigned to,Due,Raised,Raised by,Where,Photos$/); assert.match(L[1], /Normal,Joiner,2027-01-08,2026-12-2\dT[^,]+,Ann,,0$/); assert.equal(L[0].replace(/"[^"]*"/g, 'q').split(',').length, L[1].split(',').length);
});
test('V374e frWxUrl: the site\'s day; an old one from the archive; none for tomorrow or no site', () => {
  const u = X.frWxUrl(39.95258, -75.16522, '2026-12-24', '2026-12-25');
  assert.match(u, /^https:\/\/api\.open-meteo\.com\/v1\/forecast\?latitude=39\.95&longitude=-75\.17&start_date=2026-12-24&end_date=2026-12-24&/);
  assert.match(X.frWxUrl(1, 2, '2026-06-01', '2026-12-25'), /^https:\/\/archive-api\./);
  assert.equal(X.frWxUrl(1, 2, '2026-12-26', '2026-12-25'), null); assert.equal(X.frWxUrl(null, 2, '2026-12-24', '2026-12-25'), null); assert.equal(X.frWxUrl(1, 2, 'x', '2026-12-25'), null);
});
const wx = (o = {}) => { const a = (f) => Array.from({ length: 24 }, (_, i) => f(i)); return { utc_offset_seconds: -18000, hourly: Object.assign({ time: a((i) => '2026-12-24T' + String(i).padStart(2, '0') + ':00'), temperature_2m: a((i) => i), weather_code: a((i) => (i < 12 ? 3 : 61)), precipitation: a((i) => (i >= 12 ? 1 : 0)), snowfall: a(() => 0), wind_speed_10m: a((i) => (i === 3 ? 90 : i === 14 ? 32 : 10)), wind_direction_10m: a(() => 315) }, o) }; };
test('V374e frWxDay: a day gone by, in either unit', () => {
  const end = Date.parse('2026-12-26T00:00:00Z'), c = X.frWxDay(wx(), end, 'C'), f = X.frWxDay(wx(), end, 'F');
  assert.deepEqual([c.sky, c.precip, c.wind], ['Rain', '12.0 mm', 'to 32 km/h from the NW'], 'the night\'s gust is not the working day\'s');
  assert.deepEqual(JSON.parse(JSON.stringify(c.temps)), [{ time: '07:00', t: 7 }, { time: '12:00', t: 12 }, { time: '16:00', t: 16 }]);
  assert.deepEqual([f.precip, f.wind, f.temps[0].t], ['0.47 in', 'to 20 mph from the NW', 45]);
});
test('V374e frWxDay: today has the hours gone by, no more; nothing is nothing', () => {
  const r = X.frWxDay(wx(), Date.parse('2026-12-24T14:30:00Z'), 'C');
  assert.equal(r.sky, 'Overcast'); assert.equal(r.precip, 'None'); assert.equal(r.temps.length, 1);
  assert.equal(X.frWxDay(wx(), Date.parse('2026-12-24T04:00:00Z'), 'C'), null); assert.equal(X.frWxDay({}, 0, 'C'), null); assert.equal(X.frWxDay(null, 0, 'C'), null);
  assert.equal(X.frWxDay(wx({ snowfall: Array(24).fill(0.5) }), Date.parse('2026-12-26T00:00:00Z'), 'C').precip, '12.0 mm, 12.0 cm of snow');
});
test('V374e frWxFill: what a person typed stays, the credit goes with the words', () => {
  const d = X.frDayNew('Ann', '2026-12-24', 'C'), w = { sky: 'Rain', precip: 'None', wind: 'to 9 km/h', temps: [{ time: '07:00', t: 4 }] }; d.wind = 'Gusty at the crane';
  assert.equal(X.frWxFill(d, w, 'Ann'), 3); assert.equal(d.sky, 'Rain (Open-Meteo)'); assert.equal(d.wind, 'Gusty at the crane');
  assert.equal(X.frWxFill(d, Object.assign({}, w, { sky: 'Snow', temps: [{ time: '07:00', t: 1 }] }), 'Ann'), 2, 'its own words are brought up to date'); d.temps = [{ time: '09:00', t: 9 }]; d.sky = 'Hail';
  assert.equal(X.frWxFill(d, w, 'Ann'), 0); assert.equal(d.temps[0].t, 9);
});
test('V374e frDayPrintHtml: the day on paper, a teammate\'s text as text', () => {
  const d = X.frDayNew('Ann', '2026-12-28', 'F', at('2026-12-28')); d.delays = '<img src=x onerror=1>'; const h = X.frDayPrintHtml(report([mkItem('Door & frame', '2026-12-28', { photo: '2026-12-28' })], [d]), d, 'Tower', { [H1]: 'data:image/jpeg;base64,AA==' });
  assert.match(h, /&lt;img src=x/); assert.ok(!h.includes('<img src=x')); assert.match(h, /Door &amp; frame/); assert.match(h, /<img src="data:image\/jpeg/); assert.match(h, /Not signed/); assert.ok(!/@page\{size/.test(h), 'the printer\'s own paper');
});
test('V374e: a site item with a day is in Coming up, and the binder has the field report', () => {
  const now = new Date(2026, 11, 14, 9).getTime(), g = X.bimHomeAgenda(X.bimWfNew(), now, 0, [{ id: 'i1', title: 'Door', due: '2026-12-10' }, { id: 'i2', title: 'Far', due: '2027-03-01' }]);
  assert.deepEqual([g.items.length, g.items[0].kind, g.items[0].late], [1, 'field', true]);
  const b = X.frBinder(report([mkItem('Door', '2026-12-10')], [X.frDayNew('Ann', '2026-12-10', 'F')])), h = X.bimWfBinderHtml({ project: 'T', when: now, counts: [], schedules: [], points: [], w: X.bimWfNew(), field: b });
  assert.match(h, /Items on site/); assert.match(h, /Daily reports/); assert.match(h, /1 opened, 0 closed, 1 still open/); assert.equal(X.frBinder(null), null);
});
