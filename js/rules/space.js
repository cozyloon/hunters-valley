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

  // the ways between things, on a grid of half metres
  const N = Math.floor(yard.half * 2 / NAV), open = new Uint8Array(N * N), cx = i => (i + 0.5) * NAV - yard.half, ci = v => clamp(Math.floor((v + yard.half) / NAV), 0, N - 1), Y = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = cx(i), z = cx(j), y = Y[j * N + i] = floor(x, z, 0.4, 0.05); open[j * N + i] = here(x, z).some(o => o.y1 > y + STEP && o.y0 < y + 1.6 && away(o, x, z) < 0.3) ? 0 : 1; }
  const fields = new Map(), Q = new Int32Array(N * N);
  /** Steps from every place to (x, z). The last 32 answers are kept. */
  function field(x, z) {
    let c = ci(z) * N + ci(x); if (!open[c]) { let b = 1e9, w = c; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const a = ci(x) + i, e = ci(z) + j; if (a < 0 || e < 0 || a >= N || e >= N || !open[e * N + a]) continue; const d = i * i + j * j; if (d < b) { b = d; w = e * N + a; } } c = w; }
    let F = fields.get(c); if (F) { fields.delete(c); fields.set(c, F); return F; } if (fields.size > 31) { const k = fields.keys().next().value; F = fields.get(k); fields.delete(k); } else F = new Uint16Array(N * N);
    F.fill(65535); let h = 0, t = 0; Q[t++] = c; F[c] = 0; while (h < t) { const q = Q[h++], d = F[q] + 1, i = q % N; for (let k = 0; k < 4; k++) { const p = k === 0 ? (i ? q - 1 : -1) : k === 1 ? (i < N - 1 ? q + 1 : -1) : k === 2 ? q - N : q + N; if (p >= 0 && p < N * N && open[p] && F[p] > d && Math.abs(Y[p] - Y[q]) < 0.6) { F[p] = d; Q[t++] = p; } } } fields.set(c, F); return F;
  }
  /** Which way to walk from (x, z) to get to (tx, tz): sets way[0], way[1]. False if there is no way. */
  const way = [0, 0];
  function lead(x, z, tx, tz) {
    const F = field(tx, tz), i = ci(x), j = ci(z); let b = F[j * N + i], bi = i, bj = j; if (b === 0) { const l = Math.hypot(tx - x, tz - z) || 1; way[0] = (tx - x) / l; way[1] = (tz - z) / l; return true; }
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const a = i + u, e = j + v; if (a < 0 || e < 0 || a >= N || e >= N) continue; const f = F[e * N + a]; if (f >= b) continue; if ((Math.abs(u) > 1 || Math.abs(v) > 1 || u && v) && !clear(i, j, a, e)) continue; b = f; bi = a; bj = e; }
    if (b === 65535 || bi === i && bj === j) return false; const X = cx(bi) - x, Z = cx(bj) - z, l = Math.hypot(X, Z) || 1; way[0] = X / l; way[1] = Z / l; return true;
  }
  function clear(i, j, a, e) { const k = Math.max(Math.abs(a - i), Math.abs(e - j)) * 2; for (let q = 1; q <= k; q++) { const u = i + (a - i) * q / k, v = j + (e - j) * q / k; if (!open[Math.floor(v + 0.499) * N + Math.floor(u + 0.499)] || !open[Math.ceil(v - 0.499) * N + Math.ceil(u - 0.499)]) return false; } return true; }
  const walkable = (x, z) => !!open[ci(z) * N + ci(x)];
  return { ground, floor, push, roof, ray, sees, lead, way, walkable, here, away, reach: (x, z, tx, tz) => field(tx, tz)[ci(z) * N + ci(x)] < 65535 };
}

/** The ground is worked out once, on a grid, and read in between: the picture and the rules use the same surface. */
function heights(yard, size) {
  const s = 0.5, n = Math.ceil(size * 2 / s) + 2, H = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = yard.ground(i * s - size, j * s - size);
  return (x, z) => { const u = clamp((x + size) / s, 0, n - 1.001), v = clamp((z + size) / s, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * n + i; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + n] * (1 - a) + H[k + n + 1] * a) * b; };
}
