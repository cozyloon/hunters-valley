// The credits: who made the game, and whose free work is in it. They roll by like the end of a film.
const MAKER = 'Chathumal Sangeeth', DID = 'Idea, design and development', THANKS = 'Thank you for playing', BACK = 'Back to the valley', CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/', BYSA = 'https://creativecommons.org/licenses/by-sa/4.0/';
const heading = () => { const h = el('h1'), a = el('span', '', 'සොහොන් දඩයම'), b = el('small', '', 'Sohon Dadayama', 1); a.lang = 'si'; h.append(a, b); return h; };
const SECTIONS = [
  ['The game', 'The demons come from Sri Lankan folk belief and are told freely here.', () => [['Story, hunters and places', LINE(MAKER)], ['Models, monsters and weapons', LINE(MAKER, 'Made in code for this game')], ['Programming and online play', LINE(MAKER)]]],
  ['Music', 'Composed for this game and played with recorded instruments', () => [['Instruments', LINE('Sam Gossner, Versilian Studios', 'VSCO 2 Community Edition', 'https://versilian-studios.com/vsco-community/', 'CC0 1.0', CC0)]]],
  ['Recorded sounds', 'Cut and layered for this game. Every other sound is made in code.', () => [
    ['Gunshots', LINE('Ben Jaszczak, Brian Nelson, Kevin Heras, Matthew Nanney', 'The Free Firearm Sound Library', 'https://opengameart.org/content/the-free-firearm-sound-library', 'CC0 1.0', CC0)],
    ['Loading', LINE('SpringySpringo', 'Gun reload sounds', 'https://opengameart.org/content/gun-reload-sounds', 'CC0 1.0', CC0)],
    ['Voices of the hunters', LINE('thebardofblasphemy', 'Grunts of male death and pain', 'https://opengameart.org/content/grunts-male-death-and-pain', 'CC0 1.0', CC0), LINE('qubodup', '15 vocal male strain/hurt/pain/jump sounds', 'https://opengameart.org/content/15-vocal-male-strainhurtpainjump-sounds', 'CC0 1.0', CC0)],
    ['Voices of the dead', LINE('artisticdude', 'Zombies Sound Pack', 'https://opengameart.org/content/zombies-sound-pack', 'CC0 1.0', CC0), LINE('Darsycho', 'Hungry ghoul', 'https://opengameart.org/content/hungry-ghoul', 'CC0 1.0', CC0), LINE('AntumDeluge', 'Undead Moans', 'https://opengameart.org/content/undead-moans', 'CC0 1.0', CC0)],
    ['Footsteps', LINE('Fantozzi', 'Fantozzi\'s Footsteps', 'https://opengameart.org/content/fantozzis-footsteps-grasssand-stone', 'CC0 1.0', CC0), LINE('Corsica_S', '42 Snow and Gravel Footsteps', 'https://opengameart.org/content/42-snow-and-gravel-footsteps', 'CC0 1.0', CC0)],
    ['Blows', LINE('Independent.nu', '8 wet squish, slurp impacts', 'https://opengameart.org/content/8-wet-squish-slurp-impacts', 'CC0 1.0', CC0)],
    ['Crows', LINE('Manoj Karingamadathil', 'House Crow From Kuniyan Wetlands, Kerala', 'https://commons.wikimedia.org/wiki/File:House_Crow_From_Kuniyan_Wetlands,_Kerala_220507-000.wav', 'CC BY-SA 4.0', BYSA), LINE('Ganesh Mohan T', 'Crow 01', 'https://commons.wikimedia.org/wiki/File:Crow_01.wav', 'CC BY-SA 4.0', BYSA), LINE('Vis M', 'Crow 01a', 'https://commons.wikimedia.org/wiki/File:Crow_01a.wav', 'CC BY-SA 4.0', BYSA)]]],
  ['Letters and code', '', () => [['Letters', LINE('The Abhaya Libre Project Authors', 'Abhaya Libre', 'https://fonts.google.com/specimen/Abhaya+Libre', 'SIL Open Font License 1.1', 'vendor/ABHAYA-LIBRE-LICENSE.txt')], ['3D graphics', LINE('The three.js authors', 'three.js', 'https://threejs.org', 'MIT License', 'vendor/THREE-LICENSE.txt')]]],
  ['Services', '', () => [['Game server and team voice', LINE('Cloudflare')], ['Sign in', LINE('Google')]]],
];
const LINE = (who, what = '', url = '', licence = '', at = '') => ({ who, what, url, licence, at }), el = (n, c, t, own) => { const e = document.createElement(n); if (c) e.className = c; if (t) e.textContent = t; if (own) e.dataset.own = ''; return e; };
const link = (t, url) => { if (!url) return el('span', '', t, 1); const a = el('a', '', t, 1); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
let box = null, still = 0, at = 0;
function build() {
  box = el('dialog'); box.id = 'credits'; box.setAttribute('aria-label', 'Credits'); const roll = el('div', 'roll'), back = el('button', 'back', BACK); roll.tabIndex = 0; back.type = 'button'; back.onclick = () => box.close();
  roll.append(heading(), el('p', 'by', 'A game by'), el('p', 'maker', MAKER, 1), el('p', 'did', DID));
  for (const [name, note, rows] of SECTIONS) { roll.append(el('h2', '', name)); if (note) roll.append(el('p', 'note', note)); const list = el('dl'); for (const [role, ...L] of rows()) { list.append(el('dt', '', role)); for (const q of L) { const d = el('dd'); d.append(el('b', '', q.who, 1)); if (q.what || q.licence) { const s = el('small'); if (q.what) s.append(link(q.what, q.url)); if (q.licence) { if (q.what) s.append(', '); s.append(link(q.licence, q.at)); } d.append(s); } list.append(d); } } roll.append(list); }
  roll.append(el('p', 'end', THANKS)); box.append(roll, back); document.body.append(box);
  // it rolls by itself; whoever takes hold of it reads at their own speed
  const hold = () => { still = performance.now() + 2500; }; for (const t of ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'focusin']) roll.addEventListener(t, hold, { passive: true }); box.addEventListener('keydown', e => { hold(); e.stopPropagation(); }); box.addEventListener('keyup', e => e.stopPropagation());
}
/** Opens the credits over the menu. click: the sound of a button. */
export function openCredits(click = () => {}) {
  if (!box) build(); if (box.open) return; const roll = box.firstChild, calm = matchMedia('(prefers-reduced-motion: reduce)').matches; box.showModal(); roll.scrollTop = at = 0; still = performance.now() + 1600; let was = performance.now(); roll.focus({ preventScroll: true }); still = was + 1600; box.onclose = () => click();
  const step = now => { if (!box.open) return; const dt = Math.min(0.1, (now - was) / 1000); was = now; if (calm || now < still) at = roll.scrollTop; else { at += dt * Math.max(34, innerHeight * 0.062); roll.scrollTop = at; } requestAnimationFrame(step); }; requestAnimationFrame(step);
}
