// What travels between a hunter's browser and the match server. Both sides use this file, so they cannot disagree.
/** Rises whenever page and server would no longer understand each other. */
export const VERSION = 'sohon-34', RATE = 60, SEND = 6 /* steps in one message, 10 messages a second */;
const TAU = Math.PI * 2;
/** Input as it arrives after the journey. The browser plays by these rounded values too, so both get the same result. */
export const round = q => ({ mx: Math.round(q.mx * 100) / 100, mz: Math.round(q.mz * 100) / 100, yaw: Math.round((((q.yaw % TAU) + TAU) % TAU) / TAU * 65535) / 65535 * TAU, pitch: Math.round(q.pitch * 10000) / 10000, b: q.b & 65535 });
/** from: the number of the first step. seen: the step of the server that the picture showed, to a 32nd. */
export function pack(from, seen, list) {
  const v = new DataView(new ArrayBuffer(10 + list.length * 8)); v.setUint8(0, 1); v.setUint32(1, from, true); v.setUint32(5, Math.max(0, Math.round(seen * 32)), true); v.setUint8(9, list.length);
  list.forEach((q, i) => { const p = 10 + i * 8; v.setUint16(p, q.b, true); v.setInt8(p + 2, Math.round(q.mx * 100)); v.setInt8(p + 3, Math.round(q.mz * 100)); v.setUint16(p + 4, Math.round(q.yaw / TAU * 65535), true); v.setInt16(p + 6, Math.round(q.pitch * 10000), true); }); return v.buffer;
}
export function unpack(buf) {
  if (!(buf instanceof ArrayBuffer) || buf.byteLength < 10) return null; const v = new DataView(buf), n = v.getUint8(9); if (v.getUint8(0) !== 1 || n < 1 || n > 60 || buf.byteLength !== 10 + n * 8) return null;
  const list = []; for (let i = 0; i < n; i++) { const p = 10 + i * 8, c = k => Math.max(-1, Math.min(1, v.getInt8(k) / 100)); list.push({ b: v.getUint16(p, true), mx: c(p + 2), mz: c(p + 3), yaw: v.getUint16(p + 4, true) / 65535 * TAU, pitch: Math.max(-1.5, Math.min(1.5, v.getInt16(p + 6, true) / 10000)) }); } return { from: v.getUint32(1, true), seen: v.getUint32(5, true) / 32, list };
}
const r2 = v => Math.round(v * 100) / 100, r4 = v => Math.round(v * 10000) / 10000;
/** Everything that a hunter's own next step depends on, in this order. */
const OWN = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'low', 'ground', 'alive', 'sta', 'spent', 'rest', 'calm', 'slot', 'next', 'act', 'at', 'stage', 'stop', 'struck', 'aim', 'was', 'aid', 'knives', 'trap', 'traps', 'bomb', 'bombs', 'walked', 'sprint', 'bleed', 'burn', 'venom', 'caught', 'sight', 'bounty', 'reveal', 'leave', 'held', 'away', 'down', 'rung', 'swing', 'kills', 'heads', 'men', 'bots', 'assists', 'clues', 'demons', 'banished', 'raised', 'fired', 'hits', 'hurt', 'coins', 'char', 'ash'];
const BUG = ['k', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'yaw', 'pitch', 'home', 'hp', 'low', 'out', 'arm', 'was'];
/** A beetle, as others see it. */
export const showBug = m => [m.i, m.bug.k, r2(m.bug.x), r2(m.bug.y), r2(m.bug.z), r2(m.bug.yaw), r2(m.bug.pitch)];
export const readBug = a => ({ i: a[0], k: a[1], x: a[2], y: a[3], z: a[4], yaw: a[5], pitch: a[6] });
export function freeze(m, yard) { return [OWN.map(k => { const v = m[k]; return typeof v === 'number' ? r4(v) : typeof v === 'boolean' ? +v : v ?? 0; }), m.bars.map(r2), m.caps, m.slots.filter(k => m.guns[k]).map(k => [m.guns[k].mag, m.guns[k].spare]), m.vault ? { ...m.vault } : 0, m.ladder ? yard.ladders.indexOf(m.ladder) : -1, m.on ? (m.on.o ? { k: 'raise', i: m.on.o.i } : { k: m.on.k, id: m.on.id }) : 0, m.slots.map(k => [k, (m.tune[k] || {}).ammo || '']), m.bug ? BUG.map(k => (typeof m.bug[k] === 'number' ? r4(m.bug[k]) : m.bug[k])) : 0]; }
const YES = new Set(['spent', 'ground', 'alive', 'sprint', 'held', 'away', 'down']);
export function thaw(m, a, S, yard) { OWN.forEach((k, i) => { m[k] = YES.has(k) ? !!a[0][i] : a[0][i]; }); if (!m.act) m.act = ''; m.bug = a[8] ? Object.fromEntries(BUG.map((k, i) => [k, a[8][i]])) : null; m.bars = [...a[1]]; m.caps = [...a[2]]; (a[7] || []).forEach(([gun, ammo], i) => { if (S.gear && (m.slots[i] !== gun || ((m.tune[gun] || {}).ammo || '') !== ammo)) S.gear(m, i, { gun, ammo, mag: 0, spare: 0 }); }); m.hp = m.bars.reduce((x, y) => x + y, 0); m.max = m.caps.reduce((x, y) => x + y, 0); m.slots.filter(k => m.guns[k]).forEach((k, i) => { m.guns[k].mag = a[3][i][0]; m.guns[k].spare = a[3][i][1]; }); m.vault = a[4] ? { ...a[4] } : null; m.ladder = a[5] >= 0 ? yard.ladders[a[5]] : null; const o = a[6]; m.on = !o ? null : o.k === 'raise' ? { k: 'raise', o: S.men[o.i] } : o.k === 'clue' ? S.clues[o.id] : o.k === 'body' ? S.finds.find(f => f.id === o.id) || o : { k: o.k }; }

