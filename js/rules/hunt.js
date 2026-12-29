// The hunt itself: hunters, guns, bullets, and the dead. One call of step() is 1/60 second.
// No graphics, sound or clock here, so the match server can run the same file. What happened is listed in S.ev for whoever draws and plays it.
import { rng, clamp } from './math.js';
import { makeDemon, DEMON } from './demon.js';

export const DT = 1 / 60;
export const B = { FIRE: 1, AIM: 2, RELOAD: 4, BUTT: 8, JUMP: 16, CROUCH: 32, SPRINT: 64, USE: 128, AID: 256, ONE: 512, TWO: 1024, THREE: 2048, SIGHT: 4096, TRAP: 8192 };
/** What a hunter carries when nothing else is said. The third place is always the knife. */
export const SLOTS = ['rifle', 'revolver', 'knife'];
const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
/** Where the head of a dead one is, seen from its feet: forward and up. The picture keeps to this. */
/** Where another hunter can be hit, seen from the feet: standing, then crouching. head: height, forward, radius. The others: lowest, highest, radius, forward, to the side. */
export const BODY = { head: [[1.61, 0.03, 0.125], [1.0, 0.16, 0.125]], chest: [[1.17, 1.48, 0.19, 0, 0], [0.62, 0.88, 0.2, 0.08, 0]], belly: [[0.86, 1.17, 0.17, 0, 0], [0.36, 0.62, 0.19, 0, 0]], arms: [[1.0, 1.42, 0.07, 0.12, 0.23], [0.5, 0.84, 0.07, 0.2, 0.23]], left: [[1.0, 1.42, 0.07, 0.12, -0.23], [0.5, 0.84, 0.07, 0.2, -0.23]], legs: [[0, 0.86, 0.16, 0, 0], [0, 0.36, 0.23, 0.04, 0]] };
/** What a hunter's own browser may already show before the server has answered. Everything else about oneself comes from the server. */
export const EARLY = new Set(['shot', 'cycle', 'dry', 'open', 'insert', 'draw', 'step', 'jump', 'land', 'swing', 'aid', 'healed', 'bound', 'douse', 'doused', 'vault', 'rung', 'clue', 'rite', 'raise', 'full', 'sight']);
const PAST = 32; // steps that are remembered, so that a shot meets what the shooter saw
export const HEAD = { idle: [0.10, 1.54], walk: [0.16, 1.52], chase: [0.24, 1.48], kneel: [0.46, 0.86], r: 0.165 };

/** A gun as it shoots with this kind of round. */
export function loaded(D, k, kind) { const g = D.guns[k], a = D.ammo && D.ammo[kind]; if (!g || !a) return g; const r = { ...g, ammo: kind, harm: a.harm, lasts: a.lasts, pierce: a.pierce }; for (const f of ['damage', 'full', 'none', 'speed', 'kick']) if (a[f]) r[f] = +(g[f] * a[f]).toFixed(2); r.damage = Math.round(r.damage); r.full = Math.round(r.full); r.none = Math.round(r.none); r.speed = Math.round(r.speed); r.spare = Math.ceil(g.spare * (a.spare || 1)); if (a.pellets) r.pellets = a.pellets; if (a.cone !== undefined && g.cone) r.cone = g.cone * a.cone; return r; }

