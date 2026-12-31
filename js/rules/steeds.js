// Horses that lie wounded on the ground. They always lie at the same spots; which of them still live differs from hunt to hunt.
// Whoever walks by makes them scream, and everything around hears it. Creeping past helps, or ending their pain. No graphics or sound here.
import { rng } from './math.js';
/** The trunk and the neck as they lie, seen from above: from the middle to the front (v is negative there), half width, half length, height. */
export const LIES = [{ v: 0.05, w: 0.36, d: 0.8, h: 0.5 }, { v: -1.12, w: 0.24, d: 0.38, h: 0.3 }];
export function alive(L, seed) { const r = rng((seed ^ 0x57eed5) >>> 0); return L.map(() => r() < 0.6); }
export function makeSteeds({ S, D, yard, say, noise }) {
  const L = yard.steeds || [], K = D.steed; S.steeds = alive(L, S.seed).map(on => ({ hp: on ? K.health : 0, loud: 0, next: 0, by: -1 }));
  const tell = (what, i, o) => say('steed', { what, id: i, x: L[i].x, y: L[i].y + 0.5, z: L[i].z, ...o }), scream = (i, r) => { const q = S.steeds[i]; q.next = S.t + (2.7 + S.rand() * 1.9) * 60; tell('cry', i); noise(L[i].x, L[i].z, r); };
  function watch() {
    if (S.t % 6) return; for (let i = 0; i < L.length; i++) { const c = L[i], q = S.steeds[i]; if (q.hp <= 0) continue;
      for (const m of S.men) { if (!m.alive || m.away || Math.abs(m.x - c.x) > K.near || Math.abs(m.z - c.z) > K.near) continue; if (Math.hypot(m.x - c.x, m.z - c.z) < (m.low > 0.5 ? K.creep : K.near) && (m.speed > 0.2 || q.loud > S.t)) { q.loud = S.t + K.calm * 60; q.by = m.i; } }
      if (q.loud > S.t && S.t >= q.next) scream(i, K.noise); }
  }
  /** Which horse lies at this point, and whether it is its neck or head: [number, 0 or 1], or nothing. */
  function at(x, y, z) { for (let i = 0; i < L.length; i++) { const c = L[i], X = x - c.x, Z = z - c.z; if (Math.abs(X) > 2 || Math.abs(Z) > 2) continue; const a = Math.cos(c.a), b = Math.sin(c.a), u = X * a - Z * b, v = X * b + Z * a, k = LIES.findIndex(p => Math.abs(u) < p.w + 0.06 && Math.abs(v - p.v) < p.d + 0.06 && y < c.y + p.h + 0.08); if (k >= 0) return [i, k]; } return null; }
  /** n: how hard. e: where it was hit and with what. A quick death is a quiet one. */
  function hurt([i, neck], n, by, e) { const q = S.steeds[i], was = q.hp > 0; if (was) q.hp -= n * (neck ? 2.2 : 1); const dies = was && q.hp <= 0; tell(dies ? 'die' : 'hit', i, { ...e, by, dead: was ? 0 : 1 }); if (dies) noise(L[i].x, L[i].z, K.last); else if (was) { q.loud = S.t + K.calm * 60; scream(i, K.noise); } }
  /** Fire or a blast that reaches one. */
  function near(x, y, z, r, by, n) { for (let i = 0; i < L.length; i++) { const c = L[i]; if (S.steeds[i].hp > 0 && Math.hypot(c.x - x, c.z - z) < r + 0.7 && Math.abs(c.y - y) < 2.5) hurt([i, 0], n, by, { how: 'fire' }); } }
  return { watch, at, hurt, near };
}
