// What the sky is like in a hunt. It follows from the seed, so everybody in a match has the same.
import { rng } from './math.js';
export const SKIES = ['day', 'dusk', 'rain'];
/** Half of all hunts are by day, a quarter at dusk and a quarter in the rain. */
export const weather = seed => { const r = rng((seed ^ 0x2f6e2b1) >>> 0)(); return r < 0.5 ? 'day' : r < 0.75 ? 'dusk' : 'rain'; };
/** The storm that comes with the rain. Time is cut into pieces of SPELL seconds, and in most of them there is one stroke. It follows from the seed as well, so all hunters see the same lightning at the same moment.
 * at: seconds after the start. far: it stays in the clouds. a: which way, d: how far from the middle of the valley, as a part of its half. tree: 0 to 1, which tree it strikes, when it comes down inside. */
export const SPELL = 11;
export function stroke(seed, n) {
  const r = rng((seed ^ 0x51ab37 ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0); if (n < 1 || r() < 0.18) return null; const kind = r(), at = (n + r() * 0.75) * SPELL;
  return { n, at, far: kind < 0.35, tree: kind > 0.6 ? r() : -1, a: r() * 6.283, d: 1.06 + r() * 0.5, seed: r() * 1e9 | 0, beats: 2 + (r() * 3 | 0) };
}
