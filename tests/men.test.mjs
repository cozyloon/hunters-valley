// Hunters against hunters: where a shot meets, what the shooter saw, falling and being raised, and the two ways to play.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeYard } from '../js/rules/yard.js';
import { makeValley } from '../js/rules/valley.js';
import { makeSpace } from '../js/rules/space.js';
import { makeHunt, BODY, B } from '../js/rules/hunt.js';

const D = JSON.parse(readFileSync(new URL('../data/hunt.json', import.meta.url))), yard = makeYard(), space = makeSpace(yard), none = { mx: 0, mz: 0, yaw: 0, pitch: 0, b: 0 };
const two = (gap = 12, o = {}) => { const H = makeHunt({ yard, space, D, dead: false }), a = H.addMan({ x: 0, z: 31, yaw: 0 }, { team: 0, ...o }), b = H.addMan({ x: 0, z: 31 - gap, yaw: 0 }, { team: o.same ? 0 : 1 }); for (let i = 0; i < 60; i++) H.step([none, none]); return { H, a, b }; };
const at = (H, m, x, y, z) => ({ yaw: Math.atan2(-(x - m.x), -(z - m.z)), pitch: Math.atan2(y - H.eye(m), Math.hypot(x - m.x, z - m.z)) });
/** One aimed shot. y: height on the target; side: metres to its right. */
const shoot = (H, a, b, y, side = 0, low = 0, back = 0) => { const ev = []; for (let i = 0; i < 70; i++) { H.step([{ ...none, ...at(H, a, b.x + side, b.y + y, b.z), back, b: B.AIM | (i === 40 ? B.FIRE : 0) }, { ...none, b: low ? B.CROUCH : 0 }]); ev.push(...H.S.ev.map(e => ({ ...e }))); } return ev; };

test('every part of the body is hit where it is, standing and crouching', () => {
  for (const low of [0, 1]) for (const [zone, y, side] of [['head', BODY.head[low][0], 0], ['chest', (BODY.chest[low][0] + BODY.chest[low][1]) / 2, 0], ['belly', (BODY.belly[low][0] + BODY.belly[low][1]) / 2, 0], ['arms', (BODY.arms[low][0] + BODY.arms[low][1]) / 2, 0.25], ['legs', BODY.legs[low][1] * 0.5, 0]]) {
    const { H, a, b } = two(); const e = shoot(H, a, b, y, side, low), w = e.find(q => q.k === 'wound'); assert.equal(w?.zone, zone, `${zone} ${low}`); assert.equal(w.man, 1); const n = b.max - b.hp; if (zone !== 'head') assert.ok(Math.abs(n - D.guns.rifle.damage * D.men[zone]) < 4, `${zone} ${n}`); else assert.equal(b.alive, false); }
});
test('over a crouching head a shot goes by', () => { const { H, a, b } = two(); assert.ok(!shoot(H, a, b, 1.45, 0, 1).some(q => q.k === 'wound')); assert.equal(b.hp, b.max); });
test('who killed, with what and where, is told', () => { const { H, a, b } = two(20); const f = shoot(H, a, b, BODY.head[0][0]).find(q => q.k === 'fell'); assert.deepEqual([f.i, f.by, f.how, f.gun, f.zone, f.down], [1, 0, 'shot', 'rifle', 'head', false]); assert.ok(Math.abs(f.far - 20) <= 1, `${f.far}`); assert.equal(a.men, 1); });
test('a shot meets what the shooter saw, not where the other has run since', () => {
  for (const back of [0, 12]) { const { H, a, b } = two(12); let hit = false; const path = []; for (let i = 0; i < 90; i++) { path.push(b.x); const seen = path[Math.max(0, path.length - 1 - 12)]; H.step([{ ...none, ...at(H, a, seen, b.y + 1.3, b.z), back, b: B.AIM | (i === 60 ? B.FIRE : 0) }, { ...none, mx: 1 }]); if (H.S.ev.some(e => e.k === 'wound')) hit = true; } assert.equal(hit, back === 12, `back ${back}`); }
});
test('a teammate can raise the fallen, who loses a bar for good; without a teammate there is no way back', () => {
  const { H, a, b } = two(1.4, { same: 1 }); b.hp = 0; b.bars = [0.001, 0, 0, 0]; b.bleed = 1; H.step([none, none]); H.step([none, none]); assert.ok(!b.alive && b.down); assert.equal(a.near?.k, 'raise'); H.step([{ ...none, b: B.USE }, none]); assert.equal(a.act, 'raise'); for (let i = 0; i < D.task.raise * 60 + 5; i++) H.step([none, none]); assert.ok(b.alive && !b.down); assert.deepEqual(b.caps, [50, 50, 25, 0]); assert.equal(b.hp, 50); assert.equal(b.max, 125);
  const q = two(3); q.b.bars = [0.001, 0, 0, 0]; q.b.bleed = 1; for (let i = 0; i < 3; i++) q.H.step([none, none]); assert.ok(!q.b.alive && !q.b.down);
});
test('when the last of a team falls, nobody of it can be raised any more', () => { const { H, a, b } = two(5, { same: 1 }); const fell = m => { m.bars = [0.001, 0, 0, 0]; m.bleed = 1; for (let i = 0; i < 3; i++) H.step([none, none]); }; fell(b); assert.ok(b.down); fell(a); assert.ok(!a.down && !b.down); assert.equal(H.S.over, 'lost'); });
test('giving up is final, and drops the bounty', () => { const { H, a, b } = two(9, { same: 1 }); b.bounty = 1; H.quit(b); assert.ok(!b.alive && !b.down && !b.bounty); assert.equal(H.S.finds.filter(f => f.k === 'bounty').length, 1); assert.equal(H.S.over, ''); H.quit(a); assert.equal(H.S.over, 'lost'); });
test('a knife from the front needs more than one cut', () => { const { H, a, b } = two(1.3); for (let i = 0; i < 100; i++) H.step([{ ...none, pitch: -0.15, b: i < 5 ? B.THREE : i === 50 ? B.FIRE : 0 }, none]); assert.ok(b.alive && b.hp < b.max - 40, `${b.hp}`); assert.equal(b.bleed, 1); });

