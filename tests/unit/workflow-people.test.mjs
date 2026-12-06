import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const T0 = Date.UTC(2026, 11, 6, 15, 0, 0);

test('V350d: contacts keep only plain addresses and numbers, sorted by name', () => {
  const w = E.bimWfNew();
  E.bimWfContactAdd(w, { name: 'Zoe Tran', role: 'Structural engineer', email: 'zoe@firm.example', phone: '+1 (215) 555-0100' });
  E.bimWfContactAdd(w, { name: 'adam Lee', email: 'not an address', phone: 'call me' });
  E.bimWfContactAdd(w, { name: '  ' });
  assert.deepEqual(w.contacts.map((c) => c.name), ['adam Lee', 'Unnamed contact', 'Zoe Tran']);
  const z = w.contacts[2], a = w.contacts[0];
  assert.equal(z.email, 'zoe@firm.example');
  assert.equal(z.phone, '+1 (215) 555-0100');
  assert.equal(a.email, '');
  assert.equal(a.phone, '');
});

test('V350d: email and call links: the project in the subject, encoded; the number without spaces', () => {
  const c = { email: 'zoe@firm.example', phone: '+1 (215) 555-0100' };
  assert.equal(E.bimWfMailto(c, 'Tower & Co: '), 'mailto:zoe@firm.example?subject=Tower%20%26%20Co%3A%20');
  assert.equal(E.bimWfMailto(c), 'mailto:zoe@firm.example');
  assert.equal(E.bimWfMailto({ email: '' }, 'x'), '');
  assert.equal(E.bimWfTel(c), 'tel:+1215555-0100');
  assert.equal(E.bimWfTel({ phone: '' }), '');
});

test('V350d: a call is logged with its contact\'s name, kept if the contact goes; both survive a stored file', () => {
  const w = E.bimWfNew();
  const id = E.bimWfContactAdd(w, { name: 'Zoe Tran' });
  assert.equal(E.bimWfCallAdd(w, { contact: 'w999', min: 5 }, T0), '', 'no such contact');
  const k = E.bimWfCallAdd(w, { contact: id, dir: 'in', min: '12.4', note: 'Beam sizes' }, T0);
  assert.deepEqual(w.calls[0], { id: k, contact: id, name: 'Zoe Tran', at: T0, dir: 'in', min: 12, note: 'Beam sizes' });
  E.bimWfRemove(w, 'contacts', id);
  const c = E.bimWfClean(JSON.parse(JSON.stringify(w)));
  assert.equal(c.contacts.length, 0);
  assert.equal(c.calls[0].name, 'Zoe Tran');
  assert.equal(E.bimWfClean({ v: 1, calls: [{ id: 'w2', dir: 'sideways', min: 9999 }] }).calls[0].dir, 'out');
  assert.equal(E.bimWfClean({ v: 1, calls: [{ id: 'w2', min: 9999 }] }).calls[0].min, 1440);
  assert.equal(E.bimWfChips(w, T0).find((x) => x.k === 'people').val, 'none yet');
  E.bimWfContactAdd(w, { name: 'B' });
  assert.equal(E.bimWfChips(w, T0).find((x) => x.k === 'people').val, '1, 1 call');
});

test('V350d: the Contacts tab: Email and Call only where there is an address or a number; the call form only with contacts', () => {
  const w = E.bimWfNew();
  const empty = E.bimWfPeopleHtml(w, 'P');
  assert.match(empty, /No contacts yet/);
  assert.doesNotMatch(empty, /data-wfform="call"/);
  E.bimWfContactAdd(w, { name: 'Zoe <Tran>', email: 'zoe@firm.example' });
  E.bimWfContactAdd(w, { name: 'Bo', phone: '555 0100' });
  const h = E.bimWfPeopleHtml(w, 'Tower');
  assert.match(h, /<b>Zoe &lt;Tran&gt;<\/b>/);
  assert.match(h, /href="mailto:zoe@firm.example\?subject=Tower%3A%20"/);
  assert.match(h, /href="tel:5550100"/);
  assert.equal((h.match(/>Email</g) || []).length, 1);
  assert.equal((h.match(/>Call</g) || []).length, 1);
  assert.match(h, /data-wfform="call"/);
  assert.match(h, /No calls logged yet/);
});
