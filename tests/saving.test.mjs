// What a player has must still be there after signing out and in again: with the page's own code against the server's own code.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises'; import { randomBytes } from 'node:crypto';
import { makeAccounts, answer } from '../server/accounts.js'; import { memorySql } from './memory-sql.mjs';
const P = JSON.parse(await readFile(new URL('../data/shop.json', import.meta.url))), quiet = () => new Promise(r => setTimeout(r, 30)); let page = 0;
function world() { let t = 1e12; const A = makeAccounts({ sql: memorySql(), now: () => t++, bytes: n => randomBytes(n), P }), W = { up: true, lose: 0, calls: [] };
  /** A browser with its own storage. open() loads the page anew, as after closing the tab. */
  W.browser = () => { const box = new Map(), use = () => { globalThis.localStorage = { getItem: k => box.get(k) ?? null, setItem: (k, v) => box.set(k, String(v)), removeItem: k => box.delete(k) }; globalThis.fetch = async (u, o) => { if (String(u).endsWith('shop.json')) return { ok: true, json: async () => structuredClone(P) }; if (!W.up) throw new Error('offline'); const p = String(u).replace(/^.*(\/api\/)/, '$1'); W.calls.push(p); const r = JSON.parse(JSON.stringify(await answer(p, o.body, A, async k => 'google-' + k))); if (W.lose && p === '/api/purse' && W.lose-- > 0) throw new Error('answer lost'); return { ok: true, json: async () => r }; }; }; return { box, use, open: async () => { use(); return import(`../js/player.js?${++page}`); } }; };
  return W; }
const won = { kills: 10, heads: 4, clues: 3, demons: 1, banished: 1, bounty: 1, aid: 1, fired: 20, hits: 14 }, sort = v => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v), flat = v => JSON.stringify(sort(v)), facts = p => flat([p.player.name, p.player.record, p.purse]);

test('signing out and in again brings back name, record, money, hunters and guns', async () => {
  const W = world(), B = W.browser(), p = await B.open(); p.settle(won, true); p.hunted({ ...won, hunts: 1, escaped: 1, best: 500 }); await p.signIn('ann', 'Ann'); await p.rename('Ann'); assert.ok(p.spend('hire', 1)); assert.ok(p.spend('bandage')); p.settle(won, true); p.hunted({ ...won, hunts: 1, escaped: 1, best: 400 }); const before = facts(p); assert.equal(p.player.record.hunts, 2);
  await p.signOut(); assert.equal(p.player.key, ''); assert.equal(p.player.record.hunts, 0); assert.equal(p.purse.money, P.start, 'a new guest starts anew'); assert.equal(p.purse.men[1], null);
  const r = await p.signIn('ann', 'Ann'); assert.equal(r.back, true); assert.equal(facts(p), before); const q = await B.open(); await q.refresh(); assert.equal(facts(q), before, 'and after opening the page again');
  const phone = await W.browser().open(); await phone.signIn('ann', 'Ann'); assert.equal(facts(phone), before, 'and on another device');
});
test('without a connection nothing is lost: it waits for the same account', async () => {
  const W = world(), B = W.browser(), p = await B.open(); await p.signIn('bo', 'Bo'); await p.rename('Bo'); W.up = false; p.settle(won, true); p.hunted({ ...won, hunts: 1, escaped: 1, best: 500 }); assert.ok(p.spend('bandage')); const before = facts(p); await p.signOut(); assert.equal(p.player.record.hunts, 0);
  W.up = true; await p.signIn('cy', 'Cy'); assert.equal(p.player.record.hunts, 0, 'somebody else does not get it'); await p.signOut(); await p.signIn('bo', 'Bo'); assert.equal(facts(p), before); await p.signOut(); await p.signIn('bo', 'Bo'); assert.equal(facts(p), before, 'and only once');
});
test('an answer that gets lost is not bought or paid twice', async () => {
  const W = world(), p = await W.browser().open(); await p.signIn('di', 'Di'); p.settle(won, true); p.spend('equip', 'rifle'); p.spend('bandage'); const before = flat(p.purse); W.lose = 1; await p.sync().catch(() => {}); await p.sync(); assert.equal(flat(p.purse), before); await p.signOut(); await p.signIn('di', 'Di'); assert.equal(flat(p.purse), before);
});
test('a guest who already played keeps those things when an account has its own', async () => {
  const W = world(), a = await W.browser().open(); await a.signIn('ed', 'Ed'); a.settle(won, true); await a.sync(); const rich = flat(a.purse), p = await W.browser().open(); p.settle({ ...won, bounty: 0 }, true); const guest = flat(p.purse); await p.signIn('ed', 'Ed'); assert.equal(flat(p.purse), rich); await p.signOut(); assert.equal(flat(p.purse), guest);
});
test('those who were signed in before money was kept by the server bring what they have', async () => {
  const W = world(), B = W.browser(), p = await B.open(); await p.signIn('fay', 'Fay'); await p.signOut(); const o = await B.open(); await o.signIn('gil', 'Gil'); const key = o.player.key; o.settle(won, true); B.box.set('sohon.player', JSON.stringify({ name: 'Gil', key, record: o.player.record, waiting: [], entered: true })); const money = o.purse.money; /* the account of Gil has less than this browser: what the browser has is not thrown away */
  const n = await B.open(); await n.refresh(); assert.ok([n.purse.money, JSON.parse(B.box.get('sohon.guest') || '{}').money].includes(money));
});
test('deleting really starts anew', async () => { const W = world(), p = await W.browser().open(); await p.signIn('hal', 'Hal'); p.settle(won, true); await p.sync(); await p.forget(); assert.equal(p.purse.money, P.start); const r = await p.signIn('hal', 'Hal'); assert.equal(r.back, false); assert.equal(p.purse.money, P.start); await quiet(); });
