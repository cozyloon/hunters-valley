// What the sky is like in a hunt. It follows from the seed, so everybody in a match has the same.
import { rng } from './math.js';
export const SKIES = ['day', 'dusk', 'rain'];
/** Day, dusk and rain are equally common. */
export const weather = seed => SKIES[(seed >>> 0) % SKIES.length];
/** The seed for round n. The three skies and the four demons (pick in bosses.js) take turns, both read from the same number: after ROUNDS hunts every demon has come once under every sky, and it begins again. */
export const ROUNDS = 12;
export const turned = (seed, n) => { const s = seed >>> 0; return s - s % ROUNDS + n % ROUNDS; };
/** The storm that comes with the rain. Time is cut into pieces of SPELL seconds, and in most of them there is one stroke. It follows from the seed as well, so all hunters see the same lightning at the same moment.
 * at: seconds after the start. far: it stays in the clouds. a: which way, d: how far from the middle of the valley, as a part of its half. tree: 0 to 1, which tree it strikes, when it comes down inside. */
export const SPELL = 11;
export function stroke(seed, n) {
  const r = rng((seed ^ 0x51ab37 ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0); if (n < 1 || r() < 0.18) return null; const kind = r(), at = (n + r() * 0.75) * SPELL;
  return { n, at, far: kind < 0.35, tree: kind > 0.6 ? r() : -1, a: r() * 6.283, d: 1.06 + r() * 0.5, seed: r() * 1e9 | 0, beats: 2 + (r() * 3 | 0) };
}
