// The three practice hunts: what each one teaches, and how the valley is set up for it. They run on the real rules; only lesson 2
// has gentler values, in a copy of its own. Nothing here counts: no money, no hunter and no gun is lost.
// A step: key and touch are its words, done(m, o, w) ends it. on(w) prepares it, each(w, o) looks after it in every picture. goal(w): the place to go to, which is marked on the screen.
// o: what has been done since the step began. w: { m, S, space, D, yard, map, ping, spare }.
import { waits } from './rules/valley.js';
const whole = w => { w.m.caps = [...w.D.hunter.bars]; w.m.bars = [...w.D.hunter.bars]; w.m.bleed = 0; w.m.max = w.m.hp = w.m.bars.reduce((a, b) => a + b); };
const sore = w => { whole(w); w.m.bars = w.m.bars.map((v, i) => (i < 1 ? v : i < 2 ? v * 0.7 : 0)); w.m.hp = w.m.bars.reduce((a, b) => a + b); };

/** One of the dead climbs out of the ground d metres in front of the hunter, or as near to that as there is room. */
export function raise(w, d, awake) {
  const { m, S, space } = w, o = w.spare.shift(); if (!o) return null; let at = null;
  for (let r = d; r > 5 && !at; r -= 2) for (let k = 0; k < 15 && !at; k++) { const a = m.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.16, x = m.x - Math.sin(a) * r, z = m.z - Math.cos(a) * r; if (space.walkable(x, z) && space.lead(x, z, m.x, m.z) && Math.abs(space.floor(x, z, 0.5) - space.ground(x, z)) < 0.1 && !(w.yard.steeds || []).some(q => Math.hypot(q.x - x, q.z - z) < 3)) at = [x, z]; }
  if (!at) return null; const [x, z] = at, y = space.floor(x, z, 1); Object.assign(o, { x, z, y, bx: x, bz: z, tx: x, tz: z, hx: x, hz: z, hp: w.D.dead[o.kind].health, yaw: Math.atan2(-(m.x - x), -(m.z - z)), up: 1, kneel: 1, st: 'seek', t: -70, lost: 0, foe: -1, stun: 0, burn: 0, venom: 0, cut: 0 }); if (awake) { o.tx = m.x; o.tz = m.z; } S.ev.push({ k: 'rise', id: o.id, x, y, z }); return o;
}
/** A beginner never runs out of rounds. */
const filled = ({ m }) => { if (!m.act && Object.values(m.guns).every(g => !g.mag && !g.spare)) for (const k in m.guns) m.guns[k].spare = m.tune[k].spare; };
const gone = o => !o || o.st === 'gone' || o.hp <= 0;

const caught = w => (w.S.traps.some(q => q.shut) || !w.S.traps.length ? 'The iron holds it fast. Put it to rest before it gets free' : 'One of the dead is coming. Stay behind the trap and let it walk in');

/** Lays a fallen hunter on free ground d metres ahead, with the bars that burn. */
function lay(w, o, d, caps) {
  const { m, space } = w; let at = null; for (const road of [1, 0]) /* on the path, where no grass hides them, if there is one */ for (let r = d; r > 4 && !at; r -= 1) for (let k = 0; k < 25 && !at; k++) { const a = m.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.25, x = m.x - Math.sin(a) * r, z = m.z - Math.cos(a) * r; if ((!road || w.yard.path(x, z) > 0.75) && space.walkable(x, z) && space.lead(m.x, m.z, x, z) && Math.abs(space.floor(x, z, 0.5) - space.ground(x, z)) < 0.1 && space.ground(x, z) > (w.yard.water ?? -99) + 0.3 && ![...(w.yard.steeds || []), ...w.S.men.filter(q => q !== o && !q.away)].some(q => Math.hypot(q.x - x, q.z - z) < 4)) at = [x, z]; }
  const [x, z] = at || [m.x - Math.sin(m.yaw) * 4, m.z - Math.cos(m.yaw) * 4]; Object.assign(o, { x, z, y: space.floor(x, z, 1), yaw: m.yaw + 2, away: false, alive: false, down: true, caps: [...caps], bars: caps.map(() => 0), hp: 0, max: caps.reduce((a, b) => a + b), burn: 0, char: 0, ash: 0, hot: 0, fell: 0 });
}
const left = o => o.caps.filter(v => v > 0).length;

