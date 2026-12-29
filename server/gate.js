// Before a hunt: teams that meet by a code, and the search that puts teams together. One line for each open lobby.
// Everything about a line is kept with the line itself (l.who), so the server can sleep in between and forgets nothing.
import { cleanName, cardOf, isCard } from '../js/name.js';
import { fit, VERSION } from '../js/rules/wire.js';
import { PEOPLE_COUNT } from '../js/rules/shop.js';
import { crew } from '../js/rules/bot.js';
const LETTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = /^[2-9A-HJ-NP-Z]{5}$/;
export const FULL = { 1: 6, 2: 6, 3: 12 } /* hunters in one hunt: six alone, three pairs, or four teams of three */, SOON = 20e3 /* with others there, but not full */, ALONE = 30e3 /* nobody came: bots take the empty places */, QUIET = 65e3;
export const MODES = ['hunt', 'clash'], LANES = ['any', 'touch', 'keys'];

/** open(code, spec) makes the room and answers true. acct(key) gives { id, name, load(who) } or null. later(ms) calls again(). */
export function hostGate({ now, bytes, P, lines, open, acct = async () => null, later = () => {}, beat = l => l.beat || 0 }) {
  const hex = n => Array.from(bytes(n), b => b.toString(16).padStart(2, '0')).join(''), code = () => Array.from(bytes(5), b => LETTERS[b & 31]).join(''), here = () => lines().filter(l => l.who && !l.gone), put = (l, m) => { try { l.send(JSON.stringify(m)); } catch { l.gone = true; } }, keep = l => l.keep && l.keep(l.who), team = c => here().filter(l => l.who.team === c).sort((a, b) => a.who.since - b.who.since || (a.who.id < b.who.id ? -1 : 1));
  const kind = m => ({ dev: m.dev === 'touch' ? 'touch' : 'keys', same: !!m.same }), lane = l => { const T = team(l.who.team), d = T[0]?.who.dev; return T.some(q => q.who.same) && T.every(q => q.who.dev === d) ? d : 'any'; };
  const bye = (l, why) => { put(l, { t: 'bye', why }); l.gone = true; l.close(1000, why); };
  function show(c) { const T = team(c); if (!T.length) return; const h = T[0].who; T.forEach((l, i) => put(l, { t: 'team', code: c, mode: h.mode, side: h.side, you: l.who.id, host: h.id, seek: h.seek ? now() - h.seek : -1, mates: T.map(q => ({ id: q.who.id, name: q.who.name, who: q.who.who, gear: q.who.load.slots.slice(0, 2), ready: q.who.ready })) })); }
  /** Whoever changes something stops the search of the team. */
  function halt(c) { for (const l of team(c)) { l.who.seek = 0; l.who.ready = false; keep(l); } }
  function counts() { const n = {}; for (const l of here()) if (l.who.seek) { const k = l.who.mode + l.who.side + lane(l); n[k] = (n[k] || 0) + 1; } for (const l of here()) if (l.who.seek) { const k = n[l.who.mode + l.who.side + lane(l)], m = `${k}`; if (l.told !== m) { l.told = m; put(l, { t: 'pool', n: k }); } } else l.told = ''; }
  /** Units become teams, teams become a hunt. In the lanes 'touch' and 'keys' are those who want to meet only the same kind of device. */
  function pool(mode, side, way) {
    const by = new Map(); for (const l of here()) if (l.who.seek && l.who.mode === mode && l.who.side === side && lane(l) === way) (by.get(l.who.team) || by.set(l.who.team, []).get(l.who.team)).push(l); const U = [...by.values()].sort((a, b) => a[0].who.seek - b[0].who.seek), most = FULL[side] / side, T = [];
    for (const u of U) { const t = T.find(q => q.length + u.length <= side); if (t) t.push(...u); else if (T.length < most) T.push([...u]); } return { T, n: T.reduce((a, t) => a + t.length, 0), wait: U.length ? now() - U[0][0].who.seek : 0, most };
  }
  let busy = false;
  async function pair() {
    if (busy) return; busy = true; try {
      for (const mode of MODES) for (const side of [1, 2, 3]) for (const way of LANES) for (;;) {
        const { T, n, wait } = pool(mode, side, way); if (!n) break; if (!(n >= FULL[side] || T.length > 1 && wait >= SOON || wait >= ALONE)) break; const L = T.flatMap((t, i) => t.map(l => ({ l, team: i }))), c = code() + code(), tokens = L.map(() => hex(16)), back = L.map(({ l }) => l.who.seek); L.forEach(({ l }) => { l.who.seek = 0; });
        const ok = await open(c, { code: c, mode, side, seed: 1 + (bytes(3).reduce((a, b) => a * 256 + b, 0)), seats: crew(L.map(({ l, team }, i) => ({ token: tokens[i], name: l.who.name, who: l.who.who, load: l.who.load, team, acct: l.who.acct || 0, card: l.who.card || null })), side) }).catch(() => false);
        if (!ok) { L.forEach(({ l }, i) => { l.who.seek = back[i]; }); break; } L.forEach(({ l }, i) => { put(l, { t: 'found', room: c, token: tokens[i] }); l.gone = true; l.close(1000, 'found'); }); for (const t of new Set(L.map(({ l }) => l.who.team))) if (t) show(t);
      } counts(); const W = here().filter(l => l.who.seek); if (W.length) { const t = now(), at = Math.min(...W.map(l => { const a = t - l.who.seek; return a < SOON ? SOON - a : a < ALONE ? ALONE - a : 1e9; })); if (at < 1e8) later(Math.max(500, at + 100)); }
    } finally { busy = false; }
  }
  return {
    here, async message(l, d) {
      if (d === 'ping') { l.beat = now(); return; } if (typeof d !== 'string' || l.gone) return; const t = now(); if (t - (l.from || 0) > 1000) { l.from = t; l.n = 0; } if (++l.n > 30) { bye(l, 'flood'); return; } if (d.length > (d.startsWith('{"t":"voice"') ? 6000 : 800)) return; let m = null; try { m = JSON.parse(d); } catch { return; } if (!m || typeof m !== 'object') return;
      if (!l.who) {
        if (m.t !== 'hi' || l.asked) return; l.asked = true; if (m.v !== VERSION) { bye(l, 'old'); return; } const a = typeof m.key === 'string' && m.key ? await acct(m.key, m.who).catch(() => null) : null; if (l.gone) return; const who = Number.isInteger(m.who) && m.who >= 0 && m.who < PEOPLE_COUNT ? m.who : 0;
        l.who = { id: hex(4), name: a ? a.name : cleanName(m.name) || 'Guest', acct: a ? a.id : 0, who, load: fit(a && a.load || m.load, P), card: a && a.record ? cardOf(a.record) : isCard(m.card) ? m.card : null, team: '', mode: MODES.includes(m.mode) ? m.mode : 'hunt', side: [1, 2, 3].includes(m.side) ? m.side : 1, ready: false, seek: 0, since: t, ...kind(m) };
        const c = typeof m.team === 'string' ? m.team.toUpperCase() : ''; if (c && CODE.test(c)) { const T = team(c); if (!T.length && !m.mine) { bye(l, 'none'); return; } if (T.length >= 3) { bye(l, 'full'); return; } l.who.team = c; if (T.length) { Object.assign(l.who, { mode: T[0].who.mode, side: T[0].who.side, since: Math.max(t, T.at(-1).who.since + 1) }); halt(c); } } else if (c) { bye(l, 'none'); return; } else l.who.team = code();
        const T = team(l.who.team); if (T.length > Math.max(...T.map(q => q.who.side))) for (const q of T) { q.who.side = T.length; keep(q); } keep(l); show(l.who.team); return;
      }
      const w = l.who, T = team(w.team), host = T[0] === l; switch (m.t) {
        case 'set': if (!host) break; halt(w.team); for (const q of T) { if (MODES.includes(m.mode)) q.who.mode = m.mode; if ([1, 2, 3].includes(m.side) && m.side >= T.length) q.who.side = m.side; keep(q); } show(w.team); counts(); break;
        case 'load': { const a = typeof m.key === 'string' && m.key ? await acct(m.key, m.who).catch(() => null) : null; if (l.gone) break; if (Number.isInteger(m.who) && m.who >= 0 && m.who < PEOPLE_COUNT) w.who = m.who; w.load = fit(a && a.load || m.load, P); if (!a && m.name) w.name = cleanName(m.name) || w.name; Object.assign(w, kind(m)); keep(l); show(w.team); break; }
        case 'ready': w.ready = !!m.on; if (!w.ready) halt(w.team); else if (T.every(q => q.who.ready)) for (const q of T) { q.who.seek = now(); q.who.mode = T[0].who.mode; q.who.side = T[0].who.side; keep(q); } keep(l); show(w.team); await pair(); if (here().filter(q => q.who.seek).length === 1 && T.length > 1) later(ALONE + 100); break;
        case 'voice': if (m.d && typeof m.d === 'object') for (const q of T) if (q !== l) put(q, { t: 'voice', d: m.d }); break;
      }
    },
    closed(l) { if (l.gone && !l.who) return; const was = l.gone; l.gone = true; if (l.who && !was) { halt(l.who.team); show(l.who.team); counts(); } },
    async again() { const t = now(); for (const l of here()) if (t - Math.max(l.who.since, beat(l)) > QUIET) { l.gone = true; l.close(1001, 'quiet'); halt(l.who.team); show(l.who.team); } await pair(); },
  };
}
