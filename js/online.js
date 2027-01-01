// A hunt online as this browser sees it. One's own steps are shown at once and corrected when the server answers; everybody else is shown a moment later, smoothly.
// No page and no picture in here, so tests can run it against the real server rules.
import { makeHunt, EARLY, B } from './rules/hunt.js';
import { pack, round, thaw, readMan, readDead, readDemon, readCopy, readBug, SEND } from './rules/wire.js';

const TAU = Math.PI * 2, mix = (a, b, k) => a + (b - a) * k, turn = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; return a + d * k; };
/** How far behind the newest news the others are shown, in steps of a sixtieth: the gap between two messages, and as much more as this line is uneven. It starts at BEHIND, falls slowly while the news comes evenly, and rises at once when it does not. */
const BEHIND = 8, LEAST = 4.5, MOST = 12, GAP = 3, SPARE = 1.2;
/** What was heard about one body, oldest first. */
function hear(L, n, q, gap, unit = 1) { const l = L[L.length - 1]; if (l && n <= l.n) return; if (l && n - l.n > gap) { const h = { ...l.q }; if ('t' in h) h.t += (n - gap + 1 - l.n) * unit; L.push({ n: n - gap + 1, q: h }); } /* nothing new was told: they had not moved */ L.push({ n, q }); while (L.length > 40) L.shift(); }
/** Where between two pieces of news the picture is. */
function at(L, R) { while (L.length > 2 && L[1].n <= R) L.shift(); const a = L[0], b = L[1]; return !b || R <= a.n ? [a, a, 0] : [a, b, Math.min(1, (R - a.n) / (b.n - a.n))]; }

