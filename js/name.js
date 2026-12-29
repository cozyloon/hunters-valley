// What may be in a player's name. The page and the server use the same rule.
export const cleanName = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\u200d _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
export const guestName = () => 'Guest ' + (1000 + Math.random() * 9000 | 0);
export const isGuestName = s => /^Guest( \d+)?$/.test(s || '');
/** What is counted for each player. best: the quickest escape with the bounty, in seconds, or 0. */
export const COUNTS = ['hunts', 'escaped', 'demons', 'bounty', 'kills', 'heads', 'men', 'assists', 'fired', 'hits'];
export const blank = () => ({ hunts: 0, escaped: 0, demons: 0, bounty: 0, kills: 0, heads: 0, men: 0, assists: 0, fired: 0, hits: 0, best: 0 });
/** What teammates see of each other before a hunt: hunts, deaths, hunters killed, assists, the dead put to rest, shots to the head. */
export const cardOf = r => [r.hunts, r.hunts - r.escaped, r.men, r.assists, r.kills, r.heads].map(v => Math.max(0, Math.floor(Number(v) || 0)));
export const isCard = c => Array.isArray(c) && c.length === 6 && c.every(v => Number.isInteger(v) && v >= 0 && v < 1e9);
export function addTo(a, b, most = 1e7) { const n = v => Math.max(0, Math.min(most, Math.floor(Number(v) || 0))), r = { best: n(a && a.best) }; for (const k of COUNTS) r[k] = Math.min(1e9, (a && a[k] || 0) + n(b && b[k])); const t = n(b && b.best); if (t && (!r.best || t < r.best)) r.best = t; return r; }
