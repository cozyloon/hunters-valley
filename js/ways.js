// What waits at the ways out: a horse before the cart, or a boat. Both make themselves heard when somebody hunts too near.
import { THREE, mat, Mesh3 } from './gfx.js';
import { vol, lin } from './sdf.js';
import { forge, fill } from './forge.js';
import { thing } from './thing.js';
import { loadHorse, rear } from './horse.js';
import { WATER, waits } from './rules/valley.js';

function horse() {
  const C = lin('#3d2415'), D = lin('#120c09'), G = lin('#4a3222'), V = [], q = (a, b, ra, rb, c = C, k = 0.06) => V.push(vol(0, a, b, ra, rb, c, { k }));
  q([0, 1.16, 0.5], [0, 1.14, -0.42], 0.285, 0.27); q([0, 1.24, 0.62], [0, 1.1, 0.6], 0.27, 0.24); q([0, 1.16, -0.5], [0, 1.0, -0.56], 0.25, 0.19); q([0, 1.32, -0.6], [0, 1.8, -1.0], 0.19, 0.115); q([0, 1.86, -1.0], [0, 1.62, -1.36], 0.115, 0.075, C, 0.05); q([0, 1.61, -1.36], [0, 1.57, -1.43], 0.072, 0.062, G, 0.03);
  for (const s of [-1, 1]) { q([s * 0.05, 1.95, -0.98], [s * 0.07, 2.07, -0.98], 0.032, 0.012, C, 0.015); q([s * 0.15, 1.02, -0.5], [s * 0.145, 0.56, -0.5], 0.105, 0.058); q([s * 0.145, 0.55, -0.5], [s * 0.145, 0.13, -0.48], 0.052, 0.042, C, 0.03); q([s * 0.16, 1.08, 0.62], [s * 0.15, 0.6, 0.7], 0.15, 0.07); q([s * 0.15, 0.6, 0.71], [s * 0.15, 0.13, 0.62], 0.056, 0.044, C, 0.03); for (const z of [-0.5, 0.6]) q([s * 0.145, 0.09, z], [s * 0.145, 0.03, z - 0.02], 0.052, 0.062, D, 0.012); }
  for (let i = 0; i < 6; i++) { const t = i / 5; q([0, 1.98 - t * 0.5, -0.93 + t * 0.42], [0.075, 1.84 - t * 0.5, -0.86 + t * 0.42], 0.04, 0.02, D, 0.03); } q([0, 1.33, 0.86], [0, 0.95, 1.0], 0.05, 0.065, D, 0.03); q([0, 0.95, 1.0], [0, 0.55, 0.98], 0.065, 0.02, D, 0.03);
  const g = new THREE.BufferGeometry(); forge('volumes', V, 0.034).then(r => { delete r.SI; delete r.SW; fill(g, r); }); return g;
}
function gear() { const m = new Mesh3(); m.paint(0.09, 0.055, 0.035).tube([[0, 1.2, -0.36, 0.31], [0, 1.18, -0.44, 0.305]], 18).tube([[0, 1.18, 0.02, 0.305], [0, 1.18, -0.05, 0.305]], 18); return m.build(); }
/** The shafts of a cart, from where they are fixed under its boards: up along the horse, held by a strap over its back, or down on the ground. */
function bars(up) { const m = new Mesh3(); for (const s of [-1, 1]) { m.paint(0.055, 0.036, 0.024); if (!up) { m.tube([[s * 0.45, 0, 0.5, 0.036], [s * 0.45, 0, 0, 0.038], [s * 0.45, -0.3, -0.95, 0.036], [s * 0.43, -0.6, -1.95, 0.028]], 8, { cap: true }); continue; } const [y, z] = up; m.tube([[s * 0.45, 0, 0.5, 0.036], [s * 0.45, 0, 0, 0.038], [s * 0.43, y * 0.45, z * 0.36, 0.037], [s * 0.37, y * 0.86, z * 0.72, 0.034], [s * 0.345, y, z, 0.031], [s * 0.36, y + 0.015, z - 0.28, 0.026]], 9, { cap: true }); m.paint(0.045, 0.027, 0.017); m.tube([[s * 0.345, y, z + 0.05, 0.039], [s * 0.345, y, z - 0.05, 0.039]], 9); } return m.build(); }
/** The straps that hold the shafts, measured from the shafts: they lean back with the horse. */
function straps() { const m = new Mesh3().paint(0.045, 0.027, 0.017); for (const s of [-1, 1]) for (const d of [-0.022, 0.022]) m.tube([[s * 0.345, -0.05, d, 0.012], [s * 0.392, 0, d, 0.012], [s * 0.35, 0.09, d, 0.012], [s * 0.265, 0.32, d, 0.012], [s * 0.19, 0.44, d, 0.012]], 6); return m.build(); }
/** The pole on the cart that carries the lantern. */
const pole = () => new Mesh3().paint(0.055, 0.036, 0.024).tube([[0.63, 0.6, 0.02, 0.026], [0.63, 1.5, 0, 0.022], [0.63, 2.02, -0.02, 0.018]], 7, { cap: true }).tube([[0.63, 1.96, 0.04, 0.012], [0.63, 2.0, -0.12, 0.011], [0.63, 1.985, -0.24, 0.01]], 6, { cap: true }).build();
function boat() {
  const m = new Mesh3(), L = [[-3.2, 0.05, 0.25, 0.95], [-2.4, 0.55, -0.1, 0.72], [-1.2, 0.86, -0.25, 0.6], [0.6, 0.92, -0.25, 0.56], [2.2, 0.8, -0.15, 0.6], [2.9, 0.62, 0.05, 0.66]];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const [z0, w0, k0, t0] = L[i], [z1, w1, k1, t1] = L[i + 1], A = [s * w0, t0, z0], B = [s * w1, t1, z1], c = [s * w1 * 0.5, k1, z1], d = [s * w0 * 0.5, k0, z0]; m.paint(0.17, 0.12, 0.08); m.sheet(A, B, c, d).sheet(B, A, d, c); m.paint(0.34, 0.27, 0.17).tube([[...A, 0.045], [...B, 0.045]], 6); m.paint(0.2, 0.15, 0.1).sheet([0, k0 + 0.3, z0], [0, k1 + 0.3, z1], [s * w1 * 0.86, k1 + 0.3, z1], [s * w0 * 0.86, k0 + 0.3, z0]).sheet([0, k1 + 0.3, z1], [0, k0 + 0.3, z0], [s * w0 * 0.86, k0 + 0.3, z0], [s * w1 * 0.86, k1 + 0.3, z1]); }
  m.paint(0.2, 0.15, 0.1).box(0, 0.32, 2.88, 1.24, 0.7, 0.05); for (const z of [-0.9, 1.7]) m.paint(0.3, 0.22, 0.13).box(0, 0.42, z, 1.5, 0.05, 0.3);
  m.paint(0.1, 0.085, 0.075).tube([[0, 0.1, 0.5, 0.3], [0, 0.78, 0.5, 0.3]], 16, { cap: true }).tube([[0, 0.75, 0.5, 0.09], [0, 2.1, 0.5, 0.085]], 12).paint(0.5, 0.36, 0.14).tube([[0, 2.02, 0.5, 0.1], [0, 2.12, 0.5, 0.1]], 12).tube([[0.13, 0.8, 0.5, 0.025], [0.13, 1.25, 0.5, 0.035]], 8, { cap: true });
  m.paint(0.2, 0.15, 0.1); for (const s of [-1, 1]) for (const z of [-0.6, 2.2]) m.tube([[s * 0.76, 0.5, z, 0.028], [s * 0.72, 1.95, z, 0.024]], 6); m.paint(0.34, 0.31, 0.25).box(0, 2.0, 0.8, 1.75, 0.03, 3.1); return m.build();
}
/** The stick at the stern that the lantern of the boat hangs from. */
const post = () => new Mesh3().paint(0.17, 0.125, 0.08).tube([[0.1, 0.35, 2.86, 0.028], [0.06, 1.5, 2.88, 0.023], [0.03, 2.06, 2.72, 0.019], [0, 2.1, 2.48, 0.014]], 7, { cap: true }).build();
/** A small lantern: by it the way out is found in the dark. */
function lantern() { const m = new Mesh3(); m.paint(0.13, 0.11, 0.09).tube([[0, -0.1, 0, 0.05], [0, -0.07, 0, 0.055]], 10, { cap: true }).tube([[0, 0.09, 0, 0.055], [0, 0.13, 0, 0.025]], 10, { cap: true }); for (let i = 0; i < 4; i++) { const x = Math.cos(i * 1.571 + 0.78) * 0.047, z = Math.sin(i * 1.571 + 0.78) * 0.047; m.tube([[x, -0.08, z, 0.004], [x, 0.1, z, 0.004]], 4); } return m.tube([[0, 0.13, 0, 0.005], [0, 0.22, 0, 0.005]], 4).build(); }
/** Where the water reaches the planks: dark and wet, a green line above, and deep water over what lies below. */
const WET = `{ float wy = vW.y - (${WATER.toFixed(3)}), wn = texture2D(uNoise, vW.xz*.35).r*.10 + texture2D(uNoise, vW.xz*1.7).g*.04; diffuseColor.rgb *= .80 + .35*texture2D(uNoise, vMapUv*2.3).r; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.42,.47,.33), 1. - smoothstep(.06, .10, wy - wn)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.010,.018,.013), 1. - smoothstep(-.10, .02, wy)); }`;
/** Puts them at the exits of this hunt. */
export function makeWays(scene, space, boats = []) {
  const V3 = new THREE.Vector3(), M = mat({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }, { key: 'way', fColor: 'diffuseColor.rgb *= .45 + 1.1*texture2D(uNoise, vW.xz*.9 + vW.y).r;' }), G = { horse: horse(), gear: gear(), pole: pole(), straps: straps(), rest: bars(null), boat: boat(), lamp: lantern(), post: post() }; let L = [];
  const add = (g, p) => { const o = new THREE.Mesh(g, M); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  let docked = []; // the boats of the lagoon village, of the same kind but smaller
  function dock() { if (docked.length && docked.real === !!hull) return; for (const d of docked) scene.remove(d.o); docked = boats.filter(p => p.k === 'boat').map((p, i) => { const o = hull ? new THREE.Mesh(hull.g, hull.m) : new THREE.Mesh(G.boat, M), wet = p.y !== undefined; o.castShadow = o.receiveShadow = true; o.scale.setScalar(0.66); o.position.set(p.x, wet ? WATER - 0.2 : space.ground(p.x, p.z) + 0.02, p.z); o.rotation.set(0, p.a || 0, wet ? 0 : i % 2 ? 0.16 : -0.16, 'YXZ'); scene.add(o); return { o }; }); docked.real = !!hull; }
  let hull = null; // the real boat, once it is here; until then, or without it, the one made above
  const moor = w => { while (w.b.children.length) w.b.remove(w.b.children[0]); if (hull) { const o = new THREE.Mesh(hull.g, hull.m); o.castShadow = o.receiveShadow = true; o.position.y = -0.42; w.b.add(o); add(G.post, w.b); w.lamp.set(0, 1.86, 2.52); } else { add(G.boat, w.b); w.lamp.set(0.72, 1.62, -0.6); } w.l.position.copy(w.lamp); };
  let mare = null; // the real horse, in the same way
  const harness = w => { while (w.h.children.length) w.h.remove(w.h.children[0]); if (w.g) w.o.remove(w.g); if (w.live) w.live.free(); w.live = null; w.h.rotation.x = 0; w.h.position.set(0, 0, 0); if (mare) { w.live = mare.make(); w.live.update(0.1); w.h.add(w.live.root); w.g = null; } else { add(G.horse, w.h); w.g = add(G.gear, w.o); } };
  let idle = []; // the carts at the ways out that are shut in this hunt: their shafts lie on the ground
  /** Puts the horse before its cart. Heights are measured from the horse's hooves. */
  const tie = w => { const c = boats.find(p => p.tied === w.e.name); if (!c) return; const far = Math.hypot(c.x - w.o.position.x, c.z - w.o.position.z), dy = c.y - w.o.position.y, z = far - 0.95, y = 0.67 + dy; w.bars = add(w.own = bars([0.98 - y, -0.33 - z]), w.o); w.bars.position.set(0, y, z); (w.hold = add(G.straps, w.bars)).position.set(0, 0.98 - y, -0.33 - z); const q = add(G.pole, w.o); q.position.set(0, dy, far - 1.17); w.lamp.set(0.63, 1.76 + dy, far - 1.41); w.l.position.copy(w.lamp); };
  const lay = () => { for (const o of idle) scene.remove(o); idle = boats.filter(p => p.tied && !L.some(w => w.e.name === p.tied)).map(p => { const o = add(G.rest, scene); o.position.set(p.x, p.y + 0.67, p.z); o.rotation.y = p.a + Math.PI; o.translateZ(-0.95); return o; }); };
  return {
    /** The real horse, once it is here, and what is used without it. */
    get mare() { return mare; }, old: [G.horse, M],
    /** Fetches the real ones after the title is up. prepare: gives them to the graphics chip before anybody sees them. */
    async load(small, prepare) { try { const q = await thing('boat', small, { color: 0xb09a7c }, { fColor: WET }); await prepare(q.g, q.m); hull = q; for (const w of L) if (w.b) moor(w); dock(); } catch (e) { console.warn('The older boat is used.', e); } try { const q = await loadHorse(small); await prepare(q.g, q.m, true); mare = q; for (const w of L) if (w.h) harness(w); } catch (e) { console.warn('The older horse is used.', e); } },
    reset(S) { dock(); for (const w of L) { scene.remove(w.o); if (w.live) w.live.free(); if (w.own) w.own.dispose(); } L = []; for (const e of S.exits) { const o = new THREE.Group(), [x, z, a] = waits(e), w = { e, o, wild: 0, t: Math.random() * 9, flame: {}, lamp: new THREE.Vector3(...(e.boat ? [0.72, 1.62, -0.6] : [0.44, 1.32, 1.3])) }; o.position.set(x, e.boat ? WATER + 0.02 : space.ground(x, z), z); o.rotation.y = a; (w.l = add(G.lamp, o)).position.copy(w.lamp); if (e.boat) { o.add(w.b = new THREE.Group()); moor(w); w.y = o.position.y; } else { w.h = new THREE.Group(); o.add(w.h); harness(w); tie(w); } scene.add(o); L.push(w); } lay(); },
    /** The one at this exit is frightened, or blows its horn. */
    alarm(name) { const w = L.find(q => q.e.name === name); if (w) w.wild = 2.2; return w; },
    /** What burns there: f(flame, its lantern in the world). */
    lit(f) { for (const w of L) if (w.o.visible) f(w.flame, w.o.localToWorld(V3.copy(w.lamp))); },
    update(dt, x, z, far) { for (const o of idle) o.visible = Math.hypot(o.position.x - x, o.position.z - z) < far; for (const { o } of docked) o.visible = Math.hypot(o.position.x - x, o.position.z - z) < far; for (const w of L) { w.t += dt; w.wild = Math.max(0, w.wild - dt); w.o.visible = Math.hypot(w.o.position.x - x, w.o.position.z - z) < far; if (w.live) { if (w.o.visible) { const a = rear(w.wild); w.live.update(dt, Math.min(1, w.wild), a); if (w.bars) { w.bars.rotation.x = a * 0.25; w.hold.rotation.x = a * 0.47; } } } else if (w.h) { const k = Math.min(1, w.wild), a = Math.max(0, Math.sin(w.wild * 4.2)) * k; w.h.rotation.x = a * 0.34 + Math.sin(w.t * 0.8) * 0.008; w.h.position.set(Math.sin(w.t * 23) * 0.02 * k, a * 0.16, a * 0.1); } else { w.o.position.y = w.y + Math.sin(w.t * 1.1) * 0.035; w.o.rotation.z = Math.sin(w.t * 0.8) * 0.02; } } },
  };
}
