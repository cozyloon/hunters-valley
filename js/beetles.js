// The beetles that carry a hunter's sight: rhinoceros beetles, as they sit in the coconut palms of the island. How they look in the hand, in the air, and from behind their own horn.
import { THREE, Mesh3, mat } from './gfx.js';
import { Smith, curve, metalM, LOW } from './smith.js';
const KINDS = ['spy', 'ember'], LOOK = { spy: { shell: [0.062, 0.034, 0.024], dark: [0.034, 0.022, 0.018], skin: [0.11, 0.062, 0.036], eye: [0.5, 1.5, 1.35] }, ember: { shell: [0.15, 0.026, 0.012], dark: [0.05, 0.018, 0.012], skin: [0.2, 0.05, 0.02], eye: [3.2, 1.1, 0.3] } };
let G = null, M = null, L = null, W = null;
/** A closed body along z, its head to -z. fn(p, a) gives how much wider, and how much higher, a point is. */
function pod(m, x, y, z, rx, ry, rz, fn = () => [1, 1]) { const h = LOW ? 9 : 20, w = LOW ? 14 : 30, R = []; for (let i = 0; i <= h; i++) { const p = i / h * 3.1416, k = Math.sin(p), c = -Math.cos(p); R.push(Array.from({ length: w + 1 }, (_, j) => { const a = j % w / w * 6.2832, [u, v] = fn(c, a); return [x + Math.cos(a) * k * rx * u, y + Math.sin(a) * k * ry * v * (Math.sin(a) < 0 ? 0.62 : 1), z + c * rz]; })); } m.skin(R, true); }
/** One wing case: the half of a dome, with the fine furrows along it. s: -1 left, 1 right. The hinge is the origin. */
function shell(m, C, s) { const h = LOW ? 9 : 20, w = LOW ? 8 : 18, R = []; for (let i = 0; i <= h; i++) { const p = 0.12 + i / h * 3.0, k = Math.sin(p) ** 0.8, c = -Math.cos(p); R.push(Array.from({ length: w + 1 }, (_, j) => { const a = 1.5708 - s * (0.02 + j / w * 1.72), rib = 1 + (LOW ? 0 : 0.012 * Math.cos(j / w * 6.2832 * 6)); return [Math.cos(a) * k * 0.0275 * rib, Math.sin(a) * k * 0.0205 * rib - 0.012, 0.034 + c * 0.036]; })); } m.soft(...C.shell, true).skin(R, false, null, null, [0, 1, 0]); }
function build() {
  M = metalM(); L = new THREE.MeshBasicMaterial({ vertexColors: true }); G = {}; const n = LOW ? 5 : 9, st = LOW ? 2 : 5, tube = (m, P, k = n) => m.tube(curve(P, st), k, { cap: true });
  for (const k of KINDS) {
    const C = LOOK[k], b = new Smith(), glow = new Mesh3(), sl = new Smith(), sr = new Smith();
    // the soft hind body under the wing cases, in rings; the breast; the shield behind the head, hollowed in front as a bull has it
    b.soft(...C.skin, true); pod(b, 0, -0.001, 0.02, 0.0235, 0.0155, 0.033, c => { const r = 1 - 0.05 * Math.max(0, Math.cos(c * 17)) ** 6; return [r, r]; }); b.soft(...C.dark, true); pod(b, 0, -0.004, -0.004, 0.021, 0.013, 0.02);
    b.soft(...C.shell, true); pod(b, 0, 0.001, -0.022, 0.0245, 0.019, 0.0185, (c, a) => { const up = Math.max(0, Math.sin(a)), f = Math.max(0, -c); return [1 - 0.12 * f, 1 - up * f * 0.42 + (c > 0.05 && c < 0.55 ? up * 0.1 : 0)]; });
    b.soft(...C.dark, true); pod(b, 0, -0.004, -0.043, 0.0105, 0.0085, 0.0095); tube(b, [[0, 0.0005, -0.0475, 0.0044], [0, 0.0085, -0.0555, 0.0035], [0, 0.0185, -0.0585, 0.0027], [0, 0.0275, -0.0555, 0.0019], [0, 0.0335, -0.0495, 0.0008]]); for (const s of [-1, 1]) tube(b, [[s * 0.0045, -0.006, -0.0505, 0.0022], [s * 0.0065, -0.0065, -0.0555, 0.0016], [s * 0.0035, -0.0065, -0.0585, 0.0007]]);
    // three pairs of legs with thorns and claws, and feelers that end in a little fan
    for (const s of [-1, 1]) { for (const [z, zz, len] of [[-0.022, -0.03, 0.9], [-0.004, 0.004, 1], [0.01, 0.034, 1.12]]) { const kx = s * (0.018 + 0.021 * len), K = [kx, 0.0015, z + zz * 0.55], F = [s * (0.018 + 0.031 * len), -0.0205, z + zz * 0.95]; b.soft(...C.dark, true); tube(b, [[s * 0.012, -0.0085, z, 0.0036], [(s * 0.012 + kx) / 2, -0.001, z + zz * 0.28, 0.0042], [...K, 0.0027]]); tube(b, [[...K, 0.0025], [(K[0] + F[0]) / 2, (K[1] + F[1]) / 2 + 0.001, (K[2] + F[2]) / 2, 0.003], [...F, 0.0022]]); for (const t of [0.4, 0.62, 0.85]) { const q = K.map((v, i) => v + (F[i] - v) * t); b.tube([[...q, 0.0014], [q[0] + s * 0.0055, q[1] - 0.002, q[2] + 0.001, 0.0002]], 5); } tube(b, [[...F, 0.0014], [F[0] + s * 0.0035, F[1] - 0.0035, F[2] + zz * 0.12, 0.0011], [F[0] + s * 0.0085, F[1] - 0.0045, F[2] + zz * 0.3, 0.0009]], 5); for (const c of [-1, 1]) b.tube([[F[0] + s * 0.0085, F[1] - 0.0045, F[2] + zz * 0.3, 0.0008], [F[0] + s * 0.0112, F[1] - 0.0062, F[2] + zz * 0.3 + c * 0.0019, 0.0002]], 4); }
      b.soft(...C.skin, true); tube(b, [[s * 0.0085, -0.004, -0.047, 0.001], [s * 0.0135, -0.003, -0.0525, 0.0008], [s * 0.0165, -0.0035, -0.055, 0.0008]], 5); for (const c of [-1, 0, 1]) b.tube([[s * 0.0165, -0.0035, -0.055, 0.0009], [s * 0.0195 + c * 0.0016, -0.0035 + c * 0.001, -0.0595, 0.0011], [s * 0.0205 + c * 0.0022, -0.0035 + c * 0.0014, -0.0625, 0.0003]], 5);
      glow.paint(...C.eye).lathe([[0.0001, 0.0021], [0.0015, 0.0015], [0.0021, 0], [0.0015, -0.0015], [0.0001, -0.0021]], 8, new THREE.Matrix4().makeTranslation(s * 0.0092, -0.0008, -0.0455)); }
    // a fringe of brown hair along the breast, and for the fire beetle the embers between the rings of its body
    if (!LOW) { b.soft(0.2, 0.11, 0.05); for (let i = 0; i < 46; i++) { const a = i / 46 * 6.2832, x = Math.cos(a) * 0.02, z = -0.012 + Math.sin(a) * 0.02; b.tube([[x, -0.009, z, 0.0005], [x * 1.16, -0.0148, z * 1.02, 0.0002]], 3); } }
    if (k === 'ember') for (let i = 0; i < 6; i++) { const z = 0.002 + i * 0.0086, c = (z - 0.02) / 0.033, w = Math.sqrt(Math.max(0, 1 - c * c)); glow.paint(4.6 - i * 0.3, 1.35 - i * 0.12, 0.2); glow.tube(Array.from({ length: 13 }, (_, j) => { const a = j / 12 * 3.1416; return [Math.cos(a) * w * 0.0235, Math.sin(a) * w * 0.0157 - 0.001, z, 0.0009]; }), 5); }
    shell(sl, C, -1); shell(sr, C, 1); G[k] = { body: b.build(), glow: glow.build(), shells: [sl.build(), sr.build()] };
  }
  // the thin wings under them, seen many times over while they beat: that is what the eye makes of them
  const w = new Mesh3(); for (let i = 0; i < 7; i++) { const a = -0.62 + i * 0.24, c = Math.cos(a), s = Math.sin(a), t = 0.5 + 0.5 * Math.abs(i - 3) / 3; w.paint(0.42 * t, 0.29 * t, 0.17 * t); const P = [[0, 0], [0.03, -0.011], [0.062, -0.011], [0.079, 0.001], [0.07, 0.017], [0.04, 0.024], [0.01, 0.016]].map(([x, z]) => [x * c, x * s, z]), o = P.map(p => w.v(...p, 0, 1, 0)); for (let j = 1; j < 6; j++) w.i.push(o[0], o[j], o[j + 1]); }
  G.wing = w.build(); W = mat({ vertexColors: true, transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide, roughness: 0.35 }, { key: 'wing' });
}
/** One beetle with its wing cases shut, or open to fly. Its head looks to -z. */
export function beetle(k, open = false) {
  if (!G) build(); const g = G[k] || G.spy, o = new THREE.Group(), add = (geo, m, p = o) => { const q = new THREE.Mesh(geo, m); p.add(q); return q; }; add(g.body, M).castShadow = true; add(g.glow, L); o.cases = g.shells.map((s, i) => { const q = add(s, M); q.castShadow = true; q.position.set(0, 0.009, -0.0105); const d = i ? 1 : -1; if (open) q.rotation.set(0.5, d * 0.62, d * 0.72); return q; });
  if (open) o.wings = [1, -1].map(d => { const h = new THREE.Group(); h.position.set(d * 0.007, 0.0105, 0.001); h.scale.x = d; add(G.wing, W, h); o.add(h); return h; }); return o;
}
/** Held or lying on the bench: upright, the horn to the top. */
export function held(k) { const o = new THREE.Group(), b = beetle(k); b.rotation.x = Math.PI / 2; b.position.y = -0.004; o.add(b); return o; }
/** What the menu has to prepare. */
export const surfaces = () => { if (!G) build(); return [[G.wing, W], [G.spy.body, M], [G.spy.glow, L]]; };
export function makeBeetles(scene, fx) {
  const all = new Map(), own = new THREE.Group(); let mine = null, kind = ''; own.visible = false; scene.add(own); let t = 0;
  const beat = (o, dt) => { t += dt; const f = Math.sin(t * 97) * 0.16; o.wings.forEach((h, i) => { h.rotation.z = (i ? -1 : 1) * (0.1 + f); h.rotation.y = Math.sin(t * 61 + i) * 0.05; }); };
  return { reset() { for (const f of all.values()) scene.remove(f.o); all.clear(); own.visible = false; },
    /** Those of others. L: where they are. Gives where one glows. */
    update(L, dt) { const now = new Set(), lit = []; for (const b of L) { const id = b.i + b.k; now.add(id); let f = all.get(id); if (!f) { f = { o: beetle(b.k, true), x: b.x, z: b.z, lean: 0, side: 0 }; f.o.scale.setScalar(1.7); scene.add(f.o); all.set(id, f); } const vx = dt > 0 ? (b.x - f.x) / dt : 0, vz = dt > 0 ? (b.z - f.z) / dt : 0, s = Math.sin(b.yaw), c = Math.cos(b.yaw), k = 1 - Math.exp(-6 * dt); f.x = b.x; f.z = b.z; f.lean += (Math.max(-9, Math.min(9, -vx * s - vz * c)) * -0.035 - f.lean) * k; f.side += (Math.max(-9, Math.min(9, vx * c - vz * s)) * -0.05 - f.side) * k;
        f.o.position.set(b.x + Math.sin(t * 7.1) * 0.012, b.y + Math.sin(t * 5.3) * 0.02, b.z); f.o.rotation.set(0.42 + f.lean + b.pitch * 0.35, b.yaw, f.side, 'YXZ'); beat(f.o, dt); if (b.k === 'ember') { lit.push({ x: b.x, y: b.y, z: b.z, p: 0.3 }); if (Math.random() < dt * 5) fx.embers(b.x, b.y - 0.1, b.z, 0.06); } }
      for (const [id, f] of all) if (!now.has(id)) { scene.remove(f.o); all.delete(id); } return lit; },
    /** The own one, as far as it sees itself: the horn, the feelers and the front legs. g: nothing while the hunter looks out of the own eyes. */
    ride(g, camera, dt) { own.visible = !!g; if (!g) return; if (kind !== g.k) { if (mine) own.remove(mine); mine = beetle(kind = g.k, true); mine.scale.setScalar(2.2); mine.position.set(0, -0.128, 0.004); mine.rotation.x = -0.1; own.add(mine); } own.position.copy(camera.position); own.quaternion.copy(camera.quaternion); beat(mine, dt); mine.position.y = -0.128 + Math.sin(t * 9) * 0.0012; } };
}
