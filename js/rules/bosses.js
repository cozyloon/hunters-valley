// The demons a hunt can be about. Which one it is comes out of the seed, so browser and server agree without a word.
import { rng } from './math.js';
import { makeDemon } from './demon.js';
import { makeRiri } from './riri.js';
import { makeMohini } from './mohini.js';
import { makeKalu } from './kalu.js';
export const BOSSES = {
  mahasohona: { name: 'Mahasohona', si: 'මහසෝනා', make: makeDemon, key: 'demon' },
  riri: { name: 'Riri Yaka', si: 'රීරි යකා', make: makeRiri, key: 'riri' },
  mohini: { name: 'Mohini', si: 'මෝහිනී', make: makeMohini, key: 'mohini' },
  kalu: { name: 'Kalu Kumaraya', si: 'කළු කුමාරයා', make: makeKalu, key: 'kalu' },
};
const KEYS = Object.keys(BOSSES);
export const pick = seed => KEYS[rng((seed ^ 0x5a17c3) >>> 0)() * KEYS.length | 0];
