import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeYard } from '../js/rules/yard.js';
import { makeSpace } from '../js/rules/space.js';
import { makeHunt } from '../js/rules/hunt.js';
import { showDead, readDead } from '../js/rules/wire.js';

const D = JSON.parse(readFileSync(new URL('../data/hunt.json', import.meta.url))), yard = makeYard(), space = makeSpace(yard), none = { mx: 0, mz: 0, yaw: 0, pitch: 0, b: 0 };
/** One of the dead coming for a hunter, set alight by a bottle that breaks at its feet. */
function lit(kind, gap = 9) {
  const H = makeHunt({ yard, space, D, dead: false }), m = H.addMan({ x: 0, z: 30.5, yaw: 0 }), o = H.addDead(0, 30.5 - gap, kind, 0), ev = [], far = () => Math.hypot(o.x - m.x, o.z - m.z), run = (n, f) => { for (let i = 0; i < n; i++) { H.step([none]); ev.push(...H.S.ev.map(e => ({ ...e }))); f?.(); } };
  o.st = 'chase'; o.t = 0; o.foe = 0; run(30); H.S.fires.push({ id: 77, x: o.x, y: o.y, z: o.z, t: 9, by: 0 }); return { H, m, o, ev, far, run };
}
test('the dead set alight stop, scream and die; they do not come nearer or strike', () => {
  for (const kind of ['villager', 'hound']) { const w = lit(kind); w.run(12); assert.equal(w.o.st, 'ablaze', kind); const from = w.far(), bars = w.m.hp; let least = from, t = 0; w.run(60 * 7, () => { if (w.o.st !== 'gone') { t++; least = Math.min(least, w.far()); } }); assert.equal(w.o.st, 'gone', kind); assert.ok(least > from - 0.6, `${kind}: ${from} to ${least}`); assert.ok(t > 90 && t < 60 * 5.5, `${kind}: ${t / 60} s`); assert.ok(w.ev.filter(e => e.k === 'agony' && e.id === w.o.id).length >= (kind === 'hound' ? 1 : 2)); assert.equal(w.m.hp, bars); }
});
test('the one that carries fire inside is not hurt so by it', () => { const w = lit('pyre'); w.run(30); assert.notEqual(w.o.st, 'ablaze'); });
test('the others see it in the same way', () => { const w = lit('villager'); w.run(40); const q = readDead(JSON.parse(JSON.stringify(showDead(w.o)))); assert.equal(q.st, 'ablaze'); assert.equal(q.burn, 1); });