const PRESSED = 'One of the dead is at you, and every blow stops your hands. Put it to rest first', pressed = w => w.S.dead.some(o => ['chase', 'swing', 'hit'].includes(o.st) && Math.hypot(o.x - w.m.x, o.z - w.m.z) < 16);
const BASICS = [
  { k: 'look', key: 'Look around with the mouse', touch: 'Drag on the right half of the screen to look around', done: (m, o) => o.turn > 2.2 },
  { k: 'walk', key: 'Walk with W A S D', touch: 'Walk with your left thumb', done: (m, o) => o.way > 6 },
  { k: 'run', key: 'Hold Shift to run. It uses up your breath', touch: 'Push your left thumb far up to run. It uses up your breath', done: (m, o) => o.ran > 1.2 },
  { k: 'low', key: 'Press C to crouch. Nobody hears you then', touch: 'Tap the arrow down to crouch. Nobody hears you then', done: m => m.low > 0.9 },
  { k: 'jump', key: 'Press Space to jump. In front of a fence or a window it takes you over', touch: 'Tap the arrow up to jump. In front of a fence or a window it takes you over', done: m => !!m.vault || !m.ground && m.vy > 0.5 },
  { k: 'sight', key: 'Hold E: Demon Sight. The blue light is a trace', touch: 'Tap the eye: Demon Sight. The blue light is a trace', done: (m, o) => o.saw > 0.8 },
  { k: 'blade', key: 'Press 3 for the knife. You run faster with it', touch: 'Tap the two arrows until you hold the knife. You run faster with it', done: m => m.slot === 2 },
  { k: 'bind', hurt: 1, on(w) { sore(w); w.m.bleed = 1; w.m.aid = Math.max(2, w.m.aid); }, key: 'You are bleeding. Press H to bind the wound', touch: 'You are bleeding. Tap the cross to bind the wound', done: m => !m.bleed },
  { k: 'aid', hurt: 1, on(w) { w.had = w.m.aid; if (w.m.hp > 100) sore(w); }, key: 'Press H again: a bandage gives your health back', touch: 'Tap the cross again: a bandage gives your health back', done: (m, o, w) => m.aid < w.had },
  { k: 'kill', each: filled, key: 'Put one of the dead to rest. 1 is the gun, the right button aims, R loads', touch: 'Put one of the dead to rest. The circle aims, the red button fires', done: (m, o, w) => m.kills > 0 },
  { k: 'trace', key: 'Go to the blue light and hold F to search the trace', touch: 'Go to the blue light and hold the button in the middle to search the trace', done: (m, o, w) => w.S.found > 0 },
  { k: 'map', key: 'Press M for the map. The dark part is ruled out', touch: 'Tap the map. The dark part is ruled out', done: (m, o, w) => w.map },
  { k: 'ping', key: w => (w.ping === 'Mouse1' ? 'Press the middle mouse button: your team sees the place you look at' : 'Press the key you chose for showing places: your team sees what you look at'), touch: 'Tap the pin: your team sees the place you look at', done: (m, o) => o.pinged },
];
const after = (...t) => (m, o, w) => t.includes(w.S.task);
const WHOLE = [
  { k: 'lair', key: 'You have found all three traces. Press M: only one place on the map is not dark. The demon lives there', touch: 'You have found all three traces. Tap the map: only one place is not dark. The demon lives there', done: (m, o, w) => w.map },
  { k: 'go', goal: w => ({ x: w.S.lair.lair[0], z: w.S.lair.lair[1] }), key: 'Close the map and walk to the lair. It lies at the mark', touch: 'Close the map and walk to the lair. It lies at the mark', done: (m, o, w) => !w.map && Math.hypot(m.x - w.S.lair.lair[0], m.z - w.S.lair.lair[1]) < 27 || w.S.task !== 'kill' },
  { k: 'fight', each: filled, key: 'Kill the demon. Its face is on its back: shoot it there. When it runs at you, step aside', touch: 'Kill the demon. Its face is on its back: shoot it there. When it runs at you, step aside', done: (m, o, w) => w.S.task !== 'kill' && w.S.demon.st !== 'fall' },
  { k: 'rite', goal: w => w.S.demon, each: filled, key: w => (pressed(w) ? PRESSED : 'Go to the body and hold F to banish the demon'), touch: w => (pressed(w) ? PRESSED : 'Go to the body and hold the button in the middle to banish the demon'), done: after('rite', 'take', 'leave') },
  { k: 'burn', key: 'Wait until it has burnt away, and load your guns with R. In a real hunt everybody now sees this place on the map', touch: 'Wait until it has burnt away, and load your guns. In a real hunt everybody now sees this place on the map', done: after('take', 'leave') },
  { k: 'take', key: 'Hold F to take the bounty', touch: 'Hold the button in the middle to take the bounty', done: m => m.bounty > 0 },
  { k: 'glow', key: 'Hold E, and the right button as well: with a bounty you see hunters through walls, for five seconds', touch: 'Tap the eye and hold the circle: with a bounty you see hunters through walls, for five seconds', done: (m, o) => o.glowed > 0.5 },
  { k: 'way', key: 'Press M again. The yellow sign on the map is your way out', touch: 'Tap the map again. The yellow sign on it is your way out', done: (m, o, w) => w.map },
  { k: 'leave', goal: w => { const [x, z] = waits(w.S.exits[0]); return { x, z }; }, key: 'Go to the horse and stay beside it until the time is up', touch: 'Go to the horse and stay beside it until the time is up', done: m => m.away },
];
const TOOLS = [
  { k: 'knife', on(w) { w.m.knives = 3; w.mark = raise(w, 12); w.thrown = 0; }, each(w) { if (w.m.act === 'toss' && w.m.struck) w.thrown = 1; if (!w.m.knives && !w.m.act) w.m.knives = 3; if (gone(w.mark) && !w.thrown) w.mark = raise(w, 12); }, key: 'A thrown knife makes no noise. Hold G, aim, and let go to hit the dead one', touch: 'A thrown knife makes no noise. Hold the knife button, aim, and let go to hit the dead one', done: (m, o, w) => w.thrown && gone(w.mark) },
  { k: 'lamp', on(w) { w.m.bomb = 'lamp'; w.m.bombs = 1; }, each(w) { if (!w.m.bombs && !w.m.act && !w.S.bombs.length && !w.S.fires.length) w.m.bombs = 1; }, key: 'Hold X, aim, and let go: the lamp breaks and the ground burns', touch: 'Hold the throw button, aim, and let go: the lamp breaks and the ground burns', done: (m, o, w) => w.S.fires.length > 0 },
  { k: 'douse', hurt: 1, on(w) { w.m.burn = w.D.harm.burnFor; w.S.ev.push({ k: 'alight', i: w.m.i }); }, key: 'You are burning! Hold H until the fire is out. Burnt health does not come back', touch: 'You are burning! Hold the cross until the fire is out. Burnt health does not come back', done: m => m.burn <= 0 },
  { k: 'trap', on(w) { whole(w); w.S.fires.length = 0; w.m.trap = 'jaws'; w.m.traps = 1; }, each(w) { if (!w.m.traps && !w.m.act && !w.S.traps.length) w.m.traps = 1; }, key: 'Press T to lay a trap in front of you', touch: 'Tap the trap to lay it in front of you', done: (m, o, w) => w.S.traps.length > 0 },
  { k: 'lure', on(w) { w.mark = raise(w, 13, true); }, each(w) { filled(w); }, key: w => caught(w), touch: w => caught(w), done: (m, o, w) => gone(w.mark) },
  { k: 'bug', on(w) { w.S.traps.length = 0; w.m.bomb = 'spy'; w.m.bombs = 1; }, key: 'Press X: a beetle sits in your hand. The left button sends it off', touch: 'Tap the throw button: a beetle sits in your hand. The red button sends it off', done: m => !!m.bug },
  { k: 'fly', on(w) { w.flew = 0; }, each(w, o, dt) { if (w.m.bug) w.flew += dt; else if (w.flew < 3 && !w.m.bombs && !w.m.act) { w.S.finds = w.S.finds.filter(f => f.k !== 'bug'); w.m.bombs = 1; } }, key: w => (w.m.bug || w.flew >= 3 ? 'You see through its eyes. Fly with W and the mouse, then press X to let it land' : 'Press X again and send the beetle off once more'), touch: w => (w.m.bug || w.flew >= 3 ? 'You see through its eyes. Fly with your left thumb, then tap the throw button to let it land' : 'Tap the throw button again and send the beetle off once more'), done: (m, o, w) => !m.bug && w.flew >= 3 },
  { k: 'fetch', goal: w => w.S.finds.find(f => f.k === 'bug') || w.m, key: 'The beetle lies where it landed. Go there and press F to take it. Holding fire in the air makes it burst', touch: 'The beetle lies where it landed. Go there and tap the button in the middle. Holding fire in the air makes it burst', done: (m, o, w) => !w.S.finds.some(f => f.k === 'bug') },
  { k: 'creep', goal: w => w.horse, key: 'A wounded horse lies at the mark. If you walk up to it, it screams and everybody hears. Press C and creep near', touch: 'A wounded horse lies at the mark. If you walk up to it, it screams and everybody hears. Crouch and creep near', each(w, o, dt) { const h = w.horse, q = w.S.steeds[h.i]; o.near = m2(w.m, h) < 9 && w.m.low > 0.5 && q.hp > 0 && q.loud <= w.S.t ? (o.near || 0) + dt : 0; if (q.hp <= 0) o.near = 9; }, done: (m, o) => o.near > 1 },
  { k: 'pyre', on(w) { whole(w); lay(w, w.foe, 9, [25, 0, 0, 0]); w.S.traps.length = 0; w.m.bomb = 'fusee'; w.m.bombs = 1; }, each(w) { if (!w.m.bombs && !w.m.act && !w.S.bombs.some(b => !b.still) && !(w.foe.burn > 0)) w.m.bombs = 1; }, goal: w => w.foe, key: 'An enemy hunter lies there, and the team can still raise them. Hold X, aim at the body and let go: a fusee sets fire to it', touch: 'An enemy hunter lies there, and the team can still raise them. Hold the throw button, aim at the body and let go: a fusee sets fire to it', done: (m, o, w) => w.foe.burn > 0 || !!w.foe.ash },
  { k: 'ashes', key: 'It burns slowly, and a friend could still put it out. Guard it until it has burnt out. Lamps, fire bottles and burning rounds do the same', touch: 'It burns slowly, and a friend could still put it out. Guard it until it has burnt out. Lamps, fire bottles and burning rounds do the same', done: (m, o, w) => !!w.foe.ash },
  { k: 'save', on(w) { w.S.fires.length = w.S.bombs.length = 0; lay(w, w.pal, 11, [50, 50, 25, 0]); w.H.light(w.pal, -1); }, each(w) { const q = w.pal; if (!q.alive && left(q) < 2) q.char = 0; }, goal: w => w.pal, key: 'Your teammate is burning, and every bar that burns is lost! Run there and hold F: first you put the fire out, then you raise them', touch: 'Your teammate is burning, and every bar that burns is lost! Run there and hold the button in the middle: first you put the fire out, then you raise them', done: (m, o, w) => w.pal.alive },
];
const m2 = (m, h) => Math.hypot(m.x - h.x, m.z - h.z);

