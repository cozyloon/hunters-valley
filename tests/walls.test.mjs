// Nobody takes a thing through a wall, everything that can be taken can still be reached, hornets can be fought, and the sky follows from the seed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeYard } from '../js/rules/yard.js';
import { makeValley } from '../js/rules/valley.js';
import { makeSpace } from '../js/rules/space.js';
import { makeHunt, B } from '../js/rules/hunt.js';
import { weather, SKIES } from '../js/rules/weather.js';
const D = JSON.parse(readFileSync(new URL('../data/hunt.json', import.meta.url))), wide = makeValley(), land = makeSpace(wide), yard = makeYard(), space = makeSpace(yard), none = { mx: 0, mz: 0, yaw: 0, pitch: 0, b: 0 };
/** Places around (x, z) where somebody can stand on the same floor. */
const around = (x, y, z) => { const L = []; for (let r = 0.4; r <= 1.85; r += 0.2) for (let a = 0; a < 6.28; a += 0.4) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, p = { x: X, y: land.floor(X, Z, y + 0.3), z: Z }; if (Math.abs(p.y - y) > 1.3) continue; const q = { ...p }; if (!land.push(q, 0.28, 1.7)) L.push(p); } return L; };
const put = (m, p) => Object.assign(m, p, { vx: 0, vy: 0, vz: 0, near: null, act: '', ground: true });
const wall = (m, o) => { const x = o.x - m.x, z = o.z - m.z, l = Math.hypot(x, z) || 1; for (const up of [0.4, 0.9, 1.3, 1.6]) if (!land.ray(m.x, m.y + up, m.z, x / l, 0, z / l, l - 0.25)) return false; return true; };

test('every item and every trace can be taken from somewhere, and none of them through a wall', () => {
  const H = makeHunt({ yard: wide, space: land, D, dead: false, seed: 3 }), m = H.addMan({ x: 0, z: 0, yaw: 0 }), S = H.S, spots = wide.places.flatMap(p => p.clue.map(c => ({ k: 'clue', id: 0, place: p.key, x: c[0], y: land.floor(c[0], c[2], c[1] + 0.1), z: c[2] }))), items = [...S.finds]; let shut = 0;
  const tries = (o, list) => { let good = 0; S.finds = list === 'finds' ? [o] : []; S.clues = list === 'clues' ? [o] : []; for (const p of around(o.x, o.y, o.z)) { put(m, p); H.step([none]); const w = wall(m, o); if (m.near && m.near.id === o.id && ['clue', 'aid', 'rounds', 'blade'].includes(m.near.k)) { good++; assert.ok(!w, `${o.k} ${o.place || o.id} through a wall from ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`); } else if (w) shut++; } return good; };
  for (const o of items) assert.ok(tries(o, 'finds') > 2, `item ${o.id} ${o.k} at ${o.x}, ${o.z}`); for (const o of spots) assert.ok(tries(o, 'clues') > 2, `trace at ${o.place} ${o.x}, ${o.z}`); assert.ok(shut > 20, `${shut} places behind a wall were tried`);
});
const swarm = () => { const H = makeHunt({ yard, space, D, dead: false, task: false }), m = H.addMan({ x: 0, z: 30.5, yaw: 0 }), o = H.addDead(0, 20, 'swarm', 0), ev = [], run = (n, f = () => none) => { for (let i = 0; i < n; i++) { m.bars[0] = 1e6; o.st = o.st === 'gone' ? 'gone' : 'idle'; o.t = 0; H.step([f(i)]); ev.push(...H.S.ev.map(e => ({ ...e }))); } }; H.S.swarms.push({ id: 1, x: 0, y: 1.6, z: 26, foe: 0, by: o.id, t: 60, sting: 0.4, n: D.dead.swarm.cuts, off: 0 }); return { H, m, o, ev, run }; };
test('a blade cuts a swarm down in three cuts, and the rest are driven off after each', () => {
  const { H, m, o, ev, run } = swarm(); run(150, () => ({ ...none, b: B.THREE })); assert.ok(ev.some(e => e.k === 'hurt'), 'it stings first'); for (let k = 0; k < 9 && H.S.swarms.length; k++) run(75, i => ({ ...none, b: i === 2 ? B.FIRE : 0 })); const cuts = ev.filter(e => e.k === 'swarmed'); assert.equal(H.S.swarms.length, 0); assert.deepEqual(cuts.map(e => e.n), [2, 1, 0]); assert.ok(o.st !== 'gone' && o.sent > H.S.t, 'the carrier lives, and has to wait');
});
test('a blow the other way does nothing to a swarm, and fire ends it at once', () => {
  { const { H, m, ev, run } = swarm(); run(20, () => ({ ...none, yaw: Math.PI, b: B.THREE })); H.S.swarms[0].x = m.x; H.S.swarms[0].z = m.z - 1.2; H.S.swarms[0].off = 9; run(4, i => ({ ...none, yaw: Math.PI, b: i === 2 ? B.BUTT : 0 })); assert.ok(!ev.some(e => e.k === 'swarmed')); }
  { const { H, m, ev, run } = swarm(); H.S.fires.push({ id: 1, x: 0, y: m.y, z: 29.7, t: 20, by: 0 }); run(200); assert.equal(H.S.swarms.length, 0); assert.equal(ev.find(e => e.k === 'swarmed').how, 'fire'); }
});
test('half of the hunts are by day, a quarter at dusk and a quarter in the rain, and the same seed gives the same sky', () => { const n = {}; for (let i = 0; i < 3000; i++) n[weather(i * 7919)] = (n[weather(i * 7919)] || 0) + 1; for (const k of SKIES) { const want = k === 'day' ? 1500 : 750; assert.ok(Math.abs(n[k] - want) < 130, `${k} ${n[k]}`); } assert.equal(makeHunt({ yard, space, D, seed: 77 }).S.sky, weather(77)); });
