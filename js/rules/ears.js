// What another hunter's doings sound like from where you stand: which recording, how loud, and whether it reaches you at all.
// The distances are our own; the original has never published its own. No sound is made here, so it can be tested.
/** How far each thing is heard, in metres. The names are those of the events of the rules. */
export const REACH = { sprint: 48, walk: 30, crouch: 7, aim: 7, water: 42, ladder: 24, vault: 28, jump: 22, land: 30, shot: 420, small: 340, load: 24, insert: 24, cycle: 32, dry: 14, draw: 12, swing: 16, aid: 14, hurt: 34, scream: 90, pick: 12, sight: 20, toss: 16, quiet: 46 };
const FLOOR = { earth: 'earth', gravel: 'gravel', wood: 'woodstep', stone: 'stonestep', plaster: 'stonestep', metal: 'stonestep', water: 'gravel' };
/** e: an event of somebody else. d: metres to them. wall: 0 in the open, 1 behind walls. Gives null when it cannot be heard. */
export function carry(D, e, d, wall = 0) {
  const g = e.gun && D.guns[e.gun], big = g && g.sound[0] === 'rifle', S = {
    step: () => [FLOOR[e.on] || 'earth', e.on === 'water' ? REACH.water : REACH[e.v] || REACH.walk, { walk: 0.6, sprint: 1, crouch: 0.2 }[e.v] || 0.6], rung: () => ['woodstep', REACH.ladder, 0.55], vault: () => ['woodstep', REACH.vault, 0.6, 0.85], jump: () => ['swing', REACH.jump, 0.25, 0.7], land: () => [FLOOR[e.on] || 'earth', REACH.land, 0.9, 0.85],
    shot: () => [g.sound[0], g.quiet ? REACH.quiet : big ? REACH.shot : REACH.small, 1, g.sound[1]], cycle: () => ['lever', REACH.cycle, 0.8, g.lever > 1 ? 0.84 : 1], open: () => [big ? 'pick' : 'cock', REACH.load, 0.7], insert: () => ['insert', REACH.insert, 0.75], dry: () => ['dry', REACH.dry, 0.7], draw: () => ['cock', REACH.draw, 0.4], swing: () => ['swing', REACH.swing, 0.6], toss: () => ['swing', REACH.toss, 0.5, 1.5], hurl: () => (e.none ? ['swing', 0, 0] : ['swing', REACH.toss, 0.6, 1.1]), leech: () => ['flesh', REACH.pick, 0.6], aid: () => ['bandage', REACH.aid, 0.6], douse: () => ['bandage', REACH.aid, 0.7, 1.4], hit: () => ['hurt', REACH.hurt, 0.9], fell: () => ['scream', REACH.scream, 1], find: () => ['pick', REACH.pick, 0.6], sight: () => (e.on ? [e.on === 2 ? 'whisper' : 'sight', REACH.sight, e.on === 2 ? 0.55 : 0.75] : ['sightout', REACH.sight, 0.45])
  }[e.k]; if (!S) return null; const [name, reach, v, rate = 1] = S(), far = reach * (e.k === 'shot' ? 1 : 1 - wall * 0.35); if (d >= far) return null;
  // it fades towards its edge, and a far shot is a dull thump that arrives late
  const k = d / far, shot = e.k === 'shot' && !g.quiet; return { name, v: v * Math.min(1, (1 - k) * 2.5), rate, near: shot ? 26 : Math.max(1.6, reach * 0.11), far, hush: Math.min(1, wall * 0.6 + (shot ? k * 0.75 : k * 0.35)), wait: shot ? d / 340 : 0, echo: shot ? 1 : 0 };
}