/** Somewhere r metres from a place where one can stand and walk straight to it. */
function near(w, x, z, r0, r1, road) { for (let r = r0; r > r1; r -= 3) for (let a = 0; a < 6.28; a += 0.2) { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (w.space.walkable(X, Z) && w.space.lead(X, Z, x, z) && w.space.ground(X, Z) > (w.yard.water ?? -99) + 0.3 && !(w.yard.cages || []).some(c => { const u = Math.max(0, Math.min(1, ((c.x - x) * (X - x) + (c.z - z) * (Z - z)) / (r * r))); return Math.hypot(c.x - x - (X - x) * u, c.z - z - (Z - z) * u) < 9; }) && (!road || w.yard.path(X, Z) > 0.4)) return [X, Z]; } return null; }
function stand(w, [x, z], tx, tz, turn = 0) { const { m, space } = w; m.x = x; m.z = z; m.y = space.floor(x, z, 2); m.yaw = Math.atan2(-(tx - x), -(tz - z)) + turn; }
/** The demon of lesson 2 is weak, slow and gentle, it burns away in a few seconds, and the horse does not wait long. */
const gentle = D => { const K = D.demon, soft = Object.fromEntries(Object.entries(K.damage).map(([k, v]) => [k, Math.round(v * 0.4)])); return { ...D, demon: { ...K, health: 850, chase: 2.9, rush: 7.6, damage: soft }, task: { ...D.task, banish: 20, wave: 999, leave: 10 } }; };
export const LESSONS = [null,
  { seed: 7, boss: 'mohini', steps: BASICS, end: 'Well done. Next, the second lesson takes you through a whole hunt', /* not far from a trace */
    set(w) { const c = w.S.clues[0]; stand(w, near(w, c.x, c.z, 34, 14) || [w.m.x, w.m.z], c.x, c.z, 0.9); } },
  { seed: 10, boss: 'mahasohona', lair: 'fort', steps: WHOLE, values: gentle, end: 'You got out with the bounty. In a real hunt you find the traces yourself, and other hunters want the same bounty',
    set(w) { const { S, m, yard } = w, [lx, lz] = S.lair.lair; S.found = S.T.clues; S.task = 'kill'; const c = S.clubs[m.team] ||= { found: 0, done: new Set() }; c.found = S.T.clues; for (const q of S.clues.slice(0, S.T.clues)) { c.done.add(q.id); q.done = true; } S.exits = [[...yard.exits].filter(e => !e.boat).sort((a, b) => Math.hypot(a.x - lx, a.z - lz) - Math.hypot(b.x - lx, b.z - lz))[0]];
      stand(w, near(w, lx, lz, 66, 24) || [m.x, m.z], lx, lz); } },
  { seed: 7, boss: 'mohini', steps: TOOLS, end: 'Well done. Traps, lamps, fusees and beetles are in the shop, and you can take one trap and one thing to throw into a hunt',
    set(w) { const i = 20, n = w.m.who; w.pal = w.H.addMan(undefined, { team: w.m.team, name: 'Banda', who: n === 5 ? 1 : 5 }); w.foe = w.H.addMan(undefined, { team: w.m.team + 1, name: '', who: n === 2 ? 0 : 2 }); for (const q of [w.pal, w.foe]) { q.away = true; q.shown = true; } const h = w.yard.steeds[i]; w.S.steeds[i].hp = w.D.steed.health; w.horse = { i, x: h.x, z: h.z }; stand(w, near(w, h.x, h.z, 36, 20, true) || near(w, h.x, h.z, 30, 14) || [h.x + 18, h.z], h.x, h.z); } },
];
export { whole, sore };
