// The chat in the lobby. Everybody who has the game open may read it; only somebody with an account may write, so that whoever is stopped stays stopped.
import { cover } from './words.js';

export const KEEP = 30 /* messages */, LONG = 200 /* letters */, DAY = 864e5;
const GAP = 3e3, MINUTE = 8 /* messages at most */, REPORTS = 3 /* different players */, REST = 36e5 /* the first time; a day after that */;
const LINK = /https?:|www\.|[\p{L}\d-]\.(com|net|org|lk|info|io|gg|me|ly|co|xyz|link|app|dev|site|online|shop|tv|ru|in)(?![\p{L}\d])|\S@\S+\.\S/iu, PHONE = /(?:\+?\d[\s\-().]*){7,}/;

/** What is left of a text: no hidden or turning signs, no towers of marks, one line. A joiner stays: Sinhala needs it. */
export const tidy = s => String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/[\u00ad\u061c\u115f\u1160\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\u3164\ufeff]/g, '').replace(/(\p{M}{4})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim();

/** lines(): those who want the chat. acct(key): { id, name } or null. mark(text): a fingerprint. load, store: one small object, kept when the server sleeps. */
export function hostChat({ now, lines, acct, mark, load, store }) {
  let S = null, busy = null; const open = () => busy ||= (async () => { S = { n: 0, salt: '', list: [], rest: {}, told: {}, ...(await load()) }; if (!S.salt) S.salt = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); return S; })();
  const all = m => { const d = JSON.stringify(m); for (const l of lines()) try { l.send(d); } catch { /* it has just closed */ } }, one = (l, m) => { try { l.send(JSON.stringify(m)); } catch { /* as above */ } };
  /** Nothing is kept for longer than a day. */
  function old() { const t = now(), k = S.list.length; S.list = S.list.filter(m => t - m.at < DAY).slice(-KEEP); for (const i in S.rest) if (S.rest[i].until < t && t - S.rest[i].at > 7 * DAY) delete S.rest[i]; for (const i in S.told) { for (const r in S.told[i]) if (t - S.told[i][r] > DAY) delete S.told[i][r]; if (!Object.keys(S.told[i]).length) delete S.told[i]; } return k !== S.list.length; }
  /** What others may see: never the number of the account, only a fingerprint by which somebody can be muted. */
  const seen = ({ id, ...m }) => m, drop = f => { const gone = S.list.filter(f).map(m => m.n); S.list = S.list.filter(m => !f(m)); if (gone.length) all({ gone }); };
  async function who(l, key) { const t = now(); if (t - (l.asked || 0) < 400) { one(l, { no: 'fast' }); return null; } l.asked = t; /* whoever sends faster than a hand is not even looked up */ const a = typeof key === 'string' && await acct(key); if (!a) { one(l, { no: 'sign' }); return null; } await open(); return a; }
  return {
    async greet(l) { await open(); if (old()) await store(S); one(l, { chat: S.list.map(seen) }); },
    /** m: { say, key } or { call: { code, mode, side }, key } or { report: number, key }. True if it was for the chat. */
    async message(l, m) {
      if (m.report !== undefined) {
        const a = await who(l, m.key); if (!a) return; const q = S.list.find(x => x.n === m.report); if (!q || q.id === a.id) return; const T = S.told[q.id] ||= {}; T[a.id] = now(); one(l, { ok: 'report' });
        if (Object.keys(T).length >= REPORTS) { const again = S.rest[q.id]; S.rest[q.id] = { at: now(), until: now() + (again ? DAY : REST) }; delete S.told[q.id]; drop(x => x.id === q.id); } await store(S); return;
      }
      const call = m.call, raw = call ? '' : tidy(m.say); if (!call && !raw) return; if ([...raw].length > LONG) { one(l, { no: 'long' }); return; } if (call && !(typeof call === 'object' && /^[2-9A-HJ-NP-Z]{5}$/.test(call.code) && ['hunt', 'clash'].includes(call.mode) && [2, 3].includes(call.side))) return;
      if (LINK.test(raw)) { one(l, { no: 'link' }); return; } if (PHONE.test(raw)) { one(l, { no: 'phone' }); return; }
      const a = await who(l, m.key); if (!a) return; const tag = (await mark(`${S.salt} ${a.id}`)).slice(0, 12); /* from here on nothing waits, so two messages at once cannot slip through together */ old(); const t = now(), r = S.rest[a.id], mine = S.list.filter(x => x.id === a.id); if (r && r.until > t) { one(l, { no: 'rest', min: Math.ceil((r.until - t) / 6e4) }); return; }
      const last = mine.at(-1), text = cover(raw); if (last && t - last.at < GAP || mine.filter(x => t - x.at < 6e4).length >= MINUTE) { one(l, { no: 'fast' }); return; } if (!call && mine.some(x => x.text === text && t - x.at < 6e4)) { one(l, { no: 'same' }); return; }
      if (call) drop(x => x.id === a.id && x.call); /* one call for each player */ const q = { n: ++S.n, id: a.id, by: tag, name: cover(a.name), at: t, ...(call ? { call: { code: call.code, mode: call.mode, side: call.side } } : { text }) }; S.list.push(q); S.list = S.list.slice(-KEEP); all({ line: seen(q) }); await store(S);
    },
    /** Somebody has deleted their data: what they wrote goes too. */
    async erase(id) { await open(); drop(x => x.id === id); delete S.rest[id]; delete S.told[id]; for (const i in S.told) delete S.told[i][id]; await store(S); },
  };
}
