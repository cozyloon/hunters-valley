// What another player's hunter is called: a free one has a name only at home.
import { PEOPLE } from './people.js';
/** The picture of a hunter: with a bow for those who carry one. gun: their first weapon. */
export const portrait = (who, gun) => (PEOPLE[who] || PEOPLE[0]).id + (gun === 'bow' ? '-bow' : '');
export const called = s => (s.free ? 'Free hunter' : (PEOPLE[s.who] || PEOPLE[0]).name);