const ACTS = ['', 'draw', 'stow', 'shot', 'cycle', 'load', 'aid', 'bind', 'douse', 'lay', 'clue', 'rite', 'raise', 'slash', 'chop', 'butt', 'toss', 'hurl', 'poise', 'loot', 'claim', 'quench'];
/** Another hunter, as far as one can see them. */
export const showMan = m => [m.i, r2(m.x), r2(m.y), r2(m.z), r2(m.yaw), r2(m.pitch), r2(m.low), m.slot, (m.alive ? 1 : 0) | (m.sprint ? 2 : 0) | (m.down ? 4 : 0) | (m.ladder ? 8 : 0) | (m.vault ? 16 : 0) | (m.burn > 0 ? 32 : 0) | (m.bounty ? 64 : 0) | (m.away ? 128 : 0) | (m.ground ? 256 : 0) | (m.bleed ? 512 : 0) | (m.venom > 0 ? 1024 : 0) | (m.ash ? 2048 : 0), ACTS.indexOf(m.act), r2(m.at), r2(m.aim), Math.round(m.hp), r2(m.sight), ...(m.act === 'hurl' ? [m.bomb] : m.act === 'lay' ? [m.trap] : [])];
export const readMan = a => ({ i: a[0], x: a[1], y: a[2], z: a[3], yaw: a[4], pitch: a[5], low: a[6], slot: a[7], alive: !!(a[8] & 1), sprint: !!(a[8] & 2), down: !!(a[8] & 4), ladder: !!(a[8] & 8), vault: !!(a[8] & 16), burn: a[8] & 32 ? 1 : 0, bounty: a[8] & 64 ? 1 : 0, away: !!(a[8] & 128), ground: !!(a[8] & 256), bleed: a[8] & 512 ? 1 : 0, venom: a[8] & 1024 ? 1 : 0, ash: a[8] & 2048 ? 1 : 0, act: ACTS[a[9]] || '', at: a[10], aim: a[11], hp: a[12], sight: a[13], bomb: ACTS[a[9]] === 'hurl' ? a[14] || '' : '', trap: ACTS[a[9]] === 'lay' ? a[14] || '' : '' });
const ST = ['idle', 'roam', 'seek', 'chase', 'swing', 'hit', 'gone', 'ablaze'], KIND = ['villager', 'cutter', 'torch', 'hound', 'pyre', 'swarm', 'iron', 'drowned'];
/** One of the dead. */
export const showDead = o => { const a = [o.id, KIND.indexOf(o.kind), ST.indexOf(o.st), r2(o.x), r2(o.y), r2(o.z), r2(o.yaw), r2(o.sp), r2(o.kneel), r2(o.up), (o.burn > 0 ? 1 : 0) + (o.torn || 0) * 2, o.t | 0]; if (o.st === 'hit') a.push(o.stun, r2(o.px || 0), r2(o.pz || 0)); if (o.st === 'gone' && o.fall) a.push(r2(o.fall.x || 0), r2(o.fall.z || 0), o.fall.k || 0, r2(o.fall.y || 0), r2(o.fall.n ?? 1), r2(o.fall.h ?? 1.2)); return a; };
export const readDead = a => { const st = ST[a[2]], o = { id: a[0], kind: KIND[a[1]], st, x: a[3], y: a[4], z: a[5], yaw: a[6], sp: a[7], kneel: a[8], up: a[9], burn: a[10] & 1, torn: a[10] >> 1, t: a[11] }; if (st === 'hit') { o.stun = a[12]; o.px = a[13]; o.pz = a[14]; } if (st === 'gone' && a.length > 12) o.fall = { x: a[12], z: a[13], k: a[14], y: a[15], n: a[16], h: a[17] }; return o; };
export const showDemon = o => [o.st, r2(o.t), r2(o.x), r2(o.y), r2(o.z), r2(o.yaw), r2(o.sp), o.burn > 0 ? 1 : 0, o.rage > 0 ? 1 : 0, Math.round(o.hp)];
export const readDemon = a => ({ st: a[0], t: a[1], x: a[2], y: a[3], z: a[4], yaw: a[5], sp: a[6], burn: a[7], rage: a[8], hp: a[9] });
/** The false bodies of Riri Yaka. */
export const showCopy = o => [o.id, o.st, r2(o.t), r2(o.x), r2(o.y), r2(o.z), r2(o.yaw), r2(o.sp)];
export const readCopy = a => ({ id: a[0], st: a[1], t: a[2], x: a[3], y: a[4], z: a[5], yaw: a[6], sp: a[7] });
export const slim = o => { const r = {}; for (const k in o) { const v = o[k]; if (v !== undefined && v !== '') r[k] = typeof v === 'number' ? r2(v) : v; } return r; };
/** Makes sure that what somebody wants to carry exists and may be carried. P: data/shop.json. */
export function fit(l, P) {
  const g = [0, 1, 2].map(k => { const q = l && Array.isArray(l.slots) && l.slots[k]; return typeof q === 'string' && Object.hasOwn(P.guns, q) && P.guns[q].slot === k ? q : ['rifle', 'revolver', 'knife'][k]; }), n = (v, m) => Math.max(0, Math.min(m, Math.floor(Number(v) || 0))), t = l && typeof l.trap === 'string' && Object.hasOwn(P.traps, l.trap) ? l.trap : '', b = l && typeof l.bomb === 'string' && Object.hasOwn(P.bombs, l.bomb) ? l.bomb : '';
  return { slots: g, ammo: g.slice(0, 2).map((k, i) => { const a = l && Array.isArray(l.ammo) && l.ammo[i]; return typeof a === 'string' && Object.hasOwn(P.ammo[k] || {}, a) ? a : ''; }), aid: n(l && l.aid, P.aid.most), trap: t, traps: t ? n(l.traps, P.traps[t].most) : 0, bomb: b, bombs: b ? n(l.bombs, P.bombs[b].most) : 0 };
}
