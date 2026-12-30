// What the sky is like in a hunt. It follows from the seed, so everybody in a match has the same.
import { rng } from './math.js';
export const SKIES = ['dusk', 'day', 'rain'];
export const weather = seed => SKIES[rng((seed ^ 0x2f6e2b1) >>> 0)() * SKIES.length | 0];
