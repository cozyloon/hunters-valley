// Hunters made from a real human model (Microsoft Rocketbox, MIT), dressed for this valley by tools/body. They have the same bones as everybody else, so every pose fits them.
import { THREE, mat } from './gfx.js';

/** Which of PEOPLE have a body like this, and what their files are called. */
export const REAL = { 5: 'banda' };
const PARTS = [['position', Uint16Array, 3], ['uv', Uint16Array, 2, true], ['index', Uint16Array, 0], ['normal', Int8Array, 3, true], ['color', Uint8Array, 3, true], ['aM', Uint8Array, 1], ['skinIndex', Uint8Array, 4], ['skinWeight', Uint8Array, 4, true]];
/** Reads a shape: how many points and corners, the box they lie in, then the parts one after another. */
export function unpack(b, g) {
  const [n, ni] = new Uint32Array(b, 0, 2), lim = new Float32Array(b, 8, 6); let o = 32;
  for (const [k, T, size, norm] of PARTS) { const a = new T(b, o, size ? n * size : ni); o += Math.ceil(a.byteLength / 4) * 4; if (k === 'index') { g.setIndex(new THREE.BufferAttribute(a, 1)); continue; } if (k === 'position') { const p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = lim[i % 3] + a[i] / 65535 * (lim[3 + i % 3] - lim[i % 3]); g.setAttribute(k, new THREE.BufferAttribute(p, 3)); } else g.setAttribute(k, new THREE.BufferAttribute(a, size, !!norm)); }
  return g;
}
/** Fills g with the shape and answers with the material. Fails when a file cannot be had; then the older body is used. small: smaller pictures for weaker devices. */
export async function real(who, g, small) {
  const at = `art/people/${REAL[who]}`, e = small ? '-s' : '', load = new THREE.TextureLoader(), pic = async (f, colour) => { const t = await load.loadAsync(`${at}${f}${e}.webp`); t.flipY = false; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 2 : 8; return t; };
  const [b, map, normalMap] = await Promise.all([fetch(`${at}.bin`).then(r => { if (!r.ok) throw new Error(`${at}.bin ${r.status}`); return r.arrayBuffer(); }), pic('', true), pic('-relief')]); unpack(b, g);
  return mat({ vertexColors: true, map, normalMap, roughness: 1 }, { key: 'real', vHead: 'attribute float aM; varying float vM;', vPos: 'vM = aM;', fHead: 'varying float vM;', fRough: 'roughnessFactor = vM < .5 ? .76 - .6*diffuseColor.g : vM < 2. ? .95 : vM < 4.5 ? .62 : .34;' }); // skin, cloth, leather, brass
}
