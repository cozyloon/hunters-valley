// Where the boards really are. For the rules a cart, a barrel or a well is one plain block; what lies on it has to lie on what is drawn.
// Only the picture: placing loose things, and the physics of whatever falls there.

/** drop: how far the drawn boards lie below the top of the block. w, d: half of what can bear something. rail: boards along both long sides, w away from the middle, this high above the block. none: open or broken, nothing is laid on it. */
const DRAWN = { cart: () => ({ drop: 0.315, w: 0.61, d: 1.19, rail: 0.04 }), barrel: () => ({ drop: 0.038 }), crate: p => ({ drop: 0, w: p.s * 0.45, d: p.s * 0.45 }), bed: () => ({ drop: 0, w: 0.76, d: 0.4 }), wagon: () => ({ drop: -0.034 }), well: () => ({ none: true }), rubble: () => ({ none: true }) };

/** A map from the solid blocks to how they are drawn. */
export function makeTops(yard) {
  const tops = new Map(), at = new Map(), key = (x, z) => `${Math.round(x)},${Math.round(z)}`; for (const o of yard.solids) { const k = key(o.x, o.z); (at.get(k) || at.set(k, []).get(k)).push(o); }
  for (const p of yard.props || []) { if (!DRAWN[p.k]) continue; let best = null, low = 9; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const o of at.get(key(p.x + i, p.z + j)) || []) if (Math.hypot(o.x - p.x, o.z - p.z) < 0.02 && o.y1 > p.y && o.y1 - p.y < low) { best = o; low = o.y1 - p.y; } if (best) tops.set(best, DRAWN[p.k](p)); }
  for (const o of at.get('14,335') || []) if (Math.hypot(o.x - 14, o.z - 334.6) < 0.05) tops.set(o, { none: true }); // the edge of the railway platform
  return tops;
}
/** Is (x, z) over the drawn part of a block, with this much room? */
export const over = (o, t, x, z, room = 0) => { if (t.w === undefined) return true; const dx = x - o.x, dz = z - o.z; return Math.abs(dx * o.c - dz * o.s) <= t.w - room && Math.abs(dx * o.s + dz * o.c) <= t.d - room; };
