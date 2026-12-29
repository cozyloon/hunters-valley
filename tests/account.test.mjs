// Signing in: only a real token counts, a guest's record is kept, and two devices are one hunter.
import test from 'node:test'; import assert from 'node:assert/strict'; import { randomBytes } from 'node:crypto';
import { makeGoogle } from '../server/google.js'; import { makeAccounts, answer } from '../server/accounts.js'; import { fakeGoogle } from './fake-google.mjs'; import { memorySql } from './memory-sql.mjs'; import { cleanName, blank } from '../js/name.js';
const F = await fakeGoogle(), other = await fakeGoogle(), now = () => Date.now(), G = makeGoogle({ client: 'test', now, load: F.load }), id = n => n.toString(16).padStart(16, '0');
const world = () => { let t = 1e12; const A = makeAccounts({ sql: memorySql(), now: () => t++, bytes: n => randomBytes(n) }); return (p, m) => answer('/api/' + p, typeof m === 'string' ? m : JSON.stringify(m), A, G); };
test('only a real Google token for this game counts', async () => {
  const ok = await G(await F.token('7')); assert.match(ok, /^[0-9a-f]{40}$/); assert.equal(await G(await F.token('7')), ok); assert.notEqual(await G(await F.token('8')), ok); const [h, , s] = (await F.token('7')).split('.'), fake = Buffer.from(JSON.stringify({ iss: 'accounts.google.com', aud: 'test', sub: '8', exp: 9e9 })).toString('base64url');
  for (const [why, x] of [['another key', await other.token('7')], ['another game', await F.token('7', { aud: 'x' })], ['another sender', await F.token('7', { iss: 'https://evil.test' })], ['too old', await F.token('7', { exp: Date.now() / 1000 - 5 })], ['changed', `${h}.${fake}.${s}`], ['alg none', await F.token('7', {}, { alg: 'none' })], ['nothing', undefined]]) assert.equal(await G(x), '', why);
  assert.equal(await makeGoogle({ client: '', now, load: F.load })(await F.token('7', { aud: '' })), '', 'not set up');
});
test('a guest signs in, keeps the record, and finds it on another device', async () => {
  const ask = world(), a = await ask('signin', { token: await F.token('ann'), name: 'Guest 1234', record: { ...blank(), hunts: 3, kills: 20, best: 300 } }); assert.deepEqual([a.back, a.name, a.record.hunts, a.record.best], [false, 'Guest 1234', 3, 300]);
  await ask('name', { key: a.key, name: 'Ann<b>' }); const b = await ask('signin', { token: await F.token('ann'), name: 'Guest 9', record: { hunts: 1, kills: 5, best: 250 } }); assert.deepEqual([b.back, b.name, b.record.hunts, b.record.kills, b.record.best], [true, 'Annb', 4, 25, 250]); assert.notEqual(a.key, b.key); assert.equal((await ask('me', { key: a.key })).record.kills, 25);
  const h = { id: id(1), kills: 7, heads: 2, fired: 9, hits: 8, escaped: 1, best: 200, hunts: 999 }; await ask('hunt', { key: b.key, hunt: h }); const r = (await ask('hunt', { key: b.key, hunt: h })).record; assert.deepEqual([r.hunts, r.kills, r.escaped, r.best], [5, 32, 1, 200], 'the same hunt sent twice counts once');
  await ask('signout', { key: b.key }); assert.deepEqual(await ask('me', { key: b.key }), { why: 'gone' }); assert.ok((await ask('me', { key: a.key })).record);
});
test('nobody gets in with a wrong key, bad data does no harm, and old devices drop out', async () => {
  const ask = world(), a = await ask('signin', { token: await F.token('bo'), name: 'Bo', record: { hunts: -5, kills: 'x', heads: 1e99, best: NaN } }); assert.deepEqual(a.record, { ...blank(), heads: 1e5 });
  assert.deepEqual(await ask('signin', { token: 'bad' }), { why: 'token' }); for (const key of ['', null, 'f'.repeat(48), "' OR 1=1 --", {}]) for (const p of ['me', 'hunt', 'name', 'forget']) assert.deepEqual(await ask(p, { key, name: 'x', hunt: {} }), { why: 'gone' }); assert.deepEqual(await ask('me', 'not json'), { why: 'gone' }); assert.deepEqual(await ask('hunt', { key: a.key, hunt: { id: 'x' } }), { why: 'hunt' }); assert.deepEqual(await ask('name', { key: a.key, name: '<>' }), { why: 'name' });
  for (let i = 0; i < 10; i++) await ask('signin', { token: await F.token('bo'), name: 'x' }); assert.deepEqual(await ask('me', { key: a.key }), { why: 'gone' }, 'the oldest of eleven');
});
test('deleting removes everything, on every device', async () => {
  const ask = world(), a = await ask('signin', { token: await F.token('cy'), name: 'Cy', record: { hunts: 2 } }), b = await ask('signin', { token: await F.token('cy'), name: 'Cy' }); assert.deepEqual(await ask('forget', { key: a.key }), { ok: true }); assert.deepEqual(await ask('me', { key: b.key }), { why: 'gone' }); const c = await ask('signin', { token: await F.token('cy'), name: 'New' }); assert.deepEqual([c.back, c.record.hunts], [false, 0]);
});
test('names keep Sinhala letters and lose everything else', () => { assert.equal(cleanName('  නිමල්   ශ්‍රී '), 'නිමල් ශ්‍රී'); assert.equal(cleanName('<img src=x>'), 'img srcx'); assert.equal(cleanName(null), ''); });
test('everybody hears how many hunters are online, and nobody is counted twice', async () => {
  const { hostCrowd } = await import('../server/crowd.js'), L = [], C = hostCrowd({ now, lines: () => L }), add = n => { const l = { got: [], send: d => l.got.push(JSON.parse(d).online), close() {} }; L.push(l); C.message(l, JSON.stringify({ id: n.toString(16).padStart(32, '0') })); return l; }, pause = () => new Promise(r => setTimeout(r, 340));
  const a = add(1), b = add(2), c = add(2); await C.message(add(3), 'junk'); await pause(); assert.equal(a.got.at(-1), 3); C.closed(c); await pause(); assert.equal(a.got.at(-1), 3, 'two windows are one hunter'); C.closed(b); await pause(); assert.equal(a.got.at(-1), 2);
});
