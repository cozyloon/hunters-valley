// Who is playing. A guest lives only in this browser. After signing in, the server keeps the name and the record too.
import { SERVER } from './config.js';
import { cleanName, guestName, blank, addTo } from './name.js';
import * as shop from './rules/shop.js';

const K = 'sohon.player', fresh = () => ({ name: guestName(), key: '', tag: '', given: '', synced: false, record: blank(), waiting: [], deeds: [], batch: null, entered: false }), load = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } }, store = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: lost when it is closed */ } };
export const player = fresh(); Object.assign(player, load(K, {})); player.record = { ...blank(), ...player.record };
const keep = () => store(K, player), id16 = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''); keep();
async function ask(what, m) { const r = await fetch(`${SERVER}/api/${what}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m), signal: AbortSignal.timeout?.(12000) }); if (!r.ok) throw new Error('server'); return r.json(); }
const take = r => { if (r.name) player.name = r.name; player.record = { ...blank(), ...r.record }; for (const h of player.waiting) player.record = addTo(player.record, h); keep(); };
/** Anything that comes back as "gone" means this browser was signed out from somewhere else. */
const gone = r => { if (r.why !== 'gone') return false; part(); return true; };

// The purse: hunters, guns and money. A guest's stays in this browser. For those who are signed in the server has it, and this is a copy that runs ahead.
const PK = 'sohon.purse', GUEST = 'sohon.guest', LEFT = 'sohon.left'; export const P = await (await fetch('data/shop.json')).json(); const had = load(PK, null);
export const purse = had ? shop.tidy(had, P, player.record) : shop.open(P); export const keepPurse = () => store(PK, purse); keepPurse(); /* so that loading the page again does not bring another free hunter */ const swap = s => { for (const k in purse) delete purse[k]; Object.assign(purse, shop.tidy(s, P, player.record)); keepPurse(); };
/** Told whenever the server has changed the purse. */ let told = () => {}; export const onPurse = f => { told = f; };
/** Everything the player does with money goes through here: hire, choose, equip, fill, bandage, snare, stash, and the saved sets. */
export function spend(...d) { if (!shop.deed(purse, P, d)) return false; keepPurse(); if (player.key && player.synced !== false || starting) { const q = player.deeds, l = q[q.length - 1]; if (d[0] === 'choose' && l && l[0] === 'choose') q.pop(); q.push(d); keep(); } soon(); return true; }
let timer = 0; const soon = () => { if (!player.key) return; clearTimeout(timer); timer = setTimeout(() => sync().catch(() => {}), 1500); };
/** Sends what was done, takes back what the account has, and does again whatever has not been sent yet. */
let starting = false, going = null; export const sync = () => going ||= (async () => {
  const key = player.key; while (key && player.key === key) {
    const first = !player.synced; if (first) { player.deeds = []; player.batch = null; starting = true; } else if (!player.batch && player.deeds.length) player.batch = { id: id16(), list: player.deeds.splice(0, 30) }; const b = player.batch; keep(); let r; try { r = await ask('purse', { key, start: first ? purse : null, deeds: b ? b.list : [], batch: b ? b.id : '' }); } finally { starting = false; }
    if (player.key !== key || gone(r)) return; if (!r.purse) throw new Error('no'); if (first) { player.synced = true; if (r.used) store(GUEST, null); else if (load(GUEST, null) === null) store(GUEST, purse); } player.batch = null; const s = r.purse; for (const d of player.deeds) d[0] === 'hunt' ? shop.settle(s, P, d[1].m, d[1].out, d[1].who) : shop.deed(s, P, d); swap(s); keep(); told(); if (!player.deeds.length) return;
  }
})().finally(() => { going = null; });
/** A hunt played here is over: what it paid. */
export function settle(m, out) { const who = purse.who, w = shop.settle(purse, P, m, out); keepPurse(); if (player.key && player.synced) { player.deeds.push(['hunt', { id: id16(), out: !!out, who, m: { kills: m.kills, heads: m.heads, clues: m.clues, demons: m.demons, banished: m.banished, bounty: m.bounty, aid: m.aid, trap: m.trap, traps: m.traps, bomb: m.bomb, bombs: m.bombs } }]); keep(); soon(); } return w; }
/** A hunt online is over: the server has already written it down. */
export function settled(r) { if (r.purse) { const s = r.purse; for (const d of [...(player.batch ? player.batch.list : []), ...player.deeds]) d[0] === 'hunt' ? shop.settle(s, P, d[1].m, d[1].out, d[1].who) : shop.deed(s, P, d); swap(s); } if (r.record) take({ record: r.record }); told(); }

/** Leaving an account. What the server has not heard yet waits in this browser until the same account is back; the guest finds their own things again. */
function part(entered = false) { if (player.tag && (player.waiting.length || player.deeds.length || player.batch)) store(LEFT, { ...load(LEFT, {}), [player.tag]: { waiting: player.waiting, deeds: player.deeds, batch: player.batch } }); clearTimeout(timer); for (const k in player) delete player[k]; Object.assign(player, fresh(), { entered }); keep(); swap(load(GUEST, null) || shop.open(P)); store(GUEST, null); told(); }
export const asGuest = () => { player.entered = true; keep(); };
/** The guest's record goes along, and is added to what the account already has. given: the name Google knows. */
export async function signIn(token, given = '') {
  const r = await ask('signin', { token, name: player.name, record: player.record }); if (!r.key) throw new Error(r.why || 'no'); Object.assign(player, { key: r.key, tag: r.tag || '', given, entered: true, waiting: [], deeds: [], batch: null, synced: false }); const L = load(LEFT, {}), l = L[player.tag]; take(r);
  if (l) { player.waiting = l.waiting || []; keep(); } await sync().catch(() => {}); if (l) { player.batch = l.batch || null; player.deeds = [...(l.deeds || []), ...player.deeds]; delete L[player.tag]; store(LEFT, Object.keys(L).length ? L : null); keep(); await Promise.all([send().catch(() => {}), sync().catch(() => {})]); } return r;
}
/** Everything is sent first, so that nothing is lost between signing out and signing in again. */
export async function signOut() { const key = player.key; clearTimeout(timer); await Promise.all([send().catch(() => {}), sync().catch(() => {})]); await ask('signout', { key }).catch(() => {}); if (player.key === key) part(); }
export async function forget() { if (player.key) { const r = await ask('forget', { key: player.key }); if (!r.ok && r.why !== 'gone') throw new Error('no'); player.waiting = []; player.deeds = []; player.batch = null; } store(GUEST, null); part(); swap(shop.open(P)); }
export async function rename(s) { const n = cleanName(s); if (!n) return false; if (player.key) { const r = await ask('name', { key: player.key, name: n }); if (gone(r)) return false; if (!r.ok) throw new Error('no'); } player.name = n; keep(); return true; }
/** A hunt is over. It is counted here at once, and sent when the server can be reached. */
export function hunted(h) { player.record = addTo(player.record, h); if (player.key) { player.waiting.push({ ...h, id: id16() }); if (player.waiting.length > 50) player.waiting.shift(); } keep(); send().catch(() => {}); }
let busy = null; const send = () => busy ||= (async () => { const key = player.key; while (key && player.key === key && player.waiting.length) { const h = player.waiting[0], r = await ask('hunt', { key, hunt: h }); if (player.key !== key || gone(r)) return; player.waiting = player.waiting.filter(w => w.id !== h.id); if (r.record) take(r); else keep(); } })().finally(() => { busy = null; });
/** When the page opens: what other devices have done meanwhile. Guests ask nothing. */
export async function refresh() { if (!player.key) return; await Promise.all([send().catch(() => {}), sync().catch(() => {})]); const key = player.key; if (!key) return; const r = await ask('me', { key }); if (player.key === key && !gone(r) && r.record) { if (r.tag) player.tag = r.tag; take(r); } }
