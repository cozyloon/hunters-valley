// Makes the simpler versions of the dead anew from the finished files in art/people, without the model they came from: node tools/body/lighter.mjs [folder]
// Needs "npm i meshoptimizer". Only the lists of triangles behind each shape change.
import fs from 'node:fs'; import { apart, SHARE } from './dead.mjs';
const at = process.argv[2] || new URL('../../art/people/', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
for (let k = 0; k < 8; k++) {
  const f = `${at}/dead${k}.bin`, b = fs.readFileSync(f), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [n, ni] = new Uint32Array(a, 0, 2), lim = new Float32Array(a, 8, 6); let o = 32; const take = (T, l) => { const v = new T(a, o, l); o += Math.ceil(v.byteLength / 4) * 4; return v; };
  const p = take(Uint16Array, n * 3), u = take(Uint16Array, n * 2), I = take(Uint16Array, ni), N = take(Int8Array, n * 3); take(Uint8Array, n * 3); take(Uint8Array, n); const SI = take(Uint8Array, n * 4), SW = take(Uint8Array, n * 4), P = Array.from(p, (v, i) => lim[i % 3] + v / 65535 * (lim[3 + i % 3] - lim[i % 3]));
  const parts = [b.subarray(0, o)]; for (const L of await apart(P, Array.from(N, v => v / 127), Array.from(u, v => v / 65535), SI, SW, I, SHARE)) { const d = Buffer.alloc(4 + Math.ceil(L.length / 2) * 4); d.writeUInt32LE(L.length, 0); L.forEach((v, i) => d.writeUInt16LE(v, 4 + i * 2)); parts.push(d); } fs.writeFileSync(f, Buffer.concat(parts)); console.log(f, parts.slice(1).map(d => d.readUInt32LE(0) / 3).join(' '));
}
