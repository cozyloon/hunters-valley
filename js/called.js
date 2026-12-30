// What another player's hunter is called: a free one has a name only at home.
import { PEOPLE } from './people.js';
export const called = s => (s.free ? 'Free hunter' : (PEOPLE[s.who] || PEOPLE[0]).name);