const V = makeValley(), W = makeSpace(V);
test('six hunters begin far from each other, in both ways to play', () => { for (const mode of ['hunt', 'clash']) for (let seed = 1; seed < 7; seed++) { const H = makeHunt({ yard: V, space: W, D, seed, mode }); for (let i = 0; i < 6; i++) H.addMan(undefined, { team: i }); for (const a of H.S.men) { assert.ok(W.walkable(a.x, a.z)); for (const b of H.S.men) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (mode === 'hunt' ? 55 : 40), `${mode} ${seed} ${a.i} ${b.i} ${Math.hypot(a.x - b.x, a.z - b.z)}`); for (const o of H.S.dead) assert.ok(Math.hypot(a.x - o.x, a.z - o.z) > 12); } } });
test('a team begins side by side', () => { const H = makeHunt({ yard: V, space: W, D, seed: 3 }); for (let i = 0; i < 6; i++) H.addMan(undefined, { team: i % 2 }); const m = H.S.men; assert.ok(Math.hypot(m[0].x - m[2].x, m[0].z - m[2].z) < 3 && Math.hypot(m[0].x - m[1].x, m[0].z - m[1].z) > 60); });
test('clash: the demon is ash, the rite is shorter, there is one bounty, and only its carrier sees', () => {
  const H = makeHunt({ yard: V, space: W, D, seed: 4, mode: 'clash', dead: false }), o = H.demon.o, m = H.addMan({ x: o.x + 1, z: o.z, yaw: 0 }); assert.equal(H.S.task, 'banish'); for (let i = 0; i < 60; i++) H.step([{ ...none, b: B.SIGHT }]); assert.equal(m.sight, 0); H.step([{ ...none, b: B.USE }]); let n = 0; while (H.S.task !== 'take' && n++ < 60 * 60) { m.bars = [...m.caps]; H.step([none]); } assert.ok(n / 60 > 45 && n / 60 < 49, `${n / 60}`); const F = H.S.finds.filter(f => f.k === 'bounty'); assert.equal(F.length, 1); m.x = F[0].x; m.z = F[0].z; m.y = F[0].y; H.step([none]); H.step([{ ...none, b: B.USE }]); assert.equal(m.bounty, 1); for (let i = 0; i < 40; i++) H.step([{ ...none, b: B.SIGHT }]); assert.ok(m.sight > 0.5);
});
test('traces belong to the team that found them', () => { const H = makeHunt({ yard: V, space: W, D, seed: 2, dead: false }), c = H.S.clues[0], a = H.addMan({ x: c.x + 0.5, z: c.z, yaw: 0 }, { team: 0 }), b = H.addMan({ x: c.x - 0.5, z: c.z, yaw: 0 }, { team: 1 }); H.step([none, none]); H.step([{ ...none, b: B.USE }, none]); for (let i = 0; i < 110; i++) H.step([none, none]); assert.equal(H.club(a).found, 1); assert.equal(H.club(b).found, 0); assert.notEqual(a.near?.k, 'clue'); assert.equal(b.near?.k, 'clue'); });
test('the time runs out', () => { const H = makeHunt({ yard: V, space: W, D, seed: 2, dead: false, mode: 'clash' }), a = H.addMan(); H.S.t = 900 * 60 - 2; H.step([none]); assert.ok(a.alive); H.step([none]); assert.ok(!a.alive); assert.equal(a.last.how, 'time'); });
test('a ghost moves like the real one, but decides nothing', () => {
  const real = makeHunt({ yard: V, space: W, D, seed: 5 }), ghost = makeHunt({ yard: V, space: W, D, seed: 5, ghost: true }); assert.deepEqual(real.S.clues, ghost.S.clues); assert.equal(real.S.dead.length, ghost.S.dead.length); real.S.dead.length = ghost.S.dead.length = 0; const a = real.addMan(), b = ghost.addMan(); a.bars[3] = b.bars[3] = 20; for (let i = 0; i < 400; i++) { const q = { mx: Math.sin(i / 30), mz: 1, yaw: i / 90, pitch: 0, b: (i % 70 < 3 ? B.FIRE : 0) | (i % 90 < 2 ? B.JUMP : 0) }; real.step([q]); ghost.step([q]); } assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-6); assert.deepEqual(a.guns, b.guns); assert.equal(ghost.S.shots.length, 0);
});
