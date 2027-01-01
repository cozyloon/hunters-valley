// Hunters with a real body: their files are whole and fit the bones that the poses move.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import { J } from '../js/bodies.js'; import { STEPS } from '../js/steps.js';
const at = f => new URL(`../${f}`, import.meta.url), REAL = [...readFileSync(at('js/real.js'), 'utf8').match(/REAL = \{(.*?)\}/)[1].matchAll(/(\d+): '(\w+)'/g)];
test('every real body has its shape and pictures', () => {
  assert.ok(REAL.length); for (const [, , name] of REAL) {
    for (const e of ['.webp', '-s.webp', '-relief.webp', '-relief-s.webp']) assert.ok(statSync(at(`art/people/${name}${e}`)).size > 9000);
    const f = readFileSync(at(`art/people/${name}.bin`)), b = f.buffer.slice(f.byteOffset, f.byteOffset + f.length), [n, ni] = new Uint32Array(b, 0, 2), pad = v => Math.ceil(v / 4) * 4, lim = new Float32Array(b, 8, 6); let o = 32 + pad(n * 6) + pad(n * 4);
    assert.ok(n < 65536 && ni % 3 === 0); const I = new Uint16Array(b, o, ni); assert.ok(I.every(i => i < n)); o += pad(ni * 2) + pad(n * 3) * 2 + pad(n); const S = new Uint8Array(b, o, n * 4), W = new Uint8Array(b, o + n * 4, n * 4); o += n * 8; let e = o; for (let h = 0; h < 5; h++) { /* hands on a string, on a long gun, on a revolver, round a bottle, open */ const k = new Uint32Array(b, e, 1)[0]; assert.ok(new Uint16Array(b, e + 4, k).every(i => i < n)); e += 4 + pad(k * 2) + pad(k * 6) + pad(k * 3); } assert.equal(e, b.byteLength); o -= n * 8;
    assert.ok(S.every(i => i < J.length + 4)); for (let i = 0; i < n; i++) assert.ok(Math.abs(W[i * 4] + W[i * 4 + 1] + W[i * 4 + 2] + W[i * 4 + 3] - 255) < 4);
    assert.ok(lim[1] > -0.02 && lim[4] > 1.68 && lim[4] < 1.8, 'as tall as the places where a bullet can hit'); }
});
test('a standing foot does not slide', () => {
  for (const k of ['walk', 'run']) { const { T, cycle } = STEPS[k]; assert.equal(T.length, 32); for (const q of [5, 9]) { let slip = 0, way = 0; for (let i = 0; i < 32; i++) { const a = T[i], b = T[(i + 1) % 32]; if (a[q + 1] < 0.035 && b[q + 1] < 0.035) { slip += Math.abs(b[q] - a[q] + cycle / 32); way += cycle / 32; } } assert.ok(slip / way < 0.05, `${k} ${slip / way}`); } }
});
