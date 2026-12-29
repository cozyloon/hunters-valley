// What waits at the ways out: a horse before the cart, or a small steam boat. Both make themselves heard when somebody hunts too near.
import { THREE, mat, Mesh3 } from './gfx.js';
import { vol, lin } from './sdf.js';
import { forge, fill } from './forge.js';
import { WATER, shore } from './rules/valley.js';

function horse() {
  const C = lin('#3d2415'), D = lin('#120c09'), G = lin('#4a3222'), V = [], q = (a, b, ra, rb, c = C, k = 0.06) => V.push(vol(0, a, b, ra, rb, c, { k }));
  q([0, 1.16, 0.5], [0, 1.14, -0.42], 0.285, 0.27); q([0, 1.24, 0.62], [0, 1.1, 0.6], 0.27, 0.24); q([0, 1.16, -0.5], [0, 1.0, -0.56], 0.25, 0.19); q([0, 1.32, -0.6], [0, 1.8, -1.0], 0.19, 0.115); q([0, 1.86, -1.0], [0, 1.62, -1.36], 0.115, 0.075, C, 0.05); q([0, 1.61, -1.36], [0, 1.57, -1.43], 0.072, 0.062, G, 0.03);
  for (const s of [-1, 1]) { q([s * 0.05, 1.95, -0.98], [s * 0.07, 2.07, -0.98], 0.032, 0.012, C, 0.015); q([s * 0.15, 1.02, -0.5], [s * 0.145, 0.56, -0.5], 0.105, 0.058); q([s * 0.145, 0.55, -0.5], [s * 0.145, 0.13, -0.48], 0.052, 0.042, C, 0.03); q([s * 0.16, 1.08, 0.62], [s * 0.15, 0.6, 0.7], 0.15, 0.07); q([s * 0.15, 0.6, 0.71], [s * 0.15, 0.13, 0.62], 0.056, 0.044, C, 0.03); for (const z of [-0.5, 0.6]) q([s * 0.145, 0.09, z], [s * 0.145, 0.03, z - 0.02], 0.052, 0.062, D, 0.012); }
  for (let i = 0; i < 6; i++) { const t = i / 5; q([0, 1.98 - t * 0.5, -0.93 + t * 0.42], [0.075, 1.84 - t * 0.5, -0.86 + t * 0.42], 0.04, 0.02, D, 0.03); } q([0, 1.33, 0.86], [0, 0.95, 1.0], 0.05, 0.065, D, 0.03); q([0, 0.95, 1.0], [0, 0.55, 0.98], 0.065, 0.02, D, 0.03);
  const g = new THREE.BufferGeometry(); forge('volumes', V, 0.034).then(r => { delete r.SI; delete r.SW; fill(g, r); }); return g;
}
function gear() { const m = new Mesh3(); m.paint(0.16, 0.1, 0.06); for (const s of [-1, 1]) m.tube([[s * 0.44, 1.02, -0.6, 0.026], [s * 0.42, 0.95, 0.6, 0.03], [s * 0.4, 0.8, 1.6, 0.034]], 7, { cap: true }); m.paint(0.09, 0.055, 0.035).tube([[0, 1.2, -0.36, 0.31], [0, 1.18, -0.44, 0.305]], 18).tube([[0, 1.18, 0.02, 0.305], [0, 1.18, -0.05, 0.305]], 18); return m.build(); }
function boat() {
  const m = new Mesh3(), L = [[-3.2, 0.05, 0.25, 0.95], [-2.4, 0.55, -0.1, 0.72], [-1.2, 0.86, -0.25, 0.6], [0.6, 0.92, -0.25, 0.56], [2.2, 0.8, -0.15, 0.6], [2.9, 0.62, 0.05, 0.66]];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const [z0, w0, k0, t0] = L[i], [z1, w1, k1, t1] = L[i + 1], A = [s * w0, t0, z0], B = [s * w1, t1, z1], c = [s * w1 * 0.5, k1, z1], d = [s * w0 * 0.5, k0, z0]; m.paint(0.17, 0.12, 0.08); m.sheet(A, B, c, d).sheet(B, A, d, c); m.paint(0.34, 0.27, 0.17).tube([[...A, 0.045], [...B, 0.045]], 6); m.paint(0.2, 0.15, 0.1).sheet([0, k0 + 0.3, z0], [0, k1 + 0.3, z1], [s * w1 * 0.86, k1 + 0.3, z1], [s * w0 * 0.86, k0 + 0.3, z0]).sheet([0, k1 + 0.3, z1], [0, k0 + 0.3, z0], [s * w0 * 0.86, k0 + 0.3, z0], [s * w1 * 0.86, k1 + 0.3, z1]); }
  m.paint(0.2, 0.15, 0.1).box(0, 0.32, 2.88, 1.24, 0.7, 0.05); for (const z of [-0.9, 1.7]) m.paint(0.3, 0.22, 0.13).box(0, 0.42, z, 1.5, 0.05, 0.3);
  m.paint(0.1, 0.085, 0.075).tube([[0, 0.1, 0.5, 0.3], [0, 0.78, 0.5, 0.3]], 16, { cap: true }).tube([[0, 0.75, 0.5, 0.09], [0, 2.1, 0.5, 0.085]], 12).paint(0.5, 0.36, 0.14).tube([[0, 2.02, 0.5, 0.1], [0, 2.12, 0.5, 0.1]], 12).tube([[0.13, 0.8, 0.5, 0.025], [0.13, 1.25, 0.5, 0.035]], 8, { cap: true });
  m.paint(0.2, 0.15, 0.1); for (const s of [-1, 1]) for (const z of [-0.6, 2.2]) m.tube([[s * 0.76, 0.5, z, 0.028], [s * 0.72, 1.95, z, 0.024]], 6); m.paint(0.34, 0.31, 0.25).box(0, 2.0, 0.8, 1.75, 0.03, 3.1); return m.build();
}
/** Puts them at the exits of this hunt. */
export function makeWays(scene, space) {
  const M = mat({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }, { key: 'way' }), G = { horse: horse(), gear: gear(), boat: boat() }; let L = [];
  const add = (g, p) => { const o = new THREE.Mesh(g, M); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  return {
    reset(S) { for (const w of L) scene.remove(w.o); L = []; for (const e of S.exits) { const o = new THREE.Group(), w = { e, o, wild: 0, t: Math.random() * 9 }; if (e.boat) { const gx = shore(e.x + 2, e.z) - shore(e.x - 2, e.z), gz = shore(e.x, e.z + 2) - shore(e.x, e.z - 2), l = Math.hypot(gx, gz) || 1; o.position.set(e.x - gx / l * 4.6, WATER + 0.02, e.z - gz / l * 4.6); o.rotation.y = Math.atan2(gx, gz) + 1.2; add(G.boat, o); w.y = o.position.y; } else { const side = Math.abs(e.x) > Math.abs(e.z), s = Math.sign(side ? e.x : e.z), x = side ? e.x - s * 0.55 : e.x + 5.6, z = side ? e.z + 5.6 : e.z - s * 0.55; o.position.set(x, space.ground(x, z), z); o.rotation.y = Math.atan2(-(side ? s : 0), -(side ? 0 : s)); w.h = new THREE.Group(); o.add(w.h); add(G.horse, w.h); add(G.gear, o); } scene.add(o); L.push(w); } },
    /** The one at this exit is frightened, or blows its horn. */
    alarm(name) { const w = L.find(q => q.e.name === name); if (w) w.wild = 2.2; return w; },
    update(dt, x, z, far) { for (const w of L) { w.t += dt; w.wild = Math.max(0, w.wild - dt); w.o.visible = Math.hypot(w.o.position.x - x, w.o.position.z - z) < far; if (w.h) { const k = Math.min(1, w.wild), a = Math.max(0, Math.sin(w.wild * 4.2)) * k; w.h.rotation.x = a * 0.34 + Math.sin(w.t * 0.8) * 0.008; w.h.position.set(Math.sin(w.t * 23) * 0.02 * k, a * 0.16, a * 0.1); } else { w.o.position.y = w.y + Math.sin(w.t * 1.1) * 0.035; w.o.rotation.z = Math.sin(w.t * 0.8) * 0.02; } } },
  };
}
