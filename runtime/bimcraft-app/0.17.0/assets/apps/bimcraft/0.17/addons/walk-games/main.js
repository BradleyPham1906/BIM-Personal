/* SPDX-License-Identifier: Apache-2.0 */
// Walk games (MW.1684): Find the keys and Tag, written with api.walk only (help/addon-api.md). Games are for fun: scores are not guarded.
import { WORDS } from './words.js';

const NAMES = ['Ada', 'Bo', 'Cleo'];
const COLORS = ['#3b82f6', '#16a34a', '#a855f7'];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function activate(api) {
  if (!api.walk) return;
  const t = (key, vars = {}) => {
    const s = api.t(key, vars);
    return s && s !== key ? s : (WORDS[key] || key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  };

  const chosen = new Map();   // Find the keys: character id → the key it is after
  api.walk.game({
    id: 'find-the-keys',
    name: t('keys.name'),
    howToPlay: t('keys.how'),
    setup(walk) {
      chosen.clear();
      const rooms = walk.places.rooms().filter((r) => r.point);
      const count = Math.max(5, Math.min(16, rooms.length * 2));
      for (let i = 0; i < count; i++) walk.things.put({ shape: 'key', color: '#f5b301', at: walk.places.freePoint(rooms[i % rooms.length].id) || rooms[i % rooms.length].point });
      const players = rooms.length >= 6 ? 3 : 2;
      for (let i = 0; i < players; i++) walk.characters.add({ name: NAMES[i], color: COLORS[i], speed: 700 });
      walk.clock.down(180);
    },
    onEvent(event, walk) {
      if (event.type === 'near' && event.thing) {
        walk.things.remove(event.thing.id);
        walk.board.add(event.who.id, 1);
        const left = walk.things.list().length;
        walk.say(t('keys.got', { name: event.who.name, n: left }));
        if (!left) walk.end();
      }
      if (event.type !== 'tick') return;
      const keys = walk.things.list();
      for (const c of walk.characters.list()) {
        const key = keys.find((k) => k.id === chosen.get(c.id));
        if (key && !(c.arrived && dist(c.at, key.at) > 650)) continue;
        // the nearest key nobody else is after, else the nearest one
        const taken = new Set([...chosen].filter(([id]) => id !== c.id).map(([, k]) => k));
        const list = keys.filter((k) => !taken.has(k.id));
        const next = (list.length ? list : keys).sort((a, b) => dist(c.at, a.at) - dist(c.at, b.at))[0];
        if (!next) continue;
        chosen.set(c.id, next.id);
        walk.characters.behave(c.id, 'goto', { point: next.at });
      }
    },
  });

  let it = null, rest = 0;   // Tag: the chaser, and until when it waits after a catch
  api.walk.game({
    id: 'tag',
    name: t('tag.name'),
    howToPlay: t('tag.how'),
    setup(walk) {
      const me = walk.walkers()[0];
      const rooms = walk.places.rooms().filter((r) => r.point);
      // the chaser starts in the room farthest from the walker
      const far = rooms.slice().sort((a, b) => (me ? dist(b.point, me.at) - dist(a.point, me.at) : 0))[0];
      it = walk.characters.add({ name: t('tag.it'), color: '#e5484d', speed: 1150, at: far.point, behavior: 'stand' });
      for (let i = 0; i < 2; i++) walk.characters.add({ name: NAMES[i], color: COLORS[i], speed: 900, behavior: 'flee' });
      rest = 3;   // a head start
      walk.clock.down(120);
    },
    onEvent(event, walk) {
      if (event.type === 'near' && event.character && event.who.kind === 'walker' && event.character.id !== it && !event.character.frozen) {
        walk.board.add(event.who.id, 1);
        walk.freeze(event.character.id, 5);
        walk.say(t('tag.touch', { name: event.who.name, other: event.character.name }));
      }
      if (event.type !== 'tick' || event.time < rest) return;
      const chaser = walk.characters.get(it);
      if (!chaser || chaser.frozen) return;
      if (chaser.behavior !== 'chase') walk.characters.behave(it, 'chase');
      const caught = walk.walkers().find((w) => !walk.frozen(w.id) && dist(w.at, chaser.at) < 800);
      if (!caught) return;
      walk.freeze(caught.id, 5);
      walk.board.add(caught.id, -1);
      walk.board.add(it, 1);
      walk.say(t('tag.caught', { name: caught.name }));
      // the chaser steps back to a room of its own while the caught one is held, then comes again
      walk.characters.behave(it, 'goto', { point: walk.places.freePoint() || chaser.at });
      rest = event.time + 7;
    },
  });
}
