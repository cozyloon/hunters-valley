// Accounts: a name and a record of hunts for everybody who has signed in with Google. Guests are never stored.
import { cleanName, isGuestName, blank, addTo } from '../js/name.js';

export const PATHS = ['signin', 'signout', 'name', 'hunt', 'me', 'forget'].map(p => '/api/' + p);
const DEVICES = 10, hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''), KEY = /^[0-9a-f]{48}$/;
const mark = async key => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sohon dadayama key ' + key))); // only this is stored, so a copy of the table lets nobody in

/** sql: exec(query, ...values).toArray(), as in a Durable Object. bytes: random bytes. */
export function makeAccounts({ sql, now, bytes }) {
  const all = (q, ...v) => sql.exec(q, ...v).toArray(), run = (q, ...v) => { sql.exec(q, ...v); };
  run('CREATE TABLE IF NOT EXISTS hunter (id INTEGER PRIMARY KEY AUTOINCREMENT, google TEXT UNIQUE NOT NULL, name TEXT NOT NULL, record TEXT NOT NULL, last TEXT NOT NULL, made INTEGER NOT NULL)');
  run('CREATE TABLE IF NOT EXISTS device (mark TEXT PRIMARY KEY, hunter INTEGER NOT NULL, used INTEGER NOT NULL)'); run('CREATE INDEX IF NOT EXISTS device_hunter ON device (hunter, used)');
  const out = h => ({ name: h.name, record: JSON.parse(h.record) });
  async function who(key) { if (typeof key !== 'string' || !KEY.test(key)) return null; const m = await mark(key); return all('SELECT hunter.*, device.mark AS mark FROM device JOIN hunter ON hunter.id = device.hunter WHERE device.mark = ?', m)[0] || null; }
  return {
    /** google: the fingerprint of an account whose token has been checked. */
    async signin(google, name, record) {
      const key = hex(bytes(24)), m = await mark(key), n = cleanName(name) || 'Guest', t = now(); let h = all('SELECT * FROM hunter WHERE google = ?', google)[0]; const back = !!h;
      if (!h) { run('INSERT INTO hunter (google, name, record, last, made) VALUES (?, ?, ?, ?, ?)', google, n, JSON.stringify(addTo(blank(), record, 1e5)), '[]', t); } else { run('UPDATE hunter SET name = ?, record = ? WHERE id = ?', isGuestName(h.name) && !isGuestName(n) ? n : h.name, JSON.stringify(addTo(JSON.parse(h.record), record, 1e5)), h.id); } h = all('SELECT * FROM hunter WHERE google = ?', google)[0];
      run('INSERT INTO device (mark, hunter, used) VALUES (?, ?, ?)', m, h.id, t); run('DELETE FROM device WHERE hunter = ? AND mark NOT IN (SELECT mark FROM device WHERE hunter = ? ORDER BY used DESC, rowid DESC LIMIT ?)', h.id, h.id, DEVICES); return { key, back, ...out(h) };
    },
    async signout(key) { const h = await who(key); if (h) run('DELETE FROM device WHERE mark = ?', h.mark); return { ok: true }; },
    async me(key) { const h = await who(key); if (!h) return { why: 'gone' }; run('UPDATE device SET used = ? WHERE mark = ?', now(), h.mark); return out(h); },
    async name(key, name) { const h = await who(key), n = cleanName(name); if (!h) return { why: 'gone' }; if (!n) return { why: 'name' }; run('UPDATE hunter SET name = ? WHERE id = ?', n, h.id); return { ok: true, name: n }; },
    /** One finished hunt. Its own id makes sure that sending it twice counts it once. */
    async hunt(key, x) { const h = await who(key); if (!h) return { why: 'gone' }; if (!x || typeof x.id !== 'string' || !/^[0-9a-f]{16}$/.test(x.id)) return { why: 'hunt' }; const last = JSON.parse(h.last); if (last.includes(x.id)) return out(h); const one = { ...x, hunts: 1, escaped: x.escaped ? 1 : 0, demons: Math.min(1, x.demons || 0), bounty: Math.min(2, x.bounty || 0) }; h.record = JSON.stringify(addTo(JSON.parse(h.record), one, 5000)); last.push(x.id); run('UPDATE hunter SET record = ?, last = ? WHERE id = ?', h.record, JSON.stringify(last.slice(-60)), h.id); return out(h); },
    async forget(key) { const h = await who(key); if (!h) return { why: 'gone' }; run('DELETE FROM device WHERE hunter = ?', h.id); run('DELETE FROM hunter WHERE id = ?', h.id); return { ok: true }; },
  };
}
/** path and body as they were sent. google: see google.js. Returns what to answer. */
export async function answer(path, body, accounts, google) {
  let m = null; try { m = JSON.parse(body.slice(0, 6000)); } catch { /* not ours */ } if (!m || typeof m !== 'object') m = {};
  if (path === '/api/signin') { const who = await google(m.token); return who ? accounts.signin(who, m.name, m.record) : { why: 'token' }; }
  if (path === '/api/signout') return accounts.signout(m.key); if (path === '/api/name') return accounts.name(m.key, m.name); if (path === '/api/hunt') return accounts.hunt(m.key, m.hunt); if (path === '/api/forget') return accounts.forget(m.key); return accounts.me(m.key);
}
