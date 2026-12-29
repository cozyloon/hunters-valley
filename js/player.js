// Who is playing. A guest lives only in this browser. After signing in, the server keeps the name and the record too.
import { SERVER } from './config.js';
import { cleanName, guestName, blank, addTo } from './name.js';
import * as shop from './rules/shop.js';

const K = 'sohon.player', fresh = () => ({ name: guestName(), key: '', record: blank(), waiting: [], entered: false });
export const player = fresh(); try { Object.assign(player, JSON.parse(localStorage.getItem(K) || '{}')); } catch { /* private window */ } player.record = { ...blank(), ...player.record };
const keep = () => { try { localStorage.setItem(K, JSON.stringify(player)); } catch { /* private window: lost when it is closed */ } }; keep();
async function ask(what, m) { const r = await fetch(`${SERVER}/api/${what}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(m), signal: AbortSignal.timeout?.(12000) }); if (!r.ok) throw new Error('server'); return r.json(); }
const take = r => { player.name = r.name; player.record = { ...blank(), ...r.record }; for (const h of player.waiting) player.record = addTo(player.record, h); keep(); };
/** Anything that comes back as "gone" means this browser was signed out from somewhere else. */
const gone = r => { if (r.why !== 'gone') return false; reset(); return true; };
function reset(entered = false) { Object.assign(player, fresh(), { entered }); keep(); }

// the purse: hunters, guns and money. For now it stays in this browser, for guests and for those who are signed in
const PK = 'sohon.purse'; export const P = await (await fetch('data/shop.json')).json(); let had = null; try { had = JSON.parse(localStorage.getItem(PK) || 'null'); } catch { /* private window */ }
export const purse = had ? shop.tidy(had, P) : shop.open(P); export const keepPurse = () => { try { localStorage.setItem(PK, JSON.stringify(purse)); } catch { /* as above */ } };
export const asGuest = () => { player.entered = true; keep(); };
/** The guest's record goes along, and is added to what the account already has. */
export async function signIn(token) { const r = await ask('signin', { token, name: player.name, record: player.record }); if (!r.key) throw new Error(r.why || 'no'); player.key = r.key; player.entered = true; player.waiting = []; take(r); return r; }
export async function signOut() { const key = player.key; await send().catch(() => {}); await ask('signout', { key }).catch(() => {}); reset(); }
export async function forget() { if (player.key) { const r = await ask('forget', { key: player.key }); if (!r.ok && r.why !== 'gone') throw new Error('no'); } reset(); Object.assign(purse, shop.open(P)); keepPurse(); }
export async function rename(s) { const n = cleanName(s); if (!n) return false; if (player.key) { const r = await ask('name', { key: player.key, name: n }); if (gone(r)) return false; if (!r.ok) throw new Error('no'); } player.name = n; keep(); return true; }
/** A hunt is over. It is counted here at once, and sent when the server can be reached. */
export function hunted(h) { player.record = addTo(player.record, h); if (player.key) { player.waiting.push({ ...h, id: Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('') }); if (player.waiting.length > 50) player.waiting.shift(); } keep(); send().catch(() => {}); }
let busy = null; const send = () => busy ||= (async () => { const key = player.key; while (key && player.key === key && player.waiting.length) { const h = player.waiting[0], r = await ask('hunt', { key, hunt: h }); if (player.key !== key || gone(r)) return; player.waiting = player.waiting.filter(w => w.id !== h.id); if (r.record) take(r); else keep(); } })().finally(() => { busy = null; });
/** When the page opens: what other devices have done meanwhile. Guests ask nothing. */
export async function refresh() { if (!player.key) return; await send().catch(() => {}); const key = player.key; if (!key) return; const r = await ask('me', { key }); if (player.key === key && !gone(r) && r.record) take(r); }
