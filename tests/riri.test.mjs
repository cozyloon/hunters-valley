// Riri Yaka: the bleeding, the false bodies, the footprints, poison, and what of it reaches the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeValley } from '../js/rules/valley.js';
import { makeSpace } from '../js/rules/space.js';
import { makeHunt, B } from '../js/rules/hunt.js';
import { pick } from '../js/rules/bosses.js';
import { showCopy, readCopy } from '../js/rules/wire.js';
const D = JSON.parse(readFileSync(new URL('../data/hunt.json', import.meta.url))), yard = makeValley(), space = makeSpace(yard);
const den = (seed = 4, gap = 9, o = {}) => { const H = makeHunt({ yard, space, D, dead: false, seed, boss: 'riri', ...o }), S = H.S, q = S.demon; let p = null; for (let a = 0; a < 40 && !p; a++) { const x = q.x + Math.cos(a) * gap, z = q.z + Math.sin(a) * gap; if (space.walkable(x, z) && space.sees(q.x, q.y + 1.5, q.z, x, q.y + 1.4, z)) p = { x, z, yaw: 0 }; } const m = H.addMan(p || { x: q.x + 3, z: q.z, yaw: 0 }); return { H, S, o: q, m }; };
const go = (H, n, b = 0) => { const L = []; for (let i = 0; i < n; i++) { H.step([{ mx: 0, mz: 0, yaw: H.S.men[0].yaw, pitch: 0, b }]); L.push(...H.S.ev.map(e => ({ ...e }))); } return L; }, tough = m => { m.bars = [1e6]; m.caps = [1e6]; m.hp = 1e6; };

test('both demons come, and the seed alone decides which', () => { const n = { mahasohona: 0, riri: 0 }; for (let s = 0; s < 400; s++) n[pick(s)]++; assert.ok(n.riri > 150 && n.mahasohona > 150, JSON.stringify(n)); assert.equal(makeHunt({ yard, space, D, dead: false, seed: 77 }).S.boss, makeHunt({ yard, space, D, dead: false, seed: 77, ghost: true }).S.boss); });
test('it comes for a hunter who stands still, makes them bleed and kills them, in every lair', () => { for (const seed of [1, 2, 3, 4, 5, 6]) { const { H, m } = den(seed), e = go(H, 60 * 45); assert.ok(e.some(q => q.k === 'demon' && q.what === 'shriek'), `seed ${seed} wakes`); assert.ok(!m.alive, `seed ${seed}: ${H.S.demon.st} at ${H.S.lair.name}`); assert.ok(e.some(q => q.k === 'hurt')); } });
test('it leaves bleeding wounds', () => { const { H, m } = den(); tough(m); for (let i = 0; i < 1200 && !m.bleed; i++) go(H, 1); assert.ok(m.bleed > 0); });
test('it falls apart into one real body and false ones; only the real one leaves prints', () => {
  const { H, S, o, m } = den(); tough(m); let most = 0, prints = 0; for (let i = 0; i < 60 * 30; i++) { for (const e of go(H, 1)) if (e.what === 'print') { prints++; assert.ok(Math.hypot(e.x - o.x, e.z - o.z) < 0.5); } most = Math.max(most, S.copies.length); for (const q of S.copies) assert.ok(space.floor(q.x, q.z, q.y) > -9 && Number.isFinite(q.x)); }
  assert.ok(most >= 2, 'copies ' + most); assert.ok(prints > 10);
});
test('a false body bursts at one shot and costs the demon nothing', () => {
  const { H, S, o, m } = den(); tough(m); for (let i = 0; i < 3000 && !S.copies.some(q => q.t > 0.3); i++) go(H, 1); const q = S.copies[0]; assert.ok(q); const hp = o.hp, n = S.copies.length; o.x = o.z = 0; m.x = q.x + 3; m.z = q.z; m.y = q.y; const t = H.meet(m.x, q.y + 1.1, m.z, -1, 0, 0, 6, 0.05, undefined, 0, 0); assert.equal(t, q); H.demon.pop(q, true); assert.equal(S.copies.length, n - 1); assert.equal(o.hp, hp); assert.deepEqual(readCopy(JSON.parse(JSON.stringify(showCopy(q)))).id, q.id);
});
test('poison hurts it most and holds it together, bleeding does nothing', () => {
  const lost = h => { const { H, S, o, m } = den(4, 9); tough(m); go(H, 5); const n = o.hp; o.part = 99; H.demon.afflict(h, 4, 0); for (let i = 0; i < 260; i++) H.demon.step(); return n - o.hp; }; assert.equal(lost('cut'), 0); assert.ok(lost('venom') > lost('burn') && lost('burn') > 40);
  const { H, S, o, m } = den(); tough(m); let any = false; for (let i = 0; i < 1500; i++) { o.venom = 1; o.hp = o.max; go(H, 1); any ||= S.copies.length > 0; } assert.ok(!any);
});
test('killed, its false bodies are gone, and it can be banished', () => { const { H, S, o, m } = den(); tough(m); for (let i = 0; i < 3000 && !S.copies.length; i++) go(H, 1); while (H.demon.melted()) go(H, 1); H.demon.wound(9999, 'body', 0, 0, 1, o.x, o.y, o.z, 'shot'); assert.equal(S.copies.length, 0); assert.equal(S.task, 'banish'); go(H, 200); assert.equal(o.st, 'ash'); m.x = o.x + 1; m.z = o.z; m.y = o.y; go(H, 3); go(H, 200, B.USE); assert.equal(S.task, 'rite'); });
test('Demon Sight works while running, and a blade in hand is a little faster', () => {
  const run = (slot, b) => { const H = makeHunt({ yard, space, D, dead: false, task: false }), s = yard.starts[1], m = H.addMan({ x: s.x, z: s.z, yaw: s.yaw || 0 }); m.slot = m.next = slot; for (let i = 0; i < 60; i++) H.step([{ mx: 0, mz: 0, yaw: m.yaw, pitch: 0, b: 0 }]); let v = 0; for (let i = 0; i < 80; i++) { H.step([{ mx: 0, mz: 1, yaw: m.yaw, pitch: 0, b: B.SPRINT | b }]); v = Math.max(v, m.speed); } return { v, m }; };
  const gun = run(0, 0), see = run(0, B.SIGHT), knife = run(2, 0); assert.ok(see.m.sight > 0.9 && see.m.sprint && Math.abs(see.v - gun.v) < 0.1); assert.ok(knife.v > gun.v * 1.05 && knife.v < gun.v * 1.15, `${gun.v} ${knife.v}`);
});
