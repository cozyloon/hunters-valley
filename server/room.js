// One hunt online: waiting until everybody has loaded, 3-2-1, the hunt itself, and what happens when somebody drops out.
// It decides everything: where everybody is, what a shot meets, who has the bounty. Players only send which keys they hold.
// Nothing here knows about Cloudflare, so it can be tested anywhere.
import { EARLY } from '../js/rules/hunt.js';
import { carry } from '../js/rules/ears.js';
import { wages } from '../js/rules/shop.js';
import { makeBot } from '../js/rules/bot.js';
import { clean } from '../js/rules/pings.js';
import { MOST } from '../js/near.js';
import { unpack, freeze, showMan, showDead, showDemon, showCopy, showBug, slim, VERSION } from '../js/rules/wire.js';

/** Milliseconds. LOAD: the longest wait for slow players. LATE: how long after the start somebody can still come in. AWAY: how long a broken line may take to come back. */
export const LOAD = 45e3, COUNT = 3000, LATE = 60e3, AWAY = 60e3, STAY = 120e3, TICK = 50, FAR = 168;
const IDLE = 30, near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.z - b.z) < r && Math.hypot(a.x - b.x, a.z - b.z) < r;
/** How far away the things that belong to nobody are told. */
const LOOT = { bounty: 0, blade: 1, body: 2, gun: 3, bug: 4 }, REACH = { swapped: 30, loot: 20, claim: 20, moan: 60, roar: 75, lunge: 40, miss: 30, mark: 95, wound: 170, burnt: 90, caught: 90, sick: 90, rise: 120, spill: 150, burst: 120, surface: 40, bark: 90, scare: 130, blast: 260, smash: 90, bug: 120, knock: 30, decoy: 260, swarm: 60, swarmed: 60, cage: 150, steed: 190, caged: 120, kennel: 150, leech: 14, trap: 110, demon: 150, alarm: 150, alight: 60, doused: 30, raised: 60, kindled: 90, quenched: 60, ashes: 60 }, ALL = new Set(['banishing', 'banished', 'bolt', 'bounty']);