/** task: false leaves out the demon and everything that belongs to it. */
/** mode: 'hunt' for the whole valley, 'clash' for one place where the demon is dead already. ghost: only shows what the server has decided. */
export function makeHunt({ yard, space, D, seed = 1, dead = true, task = !!yard.places, mode = 'hunt', ghost = false }) {
  const h = D.hunter, S = { t: 0, rand: rng(seed), men: [], dead: [], shots: [], finds: yard.finds.map((f, id) => ({ ...f, id })), ev: [], over: '', task: '', clues: [], found: 0, lair: null, demon: null, stones: [], fires: [], traps: [], bolts: [], alarms: {}, out: new Set(), exits: [], rite: 0, doubt: null, eyes: [], mode, clubs: {}, own: 0, starts: [], yard: yard.finds.map((f, id) => id) }; let finds = S.finds.length, demon = null; const clash = mode === 'clash', T0 = S.T = clash ? { ...D.task, ...D.task.clash } : D.task;
  /** What a team knows: how many traces, and which. */
  const club = m => S.clubs[m.team] ||= { found: 0, done: new Set() };
  let ids = 0; if (dead) for (const [x, z, kind] of yard.dead) { const o = addDead(x, z, kind); if (yard.places && S.rand() < 0.28) o.kneel = 1; }
  function addDead(x, z, kind, yaw = S.rand() * 6.283) { const k = D.dead[kind], z0 = { id: ids++, kind, x, y: space.floor(x, z, 1), z, yaw, st: 'idle', t: S.rand() * 200 | 0, hp: k.health, sp: 0, pace: 0.88 + S.rand() * 0.26, tx: x, tz: z, hx: x, hz: z, lost: 0, moan: S.rand() * 500 | 0, look: ids, foe: -1, stun: 0, side: S.rand() < 0.5 ? -1 : 1, up: 0, burn: 0, venom: 0, cut: 0, by: -1, kneel: 0, way: false, wx: 0, wz: 0 }; S.dead.push(z0); return z0; }
  function addMan(p, load = {}) {
    if (!p) { const team = load.team ?? S.men.length, L = S.starts.length ? S.starts : [S.start || yard.start], q = L[team % L.length], n = S.men.filter(o => o.team === team).length; p = q; if (!space.walkable(q.x, q.z)) search: for (let r = 0.6; r < 9; r += 0.6) for (let k = 0; k < 10; k++) { const x = q.x + Math.cos(k * 0.628) * r, z = q.z + Math.sin(k * 0.628) * r; if (space.walkable(x, z)) { p = { ...q, x, z }; break search; } } if (n) for (let k = 0; k < 12; k++) { const a = n * 2.1 + k * 0.6, x = q.x + Math.cos(a) * 1.5, z = q.z + Math.sin(a) * 1.5; if (space.walkable(x, z)) { p = { ...q, x, z }; break; } } if (task && S.t === 0) S.dead = S.dead.filter(o => Math.hypot(o.x - q.x, o.z - q.z) > 16); }
    const slots = load.slots || SLOTS, guns = {}, tune = {}; slots.forEach((k, i) => { if (D.guns[k]) { const g = tune[k] = loaded(D, k, load.ammo && load.ammo[i]); guns[k] = { mag: g.mag, spare: g.spare, shut: 1 }; } });
    const m = { i: S.men.length, x: p.x, y: space.floor(p.x, p.z, 1), z: p.z, vx: 0, vy: 0, vz: 0, yaw: p.yaw || 0, pitch: 0, low: 0, ground: true, alive: true, bars: [...h.bars], hp: h.bars.reduce((a, b) => a + b), sta: h.stamina, rest: 0, calm: 0, team: load.team ?? S.men.length, trap: load.trap || '', traps: load.trap ? load.traps ?? 1 : 0, slot: 0, next: 0, act: 'draw', at: 0, aim: 0, was: 0, aid: load.aid ?? h.aid, slots, guns, tune, walked: 0, speed: 0, sprint: false, near: null, fell: 0, kills: 0, heads: 0, fired: 0, hits: 0, hurt: 0, bleed: 0, burn: 0, caught: 0, sight: 0, eyes: 0, bounty: 0, reveal: 0, leave: 0, exit: null, away: false, demons: 0, vault: null, ladder: null, clues: 0, banished: 0, caps: [...h.bars], down: false, name: load.name || '', who: load.who || 0, last: null, venom: 0, ill: 0, back: 0, raised: 0, downs: 0 };
    m.max = m.hp; S.men.push(m); return m;
  }
  const say = (k, o) => { S.ev.push({ k, ...o }); };

  // --- the task: where the demon lives, the traces it left, and the ways out ---
  if (task) {
    const mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = S.rand() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }; S.lair = mix(yard.places.filter(p => p.lair))[0]; S.start = mix(yard.starts.filter(p => Math.hypot(p.x - S.lair.x, p.z - S.lair.z) > 95))[0] || yard.start; S.exits = mix(yard.exits.filter(e => Math.hypot(e.x - S.start.x, e.z - S.start.z) > 60)).slice(0, T0.exits); S.task = 'track';
    S.starts = [S.start, ...mix(yard.starts.filter(p => p !== S.start && Math.hypot(p.x - S.lair.x, p.z - S.lair.z) > 95))]; S.starts = S.starts.reduce((L, p) => (L.every(q => Math.hypot(q.x - p.x, q.z - p.z) > 60) ? [...L, p] : L), []);
    if (clash) { // everybody begins on a ring around the place, and leaves by the nearest ways out
      S.exits = [...yard.exits].sort((a, b) => Math.hypot(a.x - S.lair.x, a.z - S.lair.z) - Math.hypot(b.x - S.lair.x, b.z - S.lair.z)).slice(0, T0.exits); const a0 = S.rand() * 6.283, C = [], L = []; for (let i = 0; i < 24; i++) for (let r = T0.ring; r > 60; r -= 7) { const a = a0 + i * 0.2618, x = S.lair.x + Math.cos(a) * r, z = S.lair.z + Math.sin(a) * r, y = space.floor(x, z, 1); if (Math.abs(x) > yard.half - 12 || Math.abs(z) > yard.half - 12 || !space.walkable(x, z) || space.roof(x, z, y + 1) < y + 9 || yard.water !== undefined && y < yard.water + 0.1) continue; C.push({ x, z, yaw: Math.atan2(x - S.lair.x, z - S.lair.z) }); break; }
      const apart = p => L.reduce((b, q) => Math.min(b, Math.hypot(p.x - q.x, p.z - q.z)), 1e9); while (C.length && L.length < 6) { let b = 0; C.forEach((p, i) => { if (apart(p) > apart(C[b])) b = i; }); L.push(C.splice(b, 1)[0]); } if (L.length) { S.starts = mix(L); S.start = S.starts[0]; } }
    for (const p of mix(yard.places.filter(q => q !== S.lair)).slice(0, T0.laid)) { const c = p.clue[S.rand() * p.clue.length | 0]; S.clues.push({ id: S.clues.length, k: 'clue', place: p.key, x: c[0], y: space.floor(c[0], c[2], c[1] + 0.1), z: c[2], done: false }); }
    // each trace rules out part of the valley, never the lair
    const others = mix(yard.places.filter(q => q !== S.lair)).map(p => ({ p, d: Math.hypot(p.x - S.lair.x, p.z - S.lair.z) * (0.75 + S.rand() * 0.5) })).sort((a, b) => a.d - b.d).map(o => o.p); /* what stays open lies around the lair, so each trace shades one side of the map */ S.doubt = [yard.places.map(p => p.key), [S.lair, ...others.slice(0, 7)].map(p => p.key), [S.lair, others[0], others[1]].map(p => p.key), [S.lair.key]];
    S.dead = S.dead.filter(o => Math.hypot(o.x - S.start.x, o.z - S.start.z) > 16 && Math.hypot(o.x - S.lair.lair[0], o.z - S.lair.lair[1]) > 9);
    demon = makeDemon({ S, space, D, say, hurt: (...a) => hurt(...a), noise: (...a) => noise(...a), eye: m => eye(m) }); if (clash) { S.task = 'banish'; demon.o.st = 'ash'; demon.o.hp = 0; }
  }
  const awake = o => o.st === 'chase' || o.st === 'swing' || o.st === 'hit';

  /** Something was heard at (x, z). */
  function noise(x, z, r, who = -1) { if (ghost) return; if (demon) demon.hear(x, z, r, who); for (const o of S.dead) { if (o.st === 'gone' || o.st === 'chase' || o.st === 'hit') continue; const d = Math.hypot(o.x - x, o.z - z); if (d > r) continue; const off = d * 0.12; if (who >= 0 && d < Math.min(4, r * 0.5)) { spot(o, who); continue; } o.tx = x + (S.rand() - 0.5) * off * 2; o.tz = z + (S.rand() - 0.5) * off * 2; if (o.st !== 'seek') { o.st = 'seek'; o.t = -(S.rand() * 40 | 0) - 8; say('moan', { id: o.id, x: o.x, y: o.y + 1.5, z: o.z, v: 1 }); } o.lost = 0; } }
  function spot(o, i) { if (o.st === 'gone') return; if (o.st !== 'chase' && o.st !== 'swing' && o.st !== 'hit') { o.st = 'chase'; o.t = 0; say('roar', { id: o.id, x: o.x, y: o.y + 1.5, z: o.z }); } o.foe = i; o.lost = 0; }

  // --- hunters ---
  function man(m, inp) {
    if (!m.alive || m.away) return; m.back = clamp(inp.back | 0, 0, PAST - 2); const b = inp.b, hit = b & ~m.was; m.was = b; m.yaw = inp.yaw; m.pitch = clamp(inp.pitch, -1.5, 1.5);
    const gunKey = m.slots[m.slot], gun = m.tune[gunKey], g = m.guns[gunKey];
    // standing, crouching and running
    const wantLow = b & B.CROUCH && !(b & B.SPRINT && inp.mz > 0.5) || m.low > 0.5 && space.roof(m.x, m.z, m.y + h.low) < m.y + h.tall; m.low = clamp(m.low + (wantLow ? 1 : -1) * DT * 6); const tall = h.tall + (h.low - h.tall) * m.low;
    let mx = clamp(inp.mx, -1, 1), mz = clamp(inp.mz, -1, 1), l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; l = 1; } const still = m.act === 'clue' || m.act === 'rite' || m.act === 'raise' || m.act === 'lay', busy = m.act === 'load' || m.act === 'aid' || m.act === 'chop' || m.act === 'bind' || m.act === 'douse' || m.sight > 0.2; if (still) mx = mz = l = 0; const wet = yard.water !== undefined && m.y < yard.water - 0.25;
    m.sprint = !!(b & B.SPRINT) && mz > 0.5 && m.low < 0.3 && m.aim < 0.3 && !busy && !(b & B.AIM && m.slot < 2) && (m.sprint ? m.sta > 0 : m.sta > 12); const back = mz < 0 ? 0.82 : 1;
    if (m.caught > 0) m.caught -= DT; const top = (m.sprint ? h.sprint : m.low > 0.5 ? h.crouch : m.aim > 0.4 ? h.aim : busy ? h.walk * 0.72 : h.walk) * (m.caught > 0 ? 0 : 1) * back * (wet ? 0.62 : 1), sn = Math.sin(m.yaw), cs = Math.cos(m.yaw), wx = (mx * cs - mz * sn) * top, wz = (-mx * sn - mz * cs) * top, k = 1 - Math.exp(-(m.ground ? (l ? 11 : 14) : 2) * DT); m.vx += (wx - m.vx) * k; m.vz += (wz - m.vz) * k;
    if (m.vault) { climb(m); return; } if (m.ladder) { rungs(m, mz, hit); return; } if (hit & B.JUMP && m.near?.k === 'ladder' && m.near.up && m.ground && !m.act.match(/clue|rite|aid|raise/) && -(Math.sin(m.yaw) * -m.near.l.nx + Math.cos(m.yaw) * -m.near.l.nz) > 0.5) { mount(m, m.near); return; } if (hit & B.JUMP && m.ground && !m.act.match(/clue|rite|aid|raise/) && over(m, mx, mz)) return;
    if (hit & B.JUMP && m.ground && m.sta >= h.jumpCost && m.low < 0.5) { m.vy = h.jump; m.ground = false; tire(m, h.jumpCost); say('jump', { i: m.i, x: m.x, y: m.y, z: m.z }); }
    const ox = m.x, oz = m.z; m.x += m.vx * DT; m.z += m.vz * DT; m.vy -= h.gravity * DT; m.y += m.vy * DT; if (space.push(m, h.wide, tall)) { const vx = (m.x - ox) / DT, vz = (m.z - oz) / DT, a = Math.hypot(m.vx, m.vz), c = Math.hypot(vx, vz); if (c < a) { m.vx = vx; m.vz = vz; } }
    for (const o of S.dead) { if (o.st === 'gone' || Math.abs(o.y - m.y) > 1.5) continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz); if (d < 0.62 && d > 1e-4) { const q = (0.62 - d) / d; m.x += dx * q * 0.7; m.z += dz * q * 0.7; o.x -= dx * q * 0.3; o.z -= dz * q * 0.3; space.push(m, h.wide, tall); } }
    for (const o of S.men) { if (o === m || !o.alive || o.away || Math.abs(o.y - m.y) > 1.5) continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz); if (d < 0.6 && d > 1e-4) { const q = (0.6 - d) / d * 0.5; m.x += dx * q; m.z += dz * q; space.push(m, h.wide, tall); } }
    const lim = yard.half - h.wide; m.x = clamp(m.x, -lim, lim); m.z = clamp(m.z, -lim, lim);
    const f = space.floor(m.x, m.z, m.y); if (m.vy > 0) { const c = space.roof(m.x, m.z, m.y + tall - 0.1); if (m.y + tall > c) { m.y = c - tall; m.vy = 0; } }
    if (m.y <= f || m.ground && m.vy <= 0 && m.y - f < 0.5) { if (!m.ground) { say('land', { i: m.i, x: m.x, y: f, z: m.z, v: -m.vy, on: under(m, f) }); noise(m.x, m.z, h.noise.land, m.i); if (m.vy < -9 && !ghost) hurt(m, (-m.vy - 9) * 9, m.x, m.z, { how: 'fall' }); } m.y = f; m.vy = 0; m.ground = true; } else m.ground = false;
    const sp = Math.hypot(m.x - ox, m.z - oz) / DT; m.speed = sp; if (m.ground) { m.walked += sp * DT; const len = m.sprint ? 2.2 : m.low > 0.5 ? 1.3 : m.aim > 0.4 ? 1.35 : 1.75; if (m.walked > len) { m.walked = 0; const v = m.sprint ? 'sprint' : m.low > 0.5 || m.aim > 0.4 ? 'crouch' : 'walk'; say('step', { i: m.i, x: m.x, y: m.y, z: m.z, v, on: wet ? 'water' : under(m, f) }); noise(m.x, m.z, h.noise[v] * (wet ? 1.7 : 1), m.i); } }
    if (m.sprint && sp > 3 && h.sprintCost) tire(m, h.sprintCost * DT, 0.6); else if (m.rest > 0) m.rest -= DT; else m.sta = Math.min(h.stamina, m.sta + h.staminaRate * DT);
    harm(m); if (!m.alive) return;
    // health comes back only inside the bar that is still partly full
    m.calm += DT; if (m.calm > h.barWait && !m.bleed && m.burn <= 0 && m.venom <= 0) { const i = openBar(m); if (i >= 0 && m.bars[i] > 0 && m.bars[i] < m.caps[i]) { m.bars[i] = Math.min(m.caps[i], m.bars[i] + h.barRate * DT); total(m); } }
    // what lies within reach
    m.near = null; let bd = 1.9; for (const o of S.finds) { const d = Math.hypot(o.x - m.x, o.y - m.y - 0.9, o.z - m.z); if (d < bd) { bd = d; m.near = o; } } if (demon) reachFor(m, bd); for (const o of S.men) if (o.down && o.team === m.team && o !== m && Math.hypot(o.x - m.x, o.z - m.z) < 1.9 && Math.abs(o.y - m.y) < 1.2) m.near = { k: 'raise', o, x: o.x, y: o.y, z: o.z }; if (!m.near) for (const q of S.traps) if (!q.shut && q.by === m.i && Math.hypot(q.x - m.x, q.z - m.z) < 1.5 && Math.abs(q.y - m.y) < 1 && (!m.trap || !m.traps || m.trap === q.k && m.traps < 9)) m.near = { k: 'trap', q, x: q.x, y: q.y, z: q.z }; const flat = m.near && !['aid', 'rounds'].includes(m.near.k) ? -1 : m.near && !full(m, m.near) ? Math.hypot(m.near.x - m.x, m.near.z - m.z) : 9; if (m.ground) for (const l of yard.ladders || []) { if (Math.abs(l.x - m.x) > 2 || Math.abs(l.z - m.z) > 2) continue; if (Math.abs(m.y - l.y0) < 0.8 && Math.hypot(l.x + l.nx * 0.5 - m.x, l.z + l.nz * 0.5 - m.z) < Math.min(0.95, flat)) m.near = { k: 'ladder', up: true, l, x: l.x, y: l.y0 + 1.2, z: l.z }; else if (Math.abs(m.y - l.y1) < 0.4 && Math.hypot(l.x - l.nx * 0.4 - m.x, l.z - l.nz * 0.4 - m.z) < Math.min(1.1, flat)) m.near = { k: 'ladder', up: false, l, x: l.x, y: l.y1, z: l.z }; }
    if (hit & B.USE && m.near && !m.act.match(/clue|rite|raise/)) { const o = m.near; if (ghost && !['ladder', 'clue', 'rite', 'raise'].includes(o.k)) return; if (o.k === 'ladder') { mount(m, o); return; } if (o.k === 'clue' || o.k === 'rite' || o.k === 'raise') { start(m, o.k); m.on = o; say(o.k, { i: m.i, x: o.x, y: o.y, z: o.z }); } else if (o.k === 'trap') { S.traps = S.traps.filter(q => q !== o.q); m.trap = o.q.k; m.traps++; m.near = null; say('trap', { what: 'taken', i: m.i, kind: o.q.k, x: o.x, y: o.y, z: o.z }); } else if (o.k === 'bounty') { m.bounty++; m.reveal += T0.reveal; S.finds = S.finds.filter(q => q !== o); m.near = null; S.task = 'leave'; say('bounty', { i: m.i, id: o.id }); } else { if (full(m, o)) say('full', { i: m.i }); else { if (o.k === 'aid') m.aid = Math.min(h.aid, m.aid + 1); else for (const q in m.guns) m.guns[q].spare = Math.min(m.tune[q].spare, m.guns[q].spare + Math.ceil(m.tune[q].spare / 2)); S.finds = S.finds.filter(q => q !== o); m.near = null; say('find', { i: m.i, what: o.k, id: o.id }); } } }
    leaving(m); if (m.sight > 0.5) m.reveal = Math.max(0, m.reveal - DT); m.sight = clamp(m.sight + (b & B.SIGHT && !m.sprint && (!m.act || m.act === 'clue') && (!clash || m.bounty) && m.aim < 0.2 && !(b & (B.FIRE | B.AIM)) ? 1 : -1.6) * DT / T0.sight);
    if (m.sight > 0 !== m.eyes > 0) { m.eyes = m.sight > 0 ? 1 : 0; say('sight', { i: m.i, on: m.eyes, x: m.x, y: m.y, z: m.z }); } else if (m.eyes && ++m.eyes % 150 === 0) say('sight', { i: m.i, on: 2, x: m.x, y: m.y, z: m.z });

    // hands
    m.at += DT; const pick = hit & B.ONE ? 0 : hit & B.TWO ? 1 : hit & B.THREE ? 2 : -1; if (pick >= 0 && pick !== (m.act === 'stow' ? m.next : m.slot)) { m.next = pick; start(m, 'stow'); }
    const free = !m.act && m.sight < 0.3, aiming = !!(b & B.AIM) && m.slot < 2 && !m.sprint && (free || m.act === 'cycle' || m.act === 'shot'); if (gun) m.aim = clamp(m.aim + (aiming ? 1 : -1.25) * DT / gun.aimTime); else m.aim = 0;
    switch (m.act) {
      case 'stow': if (m.at > 0.22) { m.slot = m.next; start(m, 'draw'); say('draw', { i: m.i, slot: m.slot }); } break;
      case 'draw': if (m.at > (gun ? gun.draw : D.knife.draw)) start(m, ''); break;
      case 'shot': if (m.at > 0.13) { if (gun.lever) { start(m, 'cycle'); say('cycle', { i: m.i, gun: gunKey }); } else start(m, 'cycle'); } break;
      case 'cycle': if (m.at > gun.cycle - 0.13) start(m, ''); break;
      case 'load': { const T = m.at; if (m.stage === 0 && T > gun.open) { m.stage = 1; m.at = 0; } else if (m.stage === 1) { if (T > gun.insert) { g.mag++; g.spare--; m.at = 0; say('insert', { i: m.i, gun: gunKey, x: m.x, y: m.y, z: m.z }); noise(m.x, m.z, h.noise.reload, m.i); if (g.mag >= gun.mag || !g.spare || m.stop) { m.stage = 2; } } else if (m.stop && T < gun.insert * 0.35) { m.stage = 2; m.at = 0; } } else if (m.stage === 2 && T > gun.close) start(m, ''); if (hit & (B.FIRE | B.AIM) || b & B.SPRINT && mz > 0.5) m.stop = 1; break; }
      case 'aid': if (m.at > h.aidTime) { m.aid--; let n = h.aidHeals; for (let i = 0; i < m.bars.length && n > 0; i++) { const q = Math.min(n, m.caps[i] - m.bars[i]); m.bars[i] += q; n -= q; } total(m); start(m, ''); say('healed', { i: m.i }); } else if (hit & (B.FIRE | B.AIM)) start(m, ''); break;
      case 'bind': if (m.at > D.harm.bind) { m.bleed = 0; start(m, ''); say('bound', { i: m.i }); } else if (hit & (B.FIRE | B.AIM)) start(m, ''); break;
      case 'douse': if (m.at > D.harm.douse) { m.burn = 0; start(m, ''); say('doused', { i: m.i }); } break;
      case 'lay': if (m.at > D.trap.lay) { start(m, ''); m.traps--; if (ghost) break; const X = m.x - Math.sin(m.yaw) * 0.85, Z = m.z - Math.cos(m.yaw) * 0.85, f = space.floor(X, Z, m.y + 0.5), ok = Math.abs(f - m.y) < 0.5 && !space.ray(m.x, m.y + 0.6, m.z, (X - m.x) / 0.85, 0, (Z - m.z) / 0.85, 0.95), q = { id: S.t * 8 + m.i, k: m.trap, x: ok ? X : m.x, y: ok ? f : m.y, z: ok ? Z : m.z, yaw: m.yaw, by: m.i, t: 0, shut: 0 }; S.traps.push(q); say('trap', { what: 'laid', i: m.i, kind: q.k, x: q.x, y: q.y, z: q.z }); noise(q.x, q.z, 5, m.i); } else if (hit & (B.FIRE | B.AIM)) start(m, ''); break;
      case 'clue': if (m.at > T0.search) { const o = m.on, c = club(m); start(m, ''); if (!c.done.has(o.id) && !ghost) { m.clues++; know(m.team, o.id); say('clued', { i: m.i, id: o.id, n: c.found, team: m.team }); } } else if (hit & (B.FIRE | B.AIM)) start(m, ''); break;
      case 'raise': { const o = m.on && m.on.o; if (!o || !o.down) { start(m, ''); break; } if (m.at > T0.raise) { start(m, ''); if (!ghost) raise(o, m); } else if (hit & (B.FIRE | B.AIM)) start(m, ''); break; }
      case 'rite': if (m.at > T0.rite) { start(m, ''); if (S.task === 'banish' && !ghost) { S.task = 'rite'; S.rite = 0; say('banishing', { i: m.i, x: demon.o.x, y: demon.o.y, z: demon.o.z }); } } else if (hit & (B.FIRE | B.AIM)) start(m, ''); break;
      case 'slash': case 'chop': case 'butt': { const w = m.act === 'butt' ? D.butt : D.knife[m.act]; if (!m.struck && m.at >= w.at) { m.struck = 1; if (!ghost) strike(m, w, m.act === 'butt' ? gun.butt : w.damage); } if (m.at > w.time) start(m, ''); break; }
    }
    if (!m.act && m.sight < 0.3) {
      if (gun) {
        if (hit & B.FIRE) { if (m.sprint) { /* the gun is down while running */ } else if (g.mag > 0) shoot(m, gunKey, gun, g); else { say('dry', { i: m.i }); if (g.spare) load(m); } }
        else if (hit & B.RELOAD && g.mag < gun.mag && g.spare > 0) load(m); else if (hit & B.BUTT && m.sta > 5) { start(m, 'butt'); tire(m, D.butt.cost); say('swing', { i: m.i, v: 0 }); }
      } else if (hit & (B.FIRE | B.BUTT) && m.sta > 5) { start(m, 'slash'); m.swing = (m.swing || 0) ^ 1; tire(m, D.knife.slash.cost); say('swing', { i: m.i, v: 0 }); } else if (hit & B.AIM && m.sta > 5) { start(m, 'chop'); tire(m, D.knife.chop.cost); say('swing', { i: m.i, v: 1 }); }
      if (!m.act && hit & B.TRAP && m.ground) { if (m.traps > 0) start(m, 'lay'); else say('trap', { what: 'none', i: m.i }); }
      if (!m.act && hit & B.AID) { if (m.burn > 0) { start(m, 'douse'); say('douse', { i: m.i }); } else if (m.bleed) { start(m, 'bind'); say('aid', { i: m.i }); } else if (m.aid > 0 && m.hp < m.max - 0.5) { start(m, 'aid'); say('aid', { i: m.i }); } else say('full', { i: m.i }); }
    }
  }
  const start = (m, a) => { m.act = a; m.at = 0; m.struck = 0; m.stage = 0; m.stop = 0; }, load = m => { start(m, 'load'); say('open', { i: m.i, gun: m.slots[m.slot] }); }, tire = (m, n, wait = h.staminaWait) => { m.sta = Math.max(0, m.sta - n); m.rest = Math.max(m.rest, wait); }, total = m => { m.hp = m.bars.reduce((a, b) => a + b); }, openBar = m => { for (let i = 0; i < m.bars.length; i++) if (m.bars[i] < m.caps[i]) return i; return -1; };
  function under(m, f) { if (f - space.ground(m.x, m.z) < 0.02) return yard.path(m.x, m.z) > 0.5 ? 'gravel' : 'earth'; for (const o of space.here(m.x, m.z)) if (Math.abs(o.y1 - f) < 0.02 && space.away(o, m.x, m.z) < 0.2) return o.m; return 'earth'; }
  const eye = m => m.y + h.eye + (h.eyeLow - h.eye) * m.low;
  function take(m, n) { m.calm = 0; m.hurt += n; for (let i = m.bars.length - 1; i >= 0 && n > 0; i--) { const q = Math.min(n, m.bars[i]); m.bars[i] -= q; n -= q; } total(m); }
  function dies(m) {
    if (m.hp > 0.001 || ghost || !m.alive) return; m.alive = false; m.fell = 0; m.vault = m.ladder = null; m.act = ''; m.aim = m.sight = 0; m.sprint = false; m.speed = 0; m.bleed = m.burn = m.venom = 0; m.y = space.floor(m.x, m.z, m.y); m.downs++;
    for (; m.bounty > 0; m.bounty--) { const a = m.bounty * 2.2; S.finds.push({ k: 'bounty', x: m.x + Math.cos(a) * 0.5, y: m.y + 0.14, z: m.z + Math.sin(a) * 0.5, id: finds++, fell: 1 }); S.task = 'take'; } m.reveal = 0;
    // a teammate can still raise the fallen, as long as there is a bar left to lose
    m.caps[m.caps.findLastIndex(v => v > 0)] = 0; const mates = S.men.filter(o => o !== m && o.team === m.team); m.down = m.caps.some(v => v > 0) && mates.some(o => o.alive && !o.away); if (!mates.some(o => o.alive && !o.away)) for (const o of mates) o.down = false;
    const w = m.last || {}, k = S.men[w.by]; if (k && k !== m && k.team !== m.team) k.men = (k.men || 0) + 1; say('fell', { i: m.i, x: m.x, y: m.y, z: m.z, by: w.by ?? -1, how: w.how || '', what: w.what || '', gun: w.gun || '', ammo: w.ammo || '', zone: w.zone || '', far: Math.round(w.far || 0), down: m.down }); ends();
  }
  const ends = () => { S.over = S.men.some(o => o.alive && !o.away) ? '' : S.men.some(o => o.away) ? 'left' : 'lost'; };
  function raise(o, by) { o.alive = true; o.down = false; o.bars = o.caps.map((v, i) => (i ? 0 : v)); if (!o.bars[0]) o.bars = o.caps.map((v, i, L) => (i === L.findIndex(q => q > 0) ? v : 0)); o.max = o.caps.reduce((a, b) => a + b); total(o); o.last = null; o.sta = h.stamina; o.calm = 0; o.low = 1; start(o, 'draw'); by.raised++; say('raised', { i: o.i, by: by.i, x: o.x, y: o.y, z: o.z }); }
  /** A team has found this trace. S.own is the team whose knowledge the picture shows. */
  function know(team, id) { const c = club({ team }); if (c.done.has(id)) return; c.done.add(id); c.found++; if (team !== S.own) return; const o = S.clues[id]; if (o) o.done = true; S.found = c.found; if (S.found >= T0.clues && S.task === 'track') S.task = 'kill'; }
  function hurt(m, n, x, z, w = {}) { if (!m.alive || m.away) return; m.last = w; take(m, n); say('hurt', { i: m.i, x, z, hp: m.hp }); if (['aid', 'bind', 'clue', 'rite', 'lay', 'raise'].includes(m.act)) start(m, ''); dies(m); }
  /** Fire and open wounds go on hurting until something is done about them. */
  function harm(m) {
    const H = D.harm; if (m.burn > 0) { m.burn -= DT; if (yard.water !== undefined && m.y < yard.water - 0.4) { m.burn = 0; say('doused', { i: m.i }); } take(m, H.burn * DT); } if (m.bleed) { take(m, (m.bleed > 1 ? H.heavy : H.bleed) * DT); } if (m.venom > 0) { m.venom -= DT; take(m, H.sick * DT); }
    for (const f of S.fires) if (Math.hypot(f.x - m.x, f.z - m.z) < H.fireWide && Math.abs(f.y - m.y) < 1.4) { if (m.burn <= 0) { say('alight', { i: m.i }); m.last = { how: 'fire' }; } m.burn = H.burnFor; take(m, H.burn * DT); } dies(m);
  }

  // --- over fences, through windows and onto things ---
  /** Looks for something to climb ahead. True if it begins. */
  function over(m, mx, mz) {
    const V = D.vault; if (m.sta < V.cost * 0.6) return false; let dx = -Math.sin(m.yaw), dz = -Math.cos(m.yaw); if (mz < -0.3) return false; if (Math.abs(mx) > 0.6 && mz < 0.3) { const s = Math.sign(mx); dx = Math.cos(m.yaw) * s; dz = -Math.sin(m.yaw) * s; }
    let top = -99, at = 0; for (let d = 0.35; d <= 1.05; d += 0.1) { const x = m.x + dx * d, z = m.z + dz * d; for (const o of space.here(x, z)) if (o.y1 - m.y > V.low && o.y1 - m.y < V.high && o.y0 < m.y + 0.9 && space.away(o, x, z) < 0.05) top = Math.max(top, o.y1); if (top > -99) { at = d; break; } } if (top === -99) return false;
    /** Is there room for a crouching body here, standing at height y? */
    const room = (x, z, y, tall) => { for (const o of space.here(x, z)) if (o.y1 > y + 0.05 && o.y0 < y + tall && space.away(o, x, z) < h.wide * 0.8) return false; return true; };
    let end = null, high = top; for (let d = at; d <= at + V.deep; d += 0.1) { const x = m.x + dx * d, z = m.z + dz * d, f = space.floor(x, z, high - 0.4, 0.02); // the top may rise a little on the way
      for (const o of space.here(x, z)) { if (o.y1 > high && o.y1 - m.y < V.high && space.away(o, x, z) < 0.02 && o.y0 < high + 0.3) high = o.y1; } let shut = false; for (const o of space.here(x, z)) if (o.y1 > high + 0.02 && o.y0 < high + 0.92 && space.away(o, x, z) < 0.12) shut = true; if (shut) break;
      if (f < high - 0.35 && d > at + 0.25 && room(x, z, Math.max(f, high - 9) + 0.45, 0.8) && Math.abs(x) < yard.half - 0.4 && Math.abs(z) < yard.half - 0.4) { end = { x, z, y: f, on: false }; break; } }
    if (!end) for (const d of [at + 0.4, at + 0.25]) { const x = m.x + dx * d, z = m.z + dz * d; if (space.floor(x, z, high, 0.02) > high - 0.1 && room(x, z, high, 1.2)) { end = { x, z, y: high, on: true }; break; } } if (!end) return false;
    m.vault = { x: m.x, y: m.y, z: m.z, ex: end.x, ey: end.y, ez: end.z, top: high, t: 0, sec: end.on ? V.climb : V.time + Math.max(0, high - m.y - 0.9) * 0.25, on: end.on }; tire(m, V.cost); if (m.act !== 'cycle') start(m, ''); m.aim = 0; say('vault', { i: m.i, x: m.x, y: high, z: m.z, on: end.on }); noise(m.x, m.z, V.noise, m.i); return true;
  }
  function climb(m) {
    const v = m.vault; v.t += DT; const u = clamp(v.t / v.sec), up = clamp(u / 0.42), k = up * up * (3 - 2 * up), g = clamp((u - 0.16) / 0.84), a = g * g * (3 - 2 * g); m.x = v.x + (v.ex - v.x) * a; m.z = v.z + (v.ez - v.z) * a; const peak = v.top + (v.on ? 0 : 0.04), d = clamp((u - 0.62) / 0.38); m.y = v.on ? v.y + (v.top - v.y) * k : u < 0.62 ? v.y + (peak - v.y) * k : peak + (v.ey - peak) * d * d; m.low = clamp(m.low + (space.roof(m.x, m.z, m.y + 0.6) < m.y + h.tall || !v.on && u < 0.8 ? 1 : -1) * DT * 6); m.vx = m.vy = m.vz = 0; m.speed = 0; m.sprint = false; m.at += DT; m.sight = 0; harm(m);
    if (u >= 1) { m.x = v.ex; m.z = v.ez; m.y = v.ey; m.vault = null; m.ground = true; m.vx = (v.ex - v.x) * 1.4; m.vz = (v.ez - v.z) * 1.4; say('land', { i: m.i, x: m.x, y: m.y, z: m.z, v: v.on ? 1.2 : 3, on: under(m, m.y) }); noise(m.x, m.z, h.noise.land, m.i); }
  }

  const full = (m, o) => o.k === 'aid' ? m.aid >= h.aid : Object.keys(m.guns).every(q => m.tune[q].spare <= m.guns[q].spare);
  // --- ladders ---
  function mount(m, n) { const l = n.l; m.ladder = l; m.rung = 0; m.off = 0; start(m, ''); m.aim = m.sight = 0; m.vx = m.vy = m.vz = 0; m.sprint = false; m.near = null; if (!n.up) m.y = l.y1 - 0.25; say('rung', { i: m.i, x: m.x, y: m.y, z: m.z }); }
  /** Forward is up, or down for somebody who looks at their feet. */
  function rungs(m, mz, hit) {
    const l = m.ladder, k = 1 - Math.exp(-14 * DT), v = mz * (m.pitch < -0.75 ? -1 : 1) * h.ladder; m.x += (l.x + l.nx * 0.42 - m.x) * k; m.z += (l.z + l.nz * 0.42 - m.z) * k; m.y += v * DT; m.low = clamp(m.low - DT * 6); m.speed = 0; m.ground = false; m.at += DT; m.calm += DT; m.near = null; m.sta = Math.min(h.stamina, m.sta + h.staminaRate * DT);
    m.rung += Math.abs(v) * DT; if (m.rung > 0.62) { m.rung = 0; say('rung', { i: m.i, x: m.x, y: m.y, z: m.z }); noise(m.x, m.z, h.noise.ladder, m.i); } harm(m); if (!m.alive) { m.ladder = null; return; }
    const off = (x, z, y) => { m.x = x; m.z = z; m.y = y; m.ladder = null; m.ground = true; say('land', { i: m.i, x, y, z, v: 1, on: under(m, y) }); }; if (hit & B.JUMP) { m.ladder = null; m.vx = l.nx * 2; m.vz = l.nz * 2; } else if (m.y >= l.y1 && v > 0) off(l.x - l.nx * 0.6, l.z - l.nz * 0.6, l.y1); else if (m.y <= l.y0 && v < 0) off(l.x + l.nx * 0.5, l.z + l.nz * 0.5, l.y0);
  }

  // --- the task ---
  function reachFor(m, bd) { for (const c of S.clues) { if (club(m).done.has(c.id)) continue; const d = Math.hypot(c.x - m.x, c.y - m.y, c.z - m.z); if (d < Math.min(bd, 1.9)) { bd = d; m.near = c; } } const o = demon.o; if (S.task === 'banish' && o.st === 'ash' && Math.hypot(o.x - m.x, o.z - m.z) < 2.6 && !m.near) m.near = { k: 'rite', x: o.x, y: o.y, z: o.z }; }
  function leaving(m) {
    if (!demon) return; let e = null; for (const q of S.exits) if (Math.hypot(q.x - m.x, q.z - m.z) < 6) e = q; m.exit = e; if (!e) { m.leave = 0; m.held = false; return; }
    m.held = S.men.some(o => o.team !== m.team && o.alive && !o.away && Math.hypot(o.x - e.x, o.z - e.z) < 6); if (!m.held) m.leave += DT; if (m.leave >= T0.leave && !ghost) { m.away = true; if (!S.men.some(o => o.team === m.team && o.alive && !o.away)) for (const o of S.men) if (o.team === m.team) o.down = false; say('left', { i: m.i, bounty: m.bounty }); ends(); }
  }
  function rite() {
    if (S.task !== 'rite') return; const o = demon.o; S.rite += DT; if (Math.floor(S.rite / T0.wave) !== Math.floor((S.rite - DT) / T0.wave) && S.rite < T0.banish - 6) wave(o); if (S.rite >= T0.banish) { S.task = 'take'; o.st = 'gone'; for (const m of S.men) if (m.alive && !m.away && (S.men.every(q => q.team === m.team) || Math.hypot(m.x - o.x, m.z - o.z) < 60)) m.banished++; S.scorch = [Math.round(o.x), Math.round(o.z)]; say('banished', { x: o.x, y: o.y, z: o.z }); for (let i = 0; i < T0.bounties; i++) { const a = i * 2.4 + 1; let x = o.x + Math.cos(a) * 0.7, z = o.z + Math.sin(a) * 0.7; if (!space.walkable(x, z)) { x = o.x; z = o.z; } S.finds.push({ k: 'bounty', x, y: space.floor(x, z, o.y + 0.4) + 0.14, z, id: finds++ }); } }
  }
  /** Traps on the ground: whoever steps in one sets it off, the one who laid it too. */
  function snares() {
    for (const q of S.traps) { q.t += DT; if (q.shut || q.t < D.trap.arm) continue; const K = D.trap[q.k], hitBy = o => Math.abs(o.y - q.y) < 0.9 && Math.hypot(o.x - q.x, o.z - q.z) < K.wide;
      const who = S.men.find(o => o.alive && !o.away && o.ground && hitBy(o)) || S.dead.find(o => o.st !== 'gone' && !(o.up > 0) && hitBy(o)) || (demon && !['ash', 'gone', 'fall'].includes(demon.o.st) && Math.abs(demon.o.y - q.y) < 0.9 && Math.hypot(demon.o.x - q.x, demon.o.z - q.z) < K.wide + 0.35 ? demon.o : null); if (!who) continue;
      q.shut = 1; q.t = 0; say('trap', { what: q.k === 'mine' ? 'blast' : 'snap', kind: q.k, x: q.x, y: q.y, z: q.z }); noise(q.x, q.z, K.noise || 16);
      const strike = o => { const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz) || 1, far = K.reach ? 1 - 0.6 * clamp((d - 1) / (K.reach - 1)) : 1; if (S.men.includes(o)) { hurt(o, K.man * far, q.x, q.z, { by: q.by, how: 'trap', what: q.k, far: 0 }); if (o.alive) { o.bleed = Math.max(o.bleed, 1); if (K.hold) o.caught = 1.5; } return; }
        if (demon && o === demon.o) { demon.wound(K.demon * far, 'trap', q.by, dx / d, dz / d, o.x, o.y + 0.6, o.z, 'trap'); demon.afflict('cut', K.cut, q.by); if (K.hold) demon.caught(); return; }
        o.by = q.by; wound(o, K.damage * far, 'body', q.by, dx / d, dz / d, o.x, o.y + 0.5, o.z, 'trap'); if (o.st !== 'gone') { o.cut = Math.max(o.cut, K.cut); if (K.hold) { o.st = 'hit'; o.t = 0; o.stun = K.hold * 60 | 0; o.push = 0; } } };
      if (K.reach) for (const o of [...S.men.filter(o => o.alive && !o.away), ...S.dead.filter(o => o.st !== 'gone'), ...(demon && !['ash', 'gone', 'fall'].includes(demon.o.st) ? [demon.o] : [])]) { const d = Math.hypot(o.x - q.x, o.z - q.z); if (o === who || d < K.reach && Math.abs(o.y - q.y) < 2.5 && space.sees(q.x, q.y + 0.4, q.z, o.x, o.y + 1, o.z)) strike(o); } else strike(who); }
    S.traps = S.traps.filter(q => !q.shut || q.k === 'jaws' && q.t < 25);
  }
  /** Lightning strikes near every bounty now and then, wherever it lies or is carried. Everybody sees it on the map. */
  function bolts() { if (!demon || S.t % (T0.strike * 60 | 0)) return; S.bolts = []; const put = (x, z, i) => { const a = (S.t * 0.7 + i * 2.1) % 6.283, r = (S.t * 0.013 + i) % 1 * 14; S.bolts.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, i, t: S.t }); }; for (const f of S.finds) if (f.k === 'bounty') put(f.x, f.z, -1); for (const m of S.men) if (m.alive && !m.away && m.bounty) put(m.x, m.z, m.i); if (S.bolts.length) say('bolt', S.bolts[0]); }
  /** At a way out where somebody waits, the horse or the boatman gives warning when an enemy comes near. */
  function warn() { if (S.t % 15) return; for (const e of S.exits) { const own = S.men.filter(m => m.alive && !m.away && m.exit === e); if (!own.length || S.t < (S.alarms[e.name] || 0)) continue; const near = o => Math.hypot(o.x - e.x, o.z - e.z); if (S.men.some(o => o.alive && !o.away && near(o) < T0.alarm && own.some(m => m.team !== o.team)) || S.dead.some(o => awake(o) && near(o) < T0.alarm * 0.6)) { S.alarms[e.name] = S.t + 330; say('alarm', { name: e.name, boat: !!e.boat, x: e.x, y: space.ground(e.x, e.z) + 1.5, z: e.z }); noise(e.x, e.z, 30); } } }
  const others = m => S.men.filter(o => o.team !== m.team && o.alive && !o.away), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  /** What the sight of the demon shows of other hunters: those near, while a bounty strengthens it, and those who carry a bounty themselves, always. */
  function seen(m) { return others(m).filter(o => o.bounty || m.reveal > 0 && gap(o, m) < T0.seeMen).map(o => ({ x: o.x, y: o.y, z: o.z, k: o.bounty ? 'bolt' : 'man' })); }
  /** The mark at the side of the screen: 0 nothing, 1 near the lair or carrying a bounty, 2 the same with another hunter near. */
  function mark(m) { if (!demon || !m.alive) return 0; const lair = S.task !== 'leave' && gap(m, S.task === 'track' ? S.lair : demon.o) < T0.whisper; return !m.bounty && !lair ? 0 : others(m).some(o => gap(o, m) < (m.bounty ? T0.seeMen : T0.whisper * 1.5)) ? 2 : 1; }
  /** The rite wakes what lies around. */
  function wave(o) { noise(o.x, o.z, 60); let n = 0; const up = S.dead.filter(q => q.st !== 'gone' && Math.hypot(q.x - o.x, q.z - o.z) < 45).length; for (let k = 0; k < 40 && n < T0.waveSize && up + n < 12; k++) { const a = S.rand() * 6.283, r = 13 + S.rand() * 12, x = o.x + Math.cos(a) * r, z = o.z + Math.sin(a) * r; if (Math.abs(x) > yard.half - 2 || Math.abs(z) > yard.half - 2 || !space.walkable(x, z) || !space.lead(x, z, o.x, o.z) || space.roof(x, z, space.ground(x, z) + 1) < 9 || space.floor(x, z, 0.5) > space.ground(x, z) + 0.05) continue; const q = addDead(x, z, ['villager', 'villager', 'cutter', 'torch'][S.rand() * 4 | 0], Math.atan2(-(o.x - x), -(o.z - z))); q.up = 1; q.st = 'seek'; q.t = -70; q.tx = o.x + (S.rand() - 0.5) * 5; q.tz = o.z + (S.rand() - 0.5) * 5; n++; say('rise', { id: q.id, x, y: q.y, z }); } }
  /** A lamp breaks and its oil burns. */
  function spill(i) { const l = yard.lamps[i]; S.out.add(i); const y = space.floor(l.x, l.z, l.y - 0.5); S.fires.push({ id: i, x: l.x, y, z: l.z, t: D.harm.fireFor }); say('spill', { id: i, x: l.x, y: l.y, z: l.z, low: y }); noise(l.x, l.z, 22); }
  function burning() { if (!S.fires.length) return; const H = D.harm; S.fires = S.fires.filter(f => (f.t -= DT) > 0); for (const f of S.fires) { for (const o of S.dead) if (o.st !== 'gone' && o.burn <= 0 && Math.hypot(f.x - o.x, f.z - o.z) < H.fireWide) { o.burn = 8; say('caught', { id: o.id, x: o.x, y: o.y + 1, z: o.z }); } if (demon && Math.hypot(f.x - demon.o.x, f.z - demon.o.z) < H.fireWide + 0.3) demon.ignite(); } }

  function shoot(m, key, gun, g) {
    g.mag--; m.fired++; start(m, 'shot'); if (ghost) { say('shot', { i: m.i, gun: key, x: m.x, y: eye(m), z: m.z, left: g.mag }); return; } const wide = (gun.hip + (gun.aimed - gun.hip) * m.aim + gun.moving * Math.min(1, m.speed / 4) * (0.35 + 0.65 * (1 - m.aim)) + (m.ground ? 0 : 2)) * Math.PI / 180, turn = (a, q) => [Math.cos(a) * q, Math.sin(a) * q], [ay, ap] = turn(S.rand() * 6.283, Math.sqrt(S.rand()) * wide * 0.7);
    for (let n = gun.pellets || 1, i = 0; i < n; i++) { const [y, p] = n > 1 ? turn(S.rand() * 6.283, Math.sqrt(S.rand()) * gun.cone * Math.PI / 180) : [0, 0], yaw = m.yaw + ay + y, pitch = m.pitch + ap + p, c = Math.cos(pitch); S.shots.push({ x: m.x, y: eye(m), z: m.z, vx: -Math.sin(yaw) * c * gun.speed, vy: Math.sin(pitch) * gun.speed, vz: -Math.cos(yaw) * c * gun.speed, gone: 0, gun, key, by: m.i, back: m.back }); } say('shot', { i: m.i, gun: key, x: m.x, y: eye(m), z: m.z, left: g.mag }); noise(m.x, m.z, gun.noise);
  }
  /** Distance of the closest approach between a segment and a standing line of the body. Returns how far along the segment, or -1. */
  function pass(x, y, z, dx, dy, dz, len, cx, y0, y1, cz, r) {
    // step in to the nearest point in the flat, then check the height
    const A = dx * dx + dz * dz, px = x - cx, pz = z - cz; if (A < 1e-8) return -1; const Bq = px * dx + pz * dz, C = px * px + pz * pz - r * r, Dq = Bq * Bq - A * C; if (Dq < 0 || -Bq + Math.sqrt(Dq) < 0) return -1; const t = Math.max(0, (-Bq - Math.sqrt(Dq)) / A); if (t > len) return -1; const h1 = y + dy * t; if (h1 >= y0 && h1 <= y1) return t; const t2 = (-Bq + Math.sqrt(Dq)) / A, hy = dy > 0 ? y0 : y1, tt = Math.abs(dy) > 1e-6 ? (hy - y) / dy : -1; return tt > t && tt < Math.min(t2, len) ? tt : -1;
  }
  /** Everything that moves leaves a trail, half a second long. */
  function trail(o, a, b, c) { const k = S.t % PAST, H = o.trail ||= { t: new Int32Array(PAST).fill(-1), v: new Float32Array(PAST * 5) }; H.t[k] = S.t; H.v[k * 5] = o.x; H.v[k * 5 + 1] = o.y; H.v[k * 5 + 2] = o.z; H.v[k * 5 + 3] = o.yaw; H.v[k * 5 + 4] = a; }
  const was = { x: 0, y: 0, z: 0, yaw: 0, low: 0, st: '', kneel: 0 };
  /** Somebody as they were so many steps ago. Whoever has not moved has no trail, and is where they are. */
  function before(o, back) { const t = S.t - back, k = ((t % PAST) + PAST) % PAST, H = o.trail; if (!back || !H || H.t[k] !== t) return o; const j = k * 5; was.x = H.v[j]; was.y = H.v[j + 1]; was.z = H.v[j + 2]; was.yaw = H.v[j + 3]; was.low = H.v[j + 4]; was.st = o.st; was.kneel = o.kneel; return was; }
  function headOf(o) { let p = HEAD[o.st === 'chase' || o.st === 'swing' ? 'chase' : o.st === 'seek' || o.st === 'roam' ? 'walk' : 'idle']; if (o.kneel > 0) p = [p[0] + (HEAD.kneel[0] - p[0]) * o.kneel, p[1] + (HEAD.kneel[1] - p[1]) * o.kneel]; return [o.x - Math.sin(o.yaw) * p[0], o.y + p[1], o.z - Math.cos(o.yaw) * p[0]]; }
  /** What part of whom a line meets first. */
  const T = { o: null, t: 0, zone: '', man: false };
  function meet(x, y, z, dx, dy, dz, len, fat = 0, skip, by = -1, back = 0) {
    T.o = null; T.t = len; T.man = false; for (const O of S.dead) {
      if (O === skip || O.st === 'gone' || Math.abs(O.x - x) > len + 4 || Math.abs(O.z - z) > len + 4) continue; const o = before(O, back); if (Math.hypot(o.x - x, o.z - z) > len + 1.2) continue; const low = o.kneel || 0, [hx, hy, hz] = headOf(o), px = x - hx, py = y - hy, pz = z - hz, b = px * dx + py * dy + pz * dz, r = HEAD.r + fat, c = px * px + py * py + pz * pz - r * r, q = b * b - c, th = q >= 0 && -b - Math.sqrt(q) >= 0 ? -b - Math.sqrt(q) : -1;
      if (th >= 0 && th < T.t) { T.o = O; T.t = th; T.zone = 'head'; } const tb = pass(x, y, z, dx, dy, dz, len, o.x - Math.sin(o.yaw) * (0.05 + low * 0.2), o.y + 0.86 - low * 0.5, o.y + 1.42 - low * 0.66, o.z - Math.cos(o.yaw) * (0.05 + low * 0.2), 0.225 + fat); if (tb >= 0 && tb < T.t) { T.o = O; T.t = tb; T.zone = 'body'; } const tl = pass(x, y, z, dx, dy, dz, len, o.x, o.y, o.y + 0.86 - low * 0.5, o.z, 0.19 + low * 0.08 + fat); if (tl >= 0 && tl < T.t) { T.o = O; T.t = tl; T.zone = 'legs'; }
    }
    // other hunters, part by part, the way they stand
    for (const O of S.men) {
      if (O.i === by || O === skip || !O.alive || O.away || Math.abs(O.x - x) > len + 5 || Math.abs(O.z - z) > len + 5) continue; const o = before(O, back); if (Math.hypot(o.x - x, o.z - z) > len + 1) continue; const s = Math.sin(o.yaw), q = Math.cos(o.yaw), l = o.low, mix = (p, i) => p[0][i] + (p[1][i] - p[0][i]) * l;
      { const f = mix(BODY.head, 1), r = BODY.head[0][2] + fat, px = x - (o.x - s * f), py = y - o.y - mix(BODY.head, 0), pz = z - (o.z - q * f), b = px * dx + py * dy + pz * dz, w = b * b - (px * px + py * py + pz * pz - r * r), t = w >= 0 ? -b - Math.sqrt(w) : -1; if (t >= 0 && t < T.t) { T.o = O; T.t = t; T.zone = 'head'; T.man = true; } }
      for (const zone of ['chest', 'belly', 'arms', 'left', 'legs']) { const p = BODY[zone], f = mix(p, 3), u = mix(p, 4), t = pass(x, y, z, dx, dy, dz, len, o.x - s * f + q * u, o.y + mix(p, 0), o.y + mix(p, 1), o.z - q * f - s * u, mix(p, 2) + fat); if (t >= 0 && t < T.t) { T.o = O; T.t = t; T.zone = zone === 'left' ? 'arms' : zone; T.man = true; } }
    }
    if (demon && demon.o.st !== 'ash' && demon.o.st !== 'gone' && demon.o.st !== 'fall' && Math.hypot(demon.o.x - x, demon.o.z - z) < len + 2) { const O = demon.o, o = before(O, back), s = Math.sin(o.yaw), q = Math.cos(o.yaw), [hf, hy, hr] = DEMON.head, px = x - (o.x - s * hf), py = y - o.y - hy, pz = z - (o.z - q * hf), b = px * dx + py * dy + pz * dz, c = px * px + py * py + pz * pz - (hr + fat) ** 2, w = b * b - c, th = w >= 0 ? -b - Math.sqrt(w) : -1; if (th >= 0 && th < T.t) { T.o = O; T.t = th; T.zone = 'head'; T.man = false; } for (const [zone, [f, y0, y1, r, u = 0]] of [['body', DEMON.chest], ['legs', DEMON.legs], ['arms', DEMON.arms], ['arms', DEMON.left]]) { const t = pass(x, y, z, dx, dy, dz, len, o.x - s * f + q * u, o.y + y0, o.y + y1, o.z - q * f - s * u, r + fat); if (t >= 0 && t < T.t) { T.o = O; T.t = t; T.zone = zone; T.man = false; } } }
    return T.o;
  }
  /** One hunter hits another. g: the gun, with its rounds. */
  function shotMan(o, n, zone, by, dx, dz, x, y, z, how, g, key, far) {
    const m = S.men[by]; if (m) { m.hits++; if (zone === 'head') m.heads++; } const real = n * D.men[zone]; say('wound', { id: -2 - o.i, man: o.i, zone, kill: o.hp - real <= 0.001, x, y, z, dx, dz, how, i: by }); hurt(o, real, m ? m.x : x, m ? m.z : z, { by, how, zone, gun: key, ammo: g && g.ammo, far }); if (!o.alive) return;
    if (g && g.harm === 'burn') { if (o.burn <= 0) say('alight', { i: o.i }); o.burn = Math.max(o.burn, 3); } else if (g && g.harm === 'venom') o.venom = Math.max(o.venom, g.lasts * 0.75); else if (g && g.harm === 'cut') o.bleed = Math.max(o.bleed, 2); else if (how === 'blade' && !g) o.bleed = Math.max(o.bleed, 1);
  }
  function wound(o, n, zone, by, dx, dz, x, y, z, how) {
    if (demon && o === demon.o) { demon.wound(n, zone, by, dx, dz, x, y, z, how); return; }
    const m = S.men[by], d = n * D.zones[zone]; o.hp -= d; if (m) m.hits++; const kill = o.hp <= 0; say('wound', { id: o.id, zone, kill, x, y, z, dx, dz, how, i: by });
    if (kill) { o.st = 'gone'; o.t = 0; o.fall = { x: dx, z: dz, head: zone === 'head', y: o.y }; if (m) { m.kills++; if (zone === 'head') m.heads++; } if (!demon && S.dead.every(q => q.st === 'gone') && !S.over) S.over = 'won'; return; }
    if (n > 20 && (zone !== 'legs' || S.rand() < 0.6)) { o.st = 'hit'; o.t = 0; o.stun = zone === 'legs' ? 52 : 34; o.foe = by; o.push = Math.min(1.6, n * 0.012); o.px = dx; o.pz = dz; } else { if (o.st === 'hit') o.foe = by; else spot(o, by); }
  }
  /** What a special round leaves behind: fire, poison or a bleeding wound. */
  function afflict(o, g, by) { if (o.st === 'gone' || o.st === 'ash' || o.st === 'fall') return; if (demon && o === demon.o) { demon.afflict(g.harm, g.lasts, by); return; } if (o[g.harm] <= 0) say(g.harm === 'burn' ? 'caught' : 'sick', { id: o.id, x: o.x, y: o.y + 1, z: o.z, what: g.harm }); o[g.harm] = Math.max(o[g.harm], g.lasts); o.by = by; }
  function strike(m, w, n) {
    const c = Math.cos(m.pitch), dx = -Math.sin(m.yaw) * c, dy = Math.sin(m.pitch), dz = -Math.cos(m.yaw) * c, y = eye(m), wall = space.ray(m.x, y, m.z, dx, dy, dz, w.reach), far = wall ? wall.t : w.reach, wx = wall && wall.x, wy = wall && wall.y, wz = wall && wall.z, wm = wall && wall.m; const nrm = wall && [wall.nx, wall.ny, wall.nz];
    // a blade is wide: it is tried straight ahead, then a little to both sides
    for (const a of [0, 0.16, -0.16, 0.32, -0.32]) { const s = Math.sin(a), q = Math.cos(a), X = dx * q - dz * s, Z = dz * q + dx * s, o = meet(m.x, y, m.z, X, dy, Z, far, 0.07, undefined, m.i, m.back); if (!o) continue; const t = T.t; if (T.man) { shotMan(o, n, T.zone === 'head' ? 'chest' : T.zone, m.i, dx, dz, m.x + X * t, y + dy * t, m.z + Z * t, 'blade', w === D.butt ? {} : null, w === D.butt ? m.slots[m.slot] : 'knife', t); noise(m.x, m.z, D.knife.noise); return; } const zone = T.zone === 'head' && a ? 'body' : T.zone; if (demon && o === demon.o) { wound(o, n, zone, m.i, dx, dz, m.x + X * t, y + dy * t, m.z + Z * t, 'blade'); return; } const calm = o.st === 'idle' || o.st === 'roam', back = calm && Math.sin(o.yaw) * dx + Math.cos(o.yaw) * dz < -0.3; wound(o, n * (back && w !== D.butt ? D.knife.behind : 1), zone === 'head' ? 'body' : zone, m.i, dx, dz, m.x + X * t, y + dy * t, m.z + Z * t, 'blade'); noise(m.x, m.z, D.knife.noise); return; }
    if (wall) say('mark', { m: wm, x: wx, y: wy, z: wz, nx: nrm[0], ny: nrm[1], nz: nrm[2], how: 'blade' }); noise(m.x, m.z, D.knife.noise);
  }
  /** The lamps that a bullet here could meet within a step. */
  const near8 = new Map(); (yard.lamps || []).forEach((l, i) => { if (l.candles) return; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (Math.floor(l.x / 8) + a) * 999 + Math.floor(l.z / 8) + b; (near8.get(k) || near8.set(k, []).get(k)).push(i); } }); const bulbs = (x, z) => near8.get(Math.floor(x / 8) * 999 + Math.floor(z / 8)) || [];
  function fly() {
    const keep = []; for (const p of S.shots) { const v = Math.hypot(p.vx, p.vy, p.vz), dx = p.vx / v, dy = p.vy / v, dz = p.vz / v, len = v * DT, w = space.ray(p.x, p.y, p.z, dx, dy, dz, len), far = w ? w.t : len; let lamp = -1; if (yard.places) for (const i of bulbs(p.x, p.z)) { const l = yard.lamps[i]; if (S.out.has(i)) continue; const X = l.x - p.x, Y = l.y - p.y, Z = l.z - p.z, t = clamp(X * dx + Y * dy + Z * dz, 0, far + 0.1); if (Math.hypot(X - dx * t, Y - dy * t, Z - dz * t) < 0.17) lamp = i; } if (lamp >= 0) { spill(lamp); continue; }
      const o = meet(p.x, p.y, p.z, dx, dy, dz, far, 0, p.passed, p.by, p.back);
      if (o) { const d = p.gone + T.t, g = p.gun, k = clamp((d - g.full) / (g.none - g.full)), n = g.damage * (1 - k * (1 - g.least)); if (T.man) shotMan(o, n, T.zone, p.by, dx, dz, p.x + dx * T.t, p.y + dy * T.t, p.z + dz * T.t, 'shot', g, p.key, d); else { wound(o, n, T.zone, p.by, dx, dz, p.x + dx * T.t, p.y + dy * T.t, p.z + dz * T.t, 'shot'); if (g.harm) afflict(o, g, p.by); } if (g.pierce && !p.passed && !(demon && o === demon.o)) { p.passed = o; p.gun = { ...g, damage: g.damage * 0.7 }; const s = T.t + 0.5; p.x += dx * s; p.y += dy * s; p.z += dz * s; p.gone += s; if (!space.ray(p.x - dx * s, p.y - dy * s, p.z - dz * s, dx, dy, dz, s)) keep.push(p); } continue; }
      if (w) { say('mark', { m: w.m, x: w.x, y: w.y, z: w.z, nx: w.nx, ny: w.ny, nz: w.nz, how: 'shot' }); noise(w.x, w.z, 9); continue; } p.x += dx * len; p.y += dy * len; p.z += dz * len; p.vy -= 9.8 * DT; p.gone += len; if (p.gone < 260) keep.push(p); } S.shots = keep;
  }

  // --- the dead ---
  function rise(o) {
    o.t++; if (o.st === 'gone') { if (o.t < 30 && o.fall) { const q = 1.4 * (1 - o.t / 30) * DT; o.x += o.fall.x * q; o.z += o.fall.z * q; space.push(o, 0.3, 0.6); } return; }
    if (o.up > 0) { o.up -= DT / 1.15; if (o.up > 0) return; o.up = 0; } if (o.burn > 0 || o.venom > 0 || o.cut > 0) { for (const h of ['burn', 'venom', 'cut']) if (o[h] > 0) { o[h] -= DT; o.hp -= D.harm[h === 'burn' ? 'fire' : h] * DT; } if (o.hp <= 0) { if (S.men[o.by]) S.men[o.by].kills++; o.st = 'gone'; o.t = 0; o.fall = { x: Math.sin(o.yaw), z: Math.cos(o.yaw), y: o.y }; say('burnt', { id: o.id, x: o.x, y: o.y + 1, z: o.z }); return; } }
    if (o.st === 'idle' && o.moan > 2) { let far = true; for (const m of S.men.length ? S.men : S.eyes) if (Math.abs(m.x - o.x) < 75 && Math.abs(m.z - o.z) < 75) far = false; if (far) { o.moan--; return; } }
    if (o.kneel > 0 && o.st !== 'idle') { o.kneel = Math.max(0, o.kneel - DT / 0.8); if (o.kneel > 0 && o.st !== 'hit') { o.t = Math.min(o.t, 0); if (o.st === 'chase') o.lost = 0; } }
    const K = D.dead[o.kind], e = D.senses, foe = S.men[o.foe]; let want = 0, gx = 0, gz = 0, turn = 3;
    if ((o.t + o.id * 7) % 9 === 0 && o.st !== 'hit') for (const m of S.men) { if (!m.alive || m.away) continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), far = m.low > 0.5 ? e.seeLow : e.see; if (d > (o.st === 'chase' ? far * 1.6 : far)) continue; const face = d > 0.01 ? -(Math.sin(o.yaw) * dx + Math.cos(o.yaw) * dz) / d : 1; if (d > e.near * (m.low > 0.5 ? 0.55 : 1) && face < (o.st === 'chase' ? -0.3 : e.cone)) continue; if (!space.sees(o.x, o.y + 1.5, o.z, m.x, eye(m) - 0.15, m.z)) continue; if (!foe || !foe.alive || o.foe === m.i || d < Math.hypot(foe.x - o.x, foe.z - o.z) - 2) { spot(o, m.i); o.tx = m.x; o.tz = m.z; o.lost = 0; } }
    switch (o.st) {
      case 'idle': if (o.kneel ? o.t > 2400 + (o.id * 97) % 3000 : o.t > 260 + (o.id * 53) % 300) { const a = S.rand() * 6.283, r = 2 + S.rand() * 5, x = o.hx + Math.cos(a) * r, z = o.hz + Math.sin(a) * r; o.t = 0; if (Math.abs(x) < yard.half - 1 && Math.abs(z) < yard.half - 1 && space.walkable(x, z) && space.sees(o.x, o.y + 0.7, o.z, x, space.floor(x, z, o.y + 0.5) + 0.7, z)) { o.st = 'roam'; o.tx = x; o.tz = z; } } break;
      case 'roam': case 'seek': { const d = Math.hypot(o.tx - o.x, o.tz - o.z); if (o.t < 0) { turn = 2; gx = o.tx - o.x; gz = o.tz - o.z; break; } if (d < 0.8 || o.t > (o.st === 'roam' ? 900 : 2400)) { o.st = 'idle'; o.t = 0; o.hx = o.x; o.hz = o.z; break; } want = o.st === 'seek' ? K.walk * 1.7 : K.walk; break; }
      case 'chase': { if (!foe || !foe.alive) { o.st = 'idle'; o.t = 0; break; } o.lost += DT; const d = Math.hypot(foe.x - o.x, foe.z - o.z); if (o.lost < 1.2) { o.tx = foe.x; o.tz = foe.z; } if (o.lost > e.forget) { o.st = 'seek'; o.t = 0; break; } want = o.t < 22 ? 0 : K.chase; turn = 5; if (d < K.reach * 0.86 && Math.abs(foe.y - o.y) < 1.4 && o.lost < 0.6) { o.st = 'swing'; o.t = 0; say('lunge', { id: o.id, x: o.x, y: o.y + 1.4, z: o.z }); } else if (o.lost >= 1.2 && Math.hypot(o.tx - o.x, o.tz - o.z) < 0.9) { o.st = 'seek'; o.t = 0; } break; }
      case 'swing': { const w = K.windup * 60; if (foe && foe.alive) { gx = foe.x - o.x; gz = foe.z - o.z; } turn = o.t < w ? 4 : 0.6; want = o.t < w * 0.9 ? K.chase * 0.45 : 0; o.tx = o.x + gx; o.tz = o.z + gz; if (o.t === Math.round(w) && foe && foe.alive) { const d = Math.hypot(gx, gz), face = -(Math.sin(o.yaw) * gx + Math.cos(o.yaw) * gz) / (d || 1); if (d < K.reach && face > 0.5 && Math.abs(foe.y - o.y) < 1.5) { hurt(foe, K.damage, o.x, o.z, { how: 'dead', what: o.kind }); if (foe.alive && o.kind === 'cutter' && S.rand() < 0.6) { foe.bleed = Math.max(foe.bleed, 1); } if (foe.alive && o.kind === 'torch' && S.rand() < 0.35) { if (foe.burn <= 0) say('alight', { i: foe.i }); foe.burn = Math.max(foe.burn, 3); } } else say('miss', { id: o.id, x: o.x, y: o.y + 1, z: o.z }); } if (o.t > K.swing * 60) { o.st = 'chase'; o.t = 22; } break; }
      case 'hit': { const q = Math.max(0, 1 - o.t / 14) * (o.push || 0) * DT * 4; o.x += o.px * q; o.z += o.pz * q; if (o.t > o.stun) { o.st = 'chase'; o.t = 22; o.lost = 0; } break; }
    }
    const near = want && Math.hypot(o.tx - o.x, o.tz - o.z) < 1.1; if (want) { if (near) { gx = o.tx - o.x; gz = o.tz - o.z; } else if ((S.t + o.id) % 6 && o.way) { gx = o.wx; gz = o.wz; } else if (o.way = space.lead(o.x, o.z, o.tx, o.tz, o.st === 'roam')) { gx = o.wx = space.way[0]; gz = o.wz = space.way[1]; } else { want = 0; if (o.st !== 'swing' && o.st !== 'chase') { o.st = 'idle'; o.t = 0; o.hx = o.x; o.hz = o.z; } } }
    let off = 0; if (gx || gz) { off = wrap(Math.atan2(-gx, -gz) - o.yaw); o.yaw = wrap(o.yaw + clamp(off, -turn * DT, turn * DT)); } const go = want * o.pace * clamp(1.25 - Math.abs(off)); o.sp += (go - o.sp) * (1 - Math.exp(-6 * DT)); if (o.sp > 0.01) { o.x -= Math.sin(o.yaw) * o.sp * DT; o.z -= Math.cos(o.yaw) * o.sp * DT; }
    for (const q of S.dead) { if (q === o || q.st === 'gone') continue; const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz); if (d < 0.7 && d > 1e-4) { const k = (0.7 - d) / d * 0.25; o.x += dx * k; o.z += dz * k; } }
    space.push(o, 0.28, 1.6); const f = space.floor(o.x, o.z, o.y); o.y += (f - o.y) * (1 - Math.exp(-16 * DT));
    if (--o.moan < 0) { o.moan = 260 + S.rand() * 620 | 0; if (o.st !== 'hit') say('moan', { id: o.id, x: o.x, y: o.y + 1.5, z: o.z, v: o.st === 'chase' ? 2 : 0 }); }
  }
  /** When the time is up, whoever is still in the valley stays there. */
  function late() { if (!T0.time || S.t < T0.time * 60) return; for (const m of S.men) if (m.alive && !m.away) { m.last = { how: 'time' }; m.bars = m.bars.map(() => 0); m.caps = m.caps.map(() => 0); total(m); dies(m); } }
  /** Gives up: the same as dying, and nobody can raise them. */
  function quit(m) { if (m.away) return; if (m.alive) { m.last = { how: 'quit' }; m.bars = m.bars.map(() => 0); m.caps = m.caps.map((v, i) => (i ? 0 : 1)); total(m); dies(m); } m.down = false; ends(); }
  return { S, addMan, addDead, demon, spill, wave, noise, meet, T, headOf, eye, seen, mark, know, quit, raise, club, man, sees: space.sees,
    /** inputs[i]: what hunter i does in this step. A list: several steps of theirs, or none at all. */
    step(inputs) { S.t++; S.ev.length = 0; S.men.forEach((m, i) => { const q = inputs[i]; if (!m.alive) m.fell++; else if (Array.isArray(q)) for (const c of q) man(m, c); else man(m, q || { mx: 0, mz: 0, yaw: m.yaw, pitch: m.pitch, b: 0 }); }); if (ghost) return S; late(); if (S.men.length > 1) { for (const m of S.men) if (m.alive && !m.away) trail(m, m.low); for (const o of S.dead) if (o.st !== 'idle' && o.st !== 'gone') trail(o, 0); if (demon) trail(demon.o, 0); } fly(); for (const o of S.dead) rise(o); if (demon) { demon.step(); demon.stones(); rite(); bolts(); warn(); } if (S.traps.length) snares(); burning(); return S; } };
}
