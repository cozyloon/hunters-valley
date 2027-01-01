// The old cemetery: where everything stands. No graphics here, so the match server can use the same place.
// solids are what stops people and bullets. props are what the picture needs to know. Yaw 0 looks towards -z.
import { rng, fbm, smooth, clamp } from './math.js';

export const HALF = 34; // inner side of the outer wall
const HOUSE = { x: -18, z: 9, w: 11, d: 8 }, CRYPT = { x: 15, z: -20, w: 7, d: 8 }, SHED = { x: 21, z: 15, w: 6, d: 5 };
const near = (x, z, b, pad) => { const dx = Math.max(Math.abs(x - b.x) - b.w / 2, 0), dz = Math.max(Math.abs(z - b.z) - b.d / 2, 0); return Math.hypot(dx, dz) < pad ? 1 - Math.hypot(dx, dz) / pad : 0; };
/** Height of the bare ground. It is level under the buildings. */
export function yardGround(x, z) {
  const flat = Math.max(near(x, z, { ...HOUSE, w: HOUSE.w + 5 }, 5), near(x, z, CRYPT, 5), near(x, z, SHED, 5));
  return (fbm(x * 0.055 + 40, z * 0.055 + 40, 3, 0, 77) - 0.5) * 1.5 * (1 - smooth(0, 0.8, flat));
}
/** How much of the trodden path lies here, 0 to 1. */
export function yardPath(x, z) {
  const line = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
  const d = Math.min(line(0, 34, -1, 8), line(-1, 8, -9.5, 9), line(-1, 8, 7, -8), line(7, -8, 15, -14.5), line(-1, 12, 17.5, 15)) + (fbm(x * 0.4, z * 0.4, 2, 0, 5) - 0.5) * 1.1;
  return smooth(1.7, 0.9, d);
}