/** m: the server's first message about this hunt. send: bytes to the server. now: milliseconds. */
export function makeOnline({ m: first, D, yard, space, send, now }) {
  const you = first.you, seats = first.seats, H = makeHunt({ yard, space, D, seed: first.seed, mode: first.mode, ghost: true }), S = H.S; S.own = seats[you].team; for (const s of seats) H.addMan(undefined, { ...s.load, team: s.team, name: s.name, who: s.who, bot: s.bot }); const me = S.men[you], team = S.own, byId = new Map(S.dead.map(o => [o.id, o])), base = S.finds;
  const men = seats.map(() => []), dead = new Map(), demon = [], copies = new Map(), bugs = new Map(), soon = [], out = []; let pend = [], seq = 0, sent = 0, off = null, wait = BEHIND, lates = [], R = 0, taken = [], loot = [], markNow = 0, hotNow = [], holesNow = [], seen = [], news = 0; const err = { x: 0, y: 0, z: 0 }, none = seats.map(() => []);
  const N = { mode: first.mode, side: first.side, seats, you, team, watched: you, left: S.T.time || 0, mates: [], err, get R() { return R; }, get wait() { return wait; }, get waiting() { return pend.length; }, get news() { return news; } };
  H.mark = () => markNow; H.hot = () => hotNow; H.holes = () => holesNow; H.seen = () => (me.boost ? seen : seen.filter(q => q.k === 'bolt')); S.men.forEach(q => { q.shown = q === me || q.team === team; q.mf = q.ms = 0; });
  /** Runs a step without its noises: it was heard the first time. */
  const again = q => { const n = S.ev.length; H.man(me, q); S.ev.length = n; };

  function world(w) {
    if (w.task) S.task = w.task; if ('rite' in w) S.rite = w.rite; if (w.took) taken = w.took; if (w.loot) loot = w.loot; if (w.took || w.loot) S.finds = [...base.filter(f => !taken.includes(f.id)), ...loot.map(([id, x, y, z, k, ...r]) => ({ k: ['bounty', 'blade', 'body', 'gun', 'bug'][k], id, x, y, z, ...(k === 2 ? { of: r[0], by: r[1] ? [you] : [] } : k === 4 ? { kind: r[0], h: r[1] } : k === 3 ? { gun: r[0], ammo: r[1], slot: r[2], mag: r[3], spare: r[4] } : {}) }))]; if (w.kit) for (const [i, ...L] of w.kit) if (i !== you) S.men[i].slots = L;
    if (w.traps) S.traps = w.traps.map(([id, k, x, y, z, yaw, by, shut]) => ({ id, k, x, y, z, yaw, by, shut, t: 0 })); if (w.fires) S.fires = w.fires.map(([id, x, y, z, t, small]) => ({ id, x, y, z, t, small })); if (w.out) S.out = new Set(w.out); if (w.cages) for (const [k, n, b] of w.cages) if (S.cages[k]) { S.cages[k].n = n; S.cages[k].burnt = b; } if (w.bolts) S.bolts = w.bolts.map(([x, z, i, t]) => ({ x, z, i, t }));
    if (w.steeds) for (const k of w.steeds) if (S.steeds[k]) S.steeds[k].hp = 0; if (w.flown) { const F = new Set(w.flown); (yard.scares || []).forEach((q, k) => { if (q.k === 'crows') S.off[k] = F.has(k) ? Infinity : 0; }); } if (w.done) for (const id of w.done) H.know(team, id); if ('mark' in w) markNow = w.mark; if (w.hot) hotNow = w.hot; if (w.holes) holesNow = w.holes; if ('scorch' in w && w.scorch) S.scorch = w.scorch; if (w.team) { N.mates = w.team; for (const [i, hp, max, st] of w.team) { const o = S.men[i]; if (o !== me) { o.hp = hp; o.down = st === 1; } o.max = max; o.gone = st === 3; } } if (w.task && w.task !== 'track' && w.task !== 'kill') S.found = Math.max(S.found, S.clubs[team] ? S.clubs[team].found : 0); if (S.task === 'track' && S.found >= S.T.clues) S.task = 'kill';
  }
  return Object.assign(N, {
    H, S, me,
    /** The newest news. Returns nothing; what can be heard comes out of events(). */
    text(m) {
      const t = now() * 0.06, o = m.n - t, bunch = now() - news < 8; news = now(); if (off === null || Math.abs(o - off) > 45) { off = o; lates = []; wait = BEHIND; } else off = o > off ? mix(off, o, 0.25) : off - 0.004; if (!bunch) lates.push(off - o); /* several at once were held up by one and the same thing: a long picture, or one lost packet */ if (lates.length > 80) lates.shift(); { const need = Math.min(MOST, Math.max(LEAST, GAP + SPARE + ([...lates].sort((a, b) => b - a)[3] || 0) /* three hiccups in four seconds are let pass */)); wait = need > wait ? need : lates.length < 40 ? wait : Math.max(need, wait - 0.05); } if (!R || Math.abs(off + t - wait - R) > 60) R = off + t - wait;
      if (m.me) {
        if (m.a > seq) { seq = sent = m.a; pend = []; } while (pend.length && pend[0].s < m.a) pend.shift(); const x = me.x, y = me.y, z = me.z, was = me.was, up = me.alive; thaw(me, m.me, S, yard); for (const q of pend) again(q.q); if (!pend.length) me.was = was; const dx = x - me.x, dy = y - me.y, dz = z - me.z; if (Math.hypot(dx, dz) > 2.5 || !me.alive || !up) err.x = err.y = err.z = 0; else { err.x += dx; err.y += dy; err.z += dz; } N.left = m.left; if (m.w) world(m.w); seen = (m.see || []).map(([i, X, Y, Z, low, yaw, b]) => { const was = seen.find(q => q.i === i), n = { i, tx: X, ty: Y, tz: Z, low, yaw, k: b ? 'bolt' : 'man' }; return was && Math.hypot(was.x - X, was.z - Z) < 6 ? { ...n, x: was.x, y: was.y, z: was.z } : { ...n, x: X, y: Y, z: Z }; });
      }
      N.watched = m.c ?? you; for (const a of m.m || []) { const q = readMan(a); hear(men[q.i], m.n, q, 6); men[q.i].at = m.n; }
      for (const a of m.d || []) { const q = readDead(a); if (!dead.has(q.id)) { const o = byId.get(q.id); dead.set(q.id, o ? [{ n: m.n - 7, q: { ...o } }] : []); } hear(dead.get(q.id), m.n, q, 7); } if (m.b) hear(demon, m.n, readDemon(m.b), 6, 1 / 60); for (const a of m.k || []) { const q = readCopy(a); if (!copies.has(q.id)) copies.set(q.id, []); const L = copies.get(q.id); hear(L, m.n, q, 6, 1 / 60); L.at = m.n; }
      for (const a of m.g || []) { const q = readBug(a); if (!bugs.has(q.i)) bugs.set(q.i, []); const L = bugs.get(q.i); if (L.length && L[L.length - 1].q.k !== q.k) L.length = 0; hear(L, m.n, q, 6); L.at = m.n; }
      S.stones = (m.q || []).map(p => ({ id: p[0], x: p[1], y: p[2], z: p[3], vx: p[4], vy: p[5], vz: p[6] }));
      { const had = new Map(S.bombs.map(b => [b.id, b])); S.bombs = (m.o || []).map(([id, k, x, y, z, vx, vy, vz, still]) => Object.assign(had.get(id) || { id, t: 0 }, { k, x, y, z, vx, vy, vz, still: !!still })); const buzz = new Map(S.swarms.map(b => [b.id, b])); S.swarms = (m.h || []).map(([id, x, y, z, n]) => { const s = buzz.get(id) || { id, x, y, z }; s.n = n; s.tx = x; s.ty = y; s.tz = z; return s; }); }
      for (const e of m.e || []) if (e.i === you || e.k === 'clued' || e.k === 'bounty' || e.k === 'fell' && e.i === you) out.push(e); else soon.push({ n: m.n, e });
    },
    /** One step of one's own. Sent in small bundles; a shot goes at once. */
    step(input) {
      const q = round(input), hit = q.b & ~me.was & B.FIRE; none[you] = [q]; if (me.alive) pend.push({ s: seq, q }); H.step(none); S.shots.length = 0; for (const e of S.ev) if (EARLY.has(e.k) && e.i === you) out.push({ ...e }); S.ev.length = 0; if (!me.alive) { pend = []; } else { seq++; if (pend.length > 150) pend.splice(0, pend.length - 150); if (seq - sent >= SEND || hit) N.flush(); }
      for (const f of S.fires) f.t -= 1 / 60; for (const k of ['x', 'y', 'z']) err[k] *= 0.88;
    },
    flush() { const L = pend.filter(p => p.s >= sent).slice(-58); if (L.length) send(pack(L[0].s, R, L.map(p => p.q))); sent = seq; },
    /** The line has come back: what was on its way is lost. */
    resume() { pend = []; sent = seq; },
    /** Puts everybody where they are at this moment of the picture. ms: since the last picture. */
    show(ms) {
      if (off === null) return; const want = off + now() * 0.06 - wait; R += ms * 0.06; R += Math.max(-0.5, Math.min(1.2, (want - R) * 0.1)); if (Math.abs(want - R) > 40) R = want; S.t = Math.max(0, Math.floor(R));
      men.forEach((L, i) => { if (i === you) return; const o = S.men[i]; if (!L.length) { o.shown = false; return; } o.shown = R - L.at < 14 || L[L.length - 1].n > R; const [a, b, k] = at(L, R), p = a.q, q = b.q, dt = (b.n - a.n) / 60; const x = mix(p.x, q.x, k), z = mix(p.z, q.z, k); o.x = x; o.y = mix(p.y, q.y, k); o.z = z; o.yaw = turn(p.yaw, q.yaw, k); o.pitch = mix(p.pitch, q.pitch, k); o.low = mix(p.low, q.low, k); o.aim = mix(p.aim, q.aim, k); o.sight = q.sight; for (const f of ['slot', 'alive', 'sprint', 'down', 'burn', 'bleed', 'venom', 'bounty', 'away', 'ground', 'ladder', 'vault', 'act', 'bomb', 'trap', 'ash']) o[f] = p[f]; o.at = p.at + (R - a.n) / 60; if (o.act === 'hurl' && p.at <= D.bomb.hold + 0.01 && q.act === 'hurl' && q.at <= D.bomb.hold + 0.01) o.at = Math.min(o.at, D.bomb.hold); /* held back until it is thrown */ if (dt > 0) { o.vx = (q.x - p.x) / dt; o.vz = (q.z - p.z) / dt; } else o.vx = o.vz = 0; o.speed = Math.min(8, Math.hypot(o.vx, o.vz)); const s = Math.sin(o.yaw), c = Math.cos(o.yaw), v = o.speed || 1; o.mf = -(s * o.vx + c * o.vz) / v; o.ms = (c * o.vx - s * o.vz) / v; });
      for (const [id, L] of dead) { if (!L.length) continue; let o = byId.get(id); if (!o) { o = { id, moan: 0, look: id, side: id % 2 ? 1 : -1, pace: 1, hp: 1, foe: -1, stun: 0, kneel: 0, up: 0, burn: 0, px: 0, pz: 0 }; byId.set(id, o); S.dead.push(o); } const [a, b, k] = at(L, R), on = R > b.n && b.n > a.n && b.n - a.n < 8 && a.q.st === b.q.st && b.q.st !== 'idle' && b.q.st !== 'gone' ? 1 + Math.min(4, R - b.n) / (b.n - a.n) : k /* the dead are told of half as often: until the next news they walk on */, c = R >= b.n ? b : a, w = a.q, p = c.q, q = b.q; o.kind = p.kind || o.kind; if (o.kind === 'pyre' && p.burn > 0) o.lit = true; if (o.kind === 'drowned' && p.st !== 'gone' && o.fall) o.fall = null; o.st = p.st; o.x = mix(w.x, q.x, on); o.y = mix(w.y, q.y, k); o.z = mix(w.z, q.z, on); o.yaw = turn(w.yaw, q.yaw, k); o.sp = mix(w.sp, q.sp, k); o.kneel = mix(w.kneel, q.kneel, k); o.up = mix(w.up, q.up, k); o.burn = p.burn; o.t = p.t + Math.max(0, R - c.n); if (p.stun) { o.stun = p.stun; o.px = p.px; o.pz = p.pz; } if (p.fall) o.fall = p.fall; if (L.length === 1 && R > a.n + 90 && p.st !== 'gone') o.sp = 0; }
      if (demon.length && S.demon) { const [a, b, k] = at(demon, R), p = a.q, q = b.q, o = S.demon; Object.assign(o, { st: p.st, x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), z: mix(p.z, q.z, k), yaw: turn(p.yaw, q.yaw, k), sp: mix(p.sp, q.sp, k), burn: p.burn, rage: p.rage, hp: p.hp, t: p.t + Math.max(0, R - a.n) / 60 }); }
      S.bugs = []; for (const [i, L] of bugs) { if (R - L.at > 7) { bugs.delete(i); continue; } if (L[0].n > R + 1) continue; const [a, b, k] = at(L, R), p = a.q, q = b.q; S.bugs.push({ i, k: p.k, x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), z: mix(p.z, q.z, k), yaw: turn(p.yaw, q.yaw, k), pitch: mix(p.pitch, q.pitch, k) }); }
      S.copies = []; for (const [id, L] of copies) { if (R - L.at > 8) { copies.delete(id); continue; } if (L[0].n > R + 1) continue; const [a, b, k] = at(L, R), p = a.q, q = b.q; S.copies.push({ id, st: p.st, x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), z: mix(p.z, q.z, k), yaw: turn(p.yaw, q.yaw, k), sp: mix(p.sp, q.sp, k), t: p.t + Math.max(0, R - a.n) / 60 }); }
      for (const s of S.stones) { s.x += s.vx * ms / 1000; s.y += s.vy * ms / 1000; s.z += s.vz * ms / 1000; }
      for (const q of seen) { const k = Math.min(1, ms / 110); q.x += (q.tx - q.x) * k; q.y += (q.ty - q.y) * k; q.z += (q.tz - q.z) * k; }
      for (const s of S.bombs) if (!s.still) { s.x += s.vx * ms / 1000; s.y += s.vy * ms / 1000; s.z += s.vz * ms / 1000; s.vy -= 9.8 * ms / 1000; } for (const s of S.swarms) { const k = Math.min(1, ms / 90); s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; s.z += (s.tz - s.z) * k; }
      for (let i = 0; i < soon.length;) if (soon[i].n <= R) out.push(soon.splice(i, 1)[0].e); else i++;
    },
    /** What has happened since the last time, in order. */
    events() { return out.splice(0); },
  });
}
