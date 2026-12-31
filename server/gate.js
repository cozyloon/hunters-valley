// Before a hunt: teams that meet by a code, and the search that puts teams together. One line for each open lobby.
// Everything about a line is kept with the line itself (l.who), so the server can sleep in between and forgets nothing.
import { cleanName, cardOf, isCard } from '../js/name.js';
import { fit, VERSION } from '../js/rules/wire.js';
import { PEOPLE_COUNT, FREE } from '../js/rules/shop.js';
import { crew } from '../js/rules/bot.js'; import { turned, ROUNDS } from '../js/rules/weather.js'; import { middle } from './near.js';
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = /^[2-9A-HJ-NP-Z]{5}$/;
export const FULL = { 1: 6, 2: 6, 3: 12 } /* hunters in one hunt: six alone, three pairs, or four teams of three */, SOON = 20e3 /* with others there, but not full */, ALONE = 30e3 /* nobody came: bots take the empty places */, MEET = 20e3 /* strangers who were put together look at each other, talk, and say when they are ready */, JOIN = 12e3 /* at least this long after one more has come */, QUIET = 65e3;
export const MODES = ['hunt', 'clash'], LANES = ['any', 'touch', 'keys'];

/** open(code, spec, region) makes the room, near its players, and answers true. acct(key) gives { id, name, load(who) } or null. later(ms) calls again(). */
export function hostGate({ now, bytes, P, lines, open, acct = async () => null, later = () => {}, turn = (m => async (k, n) => (n === undefined ? m.get(k) || 0 : m.set(k, n)))(new Map()) /* which sky and demon are next, for every kind of hunt */, beat = l => l.beat || 0 }) {
  const hex = n => Array.from(bytes(n), b => b.toString(16).padStart(2, '0')).join(''), code = () => Array.from(bytes(5), b => LETTERS[b & 31]).join(''), here = () => lines().filter(l => l.who && !l.gone), put = (l, m) => { try { l.send(JSON.stringify(m)); } catch { l.gone = true; } }, keep = l => l.keep && l.keep(l.who), team = c => here().filter(l => l.who.team === c).sort((a, b) => a.who.since - b.who.since || (a.who.id < b.who.id ? -1 : 1));
  const kind = m => ({ dev: m.dev === 'touch' ? 'touch' : 'keys', same: !!m.same }), lane = l => { const T = team(l.who.team), d = T[0]?.who.dev; return T.some(q => q.who.same) && T.every(q => q.who.dev === d) ? d : 'any'; };
  /** man: which of the player's hunters goes. who: whose face that is; the account knows it better than the page. */
  const body = (a, m) => ({ lost: a && a.lost ? 1 : 0, man: a ? a.man : 0, free: (a ? a.man : m.man) >= FREE ? 1 : 0, who: a && a.load ? a.who : Number.isInteger(m.who) && m.who >= 0 && m.who < PEOPLE_COUNT ? m.who : 0 });
  const bye = (l, why) => { put(l, { t: 'bye', why }); l.gone = true; l.close(1000, why); };
  function show(c) { const T = team(c); if (!T.length) return; const h = T[0].who; T.forEach((l, i) => put(l, { t: 'team', code: c, mode: h.mode, side: h.side, you: l.who.id, host: h.id, seek: h.seek ? now() - h.seek : -1, meet: h.meet ? Math.max(0, h.meet - now()) : -1, pub: h.pub ? 1 : 0, home: l.who.home, mates: T.map(q => ({ id: q.who.id, name: q.who.name, who: q.who.who, free: q.who.free, gear: q.who.load.slots.slice(0, 2), ready: q.who.ready })) })); }
  /** Whoever changes something stops the search of the team. */
  function halt(c) { for (const l of team(c)) { l.who.seek = 0; l.who.ready = false; keep(l); } }
  const begin = T => { for (const l of T) { Object.assign(l.who, { ready: true, seek: now(), meet: 0, mode: T[0].who.mode, side: T[0].who.side }); keep(l); } };
  /** Somebody has left strangers who were put together. The others go on; those who came together are a team of their own again. */
  function mend(c) { const T = team(c); if (!T.length) return; if (T.every(l => l.who.home === T[0].who.home)) { for (const l of T) { l.who.team = l.who.home; l.who.pub = 0; } begin(T); c = T[0].who.team; } else if (T[0].who.meet && T.every(l => l.who.ready)) begin(T); show(c); }
  /** Pairs and threes that are not full: those who search at the same time meet in one lobby before the hunt is looked for. */
  function meet() {
    for (;;) {
      const by = new Map(); for (const l of here()) if (l.who.side > 1 && (l.who.seek || l.who.meet)) (by.get(l.who.team) || by.set(l.who.team, []).get(l.who.team)).push(l); const U = [...by.values()].filter(u => u.length < u[0].who.side).sort((a, b) => !!b[0].who.pub - !!a[0].who.pub || b.length - a.length || a[0].who.since - b[0].who.since); let two = null;
      for (const a of U) { const b = U.find(q => q !== a && !q[0].who.pub && q[0].who.mode === a[0].who.mode && q[0].who.side === a[0].who.side && q.length + a.length <= a[0].who.side && lane(q[0]) === lane(a[0])); if (b) { two = [a, b]; break; } } if (!two) return;
      const [a, b] = two, t = now(), old = a[0].who.pub, c = old ? a[0].who.team : code(), till = old ? Math.max(a[0].who.meet, t + JOIN) : t + MEET, last = Math.max(...a.map(l => l.who.since)); a.sort((x, y) => x.who.since - y.who.since); a.forEach(l => { if (!old) l.who.ready = false; }); b.forEach((l, i) => { l.who.ready = false; l.who.since = Math.max(t, last + 1) + i; }); for (const l of [...a, ...b]) { Object.assign(l.who, { team: c, pub: 1, meet: till, seek: 0 }); keep(l); } show(c);
    }
  }
  /** When to look again: the next lobby whose time is up, or search that has waited long enough. */
  function wake() { const t = now(), L = here().map(l => { const w = l.who, a = t - w.seek; return w.meet ? w.meet - t : !w.seek ? 1e9 : a < SOON ? SOON - a : a < ALONE ? ALONE - a : 1e9; }), at = Math.min(1e9, ...L); if (at < 1e8) later(Math.max(500, at + 100)); }
  function counts() { const n = {}; for (const l of here()) if (l.who.seek) { const k = l.who.mode + l.who.side + lane(l); n[k] = (n[k] || 0) + 1; } for (const l of here()) if (l.who.seek) { const k = n[l.who.mode + l.who.side + lane(l)], m = `${k}`; if (l.told !== m) { l.told = m; put(l, { t: 'pool', n: k }); } } else l.told = ''; }
  /** Units become teams, teams become a hunt. In the lanes 'touch' and 'keys' are those who want to meet only the same kind of device. */
  function pool(mode, side, way) {
    const by = new Map(); for (const l of here()) if (l.who.seek && l.who.mode === mode && l.who.side === side && lane(l) === way) (by.get(l.who.team) || by.set(l.who.team, []).get(l.who.team)).push(l); const U = [...by.values()].sort((a, b) => a[0].who.seek - b[0].who.seek), most = FULL[side] / side, T = [];
    for (const u of U) { const t = T.find(q => q.length + u.length <= side); if (t) t.push(...u); else if (T.length < most) T.push([...u]); } return { T, n: T.reduce((a, t) => a + t.length, 0), wait: U.length ? now() - U[0][0].who.seek : 0, most };
  }
  const lost = l => { if (l.who.pub) mend(l.who.team); else { halt(l.who.team); show(l.who.team); } };
  let busy = false;
  async function pair() {
    if (busy) return; busy = true; try {
      for (const l of here()) if (l.who.meet && l.who.meet <= now()) { begin(team(l.who.team)); show(l.who.team); } meet();
      for (const mode of MODES) for (const side of [1, 2, 3]) for (const way of LANES) for (;;) {
        const { T, n, wait } = pool(mode, side, way); if (!n) break; if (!(n >= FULL[side] || T.length > 1 && wait >= SOON || wait >= ALONE)) break; const L = T.flatMap((t, i) => t.map(l => ({ l, team: i }))), c = code() + code(), tokens = L.map(() => hex(16)), back = L.map(({ l }) => l.who.seek); L.forEach(({ l }) => { l.who.seek = 0; }); const kind = mode + side, round = await turn(kind).catch(() => bytes(1)[0]);
        const ok = await open(c, { code: c, mode, side, seed: turned(ROUNDS + bytes(3).reduce((a, b) => a * 256 + b, 0), round), seats: crew(L.map(({ l, team }, i) => ({ token: tokens[i], name: l.who.name, who: l.who.who, man: l.who.man, free: l.who.free, load: l.who.load, team, acct: l.who.acct || 0, card: l.who.card || null })), side) }, middle(L.map(({ l }) => l.near))).catch(() => false);
        if (!ok) { L.forEach(({ l }, i) => { l.who.seek = back[i]; }); break; } await turn(kind, round + 1).catch(() => 0); L.forEach(({ l }, i) => { put(l, { t: 'found', room: c, token: tokens[i] }); l.gone = true; l.close(1000, 'found'); }); for (const t of new Set(L.map(({ l }) => l.who.team))) if (t) show(t);
      } counts();
    } finally { busy = false; wake(); }
  }
  return {
    /** What one player sends is done strictly in order: "ready" waits until the account has been looked up, or it would be lost. */
    here, message(l, d) { if (d === 'ping') { l.beat = now(); return; } const f = () => this.take(l, d); return l.work = (l.work || Promise.resolve()).then(f, f); },
    async take(l, d) {
      if (typeof d !== 'string' || l.gone) return; const t = now(); if (t - (l.from || 0) > 1000) { l.from = t; l.n = 0; } if (++l.n > 30) { bye(l, 'flood'); return; } if (d.length > (d.startsWith('{"t":"voice"') ? 6000 : 800)) return; let m = null; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
      if (!l.who) {
        if (m.t !== 'hi' || l.asked) return; l.asked = true; if (m.v !== VERSION) { bye(l, 'old'); return; } const a = typeof m.key === 'string' && m.key ? await acct(m.key, m.man).catch(() => null) : null; if (l.gone) return;
        l.who = { id: hex(4), name: a ? a.name : cleanName(m.name) || 'Guest', acct: a ? a.id : 0, ...body(a, m), load: fit(a && a.load || m.load, P), card: a && a.record ? cardOf(a.record) : isCard(m.card) ? m.card : null, team: '', home: '', pub: 0, meet: 0, mode: MODES.includes(m.mode) ? m.mode : 'hunt', side: [1, 2, 3].includes(m.side) ? m.side : 1, ready: false, seek: 0, since: t, ...kind(m) };
        const c = typeof m.team === 'string' ? m.team.toUpperCase() : ''; if (c && CODE.test(c)) { const T = team(c); if (!T.length && !m.mine) { bye(l, 'none'); return; } if (T.length >= 3 || T[0]?.who.pub) { bye(l, 'full'); return; } l.who.team = c; if (T.length) { Object.assign(l.who, { mode: T[0].who.mode, side: T[0].who.side, since: Math.max(t, T.at(-1).who.since + 1) }); halt(c); } } else if (c) { bye(l, 'none'); return; } else l.who.team = code(); l.who.home = l.who.team;
        const T = team(l.who.team); if (T.length > Math.max(...T.map(q => q.who.side))) for (const q of T) { q.who.side = T.length; keep(q); } keep(l); show(l.who.team); return;
      }
      const w = l.who, T = team(w.team), host = T[0] === l; switch (m.t) {
        case 'set': if (!host || w.pub) break; halt(w.team); for (const q of T) { if (MODES.includes(m.mode)) q.who.mode = m.mode; if ([1, 2, 3].includes(m.side) && m.side >= T.length) q.who.side = m.side; keep(q); } show(w.team); counts(); break;
        case 'load': { const a = typeof m.key === 'string' && m.key ? await acct(m.key, m.man).catch(() => null) : null; if (l.gone) break; Object.assign(w, body(a, m)); w.load = fit(a && a.load || m.load, P); if (!a && m.name) w.name = cleanName(m.name) || w.name; Object.assign(w, kind(m)); keep(l); show(w.team); break; }
        case 'ready': if (m.on && w.lost) { put(l, { t: 'nobody' }); break; } /* the hunter died in the last hunt, and nobody has been chosen since */ if (!!m.on === w.ready) break; w.ready = !!m.on; if (w.ready) { if (T.every(q => q.who.ready)) begin(T); } else if (!w.pub) halt(w.team); else for (const q of T) { q.who.meet ||= now() + MEET; q.who.seek = 0; keep(q); } keep(l); show(w.team); await pair(); break;
        /** Away from the strangers, together with those one came with. */
        case 'out': { if (!w.pub) break; const c = w.team; for (const q of T) if (q.who.home === w.home) { Object.assign(q.who, { team: w.home, pub: 0, meet: 0, seek: 0, ready: false }); keep(q); } show(w.home); mend(c); await pair(); break; }
        case 'voice': if (m.d && typeof m.d === 'object') for (const q of T) if (q !== l) put(q, { t: 'voice', d: m.d }); break;
      }
    },
    closed(l) { if (l.gone && !l.who) return; const was = l.gone; l.gone = true; if (l.who && !was) { lost(l); return pair(); } },
    async again() { const t = now(); for (const l of here()) if (t - Math.max(l.who.since, beat(l)) > QUIET) { l.gone = true; l.close(1001, 'quiet'); lost(l); } await pair(); },
  };
}
