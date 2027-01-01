// Doors that stand open: nobody walks through the wood, and nobody is shut out of a house by it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeValley } from '../js/rules/valley.js';
import { makeSpace } from '../js/rules/space.js';

const yard = makeValley(), space = makeSpace(yard), halls = yard.props.filter(p => p.k === 'hall' && !p.bare), house = yard.props.find(p => p.k === 'house'), doors = [...halls.flatMap(p => p.doors), house.door];
/** Walks in small steps and is pushed out of whatever stands there, like a hunter. */
const walk = (x, z, y, tx, tz, n = 90) => { const p = { x, y, z }; for (let i = 0; i < n; i++) { const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz); if (l < 0.06) break; p.x += dx / l * 0.05; p.z += dz / l * 0.05; space.push(p, 0.32, 1.75); } return p; };

test('the houses have doors, and no body passes through one from either side', () => {
  assert.ok(doors.length > 15, 'doors: ' + doors.length);
  for (const d of doors) for (const s of [1, -1]) { const nx = Math.sin(d.a) * s, nz = Math.cos(d.a) * s, p = walk(d.x + nx * 0.5, d.z + nz * 0.5, d.y0, d.x - nx * 0.1, d.z - nz * 0.1, 20), side = (p.x - d.x) * nx + (p.z - d.z) * nz; assert.ok(side > 0.25, `through the door at ${d.x.toFixed(1)} ${d.z.toFixed(1)}: ${side.toFixed(2)}`); }
});
test('a bullet meets the wood of an open door', () => { for (const d of doors) { const nx = Math.sin(d.a), nz = Math.cos(d.a), h = space.ray(d.x + nx * 0.3, d.y0 + 1.2, d.z + nz * 0.3, -nx, 0, -nz, 0.6); assert.ok(h && h.m === 'wood' && h.t < 0.3); } });
test('every doorway beside a door is still wide enough to walk through', () => {
  for (const p of halls) p.open.forEach((side, k) => { for (const [mid, w, y0, y1] of side) { if (y0 > 0.3 || w >= 1.5 || y1 > p.h + 0.1) continue; const g = k === 0 || k === 3 ? 1 : -1, half = (k < 2 ? p.d : p.w) / 2, at = u => k < 2 ? [p.x + mid, p.z + g * (half + u)] : [p.x + g * (half + u), p.z + mid], [ax, az] = at(1.1), [bx, bz] = at(-0.7), q = walk(ax, az, p.f, bx, bz); assert.ok(Math.hypot(q.x - bx, q.z - bz) < 0.5, `${p.at} ${k} ${mid}: stopped ${Math.hypot(q.x - bx, q.z - bz).toFixed(2)} m away`); } });
});
