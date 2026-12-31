// The horse and the boatman warn only of other hunters, and a trace burns red only for hunters of two teams.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { makeValley } from '../js/rules/valley.js'; import { makeSpace } from '../js/rules/space.js'; import { makeHunt } from '../js/rules/hunt.js';
const D = JSON.parse(readFileSync(new URL('../data/hunt.json', import.meta.url))), yard = makeValley(), space = makeSpace(yard);
const start = teams => { const H = makeHunt({ yard, space, D, seed: 4, dead: false }), L = teams.map(team => H.addMan(undefined, { team })), put = (m, x, z) => { m.x = x; m.z = z; m.y = space.floor(x, z, 30); m.hp = m.max; }; let cries = 0; const go = n => { for (let i = 0; i < n; i++) { H.step(L.map(m => ({ mx: 0, mz: 0, yaw: m.yaw, pitch: 0, b: 0 }))); cries += H.S.ev.filter(e => e.k === 'alarm').length; } const c = cries; cries = 0; return c; }; return { H, S: H.S, L, put, go }; };
test('the dead at a way out frighten neither the horse nor the boatman; hunters of another team do', () => {
  for (const boat of [false, true]) { const { H, S, L: [a, b, c], put, go } = start([0, 0, 1]), e = S.exits.find(q => !!q.boat === boat) || yard.exits.find(q => !!q.boat === boat); if (!S.exits.includes(e)) S.exits.push(e); put(a, e.x, e.z); put(b, e.x + 1, e.z); put(c, e.x > 0 ? e.x - 150 : e.x + 150, e.z);
    for (let k = 0; k < 3; k++) { const o = H.addDead(e.x + 2, e.z + 1 + k, 'villager'); o.st = 'chase'; o.foe = a.i; o.hp = 1e6; } a.bars = a.bars.map(() => 1e5); b.bars = b.bars.map(() => 1e5); assert.equal(go(400), 0, 'the dead, and the own team'); assert.ok(a.leave > 0 || a.away, 'the clock runs on');
    S.dead.length = 0; a.away = b.away = false; a.leave = b.leave = 0; put(a, e.x, e.z); put(c, e.x + 1, e.z + 1); assert.ok(go(60) >= 1, 'another team'); }
});
test('a trace burns red for hunters of two teams, not for one team, and not for who has searched it', () => {
  const { H, S, L: [a, b, c], put, go } = start([0, 0, 1]), t = S.clues[0], r = D.task.stir; put(a, t.x, t.z); put(b, t.x + 1, t.z); put(c, t.x > 0 ? t.x - r - 5 : t.x + r + 5, t.z); assert.deepEqual(H.hot(a), []);
  const o = H.addDead(t.x + 2, t.z, 'villager'); o.st = 'chase'; o.foe = a.i; assert.deepEqual(H.hot(a), [], 'the dead do not count'); S.dead.length = 0;
  put(c, t.x + (t.x > 0 ? -r + 4 : r - 4), t.z); assert.deepEqual(H.hot(a), [t.id]); assert.deepEqual(H.hot(c), [t.id]); assert.deepEqual(H.holes(c), []);
  H.know(0, t.id); assert.deepEqual(H.hot(a), []); assert.deepEqual(H.hot(b), []); assert.deepEqual(H.hot(c), [t.id]); assert.deepEqual(H.holes(c), [t.id]); assert.deepEqual(H.holes(a), []); c.alive = false; assert.deepEqual(H.hot(c), []);
});
