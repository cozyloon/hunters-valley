// What may be in a player's name. The page and the server use the same rule.
export const cleanName = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}\u200d _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
export const guestName = () => 'Guest ' + (1000 + Math.random() * 9000 | 0);
export const isGuestName = s => /^Guest( \d+)?$/.test(s || '');
/** What is counted for each hunter. best: the quickest time in which the yard was cleared, in seconds, or 0. */
export const COUNTS = ['hunts', 'cleared', 'kills', 'heads', 'fired', 'hits'];
export const blank = () => ({ hunts: 0, cleared: 0, kills: 0, heads: 0, fired: 0, hits: 0, best: 0 });
export function addTo(a, b, most = 1e7) { const n = v => Math.max(0, Math.min(most, Math.floor(Number(v) || 0))), r = { ...a }; for (const k of COUNTS) r[k] = Math.min(1e9, r[k] + n(b && b[k])); const t = n(b && b.best); if (t && (!r.best || t < r.best)) r.best = t; return r; }
