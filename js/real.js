// Hunters made from a real human model (Microsoft Rocketbox, MIT), dressed for this valley by tools/body. They have the same bones as everybody else, so every pose fits them.
import { THREE, mat } from './gfx.js';

/** Which of PEOPLE have a body like this, and what their files are called. */
export const REAL = { 0: 'siripala', 1: 'kusuma', 2: 'dias', 3: 'appuhamy', 4: 'valli', 5: 'banda' };
const PARTS = [['position', Uint16Array, 3], ['uv', Uint16Array, 2, true], ['index', Uint16Array, 0], ['normal', Int8Array, 3, true], ['color', Uint8Array, 3, true], ['aM', Uint8Array, 1], ['skinIndex', Uint8Array, 4], ['skinWeight', Uint8Array, 4, true]];
/** Reads a shape: how many points and corners, the box they lie in, then the parts one after another. */
export function unpack(b, g, plain) {
  const [n, ni] = new Uint32Array(b, 0, 2), lim = new Float32Array(b, 8, 6); let o = 32;
  for (const [k, T, size, norm] of PARTS) { const a = new T(b, o, size ? n * size : ni); o += Math.ceil(a.byteLength / 4) * 4; if (k === 'index') { g.setIndex(new THREE.BufferAttribute(a, 1)); continue; } if (k === 'position') { const p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = lim[i % 3] + a[i] / 65535 * (lim[3 + i % 3] - lim[i % 3]); g.setAttribute(k, new THREE.BufferAttribute(p, 3)); } else g.setAttribute(k, new THREE.BufferAttribute(a, size, !!norm)); }
  if (plain) return o; // others keep something else behind it
  // hands that hold: on a bow string, on a long gun, on a revolver, round a bottle, and open. Only the points that differ are in the file
  const P = [], N = []; while (o < b.byteLength) { const [k] = new Uint32Array(b, o, 1), at = new Uint16Array(b, o += 4, k), d = new Int16Array(b, o += Math.ceil(k / 2) * 4, k * 3), e = new Int8Array(b, o += Math.ceil(k * 6 / 4) * 4, k * 3), p = new Float32Array(n * 3), q = new Float32Array(n * 3); o += Math.ceil(k * 3 / 4) * 4; at.forEach((v, i) => { for (let j = 0; j < 3; j++) { p[v * 3 + j] = d[i * 3 + j] / 32767 * 0.2; q[v * 3 + j] = e[i * 3 + j] / 127 * 2; } }); P.push(new THREE.BufferAttribute(p, 3)); N.push(new THREE.BufferAttribute(q, 3)); }
  if (P.length) { g.morphTargetsRelative = true; g.morphAttributes.position = P; g.morphAttributes.normal = N; }
  return g;
}
/** Shows how far a figure's hands are closed round a string, a long gun or a revolver. f: what its pose remembers. */
export function fingers(mesh, f) { if (!mesh.geometry.morphAttributes.position) return; if (mesh.fits !== mesh.geometry) { mesh.fits = mesh.geometry; mesh.updateMorphTargets(); } const I = mesh.morphTargetInfluences; I[0] = f.hook || 0; if (I.length > 2) { I[1] = f.wrapL || 0; I[2] = f.wrapS || 0; } if (I.length > 4) { I[3] = f.round || 0; I[4] = f.open || 0; } }
/** Fills g with the shape and answers with the material. Fails when a file cannot be had; then the older body is used. small: smaller pictures for weaker devices. */
export async function real(who, g, small) {
  const at = `art/people/${REAL[who]}`, e = small ? '-s' : '', load = new THREE.TextureLoader(), pic = async (f, colour) => { const t = await load.loadAsync(`${at}${f}${e}.webp`); t.flipY = false; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 2 : 8; return t; };
  const [b, map, normalMap] = await Promise.all([fetch(`${at}.bin`).then(r => { if (!r.ok) throw new Error(`${at}.bin ${r.status}`); return r.arrayBuffer(); }), pic('', true), pic('-relief')]); unpack(b, g);
  return mat({ vertexColors: true, map, normalMap, roughness: 1 }, { key: 'real', vHead: 'attribute float aM; varying float vM;', vPos: 'vM = aM;', fHead: 'varying float vM;', fRough: 'roughnessFactor = vM < .5 ? .76 - .6*diffuseColor.g : vM < 2. ? .95 : vM < 4.5 ? .62 : .34;' }); // skin, cloth, leather, brass
}
