// Mohini and Kalu Kumaraya: how they come, what hides them, what holds them, what hurts them most, and what of it reaches the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeValley } from '../js/rules/valley.js';
import { makeSpace } from '../js/rules/space.js';
import { makeHunt, B } from '../js/rules/hunt.js';
import { pick, spotOf } from '../js/rules/bosses.js'; import { weather, turned, ROUNDS } from '../js/rules/weather.js';
import { showDemon, readDemon } from '../js/rules/wire.js';
const D = JSON.parse(readFileSync(new URL('../data/hunt.json', import.meta.url))), yard = makeValley(), space = makeSpace(yard);
const den = (boss, seed = 4, gap = 9) => { const H = makeHunt({ yard, space, D, dead: false, seed, boss }), S = H.S, q = S.demon; let p = null; for (let a = 0; a < 40 && !p; a++) { const x = q.x + Math.cos(a) * gap, z = q.z + Math.sin(a) * gap; if (space.walkable(x, z) && space.sees(q.x, q.y + 1.5, q.z, x, q.y + 1.4, z)) p = { x, z, yaw: 0 }; } const m = H.addMan(p || { x: q.x + 3, z: q.z, yaw: 0 }); return { H, S, o: q, m }; };
const go = (H, n, b = 0) => { const L = []; for (let i = 0; i < n; i++) { H.step([{ mx: 0, mz: 0, yaw: H.S.men[0].yaw, pitch: 0, b }]); L.push(...H.S.ev.map(e => ({ ...e }))); } return L; }, tough = m => { m.bars = [1e6]; m.caps = [1e6]; m.hp = 1e6; }, until = (H, f, n = 3600) => { const L = []; for (let i = 0; i < n && !f(); i++) L.push(...go(H, 1)); return L; };
const BOTH = ['mohini', 'kalu'];

test('the four demons take turns, and in twelve hunts each comes once under every sky', () => { const L = Array.from({ length: 48 }, (_, i) => turned(12 + (Math.random() * 1e9 | 0), i)), b = L.map(pick); for (let i = 0; i + 4 <= 48; i++) assert.equal(new Set(b.slice(i, i + 4)).size, 4, b.join()); for (let i = 0; i + ROUNDS <= 48; i++) assert.equal(new Set(L.slice(i, i + ROUNDS).map(s => pick(s) + weather(s))).size, 12); assert.equal(makeHunt({ yard, space, D, dead: false, seed: L[5], mode: 'clash' }).S.boss, b[5]); });
test('all four demons come, and the seed alone decides which', () => { const n = {}; for (let s = 0; s < 800; s++) n[pick(s)] = (n[pick(s)] || 0) + 1; assert.equal(Object.keys(n).length, 4); for (const k in n) assert.ok(n[k] > 140, JSON.stringify(n)); });
for (const boss of BOTH) {
  test(`${boss} comes for a hunter who stands still and kills them, in every lair`, () => { const at = new Set(); for (let seed = 1; seed < 9; seed++) { const { H, S, m } = den(boss, seed); at.add(S.lair.name); const e = until(H, () => !m.alive, 60 * 70); assert.ok(e.some(q => q.k === 'demon'), `seed ${seed} wakes`); assert.ok(!m.alive, `seed ${seed}: ${S.demon.st} at ${S.lair.name}`); } assert.ok(at.size > 2); });
  test(`${boss} never leaves the ground of the valley, and all that it does can be sent`, () => { for (const seed of [2, 5]) { const { H, S, o, m } = den(boss, seed); tough(m); const seen = new Set(); for (let i = 0; i < 60 * 60; i++) { H.step([{ mx: Math.sin(i / 90), mz: Math.cos(i / 140), yaw: i / 200, pitch: 0, b: 0 }]); seen.add(o.st); assert.ok(Number.isFinite(o.x + o.y + o.z + o.yaw + o.sp)); assert.ok(Math.abs(o.y - space.floor(o.x, o.z, o.y + 0.5)) < 1.6 || o.st === 'under', `${o.st} ${o.y}`); assert.equal(readDemon(JSON.parse(JSON.stringify(showDemon(o)))).st, o.st); } assert.ok(seen.size > 6, [...seen].join()); } });
  test(`${boss}, killed, can be banished`, () => { const { H, S, o, m } = den(boss); tough(m); go(H, 60); until(H, () => !H.demon.melted()); H.demon.wound(9999, 'body', 0, 0, 1, o.x, o.y, o.z, 'shot'); assert.equal(S.task, 'banish'); assert.equal(m.demons, 1); go(H, 200); assert.equal(o.st, 'ash'); m.x = o.x + 1; m.z = o.z; m.y = o.y; go(H, 3); go(H, 200, B.USE); assert.equal(S.task, 'rite'); });
}
const lost = (boss, h) => { const { H, o, m } = den(boss); tough(m); go(H, 5); const n = o.hp; o.fade = o.dive = 99; H.demon.afflict(h, 4, 0); for (let i = 0; i < 260; i++) H.demon.step(); return n - o.hp; };
test('fire hurts Mohini most, poison not at all', () => { assert.ok(lost('mohini', 'burn') > 2 * lost('mohini', 'cut')); assert.equal(lost('mohini', 'venom'), 0); });
test('bleeding hurts Kalu Kumaraya most', () => { assert.ok(lost('kalu', 'cut') > 2 * lost('kalu', 'venom') && lost('kalu', 'cut') > 2 * lost('kalu', 'burn')); });

