// Light that comes back: where the sun falls through a door or a window it lights the floor, and the floor lights the room. What sky shows through the openings lights it too. Only at high quality; it follows doors that open and shut.
import { THREE, U } from './gfx.js';
const GRID = 6, WAYS = 24, C = new THREE.Color();
export function makeBounce(space) {
  const know = new Map(); let n = 0;
  /** One room, a few rays at a time. */
  const room = (r, top) => { const key = r.x * 7919 + r.y; let q = know.get(key); if (!q) know.set(key, q = { i: 0, sun: [0, 0, 0, 0], sky: [0, 0, 0, 0], a: [0, 0, 0, 0], b: [0, 0, 0, 0], got: false, y: space.floor(r.x, r.y, top - 1.2) }); return q; };
  function look(q, r, top, sx, sy, sz) {
    const i = q.i++; if (i < GRID * GRID) { const x = r.x + ((i % GRID + 0.5) / GRID * 2 - 1) * (r.z - 0.25), z = r.y + (((i / GRID | 0) + 0.5) / GRID * 2 - 1) * (r.w - 0.25), y = space.floor(x, z, top - 1.2); if (sy > 0.05 && y < top - 1 && !space.ray(x, y + 0.04, z, sx, sy, sz, 40)) { q.a[0] += x; q.a[1] += y; q.a[2] += z; q.a[3]++; } return; }
    const j = i - GRID * GRID; if (j < WAYS * 2) { const a = (j % WAYS) / WAYS * 6.2832, up = j < WAYS ? 0.03 : 0.34, c = Math.cos(up), dx = Math.cos(a) * c, dz = Math.sin(a) * c, dy = Math.sin(up), y = q.y + 1.3, far = Math.min(Math.abs(dx) > 1e-4 ? r.z / Math.abs(dx) : 99, Math.abs(dz) > 1e-4 ? r.w / Math.abs(dz) : 99); if (!space.ray(r.x, y, r.y, dx, dy, dz, far + 3)) { q.b[0] += r.x + dx * far * 0.96; q.b[1] += y + dy * far; q.b[2] += r.y + dz * far * 0.96; q.b[3]++; } return; }
    for (const [from, to, all] of [[q.a, q.sun, GRID * GRID], [q.b, q.sky, WAYS * 2]]) { const k = from[3]; if (k) for (let m = 0; m < 3; m++) to[m] = from[m] / k; to[3] = k / all; from.fill(0); } q.i = 0; q.got = true;
  }
  const now = Array.from({ length: 6 }, () => [0, 0, 0, 0]);
  return function update(dt, sun, on) {
    const S = U.uSun.value, out = U.uBounce.value; if (!on) { for (const v of out) v.w = 0; return; }
    for (let i = 0; i < 3; i++) { const r = U.uRoom.value[i]; if (!(r.z > 0)) { out[i].w = out[i + 3].w = 0; continue; } const q = room(r, U.uTop.value[i]), area = Math.min(60, r.z * r.w * 4); for (let k = i === n % 3 ? 5 : 0; k > 0; k--) look(q, r, U.uTop.value[i], S.x, S.y, S.z);
      for (const [j, L, w] of [[i, q.sun, area * S.y * 0.9], [i + 3, q.sky, Math.sqrt(area) * 1.5]]) { const v = out[j], to = L[3] * w, k = 1 - Math.exp(-3 * dt); if (!q.got) { v.w = 0; continue; } if (v.w < 0.01 || Math.hypot(v.x - L[0], v.z - L[2]) > 6) { v.set(L[0], L[1] + (j < 3 ? 0.12 : 0), L[2], v.w < 0.01 ? to * 0.02 + 0.011 : 0.011); } v.x += (L[0] - v.x) * k; v.y += (L[1] + (j < 3 ? 0.12 : 0) - v.y) * k; v.z += (L[2] - v.z) * k; v.w += (to - v.w) * k; } }
    n++; if (know.size > 40) know.clear(); U.uBounceCol.value.copy(C.set(sun.color)).multiplyScalar(sun.intensity * 0.45).multiply(C.setRGB(0.62, 0.50, 0.37)); U.uDoorCol.value.copy(U.uHorizon.value).lerp(U.uZenith.value, 0.35).multiplyScalar(1.35);
  };
}
