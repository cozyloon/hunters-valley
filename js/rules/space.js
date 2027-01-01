// What is solid: standing, bumping into things, straight lines through the air, and finding a way round.
import { clamp } from './math.js';

const CELL = 4, STEP = 0.45, NAV = 0.5;

export function makeSpace(yard) {
  const size = yard.half + 3, n = Math.ceil(size * 2 / CELL), grid = Array.from({ length: n * n }, () => []), solids = yard.solids, at = v => clamp(Math.floor((v + size) / CELL), 0, n - 1), ground = heights(yard, size);
  for (const o of solids) { const ex = o.r ?? Math.abs(o.hx * o.c) + Math.abs(o.hz * o.s), ez = o.r ?? Math.abs(o.hx * o.s) + Math.abs(o.hz * o.c), p = 0.7; for (let j = at(o.z - ez - p); j <= at(o.z + ez + p); j++) for (let i = at(o.x - ex - p); i <= at(o.x + ex + p); i++) grid[j * n + i].push(o); }
  const here = (x, z) => grid[at(z) * n + at(x)];
  /** How far (x, z) is outside a solid, and the way out in out[0], out[1]. */
  const out = [0, 0];
  function away(o, x, z) {
    const dx = x - o.x, dz = z - o.z; if (o.r) { const l = Math.hypot(dx, dz) || 1e-6; out[0] = dx / l; out[1] = dz / l; return l - o.r; }
    const u = dx * o.c - dz * o.s, v = dx * o.s + dz * o.c, a = Math.abs(u) - o.hx, b = Math.abs(v) - o.hz; let ou = 0, ov = 0, d;
    if (a > 0 && b > 0) { d = Math.hypot(a, b); ou = Math.sign(u) * a / d; ov = Math.sign(v) * b / d; } else if (a > b) { d = a; ou = Math.sign(u) || 1; } else { d = b; ov = Math.sign(v) || 1; }
    out[0] = ou * o.c + ov * o.s; out[1] = -ou * o.s + ov * o.c; return d;
  }
  /** The floor under a body at height y. It may be a step higher than the feet. */
  function floor(x, z, y, rad = 0.16) { let f = ground(x, z); for (const o of here(x, z)) if (o.y1 > f && o.y1 <= y + STEP && away(o, x, z) < rad) f = o.y1; return f; }
  /** Moves a standing body out of everything it is in. */
  function push(p, rad, tall) { let hit = false; for (let k = 0; k < 3; k++) { let any = false; for (const o of here(p.x, p.z)) { if (p.y + STEP >= o.y1 || p.y + tall <= o.y0) continue; const d = away(o, p.x, p.z) - rad; if (d < -1e-4) { p.x -= out[0] * d; p.z -= out[1] * d; any = hit = true; } } if (!any) break; } return hit; }
  /** Height of the lowest thing overhead. */
  function roof(x, z, y, rad = 0.2) { let c = 99; for (const o of here(x, z)) if (o.y0 >= y - 0.05 && o.y0 < c && away(o, x, z) < rad) c = o.y0; return c; }

  const H = { t: 0, x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, m: '' }; let mark = 0;
  /** The first thing on a straight line, or null. The answer is used again by the next call. */
  function ray(x, y, z, dx, dy, dz, max) {
    let best = max, hit = null, nx = 0, ny = 0, nz = 0; mark++;
    const test = o => { // slabs, in the box's own directions
      if (o.mark === mark) return; o.mark = mark; const px = x - o.x, pz = z - o.z; let t0 = 0, t1 = best, a = 0, s = 0;
      const slab = (p, d, lo, hi, k) => { if (Math.abs(d) < 1e-9) return p >= lo && p <= hi; let q = (lo - p) / d, w = (hi - p) / d, g = -1; if (q > w) { const e = q; q = w; w = e; g = 1; } if (q > t0) { t0 = q; a = k; s = g; } if (w < t1) t1 = w; return t0 <= t1; };
      if (!slab(y, dy, o.y0, o.y1, 2)) return;
      if (o.r) { const A = dx * dx + dz * dz, B = px * dx + pz * dz, C = px * px + pz * pz - o.r * o.r; if (A < 1e-12) { if (C > 0) return; } else { const D = B * B - A * C; if (D < 0) return; const q = Math.sqrt(D), i = (-B - q) / A, e = (-B + q) / A; if (i > t0) { t0 = i; a = 4; } if (e < t1) t1 = e; if (t0 > t1) return; } }
      else { if (!slab(px * o.c - pz * o.s, dx * o.c - dz * o.s, -o.hx, o.hx, 1) || !slab(px * o.s + pz * o.c, dx * o.s + dz * o.c, -o.hz, o.hz, 3)) return; }
      if (t0 <= 1e-6 || t0 >= best) return; best = t0; hit = o; nx = ny = nz = 0; if (a === 2) ny = s; else if (a === 4) { nx = (px + dx * t0) / o.r; nz = (pz + dz * t0) / o.r; } else if (a === 1) { nx = s * o.c; nz = -s * o.s; } else { nx = s * o.s; nz = s * o.c; }
    };
    let i = at(x), j = at(z), t = 0; const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix = Math.abs(dx) > 1e-9 ? CELL / Math.abs(dx) : 1e9, iz = Math.abs(dz) > 1e-9 ? CELL / Math.abs(dz) : 1e9; let tx = Math.abs(dx) > 1e-9 ? ((i + (dx > 0 ? 1 : 0)) * CELL - size - x) / dx : 1e9, tz = Math.abs(dz) > 1e-9 ? ((j + (dz > 0 ? 1 : 0)) * CELL - size - z) / dz : 1e9;
    while (t < best) { for (const o of grid[j * n + i]) test(o); if (tx < tz) { t = tx; tx += ix; i += sx; if (i < 0 || i >= n) break; } else { t = tz; tz += iz; j += sz; if (j < 0 || j >= n) break; } }
    // the ground: walk along and close in
    if (dy < 0.05) { let a = 0, g = 0.5; while (a < best) { const b = Math.min(best, a + g); if (y + dy * b < ground(x + dx * b, z + dz * b)) { let lo = a, hi = b; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (y + dy * m < ground(x + dx * m, z + dz * m)) hi = m; else lo = m; } if (hi < best) { best = hi; hit = { m: 'earth' }; nx = 0; ny = 1; nz = 0; } break; } a = b; g = 1; } }
    if (!hit) return null; H.t = best; H.x = x + dx * best; H.y = y + dy * best; H.z = z + dz * best; H.nx = nx; H.ny = ny; H.nz = nz; H.m = hit.m; return H;
  }
  function sees(ax, ay, az, bx, by, bz) { const x = bx - ax, y = by - ay, z = bz - az, l = Math.hypot(x, y, z) || 1; return !ray(ax, ay, az, x / l, y / l, z / l, l - 0.05); }

  // leaves: nothing solid, but nobody sees through them
  const LEAF = 8, leaves = new Map(), lk = (i, j) => (i + 500) * 2000 + j + 500; for (const w of yard.wood || []) if (w.k === 'thicket' || w.k === 'bush') { const k = lk(Math.floor(w.x / LEAF), Math.floor(w.z / LEAF)); (leaves.get(k) || leaves.set(k, []).get(k)).push({ x: w.x, z: w.z, y: w.y + (w.k === 'bush' ? 1.0 : 2.2) * w.s, r: (w.k === 'bush' ? 0.6 : 1.15) * w.s }); }
  /** Is there a bush in between? Whoever stands in the leaves looks out of them. */
  function veil(ax, ay, az, bx, by, bz) {
    const X = bx - ax, Y = by - ay, Z = bz - az, L = Math.hypot(X, Z); if (L < 3.5 || !leaves.size) return false; const seen = veil.seen; seen.clear();
    for (let d = 0; ; d += LEAF / 2) { const f = Math.min(1, d / L), i = Math.floor((ax + X * f) / LEAF - 0.5), j = Math.floor((az + Z * f) / LEAF - 0.5); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const k = lk(i + a, j + b); if (seen.has(k)) continue; seen.add(k); for (const w of leaves.get(k) || []) { const t = clamp(((w.x - ax) * X + (w.z - az) * Z) / (L * L)); if (t * L < 2.2 || ay + Y * t > w.y) continue; if (Math.hypot(ax + X * t - w.x, az + Z * t - w.z) < w.r) return true; } } if (f >= 1) return false; }
  } veil.seen = new Set();
  /** What a pair of eyes makes out: neither walls nor leaves in between. */
  const spots = (...a) => sees(...a) && !veil(...a);

  // the ways between things, on a grid of half metres. A cell is looked at when somebody first needs it
  const N = Math.floor(yard.half * 2 / NAV), known = new Uint8Array(N * N), cx = i => (i + 0.5) * NAV - yard.half, ci = v => clamp(Math.floor((v + yard.half) / NAV), 0, N - 1), Y = new Int16Array(N * N); // 0 not looked at, 1 free, 2 shut; heights in centimetres
  function free(c) { const k = known[c]; if (k) return k === 1; const x = cx(c % N), z = cx(c / N | 0), y = floor(x, z, yard.wide ? Math.max(ground(x, z), 0) + 0.4 : 0.4, 0.05); Y[c] = y * 100; let shut = false; for (const o of here(x, z)) if ((o.m === 'flesh' /* one walks around it */ || o.y1 > y + STEP && o.y0 < y + 1.6) && away(o, x, z) < 0.3) { shut = true; break; } known[c] = shut ? 2 : 1; return !shut; }
  /** Looks ahead around a hunter, for at most so many milliseconds, so that nobody has to wait later. */
  let wx = 1e9, wz = 1e9, ring = 0; function warm(x, z, ms) { if (Math.hypot(x - wx, z - wz) > 6) { wx = x; wz = z; ring = 0; } const end = performance.now() + ms, a = ci(wx), b = ci(wz); while (ring < 130 && performance.now() < end) { const r = ring++; for (let k = -r; k <= r; k++) for (const [i, j] of [[a + k, b - r], [a + k, b + r], [a - r, b + k], [a + r, b + k]]) if (i >= 0 && j >= 0 && i < N && j < N && !known[j * N + i]) free(j * N + i); } return ring >= 130; }
  const WIN = 256, HW = WIN / 2, fields = new Map(), KEEP = 64;
  /** Steps from every place around (x, z) to it, in a window of 128 metres. The last answers are kept.
   *  The search spreads evenly from (x, z), so it may rest as soon as it has come to whoever asks: all that is nearer is known by then. It goes on when somebody farther off asks. */
  function field(x, z, far = 125) {
    let i0 = ci(x), j0 = ci(z); if (!free(j0 * N + i0)) { let b = 1e9, w = null; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const a = i0 + i, e = j0 + j, d = i * i + j * j; if (a < 0 || e < 0 || a >= N || e >= N || d >= b || !free(e * N + a)) continue; b = d; w = [a, e]; } if (w) [i0, j0] = w; }
    const c = j0 * N + i0; let F = fields.get(c); if (F) { fields.delete(c); fields.set(c, F); return F; } if (fields.size >= KEEP) { const k = fields.keys().next().value; F = fields.get(k); fields.delete(k); } else { F = new Uint16Array(WIN * WIN); F.q = new Uint16Array(WIN * WIN); }
    F.fill(65535); F.i = i0 - HW; F.j = j0 - HW; F.h = 0; F.t = 1; F.q[0] = HW * WIN + HW; F[HW * WIN + HW] = 0; F.far = far; fields.set(c, F); return F;
  }
  /** A search across the whole window takes many times longer than all the rest of a step, and that was felt as a jerk. So every step has only so much of it, and what is not finished goes on in the next ones. Who never calls think() searches without an end. */
  let left = Infinity, due = null; /** Before a new hunt: the same hunt must always go the same way, whatever was searched before. */ function forget() { fields.clear(); due = null; } function think(cells) { left = cells; if (due) { const [F, c, i, j] = due; due = null; if (fields.get(c) === F) { reach(F, i, j); if (pending(F, i, j)) due = [F, c, i, j]; } } }
  /** The search has not come to (i, j) yet, but still may. */
  const pending = (F, i, j) => { const u = i - F.i, v = j - F.j; return u >= 0 && v >= 0 && u < WIN && v < WIN && F.h < F.t && F[v * WIN + u] === 65535; };
  /** Lets the search of a field go on until it has come to the cell (i, j), or everywhere. */
  function reach(F, i, j, sure) { const u0 = i - F.i, v0 = j - F.j; if (u0 < 0 || v0 < 0 || u0 >= WIN || v0 >= WIN) return; const me = v0 * WIN + u0, Q = F.q; let h = F.h, t = F.t; while (h < t && F[me] === 65535) { if (!sure && left-- <= 0) { left = 0; break; } const q = Q[h++], d = F[q] + 1; if (d > F.far) { h = t; break; } const u = q % WIN, v = q / WIN | 0, a = F.i + u, e = F.j + v, y = Y[e * N + a]; for (let k = 0; k < 4; k++) { const du = k === 0 ? -1 : k === 1 ? 1 : 0, dv = k === 2 ? -1 : k === 3 ? 1 : 0, U = u + du, W = v + dv, A = a + du, E = e + dv; if (U < 0 || W < 0 || U >= WIN || W >= WIN || A < 0 || E < 0 || A >= N || E >= N) continue; const p = W * WIN + U; if (F[p] <= d) continue; const n = E * N + A; if (!free(n) || Math.abs(Y[n] - y) > 60) continue; F[p] = d; Q[t++] = p; } } F.h = h; F.t = t; }
  const steps = (F, i, j) => { const u = i - F.i, v = j - F.j; return u < 0 || v < 0 || u >= WIN || v >= WIN ? 65535 : F[v * WIN + u]; };
  /** Which way to walk from (x, z) to get to (tx, tz): sets way[0], way[1]. False if there is no way, or it is too far. */
  const way = [0, 0];
  function lead(x, z, tx, tz, stroll, sure) {
    { const l = Math.hypot(tx - x, tz - z); if (l < 14 && l > 0.01 && open(x, z, tx, tz, l)) { way[0] = (tx - x) / l; way[1] = (tz - z) / l; return true; } if (stroll) return false; } // only a few steps for no reason: not worth a search
    let F = field(tx, tz); const i = ci(x), j = ci(z); reach(F, i, j, sure);
    // not there yet: a field for almost the same place will do, as it was there a moment ago. If there is none, straight on for now
    if (!sure && pending(F, i, j)) { due ||= [F, (F.j + HW) * N + F.i + HW, i, j]; let near = null; for (const G of fields.values()) if (Math.abs(G.i - F.i) < 8 && Math.abs(G.j - F.j) < 8 && steps(G, i, j) < 65535) near = G; if (near) F = near; else { const l = Math.hypot(tx - x, tz - z) || 1; way[0] = (tx - x) / l; way[1] = (tz - z) / l; return true; } }
    let b = steps(F, i, j), bi = i, bj = j; if (b === 0) { const l = Math.hypot(tx - x, tz - z) || 1; way[0] = (tx - x) / l; way[1] = (tz - z) / l; return true; }
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const a = i + u, e = j + v, f = steps(F, a, e); if (f >= b) continue; if ((Math.abs(u) > 1 || Math.abs(v) > 1 || u && v) && !clear(i, j, a, e)) continue; b = f; bi = a; bj = e; }
    if (b === 65535 || bi === i && bj === j) return false; const X = cx(bi) - x, Z = cx(bj) - z, l = Math.hypot(X, Z) || 1; way[0] = X / l; way[1] = Z / l; return true;
  }
  /** Can one simply walk straight there? */
  function open(x, z, tx, tz, l) { let y = -1e9; const nx = -(tz - z) / l * 0.2, nz = (tx - x) / l * 0.2; for (let d = 0; d <= l; d += 0.35) { const X = x + (tx - x) * d / l, Z = z + (tz - z) * d / l, c = ci(Z) * N + ci(X); if (!free(c) || !free(ci(Z + nz) * N + ci(X + nx)) || !free(ci(Z - nz) * N + ci(X - nx))) return false; if (y > -1e8 && Math.abs(Y[c] - y) > 45) return false; y = Y[c]; } return true; }
  function clear(i, j, a, e) { const k = Math.max(Math.abs(a - i), Math.abs(e - j)) * 2; for (let q = 1; q <= k; q++) { const u = i + (a - i) * q / k, v = j + (e - j) * q / k; if (!free(Math.floor(v + 0.499) * N + Math.floor(u + 0.499)) || !free(Math.ceil(v - 0.499) * N + Math.ceil(u - 0.499))) return false; } return true; }
  /** Everything that can be walked to from (x, z). For tests: it looks at the whole map. */
  function flood(x, z) { const R = new Uint8Array(N * N), q = [ci(z) * N + ci(x)]; free(q[0]); R[q[0]] = 1; while (q.length) { const c = q.pop(), i = c % N; for (const n of [i ? c - 1 : -1, i < N - 1 ? c + 1 : -1, c - N, c + N]) if (n >= 0 && n < N * N && !R[n] && free(n) && Math.abs(Y[n] - Y[c]) <= 60) { R[n] = 1; q.push(n); } } return (a, b) => !!R[ci(b) * N + ci(a)]; }
  const walkable = (x, z) => free(ci(z) * N + ci(x));
  return { ground, /** Works out the ground ahead of time, a little at each call. True when it is there. */ lay: ground.lay || (() => true), floor, push, roof, ray, sees, veil, spots, lead, way, walkable, here, away, warm, think, forget, flood, reach: (x, z, tx, tz) => flood(tx, tz)(x, z) };
}