/** spec: { code, mode, seed, seats: [{ token, name, who (the face), man (which of the player's hunters), load, team, acct, bot }] }. hunt(spec) gives the rules. on.send(seat, message), on.shut(seat, why), on.pay(seat, result) returns what the player gets, or nothing. */
export function makeRoom({ spec, hunt, D, P, yard, now, on }) {
  const seats = spec.seats.map(s => ({ ...s, on: false, off: now(), came: false, loaded: !!s.bot, queue: [], seq: 0, credit: 0, quiet: 0, sent: new Map(), said: {}, seenAt: {}, past: [], watch: -1, ended: false })), H = hunt(spec), S = H.S; S.own = -1;
  for (const s of seats) H.addMan(undefined, { ...s.load, team: s.team, name: s.name, who: s.who, bot: s.bot }); const bots = seats.map((s, i) => (s.bot ? makeBot(H, i, { yard, space: H.space, D }) : null)); const born = now(); let phase = 'load', at = 0, t0 = 0, doneAt = 0, beats = 0;
  const men = S.men, say = (i, m) => { if (seats[i].on) on.send(i, m); }, all = m => seats.forEach((s, i) => say(i, m)), mates = i => men.filter(o => o.i !== i && o.team === men[i].team);
  const waiting = () => ({ t: 'wait', in: seats.map(s => (s.loaded ? 2 : s.on ? 1 : 0)), left: Math.max(0, LOAD - (now() - born)) }), tellWait = () => { if (phase === 'load') all(waiting()); };
  const secs = () => Math.max(0, (S.T.time || 0) - S.t / 60);

  function count() { phase = 'count'; at = now() + COUNT; all({ t: 'count', ms: COUNT }); }
  function begin() { phase = 'hunt'; t0 = now(); seats.forEach((s, i) => { if (!s.loaded) { men[i].away = true; s.missing = true; } }); all({ t: 'go' }); }
  /** Somebody who was slow comes in after the start, or never does. */
  function late(i) { const s = seats[i]; if (!s.missing) return; s.missing = false; men[i].away = false; S.over = ''; say(i, { t: 'go' }); }

  // --- what each player is told ---
  /** Another hunter is only told about when they are near, or in sight. This is what keeps a cheater from seeing through walls. */
  function shows(i, c, o) {
    const s = seats[i], d = Math.hypot(o.x - c.x, o.z - c.z); if (d > FAR) return false; if (d < 32) return true; if ((beats + i + o.i) % 3 === 0 || !(o.i in s.seenAt)) { const e = H.eye(c), sees = (x, y, z) => H.sees(c.x, e, c.z, x, y, z), k = 0.35; if (sees(o.x, H.eye(o), o.z) || sees(o.x, o.y + 0.9, o.z) || sees(o.x + o.vx * k, o.y + 1.2, o.z + o.vz * k) || H.sees(c.x + c.vx * k, e, c.z + c.vz * k, o.x, H.eye(o), o.z)) s.seenAt[o.i] = S.t; else s.seenAt[o.i] ??= -999; } return S.t - s.seenAt[o.i] < 60;
  }
  /** Whom this player looks through: themselves, or a living teammate. Never anybody else. */
  function eyes(i) { const m = men[i]; if (m.alive && !m.away) return m; const s = seats[i], L = mates(i).filter(o => o.alive && !o.away); if (!L.length) { s.watch = -1; return m; } const w = L.find(o => o.i === s.watch) || L[0]; s.watch = w.i; return w; }
  function hears(i, c, e) {
    const m = men[i]; if (e.k === 'clued') return e.team === m.team; if (e.k === 'fell') { const o = men[e.i]; return e.i === i || e.by === i || o.team === m.team || near(o, c, 90); } if (e.k === 'kindled' || e.k === 'quenched' || e.k === 'ashes') { const o = men[e.i]; return o.team === m.team || e.by === i || near(o, c, REACH[e.k]); } if (e.k === 'left') return men[e.i].team === m.team || near(men[e.i], c, 40);
    if (ALL.has(e.k)) return true; if (e.i === i) return !EARLY.has(e.k); if (e.k === 'hurt') return false; if (REACH[e.k]) return e.x === undefined ? e.i !== undefined && near(men[e.i], c, REACH[e.k]) : near(e, c, REACH[e.k]); if (e.i === undefined) return false;
    const o = men[e.i]; return !!carry(D, e, Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z), 0);
  }
  /** Parts of the world that change seldom. Each is sent only when it is different from last time. */
  function world(i, c) {
    const s = seats[i], m = men[i], b = H.club(m), w = { task: S.task, rite: S.task === 'rite' ? Math.floor(S.rite) : 0, took: S.yard.filter(q => !S.finds.some(f => f.id === q)), loot: S.finds.filter(f => f.k === 'bounty' || LOOT[f.k] && near(f, c, 60)).map(f => [f.id, f.x, f.y, f.z, LOOT[f.k], ...(f.k === 'body' ? [f.of, f.by.includes(m.i) ? 1 : 0] : f.k === 'bug' ? [f.kind, f.h] : f.k === 'gun' ? [f.gun, f.ammo, f.slot, f.mag, f.spare] : [])].map(v => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))), kit: men.filter(o => o.swapped).map(o => [o.i, ...o.slots]), flown: (yard.scares || []).flatMap((q, k) => (q.k === 'crows' && S.off[k] > S.t ? [k] : [])), traps: S.traps.filter(q => near(q, c, 90)).map(q => [q.id, q.k, q.x, q.y, q.z, q.yaw, q.by, q.shut].map(v => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))), fires: S.fires.map(f => f.id), out: S.out.size, steeds: S.steeds.flatMap((q, k) => (q.hp > 0 ? [] : [k])), cages: S.cages.flatMap((q, k) => (q.n !== q.all || q.burnt ? [[k, q.n, q.burnt ? 1 : 0]] : [])), bolts: S.bolts.map(q => [Math.round(q.x), Math.round(q.z), q.i, q.t]), done: [...b.done], mark: H.mark(m), hot: H.hot(m).filter(k => near(S.clues[k], c, 90)), holes: H.holes(m).filter(k => near(S.clues[k], c, 90)), scorch: S.scorch || 0, team: men.filter(o => o.team === m.team).map(o => [o.i, Math.round(o.hp), Math.round(o.max), o.away ? 3 : o.alive ? 0 : o.down ? 1 : 2]) }, r = {}; let any = false;
    for (const k in w) { const j = JSON.stringify(w[k]); if (s.said[k] !== j) { s.said[k] = j; r[k] = k === 'fires' ? S.fires.map(f => [f.id, f.x, f.y, f.z, f.t, f.small ? 1 : 0]) : k === 'out' ? [...S.out] : w[k]; any = true; } } return any ? r : null;
  }
  function tell(i, ev) {
    const s = seats[i], m = men[i], own = eyes(i), g = own === m && m.alive && !m.away ? m.bug : null, c = g ? { ...m, bug: null, x: g.x, y: g.y - H.eye({ y: 0, low: 0 }), z: g.z, vx: g.vx, vz: g.vz, low: 0 } : own /* whoever flies a beetle is told what is around the beetle */, r = { t: 's', n: S.t }; if (beats % 2 === 0 || !s.ended && (!m.alive || m.away)) { /* the end is told at once: there may be no next time */ r.a = s.seq; r.me = freeze(m, yard); r.left = Math.round(secs()); const w = world(i, c); if (w) r.w = w; if (m.sight > 0.01) r.see = H.seen(m).map(q => [q.i, ...[q.x, q.y, q.z, q.low, q.yaw].map(v => Math.round(v * 10) / 10), q.k === 'bolt' ? 1 : 0]); }
    if (own !== m) r.c = own.i; const L = []; for (const o of men) { if (o === m || seats[o.i].missing) continue; if (o.team === m.team || shows(i, c, o)) L.push(showMan(o)); if (o.bug && o.alive && !o.away && near(o.bug, c, 110)) (r.g ||= []).push(showBug(o)); } r.m = L; const Q = []; if (beats % 2 === 0) { for (const o of S.dead) { if (Math.abs(o.x - c.x) > FAR || Math.abs(o.z - c.z) > FAR) continue; const k = o.st === 'idle' || o.st === 'gone' ? `${o.st}${o.kneel > 0 && o.kneel < 1 ? o.kneel : ''}|${o.x.toFixed(2)}|${o.z.toFixed(2)}|${o.burn > 0}|${o.up > 0 ? o.up : 0}` : '' + S.t; if (s.sent.get(o.id) === k) continue; s.sent.set(o.id, k); Q.push(showDead(o)); } if (Q.length) r.d = Q; }
    const o = H.demon && H.demon.o; const ash = o && o.st === 'ash' && s.laid !== true; /* where it fell is told to everybody, however far */ if (o && (near(o, c, FAR) || ash) && (o.st !== 'gone' || s.gone !== true)) { r.b = showDemon(o); if (o.st === 'ash') s.laid = (s.lay = (s.lay || 0) + 1) > 3; s.gone = o.st === 'gone'; if (S.copies.length) r.k = S.copies.map(showCopy); if (S.stones.length) r.q = S.stones.map(p => [p.id, p.x, p.y, p.z, p.vx, p.vy, p.vz].map(v => Math.round(v * 100) / 100)); }
    { const L = S.bombs.filter(p => near(p, c, 120)); if (L.length) r.o = L.map(p => [p.id, p.k, ...[p.x, p.y, p.z, p.vx, p.vy, p.vz].map(v => Math.round(v * 100) / 100), p.still ? 1 : 0]); const Z = S.swarms.filter(p => near(p, c, 70)); if (Z.length) r.h = Z.map(p => [p.id, ...[p.x, p.y, p.z].map(v => Math.round(v * 100) / 100), p.n]); }
    const E = ev.filter(e => hears(i, c, e)).map(e => { const x = slim(e); if (x.x === undefined && e.i !== undefined && e.i !== i) { const q = men[e.i]; x.x = Math.round(q.x * 10) / 10; x.y = Math.round(q.y * 10) / 10; x.z = Math.round(q.z * 10) / 10; } return x; }); if (E.length) r.e = E; say(i, r);
  }

  // --- how it ends for each ---
  function finish(i, out) {
    const s = seats[i], m = men[i]; if (s.ended) return; s.ended = true; if (!s.came) return; const r = { ...wages(P, m, out), out, id: spec.code + i, acct: s.acct, who: s.man, m: { kills: m.kills, heads: m.heads, men: m.men || 0, bots: m.bots || 0, assists: m.assists, clues: m.clues, demons: m.demons, banished: m.banished, bounty: m.bounty, fired: m.fired, hits: Math.min(m.hits, m.fired), aid: m.aid, trap: m.trap, traps: m.traps, bomb: m.bomb, bombs: m.bombs, raised: m.raised, coins: m.coins, slots: m.slots, ammo: [0, 1].map(k => (m.tune[m.slots[k]] || {}).ammo || '') }, secs: Math.round(S.t / 60), found: H.club(m).found };
    s.end = { t: 'end', out, lines: r.lines, sum: r.sum, m: r.m, secs: r.secs, found: r.found, exit: m.exit ? m.exit.name : '', boat: !!(m.exit && m.exit.boat) }; Promise.resolve(on.pay ? on.pay(i, r) : null).then(p => { if (p) s.end.purse = p.purse, s.end.record = p.record, s.end.got = p.got; say(i, s.end); }).catch(() => say(i, s.end));
  }
  function check() { men.forEach((m, i) => { const s = seats[i]; if (s.missing || s.ended) return; if (m.away) finish(i, true); else if (!m.alive && !m.down) finish(i, false); }); if (phase === 'hunt' && seats.every(s => s.ended || s.missing || s.bot)) { phase = 'done'; doneAt = now(); all({ t: 'over' }); } }

  function run() {
    const want = Math.min(15, Math.floor((now() - t0) * 0.06) - S.t); if (want >= 15) t0 = now() - (S.t + 15) / 0.06; const ev = [];
    for (let k = 0; k < want; k++) {
      H.step(seats.map((s, i) => { if (bots[i]) return [bots[i].think()]; s.credit = Math.min(45, s.credit + 1); const n = Math.min(s.queue.length, s.queue.length > 9 ? 2 : 1, Math.floor(s.credit)); if (n) { s.quiet = 0; s.credit -= n; const L = s.queue.splice(0, n); s.seq += n; for (const q of L) q.back = S.t + 1 - q.seen; return L; } if (++s.quiet < IDLE) return []; s.credit = Math.max(0, s.credit - 1); return null; })); for (const e of S.ev) ev.push({ ...e });
      if (S.over === 'lost' || S.over === 'left') S.over = seats.some(s => s.missing) ? '' : S.over; }
    seats.forEach((s, i) => { if (s.on && s.loaded && !s.missing) tell(i, ev); }); beats++; check();
  }
  return {
    H, seats, get phase() { return phase; }, get seconds() { return S.t / 60; }, get dead() { return phase === 'done' && (now() - doneAt > STAY || !seats.some(s => s.on)); },
    join(m) { if (m.v !== VERSION) return 'old'; const i = seats.findIndex(s => !s.bot && s.token === m.token); if (i < 0) return 'none'; if (phase === 'done') return 'over'; const s = seats[i]; if (s.on) on.shut(i, 'twice'); s.on = true; s.came = true; s.sent.clear(); s.said = {}; s.seenAt = {}; s.gone = false; return i; },
    greet(i) { const s = seats[i]; say(i, { t: 'hunt', you: i, mode: spec.mode, side: spec.side, seed: spec.seed, code: spec.code, phase, seats: seats.map((q, j) => ({ name: q.name, who: q.who, ...(q.free ? { free: 1 } : {}), team: q.team, ...(q.bot ? { bot: 1 } : {}), load: q.team === s.team ? q.load : { slots: q.load.slots }, ...(q.team === s.team && q.card ? { card: q.card } : {}) })), left: Math.max(0, LOAD - (now() - born)) }); if (s.end) say(i, s.end); tellWait(); },
    text(i, m) {
      const s = seats[i]; if (!m || typeof m !== 'object') return; switch (m.t) {
        case 'ready': if (s.loaded) { if (phase === 'hunt') say(i, { t: 'go', again: 1 }); break; } if (phase === 'hunt' && s.missing && now() - t0 > LATE) { say(i, { t: 'bye', why: 'late' }); on.shut(i, 'late'); break; } s.loaded = true; if (phase === 'load') { tellWait(); if (seats.every(q => q.loaded)) count(); } else if (phase === 'count') say(i, { t: 'count', ms: Math.max(0, at - now()) }); else late(i); break;
        case 'ping': say(i, { t: 'pong', c: +m.c || 0 }); break;
        case 'watch': { const L = mates(i).filter(o => o.alive && !o.away), k = L.findIndex(o => o.i === s.watch); if (L.length) s.watch = L[(k + 1) % L.length].i; s.sent.clear(); break; }
        case 'mark': { const o = men[i], t = now(); if (phase !== 'hunt' || !o.alive || o.away || s.ended) break; const q = clean(m, o); if (!q) break; s.marks = (s.marks || []).filter(v => t - v < 4000); if (s.marks.length >= 8) break; s.marks.push(t); seats.forEach((p, j) => { if (j !== i && p.team === s.team) say(j, { t: 'mark', i, ...q }); }); break; } // only the team sees what somebody shows
        case 'voice': if (m.d && typeof m.d === 'object') seats.forEach((q, j) => { if (j !== i && q.team === s.team) say(j, { t: 'voice', d: m.d }); }); break; // only teammates hear each other
        case 'near': { const o = men[i], t = now(); if (phase !== 'hunt' || !o.alive || o.away || s.ended || typeof m.a !== 'string' || m.a.length > MOST || !/^[\w+/]+=*$/.test(m.a)) break; s.spoke = (s.spoke || []).filter(v => t - v < 1000); if (s.spoke.length >= 12) break; s.spoke.push(t); seats.forEach((p, j) => { if (j === i || !p.on || p.bot || p.team === s.team || p.ended || p.missing) return; const c = eyes(j); if (c.alive && !c.away && near(o, c, D.voice.near) && Math.abs(o.y - c.y) < D.voice.near) say(j, { t: 'near', i, x: Math.round(o.x * 10) / 10, y: Math.round(o.y * 10) / 10, z: Math.round(o.z * 10) / 10, a: m.a }); }); break; } // said out loud: whoever stands close by hears it. The own team has it from the direct line
        case 'leave': if (phase === 'hunt' && !s.missing) { H.quit(men[i]); check(); } else if (phase !== 'done') { s.gone2 = true; s.loaded = true; s.ended = true; men[i].away = true; s.missing = phase === 'hunt'; if (phase === 'load' && seats.every(q => q.loaded)) count(); } on.shut(i, 'bye'); s.on = false; break;
      }
    },
    input(i, buf) { const s = seats[i]; if (phase !== 'hunt') return; const m = unpack(buf); if (!m) return; const next = s.seq + s.queue.length; let k = 0; if (m.from > next) { s.seq = m.from; s.queue.length = 0; } for (const q of m.list) if (m.from + k++ >= next) { q.seen = m.seen; s.queue.push(q); } if (s.queue.length > 90) { const n = s.queue.length - 90; s.queue.splice(0, n); s.seq += n; } },
    drop(i) { const s = seats[i]; if (!s.on) return; s.on = false; s.off = now(); s.queue.length = 0; if (phase === 'load') tellWait(); },
    /** Called about 20 times a second. */
    tick() {
      const n = now(); if (phase === 'load') { const live = seats.filter(s => !s.gone2 && !s.bot); if (n - born > LOAD) { if (live.some(s => s.loaded && s.on)) count(); else if (n - born > LOAD * 2) { phase = 'done'; doneAt = n; } } } else if (phase === 'count' && n >= at) begin();
      else if (phase === 'hunt') { run(); seats.forEach((s, i) => { if (!s.bot && !s.on && !s.ended && !s.missing && n - s.off > AWAY) H.quit(men[i]); if (s.missing && n - t0 > LATE) { s.ended = true; } }); check(); if (!seats.some(s => s.on) && seats.every(s => s.bot || n - s.off > AWAY)) { phase = 'done'; doneAt = n; } }
    },
  };
}
