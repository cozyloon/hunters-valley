// Pictures made from free photographs of old walls, roofs, bark, soil and leaves (tools/place). If one does not come, the painted pattern of js/paint.js takes its place.
import { THREE } from './gfx.js';
import { open } from './leaves.js';

const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('late')), ms))]);
async function load(name, q) { const r = await wait(fetch(`art/place/${q.photo >= 1024 ? '' : 'small/'}${name}.webp`), 20000); if (!r.ok) throw new Error(name); return r.blob(); }
const get = async (name, q) => createImageBitmap(await load(name, q), { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
function surface(bmp, aniso, srgb, rep) { const t = new THREE.Texture(bmp); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.flipY = false; t.repeat.set(...rep); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
const REP = { roof: [0.56, 0.56], thatch: [0.4, 0.55], block: [0.62, 0.62], palm: [1, 0.7], stone: [0.8, 0.8] };

/** A surface: { map, nrm }. bare: without its own relief. */
export async function photo(name, q, aniso, bare) { const [a, b] = await Promise.all([get(name, q), bare ? null : get(name + '-n', q)]), rep = REP[name] || [1, 1]; aniso = Math.min(aniso, q.hq ? 4 : 2); return { photo: true, map: surface(a, aniso, true, rep), nrm: b && surface(b, aniso, false, rep) }; }

let hand = null, count = 0; const asked = new Map();
/** Asks the worker. It answers with nothing where it cannot do this. */
function ask(blob, edge) { return new Promise(ok => { try { if (!hand) { hand = [0, 1].map(() => new Worker(new URL('./leaves.js', import.meta.url), { type: 'module' })); for (const w of hand) { w.onmessage = ({ data: [k, r] }) => { asked.get(k)?.(r); asked.delete(k); }; w.onerror = () => { for (const f of asked.values()) f(null); asked.clear(); }; } } const k = count++; asked.set(k, ok); setTimeout(() => { if (asked.delete(k)) ok(null); }, 12000); hand[k % 2].postMessage([k, blob, edge]); } catch { ok(null); } }); }
/** The leaves are made: the workers go. */
export function endLeaves() { for (const w of hand || []) w.terminate(); hand = null; }
/** A picture with holes, see js/leaves.js. */
export async function leaves(name, q, edge = 0.42) {
  const blob = await load(name, /^leaf|frond/.test(name) ? q : { photo: 512 }), all = await ask(blob, edge) || await open(blob, edge, (a, b) => Object.assign(document.createElement('canvas'), { width: a, height: b }));
  const t = new THREE.DataTexture(all[0].data, all[0].width, all[0].height); t.mipmaps = all; t.generateMipmaps = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = q.hq ? 4 : 1; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

/** The scanned rocks: three shapes, each near and far. */
export async function rocks(q) {
  const [tex, r] = await Promise.all([photo('rock', q, 4), wait(fetch('art/place/rocks.bin'), 20000)]); if (!r.ok) throw new Error('rocks'); const b = await r.arrayBuffer(), near = [], far = []; let o = 0; const up = n => (n + 3) & ~3;
  for (let k = 0; k < 6; k++) { const [n, m] = new Uint32Array(b, o, 2); o += 8; const P = new Int16Array(b, o, n * 3); o += up(n * 6); const N = new Int8Array(b, o, n * 4); o += n * 4; const T = new Uint16Array(b, o, n * 2); o += n * 4; const I = new Uint16Array(b, o, m); o += up(m * 2);
    let top = 0; for (let i = 1; i < n * 3; i += 3) top = Math.max(top, P[i] / 16000); const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), nn = new Float32Array(n * 3), t = new Float32Array(n * 2), c = new Float32Array(n * 3).fill(1); for (let i = 0; i < n; i++) { p[i * 3] = P[i * 3] / 16000 * 1.02; p[i * 3 + 1] = P[i * 3 + 1] / 16000 / top * 1.2 - 0.36; p[i * 3 + 2] = P[i * 3 + 2] / 16000 * 1.02; for (let j = 0; j < 3; j++) nn[i * 3 + j] = N[i * 4 + j] / 127; t[i * 2] = T[i * 2] / 65535; t[i * 2 + 1] = 1 - T[i * 2 + 1] / 65535; } // flat ones are stretched to the height that the rules know
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(t, 2)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(I.slice(), 1)); (k % 2 ? far : near).push(g); }
  return { ...tex, near, far };
}