/** breach: the gate stands open and the wall has fallen in three places, so that one can come and go. */
export function makeYard({ ground = yardGround, path = yardPath, breach = false } = {}) {
  const solids = [], props = [], lamps = [], r = rng(1896), P = (k, x, z, o = {}) => { props.push({ k, x, z, y: o.y ?? ground(x, z), a: 0, ...o }); };
  /** A box. a turns it. m is what it is made of, for sounds and marks. */
  const box = (x, z, w, d, y0, y1, m, a = 0) => solids.push({ x, z, hx: w / 2, hz: d / 2, c: Math.cos(a), s: Math.sin(a), y0, y1, m, rad: Math.hypot(w, d) / 2 }), post = (x, z, rad, y0, y1, m) => solids.push({ x, z, r: rad, rad, y0, y1, m });

  // the outer wall, with the gate to the south
  const W = HALF + 0.3, lines = breach ? [[-W, -W, 3, -W], [9, -W, W, -W], [-W, W, -W, -5], [-W, -11, -W, -W], [W, -W, W, 1], [W, 7, W, W], [-W, W, -2.4, W], [2.4, W, W, W]] : [[-W, -W, W, -W], [-W, W, -W, -W], [W, -W, W, W], [-W, W, -2.4, W], [2.4, W, W, W]]; // from, to
  for (const [ax, az, bx, bz] of lines) box((ax + bx) / 2, (az + bz) / 2, Math.abs(bx - ax) + 0.6, Math.abs(bz - az) + 0.6, -2, 2.3, 'stone');
  if (!breach) box(0, W, 4.8, 0.2, -1, 3, 'metal'); else for (const s of [-1, 1]) box(s * 2.15, W + 1.1, 0.14, 2.1, -1, 3, 'metal'); for (const s of [-1, 1]) { box(s * 2.6, W, 0.9, 0.9, -1, 3.2, 'stone'); P('pillar', s * 2.6, W, { y: 0 }); } P('gate', 0, W, { y: 0, open: breach });

  /** A door that stands open: from its hinge along (dx, dz). Bodies and bullets meet it like a wall. */
  const leaf = (x, z, dx, dz, w, y0, y1, m = 'wood') => { const l = Math.hypot(dx, dz), o = { x: x + dx / l * w / 2, z: z + dz / l * w / 2, w, a: Math.atan2(-dz, dx), y0, y1 }; box(o.x, o.z, w, 0.06, y0, y1, m, o.a); return o; };
  /** Walls of a room with openings. side: 0 south, 1 north, 2 west, 3 east. An opening is [from the middle, width, bottom, top]. */
  function walls(b, h, t, m, floor, sides) {
    const out = []; sides.forEach((open, k) => {
      const long = k < 2 ? b.w : b.d - t * 2, at = k === 0 ? [b.x, b.z + b.d / 2 - t / 2] : k === 1 ? [b.x, b.z - b.d / 2 + t / 2] : k === 2 ? [b.x - b.w / 2 + t / 2, b.z] : [b.x + b.w / 2 - t / 2, b.z];
      const put = (a, c, y0, y1, sunk = 0) => { if (c - a < 0.02 || y1 - y0 < 0.02) return; const mid = (a + c) / 2, q = k < 2 ? [at[0] + mid, at[1], c - a, t] : [at[0], at[1] + mid, t, c - a]; box(q[0], q[1], q[2], q[3], y0, y1, m); out.push([q[0], q[1], q[2], q[3], y0, y1 - sunk]); };
      let from = -long / 2; for (const [o, w, y0, y1] of [...open].sort((p, q) => p[0] - q[0])) { put(from, o - w / 2, floor - 0.5, h); put(o - w / 2, o + w / 2, floor - 0.5, floor + y0, y0 ? 0 : 0.02 /* in a doorway it is drawn a little under the floor: two faces at one height flicker */); put(o - w / 2, o + w / 2, floor + y1, h); from = o + w / 2; } put(from, long / 2, floor - 0.5, h);
    }); return out;
  }
  // the caretaker's house, with a veranda on the side of the path
  { const b = HOUSE, f = 0.32, win = [1.0, 0.95, 2.1]; const w = walls(b, 3.3, 0.3, 'plaster', f, [[[-3, ...win], [2.6, ...win]], [[-2.6, ...win], [3, 1.1, 0, 2.15]], [[0, ...win]], [[-1.6, 1.2, 0, 2.2], [2, ...win]]]);
    const inner = { x: b.x - 0.6, w: 0.2 }; box(inner.x, b.z + 2.05, 0.2, 3.3, 0, 3.3, 'plaster'); box(inner.x, b.z - 2.75, 0.2, 1.9, 0, 3.3, 'plaster'); box(inner.x, b.z - 0.7, 0.2, 2.2, f + 2.15, 3.3, 'plaster'); w.push([inner.x, b.z + 2.05, 0.2, 3.3, 0, 3.3], [inner.x, b.z - 2.75, 0.2, 1.9, 0, 3.3], [inner.x, b.z - 0.7, 0.2, 2.2, f + 2.15, 3.3]);
    box(b.x + 1.3, b.z, b.w + 2.6, b.d, -1, f, 'wood'); box(b.x, b.z, b.w, b.d, 3.3, 3.5, 'wood'); const vx = b.x + b.w / 2 + 2.35; for (const z of [-3.7, -1.25, 1.25, 3.7]) post(vx, b.z + z, 0.1, 0, 2.9, 'wood');
    const door = leaf(b.x + b.w / 2 + 0.03, b.z - 2.23, 0.89, -0.45, 1.05, f, f + 2.1); P('house', b.x, b.z, { door, y: 0, w: b.w, d: b.d, f, walls: w, posts: [-3.7, -1.25, 1.25, 3.7], vx });
    box(b.x - 3.2, b.z + 2.6, 2.0, 0.95, f, f + 0.55, 'wood'); P('bed', b.x - 3.2, b.z + 2.6, { y: f }); box(b.x + 2.4, b.z + 1.4, 1.5, 0.85, f, f + 0.78, 'wood'); P('table', b.x + 2.4, b.z + 1.4, { y: f }); box(b.x - 0.95, b.z - 3.1, 0.5, 1.2, f, f + 1.9, 'wood'); P('cupboard', b.x - 0.95, b.z - 3.1, { y: f });
    lamps.push({ x: b.x + 2.4, y: f + 1.08, z: b.z + 1.4, p: 0.8, table: 1 }, { x: vx - 0.12, y: 2.25, z: b.z - 1.25, p: 1, hang: 1 }); }
  // the family vault: the later lair of Mahasohona
  { const b = CRYPT, f = 0.36; const w = walls(b, 3.6, 0.55, 'stone', f, [[[0, 1.9, 0, 2.5]], [], [[0, 0.5, 1.2, 2.3]], [[0, 0.5, 1.2, 2.3]]]); box(b.x, b.z + 0.5, b.w + 0.6, b.d + 1.4, -1, f, 'stone'); box(b.x, b.z, b.w, b.d, 3.6, 4.0, 'stone'); box(b.x, b.z - 1.2, 1.2, 2.5, f, f + 0.95, 'stone'); leaf(b.x + 0.98, b.z + b.d / 2 - 0.1, 0.946, 0.323, 0.8, f, f + 2.35, 'metal'); P('vault', b.x, b.z, { y: 0, w: b.w, d: b.d, f, walls: w }); for (const s of [-1, 1]) post(b.x + s * 1.75, b.z + b.d / 2 + 0.7, 0.24, 0, 3.4, 'stone'); lamps.push({ x: b.x - 2.2, y: f + 1.5, z: b.z - 2.9, p: 0.8, candles: 1 }); }
  // the coffin maker's shed: boards that bullets will go through later
  { const b = SHED, f = 0.06; const w = walls(b, 2.7, 0.09, 'wood', f, [[[1.6, 0.8, 1, 1.8]], [], [[0, 1.5, 0, 2.2]], [[0.6, 0.9, 1, 1.8]]]); box(b.x, b.z, b.w, b.d, 2.7, 2.8, 'wood'); P('shed', b.x, b.z, { y: 0, w: b.w, d: b.d, f, walls: w }); box(b.x + 1.8, b.z - 1.4, 1.9, 0.8, 0, 0.85, 'wood'); P('bench', b.x + 1.8, b.z - 1.4, { y: 0 }); box(b.x + 1.6, b.z + 1.5, 1.95, 0.7, 0, 0.5, 'wood'); P('coffin', b.x + 1.6, b.z + 1.5, { y: 0.05, a: Math.PI / 2 }); lamps.push({ x: b.x - b.w / 2 - 0.12, y: 2.1, z: b.z - 1.15, p: 1, hang: 1 }); }

  // well, cart, barrels, crates and a broken fence to climb over
  const y1 = (x, z, h) => ground(x, z) + h; post(-4.6, 17.5, 1.05, -1, y1(-4.6, 17.5, 0.85), 'stone'); P('well', -4.6, 17.5);
  box(9.5, 19.5, 1.5, 2.5, 0, y1(9.5, 19.5, 1.1), 'wood', 0.4); P('cart', 9.5, 19.5, { a: 0.4 }); for (const [x, z] of [[17.2, 11.6], [17.9, 12.2], [-10.4, 3.9], [6.6, 27]]) { post(x, z, 0.31, -1, y1(x, z, 0.88), 'wood'); P('barrel', x, z); } for (const [x, z, a, s] of [[16.8, 18.6, 0.2, 0.8], [16.6, 19.6, 0.9, 0.6], [-11, 14.4, 0.3, 0.7], [-7, 29, 0.5, 0.8]]) { box(x, z, s, s, -1, y1(x, z, s), 'wood', a); P('crate', x, z, { a, s }); }
  for (const [x, z, a] of [[12.6, 6.5, 0.08], [15.6, 6.8, 0.1], [21.8, 7.2, 0.02], [24.8, 7.1, -0.06]]) { box(x, z, 2.9, 0.16, -1, y1(x, z, 1.05), 'wood', a); P('fence', x, z, { a }); }
  P('coffin', 16.9, 21.3, { a: 0.7, open: 1 }); box(16.9, 21.3, 0.7, 1.95, -1, y1(16.9, 21.3, 0.42), 'wood', 0.7);

  // trees. The great nuga stands in the middle of the graves
  for (const [x, z, s, k] of [[-3.5, -9.5, 1.45, 'nuga'], [27.5, -5, 0.85, 'nuga'], [-28.5, -26, 1.0, 'nuga'], [-27.5, 23.5, 0.8, 'nuga'], [9.5, 11.6, 0, 'palm'], [28.5, 25.5, 0, 'palm'], [-8.8, 23.2, 0, 'palm'], [-28, 2.2, 0, 'palm'], [27, -28, 0, 'palm'], [24.5, 28.3, 0, 'palm'], [3.5, -30, 0, 'palm']]) { const rad = k === 'nuga' ? s : 0.2; post(x, z, rad, -1, 9, 'wood'); P(k, x, z, { s: s || 1, a: r() * 6.28 }); }

  // rows of graves, some fallen, none on the path or against a building
  const free = (x, z) => path(x, z) < 0.05 && !near(x, z, HOUSE, 5) && !near(x, z, CRYPT, 2.4) && !near(x, z, SHED, 2) && !props.some(p => Math.hypot(p.x - x, p.z - z) < (p.k === 'nuga' ? p.s + 1.7 : 1.9));
  for (let z = -30; z <= 4.5; z += 4.1) for (let x = -31; x <= 31; x += 2.9) {
    const X = x + (r() - 0.5) * 0.7, Z = z + (r() - 0.5) * 0.6, k = r(), a = (r() - 0.5) * 0.16; if (r() < 0.17 || !free(X, Z)) continue; const y = ground(X, Z);
    if (k < 0.62) { const w = 0.62 + r() * 0.24, h = 0.85 + r() * 0.5, t = 0.15, fall = r() < 0.16; if (!fall) box(X, Z - 0.98, w, t, y - 0.4, y + h, 'stone', a); box(X, Z, 0.84, 1.8, y - 0.4, y + 0.16, 'stone', a); P('grave', X, Z, { a, w, h, t, fall, v: r() }); }
    else if (k < 0.8) { box(X, Z, 0.95, 1.95, y - 0.4, y + 0.78, 'stone', a); P('tomb', X, Z, { a, v: r() }); }
    else if (k < 0.92) { box(X, Z, 0.72, 0.72, y - 0.4, y + 2.3, 'stone', a); P('column', X, Z, { a, broken: r() < 0.4 }); }
    else P('mound', X, Z, { a, v: r() });
  }
  for (const [x, z] of [[2.3, 24], [-3.2, 6.2], [9.2, -9.6]]) { post(x, z, 0.07, -1, ground(x, z) + 2.6, 'wood'); P('lamppost', x, z, { a: Math.atan2(-x, 0) }); lamps.push({ x: x + 0.42, y: ground(x, z) + 2.15, z, p: 1.15, pole: 1 }); }

  // who lies in wait, and what can be found
  const dead = [[-6, 2, 'villager'], [4.5, 13, 'villager'], [13.5, 11, 'torch'], [-13, -4, 'villager'], [-22, -8, 'cutter'], [-26, -17, 'villager'], [-12, -18, 'villager'], [-5, -24, 'torch'], [6, -20, 'villager'], [15, -13, 'cutter'], [15, -18.2, 'villager'], [24, -14, 'villager'], [26, 2, 'villager'], [20.2, 15.6, 'cutter'], [-21.5, 7, 'villager'], [-15, 6.7, 'villager'], [-20, 20, 'torch'], [10, -2, 'villager']];
  const finds = [{ k: 'rounds', x: -15.6, y: 1.12, z: 10.15 }, { k: 'aid', x: -21.4, y: 0.89, z: 11.5 }, { k: 'rounds', x: 22.6, y: 0.86, z: 13.6 }, { k: 'aid', x: 15.2, y: 1.33, z: -21 }, { k: 'rounds', x: 14.8, y: 1.33, z: -21.8 }];
  return { half: HALF, solids, props, lamps, dead, finds, lines, kit: { box, post, walls, leaf, P }, start: { x: 0, z: 30.5, yaw: 0 }, ground, path };
}