test('Mohini poisons; unseen she weeps where she is, and the other voices come from where nobody is', () => {
  const { H, o, m } = den('mohini'); tough(m); let sick = false, weeps = 0, lures = 0; for (let i = 0; i < 60 * 60; i++) { const was = o.st; for (const e of go(H, 1)) { if (e.what === 'weep' && was === 'veil') { weeps++; assert.ok(Math.hypot(e.x - o.x, e.z - o.z) < 0.5); } if (e.what === 'lure') { lures++; assert.ok(Math.hypot(e.x - o.x, e.z - o.z) > 2, 'a false voice stands where she is'); } } sick ||= m.venom > 0; }
  assert.ok(sick); assert.ok(weeps > 4 && lures > 4, `${weeps} ${lures}`);
});
test('a shot that finds her unseen brings her back, and so does fire; burning she cannot fade', () => {
  for (const how of ['shot', 'fire']) { const { H, o, m } = den('mohini'); tough(m); until(H, () => o.st === 'veil'); assert.equal(o.st, 'veil'); if (how === 'shot') H.demon.wound(20, 'body', 0, 0, 1, o.x, o.y, o.z, 'shot'); else H.demon.ignite(); assert.equal(o.st, 'reel'); assert.ok(o.fade > 5); }
  const { H, o, m } = den('mohini'); tough(m); let any = false; for (let i = 0; i < 1500; i++) { o.burn = 1; o.hp = o.max; go(H, 1); any ||= o.st === 'veil'; } assert.ok(!any);
});
test('she comes out of hiding behind the hunter more often than not', () => { let n = 0, back = 0; for (const seed of [1, 2, 3, 4, 5, 6]) { const { H, o, m } = den('mohini', seed); tough(m); for (let i = 0; i < 60 * 40; i++) { const was = o.st; go(H, 1); if (was === 'veil' && o.st === 'grasp') { n++; if (Math.sin(m.yaw) * (o.x - m.x) + Math.cos(m.yaw) * (o.z - m.z) > 0) back++; } } } assert.ok(n > 5 && back > n / 2, `${back} of ${n}`); });

