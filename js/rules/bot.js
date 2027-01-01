// Hunters without a player. They press the same buttons as everybody else, once for every step, and see only what stands in the open before them.
// They fill the empty places of a hunt, and always carry the word "bot" in their name. No graphics here: the match server runs the same file.
import { B } from './hunt.js';
import { clamp } from './math.js';
const TAU = Math.PI * 2, wrap = a => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; }, NAMES = ['Sirisena', 'Podi Mahaththaya', 'Gunapala', 'Heen Banda', 'Ran Menika', 'Somapala', 'Dingiri', 'Punchi Rala', 'Kiri Hami', 'Albert', 'Yasawathi', 'Muthu', 'Selvam', 'Podi Nona', 'Tikiri', 'Jayasena'];
const LOADS = [['carbine', 'revolver'], ['rifle', 'revolver'], ['shotgun', 'heavy'], ['long', 'revolver'], ['double', 'revolver'], ['rifle', 'heavy'], ['carbine', 'heavy'], ['bolt', 'revolver'], ['repeater', 'heavy']];
/** How many hunters there are when bots help out: enough to meet somebody, never more than fit. */
export const CREW = { 1: 5, 2: 6, 3: 12 };
/** seats: the players, with their teams. Fills up their teams and adds others. */
export function crew(seats, side, rand = Math.random) {
  const L = [...seats], names = NAMES.map(n => [rand(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]), add = team => L.push({ bot: 1, token: null, name: `${names[L.length % names.length]} (bot)`, who: rand() * 6 | 0, team, acct: 0, card: null, load: { slots: [...LOADS[rand() * LOADS.length | 0], 'knife'], ammo: ['', ''], aid: 2, trap: '', traps: 0, bomb: '', bombs: 0 } });
  const teams = [...new Set(seats.map(s => s.team))]; for (const t of teams) while (L.filter(s => s.team === t).length < side) add(t); for (let t = Math.max(-1, ...teams) + 1; L.length + side <= CREW[side]; t++) for (let k = 0; k < side; k++) add(t); return L;
}

const maps = new WeakMap();
/** The roads as a net of points, so that a bot finds its way across the whole valley. */
function net(yard, space) {
  if (maps.has(yard)) return maps.get(yard); const N = [], near = (x, z) => { for (let r = 0; r < 9; r += 0.7) for (let k = 0; k < (r ? 9 : 1); k++) { const X = x + Math.cos(k * 0.698) * r, Z = z + Math.sin(k * 0.698) * r; if (Math.abs(X) < yard.half - 2 && Math.abs(Z) < yard.half - 2 && space.walkable(X, Z)) return [X, Z]; } return null; }, node = (x, z, end) => { const p = near(x, z); if (!p) return -1; for (let i = 0; i < N.length; i++) if (Math.hypot(N[i].x - p[0], N[i].z - p[1]) < 1.5) { N[i].end ||= end; return i; } N.push({ x: p[0], z: p[1], end, to: [] }); return N.length - 1; }, tie = (a, b) => { if (a < 0 || b < 0 || a === b || N[a].to.some(q => q[0] === b)) return; const d = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z); N[a].to.push([b, d]); N[b].to.push([a, d]); };
  for (const L of yard.roads || []) { let was = -1; L.forEach(([x, z], i) => { const k = node(x, z, i === 0 || i === L.length - 1); tie(was, k); was = k; }); } for (const p of yard.places || []) node(p.x, p.z, true); for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) if ((N[i].end || N[j].end) && Math.hypot(N[i].x - N[j].x, N[i].z - N[j].z) < 42) tie(i, j); maps.set(yard, N); return N;
}
/** The points to walk by, from here to there. shut: pairs that turned out to be closed. */
function route(N, x, z, tx, tz, shut) {
  if (!N.length || Math.hypot(tx - x, tz - z) < 45) return []; const near = (a, b) => { let k = 0, d = 1e9; N.forEach((n, i) => { const q = Math.hypot(n.x - a, n.z - b); if (q < d && n.to.length) { d = q; k = i; } }); return k; }, from = near(x, z), end = near(tx, tz), D = N.map(() => 1e9), P = N.map(() => -1), done = N.map(() => false); D[from] = 0;
  for (;;) { let k = -1; for (let i = 0; i < N.length; i++) if (!done[i] && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; if (k < 0 || k === end) break; done[k] = true; for (const [j, d] of N[k].to) { const q = D[k] + d * (shut.has(k * 1000 + j) ? 9 : 1); if (q < D[j]) { D[j] = q; P[j] = k; } } } const L = []; for (let k = end; k >= 0; k = P[k]) L.unshift(k); return L[0] === from ? L : [];
}

/** H: the hunt. i: which hunter. skill: 0 is a beginner, 1 hits what it sees. */
export function makeBot(H, i, { yard, space, D, rand = Math.random, skill = 0.25 + rand() * 0.4 }) {
  const S = H.S, m = S.men[i], N = net(yard, space), shut = new Set(), pause = (240 + rand() * 200) * 60, taste = S.clues.map(() => 0.7 + rand() * 0.8), look = { yaw: m.yaw, pitch: 0 }, err = { x: 0, y: 0, tx: 0, ty: 0 }, start = S.t;
  let t = rand() * 60 | 0, goal = null, way = [], dir = [0, 0], open = false, foe = null, since = 0, ready = 0, lastSeen = -999, side = 1, turnAt = 0, low = 0, was = 0, wait = 0, px = m.x, pz = m.z, stuck = 0, dodge = 0, heard = null, held = 0, run = false, wander = null, wanderAt = 0;
  const gap = (a, b = m) => Math.hypot(a.x - b.x, a.z - b.z), own = o => o.team === m.team, live = o => o.alive && !o.away;
  const REACT = { swarm: 17, hound: 13, pyre: 2.4, iron: 8 }, moving = () => goal && gap(goal) > goal.r + 6;
  const awake = o => o.st === 'chase' || o.st === 'swing' || o.st === 'hit' || o.st === 'seek';

  function watch() {
    const e = H.eye(m), sees = (o, y) => space.spots(m.x, e, m.z, o.x, o.y + y, o.z), front = o => -(Math.sin(m.yaw) * (o.x - m.x) + Math.cos(m.yaw) * (o.z - m.z)) / (gap(o) || 1); let best = null, score = 1e9; const take = (o, k, y, s) => { if (s < score) { score = s; best = { o, k, y }; } };
    for (const o of S.men) { if (own(o) || !live(o)) continue; const d = gap(o); if (d > 75 || d > 9 && front(o) < 0.3) continue; const hid = o.low > 0.5 && d > 40 ? 0.5 : 1; if (rand() > hid || !sees(o, 1.25 - 0.55 * o.low)) continue; take(o, 'man', 1.28 - 0.55 * o.low, d * 0.4); }
    for (const o of S.dead) { if (o.st === 'gone' || o.pen || o.up > 0.5 || Math.abs(o.x - m.x) > 20 || Math.abs(o.z - m.z) > 20) continue; const d = gap(o), up = awake(o); if (up ? d > (REACT[o.kind] || (moving() ? 6 : 10)) : d > 3 || front(o) < 0.6 || o.kind === 'iron' || o.kind === 'pyre') continue; const y = o.kind === 'hound' ? 0.55 : o.kind === 'iron' ? 1.9 : 1.25 - (o.kneel || 0) * 0.5; if (!sees(o, y)) continue; take(o, 'dead', y, d + (up ? 0 : 6)); }
    const q = S.demon; if (q && !['ash', 'gone', 'fall', 'lurk'].includes(q.st) && gap(q) < 34 && sees(q, 2)) take(q, 'demon', 2.1, gap(q) + 4);
    if (best) { if (!foe || foe.o !== best.o) { since = S.t; ready = S.t + (best.k === 'man' ? (0.95 - skill * 0.6 + rand() * 0.5 + gap(best.o) * 0.007) : 0.3 + rand() * 0.3) * 60; } foe = best; lastSeen = S.t; } else if (foe && (S.t - lastSeen > (foe.k === 'man' ? 200 : 50) || foe.k === 'man' && !live(foe.o) || foe.o.st === 'gone')) foe = null;
    for (const v of S.ev) if ((v.k === 'shot' && S.men[v.i] && !own(S.men[v.i]) || v.k === 'blast' || v.k === 'decoy' || v.k === 'cage' && S.men[S.cages[v.id].by] && !own(S.men[S.cages[v.id].by]) && rand() < 0.3) && Math.hypot(v.x - m.x, v.z - m.z) < 120) heard = { x: v.x, z: v.z, t: S.t, go: rand() < 0.45 };
  }
  const calmPlace = () => { if (!wander || gap(wander) < 14 || S.t > wanderAt) { const P = yard.places; wander = P[rand() * P.length | 0]; wanderAt = S.t + 9000; } return { k: 'walk', x: wander.x, z: wander.z, r: 12 }; };
  const keen = q => taste[q.id] * (goal && goal.k === 'clue' && goal.id === q.id ? 0.45 : 1), find = g => { way = route(N, m.x, m.z, g.x, g.z, shut); if (way.length > 1) { const a = N[way[0]], b = N[way[1]]; if (gap(b) < Math.hypot(a.x - b.x, a.z - b.z) && gap(b) < 50 && space.lead(m.x, m.z, b.x, b.z, false, true)) way.shift(); } };
  function plan() {
    const lead = S.men.find(o => own(o) && o !== m && live(o) && !o.bot), fallen = S.men.find(o => own(o) && o !== m && o.down); if (fallen && gap(fallen) < 90) return { k: 'raise', x: fallen.x, z: fallen.z, r: 1.4 }; if (lead) { if (lead.exit) return { k: 'leave', x: lead.exit.x, z: lead.exit.z, r: 4 }; const rite = S.task === 'rite' && gap(S.demon, lead) < 20; return { k: 'follow', x: lead.x + Math.cos(i * 2.1) * (rite ? 6 : 2.6), z: lead.z + Math.sin(i * 2.1) * (rite ? 6 : 2.6), r: 3 }; }
    const out = () => { const e = S.exits.filter(q => !q.boat).sort((a, b) => gap(a) - gap(b))[0] || S.exits[0]; return e && { k: 'leave', x: e.x, z: e.z, r: 3.5 }; }, left = (S.T.time || 9999) - S.t / 60; if (m.bounty || left < 200) return out(); if (heard && heard.go && S.t - heard.t < 1500) { if (gap(heard) > 12) return { k: 'walk', x: heard.x, z: heard.z, r: 11 }; heard = null; }
    const b = S.finds.filter(f => f.k === 'bounty').sort((a, q) => gap(a) - gap(q))[0]; if (b) return { k: 'bounty', x: b.x, z: b.z, r: 1.2 }; if (S.task === 'leave') { const o = S.men.find(q => q.bounty && live(q) && !own(q)); return o && rand() < 0.7 ? { k: 'walk', x: o.x, z: o.z, r: 10 } : out(); }
    const c = H.club(m); if (S.mode !== 'clash' && c.found < S.T.clues && S.task === 'track' || S.mode !== 'clash' && c.found < S.T.clues && S.t - start < pause) { const L = S.clues.filter(q => !c.done.has(q.id) && q.y - space.ground(q.x, q.z) < 1.6).sort((a, q) => gap(a) * keen(a) - gap(q) * keen(q)); if (L.length) return { k: 'clue', id: L[0].id, x: L[0].x, z: L[0].z, r: 1.2 }; }
    if (S.demon && S.lair) { const patient = S.mode === 'clash' ? 25 * 60 + pause * 0.2 : pause; if (S.t - start > patient) { const q = S.demon, r = S.task === 'banish' ? 1.7 : S.task === 'rite' ? 13 : 17; return { k: S.task === 'banish' ? 'rite' : 'walk', x: q.x, z: q.z, r }; } } return calmPlace();
  }
  /** Which way to go next. Nothing if we are there. */
  function steer() {
    if (!goal) return null; const d = gap(goal); if (d < goal.r) return null; let q = way.length ? N[way[0]] : goal; if (way.length && gap(q) < 4) { way.shift(); q = way.length ? N[way[0]] : goal; } if (way.length && d < 40) { way = []; q = goal; }
    if (t % 8 === 0 || !open) { open = space.lead(m.x, m.z, q.x, q.z); if (open) dir = [space.way[0], space.way[1]]; else if (++stuck > 40) { if (way.length > 1) shut.add(way[0] * 1000 + way[1]); way = route(N, m.x + (rand() - 0.5) * 60, m.z + (rand() - 0.5) * 60, goal.x, goal.z, shut); stuck = 0; dodge = 40; } } if (!open) { const l = gap(q) || 1; dir = [(q.x - m.x) / l, (q.z - m.z) / l]; } return dir;
  }
  function turn(yaw, pitch, fast) { const a = wrap(yaw - look.yaw), v = fast / 60; look.yaw = wrap(look.yaw + clamp(a * 0.16, -v, v)); look.pitch += clamp((pitch - look.pitch) * 0.14, -v, v); return Math.hypot(a, pitch - look.pitch); }

  return { think() {
    t++; const none = { mx: 0, mz: 0, yaw: look.yaw, pitch: look.pitch, b: 0 }; if (!live(m)) return none; if (t % 9 === 0) watch(); else if (S.ev.length && t % 3 === 0) for (const v of S.ev) if (v.k === 'hurt' && v.i === i && m.last && m.last.by >= 0 && !foe) { const o = S.men[m.last.by]; if (o) turn(Math.atan2(-(o.x - m.x), -(o.z - m.z)), 0, 9); }
    if (t % 40 === 0 || !goal) { const g = plan(); if (!goal || !g || g.k !== goal.k || Math.hypot(g.x - goal.x, g.z - goal.z) > (g.k === 'follow' ? 1.5 : 6)) { goal = g; if (g && (!way.length || g.k !== 'follow')) find(g); } }
    let b = 0, mx = 0, mz = 0, go = null; const gk = m.slots[m.slot], gun = m.tune[gk], g = m.guns[gk], seen = foe && S.t - lastSeen < 12, d = foe ? gap(foe.o) : 99, walk = (x, z) => { const s = Math.sin(look.yaw), c = Math.cos(look.yaw); mz = -(x * s + z * c); mx = x * c - z * s; }, press = k => { if (!(was & k)) b |= k; };
    const holding = ['clue', 'rite', 'raise', 'quench', 'claim'].includes(m.act), first = m.guns[m.slots[0]], second = m.guns[m.slots[1]], any = first.mag + first.spare + second.mag + second.spare > 0;
    const weak = foe && foe.k === 'dead' && (m.burn > 0 || m.bleed) && d > 2.5;
    if (seen && !weak && !(holding && foe.k === 'dead' && d > 5)) {
      const o = foe.o, blade = foe.k === 'dead' && (d < 2.3 && o.kind !== 'pyre' && o.kind !== 'iron' || !any), T = d / ((gun && gun.speed) || 300), X = o.x + (o.vx || 0) * T - m.x, Z = o.z + (o.vz || 0) * T - m.z; if (t % 24 === 0) { const w = (0.012 + (1 - skill) * 0.03 + 0.06 * Math.exp(-(S.t - since) / 70)) * (foe.k === 'man' ? 1 : 0.5) * (1 + Math.min(1, m.speed / 4) * 0.4); err.tx = (rand() + rand() - 1) * w * 1.4; err.ty = (rand() + rand() - 1) * w; } err.x += (err.tx - err.x) * 0.08; err.y += (err.ty - err.y) * 0.08;
      const drop = 4.9 * T * T, off = turn(Math.atan2(-X, -Z) + err.x, Math.atan2(o.y + foe.y + drop - H.eye(m), Math.max(0.3, Math.hypot(X, Z))) + err.y, foe.k === 'man' ? 3.4 : 5); if (S.t > turnAt) { side = rand() < 0.5 ? -1 : 1; turnAt = S.t + 40 + rand() * 60; low = foe.k === 'man' && d > 18 && rand() < 0.4 ? 1 : 0; }
      if (blade) { if (m.slot !== 2) press(B.THREE); else if (d < 2 && off < 0.5 && !m.act) press(B.FIRE); if (d > 1.4) mz = 1; }
      else { if (m.slot === 2 || !(g.mag + g.spare)) press(first.mag + first.spare && m.slot !== 0 ? B.ONE : B.TWO); else if (!g.mag && !m.act) press(d < 14 && m.slot === 0 && second.mag ? B.TWO : B.RELOAD); if (d > 7 && gun && m.act !== 'load') b |= B.AIM; const mate = S.men.some(q => own(q) && q !== m && live(q) && gap(q) < d && Math.abs(wrap(Math.atan2(-(q.x - m.x), -(q.z - m.z)) - look.yaw)) < 0.1);
        if (o.kind === 'pyre' && !(o.burn > 0)) { if (d < 1.55 && !m.act) press(B.BUTT); if (d > 1.3 && d < 5) mz = 0.6; } else if (gun && g.mag && !m.act && S.t > ready && S.t > wait && !mate && off < Math.max(0.03, 0.32 / d) && (d < (foe.k === 'dead' ? 13 : 75))) { press(B.FIRE); wait = S.t + (gun.cycle + 0.1 + rand() * (0.9 - skill * 0.6)) * 60; }
        mx = side * (low ? 0.2 : 0.8); if (o.kind === 'pyre') mx = 0; else if (foe.k !== 'man' && d < (foe.k === 'demon' ? 12 : 4.5) || o.kind === 'iron' && d < 9) mz = -1; else if (foe.k === 'man' && d > 45) mz = 0.7; if (low) b |= B.CROUCH; if (!m.low && m.near && mz < 0) mx = side; }
      const s = Math.sin(look.yaw), c = Math.cos(look.yaw), wx = mx * c - mz * s, wz = -mx * s - mz * c; if ((mx || mz) && !space.walkable(m.x + wx * 0.8, m.z + wz * 0.8)) { side = -side; mz = Math.max(0, mz); }
    } else {
      if (m.act === 'douse') b |= B.AID; const hurtBad = m.hp < m.max * 0.62 && m.aid > 0, quiet = !foe || foe.k === 'dead' && S.t - lastSeen > 60 || S.t - lastSeen > 110; if ((m.burn > 0 || m.bleed || hurtBad && quiet && !(m.venom > 0)) && !m.act) press(B.AID); else if (quiet && !m.act && m.slot === 2 && any) press(first.mag + first.spare ? B.ONE : B.TWO); else if (!m.act && gun && g.mag < gun.mag * 0.6 && g.spare && !holding) press(B.RELOAD);
      const task = goal && { clue: 'clue', rite: 'rite', raise: 'raise', bounty: 'bounty' }[goal.k], there = task && m.near && m.near.k === task; if (holding || there && quiet) { b |= held++ % 30 < 28 || holding ? B.USE : 0; if (goal) turn(Math.atan2(-(goal.x - m.x), -(goal.z - m.z)), -0.6, 3); }
      else if (m.act !== 'aid' && m.act !== 'bind') { held = 0; if (foe && foe.k === 'man') { turn(Math.atan2(-(foe.o.x - m.x), -(foe.o.z - m.z)), 0, 3); if (gap(foe.o) > 12 && open) go = steer(); } else go = steer(); if (go) { if (!foe) turn(Math.atan2(-go[0], -go[1]) + Math.sin(t * 0.013 + i) * 0.22, Math.sin(t * 0.007) * 0.05, 3.6); walk(go[0], go[1]); } else if (heard && S.t - heard.t < 240) turn(Math.atan2(-(heard.x - m.x), -(heard.z - m.z)), 0, 3); else turn(look.yaw + Math.sin(t * 0.011 + i) * 0.5, 0, 1); }
      const far = way.length > 1 || goal && gap(goal) > (goal.k === 'follow' ? 9 : 40); run = far && (!foe || weak) && m.act !== 'load' && mz > 0.7 && (run ? m.sta > 12 : m.sta > 75); if (run) b |= B.SPRINT;
    }
    if (dodge > 0) { dodge--; mx = side; mz = 0.3; if (dodge === 30) press(B.JUMP); } if (t % 60 === 0) { if ((Math.abs(mx) + Math.abs(mz) > 0.5) && Math.hypot(m.x - px, m.z - pz) < 0.5 && !m.act) { dodge = 36; side = -side; press(B.JUMP); if ((stuck += 14) > 40) { if (goal) find(goal); stuck = 0; } } px = m.x; pz = m.z; }
    was = b; return { mx: clamp(mx, -1, 1), mz: clamp(mz, -1, 1), yaw: look.yaw, pitch: clamp(look.pitch, -1.4, 1.4), b };
  }, get goal() { return goal; }, get foe() { return foe; }, skill };
}
