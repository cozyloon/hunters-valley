// The demons a hunt can be about. Which one it is comes out of the seed, so browser and server agree without a word.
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
/** Where the demon is to be looked for: its lair while it lives, its body when it is dead. The map and Demon Sight both ask here, so they always show the same place. */
export const spotOf = S => (S.task === 'kill' || !S.demon ? { x: S.lair.lair[0], z: S.lair.lair[1] } : S.demon);
const KEYS = Object.keys(BOSSES);
/** All four are equally common, and they take turns: see turned in weather.js. */
export const pick = seed => KEYS[(seed >>> 0) % KEYS.length];
