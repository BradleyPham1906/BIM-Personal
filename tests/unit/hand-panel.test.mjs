/* V372 C-09: the hands panel, cleaner (src/js/engine/xr/hand-view.js; docs/work-orders/v372/SPEC.md part 9). The owner,
   2026-12-25: the panel "block certain stuff and i cant hide it". What it says in plain words, and when it is open,
   shrunk to one line, or showing the camera. Expected values come from the design the owner approved ("Build the
   panel"), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const hand = (user, z, o) => Object.assign({ user, z, pinch: false, palm: false }, o || {});

test('the state in plain words, with its dot', () => {
  const run = (hands) => ({ st: 'running', hands });
  assert.deepEqual(E.bimHvStatus(run({}), ''), { dot: 'idle', text: 'Show your hand to the camera' });
  // MediaPipe's 'left' is the user's right hand: the panel names the user's own
  assert.deepEqual(E.bimHvStatus(run({ left: hand('right', 0.452) }), ''), { dot: 'on', text: 'Right hand, 45 cm' });
  assert.equal(E.bimHvStatus(run({ left: hand('right', 0.45, { pinch: true }) }), '').text, 'Right hand, 45 cm, pinching');
  assert.equal(E.bimHvStatus(run({ left: hand('right', 0.45, { palm: true, pinch: true }) }), '').text, 'Right hand, 45 cm, palm to you');
  // two hands: the user's right first, whichever label MediaPipe gave it
  assert.equal(E.bimHvStatus(run({ right: hand('left', 0.5), left: hand('right', 0.4) }), '').text, 'Right hand, 40 cm; left hand, 50 cm');
  assert.equal(E.bimHvStatus(run({ left: hand('right', NaN) }), '').text, 'Right hand');
  // calibrating, starting, failed
  assert.deepEqual(E.bimHvStatus(run({ left: hand('right', 0.4) }), 'Hold one open hand'), { dot: 'busy', text: 'Hold one open hand' });
  assert.deepEqual(E.bimHvStatus({ st: 'starting', hands: {} }, ''), { dot: 'busy', text: 'Starting the camera...' });
  assert.deepEqual(E.bimHvStatus({ st: 'failed', hands: {}, err: 'no camera' }, ''), { dot: 'err', text: 'no camera' });
});

test('the tracker\'s numbers move under Settings', () => {
  assert.equal(E.bimHvInfo({ fps: 30, mode: 'page', delegate: 'none' }, { hand: null }), 'Tracker: 30 frames a second, in the page. Not calibrated yet.');
  assert.equal(E.bimHvInfo({ fps: 24, mode: 'worker', delegate: 'GPU' }, { hand: { k: 1 } }), 'Tracker: 24 frames a second, in a worker, GPU. Fitted to your calibrated hand.');
});

test('open, shrunk or showing the camera', () => {
  const V = (o) => E.bimHvView(Object.assign({ min: false, auto: true, seen: 0, settled: false, pcam: null, cal: false }, o));
  // the start: open, the camera shown until a hand has been tracked for a while
  assert.deepEqual(V({}), { min: false, cam: true, shrink: false, settled: false });
  assert.deepEqual(V({ seen: 1999 }), { min: false, cam: true, shrink: false, settled: false });
  // two seconds of a tracked hand: it shrinks itself, once, and the camera closes
  assert.deepEqual(V({ seen: 2000 }), { min: true, cam: false, shrink: true, settled: true });
  // opened by hand (auto off): it stays open, the camera stays closed once settled
  assert.deepEqual(V({ auto: false, seen: 5000, settled: true }), { min: false, cam: false, shrink: false, settled: true });
  // the hand lost afterwards: still settled, no camera of its own accord
  assert.deepEqual(V({ auto: false, seen: 0, settled: true }), { min: false, cam: false, shrink: false, settled: true });
  // kept shrunk from before
  assert.equal(V({ min: true, auto: false }).min, true);
  // the camera as chosen this session wins over the automatic one
  assert.equal(V({ pcam: true, settled: true }).cam, true);
  assert.equal(V({ pcam: false }).cam, false);
  // calibrating opens the panel and shows the camera, whatever was chosen; it never shrinks itself then
  assert.deepEqual(V({ min: true, auto: false, pcam: false, cal: true }), { min: false, cam: true, shrink: false, settled: false });
  assert.deepEqual(V({ cal: true, seen: 9000 }), { min: false, cam: true, shrink: false, settled: true });
});
