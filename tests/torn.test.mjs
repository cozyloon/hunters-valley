// What guns and blades tear off the dead: heads, arms, legs, an open chest. Never off dogs or the great ones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeYard } from '../js/rules/yard.js';
import { makeSpace } from '../js/rules/space.js';
import { makeHunt, B } from '../js/rules/hunt.js';
import { showDead, readDead, slim } from '../js/rules/wire.js';

const D = JSON.parse(readFileSync(new URL('../data/hunt.json', import.meta.url))), yard = makeYard(), space = makeSpace(yard), none = { mx: 0, mz: 0, yaw: 0, pitch: 0, b: 0 };
/** One hunter in front of one dead one that looks at them, and one pull of the trigger or one stroke. */
function hit({ gun = 'rifle', blade = 'knife', kind = 'villager', at = 'chest', gap = 5, slot = 0, press = B.FIRE, hold = 0, times = 1 }) {
  const H = makeHunt({ yard, space, D, dead: false }), m = H.addMan({ x: 0, z: 30.5, yaw: 0 }, { slots: [gun, 'revolver', blade] }), o = H.addDead(0, 30.5 - gap, kind, Math.PI), seen = []; o.pace = 0; o.up = 0; o.moan = 9999;
  const spot = () => { if (at === 'head') return H.headOf(o); const [u, y, f] = { chest: [0, 1.2, 0], right: [0.14, 1.06, 0.36], left: [-0.3, 1.1, 0.3], leg: [0.1, 0.35, 0] }[at], s = Math.sin(o.yaw), q = Math.cos(o.yaw), U = u * (o.side < 0 ? -1 : 1); return [o.x + q * U - s * f, o.y + y, o.z - s * U - q * f]; };
  const go = (n, b) => { for (let i = 0; i < n; i++) { if (o.st !== 'gone') { o.up = 0; o.st = 'idle'; o.t = 0; o.yaw = Math.PI; o.x = 0; o.z = 30.5 - gap; } const p = spot(); H.step([{ ...none, yaw: Math.atan2(-(p[0] - m.x), -(p[2] - m.z)), pitch: Math.atan2(p[1] - H.eye(m), Math.hypot(p[0] - m.x, p[2] - m.z)), b: b(i) }]); seen.push(...H.S.ev.filter(e => e.k === 'wound').map(e => ({ ...e }))); } };
  go(70, i => i < 3 ? slot : 0); for (let k = 0; k < times; k++) go(100, i => (i > 30 && i < 32 + hold ? press : 0) | (slot === B.THREE ? 0 : B.AIM)); return { H, m, o, seen };
}

test('a bullet in the head bursts it, whatever the gun', () => { for (const gun of ['rifle', 'revolver']) { const { o, seen } = hit({ gun, at: 'head', slot: gun === 'revolver' ? B.TWO : 0 }); assert.equal(o.st, 'gone', gun); assert.equal(o.torn, 1, gun); assert.equal(seen[0].rip, 1); } });
test('a rifle opens the chest, takes an arm or a leg; a revolver does not with one shot', () => {
  const c = hit({ at: 'chest' }); assert.equal(c.o.torn & 32, 32, 'chest ' + JSON.stringify(c.seen));
  const r = hit({ at: 'right' }), l = hit({ at: 'left' }), g = hit({ at: 'leg' }); assert.ok((r.o.torn | l.o.torn) & 6, 'arms ' + JSON.stringify([r.seen, l.seen])); assert.ok(g.o.torn & 24, 'leg ' + JSON.stringify(g.seen));
  assert.ok(!hit({ gun: 'rifle', at: 'chest', slot: B.TWO }).o.torn);
});
test('dogs stay whole, and the iron one needs more than a bullet', () => { const d = hit({ kind: 'hound', at: 'chest' }); assert.ok(!d.o.torn); const i = hit({ kind: 'iron', at: 'chest' }); assert.ok(!i.o.torn); });
test('a heavy stroke of the axe or the knife takes the head off whole, a hammer crushes it', () => { for (const [blade, want] of [['axe', 65], ['knife', 65], ['hammer', 1]]) { const { o, seen } = hit({ blade, at: 'head', gap: 1.2, slot: B.THREE, press: B.AIM, hold: 45 }); assert.equal(o.st, 'gone', blade + JSON.stringify(seen)); assert.equal(o.torn, want, blade); } });
test('light strokes of the knife take nothing off', () => { const { o } = hit({ blade: 'knife', at: 'chest', gap: 1.2, slot: B.THREE, times: 2 }); assert.ok(!o.torn); });
test('whoever has lost a leg goes on along the ground, slowly', () => { const way = torn => { const H = makeHunt({ yard, space, D, dead: false }); H.addMan({ x: 0, z: 30.5, yaw: 0 }); const o = H.addDead(0, 20, 'villager', Math.PI); o.st = 'chase'; o.foe = 0; o.t = 30; o.torn = torn; for (let i = 0; i < 180; i++) H.step([none]); return [20 - o.z, o]; }, [a] = way(0), [b, o] = way(16); assert.ok(Math.abs(b) > 0.2 && Math.abs(b) < Math.abs(a) * 0.6, `${a} ${b}`); assert.ok(o.kneel > 0.5); });
test('with an arm gone it strikes more weakly', () => { const blow = torn => { const H = makeHunt({ yard, space, D, dead: false }), m = H.addMan({ x: 0, z: 30.5, yaw: 0 }), o = H.addDead(0, 29.6, 'villager', Math.PI); o.st = 'chase'; o.foe = 0; o.t = 30; o.torn = torn; const full = m.hp; for (let i = 0; i < 300 && m.hp === full; i++) H.step([none]); return full - m.hp; }; const a = blow(0), b = blow(2), c = blow(6); assert.ok(a > b && b > c && c > 0, `${a} ${b} ${c}`); });
test('everybody else in the hunt is told what is gone', () => { for (const torn of [0, 1, 65, 6, 127]) for (const burn of [0, 40]) { const q = readDead(JSON.parse(JSON.stringify(showDead({ id: 3, kind: 'villager', st: 'idle', x: 1, y: 0, z: 2, yaw: 0, sp: 0, kneel: 0, up: 0, t: 5, burn, torn })))); assert.equal(q.torn, torn); assert.equal(!!q.burn, burn > 0); } });
test('the drowned one knows which way it was struck, so that its body can be drawn', () => { const { o } = hit({ kind: 'drowned', at: 'chest' }); assert.ok(Number.isFinite(o.px) && Number.isFinite(o.pz)); });
test('the others are also told the moment it happens', () => { const { seen } = hit({ at: 'head' }); assert.equal(JSON.parse(JSON.stringify(slim(seen[0]))).rip, 1); });
