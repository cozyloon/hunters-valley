// Money: nothing can be had for less than it costs, the dead lose what they carried, and nobody is ever left without a hunter.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as shop from '../js/rules/shop.js';
const P = JSON.parse(fs.readFileSync(new URL('../data/shop.json', import.meta.url))), man = m => ({ kills: 0, heads: 0, clues: 0, demons: 0, banished: 0, bounty: 0, aid: 0, ...m }), paid = P.hunters.findIndex(h => h.price), free = P.hunters.findIndex(h => !h.price);
test('without money only the free hunters with their own guns can be had', () => {
  const s = shop.open(P); s.money = 0; P.hunters.forEach((h, i) => { assert.equal(!!s.men[i], !h.price); assert.equal(shop.hire(s, P, i), false); if (h.price) assert.equal(shop.choose(s, i), false); });
  assert.ok(shop.choose(s, free)); for (const g in P.guns) if (P.guns[g].price) assert.equal(shop.equip(s, P, g), false, g); assert.equal(shop.bandage(s, P), false); assert.deepEqual(s.men[free].gear, P.hunters[free].gear); assert.equal(s.money, 0); assert.ok(P.hunters.filter(h => !h.price).every(h => h.gear.every(g => !P.guns[g].price)));
});
test('hiring and buying take the right money, and a gun put back stays in the store', () => {
  const s = shop.open(P), h = P.hunters[paid]; s.money = 1000; assert.ok(shop.hire(s, P, paid)); assert.equal(s.money, 1000 - h.price); assert.equal(s.who, paid); assert.equal(shop.hire(s, P, paid), false, 'not twice');
  shop.choose(s, free); const m0 = s.money; assert.ok(shop.equip(s, P, 'rifle')); assert.equal(s.money, m0 - P.guns.rifle.price); assert.equal(shop.equip(s, P, 'rifle'), false); assert.ok(shop.equip(s, P, 'carbine')); assert.equal(s.stock.rifle, 1); const m1 = s.money; assert.equal(shop.cost(s, P, 'rifle'), 0); assert.ok(shop.equip(s, P, 'rifle')); assert.equal(s.money, m1); assert.equal(s.stock.rifle, 0);
  while (shop.bandage(s, P)); assert.equal(s.men[free].aid, P.aid.most);
});
test('the dead are gone with their guns; free hunters come back with the simple ones', () => {
  const s = shop.open(P); s.money = 1000; shop.hire(s, P, paid); const a = s.money; const w = shop.settle(s, P, man({ kills: 10, bounty: 1 }), false); assert.equal(s.men[paid], null); assert.ok(s.men[s.who]); assert.equal(w.sum, 10 * P.pay.kill * P.pay.dead); assert.equal(s.money, a + w.sum);
  shop.choose(s, free); shop.equip(s, P, 'long'); shop.settle(s, P, man(), false); assert.deepEqual(s.men[free].gear, P.hunters[free].gear);
});
test('who gets out keeps everything and is paid', () => {
  const s = shop.open(P); s.money = 1000; shop.hire(s, P, paid); const a = s.money, m = man({ kills: 12, heads: 5, clues: 3, demons: 1, banished: 1, bounty: 2, aid: 1 }), w = shop.settle(s, P, m, true), W = P.pay; assert.equal(w.sum, 12 * W.kill + 5 * W.head + 3 * W.clue + W.demon + W.banished + 2 * W.bounty + W.escape); assert.equal(s.money, a + w.sum); assert.deepEqual(s.men[paid], { gear: P.hunters[paid].gear, ammo: ["", ""], aid: 1, trap: '', traps: 0, bomb: '', bombs: 0, hunts: 1 });
});
test('a broken or edited save does no harm', () => {
  for (const bad of [null, {}, { money: 'x', men: 5, stock: null, who: 99 }, { money: -9, men: P.hunters.map(() => ({ gear: ['knife', 'rifle'], aid: 1e9 })), stock: { rifle: -4 }, who: -1 }, { money: NaN, men: [null], who: 'a' }]) { const s = shop.tidy(bad, P); assert.ok(s.money >= 0 && s.men[s.who]); for (const m of s.men) if (m) { assert.ok(m.aid <= P.aid.most); m.gear.forEach((g, k) => assert.equal(P.guns[g].slot, k)); } for (const g in s.stock) assert.ok(s.stock[g] >= 0); assert.deepEqual(shop.tidy(JSON.parse(JSON.stringify(s)), P), s); }
});
test('special rounds cost money, fit only their gun, and go when the gun or the hunter goes', () => {
  const s = shop.open(P), m = () => s.men[free]; s.money = 100; assert.equal(shop.fill(s, P, 0, 'ball'), false); assert.ok(shop.fill(s, P, 0, 'fire')); assert.equal(s.money, 100 - P.ammo.carbine.fire); assert.equal(shop.fill(s, P, 0, 'fire'), false); assert.deepEqual(shop.tidy(JSON.parse(JSON.stringify(s)), P), s); assert.ok(shop.fill(s, P, 0, '')); s.money = 5; assert.equal(shop.fill(s, P, 0, 'fire'), false); s.money = 500; shop.fill(s, P, 0, 'fire'); shop.equip(s, P, 'rifle'); assert.equal(m().ammo[0], ''); shop.fill(s, P, 0, 'fast'); shop.settle(s, P, man(), false); assert.deepEqual(m().ammo, ['', '']);
  const bad = shop.tidy({ men: P.hunters.map(() => ({ gear: ['carbine', 'revolver'], ammo: ['ball', 'constructor'] })) }, P); assert.deepEqual(bad.men[free].ammo, ['', '']);
});
test('a hunter carries one kind of trap; the other kind is sold back', () => { const s = shop.open(P); s.money = 100; const [a, b] = [P.traps.jaws.price, P.traps.mine.price], m = s.men[s.who]; assert.ok(shop.snare(s, P, 'jaws') && shop.snare(s, P, 'jaws')); assert.equal(shop.snare(s, P, 'jaws'), false); assert.equal(s.money, 100 - 2 * a); assert.ok(shop.snare(s, P, 'mine')); assert.equal(s.money, 100 - b); assert.equal(m.traps, 1); assert.equal(shop.tidy({ ...s, men: [{ ...m, trap: 'bomb', traps: 9 }] }, P).men[0].traps, 0); });
