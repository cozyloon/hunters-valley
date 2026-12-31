// The dead stand around the places as well, not only in a crowd at the demon.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { makeValley } from '../js/rules/valley.js'; import { makeSpace } from '../js/rules/space.js'; import { makeHunt } from '../js/rules/hunt.js';
const D = JSON.parse(readFileSync(new URL('../data/hunt.json', import.meta.url))), yard = makeValley(), space = makeSpace(yard);
for (const mode of ['hunt', 'clash']) test(`${mode}: no crowd at the demon, no empty ground around it, and nobody beside a team that begins`, () => {
  const N = 24, sum = [0, 0]; let least = 99, most = 0; for (let seed = 1; seed <= N; seed++) {
    const go = ghost => { const H = makeHunt({ yard, space, D, mode, seed, ghost }); for (let t = 0; t < 5; t++) H.addMan(undefined, { team: t }); return H.S; }, S = go(false), [x, z] = S.lair.lair, d = o => Math.hypot(o.x - x, o.z - z), a = S.dead.filter(o => d(o) < 45).length, b = S.dead.filter(o => d(o) >= 45 && d(o) < 110).length; sum[0] += a; sum[1] += b; least = Math.min(least, b); most = Math.max(most, a);
    for (const m of S.men) assert.ok(S.dead.every(o => Math.hypot(o.x - m.x, o.z - m.z) > 12), `seed ${seed}`);
    for (const o of S.dead) assert.ok(Number.isFinite(o.y) && Math.abs(o.x) < yard.half && Math.abs(o.z) < yard.half);
    const g = go(true).dead; assert.deepEqual(g.map(o => [o.id, o.kind, o.x, o.z]), S.dead.map(o => [o.id, o.kind, o.x, o.z]));
  }
  if (process.env.SHOW) console.log(mode, 'inside', sum[0] / N, 'around', sum[1] / N, 'least around', least, 'most inside', most); assert.ok(sum[1] > sum[0] * (mode === 'clash' ? 1.8 : 0.9)); assert.ok(most <= 14); assert.ok(least >= (mode === 'clash' ? 12 : 4));
});