/** The ground is worked out on a grid and read in between: the picture and the rules use the same surface. A wide map is worked out in squares, when they are needed. */
function heights(yard, size) {
  if (yard.wide) {
    const T = 32, n = Math.ceil(size * 2 / T), tiles = new Array(n * n); const make = (i, j) => { const H = new Float32Array(33 * 33); for (let b = 0; b < 33; b++) for (let a = 0; a < 33; a++) H[b * 33 + a] = yard.ground(i * T + a - size, j * T + b - size); return tiles[j * n + i] = H; };
    /** One row of the square at (x, z). True when it is whole: a square at once takes longer than a picture can spare. */
    const half = new Map(), lay = (x, z) => { const i = clamp(x + size, 0, size * 2 - 0.001) / T | 0, j = clamp(z + size, 0, size * 2 - 0.001) / T | 0, k = j * n + i; if (tiles[k]) return true; let o = half.get(k); if (!o) half.set(k, o = { H: new Float32Array(33 * 33), b: 0 }); for (let a = 0; a < 33; a++) o.H[o.b * 33 + a] = yard.ground(i * T + a - size, o.b + j * T - size); if (++o.b < 33) return false; half.delete(k); tiles[k] = o.H; return true; };
    return Object.assign((x, z) => { const u = clamp(x + size, 0, size * 2 - 0.001), v = clamp(z + size, 0, size * 2 - 0.001), i = u / T | 0, j = v / T | 0, H = tiles[j * n + i] || make(i, j), p = u - i * T, q = v - j * T, a = p | 0, b = q | 0, s = p - a, t = q - b, k = b * 33 + a; return (H[k] * (1 - s) + H[k + 1] * s) * (1 - t) + (H[k + 33] * (1 - s) + H[k + 34] * s) * t; }, { lay });
  }
  const s = 0.5, n = Math.ceil(size * 2 / s) + 2, H = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = yard.ground(i * s - size, j * s - size);
  return (x, z) => { const u = clamp((x + size) / s, 0, n - 1.001), v = clamp((z + size) / s, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + n] * (1 - a) + H[k + n + 1] * a) * b; };
}
