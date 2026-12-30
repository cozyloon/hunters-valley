// What the fallen leave: searching the body, changing guns, and keeping what one got out with.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeYard } from '../js/rules/yard.js';
import { makeSpace } from '../js/rules/space.js';
import { makeHunt, B } from '../js/rules/hunt.js';
import { freeze, thaw } from '../js/rules/wire.js';
import { open, settle, tidy } from '../js/rules/shop.js';
const read = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), D = read('hunt.json'), P = read('shop.json'), yard = makeYard(), space = makeSpace(yard);
const none = { mx: 0, mz: 0, yaw: 0, pitch: 0, b: 0 }, meet = (more = {}) => { const H = makeHunt({ yard, space, D, dead: false }), a = H.addMan({ x: 0, z: 31, yaw: 0 }, { team: 0 }), b = H.addMan({ x: 0, z: 30, yaw: 0 }, { team: 1, slots: ['shotgun', 'heavy', 'axe'], ammo: ['', ''], aid: 2, bomb: 'flask', bombs: 1, ...more }), go = (n, k = 0) => { const L = []; for (let i = 0; i < n; i++) { H.step([{ ...none, b: k }, none]); L.push(...H.S.ev.map(e => ({ ...e }))); } return L; }; go(60); return { H, S: H.S, a, b, go }; };
const kill = q => { q.b.bars = [0.1]; q.b.bleed = 9; q.b.last = { by: 0, how: 'shot' }; for (let i = 0; i < 200 && q.b.alive; i++) q.go(1); assert.ok(!q.b.alive); };

test('a body can be searched once: rounds, a bandage, what it carried, and money', () => {
  const q = meet(); kill(q); const { S, a, b, go } = q, body = S.finds.find(f => f.k === 'body'); assert.ok(body); for (const k in a.guns) a.guns[k].spare = 0; a.aid = 0; a.x = body.x; a.z = body.z; go(2); assert.equal(a.near.k, 'body'); go(30, B.USE); assert.equal(a.act, 'loot'); go(3); assert.equal(a.act, '', 'letting go stops it'); assert.equal(a.coins, 0);
  const e = go(130, B.USE).find(e => e.k === 'looted'); assert.ok(e && e.rounds && e.aid && e.bomb === 'flask' && e.coins > 0, JSON.stringify(e)); assert.equal(a.aid, 1); assert.equal(a.bombs, 1); assert.ok(a.guns[a.slots[0]].spare > 0); go(2); assert.notEqual(a.near && a.near.k, 'body'); assert.equal(b.bombs, 0);
});
test('guns change hands, with the rounds that are in them, and can be changed back', () => {
  const q = meet(); q.b.guns.shotgun.mag = 1; kill(q); const { S, a, go } = q, f = S.finds.find(f => f.k === 'gun' && f.slot === 0), mine = a.slots[0]; assert.equal(S.finds.filter(f => f.k === 'gun').length, 3); a.guns[mine].mag = 3; const take = () => { a.x = f.x; a.z = f.z; go(2); assert.equal(a.near, f); go(1, B.USE); go(60); };
  take(); assert.equal(a.slots[0], 'shotgun'); assert.equal(a.guns.shotgun.mag, 1); assert.equal(f.gun, mine); assert.ok(!a.guns[mine]); take(); assert.equal(a.slots[0], mine); assert.equal(a.guns[mine].mag, 3);
});
test('the browser learns of the changed gun', () => { const q = meet(); kill(q); const { H, a, go } = q, f = H.S.finds.find(f => f.k === 'gun' && f.slot === 1); H.gear(a, 1, f); const G = makeHunt({ yard, space, D, dead: false, ghost: true }), m = G.addMan({ x: 0, z: 31, yaw: 0 }); thaw(m, JSON.parse(JSON.stringify(freeze(a, yard))), G.S, yard); assert.deepEqual(m.slots, a.slots); assert.equal(m.guns.heavy.mag, a.guns.heavy.mag); assert.ok(m.tune.heavy.damage > 0); });
test('a raised hunter stands up with what is left, and nothing lies there any more', () => { const q = meet({ team: 0 }); kill(q); const { H, S, a, b } = q; assert.ok(b.down); const f = S.finds.find(f => f.k === 'gun' && f.slot === 0), old = a.slots[0]; a.x = f.x; a.z = f.z; H.gear(b, 0, { gun: old, ammo: '', mag: 2, spare: 0 }); H.raise(b, a); assert.ok(b.alive && b.guns[old].mag === 2); assert.ok(!S.finds.some(f => f.of === b.i)); });
test('whoever gets out keeps the gun; whoever dies has nothing of it', () => {
  const m = { kills: 0, heads: 0, clues: 0, demons: 0, banished: 0, bounty: 0, aid: 1, trap: '', traps: 0, bomb: '', bombs: 0, coins: 25, slots: ['shotgun', 'revolver', 'axe'], ammo: ['', ''] }, s = open(P), i = s.who, before = s.money, w = settle(s, P, m, true); assert.equal(s.men[i].gear[0], 'shotgun'); assert.equal(s.men[i].gear[2], 'axe'); assert.ok(w.lines.some(l => l[1] === 25)); assert.equal(s.money, before + w.sum); assert.deepEqual(tidy(s, P).men[i].gear, s.men[i].gear);
  const t = open(P, 4), g = [...t.men[t.who].gear]; settle(t, P, { ...m, slots: ['bolt', 'heavy', 'axe'] }, false); assert.ok(!['bolt'].includes(t.men[t.who].gear[0]) && t.men[t.who].gear[1] === 'revolver'); const u = open(P, 4); settle(u, P, { ...m, slots: ['nonsense', 'shotgun', '__proto__'] }, true); assert.deepEqual(u.men[u.who].gear, g);
});
test('with a bounty, each enemy body gives a second of strong sight back, never more than the bounty gave', () => {
  const go = (bounty, reveal) => { const q = meet(); kill(q); const body = q.S.finds.find(f => f.k === 'body'); q.a.bounty = bounty; q.a.reveal = reveal; q.a.x = body.x; q.a.z = body.z; q.go(2); const e = q.go(140, B.USE).find(e => e.k === 'looted'); assert.ok(e); return [q.a.reveal, !!e.boost]; }, top = D.task.reveal;
  assert.deepEqual(go(1, 0), [1, true]); assert.deepEqual(go(1, top - 0.4), [top, true]); assert.deepEqual(go(1, top), [top, false]); assert.deepEqual(go(0, 0), [0, false]); assert.deepEqual(go(2, top), [top + 1, true]);
});
