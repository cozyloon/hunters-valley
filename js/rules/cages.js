// Dog kennels and chicken coops. They stand at fixed spots at every place. Usually one of the three is lived in: it is red, and a lamp burns over it.
// Whoever comes near is given away to everything around. A broken lamp burns the cage and what is in it, and then it is silent for good.
import { rng } from './math.js';
export const CAGE = { dogs: { w: 2.5, d: 1.7, h: 1.3, n: 2, lamp: 0.5 }, hens: { w: 2, d: 1.1, h: 1.45, n: 4, lamp: 0.5 } };
/** Which cages have animals in this hunt: mostly one at a place, now and then two or none. The same for everybody, because it comes from the number of the hunt. */
export function lived(cages, seed) {
  const r = rng((seed ^ 0x5ca1ab1e) >>> 0), by = new Map(), on = new Set(); cages.forEach((c, i) => (by.get(c.at) || by.set(c.at, []).get(c.at)).push(i));
  for (const L of by.values()) { const q = r(), n = q < 0.12 ? 0 : q < 0.3 ? 2 : 1, l = [...L]; for (let k = 0; k < n && l.length; k++) on.add(l.splice(r() * l.length | 0, 1)[0]); } return on;
}
export function makeCages({ S, D, yard, say, noise }) {
  const L = yard.cages || [], on = lived(L, S.seed), K = D.cage; S.cages = L.map((c, i) => { const n = on.has(i) ? CAGE[c.k].n : 0; if (!n) S.out.add(c.lamp); return { all: n, n, burnt: 0, loud: 0, next: 0, by: -1 }; });
  const tell = (k, i, o) => say(k, { id: i, what: L[i].k, x: L[i].x, y: L[i].y + 0.7, z: L[i].z, ...o });
  /** Somebody walks by. Dogs hear more than hens do, and both hear little of somebody who creeps. */
  function watch() {
    if (S.t % 6) return; for (let i = 0; i < L.length; i++) { const c = L[i], q = S.cages[i]; if (!q.n || q.burnt) continue; const k = K[c.k];
      for (const m of S.men) { if (!m.alive || m.away || Math.abs(m.x - c.x) > k.near || Math.abs(m.z - c.z) > k.near) continue; if (Math.hypot(m.x - c.x, m.z - c.z) < (m.low > 0.5 ? k.creep : k.near) && (m.speed > 0.2 || q.loud > S.t)) { if (q.loud <= S.t) q.next = 0; q.loud = S.t + K.calm * 60; q.by = m.i; } }
      if (q.loud > S.t && S.t >= q.next) { q.next = S.t + (0.75 + S.rand() * 0.8) * 60; tell('cage', i); noise(c.x, c.z, k.noise); } }
  }
  /** The oil runs down and everything burns. */
  function burn(i, by = -1) { const c = L[i], q = S.cages[i]; if (!q || q.burnt || !q.all) return false; const n = q.n; q.burnt = S.t || 1; q.n = 0; S.out.add(c.lamp); S.fires.push({ id: c.lamp, x: c.x, y: c.y, z: c.z, t: K.burns, by }); tell('kennel', i, { n }); noise(c.x, c.z, n ? K.cry : 22); return true; }
  /** Something flies into a cage: one animal less. */
  function hit(x, y, z) { for (let i = 0; i < L.length; i++) { const c = L[i], q = S.cages[i], G = CAGE[c.k]; if (!q.n || Math.abs(x - c.x) > 2 || Math.abs(z - c.z) > 2 || y > c.y + G.h + 0.05) continue; const a = Math.cos(c.a), b = Math.sin(c.a), X = x - c.x, Z = z - c.z; if (Math.abs(X * a - Z * b) > G.w / 2 + 0.06 || Math.abs(X * b + Z * a) > G.d / 2 + 0.06) continue; q.n--; tell('caged', i, { n: q.n }); noise(c.x, c.z, K[c.k].noise); if (q.n) q.loud = S.t + K.calm * 60; return true; } return false; }
  /** Fire that reaches a cage from outside. */
  function near(x, y, z, r, by) { for (let i = 0; i < L.length; i++) { const c = L[i]; if (!S.cages[i].burnt && S.cages[i].all && Math.hypot(c.x - x, c.z - z) < r + 0.6 && Math.abs(c.y - y) < 2) burn(i, by); } }
  const lamps = new Map(L.map((c, i) => [c.lamp, i]));
  return { watch, burn, hit, near, lamp: l => lamps.get(l) ?? -1 };
}
