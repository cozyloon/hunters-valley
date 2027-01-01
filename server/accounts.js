// Accounts: a name and a record of hunts for everybody who has signed in with Google. Guests are never stored.
import * as shop from '../js/rules/shop.js';
import { cleanName, isGuestName, blank, addTo } from '../js/name.js';

export const PATHS = ['signin', 'signout', 'name', 'hunt', 'me', 'forget', 'purse'].map(p => '/api/' + p);
const DEVICES = 10, BURST = 20, EACH = 90e3, hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''), KEY = /^[0-9a-f]{48}$/;
const mark = async key => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sohon dadayama key ' + key))); // only this is stored, so a copy of the table lets nobody in

/** sql: exec(query, ...values).toArray(), as in a Durable Object. bytes: random bytes. */
export function makeAccounts({ sql, now, bytes, P }) {
  const all = (q, ...v) => sql.exec(q, ...v).toArray(), run = (q, ...v) => { sql.exec(q, ...v); };
  run('CREATE TABLE IF NOT EXISTS hunter (id INTEGER PRIMARY KEY AUTOINCREMENT, google TEXT UNIQUE NOT NULL, name TEXT NOT NULL, record TEXT NOT NULL, last TEXT NOT NULL, made INTEGER NOT NULL)');
  run('CREATE TABLE IF NOT EXISTS device (mark TEXT PRIMARY KEY, hunter INTEGER NOT NULL, used INTEGER NOT NULL)'); run('CREATE INDEX IF NOT EXISTS device_hunter ON device (hunter, used)');
  try { all('SELECT purse FROM hunter LIMIT 1'); } catch { run("ALTER TABLE hunter ADD COLUMN purse TEXT NOT NULL DEFAULT ''"); } // accounts from before money was kept here
  try { all('SELECT alone FROM hunter LIMIT 1'); } catch { run("ALTER TABLE hunter ADD COLUMN alone TEXT NOT NULL DEFAULT ''"); }
  /** Hunts played alone are only reported by the browser. So many at once, and then one more for every minute and a half: nobody plays faster than that. */
  function fair(h, k) { const o = h.alone ? JSON.parse(h.alone) : {}, t = now(), [n, at] = o[k] || [BURST, t], have = Math.min(BURST, n + (t - at) / EACH), ok = have >= 1; o[k] = [+(ok ? have - 1 : have).toFixed(3), t]; h.alone = JSON.stringify(o); run('UPDATE hunter SET alone = ? WHERE id = ?', h.alone, h.id); return ok; }
  const has = h => { if (!h.purse) return null; const o = JSON.parse(h.purse), s = shop.tidy(o, P, JSON.parse(h.record)); if (!Number.isInteger(o.seed) || o.xp === undefined) save(h, s); return s; } /* a purse from before the free hunters came by chance: who came is written down at once. The same for one from before there were levels: the record is turned into experience, once */, save = (h, s) => { h.purse = JSON.stringify(s); run('UPDATE hunter SET purse = ? WHERE id = ?', h.purse, h.id); }, MOST = 20000, WISE = 10000, KEEP = 160; // what a guest may bring along, and how many hunts and purchases are remembered so that none counts twice
  const out = h => ({ name: h.name, record: JSON.parse(h.record) });
  async function who(key) { if (typeof key !== 'string' || !KEY.test(key)) return null; const m = await mark(key); return all('SELECT hunter.*, device.mark AS mark FROM device JOIN hunter ON hunter.id = device.hunter WHERE device.mark = ?', m)[0] || null; }
  /** A hunt alone happens in the browser, so what it says is held to what one hunt can bring. */
  function pay(h, s, r) { if (!r || typeof r.id !== 'string' || !/^[0-9a-f]{16}$/.test(r.id)) return; const last = JSON.parse(h.last), k = 'p' + r.id; if (last.includes(k) || !fair(h, 'p')) return; const n = (v, m) => Math.max(0, Math.min(m, Math.floor(Number(v) || 0))), m = r.m || {}; shop.settle(s, P, { kills: n(m.kills, 150), heads: n(m.heads, 150), clues: n(m.clues, 6), demons: n(m.demons, 1), banished: n(m.banished, 1), bounty: n(m.bounty, 2), aid: n(m.aid, 3), trap: m.trap, traps: n(m.traps, 3), bomb: m.bomb, bombs: n(m.bombs, 4) }, !!r.out, n(r.who, shop.FREE + shop.FREES - 1)); last.push(k); h.last = JSON.stringify(last.slice(-KEEP)); run('UPDATE hunter SET last = ? WHERE id = ?', h.last, h.id); }
  return {
    /** google: the fingerprint of an account whose token has been checked. */
    async signin(google, name, record) {
      const key = hex(bytes(24)), m = await mark(key), n = cleanName(name) || 'Guest', t = now(); let h = all('SELECT * FROM hunter WHERE google = ?', google)[0]; const back = !!h;
      if (!h) { run('INSERT INTO hunter (google, name, record, last, made) VALUES (?, ?, ?, ?, ?)', google, n, JSON.stringify(addTo(blank(), record, 1e5)), '[]', t); } else { run('UPDATE hunter SET name = ?, record = ? WHERE id = ?', isGuestName(h.name) && !isGuestName(n) ? n : h.name, JSON.stringify(addTo(JSON.parse(h.record), record, 1e5)), h.id); } h = all('SELECT * FROM hunter WHERE google = ?', google)[0];
      run('INSERT INTO device (mark, hunter, used) VALUES (?, ?, ?)', m, h.id, t); run('DELETE FROM device WHERE hunter = ? AND mark NOT IN (SELECT mark FROM device WHERE hunter = ? ORDER BY used DESC, rowid DESC LIMIT ?)', h.id, h.id, DEVICES); return { key, back, tag: (await mark('tag ' + google)).slice(0, 12), ...out(h) };
    },
    async signout(key) { const h = await who(key); if (h) run('DELETE FROM device WHERE mark = ?', h.mark); return { ok: true }; },
    async me(key) { const h = await who(key); if (!h) return { why: 'gone' }; run('UPDATE device SET used = ? WHERE mark = ?', now(), h.mark); return { tag: (await mark('tag ' + h.google)).slice(0, 12), ...out(h) }; },
    /** Money, hunters and guns. start: what this browser had, used only once. deeds: what the player did since, in order. */
    async purse(key, start, deeds, batch) {
      const h = await who(key); if (!h) return { why: 'gone' }; let s = has(h); const last = JSON.parse(h.last), b = typeof batch === 'string' && /^[0-9a-f]{16}$/.test(batch) ? 'b' + batch : '', used = !s; if (b && last.includes(b) && s) return { purse: s, n: 0, used: false }; /* the answer was lost on its way: not bought twice */ if (!s) { s = start ? shop.tidy(start, P, JSON.parse(h.record)) : shop.open(P); s.money = Math.min(MOST, s.money); s.xp = Math.min(WISE, s.xp); } let n = 0; for (const d of (Array.isArray(deeds) ? deeds : []).slice(0, 60)) if (d && d[0] === 'hunt') pay(h, s, d[1]); else if (shop.deed(s, P, d)) n++; if (b) { const l = JSON.parse(h.last); l.push(b); h.last = JSON.stringify(l.slice(-KEEP)); run('UPDATE hunter SET last = ? WHERE id = ?', h.last, h.id); } save(h, s); return { purse: s, n, used };
    },
    /** A hunt online is over: the match server says what it was worth. Counted once. */
    settle(id, r) { const h = all('SELECT * FROM hunter WHERE id = ?', id)[0]; if (!h) return null; const last = JSON.parse(h.last); let s = has(h) || shop.open(P), got = null; if (!last.includes(r.id)) { got = shop.settle(s, P, r.m, r.out, r.who).got; last.push(r.id); h.record = JSON.stringify(addTo(JSON.parse(h.record), { hunts: 1, escaped: r.out ? 1 : 0, demons: r.m.demons, bounty: r.out ? r.m.bounty : 0, kills: r.m.kills, heads: r.m.heads, men: r.m.men, assists: r.m.assists, fired: r.m.fired, hits: r.m.hits, best: r.out && r.m.bounty ? r.secs : 0 }, 5000)); run('UPDATE hunter SET record = ?, last = ? WHERE id = ?', h.record, JSON.stringify(last.slice(-KEEP)), h.id); save(h, s); } return { purse: s, record: JSON.parse(h.record), got }; },
    /** Who writes in the chat. */
    async called(key) { const h = await who(key); return h ? { id: h.id, name: h.name } : null; },
    /** What the lobby needs to know about somebody. */
    async entry(key, i) { const h = await who(key); if (!h) return null; const s = has(h); return { id: h.id, name: h.name, record: JSON.parse(h.record), ...(s && { lost: !!s.lost, load: shop.pack(s, s.men[i] ? i : s.who), man: s.men[i] ? i : s.who, who: shop.face(s, s.men[i] ? i : s.who) }) }; },
    /** Not called "name": on Cloudflare that word already belongs to the object itself. */
    async rename(key, name) { const h = await who(key), n = cleanName(name); if (!h) return { why: 'gone' }; if (!n) return { why: 'name' }; run('UPDATE hunter SET name = ? WHERE id = ?', n, h.id); return { ok: true, name: n }; },
    /** One finished hunt. Its own id makes sure that sending it twice counts it once. */
    async hunt(key, x) { const h = await who(key); if (!h) return { why: 'gone' }; if (!x || typeof x.id !== 'string' || !/^[0-9a-f]{16}$/.test(x.id)) return { why: 'hunt' }; const last = JSON.parse(h.last); if (last.includes(x.id) || !fair(h, 'r')) return out(h); const one = { ...x, hunts: 1, escaped: x.escaped ? 1 : 0, demons: Math.min(1, x.demons || 0), bounty: Math.min(2, x.bounty || 0) }; h.record = JSON.stringify(addTo(JSON.parse(h.record), one, 5000)); last.push(x.id); run('UPDATE hunter SET record = ?, last = ? WHERE id = ?', h.record, JSON.stringify(last.slice(-KEEP)), h.id); return out(h); },
    async forget(key) { const h = await who(key); if (!h) return { why: 'gone' }; run('DELETE FROM device WHERE hunter = ?', h.id); run('DELETE FROM hunter WHERE id = ?', h.id); return { ok: true }; },
  };
}
/** path and body as they were sent. google: see google.js. Returns what to answer. */
export async function answer(path, body, accounts, google) {
  let m = null; try { m = JSON.parse(body.slice(0, 16000)); } catch { /* not ours */ } if (!m || typeof m !== 'object') m = {};
  if (path === '/api/signin') { const who = await google(m.token); return who ? accounts.signin(who, m.name, m.record) : { why: 'token' }; }
  if (path === '/api/signout') return accounts.signout(m.key); if (path === '/api/name') return accounts.rename(m.key, m.name); if (path === '/api/hunt') return accounts.hunt(m.key, m.hunt); if (path === '/api/purse') return accounts.purse(m.key, m.start, m.deeds, m.batch); if (path === '/api/forget') return accounts.forget(m.key); return accounts.me(m.key);
}