test('Kalu Kumaraya goes under as a shadow, cannot be hit there, and rises near the hunter', () => {
  let rises = 0; for (const seed of [1, 2, 3, 4, 5, 6]) { const { H, o, m } = den('kalu', seed, 12); tough(m); for (let i = 0; i < 60 * 30; i++) { const was = o.st; go(H, 1); if (o.st === 'under' && o.t > 0.05) { assert.ok(H.demon.melted()); assert.notEqual(H.meet(o.x + 2, o.y + 1.2, o.z, -1, 0, 0, 4, 0.05, undefined, 0, 0), o); } if (was === 'under' && o.st === 'rise') { rises++; assert.ok(Math.hypot(o.x - m.x, o.z - m.z) < 7); } } } assert.ok(rises > 5, 'rises ' + rises);
});
test('fire holds him: slow, and not into the ground; a shadow that runs into fire is thrown out', () => {
  const { H, S, o, m } = den('kalu', 4, 12); tough(m); let any = false, most = 0; go(H, 100); for (let i = 0; i < 900; i++) { S.fires = [{ id: 9000, x: o.x + 3, y: o.y, z: o.z, t: 9 }]; go(H, 1); any ||= o.st === 'under'; if (i > 60 && o.st === 'hunt') most = Math.max(most, o.sp); } assert.ok(!any); assert.ok(most < D.kalu.chase * 0.6, 'speed ' + most);
  S.fires = []; until(H, () => o.st === 'under'); assert.equal(o.st, 'under'); go(H, 9); S.fires = [{ id: 9001, x: o.x, y: o.y, z: o.z, t: 9 }]; until(H, () => o.st !== 'under', 60); assert.equal(o.st, 'daze');
});
test('he puts out the lamp that holds him, and it takes him a moment', () => {
  let out = 0; for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) { const { H, S, o, m } = den('kalu', seed); tough(m); const near = yard.lamps.map((l, i) => ({ l, i })).filter(q => !q.l.candles && !S.out.has(q.i) && Math.hypot(q.l.x - o.x, q.l.z - o.z) < 60)[0]; if (!near) continue; const n = S.out.size; let t = 0; for (let i = 0; i < 60 * 30 && S.out.size === n; i++) { go(H, 1); if (o.st === 'snuffing') t++; } if (S.out.size > n && t > 40) out++; } assert.ok(out > 1, 'lamps ' + out);
});

for (const boss of ['mahasohona', 'riri', 'mohini', 'kalu']) test(`${boss} goes home from the edge of its ground without a scream at whoever stands outside, and is not far from its mark on the map`, () => {
  const { H, S, o, m } = den(boss), K = D[{ mahasohona: 'demon' }[boss] || boss], [lx, lz] = S.lair.lair; tough(m); go(H, 90); let p = null; for (let a = 0; a < 200 && !p; a++) { const x = lx + Math.cos(a) * (K.leash + 1), z = lz + Math.sin(a) * (K.leash + 1), X = lx + Math.cos(a) * (K.leash + 8), Z = lz + Math.sin(a) * (K.leash + 8); if (space.walkable(x, z) && space.walkable(X, Z)) p = [x, z, X, Z]; } assert.ok(p);
  Object.assign(o, { x: p[0], z: p[1], y: space.floor(p[0], p[1], 3), st: 'hunt', t: 1, foe: 0 }); if ('fade' in o) o.fade = 99; if ('dive' in o) o.dive = 99; m.x = p[2]; m.z = p[3]; m.y = space.floor(p[2], p[3], 3); const cries = go(H, 240).filter(e => e.k === 'demon' && ['roar', 'shriek', 'wail', 'laugh'].includes(e.what)); assert.ok(cries.length < 2, cries.length + ' screams'); assert.ok(Math.hypot(o.x - lx, o.z - lz) < K.leash);
  S.task = 'kill'; assert.deepEqual(spotOf(S), { x: lx, z: lz }); S.task = 'banish'; assert.equal(spotOf(S), o); });
for (const boss of BOTH) test(`${boss} also hits a hunter who keeps walking away`, () => { let hits = 0; for (let seed = 1; seed < 6; seed++) { const { H, o, m } = den(boss, seed); tough(m); for (let i = 0; i < 60 * 40; i++) { const d = Math.hypot(o.x - m.x, o.z - m.z); H.step([{ mx: Math.floor(i / 150) % 2 ? 0.9 : -0.9, mz: d < 9 ? -1 : 0, yaw: Math.atan2(-(o.x - m.x), -(o.z - m.z)), pitch: 0, b: 0 }]); hits += H.S.ev.filter(e => e.k === 'hurt').length; m.bleed = m.venom = 0; } } assert.ok(hits > 14, hits + ' hits in 200 seconds'); });
