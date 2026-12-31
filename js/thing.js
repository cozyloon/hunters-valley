// Shapes from free models that are not people: small files made by tools/ways. Points and pictures only.
import { THREE, mat } from './gfx.js';

/** Fills g with a shape: how many points and corners, the box they lie in, then points, picture places, corners, normals, and for animals bones and weights. */
export function shape(b, g) {
  const [n, ni] = new Uint32Array(b, 0, 2), lim = new Float32Array(b, 8, 6); let o = 32; const part = (T, k) => { const a = new T(b, o, k); o += Math.ceil(a.byteLength / 4) * 4; return a; };
  const q = part(Uint16Array, n * 3), p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = lim[i % 3] + q[i] / 65535 * (lim[3 + i % 3] - lim[i % 3]);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(part(Uint16Array, n * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(part(Uint16Array, ni), 1)); g.setAttribute('normal', new THREE.BufferAttribute(part(Int8Array, n * 3), 3, true));
  if (o < b.byteLength) { g.setAttribute('skinIndex', new THREE.BufferAttribute(part(Uint8Array, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(part(Uint8Array, n * 4), 4, true)); }
  if (o < b.byteLength) { g.setAttribute('aM', new THREE.BufferAttribute(part(Uint8Array, n), 1)); g.setAttribute('aS', new THREE.BufferAttribute(part(Uint16Array, n * 2), 2, true)); } g.computeBoundingSphere(); return g;
}
/** The shape and what it is painted with, or a failure when a file cannot be had. small: smaller pictures for weaker devices. */
export async function thing(name, small, look = {}, key = {}) {
  const at = `art/ways/${name}`, load = new THREE.TextureLoader(), pic = async (f, colour) => { const t = await load.loadAsync(`${at}${f}${small ? '-s' : ''}.webp`); t.flipY = false; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 2 : 4; return t; };
  const [b, map, normalMap] = await Promise.all([fetch(`${at}.bin`).then(r => { if (!r.ok) throw new Error(`${at}.bin ${r.status}`); return r.arrayBuffer(); }), pic('', true), pic('-relief')]); return { g: shape(b, new THREE.BufferGeometry()), m: mat({ map, normalMap, roughness: 0.85, ...look }, { key: `thing-${name}`, ...key }) };
}
